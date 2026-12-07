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
ok(/AL\.finT = Date\.now\(\)/.test(fuente('almaEnd') || ''), '6 · almaEnd anota cuándo colgó');
const pv = fuente('piedraViaje') || '';
ok(/rocaViaje\(est, dist, 1, V\.energia, RM, VJ\)/.test(pv) && /V\.anim = \{ t0: rocaAhora\(\)/.test(pv) && /\+\+TP\.gen/.test(pv), '6 · piedraViaje usa el viaje de siempre (rocaViaje, V.anim con rocaTrayecto) y cancela lo que el resorte dejó esperando');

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

process.exit(fallo);
