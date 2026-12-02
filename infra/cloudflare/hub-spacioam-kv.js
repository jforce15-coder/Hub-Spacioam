// hub.spacioam.com servido desde Cloudflare KV; GitHub es la fuente y las páginas se suben a KV al unir. V = versión de los archivos.
// Decisión 006 (docs/decisiones/006-hub-desde-kv.md)
const V = 'h1';
async function leer(env, ruta) {
  const r = await env.P.getWithMetadata(V + ':' + ruta, { type: 'arrayBuffer', cacheTtl: 300 });
  return r && r.value ? r : null;
}
async function buscar(env, p) {
  if (p.endsWith('/')) return [await leer(env, p + 'index.html'), p];
  let r = await leer(env, p);
  if (r) return [r, p];
  if (!/\.[a-z0-9]+$/i.test(p)) {
    r = await leer(env, p + '.html'); if (r) return [r, p];
    r = await leer(env, p + '/index.html'); if (r) return [null, p + '/'];
  }
  return [null, null];
}
export default {
  async fetch(req, env) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Método no permitido', { status: 405 });
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname);
    /* «/alma/inicio.html» se sirve tal cual, igual que GitHub Pages (sin redirigir a «/alma/inicio»): la app del iPhone
       reconoce su inicio, Health y Creator por la ruta exacta. Decisión 006 (docs/decisiones/006-hub-desde-kv.md). */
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
};
