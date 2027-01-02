/* VOLVER AL INICIO: LAS BARRAS CAMBIAN DE FORMA Y LA ROCA CAMINA · la parte con navegador (Juan, 1-ene-2027, banco «Volver al
   inicio»: A «Morph y camina»; el 18-dic-2026 había elegido B «Quietas, cae», de ahí el nombre del archivo). Decisión 271 (docs/decisiones/271-volver-morph-y-camina.md).
   La parte sin navegador va en .github/caida-con-peso.js (punto 9) y corre en cada PR; esta abre las páginas de verdad y tarda
   (~1 min), así que no frena el PR (CLAUDE.md §6): se corre a mano y la repiten los bots después de unir (docs/mapa-funciones.json,
   «volver-cae»). En un iPhone (390×844) y un iPad (820×1180), como en la app: abre el inicio, abre Progreso «encima» (ahí la
   página anota dónde están su roca y su cabecera) y manda «alma:volver-inicio» como InicioVivoReglas.jsVolvio. Mide cuadro a
   cuadro: la roca sale de donde estaba, no cambia de tamaño mientras camina, no salta y termina en su lugar exacto en poco más de 1 s
   (hasta 2,4 en una máquina ocupada, que dibuja menos cuadros); las barras empiezan con la forma de antes y terminan en la suya, sin nada puesto; se pueden tocar mientras se mueven; un
   segundo aviso no la vuelve a empezar. Sin cae, o con reducir movimiento, nada se mueve.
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
    window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } };   // como en la app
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

/* Manda la vuelta como la app y mide cada cuadro: la roca (centro, tamaño y cuántas se ven) y las dos barras. */
function medir(p, det, otra) {
  return p.evaluate(([det, otra]) => new Promise((listo) => {
    const roca = () => { const L = [...document.querySelectorAll('.san-rock')].filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05; }); return { n: L.length, e: L[0] }; };
    const caja = (q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
    /* los botones del inicio que se ven: ninguno se esconde mientras la roca pasa (los de la barra de abajo se funden a propósito) */
    const BT = [...document.querySelectorAll('.san-ov-btns button, body > .ajustes')].filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width && s.visibility !== 'hidden' && +s.opacity > .5; });
    const ocultos = () => BT.filter((e) => { const s = getComputedStyle(e); return s.visibility === 'hidden' || s.display === 'none' || +s.opacity < .5 && !(window.AlmaFisica && AlmaFisica.velado && AlmaFisica.velado(e)); }).map((e) => e.getAttribute('aria-label') || e.id);
    /* ¿algo tapa el centro de la roca? (.i4-toque es el área de toque de la isla: no se ve) */
    const debajo = (r) => { const L = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2), i = L.findIndex((e) => e.closest('.san-rock')); return i < 0 ? '' : L.slice(0, i).filter((e) => !e.closest('#sa-nav-root') && !e.matches('.i4-toque')).map((e) => e.id || e.className).join(); };
    const mira = (t) => { const q = roca(), r = q.e && q.e.getBoundingClientRect(); return { t, oc: ocultos(), de: r ? debajo(r) : '', n: q.n, x: r ? r.left + r.width / 2 : null, y: r ? r.top + r.height / 2 : null, s: q.e ? q.e.offsetWidth * (parseFloat((/scale\(([\d.]+)\)/.exec(q.e.style.transform) || [0, 1])[1]) || 1) : 0, a: caja('[data-barra=arriba]'), b: caja('[data-barra=abajo]') }; };
    const casa = mira(-1), C = []; window.dispatchEvent(new CustomEvent('alma:volver-inicio', { detail: det }));
    const t0 = performance.now(); let mandada = false; C.push(mira(0));
    (function paso() {
      const t = performance.now() - t0; if (otra && !mandada && t > 400) { mandada = true; window.dispatchEvent(new CustomEvent('alma:volver-inicio', { detail: det })); }
      C.push(mira(t)); if (t < 3000) requestAnimationFrame(paso); else listo({ C, casa, botones: BT.length, queda: [...document.querySelectorAll('[data-barra]')].reduce((n, e) => n + (e._vuelta || []).filter((a) => a.playState !== 'finished').length, 0) });
    })();
  }), [det, !!otra]);
}
const cerca = (a, b, d) => !!a && !!b && Math.abs(a.x - b.x) <= d && Math.abs(a.y - b.y) <= d && Math.abs(a.w - b.w) <= d && Math.abs(a.h - b.h) <= d;

