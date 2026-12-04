/* Los gestos de la roca (Hub #1209 T3, docs/specs/roca-lenguaje-corporal.md §5-§6): la roca hace gestos cortos con su luz
   según lo que se dice (saluda, escucha, piensa, pregunta, se alegra, seria, no pudo, listo), leídos en el teléfono sin IA,
   y a veces una reacción (una tarjetita con una palabra y un color) aparte de la roca. Revisa, sin navegador:
   1. rocaGesto: las frases que dan cada gesto y las que no dan ninguno; la persona habla → escucha.
   2. rocaGestoCurva: cada gesto empieza y termina en neutro, sin saltos ni deformarse de más, y lleva su luz.
   3. rocaReacSale: la reacción solo con energía ≥ 2 o en «no pudo»; nunca con reducir movimiento ni con un GIF a la vista.
   4. rocaReacLugar: la reacción nunca tapa la roca (hueco ≥ 12 px) ni el subtítulo y queda entera en la pantalla.
   5. Todo conectado: el gesto se agenda después del subtítulo (no retrasa la voz), un gesto a la vez, se suma al viaje,
      dentro del chat o con reducir movimiento solo la luz, la reacción aria-hidden, nada de sonido ni de red.
   node .github/roca-gestos.js [raíz] */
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
const T = JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8')), G = T.gestos || {};
const GESTOS = ['saluda', 'escucha', 'piensa', 'pregunta', 'alegra', 'seria', 'nopudo', 'listo'];

/* 1 · de lo que se dice al gesto */
const gesto = fn('rocaGesto', ['rocaDespedida', 'rocaTema']);
ok(typeof gesto === 'function', '1 · sa-nav.js tiene una sola rocaGesto (con rocaDespedida y rocaTema)');
if (gesto) {
  [['saluda', '¡Hola, Juan! ¿Cómo va la mañana?'], ['saluda', 'Buenos días. Hoy tienes tres llegadas.'], ['saluda', 'Hola'], ['saluda', 'Buenas noches, ¿cómo te fue?'],
    ['piensa', 'Déjame revisar las llegadas de hoy…'], ['piensa', 'Un momento, lo busco.'], ['piensa', 'Estoy revisando el calendario.'], ['piensa', 'Voy a buscar la reserva.'],
    ['pregunta', '¿Lo revisamos?'], ['pregunta', 'Y cambiando de tema: el Mac mini. ¿Lo revisamos?'], ['pregunta', '¿Quieres que pague la factura?'],
    ['alegra', '¡Buenas noticias! Bajaron el precio.'], ['alegra', 'Qué bien, ya confirmaron.'], ['alegra', 'Excelente, felicidades por la reseña.'],
    ['nopudo', 'Intenté llamar al técnico, pero no contestó.'], ['nopudo', 'No pude abrir el archivo.'], ['nopudo', 'No encontré esa reserva.'], ['nopudo', 'Hubo un error al enviar el mensaje.'],
    ['nopudo', 'No pude confirmarlo. ¿Lo intento otra vez?'],
    ['listo', 'Listo: el huésped llega a las 18:30 y la limpieza ya quedó.'], ['listo', 'Ya quedó agendado para el viernes.'], ['listo', 'Hecho. Te mandé el resumen.'], ['listo', 'Ya lo envié a Recepción.'],
    ['seria', 'Otra cosa, más seria: hubo una queja en el 1001.'], ['seria', 'Hay que pagar la factura del agua.']]
    .forEach(([q, t]) => ok(gesto(t, 'ai') === q, `1 · Alma: «${t}» → ${q} (${gesto(t, 'ai')})`));
  ['Mañana llega un huésped a las 3.', 'El estudio de Mónaco tiene vista al mar.', 'Te aviso apenas responda. ¡Que tengas buen día!', 'Hasta luego, Juan.',
    'Dile hola a tu mamá de mi parte.', 'No hay problema, lo vemos luego.', '…', '', null]
    .forEach((t) => ok(gesto(t, 'ai') === null, `1 · Alma: «${t}» → ninguno (${gesto(t, 'ai')})`));
  ok(gesto('¿Listo para mañana?', 'ai') === 'pregunta' && gesto('¿Necesitas otra cosa?', 'ai') === 'pregunta', '1 · «¿Listo…?» es pregunta, no «listo»');
  ok(['Sí, revísalo.', 'No pude dormir', '¿Qué hora es?'].every((t) => gesto(t, 'persona') === 'escucha') && gesto('…', 'persona') === null && gesto('  ', 'persona') === null,
    '1 · cuando la persona habla, escucha (lo que diga); el silencio no cuenta');
  ok(gesto('NO PUDE ENTRAR', 'ai') === 'nopudo' && gesto('Déjame ver', 'ai') === gesto('Dejame ver', 'ai'), '1 · sin acentos y sin importar mayúsculas');
}

