/* La misma versión en todas las páginas (18-dic-2026, Consejo de #1921: la Sala se quedó con un ?v= viejo de
   js/alma-fisica.js y habría cargado la física de antes). Cada js/<algo>.js que se carga con ?v= lleva el mismo ?v= en todas
   las páginas y scripts que lo cargan; si subes uno, súbelo en todos.
   Y si el PR cambia un js/ que se carga con ?v=, ese ?v= sube (22-dic-2026, #2045: Cocina con el js de antes).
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
/* Contra la rama base: el archivo cambió y su ?v= quedó igual = los teléfonos siguen con el de antes. */
const BASE = 'origin/' + (process.env.BASE || 'main');
const git = (a) => { try { return require('child_process').execFileSync('git', a, { cwd: R, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return ''; } };
for (const f of git(['diff', '--name-only', '--diff-filter=M', BASE + '...HEAD', '--', 'js/']).split('\n').filter(Boolean)) {
  const js = f.slice(3); if (!V[js]) continue;
  const antes = new Set((git(['grep', '-hoE', 'js/' + js.replace(/\./g, '\\.') + '\\?v=[A-Za-z0-9_.-]+', BASE, '--', '*.html', '*.js', '*.mjs', ':!.github']).match(/v=\S+/g) || []).map((x) => x.slice(2)));
  const igual = Object.keys(V[js]).filter((v) => antes.has(v));
  if (igual.length) { fallo = 1; console.log(`::error::Cambió js/${js} y se sigue cargando con ?v=${igual[0]} (${[...V[js][igual[0]]].slice(0, 6).join(', ')}): súbelo en todas las páginas, o los teléfonos usan el de antes.`); }
}
if (!fallo) console.log(`✓ cada js/ se carga con el mismo ?v= en todas las páginas (${Object.keys(V).length} archivos)`);
process.exit(fallo);
