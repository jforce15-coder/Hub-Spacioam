/* La ruta de la roca (Hub #1209 T1, docs/specs/roca-lenguaje-corporal.md §2-§4): en la conversación la roca viaja por la
   línea (las 8 posiciones del borde, en el sentido del reloj) en cada cambio de tema, flota según la energía y, al
   despedirse, vuelve a casa paso a paso. Revisa, sin navegador, las funciones puras de js/sa-nav.js:
   1. rocaSiguiente: el siguiente desde cada lugar; del centro a ml o mr; salto de 2 solo en la fila de arriba (tl) y la de
      abajo (br); hacia arriba, de a 1.
   2. rocaPasoACasa: a casa por el lado más corto, de a un punto, en la app (casa = centro) y en la web (casa = abajo al centro).
   3. rocaCambioDeTema y rocaDespedida: lo que Alma dice, detectado y no detectado.
   4. rocaTrayecto: cada estilo empieza en A y termina en B, sin saltos; el Carril se pasa un poco y frena.
   5. rocaViaje y rocaEstilo: con reducir movimiento no hay viaje (0 ms, sin cometa); energía 0 → Carril o Flotar (los demás
      estilos, el tema y el choque los revisa .github/roca-estilos.js).
   7. rocaPrimerEje: del centro al chat o al tablero va por las líneas (de lado y luego abajo; al volver, al revés).
   6. El viaje está conectado: los tokens viajes en roca.json, SANav.rocaEnergia desde nivel_weebo, la piedra lo sigue.
   8. En la llamada (Hub #1212): el tablero de la llamada (escena con libres) no ancla la roca; viaja solo por los lugares que
      el tablero deja libres y vuelve a su lugar del tablero; un tema de otra categoría es cambio de tema; dos cambios en
      menos de tema_min_ms dan un solo viaje; el flote crece con el diámetro y la llamada empieza con energía 1.
   node .github/roca-ruta.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=js/sa-nav.js::' + m); fallo = 1; } };
const NAV = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8');
function fn(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;   // una sola
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return new Function(NAV.slice(i, k + 1) + '; return ' + nombre + ';')();
}
const T = JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8')), VJ = T.viajes;
const LINEA = ['tl', 'tc', 'tr', 'mr', 'br', 'bc', 'bl', 'ml'];
const FILA = { tl: 0, tc: 0, tr: 0, ml: 1, cc: 1, mr: 1, bl: 2, bc: 2, br: 2 };   // 0 arriba · 1 medio · 2 abajo

/* 1 · el siguiente */
const sig = fn('rocaSiguiente');
ok(typeof sig === 'function', '1 · sa-nav.js tiene una sola rocaSiguiente');
if (sig) {
  const QUIERE = { tl: ['tc', 'tr'], tc: ['tr'], tr: ['mr'], mr: ['br'], br: ['bc', 'bl'], bc: ['bl'], bl: ['ml'], ml: ['tl'], cc: ['ml', 'mr'] };
  Object.keys(QUIERE).forEach((p) => {
    const vistos = new Set([0, .1, .3, .49, .5, .7, .99].map((a) => sig(p, a)));
    ok([...vistos].every((x) => QUIERE[p].includes(x)) && QUIERE[p].every((x) => vistos.has(x)), `1 · desde ${p} va a ${QUIERE[p].join(' o ')} (${[...vistos].join(', ')})`);
  });
  let mal = [];
  Object.keys(QUIERE).forEach((p) => [0, .25, .5, .75, .99].forEach((a) => {
    const b = sig(p, a), ip = LINEA.indexOf(p), ib = LINEA.indexOf(b);
    if (ip >= 0 && (ib - ip + 8) % 8 === 2 && !(p === 'tl' || p === 'br')) mal.push(p + '→' + b);   // salto de 2 fuera de arriba/abajo
    if (FILA[b] < FILA[p] && (ip < 0 || (ib - ip + 8) % 8 !== 1)) mal.push(p + '↑' + b);            // hacia arriba, de a 1
  }));
  ok(!mal.length, '1 · salta 2 solo arriba (tl) y abajo (br); hacia arriba, de a 1' + (mal.length ? ': ' + mal.join(' ') : ''));
  ok(sig('tl', .2) === 'tr' && sig('tl', .8) === 'tc' && sig('br', .2) === 'bl' && sig('br', .8) === 'bc', '1 · el salto de 2 sale la mitad de las veces (azar < .5)');
  /* ocho cambios de tema seguidos desde el centro recorren la línea en el sentido del reloj, sin salirse */
  let p = 'cc', paso = 0, fuera = 0; const visto = [];
  for (let i = 0; i < 16; i++) { const b = sig(p, (i * .37) % 1); if (!LINEA.includes(b)) fuera++; visto.push(b); p = b; paso++; }
  ok(!fuera && paso === 16, '1 · desde el centro entra a la línea y no sale de ella (' + visto.slice(0, 8).join(' ') + ' …)');
}

