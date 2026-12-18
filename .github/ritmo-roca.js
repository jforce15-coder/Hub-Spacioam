/* El Ritmo de Alma y la Escena juguetona de la apertura (Juan, 4-dic-2026; ds/tokens/roca.json: ritmo y apertura).
   Revisa, sin navegador, las funciones puras de js/sa-nav.js y su cableado:
   1. rocaRitmo, la única que dice qué tan rápido se mueve la roca: la base es más lenta que antes (k < 1); las expresiones
      calmas (triste, sueño, piensa) más lentas y la alegría, la risa y el hurra un poco más rápidas; sube calma → importante
      → urgente → Súper urgente con cualquier expresión; Súper urgente toma el estilo Carril; con reducir movimiento, siempre
      la base (sin cambios de velocidad).
   2. rocaUrgenteDicho: «esto es urgente» (sin tildes ni mayúsculas) y nada más.
   3. rocaEstiloPara: con el ritmo de Súper urgente, siempre Carril; sin él, igual que antes.
   4. rocaApertura: el ciclo 4 + 1 estricto entre las aperturas que cuentan, la rotación Atorado → Perdido → Pelea, y las que
      no pueden llevar escena (reducir movimiento, escondida, conversación, logo ΛLMΛ, urgente) no cuentan ni la llevan.
   5. Nadie más multiplica tiempos: el reloj de la roca (rocaAhora, rocaMs) usa el k de rocaRitmo; los movimientos de la roca
      (viaje, gesto, siesta, cara, ojos, escena) no leen performance.now() ni Date.now(), y sus esperas pasan por rocaMs (también lo que la siesta suelta); la
      caída de los botones (js/alma-fisica.js) toma el k de SANav.rocaRitmo().
   6. Nunca más de 3 destellos por segundo, aun al ritmo más rápido: las marcas que cambian de luz y el Aviso del halo.
   7. La escena: nunca con reducir movimiento, la roca no cambia de tamaño mientras viaja, nada la tapa, un toque salta al
      final y la página la llama al aparecer el inicio.
   node .github/ritmo-roca.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=js/sa-nav.js::' + m); fallo = 1; } };
const NAV = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8');
const FIS = fs.readFileSync(path.join(R, 'js/alma-fisica.js'), 'utf8');
const INI = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8');
function fuente(nombre, src) {
  src = src || NAV;
  const i = src.indexOf('function ' + nombre + '(');
  if (i < 0 || src.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;   // una sola
  let j = src.indexOf('{', i), n = 0, k = j;
  for (; k < src.length; k++) { if (src[k] === '{') n++; else if (src[k] === '}' && --n === 0) break; }
  return src.slice(i, k + 1);
}
function fn(nombre, deps) {
  const fs0 = [nombre].concat(deps || []).map((x) => fuente(x));
  if (fs0.some((x) => !x)) return null;
  return new Function(fs0.join('\n') + '; return ' + nombre + ';')();
}
const T = JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8'));
const RT = T.ritmo || {}, VJ = T.viajes; let AP = T.apertura || {};
const ANIMOS = [null, 'nada'].concat(Object.keys(RT.animo || {}).filter((k) => k !== '_'));

/* 1 · rocaRitmo */
const ritmo = fn('rocaRitmo');
ok(typeof ritmo === 'function', '1 · sa-nav.js tiene una sola rocaRitmo');
if (ritmo) {
  const k = (e) => ritmo(e, RT).k;
  ok(+RT.base > 0 && +RT.base < 1 && k({}) === +RT.base, `1 · la base es más lenta que antes: k = ${RT.base} (< 1)`);
  ok(+RT.base <= .7, '1 · la base es la que pidió Juan (0,6 de hoy, nunca más de 0,7)');
  ['triste', 'sueno', 'piensa'].forEach((x) => ok(k({ ex: x }) < k({}), `1 · ${x} va más lento que la base (${k({ ex: x }).toFixed(3)} < ${k({}).toFixed(3)})`));
  ['alegre', 'risa', 'hurra'].forEach((x) => ok(k({ ex: x }) > k({}) && k({ ex: x }) < k({}) * 1.35, `1 · ${x} va un poco más rápido que la base (${k({ ex: x }).toFixed(3)})`));
  ANIMOS.forEach((ex) => {
    const c = k({ ex }), i = k({ ex, aviso: 'importante' }), u = k({ ex, aviso: 'urgente' }), s = k({ ex, aviso: 'urgente', urgente_min: 60 });
    ok(c < i && i < u && u < s, `1 · con ${ex || 'ninguna expresión'} sube calma ${c.toFixed(3)} < importante ${i.toFixed(3)} < urgente ${u.toFixed(3)} < súper ${s.toFixed(3)}`);
    ok([c, i, u, s].every((x) => x >= +RT.min && x <= +RT.tope), `1 · con ${ex || 'ninguna expresión'} el ritmo queda entre ${RT.min} y ${RT.tope}`);
  });
  const sup = ritmo({ aviso: 'urgente', urgente_min: RT.super.min_sin_atender }, RT);
  ok(sup.nivel === 'super' && sup.estilo === 'carril' && VJ && VJ.carril, '1 · un urgente sin atender ' + RT.super.min_sin_atender + ' min es Súper urgente y toma el estilo Carril (está en ROCA.viajes)');
  ok(ritmo({ aviso: 'urgente', urgente_min: RT.super.min_sin_atender - .1 }, RT).nivel === 'urgente', '1 · antes de los ' + RT.super.min_sin_atender + ' min sigue siendo urgente (sin Carril)');
  ok(ritmo({ aviso: 'importante', urgente_min: 99 }, RT).nivel === 'importante', '1 · un importante viejo no es Súper urgente');
  ok(ritmo({ dicho: true }, RT).nivel === 'super' && ritmo({ dicho: true }, RT).estilo === 'carril', '1 · si la persona dice «esto es urgente», Súper urgente con Carril aunque no haya aviso');
  ok(ritmo({ aviso: 'urgente', urgente_min: 60, ex: 'triste' }, RT).k === ritmo({ dicho: true, ex: 'hurra' }, RT).k && sup.k === Math.min(+RT.tope, +RT.super.k), '1 · Súper urgente: la velocidad máxima, sea cual sea la expresión');
  ok(ritmo({ aviso: 'urgente' }, RT).estilo === null && ritmo({}, RT).estilo === null, '1 · fuera de Súper urgente no impone estilo');
  ok([{}, { ex: 'hurra' }, { ex: 'triste' }, { aviso: 'importante' }, { aviso: 'urgente' }, { aviso: 'urgente', urgente_min: 60 }, { dicho: true }]
    .every((e) => { const r = ritmo(Object.assign({ rm: true }, e), RT); return r.k === +RT.base && r.estilo === null; }), '1 · con reducir movimiento, siempre la base y sin Carril (sin cambios de velocidad)');
}

