/* ═══ LA ESCALERA DE LA IA (Juan, 3-dic-2026: «Hagamos la escalera») ═══════════════════════════════════════════════
   Antes cada llamada a Claude iba directo a api.anthropic.com y, si fallaba (Anthropic caído o saturado, se acabó el saldo,
   el límite de uso, la llave), Alma se quedaba sin cabeza. Ahora TODAS las llamadas de mensajes pasan por aquí
   (iaMensajes_) y suben por una escalera:
     1. Claude directo (ANTHROPIC_KEY), como siempre.
     2. El MISMO Claude por Google Cloud (Vertex AI), con la cuenta de servicio que ya usa el cerebro (BQ_CUENTA y
        BQ_PROYECTO, cerebro.js): ninguna llave nueva, otra cuenta y otro cobro, otros servidores. Misma Alma, mismas
        herramientas: el cuerpo es el de la API de Claude con tres ajustes (iaCuerpoVertex_).
     3. Modo mínimo honesto: si los dos fallan, el chat no se queda mudo: Alma lo dice, guarda el pedido (IA_COLA) y lo
        termina sola cuando vuelve (iaColaRetomar, un disparador); el resultado llega a Pendientes como lo de segundo plano.
     Más adelante (el Mac mini): un peldaño local con modelos gratuitos. Gemini no entra (Juan, 3-dic-2026).
   Interruptor: 3 fallos del peldaño 1 en 5 min → 10 min directo al peldaño 2 (sin esperar el fallo cada vez).
   Qué peldaño contestó queda anotado: IA_ESCALERA_HOY (contadores del día y el último desvío) y el robot
   ia_escalera_estado; ia_escalera_probar prueba el peldaño 2 de verdad. Que nadie llame a api.anthropic.com/v1/messages
   por fuera de este archivo lo revisa .github/ia-escalera.js (corre en estandares.yml).
   Ajustes (Propiedades del script, todos opcionales): IA_VERTEX_REGION (global de fábrica), IA_VERTEX_MODELOS (JSON
   { «modelo de Claude»: «modelo en Vertex» } si alguno se llama distinto), IA_RESPALDO = 0 apaga el peldaño 2. */
var IA_URL_ = 'https://api.anthropic.com/v1/messages';
var IA_FALLOS_N_ = 3, IA_FALLOS_VENTANA_S_ = 300, IA_DESVIO_S_ = 600, IA_CAIDO_S_ = 600, IA_VERTEX_MAL_S_ = 1800;
var IA_VERTEX_VERSION_ = 'vertex-2023-10-16';
var IA_COLA_MAX_ = 10, IA_COLA_HORAS_ = 6, IA_COLA_ESPERA_MIN_ = 10, IA_COLA_POR_VEZ_ = 3;
var IA_SIN_CEREBRO_ = 'Ahora mismo mi inteligencia no responde: ni la principal ni la de respaldo. Guardé tu pedido y lo termino en cuanto vuelva; el resultado te llega al Centro de mando.';
var IA_ULTIMO_ = null;   // { peldano, codigo } de la última llamada de esta ejecución (lo leen el chat y el robot)

/* ¿Este fallo del peldaño 1 se arregla subiendo al 2? Sí: sin red (0), la llave (401, 403), el límite (429), Anthropic
   caído o saturado (5xx, 529) y el saldo (400 que habla de crédito o cobro). No: un pedido mal armado (400, 404, 413):
   fallaría igual en Google. */
function iaCaeAlRespaldo_(codigo, texto) {
  codigo = Number(codigo) || 0;
  if (codigo === 0 || codigo === 401 || codigo === 403 || codigo === 408 || codigo === 429 || codigo === 529 || codigo >= 500) return true;
  return codigo === 400 && /credit balance|billing|saldo/i.test(String(texto || ''));
}
function iaCache_() { try { return CacheService.getScriptCache(); } catch (e) { return null; } }
function iaDesviado_() { var c = iaCache_(); return !!(c && c.get('ia_desvio')); }
function iaCaido_() { var c = iaCache_(); return !!(c && c.get('ia_caido')); }
function iaRespaldoPrendido_() { try { return PropertiesService.getScriptProperties().getProperty('IA_RESPALDO') !== '0'; } catch (e) { return true; } }

