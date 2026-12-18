/* La misma versión en todas las páginas (18-dic-2026, Consejo de #1921: la Sala se quedó con un ?v= viejo de
   js/alma-fisica.js y habría cargado la física de antes). Cada js/<algo>.js que se carga con ?v= lleva el mismo ?v= en todas
   las páginas y scripts que lo cargan; si subes uno, súbelo en todos.
   node .github/misma-version.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
const NO = new Set(['.git', '.github', 'node_modules', 'vendor', '.claude']);   // .github: sus pruebas usan versiones de mentira
const V = {};
(function andar(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (NO.has(e.name)) continue;
    const f = path.join(dir, e.name);
    if (e.isDirectory()) { andar(f); continue; }
    if (!/\.(html|js|mjs)$/.test(e.name)) continue;
    const t = fs.readFileSync(f, 'utf8'), rel = path.relative(R, f), re = /(?:^|[\/'"])js\/([\w.-]+\.js)\?v=([\w.-]+)/g;
    let m; while ((m = re.exec(t))) { const k = m[1]; (V[k] = V[k] || {}); (V[k][m[2]] = V[k][m[2]] || new Set()).add(rel); }
  }
})(R);
let fallo = 0;
for (const [js, vs] of Object.entries(V)) {
  const lista = Object.keys(vs); if (lista.length < 2) continue;
  fallo = 1;
  console.log(`::error::js/${js} se carga con ${lista.length} versiones: ` + lista.map((v) => `${v} (${[...vs[v]].join(', ')})`).join(' · ') + '. Pon la más nueva en todas.');
}
if (!fallo) console.log(`✓ cada js/ se carga con el mismo ?v= en todas las páginas (${Object.keys(V).length} archivos)`);
process.exit(fallo);
