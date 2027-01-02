/* La Portada con título (Juan, 2-ene-2027; js/sa-portada.js). Decisión 274 (docs/decisiones/274-portada-con-titulo.md). Sin navegador:
   1. La tabla: cada sección con su palabra, su ancho medido en la letra y un color que se lee.
   2. La foto: sus archivos están, pesan poco y tapan un cuarto de la letra como mucho. Sin foto, la palabra sola.
   3. La palabra se lee una vez y la letra de portada no sale de ahí.
   node .github/portada-titulo.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..'), lee = f => fs.readFileSync(path.join(R, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const win = {}; vm.runInContext(lee('js/sa-portada.js'), vm.createContext({ window: win }), { filename: 'sa-portada.js' });
const P = win.SAPortada, T = P.SECCIONES;

// 1 · La tabla
ok(Object.keys(T).join() === 'cocina,body,closet,business,health,mindfulness,fe', '1 · las siete secciones tienen su renglón');
const luz = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contra = (a, b) => (luz(b) + .05) / (luz(a) + .05), veces = (h, q) => h.split(q).length - 1;
const encuadre = (q, f) => {
  ok(f.pie.sube > 0 && (f.pie.sube <= .25 || f.pie.abre > 0), q + 'tapa un cuarto de la letra como mucho (o la palabra se abre para que pase la cabeza)');
  ok(f.cima < f.acostado.hasta && f.acostado.hasta <= 1 && f.acostado.lado >= 0 && f.acostado.lado < f.acostado.cuerpo && f.caja.length === 4 && f.caja[0] + f.caja[2] <= 1.001 && f.caja[1] + f.caja[3] <= 1.001, q + 'el encuadre cabe en la foto');
};
for (const [id, s] of Object.entries(T)) {
  ok(/^[A-ZÁÉÍÓÚÜÑ ]+$/.test(s.palabra.toUpperCase()) && s.em > 0.4 * s.palabra.length && s.em < 0.8 * s.palabra.length, '1 · ' + id + ': la letra trae todos sus signos y el ancho va con la palabra');
  ok(contra(s.color, '#FAFAFA') >= 4.5 && contra(s.color, '#F3EDE1') >= 4.2, '1 · ' + id + ': el color se lee sobre la página y sobre el papel de la foto');
  // 2 · La foto: la del repo y la privada, que llega de fuera
  encuadre('2 · ' + id + ' (Alma): ', s.alma);
  const h = P.html(id, {}), a = P.html(id, { archivos: { fondo: 'blob:a', fondoAcostado: 'blob:b', recorte: 'blob:"c' } });
  ok(veces(h, '<h2') === 1 && veces(a, '<h2') === 1 && !/ alt="[^"]/.test(h + a) && (s.alma.pie.abre ? a.includes('aria-label="' + s.palabra + '"') : a.includes('>' + s.palabra + '</h2>')), '3 · ' + id + ': la palabra se lee una vez y la foto es adorno');
  ok(a.includes('src="blob:a"') && a.includes('media="(orientation:landscape)" srcset="blob:b"') && !a.includes('"blob:"c'), '2 · ' + id + ': acepta la foto privada sin guardarla en el repo');
  if (!s.foto) { ok(/pt-sola/.test(h) && !/<img/.test(h), '2 · ' + id + ': sin foto, la palabra sola y ningún hueco'); continue; }
  encuadre('2 · ' + id + ': ', s.foto);
  let peso = 0; const estan = [s.foto.fondo, s.foto.recorte].every(x => { const p = path.join(R, 'assets/portadas', x.split('?')[0]); if (!fs.existsSync(p)) return false; peso += fs.statSync(p).size; return true; });
  ok(estan && peso < 180000, '2 · ' + id + ': sus dos archivos están y pesan menos de 180 KB');
}
ok(P.html('no-existe') === '', '2 · una sección sin renglón no pinta nada');
// Las fotos privadas de Alma nunca van en el repo: en la carpeta solo está lo que la tabla nombra
const nombradas = Object.values(T).filter(s => s.foto).flatMap(s => [s.foto.fondo, s.foto.recorte]).map(x => x.split('?')[0]);
ok(fs.readdirSync(path.join(R, 'assets/portadas')).every(x => nombradas.includes(x)), '2 · assets/portadas solo tiene las fotos que la tabla nombra (las privadas no van en el repo, que es público)');

// 3 · La letra de portada, solo aquí
const src = lee('js/sa-portada.js');
ok(/prefers-reduced-motion:reduce\)\{\.pt-palabra\{animation:none/.test(src), '3 · con «Reducir movimiento» la palabra no sube');
ok(fs.existsSync(path.join(R, 'ds/fonts/AlmaPortada-Bold.woff2')) && fs.existsSync(path.join(R, 'ds/fonts/OFL-AlmaPortada.txt')), '3 · la letra va con su licencia');
const otras = [], anda = d => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = d + '/' + e.name;
  if (e.isDirectory()) anda(p); else if (/\.(js|css|html)$/.test(e.name) && !['js/sa-portada.js', 'ds/tokens/fonts.css'].includes(p) && /letra-portada|Alma Portada/.test(lee(p))) otras.push(p); } };
['js', 'alma', 'ds', 'sala', 'health'].filter(d => fs.existsSync(path.join(R, d))).forEach(anda);
ok(!otras.length, '3 · la letra de portada va solo en la palabra gigante (Decisión 266 para lo demás)' + (otras.length ? ': ' + otras.join(', ') : ''));
ok(/SAPortada\.html\('cocina'\)/.test(lee('js/alma-cocina-entrada.js')) && /sa-portada\.js\?v=/.test(lee('alma/cocina.html')), '3 · Cocina abre con su portada');
process.exit(fallo);
