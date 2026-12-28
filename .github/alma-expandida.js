/* ALMA EXPANDIDA (Juan, 28-dic-2026; Decisión 227 (docs/decisiones/227-alma-expandida.md)): la roca llena la pantalla y quedan solo sus ojos. Corre las reglas de
   js/alma-expandida.js y el gesto de dos dedos de js/sa-nav.js, sin navegador:
   1. Abrir dos dedos: antes de la raya vuelve, pasada la raya se expande; arrepentirse sin soltar vuelve; no tiembla en la raya.
   2. Un tirón corto y rápido abre; un roce rápido, no. Empezar con los dedos juntos o separados cuesta casi lo mismo.
   3. Llena: juntar poquito se queda, juntar de verdad vuelve. Agarrarla a media animación no la hace saltar.
   4. La piedra llena tapa las esquinas y los ojos caben, en iPhone, acostado, iPad y 320 px, también con el Cuadrito.
   5. Sola: solo con el interruptor, el Modo calle y a pie o en bici; nunca en carro ni si ya la cerraste.
   6. El Cuadrito: un dato a la vez, el giro gana, y en la calle un mensaje no enseña su texto.
   7. DOS DEDOS NUNCA CUELGAN: corre dosDedos de sa-nav con un doble; al bajar el segundo dedo se suelta el toque del primero.
   8. EN LA LLAMADA SE QUEDA LLENA (Juan, 28-dic-2026): solo la sacan la persona, que pida ver más o el fin de la llamada; todo
      cierre pasa por R.sale, un corte espera el margen y «muéstrame más» se entiende.
   La parte con navegador es .github/alma-expandida-navegador.js.   node .github/alma-expandida.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RA = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=js/alma-expandida.js::' + m); fallo = 1; } };
const T = JSON.parse(fs.readFileSync(path.join(RA, 'ds/tokens/roca.json'), 'utf8')).expandida;
const caja = {}; vm.runInNewContext(fs.readFileSync(path.join(RA, 'js/alma-expandida.js'), 'utf8'), caja);
const R = caja.AlmaExpandida.reglas, NAV = fs.readFileSync(path.join(RA, 'js/sa-nav.js'), 'utf8');
const L = Math.log(T.lleno * Math.hypot(390, 844) / 257);
/* Un gesto: de s0 a s1 en ms, y de vuelta a s2 si hay. pausa: los dedos quietos antes de soltar. */
function gesto(s0, s1, ms, o) {
  o = o || {}; const g = R.empieza(T, s0, o.ve || 1, L); let t = 0, golpes = 0, qs = [g.q];
  const tramo = (a, b, m) => { const n = Math.max(2, Math.round(m / 16)); for (let i = 1; i <= n; i++) { t += m / n / 1000; R.mueve(T, g, a + (b - a) * i / n, t); if (g.golpe) golpes++; qs.push(g.q); } };
  tramo(s0, s1, ms); if (o.vuelve != null) tramo(s1, o.vuelve, 250); if (o.pausa) tramo(o.vuelve != null ? o.vuelve : s1, o.vuelve != null ? o.vuelve : s1, o.pausa);
  return { llena: R.suelta(T, g), golpes, g, qs };
}
let r = gesto(100, 160, 400, { pausa: 150 }); ok(!r.llena && r.golpes === 0, '1 · 100 → 160 px y soltar: vuelve, sin golpecito');
r = gesto(100, 200, 400, { pausa: 150 }); ok(r.llena && r.golpes === 1, '1 · 100 → 200 px: se expande, con un golpecito');
r = gesto(100, 205, 400, { vuelve: 130, pausa: 100 }); ok(!r.llena && r.golpes === 2, '1 · pasar la raya y arrepentirse sin soltar: vuelve');
{ const g = R.empieza(T, 100, 1, L); let n = 0, t = 0; const raya = (1 + T.umbral) * (100 + T.cojin_px) - T.cojin_px; for (let i = 0; i < 60; i++) { t += .016; R.mueve(T, g, raya + (i % 2 ? 3 : -3), t); if (g.golpe) n++; } ok(n === 1, '1 · temblar 3 px en la raya da un solo golpecito (' + n + ')'); }
ok(gesto(100, 165, 110).llena, '2 · un tirón rápido de 65 px abre'); ok(!gesto(100, 118, 30).llena, '2 · un roce rápido de 18 px no abre');
{ const cuesta = (s0) => { for (let s = s0; s < 900; s++) { const g = R.empieza(T, s0, 1, L); R.mueve(T, g, s, 1); if (g.arm) return s - s0; } }; const a = cuesta(60), b = cuesta(160); ok(a >= 60 && b <= 130, '2 · con los dedos juntos cuesta ' + a + ' px y separados ' + b + ' px'); }
ok(gesto(280, 235, 300, { ve: Math.exp(L), pausa: 120 }).llena, '3 · llena, juntar poquito: se queda'); ok(!gesto(280, 100, 300, { ve: Math.exp(L) }).llena, '3 · llena, juntar: vuelve');
[1, 1.1, 1.25, 1.6, 2.4, 3.5].forEach((ve) => { const g = R.empieza(T, 140, ve, L); R.mueve(T, g, 140, .016); ok(Math.abs(g.q - Math.log(ve) / L) < .03, '3 · agarrada a ' + ve + ' veces su tamaño: no salta (' + (g.q - Math.log(ve) / L).toFixed(3) + ')'); });
{ const s = gesto(100, 178, 300).qs; let m = 0; for (let i = 1; i < s.length; i++) m = Math.max(m, s[i] - s[i - 1]); ok(m < .03, '3 · antes de la raya sigue a los dedos sin brincos'); }
[[390, 844], [844, 390], [820, 1180], [1180, 820], [320, 568], [568, 320], [375, 667], [1440, 900]].forEach(([W, H]) => [0, 1].forEach((con) => {
  const dc = Math.min(W * .66, H * .4, 270), b = { d: dc, x: W / 2, y: H * .42 }, O = { r: .0886, y: -.3094 }, p = R.pose(T, b, W, H, 1, con, O);
  const lejos = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot(x - p.x, y - p.y))), sep = .2701 / .0886 * p.od / 2;
  ok(p.d / 2 >= lejos && sep + p.od / 2 < W / 2 - 8 && p.oy - p.od / 2 > 20 && Math.abs(p.ojos * O.r * p.d - p.od) < .5, `4 · ${W} × ${H}${con ? ' con Cuadrito' : ''}: tapa las esquinas y los ojos (${Math.round(p.od)} px) caben`);
  const q0 = R.pose(T, b, W, H, 0, 0, O); if (!con) ok(Math.abs(q0.d - dc) < .01 && Math.abs(q0.x - b.x) < .01 && Math.abs(q0.y - b.y) < .01 && Math.abs(q0.ojos - 1) < 1e-6 && Math.abs(q0.sube) < 1e-6, `4 · ${W} × ${H}: en 0 es exactamente la roca de siempre`);
}));
const si = { ajuste: true, calle: true, visible: true, puede: true, contexto: 'caminando' }, con = (x) => R.sola(Object.assign({}, si, x));
ok(con({}) && con({ contexto: 'bici' }), '5 · con el interruptor y el Modo calle, a pie o en bici: se abre sola');
ok(![{ ajuste: false }, { calle: false }, { visible: false }, { cerrada: true }, { puede: false }].concat(['ruta', 'casa', 'parado', 'creando', 'sin', undefined].map((c) => ({ contexto: c }))).some(con) && !R.sola(null), '5 · apagada, sin Modo calle, en carro, parado, en casa o ya cerrada: no');
ok(R.sigueSola(Object.assign({}, si, { contexto: 'parado' })) && !R.sigueSola(Object.assign({}, si, { contexto: 'ruta' })) && !R.sigueSola(Object.assign({}, si, { calle: false })), '5 · en un semáforo sigue; al subir a un carro o apagar el Modo calle, se cierra');
{ const m = { clase: 'mensaje', grande: 'Ya estoy en la plaza', chico: 'Ana' }, c = R.cuadro(m, true), n = R.cuadro(m, false);
  ok(c.grande === 'Te escribió Ana' && !JSON.stringify(c).includes('plaza') && n.grande === 'Ya estoy en la plaza', '6 · en la calle el mensaje solo dice de quién es');
  ok(R.cuadro({ clase: 'giro' }) === null && R.cuadro(null) === null && R.cuadro({ clase: 'raro', grande: 'x' }).clase === 'dato' && R.cuadro({ grande: 'a'.repeat(300) }).grande.length <= 64, '6 · vacío no sale, y lo largo se corta');
  ok(R.peso({ clase: 'giro' }) > R.peso({ clase: 'traduccion' }) && R.peso({ clase: 'traduccion' }) > R.peso({ clase: 'mensaje' }), '6 · el giro le gana a la traducción y esta al mensaje');
  ok(R.dura(T, { grande: '100 m', chico: '' }) === T.cuadrito.min_ms && R.dura(T, { grande: 'uno '.repeat(60), chico: '' }) === T.cuadrito.max_ms, '6 · dura entre ' + T.cuadrito.min_ms + ' y ' + T.cuadrito.max_ms + ' ms'); }
