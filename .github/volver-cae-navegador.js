/* VOLVER AL INICIO: LAS BARRAS QUIETAS Y LA ROCA CAE · la parte con navegador (Juan, 18-dic-2026, banco A/B/C: B «Quietas,
   cae»; Decisión 156 (docs/decisiones/156-volver-quietas-cae.md)). La parte sin navegador va en .github/caida-con-peso.js y
   corre en cada PR; esta abre el inicio de Alma de verdad y tarda (~30 s), así que no frena el PR (CLAUDE.md §6): se corre a
   mano y la repiten los bots después de unir (docs/mapa-funciones.json, «volver-cae»).
   En un iPhone (390×844) y un iPad (820×1180) abre el inicio, espera la apertura y manda «alma:volver-inicio» como la app
   (InicioVivoReglas.jsVolvio, con cae: true). Mide la roca cuadro a cuadro: la caída de verdad empieza, baja desde arriba,
   termina en su lugar exacto y en menos de 1,5 s, y un segundo aviso mientras cae no la vuelve a empezar. Sin cae, o con
   reducir movimiento, nada se mueve. Las barras quietas son las nativas de la app: nadie las anima (alma-app Navegador,
   destapar); la foto sin la roca de encima solo se ve en el iPhone (alma-app Pruebas/InicioVivo prueba el hueco).
   Uso:  node .github/volver-cae-navegador.js [--capturas <carpeta>]
   Necesita playwright (npm i playwright; npx playwright install chromium). */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const R = path.join(__dirname, '..');
const ARG = process.argv.slice(2), FOTOS = ARG.includes('--capturas') ? ARG[ARG.indexOf('--capturas') + 1] : '';
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };

async function pagina(browser, W, H, rm) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block', reducedMotion: rm ? 'reduce' : 'no-preference' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((s) => {
    try { localStorage.setItem('sa_auth', s); localStorage.setItem('sa_chatvoz', '0'); } catch (e) {}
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
  await p.goto('https://hub.spacioam.com/alma/inicio.html', { waitUntil: 'load' });
  /* La apertura terminó: 1,5 s SEGUIDOS sin entrada. entradaRoca() da null también antes de que empiece: con una espera fija
     después del primer null, a veces se medía a media entrada (las hay de más de 3 s). */
  await p.waitForFunction(() => {
    const quieta = window.SANav && SANav.entradaRoca && !SANav.entradaRoca() && document.querySelector('.san-ov>.san-rock'), t = performance.now();
    if (!quieta) { window.__quieta = 0; return false; }
    window.__quieta = window.__quieta || t; return t - window.__quieta >= 1500;
  }, null, { timeout: 20000 }).catch(() => {});
  return { p, ctx };
}

/* Manda la vuelta como la app y mide cada cuadro: la roca (centro y cuántas se ven) y lo demás que está fijo arriba y abajo. */
function medir(p, det, otra) {
  return p.evaluate(([det, otra]) => new Promise((listo) => {
    const roca = () => { const L = [...document.querySelectorAll('.san-rock')].filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05; }); return { n: L.length, r: L[0] ? L[0].getBoundingClientRect().toJSON() : null }; };
    const casa = roca(), C = [];
    window.dispatchEvent(new CustomEvent('alma:volver-inicio', { detail: det }));
    const t0 = performance.now(); let mandada = false;
    (function paso() {
      const t = performance.now() - t0, q = roca();
      if (otra && !mandada && t > 250) { mandada = true; window.dispatchEvent(new CustomEvent('alma:volver-inicio', { detail: det })); }
      C.push({ t, n: q.n, y: q.r ? q.r.y + q.r.height / 2 - (casa.r.y + casa.r.height / 2) : null, x: q.r ? q.r.x + q.r.width / 2 - (casa.r.x + casa.r.width / 2) : null, va: window.SANav && SANav.entradaRoca ? SANav.entradaRoca() : null });
      if (t < 1600) requestAnimationFrame(paso); else listo({ C, casa: casa.r });
    })();
  }), [det, !!otra]);
}

(async () => {
  const browser = await chromium.launch();
  for (const [W, H, nom] of [[390, 844, 'iPhone'], [820, 1180, 'iPad']]) {
    const { p, ctx } = await pagina(browser, W, H, false);
    const listo = await p.evaluate(() => !!(window.SANav && SANav.entradaRoca && !SANav.entradaRoca() && document.querySelector('.san-ov>.san-rock')));
    ok(listo, nom + ' · el inicio abre y la roca queda quieta en su casa');
    if (!listo) { await ctx.close(); continue; }
    const m = await medir(p, { desde: 'https://hub.spacioam.com/alma/progreso.html', ms: 220, cae: true });
    const ys = m.C.filter((c) => c.y !== null).map((c) => c.y), arriba = Math.min.apply(null, ys), fin = m.C[m.C.length - 1];
    const quieta = m.C.find((c, i) => i > 2 && !c.va), dur = quieta ? quieta.t : 99999;
    ok(m.C[0].va === 'cae', nom + ' · con cae: la caída de vuelta empieza (' + m.C[0].va + ')');
    ok(arriba < -40, nom + ' · con cae: la roca baja desde arriba (' + Math.round(arriba) + ' px)');
    ok(Math.abs(fin.y) < .5 && Math.abs(fin.x) < .5, nom + ' · termina en su lugar exacto (' + fin.x.toFixed(2) + ', ' + fin.y.toFixed(2) + ' px)');
    ok(dur < 1500, nom + ' · la caída dura menos de 1,5 s (' + Math.round(dur) + ' ms)');
    ok(m.C.every((c) => c.n <= 1), nom + ' · nunca se ven dos rocas');
    const dos = await medir(p, { desde: '', ms: 220, cae: true }, true), d1 = dos.C.findIndex((c, i) => i > 2 && !c.va);
    ok(d1 > 0 && dos.C[d1].t < 1500 && dos.C.slice(0, d1).every((c, i, L) => !i || !(c.t > 260 && c.y < L[i - 1].y - 40)), nom + ' · un segundo aviso mientras cae no la vuelve a subir');
    if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true }); }
    const sin = await medir(p, { desde: '', ms: 220 });
    ok(sin.C.every((c) => c.y === null || Math.abs(c.y) < .5), nom + ' · sin cae (una app vieja), la roca no se mueve');
    if (FOTOS) {   // tres cuadros de la caída, para la Evidencia
      await p.evaluate(() => window.dispatchEvent(new CustomEvent('alma:volver-inicio', { detail: { cae: true, ms: 220, desde: '' } })));
      for (const ms of [60, 260, 900]) { await p.waitForTimeout(ms === 60 ? 60 : ms === 260 ? 200 : 640); await p.screenshot({ path: path.join(FOTOS, nom + '-' + ms + 'ms.png') }); }
    }
    ok(!p._errores.length, nom + ' · sin errores en la página' + (p._errores.length ? ': ' + p._errores.slice(0, 2).join(' · ') : ''));
    await ctx.close();
  }
  const { p, ctx } = await pagina(browser, 390, 844, true);
  const rm = await medir(p, { desde: '', ms: 220, cae: true });
  ok(rm.C.every((c) => c.y === null || Math.abs(c.y) < .5), 'iPhone · con reducir movimiento, nada se mueve');
  await ctx.close(); await browser.close();
  process.exit(fallo);
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });
