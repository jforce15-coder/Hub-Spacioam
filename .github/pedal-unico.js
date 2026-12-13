/* El botón grande de grabar es UNA pieza (Juan, 13-dic-2026; specs/2026-12-13-esfera-pestana R-10): js/sa-pedal.js. El Estudio
   (alma/musica-estudio.html) y la mesa de trabajo de Los 4 (js/sa-esfera.js) la cargan con SAPedal.montar; nadie más escribe
   su marcado (class="pboton", el anillo de 132) ni su CSS (.pboton .cara, la textura). Si este check falla: no copies el
   pedal, carga js/sa-pedal.js y llama SAPedal.montar(contenedor, { prefijo }).
   node .github/pedal-unico.js [raíz] */
const fs = require('fs'), path = require('path');
const RAIZ = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const PIEZA = 'js/sa-pedal.js';
function andar(dir, L) {
  for (const n of fs.readdirSync(path.join(RAIZ, dir))) {
    if (n === '.git' || n === 'node_modules' || n === 'vendor' || n.startsWith('.')) continue;
    const r = path.join(dir, n), st = fs.statSync(path.join(RAIZ, r));
    if (st.isDirectory()) andar(r, L); else if (/\.(html|js|css)$/.test(n)) L.push(r);
  }
  return L;
}
const archivos = ['alma', 'js', 'ds', 'docs', 'kindle', 'apps'].filter(d => fs.existsSync(path.join(RAIZ, d))).reduce((L, d) => andar(d, L), []).concat(fs.readdirSync(RAIZ).filter(n => /\.html$/.test(n)));
const pz = fs.readFileSync(path.join(RAIZ, PIEZA), 'utf8');
ok(/w\.SAPedal = \{ montar: montar, pintar: pintar/.test(pz), 'la pieza existe: SAPedal.montar y SAPedal.pintar');
const copias = archivos.filter(f => f !== PIEZA && f !== '.github/pedal-unico.js').filter(f => {
  const t = fs.readFileSync(path.join(RAIZ, f), 'utf8');
  return /class=["']pboton["']/.test(t) || /\.pboton\s*\.cara\s*\{/.test(t) || /\.pboton\s*\.anillo/.test(t) || /className\s*=\s*["']pboton["']/.test(t);
});
ok(!copias.length, 'nadie copia el pedal' + (copias.length ? ': ' + copias.join(', ') + ' (usa SAPedal.montar de js/sa-pedal.js)' : ''));
for (const [f, que] of [['alma/musica-estudio.html', 'el Estudio'], ['js/sa-esfera.js', 'la mesa de trabajo']]) {
  const t = fs.readFileSync(path.join(RAIZ, f), 'utf8');
  ok(/SAPedal\.montar\(/.test(t), que + ' monta el pedal con SAPedal.montar');
}
const est = fs.readFileSync(path.join(RAIZ, 'alma/musica-estudio.html'), 'utf8'), ini = fs.readFileSync(path.join(RAIZ, 'alma/inicio.html'), 'utf8');
ok(/<script src="\.\.\/js\/sa-pedal\.js\?v=[^"]+"><\/script>/.test(est) && /<script src="\.\.\/js\/sa-pedal\.js\?v=[^"]+"><\/script>/.test(ini), 'el Estudio y el inicio cargan js/sa-pedal.js');
if (fallo) { console.log('::error::El botón de grabar se copió: carga js/sa-pedal.js y usa SAPedal.montar.'); process.exit(1); }
console.log('Pedal único: OK');
