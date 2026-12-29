/* El astro con vida propia (Juan, 12 y 17-dic-2026; Decisión 112): torpe y tierno, nunca habla, solo sonidos propios; su
   carácter sale del invitado de la siesta y tiene tres escenas con Alma (El pleito, Empujones, El salto). Revisa, sin navegador:
   0. roca.json → astro.vida: una personalidad para cada invitado y las tres escenas.
   1. Cada escena con cada personalidad, con espejo y con el astro a las 12, 3, 6 y 9: empieza y termina en su lugar, sin
      saltos, el astro nunca dentro de Alma y Alma en su lugar (poco corrimiento, poco giro, poco aplastón), sin números raros.
   2. Cada escena suena al menos 2 veces y el carácter cambia la duración.
   3. El reposo nunca se aleja más de reposo.max; el corte termina en su lugar.
   4. El turno del astro: 1 de cada turno_cada salidas de la siesta.
   5. Todo conectado: el cuadro de la roca lo pinta, la siesta le da su turno, los sonidos solo por una función.
   5b. En el dedo (el solecito; Decisión 246 (docs/decisiones/246-solecito.md)): va y vuelve sin cruzar a Alma, sin saltos y termina en su órbita.
   6. Nombres neutros: ningún personaje ni película.
   node .github/astro-vida.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m, f) => { if (c) console.log('✓ ' + m); else { console.log('::error file=' + (f || 'js/sa-nav.js') + '::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const NAV = leer('js/sa-nav.js');
function fuente(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return NAV.slice(i, k + 1);
}
function fn(nombre, deps) { const fs0 = [nombre].concat(deps || []).map(fuente); if (fs0.some((x) => !x)) return null; return new Function(fs0.join('\n') + '; return ' + nombre + ';')(); }
const J = JSON.parse(leer('ds/tokens/roca.json')), AV = J.astro && J.astro.vida, IV = J.invitados;
/* 0 · tokens */
const TRAY = ['recto', 'suave', 'brincos', 'curva', 'arco', 'pasitos', 'desgano'], TICS = ['frota', 'abrazo', 'brinco', 'escanea', 'rebote', 'pasitos', 'niega'];
const SONS = ['zumbido', 'globo', 'pip', 'trino', 'campanita', 'tic', 'grunido'], ESC = ['pleito', 'empujones', 'salto'];
ok(AV && AV.personalidades && IV.lista.every((k) => AV.personalidades[k]), '0 · roca.json → astro.vida: una personalidad para cada uno de los ' + IV.lista.length + ' invitados', 'ds/tokens/roca.json');
if (!AV || !AV.personalidades) process.exit(1);
const PS = Object.keys(AV.personalidades);
ok(PS.every((k) => { const p = AV.personalidades[k]; return p.nombre && p.desc && p.tempo >= .5 && p.tempo <= 2 && p.amp >= .4 && p.amp <= 1.5 && p.torpeza >= 0 && p.torpeza <= .5 && TRAY.includes(p.trayecto) && TICS.includes(p.tic) && SONS.includes(p.sonido); }),
  '0 · cada personalidad tiene nombre, descripción, tempo (0,5–2), amp (0,4–1,5), torpeza (0–0,5), trayecto, tic y sonido conocidos', 'ds/tokens/roca.json');
ok(ESC.every((e) => AV.escenas[e] && AV.escenas[e].nombre && AV.escenas[e].ms >= 4000 && AV.escenas[e].ms <= 12000) && Object.keys(AV.escenas).length === 3, '0 · las tres escenas (El pleito, Empujones, El salto) con nombre y de 4 a 12 s', 'ds/tokens/roca.json');
ok(AV.turno_cada >= 2 && AV.sonido.vol <= .05 && AV.sonido.min_ms >= 300 && AV.reposo.max <= .15 && AV.tic_s[0] >= 5 && AV.tic_s[1] > AV.tic_s[0], '0 · el turno del astro (1 de cada ' + AV.turno_cada + '), los sonidos bajitos (≤ 0,05), el reposo cerca de su lugar y el tic de vez en cuando', 'ds/tokens/roca.json');

