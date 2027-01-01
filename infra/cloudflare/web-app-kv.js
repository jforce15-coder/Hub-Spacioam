// Las web apps (hola, epi, mi, grow, docs .spacioam.com) servidas desde Cloudflare KV, como el Hub; GitHub es la fuente y el
// Hub sube a KV lo que cambió en main (apps-script/publicarweb.js). Cada app es su propio Worker con este mismo código y dos
// enlaces: P = el KV «hub-paginas» y V = el prefijo de su app (hola1, epi1…). Decisión 023 (docs/decisiones/023-web-apps-desde-kv.md).
/* Que no se caiga (Juan, 1-ene-2027: «No están funcionando las plataformas. Corrígelo»). El plan de Cloudflare deja leer KV
   100,000 veces al día; al pasarlo, cada lectura lanza un error y se caían el Hub y las web apps a la vez (error 1101).
   1) Lo leído queda 60 s en la memoria del borde (Cache API): repetir una página no gasta lecturas.
   2) Si KV falla, el archivo sale de GitHub, que es la fuente, y de lo que el Hub sube (las mismas reglas: servido).
   3) Si las dos fallan, una página dice que volvemos en un momento (503), nunca un error de Cloudflare.
   Decisión 273 (docs/decisiones/273-las-paginas-no-se-caen-sin-kv.md). Prueba: node .github/hub-sin-kv.mjs */
const REPOS = { hola1: 'Hola-spacioam', epi1: 'Epi-spacioam', mi1: 'mi-spacioam', grow1: 'Grow-spacioam', docs1: 'Docs-spacioam' };
const MEMORIA_S = 60;
const TIPOS = { html: 'text/html; charset=utf-8', js: 'application/javascript; charset=utf-8', css: 'text/css; charset=utf-8',   // los mismos de PUBLICAR_KV_TIPOS_ (apps-script/publicarkv.js)
  json: 'application/json; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', mp4: 'video/mp4', woff: 'font/woff', woff2: 'font/woff2',
  jsx: 'application/javascript; charset=utf-8', jpeg: 'image/jpeg', gif: 'image/gif', ico: 'image/x-icon', otf: 'font/otf', ttf: 'font/ttf',
  pdf: 'application/pdf', txt: 'text/plain; charset=utf-8', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', wasm: 'application/wasm', v: 'text/plain; charset=utf-8' };
const FUERA = /^\/(\.github|apps-script|tools|node_modules)\//;
function tipoDe(ruta) {
  if (/\/\/|\\/.test(ruta) || FUERA.test(ruta) || /(^|\/)\./.test(ruta)) return '';   // como servido_web (.github/cupo_kv.py); «//» se saltaba FUERA
  const m = /\.([a-z0-9]+)$/i.exec(ruta);
  return (m && TIPOS[m[1].toLowerCase()]) || '';
}
async function deGithub(env, ruta) {
  const ct = tipoDe(ruta);
  if (!ct) return null;
  const r = await fetch('https://raw.githubusercontent.com/jforce15-coder/' + REPOS[env.V] + '/main' + ruta.split('/').map(encodeURIComponent).join('/'), { redirect: 'manual', cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 300, '404': 30, '429': 0, '500-599': 0 } } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('GitHub ' + r.status);
  return { value: await r.arrayBuffer(), metadata: { ct } };
}
async function leer(env, ruta) {
  const memoria = typeof caches !== 'undefined' && caches.default, llave = 'https://memoria.spacioam.com/' + encodeURIComponent(env.V + ':' + ruta);
  const m = memoria && await memoria.match(llave).catch(() => null);
  if (m) return { value: await m.arrayBuffer(), metadata: { ct: m.headers.get('content-type') } };
  let r;
  try { r = await env.P.getWithMetadata(env.V + ':' + ruta, { type: 'arrayBuffer', cacheTtl: 60 }); }
  catch (e) { r = await deGithub(env, ruta); }
  if (!r || !r.value) return null;
  if (memoria) await memoria.put(llave, new Response(r.value.slice(0), { headers: { 'content-type': (r.metadata && r.metadata.ct) || 'application/octet-stream', 'cache-control': 'max-age=' + MEMORIA_S } })).catch(() => {});
  return r;
}
const PAUSA = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="20">' +
  '<title>Volvemos en un momento</title></head><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#F5F3F0;color:#3E3F3F;font:18px/1.5 system-ui,sans-serif;text-align:center">' +
  '<div style="padding:24px"><h1 style="font-weight:500;font-size:26px">Volvemos en un momento</h1><p>Esta página se abre sola en unos segundos.</p><p lang="en">We will be right back. This page reloads by itself.</p></div></body></html>';
async function buscar(env, p) {
  if (p.endsWith('/')) return [await leer(env, p + 'index.html'), null];   // carpeta sin index.html: 404, como GitHub Pages (no redirigir a sí misma)
  let r = await leer(env, p);
  if (r) return [r, p];
  if (!/\.[a-z0-9]+$/i.test(p)) {
    r = await leer(env, p + '.html'); if (r) return [r, p];
    r = await leer(env, p + '/index.html'); if (r) return [null, p + '/'];
  }
  return [null, null];
}
async function responder(req, env) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Método no permitido', { status: 405 });
  const u = new URL(req.url);
  let p;
  try { p = decodeURIComponent(u.pathname); } catch (e) { return new Response('Dirección mal escrita', { status: 400 }); }
  /* Como GitHub Pages: «/index.html» y «/pagina.html» se sirven tal cual, sin redirigir. */
  const [r, final] = await buscar(env, p);
  if (!r && final) return Response.redirect(u.origin + final + u.search, 307);
  if (!r) {
    const nf = await leer(env, '/404.html');
    return new Response(nf ? nf.value : 'No encontrado', { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
  const h = new Headers({ 'content-type': (r.metadata && r.metadata.ct) || 'application/octet-stream',
    'cache-control': 'public, max-age=0, must-revalidate', 'accept-ranges': 'bytes' });
  const buf = r.value, total = buf.byteLength, rg = req.headers.get('range');
  const m = rg && /^bytes=(\d*)-(\d*)$/.exec(rg);
  if (m) {
    let a = m[1] === '' ? total - Number(m[2]) : Number(m[1]);
    let b = m[1] === '' || m[2] === '' ? total - 1 : Math.min(Number(m[2]), total - 1);
    if (a < 0) a = 0;
    if (a > b || a >= total) return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + total } });
    h.set('content-range', 'bytes ' + a + '-' + b + '/' + total);
    return new Response(req.method === 'HEAD' ? null : buf.slice(a, b + 1), { status: 206, headers: h });
  }
  return new Response(req.method === 'HEAD' ? null : buf, { headers: h });
}
export default {
  async fetch(req, env) {
    try { return await responder(req, env); }
    catch (e) { console.error('sin KV ni GitHub: ' + e); return new Response(req.method === 'HEAD' ? null : PAUSA, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '20' } }); }
  }
};
