/* ALMA TRANQUILA (Juan, 5-dic-2026: «Creo que estamos sobrecargando de animaciones… Las animaciones deben ser expresiones
   únicamente cuando haya conversaciones. Las mini animaciones que tenemos solo se ven de dos formas: haciendo tap en algún
   espacio vacío de la pantalla o esperando a que se ponga en modo sleep… no debería hacer randomly expresión de enojo o de
   susto» y «presioné el botón roca para cerrar. Primero el botón roca cambió de posición repentinamente»). Revisa, sin
   navegador:
   1. Dos grupos (ROCA.cara.grupos): cada expresión está en uno solo; las fuertes (enojo, berrinche, llanto, asombro…)
      son de la conversación, nunca leves.
   2. El reposo: rocaReposoEx es la única que elige la expresión de reposo y solo devuelve leves (Microexpresiones), a
      medias, solo los ojos y cortas; una cada 2 a 4 minutos (rocaReposoEspera).
   3. El cableado: caraAgenda usa rocaReposoEx en reposo; las expresiones del personaje (rocaPersonajeEx) salen solo
      dentro de su mini escena (la Siesta); al volver de una conversación el reloj empieza otra vez.
   4. Las mini escenas: la apertura nunca es juguetona (ROCA.apertura.al_abrir false) y la Siesta empieza solo por
      inactividad (siestaPaso, con su espera) o al tocar un espacio vacío (siestaOir); fuera de eso, solo el banco.
   5. En la llamada, los ojos van con lo que se dice (ROCA.cara.llamada.gestos, de rocaGesto).
   6. Al colgar (ROCA.viajes.colgar): tocar la roca en la llamada la cuelga y la roca se queda; un toque enseguida no hace
      nada; los cambios de lugar en la llamada y al colgar van con el viaje de la roca, no con el resorte rápido.
   7. Quieta en su lugar (Juan, 7-dic-2026: «Alma debería permanecer en el centro lista para ser usada. No debería moverse
      hasta que entre a sleep mode por inactividad»): en el inicio, fuera de la conversación, la roca no flota, no se ladea
      con la mirada y las Microexpresiones del reposo no le mueven el cuerpo (solo respira y parpadea).
      Decisión 015 (docs/decisiones/015-inicio-quieto.md)
   8. Quieta pero viva (Juan, 7-dic-2026: «el botón roca en el estado de cuando está en el centro y está en modo reposo o en
      modo inicio, esperando, tiene que tener como siempre los pulse que tiene el botón roca. El glow también tiene que
      tener su pulse»): en su lugar del inicio la roca late (su tamaño con ROCA.pulso.quieta) y su halo y su luz laten con
      el mismo ciclo (J.p de ROCA.pulso.ciclo_s), como antes del 7-dic; la entrada de la apertura no los toca.
   9. Los ojos siguen a lo que vuelve (Juan, 7-dic-2026: «los ojos de Alma deberían seguir los iconos, con su mirada, como
      que los está viendo… una que otra emoción… nada muy dramático»): rocaMiraSigue mira al botón más lejos de su lugar
      (uno a la vez, sin saltar de uno a otro), hacia arriba, abajo o a los lados; en rocaCaraPose solo se mueven los ojos
      (la roca no se ladea) y entra y sale sin salto; siestaMira la usa en la siesta y las emociones son leves y solo de
      los ojos.
   La parte con navegador (mide la roca cuadro a cuadro al colgar) es .github/colgar-roca-navegador.js.
   node .github/alma-tranquila.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m, f) => { if (c) console.log('✓ ' + m); else { console.log('::error file=' + (f || 'js/sa-nav.js') + '::' + m); fallo = 1; } };
const NAV = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8');
function fuente(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;   // una sola
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return NAV.slice(i, k + 1);
}
function fn(nombre, deps) {
  const fs0 = [nombre].concat(deps || []).map((x) => fuente(x));
  if (fs0.some((x) => !x)) return null;
  return new Function(fs0.join('\n') + '; return ' + nombre + ';')();
}
const RT = JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8')), T = RT.cara, X = T.expresiones, TOK = 'ds/tokens/roca.json';
const exs = Object.keys(X).filter((k) => k !== '_');

/* 1 · dos grupos */
const G = T.grupos || {}, LEV = G.leves || [], CONV = G.conversacion || [];
const enDos = exs.filter((k) => (LEV.indexOf(k) >= 0) + (CONV.indexOf(k) >= 0) !== 1);
ok(LEV.length > 0 && !enDos.length && LEV.concat(CONV).every((k) => X[k]), '1 · cada expresión está en uno solo de los grupos (leves o conversacion)' + (enDos.length ? ' → falta o sobra: ' + enDos.join(', ') + '. Ponla en cara.grupos.leves (solo si es suave) o en cara.grupos.conversacion' : ''), TOK);
const FUERTES = ['enojo', 'berrinche', 'llanto', 'asombro', 'nervios', 'preocupada', 'verguenza', 'triste', 'hurra', 'risa', 'amor'];
ok(FUERTES.every((k) => CONV.indexOf(k) >= 0), '1 · las fuertes (' + FUERTES.join(', ') + ') son de la conversación, nunca leves. Si una tiene que salir en reposo, que sea una leve nueva y suave, no esa', TOK);