/* Un fallo del peldaño 1: a la tercera en 5 min se prende el desvío (10 min directo al 2). */
function iaFalloAnotar_(codigo) {
  var c = iaCache_(); if (!c) return;
  var ahora = Date.now(), l = []; try { l = JSON.parse(c.get('ia_fallos') || '[]'); } catch (e) {}
  l = l.filter(function (t) { return ahora - t < IA_FALLOS_VENTANA_S_ * 1000; }); l.push(ahora);
  c.put('ia_fallos', JSON.stringify(l.slice(-10)), IA_FALLOS_VENTANA_S_);
  if (l.length >= IA_FALLOS_N_ && !c.get('ia_desvio')) {
    c.put('ia_desvio', String(ahora + IA_DESVIO_S_ * 1000), IA_DESVIO_S_);
    iaHoy_(function (h) { h.desvios++; h.ultimo_desvio = { t: new Date(ahora).toISOString(), codigo: Number(codigo) || 0 }; });
    console.log('Escalera de la IA: ' + l.length + ' fallos de Claude directo en 5 min (' + codigo + '): 10 min por Google Cloud');
  }
}

/* Los contadores del día (IA_ESCALERA_HOY): cuántas veces contestó cada peldaño fuera de lo normal. Sin textos. */
function iaHoy_(fn) {
  try {
    var p = PropertiesService.getScriptProperties(), hoy = Utilities.formatDate(new Date(), 'Europe/Madrid', 'yyyy-MM-dd'), h = null;
    try { h = JSON.parse(p.getProperty('IA_ESCALERA_HOY') || 'null'); } catch (e) {}
    if (!h || h.dia !== hoy) h = { dia: hoy, directo_mal: 0, respaldo_ok: 0, respaldo_mal: 0, desvios: 0, sin_cerebro: 0, encolados: 0, ultimo_desvio: (h && h.ultimo_desvio) || null };
    if (fn) { fn(h); p.setProperty('IA_ESCALERA_HOY', JSON.stringify(h)); }
    return h;
  } catch (e) { return null; }
}

/* La configuración del peldaño 2 (la del cerebro) o null si falta algo o está apagado. */
function iaVertexConfig_() {
  if (!iaRespaldoPrendido_() || typeof cerConfig_ !== 'function') return null;
  var c = null; try { c = cerConfig_(); } catch (e) { return null; }
  if (!c) return null;
  var reg = String(PropertiesService.getScriptProperties().getProperty('IA_VERTEX_REGION') || 'global').trim();
  c.iaRegion = /^(global|[a-z]+-[a-z]+\d)$/.test(reg) ? reg : 'global';
  return c;
}
/* El nombre del modelo en Vertex: el mismo de Claude; los que llevan fecha la separan con @ (claude-haiku-4-5@20251001).
   IA_VERTEX_MODELOS cambia cualquiera sin tocar el código. */
function iaModeloVertex_(m) {
  m = String(m || '');
  var mapa = {}; try { mapa = JSON.parse(PropertiesService.getScriptProperties().getProperty('IA_VERTEX_MODELOS') || '{}') || {}; } catch (e) {}
  if (typeof mapa[m] === 'string' && /^[a-z0-9.@-]{3,80}$/.test(mapa[m])) return mapa[m];
  return m.replace(/-(\d{8})$/, '@$1');
}
function iaUrlVertex_(c, modelo) {
  var host = c.iaRegion === 'global' ? 'aiplatform.googleapis.com' : c.iaRegion + '-aiplatform.googleapis.com';
  return 'https://' + host + '/v1/projects/' + c.proyecto + '/locations/' + c.iaRegion + '/publishers/anthropic/models/' + iaModeloVertex_(modelo) + ':rawPredict';
}
/* El cuerpo para Vertex: sin model (va en la URL), con anthropic_version, sin fallbacks (no existen ahí); de las
   herramientas del servidor, la búsqueda web va en su versión básica y lo que Vertex no tiene (web_fetch, code_execution)
   se quita. Todo lo demás (system, caché, herramientas propias, effort, formato JSON) es igual. */
