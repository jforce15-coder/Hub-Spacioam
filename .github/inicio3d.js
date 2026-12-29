/* El inicio en 3D (Decisión 242 (docs/decisiones/242-inicio-en-3d.md)): js/alma-inicio3d.js es una capa opcional que toca los botones de siempre.
   Corre el archivo de verdad con un navegador fingido y comprueba:
   1. Apagado (de fábrica) no baja las mallas: js/alma-inicio3d-mundo.js no se pide ni está en alma/inicio.html.
   2. Prenderlo en Ajustes › Tú › «Inicio en 3D» lo guarda en el aparato y pide las mallas; apagarlo lo borra.
   3. En Kindle o con ?vidrio=basico la fila no sale y no se pide nada.
   4. Cada pieza toca su botón de siempre (no copia caminos) y esos botones existen en alma/inicio.html.
   5. La capa sabe cuándo hay algo encima (paneles, velos, la llamada o el chat de Alma) y entonces se aparta.
   node .github/inicio3d.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.resolve(process.argv[2] || path.join(__dirname, '..')), lee = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let mal = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + ' Decisión 242.'); mal = 1; } };
const JS = lee('js/alma-inicio3d.js'), INI = lee('alma/inicio.html');

function abre(o) {
  o = o || {}; const nada = () => {}, guardado = Object.assign({}, o.guardado), scripts = [], clics = [], llamadas = [];
  const el = (id) => ({ id, hidden: false, checked: false, click: () => clics.push(id), closest: () => fila });
  const fila = { hidden: false }, ids = {}; ['i-3d', 'b-conf', 'tb-b-pend', 'tb-b-tablero', 'b-arch', 'b-notas', 'b-ajustes'].forEach((i) => { ids[i] = el(i); });
  const doc = { readyState: 'complete', hidden: false, documentElement: { getAttribute: () => null }, addEventListener: nada,
    getElementById: (i) => ids[i] || null, querySelector: (s) => (o.encima && /\.velo\.on/.test(s) ? {} : null), querySelectorAll: () => [],
    createElement: (t) => ({ tagName: t, style: {}, setAttribute: nada, appendChild: nada, classList: { add: nada, remove: nada } }),
    head: { appendChild: (s) => { if (s.tagName === 'script') scripts.push(s.src); } }, body: { appendChild: nada } };
  const w = { document: doc, navigator: { userAgent: o.ua || 'Mozilla/5.0 (iPhone)' }, location: { search: o.search || '' }, WebGL2RenderingContext: function () {},
    localStorage: { getItem: (k) => (k in guardado ? guardado[k] : null), setItem: (k, v) => { guardado[k] = String(v); }, removeItem: (k) => { delete guardado[k]; } },
    setTimeout: nada, setInterval: () => 1, clearInterval: nada, requestAnimationFrame: () => 1, cancelAnimationFrame: nada, addEventListener: nada, devicePixelRatio: 2,
    matchMedia: () => ({ matches: false }), fetch: () => new Promise(nada), getComputedStyle: () => ({}), Promise, Math, Date, JSON, Object, Array, Image: function () {},
    SANav: { alma: () => { llamadas.push('alma'); return true; }, silencio: () => { llamadas.push('silencio'); return true; }, expandida: { escribir: () => llamadas.push('escribir') }, chatEstado: () => ({ llamada: !!o.llamada }) } };
  w.window = w; vm.runInNewContext(JS, w); return { A: w.AlmaInicio3D, ids, fila, scripts, clics, llamadas, guardado };
}
const mundo = (l) => l.some((s) => /alma-inicio3d-mundo\.js/.test(s || ''));
{ const x = abre(); ok(!mundo(x.scripts) && !x.A.activo(), '1 · apagado no pide las mallas'); }
ok(!/alma-inicio3d-mundo\.js/.test(INI), '1 · alma/inicio.html no carga las mallas: llegan solo al prenderlo');
ok(/<script defer src="\.\.\/js\/alma-inicio3d\.js\?v=[^"]+"><\/script>/.test(INI), '1 · alma/inicio.html carga js/alma-inicio3d.js con defer');
ok(/<input type="checkbox" id="i-3d" aria-label="Inicio en 3D">/.test(INI), '2 · la fila «Inicio en 3D» está en Ajustes › Tú');
{ const x = abre(); x.ids['i-3d'].checked = true; x.ids['i-3d'].onchange(); ok(x.guardado.alma_inicio3d === '1', '2 · prenderlo lo guarda en el aparato');
  ok(mundo(x.scripts), '2 · prenderlo pide las mallas'); x.ids['i-3d'].checked = false; x.ids['i-3d'].onchange(); ok(!('alma_inicio3d' in x.guardado) && !x.A.activo(), '2 · apagarlo lo borra y se apaga'); }
{ const x = abre({ guardado: { alma_inicio3d: '1' } }); ok(mundo(x.scripts) && x.ids['i-3d'].checked, '2 · guardado prendido: al abrir el inicio se prende solo'); }
for (const [n, o] of [['Kindle', { ua: 'Mozilla/5.0 (Linux; Kindle Fire) Silk/1.0', guardado: { alma_inicio3d: '1' } }], ['?vidrio=basico', { search: '?vidrio=basico', guardado: { alma_inicio3d: '1' } }]]) {
  const x = abre(o); ok(x.fila.hidden && !mundo(x.scripts), '3 · ' + n + ': la fila no sale y no se pide nada'); }
{ const x = abre(), H = x.A.hace; Object.keys(H).forEach((k) => H[k]());
  ok(x.clics.length === 6 && ['b-conf', 'tb-b-pend', 'tb-b-tablero', 'b-arch', 'b-notas', 'b-ajustes'].every((i) => x.clics.includes(i)), '4 · Conferencia, Centro de mando, Tablero, Archivos, Notas y Ajustes tocan su botón de siempre');
  ok(x.llamadas.filter((l) => l === 'alma').length === 2 && x.llamadas.includes('silencio') && x.llamadas.includes('escribir'), '4 · Llamar y Alma → SANav.alma, En silencio → SANav.silencio, Escribir → SANav.expandida.escribir');
  ['b-conf', 'tb-b-pend', 'tb-b-tablero', 'b-arch', 'b-notas', 'b-ajustes'].forEach((i) => ok(INI.includes('id="' + i + '"'), '4 · #' + i + ' existe en alma/inicio.html')); }
ok(abre().A.reposo() === true, '5 · sin nada encima, la capa se queda');
ok(abre({ encima: true }).A.reposo() === false, '5 · con un panel o velo abierto, se aparta');
ok(abre({ llamada: true }).A.reposo() === false, '5 · en una llamada con Alma, se aparta');
process.exit(mal);