/* 2 · a casa por el lado más corto */
const casa = fn('rocaPasoACasa');
ok(typeof casa === 'function', '2 · sa-nav.js tiene una sola rocaPasoACasa');
if (casa) {
  const camino = (p, c) => { const r = [p]; for (let i = 0; i < 12 && p !== c; i++) { p = casa(p, c); if (!p) break; r.push(p); } return r; };
  ok(casa('cc', 'cc') === null && casa('bc', 'bc') === null, '2 · en casa no se mueve (null)');
  /* app: casa = centro */
  [['tc', 'tc cc'], ['ml', 'ml cc'], ['tl', 'tl ml cc'], ['tr', 'tr mr cc'], ['br', 'br bc cc'], ['bl', 'bl bc cc']].forEach(([p, q]) =>
    ok(camino(p, 'cc').join(' ') === q, `2 · app: de ${p} a casa (centro) = ${q} (${camino(p, 'cc').join(' ')})`));
  /* web: casa = abajo al centro */
  [['cc', 'cc bc'], ['bl', 'bl bc'], ['br', 'br bc'], ['ml', 'ml bl bc'], ['mr', 'mr br bc'], ['tl', 'tl ml bl bc'], ['tr', 'tr mr br bc']].forEach(([p, q]) =>
    ok(camino(p, 'bc').join(' ') === q, `2 · web: de ${p} a casa (abajo al centro) = ${q} (${camino(p, 'bc').join(' ')})`));
  let largo = 0;
  LINEA.forEach((p) => { const c = camino(p, 'bc'), ip = LINEA.indexOf(p), ih = LINEA.indexOf('bc'), corto = Math.min((ih - ip + 8) % 8, (ip - ih + 8) % 8); if (c.length - 1 !== corto) largo++; });
  ok(!largo, '2 · web: desde cualquier punto de la línea llega por el lado más corto, de a un punto');
  let esquina = 0;
  ['tl', 'tr', 'bl', 'br'].forEach((p) => ['cc', 'bc', 'tc'].forEach((c) => { const s = casa(p, c); if (s && !/^(tc|mr|bc|ml)$/.test(s)) esquina++; }));
  ok(!esquina, '2 · una esquina pasa primero por el medio de al lado');
}

/* 3 · cambio de tema y despedida en lo que dice Alma */
const tema = fn('rocaCambioDeTema'), adios = fn('rocaDespedida');
ok(typeof tema === 'function' && typeof adios === 'function', '3 · sa-nav.js tiene una sola rocaCambioDeTema y una sola rocaDespedida');
if (tema) {
  ['Listo. Cambiando de tema, ¿cómo te fue con la reserva?', 'Por cierto, mañana llega un huésped a las 3.', 'Ya quedó. Otra cosa: el lunes viene la limpieza.',
    'Perfecto. Y sobre la factura de la luz, ya la pagué.', 'OTRA COSA, mañana hay junta.', 'Bueno, en otro tema: la reunión se movió.']
    .forEach((t) => ok(tema(t) === true, '3 · detecta el cambio de tema: «' + t + '»'));
  ['¿Necesitas otra cosa?', 'Me gusta la playa y sobre todo el mar.', 'Lo dejé en la mesa.', 'Te lo cierto mañana.', '', null]
    .forEach((t) => ok(tema(t) === false, '3 · no es cambio de tema: «' + t + '»'));
}
if (adios) {
  ['Listo, Juan. ¡Hasta luego!', 'Que descanses.', 'Adiós, cuídate mucho.', 'Nos vemos mañana.', 'Que tengas buen día.']
    .forEach((t) => ok(adios(t) === true, '3 · detecta la despedida: «' + t + '»'));
  ['Hola, ¿cómo estás?', 'Ya quedó la reserva.', 'Por cierto, mañana llega un huésped.', '']
    .forEach((t) => ok(adios(t) === false, '3 · no es despedida: «' + t + '»'));
}

