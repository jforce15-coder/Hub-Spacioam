/* LAS PÁGINAS NO SE CAEN SIN KV (Juan, 1-ene-2027: «No están funcionando las plataformas»). Con un KV que falla como cuando se
   agota el cupo del día, el Hub y las web apps tienen que salir de GitHub; si GitHub tampoco responde, una página de pausa, nunca
   una excepción (error 1101). Decisión 273 (docs/decisiones/273-las-paginas-no-se-caen-sin-kv.md). node .github/hub-sin-kv.mjs */
import fs from 'fs';
import { execFileSync } from 'child_process';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const yo = path.dirname(fileURLToPath(import.meta.url));
const trae = async (f) => (await import(pathToFileURL(path.join(yo, '..', 'infra', 'cloudflare', f)).href)).default;
const hub = await trae('hub-spacioam-kv.js'), web = await trae('web-app-kv.js');
let fallo = 0, pedidos = [], github = 'bien', lecturas = 0;
const ok = (c, m) => { console.log((c ? '✓ ' : '::error::') + m); if (!c) fallo = 1; };
const ARCHIVOS = { 'Hub-Spacioam/main/alma/inicio.html': 'inicio', 'Hub-Spacioam/main/404.html': 'no está', 'Hola-spacioam/main/index.html': 'hola', 'Epi-spacioam/main/index.html': 'epi', 'mi-spacioam/main/index.html': 'mi', 'Grow-spacioam/main/index.html': 'grow', 'Docs-spacioam/main/index.html': 'docs' };
globalThis.fetch = async (u) => {
  pedidos.push(u);
  if (github === 'caido') return new Response('x', { status: 503 });
  const k = String(u).replace('https://raw.githubusercontent.com/jforce15-coder/', '');
  return k in ARCHIVOS ? new Response(ARCHIVOS[k]) : new Response('404', { status: 404 });
};
const roto = { getWithMetadata: async () => { throw new Error('KV get() limit exceeded for the day.'); } };
const pide = async (w, u, env) => { const r = await w.fetch(new Request(u), env); return { s: r.status, t: await r.text(), ct: r.headers.get('content-type') || '' }; };
let r = await pide(hub, 'https://hub.spacioam.com/alma/inicio.html', { P: roto });
ok(r.s === 200 && r.t === 'inicio' && /^text\/html/.test(r.ct), 'sin KV, el Hub sale de GitHub y con su tipo');
for (const v of ['hola', 'epi', 'mi', 'grow', 'docs']) { r = await pide(web, 'https://' + v + '.spacioam.com/', { P: roto, V: v + '1' }); ok(r.s === 200 && r.t === v, 'sin KV, ' + v + ' sale de su propio repositorio'); }
r = await pide(hub, 'https://hub.spacioam.com/no/existe.html', { P: roto }); ok(r.s === 404 && r.t === 'no está', 'sin KV, lo que no existe sigue dando 404');
for (const ruta of ['/apps-script/doPost.js', '//apps-script/doPost.js', '/%2fapps-script/doPost.js', '/%5capps-script/doPost.js', '/.github/hub-kv.mjs', '/%2e%2e%2fotro/x.js']) for (const [w, h, e] of [[hub, 'hub', { P: roto }], [web, 'hola', { P: roto, V: 'hola1' }]]) {
  pedidos = []; r = await pide(w, 'https://' + h + '.spacioam.com' + ruta, e);
  ok(r.s === 404 && !pedidos.some(u => /apps-script|\.github\/|otro/.test(u)), 'sin KV no se sirve lo que ' + h + ' no publica: ' + ruta);
}
// Lo que sale de respaldo es lo que se publica, con las mismas reglas de .github/cupo_kv.py (servido_hub y servido_web).
const casos = ['index.html', 'a/b.js', 'assets/x.jpeg', 'js/x.jsx', 'ds/x.otf', 'x.txt', 'docs/x.html', 'kits/x.html', 'tools/x.js', 'x.png', 'x.PNG', 'app.build.v', 'nota.md', '.oculto/x.js', '.well-known/apple-app-site-association'];
const py = `import json,sys\nsys.path.insert(0,sys.argv[1])\nimport cupo_kv as c\nt=json.loads(sys.argv[3])\nprint(json.dumps([[bool(c.servido_hub(f)),bool(c.servido_web(f,t))] for f in json.loads(sys.argv[2])]))`;
const fuente = fs.readFileSync(path.join(yo, '..', 'apps-script', 'publicarkv.js'), 'utf8');
const TIPOS_HUB = (0, eval)('(' + /PUBLICAR_KV_TIPOS_ = (\{[\s\S]*?\});/.exec(fuente)[1] + ')');
const reglas = JSON.parse(execFileSync('python3', ['-B', '-c', py, yo, JSON.stringify(casos), JSON.stringify(TIPOS_HUB)], { encoding: 'utf8' }));
for (const [i, f] of casos.entries()) for (const [n, w, e] of [[0, hub, { P: roto }], [1, web, { P: roto, V: 'hola1' }]]) {
  pedidos = []; await pide(w, 'https://x.spacioam.com/' + f, e); const salio = pedidos.some(u => u.endsWith('/main/' + f));
  if (salio !== reglas[i][n]) ok(false, f + ': el respaldo ' + (salio ? 'lo sirve' : 'no lo sirve') + ' y la publicación ' + (reglas[i][n] ? 'sí' : 'no') + (n ? ' (web)' : ' (hub)'));
}
ok(!fallo, 'el respaldo sirve exactamente lo que se publica');
github = 'caido';
for (const [w, u, e] of [[hub, 'https://hub.spacioam.com/alma/inicio.html', { P: roto }], [web, 'https://hola.spacioam.com/', { P: roto, V: 'hola1' }]]) { r = await pide(w, u, e); ok(r.s === 503 && /Volvemos en un momento/.test(r.t), 'sin KV ni GitHub, ' + new URL(u).host + ' muestra la pausa, no un error'); }
r = await pide(web, 'https://hola.spacioam.com/%E0%A4%A', { P: roto, V: 'hola1' }); ok(r.s === 400, 'una dirección mal escrita da 400 en las web apps');
const guardado = new Map(); globalThis.caches = { default: { match: async (k) => { const c = guardado.get(k); return c && c.clone(); }, put: async (k, v) => { guardado.set(k, v); } } };
const bueno = { getWithMetadata: async (k) => { lecturas++; return k === 'hola1:/index.html' ? { value: new TextEncoder().encode('kv').buffer, metadata: { ct: 'text/html; charset=utf-8' } } : null; } };
for (let i = 0; i < 5; i++) { r = await pide(web, 'https://hola.spacioam.com/', { P: bueno, V: 'hola1' }); if (r.t !== 'kv') ok(false, 'la memoria cambió la página'); }
ok(lecturas === 1, 'cinco visitas seguidas gastan una sola lectura (' + lecturas + ')');
// Los tipos de respaldo son los mismos con que se publica: sin «jsx» y «v», Epi y Docs abrían vacías.
const tipos = (t, n) => { const m = new RegExp(n + ' = (\\{[\\s\\S]*?\\});').exec(t); return m ? JSON.stringify(Object.entries((0, eval)('(' + m[1] + ')')).sort()) : n; };
for (const f of ['hub-spacioam-kv.js', 'web-app-kv.js']) ok(tipos(fs.readFileSync(path.join(yo, '..', 'infra', 'cloudflare', f), 'utf8'), 'TIPOS') === tipos(fuente, 'PUBLICAR_KV_TIPOS_'), f + ': los tipos de respaldo son los de PUBLICAR_KV_TIPOS_');
process.exit(fallo);
