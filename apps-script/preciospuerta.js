/* ═══ PRECIOS · la puerta del Hub (30-dic-2026) ════════════════════════════════════════════════════════════════════════════
   Precios del día y las Señales de demanda viven en su propio proyecto de Apps Script, como biblioteca del Hub (traslado/aparte.js
   con la frontera traslado/aparte/precios.json). Este archivo se queda en el Hub porque un activador solo lo puede crear, y solo
   lo corre, el proyecto que recibe: aquí se programan y se quitan los dos disparos (preciosDia y preciosSenales), y nada más.
   Cuándo toca, el cupo y todo lo demás lo decide el código de Precios (preciosdia.js y preciossenales.js), que llega por el puente.
   Mientras su proyecto no exista («fuera» en traslado/proyectos.json), esas funciones responden { ok: false } y aquí no pasa nada.
   Decisión 251 (docs/decisiones/251-precios-aparte.md) */
var PREC_DISPAROS_ = ['preciosDia', 'preciosSenales'];

/* Quita los disparos de una vez que quedaron de esa función. Nunca toca los de otra. */
function precQuitarDisparos_(fn) {
  if (PREC_DISPAROS_.indexOf(fn) < 0) return false;
  try { ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === fn; }).forEach(function (t) { ScriptApp.deleteTrigger(t); }); } catch (e) { return false; }
  return true;
}
/* Programa una corrida aparte, dentro de un minuto. Solo las dos de la lista, con su nombre escrito: la Entrada fija
   (traslado/entrada-fija.js) lee de aquí qué funciones llama Google por nombre. */
function precProgramar_(fn) {
  if (PREC_DISPAROS_.indexOf(fn) < 0) throw new Error('precProgramar_: «' + fn + '» no es un disparo de Precios');
  precQuitarDisparos_(fn);
  if (fn === 'preciosDia') ScriptApp.newTrigger('preciosDia').timeBased().after(60000).create();
  else ScriptApp.newTrigger('preciosSenales').timeBased().after(60000).create();
  return true;
}
/* Los dos activadores. Google los llama por nombre y en el Hub; la corrida es de Precios. */
function preciosDia() { return pdiCorrida_(); }
function preciosSenales() { return pseCorrida_(); }
/* Desde aprender (cada hora): si Precios del día dice que toca, programa su corrida. true solo si quedó programada. */
function pdiSiToca_(ahora) {
  ahora = ahora || Date.now();
  if (pdiTocaProgramar_(ahora) !== true) return false;
  try { precProgramar_('preciosDia'); } catch (e) { console.error('pdiSiToca_: ' + e); return false; }
  pdiProgramada_(ahora);
  return true;
}
/* Lo mismo para el recolector de Señales de demanda. */
function pseSiToca_(ahora) {
  ahora = ahora || Date.now();
  if (pseTocaProgramar_(ahora) !== true) return false;
  try { precProgramar_('preciosSenales'); } catch (e) { console.error('pseSiToca_: ' + e); return false; }
  pseProgramada_(ahora);
  return true;
}
/* Lo que Alma anota como señal de demanda (agente.js, precio_por_noche con que = «senal»). La pregunta la hace el código: en el
   turno en que se preguntó no se anota, diga lo que diga la llamada; el sí llega en otro turno. A Precios le pasa las palabras
   de Juan de este turno (envioTurnoTexto_, envioconfirma.js). ctx: el del turno (agEjecutar_).
   Decisión 250 (docs/decisiones/250-senales-de-demanda.md). */
function precSenalDeAlma_(adm, inp, ctx) {
  ctx = ctx || {};
  var dato = {}; Object.keys(inp || {}).forEach(function (k) { dato[k] = inp[k]; });
  if (ctx.senalPreguntada) dato.confirmado = false;
  var r = pseHerramienta_(adm, dato, typeof envioTurnoTexto_ === 'function' ? envioTurnoTexto_() : '');
  if (r && r.falta_confirmar) ctx.senalPreguntada = true;
  if (r && r.hecho && ctx.hechas) ctx.hechas.push({ tipo: 'dato', resumen: r.hecho });
  return r;
}
