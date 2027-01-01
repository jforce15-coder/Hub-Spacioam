/* La caída con peso (Juan, 4-dic-2026: «hoy por hoy están cayendo exactamente todos a la misma velocidad. Recordemos que
   algunos tienen más peso, otros tienen menos peso, unos orbitan o levitan, otros no […] que primero no caigan todos
   exactamente al mismo tiempo. Y después que haya un factor de randomness»).
   Sin navegador y sin copiar la cuenta: carga js/alma-fisica.js tal cual y corre su misma física (AlmaFisica.planear y
   AlmaFisica.simular) en dos pantallas y con varias semillas.
     1. Todo en datos: CAE (lo común) y MATERIAL (masa, arrastre, rebote, aplastón, vaivén y levitar de cada material).
     2. El peso: desde la misma altura el sólido llega antes que el vidrio, golpea más seco (se aplasta más y rebota menos)
        y el vidrio baja planeando (velocidad terminal más baja, con vaivén y giro que se apagan al llegar).
     3. El orden y el azar: no salen todos a la vez, sin huecos raros, y dos semillas dan caídas distintas.
     4. El tope: la apertura entera (salir, caer, rebotar y asentarse) dura como mucho CAE.tope_s (≤ 1,6 s), en el iPhone y
        en el iPad, con muchas semillas y con muchos botones.
     5. Sin saltos: el vidrio entra a levitar con la misma posición y velocidad (lo recibe su resorte), llega a su lugar
        exacto sin velocidad de lado; el paso es de tiempo real (dt): a 30 o a 120 cuadros por segundo cae igual.
     6. Conectado: la entrada usa el plan (semilla nueva cada vez), lo dibuja (vaivén y giro) y un toque mientras cae lo
        asienta al instante.
     7. Las otras aperturas (Juan, 7-dic-2026: «3 o 4 aperturas alternativas»; ENTRADA y AlmaFisica.entrada): aparece,
        flota, decidido y globo, cada una con su carácter (decidido el más rápido, globo el más lento y blando), con orden
        y azar como la caída, lo sólido con su peso, sin saltos y llegando a su lugar exacto; sa-nav elige cuál con
        rocaAperturaEstilo (al azar con los pesos de ROCA.apertura.estilos.pesos: Globo la más probable y Flotan la segunda,
        simulando 10 000 inicios, sin repetir la de la vez anterior salvo las de repite; al reabrir en 5 min o menos, Aparecen;
        ?apertura= o el favorito; con reducir movimiento, aparece)
        y se la pasa a gravedad.
     8. La roca entra en sintonía (Juan, 7-dic-2026: «con el botón roca debería de tener una animación de inicio que vaya en
        sintonía»; ENTRADA.roca y AlmaFisica.entradaRoca): cada estilo con su entrada de la roca, sin saltos, sin ladearse,
        sin cambiar de tamaño más allá de su aplastón (aparece crece desde su escala), llegando a su lugar exacto; sa-nav la
        dibuja con el reloj de la roca (entradaTf en stoneRender) y no en la apertura juguetona ni con reducir movimiento.
        Decisión 015 (docs/decisiones/015-inicio-quieto.md)
   node .github/caida-con-peso.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const FIS = fs.readFileSync(path.join(R, 'js/alma-fisica.js'), 'utf8');
const w = {}; try { new Function('window', 'document', FIS)(w, {}); } catch (e) { console.log('::error::js/alma-fisica.js no carga sin navegador: ' + e.message); process.exit(1); }
const A = w.AlmaFisica;
if (!A || typeof A.planear !== 'function' || typeof A.simular !== 'function') { console.log('::error::AlmaFisica.planear y AlmaFisica.simular deben existir (la misma cuenta que usa la página)'); process.exit(1); }
const E = A.estado(), CAE = E.cae, MAT = E.material, S = MAT.solido, V = MAT.vidrio;

/* 1 · todo en datos */
const campos = ['masa', 'arrastre', 'rebote', 'rebote_max', 'v_min', 'posa', 'aplasta', 'aplasta_max', 'deriva', 'vaiven', 'vaiven_hz', 'giro', 'levita'];
const faltan = [].concat(...['solido', 'vidrio'].map((m) => campos.filter((c) => typeof (MAT[m] || {})[c] !== 'number').map((c) => m + '.' + c)));
ok(!faltan.length, '1 · cada material dice su masa, arrastre, rebote, aplastón, vaivén y levitar (MATERIAL)' + (faltan.length ? ': falta ' + faltan.join(', ') : ''));
const comunes = ['g', 'pantalla_ref', 'margen', 'escalon_s', 'azar_s', 'azar_alto', 'deriva', 'hueco_s', 'tope_s', 'cierre'].filter((c) => typeof CAE[c] !== 'number');
ok(!comunes.length && /^(roca|arriba)$/.test(CAE.orden), '1 · lo común de la caída (gravedad, orden, azar, huecos y tope) está en CAE' + (comunes.length ? ': falta ' + comunes.join(', ') : ''));
ok(!/[^.\w](3600|2200|1300)\b/.test((FIS.match(/function caer\([\s\S]*?\n  \}/) || [''])[0]), '1 · caer() no trae números sueltos de gravedad ni de aire: los lee de CAE y MATERIAL');

