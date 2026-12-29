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
/* Laberinto de las 3 llaves (Decisión 187 (docs/decisiones/187-laberinto-de-las-3-llaves.md)): el aviso, la senda con fondo y «noai» en todo. */
const rob = await w.fetch(new Request('https://hub.spacioam.com/robots.txt'), env), rt = await rob.text();
ok(rob.status === 200 && /User-agent: GPTBot\nDisallow: \//.test(rt) && /User-agent: ClaudeBot\nDisallow: \//.test(rt), 'robots.txt cierra la puerta a los robots de IA');
ok(/Content-Signal: search=no, ai-input=no, ai-train=no/.test(rt) && /Disallow: \/senda\//.test(rt), 'robots.txt prohíbe la senda y dice «no IA» con Content-Signal');
const pag = await w.fetch(new Request('https://hub.spacioam.com/alma/inicio.html'), env);
ok((pag.headers.get('x-robots-tag') || '').includes('noai'), 'las páginas de verdad llevan X-Robots-Tag noai');
let leyo = 0; const envCuenta = { P: { getWithMetadata: async (k) => { leyo++; return env.P.getWithMetadata(k); } } };
const s0 = await w.fetch(new Request('https://hub.spacioam.com/senda/'), envCuenta), t0 = await s0.text();
ok(s0.status === 200 && leyo === 0 && /noindex/.test(s0.headers.get('x-robots-tag') || ''), 'la senda responde sin leer KV y con noindex');
ok(!/inicio|alma|creator/.test(t0), 'la senda no trae nada real');
const s0b = await (await w.fetch(new Request('https://hub.spacioam.com/senda/'), env)).text();
ok(s0b === t0, 'la misma dirección de la senda da la misma página (parece real)');
// Recorre toda la senda: tiene fondo y no se escapa de /senda/
const vistas = new Set(), cola = ['/senda/'];
while (cola.length && vistas.size < 5000) {
  const q = cola.shift(); if (vistas.has(q)) continue; vistas.add(q);
  const t = await (await w.fetch(new Request('https://hub.spacioam.com' + q), env)).text();
  for (const m of t.matchAll(/href="([^"]+)"/g)) { if (!m[1].startsWith('/senda/')) { ok(false, 'la senda enlaza fuera: ' + m[1]); } else cola.push(m[1]); }
}
const mal = await w.fetch(new Request('https://hub.spacioam.com/senda/%E0%A4%A'), env);
ok(mal.status === 400, 'una dirección mal escrita da 400, sin tumbar el Worker');
const rtUser = /User-agent: (ChatGPT|Claude|Perplexity)-User/.test(rt);
ok(!rtUser, 'los robots que leen por pedido de una persona (-User) no se bloquean');
ok(vistas.size > 50 && vistas.size <= 400, 'la senda tiene fondo: ' + vistas.size + ' páginas en total (máx. 400, para no gastar el cupo)');
process.exit(fallo);
