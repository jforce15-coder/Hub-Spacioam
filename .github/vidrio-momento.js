/* El Vidrio del momento (Juan, 11-dic-2026: «B y C como el modo de la noche y el modo del día. Y luego el A para menús de
   navegación en sistemas más básicos, como un Kindle, o cuando estemos en modo ahorro de energía»; y «en el menú de
   navegación del iPad no veo nada de lo que cambiamos»). Decisión 033 (docs/decisiones/033-vidrio-del-momento.md)
   Sin navegador, en segundos:
   1. js/sa-nav.js tiene UNA función, vidrioMomento(), que decide «dia», «noche» o «basico» y la pone en html[data-vidrio];
      no mira el ancho ni el alto de la pantalla (Decisión 030). Se prueba corriéndola: de día «dia», de noche «noche»,
      con el Kindle o el ahorro «basico».
   2. Los tokens --vid-* tienen sus tres momentos (:root, [data-vidrio=noche], [data-vidrio=basico]) y ninguna regla con
      data-vidrio vive dentro de un @media por tamaño.
   3. El inicio (alma/inicio.html, .tb-barra) y el menú del Tablero (js/alma-tablero.js, .tbo-tira) son la misma píldora de
      SAMenu con vidrio: true (el vidrio del momento, .sa-menu-vidrio); el riel del Tablero (.tbo-rail, y .tbo-tel .tbo-rail)
      solo acomoda la roca y el menú: no pinta fondo, filtro ni sombra (Decisión 047). El estilo del Tablero (estiloAhora)
      sale de SAVidrio.momento.
   4. Nadie más decide día o noche del menú por su cuenta (otra lectura de AlmaFondo.puesta en el Tablero).
   node .github/vidrio-momento.js [raíz]      node .github/vidrio-momento.js --prueba   (los casos que debe atrapar) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const PRUEBA = process.argv.includes('--prueba');
const R = process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const QUE = 'Decisión 033 (docs/decisiones/033-vidrio-del-momento.md): el vidrio del menú sale de vidrioMomento() en js/sa-nav.js (html[data-vidrio]), nunca del ancho';

/* El bloque del Vidrio del momento en sa-nav: desde su comentario hasta el cierre de su IIFE */
function bloque(nav) {
  const i = nav.indexOf('function vidrioMomento('); if (i < 0) return '';
  const a = nav.lastIndexOf('(function (w, d) {', i), b = nav.indexOf('})(window, document);', i);
  return a < 0 || b < 0 ? '' : nav.slice(a, b + 21);
}
/* Corre el bloque con un aparato de mentira y devuelve qué momento pone */
function correr(blq, o) {
  let attrs = {};
  const h = { getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute: (k, v) => { attrs[k] = String(v); } };
  if (o.ahorro) attrs['data-ahorro'] = '1';
  const d = { documentElement: h, head: { appendChild() {} }, getElementById: () => null, createElement: () => ({}), addEventListener() {}, dispatchEvent() {}, visibilityState: 'visible' };
  const ahora = o.hora;
  class F extends Date { constructor(...a) { if (a.length) super(...a); else super(ahora); } static now() { return ahora; } }
  const w = { navigator: { userAgent: o.ua || 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' }, location: { search: o.q || '' }, AlmaFondo: o.fondo,
    innerWidth: o.ancho || 390, innerHeight: 844, matchMedia: () => ({ matches: false }) };
  const cx = { window: w, document: d, Date: F, setTimeout() {}, setInterval() {}, CustomEvent: function () {}, MutationObserver: undefined };
  vm.createContext(cx); vm.runInContext(blq, cx);
  return { pone: attrs['data-vidrio'], momento: w.SAVidrio && w.SAVidrio.momento() };
}
function revisarFuncion(nav) {
  const err = [], blq = bloque(nav);
  if (!blq) return ['falta vidrioMomento() en js/sa-nav.js (una sola función para el vidrio del menú). ' + QUE];
  const fn = (/function vidrioMomento\([\s\S]*?\n  \}/.exec(blq) || [''])[0] + ((/function noche\([\s\S]*?\n  \}/.exec(blq) || [''])[0]);
  if (/innerWidth|innerHeight|clientWidth|clientHeight|screen\.|min-width|max-width|orientation/.test(fn)) err.push('vidrioMomento() no puede mirar el ancho ni el alto de la pantalla. ' + QUE);
  if (!/setAttribute\("data-vidrio"/.test(blq)) err.push('vidrioMomento() debe quedar en html[data-vidrio] (setAttribute("data-vidrio", …)). ' + QUE);
  const fondo = { puesta: (f) => new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth(), f.getUTCDate(), 16, 30)), amanecer: (f) => new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth(), f.getUTCDate(), 7, 40)) };
  const dia = Date.UTC(2026, 11, 11, 12, 0), noche = Date.UTC(2026, 11, 11, 21, 0);
  const casos = [
    [{ hora: dia, fondo }, 'dia', 'de día, la Gota (C)'],
    [{ hora: noche, fondo }, 'noche', 'de noche, el vidrio oscuro (B)'],
    [{ hora: dia, fondo, ancho: 1366 }, 'dia', 'en el iPad, lo mismo que en el teléfono'],
    [{ hora: noche, fondo, ua: 'Mozilla/5.0 (X11; U; Linux armv7l like Android; en-us) AppleWebKit/531.2+ (KHTML, like Gecko) Version/5.0 Safari/533.2+ Kindle/3.0+' }, 'basico', 'en el Kindle, el vidrio claro simple (A)'],
    [{ hora: dia, fondo, ahorro: true }, 'basico', 'con ahorro de energía (data-ahorro), el vidrio claro simple (A)'],
    [{ hora: dia, fondo, q: '?vidrio=noche' }, 'noche', '?vidrio=noche lo fija para probarlo']
  ];
  for (const [o, esp, n] of casos) {
    let r; try { r = correr(blq, o); } catch (e) { r = { pone: 'error: ' + e.message }; }
    if (r.pone !== esp || r.momento !== esp) err.push('vidrioMomento(): ' + n + ' debe ser «' + esp + '» (salió «' + r.pone + '» / «' + r.momento + '»)');
  }
  return err;
}
function revisarTokens(nav) {
  const err = [];
  for (const sel of [':root{--vid-barra:', ':root[data-vidrio=noche]{--vid-barra:', ':root[data-vidrio=basico]{--vid-barra:']) if (!nav.includes(sel)) err.push('faltan los tokens del vidrio «' + sel + '…» en js/sa-nav.js (los tres momentos)');
  return err;
}
/* ninguna regla con data-vidrio o --vid- dentro de un @media por tamaño */
function revisarMedia(archivo, t) {
  const err = [], re = /@media\s*([^{;"]*)\{/g; let m;
  while ((m = re.exec(t))) {
    if (!/\b(?:min-|max-)?(?:width|height|aspect-ratio|orientation)\b/.test(m[1])) continue;
    let n = 0, k = m.index + m[0].length - 1; for (; k < t.length; k++) { if (t[k] === '{') n++; else if (t[k] === '}' && --n === 0) break; }
    const cuerpo = t.slice(m.index, k);
    if (/data-vidrio|--vid-/.test(cuerpo)) err.push(archivo + ':' + t.slice(0, m.index).split('\n').length + ': el vidrio cambia dentro de «@media ' + m[1].trim() + '». ' + QUE);
  }
  return err;
}
function regla(t, sel) { const i = t.indexOf(sel); if (i < 0) return ''; return t.slice(i, t.indexOf('}', i)); }
function revisarUsos(ini, tab) {
  const err = [];
  /* el menú del inicio es el menú único (SAMenu, js/sa-nav.js) con su vidrio (.sa-menu-vidrio: --vid-barra y --vid-filtro,
     lo revisa .github/menu-unico.js); la barra solo lo acomoda y no pinta otro vidrio encima */
  const barra = regla(ini, 'html[data-tb="b"] .tb-barra { display: flex;');
  if (!/BI\.menu = SAMenu\.crear\(fr, \{[^}]*vidrio: true/.test(tab) || /background: (?!none)|backdrop-filter: var/.test(barra)) err.push('alma/inicio.html: el menú del inicio lleva el vidrio del momento con SAMenu (vidrio: true, en biArranca de js/alma-tablero.js); la barra (html[data-tb="b"] .tb-barra) no pinta otro. ' + QUE);
  /* el menú del Tablero es la misma píldora (SAMenu con vidrio: true en .tbo-tira, Decisión 047); el riel no pinta otro vidrio */
  if (!/T\.menu = SAMenu\.crear\(\$\("\.tbo-tira"\), \{[^}]*vidrio: true/.test(tab)) err.push('js/alma-tablero.js: el menú del Tablero es SAMenu en .tbo-tira con vidrio: true (el mismo vidrio del momento que el inicio). ' + QUE);
  ['".tbo-rail{', '".tbo-tel .tbo-rail{'].forEach(function (sel) {
    if (/(?:^|[{;])(?:background|backdrop-filter|-webkit-backdrop-filter|box-shadow)\s*:(?!\s*none)/.test(regla(tab, sel))) err.push('js/alma-tablero.js: ' + sel.slice(1, -1) + ' no pinta fondo, filtro ni sombra: el vidrio es el de la píldora (SAMenu), igual en el teléfono y el iPad. ' + QUE);
  });
  const est = (/function estiloAhora\([\s\S]*?\n  \}/.exec(tab) || [''])[0];
  if (!/SAVidrio\.momento\(/.test(est)) err.push('js/alma-tablero.js: estiloAhora() sale de SAVidrio.momento (una sola función decide día y noche). ' + QUE);
  const resto = tab.replace(est, '');
  if (/AlmaFondo\.puesta|F\.puesta\(/.test(resto)) err.push('js/alma-tablero.js: otra lectura de la puesta fuera de estiloAhora(): el día y la noche del menú los decide vidrioMomento(). ' + QUE);
  return err;
}

if (PRUEBA) {
  const nav = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8');
  ok(!revisarFuncion(nav).length, 'prueba · la función de verdad pasa');
  ok(revisarFuncion(nav.replace('function vidrioMomento(ms) {', 'function vidrioMomento(ms) { if (w.innerWidth >= 900) return "basico";')).some((e) => /ancho/.test(e)), 'prueba · decidir por el ancho falla');
  ok(revisarFuncion(nav.replace('if (kindle() || ahorro()) return "basico";', '')).some((e) => /Kindle/.test(e)), 'prueba · olvidar el Kindle o el ahorro falla');
  ok(revisarMedia('x', '"@media (min-width:900px){:root[data-vidrio=noche]{--vid-barra:#000}}"').length === 1, 'prueba · el vidrio dentro de un @media por ancho falla');
  ok(!revisarMedia('x', '"@media (prefers-reduced-motion:reduce){.tbo-x{transition:none}}"').length, 'prueba · un @media que no es de tamaño pasa');
  const tabBien = '  BI.menu = SAMenu.crear(fr, { eje: "x", vidrio: true });\n    T.menu = SAMenu.crear($(".tbo-tira"), { eje: "x", sel: 0, vidrio: true });\n".tbo-rail{position:absolute;left:14px}",\n".tbo-tel .tbo-rail{left:8px}",\n  function estiloAhora(ms) {\n    if (w.SAVidrio && SAVidrio.momento) return SAVidrio.momento(ms) === "noche" ? "a" : "b";\n  }';
  const iniBien = 'html[data-tb="b"] .tb-barra { display: flex; position: fixed; }';
  ok(!revisarUsos(iniBien, tabBien).length, 'prueba · el inicio y el Tablero con el vidrio del momento pasan');
  ok(revisarUsos(iniBien, tabBien.replace('left:8px', 'left:8px;background:rgba(0,0,0,.5)')).length === 1, 'prueba · el teléfono con otro fondo que el iPad falla');
  ok(revisarUsos(iniBien, tabBien.replace('left:14px', 'left:14px;background:var(--tbo-rail);border-radius:30px')).length === 1, 'prueba · el riel del iPad con un vidrio propio (el cuadrado redondeado) falla');
  ok(revisarUsos(iniBien, tabBien.replace('sel: 0, vidrio: true', 'sel: 0, vidrio: false')).length === 1, 'prueba · el menú del Tablero sin el vidrio de la píldora falla');
  ok(revisarUsos(iniBien.replace('position: fixed;', 'position: fixed; background: rgba(255,255,255,.3);'), tabBien).length === 1, 'prueba · la barra del inicio con otro vidrio encima del menú falla');
  ok(revisarUsos(iniBien, tabBien.replace('vidrio: true', 'vidrio: false')).length === 1, 'prueba · el menú del inicio sin el vidrio del momento falla');
  if (fallo) process.exit(1); console.log('Todo bien.'); process.exit(0);
}

const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const NAV = leer('js/sa-nav.js'), INI = leer('alma/inicio.html'), TAB = leer('js/alma-tablero.js');
const e1 = revisarFuncion(NAV); e1.forEach((e) => console.log('::error::js/sa-nav.js: ' + e));
ok(!e1.length, '1 · vidrioMomento() decide día, noche o básico (Kindle, ahorro) sin mirar el ancho y lo pone en html[data-vidrio]');
const e2 = revisarTokens(NAV).concat(revisarMedia('js/sa-nav.js', NAV), revisarMedia('alma/inicio.html', INI), revisarMedia('js/alma-tablero.js', TAB));
e2.forEach((e) => console.log('::error::' + e));
ok(!e2.length, '2 · los tokens --vid-* tienen sus tres momentos y ninguno cambia con el tamaño de la pantalla');
const e3 = revisarUsos(INI, TAB); e3.forEach((e) => console.log('::error::' + e));
ok(!e3.length, '3-4 · el inicio y el menú del Tablero (iPad y teléfono, el mismo) usan el vidrio del momento; el estilo del Tablero sale de vidrioMomento()');
if (fallo) process.exit(1);
console.log('Todo bien.');
