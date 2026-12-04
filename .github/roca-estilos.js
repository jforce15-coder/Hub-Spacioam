/* Los movimientos de la roca (Hub #1209 T2, docs/specs/roca-lenguaje-corporal.md §3-§4): la roca de la conversación viaja con
   el movimiento que piden el tema y la energía (Flotar, Carril, Oruga, Globo, Zancada, Sereno, Revoloteo, Correteo) y, al
   llegar, a veces choca con el borde. Revisa, sin navegador, las funciones puras de js/sa-nav.js:
   1. rocaTema: los temas (salud, familia, fe, bienestar, crecimiento, serio) en lo que se dice, y «general» si nada coincide.
   2. rocaEstiloPara: el tema manda antes que la energía; con Claudio, Correteo; la tabla de ds/tokens/roca.json (viajes).
   3. rocaTrayecto: cada movimiento empieza en A y termina en B, sin saltos, y se ve como dice el spec.
   4. rocaViaje: cuánto dura cada uno (el Sereno, el más lento; la Zancada y el Correteo, por pasos).
   5. rocaChoca y rocaChoque: nunca con tema serio, de salud, familia, bienestar o crecimiento, ni con energía 0; se aplasta
      en el eje de la pared sin salirse y vuelve a su lugar.
   6. Todo conectado: el tema se lee de Alma y de la persona, el viaje usa rocaEstiloPara, Claudio por data-voz-agente,
      la onda en el lienzo del cometa, el choque al llegar y nada de sonido.
   node .github/roca-estilos.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=js/sa-nav.js::' + m); fallo = 1; } };
const NAV = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8');
function fuente(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;   // una sola
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return NAV.slice(i, k + 1);
}
/* La función con las que llama (deps), sacadas tal cual de sa-nav. */
function fn(nombre, deps) {
  const fs0 = [nombre].concat(deps || []).map(fuente);
  if (fs0.some((x) => !x)) return null;
  return new Function(fs0.join('\n') + '; return ' + nombre + ';')();
}
const T = JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8')), VJ = T.viajes;
const ESTILOS = ['flotar', 'carril', 'oruga', 'globo', 'zancada', 'sereno', 'revoloteo', 'correteo'];
const CALMOS = ['salud', 'familia', 'fe', 'bienestar', 'crecimiento', 'serio'];

/* 1 · el tema de la conversación */
const tema = fn('rocaTema');
ok(typeof tema === 'function', '1 · sa-nav.js tiene una sola rocaTema');
if (tema) {
  [['salud', 'Me duele la cabeza desde ayer, ¿llamo al médico?'], ['salud', 'Mañana tengo cita en el hospital.'], ['salud', 'Ya te sientes mejor de la gripe?'],
    ['familia', 'Mi mamá llega el sábado con mis hermanos.'], ['familia', '¿Cómo están tus hijos?'], ['familia', 'Hoy es el cumpleaños de mi abuela y viene toda la familia.'],
    ['fe', '¿Tú crees en Dios?'], ['fe', '¿Cuál es tu religión?'], ['fe', 'Soy creyente, voy a la iglesia los domingos.'],
    ['bienestar', 'Necesito descansar y meditar un rato.'], ['bienestar', 'Tengo mucho estrés esta semana.'], ['bienestar', 'Anoche no pude dormir.'],
    ['crecimiento', 'Quiero aprender inglés este año, es una de mis metas.'], ['crecimiento', 'Estoy creando un hábito nuevo de disciplina.'],
    ['serio', 'Hay que pagar la factura del agua.'], ['serio', 'El huésped dejó una queja por el ruido.'], ['serio', 'Esto es urgente: hay un problema con el contrato.'],
    ['serio', 'El abogado dice que la deuda vence el lunes.'], ['serio', 'TENGO UN PROBLEMA CON EL BANCO']]
    .forEach(([q, t]) => ok(tema(t) === q, `1 · «${t}» → ${q} (${tema(t)})`));
  ['Hola, ¿cómo estás?', 'Ya quedó la reserva para el viernes.', 'Mañana llega un huésped a las 3.', 'No hay problema, lo vemos luego.', 'A propósito, ¿viste el partido?',
    'El estudio de Mónaco tiene vista al mar.', 'Déjame leer el mensaje.', 'Debe llegar a las cinco.', '', null]
    .forEach((t) => ok(tema(t) === 'general', `1 · «${t}» → general (${tema(t)})`));
  ok(tema('Tengo que pagar el hospital.') === 'serio' && tema('Mi mamá está en el hospital.') === 'salud', '1 · en un empate gana el primero de la lista (serio, salud, familia, …)');
  ok(tema('SALUD') === 'salud' && tema('médico') === tema('medico'), '1 · sin acentos y sin importar mayúsculas');
}