function iaCuerpoVertex_(cuerpo) {
  var c = JSON.parse(JSON.stringify(cuerpo || {}));
  delete c.model; delete c.fallbacks; c.anthropic_version = IA_VERTEX_VERSION_;
  if (Array.isArray(c.tools)) {
    c.tools = (typeof agHerrCompletas_ === 'function' ? agHerrCompletas_(c.tools) : c.tools).filter(function (t) { return !(t && t.type && /^(web_fetch|code_execution)/.test(t.type)); })   // sin el buscador de herramientas ni defer_loading (#1222)
      .map(function (t) { return t && t.type && /^web_search_/.test(t.type) ? Object.assign({}, t, { type: 'web_search_20250305' }) : t; });
    if (!c.tools.length) { delete c.tools; delete c.tool_choice; }
  }
  if (Array.isArray(c.messages) && typeof agSinBuscaHerr_ === 'function') c.messages = agSinBuscaHerr_(c.messages);   // los bloques del buscador no existen en Vertex
  return c;
}
/* Lo que devuelve la escalera: lo mismo que lee el código de siempre (getResponseCode, getContentText), más el peldaño. */
function iaRespuesta_(codigo, texto, peldano) {
  IA_ULTIMO_ = { peldano: peldano, codigo: codigo };
  return { peldano: peldano, getResponseCode: function () { return codigo; }, getContentText: function () { return texto; } };
}
function iaErrorCupo_(e) {
  var m = String((e && e.message) || e || '');
  return (typeof CUPO_RESERVA_ERROR_ !== 'undefined' && m === CUPO_RESERVA_ERROR_) || (typeof CUPO_RESERVA_VOZ_ERROR_ !== 'undefined' && m === CUPO_RESERVA_VOZ_ERROR_)
    || (typeof CUPO_RESERVA_HUESPEDES_ERROR_ !== 'undefined' && m === CUPO_RESERVA_HUESPEDES_ERROR_);   // las tres reservas (cupo.js, cupodonde.js)
  /* Decisión 133 (docs/decisiones/133-reserva-de-huespedes-y-fondo-en-github.md) */
}

/* Peldaño 1. → { codigo, texto } (codigo 0 = sin red). La reserva del cupo no es un fallo de Claude: se lanza como antes. */
function iaDirecto_(cuerpo, opc) {
  var h = { 'x-api-key': PropertiesService.getScriptProperties().getProperty('ANTHROPIC_KEY'), 'anthropic-version': '2023-06-01' };
  if (opc.beta) h['anthropic-beta'] = opc.beta;
  try {
    var r = uf_(IA_URL_, { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: h, payload: JSON.stringify(cuerpo) }, opc.canal);
    return { codigo: r.getResponseCode(), texto: r.getContentText() };
  } catch (e) { if (iaErrorCupo_(e)) throw e; return { codigo: 0, texto: JSON.stringify({ error: { message: 'Claude directo no respondió: ' + String(e).slice(0, 160) } }) }; }
}
/* Contar tokens con el contador de la API (count_tokens: gratis, no responde nada; dialecto.js). Solo Claude directo: no
   es una respuesta, no sube la escalera. → el número de tokens de entrada, o -1 si no se pudo. */