/* 7 · dosDedos, la de sa-nav, con dobles */
{ const i = NAV.indexOf('function dosDedos('); let j = NAV.indexOf('{', i), n = 0, k = j; for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  const arma = (o) => new Function('o', `var w = { AlmaExpandida: o.X }, EXP = { fn: null, g: false, pts: {} }, sDown = null, sLp = 1, sLan = null, sEsf = o.esf || null, stoneDrag = !!o.arrastra, AL = { chat: false }, E = { ov: { classList: { remove() {} } }, ph: { classList: { remove() {} } } }, R0 = { to() {} }, aSq = R0, aDX = R0, aDY = R0, clearTimeout = function () { o.soltoMantener = 1; }, console = { error() {} };
    function expPuede() { return true; } ${NAV.slice(i, k + 1)}
    return { ev: dosDedos, baja: function () { sDown = [1, 1]; }, down: function () { return sDown; } };`)(o);
  const e = (id, x, t) => ({ pointerId: id, clientX: x, clientY: 0, type: t || 'pointermove' });
  const prueba = (X) => { const o = { X, esf: { soltar() { o.esfera = 1; } } }, D = arma(o); const uno = D.ev('baja', e(1, 0)); D.baja(); const dos = D.ev('baja', e(2, 40)); const limpio = D.down() === null; D.ev('mueve', e(2, 50)); const s1 = D.ev('sube', e(2, 50, 'pointerup')), s2 = D.ev('sube', e(1, 0, 'pointerup')); const luego = D.ev('baja', e(3, 0)); return { uno, dos, limpio, s1, s2, luego, o }; };
  const v = []; const c = prueba({ dedos: (q) => v.push(q) }), s = prueba(null);
  ok(!c.uno && c.dos && c.limpio && c.s1 && c.s2 && !c.luego && c.o.soltoMantener && c.o.esfera, '7 · un zoom corto no es un toque: ningún dedo cuelga, y después un toque vuelve a ser un toque');
  ok(v.join(' ') === 'empieza mueve suelta', '7 · el gesto llega completo a Alma expandida (' + v.join(' ') + ')');
  ok(s.dos && s.limpio && s.s1 && s.s2, '7 · sin js/alma-expandida.js, dos dedos tampoco cuelgan');
  const a = arma({ X: null, arrastra: true }); a.ev('baja', e(1, 0)); ok(!a.ev('baja', e(2, 9)), '7 · mientras la arrastras, un segundo dedo no hace nada'); }
