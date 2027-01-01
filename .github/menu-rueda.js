/* LA RUEDA DEL MENÚ (Juan, 31-dic-2026: «Me gusta la de crece al tocarla, pero la perilla se mantiene igual. Lo único que crece
   debería ser la lupa, con el ícono. Todo lo demás permanece del mismo tamaño»). Decisión 269 (docs/decisiones/269-el-menu-es-una-rueda.md)
   Corre SAMenu (js/sa-nav.js, con rueda: true) de verdad, en un navegador, en una página vacía con botones de prueba, y mira:
    1. al tocar solo crece la lupa con su ícono: la perilla, los demás íconos y el nombre no cambian de tamaño ni de lugar;
    2. tocar la lupa, un ícono de los lados o el hueco entre dos abre una sola vez (ningún toque muere);
    3. girar no abre: un tic por opción, ni de más ni de menos; con impulso frena justo en una; da vueltas sin fin;
    4. tocarla mientras gira la para y no abre; soltar fuera, cancelar o esconder la página nunca la deja trabada;
    5. acostado, al quedar quieta se abre (Decisión 082);
    6. teclado y lector de pantalla: flechas, Inicio, Fin, Enter; todas las opciones son botones con su nombre;
    7. la vibración: el puente «tactil», una app de antes (golpes de la isla), un navegador sin vibración;
    8. «reducir movimiento»: cambia en su lugar; 9. con dos opciones (Health y Body) tiene topes y al volver están todas;
   12. en una pantalla baja la lupa crece solo hasta 8 px antes del texto de arriba, y en una alta, entera;
   13. con el DEDO (toques de verdad, no el mouse) gira desde la lupa, desde un ícono y desde el borde, también si el pulgar arranca en
       diagonal; hacia arriba no gira. Juan, 1-ene-2027: «no está girando»: la prueba giraba solo con el mouse, y con el dedo daba 0;
   10. quieta no trabaja: ni un cuadro; 11. la lupa vuelve sola, al tocar fuera y con Escape.
   Los bots de prueba o a mano: node .github/menu-rueda.js (necesita playwright). Sin navegador (estandares.yml): node .github/menu-rueda.js --estatico */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), NAV = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8'), TAB = fs.readFileSync(path.join(R, 'js/alma-tablero.js'), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + '. Decisión 269 (docs/decisiones/269-el-menu-es-una-rueda.md)'); fallo = 1; } };
