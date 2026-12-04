/* Los avisos del halo (Hub #1209 T4, docs/specs/roca-lenguaje-corporal.md §6 bis): la roca avisa desde su halo que hay algo
   (suave, importante, urgente o de Claudio), la misma roca en todas las páginas, sin sonido ni vibración. Revisa, sin navegador:
   1. rocaAvisoGana: se muestra uno solo, por prioridad urgente > importante > claudio > suave.
   2. rocaAvisoCurva: cada aviso respira sin saltos, nunca más de 3 veces por segundo ni con destellos; el urgente es el más
      visible y el más rápido, el suave el más tenue y lento, el de Claudio con su halo naranja.
   3. Con reducir movimiento: sin pulso, un cambio fijo de luz y color.
   4. La puerta: SANav.rocaAviso pone y quita por motivo (varias fuentes conviven), entra y se va con un fundido sin saltos.
   5. Todo conectado: el botón del Hub (minimizado, más tenue), la piedra del centro (inicio de la app y conversación, más
      tenue), sin capas aparte: tiñe el halo oficial y le sube la luz con rocaHalo (Juan, 4-dic-2026: un solo halo; no pisa
      la voz ni los gestos), el evento sa-roca-aviso, el texto para el lector de pantalla, nada de sonido, vibración ni red,
      y el toque igual que siempre.
   6. rocaAvisoDeDatos (Juan, 3-dic-2026: «las notificaciones también deben animar el botón roca»): lo nuevo de Pendientes y
      Notificaciones enciende un aviso (nivel 1 → urgente · lo de Claude → claudio · lo que espera tu sí → importante · lo
      demás → suave); lo ya visto no; se apaga al abrir cada panel.
   node .github/roca-avisos.js [raíz] */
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
function fn(nombre, deps) {
  const fs0 = [nombre].concat(deps || []).map(fuente);
  if (fs0.some((x) => !x)) return null;
  return new Function(fs0.join('\n') + '; return ' + nombre + ';')();
}
const T = JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8')), A = T.avisos || {};
const NIVELES = ['urgente', 'importante', 'claudio', 'suave'];

/* 1 · uno solo, por prioridad */
const gana = fn('rocaAvisoGana');
ok(typeof gana === 'function', '1 · sa-nav.js tiene una sola rocaAvisoGana');
ok(JSON.stringify(A.orden) === JSON.stringify(NIVELES), '1 · roca.json → avisos.orden: urgente > importante > claudio > suave (' + JSON.stringify(A.orden) + ')');
if (gana) {
  const casos = [[[], null], [null, null], [['suave'], 'suave'], [['suave', 'claudio'], 'claudio'], [['claudio', 'importante', 'suave'], 'importante'],
    [['suave', 'urgente', 'importante', 'claudio'], 'urgente'], [[{ nivel: 'suave' }, { nivel: 'claudio', motivo: 'x' }], 'claudio'], [['otro', 'suave'], 'suave'], [['otro'], null]];
  casos.forEach(([l, q]) => ok(gana(l, A.orden) === q, `1 · ${JSON.stringify(l)} → ${q} (${gana(l, A.orden)})`));
  ok(gana(['suave', 'urgente']) === 'urgente', '1 · sin orden, el mismo de los tokens');
}

/* 2 · las curvas */
const curva = fn('rocaAvisoCurva');
ok(typeof curva === 'function', '2 · sa-nav.js tiene una sola rocaAvisoCurva');
const colorDe = (c) => { const k = String(c || '').split('.'); return T.halo && T.halo[k[0]] && T.halo[k[0]][k[1]]; };
ok(NIVELES.every((k) => A[k] && A[k].periodo_s >= 1 / 3 && A[k].amplitud > 0 && A[k].amplitud <= .6 && A[k].opacidad >= 0 && A[k].luz > 0 && A[k].tinte > 0 && A[k].tinte <= 1 && A[k].reducir > 0 && A[k].reducir <= 1 && colorDe(A[k].color) && /tiene algo/.test(A[k].texto || '')),
  '2 · roca.json → avisos: cada nivel con su periodo (≥ 1/3 s), amplitud (≤ 0,6), luz, tinte, su valor fijo con reducir movimiento, un color de halo de los tokens y su texto');
