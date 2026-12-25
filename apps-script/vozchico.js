/* ═══ HUB CHICO DE LA VOZ · lo que hace el Hub (Juan eligió «Hub voz A», 24-nov-2026) ══════════════════════════════
   Llegar a este Hub (4,1 MB de código) cuesta 3,1-4,4 s antes de empezar; la respuesta rápida en sí, 0,12-0,19 s sin IA y
   1,9-2,5 s con el modelo rápido. El Hub chico (carpeta voz-chico/, un Apps Script aparte de alma@ que publica el Mudador)
   arranca en menos de 1 s: la app le pide primero la respuesta rápida y, si no puede, viene aquí como siempre. Aquí:
     · ENLACE (vozChicoApi_ «enlazar», una vez: Juan corre vozChicoPermitir en el chico): el chico se presenta con un
       token de identidad de Google; se revisa con Google (tokeninfo) que es la cuenta de este Hub (alma@), se fija esa app
       (VOZ_CHICO_AUD) y se le da un SECRETO al azar (VOZ_CHICO_SECRETO, solo en las Propiedades de los dos) y el primer
       paquete. La URL del chico (VOZ_CHICO_URL) la pone el robot voz_chico { url } o llega con el enlace.
     · PAQUETE (vozChicoPaquete_): los administradores (correo, alternos, nombre, principal), y para los que usan la voz (el
       principal y quien el chico vio en los últimos 3 días) su A la mano (todo lo cercano y las llegadas y salidas) y la
       conversación reciente (fluidaHistoria_); la identidad de Alma, el modelo rápido, la llave de la IA (ANTHROPIC_KEY) y
       la de las sesiones (LOGIN_SECRETO). Se le empuja por POST con el secreto cuando cambia su huella (procesarCola cada
       minuto y tras cada turno de la voz local: vozLocal «turno») y cada VOZ_CHICO_CADA_MIN_ aunque no cambie.
     · COLA: en la respuesta del empuje vienen el tiempo de cada turno del chico (a voz_traza, h «calle_rapida», via
       «chico · …») y el uso de la IA (a IA_USO con su hora, por usoLuegoGuardar_). Sin textos.
     · La app sabe la URL por el campo «chico» de las respuestas de calleRapida y de vozLocal; '' = no usarlo.
   VOZ_CHICO_ON = 0 (robot voz_chico { on: false }) lo apaga al instante: la app recibe chico '' y el chico, el paquete con
   on: false (todo al Hub). Robots: voz_chico_estado, voz_chico { url?, on?, olvidar? }, voz_chico_empujar, voz_chico_medir.
   Check con dobles: .github/voz-chico.js. Glosario: «Hub chico de la voz». */

var VOZ_CHICO_CADA_MIN_ = 10;       // aunque nada cambie, el paquete se empuja cada esto (y se trae la cola)
var VOZ_CHICO_AMANO_MAX_ = 2400;    // A la mano para el chico (más que amanoBloque_: no sabe de qué tema hablará)
var VOZ_CHICO_VISTO_DIAS_ = 3;      // quien usó el chico en estos días tiene su paquete
var VOZ_CHICO_ENLACES_DIA_ = 10;
var VOZ_CHICO_CUENTA_ = 'alma@spacioam.com';
var VOZ_CHICO_URL_RE_ = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/;

function vozChicoProp_(k) { try { return String(PropertiesService.getScriptProperties().getProperty(k) || ''); } catch (e) { return ''; } }
function vozChicoOn_() { return vozChicoProp_('VOZ_CHICO_ON') !== '0'; }
function vozChicoListo_() { return !!vozChicoProp_('VOZ_CHICO_URL') && !!vozChicoProp_('VOZ_CHICO_SECRETO'); }
/* La URL que la app usa primero para la respuesta rápida; '' = el Hub grande. En caché 1 min (la respuesta rápida no lee
   tres Propiedades en cada turno); el robot la borra al cambiar algo. */
function vozChicoUrlApp_() {
  var c = null; try { c = CacheService.getScriptCache(); var v = c.get('vc_app'); if (v != null) return v === '-' ? '' : v; } catch (e) {}
  var u = vozChicoOn_() && vozChicoListo_() ? vozChicoProp_('VOZ_CHICO_URL') : '';
  try { if (c) c.put('vc_app', u || '-', 60); } catch (e) {}
  return u;
}
function vozChicoOlvidarCache_() { try { CacheService.getScriptCache().removeAll(['vc_app', 'vc_huella', 'vc_ult']); } catch (e) {} }

