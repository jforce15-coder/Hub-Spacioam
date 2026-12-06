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
   Tope del mes: US$100 (propiedad CLAUDIO_API_TOPE para cambiarlo). Con el tope lleno no se lanza nada y Alma lo dice.
   Tres modos (Juan, 6-dic-2026: «la orquestación debe quedar dentro de Claude Code… y todo el tema de que salga, ya con
   tokens… en la configuración deberíamos poder cambiarlo»), en Ajustes → Gasto de Alma o con la propiedad CLAUDIO_MODO:
     claude_code · todo en la rutina del plan (como antes)
     hibrido     · la rutina del plan piensa y arma el plan (orquestar); la API lo ejecuta (Sonnet, salvo que el plan
                   pida complejo). La rutina le pasa el plan al Hub con {mejora:1, action:'ejecutar'} (claudioApiEjecutarPlan_).
     tokens      · todo por la API
   Sin elección de Juan: claude_code hasta el 6-dic-2026 y desde el 7-dic-2026 hibrido, el de fábrica («hoy todavía Claude
   Code y automáticamente el día de mañana orquestación Claude Code y todas las ejecuciones con tokens»).
   Decisión 011 (docs/decisiones/011-claudio-tres-modos.md). ── */
var CLAUDIO_API_TOPE_DEF_ = 100;                  // US$ al mes (Juan, 6-dic-2026)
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
function claudioApiTope_() {
  var t = Number(PropertiesService.getScriptProperties().getProperty('CLAUDIO_API_TOPE'));
  return t > 0 ? t : CLAUDIO_API_TOPE_DEF_;
}
function claudioApiMesHoy_() { return Utilities.formatDate(new Date(), 'America/Guatemala', 'yyyy-MM'); }
/* Lo gastado este mes (lo cobrado más lo apartado de lo que sigue corriendo). */
function claudioApiMes_() {
  var m = {}; try { m = JSON.parse(PropertiesService.getScriptProperties().getProperty(CLAUDIO_API_PROP_) || '{}'); } catch (e) { m = {}; }
  if (m.mes !== claudioApiMesHoy_()) m = { mes: claudioApiMesHoy_(), usd: 0, corriendo: {} };
  m.usd = Number(m.usd) || 0; m.corriendo = m.corriendo || {};
  return m;
}
function claudioApiMesGuardar_(m) { PropertiesService.getScriptProperties().setProperty(CLAUDIO_API_PROP_, JSON.stringify(m)); }
function claudioApiUsado_(m) {
  var r = 0; Object.keys(m.corriendo).forEach(function (k) { r += Number(m.corriendo[k]) || 0; });
  return Math.round((m.usd + r) * 100) / 100;
}

/* Lo llama paraClaudeDisparar_ (paraclaude.js). Devuelve lo mismo que la rutina: { ok, url, nivel, nota } o { ok:false, error }. */
function claudioApiDisparar_(pedido, nivel) {
  nivel = nivel === 'sencillo' ? 'sencillo' : 'complejo';   // pedido.plan: la ejecución de un plan que armó la rutina (modo hibrido)
  if (!pedido || !/^pc\d{6,20}$/.test(String(pedido.id || ''))) return { ok: false, nivel: nivel, error: 'pedido sin id' };
  var soltar = null;
  try {
    soltar = candadoTomar_(20000, { lanzar: true });
    var m = claudioApiMes_(), tope = claudioApiTope_(), usado = claudioApiUsado_(m);
    if (usado + CLAUDIO_API_RESERVA_ > tope) return { ok: false, nivel: nivel, error: 'se llenó el tope de Claudio de este mes (US$' + usado + ' de ' + tope + ')' };
    claudioApiGuardarPedido_(pedido, nivel);
    var r = paraAlmaGh_('POST', '/repos/' + PARA_ALMA_REPO_ + '/dispatches', { event_type: 'claudio', client_payload: { id: pedido.id, nivel: nivel } });
    if (!r || r.code !== 204) return { ok: false, nivel: nivel, error: 'GitHub no lanzó a Claudio (' + ((r && r.code) || 'sin respuesta') + ')' };
    m.corriendo[pedido.id] = CLAUDIO_API_RESERVA_; claudioApiMesGuardar_(m);
    return { ok: true, nivel: nivel, url: 'https://github.com/' + PARA_ALMA_REPO_ + '/actions/workflows/claudio.yml', nota: (pedido.plan ? 'La ejecución' : 'Todo') + ' fue por la API (tope del mes: US$' + tope + ').' };
  } catch (e) { console.error('claudioApiDisparar_: ' + e); return { ok: false, nivel: nivel, error: String(e).slice(0, 160) }; }
  finally { if (soltar) soltar(); }
}

