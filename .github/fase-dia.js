/* LA FASE DEL DÍA (Juan, 11-dic-2026, banco «Menú único y cielo por hora»: amanecer, día, atardecer y noche con el sol real
   del lugar; el cielo, el vidrio, el brillo de Alma y el astro van con ella). Decisión 035 (docs/decisiones/035-fase-del-dia.md)
   Y el anochecer (Juan, 12-dic-2026, sus fotos del cielo a las 6 p.m.): la segunda mitad del atardecer es una quinta fase, de
   la puesta a 45 min después. Decisión 041 (docs/decisiones/041-anochecer.md)
   Sin navegador, en segundos:
   1. Una sola función decide la fase: faseDia() en js/sa-nav.js (SAVidrio.fase). Se prueba corriéndola con un sol de
      mentira: amanecer los primeros 30 min desde que sale el sol, día, atardecer de 20 min antes de la puesta hasta la
      puesta, anochecer de la puesta a 45 min después, noche; en cada borde un paso de 12 min (k de 0 a 1); sin AlmaFondo,
      la hora del aparato; nunca el ancho. ?vidrio= acepta las cinco fases (y «basico»).
   2. Nadie más la decide: js/alma-fondo.js (el cielo) y el brillo de Alma (haloFase) la leen de SAVidrio.fase; nadie más
      compara la hora con la puesta o el amanecer para elegir fase.
   3. El vidrio tiene sus seis momentos (:root = día, amanecer, atardecer, anochecer, noche, básico) y la barra de arriba del inicio
      (la Tarjeta de la hora) lleva el mismo vidrio que la barra de abajo (var(--vid-barra) y var(--vid-filtro)).
   4. El astro: tokens en ROCA.astro (reloj de 12 horas, sol de dia_desde a dia_hasta, luna con su fase), solo en el inicio
      (cfg.astro) y fuera del cuerpo de Alma (orbita > 0); la chispa del sol, casi un punto con un resplandor grande.
   node .github/fase-dia.js [raíz]      node .github/fase-dia.js --prueba   (los casos que debe atrapar) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const PRUEBA = process.argv.includes('--prueba');
const R = process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const QUE = 'Decisión 035 (docs/decisiones/035-fase-del-dia.md): la fase del día sale solo de faseDia() en js/sa-nav.js (SAVidrio.fase)';

function bloque(nav) {
  const i = nav.indexOf('function faseDia('); if (i < 0) return '';
  const a = nav.lastIndexOf('(function (w, d) {', i), b = nav.indexOf('})(window, document);', i);
  return a < 0 || b < 0 ? '' : nav.slice(a, b + 21);
}
function correr(blq, hora, conSol) {
  const h = { getAttribute: () => null, setAttribute() {} };
  const d = { documentElement: h, head: { appendChild() {} }, getElementById: () => null, createElement: () => ({}), addEventListener() {}, dispatchEvent() {}, visibilityState: 'visible' };
  class F extends Date { constructor(...a) { if (a.length) super(...a); else super(hora); } static now() { return hora; } }
  const dia = (f) => Date.UTC(f.getUTCFullYear(), f.getUTCMonth(), f.getUTCDate());
  const fondo = { amanecer: (f) => new F(dia(f) + (7 * 60 + 40) * 6e4), puesta: (f) => new F(dia(f) + (16 * 60 + 30) * 6e4) };
  const w = { navigator: { userAgent: 'Mozilla/5.0 (iPhone)' }, location: { search: '' }, AlmaFondo: conSol ? fondo : undefined, innerWidth: 390, innerHeight: 844 };
  const cx = { window: w, document: d, Date: F, setTimeout() {}, setInterval() {}, CustomEvent: function () {}, MutationObserver: undefined, process: { env: { TZ: 'UTC' } } };
  vm.createContext(cx); vm.runInContext(blq, cx);
  return w.SAVidrio && w.SAVidrio.fase ? w.SAVidrio.fase(hora) : null;
}
function revisarFuncion(nav) {
  const err = [], blq = bloque(nav);
  if (!blq) return ['falta faseDia() en js/sa-nav.js (la única que decide la fase del día). ' + QUE];
  if ((nav.match(/function faseDia\(/g) || []).length !== 1) err.push('hay más de una faseDia(). ' + QUE);
  const fn = (/function faseDia\([\s\S]*?\n  \}/.exec(blq) || [''])[0];
  if (/innerWidth|innerHeight|clientWidth|clientHeight|screen\.|matchMedia/.test(fn)) err.push('faseDia() no puede mirar el ancho ni el alto de la pantalla. ' + QUE);
  if (!/SAVidrio = \{[^}]*fase: faseDia/.test(blq)) err.push('faseDia() se publica como SAVidrio.fase. ' + QUE);
  if (!/MODOS = \/\^\(amanecer\|dia\|atardecer\|anochecer\|noche\|basico\)\$\//.test(blq)) err.push('?vidrio= acepta las cinco fases y «basico» (MODOS: amanecer|dia|atardecer|anochecer|noche|basico). ' + QUE);
  const U = (h, m) => Date.UTC(2026, 11, 11, h, m);   // con el sol de mentira: sale 7:40, se pone 16:30 (UTC)
  const casos = [
    [U(3, 0), true, 'noche', 'antes de que salga el sol, noche'],
    [U(7, 50), true, 'amanecer', 'a los 10 min de que sale, amanecer'],
    [U(12, 0), true, 'dia', 'a mediodía, día'],
    [U(16, 20), true, 'atardecer', '10 min antes de la puesta, atardecer'],
    [U(16, 40), true, 'anochecer', '10 min después de la puesta, anochecer'],
    [U(16, 55), true, 'anochecer', '25 min después de la puesta, anochecer (la foto de Juan a las 6 p.m.)'],
    [U(17, 25), true, 'noche', '55 min después de la puesta, noche'],
    [U(17, 5), true, 'anochecer', '35 min después de la puesta, anochecer (las 6 p.m. de lleno)'],
    [U(12, 0), false, 'dia', 'sin AlmaFondo, la hora del aparato (12:00 es día)'],
    [U(22, 0), false, 'noche', 'sin AlmaFondo, la hora del aparato (22:00 es noche)']
  ];
  for (const [t, sol, esp, n] of casos) {
    let r; try { r = correr(blq, t, sol); } catch (e) { r = { fase: 'error: ' + e.message }; }
    if (!r || r.fase !== esp) err.push('faseDia(): ' + n + ' debe ser «' + esp + '» (salió «' + (r && r.fase) + '»)');
  }
  try {   // el borde del atardecer (16:10): a las 16:10 va a la mitad del paso; a 1 min del borde, poco; lejos, sin paso
    const m = correr(blq, U(16, 10), true), c = correr(blq, U(16, 5), true), l = correr(blq, U(15, 0), true);
    if (!(m.de === 'dia' && m.a === 'atardecer' && Math.abs(m.k - .5) < .02)) err.push('faseDia(): en el borde del atardecer el paso va de día a atardecer, a la mitad (k ≈ 0,5); salió ' + JSON.stringify(m));
    if (!(c.k > 0 && c.k < .2)) err.push('faseDia(): 5 min antes del borde el paso apenas empieza (0 < k < 0,2); salió k = ' + c.k);
    if (!(l.de === l.a && l.k === 0)) err.push('faseDia(): lejos de los bordes no hay paso (de = a, k = 0)');
    const p = correr(blq, U(16, 30), true), n = correr(blq, U(17, 15), true);   // la puesta (16:30) y el fin del anochecer (17:15)
    if (!(p.de === 'atardecer' && p.a === 'anochecer' && Math.abs(p.k - .5) < .02)) err.push('faseDia(): en la puesta el paso va de atardecer a anochecer, a la mitad (k ≈ 0,5); salió ' + JSON.stringify(p));
    if (!(n.de === 'anochecer' && n.a === 'noche' && Math.abs(n.k - .5) < .02)) err.push('faseDia(): 45 min después de la puesta el paso va de anochecer a noche, a la mitad (k ≈ 0,5); salió ' + JSON.stringify(n));
  } catch (e) { err.push('faseDia(): ' + e.message); }
  return err;
}
function revisarLectores(fondo, nav) {
  const err = [];
  if (!/SAVidrio\.fase\(/.test(fondo)) err.push('js/alma-fondo.js: el cielo sigue la fase de SAVidrio.fase. ' + QUE);
  if (/amanecer_min|atardecer_antes|atardecer_despues|anochecer_min/.test(fondo)) err.push('js/alma-fondo.js: no vuelvas a escribir los minutos de las fases; los tiene faseDia(). ' + QUE);
  const hf = (/function haloFaseColores\([\s\S]*?\n  \}/.exec(nav) || [''])[0];
  if (!/SAVidrio\.fase\(/.test(hf)) err.push('js/sa-nav.js: el brillo por fase (haloFaseColores) lee SAVidrio.fase. ' + QUE);
  const fuera = nav.replace(bloque(nav), '').replace(/\/\*[\s\S]*?\*\//g, '');
  if (/function faseDia\(|amanecer_min|atardecer_antes|anochecer_min/.test(fuera)) err.push('js/sa-nav.js: la fase del día se decide una sola vez, en faseDia(). ' + QUE);
  return err;
}
function regla(t, sel) { const i = t.indexOf(sel); if (i < 0) return ''; return t.slice(i, t.indexOf('}', i)); }
function revisarVidrio(nav, ini) {
  const err = [];
  for (const sel of [':root{--vid-barra:', ':root[data-vidrio=amanecer]{--vid-barra:', ':root[data-vidrio=atardecer]{--vid-barra:', ':root[data-vidrio=anochecer]{--vid-barra:', ':root[data-vidrio=noche]{--vid-barra:', ':root[data-vidrio=basico]{--vid-barra:'])
    if (!nav.includes(sel)) err.push('js/sa-nav.js: faltan los tokens del vidrio «' + sel + '…» (un vidrio claro por fase). ' + QUE);
  /* abajo, el menú único (SAMenu) pone el vidrio con .sa-menu-vidrio (js/sa-nav.js) */
  const th = regla(ini, '.ini-arriba {'), barra = (regla(nav, '.sa-menu.sa-menu-vidrio{') || '').replace(/:/g, ': ');
  for (const [n, r] of [['la barra de arriba (.ini-arriba)', th], ['el menú de abajo (SAMenu, .sa-menu-vidrio)', barra]])
    if (!/background: var\(--vid-barra\)/.test(r) || !/backdrop-filter: var\(--vid-filtro\)/.test(r)) err.push('alma/inicio.html: ' + n + ' lleva el vidrio de la fase (var(--vid-barra), var(--vid-filtro)): arriba y abajo, el mismo. ' + QUE);
  return err;
}
function revisarAstro(T, nav, ini) {
  const err = [], A = T.astro || {};
  if (!(A.dia_desde === 360 && A.dia_hasta === 1080)) err.push('ds/tokens/roca.json → astro: el sol de 6:00 (360) a 18:00 (1080) (Juan, 11-dic-2026). ' + QUE);
  if (!(A.orbita > 0 && A.sol > 0 && A.luna > 0 && A.sinodico_d > 29 && A.sinodico_d < 30)) err.push('ds/tokens/roca.json → astro: la órbita fuera de Alma (orbita > 0), sus tamaños y el mes de la luna. ' + QUE);
  if (!(A.sol > 0 && A.sol <= .015 && A.sol_halo >= A.sol * 15 && A.sol_luz >= .8 && A.sol_luz <= 1)) err.push('ds/tokens/roca.json → astro: la chispa del sol es casi un punto (sol ≤ 0,015) y su resplandor es grande e intenso (sol_halo ≥ 15 × sol; sol_luz de 0,8 a 1) (Juan, 12-dic-2026: «la figura de adentro casi que solo un puntito… el halo… más grande o más intenso»). ' + QUE);
  if (!/function astroPon\(/.test(nav) || !/cfg && cfg\.astro/.test(nav)) err.push('js/sa-nav.js: el astro (astroPon) solo cuando la página lo pide (cfg.astro). ' + QUE);
  if (!/% 720\) \/ 720 \* 360/.test(nav)) err.push('js/sa-nav.js: el astro es un reloj de 12 horas (minutos % 720 → grados). ' + QUE);
  if (!/astro: true/.test(ini)) err.push('alma/inicio.html: el inicio pide el astro (SANav.mount con astro: true). ' + QUE);
  return err;
}