/* ── Enlace (doPost { vozChico: 'enlazar', id_token, url }, sin llave: lo prueba el token de identidad) ── */
function vozChicoApi_(b) {
  if (!b || b.vozChico !== 'enlazar') return { ok: false, error: 'accion' };
  var sp = PropertiesService.getScriptProperties(), hoy = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd'), dia = {};
  try { dia = JSON.parse(sp.getProperty('VOZ_CHICO_DIA') || '{}') || {}; } catch (e) {}
  if (dia.d !== hoy) dia = { d: hoy, n: 0 };
  if (dia.n >= VOZ_CHICO_ENLACES_DIA_) return { ok: false, error: 'tope_del_dia' };
  dia.n++; sp.setProperty('VOZ_CHICO_DIA', JSON.stringify(dia));   // cuenta también los intentos fallidos
  var t = vozChicoIdentidad_(String(b.id_token || ''));
  if (!t.ok) return { ok: false, error: 'identidad (' + t.por + ')' };
  var aud = sp.getProperty('VOZ_CHICO_AUD') || '';
  if (aud && aud !== t.aud) return { ok: false, error: 'otra_app (robot voz_chico con olvidar: true para cambiarla)' };
  var url = sp.getProperty('VOZ_CHICO_URL') || '';
  if (!url && VOZ_CHICO_URL_RE_.test(String(b.url || ''))) url = String(b.url);
  if (!url) return { ok: false, error: 'falta la URL del chico (robot voz_chico con url)' };
  var sec = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  sp.setProperties({ VOZ_CHICO_AUD: t.aud, VOZ_CHICO_URL: url, VOZ_CHICO_SECRETO: sec, VOZ_CHICO_ENLACE: new Date().toISOString() }, false);
  vozChicoOlvidarCache_();
  var paq = null; try { paq = vozChicoPaquete_(); } catch (e) { console.error('vozChicoPaquete_: ' + (e.stack || e)); }
  vozChicoAnotar_({ enlace: true, ok: true });
  return { ok: true, secreto: sec, paquete: paq };
}
/* El token de identidad del chico, revisado por Google: la cuenta de este Hub, verificada, sin vencer y con su app (aud). */
function vozChicoIdentidad_(tok) {
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(tok)) return { ok: false, por: 'no es un token' };
  var r = null; try { r = uf_('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(tok), { muteHttpExceptions: true }, 'Voz'); } catch (e) { return { ok: false, por: 'sin Google' }; }
  if (r.getResponseCode() !== 200) return { ok: false, por: 'Google no lo aceptó' };
  var j = {}; try { j = JSON.parse(r.getContentText()) || {}; } catch (e) {}
  var yo = ''; try { yo = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(); } catch (e) {}
  if (String(j.email || '').toLowerCase() !== (yo || VOZ_CHICO_CUENTA_) || String(j.email_verified) !== 'true') return { ok: false, por: 'otra cuenta o sin verificar' };
  if (['accounts.google.com', 'https://accounts.google.com'].indexOf(String(j.iss)) < 0) return { ok: false, por: 'emisor' };
  if (!(Number(j.exp) * 1000 > Date.now())) return { ok: false, por: 'vencido' };
  if (!j.aud) return { ok: false, por: 'sin app' };
  return { ok: true, aud: String(j.aud) };
}

/* ── El paquete ── */
function vozChicoPaquete_() {
  var sp = PropertiesService.getScriptProperties(), todos = adminsOp_() || [], vistos = vozChicoVistos_(), por = {};
  var admins = todos.map(function (a) { return { email: String(a.email || '').toLowerCase(), alternos: a.alternos || [], nombre: a.nombre || '', principal: !!a.principal }; });
  todos.forEach(function (a) {
    if (!a.principal && !vistos[String(a.email || '').toLowerCase()]) return;
    var h = []; try { h = (fluidaHistoria_(a) || []).slice(-FLUIDA_HISTORIA_ * 2); } catch (e) { console.error('vozChico historia: ' + e); }
    var jf = null; try { jf = typeof jornadaFicha_ === 'function' ? jornadaFicha_(a, { canal: 'chico', sinHora: true }) : null; } catch (e) { console.error('vozChico jornada: ' + e); }   // la Conversación del día (jornada.js)
    por[String(a.email).toLowerCase()] = { amano: (jf ? jf.texto : '') + (typeof complChico_ === 'function' ? complChico_(a) : '') + vozChicoAmano_(a), historia: h };
  });
  var ident = ''; try { ident = almaIdentidad_(); } catch (e) {}
  return { v: 1, t: Date.now(), on: vozChicoOn_(), modelo: rapidoModelo_(), esfuerzo: 'low', pensar: typeof fluidaPensar_ === 'function' ? fluidaPensar_() : false, tz: CFG.TZ, identidad: ident, admins: admins, por: por,
    llave: sp.getProperty('ANTHROPIC_KEY') || '', login: sp.getProperty('LOGIN_SECRETO') || '' };
}
/* A la mano sin saber el tema: lo cercano de esa persona (corto + detalle) y las llegadas y salidas. Hora fija («dato de
   las 10:05»), nunca «hace N min» (el chico lo usa después). No cuenta como uso (AMANO_PRUEBA_). */
function vozChicoAmano_(adm) {
  if (!adm || typeof amanoOn_ !== 'function' || !amanoOn_()) return '';
  var antes = AMANO_PRUEBA_; AMANO_PRUEBA_ = true;
  try {
    var out = [], largo = 0;
    amanoCerca_(adm).forEach(function (x) {
      if (/\?$/.test(x.clave)) return;
      var p = amanoLeer_(x.clave); if (!amanoUsable_(p)) return;
      var b = p.titulo + ' (dato de las ' + amanoHoraTxt_(p.de) + '; ' + p.fuente + '): ' + p.corto + (p.detalle && p.detalle.length ? '\n' + p.detalle.join('\n') : '');
      if (largo + b.length > VOZ_CHICO_AMANO_MAX_) b = amanoCorta_(b, Math.max(0, VOZ_CHICO_AMANO_MAX_ - largo));
      if (b.length < 40) return;
      out.push(b); largo += b.length;
    });
    /* con las de anoche («ingresos de anoche», 25-nov-2026) y lo libre hoy y mañana («¿hay disponibilidad para hoy?»,
       compuerta de la voz híbrida, 30-nov-2026: el chico no tiene herramientas y lo pasaba a la secretaria) */
    var ls = ''; try { ls = typeof amlsBloque_ === 'function' ? amlsBloque_('llegadas y salidas de anoche, hoy y mañana, y lo libre') : ''; } catch (e) {}
    if (ls) out.push(ls.replace(/, hace \d+ min/, ''));
    if (!out.length) return '';
    return '\n\nA LA MANO (lo que el Hub dejó preparado, de la hora que dice; si tiene más de 15 min di de cuándo es):\n' + out.join('\n\n');
  } finally { AMANO_PRUEBA_ = antes; }
}
/* { correo: ms } de quien el chico vio sin paquete en los últimos días. */
function vozChicoVistos_(nuevos) {
  var sp = PropertiesService.getScriptProperties(), v = {}; try { v = JSON.parse(sp.getProperty('VOZ_CHICO_VISTOS') || '{}') || {}; } catch (e) {}
  var corte = Date.now() - VOZ_CHICO_VISTO_DIAS_ * 86400000, out = {};
  Object.keys(v).forEach(function (k) { if (Number(v[k]) >= corte) out[k] = Number(v[k]); });
  if (nuevos && nuevos.length) {
    nuevos.forEach(function (e) { e = String(e || '').toLowerCase().trim(); if (e && e.length < 200) out[e] = Date.now(); });
    try { sp.setProperty('VOZ_CHICO_VISTOS', JSON.stringify(out)); } catch (e) {}
  }
  return out;
}
/* La huella del paquete sin su hora: si no cambió, no se vuelve a mandar (salvo cada VOZ_CHICO_CADA_MIN_). */
function vozChicoHuella_(paq) {
  var x = Object.assign({}, paq, { t: 0 });
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(x), Utilities.Charset.UTF_8));
}