ok(A.conversacion > 0 && A.conversacion < 1 && A.fundido_ms >= 200 && A.fundido_ms <= 1500 && A.cuadro_ms >= 16 && A.cuadro_ms <= 50, '2 · en la conversación más tenue (' + A.conversacion + '), con fundido (' + A.fundido_ms + ' ms) y repintado de ' + A.cuadro_ms + ' ms');
ok(A.claudio && A.claudio.color === 'estados.claudio' && A.suave && A.suave.color === 'estados.alma', '2 · el de Claudio con el halo de Claudio (ámbar); el suave con el halo de siempre');
if (curva) {
  const info = {};
  NIVELES.forEach((k) => {
    const mal = [], dt = .001, N = 10000;   // 10 s, de a 1 ms
    let p = curva(k, 0, false, A), picos = 0, max = { luz: 0, halo: 0, tinte: 0 }, min = { halo: 9 }, sube = false, deriva = 0;
    if (Math.abs(p.halo - A[k].opacidad) > 1e-9) mal.push('no empieza en su base');
    for (let i = 1; i <= N; i++) {
      const q = curva(k, i * dt, false, A);
      if (![q.luz, q.halo, q.tinte].every(isFinite)) { mal.push('NaN'); break; }
      if (q.luz < 0 || q.halo < 0 || q.tinte < 0 || q.halo > 1.2 || q.luz > .5 || q.tinte > 1) { mal.push('fuera de rango'); break; }
      deriva = Math.max(deriva, Math.abs(q.halo - p.halo) / dt, Math.abs(q.luz - p.luz) / dt);
      if (Math.abs(q.halo - p.halo) > .01 || Math.abs(q.luz - p.luz) > .01 || Math.abs(q.tinte - p.tinte) > .01) { mal.push('salto en ' + i + ' ms'); break; }
      if (sube && q.halo < p.halo) picos++;
      sube = q.halo > p.halo;
      max = { luz: Math.max(max.luz, q.luz), halo: Math.max(max.halo, q.halo), tinte: Math.max(max.tinte, q.tinte) }; min.halo = Math.min(min.halo, q.halo);
      p = q;
    }
    if (picos / 10 > 3) mal.push(picos / 10 + ' veces por segundo');
    if (!(picos >= 1)) mal.push('no respira');
    if (max.halo - min.halo > .6) mal.push('destello: la luz cambia ' + (max.halo - min.halo).toFixed(2));
    info[k] = { hz: picos / 10, max, amp: max.halo - min.halo, deriva };
    ok(!mal.length, `2 · ${k}: respira ${(picos / 10).toFixed(1)} veces por segundo (≤ 3), sin saltos y sin destellos (cambia ${(max.halo - min.halo).toFixed(2)} ≤ 0,6)` + (mal.length ? ' — ' + [...new Set(mal)].join(', ') : ''));
  });
  const I = info;
  if (NIVELES.every((k) => I[k])) {
    ok(I.urgente.max.halo > I.importante.max.halo && I.importante.max.halo > I.suave.max.halo && I.urgente.max.halo >= I.claudio.max.halo && I.urgente.max.luz >= Math.max(I.importante.max.luz, I.claudio.max.luz, I.suave.max.luz),
      '2 · el urgente es el más visible; el suave el más tenue (' + NIVELES.map((k) => k + ' ' + I[k].max.halo.toFixed(2)).join(' · ') + ')');
    ok(I.urgente.hz > I.importante.hz && I.importante.hz > I.suave.hz && I.importante.amp > I.suave.amp, '2 · urgente es el pulso más rápido, importante más marcado que el suave, el suave un respiro lento (' + NIVELES.map((k) => k + ' ' + I[k].hz.toFixed(1) + ' Hz').join(' · ') + ')');
    ok(I.suave.max.halo <= .4, '2 · el suave es tenue (halo ≤ 0,4: ' + I.suave.max.halo.toFixed(2) + ')');
  }
  const cero = (q) => q.luz === 0 && q.halo === 0 && q.tinte === 0;
  ok(cero(curva('otro', 1, false, A)) && cero(curva(null, 1, false, A)) && cero(curva('suave', 1, false, null)) && cero(curva('toString', 1, false, A)), '2 · un aviso que no existe no enciende nada');
  ok(Math.abs(curva('urgente', 1e6, false, A).halo - curva('urgente', 1e6 + A.urgente.periodo_s, false, A).halo) < 1e-6, '2 · se repite igual vuelta tras vuelta (también después de horas)');
  ok(curva('urgente', 0, false, Object.assign({}, A, { urgente: Object.assign({}, A.urgente, { periodo_s: .05, amplitud: 3 }) })).halo === A.urgente.opacidad &&
    Math.max(...Array.from({ length: 2001 }, (_, i) => curva('urgente', i / 1000, false, Object.assign({}, A, { urgente: Object.assign({}, A.urgente, { periodo_s: .05, amplitud: 3 }) })).halo)) <= A.urgente.opacidad + .6 + 1e-9,
    '2 · aunque alguien ponga un periodo o una amplitud de más en los tokens, la curva no pasa de 3 por segundo ni de 0,6');
}

