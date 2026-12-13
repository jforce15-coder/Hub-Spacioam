/* Loops del tema (Juan, 10-dic-2026, banco «Loops del tema»: «Me gustaría que usáramos A durante el día y a partir de las
   7:00 p.m. debería usarse C, geometría»). Sin navegador:
   1. La hora: loopEstilo (js/alma-loops.js) es la ÚNICA que decide el estilo: A · Papel de las 6:00 a las 18:59 y
      C · Geometría desde las 19:00 hasta las 5:59 (hora del aparato). Nadie más lee la hora para elegirlo.
   2. Un loop por cada tema del GIF (GIF_TEMAS_ en apps-script/gif.js; salvo los de otra página, como la cocina) y para todo
      tema que da la tarjeta (temaGif).
   3. Sin salto: en p = 1 cada tema dibuja lo mismo que en p = 0; la fase quieta (reducir movimiento) existe y está en 0…1.
   4. Liviano: un solo bucle de animación (requestAnimationFrame solo en arrancar y en el propio cuadro), sin setInterval;
      el papel pinta solo cuando cambia su cuadro (12 por segundo); el lienzo a lo más 2×; reducir movimiento = quieto.
   5. La ventana de arriba de la roca (js/alma-bento.js) pinta el loop y ya no pide GIFs de película; la página carga
      js/alma-loops.js antes que js/alma-bento.js.
   node .github/loops-tema.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=js/alma-loops.js::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const LOOPS = leer('js/alma-loops.js'), BENTO = leer('js/alma-bento.js'), INI = leer('alma/inicio.html'), GIF = leer('apps-script/gif.js');

const win = { matchMedia: () => ({ matches: false, addEventListener() {} }), devicePixelRatio: 3 };
const ctx = { window: win, document: { hidden: false, addEventListener() {}, createElement: () => ({ getContext: () => null }) }, requestAnimationFrame: () => 1, Math, JSON, Object, Array, Date };
vm.createContext(ctx); vm.runInContext(LOOPS, ctx);
const L = win.AlmaLoops;
ok(!!L && typeof L.loopEstilo === 'function', 'js/alma-loops.js define AlmaLoops.loopEstilo');

/* 1 · la hora */
if (L) {
  const mal = [];
  for (let h = 0; h < 24; h++) { const e = L.loopEstilo(h), quiere = h >= 19 || h < 6 ? 'C' : 'A'; if (e !== quiere) mal.push(h + ':00 → ' + e); }
  ok(!mal.length, '1 · A de 6:00 a 18:59 y C de 19:00 a 5:59' + (mal.length ? ' (mal: ' + mal.join(', ') + ')' : ''));
  ok(L.loopEstilo(18.99) === 'A' && L.loopEstilo(19) === 'C' && L.loopEstilo(5.99) === 'C' && L.loopEstilo(6) === 'A', '1 · los bordes: 18:59 → A, 19:00 → C, 5:59 → C, 6:00 → A');
  const d = (h) => { const x = new Date(2026, 11, 11, h, 30); return L.estilo(x); };
  ok(d(10) === 'A' && d(19) === 'C' && d(2) === 'C', '1 · estilo(fecha) usa la hora del aparato (10:30 → A, 19:30 → C, 2:30 → C)');
}
const horas = (LOOPS.match(/getHours\(\)/g) || []).length;
ok(horas === 1 && /function estilo\(fecha\) \{ return loopEstilo\(\(fecha \|\| new Date\(\)\)\.getHours\(\)\); \}/.test(LOOPS), '1 · una sola lectura de la hora, la de estilo() que pasa por loopEstilo');
ok((LOOPS.match(/function loopEstilo\(/g) || []).length === 1 && !/getHours|loopEstilo|"[AC]" *:/.test(BENTO), '1 · loopEstilo es la única que elige el estilo (la ventana no decide por su cuenta)');

/* 2 · un loop por tema */
/* Un tema con su propia página (pagina: «cocina», el GIF de la cocina, js/alma-cocina-gif.js) no sale en la ventana del
   inicio: no lleva loop. */
const GIF_DEF = vm.runInNewContext(GIF.slice(GIF.indexOf('var GIF_TEMAS_ = '), GIF.indexOf('};', GIF.indexOf('var GIF_TEMAS_ = ')) + 2) + '; GIF_TEMAS_');
const gifTemas = Object.keys(GIF_DEF).filter((k) => !GIF_DEF[k].pagina);
if (L) {
  const t = L.temas(), faltan = gifTemas.filter((k) => t.indexOf(k) < 0);
  ok(gifTemas.length >= 12 && !faltan.length, '2 · cada tema del GIF tiene su loop (' + t.length + ')' + (faltan.length ? '; faltan ' + faltan.join(', ') : ''));
  const sale = (BENTO.slice(BENTO.indexOf('function temaGif('), BENTO.indexOf('function piezaImagenMarca')).match(/return "(\w+)"/g) || []).map((x) => x.slice(8, -1));
  ok(sale.length >= 10 && sale.every((k) => t.indexOf(k) >= 0), '2 · todo tema que sale de la tarjeta (temaGif) tiene su loop: ' + sale.join(', '));
}

/* 3 · sin salto */
if (L) {
  /* lo que se ve: fuera del lienzo de 300 × 200 (la maleta que todavía no entra o ya salió) no cuenta */
  const vis = (l) => l.filter((f) => !(f.p.every((q) => q[0] < 0) || f.p.every((q) => q[0] > 300) || f.p.every((q) => q[1] < 0) || f.p.every((q) => q[1] > 200)));
  const igual = (a, b) => (a = vis(a), b = vis(b), true) && a.length === b.length && a.every((f, i) => f.c === b[i].c && f.p.length === b[i].p.length && f.p.every((q, j) => Math.abs(q[0] - b[i].p[j][0]) < .05 && Math.abs(q[1] - b[i].p[j][1]) < .05));
  L.temas().forEach((k) => {
    ok(igual(L.figuras(k, 0), L.figuras(k, 1)), '3 · ' + k + ': en p = 1 se ve lo mismo que en p = 0 (sin salto al volver)');
    const q = L.quieto(k); ok(q > 0 && q < 1 && L.figuras(k, q).length > 0, '3 · ' + k + ': tiene su cuadro quieto (' + q + ')');
  });
}

/* 4 · liviano */
const raf = (LOOPS.match(/requestAnimationFrame\(/g) || []).length;
ok(raf === 2 && /function arrancar\(\) \{ if \(!RAF && VIVOS\.length\) RAF = requestAnimationFrame\(cuadro\); \}/.test(LOOPS) && /if \(sigue\) RAF = requestAnimationFrame\(cuadro\)/.test(LOOPS) && !/setInterval|setTimeout/.test(LOOPS),
  '4 · un solo bucle para todos los loops (arrancar y el propio cuadro), sin relojes sueltos');
ok(/if \(!VIVOS\.length \|\| document\.hidden\) return;/.test(LOOPS), '4 · el bucle se apaga solo sin loops a la vista o con la página escondida');
ok(/E\.fps < 60 \? Math\.round\(p \* T \* E\.fps\)/.test(LOOPS) && /v\.ult !== firma/.test(LOOPS) && /A: \{ nombre: "Papel recortado", fps: 12/.test(LOOPS), '4 · el papel pinta solo cuando cambia su cuadro (12 por segundo)');
ok(/Math\.min\(2, W\.devicePixelRatio \|\| 1\)/.test(LOOPS), '4 · el lienzo a lo más 2× (memoria del iPhone)');
ok(/var p = RM \? \(TEMAS\[v\.tema\] \|\| TEMAS\.reposo\)\.quieto/.test(LOOPS) && /if \(!RM\) sigue = true;/.test(LOOPS), '4 · reducir movimiento: un cuadro quieto y el bucle no sigue');
ok(!/https?:\/\/|<img|new Image/.test(LOOPS), '4 · sin imágenes ni nada de fuera');

/* 5 · la ventana y la página */
ok(/el\("canvas", "gv-loop"\)/.test(BENTO) && /L\.poner\(V\.lienzo, V\.tema\)/.test(BENTO) && /else L\.quitar\(V\.lienzo\)/.test(BENTO) && !/gifTemas|giphy/i.test(BENTO), '5 · la ventana pinta el loop del tema (y lo quita al irse); ya no pide GIFs de película');
const iL = INI.indexOf('js/alma-loops.js?v='), iB = INI.indexOf('js/alma-bento.js?v=');
ok(iL > 0 && iB > iL, '5 · alma/inicio.html carga js/alma-loops.js antes que js/alma-bento.js');
ok(/\.gv-marco > canvas \{ position: absolute; inset: 0; width: 100%; height: 100%;/.test(INI), '5 · el lienzo llena el marco de la ventana');
process.exit(fallo);