/* ── Empujar el paquete y traer la cola ── */
function vozChicoEmpujar_(forzar) {
  if (!vozChicoListo_()) return { ok: false, error: 'sin enlazar' };
  var c = CacheService.getScriptCache(), paq = vozChicoPaquete_(), h = vozChicoHuella_(paq);
  if (!forzar && h === c.get('vc_huella') && Date.now() - Number(c.get('vc_ult') || 0) < VOZ_CHICO_CADA_MIN_ * 60000) return vozChicoTibio_(c);
  var t0 = Date.now(), r = vozChicoPost_({ chico: 'paquete', paquete: paq }), ms = Date.now() - t0;
  if (r.ok) { try { c.put('vc_huella', h, 21600); c.put('vc_ult', String(Date.now()), 21600); } catch (e) {} vozChicoCola_(r); }
  vozChicoAnotar_({ ok: !!r.ok, ms: ms, error: r.error || '', v: r.v || 0, cola: (r.cola || []).length });
  return { ok: !!r.ok, ms: ms, error: r.error, v: r.v, cola: (r.cola || []).length };
}
/* Sin cambios que mandar: con la app de Alma abierta (vc_app_abierta, la ficha de antemano en voz.js) un GET liviano cada
   VOZ_CHICO_PING_MIN_ para que el chico no se enfríe. Guardia 7-dic-2026 (pc1796658549005): entre empujes (10 min) el chico
   se enfriaba y el primer turno pasaba de 3 s («Hub chico: no contestó en 3 s; sigue el Hub»). */
