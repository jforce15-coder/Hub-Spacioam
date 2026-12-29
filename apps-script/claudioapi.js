/* ── Claudio por API (Juan, 6-dic-2026: «B, siempre por API… que Alma pueda trabajar de forma independiente, sin
   depender de Claude Code… pongámosle $100 de límite por precaución»).
   Antes, un pedido de Alma a Claudio disparaba la rutina de Claude Code, que gasta del plan de Juan. Cuando el plan llegó
   a su límite semanal (5-dic-2026), la rutina moría a los segundos con «límite de uso» y el Hub seguía diciendo «quedó
   pedido»: seis pedidos quedaron sin hacer y nadie se enteró.
   Ahora el Hub guarda el pedido aquí y lanza el workflow «Claudio» (.github/workflows/claudio.yml), que corre Claude Code
   con la llave de la API de Anthropic (secreto ANTHROPIC_API_KEY de GitHub; se paga por uso, sin límite semanal).
   El workflow pide el pedido con la llave compartida (PARA_ALMA_AVISO_KEY, la de «Ver video»): en GitHub solo viaja el id,
   porque el repo es público. Al terminar reporta lo que costó; si falla, el Hub le responde a Alma «No se pudo» con el
   motivo, nunca silencio.
   Tope del mes: el que Juan escribe en Ajustes → Gasto de Alma (claudioTopeFijar_); si no ha escrito ninguno, el de CLAUDIO_API_TOPE_MES_
   o US$500. Con el tope lleno no se lanza nada y Alma lo dice.
   Tres modos (Juan, 6-dic-2026: «la orquestación debe quedar dentro de Claude Code… y todo el tema de que salga, ya con
   tokens… en la configuración deberíamos poder cambiarlo»), en Ajustes → Gasto de Alma o con la propiedad CLAUDIO_MODO:
     claude_code · todo en la rutina del plan (como antes)
     hibrido     · la rutina del plan piensa y arma el plan (orquestar); la API lo ejecuta (Sonnet, salvo que el plan
                   pida complejo). La rutina le pasa el plan al Hub con {mejora:1, action:'ejecutar'} (claudioApiEjecutarPlan_).
     tokens      · todo por la API
   Sin elección de Juan: claude_code hasta el 6-dic-2026 y desde el 7-dic-2026 hibrido, el de fábrica («hoy todavía Claude
   Code y automáticamente el día de mañana orquestación Claude Code y todas las ejecuciones con tokens»).
   Decisión 011 (docs/decisiones/011-claudio-tres-modos.md). ── */
var CLAUDIO_API_TOPE_DEF_ = 500;                  // US$ al mes (Juan, 22-dic-2026: «ese tope debe estar en 500»)
var CLAUDIO_API_RESERVA_ = 3;                     // US$ que se apartan por pedido mientras corre (el costo real llega al final)
var CLAUDIO_API_PROP_ = 'CLAUDIO_API_MES';        // { mes:'2026-12', usd, corriendo:{id:usd} }
var CLAUDIO_API_VIDA_ = 6 * 3600;                 // el pedido espera en la caché 6 h como mucho
var CLAUDIO_API_MODELOS_ = { sencillo: 'claude-sonnet-5-5', complejo: 'claude-opus-5-5' };

var CLAUDIO_MODOS_ = ['claude_code', 'hibrido', 'tokens'];
var CLAUDIO_MODO_CAMBIO_ = '2026-12-07';          // desde este día (Guatemala), el de fábrica es hibrido
function claudioModoFabrica_() { return Utilities.formatDate(new Date(), 'America/Guatemala', 'yyyy-MM-dd') < CLAUDIO_MODO_CAMBIO_ ? 'claude_code' : 'hibrido'; }
function claudioModoElegido_() {
  var m = ''; try { m = String(PropertiesService.getScriptProperties().getProperty('CLAUDIO_MODO') || '').trim(); } catch (e) {}
  return CLAUDIO_MODOS_.indexOf(m) >= 0 ? m : '';
}
function claudioModo_() { return claudioModoElegido_() || claudioModoFabrica_(); }
/* Para el modo hibrido: el pedido queda guardado desde que sale a la rutina, para que la ejecución lo encuentre. */
function claudioApiGuardarPedido_(pedido, nivel) {
  CacheService.getScriptCache().put('claudioApi_' + pedido.id, JSON.stringify(Object.assign({}, pedido, { nivel: nivel })), CLAUDIO_API_VIDA_);
}
/* Topes de un mes en particular: ganan sobre el de fábrica solo ese mes, y al mes siguiente vuelve solo
   lo de siempre. */