/* 2 · las curvas */
const curva = fn('rocaGestoCurva');
ok(typeof curva === 'function', '2 · sa-nav.js tiene una sola rocaGestoCurva');
ok(GESTOS.every((k) => G[k] && G[k].ms > 0 && G[k].ms <= 3000 && G[k].luz > 0 && ROCA_ESFERA(G[k].color)), '2 · roca.json → gestos: cada uno con su duración (≤ 3 s), su luz y el color de una esfera');
function ROCA_ESFERA(c) { return !!(T.halo && T.halo.esferas && T.halo.esferas[c]); }
const NEUTRO = (q) => q.dx === 0 && q.dy === 0 && q.rot === 0 && q.sx === 1 && q.sy === 1 && q.luz === 0 && q.flote === 1;
if (curva) {
  GESTOS.forEach((k) => {
    const mal = [];
    [1, 2].forEach((kk) => {
      const o = Object.assign({ k: kk }, G[k]), N = 600;
      if (!NEUTRO(curva(k, 0, o)) || !NEUTRO(curva(k, 1, o)) || !NEUTRO(curva(k, -1, o)) || !NEUTRO(curva(k, 2, o))) mal.push('no empieza o no termina en neutro');
      const a = curva(k, .0001, o), b = curva(k, .9999, o);
      if ([a, b].some((q) => Math.hypot(q.dx, q.dy) > .05 || Math.abs(q.rot) > .05 || Math.abs(q.sx - 1) > .001 || Math.abs(q.sy - 1) > .001 || q.luz > .001 || Math.abs(q.flote - 1) > .001)) mal.push('salta al empezar o al terminar');
      let p = curva(k, 0, o), luz = 0;
      for (let i = 1; i <= N; i++) {
        const q = curva(k, i / N, o);
        if (![q.dx, q.dy, q.rot, q.sx, q.sy, q.luz, q.flote].every(isFinite)) { mal.push('NaN'); break; }
        if (Math.hypot(q.dx - p.dx, q.dy - p.dy) > 2 || Math.abs(q.rot - p.rot) > 1 || Math.abs(q.sx - p.sx) > .01 || Math.abs(q.sy - p.sy) > .01 || Math.abs(q.luz - p.luz) > .02) { mal.push('salto en ' + i); break; }
        if (Math.hypot(q.dx, q.dy) > 16 * kk || Math.abs(q.rot) > 15 || q.sx < .85 || q.sx > 1.15 || q.sy < .85 || q.sy > 1.15) { mal.push('se deforma o se mueve de más'); break; }
        if (q.flote < 0 || q.flote > 1) { mal.push('flote fuera de 0-1'); break; }
        luz = Math.max(luz, q.luz); p = q;
      }
      if (!(luz > 0)) mal.push('sin luz');
    });
    ok(!mal.length, `2 · ${k}: empieza y termina en neutro, sin saltos, sin moverse de su punto (≤ 16 px) y con su luz` + (mal.length ? ' — ' + [...new Set(mal)].join(', ') : ''));
  });
  ok(NEUTRO(curva('nuevo', .5, {})) && NEUTRO(curva(null, .5)), '2 · un gesto que no existe se queda en neutro');
  const flote = (k) => Math.min(...Array.from({ length: 101 }, (_, i) => curva(k, i / 100, G[k]).flote));
  ok(flote('escucha') < 1 && flote('seria') <= .3 && flote('seria') < flote('escucha') && ['saluda', 'alegra', 'listo'].every((k) => flote(k) === 1),
    '2 · escucha flota más lento y seria casi no flota (' + flote('escucha') + ' · ' + flote('seria') + '); los demás no tocan el flote');
  const giro = (k) => Array.from({ length: 201 }, (_, i) => curva(k, i / 200, G[k]).rot), cambios = (a) => a.filter((x, i) => i && Math.sign(x) !== Math.sign(a[i - 1]) && x).length;
  ok(cambios(giro('piensa')) >= 2 && cambios(giro('nopudo')) >= 2, '2 · piensa gira a un lado y al otro; no pudo sacude');
  const alto = (k) => Math.min(...Array.from({ length: 401 }, (_, i) => curva(k, i / 400, G[k]).dy));
  const brincos = Array.from({ length: 401 }, (_, i) => curva('alegra', i / 400, G.alegra).dy).filter((y, i, a) => i && i < 400 && y < a[i - 1] && y <= a[i + 1] && y < -3).length;
  ok(alto('saluda') < -5 && brincos === 2, '2 · saluda da un brinquito y se alegra da dos (' + brincos + ')');
}

