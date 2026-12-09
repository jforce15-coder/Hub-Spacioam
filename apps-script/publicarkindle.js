/* ── La Actualización automática (Kindle) sale sola (Juan, 9-dic-2026: «sí, kindle-firma»). La llave que
   firma vive en el Worker kindle-firma (secreto de Cloudflare; infra/cloudflare/kindle-firma.js), no en una sesión:
   antes solo la tenía la computadora de una sesión de Claude (se borra al cerrarla) y la versión 26 nunca salió.
   En cada vuelta de la revisión de publicación (pubSoloRevisar_: cada 30 min y al instante con el aviso de una unión) el
   Hub compara la versión de tablero_version.lua en main con la del aviso publicado; si main es mayor, le pide al Worker
   que firme y publique. El Worker lo revisa todo otra vez (solo main, solo una versión mayor, la huella y la llave), así
   que el pedido no lleva llave. Si falla, espera 10 min antes de volver a pedir.
   Decisión 004 (docs/decisiones/004-kindle-ota-firmada.md). ── */
var PUB_KINDLE_FIRMA_ = 'https://kindle-firma.jforce15.workers.dev/publicar';
var PUB_KINDLE_AVISO_ = 'https://hub.spacioam.com/kindle/ota/tablero.txt';
var PUB_KINDLE_VERSION_ = 'kindle/koreader/tablero.koplugin/tablero_version.lua';
var PUB_KINDLE_PROP_ = 'PUBLICAR_KINDLE';   // { v: la última versión que el Worker publicó, f: cuándo falló por última vez }
var PUB_KINDLE_ESPERA_ = 10 * 60 * 1000;

/* La versión de tablero_version.lua en main (0 si GitHub no la dio). */
function pubKindleMain_() {
  var r = paraAlmaGh_('GET', '/repos/' + pubSoloDueno_() + '/' + PUB_SOLO_HUB_ + '/contents/' + PUB_KINDLE_VERSION_ + '?ref=main');
  if (!r || r.code !== 200 || !r.json || !r.json.content) return 0;
  var t = Utilities.newBlob(Utilities.base64Decode(String(r.json.content).replace(/\s/g, ''))).getDataAsString();
  var m = /version\s*=\s*(\d+)/.exec(t); return m ? Number(m[1]) : 0;
}
/* La versión del aviso que ya bajan los Kindle (0 si no hay). */
function pubKindlePublicada_() {
  var r = uf_(PUB_KINDLE_AVISO_ + '?t=' + Date.now(), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return 0;
  var m = /\nversion (\d+)\n/.exec(r.getContentText()); return m ? Number(m[1]) : 0;
}

/* → null (nada que hacer) o { ok, version | error }. */
function pubKindleRevisar_() {
  var p = PropertiesService.getScriptProperties(), st = {};
  try { st = JSON.parse(p.getProperty(PUB_KINDLE_PROP_) || '{}') || {}; } catch (e) {}
  if (st.f && Date.now() - Number(st.f) < PUB_KINDLE_ESPERA_) return null;
  var main = pubKindleMain_();
  if (!main || main <= Number(st.v || 0)) return null;
  if (main <= pubKindlePublicada_()) { st.v = main; p.setProperty(PUB_KINDLE_PROP_, JSON.stringify(st)); return null; }
  var r = uf_(PUB_KINDLE_FIRMA_, { method: 'post', contentType: 'application/json', payload: '{}', muteHttpExceptions: true }), j = {};
  try { j = JSON.parse(r.getContentText()) || {}; } catch (e) {}
  if (j.ok && Number(j.version) >= main) { st = { v: Number(j.version) }; p.setProperty(PUB_KINDLE_PROP_, JSON.stringify(st)); return { ok: true, version: Number(j.version) }; }
  st.f = Date.now(); p.setProperty(PUB_KINDLE_PROP_, JSON.stringify(st));
  return { ok: false, error: String(j.error || ('kindle-firma ' + r.getResponseCode())).slice(0, 200) };
}