var CLAUDIO_API_TOPE_MES_ = {};
/* El tope que Juan escribe en Ajustes gana sobre todos: el límite de la cuenta de Claude es otro, y subir solo ese no destraba
   nada aquí (Juan, 22-dic-2026: «aumenté ese límite, pero siempre se mantenía el tope»). */
var CLAUDIO_TOPE_JUAN_ = 'CLAUDIO_API_TOPE_JUAN', CLAUDIO_TOPE_MAX_ = 5000;
function claudioTopeJuan_() {
  var t = Number(PropertiesService.getScriptProperties().getProperty(CLAUDIO_TOPE_JUAN_));
  return t > 0 ? t : 0;
}
function claudioTopeFijar_(monto) {
  var t = typeof monto === 'number' || (typeof monto === 'string' && /^\d+$/.test(monto.trim())) ? Number(monto) : NaN;
  if (!(t >= 1 && t <= CLAUDIO_TOPE_MAX_) || t !== Math.floor(t)) return { ok: false, error: 'Escribe el tope en dólares, sin centavos, de 1 a ' + CLAUDIO_TOPE_MAX_ + '.' };
  PropertiesService.getScriptProperties().setProperty(CLAUDIO_TOPE_JUAN_, String(t));
  return claudioApiEstado_();
}
function claudioApiTope_() {
  var deJuan = claudioTopeJuan_(); if (deJuan) return deJuan;
  var delMes = Number(CLAUDIO_API_TOPE_MES_[claudioApiMesHoy_()]);
  if (delMes > 0) return delMes;
  return CLAUDIO_API_TOPE_DEF_;
}
function claudioApiMesHoy_() { return Utilities.formatDate(new Date(), 'America/Guatemala', 'yyyy-MM'); }
/* Lo gastado este mes (lo cobrado más lo apartado de lo que sigue corriendo). */
function claudioApiMes_() {
  var m = {}; try { m = JSON.parse(PropertiesService.getScriptProperties().getProperty(CLAUDIO_API_PROP_) || '{}'); } catch (e) { m = {}; }
  if (m.mes !== claudioApiMesHoy_()) m = { mes: claudioApiMesHoy_(), usd: 0, corriendo: {} };
  m.usd = Number(m.usd) || 0; m.corriendo = m.corriendo || {}; m.estimados = m.estimados || {};
  /* Reservas que ya no corren (claudiodonde.js): se cobran como estimado y dejan de contar como «corriendo». Quien guarda
     el mes (disparar, costo) guarda también esto. Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md) */
  try { claudioReservasViejas_(m, Date.now()); } catch (e) { console.error('claudioReservasViejas_: ' + e); }
  return m;
}
function claudioApiMesGuardar_(m) { PropertiesService.getScriptProperties().setProperty(CLAUDIO_API_PROP_, JSON.stringify(m)); }
/* Lo que costó cada día (Guatemala), para el Reporte del día: CLAUDIO_API_DIAS = { _desde, 'AAAA-MM-DD': usd }, 70 días.
   _desde es el primer día contado entero (el siguiente al primer registro): antes de él, el reporte dice «sin dato». */
