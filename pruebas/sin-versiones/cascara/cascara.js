/* Prueba desechable «publicar sin versiones»: la cáscara se publica UNA vez y llama a la biblioteca en modo desarrollo. */
function doGet(e) {
  var t0 = Date.now(), r = Real.hola('cascara');
  r.ms_biblioteca = Date.now() - t0;
  if (e && e.parameter && e.parameter.recursos) {
    r.biblioteca = Real.recursos();
    try { r.script_id_cascara = ScriptApp.getScriptId(); } catch (x) { r.script_id_cascara = 'error: ' + x.message; }
    try { r.cache_cascara_ve = CacheService.getScriptCache().get('quien'); } catch (x) { r.cache_cascara_ve = 'error: ' + x.message; }
  }
  if (e && e.parameter && e.parameter.prueba2) {
    r.prueba2 = Real.prueba2(e.parameter.prueba2);
    try { r.activadores_cascara = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); }); } catch (x) { r.activadores_cascara = 'error: ' + x.message; }
    try { r.cascara_ve_P2 = PropertiesService.getScriptProperties().getProperty('P2'); } catch (x) { r.cascara_ve_P2 = 'error: ' + x.message; }
    try { r.url_cascara = ScriptApp.getService().getUrl(); } catch (x) { r.url_cascara = 'error: ' + x.message; }
  }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function doPost(e) { return doGet(e); }
function prueba2Tic() { Real.prueba2Tic(); }
/* La que alma@ corre UNA vez en el editor para tocar Permitir. */
function autorizar() { console.log(JSON.stringify(Real.prueba2('activador'))); }
