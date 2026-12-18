/* Las web apps desde KV (apps-script/publicarweb.js; Juan, 9-dic-2026, eligió A), con dobles. Decisión 023 (docs/decisiones/023-web-apps-desde-kv.md). Revisa que:
   1. sin la llave de Cloudflare lo dice y no sube nada;
   2. la primera vez sube todo lo servido del árbol (ni apps-script, ni .github, ni tools, ni ocultos, ni lo que no se sirve),
      con el prefijo de la app, y anota el commit;
   3. sin commit nuevo no hace nada; con uno nuevo sube solo lo que cambió (compare) y no lo borrado;
   4. si Cloudflare se niega, no anota el commit (la siguiente vuelta reintenta);
   5. la revisión de cada 30 min (pubSoloRevisar_) la llama, y el Worker lee su prefijo de env.V.
   node .github/publicar-web.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const { armar } = require('./prompts-armados.js');
const a = armar(DIR), ctx = a._ctx, R = (c) => vm.runInContext(c, ctx);
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
let mem = {}, gh = [], cf = [], MAIN = 'a'.repeat(40);
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); } }) };
ctx.pubSoloDueno_ = () => 'duena';
const ARBOL = [
  { path: 'index.html', type: 'blob', sha: 'b1' }, { path: 'build/app.js', type: 'blob', sha: 'b2' }, { path: 'app/app.jsx', type: 'blob', sha: 'b3' },
  { path: 'assets/fonts/x.otf', type: 'blob', sha: 'b4' }, { path: 'Spacio AM Guest App.html', type: 'blob', sha: 'b5' },
  { path: 'apps-script/Código.js', type: 'blob', sha: 'n1' }, { path: '.github/workflows/x.yml', type: 'blob', sha: 'n2' },
  { path: 'tools/compilar.js', type: 'blob', sha: 'n3' }, { path: '.clasp.json', type: 'blob', sha: 'n4' }, { path: 'CNAME', type: 'blob', sha: 'n5' },
  { path: 'README.md', type: 'blob', sha: 'n6' }, { path: 'assets', type: 'tree', sha: 't1' }];
ctx.paraAlmaGh_ = (m, ruta) => {
  gh.push(ruta);
  if (/\/commits\/main$/.test(ruta)) return { code: 200, json: { sha: MAIN } };
  if (/\/git\/trees\//.test(ruta)) return { code: 200, json: { tree: ARBOL, truncated: false } };
  if (/\/compare\//.test(ruta)) return { code: 200, json: { files: [{ filename: 'build/app.js', status: 'modified', sha: 'c2' }, { filename: 'viejo.html', status: 'removed', sha: 'c9' }, { filename: 'apps-script/Código.js', status: 'modified', sha: 'c3' }] } };
  if (/\/git\/blobs\//.test(ruta)) return { code: 200, json: { encoding: 'base64', content: 'aG9s\nYQ==' } };
  return { code: 404 };
};
let cfOk = true;
ctx.uf_ = (url, o) => { cf.push({ url, o }); return { getResponseCode: () => (cfOk ? 200 : 403), getContentText: () => JSON.stringify({ success: cfOk }) }; };
const lotes = () => cf.flatMap((x) => JSON.parse(x.o.payload));
const REAL = JSON.parse(R('JSON.stringify(PUB_WEB_)'));   // 1 a 4 con una sola app; la lista real se revisa en 5
R("PUB_WEB_ = { hola: { repo: 'Hola-spacioam', v: 'hola1' } }");

/* 1 */
let r = R('pubWebRevisar_()');
ok(!r.ok && /Ajustes → Llaves/.test(r.error) && !cf.length, '1 · sin la llave de Cloudflare lo dice y no sube nada');
mem.CLOUDFLARE_KV_TOKEN = 'CF';
/* 2 */
r = R('pubWebRevisar_()');
const k1 = lotes().map((x) => x.key).sort();
ok(r.ok && JSON.stringify(k1) === JSON.stringify(['hola1:/Spacio AM Guest App.html', 'hola1:/app/app.jsx', 'hola1:/assets/fonts/x.otf', 'hola1:/build/app.js', 'hola1:/index.html']), '2 · la primera vez sube todo lo servido del árbol con el prefijo hola1 (' + k1.join(', ') + ')');
ok(gh.some((g) => g === '/repos/duena/Hola-spacioam/git/trees/' + MAIN + '?recursive=1'), '2 · lee el árbol del commit de main del repo de la app');
ok(lotes().find((x) => x.key === 'hola1:/app/app.jsx').metadata.ct === 'application/javascript; charset=utf-8' && lotes().find((x) => x.key === 'hola1:/assets/fonts/x.otf').metadata.ct === 'font/otf', '2 · cada uno con su tipo (jsx, otf)');
ok(JSON.parse(mem.PUBLICAR_WEB_SHAS).hola === MAIN, '2 · anota el commit publicado');
ok(cf.every((x) => x.o.headers.Authorization === 'Bearer CF') && !gh.some((g) => /CF/.test(g)), '2 · la llave de Cloudflare va solo a Cloudflare');
/* 3 */
cf = []; gh = []; r = R('pubWebRevisar_()');
ok(r.ok && !cf.length && !Object.keys(r.apps).length, '3 · sin commit nuevo no sube nada');
MAIN = 'b'.repeat(40); cf = []; gh = []; r = R('pubWebRevisar_()');
ok(gh.includes('/repos/duena/Hola-spacioam/compare/' + 'a'.repeat(40) + '...' + MAIN) && JSON.stringify(lotes().map((x) => x.key)) === '["hola1:/build/app.js"]', '3 · con un commit nuevo sube solo lo servido que cambió (ni lo borrado ni el Apps Script)');
/* 4 */
MAIN = 'c'.repeat(40); cfOk = false; r = R('pubWebRevisar_()');
ok(!r.ok && r.apps.hola.errores.length === 1 && JSON.parse(mem.PUBLICAR_WEB_SHAS).hola === 'b'.repeat(40), '4 · si Cloudflare se niega, no anota el commit (reintenta en la siguiente vuelta)');
cfOk = true; cf = []; r = R('pubWebRevisar_()');
ok(r.ok && JSON.parse(mem.PUBLICAR_WEB_SHAS).hola === MAIN && cf.length === 1, '4 · la siguiente vuelta lo vuelve a subir y lo anota');
/* 4b: dos apps nuevas a la vez, un solo árbol completo por vuelta */
R("PUB_WEB_ = { hola: { repo: 'Hola-spacioam', v: 'hola1' }, otra: { repo: 'Otra-spacioam', v: 'otra1' } }");
mem.PUBLICAR_WEB_SHAS = '{}'; cf = []; gh = []; r = R('pubWebRevisar_()');
ok(gh.filter((g) => /\/git\/trees\//.test(g)).length === 1 && r.apps.otra.pendiente && !JSON.parse(mem.PUBLICAR_WEB_SHAS).otra, '4 · con dos apps nuevas sube un solo árbol completo por vuelta (no se pasa de los 6 min)');
cf = []; gh = []; r = R('pubWebRevisar_()');
ok(JSON.parse(mem.PUBLICAR_WEB_SHAS).otra === MAIN && lotes().every((x) => /^otra1:/.test(x.key)), '4 · la vuelta siguiente sube la otra');
/* 5 */
const SOLO = fs.readFileSync(path.join(DIR, 'publicarsolo.js'), 'utf8'), W = fs.readFileSync(path.join(DIR, '..', 'infra', 'cloudflare', 'web-app-kv.js'), 'utf8');
const fRev = SOLO.slice(SOLO.indexOf('function pubSoloRevisar_('), SOLO.indexOf('function pubSoloAviso_('));
const iWeb = fRev.indexOf('pubSoloWeb_(forzar)') >= 0 ? fRev.indexOf('pubSoloWeb_(forzar)') : fRev.indexOf('pubWebRevisar_()');   // pubSoloWeb_ decide dónde (Decisión 133)
ok(iWeb >= 0 && iWeb < fRev.indexOf('if (!cambiaron.length) return') && /pubWebRevisar_\(\)/.test(SOLO), '5 · pubSoloRevisar_ publica las web apps antes de salir por «nada que trasladar»');
ok(/env\.V \+ ':' \+ ruta/.test(W) && !/const V\b/.test(W), '5 · el Worker de las web apps lee el prefijo de su app (env.V), no uno fijo');
const pref = Object.values(REAL).map((x) => x.v), hub = R('PUBLICAR_KV_V_');
ok(pref.length >= 5 && pref.every((v) => /^[a-z]+1$/.test(v) && v !== hub) && new Set(pref).size === pref.length && new Set(Object.values(REAL).map((x) => x.repo.toLowerCase())).size === pref.length, '5 · cada app con su repo y su prefijo, distinto del Hub y de las otras apps (' + pref.join(', ') + ')');
if (fallo) process.exit(1);
console.log('OK · web apps desde KV');