/* 2 · de tema y energía a estilo */
const para = fn('rocaEstiloPara', ['rocaEstilo']);
ok(typeof para === 'function', '2 · sa-nav.js tiene una sola rocaEstiloPara (y usa rocaEstilo)');
const cuenta = (f) => { const n = {}; for (let i = 0; i < 1000; i++) { const e = f(i / 1000); n[e] = (n[e] || 0) + 1; } return n; };
if (para) {
  ok(VJ.claudio === 'correteo' && ['general', ...CALMOS].every((t) => [0, 1, 2, 3].every((e) => para(t, e, true, .5, VJ) === 'correteo')), '2 · con Claudio siempre Correteo (cualquier tema y energía)');
  ok([0, 1, 2, 3].every((e) => [0, .5, .99].every((a) => para('salud', e, false, a, VJ) === 'globo')), '2 · salud → Globo');
  ok(['familia', 'fe', 'bienestar', 'crecimiento'].every((t) => [0, 3].every((e) => [0, .5, .99].every((a) => para(t, e, false, a, VJ) === 'sereno'))), '2 · familia, fe, bienestar y crecimiento → Sereno');
  const se = cuenta((a) => para('serio', 3, false, a, VJ));
  ok(se.carril === 850 && se.flotar === 150, '2 · serio → casi siempre Carril (' + se.carril / 10 + ' % Carril, ' + (se.flotar || 0) / 10 + ' % Flotar), aunque haya energía');
  const QUIERE = [{ carril: 75, flotar: 25 }, { carril: 40, zancada: 30, globo: 30 }, { carril: 15, oruga: 42.5, zancada: 42.5 }, { revoloteo: 100 }];
  QUIERE.forEach((q, e) => {
    const n = cuenta((a) => para('general', e, false, a, VJ)), bien = Object.keys(q).every((k) => Math.abs((n[k] || 0) / 10 - q[k]) < .2) && Object.keys(n).every((k) => q[k]);
    ok(bien, `2 · general, energía ${e}: ${Object.keys(q).map((k) => k + ' ' + q[k] + ' %').join(' · ')} (${Object.keys(n).map((k) => k + ' ' + n[k] / 10).join(' · ')})`);
  });
  ok(para('nuevo', 1, false, .99, VJ) === para('general', 1, false, .99, VJ), '2 · un tema sin fila en la tabla viaja como general');
}
const usados = new Set([VJ.claudio, ...VJ.estilos.flatMap((f) => f.map((x) => x[0])), ...Object.values(VJ.temas).flatMap((f) => f.map((x) => x[0]))]);
ok(ESTILOS.every((e) => usados.has(e)) && [...usados].every((e) => ESTILOS.includes(e)), '2 · la tabla usa los 8 movimientos y ninguno más (' + [...usados].join(', ') + ')');
ok(CALMOS.every((t) => VJ.temas[t] && VJ.temas[t].length) && !VJ.temas.general, '2 · roca.json: cada tema tiene su fila; «general» va por energía');
const TRsrc = fuente('rocaTrayecto') || '';
ok(ESTILOS.every((e) => new RegExp('\\n\\s*' + e + ': function \\(\\)').test(TRsrc)), '2 · cada movimiento tiene su trayectoria en la tabla TR de rocaTrayecto');
ok(ESTILOS.every((e) => VJ[e] && (VJ[e].ms > 0 || VJ[e].ms_tramo > 0 || VJ[e].ms_paso > 0)), '2 · cada movimiento tiene sus números en roca.json (viajes)');

