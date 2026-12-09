/* ── Las web apps desde Cloudflare KV (Juan, 9-dic-2026, eligió A: «Cloudflare sirve Hola igual que el Hub y se publica
   solo cada vez que se une algo»). hola.spacioam.com tenía una copia fija en Cloudflare que no se actualizaba al unir:
   el 8-dic los huéspedes seguían con la versión del 30-nov. Ahora cada app es un Worker que lee del KV «hub-paginas» con
   su prefijo (infra/cloudflare/web-app-kv.js) y el Hub sube lo que cambió en el main de su repo:
   - mira el último commit de main de cada app (una llamada por app) cuando mira las apps para publicar el Apps Script
     (pubSoloRevisar_: cada 30 min y al instante con el aviso de la app al unir);
   - si cambió, sube solo los archivos servidos que cambiaron (compare); la primera vez, o si GitHub no da la comparación,
     todos los del árbol;
   - si algo no subió, no anota el commit: la siguiente vuelta lo vuelve a intentar.
   La llave de Cloudflare es la del Hub (CLOUDFLARE_KV_TOKEN) y nunca sale de aquí.
   Decisión 023 (docs/decisiones/023-web-apps-desde-kv.md). ── */
var PUB_WEB_ = { hola: { repo: 'Hola-spacioam', v: 'hola1' }, epi: { repo: 'Epi-spacioam', v: 'epi1' }, mi: { repo: 'mi-spacioam', v: 'mi1' },
  grow: { repo: 'Grow-spacioam', v: 'grow1' }, docs: { repo: 'Docs-spacioam', v: 'docs1' } };   // una app entra aquí cuando su Worker ya lee de KV
var PUB_WEB_PROP_ = 'PUBLICAR_WEB_SHAS';

/* ¿Este archivo del repo de una app se sirve en su sitio? Todo lo que GitHub Pages servía, menos el código del Apps
   Script, las revisiones, las herramientas y los archivos ocultos. */
function pubWebServido_(f) {
  f = String(f || '');
  if (/^(\.github|apps-script|tools|node_modules)\//.test(f) || /(^|\/)\./.test(f)) return false;
  var n = f.split('/').pop(), i = n.lastIndexOf('.');
  return i > 0 && !!PUBLICAR_KV_TIPOS_[n.slice(i + 1).toLowerCase()];
}

/* → { ok, apps: { hola: { sha, subidos, errores } } } (solo las que cambiaron) */
function pubWebRevisar_() {
  var p = PropertiesService.getScriptProperties();
  var tok = String(p.getProperty('CLOUDFLARE_KV_TOKEN') || '').trim();
  if (!tok) return { ok: false, error: 'falta la llave de Cloudflare: ponla en Ajustes → Llaves (CLOUDFLARE_KV_TOKEN)' };
  var antes = {}; try { antes = JSON.parse(p.getProperty(PUB_WEB_PROP_) || '{}') || {}; } catch (e) {}
  var dueno = pubSoloDueno_(), out = {}, ok = true, arbol = false;   // a lo más un árbol completo por vuelta (Grow pesa ~60 MB):
  // varias apps nuevas a la vez no caben en los 6 min de Apps Script; las demás esperan a la vuelta siguiente
  Object.keys(PUB_WEB_).forEach(function (k) {
    var app = PUB_WEB_[k], repo = dueno + '/' + app.repo;
    var c = paraAlmaGh_('GET', '/repos/' + repo + '/commits/main');
    if (!c || c.code !== 200 || !c.json || !c.json.sha) { ok = false; out[k] = { error: 'GitHub ' + ((c && c.code) || 'sin respuesta') }; return; }
    var sha = String(c.json.sha), archivos = null;
    if (antes[k] === sha) return;
    if (antes[k]) {
      var cmp = paraAlmaGh_('GET', '/repos/' + repo + '/compare/' + antes[k] + '...' + sha);
      if (cmp && cmp.code === 200 && cmp.json && Array.isArray(cmp.json.files) && cmp.json.files.length < 300) archivos = cmp.json.files.filter(function (f) { return f.status !== 'removed'; });
    }
    if (!archivos) {   // la primera vez, o una comparación que GitHub no dio entera: todo el árbol
      if (arbol) { out[k] = { pendiente: 'el árbol completo, en la vuelta siguiente' }; return; }
      arbol = true;
      var t = paraAlmaGh_('GET', '/repos/' + repo + '/git/trees/' + sha + '?recursive=1');
      if (!t || t.code !== 200 || !t.json || !Array.isArray(t.json.tree) || t.json.truncated) { ok = false; out[k] = { error: 'GitHub no dio el árbol' }; return; }
      archivos = t.json.tree.filter(function (x) { return x.type === 'blob'; }).map(function (x) { return { filename: x.path, sha: x.sha }; });
    }
    archivos = archivos.filter(function (f) { return f.sha && pubWebServido_(f.filename); });
    var r = archivos.length ? publicarKvLote_(tok, repo, app.v, archivos) : { subidos: 0, errores: [] };
    if (!r.errores.length) antes[k] = sha; else ok = false;   // con errores no se anota: la siguiente vuelta reintenta
    out[k] = { sha: sha, subidos: r.subidos, errores: r.errores };
  });
  p.setProperty(PUB_WEB_PROP_, JSON.stringify(antes));
  return { ok: ok, apps: out };
}
