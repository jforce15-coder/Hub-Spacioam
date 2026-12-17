/* Prueba desechable «publicar sin versiones» (no es parte del Hub). La biblioteca guarda el código real; la cáscara la
   usa en modo desarrollo. Cambiar CODIGO_ y volver a subir: la cáscara debería responder lo nuevo sin versión nueva. */
var CODIGO_ = 'B';
function hola(origen) {
  var t0 = Date.now(), x = 0;
  for (var i = 0; i < 2000; i++) x += i % 7;   // un poco de trabajo, igual en los dos caminos
  return { ok: true, codigo: CODIGO_, origen: origen || 'directo', ms_dentro: Date.now() - t0, x: x };
}
function doGet(e) { return ContentService.createTextOutput(JSON.stringify(hola('directo'))).setMimeType(ContentService.MimeType.JSON); }
function doPost(e) { return doGet(e); }
