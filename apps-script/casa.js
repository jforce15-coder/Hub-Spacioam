/* ═══ CASA · EL PUENTE A GOOGLE HOME (Juan, 28-nov-2026, #1132) ═══════════════════════════════════════════════════════
   Prender y apagar cosas de la casa (luces, enchufes, la tele, el aire) desde la app de Alma, el Kindle y el chat de Alma,
   gratis y sin jailbreak. El Hub no habla con Google Home: le firma un comando al **puente de la casa** (Cloud Run
   «puente-casa», trabajos/puente-casa/) y el puente se lo escribe al Asistente de Google por texto con la cuenta de Google
   de la casa (Juan, 28-nov-2026: la cuenta exclusiva de la casa que ya usa en Google Home, nunca la personal).
   · Lista cerrada: la hoja privada CASA (comando_id, etiqueta, frase, sala) que solo edita el administrador principal en
     Ajustes → Casa (alma/casa.html). La app, el Kindle y Alma mandan solo un comando_id; la frase sale de la hoja, nunca de
     lo que llega. Cada frase pasa por casaFraseMotivo_ al guardarse (las reglas de CASA_REGLAS_, la misma copia que
     trabajos/puente-casa/frases.json) y el puente la vuelve a revisar. Nunca hay texto libre hacia el Asistente.
   · Firma: cada pedido al puente lleva su hora, un número de un solo uso y la firma HMAC-SHA256 con la llave del puente
     (CASA_PUENTE_TOKEN, Ajustes → Llaves; la misma está en Secret Manager). La dirección del puente es CASA_PUENTE_URL
     (también en Ajustes → Llaves) y solo vale si es un puente-casa-….run.app.
   · Registro: cada comando deja su fila en CASA_REGISTRO (fecha, quién, canal, comando_id, resultado, la respuesta corta
     del Asistente). Nada de huéspedes.
   · Prueba de vida semanal (casaVidaSiToca_, desde aprender() cada hora): los lunes desde las 10 el Hub le pide al puente
     que renueve el acceso con la llave de la casa, sin mandar ningún comando; si dejó de servir, le avisa a Juan en
     Pendientes una sola vez hasta que vuelva a servir.
   · Solo el administrador principal: en la app con su sesión verificada (llavesAdmin_), en el chat (esAdminPrincipal_) y
     en el Kindle con una llave del dispositivo que él aprobó. Los botones del Kindle llevan el boleto de botones.
   Check: .github/casa.js (y las pruebas del puente: trabajos/puente-casa/test_main.py). */

var CASA_TAB_ = 'CASA', CASA_CAB_ = ['comando_id', 'etiqueta', 'frase', 'sala', 'actualizado', 'por'];
var CASA_REG_TAB_ = 'CASA_REGISTRO', CASA_REG_CAB_ = ['fecha', 'quien', 'canal', 'comando_id', 'resultado', 'detalle'];
var CASA_MAX_ = 40, CASA_CACHE_S_ = 600, CASA_CACHE_K_ = 'casa_lista_v1', CASA_REG_MAX_ = 2000;
var CASA_POR_HORA_ = 60;                     // comandos por hora como mucho (todos los canales)
var CASA_FICHA_S_ = 600;                     // el boleto de botones del Kindle vale 10 min y una sola vez
var CASA_URL_RX_ = /^https:\/\/puente-casa-[a-z0-9-]+(\.[a-z0-9-]+)*\.run\.app$/;
var CASA_ID_RX_ = /^[a-z0-9_]{2,40}$/;
/* La copia de trabajos/puente-casa/frases.json (la revisa .github/casa.js): qué frase puede llegar al Asistente. */
var CASA_REGLAS_ = {
  largo_min: 6, largo_max: 80,
  verbos: ['enciende', 'prende', 'apaga', 'sube', 'baja', 'pon', 'cambia', 'ajusta', 'activa', 'desactiva', 'abre', 'cierra', 'para', 'pausa', 'detén', 'reanuda', 'silencia'],
  prohibidas: ['llama', 'llamar', 'llámale', 'marca', 'mensaje', 'mensajes', 'envía', 'manda', 'mándale', 'escribe', 'compra', 'comprar', 'pide', 'pedido', 'paga', 'pago',
    'transmite', 'difunde', 'anuncia', 'recuérdame', 'recordatorio', 'alarma', 'alarmas', 'temporizador', 'busca', 'dime', 'lee', 'correo', 'whatsapp', 'sms',
    'contraseña', 'clave', 'código', 'pin', 'puerta', 'puertas', 'cerradura', 'cerraduras', 'chapa', 'desbloquea', 'bloquea', 'seguro', 'cámara', 'cámaras',
    'timbre', 'garaje', 'portón', 'olvida', 'borra', 'elimina', 'cuenta', 'rutina', 'rutinas']
};
var CASA_RESULTADOS_ = { hecho: 'Listo', no_cumplido: 'El Asistente dijo que no pudo', sin_confirmar: 'Se mandó; el Asistente no lo confirmó' };
var CASA_ERRORES_ = {
  sin_autorizar: 'Falta autorizar la cuenta de la casa: Ajustes → Casa → «Autorizar con la cuenta de la casa».',
  llave_vencida: 'La llave de la casa dejó de servir: vuelve a autorizar en Ajustes → Casa.',
  sin_alcance: 'La cuenta de la casa no dio el permiso del Asistente: vuelve a autorizar en Ajustes → Casa.',
  falta_cliente: 'Falta el cliente OAuth en Secret Manager (casa-oauth-cliente): es un paso de la guía.',
  firma: 'El puente no reconoció la firma del Hub: revisa que CASA_PUENTE_TOKEN sea la misma llave que la de Secret Manager.',
  hora: 'El puente no aceptó la hora del pedido. Intenta de nuevo.',
  repetido: 'El puente ya había recibido ese pedido.',
  frase_no_permitida: 'El puente no aceptó esa frase. Cámbiala en Ajustes → Casa.',
  asistente: 'El Asistente de Google no respondió. Intenta de nuevo en un momento.'
};

