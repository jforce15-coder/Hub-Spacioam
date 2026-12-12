/* Modo tableta / Modo escritorio y el anillo solo en el teléfono (Juan, 11-dic-2026: «En el iPad las funciones touch no
   están funcionando. Se deberían deshabilitar únicamente cuando haya conectado un teclado»). Sin navegador, en segundos:
   1. js/alma-escritorio.js: una sola función (modoDe) decide el modo; con la app manda el teclado físico, sin la app el
      puntero fino es la pista y el ancho nunca entra. El Dock y el Buscador solo en el Modo escritorio; html[data-modo].
      Decisión 030 (docs/decisiones/030-una-sola-disposicion-inicio.md)
   2. js/sa-nav.js: los detectores del anillo (el dedo ancho y el punto aprendido, que se tragan el toque) solo se ponen en
      un teléfono. En el iPad se comían los toques de Juan. Decisión 031 (docs/decisiones/031-anillo-solo-en-el-telefono.md)
   node .github/modo-aparato.js [raíz]      node .github/modo-aparato.js --prueba   (los casos que debe atrapar) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const PRUEBA = process.argv.includes('--prueba');
const R = process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const UA = {
  ipad: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15',
  ipadMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120',
  windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120',
  tabletAndroid: 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/120 Safari/537.36',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120 Mobile Safari/537.36'
};

/* ── 1 · el modo ── */
function revisarModo(esc) {
  const err = [];
  const m = /\n  function modoDe\(teclado, fino\) \{[\s\S]*?\n  \}\n/.exec(esc);
  if (!m) return ['falta modoDe(teclado, fino) en js/alma-escritorio.js: una sola función decide el Modo tableta o el Modo escritorio'];
  if (/width|height|innerWidth|clientWidth|screen\./.test(m[0])) err.push('modoDe() no puede mirar el ancho ni el alto de la pantalla: el modo sale del teclado (con la app) o del puntero (sin la app). Decisión 030');
  const modoDe = (t, f) => { const cx = {}; vm.runInNewContext(m[0] + '\nthis.r = modoDe(' + JSON.stringify(t) + ', ' + f + ');', cx); return cx.r; };
  [[true, false, 'escritorio', 'la app dice que hay teclado (iPad con teclado, sin trackpad)'], [true, true, 'escritorio', 'la app dice que hay teclado y trackpad'],
    [false, true, 'tableta', 'la app dice que no hay teclado, aunque el puntero parezca fino'], [false, false, 'tableta', 'la app dice que no hay teclado (iPad en la mano)'],
    [null, true, 'escritorio', 'sin la app, con ratón o trackpad (la computadora)'], [null, false, 'tableta', 'sin la app, solo con el dedo (el teléfono o el iPad en Safari)']]
    .forEach(([t, f, esp, n]) => { let r; try { r = modoDe(t, f); } catch (e) { r = 'error: ' + e.message; } if (r !== esp) err.push('modoDe(): ' + n + ' debe ser «' + esp + '» (salió «' + r + '»)'); });
  if (/matchMedia\(\s*["'][^"']*(?:min-|max-)(?:device-)?(?:width|height)/.test(esc)) err.push('js/alma-escritorio.js: un matchMedia de ancho o alto. El modo sale del teclado; nunca del ancho (Decisión 030)');
  if (!/function activo\(\) \{ return modo\(\) === "escritorio"; \}/.test(esc)) err.push('js/alma-escritorio.js: activo() (el Dock, el Buscador y ⌘K) debe ser modo() === "escritorio"');
  if (!/setAttribute\("data-modo", m\)/.test(esc)) err.push('js/alma-escritorio.js: el modo va en html[data-modo] («tableta» o «escritorio»)');
  if (!/teclado: function \(on\)/.test(esc) || !/accion: "teclado"/.test(esc)) err.push('js/alma-escritorio.js: falta el puente con la app (pide { accion: "teclado" } y recibe AlmaEscritorio.teclado(on))');
  return err;
}

/* ── 2 · el anillo solo en el teléfono ── */
function revisarAnillo(nav) {
  const err = [];
  const m = /\n  function anilloAparato\(n\) \{[^\n]*\}\n/.exec(nav);
  if (!m) return ['falta anilloAparato(n) en js/sa-nav.js: los detectores del anillo solo van en un teléfono (Decisión 031)'];
  const es = (ua) => { const cx = {}; vm.runInNewContext(m[0] + '\nthis.r = anilloAparato(' + JSON.stringify({ userAgent: ua }) + ');', cx); return cx.r; };
  [['iphone', true], ['android', true], ['ipad', false], ['ipadMac', false], ['mac', false], ['windows', false], ['tabletAndroid', false]]
    .forEach(([k, esp]) => { let r; try { r = es(UA[k]); } catch (e) { r = 'error: ' + e.message; } if (r !== esp) err.push('anilloAparato(): ' + k + ' debe ser ' + esp + ' (salió ' + r + '): el anillo solo vive en el teléfono; en el iPad se tragaba los toques'); });
  const bind = /\n  function anilloBind\(\) \{\n([^\n]*)\n/.exec(nav);
  if (!bind || !/if \(RING\.on \|\| !anilloAparato\(w\.navigator\)\) return;/.test(bind[1])) err.push('js/sa-nav.js: anilloBind() debe empezar con «if (RING.on || !anilloAparato(w.navigator)) return;» (sin eso, en el iPad los toques anchos se los come el anillo)');
  const fuera = nav.split('\n').map((l, i) => [l, i + 1]).filter(([l]) => /(?:radiusX|\.width \|\| 0\)) >= \d+/.test(l) && !/function anilloAncho|RING\.dentro \|\| \(t && \(t\.radiusX/.test(l));
  fuera.forEach(([l, n]) => err.push('js/sa-nav.js:' + n + ': mide el ancho del dedo fuera de los detectores del anillo («' + l.trim().slice(0, 80) + '»): eso solo va dentro de anilloBind (solo en el teléfono)'));
  return err;
}

if (PRUEBA) {
  const escBien = '\n  function modoDe(teclado, fino) {\n    if (teclado === true) return "escritorio";\n    if (teclado === false) return "tableta";\n    return fino ? "escritorio" : "tableta";\n  }\n function activo() { return modo() === "escritorio"; }\n setAttribute("data-modo", m)\n teclado: function (on) {} accion: "teclado"';
  ok(!revisarModo(escBien).length, 'prueba · el modo del teclado (y del puntero sin la app) pasa');
  ok(revisarModo(escBien.replace('return fino ?', 'return innerWidth >= 1100 && fino ?')).some((e) => /ancho/.test(e)), 'prueba · decidir el modo con el ancho falla');
  ok(revisarModo(escBien.replace('if (teclado === false) return "tableta";\n', '')).some((e) => /no hay teclado/.test(e)), 'prueba · sin teclado y con trackpad sigue siendo tableta (falla si no)');
  ok(revisarModo(escBien + '\nvar MQ = matchMedia("(min-width: 1100px) and (pointer: fine)");').some((e) => /matchMedia de ancho/.test(e)), 'prueba · volver a la media query de ancho falla');
  const navBien = '\n  function anilloAparato(n) { return /iPhone|iPod|Android.*Mobile|Mobile.*Android/.test(String((n && n.userAgent) || "")); }\n  function anilloBind() {\n    if (RING.on || !anilloAparato(w.navigator)) return; RING.on = true;\n';
  ok(!revisarAnillo(navBien).length, 'prueba · el anillo solo en el teléfono pasa');
  ok(revisarAnillo(navBien.replace(' || !anilloAparato(w.navigator)', '')).some((e) => /anilloBind/.test(e)), 'prueba · poner los detectores del anillo en todos los aparatos falla');
  ok(revisarAnillo(navBien.replace('/iPhone|iPod', '/iPad|iPhone|iPod')).some((e) => /ipad/.test(e)), 'prueba · contar el iPad como aparato del anillo falla');
  ok(revisarAnillo(navBien + '  if ((e.width || 0) >= 60) tapa(e);\n').some((e) => /fuera de los detectores/.test(e)), 'prueba · medir el ancho del dedo fuera de anilloBind falla');
  if (fallo) process.exit(1); console.log('Todo bien.'); process.exit(0);
}

const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const em = revisarModo(leer('js/alma-escritorio.js'));
em.forEach((e) => console.log('::error::' + e));
ok(!em.length, '1 · Modo tableta / Modo escritorio: una sola función (modoDe), del teclado con la app y del puntero sin ella, nunca del ancho; el Dock y el Buscador solo en escritorio');
const ea = revisarAnillo(leer('js/sa-nav.js'));
ea.forEach((e) => console.log('::error::' + e));
ok(!ea.length, '2 · el anillo solo en el teléfono: en el iPad y la computadora ningún detector del anillo se traga un toque');
if (fallo) process.exit(1);
console.log('Todo bien.');
