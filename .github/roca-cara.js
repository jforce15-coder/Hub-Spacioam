/* La cara de la roca (Juan, 4-dic-2026): al abrir el inicio el logo ΛLMΛ se vuelve una cara despacio (las Λ ojos, la L
   nariz, la M desaparece), saluda, se queda unos minutos y se va: la roca queda lisa. Revisa, sin navegador:
   1. Los tiempos: se forma en el primer minuto (Juan, 4-dic-2026: «que pase en el primer minuto de iniciar sesión») y
      15 minutos de cara sin tocar (Juan, 7-dic-2026: «Los ojos se apagan después de 15 min sin tocar»; antes 7).
   2. Empieza como el logo (todo en su lugar) y termina lisa (nada se ve), sin números raros en el camino.
   3. La M se va antes de que la cara esté lista; ojos y nariz llegan a su lugar.
   4. Con reducir movimiento: sin saludo de la roca, sin parpadeo y sin mirar de lado.
   6. Las expresiones (Juan, 4-dic-2026): cada una con ojos, color de adentro y de afuera y marcas que existen; las
      marcas y el color siguen aunque la cara ya se haya ido.
   7. La M sale de escena (no se desvanece): el sobre que vuela a Pendientes casi siempre, o un accesorio que se dibuja.
   8. Varios saludos: cada uno mueve la roca y los ojos nunca se aplastan del todo (antes «desaparecían»).
   9. Alma imita a su personaje: cada invitado tiene sus expresiones y su saludo.
   13. Una vez al día (Juan, 4-dic-2026): el logo solo en la primera apertura del día; las demás empiezan con los ojos
       redondos, sin logo, sin nariz y sin la M (rocaCaraHoy, op.formada).
   14. El glitch de las posiciones (Juan, 4-dic-2026: «una M atrás», «una especie de uniceja», «la nariz toda mal
       puesta»): ningún accesorio ni la M quedan entre los ojos; nunca dos M a la vez; la nariz va con los ojos, no se sale
       de la cara y termina en su lugar; nunca dos dibujos del logo (el completo y el monograma) en la cara.
   15. Sin sol al iniciar (Juan, 5-dic-2026): las demás aperturas empiezan sin ojos y sin saludo, dos parpadeos y los
       ojos; el saludo y la escena juguetona nunca pintan la roca (decisión 009).
   5. Todo conectado: el logo completo tiene sus 4 letras, el inicio la pide (cara: true) y la roca la pinta en cada cuadro.
   node .github/roca-cara.js [raíz]
   Decisión 009 (docs/decisiones/009-inicio-sin-sol.md) */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m, f) => { if (c) console.log('✓ ' + m); else { console.log('::error file=' + (f || 'js/sa-nav.js') + '::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const NAV = leer('js/sa-nav.js'), INI = leer('alma/inicio.html');
function fuente(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return NAV.slice(i, k + 1);
}
const RT = JSON.parse(leer('ds/tokens/roca.json')), T = RT.cara;
ok(T && T.letras && T.letras.join() === 'a1,l,m,a2', '0 · roca.json → cara: las letras del logo en orden (Λ L M Λ)', 'ds/tokens/roca.json');
if (!T) process.exit(1);
ok(RT.logo.completo.d.split(/(?=M)/).length === T.letras.length, '0 · el logo completo tiene un trazo por letra', 'ds/tokens/roca.json');
const forma = T.espera_s + T.forma_s, queda = T.queda_s;
ok(forma >= 20 && forma <= 60, '1 · la cara se forma en el primer minuto (' + forma + ' s)', 'ds/tokens/roca.json');
ok(queda === 900, '1 · los ojos se apagan a los 15 minutos sin tocar (' + queda + ' s)', 'ds/tokens/roca.json');
const src = fuente('rocaCaraPose'); ok(!!src, '2 · rocaCaraPose existe una sola vez');
if (!src) process.exit(1);
const pose = new Function(src + ';' + (fuente('rocaExCurva') || '') + '; return rocaCaraPose;')();
const fin = (forma + T.queda_s + T.se_va_s) * 1000;
const p0 = pose(0, T), pf = pose(fin + 1000, T);
const quieta = (e) => Math.abs(e.dx) < 1e-9 && Math.abs(e.dy) < 1e-9 && Math.abs(e.sx - 1) < 1e-9 && Math.abs(e.sy - 1) < 1e-9 && e.o === 1;
ok(p0.fase === 'logo' && T.letras.every((k) => quieta(p0.letras[k])), '2 · al abrir: el logo tal cual');
ok(pf.fase === 'lisa' && T.letras.every((k) => pf.letras[k].o === 0), '2 · al final: la roca lisa, sin letras');
let raros = 0, fases = new Set();
for (let ms = 0; ms <= fin + 2000; ms += 250) { const p = pose(ms, T); fases.add(p.fase); T.letras.forEach((k) => { const e = p.letras[k]; if (![e.dx, e.dy, e.sx, e.sy, e.rot, e.o].every(Number.isFinite) || e.o < 0 || e.o > 1) raros++; }); if (![p.roca.dy, p.roca.rot].every(Number.isFinite)) raros++; }
ok(!raros && ['logo', 'forma', 'saludo', 'cara', 'se_va', 'lisa'].every((f) => fases.has(f)), '2 · pasa por logo, forma, saludo, cara, se va y lisa, sin números raros');
const pl = pose(forma * 1000 - 1, T);
ok(pl.letras.m.o < .01, '3 · la M ya se fue cuando la cara está lista');
ok(Math.abs(pl.letras.a1.dx - T.ojos.a1.dx) < 1 && Math.abs(pl.letras.l.dy - T.nariz.dy) < 1, '3 · ojos y nariz llegan a su lugar');
const saluda = (op) => { let m = 0; for (let f = .05; f < 1; f += .05) { const q = pose((forma + T.saludo_s * f) * 1000, T, false, op).roca; m = Math.max(m, Math.abs(q.dy), Math.abs(q.rot), Math.abs(q.sy - 1) * 100); } return m; };
ok(saluda({}) > 1, '3 · al llegar, la roca entera saluda');
let mov = 0; for (let ms = forma * 1000; ms <= fin; ms += 100) { const p = pose(ms, T, true); if (p.roca.dy || p.roca.rot || Math.abs(p.letras.l.rot - (T.nariz.rot || 0)) > 1e-6) mov++; /* la nariz queda en su giro de reposo */ }
ok(mov === 0, '4 · con reducir movimiento: sin saludo, sin parpadeo y sin mirar de lado');
/* 6 · expresiones */
const X = T.expresiones || {}, MK = T.marcas || {}, exs = Object.keys(X).filter((k) => k !== '_');
const helper = (n) => { const f = fuente(n); return f ? new Function(f + '; return ' + n + ';')() : null; };
const marcas = helper('rocaMarcas'), halo = helper('rocaHaloEx'), curva = helper('rocaExCurva');
ok(exs.length >= 12 && exs.every((k) => { const e = X[k]; return e.ojos && e.ojos.a1.length === 5 && e.ojos.a2.length === 5 && e.color.length === 3 && /^#[0-9A-F]{6}$/i.test(e.luz) && e.marcas.every((m) => MK[m]); }), '6 · ' + exs.length + ' expresiones, cada una con ojos, color, luz y marcas que existen', 'ds/tokens/roca.json');
ok(['enojo', 'llanto', 'verguenza', 'alegre', 'sueno', 'asombro', 'piensa'].every((k) => X[k]), '6 · están las del libro: enojo, llanto, vergüenza, alegría, sueño, asombro, pensando', 'ds/tokens/roca.json');
ok(X.enojo && /^#[CDEF]/i.test(X.enojo.color[1]) && parseInt(X.enojo.luz.slice(1, 3), 16) > 200 && parseInt(X.enojo.luz.slice(3, 5), 16) < 140, '6 · con enojo se pone roja (adentro y afuera)', 'ds/tokens/roca.json');
ok(!!marcas && !!halo && !!curva, '6 · rocaMarcas, rocaHaloEx y rocaExCurva existen una sola vez');
if (marcas && curva && halo) {
  const finE = (forma + T.queda_s + T.se_va_s + 30) * 1000, pl2 = pose(finE, T, false, { ex: { nombre: 'enojo', t: 2000, dura: Infinity } });
  ok(pl2.fase === 'lisa' && pl2.ex && pl2.ex.k > .9 && marcas(X.enojo.marcas, 2000, pl2.ex.k, T).length > 0, '6 · sin ojos (lisa) la expresión sigue: color y marcas');
  let malas = 0; exs.forEach((k) => { for (let t = 0; t < 8000; t += 97) marcas(X[k].marcas, t, 1, T).forEach((m) => { if (![m.x, m.y, m.sc, m.rot, m.o].every(Number.isFinite) || m.o < 0 || m.o > 1 || Math.hypot(m.x, m.y) > 80) malas++; }); });
  ok(!malas, '6 · las marcas se quedan cerca de la roca y sin números raros');
  ok(curva(0, 6500, T.ritmo) === 0 && curva(3000, 6500, T.ritmo) > .99 && curva(6500, 6500, T.ritmo) < .01, '6 · la expresión entra, se queda y sale');
  const h0 = halo(RT.halo.estados.alma, X.enojo.color, 0), h1 = halo(RT.halo.estados.alma, X.enojo.color, 1);
  ok(h0.every((s, i) => s[0].toLowerCase() === RT.halo.estados.alma[i][0].toLowerCase()) && h1.length === RT.halo.estados.alma.length, '6 · el halo vuelve exacto a su color sin expresión');
  let quieto = 0; for (let ms = forma * 1000; ms <= forma * 1000 + 60000; ms += 100) { const q = pose(ms, T, true, { ex: { nombre: 'enojo', t: ms % 6000, dura: Infinity } }); if (q.roca.dy || q.roca.rot) quieto++; }
  ok(!quieto, '6 · con reducir movimiento la expresión no mueve la roca');
}
/* 7 · la M */
const S = T.m.salidas || {};
ok(S.sobre && Object.keys(S).every((k) => k === 'sobre' || T.m.accesorios[k]) && S.sobre >= Object.keys(S).filter((k) => k !== 'sobre').reduce((a, k) => Math.max(a, S[k]), 0), '7 · la M sale casi siempre como sobre; las otras salidas son accesorios con su trazo', 'ds/tokens/roca.json');
Object.keys(S).forEach((k) => {
  let o = 1, vio = false, vuela = 0;
  for (let ms = 0; ms <= forma * 1000; ms += 200) { const q = pose(ms, T, false, { m: k }); if (q.letras.m.o < .99 && q.letras.m.o > .01 && !q.m.acc && k === 'sobre') o = 0; if (k === 'sobre' && q.m.lineas > .99) vio = true; if (q.m.vuela >= 1) vuela = 1; if (k !== 'sobre' && q.m.dibuja > .99) vio = true; }
  ok(vio && (k !== 'sobre' || (vuela && o)), '7 · la M → ' + k + (k === 'sobre' ? ': se dibujan las 2 líneas y vuela (no se desvanece)' : ': el accesorio se dibuja'));
});
ok(/san-recibe/.test(NAV) && /querySelector\(SB\.a\)/.test(NAV) && T.m.sobre.a, '7 · el sobre llega al botón de Pendientes y el botón lo recibe');
/* 7 bis · accesorios de temporada (Juan, 4-dic-2026): casi siempre sin accesorio; unos días al mes, del juego de cada persona. */
const TP = T.m.temporada, salida = new Function((fuente('rocaElige') || '') + ';' + (fuente('rocaDiasAccesorio') || '') + ';' + (fuente('rocaCaraSalida') || '') + '; return rocaCaraSalida;')();
ok(TP && TP.dias_al_mes >= 1 && TP.dias_al_mes <= 8 && ['alma', 'maricarmen', 'claudio'].every((p) => TP.juegos[TP.personas[p]] && TP.juegos[TP.personas[p]].every((k) => S[k] && k !== 'sobre')), '7 bis · roca.json → cara.m.temporada: de 1 a 8 días de accesorio al mes y un juego por persona con accesorios que existen', 'ds/tokens/roca.json');
if (TP) {
  let malos = 0, conAcc = 0, cruzados = 0;
  for (let mes = 0; mes < 24; mes++) {
    const ult = new Date(2026, mes + 1, 0).getDate(); let dias = 0;
    for (let d = 1; d <= ult; d++) {
      let acc = false;
      for (let az = 0; az < 1; az += .05) ['alma', 'maricarmen', 'claudio'].forEach((p) => { const k = salida(az, T, new Date(2026, mes, d), p); if (k !== 'sobre') { acc = true; if (TP.juegos[TP.personas[p]].indexOf(k) < 0) cruzados++; } });
      if (acc) dias++;
    }
    if (dias < 1 || dias > TP.dias_al_mes) malos++; conAcc += dias;
  }
  ok(!malos && conAcc > 0, '7 bis · cada mes la M sale como accesorio solo en sus días (' + (conAcc / 24).toFixed(1) + ' al mes de ' + TP.dias_al_mes + '); los demás días, sobre');
  ok(!cruzados && TP.personas.alma === 'chica' && TP.personas.maricarmen === 'chica' && TP.personas.claudio === 'chico', '7 bis · Alma y Maricarmen son chicas, Claudio es chico, y nunca sale un accesorio de otro juego', 'ds/tokens/roca.json');
  ok(/rocaCaraSalida\(Math\.random\(\), CT, new Date\(\), "alma"\)/.test(NAV), '7 bis · el inicio elige la salida con la fecha de hoy y la persona (Alma)');
}
/* 8 · saludos */
const SLs = T.saludos.lista;
ok(SLs.length >= 4 && SLs.every((k) => T.saludos[k] && X[T.saludos[k].ex]), '8 · ' + SLs.length + ' saludos, cada uno con su expresión', 'ds/tokens/roca.json');
SLs.forEach((k) => {
  let min = 9; for (let f = 0; f <= 1; f += .02) { const q = pose((forma + T.saludo_s * f) * 1000, T, false, { saludo: k }); ['a1', 'a2'].forEach((e) => { const ro = q.ojos && q.ojos[e]; min = Math.min(min, ro && ro.o > .5 ? ro.h / T.robot.h : Math.abs(q.letras[e].sy)); }); }   // el ojo que se ve: la Λ o, ya abierto, el redondo
  ok(saluda({ saludo: k }) > 1 && (min > .12 || T.saludos[k].ex === 'guino' || T.saludos[k].ex === 'cerrados'), '8 · saludo ' + k + ': la roca se mueve y los ojos se ven todo el saludo (alto mínimo ' + min.toFixed(2) + ')');
});
/* 12 · Juan, 4-dic-2026: la nariz se desvanece después de llegar; de las Λ a los ojos redondos con dos parpadeos; al volver Alma, los ojos abren con dos parpadeos; al irse, se cierran y se apagan. */
if (T.robot && T.robot.abre_ms) {
  const RB2 = T.robot, t2 = (T.espera_s + T.forma_s) * 1000, t4 = t2 + T.queda_s * 1000, t5 = t4 + T.se_va_s * 1000;
  const qn = pose(t2 + T.saludo_s * 1000 + (T.nariz_se_va_s + 1) * 1000, T, false, { m: 'sombrero' }), nariz = Math.max(qn.letras.l.o, qn.m.dibuja);   // con la nariz se va el accesorio de la M
  const cierres = (f) => { let n = 0, abierto = true; for (let i = 0; i <= 400; i++) { const q = f(i / 400); const a = q && q.ojos ? q.ojos.a1.h / RB2.h : 0; if (abierto && a < .2) { n++; abierto = false; } else if (!abierto && a > .8) abierto = true; } return n; };
  const alPasar = cierres((u) => pose(t2 - RB2.ms + u * RB2.ms, T, false, {}));
  const alVolver = cierres((u) => pose(t2 + T.saludo_s * 1000 + 60000, T, false, { abre: u * RB2.abre_ms }));
  const fin = pose(t5 - 10, T, false, {}).ojos, lisa = pose(t5 + 10, T, false, {}).ojos;
  ok(nariz < .01 && alPasar === 2 && alVolver === 2 && fin && fin.a1.o < .05 && (!lisa || lisa.a1.o === 0), '12 · la nariz y el accesorio de la M se van; dos parpadeos al pasar a ojos redondos (' + alPasar + ') y al volver (' + alVolver + '); al irse se cierran y se apagan', 'ds/tokens/roca.json');
}
/* 11 · modo vivo (Juan, 4-dic-2026): cada letra llega a su lugar a saltitos y queda justo en su lugar; sin saltos si el teléfono pide menos movimiento. */
if (T.vivo) {
  let inc = 0, incRm = 0, sube = 0;
  for (let s = T.espera_s; s < T.espera_s + T.forma_s; s += .05) { const q = pose(s * 1000, T, false, {}), r = pose(s * 1000, T, true, {}); inc = Math.max(inc, Math.abs(q.letras.a1.rot), Math.abs(q.letras.l.rot)); incRm = Math.max(incRm, Math.abs(r.letras.a1.rot)); }
  const fin = pose((T.espera_s + T.forma_s) * 1000 - (T.robot ? T.robot.ms : 0) - 5, T, false, {});
  const llega = ['a1', 'a2'].every((k) => Math.abs(fin.letras[k].dx - T.ojos[k].dx) < .5 && Math.abs(fin.letras[k].dy - T.ojos[k].dy) < .5) && Math.abs(fin.letras.l.dx - T.nariz.dx) < .5;
  ok(inc > 4 && incRm === 0 && llega, '11 · modo vivo: las letras saltan hacia su lugar (inclinación ' + inc.toFixed(1) + '°), llegan justo a su lugar y no saltan con menos movimiento', 'ds/tokens/roca.json');
}
/* 10 · ojos de robot */
const RB = T.robot, ojo = helper('rocaOjoPath');
ok(RB && RB.w === RB.h && RB.r * 2 >= RB.w, '10 · ojos redondos (Juan, 4-dic-2026: «más circulares»): en reposo cada ojo es un círculo (w = h, r = la mitad)', 'ds/tokens/roca.json');
ok(RB && ojo && exs.every((k) => !X[k].robot || Object.keys(X[k].robot).every((q) => q in RB.neutro)), '10 · ojos de robot: tokens, rocaOjoPath y lo de cada expresión es de los ojos', 'ds/tokens/roca.json');
if (RB && ojo) {
  const antes = pose((forma) * 1000 - RB.ms - 50, T), despues = pose((forma + T.saludo_s + 5) * 1000, T);
  ok(!antes.ojos && antes.letras.a1.o === 1, '10 · antes de la transición: las Λ como ojos');
  ok(despues.ojos && despues.ojos.a1.o > .99 && despues.letras.a1.o < .01 && despues.letras.a2.o < .01, '10 · después: ojos de robot y las Λ ya no se ven');
  /* Juan, 4-dic-2026: los ojos van donde los de la carita feliz clásica: arriba del centro (≈ 0,3 del radio) y separados ≈ 0,27 del radio a cada lado. */
  const VB = RT.logo.completo.viewBox, Rr = VB[2] / RT.logo.completo.ancho / 2, cxR = VB[0] + VB[2] / 2, cyR = VB[1] + VB[3] / 2;
  const fx = (o) => (o.cx - cxR) / Rr, fy = (o) => (o.cy - cyR) / Rr, d1 = despues.ojos.a1, d2 = despues.ojos.a2;
  const sep = (fx(d2) - fx(d1)) / 2, med = (fx(d1) + fx(d2)) / 2;
  ok(sep > .22 && sep < .32 && Math.abs(med) < .06 && fy(d1) > -.38 && fy(d1) < -.24 && Math.abs(fy(d1) - fy(d2)) < .02, '10 · los ojos van donde los de la carita feliz (separación ' + sep.toFixed(2) + ', altura ' + fy(d1).toFixed(2) + ' del radio)', 'ds/tokens/roca.json');
  let mal = 0, salto = 0, prev = null;
  for (let ms = forma * 1000 - RB.ms; ms <= forma * 1000 + 200; ms += 20) { const q = pose(ms, T); if (!q.ojos) continue; const d = ojo(q.ojos.a1, RB.pasos); if (!/^M[-\d. L]+Z$/.test(d) || /NaN/.test(d)) mal++; const vis = q.ojos.a1.o + q.letras.a1.o; if (vis < .5) salto++; prev = q; }
  ok(!mal && !salto, '10 · la transición Λ → ojo nunca deja el ojo sin verse y su trazo es válido');
  SLs.forEach((k) => { let min = 9; for (let f = 0; f <= 1; f += .02) { const q = pose((forma + T.saludo_s * f) * 1000, T, false, { saludo: k }); if (q.ojos) min = Math.min(min, q.ojos.a1.h * q.ojos.a1.o / RB.h); } ok(min > .2, '10 · saludo ' + k + ' con ojos de robot: se ven todo el saludo (' + min.toFixed(2) + ')'); });
  exs.forEach((k) => { const q = pose((forma + T.saludo_s + 20) * 1000, T, false, { ex: { nombre: k, t: 3000, dura: Infinity } }); const d = ojo(q.ojos.a1, RB.pasos) + ojo(q.ojos.a2, RB.pasos); if (/NaN/.test(d)) mal++; });
  ok(!mal, '10 · cada expresión da ojos de robot válidos');
}
/* 13 · una vez al día */
const hoyF = helper('rocaCaraHoy');
ok(!!hoyF, '13 · rocaCaraHoy existe una sola vez');
if (hoyF) {
  const d1 = new Date(2026, 11, 4, 0, 5), d2 = new Date(2026, 11, 4, 23, 55), d3 = new Date(2026, 11, 5, 0, 1), m1 = hoyF(d1, null).marca;
  ok(hoyF(d1, null).primera && hoyF(d1, undefined).primera && m1 === '2026-12-04' && !hoyF(d2, m1).primera && hoyF(d3, m1).primera && hoyF(new Date(2027, 0, 4), m1).primera, '13 · la primera apertura del día ve el logo; las demás del mismo día no; al día siguiente, otra vez (fecha local)');
  const t2f = forma * 1000; let letras = 0, sinOjos = 0;
  ['sobre'].concat(Object.keys(T.m.accesorios)).forEach((k) => { for (let ms = t2f; ms <= t2f + (T.saludo_s + T.nariz_se_va_s + 2) * 1000; ms += 100) { const q = pose(ms, T, false, { m: k, formada: true, abre: ms - t2f }); if (q.letras.a1.o + q.letras.a2.o + q.letras.l.o + q.letras.m.o > 0 || q.m.dibuja > 0 || q.m.lineas > 0 || q.m.vuela > 0) letras++; if (ms - t2f > T.robot.abre_ms && !(q.ojos && q.ojos.a1.o > .99)) sinOjos++; } });
  ok(!letras && !sinOjos, '13 · las demás aperturas: los ojos redondos, sin logo, sin nariz y sin la M');
  ok(/rocaCaraHoy\(new Date\(\), g\)/.test(NAV) && /sa_alma_cara_dia/.test(NAV) && /formada: CA\.formada/.test(NAV), '13 · el inicio decide con la fecha de hoy y lo guardado (sa_alma_cara_dia) y pinta la cara ya formada');
}
/* 15 · Sin sol al iniciar (Juan, 5-dic-2026: «nunca iniciemos con Alma haciendo un sol… siempre va a iniciar sin ojos;
   dos blinks y mostrar los ojos»; decisión 009): las aperturas con la cara formada empiezan en la cara (sin saludo), la
   roca lisa, los ojos abren con dos parpadeos y se quedan; el saludo y la escena juguetona nunca pintan color. */
if (T.robot && T.robot.abre_ms) {
  const t3 = (forma + T.saludo_s) * 1000, AB = T.robot.abre_ms, emp = fuente('caraEmpieza') || '';
  ok(/CA\.base = \(CT\.espera_s \+ CT\.forma_s \+ CT\.saludo_s\) \* 1000; CA\.abreT0 =/.test(emp) && !/ES\.on \? CT\.saludo_s/.test(emp), '15 · caraEmpieza: la apertura con la cara formada empieza después del saludo y con los ojos abriendo (CA.abreT0)');
  const p0f = pose(t3, T, false, { formada: true, abre: 0 });
  let n = 0, abierto = false, vio = false, saluda = 0;
  for (let i = 0; i <= 400; i++) {
    const ms = t3 + i / 400 * AB, q = pose(ms, T, false, { formada: true, abre: ms - t3 }), a = q.ojos ? q.ojos.a1.h * q.ojos.a1.o / T.robot.h : 0;
    if (a > .8) { if (!abierto && vio) n++; abierto = true; vio = true; } else if (a < .2) abierto = false;
    saluda = Math.max(saluda, Math.abs(q.roca.dy), Math.abs(q.roca.sy - 1) * 100);   // brincos o aplastarse (mirar de lado sí puede)
  }
  const fin = pose(t3 + AB + 500, T, false, { formada: true, abre: AB + 500 });
  ok(p0f.fase === 'cara' && (!p0f.ojos || p0f.ojos.a1.o < .05), '15 · empieza sin ojos y sin saludo (fase ' + p0f.fase + ')');
  ok(n === 1 && vio && saluda < 1 && fin.ojos && fin.ojos.a1.o > .99 && fin.ojos.a1.h > .8 * T.robot.h, '15 · dos parpadeos y los ojos se quedan abiertos, sin brincos (' + (n + 1) + ' aperturas de ojo)');
  /* Solo dos (pedido pc1796432650839): el parpadeo de vez en cuando no llega justo después; antes, uno más a los 2,8 s. */
  let extra = 0, ab2 = true;
  for (let a = AB; a <= AB + 5000; a += 10) { const q = pose(t3 + a, T, false, { formada: true, abre: a < AB ? a : null }), h = q.ojos ? q.ojos.a1.h * q.ojos.a1.o / T.robot.h : 0; if (h < .5 && ab2) extra++; ab2 = h >= .5; }
  ok(!extra, '15 · al abrir son solo dos parpadeos: el de vez en cuando llega pasado un ciclo (' + extra + ' de más en 5 s)');
  ok(/o\.dia === "otra"\) \{ CA\.base = ms = t2 \+ CT\.saludo_s \* 1000/.test(NAV), '15 · el banco de prueba ({ dia: "otra" }) empieza igual que la app: pasado el saludo');
  let color = 0;
  SLs.forEach((k) => { for (let f = .05; f < 1; f += .05) { const q = pose((forma + T.saludo_s * f) * 1000, T, false, { saludo: k }); if (q.ex && !q.ex.solo) color++; } });
  ok(!color, '15 · el saludo nunca pinta la roca (sin sol): su expresión es solo de los ojos');
  ok(/CA\.ex = \{ nombre: nombre, t0: now, dura: Infinity, solo: true \}/.test(fuente('esCara') || ''), '15 · la escena juguetona de la apertura: sus expresiones son solo de los ojos (esCara, solo: true)');
}
/* 16 · Dos aperturas que se turnan (Juan, 4-dic-2026, pedido pc1796433492580: «una segunda alternativa… que Alma esté
   con la misma animación de dormido y se despierte, abra los ojos… ir rotando… para que se ponga una o la otra»):
   rocaCaraApertura alterna «parpadea» y «despierta»; dormida, los ojos se ven cerrados con la expresión Sueño y sus Zzz,
   sin color ni brincos (decisión 009); al despertar abren con dos parpadeos y se quedan. */
if (T.aperturas && T.robot && T.robot.abre_ms) {
  const A = T.aperturas, D = A.despierta, src16 = fuente('rocaCaraApertura');
  ok(!!src16 && A.lista.join() === 'parpadea,despierta' && T.expresiones[D.ex] && (T.expresiones[D.ex].marcas || []).includes('zz'), '16 · roca.json → cara.aperturas: parpadea y despierta (con la expresión ' + D.ex + ' y sus Zzz)', 'ds/tokens/roca.json');
  if (src16) {
    const ap = new Function(src16 + '; return rocaCaraApertura;')();
    const seq = [0, 1, 2, 3].map((i) => ap(i, T, false));
    ok(seq.join() === 'parpadea,despierta,parpadea,despierta' && ap(1, T, true) === 'parpadea', '16 · se turnan una y la otra (' + seq.join(' → ') + '); con reducir movimiento, siempre parpadea');
  }
  const t3 = (forma + T.saludo_s) * 1000, AB = T.robot.abre_ms, DM = D.duerme_ms, dura = DM + T.ritmo.sale_ms;
  const op = (t) => ({ formada: true, dormida: t < DM, abre: t - DM, ex: { nombre: D.ex, t: t, dura: dura, solo: true, marcas: true } });
  let dormidos = 0, abiertos = 0, color = 0, brinco = 0, sinMarcas = 0;
  for (let t = 500; t < DM; t += 50) { const q = pose(t3 + t, T, false, op(t)); if (q.ojos && q.ojos.a1.o > .99 && q.ojos.a1.h < .2 * T.robot.h) dormidos++; else abiertos++; if (q.ex && !q.ex.solo) color++; if (!(q.ex && q.ex.marcas && q.ex.nombre === D.ex)) sinMarcas++; brinco = Math.max(brinco, Math.abs(q.roca.dy) > 4 ? 1 : 0); }
  ok(!abiertos && dormidos > 0 && !color && !sinMarcas && !brinco, '16 · dormida: los ojos se ven cerrados, con sus Zzz, sin color ni brincos');
  let n = 0, abierto = false, vio = false;
  for (let i = 0; i <= 400; i++) { const t = DM + i / 400 * AB, q = pose(t3 + t, T, false, op(t)), a = q.ojos ? q.ojos.a1.h * q.ojos.a1.o / T.robot.h : 0; if (a > .8) { if (!abierto && vio) n++; abierto = true; vio = true; } else if (a < .2) abierto = false; }
  const fin = pose(t3 + DM + AB + 800, T, false, { formada: true, abre: null, ex: { nombre: D.ex, t: DM + AB + 800, dura: dura, solo: true, marcas: true } });
  ok(n === 1 && vio && fin.ojos && fin.ojos.a1.o > .99 && fin.ojos.a1.h > .8 * T.robot.h && !(fin.ex && fin.ex.k > .01), '16 · se despierta: dos parpadeos y los ojos se quedan abiertos, ya sin la expresión');
  const emp = fuente('caraEmpieza') || '', cap = fuente('caraApertura') || '';
  ok(/caraApertura\(\)/.test(emp) && /rocaCaraApertura\(i, CT, RM\)/.test(cap) && /sa_alma_apertura_cara/.test(cap) && /solo: true, marcas: true/.test(cap), '16 · el inicio elige la que toca (caraApertura, sa_alma_apertura_cara) y la dormida va sin color');
  ok(/x\.marcas\) \? rocaMarcas/.test(fuente('caraEx') || ''), '16 · caraEx dibuja las Zzz de la dormida aunque no lleve color');
}
/* 14 · el glitch de las posiciones */
{
  const caja = (d) => { const xs = [], ys = []; let x = 0, y = 0; (d.match(/[MLHVQZ][^MLHVQZ]*/g) || []).forEach((c) => { const n = (c.slice(1).match(/-?\d*\.?\d+/g) || []).map(Number); if (c[0] === 'H') x = n[0]; else if (c[0] === 'V') y = n[0]; else if (c[0] !== 'Z') for (let i = 0; i + 1 < n.length; i += 2) { x = n[i]; y = n[i + 1]; xs.push(x); ys.push(y); } xs.push(x); ys.push(y); }); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const tr = RT.logo.completo.d.split(/(?=M)/), cen = {}; T.letras.forEach((k, i) => { const op = tr[i].match(/[MLHV]/g), n = tr[i].match(/-?\d*\.?\d+/g).map(Number), xs = [], ys = []; let x = 0, y = 0, j = 0; op.forEach((o) => { if (o === 'H') x = n[j++]; else if (o === 'V') y = n[j++]; else { x = n[j++]; y = n[j++]; } xs.push(x); ys.push(Math.max(0, Math.min(100, y))); }); cen[k] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; });
  const RBg = T.robot || { w: 60, h: 60 }, ex1 = cen.a1[0] + T.ojos.a1.dx, ex2 = cen.a2[0] + T.ojos.a2.dx, ey = cen.a1[1] + T.ojos.a1.dy;
  const entre = [ex1 - RBg.w / 2, ey - RBg.h / 2, ex2 + RBg.w / 2, ey + RBg.h / 2];   // la franja de los ojos, de un ojo al otro
  const cruza = (b) => b[0] < entre[2] && b[2] > entre[0] && b[1] < entre[3] && b[3] > entre[1];
  const malos = Object.keys(T.m.accesorios).filter((k) => cruza(caja(T.m.accesorios[k].d)));
  ok(!malos.length, '14 · ningún accesorio de la M va entre los ojos ni encima de ellos (uniceja)' + (malos.length ? ': ' + malos.join(', ') : ''), 'ds/tokens/roca.json');
  let mEntre = 0, dosM = 0;
  Object.keys(S).forEach((k) => { for (let ms = 0; ms <= forma * 1000 + 6000; ms += 100) { const q = pose(ms, T, false, { m: k }), e = q.letras.m; if (q.u > .5 && e.o > .05 && cruza([cen.m[0] + e.dx - 10, cen.m[1] + e.dy - 10, cen.m[0] + e.dx + 10, cen.m[1] + e.dy + 10])) mEntre++; if (q.m.dibuja > .05 && e.o > .1) dosM++; } });
  ok(!mEntre, '14 · al final de la forma la M ya no está entre los ojos');
  ok(!dosM, '14 · nunca dos M: la M ya se apagó cuando su accesorio se dibuja');
  let fuera = 0, atras = 0;
  const tA = T.espera_s * 1000, tB = forma * 1000 - (T.robot ? T.robot.ms : 0);
  for (let ms = 0; ms <= tB; ms += 50) {
    const q = pose(ms, T, false, {}), n = [cen.l[0] + q.letras.l.dx, cen.l[1] + q.letras.l.dy], a = [cen.a1[0] + q.letras.a1.dx, cen.a1[1] + q.letras.a1.dy], b = [cen.a2[0] + q.letras.a2.dx, cen.a2[1] + q.letras.a2.dy];
    if (n[0] < a[0] || n[0] > b[0] || n[1] < Math.min(a[1], b[1]) - 30 || n[1] > 115) fuera++;
    const kO = ((q.letras.a1.dy / T.ojos.a1.dy) + (q.letras.a2.dy / T.ojos.a2.dy)) / 2, kN = q.letras.l.dx / T.nariz.dx;
    if (ms > tA && Math.abs(kN - kO) > .2) atras++;
  }
  const qf = pose(tB - 5, T, false, {});
  ok(!fuera && !atras && Math.abs(qf.letras.l.dx - T.nariz.dx) < .5 && Math.abs(qf.letras.l.dy - T.nariz.dy) < .5, '14 · la nariz va con los ojos (nunca se queda atrás), no se sale de la cara y termina en su lugar');
  ok(/\.san-cara \.san-lg-a\{display:block!important\}\.san-scope \.san-cara \.san-lg-c\{display:none!important\}/.test(NAV), '14 · en la cara solo se ve el logo completo por letras (nunca el monograma a la vez)');
}
/* 9 · personajes */
const P = T.personajes || {};
ok(RT.invitados.lista.every((k) => P[k] && P[k].ex.every((e) => X[e[0]]) && T.saludos[P[k].saludo]), '9 · cada invitado tiene sus expresiones y su saludo', 'ds/tokens/roca.json');
ok(/caraPersonaje\(esc\.invitado, true\)/.test(NAV), '9 · Alma toma el personaje del invitado de la última siesta');
ok(/cara: true/.test(INI), '5 · el inicio la pide (cara: true)', 'alma/inicio.html');
ok(/function stoneRender\(\) \{\s*\n\s*caraPinta\(\);/.test(NAV) && /siestaTf\(\) \+ (escenaTf\(\) \+ )?caraTf\(\);/.test(NAV) && /glifo\(ROCA\.logo\.completo, "san-lg san-lg-a", ROCA\.cara && ROCA\.cara\.letras\)/.test(NAV), '5 · la roca pinta la cara en cada cuadro y el logo completo va por letras');
process.exit(fallo);
