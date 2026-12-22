/* Los invitados del mes y «Probar la roca» (Hub #1209 T5, docs/specs/roca-lenguaje-corporal.md §4 bis): a veces, en la
   conversación, la roca viaja con el movimiento sutil de un invitado del mes; completo solo en «Probar la roca» (Ajustes ›
   Personalidad, solo el administrador principal). Revisa, sin navegador:
   1. rocaInvitadosDelMes: diciembre trae 4 (Noel, Duende, Gruñón y el robot del mes); los demás meses, solo su robot.
   2. rocaPesosDia y rocaInvitadoHoy: según el día unos salen más (24 y 25 de diciembre, sobre todo Noel y nunca el robot).
   3. rocaInvitadoSale: uno por llamada como mucho; nunca con reducir movimiento, en temas no generales ni con energía < 2.
   4. Las trayectorias de los 7 invitados: empiezan en A y terminan en B sin saltos; la sutil es más chica que la completa,
      sin vuelta entera ni temblor; la completa con su vuelta (Brinco) y su temblor (Gigante).
   5. Nombres neutros y objetos propios: ningún nombre de personaje ni película (la regla PERSONAJE de .github/correcciones.js).
   6. En la llamada no suena nada: el único sonido es el cascabel de Noel completo, dentro de «Probar la roca».
   7. Todo conectado: viajeIr, la pista (aria-hidden), la luz, el reinicio por llamada, SANav.rocaProbar y SANav.rocaInvitados.
   8. «Probar la roca» en Ajustes › Personalidad: solo el principal, sin red ni nada guardado, botones de 44 px o más para
      los 8 movimientos, los 7 invitados, los 8 gestos y los 4 avisos, cada uno con su instrucción.
   node .github/roca-invitados.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m, f) => { if (c) console.log('✓ ' + m); else { console.log('::error file=' + (f || 'js/sa-nav.js') + '::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const NAV = leer('js/sa-nav.js'), INI = leer('alma/inicio.html');
function fuente(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;   // una sola
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return NAV.slice(i, k + 1);
}
function fn(nombre, deps) {
  const fs0 = [nombre].concat(deps || []).map(fuente);
  if (fs0.some((x) => !x)) return null;
  return new Function(fs0.join('\n') + '; return ' + nombre + ';')();
}
const T = JSON.parse(leer('ds/tokens/roca.json')), IV = T.invitados || {}, VJ = T.viajes || {};
const TODOS = ['brinco', 'chatarra', 'esquive', 'gigante', 'noel', 'duende', 'grunon'], ROB = ['brinco', 'chatarra', 'esquive', 'gigante'];
const NOMBRES = { brinco: 'Brinco', chatarra: 'Chatarra', esquive: 'Esquive', gigante: 'Gigante', noel: 'Noel', duende: 'Duende', grunon: 'Gruñón' };

/* 0 · los tokens */
ok(JSON.stringify(IV.lista) === JSON.stringify(TODOS) && JSON.stringify(IV.robots) === JSON.stringify(ROB), '0 · roca.json → invitados: los 7 (lista) y los 4 robots que rotan', 'ds/tokens/roca.json');
ok(IV.temporada && JSON.stringify(IV.temporada['12']) === '["noel","duende","grunon"]' && Object.keys(IV.temporada).length === 1 && IV.max === 4,
  '0 · solo diciembre tiene invitados de temporada (Noel, Duende, Gruñón); hasta 4 por mes', 'ds/tokens/roca.json');
ok(IV.sutil && IV.sutil.factor > 0 && IV.sutil.factor < 1 && IV.sutil.ms > 0 && IV.sutil.ms <= 1 && IV.prob > 0 && IV.prob <= 1 && IV.energia_min === 2 && JSON.stringify(IV.temas) === '["general"]',
  '0 · sutil (factor ' + (IV.sutil || {}).factor + ', duración × ' + (IV.sutil || {}).ms + '), prob ' + IV.prob + ', energía ≥ 2 y solo tema general', 'ds/tokens/roca.json');
