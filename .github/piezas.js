/* UNA PIEZA POR COSA. Decisión 136 (docs/decisiones/136-una-pieza-por-cosa.md). Juan, 18-dic-2026: «Los mismos Cuatro
   Fantásticos que vemos en el navegador, en el área de fotos, en la isla, en el Centro de mando: exactamente los mismos en todas las
   pantallas. Cada uno con su personalidad, características y color, pero unificar diseño. Unificar botones y cosas
   importantes: Record, Send, Los 4, la roca de Alma». Esta revisión cuida:
   1. La fuente: ds/tokens/piezas.json es la única; los bloques PIEZAS de js/alma-cuatro-colores.js y js/sa-nav.js salen de
      ella (tools/piezas-generar.js --revisar) y Los 4 de la pieza son los de siempre (AlmaCuatroColores = SAPiezas.colores).
   2. La escala común y la roca: pequeño < mediano < grande, el toque de 44 y cada uso de la roca en la escala es un tamaño
      de ds/tokens/roca.json (la roca entra a la escala sin cambiar su dibujo); SAPiezas.roca usa SANav.roca.
   3. La pieza de Los 4 (SAPiezas.los4) con un DOM de mentira: su dibujo es la chispa, su caja es la de la escala, cada uno
      de los 6 estados se ve como dice piezas.json (en cola: más chico, tenue y con su aro punteado) y con reducir
      movimiento queda quieta.
   4. Ninguna pantalla pinta a Los 4 sin la isla, salvo las de esta lista cerrada (absorbe el paso 6 de .github/los4-isla.js).
   5. Nadie copia el dibujo de Los 4: un punto redondo con el color de uno de Los 4 (o la estrella vieja del Mapa) fuera de su
      pieza falla. Variantes aceptadas (lista cerrada): solo el organigrama de Tu equipo. Se prueba con dobles: una copia de
      mentira tiene que fallar y la pieza tiene que pasar.
   Uso: node .github/piezas.js */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const GEN = require(path.join(R, 'tools/piezas-generar.js'));
const T = GEN.tokens(), ROCA = JSON.parse(leer('ds/tokens/roca.json'));

/* 1 · la fuente */
const genOk = GEN.ARCHIVOS.every((f) => { try { return GEN.conBloque(leer(f), T, f) === leer(f); } catch (e) { return false; } });
ok(genOk, '1 · los bloques PIEZAS de ' + GEN.ARCHIVOS.join(' y ') + ' salen de ds/tokens/piezas.json' + (genOk ? '' : ': corre «node tools/piezas-generar.js»'));
ok(!/"los4"/.test(leer('js/sa-nav.js').slice(leer('js/sa-nav.js').indexOf(GEN.INI), leer('js/sa-nav.js').indexOf(GEN.FIN))), '1 · sa-nav no lleva los colores de Los 4 (viven en un solo archivo de la web)');

