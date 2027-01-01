/* EL KARAOKE CON ALMA MINIMIZADA · la parte con navegador (Juan, 4-dic-2026: «cuando Alma está minimizada… el cuadro de
   subtítulos no se ve en la pantalla, por lo menos en la versión móvil»). Abre una página del Hub como la app de iPhone (la
   voz nativa simulada: nada sale a internet), minimiza la llamada y, con el karaoke de 1 y 3 renglones, mide cuadro a cuadro
   que la caja chica (.san-mcap) se ve, dentro de la pantalla y sin tocar a Alma; cuando Alma calla, se va.
   Puesta al día el 1-ene-2027 con dos decisiones que la dejaron vieja, sin quitarle nada de lo que cuida:
   · El anillo solo existe en un teléfono (Decisión 031, docs/decisiones/031-anillo-solo-en-el-telefono.md): el iPhone se presenta
     como iPhone y minimiza deslizando con el anillo; el iPad, con «En silencio», que es como se minimiza ahí.
   · Minimizada, Alma vive en la isla (Decisión 059, docs/decisiones/059-alma-vive-en-la-isla.md): se mide contra su lugar en la isla.
   Y cuida además que haya UNA sola Alma (el 1-ene-2027, con el chat de voz, salía otra grande en el centro) y que al tocar la
   isla vuelva la llamada con su chat de voz y la roca en su lugar. Tarda (~1 min): no frena el PR (CLAUDE.md §6); la corren los
   bots después de unir (.github/workflows/bots-prueba.yml; docs/mapa-funciones.json, «karaoke-minimizada»).
   Uso:  node .github/llamada-minimizada-navegador.js [--capturas <carpeta>] */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const R = path.join(__dirname, '..');