/* 2 · «esto es urgente» */
const dicho = fn('rocaUrgenteDicho');
ok(typeof dicho === 'function', '2 · sa-nav.js tiene una sola rocaUrgenteDicho');
if (dicho) {
  ['Esto es urgente', 'ESTO ES URGENTE!!', 'Oye, esto es urgente: llama ya.', 'ésto es urgénte'].forEach((t) => ok(dicho(t, RT), `2 · «${t}» → Súper urgente`));
  ['Esto no es urgente', 'Es urgente esto', 'urgente', '', null, 'resto es urgentemente'].forEach((t) => ok(!dicho(t, RT), `2 · «${t}» → no`));
}

/* 3 · Súper urgente toma Carril */
const para = fn('rocaEstiloPara', ['rocaEstilo']);
ok(typeof para === 'function', '3 · sa-nav.js tiene una sola rocaEstiloPara');
if (para && ritmo) {
  const sup = ritmo({ dicho: true }, RT);
  ok(['general', 'salud', 'familia', 'serio'].every((t) => [0, 3].every((e) => [true, false].every((c) => para(t, e, c, .5, VJ, sup) === 'carril'))), '3 · con Súper urgente, siempre Carril (cualquier tema, energía, con o sin Claudio)');
  ok(para('salud', 2, false, .5, VJ, ritmo({}, RT)) === para('salud', 2, false, .5, VJ) && para('general', 3, true, .5, VJ, null) === VJ.claudio, '3 · sin Súper urgente, el estilo de siempre');
}
ok(/var rit = rocaRitmoAhora\(\)[^;]*, estilo = rocaEstiloPara\([^;]*, VJ, rit\)/.test(fuente('viajeIr') || ''), '3 · viajeIr pasa el ritmo de ahora a rocaEstiloPara');

