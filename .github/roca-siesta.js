/* La siesta de Alma (Juan, 4-dic-2026): en el inicio, sin conversación ni toques, la roca hace microescenas
   caricaturescas por la pantalla y vuelve a su lugar. Revisa, sin navegador:
   1. Los tiempos: la primera a los primera_s, después cada vez más hasta 5 minutos; de la 6.ª cada 10, de la 11.ª cada 15… (tramos, tope).
   2. El pulso fuerte al volver baja hasta su ritmo de siempre.
   3. En un día no se repite ninguna escena ni el mismo recorrido dos veces seguidas (y cada día es otro orden).
   4. Cada escena (todas las combinaciones, con espejo) empieza y termina en casa, a su tamaño y derecha, sin números raros
      y sin saltos (salvo «asoma», que desaparece y aparece a propósito).
   5. Cuándo no: reducir movimiento, conversación, chat, panel abierto, página escondida, el menú o una escena de la página.
   6. Nombres neutros: ningún personaje ni película (la regla PERSONAJE de .github/correcciones.js).
   7. Todo conectado: el inicio la pide (siesta: true), el cuadro de la roca la llama y la dibuja, el pulso fuerte y los satélites.
   node .github/roca-siesta.js [raíz] */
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
function fn(nombre, deps) { const fs0 = [nombre].concat(deps || []).map(fuente); if (fs0.some((x) => !x)) return null; return new Function(fs0.join('\n') + '; return ' + nombre + ';')(); }
const T = JSON.parse(leer('ds/tokens/roca.json')).siesta;
ok(T && T.recorridos && T.recorridos.length >= 12 && T.salidas.length >= 4 && T.vueltas.length >= 4, '0 · roca.json → siesta: al menos 4 salidas, 12 recorridos y 4 vueltas', 'ds/tokens/roca.json');
if (!T) process.exit(1);
ok(T.recorridos.every((k) => T.ms[k] > 0 && T.nombres[k]) && T.salidas.concat(T.vueltas).every((k) => T.nombres[k]), '0 · cada pieza tiene su nombre y cada recorrido su duración', 'ds/tokens/roca.json');
ok(T.max_s === 300 && T.esperas_s.every((s) => s <= T.max_s) && T.tramos && T.tramos.cada === 5 && T.tramos.sube_s === 300 && T.tramos.tope_s >= 900, '0 · las primeras 5 escenas hasta cada 5 minutos; luego tramos de 5 escenas, 5 minutos más cada tramo (Juan, 4-dic-2026)', 'ds/tokens/roca.json');

const espera = fn('rocaSiestaEspera'), pulso = fn('rocaSiestaPulso'), puede = fn('rocaSiestaPuede'), orden = fn('rocaSiestaOrden');
const escena = fn('rocaSiestaEscena', ['rocaSiestaOrden']), pose = fn('rocaSiestaPose', ['rocaSiestaPoseLibre', 'rocaSiestaDentro', 'rocaSiestaSalida', 'rocaSiestaRec', 'rocaSiestaVuelta']);
ok(espera && pulso && puede && orden && escena && pose, '0 · las funciones puras de la siesta (una sola copia de cada una)');
if (!(espera && pulso && puede && orden && escena && pose)) process.exit(1);

