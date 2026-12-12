/* LOS ANILLOS DE LA ÓRBITA SE PUEDEN TOCAR SIEMPRE · la parte con navegador (Juan, 8-dic-2026: «Arregla los anillos»).
   La parte sin navegador (la física de verdad sobre una página de mentira) es .github/anillos-tocables.js y corre en cada
   PR; esta abre el inicio de verdad y tarda (~1 min), así que no frena el PR (CLAUDE.md §6): se corre a mano.
   En el iPhone (390 × 844) y en el iPad (820 × 1180), 3 corridas seguidas: pinta tres anillos de prueba (AlmaOrbita.probar),
   hace volar uno (AlmaFisica.mover) y con toques de verdad (touchscreen.tap) comprueba que el anillo quieto y el nombre de
   otro abren lo suyo una sola vez, que el fondo vacío, la roca y el anillo que vuela no abren nada, que con el ratón
   también, y que #pob nunca sube de la capa de vuelo mientras tanto (nada por encima de la roca).
   Uso:  node .github/anillos-tocables-navegador.js [raíz] [carpeta de capturas]
   Necesita playwright (npm i playwright; npx playwright install chromium). Nada sale a internet salvo las fuentes. */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const R = path.resolve(process.argv[2] || '.'), FOTOS = process.argv[3] || '';
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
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
async function contexto(browser, vp) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((s) => { try { localStorage.setItem('sa_auth', s); } catch (e) {} }, ses);
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) {
      let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
      const j = b.action === 'verify' ? { ok: true, profile: PERFIL } : { ok: true, prueba: true };
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(j) });
    }
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"prueba":true}' });
    if (/^https?:\/\/(?!127\.0\.0\.1)/.test(u) && !/fonts\.(googleapis|gstatic)/.test(u)) return route.abort();
    return route.continue();
  });
  return ctx;
}
(async () => {
  const srv = await servir(), browser = await chromium.launch();
  let fallo = 0;
  for (const [nom, vp] of [['iPhone', { width: 390, height: 844 }], ['iPad', { width: 820, height: 1180 }]]) {
    for (let corrida = 1; corrida <= 3; corrida++) {
      const ctx = await contexto(browser, vp), page = await ctx.newPage();
      page.on('pageerror', (e) => console.log('  [pageerror]', String(e).slice(0, 160)));
      await page.goto(srv.base + 'alma/inicio.html', { waitUntil: 'load' }); await page.waitForTimeout(6000);
      await page.evaluate(() => {
        window.AlmaOrbita.probar([{ id: 'p1', nombre: 'Revisar la lista', paso: 'Revisando' }, { id: 'p2', nombre: 'Correo del banco', paso: 'Redactando' }, { id: 'p3', nombre: 'Informe largo', tipo: 'largo' }]);
        window.__toques = [];
        const spy = (o, k) => { if (!o || !o[k]) return; const f = o[k]; o[k] = function (a) { window.__toques.push(k + ':' + JSON.stringify(a && (a.id || a.orbita || a.texto) || a).slice(0, 40)); return; }; };
        spy(window.AlmaPiensa, 'abrir'); spy(window.AlmaPiensa, 'lista'); spy(window.SANav, 'chat');
      });
      await page.waitForTimeout(3500);
      const info = await page.evaluate(() => {
        const ans = [...document.querySelectorAll('#pob .pob-s .an')];
        if (ans.length < 2) return { error: 'anillos: ' + ans.length };
        const a = ans[0];
        const ra = a.getBoundingClientRect();
        window.AlmaFisica.agarrar(a); window.AlmaFisica.mover(a, ra.left + ra.width / 2 + 60, ra.top + ra.height / 2 + 40);   // el anillo A vuela (agarrado)
        return { n: ans.length };
      });
      if (info.error) { console.log(nom, corrida, info.error); fallo = 1; await ctx.close(); continue; }
      await page.waitForTimeout(400);
      const pt = await page.evaluate(() => {
        const b = document.querySelectorAll('#pob .pob-s .an')[1], r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        const e = document.elementFromPoint(x, y), n = (x) => x ? x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + (typeof x.className === 'string' && x.className ? '.' + x.className.trim().split(/\s+/)[0] : '') : '(nada)';
        return { x, y, top: n(e), enAnillo: !!(e && b.contains(e)), zPob: getComputedStyle(document.getElementById('pob')).zIndex };
      });
      if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true }); await page.screenshot({ path: path.join(FOTOS, nom + '-' + corrida + '.png') }); }
      await page.touchscreen.tap(pt.x, pt.y);
      await page.waitForTimeout(500);
      const t = await page.evaluate(() => window.__toques.splice(0));
      let ok = t.length === 1 && /p2/.test(t[0]);
      /* el nombre de otro anillo quieto, el fondo vacío, el anillo que vuela y la roca: solo el nombre abre algo */
      const pts = await page.evaluate(() => {
        const c = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
        const ans = document.querySelectorAll('#pob .pob-s .an'), et = document.querySelectorAll('#pob .pob-s .et')[2];
        const roca = window.SANav.tapada().roca;
        window.__z = []; (function m() { window.__z.push(getComputedStyle(document.getElementById('pob')).zIndex); if (window.__z.length < 400) requestAnimationFrame(m); })();
        return { et: c(et), vacio: { x: 12, y: innerHeight * 0.62 }, vuela: c(ans[0]), roca: { x: roca.x, y: roca.y } };
      });
      const extra = {};
      for (const k of ['et', 'vacio', 'vuela', 'roca']) { await page.touchscreen.tap(pts[k].x, pts[k].y); await page.waitForTimeout(350); extra[k] = await page.evaluate(() => window.__toques.splice(0)); }
      await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(300); extra.raton = await page.evaluate(() => window.__toques.splice(0));
      const zs = await page.evaluate(() => [...new Set(window.__z)]);
      ok = ok && extra.et.length === 1 && /p3/.test(extra.et[0]) && !extra.vacio.length && !extra.vuela.some((s) => /p1/.test(s)) && !extra.roca.some((s) => /abrir/.test(s)) && extra.raton.length === 1 && /p2/.test(extra.raton[0]) && zs.every((z) => +z <= 889);
      t.push(JSON.stringify(extra), 'z de #pob: ' + zs.join(','));
      console.log((ok ? '✓ ' : '✗ ') + nom + ' corrida ' + corrida + ': #pob z=' + pt.zPob + ' · arriba en el anillo B: ' + pt.top + ' · toques: ' + JSON.stringify(t));
      if (!ok) fallo = 1;
      await ctx.close();
    }
  }
  await browser.close(); srv.s.close(); process.exit(fallo);
})().catch((e) => { console.error(e); process.exit(2); });
