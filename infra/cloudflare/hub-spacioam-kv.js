// hub.spacioam.com servido desde Cloudflare KV; GitHub es la fuente y las páginas se suben a KV al unir. V = versión de los archivos.
// Decisión 006 (docs/decisiones/006-hub-desde-kv.md)
const V = 'h1';

/* Laberinto de las 3 llaves (Juan eligió A, 23-dic-2026): la defensa contra copias y agentes. 
   Decisión 187 (docs/decisiones/187-laberinto-de-las-3-llaves.md).
   Llave 1 · el aviso: /robots.txt dice a los robots de IA que no entren y, con Content-Signal, que nada de aquí se usa
   para entrenar ni para responder; cada respuesta lleva X-Robots-Tag «noai, noimageai».
   Llave 2 · la senda: /senda/ está prohibida en robots.txt y solo la ve un enlace oculto (404.html). Quien entra ignoró el
   aviso: recibe páginas de relleno, sin nada real y sin leer KV, que llevan a más páginas de relleno. Tiene fondo
   (SENDA_HONDO niveles × SENDA_RAMAS enlaces, unas 360 páginas) para que un robot no gaste el cupo diario del plan gratis.
   Llave 3 · el AI Labyrinth de Cloudflare: lo prende Juan en el panel (Seguridad › Bots); este Worker no lo toca. */
/* Solo los que entrenan o indexan para IA. Los «-User» (ChatGPT-User, Claude-User…) leen una página porque una persona lo
   pidió (también Claudio o Alma): no van aquí. Tampoco los de vistas previas (facebookexternalhit, Twitterbot, Applebot). */
const IA_ROBOTS = ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'Claude-SearchBot', 'anthropic-ai', 'CCBot',
  'Google-Extended', 'Applebot-Extended', 'Bytespider', 'PerplexityBot', 'meta-externalagent', 'FacebookBot',
  'Amazonbot', 'cohere-ai', 'Diffbot', 'YouBot', 'Timpibot', 'ImagesiftBot', 'omgili'];
const ROBOTS_TXT = '# hub.spacioam.com: herramientas privadas de Spacio AM. Nada de aquí se copia ni se usa para IA.\n' +
  IA_ROBOTS.map(b => 'User-agent: ' + b + '\nDisallow: /\n').join('\n') +
  '\nUser-agent: *\nContent-Signal: search=no, ai-input=no, ai-train=no\nDisallow: /senda/\nAllow: /\n';
const SENDA = '/senda/', SENDA_HONDO = 5, SENDA_RAMAS = 3;
const SENDA_PALABRAS = ('jardín piedra luz camino puerta ventana patio agua viento hoja río puente torre sombra arena nube ' +
  'cuarto pasillo escalera mapa llave reloj brújula farol muro fuente sendero colina valle bosque').split(' ');
