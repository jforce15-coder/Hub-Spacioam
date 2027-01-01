/* La receta abierta directo en un paso se ve (31-dic-2026): al retomarla o abrirla en un paso, la pantalla salía negra. Para
   centrar el número del paso se usa scrollIntoView, y como la receta todavía viene subiendo desde abajo, también corría la página
   de Cocina (.rc) toda una pantalla: overflow: hidden no deja correrla con el dedo, pero sí desde el código. Con overflow: clip
   no se puede correr de ninguna forma. En un navegador de verdad, en los tres tamaños:
     1. abrir directo cada paso, la portada o lo de antes (volver) deja la receta en su lugar, a la vista y tocable;
     2. el número del paso sigue centrado en su línea (320 px, donde no caben todos);
     3. cerrar la receta deja la biblioteca en su lugar;
     4. lo mismo con otra forma recordada (Decisión 265 (docs/decisiones/265-formas-de-hacer-una-receta.md)): el paso de esa forma, y tocar una tarjeta o «Me falta algo» cambia pasos y utensilios.
   La corren los bots al unir (bots-prueba.yml) y a mano: node .github/cocina-paso-directo-navegador.js [webkit] */
const fs = require('fs'), path = require('path'), http = require('http');
const MOTOR = process.argv[2] === 'webkit' ? 'webkit' : 'chromium';
let pw; for (const m of ['playwright', path.join(__dirname, '..', 'pruebas', 'node_modules', 'playwright')]) { try { pw = pw || require(m); } catch (e) {} }
if (!pw) { console.log('::error::Falta playwright: npm i playwright; npx playwright install ' + MOTOR); process.exit(1); }
const RAIZ = path.join(__dirname, '..'), TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + ' (.rc y .rc-doc de alma/cocina.html van con overflow: clip)'); fallo = 1; } };
const srv = http.createServer((q, r) => {
  const f = path.join(RAIZ, path.normalize(decodeURIComponent(q.url.split('?')[0])));
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TIPO[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
/* Lo que se ve: dónde quedó la receta (o la biblioteca), cuánto se corrió la página y qué hay debajo del dedo en el centro. */
const mira = p => p.evaluate(() => {
  const rc = document.querySelector('.rc'), abierta = rc.classList.contains('doc-on'), capa = rc.querySelector(abierta ? '.rc-doc' : '.rc-bib');
  const c = capa.getBoundingClientRect(), n = capa.querySelector('.nodo.on'), r = n && n.getBoundingClientRect(), x = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  return { arriba: Math.round(c.top), corrida: rc.scrollTop + rc.scrollLeft + capa.scrollTop + scrollY, tocable: !!x && (abierta ? capa.contains(x) : rc.contains(x) && !rc.querySelector('.rc-doc').contains(x)),   // cerrada: la biblioteca o el Libro, que va encima
     nodo: r ? Math.round(r.left + r.width / 2 - innerWidth / 2) : null, nodoVe: !r || (r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight), ancho: innerWidth };
});
/* Hasta que la receta termina de subir o de bajar (la máquina de los bots puede ir lenta), con tope de 8 s: si no llega, falla. */
const quieta = p => p.waitForFunction(() => {
  const rc = document.querySelector('.rc'), t = rc.querySelector('.rc-doc').getBoundingClientRect().top + rc.scrollTop;
  return Math.abs(t - (rc.classList.contains('doc-on') ? 0 : innerHeight)) < 1;
}, null, { timeout: 8000 }).catch(() => {}).then(() => p.waitForTimeout(150));
/* 6. Los nombres bajo los números nunca se enciman ni se salen: si no caben todos, solo el del paso de ahora, también con uno largo.
   Los demás conservan el suyo para VoiceOver (aria-label). */
async function nombres(b, base) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }), p = await ctx.newPage(), mal = [];
  await ctx.route(u => !u.href.startsWith(base), r => r.abort());
  await p.goto(base + '/alma/cocina.html#recetario', { waitUntil: 'load' });
  await p.waitForFunction(() => window.Recetario && document.querySelector('.rc .rc-bib').children.length);
  await p.evaluate(() => Recetario.ir(1)); await quieta(p);
  for (const largo of ['', 'Precalentar la plancha']) for (const [w, h] of [[390, 844], [320, 568], [844, 390], [820, 1180], [1180, 820]]) {
    await p.setViewportSize({ width: w, height: h });
    for (const k of [1, 3, 4, 5, 8]) mal.push(...await p.evaluate(([k, largo]) => {
      const c = Recetario.PASOS[k].c; if (largo) Recetario.PASOS[k].c = largo; Recetario.ir(k); Recetario.PASOS[k].c = c;
      const R = [...document.querySelectorAll('.rc-doc .nodo')].map(e => { const n = e.querySelector('.nom').getBoundingClientRect(); return { l: n.left, r: n.right, w: n.width, on: e.classList.contains('on'), a: e.getAttribute('aria-label') }; }), V = R.filter(x => x.w), q = innerWidth + ' px, paso ' + k + (largo ? ' largo' : '') + ': ', o = [];
      V.forEach((x, i) => { if (V[i + 1] && x.r > V[i + 1].l) o.push(q + 'se enciman'); if (x.l < 0 || x.r > innerWidth) o.push(q + 'se sale'); });
      if (!V.some(x => x.on)) o.push(q + 'falta el nombre de ahora'); if (R.some(x => !/Escena \d+: \S/.test(x.a || ''))) o.push(q + 'falta un aria-label');
      return o;
    }, [k, largo]));
  }
  ok(!mal.length, MOTOR + ' · los nombres de los pasos no se enciman ni se salen' + (mal.length ? ': ' + mal.slice(0, 5).join(' · ') : ''));
  await ctx.close();
}
/* 5. Alma chica no cae sobre el título de la receta ni sobre «Escena N de 8» y el título del paso (data-sa-libre, Decisión 140
   (docs/decisiones/140-la-roca-no-tapa-los-botones-de-una-hoja.md)), y la oferta de Jam no tapa el título ni a Alma, tampoco al girar. */