/* 2 · el reposo */
const RP = T.ritmo && T.ritmo.reposo;
ok(!!RP && RP.leves.every((p) => LEV.indexOf(p[0]) >= 0), '2 · cara.ritmo.reposo.leves solo usa expresiones de cara.grupos.leves (pon las fuertes en la conversación, no en el reposo)', TOK);
const elige = fn('rocaReposoEx', ['rocaElige']), espera = fn('rocaReposoEspera');
ok(!!(elige && espera), '2 · sa-nav.js tiene una sola rocaReposoEx y una sola rocaReposoEspera');
if (elige && espera && RP) {
  const vistas = new Set(); let malas = 0;
  for (let i = 0; i <= 1000; i++) { const x = elige(i / 1000, T); if (!x || LEV.indexOf(x.nombre) < 0 || !x.solo || !(x.k > 0 && x.k <= .6) || !(x.dura > 0 && x.dura <= 4000)) malas++; else vistas.add(x.nombre); }
  ok(!malas && vistas.size >= 2, '2 · en reposo solo Microexpresiones: ' + [...vistas].join(', ') + ' (solo los ojos, a medias, de 4 s o menos)' + (malas ? ' → ' + malas + ' fuera de la regla' : ''));
  const malo = { grupos: { leves: ['alegre'] }, expresiones: X, ritmo: { reposo: { leves: [['enojo', 9], ['asombro', 9], ['alegre', 1]], k: .4, dura_s: 2 } } };
  ok([0, .3, .5, .9].every((a) => elige(a, malo).nombre === 'alegre'), '2 · aunque alguien ponga enojo o asombro en el reposo, rocaReposoEx no las devuelve (diseño: no se puede)');
  const pri = espera(0, .5, T), lo = espera(3, 0, T), hi = espera(3, 1, T);
  ok(pri >= 60000 && lo >= 120000 && hi <= 240000 && lo <= hi, '2 · la primera a los ' + pri / 1000 + ' s; después una cada ' + lo / 60000 + ' a ' + hi / 60000 + ' minutos (de vez en cuando)', TOK);
}