/* 3 · reducir movimiento: sin pulso, un cambio fijo */
if (curva) {
  NIVELES.forEach((k) => {
    const vals = Array.from({ length: 300 }, (_, i) => curva(k, i * .037, true, A));
    const fijo = vals.every((q) => q.halo === vals[0].halo && q.luz === vals[0].luz && q.tinte === vals[0].tinte);
    ok(fijo && vals[0].halo > 0 && vals[0].tinte > 0 && vals[0].luz > 0, `3 · ${k} con reducir movimiento: fijo (sin pulso) y se ve (halo ${vals[0].halo.toFixed(2)}, tinte ${vals[0].tinte})`);
  });
  ok(curva('urgente', 0, true, A).halo > curva('suave', 0, true, A).halo, '3 · también fijo, el urgente se ve más que el suave');
}

/* 4 · la puerta: poner y quitar por motivo, con fundido sin saltos */
const decl = (NAV.match(/var AVT = ROCA\.avisos, AV = \{[^\n]*?\};/) || [''])[0];
ok(!!decl, '4 · el estado de los avisos (AV) y sus tokens (AVT = ROCA.avisos) están declarados una vez');
const piezas = ['avisoPon', 'avisoAplica', 'avisoPaso', 'rocaAvisoGana', 'rocaAvisoCurva', 'clamp'].map(fuente);
let P = null;
if (decl && piezas.every(Boolean)) {
  try {
    P = new Function('ROCA', 'RM', 'reloj',
      'var root = {}, E = {}, pinta = 0, performance = { now: function () { return reloj.t; } }, requestAnimationFrame = function () {};' +
      'function avisoAria() {} function avisoBucle() {} function avisoPinta() { pinta++; }\n' + decl + '\n' + piezas.join('\n') +
      '; return { pon: avisoPon, paso: avisoPaso, AV: AV, pintas: function () { return pinta; } };');
  } catch (e) { P = null; }
}
ok(!!P, '4 · avisoPon, avisoAplica y avisoPaso se pueden probar solos');
if (P) {
  const reloj = { t: 0 }, s = P(T, false, reloj), AV = s.AV;
  ok(s.pon('suave', true, 'jornada') === 'suave' && s.pon('urgente', true, 'caida') === 'urgente' && s.pon('claudio', true, 'pr') === 'urgente', '4 · se ve el de más prioridad');
  ok(s.pon('urgente', false, 'otra') === 'urgente' && s.pon('urgente', false) === 'urgente', '4 · quitar con otro motivo no apaga el aviso de otra fuente');
  ok(s.pon('suave', false, 'caida') === 'claudio' && AV.lista.length === 2, '4 · quitar por motivo quita ese aviso (aunque el nivel no coincida) y deja los demás');
  ok(s.pon('importante', true, 'pr') === 'importante' && AV.lista.filter((x) => x.motivo === 'pr').length === 1, '4 · el mismo motivo otra vez reemplaza su aviso, no lo duplica');
  ok(s.pon('rojo', true, 'x') === false && s.pon('', true) === false && s.pon(undefined) === false && AV.lista.length === 2, '4 · un nivel que no existe no entra (devuelve false)');
  ok(s.pon('suave', true) === 'importante' && s.pon(null, false, 'suave') === 'importante' && AV.lista.length === 2, '4 · sin motivo, el motivo es el nivel; rocaAviso(null, false, motivo) lo quita');
  for (let i = 0; i < 40; i++) s.pon('suave', true, 'm' + i);
  ok(AV.lista.length <= 24, '4 · la lista no crece sin fin (' + AV.lista.length + ')');
  /* el fundido: urgente → importante → nada, cuadro a cuadro, sin saltos */
  const s2 = P(T, false, reloj), A2 = s2.AV; reloj.t = 1000; A2.ult = 1000;
  let prev = null, salto = 0, visto = [];
  const corre = (ms) => { for (let t = 0; t < ms; t += 16) { reloj.t += 16; s2.paso(reloj.t); const v = A2.val || { halo: 0, luz: 0, tinte: 0 };
    if (prev) salto = Math.max(salto, Math.abs(v.halo - prev.halo), Math.abs(v.luz - prev.luz), Math.abs(v.tinte - prev.tinte)); prev = v; if (A2.mostrado && visto[visto.length - 1] !== A2.mostrado) visto.push(A2.mostrado); } };
  s2.pon('urgente', true, 'a'); corre(3000); const conUrg = A2.val && A2.val.halo > 0 && A2.f === 1;
  s2.pon('importante', true, 'b'); s2.pon('urgente', false, 'a'); corre(3000);
  s2.pon('importante', false, 'b'); corre(2000);
  ok(conUrg && visto.join('>') === 'urgente>importante' && A2.mostrado === null && A2.val === null && salto <= .12,
    '4 · entra, cambia y se va con un fundido, sin saltos (el más grande entre cuadros: ' + salto.toFixed(3) + ' ≤ 0,12) y al final no queda nada');
  const s3 = P(T, true, reloj); s3.pon('urgente', true, 'a');
  ok(s3.AV.mostrado === 'urgente' && s3.AV.val && s3.AV.val.halo === T.avisos.urgente.opacidad + T.avisos.urgente.amplitud * T.avisos.urgente.reducir && s3.pintas() > 0,
    '4 · con reducir movimiento se pinta de una vez, fijo, sin bucle');
  s3.pon('urgente', false, 'a'); ok(s3.AV.val === null, '4 · con reducir movimiento, quitarlo lo apaga de una vez');
}