/* 1 · tiempos */
const es = [0, 1, 2, 3, 4, 5, 6, 20].map((n) => espera(n, T));
const min = (n) => espera(n, T) / 60000;
ok(es[0] === T.primera_s * 1000 && [1, 2, 3, 4, 5].every((n) => espera(n, T) <= 300000 && (n === 1 || espera(n, T) >= espera(n - 1, T))) && min(5) === 5, '1 · la primera a los ' + T.primera_s + ' s; las primeras 5 cada vez más, hasta 5 minutos');
ok(min(6) === 10 && min(10) === 10 && min(11) === 15 && min(15) === 15 && min(16) === 20 && min(200) === T.tramos.tope_s / 60, '1 · después de 5 escenas, cada 10 min; después de 10, cada 15; y así hasta ' + T.tramos.tope_s / 60 + ' min (Juan, 4-dic-2026)');
/* 2 · pulso */
ok(pulso(0, T) === T.pulso.fuerza && pulso(T.pulso.baja_s * 500, T) > 1 && pulso(T.pulso.baja_s * 500, T) < T.pulso.fuerza && pulso(T.pulso.baja_s * 1000, T) === 1 && pulso(-1, T) === 1, '2 · al volver late ' + T.pulso.fuerza + ' veces más fuerte y baja a su ritmo en ' + T.pulso.baja_s + ' s');
/* 3 · sin repetir */
const total = T.salidas.length * T.recorridos.length * T.vueltas.length * 2;
let rep = 0, seguidos = 0, iguales = 0, ant = null;
for (let d = 1; d <= 40; d++) {
  const dia = '2026-12-' + d, L = orden(dia, T), s = new Set(L.map((x) => x.join()));
  if (s.size !== total || L.length !== total) rep++;
  for (let i = 1; i < L.length; i++) if (L[i][1] === L[i - 1][1]) seguidos++;
  if (ant && ant === L.slice(0, 10).join('|')) iguales++; ant = L.slice(0, 10).join('|');
}
ok(!rep && total >= 300, '3 · ' + total + ' escenas distintas por día (más que las ' + Math.ceil(86400 / T.max_s) + ' de un día entero con la pantalla prendida): ninguna se repite');
ok(!seguidos, '3 · nunca el mismo recorrido dos veces seguidas');
ok(!iguales, '3 · cada día empieza con otro orden');
ok(JSON.stringify(escena('2026-12-4', 3, T)) === JSON.stringify(escena('2026-12-4', 3, T)) && escena('2026-12-4', 0, T).ms > 4000, '3 · la escena i del día es siempre la misma (el orden no depende de nada más que el día)');
/* 4 · poses */
const g = { hx: 195, hy: 350, l: 60, t: 70, r: 330, b: 780, R: 130, c: T.chico };
const giro = (a) => Math.abs((((a % 360) + 540) % 360) - 180);
let malos = [], saltos = [], afuera = [];
const AR = { l: 0, t: 0, r: 390, b: 844 }; g.A = AR;
for (const sa of T.salidas) for (const rc of T.recorridos) for (const vu of T.vueltas) for (const e of [0, 1]) {
  const P = T.partes, mr = T.ms[rc], ms = P.salida_ms + mr + P.vuelta_ms, esc = { salida: sa, recorrido: rc, vuelta: vu, espejo: !!e, ms: ms, partes: [P.salida_ms / ms, (P.salida_ms + mr) / ms] };
  const a = pose(esc, 0, g), z = pose(esc, .9999, g), N = Math.round(ms / 16.7); let prev = null, raro = false, salto = 0, fuera = false;
  for (let i = 0; i <= N; i++) {
    const p = pose(esc, i / N, g);
    if (![p.x, p.y, p.rot, p.s, p.sx, p.sy, p.luz].every(Number.isFinite) || p.s <= 0 || p.sx <= 0 || p.sy <= 0) raro = true;
    const rad = g.R * p.s * Math.max(1, p.sx, p.sy); if (p.x - rad < AR.l - .5 || p.x + rad > AR.r + .5 || p.y - rad < AR.t - .5 || p.y + rad > AR.b + .5) fuera = true;
    if (prev && sa !== 'asoma') salto = Math.max(salto, Math.hypot(p.x - prev.x, p.y - prev.y));
    prev = p;
  }
  const casaA = Math.hypot(a.x - g.hx, a.y - g.hy) < .5 && Math.abs(a.s - 1) < .01 && giro(a.rot) < 1;
  const casaZ = Math.hypot(z.x - g.hx, z.y - g.hy) < 3 && Math.abs(z.s - 1) < .03 && giro(z.rot) < 3;
  if (fuera) afuera.push(sa + '/' + rc + '/' + vu + (e ? '/espejo' : ''));
  if (raro || !casaA || !casaZ) malos.push(sa + '/' + rc + '/' + vu + (e ? '/espejo' : ''));
  if (salto > 40) saltos.push(sa + '/' + rc + '/' + vu + ' ' + salto.toFixed(0) + ' px');
}
ok(!malos.length, '4 · las ' + total + ' escenas empiezan y terminan en casa, a su tamaño y derecha, sin números raros' + (malos.length ? ': ' + malos.slice(0, 4).join(', ') : ''));
ok(!afuera.length, '4 · Alma nunca sale de la pantalla: en las ' + total + ' escenas la roca entera queda dentro (Juan, 4-dic-2026)' + (afuera.length ? ': ' + afuera.slice(0, 4).join(', ') : ''));
ok(!saltos.length, '4 · sin saltos de más de 40 px de un cuadro al siguiente' + (saltos.length ? ': ' + saltos.slice(0, 4).join(', ') : ''));
const m = pose({ salida: 'encoge', recorrido: 'rebote', vuelta: 'aterriza', espejo: false, ms: 8000, partes: [.16, .8] }, .5, g), me = pose({ salida: 'encoge', recorrido: 'rebote', vuelta: 'aterriza', espejo: true, ms: 8000, partes: [.16, .8] }, .5, g);
ok(Math.abs((m.x - g.l) - (g.r - me.x)) < .5 && Math.abs(m.y - me.y) < .5 && Math.abs(m.s - T.chico) < .01, '4 · el espejo es la misma escena al revés, y mientras recorre va chica (' + T.chico + ')');
/* 5 · cuándo no */
const base = { activa: true, esc: true, escO: null, on: false, chat: false, vis: true, menu: 1, arrastre: false, rm: false, viaje: false, visible: true, panel: false };
ok(puede(base), '5 · en el inicio quieto, sí');
ok(['on', 'chat', 'arrastre', 'rm', 'viaje', 'panel'].every((k) => !puede(Object.assign({}, base, { [k]: true }))) && !puede(Object.assign({}, base, { visible: false })) && !puede(Object.assign({}, base, { menu: 2 })) && !puede(Object.assign({}, base, { escO: { y: .4 } })) && !puede(Object.assign({}, base, { activa: false })),
  '5 · nunca con reducir movimiento, en la conversación, en el chat, con un panel, arrastrándola, con el menú, con las áreas abiertas, con la página escondida ni donde la página no la pide');
