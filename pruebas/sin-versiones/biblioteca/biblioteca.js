/* Prueba desechable «publicar sin versiones» (no es parte del Hub). La biblioteca guarda el código real; la cáscara la
   usa en modo desarrollo. Cambiar CODIGO_ y volver a subir: la cáscara debería responder lo nuevo sin versión nueva. */
var CODIGO_ = 'C';
function hola(origen) {
  var t0 = Date.now(), x = 0;
  for (var i = 0; i < 2000; i++) x += i % 7;   // un poco de trabajo, igual en los dos caminos
  return { ok: true, codigo: CODIGO_, origen: origen || 'directo', ms_dentro: Date.now() - t0, x: x };
}
function doGet(e) { return ContentService.createTextOutput(JSON.stringify(hola('directo'))).setMimeType(ContentService.MimeType.JSON); }
function doPost(e) { return doGet(e); }

/* Qué ve la biblioteca: su id, su caché y su candado (pregunta 4). */
function recursos() {
  var r = { codigo: CODIGO_ };
  try { r.script_id = ScriptApp.getScriptId(); } catch (e) { r.script_id = 'error: ' + e.message; }
  try { CacheService.getScriptCache().put('quien', 'biblioteca', 600); r.cache_biblioteca = CacheService.getScriptCache().get('quien'); } catch (e) { r.cache = 'error: ' + e.message; }
  try { var l = LockService.getScriptLock(); r.lock = l.tryLock(1000); l.releaseLock(); } catch (e) { r.lock = 'error: ' + e.message; }
  return r;
}
