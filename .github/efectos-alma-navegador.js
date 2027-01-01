/* LOS EFECTOS DE ALMA, en un navegador (Juan, 1-ene-2027: A · Sutil; ds/movimiento.md, reglas 15 a 20; Decisión 270 (docs/decisiones/270-efectos-sutiles.md)). La parte sin navegador es la 6 de .github/microanimaciones.js y corre en cada PR.
   Abre el inicio y la Cocina de verdad (sesión y Hub de mentira) en el iPhone (390 x 844) y el iPad (820 x 1180), normal y con
   «reducir movimiento», y revisa que:
   1. mientras Alma prepara su respuesta, la luz recorre la orilla del cuadro de escribir y los puntos vivos se mueven; al
      contestar no queda nada de los dos;
   2. Enviar tiene su filo solo con algo escrito, y no cambia de tamaño;
   3. el «Sí» de una decisión suelta su onda solo cuando el Hub dijo que sí; si falla, no hay onda;
   4. al deslizar una fila de recetas, las tarjetas se siguen sin separarse más de 4 px y al asentarse no queda nada puesto;
   5. al elegir otra forma, la tarjeta se ensancha y el mazo no cambia de alto a medio viaje;
   6. quieto no corre ningún cuadro; con «reducir movimiento» nada viaja.
   A mano: NODE_PATH=<playwright> node .github/efectos-alma-navegador.js [--capturas <carpeta>] */
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
const R = path.join(__dirname, '..'), n = process.argv.indexOf('--capturas'), FOTOS = n > 0 ? process.argv[n + 1] : '';
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
(async () => {
  const s = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((l) => s.listen(0, '127.0.0.1', l)); const base = 'http://127.0.0.1:' + s.address().port + '/', b = await chromium.launch();
  for (const [W, H] of [[390, 844], [820, 1180]]) for (const quieto of [false, true]) {
    const T = W + ' × ' + H + (quieto ? ' · reducir movimiento' : ''), c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', serviceWorkers: 'block', reducedMotion: quieto ? 'reduce' : 'no-preference' });
    await c.addInitScript((t) => { try { localStorage.setItem('sa_auth', t); } catch (e) {} const r = window.requestAnimationFrame; window.__raf = {}; window.requestAnimationFrame = function (f) { if (f.name) window.__raf[f.name] = (window.__raf[f.name] || 0) + 1; return r.call(window, f); }; }, Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba');
    await c.route('**/*', async (rt) => {
      const q = rt.request(), u = q.url(); if (u.startsWith(base)) return rt.continue();
      if (/script\.google(usercontent)?\.com/.test(u)) { let x = {}; try { x = JSON.parse(q.postData() || '{}'); } catch (e) {} return rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(x.action === 'verify' ? { ok: true, profile: PERFIL } : { ok: true, prueba: true }) }); }
      if (/^https:\/\/hub\.spacioam\.com\//.test(u)) { const f = path.join(R, decodeURIComponent(new URL(u).pathname)); if (fs.existsSync(f) && fs.statSync(f).isFile()) return rt.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); }
      return rt.abort();
    });
    const p = await c.newPage(), errores = []; p.on('pageerror', (e) => errores.push(e.message));
    const foto = async (m, sel, aire) => { if (!FOTOS) return; const r = sel && await p.evaluate((q) => { const r = [...document.querySelectorAll(q)].filter((x) => x.getClientRects().length)[0]; if (!r) return null; const c = r.getBoundingClientRect(); return [c.left, c.top, c.width, c.height]; }, sel), a = aire || 24; await p.screenshot(Object.assign({ path: path.join(FOTOS, 'ef-' + W + (quieto ? 'q' : '') + '-' + m + '.png') }, r ? { clip: { x: Math.max(0, r[0] - a), y: Math.max(0, r[1] - a), width: Math.min(W, r[2] + 2 * a), height: Math.min(H - Math.max(0, r[1] - a), r[3] + 2 * a) } } : {})); };
    const cdp = await c.newCDPSession(p), dedo = async (L, medio) => { const P = (q) => [{ x: q[0], y: q[1] }]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: P(L[0]) }); for (let i = 1; i < L.length; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: P(L[i]) }); await p.waitForTimeout(16); if (medio && i === L.length >> 1) await medio(); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    const calma = () => p.evaluate(async () => { await new Promise((r) => setTimeout(r, 700)); const a = window.__raf.tic || 0; await new Promise((r) => setTimeout(r, 400)); return (window.__raf.tic || 0) - a; });

    /* ── el chat ── */
    await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' }); await p.waitForTimeout(3500);
    await p.evaluate(() => { ALMA.opEnviar = () => new Promise((r) => { window.__contesta = () => r({ ok: true, respuesta: 'Listo, ya quedó.', texto: 'Listo, ya quedó.' }); }); SANav.chat({}); }); await p.waitForTimeout(1800);
    const campo = '.san-chat .cv-pil .cv-campo', env = '.san-chat .cv-pil .sa-env', filo = () => p.evaluate((q) => { const e = document.querySelector(q), r = e.getBoundingClientRect(); return { o: Number(getComputedStyle(e, '::after').opacity), w: Math.round(r.width), h: Math.round(r.height) }; }, env);
    const f0 = await filo(); await p.fill(campo, '¿Qué tengo mañana?'); await p.waitForTimeout(500); const f1 = await filo(); await foto('filo', env, 14);
    ok(f0.o === 0 && f1.o === 1 && f0.w === f1.w && f1.w === f1.h, T + ' · Enviar gana su filo solo con algo escrito y mide lo mismo (' + f1.w + ')');
    const cx = await p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, env); let gira = '';
    await dedo([[cx[0] - 60, cx[1] - 200], [cx[0] - 60, cx[1] - 130], [cx[0] - 40, cx[1] - 80], [cx[0] - 40, cx[1] - 60], [cx[0] - 40, cx[1] - 55], [cx[0] - 40, cx[1] - 50]], async () => { gira = await p.evaluate((q) => document.querySelector(q).style.getPropertyValue('--filo'), env); });
    await p.waitForTimeout(100); const suelto = await p.evaluate((q) => document.querySelector(q).style.getPropertyValue('--filo'), env);
    ok((quieto ? !gira || gira === '0deg' : gira && gira !== '0deg') && (!suelto || suelto === '0deg'), T + ' · el filo ' + (quieto ? 'no gira' : 'gira hacia el dedo (' + gira + ') y al soltar vuelve'));
    await p.tap(env); await p.waitForTimeout(900);
    const luz = () => p.evaluate(() => { const L = document.querySelectorAll('sa-luz'), l = L[0], m = l && l.firstChild, c = l && l.parentNode.getBoundingClientRect(), r = m && m.getBoundingClientRect(); return { n: L.length, on: !!l && l.classList.contains('on') && Number(getComputedStyle(l).opacity) > .9, q: !!l && l.classList.contains('quieta'), an: l ? l.getAnimations({ subtree: true }).length : 0, x: r ? r.left + 32 : 0, y: r ? r.top + 32 : 0, c: c && [c.left, c.top, c.right, c.bottom] }; });
    const pix = () => p.evaluate(() => { const v = document.querySelector('.sa-chat-puntos.vivos canvas'); return v ? { d: v.toDataURL().length + v.toDataURL().slice(-400), w: v.getBoundingClientRect().width, alto: v.closest('.sa-chat-puntos').offsetHeight } : null; });
    const l1 = await luz(), x1 = await pix(); await foto('chat-1', '.san-chat .cv-pil', 90); await p.waitForTimeout(700); const l2 = await luz(), x2 = await pix(); await foto('chat-2', '.san-chat .cv-pil', 90); await foto('chat');
    const orilla = (l) => l.c && Math.min(Math.abs(l.x - l.c[0]), Math.abs(l.x - l.c[2]), Math.abs(l.y - l.c[1]), Math.abs(l.y - l.c[3])) < 9;
    if (quieto) ok(l1.n === 1 && l1.q && !l1.an && x1 && x2 && x1.d === x2.d, T + ' · la orilla se tiñe y los puntos quedan dibujados, sin moverse');
    else ok(l1.n === 1 && l1.on && l1.an === 9 && Math.hypot(l1.x - l2.x, l1.y - l2.y) > 30 && orilla(l1) && orilla(l2) && x1 && x2 && x1.d !== x2.d, T + ' · la luz va por la orilla y los puntos vivos se mueven');
    ok(!!x1 && x1.w === 34 && x1.alto === 42, T + ' · la burbuja de los puntos mide lo mismo que antes (42 de alto)');
    await p.evaluate(() => window.__contesta()); await p.waitForTimeout(1400);
    ok(await p.evaluate(() => !document.querySelector('sa-luz, .sa-chat-puntos')) && await calma() === 0, T + ' · al contestar no queda luz ni puntos, y el reloj se apaga');

    /* ── la onda del Sí ── */
    await p.evaluate(() => { window.__sale = { ok: false, error: 'No se pudo enviar.' }; const x = { id: 'dec-1', titulo: '¿Cambio la hora de limpieza a las 11?', detalle: 'El apartamento se desocupa a las 10:30 y el siguiente huésped llega a las 3.', de: 'alma', estado: 'atencion', responder: true, ts: Date.now() }; SANav.update({ pendientes: { cargar: () => Promise.resolve({ ok: true, areas: [{ id: 'operaciones', nombre: 'Operaciones' }], atencion: [x], leer: [], listo: [] }), responder: () => Promise.resolve(window.__sale), hecho: () => Promise.resolve({ ok: true }) } }); document.querySelectorAll('.cv-atras').forEach((z) => z.click()); });
    await p.waitForTimeout(900); await p.evaluate(() => SANav.pendientes('')); await p.waitForTimeout(1600);
    const si = '.san-pv-dec .san-pv-sn button[data-a="si"]';
    if (!await p.$(si)) { await p.evaluate(() => { const m = [...document.querySelectorAll('.san-pt-mas, .san-pc, .san-pt')].filter((x) => /limpieza|contexto/.test(x.textContent) && x.getClientRects().length); const z = m.filter((x) => x.className.indexOf('san-pt-mas') >= 0)[0] || m[0]; if (z) z.click(); }); await p.waitForTimeout(1000); }
    await foto('decision'); ok(!!await p.$(si), T + ' · la decisión abre con su «Sí»');
    if (await p.$(si)) {
      await p.evaluate((q) => document.querySelector(q).scrollIntoView({ block: 'center' }), si); await p.evaluate((q) => document.querySelector(q).click(), si); await p.waitForTimeout(250);
      ok(await p.evaluate(() => !document.querySelector('sa-onda')), T + ' · si el Hub no lo recibió, no hay onda');
      await p.evaluate(() => { window.__sale = { ok: true, respuesta: 'Listo, se lo pasé.' }; }); await p.evaluate((q) => document.querySelector(q).click(), si); await p.waitForTimeout(120);
      const o = await p.evaluate(() => { const o = document.querySelector('sa-onda'); if (!o) return null; const a = o.getBoundingClientRect(), c = o.parentNode.getBoundingClientRect(); return { dentro: Math.abs(a.width - c.width) < 3 && Math.abs(a.top - c.top) < 3, alto: o.parentNode.offsetHeight }; });
      if (quieto) ok(!o, T + ' · con «reducir movimiento» no hay onda'); else {
        ok(!!o && o.dentro, T + ' · la onda sale dentro de la tarjeta cuando el Hub dijo que sí');
        for (const t of [200, 400, 600]) { await p.evaluate((t) => document.querySelectorAll('.san-pv-dec').forEach((z) => z.getAnimations({ subtree: true }).filter((a) => a.effect.target.closest('sa-onda') || 'translate' in a.effect.getKeyframes()[0]).forEach((a) => { a.pause(); a.currentTime = t; })), t); await foto('onda-' + t, '.san-pv-dec', 12); }
        await p.evaluate(() => document.querySelectorAll('.san-pv-dec').forEach((z) => z.getAnimations({ subtree: true }).forEach((a) => a.play())));
      }
      await p.waitForTimeout(1300); ok(await p.evaluate(() => !document.querySelector('sa-onda')), T + ' · y no deja nada en la tarjeta');
    }

    /* ── la Cocina ── */
    await p.goto(base + 'alma/cocina.html', { waitUntil: 'load' }); await p.waitForTimeout(2500);
    await p.evaluate(() => { [...document.querySelectorAll('a, button')].filter((x) => /Ver el libro de recetas/.test(x.textContent)).slice(0, 1).forEach((x) => x.click()); }); await p.waitForTimeout(900); await p.evaluate(() => { const t = document.querySelector('[data-lb="todas"]'); if (t) t.click(); }); await p.waitForTimeout(900);
    const F = await p.evaluate(() => { const f = [...document.querySelectorAll('.lb-fila > .filaH')].filter((x) => x.scrollWidth > x.clientWidth + 40 && x.getClientRects().length)[0]; if (!f) return null; f.scrollIntoView({ block: 'center' }); window.__f = f; const r = f.getBoundingClientRect(); return { x: r.left + Math.min(r.width, innerWidth) * .8, y: r.top + r.height / 2 }; });
    let fila = null;
    if (F) {   // con el dedo de verdad (CDP): arrastra 180 px a la izquierda y suelta
      await p.waitForTimeout(300); await p.evaluate(() => { const o = window.__o = { max: 0, sep: 0, mueve: 0, corre: 0 }, f = window.__f, x0 = f.scrollLeft; (function mira() { const L = [...f.children].map((x) => parseFloat(x.style.translate) || 0); L.forEach((v, i) => { o.max = Math.max(o.max, Math.abs(v)); if (i) o.sep = Math.max(o.sep, Math.abs(v - L[i - 1])); }); if (L.some((v) => v)) o.mueve++; o.corre = Math.max(o.corre, Math.abs(f.scrollLeft - x0)); if (!o.ya) requestAnimationFrame(mira); })(); });
      await dedo([[F.x, F.y], ...Array.from({ length: 18 }, (_, i) => [F.x - 10 * (i + 1), F.y])], () => foto('fila'));
      await p.waitForTimeout(1600); fila = await p.evaluate(() => { const o = window.__o; o.ya = true; return Object.assign({}, o, { queda: [...window.__f.children].filter((x) => x.style.translate).length }); });
      ok(fila.corre > 60, T + ' · la fila se desliza con el dedo (' + Math.round(fila.corre) + ' px)');
    }
    if (!fila) ok(W > 700, T + ' · «Todas las recetas»: ' + (W > 700 ? 'aquí las filas caben enteras, no hay nada que deslizar' : 'no encontré una fila que se deslice'));
    else ok((quieto ? fila.mueve === 0 : fila.mueve > 3 && fila.max > .5) && fila.sep <= 4.05 && !fila.queda, T + ' · la fila ' + (quieto ? 'se desliza sin más' : 'llega en cadena (hasta ' + fila.sep.toFixed(1) + ' px entre una y otra)') + ' y queda limpia');
    await p.goto(base + 'alma/cocina.html#recetario', { waitUntil: 'load' }); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(2500);
    const mazo = await p.evaluate(async () => {
      const vis = () => [...document.querySelectorAll('.fm-mazo')].filter((x) => x.getClientRects().length)[0];
      if (window.Recetario) Recetario.ir(0); await new Promise((r) => setTimeout(r, 1500));
      const m = vis(); if (!m) return null; const otra = m.querySelector('.fm-t[aria-pressed="false"]'), v = otra.getAttribute('data-v'), h0 = m.offsetHeight; otra.click();
      const A = [], Hs = []; for (let i = 0; i < 60; i++) { const k = vis(), t = k && k.querySelector('[data-v="' + v + '"]'); if (t) { A.push(+t.getBoundingClientRect().width.toFixed(1)); Hs.push(k.offsetHeight); } await new Promise((r) => requestAnimationFrame(r)); }
      return { A, h0, min: Math.min(...Hs), max: Math.max(...Hs), fin: Hs[Hs.length - 1], el: vis().querySelector('[aria-pressed="true"]').getAttribute('data-v') === v };
    });
    if (!mazo) ok(false, T + ' · no encontré las tarjetas de formas'); else {
      const fin = mazo.A[mazo.A.length - 1], sobra = Math.max(...mazo.A) - fin;
      ok(mazo.el && Math.abs(fin - 164) < 1 && (quieto ? Math.abs(mazo.A[0] - fin) < 1 : mazo.A[0] < 140 && sobra > .1 && sobra < 164 * .06), T + ' · la tarjeta elegida ' + (quieto ? 'ya está ancha' : 'se ensancha de ' + mazo.A[0] + ' a ' + fin + ' con un pase de ' + sobra.toFixed(1) + ' px'));
      ok(mazo.max - mazo.min <= 1, T + ' · el mazo no cambia de alto en el viaje (' + mazo.min + ' a ' + mazo.max + ')');
    }
    await foto('formas', '.fm-mazo', 20);
    ok(!errores.length, T + ' · sin errores en la página' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : '')); await c.close();
  }
  await b.close(); s.close(); console.log(fallo ? '\nHay algo por corregir.' : '\nOK: los efectos de Alma, sutiles, en cadena y sin dejar nada.'); process.exit(fallo);
})();