function claudioApiDiaSumar_(usd) {
  var P = PropertiesService.getScriptProperties(), o = {};
  try { o = JSON.parse(P.getProperty('CLAUDIO_API_DIAS') || '{}') || {}; } catch (e) { o = {}; }
  var hoy = Utilities.formatDate(new Date(), 'America/Guatemala', 'yyyy-MM-dd'), viejo = Utilities.formatDate(new Date(Date.now() - 70 * 864e5), 'America/Guatemala', 'yyyy-MM-dd');
  if (!o._desde) o._desde = Utilities.formatDate(new Date(Date.now() + 864e5), 'America/Guatemala', 'yyyy-MM-dd');
  o[hoy] = Math.round(((Number(o[hoy]) || 0) + (Number(usd) || 0)) * 10000) / 10000;
  Object.keys(o).forEach(function (k) { if (k !== '_desde' && k < viejo) delete o[k]; });
  P.setProperty('CLAUDIO_API_DIAS', JSON.stringify(o));
}
function claudioApiUsado_(m) {
  var r = 0; Object.keys(m.corriendo).forEach(function (k) { var x = m.corriendo[k]; r += Number(x && typeof x === 'object' ? x.usd : x) || 0; });
  return Math.round((m.usd + r) * 100) / 100;
}

/* Lo llama paraClaudeDisparar_ (paraclaude.js). Devuelve lo mismo que la rutina: { ok, url, nivel, nota } o { ok:false, error }. */
function claudioApiDisparar_(pedido, nivel) {
  nivel = nivel === 'sencillo' ? 'sencillo' : 'complejo';   // pedido.plan: la ejecución de un plan que armó la rutina (modo hibrido)
  if (!pedido || !/^pc\d{6,20}$/.test(String(pedido.id || ''))) return { ok: false, nivel: nivel, error: 'pedido sin id' };
  var soltar = null;
  try {
    soltar = candadoTomar_(20000, { lanzar: true });
    if (claudioLimite_() && !claudioPruebaToca_()) return { ok: false, nivel: nivel, error: 'la API de Claude llegó a su límite de uso' };   // uno de prueba cada 3 h (claudiodonde.js)
    var m = claudioApiMes_(), tope = claudioApiTope_(), usado = claudioApiUsado_(m);
    if (usado + CLAUDIO_API_RESERVA_ > tope) { claudioApiMesGuardar_(m); return { ok: false, nivel: nivel, error: 'se llenó el tope de Claudio de este mes (US$' + usado + ' de ' + tope + ')' }; }
    claudioApiGuardarPedido_(pedido, nivel);
    var r = paraAlmaGh_('POST', '/repos/' + PARA_ALMA_REPO_ + '/dispatches', { event_type: 'claudio', client_payload: { id: pedido.id, nivel: nivel } });
    if (!r || r.code !== 204) return { ok: false, nivel: nivel, error: 'GitHub no lanzó a Claudio (' + ((r && r.code) || 'sin respuesta') + ')' };
    m.corriendo[pedido.id] = { usd: CLAUDIO_API_RESERVA_, t: Date.now() }; claudioApiMesGuardar_(m); claudioPruebaAnotar_();   // con su hora: claudioReservasViejas_
    return { ok: true, nivel: nivel, url: 'https://github.com/' + PARA_ALMA_REPO_ + '/actions/workflows/claudio.yml', nota: (pedido.plan ? 'La ejecución' : 'Todo') + ' fue por la API (tope del mes: US$' + tope + ').' };
  } catch (e) { console.error('claudioApiDisparar_: ' + e); return { ok: false, nivel: nivel, error: String(e).slice(0, 160) }; }
  finally { if (soltar) soltar(); }
}

/* Lo que llega del workflow (doPost: body.claudio), con la llave compartida.
     pedido → el pedido completo (el workflow lo pasa a Claude sin imprimirlo)
     costo  → { id, usd }: lo que costó de verdad; libera lo apartado
     fallo  → { id, motivo, limite? }: con «limite» (la cuenta llegó a su límite de uso; la fecha en que vuelve, o «sin fecha»)
              el pedido vuelve a la espera y sale por el plan o al volver la API; si no, y Claude no alcanzó a responder, el Hub responde «No se pudo» por él */
