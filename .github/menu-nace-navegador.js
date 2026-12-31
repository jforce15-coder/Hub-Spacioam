/* El menú que nace del «+» (Juan, 31-dic-2026; ds/movimiento.md, regla 3), en un navegador y con el SAComp.mas de verdad.
   En el iPhone (390 x 844) y el iPad (820 x 1180), con y sin «reducir movimiento», revisa que:
   · el menú sale del botón (al empezar solo se ve el tamaño del «+») y termina entero, sin recorte ni íconos sueltos;
   · se puede tocar una opción desde el primer momento y su acción corre una sola vez;
   · al cerrar, el toque queda libre en el acto y a los 600 ms no queda nada del menú en la página;
   · las plantillas que llegan tarde no lo vuelven a pintar; sin SAMov, sale y se va como siempre.
   A mano: NODE_PATH=<playwright> node .github/menu-nace-navegador.js [--capturas <carpeta>] */
const path = require('path'), { chromium } = require('playwright');
const R = path.join(__dirname, '..'), i = process.argv.indexOf('--capturas'), FOTOS = i > 0 ? process.argv[i + 1] : '';
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const HTML = '<!doctype html><meta name="viewport" content="width=device-width"><body style="margin:0;background:#FAFAFA;font-family:Montserrat,sans-serif"><div style="position:fixed;left:14px;right:14px;bottom:24px;height:48px;border-radius:24px;background:#F5F1EE;display:flex;align-items:center;gap:8px"><button id="mas" aria-label="Más" style="width:44px;height:44px;border:0;border-radius:50%;background:none;color:#3E3F3F;display:grid;place-items:center"></button><span style="color:#6F6867;font-size:14px">Escríbele a Alma</span></div>';
(async () => {
  const b = await chromium.launch();
  for (const [W, H] of [[390, 844], [820, 1180]]) for (const caso of ['normal', 'quieto', 'sin SAMov']) {
    const T = W + ' × ' + H + ' · ' + caso, c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, reducedMotion: caso === 'quieto' ? 'reduce' : 'no-preference' }), p = await c.newPage(), errores = [];
    p.on('pageerror', (e) => errores.push(e.message)); await p.setContent(HTML);
    for (const f of ['ds/tokens/motion.css', 'ds/movimiento.css']) await p.addStyleTag({ path: path.join(R, f) });
    await p.evaluate(() => { window._n = 0; window.ALMA = { plantillas: () => new Promise((r) => { window._llega = () => r({ ok: true, plantillas: [{ id: 1, nombre: 'Bienvenida', texto: 'Hola, ya está listo tu apartamento.' }] }); }) }; });
    if (caso !== 'sin SAMov') await p.addScriptTag({ path: path.join(R, 'ds/movimiento.js') });
    await p.addScriptTag({ path: path.join(R, 'js/sa-compositor.js') });
    const abrir = () => p.evaluate(() => { const m = document.getElementById('mas'); if (!m.innerHTML) m.innerHTML = SAComp.SVG ? SAComp.SVG.mas : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg>'; window._m = SAComp.mas({ ancla: m, texto: () => 'Nos vemos', extras: [{ txt: 'Foto', fn: () => window._n++ }, { txt: 'Archivo', fn: () => {} }] }); });
    const a = async (t) => p.evaluate((t) => document.getAnimations().forEach((x) => { x.pause(); x.currentTime = t; }), t), sigue = () => p.evaluate(() => document.getAnimations().forEach((x) => x.play()));
    const foto = async (n) => { if (FOTOS && caso === 'normal') await p.screenshot({ path: path.join(FOTOS, 'nace-' + W + '-' + n + '.png'), clip: { x: 0, y: H - 420, width: Math.min(W, 420), height: 420 } }); };
    await abrir(); await a(0);
    const ini = await p.evaluate(() => getComputedStyle(document.querySelector('.sac-mas')).clipPath);
    if (caso === 'normal') {
      const h = await p.evaluate(() => { const m = document.querySelector('.sac-mas').getBoundingClientRect(), b = document.getElementById('mas').getBoundingClientRect(); return { m: [m.width, m.height, m.left, m.top], b: [b.left, b.top, b.width, b.height] }; });
      const n = ini.replace(/ round.*/, '').match(/[\d.]+/g).map(Number), [t, r, ab, l] = [n[0], n[1] ?? n[0], n[2] ?? n[0], n[3] ?? n[1] ?? n[0]];
      ok(Math.abs(h.m[0] - l - r - h.b[2]) < 1.5 && Math.abs(h.m[1] - t - ab - h.b[3]) < 1.5 && Math.abs(h.m[2] + l - h.b[0]) < 1.5 && Math.abs(h.m[3] + t - h.b[1]) < 1.5, T + ' · empieza justo en el «+», de su tamaño');
      for (const t2 of [0, 60, 120, 200, 319]) { await a(t2); await foto('abre-' + String(t2).padStart(3, '0')); }
    } else ok(ini === 'none', T + ' · sale entero, sin recorte');
    await sigue(); await p.waitForTimeout(750); await foto('abre-listo');
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.sac-mas')).clipPath === 'none' && !document.querySelector('.sac-mas').getAnimations().length && document.body.lastElementChild.className === 'sac-mas'), T + ' · queda entero, sin nada suelto');
    await p.evaluate(() => { document.querySelector('.sac-mas-velo').click(); window._m.cerrar(); });
    const libre = await p.evaluate(() => { const r = document.getElementById('mas').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e.closest('#mas'); });
    ok(libre, T + ' · al cerrar, el «+» se puede tocar en el acto');
    if (caso === 'normal') for (const t2 of [0, 60, 120, 239]) { await a(t2); await foto('cierra-' + String(t2).padStart(3, '0')); }
    await p.evaluate(() => window._llega()); await sigue(); await p.waitForTimeout(600);
    ok(await p.evaluate(() => !document.querySelector('.sac-mas, .sac-mas-velo')), T + ' · no queda nada del menú, aunque las plantillas llegaron tarde');
    await abrir(); await p.evaluate(() => { const x = document.querySelector('.sac-mas .it'); x.click(); x.click(); });
    ok(await p.evaluate(() => window._n) === 1 && !errores.length, T + ' · tocar una opción apenas abre la corre una sola vez' + (errores.length ? ' · ' + errores.join(' | ') : ''));
    await c.close();
  }
  await b.close(); console.log(fallo ? '\nHay algo por corregir.' : '\nOK: el menú nace del «+» y vuelve a él.'); process.exit(fallo);
})();