function sendaHash(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function sendaPagina(p) {
  const partes = p.slice(SENDA.length).split('/').filter(Boolean).slice(0, SENDA_HONDO);
  let h = sendaHash(partes.join('/') || 'inicio');
  const otra = () => (h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0);
  const palabra = () => SENDA_PALABRAS[otra() % SENDA_PALABRAS.length];
  const frase = () => { const n = 6 + (otra() % 8), w = []; for (let i = 0; i < n; i++) w.push(palabra()); const t = w.join(' '); return t[0].toUpperCase() + t.slice(1) + '.'; };
  const titulo = palabra() + ' ' + palabra();
  let cuerpo = '';
  for (let i = 0; i < 4; i++) cuerpo += '<p>' + frase() + ' ' + frase() + '</p>';
  let enlaces = '';
  if (partes.length < SENDA_HONDO) {
    const base = SENDA + partes.map(encodeURIComponent).join('/') + (partes.length ? '/' : '');
    for (let i = 0; i < SENDA_RAMAS; i++) enlaces += '<li><a href="' + base + (otra() % 100000).toString(36) + '/">' + palabra() + '</a></li>';
  }
  return '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow, noai, noimageai">' +
    '<title>' + titulo + '</title></head><body><h1>' + titulo + '</h1>' + cuerpo + (enlaces ? '<ul>' + enlaces + '</ul>' : '') + '</body></html>';
}
const NO_IA = 'noai, noimageai';
const CON_POLITICA = /<meta\s+http-equiv=["']?Content-Security-Policy/i;
/* Que no se caiga (Juan, 1-ene-2027: «No están funcionando las plataformas. Corrígelo»). El plan de Cloudflare deja leer KV
   100,000 veces al día; al pasarlo, cada lectura lanza un error y se caían el Hub y las web apps a la vez (error 1101).
   1) Lo leído queda 60 s en la memoria del borde (Cache API): repetir una página no gasta lecturas.
   2) Si KV falla, el archivo sale de GitHub, que es la fuente, y de lo que el Hub sube (las mismas reglas: servido).
   3) Si las dos fallan, una página dice que volvemos en un momento (503), nunca un error de Cloudflare.
   Decisión 273 (docs/decisiones/273-las-paginas-no-se-caen-sin-kv.md). Prueba: node .github/hub-sin-kv.mjs */
const MEMORIA_S = 60;
const TIPOS = { html: 'text/html; charset=utf-8', js: 'application/javascript; charset=utf-8', css: 'text/css; charset=utf-8',   // los mismos de PUBLICAR_KV_TIPOS_ (apps-script/publicarkv.js)
  json: 'application/json; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', mp4: 'video/mp4', woff: 'font/woff', woff2: 'font/woff2',
  jsx: 'application/javascript; charset=utf-8', jpeg: 'image/jpeg', gif: 'image/gif', ico: 'image/x-icon', otf: 'font/otf', ttf: 'font/ttf',
  pdf: 'application/pdf', txt: 'text/plain; charset=utf-8', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', wasm: 'application/wasm', v: 'text/plain; charset=utf-8' };
const AASA = '/.well-known/apple-app-site-association';
const FUERA = /^\/(\.github|apps-script|tools|kits|specs|docs|trabajos|playbooks)\//;
const PUBLICA = /\.(html|js|css|json|svg|png|jpg|webp|mp4|woff2?|wav|mp3|m4a|wasm)$/;   // como servido_hub (.github/cupo_kv.py)
function tipoDe(ruta) {
  if (ruta === AASA) return 'application/json';
  if (/\/\/|\\/.test(ruta) || FUERA.test(ruta) || /(^|\/)\./.test(ruta) || !PUBLICA.test(ruta)) return '';   // «//» se saltaba FUERA
  const m = /\.([a-z0-9]+)$/i.exec(ruta);
  return (m && TIPOS[m[1].toLowerCase()]) || '';
}
async function deGithub(ruta) {
  const ct = tipoDe(ruta);
  if (!ct) return null;
  const r = await fetch('https://raw.githubusercontent.com/jforce15-coder/Hub-Spacioam/main' + ruta.split('/').map(encodeURIComponent).join('/'), { redirect: 'manual', cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 300, '404': 30, '429': 0, '500-599': 0 } } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('GitHub ' + r.status);
  return { value: await r.arrayBuffer(), metadata: { ct } };
}
async function leer(env, ruta) {
  const memoria = typeof caches !== 'undefined' && caches.default, llave = 'https://memoria.spacioam.com/' + encodeURIComponent(V + ':' + ruta);
  const m = memoria && await memoria.match(llave).catch(() => null);
  if (m) return { value: await m.arrayBuffer(), metadata: { ct: m.headers.get('content-type') } };
  let r;
  try { r = await env.P.getWithMetadata(V + ':' + ruta, { type: 'arrayBuffer', cacheTtl: 300 }); }
  catch (e) { r = await deGithub(ruta); }
  if (!r || !r.value) return null;
  if (memoria) await memoria.put(llave, new Response(r.value.slice(0), { headers: { 'content-type': (r.metadata && r.metadata.ct) || 'application/octet-stream', 'cache-control': 'max-age=' + MEMORIA_S } })).catch(() => {});
  return r;
}
const PAUSA = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="20">' +
  '<title>Volvemos en un momento</title></head><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#F5F3F0;color:#3E3F3F;font:18px/1.5 system-ui,sans-serif;text-align:center">' +
  '<div style="padding:24px"><h1 style="font-weight:500;font-size:26px">Volvemos en un momento</h1><p>Esta página se abre sola en unos segundos.</p><p lang="en">We will be right back. This page reloads by itself.</p></div></body></html>';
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
async function responder(req, env) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Método no permitido', { status: 405 });
  const u = new URL(req.url);
  let p;
  try { p = decodeURIComponent(u.pathname); } catch (e) { return new Response('Dirección mal escrita', { status: 400 }); }   // un «%» suelto tumbaba el Worker (error 1101)
  if (p === '/robots.txt') return new Response(req.method === 'HEAD' ? null : ROBOTS_TXT, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
  if (p.startsWith(SENDA)) return new Response(req.method === 'HEAD' ? null : sendaPagina(p), { headers: { 'content-type': 'text/html; charset=utf-8',
    'cache-control': 'public, max-age=86400', 'x-robots-tag': 'noindex, nofollow, ' + NO_IA } });
  /* «/alma/inicio.html» se sirve tal cual, igual que GitHub Pages (sin redirigir a «/alma/inicio»): la app del iPhone
     reconoce su inicio, Health y Creator por la ruta exacta. Decisión 006 (docs/decisiones/006-hub-desde-kv.md). */
  const [r, final] = await buscar(env, p);
  if (!r && final) return Response.redirect(u.origin + final + u.search, 307);
  if (!r) {
    const nf = await leer(env, '/404.html');
    return new Response(nf ? nf.value : 'No encontrado', { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': NO_IA } });
  }
  const h = new Headers({ 'content-type': (r.metadata && r.metadata.ct) || 'application/octet-stream',
    'cache-control': 'public, max-age=0, must-revalidate', 'accept-ranges': 'bytes', 'x-robots-tag': NO_IA });
  const buf = r.value, total = buf.byteLength, rg = req.headers.get('range');
  /* Una página con su propia política de seguridad (alma/wearables.html, Decisión 236) no lleva la baliza de Cloudflare Web
     Analytics: su política la bloquea y el navegador lo marcaba como error (Hub #2331). Con «no-transform» Cloudflare no la mete. */
  if (/^text\/html/.test(h.get('content-type')) && CON_POLITICA.test(new TextDecoder().decode(buf.slice(0, 4096))))
    h.set('cache-control', 'public, max-age=0, must-revalidate, no-transform');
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