if (PRUEBA) {
  const nav = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8'), fondo = fs.readFileSync(path.join(R, 'js/alma-fondo.js'), 'utf8'), ini = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8');
  ok(!revisarFuncion(nav).length, 'prueba · la función de verdad pasa');
  ok(revisarFuncion(nav.replace('function faseDia(ms) {', 'function faseDia(ms) { if (w.innerWidth > 900) return { fase: "dia", de: "dia", a: "dia", k: 0 };')).some((e) => /ancho/.test(e)), 'prueba · decidir la fase por el ancho falla');
  ok(revisarFuncion(nav.replace('amanecer_min: 30', 'amanecer_min: 5')).some((e) => /amanecer/.test(e)), 'prueba · un amanecer de otra duración falla');
  ok(revisarFuncion(nav.replace('anochecer_min: 45', 'anochecer_min: 10')).some((e) => /anochecer/.test(e)), 'prueba · un anochecer de otra duración falla');
  ok(revisarFuncion(nav.replace('[pu, "atardecer", "anochecer"], ', '')).some((e) => /anochecer/.test(e)), 'prueba · volver a un atardecer de 50 min sin anochecer falla');
  ok(revisarFuncion(nav.replace('atardecer|anochecer|noche|basico)$/', 'atardecer|noche|basico)$/')).some((e) => /MODOS/.test(e)), 'prueba · ?vidrio=anochecer sin MODOS falla');
  ok(revisarVidrio(nav.replace(':root[data-vidrio=anochecer]{--vid-barra:', ':root[data-vidrio=otro]{--vid-barra:'), ini).length > 0, 'prueba · el anochecer sin su vidrio falla');
  ok(revisarLectores(fondo.replace(/SAVidrio\.fase\(/g, 'SAVidrio.otra('), nav).length > 0, 'prueba · el cielo que no sigue SAVidrio.fase falla');
  ok(revisarVidrio(nav, ini.replace('pointer-events: none;\n    background: var(--vid-barra); -webkit-backdrop-filter: var(--vid-filtro);', 'pointer-events: none;\n    background: rgba(255,255,255,.5);')).length > 0, 'prueba · la barra de arriba con otro vidrio falla');
  ok(revisarVidrio(nav.replace('.sa-menu.sa-menu-vidrio{border-radius:999px;background:var(--vid-barra)', '.sa-menu.sa-menu-vidrio{border-radius:999px;background:#fff'), ini).length > 0, 'prueba · el menú de abajo (SAMenu) con otro vidrio falla');
  ok(revisarAstro({ astro: Object.assign({}, JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8')).astro, { sol: .04 }) }, nav, ini).some((e) => /chispa/.test(e)), 'prueba · una chispa grande otra vez falla');
  ok(revisarAstro({ astro: { dia_desde: 420, dia_hasta: 1080, orbita: .2, sol: .04, luna: .07, sinodico_d: 29.53 } }, nav, ini).length > 0, 'prueba · un sol que empieza a otra hora falla');
  if (fallo) process.exit(1); console.log('Todo bien.'); process.exit(0);
}

const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const NAV = leer('js/sa-nav.js'), FONDO = leer('js/alma-fondo.js'), INI = leer('alma/inicio.html'), T = JSON.parse(leer('ds/tokens/roca.json'));
const e1 = revisarFuncion(NAV); e1.forEach((e) => console.log('::error::js/sa-nav.js: ' + e));
ok(!e1.length, '1 · faseDia() decide amanecer, día, atardecer, anochecer o noche con el sol del lugar (y el paso de 12 min en cada borde), sin mirar el ancho');
const e2 = revisarLectores(FONDO, NAV); e2.forEach((e) => console.log('::error::' + e));
ok(!e2.length, '2 · el cielo y el brillo de Alma leen la fase de SAVidrio.fase; nadie más la decide');
const e3 = revisarVidrio(NAV, INI); e3.forEach((e) => console.log('::error::' + e));
ok(!e3.length, '3 · un vidrio claro por fase, y la barra de arriba y la de abajo llevan el mismo');
const e4 = revisarAstro(T, NAV, INI); e4.forEach((e) => console.log('::error::' + e));
ok(!e4.length, '4 · el astro: reloj de 12 horas alrededor de Alma, sol de 6 a 18 y luna después, solo en el inicio');
if (fallo) process.exit(1);
console.log('Todo bien.');