/* 3 · las trayectorias */
const tray = fn('rocaTrayecto');
ok(typeof tray === 'function', '3 · sa-nav.js tiene una sola rocaTrayecto');
const CASOS = [[{ x: 60, y: 120 }, { x: 330, y: 120 }], [{ x: 330, y: 120 }, { x: 330, y: 420 }], [{ x: 195, y: 360 }, { x: 60, y: 420 }],
  [{ x: 330, y: 760 }, { x: 60, y: 760 }], [{ x: 60, y: 420 }, { x: 60, y: 120 }], [{ x: 100, y: 100 }, { x: 130, y: 100 }], [{ x: 40, y: 800 }, { x: 1000, y: 800 }]];
const opc = (e, k) => Object.assign({ k: k || 1, cx: 195, cy: 422 }, VJ[e]);
function muestra(e, A, B, o, N) { const r = []; for (let i = 0; i <= N; i++) r.push(tray(e, A, B, i / N, o)); return r; }
if (tray) {
  ESTILOS.forEach((e) => {
    let mal = [];
    [1, VJ.energia.alto[3]].forEach((k) => CASOS.forEach(([A, B]) => {
      const o = opc(e, k), s = muestra(e, A, B, o, 400), a = s[0], b = s[400];
      if (!(Math.hypot(a.x - A.x, a.y - A.y) < .01 && Math.abs(a.rot) < .01 && Math.abs(a.sx - 1) < .001 && Math.abs(a.sy - 1) < .001)) mal.push('no empieza en A');
      if (!(b.x === B.x && b.y === B.y && b.rot === 0 && b.sx === 1 && b.sy === 1)) mal.push('no termina en B');
      const casi = tray(e, A, B, .9999, o); if (Math.hypot(casi.x - B.x, casi.y - B.y) > 1 || Math.abs(casi.rot) > .5 || Math.abs(casi.sx - 1) > .01) mal.push('salta al final');
      for (let i = 1; i <= 400; i++) {
        const q = s[i], p = s[i - 1];
        if (![q.x, q.y, q.rot, q.sx, q.sy].every(isFinite)) { mal.push('NaN en ' + i); break; }
        if (Math.hypot(q.x - p.x, q.y - p.y) > 20) { mal.push('salto de ' + Math.hypot(q.x - p.x, q.y - p.y).toFixed(0) + ' px'); break; }
        if (Math.abs(q.rot - p.rot) > 4 || Math.abs(q.sx - p.sx) > .05 || Math.abs(q.sy - p.sy) > .05) { mal.push('giro o escala de golpe'); break; }
        if (Math.abs(q.rot) > 20 || q.sx < .85 || q.sx > 1.15 || q.sy < .85 || q.sy > 1.15) { mal.push('se deforma de más'); break; }
      }
    }));
    ok(!mal.length, `3 · ${e}: empieza en A y termina en B, sin saltos, en ${CASOS.length} caminos y con energía 0 y 3` + (mal.length ? ' — ' + [...new Set(mal)].join(', ') : ''));
  });
  const A = { x: 60, y: 760 }, B = { x: 330, y: 760 }, Ar = { x: 60, y: 60 }, Br = { x: 330, y: 60 };
  const arriba = (e, a, b, o) => Math.max(...muestra(e, a, b, o || opc(e), 400).map((q) => a.y - q.y));
  const lado = (e, a, b, o) => Math.max(...muestra(e, a, b, o || opc(e), 400).map((q) => Math.abs(q.y - a.y)));
  /* Oruga: primero se asoma (avanza un poco y vuelve), duda y después rueda */
  const or = muestra('oruga', A, B, opc('oruga'), 400);
  ok(or[48].x > A.x + 3 && Math.abs(or[104].x - A.x) < .5 && or[48].rot > 5, '3 · Oruga: se asoma hacia donde va, se inclina y vuelve antes de rodar');
  const vel = or.map((q, i) => i ? q.x - or[i - 1].x : 0), vmax = Math.max(...vel);
  let paradas = 0; for (let i = 110; i < 352; i++) if (vel[i] < vel[i - 1] && vel[i] <= vel[i + 1] && vel[i] < vmax / 3) paradas++;   // frena y vuelve a arrancar
  ok(paradas >= 6, '3 · Oruga: rueda de a poquito, con tropezones (' + paradas + ' arranques)');
  /* Globo: lento y blandito, se bambolea */
  const gl = muestra('globo', A, B, opc('globo'), 400); let cruces = 0; for (let i = 1; i <= 400; i++) if (Math.sign(gl[i].rot) !== Math.sign(gl[i - 1].rot) && gl[i].rot) cruces++;
  ok(cruces >= 5 && Math.max(...gl.map((q) => q.sx)) > 1.02, '3 · Globo: se bambolea de un lado al otro (' + cruces + ' vaivenes) y se infla un poco');
  /* Zancada: pasos largos y bajos, más pasos si el camino es largo */
  const pasos = (a, b) => { const s = muestra('zancada', a, b, opc('zancada'), 800); let n = 0; for (let i = 1; i < 800; i++) if (a.y - s[i].y > a.y - s[i - 1].y && a.y - s[i].y > a.y - s[i + 1].y && a.y - s[i].y > 5) n++; return n; };
  ok(pasos(A, { x: 130, y: 760 }) === VJ.zancada.pasos_min && pasos({ x: 40, y: 760 }, { x: 1000, y: 760 }) === VJ.zancada.pasos_max && arriba('zancada', A, B) <= VJ.zancada.alto + .5,
    '3 · Zancada: entre ' + VJ.zancada.pasos_min + ' y ' + VJ.zancada.pasos_max + ' pasos según el camino, bajos (≤ ' + VJ.zancada.alto + ' px)');
  /* Sereno: se mece de lado cada vez menos */
  const sr = muestra('sereno', A, B, opc('sereno'), 400), giro = (a, b) => Math.max(...sr.slice(a, b).map((q) => Math.abs(q.rot)));
  ok(lado('sereno', A, B) > 3 && giro(267, 400) < giro(0, 134), '3 · Sereno: se mece de lado y cada vez menos');
  /* Revoloteo: el arco va hacia adentro de la pantalla, nunca contra el borde */
  ok(arriba('revoloteo', A, B) > 20 && Math.min(...muestra('revoloteo', Ar, Br, opc('revoloteo'), 400).map((q) => q.y)) >= Ar.y - 1,
    '3 · Revoloteo: sube hacia adentro (abajo sube, arriba baja: nunca contra el borde)');
  let tiembla = 0; const rv = muestra('revoloteo', A, B, opc('revoloteo'), 800); for (let i = 2; i < 800; i++) { const d1 = rv[i].y - rv[i - 1].y, d0 = rv[i - 1].y - rv[i - 2].y; if (d1 * d0 < 0) tiembla++; }
  ok(tiembla >= 10, '3 · Revoloteo: aletea con un temblor rápido (' + tiembla + ' cambios)');
  /* Correteo: muchos pasitos bajos y toc-toc al llegar */
  const co = muestra('correteo', A, B, opc('correteo'), 1000); let saltitos = 0; for (let i = 1; i < 860; i++) if (A.y - co[i].y > A.y - co[i - 1].y && A.y - co[i].y > A.y - co[i + 1].y) saltitos++;
  const toc = co.slice(860).filter((q, i, s) => i && i < s.length - 1 && B.y - q.y > B.y - s[i - 1].y && B.y - q.y > B.y - s[i + 1].y).length;
  ok(saltitos >= VJ.correteo.pasos_min && arriba('correteo', A, B) <= VJ.correteo.alto + VJ.correteo.toc + .5 && toc === 2, '3 · Correteo: muchos pasitos bajos (' + saltitos + ') y toc-toc al llegar (' + toc + ')');
  ok(lado('carril', A, B, opc('carril')) === 0, '3 · Carril sigue recto por la línea (T1, sin cambios)');
}