/* 2 · el peso */
const asienta = (fr) => { const k = fr.findIndex((x) => !x.cae); return k < 0 ? Infinity : fr[k].t; };
const golpe = (fr) => fr.findIndex((x) => x.q > 1e-6), toca = (fr) => { const k = golpe(fr); return k < 0 ? Infinity : fr[k].t; };
const maxq = (fr) => Math.max(...fr.map((x) => x.q));
const rebotePx = (fr) => { const k = golpe(fr); return k < 0 ? 0 : -Math.min(0, ...fr.slice(k).map((x) => x.y)); };
for (const pant of [844, 1366]) for (const alto of [80, 400, 900]) {
  const h = alto * pant / 844, s = A.simular('solido', h, { pantalla: pant }), v = A.simular('vidrio', h, { pantalla: pant });
  ok(toca(s) < toca(v) && asienta(s) < asienta(v), `2 · pantalla de ${pant} px, desde ${Math.round(h)} px: el sólido llega antes (${toca(s).toFixed(2)} s) que el vidrio (${toca(v).toFixed(2)} s)`);
}
{
  const s = A.simular('solido', 850), v = A.simular('vidrio', 850);
  const vs = Math.max(...s.map((x) => x.v)), vv = Math.max(...v.map((x) => x.v)), vt = (M) => Math.sqrt(CAE.g * M.masa / M.arrastre);
  ok(S.masa > V.masa && vt(S) > 1.6 * vt(V) && vv < 0.75 * vs, `2 · el vidrio baja planeando: velocidad terminal ${vt(V).toFixed(0)} px/s contra ${vt(S).toFixed(0)} del sólido (llega a ${vv.toFixed(0)} y ${vs.toFixed(0)} px/s)`);
  ok(maxq(s) > maxq(v) && rebotePx(s) < rebotePx(v) && rebotePx(s) <= 5 && S.posa === 0,
    `2 · el sólido golpea seco: se aplasta más (${(1 - maxq(s)).toFixed(3)} contra ${(1 - maxq(v)).toFixed(3)} de alto) y casi no rebota (${rebotePx(s).toFixed(1)} px; el vidrio ${rebotePx(v).toFixed(1)} px)`);
  for (const [nm, fr] of [['solido', s], ['vidrio', v]]) {
    const sy = 1 - maxq(fr), rebs = fr.filter((x, i) => i && x.cae && x.v < 0 && fr[i - 1].v >= 0).length;
    ok(sy >= .86 && sy <= .97 && rebs >= 1 && rebs <= 2 && Math.abs(fr[fr.length - 1].q) < .005, `2 · ${nm} desde 850 px: se aplasta (alto ${sy.toFixed(3)}), da ${rebs} rebote(s) corto(s) y en 3 s queda quieto`);
  }
  const lado = Math.max(...v.map((x) => Math.abs(x.x))), giro = Math.max(...v.map((x) => Math.abs(x.rot)));
  ok(V.vaiven > 0 && lado > 2 && lado < 16 && giro > 1 && giro <= 8 && S.vaiven === 0 && S.giro === 0 && Math.max(...s.map((x) => Math.abs(x.x))) === 0,
    `2 · el vidrio va de lado (${lado.toFixed(1)} px) y se ladea (${giro.toFixed(1)}°) leve al bajar; el sólido cae derecho`);
}