/* 3 · cuándo sale la reacción */
const sale = fn('rocaReacSale'), RC = G.reaccion || {};
ok(typeof sale === 'function', '3 · sa-nav.js tiene una sola rocaReacSale');
ok(RC.energia_min === 2 && JSON.stringify(RC.siempre) === '["nopudo"]' && RC.hueco_px >= 12 && RC.ms > 0 && RC.ms <= 4000, '3 · roca.json → gestos.reaccion: energía 2 o más, siempre en «no pudo», hueco de 12 px o más y se va sola');
if (sale) {
  const con = GESTOS.filter((k) => G[k].palabra);
  ok(con.every((k) => !sale(k, 0, false, false, G) && !sale(k, 1, false, false, G) || k === 'nopudo') && con.every((k) => sale(k, 2, false, false, G) && sale(k, 3, false, false, G)),
    '3 · con energía 0 o 1 no sale (salvo «no pudo»); con 2 o 3, sí (' + con.join(', ') + ')');
  ok([0, 1, 2, 3].every((e) => sale('nopudo', e, false, false, G)), '3 · «no pudo» siempre lleva su reacción');
  ok(GESTOS.every((k) => [0, 1, 2, 3].every((e) => !sale(k, e, true, false, G))), '3 · con reducir movimiento nunca sale');
  ok(GESTOS.every((k) => [0, 1, 2, 3].every((e) => !sale(k, e, false, true, G))), '3 · con un GIF a la vista nunca sale');
  ok(GESTOS.filter((k) => !G[k].palabra).every((k) => !sale(k, 3, false, false, G)) && !sale('nuevo', 3, false, false, G), '3 · sin palabra (escucha, seria) o sin gesto, no sale');
}

