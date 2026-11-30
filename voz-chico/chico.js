/* ═══ HUB CHICO DE LA VOZ (Juan eligió «Hub voz A», 24-nov-2026) ══════════════════════════════════════════════════
   Medido el 24-nov: llegar al Hub (4,1 MB de código) cuesta 3,1-4,4 s antes de empezar; dentro, la respuesta rápida sin
   IA tarda 0,12-0,19 s y con el modelo rápido 1,9-2,5 s. Este Apps Script chico (cuenta alma@, su propia app web; lo crea
   y lo publica el Mudador: «voz-chico» en traslado/proyectos.json) arranca en menos de 1 s y contesta como la respuesta
   rápida del Hub (calleRapida, apps-script/vozfluida.js) en lo que puede hacer solo:
     · la charla de prueba sin IA; el puente para lo que es de la secretaria (hacer algo, fotos, Claudio, la Guía de
       camino) y el modelo rápido con A la mano y la conversación reciente, sin herramientas (solo pasar_al_completo).
     · Lo demás devuelve { hub: true } y la app pide la respuesta rápida al Hub grande como hoy: las preguntas
       instantáneas, la voz híbrida, una sesión que no puede revisar aquí, quien no tiene paquete, un paquete viejo,
       apagado (VOZ_CHICO_ON = 0 en el Hub) o cualquier error.
   Lo que sabe se lo da el Hub (apps-script/vozchico.js), de servidor a servidor y con un secreto compartido
   (CHICO_SECRETO, generado al azar por el Hub): el PAQUETE (administradores, A la mano y la conversación reciente de cada
   uno, la identidad de Alma, el modelo rápido, la llave de la IA y la de las sesiones) llega por POST cuando cambia
   (procesarCola cada minuto y después de cada turno) y en la misma respuesta el Hub se lleva la COLA: el tiempo de cada
   turno y el uso de la IA, sin textos (voz_traza e IA_USO).
   ENLACE (una sola vez; el paso de Juan): en el editor de este proyecto, vozChicoPermitir → Ejecutar → Permitir. Da los
   permisos y se presenta al Hub con un token de identidad de Google de alma@ (el Hub lo revisa con Google); el Hub le
   contesta con el secreto y el primer paquete. Ninguna llave vive en el código ni en GitHub.
   hub_copia.js es la COPIA EXACTA de las reglas puras del Hub (tools/voz-chico-copiar.js). Check con dobles:
   .github/voz-chico.js. Glosario: «Hub chico de la voz». */

var CHICO_HUB_URL_ = 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec';
var CHICO_V_ = 2;                    // la versión del chico (el Hub la ve en voz_chico_estado). 2: sin pensar, caché del prompt, despedida y días (30-nov)
var CHICO_ZONA_ = 'America/Guatemala';
var CHICO_PAQ_VIEJO_MIN_ = 30;      // con un paquete más viejo (el Hub no empujó en media hora), todo va al Hub grande
var CHICO_TROZO_ = 4000;            // el paquete en las Propiedades, en trozos (9 kB por valor como mucho)
var CHICO_COLA_LUGARES_ = 16, CHICO_COLA_MIN_ = 30;   // la cola: lugares por minuto y cuántos minutos atrás se recogen
var CHICO_MIAS_ = 16;               // lo que el chico contestó desde el último paquete (para «¿me repites?»)
var CHICO_SES_S_ = 600;             // una sesión revisada se recuerda 10 min (como el Hub)
var CHICO_EXTRA_ = 'Aquí no tienes herramientas de leer: contesta solo con lo que está en A LA MANO o en la plática; si la respuesta no está ahí, llama pasar_al_completo.';
var CHICO_FUNCION_ = 'Voz local · rápida (Hub chico)';
var CHICO_MAX_TOKENS_ = 1024;       // como FLUIDA_MAX_TOKENS_ del Hub (antes 600)
var CHICO_PROPS_ = null;            // las Propiedades de esta petición (una sola lectura)

/* ── La app web ── */
function doGet() { return chicoSalida_({ ok: true, chico: true, v: CHICO_V_ }); }