/* 3 · el cableado de la cara */
const ag = fuente('caraAgenda') || '';
ok(/rocaReposoEx\(Math\.random\(\), CT\)/.test(ag) && /rocaReposoEspera\(/.test(ag), '3 · caraAgenda elige la expresión de reposo con rocaReposoEx y su espera con rocaReposoEspera');
const usos = NAV.split('\n').filter((l) => /rocaPersonajeEx\(/.test(l) && !/function rocaPersonajeEx\(|^\s*(·|\/\*|\*)|rocaPersonajeEx\(personaje, azar, T\)/.test(l.trim().replace(/^·/, '·')));
const bloqueEsc = (ag.match(/if \(enEsc\) \{[\s\S]*?\n {4}\}/) || [''])[0];
ok(usos.length === 1 && /rocaPersonajeEx\(SI\.esc\.invitado/.test(bloqueEsc), '3 · las expresiones del personaje (rocaPersonajeEx) salen solo dentro de su mini escena (la Siesta), en un solo lugar' + (usos.length !== 1 ? ' (hay ' + usos.length + ')' : ''));
ok(/if \(enLl\) \{ caraLlamadaEx\(now\); CA\.prox = 0; return; \}/.test(ag) && /if \(!quieta\) \{ CA\.prox = 0; return; \}/.test(ag), '3 · al volver de una conversación (o del chat) el reloj de las microexpresiones empieza otra vez: nada sale de golpe al colgar');
ok(/!quieta \|\| enEsc/.test(ag), '3 · una microexpresión se va si empieza una escena (la escena pone la suya)');

/* 4 · las mini escenas: solo por inactividad o al tocar un espacio vacío */
const AP = RT.apertura || {};
ok(AP.al_abrir === false && /T\.al_abrir !== true/.test(fuente('rocaApertura') || ''), '4 · la apertura nunca es juguetona (ROCA.apertura.al_abrir false y rocaApertura lo respeta); las escenas solo en el banco', TOK);
const llamadasSi = NAV.split('\n').filter((l) => /siestaEmpieza\(/.test(l) && !/function siestaEmpieza\(/.test(l));
const oir = fuente('siestaOir') || '', paso = fuente('siestaPaso') || '';
ok(/vacio\(e\) && ST\.toque/.test(oir) && /siestaEmpieza\(siestaSiguiente\(\)\)/.test(oir), '4 · tocar un espacio vacío (nada que se pueda tocar ni la roca) empieza una escena');
ok(/else if \(ahora >= SI\.prox\) \{ for \(var k = 0; k < 6 && !siestaEmpieza\(siestaSiguiente\(\)\)/.test(paso) && /SI\.prox = Date\.now\(\) \+ rocaSiestaEspera\(n, ST\)/.test(fuente('siestaReloj') || '') && RT.siesta.primera_s >= 30, '4 · la siesta por inactividad: solo cuando pasa su espera (la primera a los ' + RT.siesta.primera_s + ' s sin actividad)');
const fuera = llamadasSi.filter((l) => !/siestaEmpieza\(siestaSiguiente\(\)\); k\+\+\); \}$|siestaEmpieza\(siestaSiguiente\(\)\); k\+\+\); if \(!SI\.esc\) siestaReloj|if \(siestaEmpieza\(e0\)\) hecho = e0|if \(E && siestaEmpieza\(\{ invitado: o\.probar\.invitado/.test(l.trim().split('//')[0].trim()));
ok(llamadasSi.length === 4 && !fuera.length, '4 · nadie más empieza una escena de la siesta (solo la inactividad, el toque en vacío y el banco SANav.siesta)' + (fuera.length ? ' → ' + fuera[0].trim().slice(0, 100) : ''));

/* 5 · en la llamada, los ojos van con lo que se dice */
const LL = T.llamada || {}, GS = RT.gestos || {};
const mal5 = Object.keys(LL.gestos || {}).filter((k) => k !== '_' && (!GS[k] || !X[LL.gestos[k]]));
ok(LL.gestos && !mal5.length && LL.gesto_s > 0 && LL.gesto_s <= 6, '5 · cara.llamada.gestos: cada gesto de rocaGesto lleva a una expresión que existe, unos segundos' + (mal5.length ? ' → ' + mal5.join(', ') : ''), TOK);
const lex = fn('rocaCaraLlamadaEx');
ok(!!lex && lex(true, T, 'nopudo') === LL.gestos.nopudo && lex(true, T, null) === LL.habla && lex(false, T, 'escucha') === LL.escucha, '5 · rocaCaraLlamadaEx: con un gesto, su expresión; sin gesto, la de habla o escucha');
ok(/CA\.gesto = \{ k: k, t0: now \}/.test(fuente('gestoPon') || '') && /rocaCaraLlamadaEx\(AL\.habla, CT, g\)/.test(fuente('caraLlamadaEx') || ''), '5 · gestoPon anota lo que se dijo y caraLlamadaEx lo lleva a los ojos (solo los ojos, como siempre en la llamada)');

/* 6 · al colgar */
const C = RT.viajes.colgar || {};
ok(C.estilo && RT.viajes[C.estilo] && C.ventana_ms >= 3000 && C.gracia_ms >= 500 && C.gracia_ms <= 3000 && C.max_px_cuadro > 0 && C.max_px_cuadro <= 16, '6 · ROCA.viajes.colgar: con un estilo de viaje que existe, su ventana, su gracia y el salto máximo (16 px o menos por cuadro)', TOK);
const toque = fn('rocaColgarToque'), viaja = fn('rocaColgarViaja');
ok(!!(toque && viaja), '6 · sa-nav.js tiene una sola rocaColgarToque y una sola rocaColgarViaja');
if (toque && viaja) {
  ok(toque({ llamada: true }, C) === 'colgar' && toque({ llamada: true, tocar: true }, C) === 'pagina' && toque({ llamada: true, chat: true }, C) === 'chat', '6 · en la llamada: tocar la roca la cuelga (o hace lo de la página, como plegar el tablero; en el chat, vuelve a la voz)');
  ok(toque({ desde_ms: 200 }, C) === 'nada' && toque({ desde_ms: C.gracia_ms + 1 }, C) === null && toque({ desde_ms: Infinity }, C) === null, '6 · un toque hasta ' + C.gracia_ms + ' ms después de colgar no hace nada; después, lo de siempre');
  ok(viaja({ llamada: true }, C) && viaja({ desde_ms: 1000 }, C) && !viaja({ desde_ms: C.ventana_ms + 1 }, C) && !viaja({ llamada: true, rm: true }, C) && !viaja({ llamada: true, arrastre: true }, C), '6 · en la llamada y hasta ' + C.ventana_ms / 1000 + ' s después de colgar la roca se mueve con su viaje; nunca con reducir movimiento ni arrastrándola');
}
const esc = fuente('escena') || '', up = (NAV.match(/function up\(e\) \{[\s\S]*?\n {4}\}/) || [''])[0];
ok(/if \(rocaColgarViaja\(\{ llamada: AL\.on, desde_ms: colgarDesde\(\)/.test(esc) && /\) piedraViaje\(tn\);/.test(esc), '6 · SANav.escena mueve la roca con piedraViaje en la llamada y al colgar');
ok(/var qt = rocaColgarToque\(/.test(up) && /if \(qt === "colgar"\) almaEnd\(false\)/.test(up) && /if \(qt === "nada"\) return;/.test(up), '6 · tocar la roca del inicio decide con rocaColgarToque');
ok(/AL\.finT = Date\.now\(\)/.test(fuente('almaEnd') || '') || (/^\s*function almaEnd\(remote\) \{\s*llamadaCierra\(\);/.test(fuente('almaEnd') || '') && /AL\.finT = Date\.now\(\)/.test(fuente('llamadaCierra') || '')), '6 · almaEnd anota cuándo colgó (o su cierre común, llamadaCierra; Decisión 135)');
const pv = fuente('piedraViaje') || '';
ok(/rocaViaje\(est, dist, 1, V\.energia, RM, VJ\)/.test(pv) && /V\.anim = \{ t0: rocaAhora\(\)/.test(pv) && /\+\+TP\.gen/.test(pv), '6 · piedraViaje usa el viaje de siempre (rocaViaje, V.anim con rocaTrayecto) y cancela lo que el resorte dejó esperando');
/* El mismo lugar pedido otra vez a medio camino (llega la tarjeta de la llamada): un solo viaje. Corre escena con dobles de la página. */
try {
  const n = new Function(fuente('rocaDestinoSigue') + `
    var root = {}, RM = false, stoneDrag = false, dragging = false, PB = 74, n = 0, V = { anim: null, pos: null }, VJ = { colgar: {} }, RS = {}, E = { ov: { classList: { remove: function () {} } } }, AL = { on: true, esc: true, escO: null };
    function stoneTarget() { return { x: 844 * AL.escO.x, y: 390 * AL.escO.y, s: AL.escO.s }; } function viajeReset() { V.anim = null; } function escPiedra() {} function colgarDesde() { return Infinity; } function rocaColgarViaja() { return true; }
    function rocaMs(x) { return x; } function setTimeout() {} function viajeTema() {} function piedraDosTiempos() {} function piedraPorLinea() {} function piedraGiro() {}
    function piedraViaje(t) { n++; V.anim = { va: t }; }
    ${fuente('escena')}
    var br = function (tema, x) { escena({ x: x || .867, y: .81, s: 74, libres: ['br'], tema: tema }); return n; };
    return [br(''), br('t1'), AL.escO.tema, br('t1', .5), (V.anim = null, br('t1', .5))];`)();
  ok(n.join() === '1,1,t1,2,3' && /, va: t \}/.test(pv), '6 · el mismo lugar pedido otra vez no empieza de nuevo el viaje de la roca (y otro lugar, o sin viaje, sí)' + (n.join() === '1,1,t1,2,3' ? '' : ' → ' + n.join()), 'js/sa-nav.js');
} catch (e) { ok(false, '6 · escena no corrió con los dobles: ' + e.message, 'js/sa-nav.js'); }

/* 7 · quieta en su lugar del inicio (Decisión 015) */
const INI = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8');
const vp = fuente('viajePaso') || '';
ok(!/flota: true/.test((INI.match(/SANav\.mount\(\{[^\n]*/) || [''])[0]) && /var vivo = AL\.on && !V\.quieta && [^\n]*!RM;/.test(vp) && !/\bcasa\b/.test(vp.split('\n').filter((l) => /var vivo/.test(l)).join('')),
  '7 · en su lugar del inicio la roca no flota: solo en la conversación (viajePaso; el inicio no pide flota). Para que se mueva, la siesta o un toque en un espacio vacío', 'js/sa-nav.js');
const cp = fn('rocaCaraPose', ['rocaExCurva']);
ok(!!cp, '7 · sa-nav.js tiene una sola rocaCaraPose');
if (cp) {
  const base = (T.espera_s + T.forma_s + T.saludo_s) * 1000, quieto = (q) => !q.roca.dy && !q.roca.rot && Math.abs(q.roca.sx - 1) < 1e-6 && Math.abs(q.roca.sy - 1) < 1e-6;
  let mal = 0; for (let ms = 0; ms <= 40000; ms += 250) if (!quieto(cp(base + ms, T, false, { formada: true, abre: ms + 5000 }))) mal++;
  ok(!mal, '7 · con la cara puesta y la mirada de lado, la roca no se ladea ni se mueve (40 s): mirar de lado es solo de los ojos' + (mal ? ' → ' + mal + ' cuadros con la roca movida' : ''));
  const RP7 = T.ritmo.reposo || {}, malas = [];
  (RP7.leves || []).forEach((p) => { for (let t = 0; t <= RP7.dura_s * 1000; t += 100) { const q = cp(base + 20000 + t, T, false, { formada: true, abre: 30000, ex: { nombre: p[0], t: t, dura: RP7.dura_s * 1000, k: RP7.k, solo: true, reposo: true } }); if (!quieto(q)) { malas.push(p[0]); break; } } });
  ok(!malas.length, '7 · las Microexpresiones del reposo (' + (RP7.leves || []).map((p) => p[0]).join(', ') + ') solo mueven los ojos, no el cuerpo' + (malas.length ? ' → mueven la roca: ' + malas.join(', ') : ''));
}
ok(/solo: x\.solo, reposo: true \}/.test(ag) && /reposo: !!CA\.ex\.reposo/.test(fuente('caraPinta') || ''), '7 · caraAgenda marca las Microexpresiones del reposo (reposo) y caraPinta se lo pasa a rocaCaraPose');

/* 8 · quieta pero viva: el pulso y el halo */
const sr = fuente('stoneRender') || '', jp = fuente('jPaso') || '', al = fuente('almaLoop') || '', PU = RT.pulso || {};
ok(PU.quieta < 0 && PU.ciclo_s > 0 && /J\.p = \(1 - Math\.cos\(2 \* Math\.PI \* \(\(t % PULSE\) \/ PULSE\)\)\) \/ 2;/.test(jp) && /jStep\(t, lv\);/.test(al),
  '8 · el pulso de la roca corre siempre (J.p con ROCA.pulso.ciclo_s ' + PU.ciclo_s + ' s, en cada cuadro de almaLoop) y quieta late ' + (PU.quieta * 100).toFixed(0) + ' %', 'ds/tokens/roca.json');
ok(/quieta \? 1 \+ ROCA\.pulso\.quieta \* J\.p \* sk/.test(sr) && /setProperty\("--halo", clamp\(aH\.x \* \(quieta \? \.45 \+ 1\.05 \* J\.p \* sk/.test(sr) && /setProperty\("--lit", \(aL\.x \+ \(quieta \? \.35 \* J\.p \* sk/.test(sr),
  '8 · en su lugar del inicio (quieta) la roca late con su tamaño, su halo (--halo) y su luz (--lit) en el mismo ciclo: no flota, pero el pulso y el brillo siguen como siempre');
ok(!/J\.p|--halo|--lit|opacity/.test((NAV.match(/function entradaTf\(\) \{[\s\S]*?\n  \}/) || [''])[0]), '8 · la entrada de la roca (entradaTf) no toca el pulso, el halo, la luz ni la esconde');

/* 9 · los ojos siguen a lo que vuelve */
const ms9 = fn('rocaMiraSigue'), SG = (T.mira || {}).sigue;
ok(!!(ms9 && SG && SG.x > 0 && SG.y > 0 && SG.suave_ms > 0 && SG.cambia > 1), '9 · una sola rocaMiraSigue y sus números en cara.mira.sigue (x, y, lejos_px, min_px, cambia, suave_ms)', TOK);
if (ms9 && SG) {
  const roca = { x: 195, y: 350, R: 95 };
  const L = [{ x: 195, y: 150, lejos: 60 }, { x: 330, y: 350, lejos: 120 }, { x: 60, y: 600, lejos: 3 }];
  const a = ms9(roca, L, SG, -1), b = ms9(roca, L, SG, 0), c = ms9(roca, [{ x: 195, y: 150, lejos: 100 }, { x: 330, y: 350, lejos: 120 }], SG, 0);
  const d = ms9(roca, [{ x: 195, y: 150, lejos: 80 }], SG, -1), z = ms9(roca, [{ x: 10, y: 10, lejos: SG.min_px - .5 }], SG, -1), f = ms9(roca, [{ x: 60, y: 700, lejos: 40 }], SG, -1);
  ok(a.i === 1 && a.x > .5 && Math.abs(a.y) < .05 && b.i === 1 && c.i === 0 && d.i === 0 && d.y < -.5 && Math.abs(d.x) < .05 && z.i === -1 && !z.x && !z.y && f.x < 0 && f.y > 0 && [a, b, c, d, f].every((q) => Math.hypot(q.x, q.y) <= 1 + 1e-9),
    '9 · rocaMiraSigue mira al que está más lejos de su lugar (uno a la vez), no salta a otro salvo que esté ' + SG.cambia + ' veces más lejos, mira arriba, abajo y a los lados, y si ya llegaron todos mira al frente');
  const cp9 = fn('rocaCaraPose', ['rocaExCurva']);
  if (cp9) {
    const base = (T.espera_s + T.forma_s + T.saludo_s) * 1000 + 20000, op = (m) => ({ formada: true, abre: 30000, mira: m });
    const p0 = cp9(base, T, false, op(null)), p1 = cp9(base, T, false, op({ x: 1, y: -1, w: 1 })), pw = cp9(base, T, false, op({ x: 1, y: -1, w: 0 })), pr = cp9(base, T, true, op({ x: 1, y: -1, w: 1 }));
    const quieto = (q) => !q.roca.dy && !q.roca.rot && Math.abs(q.roca.sx - 1) < 1e-6 && Math.abs(q.roca.sy - 1) < 1e-6;
    let saltoMax = 0, prev = null; for (let k = 0; k <= 100; k++) { const q = cp9(base, T, false, op({ x: .8, y: .6, w: k / 100 })); if (prev) saltoMax = Math.max(saltoMax, Math.abs(q.ojos.a1.cx - prev.ojos.a1.cx) + Math.abs(q.ojos.a1.cy - prev.ojos.a1.cy)); prev = q; }
    const pm = cp9(base, T, false, op({ x: -1, y: -1, w: 1 }));
    ok(p1.ojos && p0.ojos && p1.ojos.a1.cx > pm.ojos.a1.cx + SG.x && p1.ojos.a1.cy < p0.ojos.a1.cy - SG.y * .5 && quieto(p1) && pw.ojos.a1.cx === p0.ojos.a1.cx && pw.ojos.a1.cy === p0.ojos.a1.cy && pr.ojos.a1.cy === cp9(base, T, true, op(null)).ojos.a1.cy && saltoMax < 2,
      '9 · en rocaCaraPose la mirada que sigue mueve solo los ojos (de lado y arriba o abajo; la roca no se ladea), entra y sale sin salto (w) y con reducir movimiento no corre');
  }
  const EM = SG.emociones || {};
  ok(EM.prob > 0 && EM.prob <= .6 && [EM.sale, EM.llega].every((k) => LEV.indexOf(k) >= 0) && EM.k <= .6 && EM.dura_s <= 3,
    '9 · las emociones de la mirada (' + EM.sale + ', ' + EM.llega + ') son leves, a medias, cortas y no salen en todas las escenas (prob ' + EM.prob + ')', TOK);
  const sm9 = fuente('siestaMira') || '', se9 = fuente('siestaEmocion') || '';
  ok(/siestaMira\(now\);/.test(fuente('siestaPaso') || '') && /rocaMiraSigue\(p, L, SG|rocaMiraSigue\(p, L, T,/.test(sm9) && /AF\.donde\(\)/.test(sm9) && /!q\.agarrado/.test(sm9) && /mira: SI\.mira\.w > \.002 \? \{ x: SI\.mira\.x, y: SI\.mira\.y, w: SI\.mira\.w \}/.test(fuente('caraPinta') || '') &&
    /reposo: true, mira: true/.test(se9) && /grupos\.leves \|\| \[\]\)\.indexOf\(n\) < 0/.test(se9),
    '9 · conectado: la siesta (siestaPaso → siestaMira) mira con rocaMiraSigue lo que vuelve (AlmaFisica.donde, nunca lo que lleva en la mano), caraPinta se la pasa a rocaCaraPose y las emociones son solo de los ojos y solo leves');
}

process.exit(fallo);
