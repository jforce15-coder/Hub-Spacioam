/* Prueba de «el verificador no lo toca el que se verifica» (apps-script/unir.js: unirPruebasTocadas_; escalar.js; gasto.js).
   Decisión de Juan (7-dic-2026), del video de los 1 000 agentes: cuando Alma une SOLA, un PR que debilita sus propias
   revisiones espera el «une» de Juan. Agregar pruebas nuevas sí se une solo. Archivos inventados.
   Decisión 014 (docs/decisiones/014-verificador-intocable.md)
   node .github/verificador-intocable.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
function sacar(cod, inicio) {
  const i = cod.indexOf(inicio); if (i < 0) throw new Error('no encontré ' + inicio);
  if (inicio.startsWith('var ')) return cod.slice(i, cod.indexOf('\n', i));
  let j = cod.indexOf('{', i), n = 0;
  for (; j < cod.length; j++) { if (cod[j] === '{') n++; else if (cod[j] === '}' && --n === 0) break; }
  return cod.slice(i, j + 1);
}
const UNIR = leer('unir.js'), GASTO = leer('gasto.js'), ESC = leer('escalar.js');
const ctx = { Number, String, Object, Array, RegExp };
vm.createContext(ctx);
vm.runInContext(['var UNIR_REVISION_RE_', 'var UNIR_APAGA_RE_', 'function unirPruebasTocadas_('].map(x => sacar(UNIR, x)).join('\n')
  + '\n' + sacar(GASTO, 'function gastoAhorroDecidir_('), ctx);
const T = a => ctx.unirPruebasTocadas_(a);
const cod = { filename: 'apps-script/x.js', status: 'modified', deletions: 3, patch: '-a\n+b' };

/* Se une solo */
ok(T([cod]) === '', 'un cambio que no toca revisiones se une solo');
ok(T([cod, { filename: '.github/prueba-nueva.js', status: 'added', deletions: 0, patch: '+let fallo = 0;\n+process.exit(fallo);' }]) === '', 'una prueba nueva se une sola');
ok(T([{ filename: '.github/workflows/estandares.yml', status: 'modified', deletions: 0, patch: '+      - name: Prueba nueva\n+        run: node .github/prueba-nueva.js apps-script' }]) === '', 'un paso nuevo en estandares.yml se une solo');
ok(T([{ filename: 'Pruebas/Roca/main.swift', status: 'added', deletions: 0, patch: '+ok()' }]) === '', 'una prueba Swift nueva de la app se une sola');

/* Espera a Juan */
ok(/borra/.test(T([cod, { filename: '.github/parqueo-ficha.js', status: 'removed', deletions: 40 }])), 'borrar una prueba espera a Juan');
ok(/mueve/.test(T([{ filename: '.github/otra.js', previous_filename: '.github/parqueo-ficha.js', status: 'renamed', deletions: 0 }])), 'mover una prueba espera a Juan');
ok(/cambia líneas/.test(T([{ filename: '.github/parqueo-ficha.js', status: 'modified', deletions: 1, patch: "-ok(a === 1, 'x');\n+ok(true, 'x');" }])), 'cambiar lo que pide una prueba espera a Juan');
ok(/cambia líneas/.test(T([{ filename: 'Pruebas/Roca/main.swift', status: 'modified', deletions: 2, patch: '-x\n+y' }])), 'cambiar una prueba Swift de la app espera a Juan');
['        continue-on-error: true', '        run: node .github/x.js apps-script || true', '        if: false', '  exit 0', 'process.exit(0);', 'fallo = 0;'].forEach(l =>
  ok(/apaga/.test(T([{ filename: '.github/workflows/estandares.yml', status: 'modified', deletions: 0, patch: '+' + l }])), 'agregar «' + l.trim() + '» espera a Juan'));
ok(/no pude ver/.test(T([{ filename: '.github/correcciones.js', status: 'modified', deletions: 0 }])), 'si GitHub no muestra el cambio de una revisión, espera a Juan');

/* El equipo de ahorro lo deja esperando a Juan, y escalar.js revisa antes de unir */
const d = { state: 'open', head: { sha: 'abc' }, mergeable: true }, v = { hay: true, antes: true, despues: true, veredicto: 'igual', ahorro: 20 };
ctx.gastoCompuertaPasa_ = () => true;
const r = ctx.gastoAhorroDecidir_(d, v, { total: 3, corriendo: 0, fallas: 0 }, T([{ filename: '.github/gasto-calidad.js', status: 'modified', deletions: 2, patch: '-a\n+b' }]));
ok(r.estado === 'espera a Juan' && !r.unir, 'ahorro: un PR que cambia su propia revisión queda esperando a Juan, no se aplica solo');
ok(/unirTocaPruebas_\(mm\[1\], mm\[2\]\)/.test(GASTO), 'gasto.js revisa los archivos antes de aplicar solo');
const iT = ESC.indexOf('unirTocaPruebas_('), iU = ESC.indexOf('var r = unirCambio_(url)');
ok(iT > 0 && iU > iT, 'escalar.js revisa los archivos antes de unir solo');
process.exit(fallo);
