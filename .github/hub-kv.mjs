/* EL HUB DESDE KV SIRVE LAS PÁGINAS COMO GITHUB PAGES (Juan, 2-dic-2026, con capturas: la app abría su inicio como una
   página más y al llamar salía «Conectando…»). infra/cloudflare/hub-spacioam-kv.js redirigía «/alma/inicio.html» a
   «/alma/inicio» y la app del iPhone reconoce su inicio por la ruta exacta. Con un KV de mentira revisa que cada forma se
   sirva sin redirigir. Decisión 006 (docs/decisiones/006-hub-desde-kv.md). node .github/hub-kv.mjs */
import { pathToFileURL } from 'url';
import path from 'path';
import { fileURLToPath } from 'url';
const yo = path.dirname(fileURLToPath(import.meta.url));
const w = (await import(pathToFileURL(path.join(yo, '..', 'infra', 'cloudflare', 'hub-spacioam-kv.js')).href)).default;
const KV = { 'h1:/alma/inicio.html': '<p>inicio</p>', 'h1:/alma/index.html': '<p>alma</p>', 'h1:/health/index.html': '<p>health</p>', 'h1:/alma/creator.html': '<p>creator</p>', 'h1:/404.html': 'no' };
const env = { P: { getWithMetadata: async (k) => (k in KV ? { value: new TextEncoder().encode(KV[k]).buffer, metadata: { ct: 'text/html; charset=utf-8' } } : null) } };
let fallo = 0;
const ok = (c, m) => { console.log((c ? '✓ ' : '::error::') + m); if (!c) fallo = 1; };
const pedir = async (p) => { const r = await w.fetch(new Request('https://hub.spacioam.com' + p), env); return { s: r.status, t: r.status === 200 ? await r.text() : '', l: r.headers.get('location') || '' }; };
for (const [p, t] of [['/alma/inicio.html', 'inicio'], ['/alma/inicio', 'inicio'], ['/health/index.html', 'health'], ['/health/', 'health'], ['/alma/creator.html?app=1', 'creator'], ['/alma/', 'alma']]) {
  const r = await pedir(p);
  ok(r.s === 200 && r.t.includes(t), p + ' se sirve tal cual (200), sin redirigir' + (r.s !== 200 ? ' (dio ' + r.s + ' → ' + r.l + ')' : ''));
}
const nf = await pedir('/no/existe.html');
ok(nf.s === 404, 'lo que no existe da 404');
process.exit(fallo);