/* 4 · dónde va la reacción */
const lugar = fn('rocaReacLugar', ['rocaReacToca']), toca = fn('rocaReacToca');
ok(typeof lugar === 'function' && typeof toca === 'function', '4 · sa-nav.js tiene una sola rocaReacLugar y una sola rocaReacToca');
if (lugar && toca) {
  const PANT = [[390, 844, 47, 34], [430, 932, 59, 34], [820, 1180, 24, 20], [1280, 800, 0, 0]], mal = [];
  let n = 0, nulos = 0;
  PANT.forEach(([W, H, it, ib]) => {
    const A = { l: 0, t: it, r: W, b: H - ib }, sub = { l: W / 2 - 160, r: W / 2 + 160, t: H * .44 + 165, b: H * .44 + 290 }, m = 60;
    const pts = [[m, it + m], [W / 2, it + m], [W - m, it + m], [m, H / 2], [W - m, H / 2], [m, H - ib - m], [W / 2, H - ib - m], [W - m, H - ib - m], [W / 2, H * .44]];
    pts.forEach(([x, y]) => [37, 41, 135].forEach((r) => [[64, 28], [96, 28]].forEach(([w, h]) => [[], [sub]].forEach((ev) => {
      if (r > 60 && (x !== W / 2 || y !== H * .44)) return;   // la piedra grande solo al centro
      n++; const c = { x, y }, p = lugar(c, r, w, h, A, ev, RC.hueco_px);
      if (!p) { nulos++; return; }
      const x0 = p.x - w / 2, x1 = p.x + w / 2, y0 = p.y - h / 2, y1 = p.y + h / 2, qx = Math.max(x0, Math.min(x, x1)), qy = Math.max(y0, Math.min(y, y1));
      if (Math.hypot(x - qx, y - qy) < r + RC.hueco_px - .01) mal.push('tapa la roca en ' + W + '×' + H + ' (' + x + ',' + y + ')');
      if (ev.some((e) => x0 < e.r + RC.hueco_px && x1 > e.l - RC.hueco_px && y0 < e.b + RC.hueco_px && y1 > e.t - RC.hueco_px)) mal.push('tapa el subtítulo');
      if (x0 < A.l || x1 > A.r || y0 < A.t || y1 > A.b) mal.push('se sale de la pantalla');
      if (toca(p, w, h, c, r, ev, RC.hueco_px)) mal.push('rocaReacToca no está de acuerdo');
    }))));
  });
  ok(!mal.length && nulos === 0, `4 · en ${n} casos (9 lugares, roca botón y grande, 4 pantallas, con y sin subtítulo) la reacción queda aparte: a ${RC.hueco_px} px o más de la roca y del subtítulo, entera en la pantalla` + (mal.length ? ' — ' + [...new Set(mal)].slice(0, 4).join(', ') : '') + (nulos ? ' — ' + nulos + ' sin lugar' : ''));
  const c = { x: 195, y: 371 }, p = lugar(c, 135, 64, 28, { l: 0, t: 47, r: 390, b: 810 }, [], 12);
  ok(p && p.y < c.y && p.x > c.x, '4 · con la roca al centro va arriba a la derecha (abajo van los subtítulos)');
  const q = lugar({ x: 60, y: 760 }, 37, 64, 28, { l: 0, t: 47, r: 390, b: 810 }, [], 12);
  ok(q && q.x > 60 && q.y < 760, '4 · desde una esquina va hacia adentro de la pantalla');
  ok(lugar({ x: 20, y: 20 }, 37, 64, 28, { l: 0, t: 0, r: 40, b: 40 }, [], 12) === null, '4 · si no cabe en ningún lado, no sale (null)');
  ok(toca({ x: 100, y: 100 }, 64, 28, { x: 100, y: 140 }, 20, [], 12) && !toca({ x: 100, y: 60 }, 64, 28, { x: 100, y: 140 }, 20, [], 12) && toca({ x: 100, y: 60 }, 64, 28, { x: 300, y: 300 }, 20, [{ l: 120, r: 200, t: 40, b: 80 }], 12),
    '4 · rocaReacToca ve la roca con su hueco y las cajas a evitar');
}