function doPost(e) {
  var t0 = Date.now(), b = {};
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}') || {}; } catch (x) { return chicoSalida_({ ok: false, error: 'json' }); }
  try {
    if (b.chico) return chicoSalida_(chicoDelHub_(b));                       // del Hub, con el secreto
    if (b.action === 'calleRapida') return chicoSalida_(chicoRapida_(b, t0));  // de la app de Alma, con su sesión
    return chicoSalida_({ ok: true, hub: true, por: 'acción' });
  } catch (x) {
    console.error('chico: ' + ((x && x.stack) || x));
    return chicoSalida_(b.chico ? { ok: false, error: 'interno' } : { ok: true, hub: true, por: 'error' });
  }
}
function chicoSalida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ── El paso de Juan: permisos y enlace con el Hub (una vez) ── */
function vozChicoPermitir() {
  var url = ''; try { url = ScriptApp.getService().getUrl() || ''; } catch (e) {}
  var tok = ScriptApp.getIdentityToken();
  if (!tok) throw new Error('Google no dio el token de identidad (el manifiesto necesita openid y userinfo.email).');
  var res = UrlFetchApp.fetch(CHICO_HUB_URL_, { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, followRedirects: true,
    payload: JSON.stringify({ vozChico: 'enlazar', id_token: tok, url: url, v: CHICO_V_ }) });
  var j = {}; try { j = JSON.parse(res.getContentText()) || {}; } catch (e) {}
  if (!j.ok || !j.secreto) throw new Error('El Hub no lo enlazó: ' + (j.error || ('respondió ' + res.getResponseCode())));
  PropertiesService.getScriptProperties().setProperty('CHICO_SECRETO', String(j.secreto));
  CHICO_PROPS_ = null;
  var g = j.paquete ? chicoGuardarPaquete_(j.paquete) : false;
  console.log('Listo: el Hub chico de la voz quedó enlazado' + (g ? ' y con su primer paquete' : '') + '. Avísale a Claude.');
}

/* ── Lo que manda el Hub: { chico: paquete | cola | medir, secreto, … } ── */
function chicoDelHub_(b) {
  var sec = chicoProps_().CHICO_SECRETO;
  if (!sec) return { ok: false, error: 'sin_enlace' };
  if (!chicoIgual_(chicoHash_(b.secreto), chicoHash_(sec))) { Utilities.sleep(500); return { ok: false, error: 'secreto' }; }
  if (b.chico === 'paquete') {
    var g = chicoGuardarPaquete_(b.paquete);
    return { ok: g, error: g ? undefined : 'paquete', v: CHICO_V_, cola: chicoColaSacar_(), faltan: chicoFaltanSacar_() };
  }
  if (b.chico === 'cola') return { ok: true, v: CHICO_V_, cola: chicoColaSacar_(), faltan: chicoFaltanSacar_() };
  if (b.chico === 'medir') return chicoMedir_(b);
  return { ok: false, error: 'accion' };
}

/* ── La respuesta rápida: { ok, hablar, por_guardar } · { ok, pasar, puente, por, ya_rapida? } · { ok, hub: true, por } ── */
function chicoRapida_(b, t0) {
  var ms = { ia: 0, n: 0, p: {}, chico: CHICO_V_ }, tP = t0, paso = function (k) { var n = Date.now(); ms.p[k] = (ms.p[k] || 0) + n - tP; tP = n; };
  var alHub = function (por) { ms.via = 'chico · al Hub: ' + por; ms.total = Date.now() - t0; return { ok: true, hub: true, por: por, ms: ms }; };
  var paq = chicoPaquete_(); paso('paquete');
  if (!paq) return alHub('sin paquete');
  if (paq.on === false) return alHub('apagado');
  if (!(Date.now() - Number(paq.t || 0) < CHICO_PAQ_VIEJO_MIN_ * 60000)) return alHub('paquete viejo');
  if (b.guardar) return alHub('guardar');            // guardar en el Chat con Alma es del Hub
  if (b.voz_hibrida) return alHub('voz híbrida');    // la voz de ElevenLabs la pone el Hub
  var ses = chicoSesion_(b.session); paso('ses');
  if (!ses) return alHub('sesión');
  var adm = chicoAdm_(ses, paq); paso('adm');
  if (!adm) return alHub('sin administrador');
  if (!(paq.por || {})[adm.email]) { chicoFalta_(adm.email); return alHub('sin su paquete'); }
  return chicoNucleo_(adm, b, t0, paq, ms, alHub);
}