function claudioApiWorkflow_(b) {
  b = b || {};
  var llave = paraAlmaAvisoLlave_(); if (!llave) return { ok: false, error: 'el Hub no tiene la llave' };
  if (!paraAlmaLlaveIgual_(String(b.llave || ''), llave)) return { ok: false, error: 'llave incorrecta' };
  /* El respaldo de GitHub pregunta por los pedidos trabados (claudiodonde.js, Decisión 129). */
  if (b.claudio === 'trabados') return claudioTrabados_();
  var id = String(b.id || ''); if (!/^pc\d{6,20}$/.test(id)) return { ok: false, error: 'id' };
  var crudo = CacheService.getScriptCache().get('claudioApi_' + id);
  if (b.claudio === 'pedido') {
    if (!crudo) return { ok: false, error: 'el pedido ya no está (más de 6 h)' };
    var p = JSON.parse(crudo);
    return { ok: true, pedido: p, modelo: CLAUDIO_API_MODELOS_[p.nivel] || CLAUDIO_API_MODELOS_.complejo };
  }
  if (b.claudio === 'costo') {
    var soltar = candadoTomar_(20000, { lanzar: true });
    try {
      var m = claudioApiMes_(), usd = Math.max(0, Math.min(500, Number(b.usd) || 0));
      if (m.estimados[id] != null) { m.usd -= Number(m.estimados[id]) || 0; delete m.estimados[id]; }   // llegó tarde: el real reemplaza al estimado
      if (usd > 0 && m.corriendo[id]) claudioLimiteFin_(Number(m.corriendo[id].t) || 0);
      delete m.corriendo[id]; m.usd = Math.round((m.usd + usd) * 10000) / 10000; claudioApiMesGuardar_(m);
      try { claudioApiDiaSumar_(usd); } catch (e) { console.error('claudioApiDiaSumar_: ' + e); }   // el Reporte del día lo cuenta por día (reportedia.js)
      return { ok: true, usado: claudioApiUsado_(m), tope: claudioApiTope_() };
    } finally { soltar(); }
  }
  if (b.claudio === 'fallo') {
    if (!crudo) return { ok: false, error: 'el pedido ya no está' };
    var ped = JSON.parse(crudo), motivo = String(b.motivo || 'el trabajo se cortó').replace(/\s+/g, ' ').slice(0, 300);
    if (b.limite) claudioLimiteAnotar_(Date.parse(String(b.limite)) || 0);   // antes de reenviarlo: la API ya no cuenta como libre
    /* Se cortó a medias: con su relevo, lo sigue otro cerebro en vez de un «No se pudo» (claudiorelevo.js). Decisión 149 (docs/decisiones/149-un-solo-claudio.md) */
    try {
      var q = ped.micro ? claudioRelevoRetomar_(String(ped.micro.id), id) : 'no';
      if (q === 'retomado') return { ok: true, avisado: false, retomado: true };
      if (q === 'reintenta') return { ok: false, error: 'reintenta' };   // claudio.py insiste; si no, lo ve claudioRelevoRevisar_
    } catch (e) { console.error('claudioRelevoRetomar_: ' + e); }
    if (b.limite) {   // no es un fallo del pedido: a la espera. Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md)
      var w = paraClaudeAEspera_([id]); if (!w.ok) return { ok: false, error: 'reintenta' };
      if (w.en_espera.length) return { ok: true, avisado: false, retomado: true };
    }
    /* Con la llave de un solo uso del pedido: si Claude ya respondió, la llave ya no sirve y no se dice nada dos veces. */
    var r = paraClaudeRespuesta_({ id: id, llave: ped.llave, estado: 'fallo', voz: 'Claudio no pudo terminar este pedido. Te dejo el motivo en el chat.',
      detalle: 'Claudio (por la API) no pudo terminar: ' + motivo + '.\nEl pedido sigue guardado: dímelo otra vez y lo vuelve a intentar.' });
    return { ok: true, avisado: !!(r && r.ok) };
  }
  return { ok: false, error: 'qué' };
}

/* ¿La llave de un solo uso de este pedido es la buena? Se revisa sin gastarla. */
function claudioLlaveVale_(id, llave) {
  if (!/^pc\d{6,20}$/.test(String(id || '')) || !llave) return false;
  var sh = ssAlma_().getSheetByName('ALMA_PARA_CLAUDE'); if (!sh || sh.getLastRow() < 2) return false;
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 13).getValues();
  for (var k = v.length - 1; k >= 0; k--) if (String(v[k][0]) === String(id)) return !!v[k][12] && String(v[k][12]) === paraClaudeHuella_(llave);
  return false;
}