/* 4 · cuánto dura cada uno */
const viaje = fn('rocaViaje');
ok(typeof viaje === 'function', '4 · sa-nav.js tiene una sola rocaViaje');
if (viaje) {
  const ms = (e, d) => viaje(e, d, 1, 0, false, VJ).ms;
  ok(ESTILOS.every((e) => viaje(e, 270, 1, 2, true, VJ).ms === 0 && viaje(e, 270, 1, 2, true, VJ).cola === false), '4 · con reducir movimiento ningún estilo anima (0 ms, sin cometa)');
  ok(ms('sereno', 270) > ms('globo', 270) && ms('globo', 270) > ms('oruga', 270) && ms('oruga', 270) > ms('flotar', 270) && ms('revoloteo', 270) < ms('flotar', 270),
    '4 · el Sereno es el más lento, luego el Globo y la Oruga; el Revoloteo, ligero (' + ESTILOS.map((e) => e + ' ' + ms(e, 270)).join(' · ') + ' ms a 270 px)');
  ok(ms('zancada', 60) === VJ.zancada.ms_extra + VJ.zancada.ms_paso * VJ.zancada.pasos_min && ms('zancada', 2000) === VJ.zancada.ms_extra + VJ.zancada.ms_paso * VJ.zancada.pasos_max &&
    ms('correteo', 160) === VJ.correteo.ms_extra + VJ.correteo.ms_paso * 10, '4 · Zancada y Correteo duran según sus pasos (los mismos que dibuja rocaTrayecto)');
  ok(ESTILOS.every((e) => viaje(e, 270, 1, 3, false, VJ).ms < viaje(e, 270, 1, 0, false, VJ).ms), '4 · con más energía, todos van más rápido');
  ok(ESTILOS.every((e) => viaje(e, 270, 1, 0, false, VJ).cola === (e === 'carril')), '4 · solo el Carril deja cometa');
}