/* El mismo orden que calleRapidaNucleo_ (vozfluida.js), con las reglas copiadas tal cual (hub_copia.js). */
function chicoNucleo_(adm, b, t0, paq, ms, alHub) {
  var tP = Date.now(), paso = function (k) { var n = Date.now(); ms.p[k] = (ms.p[k] || 0) + n - tP; tP = n; };
  var esp = !!b.especulativo, texto = String(b.texto || '').trim().slice(0, 2000), pedido = fluidaPedido_(texto);
  var fin = function (o, via) {
    ms.via = 'chico · ' + via; ms.total = Date.now() - t0; o.ms = ms;
    if (o.hablar && !esp) { o.por_guardar = true; chicoMiasSumar_(adm.email, texto, o.hablar); }   // al Chat con Alma lo manda la app al Hub (pedidoGuardar)
    if (!esp) chicoColaPoner_({ turno: ms, ok: o.ok !== false });
    return o;
  };
  var pasar = function (tipo, por, marcar) {
    var o = { ok: true, pasar: true, puente: fluidaPuente_(tipo, Date.now() / 1000 | 0, b.puente_anterior), por: por };
    if (marcar) o.ya_rapida = String(por).slice(0, 60);   // la app se lo pasa a la secretaria: no repite el camino rápido (vozsecretaria.js)
    return fin(o, 'pasa: ' + por);
  };
  if (!pedido) return { ok: false, error: 'falta el texto', hablar: 'No te escuché bien. ¿Me lo repites?' };
  var jefe = !!adm.principal || !(paq.admins || []).some(function (a) { return a.principal; });   // esAdminPrincipal_
  if (b.alter && maricarmenAlter_({ alter: b.alter }, jefe)) return pasar('leer', 'Maricarmen');
  var ch = calleCharla_(pedido); paso('charla');
  if (ch) return fin({ ok: true, hablar: ch }, 'sin IA');
  /* Una despedida o un «gracias» solo, sin IA (fluidaDespedida_, la misma regla del Hub, con lo último que dijo Alma). */
  var ua = null, ultimaAlma = function () {   // lo último que dijo Alma (la despedida y el mes de la fecha)
    if (ua === null) { var yo = (paq.por || {})[adm.email] || {}; ua = (chicoHistoria_(adm.email, yo.historia, Number(paq.t) || 0).filter(function (m) { return m && m.de !== 'yo'; }).pop() || {}).texto || ''; }
    return ua; };
  if (FLUIDA_DESP_CIERRE_RE_.test(rapidoNorm_(pedido))) {
    var desp = fluidaDespedida_(pedido, ultimaAlma(), Date.now() / 1000 | 0); paso('despedida');
    if (desp) return fin({ ok: true, hablar: desp }, 'despedida');
  }
  /* «¿Qué día cae el 8?» / «ocho o nueve, ¿qué día cae?»: exacto, sin IA (fluidaFecha_, la misma regla del Hub, con el
     mes del que se venía hablando). */
  var fch = ''; try { if (fluidaFechaPartes_(pedido)) fch = fluidaFecha_(pedido, Utilities.formatDate(new Date(), paq.tz || CHICO_ZONA_, 'yyyy-MM-dd'), ultimaAlma()); } catch (e) {} paso('fecha');
  if (fch) return fin({ ok: true, hablar: fch }, 'fecha');
  var camino = fluidaDecide_(texto); paso('decide');
  if (camino !== 'rapida') return pasar(camino === 'hacer' ? 'hacer' : 'leer', camino);
  if (instReconocer_(pedido)) return alHub('instantánea');   // las 5 preguntas de siempre leen hojas: las contesta el Hub sin IA
  paso('inst');
  var r = chicoModelo_(adm, texto, paq, esp && !!b.sin_historia, ms);
  if (r.hub) return alHub(r.hub);
  if (!r.hablar) return pasar('leer', r.por || 'no pudo', true);
  return fin({ ok: true, hablar: r.hablar }, 'rapida');
}

