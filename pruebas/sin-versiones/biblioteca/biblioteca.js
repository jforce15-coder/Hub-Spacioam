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

/* Prueba 2: Propiedades, activador de tiempo, getUrl, Gmail avanzado y UrlFetch, vistos desde la biblioteca. */
function prueba2(que) {
  var r = { codigo: CODIGO_, que: que || '' }, f = new Date().toISOString();
  try { var sp = PropertiesService.getScriptProperties(); sp.setProperty('P2', f); r.props_script = sp.getProperty('P2'); r.tic = sp.getProperty('P2_TIC'); } catch (e) { r.props_script = 'error: ' + e.message; }
  try { var up = PropertiesService.getUserProperties(); up.setProperty('P2U', f); r.props_usuario = up.getProperty('P2U'); } catch (e) { r.props_usuario = 'error: ' + e.message; }
  try { r.url = ScriptApp.getService().getUrl(); } catch (e) { r.url = 'error: ' + e.message; }
  try {
    if (que === 'activador') {
      ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'prueba2Tic') ScriptApp.deleteTrigger(t); });
      ScriptApp.newTrigger('prueba2Tic').timeBased().after(60000).create();
      r.activador_creado = true;
    }
    r.activadores_biblioteca = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); });
  } catch (e) { r.activador = 'error: ' + e.message; }
  try { r.gmail = Gmail.Users.getProfile('me').messagesTotal > 0; } catch (e) { r.gmail = 'error: ' + e.message; }
  try { r.fetch = UrlFetchApp.fetch('https://www.google.com').getResponseCode(); } catch (e) { r.fetch = 'error: ' + e.message; }
  return r;
}
function prueba2Tic() { PropertiesService.getScriptProperties().setProperty('P2_TIC', new Date().toISOString() + ' ' + CODIGO_); }