const encima = p => p.evaluate(() => {
  const k = SANav.tapada().roca, c = document.querySelector('.cjam-panel'), b = c && c.getBoundingClientRect(), mal = [];
  document.querySelectorAll('.rc-doc h2, .rc-doc h3, .rc-doc .sub .cap, .rc-doc .txt .cap').forEach(e => {
    if (e.checkVisibility && !e.checkVisibility()) return;
    const g = document.createRange(); g.selectNodeContents(e);
    for (const r of g.getClientRects()) {
      if (k && Math.hypot(Math.max(r.left, Math.min(k.x, r.right)) - k.x, Math.max(r.top, Math.min(k.y, r.bottom)) - k.y) < k.d / 2) mal.push('Alma sobre «' + e.textContent.trim().slice(0, 24) + '»');
      if (b && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top) mal.push('la oferta sobre «' + e.textContent.trim().slice(0, 24) + '»');
    }
  });
  if (b && k && Math.hypot(Math.max(b.left, Math.min(k.x, b.right)) - k.x, Math.max(b.top, Math.min(k.y, b.bottom)) - k.y) < k.d / 2) mal.push('Alma sobre la oferta');
  if (b && (b.left < 0 || b.right > innerWidth || b.bottom > innerHeight)) mal.push('la oferta se sale');
  return [...new Set(mal)];
});
async function alma(ctx, base, T) {
  const p = await ctx.newPage(), v = p.viewportSize(), mal = [], anota = async q => { await p.waitForTimeout(3200); for (const m of await encima(p)) mal.push(q + ': ' + m); };
  await p.goto(base + '/alma/cocina.html#recetario', { waitUntil: 'load' });
  await p.waitForFunction(() => window.Recetario && window.SANav && SANav.tapada().roca);
  for (const k of ['portada', 1, 2, 5]) { await p.evaluate(k => window.Recetario.ir(k), k); await quieta(p); if (v.width > 320) await anota('en ' + k); }
  if (v.width > 320) {
    await p.evaluate(() => window.Recetario.ir('portada')); await quieta(p);
    for (const [q, t] of [['al girar', { width: v.height, height: v.width }], ['de vuelta', v]]) { await p.setViewportSize(t); await anota(q); }
    ok(!mal.length, T + 'Alma chica y la oferta de Jam no tapan el título, tampoco al girar' + (mal.length ? ': ' + mal.slice(0, 4).join(' · ') : ''));
  }
  await p.close();
}
(async () => {
  await new Promise(s => srv.listen(0, '127.0.0.1', s));
  const base = 'http://127.0.0.1:' + srv.address().port, b = await pw[MOTOR].launch();
  for (const [w, h] of [[390, 844], [1180, 820], [320, 568]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true });
    await ctx.route(u => !u.href.startsWith(base), r => r.abort());
    const mal = [], errores = [], mide = async (que) => { const m = await mira(p); if (m.arriba || m.corrida || !m.tocable || !m.nodoVe) mal.push(que + ' ' + JSON.stringify(m)); return m; };
    let p, centrado = true;
    for (const k of ['portada', 1, 4, 6, 8]) {
      p = await ctx.newPage(); p.on('pageerror', e => errores.push(e.message));
      await p.goto(base + '/alma/cocina.html#recetario', { waitUntil: 'load' });
      await p.waitForFunction(() => window.Recetario && document.querySelector('.rc .rc-bib').children.length);
      await p.evaluate(k => window.Recetario.ir(k), k); await quieta(p);
      const m = await mide('abrir en ' + k);
      if (k === 4 && w === 320 && Math.abs(m.nodo) > 60) centrado = false;
      await p.evaluate(() => window.Recetario.ir('biblioteca')); await quieta(p); await mide('cerrar desde ' + k);
      await p.close();
    }
    /* Otra forma, recordada en el aparato */
    p = await ctx.newPage(); p.on('pageerror', e => errores.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('cocina_formas', '{"hamburguesa-sous-vide":"freidora"}'); localStorage.setItem('cocina_sin', '["termometro"]'); });
    await p.goto(base + '/alma/cocina.html#recetario', { waitUntil: 'load' });
    await p.waitForFunction(() => window.Recetario && document.querySelector('.rc .rc-bib').children.length);
    const F = []; for (const k of [3, 4, 8]) { await p.evaluate(k => window.Recetario.ir(k), k); await quieta(p); await mide('en freidora, abrir en ' + k); F.push(await p.evaluate(() => document.querySelector('.rc-doc .sub').textContent)); }
    await p.evaluate(() => document.querySelector('.rc-doc [data-fm="abrir"]').click()); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('.fm-hoja [data-fm="forma"][data-v="sarten"]').click()); await p.waitForTimeout(200);
    const cambio = await p.evaluate(() => ({ t: document.querySelector('.rc-doc h3').textContent, hoja: !!document.querySelector('.fm-velo'), tapado: document.querySelector('.rc-doc').hasAttribute('inert'), g: localStorage.getItem('cocina_formas') }));
    const dibuja = await p.evaluate(() => { window.CocinaMia.receta('tostadas-francesas'); const a = document.querySelector('.fi-pasos').textContent; document.querySelector('.cm [data-fm="forma"][data-v="horno"]').click(); const b = document.querySelector('.fi-pasos').textContent; return a !== b && /190 °C/.test(b) && document.activeElement.getAttribute('data-v') === 'horno'; });
    await p.close();
    ok(/A la freidora/.test(F[0]) && /Te falta el termómetro/.test(F[1]) && /Sirve/.test(F[2]), MOTOR + ' · ' + w + ' × ' + h + ' · con la freidora recordada, abrir directo un paso da el suyo y dice qué falta');
    ok(/Calienta la sartén|Sirve/.test(cambio.t) && !cambio.hoja && !cambio.tapado && /sarten/.test(cambio.g) && dibuja, MOTOR + ' · ' + w + ' × ' + h + ' · tocar otra forma cambia los pasos en el Recetario y en la Ficha ' + JSON.stringify(cambio));
    const T = MOTOR + ' · ' + w + ' × ' + h + ' · ';
    await alma(ctx, base, T);
    ok(!mal.length, T + 'abrir directo en la portada o en un paso, y cerrar, deja todo a la vista' + (mal.length ? ': ' + mal.slice(0, 3).join(' · ') : ''));
    if (w === 320) ok(centrado, T + 'el número del paso sigue centrado en su línea');
    ok(!errores.length, T + 'sin errores' + (errores.length ? ': ' + errores[0] : ''));
    await ctx.close();
  }
  await nombres(b, base);
  await b.close(); srv.close();
  if (fallo) process.exit(1);
  console.log('Paso directo OK (' + MOTOR + ')');
})().catch(e => { console.log('::error::' + e.message); process.exit(1); });
