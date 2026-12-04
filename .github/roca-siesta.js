/* La siesta de Alma (Juan, 4-dic-2026), v2: en el inicio, sin conversación ni toques, la roca hace una escena de uno de
   los invitados del mes y juega con los botones y los satélites. Revisa, sin navegador:
   0. roca.json: cada invitado de la roca tiene su forma de moverse y sus escenas, con nombre, duración y lo que agarra.
   1. Los tiempos: la primera a los primera_s, después cada vez más hasta 5 minutos; de la 6.ª cada 10, de la 11.ª cada 15… (tramos, tope).
   2. El pulso fuerte al volver baja hasta su ritmo de siempre.
   3. El orden del día: solo los invitados del mes (el robot del mes siempre), ninguna combinación repetida en el día
      (con los pesos de diciembre), nunca el mismo invitado dos veces seguidas y cada día otro orden.
   4. Cada escena (con cada variante de objetos y con espejo, en el inicio del teléfono) empieza y termina en casa, a su
      tamaño, con todo en su lugar; sin números raros, sin saltos, dentro del área segura, y nunca dos cosas encimadas
      (ni lo que lleva con la roca ni dos cosas entre ellas).
   4 bis. Tocar a media escena: primero el asombro y después todos vuelven a su lugar en personaje, con el camino del invitado.
   4 ter. En el mismo plano: la roca nunca cambia de tamaño mientras se mueve (escenas, vuelta tras un toque y viajes).
   5. Cuándo no: reducir movimiento, conversación, chat, panel abierto, página escondida, el menú o una escena de la página.
   6. Nombres neutros: ningún personaje ni película (la regla PERSONAJE de .github/correcciones.js).
   7. Todo conectado: el inicio la pide, el cuadro de la roca la llama y la dibuja, las manos (js/alma-fisica.js) agarran,
      llevan y sueltan, y un toque corta todo: vuelven a casa en personaje.
   node .github/roca-siesta.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m, f) => { if (c) console.log('✓ ' + m); else { console.log('::error file=' + (f || 'js/sa-nav.js') + '::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const NAV = leer('js/sa-nav.js'), INI = leer('alma/inicio.html'), FIS = leer('js/alma-fisica.js');
function fuente(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return NAV.slice(i, k + 1);
}
function fn(nombre, deps) { const fs0 = [nombre].concat(deps || []).map(fuente); if (fs0.some((x) => !x)) return null; return new Function(fs0.join('\n') + '; return ' + nombre + ';')(); }
const J = JSON.parse(leer('ds/tokens/roca.json')), T = J.siesta, IV = J.invitados;
/* 0 · tokens */
const CAM = ['brincos', 'bordes', 'libre', 'piso', 'arco', 'pasitos', 'desgano'];
ok(T && T.invitados && IV && IV.lista.every((k) => T.invitados[k]) && Object.keys(T.invitados).every((k) => IV.lista.indexOf(k) >= 0), '0 · roca.json → siesta.invitados: los mismos ' + (IV ? IV.lista.length : 0) + ' invitados de la roca', 'ds/tokens/roca.json');
if (!(T && T.invitados && IV)) process.exit(1);
const ESC = []; Object.keys(T.invitados).forEach((k) => Object.keys(T.invitados[k].escenas).forEach((e) => ESC.push([k, e, T.invitados[k].escenas[e]])));
ok(Object.keys(T.invitados).every((k) => CAM.indexOf(T.invitados[k].camino) >= 0 && T.caminos[T.invitados[k].camino] && T.invitados[k].forma && Object.keys(T.invitados[k].escenas).length >= 2), '0 · cada invitado tiene su forma de moverse (camino), su descripción y al menos 2 escenas', 'ds/tokens/roca.json');
ok(ESC.every(([, , E]) => E.ms >= 3000 && E.ms <= 20000 && E.nombre && [null, undefined, 'boton', 'satelite'].indexOf(E.objeto) >= 0 && (!E.n || E.n <= T.objeto.max)), '0 · cada escena tiene nombre, dura de 3 a 20 s y agarra un botón, un satélite o nada (como mucho ' + T.objeto.max + ')', 'ds/tokens/roca.json');
ok(ESC.filter(([, , E]) => E.objeto).length >= ESC.length * .6, '0 · casi todas las escenas juegan con algo de la pantalla (' + ESC.filter(([, , E]) => E.objeto).length + ' de ' + ESC.length + ')', 'ds/tokens/roca.json');
ok(T.max_s === 300 && T.esperas_s.every((s) => s <= T.max_s) && T.tramos && T.tramos.cada === 5 && T.tramos.sube_s === 300 && T.tramos.tope_s >= 900, '0 · las primeras 5 escenas hasta cada 5 minutos; luego tramos de 5 escenas, 5 minutos más cada tramo (Juan, 4-dic-2026)', 'ds/tokens/roca.json');