function iaContarTokens_(cuerpo) {
  var h = { 'x-api-key': PropertiesService.getScriptProperties().getProperty('ANTHROPIC_KEY'), 'anthropic-version': '2023-06-01' };
  try {
    var r = uf_(IA_URL_ + '/count_tokens', { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: h, payload: JSON.stringify(cuerpo) });
    if (r.getResponseCode() !== 200) { console.error('count_tokens ' + r.getResponseCode() + ': ' + String(r.getContentText()).slice(0, 200)); return -1; }
    return Number((JSON.parse(r.getContentText()) || {}).input_tokens) || 0;
  } catch (e) { if (iaErrorCupo_(e)) throw e; return -1; }
}
/* Peldaño 2. → { codigo, texto }. 403 o 404 (Claude no activado en el proyecto, sin permiso): 30 min sin intentarlo. */
function iaVertex_(c, cuerpo, opc) {
  var vc = iaCache_();
  if (vc && vc.get('ia_vertex_mal') && !opc.forzar) return { codigo: 503, texto: JSON.stringify({ error: { message: 'El respaldo de Google no está disponible: ' + vc.get('ia_vertex_mal') } }) };
  var h = { Authorization: 'Bearer ' + cerToken_(c) };
  var beta = String(opc.beta || '').split(',').filter(function (b) { return b && !/server-side-fallback/.test(b); }).join(',');
  if (beta) h['anthropic-beta'] = beta;
  try {
    var r = uf_(iaUrlVertex_(c, cuerpo.model), { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: h, payload: JSON.stringify(iaCuerpoVertex_(cuerpo)) }, opc.canal || cupoCanalDe_(IA_URL_));
    var codigo = r.getResponseCode(), texto = r.getContentText();
    if ((codigo === 403 || codigo === 404) && vc) vc.put('ia_vertex_mal', codigo + ' ' + String(texto).replace(/\s+/g, ' ').slice(0, 140), IA_VERTEX_MAL_S_);
    return { codigo: codigo, texto: texto };
  } catch (e) { if (iaErrorCupo_(e)) throw e; return { codigo: 0, texto: JSON.stringify({ error: { message: 'El respaldo de Google no respondió: ' + String(e).slice(0, 160) } }) }; }
}

/* ── Nunca un texto vacío a la API (Juan, 8-dic-2026, «Alma no me contestó») ──
   Un bloque de texto vacío o de solo espacios en la conversación (una nota de voz sin transcripción, un mensaje solo con
   foto, una respuesta vacía del modelo guardada en el historial) hacía que la API contestara «400 text content blocks must
   be non-empty» y, como el bloque seguía ahí, fallaba también cada llamada siguiente. Todas las llamadas a Claude pasan por
   iaMensajes_: aquí se quitan esos bloques una sola vez, para todos. Un mensaje que queda sin nada lleva «…»; el resultado
   vacío de una herramienta, «(sin resultado)»; el turno final vacío del asistente (relleno) se quita. Check:
   .github/alma-no-calla.js. */
var IA_VACIO_ = '…', IA_SIN_RESULTADO_ = '(sin resultado)';
function iaMsgsLimpios_(messages) {
  if (!Array.isArray(messages)) return messages;
  var vacio = function (t) { return !String(t == null ? '' : t).trim(); }, cambio = false;
  /* → el mismo contenido si no tenía nada vacío; uno nuevo sin los textos vacíos; null si quedó vacío. */
  var limpiar = function (c) {
    if (typeof c === 'string') return vacio(c) ? null : c;
    if (!Array.isArray(c)) return c;
    var out = [], toco = false;
    c.forEach(function (b) {
      if (!b || typeof b !== 'object') { toco = true; return; }
      if (b.type === 'text' && vacio(b.text)) { toco = true; return; }
      if (b.type === 'tool_result' && b.content != null) {
        var cr = limpiar(b.content);
        if (cr !== b.content) { toco = true; out.push(Object.assign({}, b, { content: cr == null ? IA_SIN_RESULTADO_ : cr })); return; }
      }
      out.push(b);
    });
    return !toco ? c : out.length ? out : null;
  };
  var res = [];
  messages.forEach(function (m, i) {
    if (!m || m.content == null) { res.push(m); return; }
    var c = limpiar(m.content);
    if (c === m.content) { res.push(m); return; }
    cambio = true;
    if (c == null && m.role === 'assistant' && i === messages.length - 1) return;   // el relleno final vacío: fuera
    res.push({ role: m.role, content: c == null ? IA_VACIO_ : c });
  });
  if (cambio) console.warn('iaMsgsLimpios_: quité textos vacíos de la conversación');
  return cambio ? res : messages;
}

/* ── La escalera ── cuerpo: el de la API de Claude (con model). opc: { beta, canal }.
   Devuelve un objeto con getResponseCode/getContentText (como UrlFetchApp) y .peldano (1, 2 o 3 = ninguno contestó). */
