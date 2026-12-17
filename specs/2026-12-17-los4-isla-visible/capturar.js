/* node cap.js <raíz> <carpeta> <prefijo> */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const R = path.resolve(process.argv[2]), OUT = process.argv[3], PRE = process.argv[4] || 'x';
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
function servir() { return new Promise((ok) => { const s = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => ok({ s, base: 'http://127.0.0.1:' + s.address().port + '/' })); }); }
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
const CASOS = [['ipad-vertical', { width: 820, height: 1180 }, 24], ['ipad-horizontal', { width: 1180, height: 820 }, 24], ['iphone', { width: 390, height: 844 }, 59]];
(async () => {
  const srv = await servir(), browser = await chromium.launch();
  for (const [nom, vp, arriba] of CASOS) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
    const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
    await ctx.addInitScript((s) => { try { localStorage.setItem('sa_auth', s); } catch (e) {} }, ses);
    await ctx.route('**/*', (route) => { const q = route.request(), u = q.url(), m = q.method();
      if (/script\.google(usercontent)?\.com/.test(u)) { let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {} return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(b.action === 'verify' ? { ok: true, profile: PERFIL } : { ok: true, prueba: true }) }); }
      if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
      if (/^https?:\/\/(?!127\.0\.0\.1)/.test(u) && !/fonts\.(googleapis|gstatic)/.test(u)) return route.abort();
      return route.continue(); });
    const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: arriba, topMax: arriba, left: 0, leftMax: 0, bottom: 20, bottomMax: 20, right: 0, rightMax: 0 } }); const err = []; page.on('pageerror', (e) => err.push(String(e.stack).slice(0,600)));
    await page.addInitScript((arr) => {
      window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } };
      const parche = () => { const R = window.AlmaIslaReglas; if (!R || R.__p) return; R.__p = 1; const ap = R.aparato; R.aparato = (o) => ap(Object.assign({}, o, { arriba: arr })); const is = R.isla; if (is) R.isla = (o) => is(Object.assign({}, o, { arriba: arr })); };
      document.addEventListener('DOMContentLoaded', parche); setTimeout(parche, 300);
    }, arriba);
    await page.goto(srv.base + 'alma/inicio.html', { waitUntil: 'load' }); await page.waitForTimeout(5000);
    await page.evaluate(() => window.AlmaCuatro && AlmaCuatro.barra({ ok: true, encendido: true, vence_en_min: 42, agentes: [{ rol: 'coordinador', estado: 'trabajando', progreso: 40 }, { rol: 'buscador', estado: 'trabajando', progreso: 60 }, { rol: 'navegador', estado: 'libre', progreso: 0 }, { rol: 'revisor', estado: 'libre', progreso: 0 }] }));
    await page.waitForTimeout(3500);
    const info = await page.evaluate(() => {
      const el = document.querySelector('.isla4'); if (!el) return { isla: false };
      const f = el.querySelector('.i4-f').getBoundingClientRect();
      const us = [...el.querySelectorAll('.i4-u')].map((u) => { const b = u.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
        const top = document.elementsFromPoint(x, y).slice(0, 4).map((e) => (e.id ? '#' + e.id : '') + '.' + String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className).split(' ').slice(0, 2).join('.') + '@' + getComputedStyle(e).zIndex);
        return { r: u.dataset.r, x: Math.round(x), y: Math.round(y), op: getComputedStyle(u).opacity, cls: u.className, top }; });
      const sobreIsla = document.elementsFromPoint(f.left + f.width / 2, f.top + f.height / 2).slice(0, 5).map((e) => (e.id ? '#' + e.id : '') + '.' + String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className).split(' ').slice(0, 2).join('.') + '@' + getComputedStyle(e).zIndex + '/' + getComputedStyle(e).backdropFilter);
      return { isla: !el.hidden, data: el.dataset, z: getComputedStyle(el).zIndex, f: { x: Math.round(f.left), y: Math.round(f.top), w: Math.round(f.width), h: Math.round(f.height) }, us, sobreIsla };
    });
    console.log(nom, JSON.stringify(info), err.slice(0, 2));
    await page.screenshot({ path: path.join(OUT, PRE + '-' + nom + '.png'), clip: { x: 0, y: 0, width: vp.width, height: Math.min(260, vp.height) } });
    await page.screenshot({ path: path.join(OUT, PRE + '-' + nom + '-completa.png') });
    await ctx.close();
  }
  await browser.close(); srv.s.close();
})();