/* 6 · nombres */
const PERSONAJE = /\b(wall[- ]?e|m-o|baymax|big hero|wild robot|roz|hail mary|rocky|chappie|iron giant|gigante de hierro|i,? robot|flubber|pixar|disney|grinch|rudolph|frosty)\b/i;
ok(!PERSONAJE.test(JSON.stringify(T)), '6 · nombres propios de la siesta: ningún personaje ni película', 'ds/tokens/roca.json');
/* 7 · conectado */
ok(/siesta: true/.test(INI), '7 · el inicio de la app de Alma pide la siesta', 'alma/inicio.html');
ok(/viajePaso\(t\);\s*siestaPaso\(t\);/.test(NAV) && /gestoTf\(\) \+ siestaTf\(\)/.test(NAV), '7 · cada cuadro de la roca corre la siesta y la dibuja encima de todo');
ok(/ROCA\.pulso\.quieta \* J\.p \* sk/.test(NAV) && /1\.05 \* J\.p \* sk/.test(NAV), '7 · al volver, el pulso fuerte en el tamaño y en el halo');
ok(/html\[data-siesta\] \.pob/.test(INI) && /data-siesta/.test(NAV), '7 · los satélites se esconden mientras la roca pasea', 'alma/inicio.html');
ok(/siesta: function \(o\)/.test(NAV), '7 · SANav.siesta para el banco de prueba');
process.exit(fallo);