/* ── Respaldo con tokens (Juan, 6-dic-2026, opción A: «cuando el plan esté lleno, pasa solo a todo con tokens dentro del
   tope de $100 y avisa»). El 5-dic la rutina moría a los segundos con «límite de uso» y nadie se enteraba. Ahora:
   - La rutina, lo primero, avisa «empecé» ({mejora:1, action:'empece', id, llave}). Si en 12 min no avisó, ni mandó plan,
     ni respondió, se da por caída: el pedido sale por la API completo (claudioRespaldoRevisar_, cada minuto) y el plan
     queda «lleno» 3 h: lo que llegue en ese tiempo va directo a tokens, sin esperar.
   - Si el disparo de la rutina falla de entrada (falta su llave, 429, error), sale por la API en el acto.
   - La respuesta a Juan lo dice («tu plan estaba lleno, lo hice con tokens»); el tope del mes manda igual.
   Decisión 011 (docs/decisiones/011-claudio-tres-modos.md). */
var CLAUDIO_ESPERA_PROP_ = 'CLAUDIO_RUTINA_ESPERA';   // { id: { t, nivel } }: salieron a la rutina y no han dado señal
var CLAUDIO_ESPERA_MS_ = 12 * 60000;
var CLAUDIO_LLENO_PROP_ = 'CLAUDIO_PLAN_LLENO_HASTA';
var CLAUDIO_LLENO_MS_ = 3 * 3600000;
function claudioPlanLlenoHasta_() { return Number(PropertiesService.getScriptProperties().getProperty(CLAUDIO_LLENO_PROP_) || 0); }
function claudioPlanLleno_() { return claudioPlanLlenoHasta_() > Date.now(); }
/* El plan estuvo lleno en las últimas 24 h y ninguna rutina ha dicho «empecé» desde entonces: se manda uno de prueba. */
function claudioPlanEnDuda_() { var h = claudioPlanLlenoHasta_(); return h > 0 && Date.now() - h < 864e5; }
function claudioPlanLlenoMarcar_() { PropertiesService.getScriptProperties().setProperty(CLAUDIO_LLENO_PROP_, String(Date.now() + CLAUDIO_LLENO_MS_)); }
function claudioEspera_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(CLAUDIO_ESPERA_PROP_) || '{}') || {}; } catch (e) { return {}; } }
function claudioEsperaGuardar_(e) {
  var P = PropertiesService.getScriptProperties();
  if (Object.keys(e).length) P.setProperty(CLAUDIO_ESPERA_PROP_, JSON.stringify(e)); else P.deleteProperty(CLAUDIO_ESPERA_PROP_);
}
/* El pedido salió a la rutina: espera su «empecé». */
function claudioRutinaEsperar_(id, nivel) {
  var soltar = candadoTomar_(20000, { lanzar: true });
  try { var e = claudioEspera_(); e[id] = { t: Date.now(), nivel: nivel }; claudioEsperaGuardar_(e); } finally { soltar(); }
}
/* La rutina dio señal (empecé, el plan o la respuesta): ya no hace falta el respaldo. */
function claudioRutinaViva_(id) {
  if (claudioPlanLlenoHasta_() && !claudioPlanLleno_()) PropertiesService.getScriptProperties().deleteProperty(CLAUDIO_LLENO_PROP_);
  var e = claudioEspera_(); if (!e[id]) return;
  var soltar = candadoTomar_(20000, { lanzar: true });
  try { e = claudioEspera_(); delete e[id]; claudioEsperaGuardar_(e); } finally { soltar(); }
}
/* { mejora:1, action:'empece', id, llave, cerebro }: lo primero que hace un pedido. Toma el trabajo y devuelve por dónde iba el cerebro
   anterior. Solo dice ok si de verdad lo tomó: «ocupado» = otro lo tiene y este pedido ya quedó en la espera; «reintenta» = no se pudo
   ni una cosa ni la otra, y el respaldo de los 12 min sigue armado. Todo bajo un solo candado.
   Decisión 149 (docs/decisiones/149-un-solo-claudio.md) */