ok(TODOS.every((k) => IV[k] && IV[k].nombre === NOMBRES[k] && IV[k].desc && IV[k].corto && IV[k].corto.length <= 32 && (IV[k].ms > 0 || IV[k].ms_paso > 0)), '0 · cada invitado con su nombre neutro, su instrucción corta (≤ 32 letras), su descripción y su duración', 'ds/tokens/roca.json');
const objetoBien = (d) => typeof d === 'string' && /^[MmLlHhVvQqAaZz0-9 .,-]+$/.test(d) && d.length < 400;
ok(TODOS.every((k) => objetoBien(IV[k] && IV[k].objeto)), '0 · cada invitado con su objeto (la pista A): un dibujo propio y simple de trazos', 'ds/tokens/roca.json');
ok(/"invitados":\{"_":"[^"]*","lista":\["brinco","chatarra","esquive","gigante","noel","duende","grunon"\]/.test(NAV), '0 · el bloque ROCA de sa-nav lleva los invitados (node tools/roca-generar.js)');

/* 1 · la lista por mes */
const delMes = fn('rocaInvitadosDelMes');
ok(typeof delMes === 'function', '1 · sa-nav.js tiene una sola rocaInvitadosDelMes');
if (delMes) {
  const dic = delMes(12, IV);
  ok(dic.length === 4 && ['noel', 'duende', 'grunon'].every((k) => dic.includes(k)) && ROB.includes(dic[3]), '1 · diciembre: 4 invitados (' + dic.join(', ') + ')');
  const otros = Array.from({ length: 11 }, (_, i) => delMes(i + 1, IV));
  ok(otros.every((l) => l.length === 1 && ROB.includes(l[0])), '1 · los demás meses, solo el robot del mes (' + otros.map((l) => l.join('')).join(' · ') + ')');
  ok(new Set(otros.slice(0, 4).map((l) => l[0])).size === 4, '1 · el robot rota: 4 meses seguidos, 4 robots distintos');
  ok([0, 13, -1, NaN, 'x', null].every((m) => delMes(m, IV).length === 0) && delMes(12, null).length === 0, '1 · un mes que no existe no trae a nadie');
}

/* 2 · los pesos por día y el invitado de hoy */
const pesos = fn('rocaPesosDia'), hoy = fn('rocaInvitadoHoy', ['rocaInvitadosDelMes', 'rocaPesosDia']);
ok(typeof pesos === 'function' && typeof hoy === 'function', '2 · sa-nav.js tiene una sola rocaPesosDia y una sola rocaInvitadoHoy');
if (pesos && hoy) {
  const p24 = pesos(12, 24, IV), p25 = pesos(12, 25, IV), p5 = pesos(12, 5, IV), p20 = pesos(12, 20, IV), p28 = pesos(12, 28, IV);
  ok(p24.noel > Math.max(p24.duende, p24.grunon) * 3 && p24.robot === 0 && p25.noel === p24.noel, '2 · el 24 y el 25 de diciembre sale sobre todo Noel y nunca el robot');
  ok(p5.duende > Math.max(p5.noel, p5.grunon, p5.robot), '2 · a principios de diciembre sale más el Duende');
  ok(p20.noel === p20.duende && p20.duende === p20.grunon, '2 · desde el 16, parejos los de temporada');
  ok(p28.robot > Math.max(p28.noel, p28.duende, p28.grunon), '2 · desde el 26, más el robot');
  ok(JSON.stringify(pesos(1, 10, IV)) === '{}' && JSON.stringify(pesos(12, 40, IV)) === '{}', '2 · sin pesos (otro mes, otro día), todos igual');
  const cuenta = (f) => { const n = {}; for (let i = 0; i < 1000; i++) { const k = hoy(f, i / 1000, IV); n[k] = (n[k] || 0) + 1; } return n; };
  const c24 = cuenta(new Date(2026, 11, 24, 12)), c5 = cuenta(new Date(2026, 11, 5, 12)), cEne = cuenta(new Date(2027, 0, 10, 12));
  ok(c24.noel >= 700 && !c24.gigante && Object.keys(c24).every((k) => dic12(k)), '2 · el 24 de diciembre: Noel ' + (c24.noel / 10) + ' %, el robot nunca (' + JSON.stringify(c24) + ')');
  ok(c5.duende > Math.max(c5.noel || 0, c5.grunon || 0, c5.gigante || 0), '2 · el 5 de diciembre sale más el Duende (' + JSON.stringify(c5) + ')');
  ok(Object.keys(cEne).length === 1 && cEne[delMes(1, IV)[0]] === 1000, '2 · en enero sale siempre el robot del mes (' + JSON.stringify(cEne) + ')');
  ok(hoy(new Date('no'), .5, IV) === null && hoy(new Date(2026, 11, 24), .9999999, IV) !== 'gigante', '2 · una fecha mala no trae a nadie; nunca sale uno con peso 0');
  function dic12(k) { return ['noel', 'duende', 'grunon'].includes(k); }
}

/* 3 · cuándo sale: uno por llamada, sutil, con oportunidad */
const sale = fn('rocaInvitadoSale');
ok(typeof sale === 'function', '3 · sa-nav.js tiene una sola rocaInvitadoSale');
if (sale) {
  let veces = 0, usado = false;
  for (let i = 0; i < 200; i++) if (sale(usado, 3, 'general', false, (i % 10) / 10, IV)) { veces++; usado = true; }
  ok(veces === 1, '3 · uno por llamada como mucho (en 200 viajes salió ' + veces + ')');
  ok([0, .1, .3, .59].every((a) => !sale(false, 3, 'general', true, a, IV)), '3 · nunca con reducir movimiento');
  ok(['salud', 'familia', 'bienestar', 'crecimiento', 'serio', '', undefined].every((t) => [0, .2, .5].every((a) => !sale(false, 3, t, false, a, IV))), '3 · nunca en temas que no son generales');
  ok([0, 1, -3, 'x'].every((e) => !sale(false, e, 'general', false, 0, IV)) && sale(false, 2, 'general', false, 0, IV) && sale(false, 3, 'general', false, 0, IV), '3 · solo con energía 2 o 3');
  let n = 0; for (let i = 0; i < 1000; i++) if (sale(false, 2, 'general', false, i / 1000, IV)) n++;
  ok(Math.abs(n / 1000 - IV.prob) < .01, '3 · con oportunidad, sale a veces (' + n / 10 + ' %, prob ' + IV.prob + ')');
}

/* 4 · las trayectorias */
const tray = fn('rocaTrayecto'), viaje = fn('rocaViaje');
ok(typeof tray === 'function' && typeof viaje === 'function', '4 · rocaTrayecto y rocaViaje (una sola cada una)');
const TRsrc = fuente('rocaTrayecto') || '';
ok(TODOS.every((k) => new RegExp('\\n\\s*' + k + ': function \\(\\)').test(TRsrc)), '4 · cada invitado tiene su trayectoria en la tabla TR de rocaTrayecto');
const CASOS = [[{ x: 60, y: 760 }, { x: 330, y: 760 }], [{ x: 330, y: 120 }, { x: 330, y: 420 }], [{ x: 60, y: 120 }, { x: 330, y: 120 }], [{ x: 60, y: 420 }, { x: 60, y: 120 }], [{ x: 100, y: 100 }, { x: 140, y: 100 }]];
const giro = (r) => ((r % 360) + 540) % 360 - 180;   // 360° es la misma roca que 0°
function mide(k, A, B, sutil) {
  const o = Object.assign({ k: 1, cx: 195, cy: 422, semilla: 7 }, IV[k], sutil ? { sutil: IV.sutil.factor } : {}), N = 600, mal = [];
  const L = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / L, uy = (B.y - A.y) / L;
  let p = tray(k, A, B, 0, o), amp = 0, rotMax = 0, esc = 0, tb = 0, luz = 0, vuelta = 0;
  if (!(Math.hypot(p.x - A.x, p.y - A.y) < .01 && Math.abs(giro(p.rot)) < .01 && Math.abs(p.sx - 1) < .001 && Math.abs(p.sy - 1) < .001)) mal.push('no empieza en A');
  for (let i = 1; i <= N; i++) {
    const q = tray(k, A, B, i / N, o);
    if (![q.x, q.y, q.rot, q.sx, q.sy].every(isFinite) || (q.luz != null && !isFinite(q.luz)) || (q.tiembla != null && !isFinite(q.tiembla))) { mal.push('NaN'); break; }
    if (Math.hypot(q.x - p.x, q.y - p.y) > 20) { mal.push('salto de ' + Math.hypot(q.x - p.x, q.y - p.y).toFixed(0) + ' px'); break; }
    if (i < N && (Math.abs(q.rot - p.rot) > 6 || Math.abs(q.sx - p.sx) > .05 || Math.abs(q.sy - p.sy) > .05)) { mal.push('giro o escala de golpe'); break; }
    if (q.sx < .85 || q.sx > 1.15 || q.sy < .85 || q.sy > 1.15) { mal.push('se deforma de más'); break; }
    const s = (q.x - A.x) * ux + (q.y - A.y) * uy, fx = A.x + ux * s, fy = A.y + uy * s;
    amp = Math.max(amp, Math.hypot(q.x - fx, q.y - fy), s < 0 ? -s : s > L ? s - L : 0); rotMax = Math.max(rotMax, Math.abs(giro(q.rot)));
    esc = Math.max(esc, Math.abs(q.sx - 1), Math.abs(q.sy - 1)); tb = Math.max(tb, Math.abs(q.tiembla || 0)); luz = Math.max(luz, q.luz || 0); vuelta = Math.max(vuelta, Math.abs(q.rot));
    if ((q.luz || 0) < 0) { mal.push('luz negativa'); break; }
    p = q;
  }
  const fin = tray(k, A, B, 1, o), casi = tray(k, A, B, .9999, o);
  if (!(fin.x === B.x && fin.y === B.y && fin.rot === 0 && fin.sx === 1 && fin.sy === 1)) mal.push('no termina en B');
  if (Math.hypot(casi.x - B.x, casi.y - B.y) > 1 || Math.abs(giro(casi.rot)) > .5 || Math.abs(casi.sx - 1) > .01) mal.push('salta al final');
  return { mal, amp, rotMax, esc, tb, luz, vuelta };
}
if (tray && viaje) {
  TODOS.forEach((k) => {
    const su = CASOS.map(([A, B]) => mide(k, A, B, true)), co = CASOS.map(([A, B]) => mide(k, A, B, false));
    const malS = [...new Set([].concat(...su.map((m) => m.mal)))], malC = [...new Set([].concat(...co.map((m) => m.mal)))];
    ok(!malS.length && !malC.length, `4 · ${NOMBRES[k]}: sutil y completo empiezan en A y terminan en B, sin saltos, en ${CASOS.length} caminos` + (malS.length || malC.length ? ' — sutil: ' + malS.join(', ') + ' · completo: ' + malC.join(', ') : ''));
    const s0 = su[0], c0 = co[0], mx = (l, f) => Math.max(...l.map(f));
    ok(mx(su, (m) => m.amp) < mx(co, (m) => m.amp) && mx(su, (m) => m.rotMax) <= mx(co, (m) => m.rotMax) && mx(su, (m) => m.esc) <= mx(co, (m) => m.esc) + 1e-9 && s0.luz <= c0.luz,
      `4 · ${NOMBRES[k]}: el sutil es más chico que el completo (se aparta ${mx(su, (m) => m.amp).toFixed(1)} < ${mx(co, (m) => m.amp).toFixed(1)} px; gira ${mx(su, (m) => m.rotMax).toFixed(1)}° ≤ ${mx(co, (m) => m.rotMax).toFixed(1)}°)`);
    ok(su.every((m) => m.tb === 0 && m.vuelta <= 20), `4 · ${NOMBRES[k]} sutil: sin temblor de pantalla ni vuelta entera (gira ≤ 20°: ${mx(su, (m) => m.vuelta).toFixed(1)}°)`);
    ok(s0.amp > 2 || s0.rotMax > 2, `4 · ${NOMBRES[k]} sutil: se nota (en 270 px se aparta ${s0.amp.toFixed(1)} px de la línea y gira ${s0.rotMax.toFixed(1)}°)`);
  });
  const br = mide('brinco', CASOS[0][0], CASOS[0][1], false), gi = mide('gigante', CASOS[0][0], CASOS[0][1], false);
  ok(br.vuelta >= 350, '4 · Brinco completo: da una vuelta entera al final (' + br.vuelta.toFixed(0) + '°)');
  ok(gi.tb > 1, '4 · Gigante completo: cada paso hace temblar un poco la pantalla (' + gi.tb.toFixed(1) + ' px)');
  ok(['noel', 'duende', 'grunon'].every((k) => mide(k, CASOS[0][0], CASOS[0][1], false).luz > .1), '4 · Noel, Duende y Gruñón encienden la luz de adentro');
  /* cuánto duran: los invitados con su tabla (INVJ), con reducir movimiento 0 ms */
  const INVJ = Object.assign({ energia: VJ.energia }, ...TODOS.map((k) => ({ [k]: IV[k] })));
  ok(TODOS.every((k) => { const p = viaje(k, 270, 1, 2, false, INVJ); return p.ms >= 500 && p.ms <= 4500 && p.cola === false; }) && TODOS.every((k) => viaje(k, 270, 1, 2, true, INVJ).ms === 0),
    '4 · cada invitado dura entre 0,5 y 4,5 s (' + TODOS.map((k) => k + ' ' + viaje(k, 270, 1, 2, false, INVJ).ms).join(' · ') + ' ms) y con reducir movimiento no anima');
}

/* 5 · nombres neutros (la regla PERSONAJE de .github/correcciones.js) */
const COR = leer('.github/correcciones.js'), mP = COR.match(/^const PERSONAJE = (\/.+\/[a-z]*);$/m);
let PERSONAJE = null; try { PERSONAJE = mP ? new Function('return ' + mP[1])() : null; } catch (e) { PERSONAJE = null; }
ok(PERSONAJE instanceof RegExp, '5 · la regla PERSONAJE de .github/correcciones.js se puede leer', '.github/correcciones.js');
if (PERSONAJE) {
  const textos = TODOS.map((k) => IV[k].nombre + ' ' + IV[k].corto + ' ' + IV[k].desc).concat([JSON.stringify(IV)]);
  ok(!textos.some((x) => PERSONAJE.test(x)), '5 · ningún nombre de personaje ni película en los invitados (roca.json)', 'ds/tokens/roca.json');
  const blq = INI.slice(INI.indexOf('/* ── Probar la roca (Hub #1209 T5; docs/specs'), INI.indexOf('/* ── Llaves (apps-script/llaves.js'));
  ok(blq.length > 1000 && !PERSONAJE.test(blq) && !PERSONAJE.test(NAV.slice(NAV.indexOf('── PROBAR LA ROCA'), NAV.indexOf('── PROBAR LA ROCA') + 9000)), '5 · ni en «Probar la roca» (inicio.html y sa-nav)', 'alma/inicio.html');
}
ok(TODOS.every((k) => !/<image|href=|url\(|\.png|\.jpg|\.gif|\.mp3|\.wav/i.test(IV[k].objeto)), '5 · la pista es un trazo propio: sin imágenes, clips ni sonidos de afuera', 'ds/tokens/roca.json');

/* 6 · sin sonido en la llamada */
const viajeBloque = NAV.slice(NAV.indexOf('── EL VIAJE DE LA ROCA'), NAV.indexOf('function almaLoop('));
ok(viajeBloque.length > 1000 && /function invPista\(\)/.test(viajeBloque) && !/AudioContext|new Audio\(|\.play\(\)|oscillator|speechSynthesis|vibrate/i.test(viajeBloque + (fuente('rocaTrayecto') || '') + (fuente('rocaInvitadoSale') || '')),
  '6 · en la conversación el invitado no suena (ni cascabel ni acorde) ni vibra');
/* 18-dic-2026 (Decisión 112): el astro también suena (solo sonidos, nunca habla), por su propia función (astroAudioDesbloquea / astroSonido). */
/* 22-dic-2026 (Decisión 159): los Sonidos de Alma de la isla y las barras (no de la roca) abren su contexto en sndAbrir; lo cuida .github/sonidos-alma.js. */
const aud = NAV.match(/AudioContext/g) || [], cas = fuente('probarCascabel') || '', ast = fuente('astroAudioDesbloquea') || '', snd = fuente('sndAbrir') || '';
ok(aud.length === 6 && (cas.match(/AudioContext/g) || []).length === 2 && (ast.match(/AudioContext/g) || []).length === 2 && (snd.match(/AudioContext/g) || []).length === 2, '6 · los únicos sonidos de la roca son el cascabel de «Probar la roca» (probarCascabel) y los del astro (astroAudioDesbloquea, Decisión 112); los Sonidos de Alma, en sndAbrir (Decisión 159)');
const pp = fuente('probarPaso') || '';
ok(/if \(m\.completo && m\.k === "noel" && !m\.son && u >= \.94\) \{ m\.son = true; probarCascabel\(\); \}/.test(pp) && NAV.split('probarCascabel()').length === 3,
  '6 · el cascabel suena solo con Noel completo, una vez, al llegar');

/* 7 · conectado de verdad */
const vi = fuente('viajeIr') || '';
ok(/var inv = !casa && (!rit\.estilo && )?!viajeConClaudio\(\) && rocaInvitadoSale\(V\.invUsado, V\.energia, V\.tema, RM, Math\.random\(\), IV\) \? rocaInvitadoHoy\(new Date\(\), Math\.random\(\), IV\) : null;/.test(vi) &&
  /if \(inv\) \{ estilo = inv; V\.invUsado = true; \}/.test(vi), '7 · viajeIr: a veces un invitado de hoy (rocaInvitadoSale), nunca de vuelta a casa, con Claudio ni en Súper urgente, y queda usado');
ok(/if \(inv\) \{ plan = rocaViaje\(estilo, dist, 1, V\.energia, RM, INVJ\); plan\.ms = Math\.round\(plan\.ms \* IV\.sutil\.ms\); \}/.test(vi) && /if \(inv\) \{ o\.sutil = IV\.sutil\.factor;/.test(vi) && /inv: inv \};/.test(vi),
  '7 · en la conversación va sutil (o.sutil = el factor de los tokens) y más corto');
ok(/V\.energia = VJ\.energia\.inicio != null \? \+VJ\.energia\.inicio : 0; V\.tema = "general"; V\.quieta = false; V\.pend = V\.casaVa = false; V\.invUsado = false;/.test(NAV) && (NAV.match(/V\.invUsado = false/g) || []).length === 1,
  '7 · se marca usado hasta colgar: solo una llamada nueva lo vuelve a permitir');
ok(/var IV = ROCA\.invitados, INVJ = \{ energia: VJ\.energia \}; IV\.lista\.forEach/.test(NAV), '7 · los tiempos del invitado salen de los tokens (INVJ)');
const pi = fuente('invPista') || '';
ok(/setAttribute\("aria-hidden", "true"\)/.test(pi) && /IV\[k\]\.objeto/.test(pi) && /if \(!k \|\| AL\.chat \|\| !AL\.vis\)/.test(pi) && /invPista\(\);\s*\n\s*viajeCola\(now\);/.test(NAV),
  '7 · mientras viaja, su objeto chiquito junto a la roca (aria-hidden); en el chat o al llegar, se va');
ok(/V\.luz = r\.luz \|\| 0;/.test(NAV) && /\+ viajeLuz\(\) \+ gestoLuz\(\)( \+ siestaLuz\(\))?\)\.toFixed\(3\)\);/.test(NAV), '7 · la luz del invitado se suma a la luz de la roca');
ok(/rocaProbar: function \(k, completo, el\) \{ return rocaProbar\(k, completo, el\); \}/.test(NAV) && /rocaInvitados: function \(mes\)/.test(NAV), '7 · SANav.rocaProbar(k, completo, el) y SANav.rocaInvitados()');
const rp = fuente('rocaProbar') || '';
ok(/if \(tipo === "invitado" && RM\) return \{ tipo: tipo, k: k, ms: 0, reducir: true \};/.test(rp) && /if \(inv && !completo\) \{ o\.sutil = IV\.sutil\.factor;/.test(rp),
  '7 · «Probar la roca»: con reducir movimiento nunca invitados; sin «completo», el mismo sutil de la conversación');
ok(/rocaTrayecto\(m\.k, m\.A, m\.B, u, m\.o\)/.test(pp) && /rocaGestoCurva\(PRB\.ges\.k, gu, PRB\.ges\.o\)/.test(pp) && /rocaAvisoCurva\(av\.k,/.test(pp) && /if \(!RM\) \{ gx = gv\.dx;/.test(pp),
  '7 · «Probar la roca» usa las mismas funciones de la conversación (trayecto, gesto, aviso; con reducir movimiento, el gesto es solo luz)');
ok(/PRB\.roca = w\.SANav\.roca\(r, \{ tam: "boton" \}\)/.test(fuente('probarArmar') || ''), '7 · y la misma roca (SANav.roca, tamaño botón)');
const pBloque = NAV.slice(NAV.indexOf('── PROBAR LA ROCA'), NAV.indexOf('function probarReac('));
ok(pBloque.length > 2000 && !/fetch\(|google\.script|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/.test(pBloque), '7 · sin red y sin guardar nada');

/* 8 · «Probar la roca» en Ajustes › Personalidad, solo el principal */
const pag = INI.slice(INI.indexOf('<section class="aj-pag" data-pag="personalidad"'), INI.indexOf('<section class="aj-pag" data-pag="atajos"'));
ok(/<p class="tit-g" id="t-probar" hidden>Probar la roca<\/p>/.test(pag) && /<div class="grupo" id="g-probar" hidden>/.test(pag) && /id="pr-esc"/.test(pag) && /id="pr-dice" role="status" aria-live="polite"/.test(pag),
  '8 · la sección está en Ajustes › Personalidad, escondida hasta saber quién es, con su escenario y lo que hace (para el lector de pantalla)', 'alma/inicio.html');
const blq = INI.slice(INI.indexOf('/* ── Probar la roca (Hub #1209 T5; docs/specs'), INI.indexOf('/* ── Llaves (apps-script/llaves.js'));
ok(/function principal\(\) \{[^]*?a\[k\] === "admin_principal"/.test(blq) && /var on = principal\(\) && !!\(window\.SANav && SANav\.rocaProbar\);/.test(blq) && /\$\("t-probar"\)\.hidden = !on; \$\("g-probar"\)\.hidden = !on;/.test(blq),
  '8 · solo el administrador principal la ve', 'alma/inicio.html');
ok(blq.length > 1000 && !/fetch\(|hub\(|google\.script|localStorage|sessionStorage|XMLHttpRequest/.test(blq), '8 · sin red y sin guardar nada (ni en hojas ni en el teléfono)', 'alma/inicio.html');
const TX = blq.match(/var TXT = \{([^]*?)\n  \};/), claves = TX ? [...TX[1].matchAll(/\n\s*(\w+): \["[^"]+", "[^"]+", "[^"]+"\]/g)].map((m) => m[1]) : [];
const MOV = ['flotar', 'carril', 'oruga', 'globo', 'zancada', 'sereno', 'revoloteo', 'correteo'], GES = ['saluda', 'escucha', 'piensa', 'pregunta', 'alegra', 'seria', 'nopudo', 'listo'], AVI = ['suave', 'importante', 'urgente', 'claudio'];
ok(MOV.concat(GES, AVI).every((k) => claves.includes(k)) && claves.length === 20, '8 · cada movimiento (8), gesto (8) y aviso (4) con su instrucción: cómo se ve y cuándo sale', 'alma/inicio.html');
ok(new RegExp('var PB_MOV = ' + JSON.stringify(MOV).replace(/[[\]]/g, '\\$&').replace(/,/g, ', ') + ', PB_GES = ' + JSON.stringify(GES).replace(/[[\]]/g, '\\$&').replace(/,/g, ', ') + ';').test(NAV) && JSON.stringify(T.avisos.orden) === JSON.stringify(['urgente', 'importante', 'claudio', 'suave']),
  '8 · sa-nav ofrece los 8 movimientos, los 8 gestos, los 4 avisos y los 7 invitados');
ok(/I\.lista\.forEach\(function \(k\) \{/.test(blq) && /x\.corto/.test(blq) && /inv\.desc/.test(blq) && /x\.objeto/.test(blq), '8 · los 7 invitados (los de diciembre y los robots) con su objeto y su descripción', 'alma/inicio.html');
const css = (sel) => { const m = INI.match(new RegExp(sel.replace(/[.[\]]/g, '\\$&') + ' \\{([^}]*)\\}')); return m ? m[1] : ''; };
const alto = (c) => +((c.match(/min-height: (\d+)px/) || [])[1] || 0);
ok(alto(css('.pr-b')) >= 44 && alto(css('.pr-tabs button')) >= 44 && /min-height: 44px/.test(css('.pp-seg.dos button')), '8 · botones grandes (44 px o más)', 'alma/inicio.html');
ok(/max-height: 36vh; overflow-y: auto/.test(css('.pr-lista')) && /height: 180px/.test(css('.pr-esc')), '8 · cabe en una pantalla de iPhone: escenario de 180 px y la lista con su propio scroll', 'alma/inicio.html');
ok(/data-pr-m="sutil"/.test(pag) && /data-pr-m="completo"/.test(pag) && /SANav\.rocaProbar\(k, PR\.completo, \$\("pr-esc"\)\)/.test(blq), '8 · los invitados se prueban sutiles (como en la conversación) o completos', 'alma/inicio.html');

/* 9 · la documentación */
const SPEC = leer('docs/specs/roca-lenguaje-corporal.md'), GLO = leer('docs/GLOSARIO.md');
ok(/T5/.test(SPEC) && /Probar la roca/.test(SPEC) && /rocaInvitadoSale/.test(SPEC), '9 · el spec cuenta lo construido (T5)', 'docs/specs/roca-lenguaje-corporal.md');
ok(/\*\*Invitado del mes\*\*/.test(GLO) && /\*\*Probar la roca\*\*/.test(GLO), '9 · el glosario tiene «Invitado del mes» y «Probar la roca»', 'docs/GLOSARIO.md');
process.exit(fallo);