const ARG = process.argv.slice(2), FOTOS = ARG.includes('--capturas') ? ARG[ARG.indexOf('--capturas') + 1] : '';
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
const tel = (W) => W < 700;
const UA = (W) => 'Mozilla/5.0 (' + (tel(W) ? 'iPhone; CPU iPhone OS 18_0' : 'iPad; CPU OS 18_0') + ' like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
async function pagina(browser, base, W, H) {
  const ctx = await browser.newContext({ userAgent: UA(W), viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((s) => {
    try { localStorage.setItem('sa_auth', s); } catch (e) {}
    window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } };
  }, ses);
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) {
      let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(b.action === 'verify' ? { ok: true, profile: PERFIL } : { ok: true, prueba: true }) });
    }
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"prueba":true}' });
    if (!u.startsWith('http://127.0.0.1')) return route.abort();
    return route.continue();
  });
  const p = await ctx.newPage(), cd = await ctx.newCDPSession(p);
  await cd.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: H > 800 && tel(W) ? 59 : 20, bottom: H > 800 ? 34 : 0, left: 0, right: 0 } });   // el área segura de ese aparato (390: con isla)
  p._errores = []; p.on('pageerror', (e) => p._errores.push(e.message));
  await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' });
  await p.waitForTimeout(3500);
  return { p, ctx };
}
/* La llamada en el inicio con la voz nativa de la app simulada (AlmaVoz.evento), ya minimizada como lo hace la persona ahí */
const llama = (p) => p.evaluate(() => { AlmaVoz.evento({ tipo: 'estado', estado: 'conectando', pausada: false, karaoke: true }); setTimeout(() => AlmaVoz.evento({ tipo: 'estado', estado: 'hablando', pausada: false, karaoke: true }), 300); });
const minimizar = async (p, W) => {
  if (!tel(W)) { await p.evaluate(() => { AlmaVoz.evento({ tipo: 'estado', estado: 'lista', pausada: false, karaoke: true }); SANav.silencio(); }); await llama(p); await p.waitForTimeout(3800); return; }   // el iPad: «En silencio» (su botón), con la voz de la app lista
  /* el anillo: deslizar hacia arriba la minimiza (minimizarEn). El toque ancho es el del anillo. */
  await p.evaluate(() => {
    const ev = (t, y) => window.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'touch', isPrimary: true, width: 99, height: 99, clientX: innerWidth / 2, clientY: y }));
    ev('pointerdown', innerHeight * .6); ev('pointermove', innerHeight * .45); ev('pointerup', innerHeight * .3);
  });
  await p.waitForTimeout(2600);
};
/* Dónde está Alma minimizada: su lugar en la isla (Decisión 059) o, sin isla, el botón o la roca que se vea */
const DONDE = () => {
  const ver = (e) => { const r = e && e.getBoundingClientRect(); return r && r.width > 4 && getComputedStyle(e).visibility !== 'hidden' ? r : null; };
  window.__alma = () => {
    const l = document.querySelector('#sa-nav-root .san-core').classList.contains('alma-live') && window.AlmaIsla && AlmaIsla.lugarAlma('escucha');
    if (l) return { left: l.x - l.d / 2, right: l.x + l.d / 2, top: l.y - l.d / 2, bottom: l.y + l.d / 2, isla: true };
    return ver(document.querySelector('#sa-nav-root .san-face')) || ver(document.querySelector('#sa-nav-root .san-ov>.san-rock'));
  };
};
const roca = (p) => p.evaluate(() => { const r = document.querySelector('#sa-nav-root .san-ov>.san-rock').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), d: Math.round(r.width), ve: document.querySelector('#sa-nav-root .san-ov>.san-rock').checkVisibility({ opacityProperty: true, visibilityProperty: true }), voz: document.documentElement.classList.contains('cv-on') }; });
const medir = (p, ms) => p.evaluate((ms) => new Promise((fin) => {
  const m = document.querySelector('#sa-nav-root .san-mcap');
  let vistos = 0, cuadros = 0, peor = Infinity, fuera = 0, coral = 0; const t0 = performance.now();
  (function paso() {
    const t = performance.now() - t0;
    if (m && getComputedStyle(m).display !== 'none' && +getComputedStyle(m).opacity > .5 && m.textContent.trim()) {
      vistos++; if (m.querySelector('.kw')) coral++;
      const c = m.getBoundingClientRect(), b = window.__alma();
      if (!b) { fuera++; requestAnimationFrame(paso); return; }   // sin Alma a la vista no hay contra qué medir: es una falla
      const dx = Math.max(b.left - c.right, c.left - b.right, 0), dy = Math.max(b.top - c.bottom, c.top - b.bottom, 0);
      peor = Math.min(peor, Math.max(dx, dy));
      if (c.left < 0 || c.right > innerWidth || c.top < 0 || c.bottom > innerHeight) fuera++;
    }
    cuadros++;
    if (t < ms) requestAnimationFrame(paso); else fin({ vistos, cuadros, peor: Math.round(peor), fuera, coral });
  })();
}), ms);
const FRASES = ['Hola, Juan.', 'Claro, revisé las llegadas de hoy y todo está listo para la tarde, sin pendientes de limpieza.'];
(async () => {
  const { s, base } = await servir();
  const browser = await chromium.launch();
  try {
    for (const [W, H] of [[390, 844], [375, 667], [820, 1180]]) {
      const { p, ctx } = await pagina(browser, base, W, H);
      await p.evaluate(DONDE);
      if (tel(W)) { await llama(p); await p.waitForTimeout(5000); }
      const antes = tel(W) ? await roca(p) : null;
      await minimizar(p, W);
      const min = await p.evaluate(() => { const c = document.querySelector('#sa-nav-root .san-ov').classList; return SANav.enLlamada() && (!c.contains('on') || c.contains('quieta')) && document.querySelector('#sa-nav-root .san-core').classList.contains('alma-live'); });   // con «En silencio» el inicio sigue a la vista, quieto
      ok(min, `${W}×${H}: la llamada queda minimizada`);
      const q = await p.evaluate(() => window.__alma()), g = await roca(p);
      ok(q && q.isla && (tel(W) ? g.d <= 40 && Math.hypot(g.x - (q.left + q.right) / 2, g.y - (q.top + q.bottom) / 2) < 40 : !g.ve), `${W}×${H}: hay una sola Alma, en la isla (la roca: ${g.d} px en ${g.x}, ${g.y}, ${g.ve ? 'a la vista' : 'guardada'})`);
      for (const f of FRASES) {
        await p.evaluate((txt) => { const pal = txt.split(' '), t0 = Date.now() + 100; AlmaVoz.evento({ tipo: 'karaoke', palabras: pal.map((t, i) => ({ t, a: t0 + i * 120, b: t0 + i * 120 + 110 })) }); }, f);
        const n = f.split(' ').length, r = await medir(p, Math.max(900, n * 120 * .6));
        if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true }); await p.screenshot({ path: path.join(FOTOS, `minimizada-${W}x${H}-${n}.png`) }); }
        await p.waitForTimeout(Math.max(0, n * 120 - Math.max(900, n * 120 * .6)) + 400);
        ok(r.vistos > r.cuadros * .5, `${W}×${H}: «${f.slice(0, 18)}…»: la caja del karaoke se ve con Alma minimizada (${r.vistos} de ${r.cuadros} cuadros)`);
        ok(r.coral > 0, `${W}×${H}: la palabra que suena sale en coral`);
        ok(r.peor >= 8 && r.fuera === 0, `${W}×${H}: nunca toca a Alma (lo más cerca: ${r.peor} px) ni se sale de la pantalla (${r.fuera} cuadros fuera)`);
        await p.waitForTimeout(1800);
        const se = await p.evaluate(() => +getComputedStyle(document.querySelector('#sa-nav-root .san-mcap')).opacity);
        ok(se < .05, `${W}×${H}: cuando Alma calla, la caja se va (opacidad ${se})`);
      }
      await p.evaluate(() => AlmaIsla.tocar()); await p.waitForTimeout(6000); const v = await roca(p);
      if (FOTOS) await p.screenshot({ path: path.join(FOTOS, `vuelve-${W}x${H}.png`) });
      ok(v.voz && v.d > 60 && v.d < 90 && v.x > W / 2 && v.y > H / 2 && (!antes || Math.hypot(v.x - antes.x, v.y - antes.y) < 14), `${W}×${H}: al tocar la isla vuelve la llamada con su chat de voz y la roca junto al cuadro (${v.d} px en ${v.x}, ${v.y}${antes ? '; antes ' + antes.x + ', ' + antes.y : ''})`);
      ok(!p._errores.length, `${W}×${H}: sin errores en la página` + (p._errores.length ? ': ' + p._errores.slice(0, 2).join(' | ') : ''));
      await ctx.close();
    }
  } finally { await browser.close(); s.close(); }
  if (fallo) { console.log('El karaoke con Alma minimizada: revisa los ::error de arriba.'); process.exit(1); }
  console.log('El karaoke con Alma minimizada: una sola Alma en la isla, la caja se ve sin tocarla y se va cuando Alma calla, y al volver la llamada sigue.');
})().catch((e) => { console.log('::error::' + (e && e.stack || e)); process.exit(1); });