const i0 = NAV.indexOf('(function (w, d) {\n  if (w.SAMenu) return;'), i1 = NAV.indexOf('\n})(window, document);', i0), PIEZA = NAV.slice(i0, i1 + 22);
const RU = PIEZA.slice(PIEZA.indexOf('  /* ── LA RUEDA'), PIEZA.indexOf('\n  function crear(marco, o)'));
ok(i0 > 0 && RU.length > 5000, 'la rueda vive en SAMenu (js/sa-nav.js)');
ok((TAB.match(/SAMenu\.crear\([^\n]*rueda: true/g) || []).length === 2, 'los dos menús de navegación (el inicio y el Tablero) son la rueda');
ok((RU.match(/requestAnimationFrame\(/g) || []).length === 2 && !/setInterval/.test(RU), 'un solo bucle: lo pide despertar() y lo sigue tic()');
ok(/, arriba: biArriba \}\);/.test(TAB) && /function biArriba\(\) \{ return d\.querySelectorAll\("#sa-nav-root \.san-ov-btns \.san-ob span"\)/.test(TAB), 'el inicio le dice a la rueda qué tiene arriba: los nombres de los botones de Alma');
ok(!/font-family|Valky|AudioContext|sonidoAlma/.test(RU), 'la rueda no fija una letra (la hereda) ni suena (Decisión 158)');
if (process.argv.includes('--estatico')) process.exit(fallo);

const NOMBRES = ['Tablero', 'Música', 'Cámara', 'Navegación', 'Chats', 'Health', 'Body', 'Clubs', 'Entretenimiento', 'Traducción', 'Cocina', 'Finanzas', 'Spacio', 'Casa', 'Lectura'];
const pagina = (n) => '<!doctype html><meta name="viewport" content="width=device-width"><style>html,body{margin:0;height:100%}nav{position:fixed;left:16px;right:16px;bottom:18px;height:56px}nav.lado{right:auto;width:52px;top:80px;height:auto;--ru-i:16px}</style><p id="fuera">Fuera</p><nav><div id="m">' +
  NOMBRES.slice(0, n).map((x) => '<button type="button" aria-label="' + x + '" data-k="' + x + '"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg></button>').join('') + '</div></nav>';
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require(path.join(R, 'pruebas', 'node_modules', 'playwright'))); } catch (e2) { console.log('::error::Falta playwright: npm i playwright && npx playwright install chromium'); process.exit(1); } }
  const b = await chromium.launch();
  const abre = async (o) => {
    o = Object.assign({ n: 15, W: 390, H: 844 }, o); const c = await b.newContext({ viewport: { width: o.W, height: o.H }, hasTouch: true, reducedMotion: o.rm ? 'reduce' : 'no-preference' }), p = await c.newPage(); p.mal = []; p.on('pageerror', (e) => p.mal.push(String(e)));
    await p.setContent(pagina(o.n)); if (o.W > o.H) await p.evaluate(() => document.querySelector('nav').classList.add('lado'));
    await p.evaluate((o) => {
      window.V = []; window.A = []; window.C = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => { window.C++; return raf(f); };
      if (o.app) window.webkit = { messageHandlers: { alma: { postMessage: (m) => V.push(m) } } }; if (o.app === 'nueva') document.documentElement.setAttribute('data-tactil', '');
      try { Object.defineProperty(navigator, 'vibrate', { value: o.sinVib ? undefined : (x) => { V.push(x); return true; }, configurable: true }); } catch (e) {}
    }, o);
    await p.evaluate(PIEZA + ';null');
    await p.evaluate((o) => { const m = document.getElementById('m'); window.M = SAMenu.crear(m, { eje: 'x', sel: 2, vidrio: true, rueda: true, abreAlRecorrer: () => o.W > o.H, arriba: () => document.querySelectorAll('.rotulo') }); if (o.W > o.H) M.eje('y', true); m.querySelectorAll('button').forEach((x) => x.addEventListener('click', () => A.push(x.dataset.k))); }, o);
    p.caja = (q) => p.evaluate((q) => { const r = (typeof q === 'number' ? M.botones()[q].querySelector('svg') : document.querySelector(q)).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }, q);
    p.est = () => p.evaluate(() => Object.assign(M.estado(), { A: A.slice(), V: V.slice(), k: M.sel().dataset.k })); p.quieta = () => p.waitForFunction(() => M.estado().quieto, null, { timeout: 6000 }); p.borra = () => p.evaluate(() => { A.length = V.length = 0; });
    p.gira = async (dx, pasos, dy) => { const l = await p.caja('.sa-menu-pil'); await p.mouse.move(l.x, l.y); await p.mouse.down(); for (let i = 1; i <= pasos; i++) { await p.mouse.move(l.x + dx * i / pasos, l.y + (dy || 0) * i / pasos); await p.waitForTimeout(14); } };
    /* un impulso con la hora de cada aviso puesta a mano: sale igual en una máquina cargada */
    p.lanza = (dx, ms) => p.evaluate(([dx, ms]) => { const m = document.getElementById('m'), r = document.querySelector('.sa-menu-pil').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t0 = performance.now();
      const va = (t, dt, k) => { const e = new PointerEvent(t, { pointerId: 7, isPrimary: true, clientX: x + dx * k, clientY: y, bubbles: true }); Object.defineProperty(e, 'timeStamp', { value: t0 + dt }); m.dispatchEvent(e); };
      va('pointerdown', 0, 0); for (let i = 1; i <= 8; i++) va('pointermove', ms * i / 8, i / 8); va('pointerup', ms + 4, 1); return M.estado().x; }, [dx, ms]);
    p.fin = async (m) => { ok(!p.mal.length, m + ': sin errores en la página' + (p.mal.length ? ' (' + p.mal[0] + ')' : '')); await c.close(); }; return p;
  };
  const cerca = (a, z, t) => Math.abs(a - z) <= t;
  {
    const p = await abre({ app: 'nueva' }), partes = ['.sa-menu-dial', 1, 3, 0, 4, '[data-k="Cámara"] .sa-menu-nom'], a = []; for (const q of partes) a.push(await p.caja(q)); const l0 = await p.caja('.sa-menu-pil'), i0 = await p.caja(2);
    await p.mouse.move(l0.x, l0.y); await p.mouse.down(); await p.waitForTimeout(700); const l1 = await p.caja('.sa-menu-pil'), i1 = await p.caja(2), z = []; for (const q of partes) z.push(await p.caja(q));
    ok(l1.w > l0.w * 1.4 && i1.w > i0.w * 1.4 && partes.every((q, i) => ['x', 'y', 'w', 'h'].every((c) => cerca(a[i][c], z[i][c], .6))), '1 · al tocar solo crece la lupa (' + Math.round(l0.w) + ' → ' + Math.round(l1.w) + ') con su ícono; la perilla, los demás íconos y el nombre, igual');
    ok(cerca(l1.x, 195, .6), '1 · la lupa queda al centro de la pantalla'); await p.mouse.up(); let e = await p.est(); ok(e.A.join() === 'Cámara', '2 · tocar la lupa abre lo que tiene (' + e.A + ')');
    ok(e.V.filter((m) => m.que === 'elige').length === 1 && !e.V.some((m) => m.accion === 'isla'), '7 · con la app nueva, elegir pide un golpe firme por el puente «tactil»');
    await p.quieta(); await p.borra(); let q = await p.caja(3); await p.touchscreen.tap(q.x, q.y); await p.quieta(); e = await p.est(); ok(e.A.join() === 'Navegación' && e.k === 'Navegación', '2 · tocar un ícono de los lados lo abre, una vez (' + e.A + ')');
    await p.borra(); const d1 = await p.caja('.sa-menu-dial'), an = 14 * Math.PI / 180; await p.touchscreen.tap(d1.x + Math.sin(an) * 60, d1.y - Math.cos(an) * 75); await p.quieta(); e = await p.est(); ok(e.A.length === 1, '2 · un toque entre dos opciones también cuenta (' + e.A + ')');
    await p.borra(); await p.evaluate(() => M.elegir(2, { animar: false })); await p.gira(-108, 40); let g = await p.est(); await p.waitForTimeout(140); await p.mouse.up(); await p.quieta(); e = await p.est();
    const pasos = e.sel - 2; ok(!e.A.length && pasos >= 2 && e.V.filter((m) => m.que === 'muesca').length === pasos, '3 · girar despacio no abre y da un tic por opción (' + pasos + ' opciones, ' + e.V.filter((m) => m.que === 'muesca').length + ' tics)'); ok(cerca(e.x, Math.round(e.x), .001), '3 · al soltar queda justo en una opción');
    await p.borra(); const r0 = await p.lanza(-90, 110); await p.quieta(); e = await p.est(); ok(!e.A.length && Math.abs(e.x - r0) >= 1 && Math.abs(e.x - r0) < 15 && cerca(e.x, Math.round(e.x), .001), '3 · con impulso sigue ' + (e.x - r0).toFixed(1) + ' opciones, frena justo en una y no abre');
    await p.evaluate(() => { M.elegir(0, { animar: false }); }); await p.gira(80, 20); await p.waitForTimeout(140); await p.mouse.up(); await p.quieta(); e = await p.est(); ok(e.sel > 7, '3 · de la primera pasa a la última (sin fin): ' + e.k);
    await p.borra(); const l = await p.caja('.sa-menu-pil'); await p.mouse.move(l.x, l.y); await p.lanza(-90, 60); await p.mouse.down(); await p.waitForTimeout(40); await p.mouse.up(); await p.waitForTimeout(80); e = await p.est(); await p.quieta(); ok(!e.A.length && !(await p.est()).A.length, '4 · tocarla mientras gira la para y no abre');
    await p.waitForTimeout(1300); e = await p.est(); ok(!e.abierta, '11 · la lupa vuelve sola a su tamaño');
    await p.mouse.move(l.x, l.y); await p.mouse.down(); await p.mouse.move(l.x - 60, l.y - 5, { steps: 6 }); await p.evaluate(() => { const m = document.getElementById('m'); m.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true })); }); await p.mouse.up(); await p.quieta(); await p.borra(); q = await p.caja('.sa-menu-pil'); await p.waitForTimeout(550); await p.touchscreen.tap(q.x, q.y); e = await p.est(); ok(e.A.length === 1, '4 · un gesto cancelado no la deja trabada: el toque siguiente abre');
    await p.evaluate(() => { const m = document.getElementById('m'), r = document.querySelector('.sa-menu-pil').getBoundingClientRect(); m.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, isPrimary: true, clientX: r.left + 9, clientY: r.top + 9, bubbles: true })); }); await p.waitForTimeout(80); const ab = (await p.est()).abierta; await p.evaluate(() => { const m = document.getElementById('m'); m.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, bubbles: true })); document.getElementById('fuera').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); ok(ab && !(await p.est()).abierta, '11 · tocar fuera la devuelve ya');
    await p.waitForTimeout(900); await p.quieta(); const c0 = await p.evaluate(() => C); await p.waitForTimeout(600); ok(await p.evaluate(() => C) === c0, '10 · quieta no pide ni un cuadro');
    await p.fin('iPhone de pie');
  }
  {
    const p = await abre({ app: 'nueva' }), s = await p.context().newCDPSession(p), toca = (type, x, y) => s.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    /* arrastra un dedo: n pasos de 4 px, los primeros 5 con esa inclinación hacia arriba */
    const dedo = async (x, y, grados, n, todo) => { await toca('touchStart', x, y); for (let i = 0; i < n; i++) { const a = (i < 5 || todo ? grados : 0) * Math.PI / 180; x -= 4 * Math.cos(a); y -= 4 * Math.sin(a); await toca('touchMove', x, y); await p.waitForTimeout(12); } const e = await p.est(); await p.waitForTimeout(140); await toca('touchEnd'); await p.quieta(); return e.x - 2; };
    const limpia = async () => { await p.evaluate(() => { M.elegir(2, { animar: false }); document.body.click(); }); await p.waitForTimeout(1100); await p.borra(); }, l = await p.caja('.sa-menu-pil'), ic = await p.caja(3), di = await p.caja('.sa-menu-dial');
    for (const [que, x, y, g] of [['la lupa', l.x, l.y, 0], ['un ícono de los lados', ic.x, ic.y, 0], ['el borde de la perilla', di.x + 62, di.y - 94, 0], ['la lupa, arrancando en diagonal', l.x, l.y, 62]]) {
      await limpia(); const giro = await dedo(x, y, g, 27), e = await p.est(); ok(giro > 1.3 && !e.A.length && cerca(e.x, Math.round(e.x), .001) && e.sel > 2, '13 · con el dedo desde ' + que + ' gira ' + giro.toFixed(2) + ' opciones, queda justo en una y no abre');
    }
    await limpia(); const arriba = await dedo(l.x, l.y, 88, 20, true); ok(Math.abs(arriba) < .01, '13 · con el dedo hacia arriba no gira (es de la Cámara: Moments, Decisión 064)'); await p.fin('con el dedo');
  }
  {
    const p = await abre({ W: 844, H: 390 }), l = await p.caja('.sa-menu-pil'); await p.gira(0, 40, -96); await p.waitForTimeout(140); await p.mouse.up(); await p.quieta(); await p.waitForTimeout(60); const e = await p.est();
    ok(l.x > 40 && l.x < 90 && e.A.length === 1 && e.A[0] === e.k && e.k !== 'Cámara', '5 · acostado va a la izquierda y al quedar quieta abre la elegida (' + e.A + ')'); await p.fin('iPhone acostado');
  }
  {
    const p = await abre({ app: 'vieja' }); await p.evaluate(() => M.sel().focus()); for (const t of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'End']) await p.keyboard.press(t); await p.quieta(); let e = await p.est(); const foco = await p.evaluate(() => document.activeElement.dataset.k);
    ok(e.k === 'Lectura' && foco === 'Lectura' && !e.A.length, '6 · las flechas, Inicio y Fin mueven la rueda sin abrir (' + e.k + ')'); await p.keyboard.press('Enter'); e = await p.est(); ok(e.A.join() === 'Lectura', '6 · Enter abre'); await p.keyboard.press('Home'); await p.keyboard.press('Escape'); ok(!(await p.est()).abierta, '11 · Escape la devuelve');
    ok(e.V.length && e.V.every((m) => m.accion === 'isla' && /^(aviso|vuelve)$/.test(m.golpe)), '7 · una app de antes recibe solo los golpes que ya conoce');
    const s = await p.evaluate(() => [...document.querySelectorAll('#m button')].map((x) => [x.getAttribute('role'), x.getAttribute('aria-label'), getComputedStyle(x).visibility, x.inert, x.tabIndex])); ok(s.length === 15 && s.every((x) => x[0] === 'tab' && x[1] && x[2] === 'visible' && !x[3]) && s.filter((x) => x[4] === 0).length === 1, '6 · un lector de pantalla encuentra las 15 opciones; el tabulador, una');
    await p.evaluate(() => { document.activeElement.blur(); M.botones()[9].focus(); }); await p.quieta(); await p.borra(); e = await p.est(); ok(e.k === 'Traducción' && !e.A.length, '6 · llegar a una opción escondida la trae a la lupa sin abrirla'); await p.evaluate(() => M.botones()[12].click()); e = await p.est(); ok(e.A.join() === 'Spacio' && e.k === 'Spacio', '6 · activarla desde el lector la abre');
    await p.fin('teclado');
  }
  {
    const p = await abre({ rm: true, sinVib: true }); await p.gira(-108, 12); await p.mouse.up(); const s0 = (await p.est()).sel; await p.quieta(); const e = await p.est(); ok(e.sel > 2 && e.sel === s0 && cerca(e.x, Math.round(e.x), .001) && !e.A.length, '8 · con «reducir movimiento» queda en su lugar al soltar, sin inercia; sin vibración no falla'); await p.fin('reducir movimiento');
  }
  /* los rótulos, donde los tiene el inicio: en 375 × 667, a unos 18 px de la lupa quieta; en 390 × 844, lejos */
  for (const [W, H, aire] of [[375, 667, 18], [375, 667, 4], [390, 844, 84]]) {
    const p = await abre({ W, H }), l0 = await p.caja('.sa-menu-pil');
    await p.evaluate((y) => { document.body.insertAdjacentHTML('beforeend', '<span class="rotulo" style="position:fixed;left:50%;transform:translateX(-50%);height:12px;width:82px;top:' + (y - 12) + 'px"></span><span class="rotulo" style="display:none">x</span>'); }, l0.y - l0.h / 2 - aire);
    const d0 = await p.caja('.sa-menu-dial'); await p.mouse.move(l0.x, l0.y); await p.mouse.down(); let junto = 1e3, l1; const r = await p.caja('.rotulo');
    for (let i = 0; i < 45; i++) { l1 = await p.caja('.sa-menu-pil'); junto = Math.min(junto, l1.y - l1.h / 2 - r.y - r.h / 2); await p.waitForTimeout(16); }
    const d1 = await p.caja('.sa-menu-dial'), que = W + ' × ' + H + ' con el texto a ' + aire + ' px: la lupa ' + Math.round(l0.w) + ' → ' + Math.round(l1.w) + ', lo más cerca a ' + junto.toFixed(1) + ' px';
    if (H > 800) ok(l1.w > 87, '12 · ' + que + ' (crece entera)'); else ok(aire < 8 ? Math.abs(l1.w - l0.w) < 1 : junto > 7 && l1.w > l0.w + 5, '12 · ' + que + ' (no lo tapa)');
    await p.mouse.up(); const e = await p.est(); ok(cerca(d0.w, d1.w, .6) && cerca(d0.y, d1.y, .6) && e.A.join() === 'Cámara', '12 · ' + W + ' × ' + H + ': la perilla no cambia y el toque abre'); await p.fin(W + ' × ' + H);
  }
  {
    const p = await abre({ W: 820, H: 1180 }); await p.evaluate(() => M.solo([M.botones()[5], M.botones()[6]], 52)); await p.quieta(); let e = await p.est(); ok(e.k === 'Health' && e.opciones === 2 && await p.evaluate(() => [...document.querySelectorAll('#m button')].filter((x) => +getComputedStyle(x).opacity > .01).length === 2), '9 · con Health y Body, solo esas dos, y las demás ni se ven'); await p.gira(160, 16); await p.waitForTimeout(140); await p.mouse.up(); await p.quieta(); e = await p.est(); ok(e.k === 'Health' && e.x === 0, '9 · con dos hay tope: vuelve a la primera'); const q = await p.caja(6); await p.touchscreen.tap(q.x, q.y); await p.quieta(); e = await p.est(); ok(e.k === 'Body' && e.A.join() === 'Body', '9 · se toca la otra y se abre');
    await p.evaluate(() => { M.solo(null, 0, M.botones()[2]); }); await p.quieta(); e = await p.est(); ok(e.k === 'Cámara' && e.opciones === 15 && await p.evaluate(() => ![...document.querySelectorAll('#m button')].some((x) => x.inert)), '9 · al volver están todas, con la que pide la página'); await p.evaluate(() => { M.botones()[2].hidden = true; M.medir(); }); e = await p.est(); ok(e.k !== 'Cámara' && e.opciones === 14, '9 · si la elegida se esconde, queda otra elegida (' + e.k + ')'); await p.fin('Health y Body');
  }
  await b.close(); console.log(fallo ? '' : 'Todo bien.'); process.exit(fallo);
})();
