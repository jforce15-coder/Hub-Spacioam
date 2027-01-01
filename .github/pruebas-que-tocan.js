/* ¿QUÉ PRUEBAS DE NAVEGADOR TOCA ESTE CAMBIO? (1-ene-2027, tras #2481: cambió el chat, corrió dos de sus tres pruebas y la
   tercera, la del teclado, salió en rojo ya unido). Las pruebas de navegador tardan y corren después de unir (CLAUDE.md §6);
   esto solo dice, en una línea y sin correrlas, cuáles conviene correr a mano. Nunca frena: si algo falla, calla.
   Cómo lo sabe, sin ninguna lista a mano: una prueba toca el cambio si abre una página que carga el archivo cambiado y nombra
   algo de lo que cambió (una clase, un id, una función de SANav, AlmaChat…). Pesa más lo que pocas pruebas nombran.
   La línea la agrega .github/revisar-local.js.
   Uso:  node .github/pruebas-que-tocan.js [base] [hasta]   ·   node .github/pruebas-que-tocan.js --prueba */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const MAX = 6;
const NOMBRE = /(?:[.#][a-z][\w]*(?:-[\w]+)+|\b(?:SA|Alma|ALMA)\w*\.\w+|--[a-z]+(?:-[a-z0-9]+)*)/g;
const nombres = (t) => new Set((String(t).match(NOMBRE) || []).map((x) => x.replace(/^[.#]/, '')).filter((x) => x !== 'sa-nav-root' && !/\.(js|html|css|json|md)$/.test(x)));

/* Puras: cambios { archivo: texto de sus líneas cambiadas } · pruebas [{ nombre, texto }] · carga(página) → archivos que carga */
function tocan(cambios, pruebas, carga) {
  const L = pruebas.map((p) => ({ nombre: p.nombre, n: nombres(p.texto), pag: [...new Set((p.texto.match(/[\w\/-]+\.html/g) || []))] })), cuantas = {};
  L.forEach((p) => p.n.forEach((x) => { cuantas[x] = (cuantas[x] || 0) + 1; }));
  return L.map((p) => {
    if (Object.keys(cambios).some((f) => path.basename(f) === p.nombre)) return { nombre: p.nombre, peso: 99 };
    const suyos = new Set(p.pag.concat(...p.pag.map(carga))); let peso = 0;
    Object.keys(cambios).filter((f) => suyos.has(f)).forEach((f) => { const t = cambios[f]; p.n.forEach((x) => { if (new RegExp('(^|[^\\w-])' + x.replace(/[.$]/g, '\\$&') + '(?![\\w-])').test(t) || (x.indexOf('.') > 0 && new RegExp('\\bfunction ' + x.split('.')[1] + '\\b|\\b' + x.split('.')[1] + ': *function').test(t))) peso += 1 / cuantas[x]; }); });
    return { nombre: p.nombre, peso };
  }).filter((x) => x.peso >= .1).sort((a, b) => b.peso - a.peso || a.nombre.localeCompare(b.nombre)).map((x) => x.nombre);
}
function linea(L) {
  return L.length ? 'Pruebas de navegador que toca este cambio (no corren aquí; los bots, al unir): ' + L.slice(0, MAX).map((x) => x.replace(/\.js$/, '')).join(' · ') + (L.length > MAX ? ' · y ' + (L.length - MAX) + ' más' : '') : '';
}

function deRepo(raiz, base, hasta) {
  const git = (a) => cp.execFileSync('git', a, { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  const desde = hasta ? base : git(['merge-base', base, 'HEAD']).trim();
  /* lo que cambió, y aparte lo cambiado con sus 15 líneas vecinas: un arreglo dentro de una función rara vez nombra la pantalla (#2509) */
  const lee = (vecinas) => {
    const c = {}, toco = {}; let f = '';
    git(['diff', '-U' + vecinas, desde].concat(hasta || [], ['--', 'js', 'ds', '*.html', '.github/*navegador*.js'])).split('\n').forEach((l) => {
      const m = l.match(/^\+\+\+ b\/(.*)$/); if (m) { f = m[1]; c[f] = ''; return; }
      if (!f || /^---/.test(l) || !/^[+ -]/.test(l)) return;
      c[f] += l.slice(1) + '\n'; if (l[0] !== ' ' && l.slice(1).trim() && !/\?v=/.test(l)) toco[f] = 1;   // subir un ?v= no cuenta
    });
    Object.keys(c).forEach((k) => { if (!toco[k]) delete c[k]; }); return c;
  };
  const dir = path.join(raiz, '.github'), pruebas = fs.readdirSync(dir).filter((x) => /-navegador\.js$/.test(x)).map((x) => ({ nombre: x, texto: fs.readFileSync(path.join(dir, x), 'utf8') })), ya = {};
  const carga = (pag) => {
    if (ya[pag]) return ya[pag]; const a = path.join(raiz, pag); if (!fs.existsSync(a)) return (ya[pag] = []);
    return (ya[pag] = [...fs.readFileSync(a, 'utf8').matchAll(/(?:src|href)=["']([^"'?#]+\.(?:js|css))/g)].map((m) => path.relative(raiz, path.resolve(path.dirname(a), m[1]))));
  };
  return [...new Set(tocan(lee(0), pruebas, carga).concat(tocan(lee(15), pruebas, carga)))];
}
function aviso(raiz) { try { return linea(deRepo(raiz, 'origin/main')); } catch (e) { return ''; } }
module.exports = { aviso, tocan, linea };

if (require.main === module) {
  if (process.argv[2] === '--prueba') {
    let mal = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '::error::') + m); if (!c) mal = 1; };
    const P = [{ nombre: 'a-navegador.js', texto: "goto('alma/x.html'); q('.san-msgs .cv-uno')" }, { nombre: 'b-navegador.js', texto: "goto('alma/x.html'); SANav.escena(1)" }, { nombre: 'c-navegador.js', texto: "goto('otra.html'); q('.cv-uno')" }], carga = (p) => p === 'alma/x.html' ? ['js/chat.js', 'js/nav.js'] : [];
    ok(tocan({ 'js/chat.js': '".cv-uno{color:red}"' }, P, carga).join() === 'a-navegador.js', 'nombra la prueba que usa esa clase en una página que carga el archivo, y no la de otra página');
    ok(tocan({ 'js/nav.js': '  function escena(o) {' }, P, carga).join() === 'b-navegador.js', 'una función de SANav cuenta por su nombre');
    ok(!tocan({ 'js/chat.js': '.cv-uno-mas{}' }, P, carga).length && linea([]) === '', 'un nombre parecido no cuenta, y sin nada que decir no dice nada');
    ok(tocan({ '.github/c-navegador.js': 'x' }, P, carga).join() === 'c-navegador.js', 'si cambió la prueba misma, la nombra');
    ok(/ · y 2 más$/.test(linea(Array.from({ length: MAX + 2 }, (_, i) => 'p' + i))), 'va en una sola línea: las primeras ' + MAX + ' y cuántas más');
    ok(aviso('/no-existe') === '', 'si algo falla, calla: nunca frena');
    process.exit(mal);
  }
  console.log(linea(deRepo(path.join(__dirname, '..'), process.argv[2] || 'origin/main', process.argv[3])) || 'Este cambio no toca ninguna prueba de navegador.');
}