/* 5 · conectado de verdad */
ok(/"avisos":\{"_":"[^"]*","orden":\["urgente","importante","claudio","suave"\]/.test(NAV), '5 · el bloque ROCA de sa-nav lleva los avisos (node tools/roca-generar.js)');
const ap = fuente('avisoAplica') || '', pa = fuente('avisoPaso') || '', bu = fuente('avisoBucle') || '', pi = fuente('avisoPinta') || '', ar = fuente('avisoAria') || '';
ok(/AV\.gana = rocaAvisoGana\(AV\.lista, AVT\.orden\)/.test(ap) && /if \(RM\) \{[^\n]*rocaAvisoCurva\(AV\.gana, 0, true, AVT\)[^\n]*return; \}/.test(ap), '5 · uno solo (rocaAvisoGana con los tokens) y, con reducir movimiento, fijo y sin bucle');
ok(/rocaAvisoCurva\(AV\.mostrado, \(now - AV\.t0\) \/ 1000, false, AVT\)/.test(pa) && /AVT\.fundido_ms/.test(pa), '5 · cuadro a cuadro con rocaAvisoCurva y su fundido');
ok(/avisoPinta\(E\.bt, E\.face\)/.test(bu) && /AVT\.cuadro_ms/.test(bu) && /requestAnimationFrame\(avisoBucle\)/.test(bu) && /AV\.loop = false/.test(bu), '5 · el botón del Hub lo pinta avisoBucle (y el bucle se apaga solo sin aviso)');
ok(/E\.bt = E\.face\.querySelector\("\.san-bt"\);/.test(NAV) && /build\(\); avisoAplica\(\);/.test(NAV), '5 · el botón es la piedra de la cara (san-bt) y un aviso pedido antes de montar se ve al montar');
const sr = fuente('stoneRender') || '';
ok(/avisoPinta\(E\.stone, E\.stone\);/.test(sr) && /var k = \(el === E\.stone \? AL\.on : [^\n]*\) \? AVT\.conversacion : 1;/.test(pi), '5 · la piedra del centro (inicio de la app y conversación) lo pinta stoneRender, más tenue en la conversación');
ok(/E\.core\.classList\.contains\("alma-live"\) && E\.core\.contains\(el\)\)\) \? AVT\.conversacion/.test(pi), '5 · el botón minimizado con la voz, más tenue');
ok(/rocaHalo\(el, "aviso", avisoColores\(AV\.mostrado\), v\.tinte \* k, v\.halo \* k\);/.test(pi) && /setProperty\("--av-luz", l\)/.test(pi) &&
  /\.san-scope \.san-st-lit\{[^\n]*opacity:calc\(\(var\(--lit\) \+ var\(--av-luz,0\) \+ var\(--brillo-mas,0\)\)\*" \+ LUZ_OP \+ "\)/.test(NAV) &&
  !/san-av::|san-av \.san-st-ring|--av-halo|--av-tinte|--san-av-g|--av-k/.test(NAV),
  '5 · un solo halo: el aviso tiñe el halo oficial y su anillo y le sube la luz (rocaHalo), más la luz de adentro (--av-luz); sin capas aparte (san-av::before, el anillo ::after)');
ok(!/--halo"|--lit"/.test(pi + pa + bu + ap) && /rocaHalo\(el, "aviso", null, 0, 0\); s\.removeProperty\("--av-luz"\)/.test(pi), '5 · avisoPinta no toca --halo ni --lit y sin aviso no deja nada');
ok(/function avisoColores\(n\) \{[^\n]*ROCA\.halo[^\n]*H\.estados\.alma; \}/.test(NAV), '5 · el color sale de las claves de halo de los tokens (nadie copia colores)');
ok(/sr\.setAttribute\("role", "status"\)/.test(ar) && /AVT\[AV\.gana\]\.texto/.test(ar) && /sr\.id = "san-aviso"/.test(ar) && /ar\.setAttribute\("aria-describedby", "san-aviso"\)/.test(pi) && /\.san-scope \.san-sr\{[^\n]*clip-path:inset\(50%\)/.test(NAV),
  '5 · accesible: el texto del aviso («Alma tiene algo urgente») para el lector de pantalla, ligado al botón y a la piedra');
ok(/w\.addEventListener\("sa-roca-aviso", function \(e\) \{[^\n]*avisoPon\(x\.nivel, x\.on, x\.motivo(, x\.desde)?\)/.test(NAV), '5 · el evento sa-roca-aviso (detail { nivel, on, motivo }) usa la misma puerta');
ok(/rocaAviso: function \(nivel, on, motivo(, desde)?\) \{ return avisoPon\(nivel, on, motivo(, desde)?\); \}/.test(NAV) && /rocaAvisos: function \(\) \{ return AV\.lista\.map\(/.test(NAV), '5 · SANav.rocaAviso(nivel, on, motivo) y SANav.rocaAvisos()');
const ini = NAV.indexOf('── LOS AVISOS DEL HALO, el cableado'), fin = NAV.indexOf('w.addEventListener("sa-roca-aviso"');
const bloque = ini > 0 && fin > ini ? NAV.slice(ini, NAV.indexOf('\n', fin)) : '';
ok(bloque.length > 1500 && !/AudioContext|new Audio\(|\.play\(\)|oscillator|speechSynthesis|vibrate/i.test(bloque + (fuente('rocaAvisoCurva') || '')), '5 · los avisos no suenan ni vibran');
ok(bloque && !/fetch\(|google\.script|XMLHttpRequest|sendBeacon|localStorage/.test(bloque), '5 · sin red ni nada guardado: solo la puerta');
ok(bloque && !/addEventListener\("(pointer|click|touch|key)/.test(bloque) && !/onclick/.test(bloque), '5 · al tocar la roca con un aviso, el toque hace lo de siempre (los avisos no escuchan toques)');

/* 6 · lo que llega a Pendientes y a Notificaciones enciende el aviso */
const deDatos = fn('rocaAvisoDeDatos', ['rocaAvisoGana']);
ok(typeof deDatos === 'function', '6 · sa-nav.js tiene una sola rocaAvisoDeDatos');
if (deDatos) {
  const O = A.orden, P1 = { id: 'p1', fuente: 'alma', nivel: 2, ts: 100 }, PU = { id: 'p2', fuente: 'alma', nivel: 1, ts: 100 }, PC = { id: '12', fuente: 'claude', ts: 0 },
    PJ = { id: 'pj:x', fuente: 'proyecto', ts: 0 }, PV = { id: 'vg:1', fuente: 'vigilancia', ts: 500 };
  const N3 = { id: 'av:a:200', ts: 200, fuente: 'aviso', nivel: 3 }, N2 = { id: 'av:b:300', ts: 300, fuente: 'aviso', nivel: 2 }, NP = { id: 'av:c:300', ts: 300, fuente: 'aviso', pendiente: true },
    N1 = { id: 'av:d:400', ts: 400, fuente: 'aviso', nivel: 1 }, NC = { id: '13', ts: 400, fuente: 'pr' }, NV = { id: 'av:e:50', ts: 50, nivel: 1 };
  const casos = [
    [[], [], {}, null, 'nada → nada'], [null, undefined, null, null, 'sin datos → nada'],
    [[P1], [], {}, 'importante', 'algo en Pendientes que espera tu sí → importante'],
    [[PU, P1], [], {}, 'urgente', 'una tarjeta de nivel 1 (huésped que espera, escalado, promesa vencida) → urgente'],
    [[PC], [], {}, 'claudio', 'una pregunta de Claudio → claudio'], [[PJ], [], {}, 'claudio', 'una sesión de Claude Code que espera → claudio'],
    [[PC, P1], [], {}, 'importante', 'importante gana a claudio'],
    [[PV], [], {}, null, 'lo que Alma está vigilando no enciende nada'],
    [[P1, PC], [], { pend: ['p1', '12'] }, null, 'lo de Pendientes que ya viste no vuelve a encender'],
    [[P1, PU], [], { pend: ['p1'] }, 'urgente', 'lo nuevo de Pendientes sí (aunque haya otro visto)'],
    [[], [N3], {}, 'suave', 'una notificación nueva que no pide nada → suave'],
    [[], [N3], { noti: 200 }, null, 'la notificación que ya viste (hora ≤ visto) no enciende'],
    [[], [N3, N2], { noti: 250 }, 'importante', 'un aviso nuevo que pide algo (nivel 2) → importante'],
    [[], [NP], {}, 'importante', 'un aviso que lleva a Pendientes (pendiente) → importante'],
    [[], [N1, N3], {}, 'urgente', 'un aviso nuevo de nivel 1 → urgente'],
    [[], [NC], {}, 'claudio', 'lo de Claude en Notificaciones → claudio'],
    [[], [NV], { noti: 60 }, null, 'un urgente viejo, ya visto, no vuelve a encender'],
    [[], [{ ts: 'x' }, null, 5], {}, null, 'datos raros no encienden nada'],
    [[P1], [N1], { pend: 'nada' }, 'urgente', 'visto raro se toma como nada visto']
  ];
  casos.forEach(([p, n, v, q, m]) => { const r = deDatos(p, n, v, O); ok(r === q, `6 · ${m} (${r})`); });
  ok(deDatos([PC], [N3]) === 'claudio', '6 · sin orden, el mismo de los tokens');
}
const avd = fuente('avisoDatos') || '', ppi = fuente('pendPintar') || '', npi = fuente('notiPintar') || '', pab = fuente('pendAbrir') || '';
ok(/rocaAvisoDeDatos\(pl, \(AL\.notiData && AL\.notiData\.items\) \|\| AL\.noti \|\| \[\], \{ pend: pendVistos\(\), noti: notiVisto\(\) \}, AVT\.orden\)/.test(avd) && /avisoPon\(n, !!n, "datos"\)/.test(avd),
  '6 · avisoDatos enciende o apaga el aviso con motivo «datos» (no pisa los de otras fuentes)');
ok(/classList\.contains\("pend"\)[^\n]*sa_pend_visto/.test(avd) && /classList\.contains\("noti"\)[^\n]*(sa_noti_visto|notiMarcar\(\))/.test(avd) && /function notiMarcar\(\) \{[^\n]*localStorage\.setItem\("sa_noti_visto"/.test(NAV), '6 · con Pendientes o Notificaciones abierta, lo que ves queda visto (se apaga)');
ok(/avisoDatos\(\)/.test(ppi) && /avisoDatos\(\)/.test(npi) && /avisoDatos\(\)/.test(pab), '6 · se recalcula cada vez que llegan Pendientes o Notificaciones y al abrir Pendientes (notiAbrir pasa por notiPintar)');
process.exit(fallo);