function claudioRutinaEmpece_(b) {
  b = b || {};
  if (!claudioLlaveVale_(b.id, b.llave)) return { ok: false, error: 'llave' };
  var id = String(b.id), otra = { ok: false, reintenta: true, error: 'reintenta' }, soltar = null;
  try { soltar = candadoTomar_(20000, { lanzar: true }); } catch (e) { return otra; }
  try {
    var r = claudioRelevoPedido_({ id: id, llave: b.llave, cerebro: b.cerebro }, 'tomar');
    if (r.ocupado) {
      if (!paraClaudeAEspera_([id]).ok) return otra;
      claudioRutinaViva_(id); return { ok: false, ocupado: true, error: 'ocupado' };
    }
    if (!r.ok) return r.error === 'llave' ? r : otra;
    claudioRutinaViva_(id);
    return { ok: true, relevo: r.relevo || null, memoria: claudioMemoriaHay_() };
  } catch (e) { console.error('claudioRutinaEmpece_: ' + e); return otra; } finally { soltar(); }
}
/* El pedido sale por la API completo (sin «orquestar»), con el aviso para Juan. */
function claudioRespaldo_(pedido, nivel, motivo) {
  var p = Object.assign({}, pedido, { respaldo: String(motivo || 'el plan está lleno') }); delete p.modo; delete p.plan;
  var r = claudioApiDisparar_(p, nivel);
  if (r && r.ok) r.nota = 'Tu plan de Claude está lleno: lo hago con tokens (tope del mes: US$' + claudioApiTope_() + ').';
  return r;
}
/* Cada minuto (procesarCola): los pedidos que la rutina no empezó en 12 min salen por la API. Sin nada esperando, solo lee una propiedad. */
function claudioRespaldoRevisar_() {
  var e = claudioEspera_(), ids = Object.keys(e); if (!ids.length) return;
  var ahora = Date.now(), vencidos = [], soltar = candadoTomar_(20000, { lanzar: true });
  try {
    e = claudioEspera_();
    Object.keys(e).forEach(function (id) { if (ahora - (Number(e[id].t) || 0) >= CLAUDIO_ESPERA_MS_) { vencidos.push({ id: id, nivel: e[id].nivel }); delete e[id]; } });
    if (vencidos.length) { claudioEsperaGuardar_(e); claudioPlanLlenoMarcar_(); }
  } finally { soltar(); }
  vencidos.forEach(function (x) { try { claudioRespaldoUno_(x); } catch (err) { console.error('claudioRespaldoUno_ ' + x.id + ': ' + err); } });   // uno que falla no deja mudos a los demás
}
function claudioRespaldoUno_(x) {
    var crudo = CacheService.getScriptCache().get('claudioApi_' + x.id);
    var aEspera = function () {   // con el candado ocupado se prueba otra vez en 12 min: nunca queda mudo
      var q = paraClaudeAEspera_([x.id]); if (!q.ok) claudioRutinaEsperar_(x.id, x.nivel); return q.en_espera.length > 0;
    };
    if (!crudo) { aEspera(); return; }   // sin su copia en la caché no hay respaldo: vuelve a la espera
    var r = claudioRespaldo_(JSON.parse(crudo), x.nivel, 'la rutina del plan no empezó en 12 min (plan lleno)');
    /* El plan y el tope de la API llenos a la vez: es una espera, no un fallo; sale solo cuando uno vuelva. Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md) */
    var donde = !r || !r.ok ? claudioDonde_(claudioDondeEstado_('pedido', JSON.parse(crudo))) : null;
    if (donde && donde.nivel === 'espera') { if (aEspera()) claudioNivelAvisar_(JSON.parse(crudo), donde); return; }   // si ya respondió, no se toca
    /* Otro tropiezo al lanzar (GitHub 500, sin respuesta) tampoco es un «No se pudo · dímelo otra vez»: el pedido vuelve a la
       lista y el reintento de cada hora lo saca solo (paraClaudeReintentar_). Antes moría ahí y Juan tenía que pedirlo de nuevo.
       Juan, 19-dic-2026 (#1968): «no deberíamos de quedarnos parados en ningún momento… yo no le tengo que dar esa instrucción». */
    if (!r || !r.ok) { console.warn('claudioRespaldoUno_ ' + x.id + ': ' + ((r && r.error) || 'sin respuesta') + ' · vuelve a la lista'); aEspera(); }
}

