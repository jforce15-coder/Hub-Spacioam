/* LOS 4 GRANDES Y A LA VISTA EN LA ISLA (Decisión 077, docs/decisiones/077-los-4-grandes-en-la-isla.md; Juan, 17-dic-2026:
   «Creamos una Island Bar, pero no se mira porque el fondo se mira borroso. Y los Cuatro Fantásticos me los estás poniendo
   atrás de la barra de navegación… no me los pongas en un lugar donde no estén visibles» y «tienen que ser un poco más
   grandes… apenas si se miran… y en la de iPhone están muy pequeñitos también»). Esta revisión cuida:
   1. El tamaño: AlmaIslaReglas.FILA4.cara va dentro de RANGO (iPhone 20 a 24, iPad 26 a 30). Juan, 17-dic-2026, tras verlos
      a 34/42: «ahora hiciste los cuatro fantásticos demasiado grandes… un poco más grandes de lo que estaban, pero no tanto».
      Ni puntitos ni enormes: si alguien los achica o los agranda fuera del rango, falla.
   2. La fila (AlmaIslaReglas.fila) en cada aparato de muestra: los 4 adentro de lo negro, con aire a cada lado, su línea de
      estado adentro, sin salirse de la pantalla; en el iPhone con Dynamic Island, nunca encima de la cámara.
   3. Nunca detrás de la barra: bandaFila baja la barra de arriba del inicio hasta debajo de la isla (con FILA4.bajo de aire)
      y la capa de Los 4 (CAPA.los4) está por encima de toda barra de la página (inicio y sa-nav).
   4. El código: la isla usa la capa con nombre (ningún z-index suelto), la fila sale de REG.fila (una sola forma de reposo),
      el dibujo no se escala con transform (nítido a su tamaño) y la isla no lleva vidrio ni desenfoque.
   Decisión 077 (docs/decisiones/077-los-4-grandes-en-la-isla.md)
   Uso: node .github/los4-fila.js */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const REG = require(path.join(R, 'js/alma-isla-reglas.js'));
const RANGO = { iphone: [20, 24], ipad: [26, 30] };

// 1. El tamaño
['iphone', 'ipad'].forEach((t) => {
  const v = REG.FILA4 && REG.FILA4.cara[t], r = RANGO[t];
  ok(v >= r[0] && v <= r[1], 'Los 4 en el ' + (t === 'ipad' ? 'iPad' : 'iPhone') + ' miden entre ' + r[0] + ' y ' + r[1] + ' pt (FILA4.cara.' + t + ' = ' + v + '): un tamaño medio, ni puntitos ni enormes (Juan, 17-dic-2026)');
});
// Cada palabra de estado cabe en su lugar (Juan, 17-dic-2026: textos encimados): ~0,58 em por letra en 600
const PALABRAS = ['apagado', 'te toca', 'trabaja', 'duerme', 'trabado', 'listo', 'libre', '100 %'];
['iphone', 'ipad'].forEach((t) => { const paso = Math.max(REG.FILA4.cara[t] + REG.FILA4.hueco, (REG.FILA4.slot || {})[t] || 0);
  const larga = PALABRAS.reduce((a, b) => (b.length > a.length ? b : a));
  ok(larga.length * 0.58 * REG.FILA4.letra <= paso - 2, 'en el ' + t + ' la palabra de estado más larga («' + larga + '») cabe en su lugar (' + paso + ' pt): no se encima con la de al lado'); });
ok(REG.FILA4.letra >= 10, 'la línea del estado se lee (letra de 10 pt o más)');

// 2. La fila en cada aparato
const casos = [
  ['iPhone 15 de pie', REG.isla({ ancho: 393, alto: 852, arriba: 59 })],
  ['iPhone Pro Max de pie', REG.isla({ ancho: 430, alto: 932, arriba: 59 })],
  ['iPhone con muesca (app, inicio)', REG.isla({ ancho: 390, alto: 844, arriba: 47, app: true, casa: true, pantalla: { ancho: 390, alto: 844 } })],
  ['iPad de pie', REG.isla({ ancho: 820, alto: 1180, arriba: 24 })],
  ['iPad acostado', REG.isla({ ancho: 1180, alto: 820, arriba: 24 })],
  ['iPad mini de pie', REG.isla({ ancho: 744, alto: 1133, arriba: 24 })]
];
casos.forEach(([nom, ap]) => {
  ok(!!ap, nom + ': hay isla');
  if (!ap) return;
  const f = REG.fila(ap);
  ok(!!f, nom + ': la fila de Los 4 cabe en la isla');
  if (!f) return;
  const fo = f.forma, c = f.cara, tipo = ap.tipo === 'ipad' ? 'ipad' : 'iphone';
  ok(c === REG.FILA4.cara[tipo], nom + ': cada uno mide FILA4.cara (' + c + ' pt)');
  ok(f.puntos.length === 4 && f.puntos.every((p) => p.x - c / 2 >= fo.x + 4 && p.x + c / 2 <= fo.x + fo.w - 4 && p.y - c / 2 >= fo.y && p.y + c / 2 <= fo.y + fo.h), nom + ': los 4 van adentro de lo negro, con aire');
  ok(f.linea.y + f.linea.h <= fo.y + fo.h, nom + ': la línea del estado va adentro de lo negro');
  ok(f.puntos.every((p, i) => i === 0 || p.x - f.puntos[i - 1].x >= c), nom + ': ninguno tapa al de al lado');
  ok(fo.x >= REG.MARGEN - 0.01 && fo.x + fo.w <= ap.ancho - REG.MARGEN + 0.01, nom + ': la isla no se sale de la pantalla');
  if (tipo === 'iphone' && !ap.virtual) ok(f.puntos.every((p) => p.y - c / 2 >= ap.isla.y + ap.isla.h), nom + ': nunca encima de la cámara (la fila cuelga debajo)');
  // 3. Nunca detrás de la barra: la barra de arriba del inicio (top = max(14, arriba + 6) + banda) empieza debajo de la isla
  const barra = Math.max(14, ap.arriba + 6) + REG.bandaFila(ap);
  ok(barra >= fo.y + fo.h + REG.FILA4.bajo - 0.01, nom + ': la barra de arriba baja hasta debajo de la isla (' + barra.toFixed(1) + ' ≥ ' + (fo.y + fo.h + REG.FILA4.bajo).toFixed(1) + ')');
});
ok(REG.fila({ tipo: 'ipad', ancho: 180, arriba: 24, isla: { x: 58, y: 3, w: 64, h: 18 } }) === null, 'si no cabe, fila() da null (Los 4 se quedan en la barra, a la vista)');

// 3b. La capa: por encima de toda barra de la página
const ini = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8'), nav = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8');
const zDe = (sel) => { const out = []; const re = new RegExp(sel.replace(/[.#[\]"=]/g, '\\$&') + '[^{]*\\{[^}]*?z-index:\\s*(\\d+)', 'g'); let m; while ((m = re.exec(ini))) out.push(+m[1]); return out; };
const barras = ['.ini-arriba', '.tb-barra', '#tb-hora', '.pob-arch', '.ajustes'];
const zs = barras.flatMap(zDe);
ok(zs.length >= barras.length, 'se encontraron las capas de las barras del inicio (' + zs.join(', ') + ')');
const base = +((nav.match(/var CAPA = \{[^}]*base:\s*(\d+)/) || [])[1] || 0);
ok(base > 0, 'se encontró la capa base de sa-nav (' + base + ')');
ok(REG.CAPA && REG.CAPA.los4 > Math.max(...zs, base + 10), 'la capa de Los 4 (CAPA.los4 = ' + (REG.CAPA && REG.CAPA.los4) + ') va por encima de toda barra (' + Math.max(...zs, base + 10) + ')');

// 4. El código
const isla = fs.readFileSync(path.join(R, 'js/alma-isla.js'), 'utf8');
ok(/var CAPA = REG\.CAPA\.los4;/.test(isla) && /z-index: " \+ CAPA \+ "/.test(isla), 'la isla usa la capa con nombre (REG.CAPA.los4)');
ok(!/\.isla4[^"]*\{[^"]*z-index:\s*\d{3,}/.test(isla), 'ningún z-index suelto en la isla: va CAPA');
ok(/function reposoForma\(\)[^\n]*REG\.fila|filaAhora\(\)[\s\S]{0,80}f\.forma/.test(isla) && !/ponerForma\(REG\.formaReposo/.test(isla), 'una sola forma de reposo (reposoForma, con REG.fila)');
ok(/fi \? fi\.puntos\[i\]/.test(isla), 'Los 4 se sientan en los puntos de REG.fila');
ok(/\.isla4\.fila \.i4-k \{[^"]*transform: none/.test(isla), 'en la fila el dibujo no se escala con transform (nítido a su tamaño)');
ok(!/backdrop-filter|filter:\s*blur/.test(isla), 'la isla no lleva vidrio ni desenfoque');
ok(/if \(!S\.actual && filaAhora\(\) && typeof S\.h\.sesiones === "function"\) \{ try \{ S\.h\.sesiones\(\); \}/.test(isla) && /sesiones: abrirSesiones/.test(ini), 'tocar a Los 4 (la fila, sin aviso) abre sus pestañas (Sesiones de los 4)');
ok(/html\.isla-libre \{ --arr-top:/.test(ini), 'el inicio baja su barra de arriba con --isla-banda');

if (fallo) { console.log('Los 4 tienen que verse grandes, nítidos y adentro de la isla (Decisión 077): corrige lo de arriba.'); process.exit(1); }
console.log('OK · Los 4 grandes y a la vista en la isla');
