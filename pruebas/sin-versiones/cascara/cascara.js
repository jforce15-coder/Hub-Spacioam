/* Prueba desechable «publicar sin versiones»: la cáscara se publica UNA vez y llama a la biblioteca en modo desarrollo. */
function doGet(e) {
  var t0 = Date.now(), r = Real.hola('cascara');
  r.ms_biblioteca = Date.now() - t0;
  if (e && e.parameter && e.parameter.recursos) {
    r.biblioteca = Real.recursos();
    try { r.script_id_cascara = ScriptApp.getScriptId(); } catch (x) { r.script_id_cascara = 'error: ' + x.message; }
    try { r.cache_cascara_ve = CacheService.getScriptCache().get('quien'); } catch (x) { r.cache_cascara_ve = 'error: ' + x.message; }
  }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function doPost(e) { return doGet(e); }