/* Lo que sale a la IA, limpio: nunca un texto vacío (iaMsgsLimpios_) y nada secreto (secretos.js). Lo usan iaMensajes_ y
   iaMensajesVarios_, así las dos puertas limpian igual. */
function iaCuerpoLimpio_(cuerpo) {
  if (cuerpo && Array.isArray(cuerpo.messages)) { var mL = iaMsgsLimpios_(cuerpo.messages); if (mL !== cuerpo.messages) cuerpo = Object.assign({}, cuerpo, { messages: mL }); }   // nunca un texto vacío (iaMsgsLimpios_)
  /* Nada secreto sale a la IA (secretos.js). Decisión 081 (docs/decisiones/081-lo-de-ultron.md): llaves, JWT, tarjetas y códigos de verificación, tachados. */
  if (cuerpo && typeof secretosMensajes_ === 'function') {
    var mS = secretosMensajes_(cuerpo.messages), sS = secretosContenido_(cuerpo.system);
    if (mS !== cuerpo.messages || sS !== cuerpo.system) cuerpo = Object.assign({}, cuerpo, { messages: mS, system: sS });
  }
  return cuerpo;
}
function iaMensajes_(cuerpo, opc) {
  opc = opc || {};
  cuerpo = iaCuerpoLimpio_(cuerpo);
  var desvio = iaDesviado_(), r1 = null;
  if (!desvio) {
    r1 = iaDirecto_(cuerpo, opc);
    if (r1.codigo === 200 || !iaCaeAlRespaldo_(r1.codigo, r1.texto)) return iaRespuesta_(r1.codigo, r1.texto, 1);
    iaFalloAnotar_(r1.codigo);
    iaHoy_(function (h) { h.directo_mal++; });
    console.error('Escalera de la IA: Claude directo ' + r1.codigo + ': ' + String(r1.texto).slice(0, 200));
  }
  var c = iaVertexConfig_(), r2 = null;
  if (c) {
    r2 = iaVertex_(c, cuerpo, opc);
    if (r2.codigo === 200) { iaHoy_(function (h) { h.respaldo_ok++; }); return iaRespuesta_(200, r2.texto, 2); }
    iaHoy_(function (h) { h.respaldo_mal++; });
    console.error('Escalera de la IA: respaldo de Google ' + r2.codigo + ': ' + String(r2.texto).slice(0, 200));
  }
  /* En pleno desvío y sin respaldo: Claude directo otra vez (puede haber vuelto). */
  if (desvio) {
    r1 = iaDirecto_(cuerpo, opc);
    if (r1.codigo === 200 || !iaCaeAlRespaldo_(r1.codigo, r1.texto)) { var vc = iaCache_(); if (r1.codigo === 200 && vc) vc.remove('ia_desvio'); return iaRespuesta_(r1.codigo, r1.texto, 1); }
  }
  var cc = iaCache_(); if (cc) cc.put('ia_caido', '1', IA_CAIDO_S_);
  iaHoy_(function (h) { h.sin_cerebro++; });
  var malo = r1 || r2;
  return iaRespuesta_(malo.codigo || 503, malo.texto, 3);
}

/* Varios pedidos a la vez (el Consejo de expertos, consejo.js; Decisión 114 (docs/decisiones/114-consejo-de-expertos.md)): el peldaño 1 va en paralelo (fetchAll, una
   sola espera para todos); el que no sale bien y debe subir sube solo, por la escalera de siempre (iaMensajes_). En desvío
   o con un solo pedido, cada uno va por iaMensajes_. → un arreglo de respuestas como las de iaMensajes_, en el mismo orden. */