/* La rutina del plan (modo hibrido) terminó de pensar: { mejora:1, action:'ejecutar', id, llave, plan, nivel }.
   La llave del pedido se revisa sin gastarla: la usa la ejecución para responderle a Alma. */
function claudioApiEjecutarPlan_(b) {
  b = b || {};
  var id = String(b.id || ''), plan = String(b.plan || '').trim();
  if (!/^pc\d{6,20}$/.test(id) || !b.llave) return { ok: false, error: 'pedido' };
  if (plan.length < 40) return { ok: false, error: 'el plan viene vacío' };
  if (!claudioLlaveVale_(id, b.llave)) return { ok: false, error: 'llave' };
  claudioRutinaViva_(id);
  var crudo = CacheService.getScriptCache().get('claudioApi_' + id); if (!crudo) return { ok: false, error: 'el pedido ya no está (más de 6 h)' };
  var ped = JSON.parse(crudo); ped.plan = plan.slice(0, 20000); ped.modo = 'ejecutar';
  /* El plan queda con el trabajo antes de lanzarlo: si la API se cae, no se vuelve a pensar, y es lo que la deja tomarlo (claudiorelevo.js). */
  var gp = claudioRelevoPlan_(ped.micro && ped.micro.id, id, ped.plan);
  if (!gp.ok && !gp.no_existe) return { ok: false, reintenta: !!gp.reintenta, error: gp.error };
  /* Con el tope de la API lleno, el plan no se pierde en un «No se pudo»: lo ejecuta la misma rutina que lo armó, con el
     plan de Juan (claudioDonde_, etapa ejecutar). Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md) */
  var donde = claudioDonde_(claudioDondeEstado_('ejecutar', ped));
  if (donde.nivel !== 'api') {
    claudioNivelAvisar_(ped, donde);
    return { ok: false, ejecutalo_tu: true, error: donde.por,
      instruccion: 'La API no puede ahora (' + donde.por + '): NO respondas «No se pudo». Ejecuta tú este mismo plan, completo, en esta sesión (rama, PR, revisiones y unir como siempre) y responde a Alma con la llave del pedido como siempre.' };
  }
  return claudioApiDisparar_(ped, b.nivel === 'complejo' ? 'complejo' : 'sencillo');
}

/* Ajustes → Gasto de Alma (solo el principal): { modo? } dónde trabaja ('fabrica' vuelve al de fábrica) o { tope } el máximo al mes en dólares.
   El tope solo se cambia aquí, con la sesión de Juan: el robot no tiene esa puerta. */
function claudioModoApi_(ses, b) {
  if (!paraClaudePrincipalSes_(ses)) return { ok: false, error: 'Solo el administrador principal cambia dónde trabaja Claudio.' };
  if (b && b.tope !== undefined) return claudioTopeFijar_(b.tope);
  return claudioModoFijar_(b && b.modo);
}
function claudioModoFijar_(modo) {
  var P = PropertiesService.getScriptProperties();
  if (modo === 'fabrica') P.deleteProperty('CLAUDIO_MODO');
  else if (modo) { if (CLAUDIO_MODOS_.indexOf(String(modo)) < 0) return { ok: false, error: 'No conozco ese modo.' }; P.setProperty('CLAUDIO_MODO', String(modo)); }
  return claudioApiEstado_();
}
/* Robot: el modo y cuánto va del mes. { action:'claudio_api' } */
function claudioApiEstado_() {
  var m = claudioApiMes_();
  return { ok: true, modo: claudioModo_(), elegido: claudioModoElegido_(), fabrica: claudioModoFabrica_(), cambio: CLAUDIO_MODO_CAMBIO_,
    mes: m.mes, usado: claudioApiUsado_(m), cobrado: m.usd, corriendo: Object.keys(m.corriendo), estimados: m.estimados, tope: claudioApiTope_(), tope_de_juan: claudioTopeJuan_() > 0, tope_lleno: !claudioApiCabe_(),
    donde: claudioDonde_(claudioDondeEstado_('pedido', null)),
    plan_lleno_hasta: claudioPlanLleno_() ? new Date(claudioPlanLlenoHasta_()).toISOString() : '', esperando_rutina: Object.keys(claudioEspera_()) };
}