/* Una vuelta del modelo rápido, sin herramientas de leer (solo pasar_al_completo) → { hablar } · { hablar: '', por } · { hub }. */
function chicoModelo_(adm, texto, paq, sinHistoria, ms) {
  var key = chicoProps_().CHICO_IA; if (!key || !paq.modelo) return { hub: 'sin llave' };
  var p = ms.p, tP = Date.now(), paso = function (k) { var n = Date.now(); p[k] = (p[k] || 0) + n - tP; tP = n; };
  var yo = (paq.por || {})[adm.email] || {};
  var zona = paq.tz || CHICO_ZONA_, hoy = Utilities.formatDate(new Date(), zona, 'EEEE d MMM yyyy, HH:mm');
  var pedido = fluidaPedido_(texto), solo = fluidaSoloContesta_(pedido);   // aclarar o la ayuda del audio: contesta, no pasa (como el Hub)
  /* Lo fijo (el prompt, quién habla y lo de su paquete) con la marca de caché; la hora y los días, aparte (como el Hub). */
  var fijo = (paq.identidad ? paq.identidad + '\n' : '') + FLUIDA_SISTEMA_ + ' ' + CHICO_EXTRA_ + '\nADMINISTRADOR: ' + adm.nombre +
    (adm.principal ? ' (administrador principal)' : '') + String(yo.amano || '');
  var sys = [{ type: 'text', text: fijo, cache_control: { type: 'ephemeral' } },
    { type: 'text', text: 'HOY: ' + hoy + ' (hora de Guatemala).\n' + fluidaDias_(Utilities.formatDate(new Date(), zona, 'yyyy-MM-dd')) + (solo ? '\n\n' + FLUIDA_SOLO_CONTESTA_[solo] : '') }];
  var msgs = chicoMensajes_(sinHistoria ? [] : chicoHistoria_(adm.email, yo.historia, Number(paq.t) || 0), texto);
  paso('prep');
  var cuerpo = { model: paq.modelo, max_tokens: CHICO_MAX_TOKENS_, system: sys, messages: msgs };   // sin temperatura (el modelo rápido da 400)
  if (!solo) cuerpo.tools = [FLUIDA_PASAR_];
  if (paq.esfuerzo) cuerpo.output_config = { effort: paq.esfuerzo };
  if (!paq.pensar) cuerpo.thinking = { type: 'disabled' };   // sin pensar (el Hub: VOZ_RAPIDO_PENSAR); solo con esfuerzo low, medium o high
  var t1 = Date.now(), code = 0, j = null;
  try {
    var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' }, payload: JSON.stringify(cuerpo) });
    code = res.getResponseCode(); try { j = JSON.parse(res.getContentText()); } catch (e) {}
  } catch (e) { console.error('chico modelo: ' + e); }
  var dur = Date.now() - t1; ms.ia += dur; ms.n++; paso('modelo1');
  chicoColaPoner_({ uso: { funcion: CHICO_FUNCION_, modelo: paq.modelo, usage: (j && j.usage) || {}, ms: dur, ok: code === 200 } });
  if (code !== 200 || !j) return { hablar: '', por: 'falló la API' };
  if (j.stop_reason === 'refusal' || j.stop_reason === 'max_tokens') return { hablar: '', por: j.stop_reason };
  var bloques = j.content || [], usos = bloques.filter(function (x) { return x.type === 'tool_use'; });
  var pasa = usos.filter(function (u) { return u.name === FLUIDA_PASAR_.name; })[0];
  if (usos.length) return { hablar: '', por: pasa ? fluidaPorPasar_(pasa) : 'otra herramienta' };
  var h = fluidaRespuesta_(bloques.filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join(' '), pedido);
  return h ? { hablar: h } : { hablar: '', por: 'no supo' };
}

/* La conversación reciente (últimas 6 h, como fluidaModelo_) + lo que dijo ahora. */
function chicoMensajes_(hist, texto) {
  var corte = Date.now() - 6 * 3600000, msgs = [];
  (hist || []).filter(function (m) { return new Date(m.ts).getTime() >= corte; }).slice(-FLUIDA_HISTORIA_).forEach(function (m) {
    var rol = m.de === 'yo' ? 'user' : 'assistant', t = String(m.texto || '').slice(0, 600) || '…';
    if (msgs.length && msgs[msgs.length - 1].role === rol) msgs[msgs.length - 1].content += '\n\n' + t; else msgs.push({ role: rol, content: t });
  });
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (msgs.length && msgs[msgs.length - 1].role === 'user') msgs.push({ role: 'assistant', content: '(continúo)' });
  msgs.push({ role: 'user', content: texto });
  return msgs;
}
/* La del paquete más lo que el chico contestó después (el Hub lo guarda cuando la app se lo manda y viene en el próximo). */
function chicoHistoria_(email, base, desde) {
  var l = (base || []).slice();
  chicoMiasLeer_(email).forEach(function (m) { if (Date.parse(m.ts) > desde) l.push(m); });
  return l;
}
function chicoMiasClave_(email) { return 'mias_' + chicoHash_(String(email || '').toLowerCase()).slice(0, 24); }
function chicoMiasLeer_(email) { try { var c = chicoCache_(), v = c && c.get(chicoMiasClave_(email)); return v ? JSON.parse(v) || [] : []; } catch (e) { return []; } }
function chicoMiasSumar_(email, texto, hablar) {
  try {
    var c = chicoCache_(); if (!c) return;
    var ts = new Date().toISOString(), l = chicoMiasLeer_(email).concat([{ ts: ts, de: 'yo', texto: String(texto).slice(0, 600) }, { ts: ts, de: 'alma', texto: String(hablar).slice(0, 600) }]);
    c.put(chicoMiasClave_(email), JSON.stringify(l.slice(-CHICO_MIAS_)), 21600);
  } catch (e) {}
}

