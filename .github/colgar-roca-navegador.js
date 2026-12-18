/* AL COLGAR, LA ROCA NO SALTA · la parte con navegador (Juan, 5-dic-2026: «presioné el botón roca para cerrar. Primero el
   botón roca cambió de posición repentinamente, cosa que no debería pasar»). La parte sin navegador es
   .github/alma-tranquila.js y corre en cada PR; esta abre el inicio de Alma de verdad y tarda (~1 min), así que no frena
   el PR (CLAUDE.md §6): se corre a mano y la repiten los bots después de unir (docs/mapa-funciones.json, «alma-tranquila»).
   En un iPhone de 390×844 abre el inicio, empieza una llamada como la de la app (AlmaVoz.evento, la voz nativa simulada:
   nada sale a internet) y mide cuadro a cuadro el centro de la roca:
   1. Con el tablero de la llamada (la roca abajo a la derecha), Alma cuelga y el tablero se va: la roca vuelve al centro
      con su viaje, nunca más de ROCA.viajes.colgar.max_px_cuadro px entre dos cuadros de 60 por segundo.
   2. Con el tablero, tocar la roca (lo de la página: plegar el tablero) también vuelve con su viaje.
   3. Sin tablero, tocar la roca cuelga la llamada y la roca se queda donde estaba (solo flota: menos de 3 px por cuadro).
   4. Un toque a la roca enseguida de colgar no hace nada: no abre otra llamada.
   Uso:  node .github/colgar-roca-navegador.js
   Necesita playwright (npm i playwright; npx playwright install chromium). */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const R = path.join(__dirname, '..');