/* 4 · la trayectoria empieza en A y termina en B */
const tray = fn('rocaTrayecto');
ok(typeof tray === 'function', '4 · sa-nav.js tiene una sola rocaTrayecto');
if (tray) {
  const casos = [[{ x: 60, y: 120 }, { x: 330, y: 120 }], [{ x: 330, y: 120 }, { x: 330, y: 420 }], [{ x: 195, y: 360 }, { x: 60, y: 420 }], [{ x: 330, y: 760 }, { x: 60, y: 760 }]];
  ['flotar', 'carril'].forEach((e) => {
    const o = Object.assign({ k: 1 }, VJ[e]);
    casos.forEach(([A, B]) => {
      const a = tray(e, A, B, 0, o), b = tray(e, A, B, 1, o);
      const ini = Math.hypot(a.x - A.x, a.y - A.y) < .01 && Math.abs(a.rot) < .01 && Math.abs(a.sx - 1) < .001 && Math.abs(a.sy - 1) < .001;
      const fin = Math.hypot(b.x - B.x, b.y - B.y) < .01 && Math.abs(b.rot) < .01 && b.sx === 1 && b.sy === 1;
      let salto = 0, pv = a; for (let i = 1; i <= 200; i++) { const q = tray(e, A, B, i / 200, o); if (Math.hypot(q.x - pv.x, q.y - pv.y) > 30 || ![q.x, q.y, q.rot, q.sx, q.sy].every(isFinite)) salto++; pv = q; }
      ok(ini && fin && !salto, `4 · ${e}: empieza en A (${A.x},${A.y}) y termina en B (${B.x},${B.y}), sin saltos`);
    });
  });
  const A = { x: 60, y: 120 }, B = { x: 330, y: 120 }, fl = Object.assign({ k: 1 }, VJ.flotar), ca = Object.assign({ k: 1 }, VJ.carril);
  ok(tray('flotar', A, B, .5, fl).y < A.y - 5 && tray('flotar', A, B, .5, fl).rot > 0, '4 · Flotar sube y se inclina hacia donde va');
  let pasa = 0; for (let i = 0; i <= 100; i++) pasa = Math.max(pasa, tray('carril', A, B, i / 100, ca).x - B.x);
  ok(pasa > 2 && pasa <= VJ.carril.pasa + .5 && tray('carril', A, B, .5, ca).y === A.y, '4 · Carril va recto por la línea, se pasa un poco (' + pasa.toFixed(1) + ' px) y frena');
  ok(tray('zigzag', A, B, 1, {}).x === B.x, '4 · un estilo que aún no existe viaja como Flotar (punto de extensión: la tabla TR)');
}