/* 5 · el choque con el borde */
const choca = fn('rocaChoca'), choque = fn('rocaChoque'), C = VJ.choque;
ok(typeof choca === 'function' && typeof choque === 'function', '5 · sa-nav.js tiene una sola rocaChoca y una sola rocaChoque');
if (choca) {
  ok(CALMOS.every((t) => [0, 1, 2, 3].every((e) => !choca(t, e, 0, C))), '5 · nunca choca con tema serio, de salud, familia, bienestar o crecimiento');
  ok([0, .001, .5].every((a) => !choca('general', 0, a, C)) && C.prob[0] === 0, '5 · nunca choca con energía 0');
  const pr = [1, 2, 3].map((e) => { let n = 0; for (let i = 0; i < 1000; i++) if (choca('general', e, i / 1000, C)) n++; return n / 1000; });
  ok(pr.every((p, i) => Math.abs(p - C.prob[i + 1]) < .002) && pr[0] < pr[1] && pr[1] < pr[2], '5 · tema general: más energía, más choques (' + pr.join(' · ') + ')');
  ok(!choca('general', 3, .5, null) && !choca('nuevo', 3, 0, C), '5 · sin tabla o con un tema que no está en la lista, no choca');
}
if (choque) {
  const r = 37, casos = [[{ x: 60, y: 300 }, { x: 37 + 2, y: 300, nx: -1, ny: 0 }], [{ x: 330, y: 300 }, { x: 390 - 39, y: 300, nx: 1, ny: 0 }],
    [{ x: 195, y: 100 }, { x: 195, y: 59, nx: 0, ny: -1 }], [{ x: 195, y: 760 }, { x: 195, y: 805, nx: 0, ny: 1 }], [{ x: 195, y: 800 }, { x: 195, y: 800, nx: 0, ny: 1 }]];
  let mal = [];
  casos.forEach(([A, P]) => {
    const o = Object.assign({ r }, C), N = 400, eje = P.nx ? 'x' : 'y', pared = (P.nx ? P.x * P.nx : P.y * P.ny) + r;
    let pv = choque(A, P, 0, o), toca = 0, aplasta = 9, estira = 0;
    if (!(pv.x === A.x && pv.y === A.y && pv.sx === 1 && pv.sy === 1 && !pv.ox && !pv.oy)) mal.push('no empieza en A');
    for (let i = 1; i <= N; i++) {
      const q = choque(A, P, i / N, o), cx = q.x + q.ox, cy = q.y + q.oy, borde = (P.nx ? cx * P.nx : cy * P.ny) + r * (eje === 'x' ? q.sx : q.sy);
      if (![q.x, q.y, q.sx, q.sy, q.ox, q.oy].every(isFinite)) { mal.push('NaN'); break; }
      if (Math.hypot(q.x + q.ox - pv.x - pv.ox, q.y + q.oy - pv.y - pv.oy) > 12) { mal.push('salto'); break; }
      if (borde > pared + .01) { mal.push('se sale por la pared (' + (borde - pared).toFixed(2) + ' px)'); break; }
      if (borde > pared - .5) toca++;
      aplasta = Math.min(aplasta, eje === 'x' ? q.sx : q.sy); estira = Math.max(estira, eje === 'x' ? q.sy : q.sx);
      const hacia = (q.x - A.x) * P.nx + (q.y - A.y) * P.ny, D = (P.x - A.x) * P.nx + (P.y - A.y) * P.ny, enc = hacia <= D + .01 && (P.nx ? q.y === A.y : q.x === A.x);
      if (!enc) { mal.push('el centro sin el aplaste pasa el borde de rocaEncaje'); break; }
      pv = q;
    }
    const fin = choque(A, P, 1, o);
    if (!(fin.x === A.x && fin.y === A.y && fin.sx === 1 && fin.sy === 1)) mal.push('no vuelve a A');
    if (!toca) mal.push('no llega a la pared');
    if (!(Math.abs(aplasta - C.aplasta) < .01 && Math.abs(estira - C.estira) < .01)) mal.push('no se aplasta en el eje de la pared (' + aplasta.toFixed(2) + ' / ' + estira.toFixed(2) + ')');
  });
  ok(!mal.length, '5 · choque: va a la pared, se aplasta en su eje (' + C.aplasta + ' × ' + C.estira + ') sin salirse, se despega y vuelve a A' + (mal.length ? ' — ' + [...new Set(mal)].join(', ') : ''));
  ok(C.ms <= 1500 && C.espera_ms <= 500 && C.max_px > 0, '5 · el choque es corto (' + C.ms + ' ms) y solo cerca del borde (≤ ' + C.max_px + ' px)');
}

