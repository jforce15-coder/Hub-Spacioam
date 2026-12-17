/* Prueba desechable «publicar sin versiones»: la cáscara se publica UNA vez y llama a la biblioteca en modo desarrollo. */
function doGet(e) {
  var t0 = Date.now(), r = Real.hola('cascara');
  r.ms_biblioteca = Date.now() - t0;
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function doPost(e) { return doGet(e); }