/* 5 · cuánto dura, con cometa o no, y reducir movimiento */
const viaje = fn('rocaViaje'), estilo = fn('rocaEstilo');
ok(typeof viaje === 'function' && typeof estilo === 'function', '5 · sa-nav.js tiene una sola rocaViaje y una sola rocaEstilo');
if (viaje && VJ) {
  const rm = viaje('carril', 300, 2, 2, true, VJ);
  ok(rm.ms === 0 && rm.cola === false, '5 · con reducir movimiento no hay viaje: cambia de lugar sin animación y sin cometa');
  const c0 = viaje('carril', 300, 1, 0, false, VJ), f0 = viaje('flotar', 300, 1, 0, false, VJ), f3 = viaje('flotar', 300, 1, 3, false, VJ);
  ok(c0.ms > 0 && c0.cola === true && f0.cola === false, '5 · el Carril deja cometa; Flotar no');
  ok(f3.ms < f0.ms && f3.k > f0.k, '5 · más energía: viaja más rápido y un poco más alto (' + f0.ms + ' → ' + f3.ms + ' ms)');
  ok(VJ.cola.px <= 70 && VJ.cola.ms <= 300, '5 · la cola del cometa es corta (≤ 70 px, ' + VJ.cola.ms + ' ms): nunca una línea');
}
if (estilo && VJ) {
  const n = { carril: 0, flotar: 0 }; for (let i = 0; i < 100; i++) n[estilo(0, i / 100, VJ.estilos)]++;
  ok(n.carril === 75 && n.flotar === 25, '5 · energía 0: Carril 75 % y Flotar 25 % (' + n.carril + ' / ' + n.flotar + ')');
  ok([1, 2, 3].every((e) => [0, .1, .5, .9, .99].every((a) => VJ.estilos[e].some((f) => f[0] === estilo(e, a, VJ.estilos)))), '5 · energía 1 a 3: sale de su fila de la tabla (los estilos de T2 los revisa .github/roca-estilos.js)');
  ok(estilo(9, .5, VJ.estilos) === estilo(3, .5, VJ.estilos) && estilo(-2, .1, VJ.estilos) === 'carril', '5 · una energía fuera de 0-3 se acota');
}

/* 6 · conectado de verdad */
ok(VJ && /^(achica|quieta)$/.test(VJ.grande) && VJ.energia && VJ.energia.flote_px.length === 4 && VJ.energia.flote_pct.length === 4 && VJ.energia.flote_s.length === 4 && VJ.pausa_casa_ms >= 300,
  '6 · roca.json tiene viajes (grande «achica» o «quieta», energía 0-3 para el flote, pausa entre pasos de vuelta a casa)');