(async () => {
  const browser = await chromium.launch(), URLP = 'https://hub.spacioam.com/alma/progreso.html';
  for (const [W, H, nom] of [[390, 844, 'iPhone'], [820, 1180, 'iPad']]) {
    const { p, ctx } = await pagina(browser, W, H, false);
    const listo = await p.evaluate(() => !!(window.SANav && SANav.entradaRoca && !SANav.entradaRoca() && document.querySelector('.san-ov>.san-rock')));
    ok(listo, nom + ' · el inicio abre y la roca queda quieta en su casa'); if (!listo) { await ctx.close(); continue; }
    const q = await ctx.newPage(); await q.goto(URLP, { waitUntil: 'load' }); await q.waitForTimeout(3500);
    const G = await q.evaluate(() => { try { return JSON.parse(localStorage.getItem('sa_vuelta')); } catch (e) { return null; } }); await q.close(); await p.bringToFront(); await p.waitForTimeout(400);
    ok(!!G && G.u === '/alma/progreso.html' && !!G.roca && !!G.arriba && Object.keys(G).sort().join() === 'abajo,arriba,h,roca,t,u', nom + ' · la página de encima anotó su roca y su cabecera, nada más (' + JSON.stringify(G) + ')');
    const det = { desde: URLP, ms: 220, cae: true, roca: { x: W / 2, y: H / 2 } }, m = await medir(p, det), C = m.C, fin = C[C.length - 1], cs = m.casa;
    ok(G && G.roca && Math.hypot(C[0].x - G.roca.x, C[0].y - G.roca.y) < 14, nom + ' · la roca sale de donde estaba en la página de encima');
    let salto = 0, plano = 0; C.forEach((c, i) => { if (!i) return; const a = C[i - 1], d = Math.hypot(c.x - a.x, c.y - a.y), dt = Math.max(16, c.t - a.t); salto = Math.max(salto, d / dt * 16.7); if (d > 3 && Math.abs(c.s - a.s) > 1) plano++; });
    ok(salto < 40 && !plano, nom + ' · camina sin saltos (' + Math.round(salto) + ' px por cuadro como mucho) y sin cambiar de tamaño mientras anda');
    const llega = C.find((c, i) => C.slice(i).every((z) => Math.hypot(z.x - cs.x, z.y - cs.y) < 1.5 && Math.abs(z.s - cs.s) < 8));   // en casa respira: su tamaño va y viene unos px
    ok(!!llega && llega.t < 2400 && Math.hypot(fin.x - cs.x, fin.y - cs.y) < .6, nom + ' · llega a su lugar exacto en ' + (llega ? Math.round(llega.t) : '?') + ' ms');
    ok(cerca(C[0].a, G.arriba, 4) && !cerca(C[0].b, cs.b, 4), nom + ' · la barra de arriba empieza con la forma de la cabecera de Progreso, y la de abajo con otra');
    ok(cerca(fin.a, cs.a, .6) && cerca(fin.b, cs.b, .6) && !m.queda, nom + ' · las dos terminan en su forma y no queda nada puesto');
    ok(C.every((c) => c.n <= 1), nom + ' · nunca se ven dos rocas');
    const oc = [...new Set(C.flatMap((c) => c.oc))], de = [...new Set(C.map((c) => c.de).filter(Boolean))];
    ok(m.botones >= 3 && !oc.length, nom + ' · los ' + m.botones + ' botones del inicio siguen a la vista mientras la roca camina' + (oc.length ? ': se escondieron ' + oc.join(', ') : ''));
    ok(!de.length, nom + ' · nada tapa a la roca en el camino' + (de.length ? ': ' + de.join(' · ') : ''));
    const dos = await medir(p, det, true); let atras = 0; dos.C.forEach((c, i) => { if (i) atras = Math.max(atras, Math.hypot(c.x - cs.x, c.y - cs.y) - Math.hypot(dos.C[i - 1].x - cs.x, dos.C[i - 1].y - cs.y)); });
    /* volver a empezar es alejarse de su casa; lo que avanza en un cuadro no lo dice: en una máquina ocupada un cuadro dura más y avanza más */
    ok(atras < 6, nom + ' · un segundo aviso mientras camina no la vuelve a empezar (retrocede ' + Math.round(atras) + ' px)');
    const nada = await medir(p, { desde: '', ms: 220, cae: true }); ok(Math.hypot(nada.C[0].x - cs.x, nada.C[0].y - cs.y) > 60 && Math.hypot(nada.C[nada.C.length - 1].x - cs.x, nada.C[nada.C.length - 1].y - cs.y) < .6, nom + ' · sin dato de la página de encima sale de la esquina donde vive el botón, y llega');
    /* con el dedo de verdad, a media vuelta: la barra de abajo responde */
    const cdp = await ctx.newCDPSession(p), pt = await p.evaluate(() => { window.__tocado = ''; document.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-barra=abajo]'); if (b) window.__tocado = 'si'; }, { capture: true, once: true }); const r = document.querySelector('[data-barra=abajo]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.evaluate((det) => window.dispatchEvent(new CustomEvent('alma:volver-inicio', { detail: det })), det); await p.waitForTimeout(180);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pt[0], y: pt[1] }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    ok(await p.evaluate(() => window.__tocado) === 'si', nom + ' · la barra de abajo se puede tocar mientras cambia de forma'); await p.waitForTimeout(3000);
    const sin = await medir(p, { desde: '', ms: 220 }); ok(sin.C.every((c) => c.x === null || Math.hypot(c.x - sin.casa.x, c.y - sin.casa.y) < .6), nom + ' · sin cae (una app vieja), nada se mueve');
    if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true }); for (const ms of [30, 160, 320, 520, 800, 1150, 1700]) { await p.evaluate((det) => window.dispatchEvent(new CustomEvent('alma:volver-inicio', { detail: det })), det); await p.waitForTimeout(ms); await p.screenshot({ path: path.join(FOTOS, 'vm-' + nom + '-' + String(ms).padStart(4, '0') + '.png') }); await p.waitForTimeout(3000); } }
    ok(!p._errores.length, nom + ' · sin errores en la página' + (p._errores.length ? ': ' + p._errores.slice(0, 2).join(' · ') : ''));
    await ctx.close();
  }
  const { p, ctx } = await pagina(browser, 390, 844, true);
  const rm = await medir(p, { desde: URLP, ms: 220, cae: true, de: { roca: { x: 60, y: 780, s: 60 }, arriba: { x: 0, y: 0, w: 390, h: 90 } } });
  ok(rm.C.every((c) => (c.x === null || Math.hypot(c.x - rm.casa.x, c.y - rm.casa.y) < .6) && cerca(c.a, rm.casa.a, .6) && cerca(c.b, rm.casa.b, .6)), 'iPhone · con reducir movimiento, nada se mueve');
  await ctx.close(); await browser.close();
  process.exit(fallo);
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });
