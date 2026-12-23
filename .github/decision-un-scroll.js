/* La tarjeta de decisión tiene UN solo scroll y nada tapa su texto (Juan, 17-dic-2026, con la captura del Centro de mando:
   «todo el scrolling de esta sección… se queda atorado y hay diferentes layers, el texto pasa atrás de otro cuadro»).
   La causa: el pie con A · B · C y los botones iba pegado abajo (position:sticky) con un degradado casi opaco, y el texto
   de la tarjeta («Si dices sí», «Lo que dijo Alma») pasaba por detrás; la tarjeta era de vidrio (backdrop-filter) dentro de
   la lista que se desplaza, y un touchmove no pasivo en el documento (el del anillo) frenaba cada movimiento del dedo.
   Revisa en js/sa-nav.js:
   1. ninguna regla de la tarjeta de decisión (.san-pv-dec, .san-pv-pie, .san-pv-ctx, .san-pv-sn, .san-pv-habla) usa
      position:sticky/fixed ni overflow auto/scroll (nada pegado a medias, nada de scroll dentro del scroll);
   2. la tarjeta abierta no es de vidrio (sin backdrop-filter mientras se desplaza);
   3. la lista (.san-pend-l) es el único scroll: con overscroll-behavior:contain (no se queda atorada al llegar al final ni
      arrastra la página de atrás) y min-height:0;
   4. ningún touchmove del documento es no pasivo.
   Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md). node .github/decision-un-scroll.js */
const fs = require('fs'), path = require('path');
const NAV = fs.readFileSync(path.join(__dirname, '..', 'js', 'sa-nav.js'), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const reglas = (NAV.match(/\.san-scope [^{"']*\{[^}]*\}/g) || []).map(r => ({ sel: r.slice(0, r.indexOf('{')), cuerpo: r.slice(r.indexOf('{') + 1, -1) }));
const deLaTarjeta = reglas.filter(r => /san-pv-(dec|pie|ctx|sn|habla)\b/.test(r.sel));
ok(deLaTarjeta.length >= 6, '0. encontré las reglas de la tarjeta de decisión (' + deLaTarjeta.length + ')');
const pegadas = deLaTarjeta.filter(r => /position\s*:\s*(sticky|fixed)/.test(r.cuerpo));
ok(!pegadas.length, '1. nada pegado (sticky/fixed) en la tarjeta de decisión' + (pegadas.length ? ': ' + pegadas.map(r => r.sel.trim()).join(' · ') + ' — deja el pie en el flujo, debajo del contexto' : ''));
const scrolls = deLaTarjeta.filter(r => /overflow(-y)?\s*:\s*(auto|scroll)/.test(r.cuerpo));
ok(!scrolls.length, '1. ningún scroll dentro de la tarjeta' + (scrolls.length ? ': ' + scrolls.map(r => r.sel.trim()).join(' · ') + ' — la que se desplaza es la lista (.san-pend-l)' : ''));
const dec = reglas.filter(r => /\.san-pc\.san-pv-dec\s*$/.test(r.sel)).map(r => r.cuerpo).join(';');
ok(/(^|;)backdrop-filter\s*:\s*none/.test(dec) && !/(^|;)backdrop-filter\s*:\s*(?!none)/.test(dec) && /background\s*:\s*#[0-9A-F]{6}/i.test(dec), '2. la tarjeta abierta es sólida, no de vidrio (backdrop-filter:none)');
const lista = reglas.filter(r => /^\.san-scope \.san-pend-l\s*$/.test(r.sel))[0];
ok(lista && /overscroll-behavior\s*:\s*contain/.test(lista.cuerpo) && /min-height\s*:\s*0/.test(lista.cuerpo) && /overflow\s*:\s*auto/.test(lista.cuerpo), '3. la lista es el único scroll, con overscroll-behavior:contain y min-height:0');
ok(/var pasivo = ev === "touchmove";/.test(NAV) && /passive: pasivo \}/.test(NAV), '4. el touchmove del anillo va pasivo');
ok(!/["']touchmove["'][^\n]{0,400}passive:\s*false/.test(NAV), '4. ningún touchmove no pasivo en js/sa-nav.js');
if (fallo) { console.log('::error::la tarjeta de decisión: hay fallas'); process.exit(1); }
console.log('OK la tarjeta de decisión, un solo scroll');