var VOZ_CHICO_PING_MIN_ = 4;
function vozChicoTibio_(c) {
  var out = { ok: true, sin_cambios: true };
  if (!c.get('vc_app_abierta') || Date.now() - Number(c.get('vc_ping') || 0) <= VOZ_CHICO_PING_MIN_ * 60000) return out;
  var t0 = Date.now();
  try { uf_(vozChicoProp_('VOZ_CHICO_URL'), { method: 'get', muteHttpExceptions: true, followRedirects: true }, 'Voz'); } catch (e) {}
  try { c.put('vc_ping', String(Date.now()), 600); } catch (e) {}
  out.ping = Date.now() - t0;
  return out;
}
function vozChicoPost_(cuerpo) {
  cuerpo.secreto = vozChicoProp_('VOZ_CHICO_SECRETO');
  try {
    var res = uf_(vozChicoProp_('VOZ_CHICO_URL'), { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, followRedirects: true, payload: JSON.stringify(cuerpo) }, 'Voz');
    var j = null; try { j = JSON.parse(res.getContentText()); } catch (e) {}
    return j || { ok: false, error: 'el chico respondió ' + res.getResponseCode() + ' sin JSON (¿falta vozChicoPermitir?)' };
  } catch (e) { return { ok: false, error: String((e && e.message) || e).slice(0, 160) }; }
}
/* La cola del chico: el uso de la IA a IA_USO (con su hora, por la cola de la voz rápida) y cada turno a voz_traza. */
function vozChicoCola_(r) {
  var antes = USO_LUEGO_; USO_LUEGO_ = true;
  try {
    (r.cola || []).forEach(function (x) {
      if (!x || typeof x !== 'object') return;
      if (x.uso) { try { registrarUso_({ app: 'ALMA', funcion: String(x.uso.funcion || 'Voz local · rápida (Hub chico)').slice(0, 80), modelo: String(x.uso.modelo || ''), usage: x.uso.usage || {}, ms: Number(x.uso.ms) || 0, ok: x.uso.ok !== false, t: x.t }); } catch (e) {} }
      if (x.turno) { try { calleTraza_('calle_rapida', x.turno, x.ok !== false); } catch (e) {} }
    });
  } finally { USO_LUEGO_ = antes; }
  if (r.faltan && r.faltan.length) vozChicoVistos_(r.faltan);
}
function vozChicoAnotar_(o) {
  try { o.t = new Date().toISOString(); PropertiesService.getScriptProperties().setProperty('VOZ_CHICO_ESTADO', JSON.stringify(o)); } catch (e) {}
}

/* procesarCola, cada minuto (una vez por minuto como mucho). */
function vozChicoSiToca_() {
  if (!vozChicoListo_()) return null;
  var c = CacheService.getScriptCache(); if (c.get('vc_t')) return null;
  c.put('vc_t', '1', 50);
  return vozChicoEmpujar_(false);
}
/* Después de cada turno de la voz local (vozLocal «turno»: la app no espera esta respuesta): lo que dijo la secretaria
   llega al chico antes del siguiente turno. A la respuesta le pone la URL del chico para la app. */
