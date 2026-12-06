/* ── Publicar páginas (Juan, 6-dic-2026: «lo que creo que es más importante es el API de Cloud…»): hub.spacioam.com se
   sirve desde Cloudflare KV (Decisión 006), y hasta hoy las páginas solo subían a KV desde una sesión de Claude Code
   después de unir. Lo que Claudio por la API o Alma unían solos no salía en el Hub.
   Ahora, cada vez que algo se une en main, el workflow «Publicar páginas» (.github/workflows/publicar-paginas.yml) le
   pasa al Hub el commit con la llave compartida (PARA_ALMA_AVISO_KEY), y el Hub sube a KV los archivos servidos que
   cambiaron, con su propia llave de Cloudflare (CLOUDFLARE_KV_TOKEN, Ajustes → Llaves). La llave nunca sale del Hub.
   Decisión 006 (docs/decisiones/006-hub-desde-kv.md). ── */
var PUBLICAR_KV_CUENTA_ = '079bd837867148bbf5d137bf71db8296';
var PUBLICAR_KV_ESPACIO_ = '2504d8b5b65a417698fb32e1a2051453';   // el KV «hub-paginas»
var PUBLICAR_KV_V_ = 'h1';                                         // el prefijo de versión del Worker (infra/cloudflare/hub-spacioam-kv.js)
var PUBLICAR_KV_TIPOS_ = { html: 'text/html; charset=utf-8', js: 'application/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', mp4: 'video/mp4', woff: 'font/woff', woff2: 'font/woff2' };
var PUBLICAR_KV_AASA_ = '.well-known/apple-app-site-association';

/* ¿Este archivo del repo se sirve en hub.spacioam.com? (lo mismo que subía la sesión de Claude Code) */
function publicarKvServido_(f) {
  f = String(f || '');
  if (/^(\.github|apps-script|tools|kits|specs|docs|trabajos|playbooks)\//.test(f)) return false;
  return f === PUBLICAR_KV_AASA_ || /\.(html|js|css|json|svg|png|jpg|webp|mp4|woff2?)$/.test(f);
}
function publicarKvTipo_(f) { return f === PUBLICAR_KV_AASA_ ? 'application/json' : PUBLICAR_KV_TIPOS_[f.split('.').pop()]; }

/* { publicar:'kv', llave, sha, antes? } → { ok, subidos, archivos, errores } */
function publicarKv_(b) {
  b = b || {};
  var llave = paraAlmaAvisoLlave_(); if (!llave) return { ok: false, error: 'el Hub no tiene la llave compartida' };
  if (!paraAlmaLlaveIgual_(String(b.llave || ''), llave)) return { ok: false, error: 'llave incorrecta' };
  var sha = String(b.sha || ''), antes = String(b.antes || '');
  if (!/^[0-9a-f]{40}$/.test(sha)) return { ok: false, error: 'sha' };
  var tok = String(PropertiesService.getScriptProperties().getProperty('CLOUDFLARE_KV_TOKEN') || '').trim();
  if (!tok) return { ok: false, error: 'falta la llave de Cloudflare: ponla en Ajustes → Llaves (CLOUDFLARE_KV_TOKEN)' };
  /* Lo que cambió en el empuje: del commit anterior al nuevo (varios commits juntos) o solo ese commit. */
  var ruta = /^[0-9a-f]{40}$/.test(antes) && !/^0+$/.test(antes) ? '/compare/' + antes + '...' + sha : '/commits/' + sha;
  var c = paraAlmaGh_('GET', '/repos/' + PARA_ALMA_REPO_ + ruta);
  if (!c || c.code !== 200 || !c.json) return { ok: false, error: 'GitHub no dio el cambio (' + ((c && c.code) || 'sin respuesta') + ')' };
  var archivos = (c.json.files || []).filter(function (f) { return f.status !== 'removed' && publicarKvServido_(f.filename) && f.sha; });
  if (!archivos.length) return { ok: true, subidos: 0, archivos: [], errores: [] };
  var lote = [], tam = 0, subidos = 0, errores = [];
  function enviar() {
    if (!lote.length) return;
    var r = uf_('https://api.cloudflare.com/client/v4/accounts/' + PUBLICAR_KV_CUENTA_ + '/storage/kv/namespaces/' + PUBLICAR_KV_ESPACIO_ + '/bulk',
      { method: 'put', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tok }, payload: JSON.stringify(lote) });
    var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
    if (r.getResponseCode() === 200 && j.success) subidos += lote.length;
    else { console.error('publicarKv_: Cloudflare ' + r.getResponseCode()); lote.forEach(function (x) { errores.push(x.key.slice(PUBLICAR_KV_V_.length + 2)); }); }
    lote = []; tam = 0;
  }
  archivos.forEach(function (f) {
    var bl = paraAlmaGh_('GET', '/repos/' + PARA_ALMA_REPO_ + '/git/blobs/' + f.sha);
    if (!bl || bl.code !== 200 || !bl.json || bl.json.encoding !== 'base64') { errores.push(f.filename); return; }
    var v = String(bl.json.content || '').replace(/\s/g, '');
    if (tam + v.length > 20000000) enviar();   // lotes de ~20 MB (UrlFetch acepta 50 MB)
    lote.push({ key: PUBLICAR_KV_V_ + ':/' + f.filename, value: v, base64: true, metadata: { ct: publicarKvTipo_(f.filename) } });
    tam += v.length;
  });
  enviar();
  return { ok: !errores.length, subidos: subidos, archivos: archivos.map(function (f) { return f.filename; }), errores: errores };
}
