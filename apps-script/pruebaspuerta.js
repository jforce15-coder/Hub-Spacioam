/* ═══ PRUEBAS · la puerta del Hub (31-dic-2026) ════════════════════════════════════════════════════════════════════════════
   Las Pruebas (la Prueba guiada, su historial, la prueba visual, el registro de pruebas y la Prueba A/B de skills contra agentes)
   son una parte aparte del Hub (traslado/aparte.js con la frontera traslado/aparte/pruebas.json): cuando se enciendan, vivirán en
   su propio proyecto de Apps Script, como biblioteca. Este archivo se queda en el Hub porque un activador solo lo puede crear,
   y solo lo corre, el proyecto que recibe: aquí se programan y se quitan los dos disparos (pruebaAbHora y pruebasCerrar), y nada
   más. Qué hace cada corrida lo decide el código de Pruebas (pruebaab.js y pruebas.js).
   Decisión 258 (docs/decisiones/258-reportes-y-pruebas-aparte.md) */

/* El disparo de cada hora de la Prueba A/B: lo quita y, con crear, lo pone de nuevo. Si Google falla, tira: quien llama decide. */
function pabDisparador_(crear) {
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'pruebaAbHora'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  if (crear) ScriptApp.newTrigger('pruebaAbHora').timeBased().everyHours(1).create();
}
function pabDisparadorHay_() { return ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'pruebaAbHora'; }); }
/* El disparo de una sola vez que cierra la ventana del registro de pruebas. «cuando» va en milisegundos: una fecha armada en
   otro proyecto no es una fecha para este (cada proyecto de Apps Script tiene su propio Date). */
function pruebasCerrarQuitar_() { ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'pruebasCerrar') ScriptApp.deleteTrigger(t); }); }
function pruebasCerrarEn_(cuando) { ScriptApp.newTrigger('pruebasCerrar').timeBased().at(new Date(Number(cuando))).create(); }
/* Los dos activadores. Google los llama por nombre y en el Hub; la corrida es de Pruebas. */
function pruebaAbHora() { pabHora_(); }
function pruebasCerrar() { pruebasCierre_(); }