function iaMensajesVarios_(cuerpos, opc) {
  opc = opc || {};
  var L = (cuerpos || []).map(iaCuerpoLimpio_);
  if (L.length < 2 || iaDesviado_()) return L.map(function (c) { return iaMensajes_(c, opc); });
  var h = { 'x-api-key': PropertiesService.getScriptProperties().getProperty('ANTHROPIC_KEY'), 'anthropic-version': '2023-06-01' };
  if (opc.beta) h['anthropic-beta'] = opc.beta;
  var rs = null;
  try {
    rs = ufAll_(L.map(function (c) { return { url: IA_URL_, method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: h, payload: JSON.stringify(c) }; }), opc.canal);
  } catch (e) { if (iaErrorCupo_(e)) throw e; rs = null; }
  return L.map(function (c, i) {
    var r = rs && rs[i], cod = r ? r.getResponseCode() : 0, tx = r ? r.getContentText() : '';
    if (r && (cod === 200 || !iaCaeAlRespaldo_(cod, tx))) return iaRespuesta_(cod, tx, 1);
    if (r) { iaFalloAnotar_(cod); iaHoy_(function (x) { x.directo_mal++; }); }
    return iaMensajes_(c, opc);
  });
}

/* ── Peldaño 3: la cola ── Un pedido del chat (o de la voz) que no pudo contestar ningún peldaño. Se guarda sin la
   conversación: solo quién, qué pidió y por dónde. → true si quedó en la cola. */
function iaColaPoner_(adm, pedido, canal) {
  pedido = String(pedido || '').trim();
  if (!adm || !adm.email || !pedido) return false;
  if (typeof envioEsNota_ === 'function' && envioEsNota_(pedido)) pedido = pedido.slice(pedido.search(ENVIO_NOTA_RE_));   // que el recorte no le quite de dónde viene (envioconfirma.js)
  if (typeof envioArmadaTurno_ === 'function' && envioArmadaTurno_()) pedido = ENVIO_ARMADA_FRASE_ + ' ' + pedido.replace(ENVIO_ARMADA_FRASE_, '').trim();   // ni la opción armada de Pendientes. Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md)
  var p = PropertiesService.getScriptProperties(), soltar = candadoTomar_(10000);
  if (!soltar) return false;
  try {
    var cola = []; try { cola = JSON.parse(p.getProperty('IA_COLA') || '[]'); } catch (e) {}
    if (!cola.some(function (x) { return x.email === adm.email && x.pedido === pedido; }))
      cola.push({ id: 'ic' + Date.now().toString(36), email: adm.email, pedido: pedido.slice(0, 1500), canal: String(canal || ''), t: Date.now() });
    p.setProperty('IA_COLA', JSON.stringify(cola.slice(-IA_COLA_MAX_)));
  } finally { soltar(); }
  iaHoy_(function (h) { h.encolados++; });
  iaColaProgramar_(IA_COLA_ESPERA_MIN_);
  return true;
}
function iaColaProgramar_(min) {
  try {
    ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'iaColaRetomar'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('iaColaRetomar').timeBased().after(min * 60000).create();
  } catch (e) { console.error('iaColaProgramar_: ' + e); }
}
/* ¿Ya hay cabeza? Una pregunta de 5 tokens por la escalera (el modelo barato). */
function iaHayCabeza_() {
  var r = iaMensajes_({ model: CFG.MODELO_CLASIFICADOR, max_tokens: 5, messages: [{ role: 'user', content: 'Responde: ok' }] }, {});
  return r.getResponseCode() === 200;
}
/* El disparador: si volvió la cabeza, termina hasta IA_COLA_POR_VEZ_ pedidos (como lo de segundo plano: spSalida_ deja la
   tarjeta y su aviso); si no, vuelve a mirar en 15 min. Lo de más de IA_COLA_HORAS_ horas se suelta con un aviso. */
