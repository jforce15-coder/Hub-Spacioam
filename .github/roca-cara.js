/* La cara de la roca (Juan, 4-dic-2026): al abrir el inicio el logo ΛLMΛ se vuelve una cara despacio (las Λ ojos, la L
   nariz, la M desaparece), saluda, se queda unos minutos y se va: la roca queda lisa. Revisa, sin navegador:
   1. Los tiempos: unos 3 minutos para formarse y de 3 a 4 minutos de cara (Juan).
   2. Empieza como el logo (todo en su lugar) y termina lisa (nada se ve), sin números raros en el camino.
   3. La M se va antes de que la cara esté lista; ojos y nariz llegan a su lugar.
   4. Con reducir movimiento: sin saludo de la roca, sin parpadeo y sin mirar de lado.
   5. Todo conectado: el logo completo tiene sus 4 letras, el inicio la pide (cara: true) y la roca la pinta en cada cuadro.
   node .github/roca-cara.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m, f) => { if (c) console.log('✓ ' + m); else { console.log('::error file=' + (f || 'js/sa-nav.js') + '::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const NAV = leer('js/sa-nav.js'), INI = leer('alma/inicio.html');
function fuente(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return NAV.slice(i, k + 1);
}
const RT = JSON.parse(leer('ds/tokens/roca.json')), T = RT.cara;
ok(T && T.letras && T.letras.join() === 'a1,l,m,a2', '0 · roca.json → cara: las letras del logo en orden (Λ L M Λ)', 'ds/tokens/roca.json');
if (!T) process.exit(1);
ok(RT.logo.completo.d.split(/(?=M)/).length === T.letras.length, '0 · el logo completo tiene un trazo por letra', 'ds/tokens/roca.json');
const forma = T.espera_s + T.forma_s, queda = T.queda_s;
ok(forma >= 150 && forma <= 210, '1 · la cara se forma en unos 3 minutos (' + forma + ' s)', 'ds/tokens/roca.json');
ok(queda >= 180 && queda <= 240, '1 · la cara se queda de 3 a 4 minutos (' + queda + ' s)', 'ds/tokens/roca.json');
const src = fuente('rocaCaraPose'); ok(!!src, '2 · rocaCaraPose existe una sola vez');
if (!src) process.exit(1);
const pose = new Function(src + '; return rocaCaraPose;')();
const fin = (forma + T.queda_s + T.se_va_s) * 1000;
const p0 = pose(0, T), pf = pose(fin + 1000, T);
const quieta = (e) => Math.abs(e.dx) < 1e-9 && Math.abs(e.dy) < 1e-9 && Math.abs(e.sx - 1) < 1e-9 && Math.abs(e.sy - 1) < 1e-9 && e.o === 1;
ok(p0.fase === 'logo' && T.letras.every((k) => quieta(p0.letras[k])), '2 · al abrir: el logo tal cual');
ok(pf.fase === 'lisa' && T.letras.every((k) => pf.letras[k].o === 0), '2 · al final: la roca lisa, sin letras');
let raros = 0, fases = new Set();
for (let ms = 0; ms <= fin + 2000; ms += 250) { const p = pose(ms, T); fases.add(p.fase); T.letras.forEach((k) => { const e = p.letras[k]; if (![e.dx, e.dy, e.sx, e.sy, e.rot, e.o].every(Number.isFinite) || e.o < 0 || e.o > 1) raros++; }); if (![p.roca.dy, p.roca.rot].every(Number.isFinite)) raros++; }
ok(!raros && ['logo', 'forma', 'saludo', 'cara', 'se_va', 'lisa'].every((f) => fases.has(f)), '2 · pasa por logo, forma, saludo, cara, se va y lisa, sin números raros');
const pl = pose(forma * 1000 - 1, T);
ok(pl.letras.m.o < .01, '3 · la M ya se fue cuando la cara está lista');
ok(Math.abs(pl.letras.a1.dx - T.ojos.a1.dx) < 1 && Math.abs(pl.letras.l.dy - T.nariz.dy) < 1, '3 · ojos y nariz llegan a su lugar');
const ps = pose((forma + T.saludo_s / 2) * 1000, T);
ok(Math.abs(ps.roca.dy) > 1 || Math.abs(ps.roca.rot) > 1, '3 · al llegar, la roca entera saluda');
let mov = 0; for (let ms = forma * 1000; ms <= fin; ms += 100) { const p = pose(ms, T, true); if (p.roca.dy || p.roca.rot || p.letras.l.rot) mov++; }
ok(mov === 0, '4 · con reducir movimiento: sin saludo, sin parpadeo y sin mirar de lado');
ok(/cara: true/.test(INI), '5 · el inicio la pide (cara: true)', 'alma/inicio.html');
ok(/function stoneRender\(\) \{\s*\n\s*caraPinta\(\);/.test(NAV) && /siestaTf\(\) \+ caraTf\(\);/.test(NAV) && /glifo\(ROCA\.logo\.completo, "san-lg san-lg-a", ROCA\.cara && ROCA\.cara\.letras\)/.test(NAV), '5 · la roca pinta la cara en cada cuadro y el logo completo va por letras');
process.exit(fallo);
