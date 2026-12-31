/* ═══ REPORTES · la puerta del Hub (31-dic-2026) ═══════════════════════════════════════════════════════════════════════════
   Los Reportes (el de la operación, el del día, el del mes, los de llamadas y navegación, el Reporte vivo y la pestaña Reportes)
   son una parte aparte del Hub (traslado/aparte.js con la frontera traslado/aparte/reportes.json): cuando se enciendan, vivirán
   en su propio proyecto de Apps Script, como biblioteca. Este archivo se queda en el Hub porque un activador solo lo puede
   crear, y solo lo corre, el proyecto que recibe: aquí se programan y se quitan los dos disparos (reporteDia y reporteOperacion),
   y nada más. Cuándo toca, el cupo y el armado los decide el código de Reportes (reportedia.js y reporteoperacion.js).
   Decisión 258 (docs/decisiones/258-reportes-y-pruebas-aparte.md) */
var REP_DISPAROS_ = ['reporteDia', 'reporteOperacion'];

/* Quita los disparos de una vez que quedaron de esa función; nunca toca los de otra. Si Google falla, tira: quien llama decide. */
function repQuitarDisparos_(fn) {
  if (REP_DISPAROS_.indexOf(fn) < 0) throw new Error('repQuitarDisparos_: «' + fn + '» no es un disparo de Reportes');
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === fn; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
}
/* Programa una corrida aparte: el del día a los 90 s y el de la operación al minuto (los mismos plazos de siempre). Solo los dos
   de la lista, con su nombre escrito: la Entrada fija (traslado/entrada-fija.js) lee de aquí qué funciones llama Google por nombre. */
function repProgramar_(fn) {
  repQuitarDisparos_(fn);
  if (fn === 'reporteDia') ScriptApp.newTrigger('reporteDia').timeBased().after(90000).create();
  else ScriptApp.newTrigger('reporteOperacion').timeBased().after(60000).create();
}
/* Los dos activadores. Google los llama por nombre y en el Hub; la corrida es de Reportes. */
function reporteDia() {
  try { repQuitarDisparos_('reporteDia'); } catch (e) {}
  rddCorrida_();
}
function reporteOperacion() {
  try { repQuitarDisparos_('reporteOperacion'); } catch (e) {}
  ropCorrida_();
}