/* 3 · el orden y el azar (lugares neutros de un iPhone y de un iPad: 3 de vidrio y 4 sólidos) */
const TEL = { alto: 844, ancho: 390, L: [[354, 34, 54, 0], [44, 561, 581, 0], [36, 34, 54, 0], [79, 798, 826, 1], [297, 798, 826, 1], [152, 607, 635, 1], [238, 607, 635, 1]] };
const IPAD = { alto: 1366, ancho: 1024, L: [[988, 34, 54, 0], [60, 638, 660, 0], [60, 564, 586, 0], [79, 1320, 1348, 1], [931, 1320, 1348, 1], [469, 843, 871, 1], [555, 843, 871, 1]] };
const MUCHOS = { alto: 844, ancho: 390, L: Array.from({ length: 20 }, (_, i) => [20 + (i % 5) * 85, 40 + Math.floor(i / 5) * 260, 70 + Math.floor(i / 5) * 260, i % 2]) };
const lista = (P) => P.L.map(([x, y, fondo, solido]) => ({ x, y, fondo, solido: !!solido }));
const plan = (P, semilla) => A.planear(lista(P), { semilla, alto: P.alto, ancho: P.ancho });
for (const [nm, P] of [['iPhone', TEL], ['iPad', IPAD]]) {
  const a = plan(P, 11), b = plan(P, 12), sa = a.cuerpos.map((c) => c.espera), dif = a.cuerpos.reduce((m, c, i) => Math.max(m, Math.abs(c.espera - b.cuerpos[i].espera), Math.abs(c.deriva - b.cuerpos[i].deriva)), 0);
  const llegan = a.cuerpos.map((c) => +(c.espera + c.llega).toFixed(2)), salen = new Set(sa.map((x) => x.toFixed(2)));
  ok(Math.max(...sa) - Math.min(...sa) >= .1 && salen.size >= P.L.length - 1 && new Set(llegan).size >= P.L.length - 1,
    `3 · ${nm}: no salen todos a la vez (salidas de 0 a ${Math.max(...sa).toFixed(2)} s, ${salen.size} momentos distintos) ni llegan juntos`);
  ok(dif > .02 && a.semilla !== b.semilla && JSON.stringify(plan(P, 11)) === JSON.stringify(a), `3 · ${nm}: dos semillas dan caídas distintas (hasta ${dif.toFixed(2)} de diferencia) y la misma semilla, la misma caída`);
  ok(a.cuerpos.every((c, i) => c.alto >= P.L[i][2] + CAE.margen - .01), `3 · ${nm}: cada uno sale con todo su alto arriba del borde de la pantalla (y ${CAE.margen} px más)`);
}
{
  const t = Array.from({ length: 6 }, () => A.planear(lista(TEL), { alto: 844, ancho: 390 }).semilla);
  ok(new Set(t).size === t.length && /F\.plan = planear\(V\.map\(lugar\), \{ semilla: op\.semilla,/.test(FIS) && /op\.semilla == null \? \(Math\.random\(\) \* 4294967296\) >>> 0/.test(FIS),
    '3 · cada apertura tiene semilla nueva (gravedad() sin semilla la sortea)');
}

/* 4 · el tope y los huecos, con 300 semillas en cada pantalla */
ok(CAE.tope_s > 0 && CAE.tope_s <= 1.6, `4 · el tope de la apertura es de ${CAE.tope_s} s (≤ 1,6)`);
for (const [nm, P] of [['iPhone', TEL], ['iPad', IPAD], ['20 botones', MUCHOS]]) {
  let peor = 0, hueco = 0, primero = 0;
  for (let s = 1; s <= 300; s++) {
    const p = plan(P, s * 7919), es = p.cuerpos.map((c) => c.espera).sort((x, y) => x - y);
    peor = Math.max(peor, p.total, ...p.cuerpos.map((c) => c.espera + c.llega)); primero = Math.max(primero, es[0]);
    for (let i = 1; i < es.length; i++) hueco = Math.max(hueco, es[i] - es[i - 1]);
  }
  ok(peor <= CAE.tope_s + 1e-9, `4 · ${nm}: la apertura entera dura como mucho ${peor.toFixed(2)} s (tope ${CAE.tope_s} s)`);
  ok(primero === 0 && hueco <= CAE.hueco_s + 1e-9, `4 · ${nm}: uno sale enseguida y nunca hay más de ${hueco.toFixed(2)} s entre dos salidas (≤ ${CAE.hueco_s})`);
}
{
  const t8 = asienta(A.simular('vidrio', 850, { pantalla: 844 })), t13 = asienta(A.simular('vidrio', 850 * 1366 / 844, { pantalla: 1366 }));
  ok(Math.abs(t8 - t13) <= .05, `4 · la caída dura lo mismo en el iPhone (${t8.toFixed(2)} s) y en el iPad (${t13.toFixed(2)} s): se escala con el alto de la pantalla`);
}

/* 5 · sin saltos */
{
  const fr = A.simular('vidrio', 700, { deriva: 14, fase: 1 }), k = fr.findIndex((x) => !x.cae);
  const v0 = (fr[k - 1].y - fr[k - 2].y), v1 = (fr[k + 1].y - fr[k].y), d2 = Math.abs(v1 - (fr[k].y - fr[k - 1].y));
  ok(k > 2 && V.posa === 1 && v1 > 0 && Math.abs(v0) > 0 && d2 < 0.8, `5 · el vidrio entra a levitar sin salto: sigue con su velocidad y lo recibe su resorte (cambio ${d2.toFixed(2)} px por cuadro)`);
  const cerca = fr.filter((x) => x.y > -60 && x.t < fr[k].t + .5), dx = Math.max(...cerca.slice(1).map((x, i) => Math.abs(x.x - cerca[i].x)));
  ok(Math.abs(fr[k].x) < .05 && dx < .5 && fr.slice(k).every((x) => x.x === 0 && x.rot === 0), `5 · llega a su lugar exacto: sin vaivén ni deriva al tocar (de lado, ${dx.toFixed(2)} px por cuadro como mucho cerca del piso)`);
  const sfr = A.simular('solido', 700), ks = sfr.findIndex((x) => !x.cae);
  ok(ks > 0 && sfr[ks].v === 0 && sfr.slice(ks).every((x) => x.y === 0), '5 · el sólido se queda en seco en su lugar (y no levita)');
  const t30 = asienta(A.simular('vidrio', 700, { fps: 30 })), t120 = asienta(A.simular('vidrio', 700, { fps: 120 }));
  ok(Math.abs(t30 - t120) <= 1 / 30 + 1e-9, `5 · el paso es de tiempo real: a 30 cuadros/s se asienta a los ${t30.toFixed(3)} s y a 120 a los ${t120.toFixed(3)} s`);
}

/* 6 · conectado en la página */
ok(/V\.forEach\(function \(el, i\) \{ lanzar\(fis\(el\), F\.plan\.cuerpos\[i\]\); \}\);/.test(FIS) && /function lanzar\(f, p\) \{ f\.y = -p\.alto;/.test(FIS),
  '6 · la entrada (gravedad) lanza cada botón según el plan');
ok(/now - F\.entra < CAE\.tarde_ms && !f\.caida\) lanzar\(f, planear\(\[lugar\(el\)\]/.test(FIS), '6 · lo que aparece tarde también cae con su peso');
ok(/paso\(f, f\.rit \|\| f\.espera > 0 \? dtR : dt, b\.ox, b\.oy, M, F\.esc\)/.test(FIS) && /var k = ritmo\(\), dtR = dt \* k;/.test(FIS) && /F\.esc = escala\(w\.innerHeight\)/.test(FIS), '6 · la página corre el mismo paso con la escala de su pantalla, y la entrada con el reloj de la roca (el Ritmo de Alma, ritmo())');
ok(/var tx = \(f\.px \+ f\.fx \+ f\.cx( \+ tj \* \.35)?\)/.test(FIS) && /\+ f\.cr( \+ f\.er \+ tj)?;/.test(FIS) && /f\.px \+ \(f\.fx \|\| 0\) \+ \(f\.cx \|\| 0\)/.test(FIS),
  '6 · se dibujan el vaivén y el giro, y caja() mide su lugar sin ellos');
ok(/if \(f\.d0 \|\| f\.espera > 0( \|\| f\.ent)?\) \{ asentar\(f\); return; \}/.test(FIS) && /function asentar\(f\) \{ f\.y = 0; f\.v = 0; f\.caida = false; f\.espera = 0; f\.d0 = 0;/.test(FIS),
  '6 · un toque mientras cae lo asienta al instante en su lugar');

/* 7 · las otras aperturas */
const EN = E.entrada || {}, ES = EN.estilos || {}, NAVc = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8'), RT = JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8'));
const LISTA = ((RT.apertura || {}).estilos || {}).lista || [];
ok(typeof A.entrada === 'function' && LISTA[0] === 'cae' && LISTA.length >= 4 && LISTA.slice(1).every((k) => ES[k]) && Object.keys(ES).every((k) => LISTA.indexOf(k) >= 0),
  '7 · ROCA.apertura.estilos.lista (' + LISTA.join(', ') + ') = la caída más cada estilo de ENTRADA (js/alma-fisica.js), y AlmaFisica.entrada existe', 'ds/tokens/roca.json');
const BOT = [[150, 600, 630, 56, 1], [240, 600, 630, 56, 1], [52, 790, 830, 76, 1], [275, 790, 815, 200, 1], [36, 34, 56, 40, 0], [354, 34, 56, 40, 0], [195, 690, 712, 120, 0]].map((b) => ({ x: b[0], y: b[1], fondo: b[2], ancho: b[3], solido: !!b[4] }));
const durEst = {};
Object.keys(ES).forEach((es) => {
  for (const [nm, H, W] of [['iPhone', 844, 390], ['iPad', 1180, 820]]) {
    const L = BOT.map((b) => Object.assign({}, b, { x: b.x * W / 390, y: b.y * H / 844, fondo: b.fondo * H / 844 })), e = Math.max(.6, Math.min(2, H / 844));
    const P = A.planear(L, { estilo: es, alto: H, ancho: W, semilla: 21 }), Q = A.planear(L, { estilo: es, alto: H, ancho: W, semilla: 22 });
    const esp = P.cuerpos.map((c) => c.espera), dif = P.cuerpos.some((c, i) => Math.abs(c.espera - Q.cuerpos[i].espera) > .005);
    ok(P.estilo === es && Math.min(...esp) === 0 && Math.max(...esp) >= .15 && new Set(esp.map((x) => x.toFixed(3))).size >= L.length - 1 && dif && P.total <= 2.2,
      `7 · ${es} (${nm}): no salen todos a la vez (de 0 a ${Math.max(...esp).toFixed(2)} s), dos semillas dan aperturas distintas y todo dura ${P.total.toFixed(2)} s (≤ 2,2 a velocidad 1)`);
    let salto = 0, malFin = 0, malIni = 0, peorO = 0;
    P.cuerpos.forEach((c) => {
      let prev = null; const h = 1 / 120;
      for (let t = 0; t <= c.dur + h; t += h) {
        const q = A.entrada(c, t, e);
        if (prev && (prev.o > .05 || q.o > .05) && !(c.va && t > c.va - h && t < c.va + h)) salto = Math.max(salto, Math.hypot(q.x - prev.x, q.y - prev.y) / Math.max(1, (c.estilo === 'decidido' ? c.dist / c.va : 0) * h));
        if (q.o < 0 || q.o > 1) peorO++;
        prev = q;
      }
      const f = A.entrada(c, c.dur, e); if (!f.fin || f.x || f.y || f.rot || f.sx !== 1 || f.sy !== 1 || f.o !== 1) malFin++;
      const i0 = A.entrada(c, 0, e); if (es === 'decidido' ? Math.abs(i0.x) < c.dist - 1 : i0.o > .01) malIni++;
    });
    ok(!malFin && !malIni && !peorO && salto < 6, `7 · ${es} (${nm}): ` + (es === 'decidido' ? 'entra desde afuera de la pantalla' : 'empieza sin verse') + `, sin saltos (peor ${salto.toFixed(1)}) y llega a su lugar exacto, quieto y entero` + (malFin ? ' → ' + malFin + ' no terminan en su lugar' : ''));
    if (nm === 'iPhone') durEst[es] = P.cuerpos.reduce((m, c) => Math.max(m, c.dur), 0);
  }
});
if (ES.decidido && ES.globo && ES.aparece) {
  ok(durEst.decidido < durEst.globo && durEst.aparece < durEst.globo && ES.decidido.hz > 3 * ES.globo.hz,
    `7 · cada una con su carácter: decidido rápido y nervioso (${durEst.decidido.toFixed(2)} s, rebote de ${ES.decidido.hz} Hz), globo lento y blando (${durEst.globo.toFixed(2)} s, ${ES.globo.hz} Hz)`);
  const c0 = { estilo: 'globo', dur: ES.globo.dur_s, fase: 0, solido: false }, c1 = Object.assign({}, c0, { solido: true });
  let sq = 0; for (let t = 0; t < ES.globo.dur_s; t += .01) sq = Math.max(sq, A.entrada(c0, t, 1).sx / A.entrada(c0, t, 1).sy);
  const y5 = (c) => A.entrada(c, .2, 1).y;   // a los 0,2 s el sólido todavía va más arriba
  ok(sq > 1.02 && Math.abs(y5(c1)) > Math.abs(y5(c0)) - 1e-9, `7 · el globo se aplasta suave al asentarse (ancho/alto hasta ${sq.toFixed(3)}) y lo sólido baja con su peso (más lento que el vidrio)`);
}
ok(/F\.plan = planear\(V\.map\(lugar\), \{ semilla: op\.semilla, alto: H, ancho: W, centro: op\.centro, estilo: F\.estilo \}\)/.test(FIS) && /f\.ent = p\.estilo \? \{ c: p, t: 0/.test(FIS) && /var en = entrando\(f, dtR\)/.test(FIS) && /return f\.espera > 0 \|\| !!f\.d0 \|\| !!f\.ent/.test(FIS) && /f\.ent = null; \}/.test(FIS),
  '7 · conectado: gravedad({ estilo }) planea con su estilo, cada botón entra con su pose al ritmo de la roca (entrando, dtR), va por la capa de vuelo y un toque lo asienta ya');
const iSrc = (() => { const i = NAVc.indexOf('function rocaAperturaEstilo('); if (i < 0 || NAVc.indexOf('function rocaAperturaEstilo(', i + 1) >= 0) return null; let j = NAVc.indexOf('{', i), n = 0, k = j; for (; k < NAVc.length; k++) { if (NAVc[k] === '{') n++; else if (NAVc[k] === '}' && --n === 0) break; } return NAVc.slice(i, k + 1); })();
const elige = iSrc ? new Function(iSrc + '; return rocaAperturaEstilo;')() : null;
ok(!!elige, '7 · sa-nav.js tiene una sola rocaAperturaEstilo');
if (elige) {
  const AP = RT.apertura, ES2 = AP.estilos || {}, PE = ES2.pesos || {}, REP = ES2.repite || [];
  /* 10 000 inicios seguidos, como en el teléfono: cada uno sabe cuál salió la vez anterior */
  let semilla = 12345; const rnd = () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; };
  const cuenta = {}; let antes = null, repetidas = 0, malRep = 0;
  for (let i = 0; i < 10000; i++) { const e = elige(rnd(), AP, false, null, antes); cuenta[e] = (cuenta[e] || 0) + 1; if (e === antes) { repetidas++; if (REP.indexOf(e) < 0) malRep++; } antes = e; }
  const orden = Object.keys(cuenta).sort((x, y) => cuenta[y] - cuenta[x]), mas = orden[0];
  const RA = ES2.reabrir || {};
  const resto = LISTA.filter((k) => k !== 'globo' && k !== 'flota');
  ok(LISTA.every((k) => PE[k] > 0) && resto.every((k) => PE[k] === PE[resto[0]] && PE[k] < PE.flota) && PE.flota < PE.globo && mas === 'globo' && orden[1] === 'flota' && LISTA.every((k) => cuenta[k] > 500) && !malRep && repetidas > 0,
    '7 · rocaAperturaEstilo: al azar con pesos (' + LISTA.map((k) => k + ' ' + PE[k]).join(', ') + '); en 10 000 inicios Globo sale más, Flotan después y el resto (' + resto.join(', ') + ') parejo y menos (' + LISTA.map((k) => k + ' ' + ((cuenta[k] || 0) / 100).toFixed(1) + ' %').join(', ') + '), todas salen y ninguna se repite seguida salvo ' + REP.join(', ') + (malRep ? ' → ' + malRep + ' repetidas que no deben' : ''), 'ds/tokens/roca.json');
  ok(elige(.5, AP, false, 'globo', 'globo') === 'globo' && elige(.5, AP, false, 'toString', null) !== 'toString' && elige(.3, AP, true, 'decidido', null) === 'aparece' && [0, .2, .5, .8, .9999].every((a) => elige(a, AP, false, null, 'cae') !== 'cae'),
    '7 · rocaAperturaEstilo respeta el fijo (?apertura= o el favorito) si existe, con reducir movimiento da aparece y nunca repite la de la vez anterior (salvo ' + REP.join(', ') + ')');
  ok(RA.estilo === 'aparece' && RA.ms === 300000 && elige(.9, AP, false, null, 'globo', 0) === 'aparece' && elige(.95, AP, false, null, null, 300000) === 'aparece' && elige(.95, AP, false, null, null, 300001) === 'globo' && elige(.95, AP, false, null, null, null) === 'globo' && elige(.95, AP, false, null, null, -5) === 'globo' && elige(.1, AP, false, 'globo', null, 1000) === 'globo',
    '7 · al reabrir 5 min o menos después de la apertura anterior sale Aparecen (Juan, 7-dic-2026); después de 5 min, sin hora o con la hora rara, al azar; el fijo manda', 'ds/tokens/roca.json');
}
ok(/var es = rocaAperturaEstilo\(Math\.random\(\), AP, RM, op\.estilo \|\| qe \|\| fav, ult, hace\);/.test(NAVc) && /ult = null, hace = aperturaHace\(\);/.test(NAVc) && /localStorage\.setItem\("sa_alma_apertura_ts", String\(ahora\)\)/.test(NAVc) && /localStorage\.setItem\("sa_alma_apertura_estilo_ult", es\)/.test(NAVc) && /AF\.gravedad\(\{ menos: [^\n]*estilo: es === "cae" \? null : es \}\)/.test(NAVc) && /w\.SANav\.aperturaEstilo = es;/.test(NAVc),
  '7 · la apertura del inicio elige con rocaAperturaEstilo (al azar, recordando la anterior y su hora), se lo pasa a AlmaFisica.gravedad y lo deja en SANav.aperturaEstilo');

/* 8 · la roca entra en sintonía */
const ROC = EN.roca || {};
ok(typeof A.entradaRoca === 'function' && LISTA.every((k) => ROC[k]) && Object.keys(ROC).every((k) => LISTA.indexOf(k) >= 0),
  '8 · cada estilo (' + LISTA.join(', ') + ') tiene su entrada de la roca en ENTRADA.roca y AlmaFisica.entradaRoca existe', 'js/alma-fisica.js');
if (typeof A.entradaRoca === 'function') {
  for (const [nm, H] of [['iPhone', 844], ['iPad', 1180]]) {
    const e = Math.max(.6, Math.min(2, H / 844)), res = [];
    let malo = [];
    LISTA.forEach((es) => {
      const d = A.entradaRoca(es, 0, e).dur, h = 1 / 120; let prev = null, salto = 0, malT = 0, lejos = 0;
      for (let t = 0; t <= d + h; t += h) {
        const q = A.entradaRoca(es, t, e);
        if (prev) salto = Math.max(salto, Math.hypot(q.x - prev.x, q.y - prev.y) / e);
        if (es !== 'aparece' && (Math.abs(q.sx - 1) > .08 || Math.abs(q.sy - 1) > .08)) malT++;
        if (es === 'aparece' && (q.sx !== q.sy || q.sx < .85 || q.sx > 1 || q.x || q.y)) malT++;
        if ('rot' in q && q.rot) malT++;
        lejos = Math.max(lejos, Math.hypot(q.x, q.y)); prev = q;
      }
      const f = A.entradaRoca(es, d, e), i0 = A.entradaRoca(es, 0, e);
      const fin = f.fin && !f.x && !f.y && f.sx === 1 && f.sy === 1 && f.o === 1, sale = es === 'aparece' ? i0.sx < .95 && i0.o < .05 : lejos > 30 * e;
      if (!fin || !sale || malT || salto > 10 || !(d > .3 && d < 2.5)) malo.push(es + (fin ? '' : ' no llega exacta') + (sale ? '' : ' no se nota') + (malT ? ' cambia de tamaño o se ladea' : '') + (salto > 10 ? ' salta ' + salto.toFixed(1) + ' px' : ''));
      res.push(es + ' ' + d.toFixed(2) + ' s');
    });
    ok(!malo.length, `8 · la roca entra con cada estilo (${nm}: ${res.join(', ')}): se nota, sin saltos, sin ladearse, sin cambiar de tamaño más allá del aplastón y llega a su lugar exacto` + (malo.length ? ' → ' + malo.join('; ') : ''));
  }
  const dR = (es) => A.entradaRoca(es, 0, 1).dur;
  ok(dR('decidido') < dR('globo') && dR('aparece') < dR('flota') && A.entradaRoca('cae', .1, 1).y < 0 && A.entradaRoca('flota', .1, 1).y > 0 && A.entradaRoca('globo', .1, 1).y < 0,
    '8 · en sintonía con los botones: decidido rápida, globo lenta; cae y globo bajan desde arriba, flota sube desde abajo');
}
const ET = (NAVc.match(/function entradaTf\(\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/AF\.entradaRoca\(ER\.estilo, \(rocaAhora\(\) - ER\.t0\) \/ 1000\)/.test(ET) && /\+ entradaTf\(\) \+ viajeTf\(\)/.test(NAVc) && /ER\.estilo = !RM && !B && AF && AF\.entradaRoca && !op\.aterriza \? es : null; ER\.t0 = rocaAhora\(\);/.test(NAVc) && !/opacity/.test(ET),
  '8 · conectado: aperturaEmpieza le da a la roca el mismo estilo (no en la juguetona, con reducir movimiento ni cuando el portal de la app aterriza en ella: op.aterriza, Decisión 105) y stoneRender la dibuja con el reloj de la roca (entradaTf), sin esconderla nunca');

/* Volver al inicio vivo (Juan, 1-ene-2027, banco «Volver al inicio»: A «Morph y camina»; antes, B «Quietas, cae»): la roca sale de
   donde estaba en la página de encima y camina a su casa con piedraViaje (sin cambiar de tamaño mientras anda), y las barras
   nacen con la forma de las de esa página. Solo si la app lo pide (detail.cae) y nunca con reducir movimiento. La parte con
   navegador es .github/volver-cae-navegador.js (la corren los bots al unir).
   Decisión 271 (docs/decisiones/271-volver-morph-y-camina.md) */
const VC = (NAVc.match(/function rocaVuelve\(det\) \{[\s\S]*?\n  \}/) || [''])[0], BM = (NAVc.match(/function barraMorph\(el, de, golpe\) \{[\s\S]*?\n  \}/) || [''])[0], VG = (NAVc.match(/function vueltaGuarda\(\) \{[\s\S]*?\n  \}/) || [''])[0], PV = (NAVc.match(/function piedraViaje\([\s\S]*?\n  \}/) || [''])[0], V9 = RT.volver || {};
ok(V9.estilo === 'zancada' && V9.camina && V9.camina.ms_extra + V9.camina.ms_paso * V9.camina.pasos_max <= 1000 && V9.camina.inclina <= 6 && V9.camina.alto <= 12 && V9.cadena.px <= 5 && /det\.cae !== true \|\| RM/.test(VC) && /viajePt\(\) \|\| stoneDrag \|\| dragging \|\| V\.anim \|\| ER\.estilo/.test(VC)
  && /tc = stoneTarget\(\)/.test(VC) && /piedraViaje\(tc\); var an = V\.anim/.test(VC) && /T\[V0\.estilo\] = c; plan = rocaViaje\(V0\.estilo,/.test(VC) && /"alma:volver-inicio", function \(ev\) \{ rocaVuelve\(ev && ev\.detail\); \}/.test(NAVc) && !/function rocaVuelveCae/.test(NAVc),
  '9 · al volver al inicio vivo la roca camina a su casa exacta (ROCA.volver.camina, menos de 1 s y con pasos chicos), solo con detail.cae, sin reducir movimiento y sin cortar otro viaje (Decisión 271)', 'js/sa-nav.js');
ok(/cm = Math\.abs\(t\.s - sA\) >= \.5 && VJ\.plano/.test(PV) && /fc: cm \/ \(plan\.ms \+ cm\)/.test(PV) && /cm = an\.fc \* an\.ms/.test(VC) && /an\.ms = plan\.ms \+ cm; an\.fc = cm \/ an\.ms;/.test(VC), '9 · al caminar no cambia de tamaño: crece en casa, aparte (ROCA.viajes.plano)', 'js/sa-nav.js');
const INI9 = fs.readFileSync(path.join(__dirname, '..', 'alma/inicio.html'), 'utf8');
ok(/translate: /.test(BM) && /scale: /.test(BM) && !/\b(width|height|left|top|filter|clipPath)\s*:/.test(BM.replace(/de = \{[^}]*\}/, '')) && /SAMov\.acordeon\(1\)/.test(BM) && (VC.match(/barraMorph\(d\.querySelector/g) || []).length === 2 && /id="ini-arriba" data-barra="arriba"/.test(INI9) && /id="tb-apps" data-barra="abajo"/.test(INI9),
  '9 · las dos barras del inicio toman la forma de las de la página de encima con translate y scale (el resorte de SAMov.acordeon), sin tocar su ancho ni su alto', 'js/sa-nav.js');
ok(/!root \|\| AL\.esc \|\| d\.hidden \|\| !enApp\(\)/.test(VG) && /u: location\.pathname,/.test(VG) && !/href|search|title|textContent/.test(VG), '9 · lo que se guarda de la página de encima: su ruta y sus medidas, solo en la app y solo en el aparato', 'js/sa-nav.js');
{ let F = null; try { F = new Function('return ' + (NAVc.match(/function vueltaDe\(det, g, ahora, alto, vida\) \{[\s\S]*?\n  \}/) || [''])[0])(); } catch (e) {}
  const G = { u: '/alma/progreso.html', t: 1000, h: 750, roca: { x: 340, y: 700, s: 60 }, arriba: { x: 0, y: 0, w: 390, h: 90 }, abajo: null }, D9 = { desde: 'https://hub.spacioam.com/alma/progreso.html?x=1', cae: true };
  const a = F && F(D9, G, 2000, 844, 5000), b = F && F(D9, G, 9000, 844, 5000), c = F && F({ desde: 'https://hub.spacioam.com/alma/lista.html' }, G, 2000, 844, 5000), e = F && F(Object.assign({ de: { roca: { x: 10, y: 20 }, arriba: { x: 0, y: 0, w: 'no', h: 3 } } }, D9), G, 2000, 844, 5000), h = F && F({}, null, 1, 844, 5000);
  ok(!!F && a.roca.y === 794 && a.arriba.y === 94 && a.abajo === null && !b.roca && !c.roca && !c.arriba && e.roca.x === 10 && e.roca.y === 20 && e.arriba === null && !h.roca,
    '9 · de dónde sale: lo guardado de esa página y reciente, corrido lo que empieza más abajo; lo de la app (detail.de) manda; otra página, lo viejo o lo que no es número no cuenta', 'js/sa-nav.js'); }

ok(/function tapaCheck\(\) \{\s*if \(!root \|\| VC\.an && V\.anim === VC\.an\) return;/.test(NAVc) && /VC\.an = an; root\.classList\.add\("san-vuelta"\)/.test(VC) && /VC\.an = null; root\.classList\.remove\("san-vuelta"\); tapaSchedule\(\);/.test(NAVc) && !/san-vuelta[^"]*\{[^}]*visibility:hidden/.test(NAVc),
  '9 · mientras la roca vuelve, cruzar la barra de arriba no cuenta como una hoja encima: los botones del inicio no se esconden, y al llegar se vuelve a mirar', 'js/sa-nav.js');

process.exit(fallo);