/* 8 · en la llamada se queda llena */
{ const S = (que, s) => R.sale(que, Object.assign({ llamada: true, sola: false }, s)), X = fs.readFileSync(path.join(RA, 'js/alma-expandida.js'), 'utf8');
  ok(S('persona') && S('ver'), '8 · la persona (Volver, dos dedos, Escape) y pedir ver más la sacan');
  ok(!['fin', 'calle', 'tarjeta', 'mensaje', 'aviso', 'corte', 'giro', 'segundo plano', undefined, true, false].some((q) => S(q)), '8 · con la llamada viva, nada más la saca');
  ok(S('fin', { llamada: false }) && !S('fin', { llamada: false, sola: true }) && S('calle', { llamada: false }), '8 · sin llamada: el fin la cierra, y la del Modo calle sigue sus reglas');
  const usos = [...X.matchAll(/[^.\w]cerrar\(([^)]*)\)/g)].map((m) => m[1]).filter((a) => a !== 'que'), pone = X.match(/poner\(false\)/g) || [];
  ok(usos.length >= 6 && usos.every((a) => /^'(persona|ver|fin|calle)'$/.test(a)) && pone.length === 1 && /function cerrar\(que\) \{\s*if \(!S\.on \|\| !S\.quiere \|\| !R\.sale\(que,/.test(X), '8 · todo cierre dice su motivo y pasa por R.sale (' + usos.join(' ') + ')');
  ok(/llamadaCierra\(\);\n    if \(remote && w\.AlmaExpandida\) AlmaExpandida\.colgo\(true\);/.test(NAV) && R.margen_ms >= 2000 && R.margen_ms <= 5000, '8 · un corte espera ' + R.margen_ms + ' ms por si la llamada vuelve');
  const mal = [['ya', ['Muéstrame más información', 'enséñamelo', 'ver más', 'dame más detalles', 'Ponlo en la pantalla', '¿Puedo verla?', 'muéstrame la tarjeta']], ['va', ['Enséñame las fotos del apartamento', 'Alma, muéstrame las llegadas de hoy', 'quiero ver los correos', 'No, muéstrame otra']], ['', ['A ver, dime cómo va el día', 'quiero ver si llueve', 'quiero ver a mi mamá', 'no me muestres nada', 'no quiero ver eso', 'la muestra de voz', 'hola', '']]].flatMap(([q, l]) => l.filter((t) => R.pideVer(t) !== q).map((t) => t + ' → ' + (R.pideVer(t) || 'no')));
  ok(!mal.length, '8 · entiende cuándo pide ver más ' + mal.join(' · ')); }
process.exit(fallo);
