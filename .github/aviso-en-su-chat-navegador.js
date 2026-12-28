/* EL AVISO SE LEE EN SU CHAT · con navegador (Decisión 226 y Decisión 230). Abre el inicio de verdad (390 × 844) con un Hub lento y toca un
   aviso como administrador principal:
   1. El texto de la notificación se ve en el mismo toque, antes de que conteste el Hub, y sigue ahí si el tema llega vacío.
   2. Lo que solo informa se marca leído al verlo en su chat; lo que pide una decisión, no.
   3. Sin conexión: el texto se queda y se puede intentar otra vez. Nada se marca leído.
   4. Si el tema ya no está guardado, sale la ventanita de siempre.
   Decisión 226 (docs/decisiones/226-chats-lo-que-espera-a-juan.md) · Decisión 230 (docs/decisiones/230-un-solo-chat.md)
   Uso:  node .github/aviso-en-su-chat-navegador.js */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
function servir() {
  return new Promise((listo) => {
    const s = http.createServer((q, r) => {
      let f = path.join(R, decodeURIComponent(q.url.split('?')[0]));
      if (!f.startsWith(R)) { r.writeHead(403); return r.end(); }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f)) { r.writeHead(404); return r.end('no existe'); }
      r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => listo({ s, base: 'http://127.0.0.1:' + s.address().port + '/' }));
  });
}
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
const ID = 'av:ejemplo1:1766400000000', TEXTO = 'El ascensor del edificio de ejemplo ya funciona.';
const TEMA = { ok: true, hayMas: false, mensajes: [{ id: 'av1', de: 'alma', texto: TEXTO, ts: 1766400000000, suelto: 1 }], tema: { id: ID, quien: 'alma', titulo: 'Ascensor', escribir: 'alma', orbita: '' } };
async function abre(br, base, o) {
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' }), pidio = [];
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((s) => { try { localStorage.setItem('sa_auth', s); } catch (e) {} window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } }; }, ses);
  await ctx.route('**/*', async (route) => {
    const q = route.request(), u = q.url(), m = q.method(), json = (r) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(r) });
    if (u.startsWith(base) && m === 'GET') return route.continue();
    let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
    if (b.action) pidio.push(b.action + ' ' + (b.id || ''));
    if (b.action === 'verify') return json({ ok: true, profile: PERFIL });
    if (b.action === 'chats' && b.op === 'tema') { await new Promise((s) => setTimeout(s, 1500)); return o.sinRed ? route.abort() : json(o.tema); }
    if (b.action === 'mensaje_ver') return json({ ok: true, estado: 'ok', mensaje: { id: ID, ts: 1766400000000, titulo: 'Ascensor', texto: TEXTO, datos: [], decide: !!o.decide, isla: o.decide ? 'accion' : '', contexto: { pasaba: TEXTO, opciones: o.decide ? [{ texto: 'Sí', recomendada: true }, { texto: 'No' }] : [] }, cara: { de: 'Alma', titulo: 'Ascensor', linea: TEXTO } } });
    if (b.action === 'mensajes_sin_leer') return json({ ok: true, mensajes: [] });
    if (b.action) return json({ ok: true, prueba: true });
    return route.abort();   // nada sale a internet
  });
  const p = await ctx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' }); await p.waitForTimeout(5000);
  await p.evaluate(([id, t]) => { SADestino.abrir('noti', id, { titulo: 'Ascensor', texto: t, lineas: [] }); }, [ID, TEXTO]);
  const ve = () => p.evaluate(() => { const h = document.querySelector('.cv-hilo-tema'); return h ? h.innerText : ''; }), leido = () => pidio.includes('mensaje_leido ' + ID);
  return { ctx, p, err, ve, leido };
}
(async () => {
  const { s, base } = await servir(), br = await chromium.launch(), caso = async (o, fn) => { const x = await abre(br, base, o); await fn(x); await x.ctx.close(); };
  await Promise.all([
    caso({ tema: TEMA }, async ({ p, err, ve, leido }) => {
      await p.waitForTimeout(700); ok((await ve()).includes(TEXTO) && !leido(), '1 · el texto se ve antes de que conteste el Hub, y todavía no cuenta como leído');
      await p.waitForTimeout(3000); ok((await ve()).includes(TEXTO) && leido(), '2 · lo que solo informa queda leído al verlo en su chat'); ok(!err.length, '1 · sin errores de la página ' + err.join(' | ')); }),
    caso({ tema: { ...TEMA, mensajes: [] } }, async ({ p, ve }) => { await p.waitForTimeout(3700); const t = await ve(); ok(t.includes(TEXTO) && !/no hay nada escrito/.test(t), '1 · si el tema llega sin mensajes, el texto del aviso se queda'); }),
    caso({ tema: TEMA, decide: true }, async ({ p, ve, leido }) => { await p.waitForTimeout(3700); ok((await ve()).includes(TEXTO) && !leido(), '2 · lo que pide una decisión sigue contando'); }),
    caso({ sinRed: true }, async ({ p, ve, leido }) => { await p.waitForTimeout(3700); const t = await ve(); ok(t.includes(TEXTO) && /Intentar otra vez/.test(t) && !leido(), '3 · sin conexión, el texto se queda y se puede intentar otra vez'); }),
    caso({ tema: { ok: false, no: true, error: 'Este tema ya no está guardado.' } }, async ({ p }) => { await p.waitForTimeout(4200); ok(await p.evaluate((t) => { const e = document.querySelector('.sa-destino-mensaje'); return !!e && e.innerText.includes(t); }, TEXTO), '4 · sin tema guardado sale la ventanita de siempre'); })
  ].map((x) => x.catch((e) => ok(false, e.message))));
  await br.close(); s.close(); process.exit(fallo);
})();