/* ── Piezas ── */
function casaNormal_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
var CASA_VERBOS_N_ = null, CASA_PROHIBIDAS_N_ = null;
/* '' si la frase puede ir al Asistente; si no, por qué no, en simple (las mismas reglas que frase_motivo del puente). */
function casaFraseMotivo_(frase) {
  if (typeof frase !== 'string') return 'Falta la frase.';
  if (!CASA_VERBOS_N_) { CASA_VERBOS_N_ = CASA_REGLAS_.verbos.map(casaNormal_); CASA_PROHIBIDAS_N_ = CASA_REGLAS_.prohibidas.map(casaNormal_); }
  var f = frase.trim().replace(/ +/g, ' ');
  if (f !== frase.trim() || f.length < CASA_REGLAS_.largo_min || f.length > CASA_REGLAS_.largo_max) return 'La frase va de ' + CASA_REGLAS_.largo_min + ' a ' + CASA_REGLAS_.largo_max + ' letras, en una sola línea.';
  if (!/^[a-z0-9áéíóúüñ ,.%°'\-]+$/.test(f.toLowerCase())) return 'La frase lleva solo letras, números, espacios y , . % ° \' -';
  var pal = casaNormal_(f).split(/[^a-z0-9]+/).filter(function (p) { return p; });
  if (pal.length < 2 || CASA_VERBOS_N_.indexOf(pal[0]) < 0) return 'La frase empieza con: ' + CASA_REGLAS_.verbos.join(', ') + '.';
  var mala = pal.filter(function (p) { return CASA_PROHIBIDAS_N_.indexOf(p) >= 0; })[0];
  if (mala) return 'La frase no puede decir «' + mala + '»: nada de llamadas, mensajes, compras, puertas, cerraduras, alarmas, cámaras ni rutinas.';
  return '';
}
function casaHex_(b) { return b.map(function (x) { return ('0' + ((x + 256) % 256).toString(16)).slice(-2); }).join(''); }
/* La firma que revisa el puente (firmar en main.py): HMAC-SHA256 de «v1» y las partes, separadas por saltos de línea. */
function casaFirma_(clave, partes) {
  return casaHex_(Utilities.computeHmacSha256Signature(['v1'].concat(partes.map(String)).join('\n'), String(clave), Utilities.Charset.UTF_8));
}
function casaNonce_() { return Utilities.getUuid().replace(/-/g, ''); }
function casaTexto_(t, n) { return String(t == null ? '' : t).replace(/[<>\n\r\t|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
/* La sala, solo con lo que acepta el puente (SALA_RX de main.py): letras, números, espacios y , . ' - */
function casaSala_(t) { return casaTexto_(t, 30).replace(/[^A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ ,.'\-]/g, '').replace(/\s+/g, ' ').trim(); }
function casaId_(sala, etiqueta) {
  var b = casaNormal_((sala ? sala + ' ' : '') + etiqueta).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 36);
  return b.length >= 2 ? b : 'comando';
}
/* La dirección y la llave del puente (Ajustes → Llaves). falta: qué falta, en simple. */
function casaConfig_() {
  var p = PropertiesService.getScriptProperties(), url = String(p.getProperty('CASA_PUENTE_URL') || '').trim().replace(/\/+$/, ''), tok = String(p.getProperty('CASA_PUENTE_TOKEN') || '').trim();
  var falta = !url ? 'Falta la dirección del puente: guárdala en Ajustes → Llaves (CASA_PUENTE_URL).'
    : !CASA_URL_RX_.test(url) ? 'La dirección del puente no es la del servicio puente-casa (termina en .run.app). Revísala en Ajustes → Llaves.'
    : tok.length < 32 ? 'Falta la llave del puente: guárdala en Ajustes → Llaves (CASA_PUENTE_TOKEN).' : '';
  return { url: url, token: tok, listo: !falta, falta: falta, url_puesta: !!url, token_puesto: tok.length >= 32 };
}
function casaPrincipal_() { var l = []; try { l = adminsOp_() || []; } catch (e) {} return l.filter(function (a) { return a && a.principal; })[0] || null; }

/* ── La hoja CASA ── */
function casaHoja_() { return hojaCrear_(CASA_TAB_, CASA_CAB_); }
/* La lista (10 min en la caché; fresco = desde la hoja). Una fila que no pasa las reglas no sale. */
function casaLeer_(fresco) {
  var c = CacheService.getScriptCache();
  if (!fresco) { try { var g = JSON.parse(c.get(CASA_CACHE_K_) || 'null'); if (Array.isArray(g)) return g; } catch (e) {} }
  var sh = casaHoja_(), n = sh.getLastRow(), out = [], vistos = {};
  if (n >= 2) sh.getRange(2, 1, n - 1, 4).getValues().forEach(function (v) {
    var x = { comando_id: String(v[0] || '').trim(), etiqueta: casaTexto_(String(v[1] || '').replace(/^'/, ''), 40), frase: String(v[2] || '').replace(/^'/, '').trim(), sala: casaSala_(String(v[3] || '').replace(/^'/, '')) };
    if (!CASA_ID_RX_.test(x.comando_id) || vistos[x.comando_id] || !x.etiqueta || casaFraseMotivo_(x.frase) || out.length >= CASA_MAX_) return;
    vistos[x.comando_id] = 1; out.push(x);
  });
  try { c.put(CASA_CACHE_K_, JSON.stringify(out), CASA_CACHE_S_); } catch (e) {}
  return out;
}
function casaOpciones_(l) { return (l || []).map(function (x) { return x.etiqueta + (x.sala ? ' · ' + x.sala : ''); }); }
function casaRegistrar_(quien, canal, id, resultado, detalle) {
  try {
    var sh = hojaCrear_(CASA_REG_TAB_, CASA_REG_CAB_);
    sh.appendRow([Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm:ss'), celdaTexto_(casaTexto_(quien, 60)), canal, id, resultado, celdaTexto_(casaTexto_(detalle, 160))]);
    if (sh.getLastRow() > CASA_REG_MAX_ + 200) sh.deleteRows(2, 200);
  } catch (e) { console.error('casaRegistrar_: ' + e); }
}

/* ── Hablar con el puente ── */
function casaPedir_(cfg, ruta, cuerpo) {
  var r = uf_(cfg.url + ruta, { method: 'post', contentType: 'application/json', payload: JSON.stringify(cuerpo), muteHttpExceptions: true, followRedirects: false });
  var j = null; try { j = JSON.parse(r.getContentText() || 'null'); } catch (e) {}
  return { code: r.getResponseCode(), json: j || {} };
}
/* El comando de la lista con ese id → el puente. quien: el nombre de quien lo pidió (o «Kindle · …»); canal: app, kindle o
   chat. La frase siempre sale de la hoja: lo que llega del canal es solo el id. */
function casaEjecutar_(quien, canal, id) {
  id = String(id || '').trim();
  var l = casaLeer_(), c = l.filter(function (x) { return x.comando_id === id; })[0];
  if (!c) return { ok: false, error: 'Ese comando no está en la lista de Casa.', opciones: casaOpciones_(l) };
  return casaMandar_(quien, canal, c);
}
/* Un comando ya armado { comando_id, etiqueta, sala, frase } → el puente, con el freno de 1 s, el tope por hora, la firma y
   el registro. Lo usan casaEjecutar_ (la hoja CASA) y casaDispEjecutar_ (las plantillas de los dispositivos,
   casadispositivos.js). La frase vuelve a pasar sus reglas aquí: nunca sale una que no las pase. */
function casaMandar_(quien, canal, c) {
  if (!c || !CASA_ID_RX_.test(String(c.comando_id || '')) || casaFraseMotivo_(c.frase)) return { ok: false, error: 'Esa frase no pasa las reglas de Casa.' };
  var cfg = casaConfig_(); if (!cfg.listo) return { ok: false, error: cfg.falta };
  var cache = CacheService.getScriptCache();
  if (cache.get('casa_freno')) return { ok: false, error: 'Espera un segundo entre un comando y otro.' };
  var hora = Number(cache.get('casa_hora') || 0);
  if (hora >= CASA_POR_HORA_) return { ok: false, error: 'Ya van ' + CASA_POR_HORA_ + ' comandos en una hora. Prueba en un rato.' };
  cache.put('casa_freno', '1', 2); cache.put('casa_hora', String(hora + 1), 3600);
  var ts = Math.floor(Date.now() / 1000), n = casaNonce_(), r;
  try {
    r = casaPedir_(cfg, '/comando', { v: 1, ts: ts, nonce: n, comando_id: c.comando_id, sala: c.sala, frase: c.frase, firma: casaFirma_(cfg.token, ['comando', ts, n, c.comando_id, c.sala, c.frase]) });
  } catch (e) { r = { code: 0, json: { error: 'red' } }; console.error('casaEjecutar_: ' + e); }
  var j = r.json || {}, out;
  if (r.code === 200 && j.ok && CASA_RESULTADOS_[j.resultado]) out = { ok: true, comando_id: c.comando_id, etiqueta: c.etiqueta, sala: c.sala, resultado: j.resultado, texto: CASA_RESULTADOS_[j.resultado], respuesta: casaTexto_(j.respuesta, 160) };
  else out = { ok: false, comando_id: c.comando_id, etiqueta: c.etiqueta, error: CASA_ERRORES_[j.error] || (r.code ? 'El puente respondió ' + r.code + '. Intenta de nuevo.' : 'No pude hablar con el puente de la casa. Intenta de nuevo.') };
  casaRegistrar_(quien, canal, c.comando_id, out.ok ? out.resultado : 'error: ' + (j.error || r.code), out.ok ? out.respuesta : '');
  return out;
}

/* ── Prueba de vida (semanal y «Probar la llave») ── */
function casaVida_(origen) {
  var cfg = casaConfig_(); if (!cfg.listo) return { ok: false, error: cfg.falta };
  var ts = Math.floor(Date.now() / 1000), n = casaNonce_(), r;
  try { r = casaPedir_(cfg, '/vida', { v: 1, ts: ts, nonce: n, firma: casaFirma_(cfg.token, ['vida', ts, n]) }); }
  catch (e) { r = { code: 0, json: { error: 'red' } }; }
  var j = r.json || {}, sirve = r.code === 200 && j.ok === true && j.autorizado === true;
  var error = sirve ? '' : (CASA_ERRORES_[j.error] || (r.code ? 'El puente respondió ' + r.code + '.' : 'No pude hablar con el puente de la casa.'));
  var P = PropertiesService.getScriptProperties(), v = { t: Date.now(), ok: sirve, error: error, origen: origen || '' };
  P.setProperty('CASA_VIDA', JSON.stringify(v));
  if (sirve) P.deleteProperty('CASA_VIDA_AVISADO');
  else if (origen === 'semanal' && !P.getProperty('CASA_VIDA_AVISADO')) {
    P.setProperty('CASA_VIDA_AVISADO', String(Date.now()));
    casaAvisar_(error);
  }
  return { ok: sirve, error: error, vida: casaVidaVista_(v) };
}
function casaVidaVista_(v) { return v && v.t ? { fecha: Utilities.formatDate(new Date(Number(v.t)), CFG.TZ, 'yyyy-MM-dd HH:mm'), ok: !!v.ok, error: String(v.error || '') } : null; }
/* A Juan en Pendientes, sin pasar por el clasificador (el texto ya es fijo). */
function casaAvisar_(error) {
  var adm = casaPrincipal_(); if (!adm || typeof pendAvisar_ !== 'function') return false;
  var aviso = 'La llave de la casa dejó de servir, así que Alma y el Kindle no pueden prender ni apagar nada. Vuelve a autorizar en Ajustes → Casa.';
  return pendAvisar_(adm, aviso + (error ? '\n\n' + error : ''), { origen: 'casa', clasif: { tipo: 'atencion', area: 'proposito', proyecto: 'Casa', titulo: 'La llave de la casa dejó de servir',
    resumen: 'Hay que volver a autorizar la cuenta de la casa en Ajustes → Casa.', aviso: aviso, acciones: [{ texto: 'Abrir Casa', url: 'https://hub.spacioam.com/alma/casa.html' }], importancia: 2 } });
}
/* Desde aprender() (cada hora): los lunes desde las 10 de Guatemala, una vez. Sin puente configurado no hace nada. */
function casaVidaSiToca_() {
  if (!casaConfig_().listo) return false;
  var P = PropertiesService.getScriptProperties(), ahora = new Date(), tz = CFG.TZ;
  if (Utilities.formatDate(ahora, tz, 'u') !== '1' || Number(Utilities.formatDate(ahora, tz, 'H')) < 10) return false;
  var hoy = Utilities.formatDate(ahora, tz, 'yyyy-MM-dd'); if (P.getProperty('CASA_VIDA_DIA') === hoy) return false;
  P.setProperty('CASA_VIDA_DIA', hoy);
  casaVida_('semanal');
  return true;
}

/* ── Ajustes → Casa (alma/casa.html): solo el administrador principal con su sesión verificada ── */
function casaListaApi_(ses) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal ve Casa.' };
  var cfg = casaConfig_(), v = null; try { v = JSON.parse(PropertiesService.getScriptProperties().getProperty('CASA_VIDA') || 'null'); } catch (e) {}
  var reg = [], sh = null; try { sh = hojaCrear_(CASA_REG_TAB_, CASA_REG_CAB_); } catch (e) {}
  if (sh && sh.getLastRow() >= 2) {
    var n = sh.getLastRow(), desde = Math.max(2, n - 14);
    reg = sh.getRange(desde, 1, n - desde + 1, CASA_REG_CAB_.length).getDisplayValues().reverse().map(function (r) { return { fecha: r[0], quien: String(r[1]).replace(/^'/, ''), canal: r[2], comando_id: r[3], resultado: r[4], detalle: String(r[5]).replace(/^'/, '') }; });
  }
  return { ok: true, puente: { listo: cfg.listo, falta: cfg.falta, url_puesta: cfg.url_puesta, token_puesto: cfg.token_puesto }, vida: casaVidaVista_(v),
    comandos: casaLeer_(true), registro: reg, max: CASA_MAX_, verbos: CASA_REGLAS_.verbos };
}
/* { comandos: [{ comando_id?, etiqueta, frase, sala }] } → reemplaza la lista entera. Si una fila no pasa, no se guarda nada. */
function casaGuardarApi_(ses, b) {
  var adm = llavesAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal cambia Casa.' };
  var l = b && Array.isArray(b.comandos) ? b.comandos : null;
  if (!l) return { ok: false, error: 'Falta la lista.' };
  if (l.length > CASA_MAX_) return { ok: false, error: 'Caben ' + CASA_MAX_ + ' comandos como mucho.' };
  var out = [], ids = {};
  for (var i = 0; i < l.length; i++) {
    var x = l[i] || {}, et = casaTexto_(x.etiqueta, 40), sala = casaSala_(x.sala), frase = String(x.frase == null ? '' : x.frase).trim().replace(/\s+/g, ' ');
    var cual = 'Fila ' + (i + 1) + (et ? ' («' + et + '»)' : '') + ': ';
    if (!et) return { ok: false, error: cual + 'falta la etiqueta (lo que dice el botón).' };
    var mot = casaFraseMotivo_(frase); if (mot) return { ok: false, error: cual + mot };
    var id = CASA_ID_RX_.test(String(x.comando_id || '')) ? String(x.comando_id) : casaId_(sala, et), base = id;
    for (var k = 2; ids[id]; k++) id = base.slice(0, 36) + '_' + k;
    ids[id] = 1; out.push({ comando_id: id, etiqueta: et, frase: frase, sala: sala });
  }
  var sh = casaHoja_(), n = sh.getLastRow(), quien = adm.nombre || adm.email, ahora = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm');
  if (n >= 2) sh.getRange(2, 1, n - 1, CASA_CAB_.length).clearContent();
  if (out.length) sh.getRange(2, 1, out.length, CASA_CAB_.length).setValues(celdaSegura_(out.map(function (x) { return [x.comando_id, celdaTexto_(x.etiqueta), celdaTexto_(x.frase), celdaTexto_(x.sala), ahora, celdaTexto_(quien)]; }), true));
  try { CacheService.getScriptCache().remove(CASA_CACHE_K_); } catch (e) {}
  try { hoja_(CFG.TAB_LOG).appendRow([Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm:ss'), '', '', 'CASA', 'Lista de Casa guardada desde Ajustes', '', '', '', '', 'casa: ' + out.length + ' comandos · por ' + quien]); } catch (e) { console.error('log casa: ' + e); }
  return casaListaApi_(ses);
}
/* { comando_id } → el puente. Nunca lee una frase del cuerpo. */
function casaComandoApi_(ses, b) {
  var adm = llavesAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal manda comandos a la casa.' };
  return casaEjecutar_(adm.nombre || adm.email, 'app', b && b.comando_id);
}
/* El enlace a /autorizar del puente, firmado y con su hora (vale 15 min): Juan lo abre y elige la cuenta de la casa. */
function casaAutorizarApi_(ses) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal autoriza la casa.' };
  var cfg = casaConfig_(); if (!cfg.listo) return { ok: false, error: cfg.falta };
  var ts = Math.floor(Date.now() / 1000), n = casaNonce_();
  return { ok: true, url: cfg.url + '/autorizar?p=' + ts + '.' + n + '.' + casaFirma_(cfg.token, ['autorizar', ts, n]), vale_min: 15 };
}
function casaVidaApi_(ses) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal prueba la llave de la casa.' };
  return casaVida_('app');
}
/* Robot casa_estado: solo si está listo, cuántos comandos y dispositivos hay, si el puente ya dice el estado (/estado) y la
   última prueba de vida (sin llaves ni direcciones). */
function casaEstadoRobot_() {
  var cfg = casaConfig_(), v = null; try { v = JSON.parse(PropertiesService.getScriptProperties().getProperty('CASA_VIDA') || 'null'); } catch (e) {}
  var n = 0, nd = 0; try { n = casaLeer_().length; } catch (e) {}
  try { nd = typeof casaDispLeer_ === 'function' ? casaDispLeer_().length : 0; } catch (e) {}
  var sinEstado = false; try { sinEstado = !!CacheService.getScriptCache().get('casa_sin_estado'); } catch (e) {}
  return { ok: true, listo: cfg.listo, url_puesta: cfg.url_puesta, token_puesto: cfg.token_puesto, comandos: n, dispositivos: nd, estado_real: !sinEstado, vida: casaVidaVista_(v) };
}

/* ── Herramienta casa_comando del chat de Alma (agente.js): solo con el principal y solo un comando de la lista ── */
function casaHerramienta_(adm, inp) {
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal manda comandos a la casa.' };
  var l = casaLeer_(); if (!l.length) return { ok: false, error: 'Todavía no hay comandos de Casa: se escriben en Ajustes → Casa.' };
  var q = String((inp && inp.comando) || '').trim();
  if (!q) return { ok: true, comandos: casaOpciones_(l) };
  var nq = casaNormal_(q).replace(/[^a-z0-9]+/g, ' ').trim(), palabras = nq.split(' ').filter(function (p) { return p.length > 2; });
  var de = function (x) { return casaNormal_(x.etiqueta + ' ' + x.sala).replace(/[^a-z0-9]+/g, ' ').trim(); };
  var exacto = l.filter(function (x) { return x.comando_id === q || casaNormal_(x.etiqueta).replace(/[^a-z0-9]+/g, ' ').trim() === nq || de(x) === nq; });
  var c = exacto.length === 1 ? exacto : l.filter(function (x) { var t = ' ' + de(x) + ' '; return palabras.length && palabras.every(function (p) { return t.indexOf(' ' + p) >= 0; }); });
  if (c.length !== 1) return { ok: false, error: c.length ? 'Hay más de un comando así: dime cuál.' : 'Ese comando no está en la lista de Casa.', opciones: casaOpciones_(c.length ? c : l) };
  return casaEjecutar_(adm.nombre || adm.email, 'chat', c[0].comando_id);
}

/* ── La pantalla Casa del Kindle (kdlVer_ de kindle.js la llama con el dispositivo ya revisado) ──
   Los botones llevan el boleto de botones de esta pantalla (8 letras, 10 min, de un solo uso, atado a la huella de ese
   Kindle: como la Música, kindlemusica.js) y el número del botón: ?ver=casa&i=número&t=boleto. El Hub busca el
   comando_id por ese número en lo que la pantalla mostró; la frase nunca viaja ni se muestra. Solo un Kindle que aprobó
   el administrador principal de hoy (kdlMusicaDeJuan_, kindlemusica.js). */
function kdlCasaBoleto_(d, l) {
  var t = Utilities.getUuid().replace(/-/g, '').slice(0, 8).toLowerCase();
  CacheService.getScriptCache().put('kdl_ct_' + t, JSON.stringify({ h: d.huella, c: l.map(function (x) { return x.comando_id; }) }), CASA_FICHA_S_);
  return t;
}
/* Un toque → el aviso que se ve arriba. */
function kdlCasaToque_(c, d) {
  var t = String(c.t || ''), i = /^\d{1,2}$/.test(String(c.i || '')) ? Number(c.i) : -1;
  if (!/^[a-f0-9]{8}$/.test(t) || i < 0) return 'Ese botón ya no vale. Tócalo otra vez.';
  var cache = CacheService.getScriptCache(), k = 'kdl_ct_' + t, b = null;
  try { b = JSON.parse(cache.get(k) || 'null'); } catch (e) {}
  try { cache.remove(k); } catch (e) {}
  var id = b && b.h === d.huella && Array.isArray(b.c) ? b.c[i] : '';
  if (!id || !CASA_ID_RX_.test(String(id))) return 'Ese botón ya se usó o venció. Tócalo otra vez.';
  var r = casaEjecutar_('Kindle · ' + d.nombre, 'kindle', id);
  return r.ok ? r.etiqueta + (r.sala ? ' (' + r.sala + ')' : '') + ': ' + r.texto + '.' : (r.etiqueta ? r.etiqueta + ': ' : '') + r.error;
}
function kdlCasa_(c, d) {
  var deJuan = typeof kdlMusicaDeJuan_ === 'function' && kdlMusicaDeJuan_(kdlPrincipal_(), d);
  if (!deJuan) return kdlDoc_(c, { titulo: 'Casa', filas: [{ tipo: 'aviso', a: 'Casa es del administrador principal: este Kindle no la usa.' }], pie: { volver: true } });
  var filas = [], aviso = c.t ? kdlCasaToque_(c, d) : '', l = [];
  try { l = casaLeer_(); } catch (e) { console.error('kdlCasa_: ' + e); }
  if (aviso) filas.push({ tipo: 'aviso', a: aviso });
  if (!casaConfig_().listo) filas.push({ tipo: 'aviso', a: 'El puente de la casa todavía no está listo: se termina en la app de Alma, Ajustes → Casa.' });
  if (!l.length) filas.push({ tipo: 'vacio', a: 'Todavía no hay botones. Se agregan en la app de Alma: Ajustes → Casa.' });
  var t = l.length ? kdlCasaBoleto_(d, l) : '', salas = [], por = {};
  l.forEach(function (x, i) { var s = x.sala || 'Casa'; if (!por[s]) { por[s] = []; salas.push(s); } por[s].push(i); });
  salas.forEach(function (s) {
    filas.push({ tipo: 'sec', a: s });
    por[s].forEach(function (i) {
      filas.push({ tipo: 'html', alto: 1.3, html: '<a class="btn" id="k-casa-' + i + '" href="' + kdlEsc_(kdlUrl_({ ver: 'casa', i: i, t: t })) + '">' + kdlEsc_(l[i].etiqueta) + '</a>' });
    });
  });
  return kdlDoc_(c, { titulo: 'Casa', filas: filas, pie: { volver: true, ver: 'casa' } });
}