function vozChicoTrasTurno_(o) {
  o = o || {};
  try { o.chico = vozChicoUrlApp_(); if (o.chico) vozChicoEmpujar_(false); } catch (e) { console.error('vozChicoTrasTurno_: ' + e); }
  return o;
}

/* ── Robots ── */
function vozChicoEstado_() {
  var e = {}; try { e = JSON.parse(vozChicoProp_('VOZ_CHICO_ESTADO') || '{}') || {}; } catch (x) {}
  var url = vozChicoProp_('VOZ_CHICO_URL'), ping = null;
  if (url) { try { var t0 = Date.now(), r = uf_(url, { muteHttpExceptions: true, followRedirects: true }, 'Voz'), j = null; try { j = JSON.parse(r.getContentText()); } catch (x) {}
    ping = { ms: Date.now() - t0, codigo: r.getResponseCode(), chico: !!(j && j.chico), v: j && j.v }; } catch (x) { ping = { error: String(x).slice(0, 120) }; } }
  return { ok: true, url: url, enlazado: !!vozChicoProp_('VOZ_CHICO_SECRETO'), enlace: vozChicoProp_('VOZ_CHICO_ENLACE'), on: vozChicoOn_(), app_usa: vozChicoUrlApp_() ? 'chico' : 'hub',
    ultimo_empuje: e, ping: ping, vistos: Object.keys(vozChicoVistos_()).length };
}
/* { url? (la del chico, del resumen del Traslado), on? (false = todo al Hub grande al instante), olvidar? (otro chico) } */
function vozChicoRobot_(b) {
  b = b || {};
  var sp = PropertiesService.getScriptProperties(), hecho = [];
  if (b.olvidar) { ['VOZ_CHICO_URL', 'VOZ_CHICO_SECRETO', 'VOZ_CHICO_AUD', 'VOZ_CHICO_ENLACE'].forEach(function (k) { sp.deleteProperty(k); }); hecho.push('olvidado'); }
  if (b.url != null && b.url !== '') {
    if (!VOZ_CHICO_URL_RE_.test(String(b.url))) return { ok: false, error: 'url (una /exec de Apps Script)' };
    if (String(b.url) !== sp.getProperty('VOZ_CHICO_URL')) { sp.setProperty('VOZ_CHICO_URL', String(b.url)); hecho.push('url'); }
  }
  if (b.on != null) { sp.setProperty('VOZ_CHICO_ON', b.on === false || String(b.on) === '0' || String(b.on) === 'false' ? '0' : '1'); hecho.push('on=' + sp.getProperty('VOZ_CHICO_ON')); }
  vozChicoOlvidarCache_();
  var emp = vozChicoListo_() ? vozChicoEmpujar_(true) : null;   // el chico se entera ya (apagado: on false)
  return { ok: true, hecho: hecho, empuje: emp, estado: vozChicoEstado_() };
}
/* Robot voz_chico_medir { textos?, veces? }: ida y vuelta Hub → chico → Hub de la respuesta rápida como el principal (en
   especulativo, no guarda nada) y lo que tardó adentro; también el ping (arranque del chico, sin hacer nada). Sin textos. */
function vozChicoMedir_(b) {
  b = b || {};
  if (!vozChicoListo_()) return { ok: false, error: 'sin enlazar' };
  var url = vozChicoProp_('VOZ_CHICO_URL'), veces = Math.max(1, Math.min(5, Number(b.veces) || 2)), pings = [], vueltas = [];
  for (var i = 0; i < veces; i++) {
    var t0 = Date.now(); try { uf_(url, { muteHttpExceptions: true, followRedirects: true }, 'Voz'); } catch (e) {} pings.push(Date.now() - t0);
    var t1 = Date.now(), r = vozChicoPost_({ chico: 'medir', textos: Array.isArray(b.textos) ? b.textos.slice(0, 4) : undefined });
    vueltas.push({ ida_vuelta_ms: Date.now() - t1, ok: !!r.ok, error: r.error, medidas: r.medidas });
  }
  return { ok: true, ping_ms: pings, vueltas: vueltas };
}
