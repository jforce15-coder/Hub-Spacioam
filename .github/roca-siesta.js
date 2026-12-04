/* La siesta de Alma (Juan, 4-dic-2026), v2: en el inicio, sin conversación ni toques, la roca hace una escena de uno de
   los invitados del mes y juega con los botones y los satélites. Revisa, sin navegador:
   0. roca.json: cada invitado de la roca tiene su forma de moverse y sus escenas, con nombre, duración y lo que agarra.
   1. Los tiempos: la primera a los primera_s, después cada vez más y nunca más de 5 minutos.
   2. El pulso fuerte al volver baja hasta su ritmo de siempre.
   3. El orden del día: solo los invitados del mes (el robot del mes siempre), ninguna combinación repetida en el día
      (con los pesos de diciembre), nunca el mismo invitado dos veces seguidas y cada día otro orden.
   4. Cada escena (con cada variante de objetos y con espejo, en el inicio del teléfono) empieza y termina en casa, a su
      tamaño, con todo en su lugar; sin números raros, sin saltos, dentro del área segura, y nunca dos cosas encimadas
      (ni lo que lleva con la roca ni dos cosas entre ellas).
   5. Cuándo no: reducir movimiento, conversación, chat, panel abierto, página escondida, el menú o una escena de la página.
   6. Nombres neutros: ningún personaje ni película (la regla PERSONAJE de .github/correcciones.js).
   7. Todo conectado: el inicio la pide, el cuadro de la roca la llama y la dibuja, las manos (js/alma-fisica.js) agarran,
      llevan y sueltan, y un toque corta todo en 380 ms.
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
ok(T.max_s === 300 && T.esperas_s.every((s) => s <= T.max_s), '0 · nunca más de 5 minutos sin una escena (Juan)', 'ds/tokens/roca.json');

const espera = fn('rocaSiestaEspera'), pulso = fn('rocaSiestaPulso'), puede = fn('rocaSiestaPuede'), orden = fn('rocaSiestaOrden', ['rocaInvitadosDelMes', 'rocaPesosDia']);
const escena = fn('rocaSiestaEscena', ['rocaSiestaOrden', 'rocaInvitadosDelMes', 'rocaPesosDia']), pose = fn('rocaSiestaPose', ['rocaSiestaPoseLibre', 'rocaSiestaDentro', 'rocaSiestaDura', 'rocaSiestaGuion', 'rocaSiestaCamino', 'rocaSiestaBorde']), dura = fn('rocaSiestaDura', ['rocaSiestaGuion', 'rocaSiestaCamino', 'rocaSiestaBorde']);
ok(espera && pulso && puede && orden && escena && pose && dura, '0 · las funciones puras de la siesta (una sola copia de cada una)');
if (!(espera && pulso && puede && orden && escena && pose)) process.exit(1);
ok(!/function rocaSiesta(Salida|Rec|Vuelta)\(/.test(NAV), '0 · ya no quedan las piezas genéricas de la siesta v1 (salidas, recorridos y vueltas)');

/* 1 · tiempos */
const es = [0, 1, 2, 3, 4, 5, 6, 20].map((n) => espera(n, T));
ok(es[0] === T.primera_s * 1000 && es.every((m, i) => i === 0 || m >= es[i - 1] || i === 1) && Math.max.apply(null, es) <= 300000 && es[7] === 300000, '1 · la primera a los ' + T.primera_s + ' s; después cada vez más y nunca más de 5 minutos');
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
ok(/viajePaso\(t\);\s*siestaPaso\(t\);/.test(NAV) && /gestoTf\(\) \+ siestaTf\(\)/.test(NAV), '7 · cada cuadro de la roca corre la siesta y la dibuja encima de todo');
ok(/ROCA\.pulso\.quieta \* J\.p \* sk/.test(NAV) && /1\.05 \* J\.p \* sk/.test(NAV), '7 · al volver, el pulso fuerte en el tamaño y en el halo');
ok(/rocaSiestaEscena\(dia, i, ST, ROCA\.invitados\)/.test(NAV), '7 · la escena del día sale de los invitados de la roca (ROCA.invitados)');
ok(/SI\.pose = rocaSiestaPose\(SI\.esc, u, SI\.g, ST\); siestaManos\(SI\.pose\);/.test(NAV) && /AF\.agarrar\(el\)/.test(NAV) && /AF\.mover\(el, o\.x, o\.y\)/.test(NAV) && /AF\.soltar\(el, \{ volver: true/.test(NAV), '7 · las manos de la roca: agarra, lleva y suelta con js/alma-fisica.js (lo soltado vuelve levitando)');
ok(/mover: function \(el, x, y\)/.test(FIS) && /sacudir: function \(px\)/.test(FIS) && /o\.ignora && o\.ignora\.indexOf\(b\.el\) >= 0/.test(FIS), '7 · js/alma-fisica.js: mover, sacudir y lo que la roca lleva no huye de ella (ignora)', 'js/alma-fisica.js');
ok(/SI_CORTE_MS = 380/.test(NAV) && /SI\.esc = null; siestaSuelta\(SI_CORTE_MS\);/.test(NAV), '7 · un toque corta la escena: la roca y todo lo que llevaba vuelven en 380 ms');
ok(/html\[data-siesta\] \.pob/.test(INI) && !/html\[data-siesta\] \.pob[^{]*\{[^}]*opacity: 0/.test(INI) && /data-siesta/.test(NAV), '7 · los satélites se quedan a la vista mientras la roca pasea (juega con ellos)', 'alma/inicio.html');
ok(/\.pob-s \.an, #orbita > \*/.test(INI) && /obstaculo: function/.test(INI), '7 · el inicio le pasa a la física los botones y los satélites, y dónde va la roca', 'alma/inicio.html');
ok(/siesta: function \(o\)/.test(NAV) && /o\.probar\.invitado/.test(NAV), '7 · SANav.siesta para el banco de prueba (probar un invitado y una escena)');
process.exit(fallo);
