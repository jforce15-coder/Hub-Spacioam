/* El cambio a los modelos actuales, con un interruptor por función y APAGADO de fábrica (23-dic-2026).
   Propiedad del script IA_MODELO_NUEVO: las funciones encendidas, separadas por coma (redactar, verificar, clasificar,
   chat). Vacía o sin crear = todo como hoy, letra por letra. Quitar un nombre la apaga en el siguiente mensaje.
   Antes de encender una: docs/specs/modelos-nuevos-comparacion.md (falta comparar la calidad con casos reales).
   Los modelos nuevos rechazan (error 400) cosas que los de hoy aceptan; cuerpoNuevo_ las resuelve en un solo lugar.
   La llamada y el Modo calle no cambian con este interruptor (agModelo_, agente.js). Check: .github/modelo-nuevo.js. */
var MODELO_NUEVO_FUNCIONES_ = ['redactar', 'verificar', 'clasificar', 'chat'];
var MODELO_NUEVO_MAPA_ = [[/sonnet-4/, 'claude-sonnet-5-6'], [/haiku-4/, 'claude-haiku-5-5']];

function modeloNuevoLista_() {
  try {
    return String(PropertiesService.getScriptProperties().getProperty('IA_MODELO_NUEVO') || '').toLowerCase().split(',')
      .map(function (x) { return x.trim(); }).filter(function (x) { return MODELO_NUEVO_FUNCIONES_.indexOf(x) >= 0; });
  } catch (e) { return []; }
}
function modeloDe_(funcion, actual) {
  return modeloNuevoLista_().indexOf(funcion) < 0 ? actual : modeloEquivale_(actual) || actual;
}
/* El equivalente de un modelo, o ''. Lo usa también la escalera (ia.js) cuando Claude dice que el de siempre ya no existe. Decisión 181 (docs/decisiones/181-modelo-retirado.md) */
function modeloEquivale_(actual) {
  var m = MODELO_NUEVO_MAPA_.filter(function (x) { return x[0].test(String(actual)); })[0];
  return m ? m[1] : '';
}

/* El cuerpo que acepta cada modelo nuevo. Con el interruptor vacío, o con un cuerpo que ya viene preparado (sin temperature:
   el camino rápido), devuelve el mismo. max_tokens sube porque estos modelos cuentan más tokens por el mismo texto (hasta
   35 %) y, en el que siempre piensa, lo que piensa sale de ahí: sin margen, la respuesta llegaría cortada o vacía. */
/* forzar: el modelo se cambió porque el de siempre se retiró (ia.js); se prepara aunque el interruptor esté vacío y sin temperature. */
var MODELO_NUEVO_PIENSA_ = 2000;
function cuerpoNuevo_(cuerpo, forzar) {
  var piensa = /sonnet-5-6/.test(cuerpo.model), rapido = /haiku-5-5/.test(cuerpo.model);
  if ((!piensa && !rapido) || (!forzar && (!('temperature' in cuerpo) || !modeloNuevoLista_().length))) return cuerpo;
  var c = Object.assign({}, cuerpo);
  delete c.temperature; delete c.top_p; delete c.top_k;
  c.output_config = Object.assign({ effort: 'low' }, c.output_config);   // de fábrica es medium: más lento y más caro
  c.max_tokens = Math.ceil((c.max_tokens || 1500) * 1.35) + (piensa ? MODELO_NUEVO_PIENSA_ : 0);
  if (piensa) {
    delete c.thinking;   // no se puede apagar: disabled da 400
    if (c.tool_choice && /^(any|tool)$/.test(c.tool_choice.type)) c.tool_choice = { type: 'auto' };   // obligar una herramienta da 400
  } else c.thinking = { type: 'disabled' };   // como hoy: contesta sin pensar antes
  return c;
}

/* Los mensajes sin los bloques de razonamiento, o null si no traían. El modelo nuevo los ata a la conversación donde nacieron:
   si el system o las herramientas cambian a mitad de camino (seguir en segundo plano), da 400 y claudeTools_ repite sin ellos. */
function sinRazonar_(messages) {
  var habia = false;
  var m = (messages || []).map(function (x) {
    if (!x || x.role !== 'assistant' || !Array.isArray(x.content)) return x;
    var c = x.content.filter(function (b) { return !b || !/^(redacted_)?thinking$/.test(b.type); });
    if (c.length === x.content.length) return x;
    habia = true; return { role: x.role, content: c };
  }).filter(function (x) { return !(x && Array.isArray(x.content) && !x.content.length); });
  return habia ? m : null;
}