ok(/"viajes":\{/.test(NAV), '6 · el bloque ROCA de sa-nav lleva los viajes (node tools/roca-generar.js)');
ok(/rocaEnergia: function \(n\)/.test(NAV) && /SANav\.rocaEnergia\(PP\.vivo\.weebo\)/.test(fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8')) &&
  /nivel_weebo: function \(p\) \{[^\n]*rocaEnergia\(p && p\.nivel\)/.test(fs.readFileSync(path.join(R, 'js/alma-voz.js'), 'utf8')),
  '6 · la energía llega a la roca: SANav.rocaEnergia desde el evento personalidad (app) y nivel_weebo (web)');
ok(/addMsg\(x, "a"\); viajeOye\(x\);/.test(NAV) && /function viajeOye\(x\) \{[^\n]*viajeTemaDe\(x\)[^\n]*rocaDespedida\(x\)/.test(NAV) && /function viajeTemaDe\(x\) \{[^\n]*rocaCambioDeTema\(x\)/.test(NAV), '6 · lo que dice Alma pasa por viajeOye (despedirse gana a cambiar de tema)');
ok(/viajePaso\(rt\);\s*\n(\s*siestaPaso\(rt\);\s*\n)?(\s*escenaPaso\(rt\);\s*\n)?\s*if \(AL\.vis\) stoneRender\(\);/.test(NAV) && /var r = rocaTrayecto\(an\.estilo/.test(NAV) && /var vj = viajePt\(\); if \(vj\) return vj;/.test(NAV),
  '6 · el viaje se muestrea cuadro a cuadro en la piedra y su lugar entra en stoneTarget');
ok(/rocaEncaje\(aX\.x, aY\.x \+ V\.flote,/.test(NAV), '6 · el flote pasa por rocaEncaje: la roca sigue entera dentro de la pantalla');
ok(/var plan = rocaViaje\(estilo, dist, pts\.length - 1, V\.energia, RM, VJ\)/.test(NAV) && /vivo = \(\(AL\.on && !V\.quieta\) \|\| casa\) && [^\n]*!RM;/.test(NAV) && /va = now < V\.colaHasta && !RM/.test(NAV),
  '6 · reducir movimiento (RM): sin animación, sin flotar y sin cometa');
ok(/function viajePuede\(casa\) \{\s*return (!TP\.pt && )?rocaPuedeViajar\(\{[^\n]*chat: AL\.chat[^\n]*arrastre: stoneDrag \|\| dragging[^\n]*menu: st\.S !== 1/.test(NAV), '6 · no viaja en el chat, arrastrándola ni con el menú abierto (rocaPuedeViajar)');
ok(/function viajeCasa\(\) \{ return AL\.esc \? "cc" : "bc"; \}/.test(NAV), '6 · casa: el centro en la app de Alma (escena), abajo al centro en las demás páginas');
/* 7 · del centro a la esquina por las líneas (Juan, 3-dic-2026) */
const eje = fn('rocaPrimerEje');
ok(typeof eje === 'function', '7 · sa-nav.js tiene una sola rocaPrimerEje');
if (eje) {
  const C = { x: 200, y: 400 }, CC = { x: 200, y: 360 }, BR = { x: 350, y: 780 }, TL = { x: 40, y: 80 };
  ok(eje(CC, BR, C, 40) === 'x', '7 · del centro a abajo a la derecha: primero de lado (cc → mr → br)');
  ok(eje(BR, CC, C, 40) === 'y', '7 · de vuelta al centro: primero sube (br → mr → cc)');
  ok(eje(CC, TL, C, 40) === 'x' && eje(TL, CC, C, 40) === 'y', '7 · igual hacia arriba a la izquierda');
  ok(eje(CC, { x: 200, y: 120 }, C, 40) === null && eje(CC, { x: 220, y: 700 }, C, 40) === null, '7 · si en un eje casi no se mueve, va recta');
  ok(eje(null, BR, C, 40) === null, '7 · sin punto de salida, recta');
}
ok(/function piedraPorLinea\(t, R, dS\) \{[^}]*RM \? null : rocaPrimerEje\(/.test(NAV), '7 · piedraPorLinea usa rocaPrimerEje y, con reducir movimiento, va recta');
ok(/var t = stoneTarget\(\); piedraPorLinea\(t, RS\.chat,/.test(NAV) && /var tn = stoneTarget\(\);[\s\S]{0,400}\) piedraViaje\(tn\);[^\n]*\n\s*else piedraDosTiempos\(tn\);/.test(NAV) && /function piedraViaje\(t\)[\s\S]{0,1200}fc: cm \/ \(plan\.ms \+ cm\)/.test(NAV) && /function piedraDosTiempos\(t\) \{\s*var g = \+\+TP\.gen, R = RS\.inicio,[\s\S]{0,900}piedraPorLinea\(t, R, R\[2\]\)/.test(NAV),
  '7 · al chat (almaChat) y al tablero (escena) va por las líneas (al tablero en dos tiempos, o en la llamada y al colgar con su viaje: nunca cambia de tamaño mientras se mueve)');

/* 8 · en la llamada, con el tablero (Hub #1212) */
function fns(nombres, cual) {
  const src = nombres.map((n) => { const i = NAV.indexOf('function ' + n + '('); if (i < 0) return ''; let j = NAV.indexOf('{', i), c = 0, k = j; for (; k < NAV.length; k++) { if (NAV[k] === '{') c++; else if (NAV[k] === '}' && --c === 0) break; } return NAV.slice(i, k + 1); }).join('\n');
  try { return new Function(src + '; return ' + cual + ';')(); } catch (e) { return null; }
}
const puede = fn('rocaPuedeViajar'), libreSig = fns(['rocaSiguiente', 'rocaSiguienteLibre'], 'rocaSiguienteLibre');
const cambio = fn('rocaTemaCambio'), espera = fn('rocaTemaEspera'), flote = fn('rocaFlotePx');
ok(typeof puede === 'function' && typeof libreSig === 'function' && typeof cambio === 'function' && typeof espera === 'function' && typeof flote === 'function',
  '8 · sa-nav.js tiene una sola rocaPuedeViajar, rocaSiguienteLibre, rocaTemaCambio, rocaTemaEspera y rocaFlotePx');
if (puede) {
  const base = { piedra: true, vis: true, chat: false, arrastre: false, menu: false, escPos: null, esc: true, on: true, quieta: false };
  const tablero = { x: .86, y: .9, s: 74, libres: ['bl', 'br'] };
  ok(puede(Object.assign({}, base, { escO: tablero })) === true, '8 · en la llamada, con el tablero de la tarjeta (escena con libres), la roca puede viajar');
  ok(puede(Object.assign({}, base, { escO: { x: .5, y: .2, s: 96 } })) === false, '8 · una escena sin libres la sigue anclando (como siempre)');
  ok(puede(Object.assign({}, base, { on: false, escO: tablero })) === false && puede(Object.assign({}, base, { on: false, escO: tablero, casa: true })) === true,
    '8 · sin la llamada, el tablero la ancla; solo el camino a casa sigue');
  ok(puede(Object.assign({}, base, { escO: null })) === true && puede(Object.assign({}, base, { escO: null, on: false })) === false, '8 · sin tablero, igual que hoy');
  ok(['chat', 'arrastre', 'menu'].every((k) => puede(Object.assign({}, base, { escO: tablero }, { [k]: true })) === false) && puede(Object.assign({}, base, { escO: tablero, quieta: true })) === false,
    '8 · con el tablero tampoco viaja en el chat, arrastrándola, con el menú abierto ni quieta tras despedirse');
}
if (libreSig) {
  const az = [0, .2, .49, .5, .8, .99];
  ok(az.every((a) => libreSig('br', a, ['bl', 'br']) === 'bl'), '8 · tablero (libres abajo): de su lugar (br) va a abajo a la izquierda (salto de 2 por la fila de abajo)');
  ok(az.every((a) => libreSig('bl', a, ['bl', 'br']) === null), '8 · tablero: desde bl no hay nada libre más adelante → vuelve a su lugar (null)');
  ok(az.every((a) => libreSig('tc', a, ['tl', 'tc', 'tr']) === 'tr') && az.every((a) => libreSig('tr', a, ['tl', 'tc', 'tr']) === null), '8 · tarjeta (libres arriba): tc → tr y de ahí a su lugar');
  let tapa = 0, mal = 0;
  [['bl', 'br'], ['tl', 'tc', 'tr'], ['bc'], ['ml', 'mr']].forEach((lib) => LINEA.concat('cc').forEach((p) => az.forEach((a) => {
    const b = libreSig(p, a, lib); if (b === null) return;
    if (!lib.includes(b)) tapa++;
    const ip = LINEA.indexOf(p), ib = LINEA.indexOf(b), dd = ip < 0 ? 1 : (ib - ip + 8) % 8;
    if (!(dd === 1 || (dd === 2 && (p === 'tl' || p === 'br')))) mal++;
  })));
  ok(!tapa, '8 · nunca elige un lugar que el tablero no deja libre (la roca no tapa la tarjeta)');
  ok(!mal, '8 · con libres sigue la ruta: un paso en el sentido del reloj, o 2 solo en la fila de arriba (tl) o la de abajo (br)');
  ok(az.every((a) => libreSig('tl', a, null) === sig('tl', a)), '8 · sin libres es rocaSiguiente');
}
if (cambio && espera) {
  ok(cambio('general', 'serio', false) && cambio('salud', 'familia', false), '8 · un tema de otra categoría cuenta como cambio de tema');
  ok(!cambio('general', 'general', false) && !cambio('serio', 'serio', false), '8 · general → general (o el mismo tema) no es cambio');
  ok(cambio('general', 'general', true), '8 · la frase («por cierto»…) sigue siendo cambio');
  const MIN = VJ.tema_min_ms;
  ok(MIN >= 15000 && MIN <= 30000, '8 · entre viaje y viaje de tema, ~20 s (tema_min_ms = ' + MIN + ')');
  /* simulación: cambios de tema en t = 0, 5, 12 s (uno solo) y en 25 s (otro) */
  let ult = 0, viajes = 0; const temas = [['general', 'serio', 1000], ['serio', 'salud', 6000], ['salud', 'familia', 13000], ['familia', 'general', 13500], ['general', 'serio', 26000]];
  const en = []; temas.forEach(([a, b, t]) => { if (cambio(a, b, false) && !espera(t, ult, MIN)) { viajes++; ult = t; en.push(t); } });
  ok(viajes === 2 && en[0] === 1000 && en[1] === 26000, '8 · dos o más cambios en menos de 20 s dan un solo viaje; pasados 20 s, otro (' + en.join(', ') + ')');
  ok(espera(5000, 0, MIN) === 0, '8 · el primer cambio de tema de la llamada viaja enseguida');
}
if (flote) {
  const E = VJ.energia, d = [74, 96, 180, 270];
  ok(d.every((x, i) => i === 0 || flote(x, 1, E) >= flote(d[i - 1], 1, E)) && flote(270, 0, E) > flote(74, 0, E), '8 · el flote en px crece con el diámetro (' + d.map((x) => flote(x, 1, E).toFixed(1)).join(' · ') + ' px)');
  ok(Math.abs(flote(270, 0, E) - 270 * .015) < .01 && Math.abs(flote(270, 3, E) - 270 * .03) < .01, '8 · ~1,5 % del diámetro con energía 0 y ~3 % con energía 3');
  ok([0, 1, 2, 3].every((n) => flote(74, n, E) >= E.flote_px[n]) && [0, 1, 2].every((n) => flote(180, n + 1, E) > flote(180, n, E)), '8 · nunca menos que antes (flote_px) y más energía, más flote');
  ok(flote(NaN, 9, E) >= 0 && flote(200, -3, E) === flote(200, 0, E), '8 · valores raros se acotan');
}
ok(VJ.energia.inicio === 1 && /V\.energia = VJ\.energia\.inicio != null \? \+VJ\.energia\.inicio : 0;/.test(NAV), '8 · cada llamada empieza con energía 1 (energia.inicio): se nota que flota');
ok(/-rocaFlotePx\(aS\.x, n, en\) \* gf \* Math\.sin/.test(NAV) && /vivo = \(\(AL\.on && !V\.quieta\) \|\| casa\) && [^\n]*!RM;/.test(NAV), '8 · la piedra flota con rocaFlotePx de su diámetro (en la conversación y, con cfg.flota, en su lugar del inicio); con reducir movimiento, no');
ok(/function viajeOye\(x\) \{[^\n]*var cambio = viajeTemaDe\(x\);[^\n]*rocaDespedida\(x\)\) viajeACasa\(\); else if \(cambio\) viajeTema\(\);/.test(NAV) &&
  /if \(viajeTemaDe\(x\) && AL\.on\) viajeTema\(\);/.test(NAV), '8 · lo que dicen Alma y la persona: un tema nuevo viaja (despedirse sigue ganando)');
ok(/rocaTemaEspera\(ahora, V\.temaT, VJ\.tema_min_ms\)\) return;/.test(NAV) && /rocaSiguienteLibre\(viajeDesde\(\), Math\.random\(\), lib\)/.test(NAV), '8 · viajeTema espera ~20 s entre viajes y usa los lugares libres del tablero');
const INI = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8');
ok(/SANav\.escena\(\{ x: [^\n]*tocar: alTocarAlma, libres: \["bl", "br"\], tema: tema \}\)/.test(INI) && /SANav\.escena\(\{ y: [^\n]*s: 96, libres: \["tl", "tc", "tr"\], tema: tema \}\)/.test(INI),
  '8 · alma/inicio.html dice qué lugares deja libres cada tarjeta y cuál es su tema');
ok(/html\.tvb-on\[data-roca-lugar="bl"\] #sa-nav-root \.san-ov-ui \{ transform:/.test(INI) && /d\.documentElement\.setAttribute\("data-roca-lugar"/.test(NAV),
  '8 · con la roca abajo a la izquierda, los botones del tablero pasan a la derecha (no se tapan)');
process.exit(fallo);