const D = ['rocaAstroPersonalidad'], PO = ['rocaAstroGuion', 'rocaAstroEstilo', 'rocaAstroTic', 'rocaAstroPolar'];
const escena = fn('rocaAstroEscena', D), pose = fn('rocaAstroPose', PO), reposo = fn('rocaAstroReposo', ['rocaAstroTic']), corte = fn('rocaAstroCorte', ['rocaAstroPolar']), turno = fn('rocaAstroTurno');
ok(escena && pose && reposo && corte && turno, '0 · las funciones puras del astro (una sola copia de cada una)');
if (!(escena && pose && reposo && corte && turno)) process.exit(1);
/* 1 · las escenas */
const o = .5 + J.astro.orbita, LUG = [0, 90, 180, 270].map((g) => ({ x: Math.sin(g * Math.PI / 180) * o, y: -Math.cos(g * Math.PI / 180) * o }));
const KEYS = ['ax', 'ay', 'ar', 'as', 'dx', 'dy', 'rot', 'sx', 'sy', 'luz'];
let malos = [], maxA = 0, maxB = 0, minD = 9, sons = {}, n = 0;
const enReposo = (p, A0) => p.ax === A0.x && p.ay === A0.y && p.ar === 0 && p.as === 1 && p.dx === 0 && p.dy === 0 && p.rot === 0 && p.sx === 1 && p.sy === 1 && p.luz === 0;
const bien = (p) => KEYS.every((k) => Number.isFinite(p[k])) && Math.abs(p.dx) <= .35 && Math.abs(p.dy) <= .35 && Math.abs(p.rot) <= 8 && p.sx >= .9 && p.sx <= 1.1 && p.sy >= .9 && p.sy <= 1.1 && p.luz >= 0 && p.luz <= 1;
ESC.forEach((e) => PS.forEach((inv) => [false, true].forEach((esp) => LUG.forEach((A0, li) => {
  const E = escena(e, inv, esp, AV), N = Math.max(600, Math.ceil(E.ms / 16)), k = E.ms / 16 / N, tag = e + '/' + inv + (esp ? '/espejo' : '') + '/' + [12, 3, 6, 9][li];
  if (!enReposo(pose(E, 0, A0), A0) || !enReposo(pose(E, 1, A0), A0)) malos.push(tag + ': no empieza o no termina en su lugar');
  let prev = pose(E, 0, A0), cs = 0, ps = null;
  for (let i = 1; i <= N; i++) {
    const p = pose(E, i / N, A0); n++;
    if (!bien(p)) { malos.push(tag + ' u=' + (i / N).toFixed(3) + ': Alma se sale de su lugar o hay un número raro'); break; }
    const sa = Math.hypot(p.ax - prev.ax, p.ay - prev.ay) / k, sb = Math.hypot(p.dx - prev.dx, p.dy - prev.dy) / k, dd = Math.hypot(p.ax - p.dx, p.ay - p.dy);
    maxA = Math.max(maxA, sa); maxB = Math.max(maxB, sb); minD = Math.min(minD, dd);
    if (sa > .25) { malos.push(tag + ' u=' + (i / N).toFixed(3) + ': el astro salta ' + sa.toFixed(3)); break; }
    if (sb > .06) { malos.push(tag + ' u=' + (i / N).toFixed(3) + ': Alma salta ' + sb.toFixed(3)); break; }
    if (dd < .53) { malos.push(tag + ' u=' + (i / N).toFixed(3) + ': el astro se mete en Alma (' + dd.toFixed(3) + ')'); break; }
    if (p.son && p.son !== ps) cs++; ps = p.son; prev = p;
  }
  sons[e] = Math.min(sons[e] == null ? 99 : sons[e], cs);
}))));
ok(!malos.length, '1 · ' + ESC.length * PS.length * 8 + ' combinaciones (' + n + ' cuadros de 16 ms): empiezan y terminan en su lugar, sin saltos (astro ≤ ' + maxA.toFixed(3) + ' y Alma ≤ ' + maxB.toFixed(3) + ' diámetros por cuadro), el astro nunca dentro de Alma (lo más cerca: ' + minD.toFixed(3) + ') y Alma en su lugar' + (malos.length ? ' · ' + malos.slice(0, 4).join(' · ') : ''));
/* 2 · sonidos y tempo */
ok(ESC.every((e) => sons[e] >= 2), '2 · cada escena suena al menos 2 veces (' + ESC.map((e) => e + ' ' + sons[e]).join(', ') + ')');
ok(escena('salto', 'gigante', false, AV).ms > escena('salto', 'esquive', false, AV).ms, '2 · el carácter cambia la duración: ' + AV.personalidades.gigante.nombre + ' (' + escena('salto', 'gigante', false, AV).ms + ' ms) más lento que ' + AV.personalidades.esquive.nombre + ' (' + escena('salto', 'esquive', false, AV).ms + ' ms)');
/* 3 · reposo y corte */
let rMax = 0, rSin = 0;
PS.forEach((inv) => { const P = AV.personalidades[inv]; for (let t = 0; t < 30000; t += 37) { const tic = { t0: 1000, dura: 900 * P.tempo }, a = reposo(t, P, AV, tic, LUG[1]), b = reposo(t, P, AV, null, LUG[1]); rMax = Math.max(rMax, Math.hypot(a.x, a.y)); rSin = Math.max(rSin, Math.abs(b.x) + Math.abs(b.y + AV.reposo.respira * Math.sin(2 * Math.PI * t / (AV.reposo.respira_s * 1000 * (P.trayecto === 'suave' ? 2 : 1))))); } });
ok(rMax <= AV.reposo.max + 1e-9 && rSin < 1e-9, '3 · con Alma quieta respira y su tic nunca lo aleja más de ' + AV.reposo.max + ' (lo más: ' + rMax.toFixed(3) + ')');
let cOk = true;
ESC.forEach((e) => [.2, .5, .8].forEach((u) => { const E = escena(e, 'brinco', true, AV), A0 = LUG[2], p = pose(E, u, A0), c = corte(p, AV.corte_ms, A0), f = c.f(1); if (!(f.ax === A0.x && f.ay === A0.y && Math.abs(f.dx) < 1e-9 && Math.abs(f.rot) < 1e-9 && Math.abs(f.sx - 1) < 1e-9)) cOk = false; for (let i = 0; i <= 60; i++) { const q = c.f(i / 60); if (Math.hypot(q.ax - q.dx, q.ay - q.dy) < .53 - 1e-9) cOk = false; } }));
ok(cOk && AV.corte_ms <= 600, '3 · un toque a media escena: los dos vuelven a su lugar en ' + AV.corte_ms + ' ms, sin meterse en Alma');
/* 4 · turno */
ok([1, 3, 5].every((x) => turno(x, { turno_cada: 2 })) && [0, 2, 4].every((x) => !turno(x, { turno_cada: 2 })) && turno(1, AV), '4 · el turno del astro: 1 de cada ' + AV.turno_cada + ' salidas de la siesta (nunca la primera espera)');
/* 5 · cableado */
const render = fuente('stoneRender') || '', paso = fuente('siestaPaso') || '', son = fuente('astroSonido') || '', sie = (NAV.match(/siesta: function \(o\) \{[\s\S]*?\n    \},/) || [''])[0];
ok(/astroVidaPinta\(\)/.test(render), '5 · el cuadro de la roca pinta la vida del astro (astroVidaPinta en stoneRender)');
ok(/rocaAstroTurno\(SI\.n, AVD\)/.test(paso) && /astroPasoEscena\(/.test(paso), '5 · la siesta le da su turno al astro y avanza su escena (siestaPaso)');
const OTRAS = ['astroVidaPinta', 'astroPasoEscena', 'astroEmpieza', 'astroCorta', 'astroAudioDesbloquea'].map((f) => fuente(f) || '').join('\n');
ok(son && /state !== "running"/.test(son) && /\.createOscillator\(/.test(son) && !/createOscillator|new (w\.)?Audio\(|\.play\(/.test(OTRAS), '5 · los sonidos del astro salen solo por una función (astroSonido) y solo con el audio ya despierto por un toque');
ok(/\.san-astro-v\{/.test(NAV) && /prefers-reduced-motion:reduce\)\{[^"]*\.san-astro-v\{transform:none\}/.test(NAV), '5 · el astro se mueve en su propia capa (.san-astro-v) y con reducir movimiento se queda quieto');
ok(/o\.probar\.astro/.test(sie), '5 · el banco la puede pedir: SANav.siesta({ probar: { astro, invitado } })');
/* 5b · en el dedo: a 60 y a 15 cuadros por segundo, desde cuatro horas y hacia varios puntos de la pantalla */
{ const mano = fn('rocaAstroMano'), M = J.astro.mano, malas = []; ok(mano && M && M.crece <= 1.6 && M.vuelve_hz < M.va_hz, '5b · rocaAstroMano y sus números en astro.mano', 'ds/tokens/roca.json');
  let cerca = 9, salto = 0, llega = 0, casa = 0;
  if (mano) for (const P of LUG) for (const D of [[-.6, .75], [-.7, 1.4], [.9, .8], [0, -1], [-1.6, 0]]) for (const hz of [60, 15]) {
    const m = { k: 0, v: 0, t: null, ms: 0, on: true, x: D[0], y: D[1] }, dt = 1000 / hz; let a = P, t = 0, h;
    const paso = () => { t += dt; h = mano(m, P, t, M, false); cerca = Math.min(cerca, Math.hypot(h.x, h.y)); if (![h.x, h.y, h.k].every(Number.isFinite)) malas.push('número raro'); if (hz === 60) salto = Math.max(salto, Math.hypot(h.x - a.x, h.y - a.y)); a = h; };
    while (t < 600) paso(); llega = Math.max(llega, Math.hypot(h.x - D[0], h.y - D[1]));
    m.on = false; const t1 = t; while (!h.fin && t - t1 < 4000) paso(); if (!h.fin) malas.push('no terminó'); casa = Math.max(casa, Math.hypot(h.x - P.x, h.y - P.y)); }
  ok(!malas.length && cerca >= .53 && llega < .02 && casa < .01, '5b · va al dedo en 0,6 s y vuelve a su órbita sin cruzar a Alma (lo más cerca: ' + cerca.toFixed(2) + ' diámetros de su centro) ' + (malas[0] || ''));
  ok(salto < .32, '5b · sin saltos: lo más que avanza en un cuadro son ' + salto.toFixed(2) + ' diámetros');
  if (mano) { const m = { k: 0, v: 0, t: null, ms: 0, on: true, x: -1, y: 1 }, a = mano(m, LUG[0], 16, M, true); m.on = false; const b = mano(m, LUG[0], 32, M, true); ok(Math.hypot(a.x + 1, a.y - 1) < 1e-9 && b.fin && Math.abs(b.y - LUG[0].y) < 1e-9, '5b · con reducir movimiento, directo'); } }
/* 6 · nombres */
const PERSONAJE = /\b(wall[- ]?e|m-o|baymax|big hero|wild robot|roz|hail mary|rocky|chappie|iron giant|gigante de hierro|i,? robot|flubber|pixar|disney|grinch|rudolph|frosty)\b/i;
const NUEVAS = ['rocaAstroPersonalidad', 'rocaAstroEstilo', 'rocaAstroTic', 'rocaAstroGuion', 'rocaAstroPose', 'rocaAstroReposo', 'astroSonido', 'astroVidaPinta', 'astroEmpieza'].map((f) => fuente(f) || '').join('\n');
ok(!PERSONAJE.test(JSON.stringify(J.astro)) && !PERSONAJE.test(NUEVAS), '6 · nombres y descripciones del astro: ningún personaje ni película', 'ds/tokens/roca.json');
process.exit(fallo);