/* 5 · conectado de verdad */
ok(/"gestos":\{/.test(NAV) && /"reaccion":\{/.test(NAV), '5 · el bloque ROCA de sa-nav lleva los gestos (node tools/roca-generar.js)');
ok(/if \(!AL\.chat && !\(op && op\.sinSub\)\) caption\(x\); addMsg\(x, "a"\); viajeOye\(x\); gestoOye\(x, "ai"\);/.test(NAV) && /addMsg\(x, "u"\); gestoOye\(x, "persona"\);/.test(NAV),
  '5 · lo que dice Alma y lo que dice la persona pasan por gestoOye, después del subtítulo y del chat');
ok(/function gestoOye\(x, quien\) \{ setTimeout\(function \(\) \{ try \{ gestoPon\(rocaGesto\(x, quien\)\); \} catch \(e\) \{\} \}, 0\); \}/.test(NAV),
  '5 · leer el gesto nunca bloquea: se agenda (setTimeout 0) y un error no corta la conversación');
const pon = fuente('gestoPon') || '';
ok(/if \(GE\.k && \(now - GE\.t0\) \/ GE\.ms < GS\.cambia_desde\) return false;/.test(pon) && G.cambia_desde === .5, '5 · un gesto a la vez: el nuevo reemplaza al viejo solo si ya pasó la mitad');
ok(/if \(!AL\.chat && rocaReacSale\(k, V\.energia, RM, gestoGif\(\), GS\)\) gestoReac\(k\);/.test(pon), '5 · la reacción usa rocaReacSale con la energía, reducir movimiento y el GIF; nunca en el chat');
const paso = fuente('gestoPaso') || '';
ok(/GE\.mov = !RM && !AL\.chat && !stoneDrag && !\(V\.anim && V\.anim\.choque\);/.test(paso) && /return g && GE\.mov \?/.test(fuente('gestoTf') || ''),
  '5 · dentro del chat, con reducir movimiento, arrastrándola o chocando: solo la luz (sin movimiento)');
ok(/viajeTf\(\) \+ gestoTf\(\)( \+ siestaTf\(\))?( \+ escenaTf\(\))?( \+ caraTf\(\))?;/.test(NAV) && /\+ gestoLuz\(\)( \+ siestaLuz\(\))?\)\.toFixed\(3\)\);/.test(NAV) && /\+ gestoLuz\(\) \* \.8, 0, 1\.5\)/.test(NAV), '5 · el gesto se suma al transform del viaje y su luz a --lit y --halo');
ok(/viajeCola\(now\);\s*\n\s*gestoPaso\(now\);/.test(NAV) && /var gf = gestoFlote\(\);/.test(NAV) && /-rocaFlotePx\(aS\.x, n, en\) \* gf \* Math\.sin/.test(NAV), '5 · se muestrea cuadro a cuadro con el viaje y cambia el flote (escucha, seria)');
const rp = fuente('gestoReacPaso') || '', rr = fuente('gestoReac') || '';
ok(/setAttribute\("aria-hidden", "true"\)/.test(rr) && /E\.ov\.appendChild\(el\)/.test(rr) && /ROCA\.halo\.esferas\[g\.color\]/.test(rr), '5 · la reacción es .san-reac en la capa de la roca, aria-hidden, con el color de su esfera (tokens)');
ok(/now - re\.t0 >= re\.ms \|\| AL\.chat \|\| !AL\.vis \|\| RM \|\| gestoGif\(\) \? null : rocaReacLugar\(/.test(rp) && /if \(rocaReacToca\(re\.p,/.test(rp) && /re\.p\.x \+ \(obj\.x - re\.p\.x\) \* R\.sigue/.test(rp),
  '5 · la reacción sigue a la roca con retraso, nunca la tapa, se va sola y se quita con el chat, reducir movimiento o un GIF');
ok(/querySelectorAll\("\.gv\.on,\.gifb\.on"\)/.test(fuente('gestoGif') || '') && /\.san-ov-ui"\), E\.cap\]/.test(fuente('gestoEvitar') || ''), '5 · conoce el GIF (ventana y broma) y los subtítulos que no debe tapar');
ok(/V\.onda = null; gestoFin\(\); \}/.test(NAV) && /if \(!AL\.on\) \{ if \(GE\.k \|\| GE\.val \|\| GE\.reac\) gestoFin\(\); return; \}/.test(paso), '5 · al terminar la conversación, ningún gesto ni reacción se queda');
const bloque = NAV.slice(NAV.indexOf('── LOS GESTOS DE LA ROCA, el cableado'), NAV.indexOf('function almaLoop('));
ok(bloque.length > 1000 && !/AudioContext|new Audio\(|\.play\(\)|oscillator|speechSynthesis|vibrate/i.test(bloque), '5 · los gestos no suenan ni vibran');
ok(!/fetch\(|google\.script|XMLHttpRequest/.test((fuente('rocaGesto') || 'fetch(') + bloque), '5 · el gesto se lee en el teléfono, sin IA ni red');
ok(/rocaGesto: function \(k\) \{ return gestoPon\(k\); \}/.test(NAV), '5 · SANav.rocaGesto(k) para probar un gesto con las mismas reglas');
process.exit(fallo);