function iaColaRetomar() {
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'iaColaRetomar'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  var p = PropertiesService.getScriptProperties(), cola = [];
  try { cola = JSON.parse(p.getProperty('IA_COLA') || '[]'); } catch (e) {}
  if (!cola.length) return;
  if (!iaHayCabeza_()) { iaColaProgramar_(15); return; }
  var limite = Date.now() - IA_COLA_HORAS_ * 3600000;
  for (var n = 0; n < IA_COLA_POR_VEZ_; n++) {
    var it = null, soltar = candadoTomar_(5000); if (!soltar) break;
    try {
      cola = []; try { cola = JSON.parse(p.getProperty('IA_COLA') || '[]'); } catch (e) {}
      it = cola.shift(); p.setProperty('IA_COLA', JSON.stringify(cola));
    } finally { soltar(); }
    if (!it) break;
    var adm = adminsOp_().filter(function (a) { return a.email === it.email; })[0];
    if (!adm) continue;
    var r, tIni = Date.now(), viejo = it.t < limite;
    SP_SALIDA_ = {};
    AGENTE_CANAL_ = 'segundo_plano'; AGENTE_TEXTO_ = it.pedido; AGENTE_PEDIDO_ = it.pedido;
    envioFondoPoner_([it.pedido]);   // la guardia de envíos, con sus palabras de ese pedido (envioconfirma.js)
    try {
      r = viejo ? { respuesta: 'Tu pedido «' + envioSinMarca_(it.pedido).slice(0, 120) + '» quedó sin hacer: mi inteligencia estuvo caída más de ' + IA_COLA_HORAS_ + ' horas. ¿Lo hago ahora?', hechas: [], fallo: 'sin IA' }
        : opAgente_(adm, it.pedido, 'segundo_plano');
      envioFondoCerrar_(r);
    } catch (e) { r = { respuesta: 'No pude terminar lo que me pediste: ' + String(e).slice(0, 150) + '. ¿Lo intentamos de nuevo?', hechas: [], fallo: String(e).slice(0, 150) }; }
    finally { AGENTE_CANAL_ = ''; AGENTE_TEXTO_ = ''; AGENTE_PEDIDO_ = ''; if (ENVIO_FONDO_) envioFondoCerrar_(r); }
    try { spSalida_(adm, { pedido: it.pedido, r: r || {}, id: it.id, t_guardado: it.t, t_inicio: tIni }); } catch (e) { console.error('iaColaRetomar spSalida_: ' + (e.stack || e)); }
    finally { SP_SALIDA_ = null; }
  }
  try { if (JSON.parse(p.getProperty('IA_COLA') || '[]').length) iaColaProgramar_(1); } catch (e) {}
}

/* ── Robot ── */
function iaEscaleraEstado_() {
  var c = iaCache_(), cola = []; try { cola = JSON.parse(PropertiesService.getScriptProperties().getProperty('IA_COLA') || '[]'); } catch (e) {}
  var v = iaVertexConfig_();
  return { ok: true, desvio_activo: iaDesviado_(), sin_cerebro: iaCaido_(), hoy: iaHoy_() || {},
    respaldo: { configurado: !!v, region: v ? v.iaRegion : '', apagado: !iaRespaldoPrendido_(), pausa: (c && c.get('ia_vertex_mal')) || '' },
    cola: cola.length };
}
/* Prueba el peldaño 2 de verdad (sin pasar por el 1). b.modelo opcional (el barato de fábrica). Sin textos de la cuenta. */
function iaEscaleraProbar_(b) {
  b = b || {};
  var c = iaVertexConfig_();
  if (!c) return { ok: false, error: iaRespaldoPrendido_() ? 'Falta la cuenta de servicio del cerebro (BQ_CUENTA y BQ_PROYECTO).' : 'El respaldo está apagado (IA_RESPALDO = 0).' };
  var modelo = /^claude-[a-z0-9.-]{3,60}$/.test(String(b.modelo || '')) ? String(b.modelo) : CFG.MODELO_CLASIFICADOR, t0 = Date.now();
  var r = iaVertex_(c, { model: modelo, max_tokens: 20, messages: [{ role: 'user', content: 'Responde solo: listo' }] }, { forzar: true });
  var j = {}; try { j = JSON.parse(r.texto) || {}; } catch (e) {}
  if (r.codigo === 200) { var vc = iaCache_(); if (vc) vc.remove('ia_vertex_mal'); }
  return { ok: r.codigo === 200, codigo: r.codigo, modelo_vertex: iaModeloVertex_(modelo), region: c.iaRegion, ms: Date.now() - t0,
    respuesta: r.codigo === 200 ? ((j.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join('')).slice(0, 40) : '',
    error: r.codigo === 200 ? '' : String((j.error && (j.error.message || j.error.status)) || (j[0] && j[0].error && j[0].error.message) || r.texto).replace(/\s+/g, ' ').slice(0, 300) };
}
