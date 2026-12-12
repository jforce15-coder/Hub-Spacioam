/* El inicio acostado del teléfono (Juan, 11-dic-2026, con capturas del iPhone acostado: Alma tapaba «Pregúntale a Alma» e
   «Iniciar llamada» y los botones quedaban uno encima de otro. «La versión horizontal del teléfono debe ser una versión
   ADAPTADA del iPad horizontal… Alma más chica según la altura disponible, botones a un lado de Alma sin encimarse, nada
   tapado, áreas seguras de la isla y del borde»). Decisión 037 (docs/decisiones/037-giro-sin-cortes.md). Sin navegador:
   corre iniJunto(m) y lugares() de alma/inicio.html con las medidas de cada pantalla acostada (con y sin las áreas seguras
   del iPhone) y revisa que las cajas no se crucen: Alma, «Toca a Alma», Pregúntale e Iniciar llamada con sus nombres, el
   Silencio, Conferencia, el Compañero y el Modo calle, ni con la barra de arriba ni con el menú de la izquierda.
   En el iPad acostado (y la computadora) queda la de siempre: Alma arriba y lo suyo abajo (iniJunto → null).
   node .github/inicio-acostado.js [raíz]      node .github/inicio-acostado.js --prueba   (los casos que debe atrapar) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const PRUEBA = process.argv.includes('--prueba');
const R = process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const QUE = 'Decisión 037 (docs/decisiones/037-giro-sin-cortes.md)';

/* Las pantallas acostadas: ancho, alto y áreas seguras (izquierda/derecha por la isla, abajo por la rayita de inicio). */
const PANTALLAS = [
  { n: 'iPhone 16 Pro Max acostado (932 × 430)', W: 932, H: 430, l: 59, r: 59, b: 21, junto: true },
  { n: 'iPhone 16 Pro Max acostado en el navegador (932 × 430, sin áreas seguras)', W: 932, H: 430, l: 0, r: 0, b: 0, junto: true },
  { n: 'iPhone acostado (844 × 390)', W: 844, H: 390, l: 47, r: 47, b: 21, junto: true },
  { n: 'iPhone acostado en el navegador (844 × 390, sin áreas seguras)', W: 844, H: 390, l: 0, r: 0, b: 0, junto: true },
  { n: 'iPhone chico acostado (667 × 375)', W: 667, H: 375, l: 0, r: 0, b: 0, junto: true },
  { n: 'iPad acostado (1180 × 820)', W: 1180, H: 820, l: 0, r: 0, b: 20, k: 1.25, junto: false },
  { n: 'computadora (1440 × 900)', W: 1440, H: 900, l: 0, r: 0, b: 0, k: 1.25, junto: false }
];

function sacar(html) {
  const ij = /\n  var IJ = \{[^\n]*\};[^\n]*\n/.exec(html), fj = /\n  function iniJunto\(m\) \{[\s\S]*?\n  \}\n/.exec(html), lu = /\n  function lugares\(\) \{[\s\S]*?\n  \}\n/.exec(html);
  return { ij: ij && ij[0], fj: fj && fj[0], lu: lu && lu[0] };
}
const caja = (l, t, w, h, n) => ({ n, l, t, r: l + w, b: t + h });
const cruza = (a, b) => a.l < b.r - .5 && b.l < a.r - .5 && a.t < b.b - .5 && b.t < a.b - .5;

/* Las medidas de la página en esa pantalla (como iniJuntoMedir): el menú de 58 a la izquierda dentro del área segura,
   la barra de arriba de 52 y el menú hasta el borde de abajo. */
function medidas(P) {
  const k = P.k || 1, izq = Math.max(16, P.l), der = Math.max(16, P.r), arriba = caja(izq - 6, 8, P.W - izq - der + 12, 52 * k, 'barra de arriba');
  const col = caja(izq, arriba.b + 10, 58 * k, P.H - Math.max(18, P.b + 8) - arriba.b - 10, 'menú de la izquierda');
  return { m: { W: P.W, H: P.H, k, max: 270, L: col.r + 8, T: arriba.b, R: arriba.r, B: col.b, fila: 0 }, arriba, col, k };
}