/* ── La sesión de la app: la misma firma del login que revisa el Hub (sesionLocal_), con la llave que manda el Hub ── */
function chicoSesion_(session) {
  session = String(session || ''); if (session.indexOf('.') < 1 || session.length > 4000) return null;
  var sec = chicoProps_().CHICO_LOGIN; if (!sec) return null;
  var c = chicoCache_(), k = 'ses_' + chicoHash_(session).slice(0, 40);
  try { var hit = c && c.get(k); if (hit) return hit === '-' ? null : JSON.parse(hit); } catch (e) {}
  var r = chicoFirma_(session, sec);
  try { if (c) c.put(k, r ? JSON.stringify(r) : '-', r ? CHICO_SES_S_ : 60); } catch (e) {}
  return r;
}
function chicoFirma_(session, sec) {
  try {
    var i = session.lastIndexOf('.'); if (i < 1) return null;
    var cuerpo = session.slice(0, i), firma = session.slice(i + 1);
    var esperada = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(cuerpo, sec)).replace(/=+$/, '');
    if (!chicoIgual_(firma, esperada)) return null;
    var d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(cuerpo + '==='.slice((cuerpo.length + 3) % 4))).getDataAsString());
    if (!d || !d.e || !d.exp || d.exp < Date.now()) return null;
    return d.p && d.p.email ? d.p : { email: d.e, nombre: d.n || '' };
  } catch (e) { return null; }
}
/* Quién habla (chatSesAdm_): su correo o un correo alterno, entre los administradores del paquete. */
function chicoAdm_(ses, paq) {
  if (!ses || !ses.email) return null;
  var cs = [ses.email].concat(String(ses.email_alterno || '').split(/[\s,;]+/)).map(function (x) { return String(x || '').trim().toLowerCase(); }).filter(Boolean);
  return (paq.admins || []).filter(function (a) { return cs.some(function (c) { return c === a.email || (a.alternos || []).indexOf(c) >= 0; }); })[0] || null;
}

/* ── El paquete: caché (rápido) y Propiedades en trozos (si la caché se vació) ── */
function chicoPaquete_() {
  var c = chicoCache_(), t = '';
  try { t = (c && c.get('paq')) || ''; } catch (e) {}
  if (!t) {
    var p = chicoProps_(), n = Number(p.PAQ_N) || 0, partes = [];
    for (var i = 0; i < n; i++) partes.push(p['PAQ_' + i] || '');
    t = partes.join('');
    if (t && c) { try { c.put('paq', t, 21600); } catch (e) {} }
  }
  if (!t) return null;
  try { return JSON.parse(t); } catch (e) { return null; }
}
/* Las dos llaves van a las Propiedades (solo si cambiaron); el resto, a la caché y a las Propiedades en trozos. */
function chicoGuardarPaquete_(paq) {
  if (!paq || typeof paq !== 'object' || !Array.isArray(paq.admins)) return false;
  var sp = PropertiesService.getScriptProperties(), antes = chicoProps_(), nuevas = {};
  if (paq.llave && paq.llave !== antes.CHICO_IA) nuevas.CHICO_IA = String(paq.llave);
  if (paq.login && paq.login !== antes.CHICO_LOGIN) nuevas.CHICO_LOGIN = String(paq.login);
  var limpio = {}; Object.keys(paq).forEach(function (k) { if (k !== 'llave' && k !== 'login') limpio[k] = paq[k]; });
  var t = JSON.stringify(limpio), n = Math.max(1, Math.ceil(t.length / CHICO_TROZO_));
  for (var i = 0; i < n; i++) nuevas['PAQ_' + i] = t.slice(i * CHICO_TROZO_, (i + 1) * CHICO_TROZO_);
  nuevas.PAQ_N = String(n);
  sp.setProperties(nuevas, false);
  for (var k = n; k < (Number(antes.PAQ_N) || 0); k++) { try { sp.deleteProperty('PAQ_' + k); } catch (e) {} }
  CHICO_PROPS_ = null;
  var c = chicoCache_(); if (c) { try { c.put('paq', t, 21600); } catch (e) {} }
  return true;
}