const espera = fn('rocaSiestaEspera'), pulso = fn('rocaSiestaPulso'), puede = fn('rocaSiestaPuede'), orden = fn('rocaSiestaOrden', ['rocaInvitadosDelMes', 'rocaPesosDia']);
const escena = fn('rocaSiestaEscena', ['rocaSiestaOrden', 'rocaInvitadosDelMes', 'rocaPesosDia']), pose = fn('rocaSiestaPose', ['rocaSiestaPoseLibre', 'rocaSiestaDentro', 'rocaSiestaDura', 'rocaSiestaGuion', 'rocaSiestaCamino', 'rocaSiestaBorde']), dura = fn('rocaSiestaDura', ['rocaSiestaGuion', 'rocaSiestaCamino', 'rocaSiestaBorde']);
ok(espera && pulso && puede && orden && escena && pose && dura, '0 · las funciones puras de la siesta (una sola copia de cada una)');
if (!(espera && pulso && puede && orden && escena && pose)) process.exit(1);
ok(!/function rocaSiesta(Salida|Rec|Vuelta)\(/.test(NAV), '0 · ya no quedan las piezas genéricas de la siesta v1 (salidas, recorridos y vueltas)');

/* 1 · tiempos */
const es = [0, 1, 2, 3, 4, 5, 6, 20].map((n) => espera(n, T));
const min = (n) => espera(n, T) / 60000;
ok(es[0] === T.primera_s * 1000 && [1, 2, 3, 4, 5].every((n) => espera(n, T) <= 300000 && (n === 1 || espera(n, T) >= espera(n - 1, T))) && min(5) === 5, '1 · la primera a los ' + T.primera_s + ' s; las primeras 5 cada vez más, hasta 5 minutos');
ok(min(6) === 10 && min(10) === 10 && min(11) === 15 && min(15) === 15 && min(16) === 20 && min(200) === T.tramos.tope_s / 60, '1 · después de 5 escenas, cada 10 min; después de 10, cada 15; y así hasta ' + T.tramos.tope_s / 60 + ' min (Juan, 4-dic-2026)');
/* 2 · pulso */
ok(pulso(0, T) === T.pulso.fuerza && pulso(T.pulso.baja_s * 500, T) > 1 && pulso(T.pulso.baja_s * 500, T) < T.pulso.fuerza && pulso(T.pulso.baja_s * 1000, T) === 1 && pulso(-1, T) === 1, '2 · al volver late ' + T.pulso.fuerza + ' veces más fuerte y baja a su ritmo en ' + T.pulso.baja_s + ' s');
/* 3 · el orden del día */
const robot = (m) => IV.robots[(m - 1) % IV.robots.length], delMes = (m) => (IV.temporada[m] || []).concat([robot(m)]);
const combos = (lista) => lista.reduce((n, k) => n + Object.keys(T.invitados[k].escenas).reduce((a, e) => a + (T.invitados[k].escenas[e].objeto ? T.objeto.variantes : 1) * 2, 0), 0);
let rep = 0, seguidos = 0, iguales = 0, ajenos = 0, sinRobot = 0, cortos = 0, ant = null;
for (let d = 1; d <= 31; d++) {
  const dia = '2026-12-' + d, L = orden(dia, T, IV), s = new Set(L.map((x) => x.join()));
  if (s.size !== L.length) rep++;
  if (L.length < 40) cortos++;
  if (L.some((c) => delMes(12).indexOf(c[0]) < 0)) ajenos++;
  if (!L.some((c) => c[0] === robot(12))) sinRobot++;
  for (let i = 1; i < L.length; i++) if (L[i][0] === L[i - 1][0]) seguidos++;
  if (ant && ant === L.slice(0, 10).join('|')) iguales++; ant = L.slice(0, 10).join('|');
}
ok(!rep && !cortos, '3 · diciembre: cada día, ' + orden('2026-12-4', T, IV).length + ' escenas distintas (todas las combinaciones de los invitados del día): ninguna se repite');
ok(!ajenos && !sinRobot, '3 · solo los invitados del mes, y el robot del mes (' + robot(12) + ') está todos los días, también el 24 y el 25');
ok(!seguidos, '3 · nunca el mismo invitado dos veces seguidas');
ok(!iguales, '3 · cada día empieza con otro orden');
const ene = orden('2027-1-9', T, IV);
ok(ene.length === combos([robot(1)]) && ene.every((c) => c[0] === robot(1)), '3 · los meses sin temporada, solo el robot del mes (enero: ' + robot(1) + ', ' + ene.length + ' escenas)');
ok(JSON.stringify(escena('2026-12-4', 3, T, IV)) === JSON.stringify(escena('2026-12-4', 3, T, IV)) && escena('2026-12-4', 0, T, IV).ms >= 4000, '3 · la escena i del día es siempre la misma (el orden no depende de nada más que el día)');
/* 4 · las escenas, en el inicio del teléfono (390 × 844, medido en el banco: la roca, el área segura, los botones y los satélites) */
const AR = { l: 0, t: 0, r: 390, b: 844 }, G0 = { hx: 195, hy: 354.5, l: 60.05, t: 60.05, r: 329.95, b: 783.95, R: 128.7, c: T.chico, A: AR };
const CUERPOS = [[354, 34, 40, 40], [48, 605, 40, 40], [90, 35, 40, 40], [79, 798, 126, 56], [282, 798, 184, 56], [156, 651, 56, 56], [234, 651, 56, 56], [36, 34, 40, 40]].map(([x, y, w, h]) => ({ x, y, w, h, sat: false }))
  .concat([[300, 218, 30, 30], [95, 474, 34, 34]].map(([x, y, w, h]) => ({ x, y, w, h, sat: true })));
function objetos(esc, g) {   // como siestaObjetos de js/sa-nav.js
  const rr = g.R * g.c, L = CUERPOS.filter((c) => c.w <= 200 && c.h <= 120 && (esc.objeto === 'satelite') === c.sat &&
    !((esc.escena === 'trampolin' || esc.escena === 'aplasta') && c.y - c.h / 2 - rr < g.t) && Math.hypot(c.x - g.hx, c.y - g.hy) > g.R + Math.max(c.w, c.h) / 2 - 2);
  L.sort((a, b) => Math.round(a.y / 40) - Math.round(b.y / 40) || a.x - b.x);
  if (L.length < esc.n) return null;
  const k0 = esc.variante % L.length; return Array.from({ length: esc.n }, (x, i) => L[(k0 + i) % L.length]);
}
// Alma nunca sale de la pantalla (Juan, 4-dic-2026): la roca entera, con su estirón y su aplastón, dentro de g.A. Lo que lleva sí puede salir.
const fueraDe = (p, g) => { const rad = g.R * p.s * Math.max(1, p.sx, p.sy); return p.x - rad < g.A.l - .5 || p.x + rad > g.A.r + .5 || p.y - rad < g.A.t - .5 || p.y + rad > g.A.b + .5; };
const libre = fn('rocaSiestaPoseLibre', ['rocaSiestaDura', 'rocaSiestaGuion', 'rocaSiestaCamino', 'rocaSiestaBorde']);
const encima = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 - 1;
const tocaRoca = (p, o, g) => { const ax = g.R * p.s * p.sx - 2, ay = g.R * p.s * p.sy - 2, dx = Math.max(Math.abs(p.x - o.x) - o.w / 2, 0), dy = Math.max(Math.abs(p.y - o.y) - o.h / 2, 0); return Math.hypot(dx / ax, dy / ay) < 1; };
let malos = [], saltos = [], fuera = [], encimados = [], sinObj = [], largas = [], topa = [], n4 = 0;
for (const [k, e, E] of ESC) for (let v = 0; v < (E.objeto ? T.objeto.variantes : 1); v++) for (const sp of [0, 1]) {
  const esc = { invitado: k, escena: e, camino: T.invitados[k].camino, objeto: E.objeto || null, n: E.objeto ? E.n || 1 : 0, variante: v, espejo: !!sp, ms: E.ms };
  const ob = objetos(esc, G0); if (!ob) { sinObj.push(k + '/' + e); continue; }
  const g = Object.assign({ o: ob }, G0), nom = k + '/' + e + ' v' + v + (sp ? ' espejo' : ''), ms = dura(esc, g, T), N = Math.round(ms / 16.7); n4++;
  if (!(ms >= E.ms * .74 && ms <= E.ms * 1.31)) largas.push(nom + ' ' + Math.round(ms) + ' ms');
  const a = pose(esc, 0, g, T), z = pose(esc, .9999, g, T), z1 = pose(esc, 1, g, T); let prev = null, raro = false, salto = 0, fu = 0, enc = 0, tope = 0;
  for (let i = 0; i <= N; i++) {
    const p = pose(esc, i / N, g, T);
    if (![p.x, p.y, p.rot, p.s, p.sx, p.sy, p.luz].every(Number.isFinite) || p.s <= 0 || p.sx <= 0 || p.sy <= 0 || p.o.length !== esc.n) raro = true;
    if (prev) { salto = Math.max(salto, Math.hypot(p.x - prev.x, p.y - prev.y)); p.o.forEach((o, j) => { const q = prev.o[j] || ob[j]; if (o && o.ag) salto = Math.max(salto, Math.hypot(o.x - q.x, o.y - q.y)); }); }
    if (fueraDe(p, g)) fu++;
    const q0 = libre(esc, i / N, g, T); tope = Math.max(tope, Math.hypot(q0.x - p.x, q0.y - p.y));
    const L = p.o.map((o, j) => (o && o.ag ? { x: o.x, y: o.y, w: ob[j].w, h: ob[j].h } : null));
    L.forEach((o, j) => { if (!o) return; if (tocaRoca(p, o, g)) enc++; for (let q = j + 1; q < L.length; q++) if (L[q] && encima(o, L[q])) enc++; });
    prev = p;
  }
  const casaA = Math.hypot(a.x - g.hx, a.y - g.hy) < .5 && Math.abs(a.s - 1) < .01 && a.o.every((o) => !o);
  const casaZ = Math.hypot(z.x - g.hx, z.y - g.hy) < 2 && Math.abs(z.s - 1) < .03 && z.o.every((o, j) => !o || Math.hypot(o.x - ob[j].x, o.y - ob[j].y) < 2) && z1.o.every((o) => !o) && z1.x === g.hx && z1.y === g.hy;
  if (raro || !casaA || !casaZ) malos.push(nom);
  if (salto > 40) saltos.push(nom + ' ' + salto.toFixed(0) + ' px');
  if (fu) fuera.push(nom + ' (' + fu + ' cuadros)');
  if (tope > 8) topa.push(nom + ' ' + tope.toFixed(0) + ' px');
  if (enc) encimados.push(nom + ' (' + enc + ' cuadros)');
}
/* 4 bis · tocar a media escena (Juan, 4-dic-2026: «que regresen a sus posiciones, pero todos en personaje»): desde
   cualquier momento, la roca y lo que lleva vuelven a casa con el camino de su invitado, juntos, rápido y sin saltos;
   Alma siempre dentro de la pantalla y al final todo en su lugar. */
const corte = fn('rocaSiestaCorte', ['rocaSiestaCamino', 'rocaSiestaBorde', 'rocaSiestaDentro', 'rocaSiestaAndar']), camino = fn('rocaSiestaCamino', ['rocaSiestaBorde']);
const C5 = T.corte || {}; let cMal = [], cSalto = [], cFuera = [], cDura = [], cPers = [], cEnc = [], cAsom = [], nC = 0, cMax = 0, cMaxO = 0;
ok(C5.rapidez >= 1.5 && C5.min_ms >= 300 && C5.max_ms <= 2400 && C5.min_ms < C5.max_ms && C5.suelta_ms > 0, '4 bis · roca.json → siesta.corte: más rápido que la escena, entre ' + C5.min_ms + ' y ' + C5.max_ms + ' ms', 'ds/tokens/roca.json');
for (const [k, e, E] of ESC) for (let v = 0; v < (E.objeto ? T.objeto.variantes : 1); v += 2) for (const sp of [0, 1]) {
  const esc = { invitado: k, escena: e, camino: T.invitados[k].camino, objeto: E.objeto || null, n: E.objeto ? E.n || 1 : 0, variante: v, espejo: !!sp, ms: E.ms };
  const ob = objetos(esc, G0); if (!ob) continue; const g = Object.assign({ o: ob }, G0);
  for (const u of [.12, .3, .5, .7, .9]) {
    const p = pose(esc, u, g, T), K = corte(esc, p, g, T), N = Math.max(2, Math.round(K.ms / 16.7)), nom = k + '/' + e + ' v' + v + (sp ? ' espejo' : '') + ' al ' + Math.round(u * 100) + '%'; nC++;
    const AS = C5.asombro.ms; if (!(K.ms >= C5.min_ms + AS - .5 && K.ms <= C5.max_ms + AS + ((T.plano || {}).crece_ms || 0) + .5)) cDura.push(nom + ' ' + Math.round(K.ms) + ' ms');
    const s0 = K.f(K.a * .5), s1 = K.f(K.a * .999), sx = K.f(K.a);   // el asombro: en su lugar, con su «!», y al final justo como estaba
    if (!(Math.abs(s0.x - p.x) < 10 && s0.y <= p.y + 10 && s0.a > .5 && s0.sy > p.sy && Math.hypot(s1.x - p.x, s1.y - p.y) < 1.5 && !sx.a && Math.hypot(sx.x - p.x, sx.y - p.y) < 6 && s0.o.every((o, j) => !o || !o.ag || o.y <= p.o[j].y + 2))) cAsom.push(nom);
    const k0 = camino(esc.camino, { x: p.x, y: p.y }, { x: g.hx, y: g.hy }, g, T, sp ? -1 : 1), m = K.f(K.a + (1 - K.a) * (K.sp + .5 * (1 - (K.cg || 0)) * (1 - K.sp))), m0 = k0.f(.5);
    if (Math.hypot(m.x - m0.x, m.y - m0.y) > 8) cPers.push(nom);
    let prev = p, raro = false, salto = 0, saltoO = 0, fu = 0, enc = 0;
    for (let i = 1; i <= N; i++) {
      const q = K.f(i / N);
      if (![q.x, q.y, q.rot, q.s, q.sx, q.sy].every(Number.isFinite) || q.s <= 0 || q.o.length !== esc.n) raro = true;
      salto = Math.max(salto, Math.hypot(q.x - prev.x, q.y - prev.y));
      q.o.forEach((o, j) => { const a = prev.o[j]; if (o && o.ag && !(a && a.ag) && i > 1) saltoO = 999; if (!o && a && a.ag) saltoO = Math.max(saltoO, Math.hypot(a.x - ob[j].x, a.y - ob[j].y)); if (o && o.ag && a && a.ag) saltoO = Math.max(saltoO, Math.hypot(o.x - a.x, o.y - a.y)); });
      if (fueraDe(q, g)) fu++;
      q.o.forEach((o, j) => { if (o && o.ag && tocaRoca(q, { x: o.x, y: o.y, w: ob[j].w, h: ob[j].h }, g) && !tocaRoca(q, ob[j], g)) enc++; });   // si su lugar está debajo de la roca, llega a él por detrás de ella
      prev = q;
    }
    const z = K.f(1), y9 = K.f(.999);
    if (raro || z.x !== g.hx || z.y !== g.hy || z.s !== 1 || !z.o.every((o) => !o) || !y9.o.every((o) => !o || !o.ag)) cMal.push(nom);
    cMax = Math.max(cMax, salto); cMaxO = Math.max(cMaxO, saltoO); if (salto > 45 || saltoO > 66) cSalto.push(nom + ' ' + salto.toFixed(0) + ' / ' + saltoO.toFixed(0) + ' px'); if (fu) cFuera.push(nom); if (enc) cEnc.push(nom + ' (' + enc + ')');
  }
}
const lst = (L) => (L.length ? ': ' + L.slice(0, process.env.TODO ? 999 : 4).join(', ') : '');
ok(!cMal.length, '4 bis · tocar a media escena (' + nC + ' cortes): la roca vuelve a casa a su tamaño y todo lo que llevaba llega a su lugar' + lst(cMal));
ok(C5.asombro && C5.asombro.ms >= 250 && C5.asombro.ms <= 700 && !cAsom.length, '4 bis · al tocar, primero el asombro (' + (C5.asombro && C5.asombro.ms) + ' ms): se encoge, brinca estirándose con un «!» y lo que lleva brinca con ella; termina justo como estaba (Juan, 4-dic-2026)' + lst(cAsom));
ok(!cPers.length, '4 bis · vuelve en personaje: el mismo camino de su invitado (brincos, bordes, libre…), no una línea recta' + lst(cPers));
ok(!cDura.length, '4 bis · la vuelta dura de ' + C5.min_ms + ' a ' + C5.max_ms + ' ms, más el asombro' + lst(cDura));
ok(!cSalto.length, '4 bis · sin saltos al cortar ni en la vuelta (la roca, máximo ' + cMax.toFixed(0) + ' px por cuadro; lo que lleva, ' + cMaxO.toFixed(0) + ')' + lst(cSalto));
ok(!cFuera.length, '4 bis · Alma nunca sale de la pantalla en la vuelta' + lst(cFuera));
ok(!cEnc.length, '4 bis · en la vuelta, lo que lleva no se le encima a la roca (salvo si su lugar está debajo de ella: llega por detrás)' + lst(cEnc));
ok(!sinObj.length, '4 · en el inicio del teléfono hay botones y satélites para todas las escenas' + (sinObj.length ? ': faltan para ' + [...new Set(sinObj)].join(', ') : ''));
ok(!malos.length, '4 · las ' + n4 + ' escenas (cada variante, con espejo) empiezan y terminan en casa, a su tamaño y con todo en su lugar, sin números raros' + (malos.length ? ': ' + malos.slice(0, process.env.TODO ? 999 : 4).join(', ') : ''));
ok(!largas.length, '4 · cada escena dura más o menos lo que dice roca.json (de 0,75 a 1,3 veces)' + (largas.length ? ': ' + largas.slice(0, 4).join(', ') : ''));
ok(!saltos.length, '4 · sin saltos de más de 40 px de un cuadro al siguiente (ni la roca ni lo que lleva)' + (saltos.length ? ': ' + saltos.slice(0, process.env.TODO ? 999 : 4).join(', ') : ''));
ok(!fuera.length, '4 · Alma nunca sale de la pantalla: en las ' + n4 + ' escenas la roca entera queda dentro (Juan, 4-dic-2026; rocaSiestaDentro)' + (fuera.length ? ': ' + fuera.slice(0, process.env.TODO ? 999 : 4).join(', ') : ''));
ok(!topa.length, '4 · el camino de cada escena ya va por dentro: el tope de la pantalla casi no la mueve (8 px como mucho)' + (topa.length ? ': ' + topa.slice(0, process.env.TODO ? 999 : 4).join(', ') : ''));
ok(!encimados.length, '4 · nunca dos cosas encimadas: lo que lleva no toca la roca ni otra cosa' + (encimados.length ? ': ' + encimados.slice(0, process.env.TODO ? 999 : 4).join(', ') : ''));
const e1 = { invitado: 'gigante', escena: 'se_sienta', camino: 'piso', objeto: null, n: 0, variante: 0, espejo: false, ms: 8600 }, e2 = Object.assign({}, e1, { espejo: true });
const m = pose(e1, .3, G0, T), me = pose(e2, .3, G0, T);
ok(Math.abs((m.x - G0.l) - (G0.r - me.x)) < 1 && Math.abs(m.y - me.y) < 1 && Math.abs(m.s - T.chico) < .01, '4 · el espejo es la misma escena al revés, y mientras pasea va chica (' + T.chico + ')');
/* 4 ter · en el mismo plano (Juan, 4-dic-2026: «que Alma se quede en 2 dimensiones; que no se aleje ni se acerque»): la roca
   nunca cambia de tamaño mientras se mueve (eso se ve como ir hacia atrás). Se encoge o crece solo quieta, en su lugar:
   en cada escena, al volver tras un toque y en los viajes. Las excepciones van con nombre en siesta.plano.excepciones. */
const PL = T.plano || {}, EXC = PL.excepciones || [], planoV = fn('rocaPlanoViaje');
const andaYCambia = (f, n) => { let a = f(0), malo = 0; for (let i = 1; i <= n; i++) { const b = f(i / n), mov = Math.hypot(b.x - a.x, b.y - a.y), ds = Math.abs(b.s - a.s); if (mov > 1.2 && ds > .004 && ds * 100 > mov * .02) malo++; a = b; } return malo; };
let pMal = [], pCorte = [], nP = 0;
for (const [k, e, E] of ESC) {
  if (EXC.indexOf(k + '/' + e) >= 0) continue;
  for (let v = 0; v < (E.objeto ? T.objeto.variantes : 1); v += 2) for (const sp of [0, 1]) {
    const esc = { invitado: k, escena: e, camino: T.invitados[k].camino, objeto: E.objeto || null, n: E.objeto ? E.n || 1 : 0, variante: v, espejo: !!sp, ms: E.ms };
    const ob = objetos(esc, G0); if (!ob) continue; const g = Object.assign({ o: ob }, G0), nom = k + '/' + e + ' v' + v + (sp ? ' espejo' : ''); nP++;
    const malo = andaYCambia((u) => pose(esc, u, g, T), 1200); if (malo > 2) pMal.push(nom + ' (' + malo + ' cuadros)');
    for (const u of [.12, .5, .9]) { const p = pose(esc, u, g, T), K = corte(esc, p, g, T); const m2 = andaYCambia((x) => K.f(K.a + (1 - K.a) * x), 600); if (m2 > 2) pCorte.push(nom + ' al ' + Math.round(u * 100) + '%'); }
  }
}
ok(PL.encoge_ms >= 200 && PL.crece_ms >= 200 && PL.crece_ms <= 700 && Array.isArray(EXC) && EXC.length <= 3, '4 ter · roca.json → siesta.plano: se encoge y crece quieta (' + PL.encoge_ms + ' / ' + PL.crece_ms + ' ms) y casi sin excepciones (' + EXC.length + ')', 'ds/tokens/roca.json');
ok(!pMal.length, '4 ter · en el mismo plano: en las ' + nP + ' escenas la roca no cambia de tamaño mientras camina; se encoge y crece en su lugar' + lst(pMal));
ok(!pCorte.length, '4 ter · al volver tras un toque también: camina a su tamaño y crece ya en casa' + lst(pCorte));
const VP = J.viajes.plano || {}, pv = planoV || (() => ({ m: -1, s: -1 })), sale = [0, .1, .2, .5, 1].map((u) => pv(u, 230, 74, .2)), llega = [0, .5, .8, .9, 1].map((u) => pv(u, 74, 230, .2));
ok(planoV && VP.cambio_ms >= 150 && sale[1].m === 0 && sale[2].s === 74 && sale[4].m === 1 && llega[1].s === 74 && llega[2].m === 1 && llega[3].s > 74 && llega[4].s === 230 && /fc: cm \/ \(plan\.ms \+ cm\)/.test(NAV) && /rocaPlanoViaje\(u, an\.sA, an\.sB, an\.fc \|\| 0\)/.test(NAV),
  '4 ter · los viajes también: al salir del centro se achica quieta y luego anda; al volver, anda y crece quieta (rocaPlanoViaje, viajes.plano.cambio_ms ' + VP.cambio_ms + ')');

/* 5 · cuándo no */
const base = { activa: true, esc: true, escO: null, on: false, chat: false, vis: true, menu: 1, arrastre: false, rm: false, viaje: false, visible: true, panel: false };
ok(puede(base), '5 · en el inicio quieto, sí');
ok(['on', 'chat', 'arrastre', 'rm', 'viaje', 'panel'].every((k) => !puede(Object.assign({}, base, { [k]: true }))) && !puede(Object.assign({}, base, { visible: false })) && !puede(Object.assign({}, base, { menu: 2 })) && !puede(Object.assign({}, base, { escO: { y: .4 } })) && !puede(Object.assign({}, base, { activa: false })),
  '5 · nunca con reducir movimiento, en la conversación, en el chat, con un panel, arrastrándola, con el menú, con las áreas abiertas, con la página escondida ni donde la página no la pide');
ok(/var RM = [^;]*prefers-reduced-motion/.test(FIS) && /if \(RM \|\| F\.corre\) return !RM;/.test(FIS), '5 · con reducir movimiento la física no corre (nada se agarra ni se mueve)', 'js/alma-fisica.js');
/* 6 · nombres */
const PERSONAJE = /\b(wall[- ]?e|m-o|baymax|big hero|wild robot|roz|hail mary|rocky|chappie|iron giant|gigante de hierro|i,? robot|flubber|pixar|disney|grinch|rudolph|frosty)\b/i;
ok(!PERSONAJE.test(JSON.stringify(T)), '6 · nombres y descripciones de la siesta: ningún personaje ni película', 'ds/tokens/roca.json');
/* 7 · conectado */
ok(/siesta: true/.test(INI), '7 · el inicio de la app de Alma pide la siesta', 'alma/inicio.html');
ok(/viajePaso\((t|rt)\);\s*siestaPaso\((t|rt)\);/.test(NAV) && /gestoTf\(\) \+ siestaTf\(\)/.test(NAV), '7 · cada cuadro de la roca corre la siesta y la dibuja encima de todo');
ok(/ROCA\.pulso\.quieta \* J\.p \* sk/.test(NAV) && /1\.05 \* J\.p \* sk/.test(NAV), '7 · al volver, el pulso fuerte en el tamaño y en el halo');
ok(/rocaSiestaEscena\(dia, i, ST, ROCA\.invitados\)/.test(NAV), '7 · la escena del día sale de los invitados de la roca (ROCA.invitados)');
ok(/SI\.pose = rocaSiestaPose\(SI\.esc, u, SI\.g, ST\); siestaManos\(SI\.pose\);/.test(NAV) && /AF\.agarrar\(el\)/.test(NAV) && /AF\.mover\(el, o\.x, o\.y\)/.test(NAV) && /AF\.soltar\(el, \{ volver: true/.test(NAV), '7 · las manos de la roca: agarra, lleva y suelta con js/alma-fisica.js (lo soltado vuelve levitando)');
ok(/mover: function \(el, x, y(, op)?\)/.test(FIS) && /sacudir: function \(px\)/.test(FIS) && /o\.ignora && o\.ignora\.indexOf\(b\.el\) >= 0/.test(FIS), '7 · js/alma-fisica.js: mover, sacudir y lo que la roca lleva no huye de ella (ignora)', 'js/alma-fisica.js');
ok(/k: rocaSiestaCorte\(SI\.esc, SI\.pose, SI\.g, ST\)/.test(NAV) && /SI\.pose = SI\.corte\.k\.f\(c\); siestaManos\(SI\.pose\);/.test(NAV) && /if \(!SI\.esc\) return;/.test(NAV), '7 · un toque corta la escena: la roca y lo que llevaba vuelven en personaje (rocaSiestaCorte), con sus manos; otro toque no la interrumpe');
ok(/html\[data-siesta\] \.pob/.test(INI) && !/html\[data-siesta\] \.pob[^{]*\{[^}]*opacity: 0/.test(INI) && /data-siesta/.test(NAV), '7 · los satélites se quedan a la vista mientras la roca pasea (juega con ellos)', 'alma/inicio.html');
ok(/\.pob-s \.an, #orbita > \*/.test(INI) && /obstaculo: function/.test(INI), '7 · el inicio le pasa a la física los botones y los satélites, y dónde va la roca', 'alma/inicio.html');
ok(/siesta: function \(o\)/.test(NAV) && /o\.probar\.invitado/.test(NAV), '7 · SANav.siesta para el banco de prueba (probar un invitado y una escena)');
process.exit(fallo);
