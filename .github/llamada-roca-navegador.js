/* LA PANTALLA DE LA LLAMADA Y LA ROCA · la parte con navegador (Juan, 4-dic-2026: «la caja de los subtítulos… nunca
   debe ni siquiera tocar Alma», «te escucho sigue apareciendo aún con la caja de subtítulos», «iniciar la llamada no debe
   interrumpir lo que se está mostrando ya en el botón roca»). La parte sin navegador es .github/llamada-roca.js y corre en
   cada PR; esta abre el inicio de Alma de verdad y tarda (~40 s), así que no frena el PR (CLAUDE.md §6): se corre a mano y
   la repiten los bots después de unir (docs/mapa-funciones.json, «llamada-subtitulos»).
   En 390×844, 375×667 y un iPad (820×1180) abre el inicio, empieza una llamada como la de la app (AlmaVoz.evento, la voz
   nativa simulada: nada sale a internet) y, con subtítulos de 1, 3 y 6 renglones mientras la roca late con la voz, mide
   cuadro a cuadro que la caja nunca entra al círculo de la roca (su cuerpo y su anillo, rocaRadioVisible) y que el estado
   («Te escucho», «Alma habla») no se ve junto con la caja. Después, la cara: con ojos y sin nada, iniciar la llamada la deja
   igual y la roca nunca lleva el destello.
   Uso:  node .github/llamada-roca-navegador.js [--capturas <carpeta>]
   Necesita playwright (npm i playwright; npx playwright install chromium). */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const R = path.join(__dirname, '..');
