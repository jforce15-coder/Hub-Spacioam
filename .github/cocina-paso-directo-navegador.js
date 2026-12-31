/* La receta abierta directo en un paso se ve (31-dic-2026): al retomarla o abrirla en un paso, la pantalla salía negra. Para
   centrar el número del paso se usa scrollIntoView, y como la receta todavía viene subiendo desde abajo, también corría la página
   de Cocina (.rc) toda una pantalla: overflow: hidden no deja correrla con el dedo, pero sí desde el código. Con overflow: clip
   no se puede correr de ninguna forma. En un navegador de verdad, en los tres tamaños:
     1. abrir directo cada paso, la portada o lo de antes (volver) deja la receta en su lugar, a la vista y tocable;
     2. el número del paso sigue centrado en su línea (320 px, donde no caben todos);
     3. cerrar la receta deja la biblioteca en su lugar.
   La corren los bots al unir (bots-prueba.yml) y a mano: node .github/cocina-paso-directo-navegador.js [webkit] */
const fs = require('fs'), path = require('path'), http = require('http');
const MOTOR = process.argv[2] === 'webkit' ? 'webkit' : 'chromium';
let pw; for (const m of ['playwright', path.join(__dirname, '..', 'pruebas', 'node_modules', 'playwright')]) { try { pw = pw || require(m); } catch (e) {} }
if (!pw) { console.log('::error::Falta playwright: npm i playwright; npx playwright install ' + MOTOR); process.exit(1); }
const RAIZ = path.join(__dirname, '..'), TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg' };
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
    const T = MOTOR + ' · ' + w + ' × ' + h + ' · ';
    ok(!mal.length, T + 'abrir directo en la portada o en un paso, y cerrar, deja todo a la vista' + (mal.length ? ': ' + mal.slice(0, 3).join(' · ') : ''));
    if (w === 320) ok(centrado, T + 'el número del paso sigue centrado en su línea');
    ok(!errores.length, T + 'sin errores' + (errores.length ? ': ' + errores[0] : ''));
    await ctx.close();
  }
  await b.close(); srv.close();
  if (fallo) process.exit(1);
  console.log('Paso directo OK (' + MOTOR + ')');
})().catch(e => { console.log('::error::' + e.message); process.exit(1); });