/* 4 · el ciclo 4 + 1 y la rotación */
const ap = fn('rocaApertura');
ok(typeof ap === 'function', '4 · sa-nav.js tiene una sola rocaApertura');
ok(AP.cada === 5 && JSON.stringify(AP.escenas) === '["atorado","perdido","pelea"]', '4 · ROCA.apertura: cada 5, Atorado → Perdido → Pelea');
ok((AP.escenas || []).every((x) => AP[x] && new RegExp('\\b' + x + ': function \\(S, B\\)').test(fuente('esCapa') ? NAV : '')), '4 · cada escena tiene sus tokens y su función en ESCENAS');
/* Alma tranquila (Juan, 5-dic-2026): con los tokens de verdad (al_abrir false) nunca hay escena al abrir. El ciclo se
   sigue probando con al_abrir encendido (las escenas se quedan para el banco de prueba). */
if (ap) {
  const real = AP; let nr = 0, alguna = false;
  for (let i = 1; i <= 45; i++) { const a = ap(nr, {}, real); nr = a.n; alguna = alguna || !!a.escena || a.cuenta; }
  ok(real.al_abrir === false && !alguna, '4 · Alma tranquila: con ROCA.apertura.al_abrir false ninguna apertura es juguetona ni cuenta');
}
const AP0 = AP; { const c = {}; for (const q in AP0) c[q] = AP0[q]; c.al_abrir = true; AP = c; }
if (ap) {
  let n = 0; const salen = [];
  for (let i = 1; i <= 45; i++) { const a = ap(n, {}, AP); n = a.n; salen.push(a.escena); }
  const donde = salen.map((x, i) => x ? i + 1 : 0).filter(Boolean);
  ok(JSON.stringify(donde) === JSON.stringify([5, 10, 15, 20, 25, 30, 35, 40, 45]), `4 · 4 normales y la 5.ª juguetona, estricto (salen en ${donde.join(', ')})`);
  ok(JSON.stringify(salen.filter(Boolean)) === JSON.stringify(['atorado', 'perdido', 'pelea', 'atorado', 'perdido', 'pelea', 'atorado', 'perdido', 'pelea']), '4 · rotan Atorado → Perdido → Pelea → Atorado…');
  ok(n >= 0 && n <= AP.cada * AP.escenas.length, '4 · lo guardado no crece sin fin (vuelve a empezar tras ' + AP.cada * AP.escenas.length + ')');
  ['rm', 'escondida', 'conversacion', 'logo', 'urgente'].forEach((x) => {
    const r = [0, 3, 4, 9, 14].map((m) => ap(m, { [x]: true }, AP));
    ok(r.every((a, i) => !a.cuenta && a.escena === null && a.n === [0, 3, 4, 9, 14][i]), `4 · con ${x} no hay escena y la apertura no cuenta`);
  });
  n = 0; const mix = []; const bloquea = [null, 'logo', null, 'rm', null, null, 'conversacion', null, 'urgente', 'escondida', null];
  bloquea.forEach((x) => { const a = ap(n, x ? { [x]: true } : {}, AP); if (a.cuenta) n = a.n; mix.push(a.escena); });
  ok(mix.indexOf('atorado') === 7 && mix.filter(Boolean).length === 1, '4 · las que no cuentan no corren el ciclo: la 5.ª que cuenta lleva la escena');
  ok(ap(4, {}, AP).escena === 'atorado' && ap(9, {}, AP).escena === 'perdido' && ap(14, {}, AP).escena === 'pelea' && ap('x', {}, AP).escena === null, '4 · lo guardado (sa_alma_apertura_n) dice cuál sigue; si está roto, empieza de cero');
}
AP = AP0;
const emp = fuente('aperturaEmpieza') || '';
ok(/rocaApertura\(n, est, AP\)/.test(emp) && /rm: RM/.test(emp) && /logo: logo/.test(emp) && /urgente: AV\.gana === "urgente" \|\| rit\.nivel === "super"/.test(emp), '4 · aperturaEmpieza decide con rocaApertura (reducir movimiento, logo y urgente o Súper urgente)');
ok(/if \(a\.cuenta && \(B \|\| !a\.escena\)\)/.test(emp) && /localStorage\.setItem\("sa_alma_apertura_n"/.test(emp), '4 · guarda la cuenta solo si la apertura cuenta (y si a la escena le faltan sus botones, la próxima lo vuelve a intentar)');

/* 5 · nadie más multiplica tiempos */
{
  const llamadas = NAV.split('\n').filter((l) => !/var ROCA = /.test(l) && /(=|return|\(|,|;)\s*rocaRitmo\(/.test(l));
  ok(llamadas.length === 1 && /RR\.r = rocaRitmo\(/.test(fuente('rocaRitmoAhora') || ''), '5 · rocaRitmo se llama en un solo lugar: rocaRitmoAhora' + (llamadas.length !== 1 ? ' (hay ' + llamadas.length + ')' : ''));
}
ok(/RR\.t \+= \(n - RR\.prev\) \* RR\.k/.test(fuente('rocaAhora') || '') && /\/ RR\.k/.test(fuente('rocaMs') || '') && /RR\.k = RR\.r\.k/.test(fuente('rocaRitmoAhora') || ''), '5 · el reloj de la roca (rocaAhora) y sus esperas (rocaMs) van con el k de rocaRitmo');
{
  const usos = NAV.split('\n').filter((l) => /RR\.k\b/.test(l) && !/function rocaAhora|function rocaMs|RR\.k = RR\.r\.k|var RR = /.test(l));
  ok(usos.length === 0, '5 · nadie más usa RR.k (multiplicar tiempos a mano) ' + (usos.length ? '→ ' + usos[0].trim().slice(0, 90) : ''));
}
ok(/rocaRitmoAhora\(\); var rt = rocaAhora\(\);/.test(NAV) && /viajePaso\(rt\)/.test(NAV) && /siestaPaso\(rt\)/.test(NAV) && /escenaPaso\(rt\)/.test(NAV), '5 · el bucle de Alma toma el ritmo y corre viaje, siesta y escena con el reloj de la roca');
{
  /* Esperas o relojes que no son movimiento (cuándo toca, no cuánto dura): fuera de la regla, con su razón. */
  const FUERA = { viajeTema: 'cuánto espera entre viajes de tema', siestaReloj: 'cuándo toca la próxima siesta', siestaPaso: 'cuándo toca la próxima siesta (el movimiento usa now)', ojosGuarda: 'cada cuánto se guarda', siestaOir: 'cada cuánto un toque despierta una siesta', ojosPaso: 'cuánto lleva desde que vio los ojos (guardado entre aperturas; el dibujo usa now)', ojosIdos: 'si los ojos ya se fueron (lo guardado entre aperturas; la llamada no los trae)', aperturaHace: 'cuánto pasó desde la apertura anterior (guardado entre aperturas: decide si la app se reabre; el movimiento usa rocaAhora)' };
  const nombres = Array.from(new Set((NAV.match(/function (es[A-Z]\w*|escena\w*|viaje\w*|siesta\w*|gesto\w*|cara\w*|ojos\w*|apertura\w*)\(/g) || []).map((x) => x.slice(9, -1))));
  const malos = nombres.filter((x) => !FUERA[x] && /performance\.now\(\)|Date\.now\(\)/.test(fuente(x) || ''));
  ok(nombres.length > 60 && malos.length === 0, `5 · los ${nombres.length} movimientos de la roca (viaje, gesto, siesta, cara, ojos, escena) usan el reloj de la roca, nunca performance.now() ni Date.now()` + (malos.length ? ' → ' + malos.join(', ') : ''));
  const sp = fuente('siestaPaso') || '';
  ok(/\(now - SI\.t0\)/.test(sp) && /\(now - SI\.corte\.t0\)/.test(sp), '5 · siestaPaso mueve la siesta con su reloj (now), no con Date.now()');
{ const sl = (fuente('siestaManos') || '') + (fuente('siestaSuelta') || ''); const t = (sl.match(/AF\.soltar\([^)]*ms: /g) || []).length; ok(t > 0 && t === (sl.match(/AF\.soltar\([^)]*ms: rocaMs\(/g) || []).length, '5 · lo que la siesta suelta vuelve con el reloj de la roca: AF.soltar(…, { ms: rocaMs(…) }), nunca ms sueltos'); }
  /* Cada setTimeout de un movimiento: su espera (lo que va tras la última coma) pasa por rocaMs. */
  const esperas = [];
  nombres.map((x) => fuente(x) || '').join('\n').replace(/setTimeout\(/g, (m0, at, todo) => {
    let n = 1, k = at + m0.length, coma = -1;
    for (; k < todo.length && n; k++) { const ch = todo[k]; if ('([{'.includes(ch)) n++; else if (')]}'.includes(ch)) n--; else if (ch === ',' && n === 1) coma = k; }
    esperas.push(todo.slice(coma + 1, k - 1).trim());
    return m0;
  });
  /* Fuera: 0 (ya), quitar la clase de la animación CSS de un botón (no de la roca) y la espera de los ojos (cuánto lleva guardado). */
  const sinRitmo = esperas.filter((x) => !/^(rocaMs\(.*\)|0|RM \? 0 : rocaMs\(.*\)|900|q - el \+ 30)$/.test(x));
  ok(esperas.length >= 5 && sinRitmo.length === 0, `5 · las ${esperas.length} esperas de los movimientos pasan por rocaMs` + (sinRitmo.length ? ' → ' + sinRitmo.join(' · ') : ''));
}
ok(/function ritmo\(\) \{[^}]*SANav\.rocaRitmo\(\)/.test(FIS) && /var k = ritmo\(\), dtR = dt \* k;/.test(FIS) && (FIS.match(/dt \* k\b/g) || []).length === 1, '5 · la caída de los botones toma el k de SANav.rocaRitmo() (una sola vez: dtR)');
ok(/paso\(f, f\.rit \|\| f\.espera > 0 \? dtR : dt,/.test(FIS) && /f\.rit = true/.test(fuente('lanzar', FIS) || ''), '5 · la entrada (lanzar) cae con el reloj de la roca; el dedo, con el de verdad');
ok(/rocaRitmo: function \(\) \{[^}]*RR\.r \|\| rocaRitmoAhora\(\)|rocaRitmo: function \(\) \{[^}]*rocaRitmoAhora\(\)/.test(NAV), '5 · SANav.rocaRitmo() da el ritmo de ahora');

/* 6 · nunca más de 3 destellos por segundo */
{
  const tope = +RT.tope, LUZ = ['brilla', 'resbala', 'cae', 'sube', 'flota', 'baja', 'sale', 'rafaga'], M = T.cara.marcas || {};
  const rapidas = Object.keys(M).filter((k) => M[k] && LUZ.indexOf(M[k].mov) >= 0 && M[k].ciclo_ms / tope < 1000 / 3);
  ok(tope > 0 && rapidas.length === 0, `6 · al ritmo más rápido (× ${tope}) ninguna marca que cambia de luz pasa de 3 por segundo` + (rapidas.length ? ' → ' + rapidas.join(', ') : ''));
  ok(Object.keys(T.avisos || {}).filter((k) => T.avisos[k] && T.avisos[k].periodo_s).every((k) => T.avisos[k].periodo_s >= 1 / 3), '6 · el Aviso del halo: ningún periodo menor que 1/3 s');
  ok(/Math\.max\(1 \/ 3, \+o\.periodo_s\)/.test(NAV) && !/rocaAhora|rocaMs/.test(fuente('avisoAplica') || 'rocaAhora'), '6 · el halo late con el reloj de verdad (el ritmo no lo acelera) y nunca más de 3 veces por segundo');
}

/* 7 · la escena */
const puede = fuente('escenaPuede') || '';
ok(/^function escenaPuede\(\) \{ return !RM && /.test(puede) && /if \(!escenaPuede\(\)\) \{ escenaFin\(\); return; \}/.test(fuente('escenaPaso') || ''), '7 · nunca con reducir movimiento (ni la empieza ni la sigue)');
ok(/AP\[op\.escena\] && !RM && escenaPuede\(\)/.test(emp), '7 · ni siquiera a mano (SANav.apertura({ escena })) con reducir movimiento');
{
  const tam = fn('esTam', []);
  let bien = false;
  try {
    const f = new Function('var ES = { R: { s: 1, mueve: true } }, tw = 0; function esTw(ms, fn, listo) { tw++; fn(1); if (listo) listo(); } function esSuave(u) { return u; } function esLerp(a, b, u) { return a + (b - a) * u; }\n' + fuente('esTam') + '\nreturn function () { var a = esTam(2, 300); ES.R.mueve = false; var b = esTam(.5, 300); return [a, b, ES.R.s, tw]; };')();
    const r = f(); bien = r[0] === false && r[1] === true && r[2] === .5 && r[3] === 1;
  } catch (e) { bien = false; }
  ok(tam && bien, '7 · la roca no cambia de tamaño mientras viaja (esTam se niega con la roca en movimiento)');
}
ok(/R\.s = s0;/.test(fuente('esVa') || ''), '7 · al viajar, su tamaño queda fijo (esVa)');
ok(/E\.ov\.insertBefore\(c, E\.stone\)/.test(fuente('esCapa') || ''), '7 · nada la tapa: las marcas de la escena van detrás de la roca');
ok(/addEventListener\("pointerdown", function \(e\) \{ if \(ES\.on\) escenaFin\(e\.target\); \}, true\)/.test(fuente('escenaOir') || ''), '7 · un toque salta al final (y el botón tocado queda en su lugar, usable)');
ok(/now - ES\.t0 > \(AP\.tope_ms \+ AP\.fin_ms\)/.test(fuente('escenaPaso') || '') && AP.tope_ms <= 6000, '7 · el tope: ninguna escena pasa de ' + AP.tope_ms + ' ms de su reloj');
ok(/SANav\.apertura && SANav\.apertura\((APP \? \{ aterriza: true \} : null)?\)/.test(INI) && /AlmaFisica\.gravedad\(\)/.test(INI), '7 · el inicio llama SANav.apertura() al aparecer (y si no hay escena, la caída de siempre)');
ok(/apertura: function \(op\) \{ return aperturaEmpieza\(op \|\| \{\}\); \}/.test(NAV), '7 · SANav.apertura(op) es aperturaEmpieza');

process.exit(fallo);