const ARG = process.argv.slice(2), FOTOS = ARG.includes('--capturas') ? ARG[ARG.indexOf('--capturas') + 1] : '';
const T = JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8')), KA = 1 + T.halo.anillo.afuera + T.halo.anillo.banda;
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
    try { localStorage.setItem('sa_chatvoz', '0'); } catch (e) {}   // la caja del karaoke y la roca de antes (el chat de voz lo mide .github/chat-voz-navegador.js)
    window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } };   // la app de iPhone: la voz nativa la simulamos aquí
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
const llamar = (p) => p.evaluate(() => { AlmaVoz.evento({ tipo: 'estado', estado: 'conectando', pausada: false, karaoke: true }); setTimeout(() => AlmaVoz.evento({ tipo: 'estado', estado: 'hablando', pausada: false, karaoke: true }), 300); });
/* La cara de la roca de la llamada: los ojos, las letras y si hay un destello a la vista. */
const cara = (p) => p.evaluate(() => {
  const roca = document.querySelector('#sa-nav-root .san-ov .san-rock'); if (!roca) return null;
  const op = (e) => +(e.getAttribute('opacity') == null ? 1 : e.getAttribute('opacity')) * +getComputedStyle(e).opacity;
  const lg = roca.querySelector('.san-lg-a');
  return { ojos: [...roca.querySelectorAll('.san-ojo')].map((e) => Math.round(op(e) * 100) / 100), logo: lg ? +getComputedStyle(lg).opacity : 0,
    letras: [...roca.querySelectorAll('.san-lp')].map((g) => Math.round(op(g) * 100) / 100), destello: !!roca.querySelector('.san-st-dest, [class*="dest"]') };
});
/* Cuadro a cuadro durante ms, con la voz de Alma subiendo y bajando: la caja más cerca de la roca y si el estado se vio con ella. */
const medir = (p, ms, KA) => p.evaluate(([ms, KA]) => new Promise((fin) => {
  const cap = document.querySelector('#sa-nav-root .san-ov-cap'), st = document.querySelector('#sa-nav-root .san-ov-st'), roca = document.querySelector('#sa-nav-root .san-ov .san-rock');
  const visible = (e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > .05 && r.height > 0 && !!e.textContent.trim(); };
  let peor = Infinity, juntos = 0, cuadros = 0, h = 0; const t0 = performance.now();
  (function paso() {
    const t = performance.now() - t0;
    AlmaVoz.evento({ tipo: 'nivel', v: 2.6 * Math.abs(Math.sin(t / 90)), alma: true });   // la voz: golpes fuertes para que la roca crezca al tope
    const rr = roca.getBoundingClientRect(), cx = rr.left + rr.width / 2, cy = rr.top + rr.height / 2, rad = rr.width / 2 * KA;
    if (visible(cap)) {
      const c = cap.getBoundingClientRect(), nx = Math.max(c.left, Math.min(cx, c.right)), ny = Math.max(c.top, Math.min(cy, c.bottom));
      peor = Math.min(peor, Math.hypot(cx - nx, cy - ny) - rad); h = Math.max(h, c.height);
      if (visible(st)) juntos++;
    }
    cuadros++;
    if (t < ms) requestAnimationFrame(paso); else fin({ peor: Math.round(peor), juntos, cuadros, alto: Math.round(h) });
  })();
}), [ms, KA]);
const FRASES = {
  1: 'Hola, Juan.',
  3: 'Claro, revisé las llegadas de hoy y todo está listo para la tarde, sin pendientes de limpieza.',
  6: 'Claro, revisé las llegadas de hoy. Hay tres huéspedes que llegan antes de las cuatro y dos que piden salida tarde. La limpieza del segundo piso va atrasada media hora, pero el equipo ya está en eso. También llegó un pago que faltaba y lo dejé anotado en el libro.'
};
(async () => {
  const { s, base } = await servir();
  const browser = await chromium.launch();
  try {
    for (const [W, H] of [[390, 844], [375, 667], [820, 1180]]) {
      const { p, ctx } = await pagina(browser, base, W, H);
      await llamar(p); await p.waitForTimeout(2000);
      const sub = await p.evaluate(() => document.querySelector('#sa-nav-root .san-ov').classList.contains('san-sub'));
      ok(sub, `${W}×${H}: en la llamada, lo de debajo de la roca tiene su espacio fijo (san-sub)`);
      for (const n of [1, 3, 6]) {
        await p.evaluate((txt) => {
          const pal = txt.split(' '), t0 = Date.now();
          AlmaVoz.evento({ tipo: 'nivel', v: 1.5, alma: true });
          AlmaVoz.evento({ tipo: 'karaoke', palabras: pal.map((t, i) => ({ t, a: t0 + i * 120, b: t0 + i * 120 + 110 })) });
        }, FRASES[n]);
        const m = await medir(p, FRASES[n].split(' ').length * 120 + 600, KA);
        ok(m.peor >= 4, `${W}×${H}: subtítulos de ${n} renglón(es): la caja nunca toca la roca (lo más cerca: ${m.peor} px en ${m.cuadros} cuadros)`);
        ok(m.juntos === 0, `${W}×${H}: subtítulos de ${n} renglón(es): «Alma habla» no se ve junto con la caja (${m.juntos} cuadros juntos)`);
        if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true }); await p.screenshot({ path: path.join(FOTOS, `llamada-${W}x${H}-${n}.png`) }); }
        await p.waitForTimeout(1800);
      }
      ok(!p._errores.length, `${W}×${H}: sin errores en la página` + (p._errores.length ? ': ' + p._errores.slice(0, 2).join(' | ') : ''));
      await ctx.close();
    }
    /* La cara: con ojos y sin nada, iniciar la llamada la deja igual; nunca el destello. */
    for (const [ir, nombre] of [['cara', 'con ojos'], ['sin_ojos', 'sin nada']]) {
      const { p, ctx } = await pagina(browser, base, 390, 844);
      await p.evaluate((ir) => SANav.cara({ ir }), ir); await p.waitForTimeout(2500);
      const a = await cara(p); await llamar(p); await p.waitForTimeout(500); const b = await cara(p); await p.waitForTimeout(1500); const c = await cara(p);
      const igual = (x, y) => x && y && x.ojos.join() === y.ojos.join() && x.letras.join() === y.letras.join() && Math.abs(x.logo - y.logo) < .05;
      ok(igual(a, b) && igual(a, c), `la cara ${nombre}: iniciar la llamada no la cambia (antes ${JSON.stringify(a && a.ojos)}, al iniciar ${JSON.stringify(b && b.ojos)}, en la llamada ${JSON.stringify(c && c.ojos)})`);
      ok(a && !a.destello && b && !b.destello && c && !c.destello, `la cara ${nombre}: la roca de la llamada nunca lleva el destello`);
      if (FOTOS) await p.screenshot({ path: path.join(FOTOS, `cara-${ir}.png`) });
      await ctx.close();
    }
  } finally { await browser.close(); s.close(); }
  if (fallo) { console.log('La pantalla de la llamada (navegador): revisa los ::error de arriba.'); process.exit(1); }
  console.log('La pantalla de la llamada (navegador): la caja nunca toca la roca, sin «Te escucho» encima y la cara sigue igual.');
})().catch((e) => { console.log('::error::' + (e && e.stack || e)); process.exit(1); });