const T = JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8'));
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
async function pagina(browser, base, W, H) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((s) => {
    try { localStorage.setItem('sa_auth', s); } catch (e) {}
    try { localStorage.setItem('sa_chatvoz', '0'); } catch (e) {}   // el tablero y la roca de antes (el chat de voz lo mide .github/chat-voz-navegador.js)
    window.__nativa = []; window.webkit = { messageHandlers: { alma: { postMessage: (m) => { try { window.__nativa.push(typeof m === 'string' ? JSON.parse(m) : m); } catch (e) {} } } } };   // la app de iPhone: la voz nativa la simulamos aquí (y anotamos lo que la página le pide)
  }, ses);
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) {
      let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(b.action === 'verify' ? { ok: true, profile: PERFIL } : { ok: true, prueba: true }) });
    }
    if (/^https:\/\/hub\.spacioam\.com\//.test(u)) {
      let f = path.join(R, decodeURIComponent(new URL(u).pathname));
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!f.startsWith(R) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'no existe' });
      return route.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    }
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"prueba":true}' });
    if (/onesignal|firebase|googletagmanager|google-analytics|elevenlabs/.test(u)) return route.abort();
    return route.continue();
  });
  const p = await ctx.newPage(); p._errores = []; p.on('pageerror', (e) => p._errores.push(e.message));
  await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' });
  await p.waitForTimeout(4000);
  return { p, ctx };
}
const C = T.viajes.colgar, MAX = C.max_px_cuadro;
const llamar = (p) => p.evaluate(() => { AlmaVoz.evento({ tipo: 'estado', estado: 'conectando', pausada: false, karaoke: true }); setTimeout(() => AlmaVoz.evento({ tipo: 'estado', estado: 'hablando', pausada: false, karaoke: true }), 300); });
const centro = (p) => p.evaluate(() => { const r = document.querySelector('#sa-nav-root .san-ov .san-rock'); if (!r) return null; const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
/* El tablero de la llamada (alma/inicio.html, roca("esquina")): la roca abajo a la derecha, 74 px; tocarla lo pliega. */
const tablero = (p) => p.evaluate(() => { const W = innerWidth, H = innerHeight; SANav.escena({ x: (W - 18 - 37) / W, y: (H - 48 - 37) / H, s: 74, libres: ['bl', 'br'], tema: 'prueba', tocar: function () { SANav.escena(null); } }); });
/* El centro de la roca cuadro a cuadro durante ms: [t, x, y]. */
const grabar = (p, ms) => p.evaluate((ms) => new Promise((fin) => { const r = document.querySelector('#sa-nav-root .san-ov .san-rock'), out = [], t0 = performance.now();
  (function paso() { const b = r.getBoundingClientRect(); out.push([performance.now() - t0, b.left + b.width / 2, b.top + b.height / 2]); if (performance.now() - t0 < ms) requestAnimationFrame(paso); else fin(out); })(); }), ms);
/* El salto más grande entre dos cuadros, llevado a un cuadro de 60 por segundo (medido en tramos de 2 cuadros o más, para
   que un cuadro que el navegador tardó en pintar no cuente doble); y cuánto se movió en total. */
function salto(f) {
  let peor = 0;
  for (let i = 0, j = 1; j < f.length; i++) { while (j < f.length && f[j][0] - f[i][0] < 33) j++; if (j >= f.length) break; peor = Math.max(peor, Math.hypot(f[j][1] - f[i][1], f[j][2] - f[i][2]) * 16.7 / (f[j][0] - f[i][0])); }
  return { peor: Math.round(peor * 10) / 10, total: Math.round(Math.hypot(f[f.length - 1][1] - f[0][1], f[f.length - 1][2] - f[0][2])) };
}
const tocar = async (p) => { const c = await centro(p); await p.touchscreen.tap(c.x, c.y); };
(async () => {
  const { s, base } = await servir(); const b = await chromium.launch();
  try {
    /* 1 · con el tablero, Alma cuelga y el tablero se va */
    { const { p, ctx } = await pagina(b, base, 390, 844);
      await llamar(p); await p.waitForTimeout(1200); await tablero(p); await p.waitForTimeout(3500);
      const g = grabar(p, 4500); await p.waitForTimeout(50);
      await p.evaluate(() => AlmaVoz.evento({ tipo: 'estado', estado: 'lista', pausada: false })); await p.waitForTimeout(1200);
      await p.evaluate(() => SANav.escena(null));
      const r = salto(await g);
      ok(r.total > 150 && r.peor <= MAX, `1 · con el tablero, al colgar la roca vuelve al centro con su viaje (${r.total} px; el peor cuadro ${r.peor} px, máximo ${MAX})`);
      ok(!p._errores.length, '1 · sin errores en la página' + (p._errores.length ? ': ' + p._errores[0] : ''));
      await ctx.close(); }
    /* 2 · con el tablero, tocar la roca lo pliega: también con su viaje */
    { const { p, ctx } = await pagina(b, base, 390, 844);
      await llamar(p); await p.waitForTimeout(1200); await tablero(p); await p.waitForTimeout(3500);
      const g = grabar(p, 3500); await p.waitForTimeout(50); await tocar(p);
      const r = salto(await g);
      ok(r.total > 150 && r.peor <= MAX, `2 · con el tablero, tocar la roca la regresa al centro con su viaje (${r.total} px; el peor cuadro ${r.peor} px, máximo ${MAX})`);
      await ctx.close(); }
    /* 3 y 4 · sin tablero, tocar la roca cuelga; la roca se queda; otro toque enseguida no hace nada */
    { const { p, ctx } = await pagina(b, base, 390, 844);
      await llamar(p); await p.waitForTimeout(2500);
      const g = grabar(p, 2500); await p.waitForTimeout(50); await tocar(p);
      const r = salto(await g);
      const fin = await p.evaluate(() => ({ quieta: document.querySelector('#sa-nav-root .san-ov').classList.contains('quieta'), colgar: window.__nativa.filter((m) => m && m.accion === 'voz' && m.que === 'colgar').length }));
      ok(fin.quieta && fin.colgar === 1, `3 · sin tablero, tocar la roca en la llamada la cuelga (la app recibe «colgar»: ${fin.colgar})`);
      ok(r.total < 20 && r.peor < 3, `3 · y la roca se queda donde estaba: solo flota (se movió ${r.total} px; el peor cuadro ${r.peor} px)`);
      const antes = await p.evaluate(() => window.__nativa.filter((m) => m && m.que === 'hablar').length);
      await p.waitForTimeout(200); await tocar(p); await p.waitForTimeout(1200);
      const otra = await p.evaluate(() => window.__nativa.filter((m) => m && m.que === 'hablar').length);
      ok(otra === antes, `4 · un toque enseguida de colgar (antes de ${C.gracia_ms} ms) no abre otra llamada`);
      await ctx.close(); }
  } finally { await b.close(); s.close(); }
  process.exit(fallo);
})().catch((e) => { console.log('::error::' + (e && e.message || e)); process.exit(1); });