/* 6 · conectado de verdad */
const VOZ = fs.readFileSync(path.join(R, 'js/alma-voz.js'), 'utf8');
ok(/"temas":\{"salud"/.test(NAV) && /"choque":\{/.test(NAV) && /"claudio":"correteo"/.test(NAV), '6 · el bloque ROCA de sa-nav lleva temas, claudio y choque (node tools/roca-generar.js)');
ok(/var rit = rocaRitmoAhora\(\), estilo = rocaEstiloPara\(V\.tema, V\.energia, viajeConClaudio\(\), Math\.random\(\), VJ, rit\)/.test(NAV), '6 · viajeIr elige con rocaEstiloPara (tema, energía, Claudio y el Ritmo de Alma: Súper urgente → Carril)');
ok(/function viajeTemaDe\(x\) \{ var t = rocaTema\(x\)[,;]/.test(NAV) && /function viajeOye\(x\) \{[^\n]*viajeTemaDe\(x\);/.test(NAV) && /V\.quieta = false; (if \(rocaUrgenteDicho\(x, ROCA\.ritmo\)\) V\.dicho = true; )?if \(viajeTemaDe\(x\) && AL\.on\) viajeTema\(\); addMsg\(x, "u"\);/.test(NAV),
  '6 · el tema se lee en lo que dice Alma y en lo que dice la persona');
ok(/V\.energia = VJ\.energia\.inicio != null \? \+VJ\.energia\.inicio : 0; V\.tema = "general";/.test(NAV), '6 · cada conversación empieza con tema general');
ok(/function viajeConClaudio\(\) \{[^\n]*getAttribute\("data-voz-agente"\) === "claudio"/.test(NAV) && /setAttribute\("data-voz-agente", "claudio"\)/.test(VOZ),
  '6 · con Claudio: sa-nav lee data-voz-agente, que pone js/alma-voz.js');
ok(/if \(an && !an\.choque && rocaChoca\(V\.tema, V\.energia, Math\.random\(\), VJ\.choque\)\) setTimeout\(viajeChoque/.test(NAV) && /viajeLlego\(an\);/.test(NAV),
  '6 · al llegar (no después de un choque) puede chocar, según rocaChoca');
ok(/function viajeChoque\(\) \{\s*if \(RM \|\| V\.anim \|\| V\.casaVa \|\| V\.pend \|\| !V\.pos \|\| V\.pos === "cc" \|\| !viajePuede\(\)\) return false;/.test(NAV),
  '6 · el choque nunca con reducir movimiento, viajando, de vuelta a casa, en el centro, en el chat, arrastrándola ni con el menú abierto (viajePuede)');
ok(/A = rocaEncaje\(aX\.x, aY\.x, r, areaSegura\(\)\)/.test(NAV) && /o\.estira = Math\.max\(1, Math\.min\(C\.estira,/.test(NAV), '6 · el choque sale del lugar encajado y de lado solo se estira lo que cabe');
/* Juan, 4-dic-2026: sin margen inventado; choca y camina contra la pared de verdad (areaPared), con su borde visible. */
ok(/Ar = areaPared\(\), rv = rocaRadioVisible\(r\)/.test(NAV) && /var A = areaPared\(\), sp = stonePt\(\)/.test(NAV) && !/R \* ST\.chico \+ 6/.test(NAV) && !/rad - 2/.test(NAV), '6 · el choque y la siesta llegan a la pared de verdad (areaPared, rocaRadioVisible), sin margen inventado');
ok(/if \(an\.choque\) r = rocaChoque\(an\.pts\[0\], an\.choque, u, an\.o\);/.test(NAV) && /V\.ox = r\.ox \|\| 0; V\.oy = r\.oy \|\| 0;/.test(NAV) && /translate\(" \+ V\.ox\.toFixed\(2\)/.test(NAV),
  '6 · el choque se muestrea cuadro a cuadro y el aplaste queda pegado a la pared (translate en viajeTf)');
ok(/if \(an\.estilo === "sereno" && !an\.choque\) viajeOnda\(\);/.test(NAV) && /function viajeOnda\(\) \{ if \(RM\) return;/.test(NAV) && /if \(!va && !V\.cola\.length && !V\.onda\) return;/.test(NAV) && /var OD = VJ\.sereno\.onda/.test(NAV),
  '6 · la onda del Sereno se dibuja en el lienzo del cometa (.san-cola), nunca con reducir movimiento');
const bloque = NAV.slice(NAV.indexOf('── EL VIAJE DE LA ROCA'), NAV.indexOf('function almaLoop('));
ok(bloque.length > 1000 && !/AudioContext|new Audio\(|\.play\(\)|oscillator|speechSynthesis/i.test(bloque), '6 · en el viaje no suena nada (ni acorde ni toc-toc): solo el movimiento');
ok(/rocaTema\(texto\)/.test(NAV) && !/fetch\(|google\.script|cfg\.alma\.start/.test(fuente('rocaTema') || 'fetch('), '6 · el tema se lee en el teléfono, sin IA ni red');
process.exit(fallo);