/* ── La cola para el Hub (caché, sin candado: un lugar libre del minuto): { turno: ms, ok } · { uso } · siempre t ── */
function chicoColaPoner_(x) {
  var c = chicoCache_(); if (!c) return;
  try {
    x.t = Date.now();
    var min = Math.floor(x.t / 60000), i0 = Math.floor(Math.random() * CHICO_COLA_LUGARES_);
    for (var k = 0; k < CHICO_COLA_LUGARES_; k++) {
      var clave = 'q_' + min + '_' + ((i0 + k) % CHICO_COLA_LUGARES_);
      if (!c.get(clave)) { c.put(clave, JSON.stringify(x), 21600); return; }
    }
  } catch (e) {}
}
function chicoColaSacar_() {
  var c = chicoCache_(); if (!c) return [];
  var ahora = Math.floor(Date.now() / 60000), claves = [];
  for (var m = ahora - CHICO_COLA_MIN_; m <= ahora; m++) for (var i = 0; i < CHICO_COLA_LUGARES_; i++) claves.push('q_' + m + '_' + i);
  var hay = {}; try { hay = c.getAll(claves) || {}; } catch (e) {}
  var ks = Object.keys(hay); if (!ks.length) return [];
  try { c.removeAll(ks); } catch (e) {}
  return ks.map(function (k) { try { return JSON.parse(hay[k]); } catch (e) { return null; } }).filter(Boolean);
}
/* Quien habló y no venía en el paquete: el Hub lo agrega en el siguiente. */
function chicoFalta_(email) {
  try { var c = chicoCache_(), l = JSON.parse((c && c.get('faltan')) || '[]') || []; if (l.indexOf(email) < 0) { l.push(email); c.put('faltan', JSON.stringify(l.slice(-10)), 21600); } } catch (e) {}
}
function chicoFaltanSacar_() {
  try { var c = chicoCache_(), l = JSON.parse((c && c.get('faltan')) || '[]') || []; if (l.length) c.remove('faltan'); return l; } catch (e) { return []; }
}

/* ── Robot voz_chico_medir (desde el Hub): la respuesta rápida como el principal, en especulativo; solo los tiempos ── */
function chicoMedir_(b) {
  var paq = chicoPaquete_(); if (!paq) return { ok: false, error: 'sin paquete' };
  var adm = (paq.admins || []).filter(function (a) { return a.principal; })[0]; if (!adm) return { ok: false, error: 'sin principal' };
  var textos = (Array.isArray(b.textos) && b.textos.length ? b.textos : ['probando', '¿Cómo va todo?']).slice(0, 4);
  return { ok: true, v: CHICO_V_, medidas: textos.map(function (t) {
    var t0 = Date.now(), ms = { ia: 0, n: 0, p: {}, chico: CHICO_V_ };
    var alHub = function (por) { ms.via = 'chico · al Hub: ' + por; ms.total = Date.now() - t0; return { ok: true, hub: true, por: por, ms: ms }; };
    var r = (paq.por || {})[adm.email] ? chicoNucleo_(adm, { texto: String(t).slice(0, 300), especulativo: true }, t0, paq, ms, alHub) : alHub('sin su paquete');
    return { texto_largo: String(t).length, via: r.ms && r.ms.via, pasar: !!r.pasar, hub: !!r.hub, hablo: !!r.hablar, ms: r.ms };
  }) };
}

/* ── Utilidades ── */
function chicoProps_() {
  if (!CHICO_PROPS_) { try { CHICO_PROPS_ = PropertiesService.getScriptProperties().getProperties() || {}; } catch (e) { CHICO_PROPS_ = {}; } }
  return CHICO_PROPS_;
}
function chicoCache_() { try { return CacheService.getScriptCache(); } catch (e) { return null; } }
function chicoHash_(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t || ''), Utilities.Charset.UTF_8)
    .map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
}
function chicoIgual_(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a || a.length !== b.length) return false;
  var d = 0; for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