/* un DOM de mentira para correr la pieza */
function falsoDoc() {
  const hechos = {};
  const nodo = (tag) => {
    const n = { tagName: tag, hijos: [], attrs: {}, className: '', innerHTML: '', textContent: '', props: {},
      style: { setProperty(k, v) { n.props[k] = String(v); } },
      setAttribute(k, v) { n.attrs[k] = String(v); }, getAttribute(k) { return k in n.attrs ? n.attrs[k] : null; },
      appendChild(h) { n.hijos.push(h); if (h.id) hechos[h.id] = h; return h; },
      classList: { contains: (c) => (' ' + n.className + ' ').includes(' ' + c + ' ') },
      querySelector(sel) { if (sel === '.sap-aro') { return n._aro || (n._aro = { className: (n.innerHTML.match(/<b class="([^"]+)"/) || [])[1] || '' }); } return null; } };
    return n;
  };
  return { createElement: nodo, getElementById: (id) => hechos[id] || null, head: nodo('head'), documentElement: Object.assign(nodo('html'), { style: { setProperty() {} } }) };
}
const doc = falsoDoc(), w = { document: doc };
new Function('window', leer('js/alma-cuatro-colores.js'))(w);
const P = w.SAPiezas || {}, C = w.AlmaCuatroColores || {};
ok(P.colores === C && C.roles && JSON.stringify(C.roles) === JSON.stringify(T.los4.roles) && JSON.stringify(C.claros) === JSON.stringify(T.los4.claro) && JSON.stringify(C.universo) === JSON.stringify(GEN.bloqueJS && JSON.parse(JSON.stringify(T.los4.universo))),
  '1 · Los 4 de la pieza son los de siempre: AlmaCuatroColores es SAPiezas.colores y sus colores y su mini universo salen de piezas.json');

/* 2 · la escala común y la roca */
const E = T.escala;
ok(E.pequeno < E.mediano && E.mediano < E.grande && E.grande >= 44 && E.toque === 44 && E.pildora_alto >= 32 && E.pildora_alto <= E.toque, '2 · la escala común: pequeño ' + E.pequeno + ' < mediano ' + E.mediano + ' < grande ' + E.grande + ', píldora de ' + E.pildora_alto + ' y 44 de toque');
const usos = []; Object.keys(T.roca.escala).forEach((k) => Object.keys(T.roca.escala[k]).forEach((u) => usos.push([k, u, T.roca.escala[k][u]])));
const malRoca = usos.filter(([, u, v]) => ROCA.tamanos[u] !== v);
ok(['pequeno', 'mediano', 'grande'].every((k) => T.roca.escala[k]) && !malRoca.length, '2 · la roca entra a la escala sin cambiar su dibujo: cada uso es un tamaño de roca.json' + (malRoca.length ? ' (no coinciden: ' + malRoca.map((x) => x[1]).join(', ') + ')' : ' (' + usos.map((x) => x[0] + '·' + x[1] + ' ' + x[2]).join(', ') + ')'));
const maxDe = (k) => Math.max(...Object.values(T.roca.escala[k])), minDe = (k) => Math.min(...Object.values(T.roca.escala[k]));
ok(maxDe('pequeno') < minDe('mediano') && maxDe('mediano') < minDe('grande'), '2 · la roca crece con la escala (pequeño < mediano < grande)');
const nav = leer('js/sa-nav.js');
ok(/SAP\.roca = function \(el, o\) \{ return w\.SANav\.roca\(el,/.test(nav) && /function piezaRocaTam\(t\)/.test(nav), '2 · SAPiezas.roca pone la misma piedra de SANav.roca, con un tamaño de la escala');

/* 3 · la pieza de Los 4 */
const ES = T.estados, NOMBRES = Object.keys(ES).filter((k) => k !== '_' && k !== 'aro');
ok(JSON.stringify(NOMBRES) === JSON.stringify(['descansa', 'en_cola', 'trabaja', 'te_toca', 'listo', 'trabado']) && P.los4 && JSON.stringify(P.los4.estados()) === JSON.stringify(NOMBRES), '3 · los 6 estados de la pieza: ' + NOMBRES.join(', '));
ok(ES.en_cola.escala < ES.descansa.escala && ES.en_cola.opacidad < 1 && ES.en_cola.punteado && ES.en_cola.aro === 'propio' && ES.trabaja.borde && !ES.descansa.borde && ES.te_toca.late > 0,
  '3 · en cola se ve distinto de parado (más chico, tenue y con su aro punteado) y solo trabajando enciende su borde de partículas');
const malP = [];
NOMBRES.forEach((est) => ['pequeno', 'mediano', 'grande'].forEach((tam) => ['coordinador', 'azul', 'cuatro-amarillo'].forEach((rol) => [false, true].forEach((claro) => {
  const el = P.los4(rol, { tam, estado: est, claro }), e = ES[est], r = el.getAttribute('data-rol');
  const aro = e.aro === 'propio' ? (claro ? T.los4.claro[r] : T.los4.roles[r][3]) : e.aro;
  const bien = el.getAttribute('data-estado') === est && el.props['--sap-t'] === E[tam] + 'px' && el.props['--sap-k'] === String(e.escala) && el.props['--sap-o'] === String(e.opacidad) &&
    el.props['--sap-aro'] === (aro || 'transparent') && /<svg viewBox=/.test(el.innerHTML) && /<polygon points=/.test(el.innerHTML) && (el.className.includes('claro') === claro) && /^-\d+ms$/.test(el.props['--sap-fase']);
  if (!bien) malP.push(rol + ' ' + tam + ' ' + est + (claro ? ' claro' : ''));
}))));
ok(!malP.length, '3 · la pieza dibuja la chispa en su caja de la escala, con el estado de piezas.json (72 combinaciones)' + (malP.length ? ': fallan ' + malP.slice(0, 5).join(', ') : ''));
const alias = { trabajando: 'trabaja', toca: 'te_toca', cola: 'en_cola', apagado: 'trabado', raro: 'descansa' };
ok(Object.keys(alias).every((k) => P.los4('verde', { estado: k }).getAttribute('data-estado') === alias[k]) && P.los4('verde').props['--sap-t'] === E.pequeno + 'px', '3 · lee los estados de las pantallas (trabajando, toca, cola, apagado) y sin estado ni tamaño es pequeña y descansa');
const css = (doc.getElementById('sap-los4-css') || {}).textContent || '';
ok(/@media \(prefers-reduced-motion: reduce\)\{\.sap-los4 \.sap-aro\.late\{animation:none\}/.test(css) && /\.sap-los4\[data-estado=trabaja\] \.c4-rim\{opacity:1\}/.test(css) && !/filter|blur/.test(css), '3 · con reducir movimiento queda quieta; trabajando enciende su borde; sin desenfoque ni filtros');

/* 4 · ninguna pantalla pinta a Los 4 sin la isla (antes: paso 6 de .github/los4-isla.js) */
const SIN_ISLA = {
  'js/alma-cuatro-colores.js': 'su fuente (los colores, la chispa y la pieza)',
  'js/alma-organigrama.js': 'Tu equipo: el organigrama dibuja a Los 4 como esferas del mapa, no salen a trabajar',
  'js/sa-esfera.js': 'la esfera de encargo: la pieza de quien la tiene, quieta en su píldora',
  'js/alma-cuatro-mapa.js': 'el Mapa del Coordinador (Decisión 079): la pieza de cada uno en su fila, quieta en su lugar',
  'alma/los4.html': 'Sesiones de Los 4: la pieza en la tarjeta de cada uno (no salen a trabajar)',
  'alma/base-los4.html': 'la Base de Los 4 (Decisión 083): la pieza de quien se trabó',
  'alma/progreso.html': 'Progreso de cada pedido: Los 4 son los puntos de la línea de tiempo de cada pedido, quietos en su lugar (Decisión 100)'
};
const archivos = [];
(function andar(dir) {
  for (const n of fs.readdirSync(path.join(R, dir))) {
    if (/^(node_modules|\.git|\.github|docs|specs|kits|tools|pruebas)$/.test(n)) continue;
    const f = path.join(dir, n), st = fs.statSync(path.join(R, f));
    if (st.isDirectory()) { andar(f); continue; }
    if (/\.(html|js)$/.test(n)) archivos.push(f.split(path.sep).join('/'));
  }
})('.');
const usaLos4 = (s) => /AlmaCuatroColores|SAPiezas\.los4/.test(s);
const fuera = archivos.filter((f) => { const s = leer(f); return usaLos4(s) && !/AlmaIslaReglas|AlmaIsla\./.test(s) && !SIN_ISLA[f]; });
ok(!fuera.length, '4 · Los 4 salen de la isla: ' + (fuera.length ? fuera.join(', ') + ' los pinta sin AlmaIslaReglas (casa / salir / volver) ni AlmaIsla: ponlos con esa pieza' : 'toda pantalla que los pinta pasa por la isla o está en la lista cerrada'));
const viejas = Object.keys(SIN_ISLA).filter((f) => !fs.existsSync(path.join(R, f)) || !usaLos4(leer(f)));
ok(!viejas.length, '4 · la lista cerrada no guarda nombres viejos' + (viejas.length ? ': sácale ' + viejas.join(', ') : ''));

/* 5 · nadie copia el dibujo de Los 4 */
const VARIANTES = { 'js/alma-organigrama.js': 'Tu equipo: el planeta de Los 4 en el organigrama es un mapa de esferas (Decisión 053), no la pieza' };
const COLOR4 = /background(?:-color)?\s*:\s*(?:var\(--(?:cuatro-(?:naranja|verde|azul|amarillo|blanco|claro-[a-z]+|halo-[a-z]+|nucleo-[a-z]+)|col|rol|marca)\b|radial-gradient\([^;]*var\(--cuatro-)/;
const ESTRELLA_VIEJA = /M0,-44 C5,-8 8,-5 44,0/;
function copias(nombre, s) {
  if (VARIANTES[nombre] || nombre === 'js/alma-cuatro-colores.js') return [];
  if (!/cuatro|AlmaCuatroColores|SAPiezas|Los 4/i.test(s)) return [];
  const out = [], re = /([^{}"'\n]{1,160})\{([^{}]*)\}/g; let m;
  while ((m = re.exec(s))) if (/border-radius\s*:\s*50%/.test(m[2]) && COLOR4.test(m[2])) out.push(m[1].trim().slice(-60));
  if (ESTRELLA_VIEJA.test(s)) out.push('la estrella vieja del Mapa');
  return out;
}
/* los dobles: una copia de mentira tiene que fallar y la pieza tiene que pasar */
const DOBLES = [
  ['js/x-copia.js', "'.p { width: 8px; height: 8px; border-radius: 50%; background: var(--cuatro-azul); }' // Los 4", 1],
  ['alma/x.html', '<style>.pt { width: 12px; height: 12px; border-radius: 50%; flex: none; background: var(--col); }</style><script>AlmaCuatroColores.punto("azul")</script>', 1],
  ['js/x-mapa.js', "var E = '<path d=\"M0,-44 C5,-8 8,-5 44,0 C8,5Z\"/>'; // cuatro", 1],
  ['js/x-pieza.js', "el.appendChild(SAPiezas.los4('azul', { tam: 'pequeno', estado: 'trabaja' }));", 0],
  ['js/alma-organigrama.js', "'.ov-pl i { border-radius: 50%; background: var(--cuatro-azul); }' // cuatro", 0]
];
const malD = DOBLES.filter(([n, s, esp]) => (copias(n, s).length > 0) !== !!esp);
ok(!malD.length, '5 · dobles: una copia de mentira falla, la pieza y la variante aceptada pasan' + (malD.length ? ' (no: ' + malD.map((d) => d[0]).join(', ') + ')' : ''));
ok(Object.keys(VARIANTES).length === 1 && VARIANTES['js/alma-organigrama.js'], '5 · variantes aceptadas, lista cerrada: solo el organigrama de Tu equipo');
const hall = [];
archivos.forEach((f) => { const c = copias(f, leer(f)); if (c.length) hall.push(f + ' (' + c.join('; ') + ')'); });
ok(!hall.length, '5 · nadie copia el dibujo de Los 4: ' + (hall.length ? hall.join(', ') + ': ponlos con SAPiezas.los4(rol, { tam, estado, claro })' : 'todos salen de su pieza'));

if (fallo) process.exit(1);