function revisar(html) {
  const err = [], f = sacar(html);
  if (!f.ij || !f.fj) return ['falta var IJ = {…} y function iniJunto(m) en alma/inicio.html: el inicio acostado del teléfono pone a Alma y lo suyo sin encimarse (una sola cuenta). ' + QUE];
  if (!f.lu) return ['falta function lugares() en alma/inicio.html'];
  if (/innerWidth|innerHeight|userAgent|matchMedia|\bW\s*[<>]=?\s*\d|\bH\s*[<>]=?\s*\d/.test(f.fj)) err.push('iniJunto(m) decide por lo que cabe (la manera que deja a Alma más grande), nunca por el ancho, el alto ni el aparato (Decisión 030). ' + QUE);
  if (!/SANav\.casa\(function \(TI\) \{ var r = iniJuntoPon\(TI\); return r && r\.roca; \}\);/.test(html)) err.push('la casa de Alma acostada la pone sa-nav con SANav.casa(iniJuntoPon): la roca es una sola. ' + QUE);
  if (!/html\[data-ini-junto\]\[data-tb="b"\]:not\(\.tv-on\):not\(\.tvb-on\):not\(\.tbo-on\) #sa-nav-root \.san-ov-ui \{ top: var\(--ini-ui-y\); bottom: auto; left: var\(--ini-ui-x\); transform: none; width: var\(--ini-ui-w\); \}/.test(html))
    err.push('alma/inicio.html: con data-ini-junto, lo de Alma (.san-ov-ui) va donde dice iniJunto (--ini-ui-x, --ini-ui-y, --ini-ui-w). ' + QUE);
  const cx = { Math, isFinite }; vm.createContext(cx);
  try { vm.runInContext(f.ij + f.fj + '\nthis.iniJunto = iniJunto;', cx); } catch (e) { return err.concat(['iniJunto() no corre: ' + e.message]); }
  PANTALLAS.forEach((P) => {
    const M = medidas(P); let r; try { r = cx.iniJunto(M.m); } catch (e) { err.push(`${P.n}: iniJunto() no corre: ${e.message}`); return; }
    if (!P.junto) { if (r) err.push(`${P.n}: cabe como siempre (Alma arriba y lo suyo abajo, como en el iPad); iniJunto debe dar null. ${QUE}`); return; }
    if (!r) { err.push(`${P.n}: acostado no cabe Alma con lo suyo debajo (se tapaban); iniJunto debe ponerlos uno junto al otro. ${QUE}`); return; }
    const k = M.k, s = r.roca.s, A = caja(r.roca.x - s / 2, r.roca.y - s / 2, s, s, 'Alma');
    /* lo de Alma, como lo pone la página: la fila centrada en ui.x + ui.w / 2, a la altura ui.y + IJ.FILA */
    const c = r.ui.x + r.ui.w / 2, fy = r.ui.y + 58 * k;
    const chat = caja(c - 71, fy - 28, 56, 56, 'Pregúntale a Alma'), start = caja(c + 15, fy - 28, 56, 56, 'Iniciar llamada');
    const cajas = [A, chat, caja(c - 85, fy + 34, 84, 30, 'el nombre de Pregúntale'), start, caja(c + 3, fy + 34, 80, 14, 'el nombre de Iniciar llamada'), caja(c - 47, fy - 58, 94, 14, '«Toca a Alma»')];
    /* los botones chicos, con la misma cuenta de la página (lugares) */
    const rect = (q) => ({ left: q.l, top: q.t, right: q.r, bottom: q.b, width: q.r - q.l, height: q.b - q.t });
    const aj = caja(M.arriba.r - 6 - 40, 14, 40, 40, 'Ajustes'), el = { chat: rect(chat), start: rect(start), aj: rect(aj) };
    const ctx = { document: { querySelector: (q) => (q.includes('chat') ? { k: 'chat' } : q.includes('start') ? { k: 'start' } : null), querySelectorAll: () => ({ forEach() {} }) },
      innerWidth: P.W, innerHeight: P.H, Math, $: (id) => (id === 'b-ajustes' ? { k: 'aj' } : null), AlmaCaja: (e) => (!e ? null : el[e.k] || null) };
    vm.createContext(ctx); let L = null; try { vm.runInContext(f.lu + '\nthis.L = lugares();', ctx); L = ctx.L; } catch (e) { err.push('lugares() no corre: ' + e.message); return; }
    [['b-mudo', 'el Silencio'], ['b-conf', 'Conferencia'], ['comp-ind', 'el Compañero'], ['b-calle', 'el Modo calle']].forEach(([id, n]) => { const p = L && L.p && L.p[id]; if (p) cajas.push(caja(p[0], p[1], 40, 40, n)); });
    for (let i = 0; i < cajas.length; i++) {
      const a = cajas[i];
      [M.arriba, M.col].forEach((b) => { if (cruza(a, b)) err.push(`${P.n}: ${a.n} se cruza con ${b.n}. ${QUE}`); });
      if (a.l < Math.max(0, P.l) - .5 || a.r > P.W - P.r + .5 || a.b > P.H - P.b + .5) err.push(`${P.n}: ${a.n} se sale del área segura. ${QUE}`);
      for (let j = i + 1; j < cajas.length; j++) if (cruza(a, cajas[j])) err.push(`${P.n}: ${a.n} y ${cajas[j].n} se tapan (sus cajas se cruzan). ${QUE}`);
    }
  });
  return err;
}

if (PRUEBA) {
  const html = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8');
  ok(!revisar(html).length, 'prueba · el inicio de ahora pasa');
  const pegada = html.replace('var IJ = { G: 28, MEDIA: 171,', 'var IJ = { G: 0, MEDIA: 20,');
  ok(revisar(pegada).some((e) => /: Alma y .* se tapan/.test(e)), 'prueba · la fila pegada a Alma (sus botones chicos encima de ella) falla');
  const viejo = html.replace(/\n  function iniJunto\(m\) \{[\s\S]*?\n  \}\n/, '\n  function iniJunto(m) {\n    return null;\n  }\n');
  ok(revisar(viejo).some((e) => /no cabe Alma con lo suyo debajo/.test(e)), 'prueba · el teléfono acostado con lo de antes (todo abajo) falla');
  const porAncho = html.replace(/\n  function iniJunto\(m\) \{/, '\n  function iniJunto(m) {\n    if (innerWidth < 1000) {}');
  ok(revisar(porAncho).some((e) => /nunca por el ancho/.test(e)), 'prueba · decidir por el ancho falla');
  const espejo = html.replace('p["b-calle"] = [2 * cf - xc - 40, y0 - 56];', 'p["b-calle"] = [W - xc - 40, y0 - 56];');
  ok(revisar(espejo).some((e) => /Modo calle/.test(e)), 'prueba · el Modo calle en espejo de la pantalla (cae sobre Alma) falla');
  if (fallo) process.exit(1); console.log('Todo bien.'); process.exit(0);
}

const errores = revisar(fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8'));
errores.forEach((e) => ok(false, e));
if (!errores.length) console.log('✓ El inicio acostado: en ' + PANTALLAS.filter((p) => p.junto).length + ' pantallas de teléfono nada se tapa; en el iPad y la computadora, la de siempre.');
process.exit(fallo);