/* Lo que llega del workflow (doPost: body.claudio), con la llave compartida.
     pedido → el pedido completo (el workflow lo pasa a Claude sin imprimirlo)
     costo  → { id, usd }: lo que costó de verdad; libera lo apartado
     fallo  → { id, motivo }: si Claude no alcanzó a responder, el Hub responde «No se pudo» por él */
function claudioApiWorkflow_(b) {
  b = b || {};
  var llave = paraAlmaAvisoLlave_(); if (!llave) return { ok: false, error: 'el Hub no tiene la llave' };
  if (!paraAlmaLlaveIgual_(String(b.llave || ''), llave)) return { ok: false, error: 'llave incorrecta' };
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
      delete m.corriendo[id]; m.usd = Math.round((m.usd + usd) * 10000) / 10000; claudioApiMesGuardar_(m);
      return { ok: true, usado: claudioApiUsado_(m), tope: claudioApiTope_() };
    } finally { soltar(); }
  }
  if (b.claudio === 'fallo') {
    if (!crudo) return { ok: false, error: 'el pedido ya no está' };
    var ped = JSON.parse(crudo), motivo = String(b.motivo || 'el trabajo se cortó').replace(/\s+/g, ' ').slice(0, 300);
    /* Con la llave de un solo uso del pedido: si Claude ya respondió, la llave ya no sirve y no se dice nada dos veces. */
    var r = paraClaudeRespuesta_({ id: id, llave: ped.llave, estado: 'fallo', voz: 'Claudio no pudo terminar este pedido. Te dejo el motivo en el chat.',
      detalle: 'Claudio (por la API) no pudo terminar: ' + motivo + '.\nEl pedido sigue guardado: dímelo otra vez y lo vuelve a intentar.' });
    return { ok: true, avisado: !!(r && r.ok) };
  }
  return { ok: false, error: 'qué' };
}

/* La rutina del plan (modo hibrido) terminó de pensar: { mejora:1, action:'ejecutar', id, llave, plan, nivel }.
   La llave del pedido se revisa sin gastarla: la usa la ejecución para responderle a Alma. */
function claudioApiEjecutarPlan_(b) {
  b = b || {};
  var id = String(b.id || ''), plan = String(b.plan || '').trim();
  if (!/^pc\d{6,20}$/.test(id) || !b.llave) return { ok: false, error: 'pedido' };
  if (plan.length < 40) return { ok: false, error: 'el plan viene vacío' };
  var sh = ssAlma_().getSheetByName('ALMA_PARA_CLAUDE'); if (!sh || sh.getLastRow() < 2) return { ok: false, error: 'pedido' };
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 13).getValues(), fila = null;
  for (var k = v.length - 1; k >= 0; k--) if (String(v[k][0]) === id) { fila = v[k]; break; }
  if (!fila || !fila[12] || String(fila[12]) !== paraClaudeHuella_(b.llave)) return { ok: false, error: 'llave' };
  var crudo = CacheService.getScriptCache().get('claudioApi_' + id); if (!crudo) return { ok: false, error: 'el pedido ya no está (más de 6 h)' };
  var ped = JSON.parse(crudo); ped.plan = plan.slice(0, 20000); ped.modo = 'ejecutar';
  return claudioApiDisparar_(ped, b.nivel === 'complejo' ? 'complejo' : 'sencillo');
}

/* Ajustes → Gasto de Alma: el modo (solo el principal). { modo? } para cambiarlo; 'fabrica' vuelve al de fábrica. */
function claudioModoApi_(ses, b) {
  if (!paraClaudePrincipalSes_(ses)) return { ok: false, error: 'Solo el administrador principal cambia dónde trabaja Claudio.' };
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
    mes: m.mes, usado: claudioApiUsado_(m), cobrado: m.usd, corriendo: Object.keys(m.corriendo), tope: claudioApiTope_() };
}
