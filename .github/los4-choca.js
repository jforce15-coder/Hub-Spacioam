/* CHOCA LOS CINCO: cómo celebran Los 4 al entregar (Juan, 1-ene-2027, eligió «C · Choca los cinco» en la prueba «Equipo Los 4 ·
   cómo entregan»; Decisión 270 (docs/decisiones/270-choca-los-cinco.md)). Corre las funciones de verdad, sin navegador:
   1. Cuándo: con el motor real (apps-script/cuatro.js), solo una entrega de verdad se celebra; el tope, lo trabado, lo devuelto,
      la Base y lo entregado a medias, no. Una vez por entrega: ni al abrir, ni al volver a pintar, ni con una lectura vieja.
   2. Con quién: en todas las combinaciones, cada uno que entrega celebra una vez, con un vecino libre o solo.
   3. Cómo: se tocan (ni de lejos ni encimados), rebotan pasándose de su sitio, los demás lo sienten apenas, todos terminan justo
      donde estaban, corto y con 3 destellos por segundo o menos.
   4. La página: solo translate y scale (el dibujo no cambia, Decisión 200), quieto con «reducir movimiento» y una sola pieza
      para la barra y la isla.
   Uso: node .github/los4-choca.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..'), leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const REG = require(path.join(R, 'js/alma-isla-reglas.js')), C = REG.CHOCA, ROL = REG.ROLES;
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const V = (est, prog, espera) => ({ ok: true, encendido: true, agentes: ROL.map((rol, i) => ({ rol, estado: est[i], progreso: prog ? prog[i] : est[i] === 'terminado' ? 100 : 40, espera: (espera || [])[i] || '' })) });
const T = 'trabajando', L = 'libre', F = 'terminado', D = 'durmiendo', X = 'trabado';

// 1. Cuándo, con el motor real
{
  const ctx = vm.createContext({ console, CFG: { TZ: 'America/Guatemala' }, Utilities: { formatDate: (d) => new Date(d).toISOString().slice(0, 10) } });
  vm.runInContext(leer('apps-script/cuatro.js'), ctx); vm.runInContext(leer('apps-script/cuatrobase.js'), ctx);
  const t0 = 1765560000000, topes = ctx.cuatroTopesDe_(() => null);
  const prueba = (hace) => {
    const e = ctx.cuatroNuevo_(); ctx.cuatroEncender_(e, t0, topes, 'prueba');
    ctx.cuatroPedir_(e, t0, 'Buscar 3 hoteles en Antigua para el sábado con precio y sitio', 'prueba');
    const ped = e.pedidos[0].id, a = e.agentes.buscador; Object.assign(a, { estado: T, pedido: ped, objetivo: 'Buscar hoteles en Antigua', progreso: 60, paso: 'Compara precios' });
    const antes = ctx.cuatroPildora_(e, t0, topes, null), r = hace(e); const ahora = ctx.cuatroPildora_(e, t0 + 1000, topes, null);
    return { r, antes, ahora, quien: Array.from(REG.entregaron(antes, ahora)), estado: e.agentes.buscador.estado };
  };
  const fin = (t) => (e) => ctx.cuatroTerminar_(e, t0 + 500, 'buscador', t);
  const bien = prueba(fin({ hecho: 'Encontró tres hoteles con precio.' }));
  ok(bien.r.ok && igual(bien.quien, ['buscador']), '1 · el que entrega de verdad celebra (' + bien.quien.join(', ') + ')');
  [['llega al tope', fin({ tipo: 'tope', pendiente: 'faltan dos' })], ['se traba y cierra', fin({ tipo: 'trabado', motivo: 'pide contraseña', pendiente: 'entrar' })],
    ['su aparato dejó de latir', fin({ tipo: 'devuelta', pendiente: 'Buscar hoteles' })], ['entrega con algo pendiente', fin({ hecho: 'Dos hoteles', pendiente: 'falta el tercero' })],
    ['vuelve a la Base', (e) => ctx.cuatroReiniciar_(e, t0 + 500, 'buscador', 'manual')]].forEach(([n, f]) => {
    const p = prueba(f); ok(p.r.ok && p.estado === F && !p.quien.length, '1 · si ' + n + ', no celebra: no hay nada que celebrar (' + p.estado + ', celebra: ' + (p.quien.join(', ') || 'nadie') + ')');
  });
  ok(!REG.entregaron(null, bien.ahora).length, '1 · al abrir la página no celebra lo que ya estaba terminado (sin lectura anterior)');
  ok(!REG.entregaron(bien.ahora, bien.ahora).length, '1 · volver a pintar la misma lectura no celebra otra vez');
  ok(!REG.entregaron(bien.antes, Object.assign({}, bien.ahora, { encendido: false })).length, '1 · apagados, no celebran');
  const falta = REG.porChocar([], bien.antes, bien.ahora);
  ok(igual(REG.porChocar(falta, bien.ahora, bien.ahora), ['buscador']) && igual(REG.porChocar([], bien.ahora, bien.ahora), []), '1 · si no se veían, la entrega espera; ya celebrada, no vuelve');
  ok(igual(REG.porChocar(falta, bien.ahora, V([L, T, L, L])), []), '1 · si mientras esperaba ya empezó otra cosa, esa entrega ya no se celebra');

  /* la lectura vieja que llega tarde: pintar y cargar de verdad, con el Hub contestando al revés */
  const INI = leer('alma/inicio.html'), trozo = (a, b) => { const i = INI.indexOf(a), j = INI.indexOf(b, i); return i > 0 && j > i ? INI.slice(i, j) : ''; };
  const src = trozo('  function pintar(r, n) {', '  function botonGuardar()') + trozo('  function cargar(conAjustes) {', '  function hacer(');
  const pintadas = [], esperan = [], nada = new Proxy({}, { get: () => '', set: () => true });
  const f = new Function('$', 'hub', 'principal', 'mostrar', 'barraPintar', 'estadoTexto', 'tjaPintar', 'cerebroPintar', 'botonGuardar', 'C4', src + '\nreturn cargar;')(
    () => nada, () => ({ then: (g) => { esperan.push(g); return { then() {} }; } }), () => true, () => {}, (v) => { if (v) pintadas.push(v.id); }, () => '', () => {}, () => {}, () => {}, { pide: 0, ultima: 0 });
  f(false); f(false); esperan[1]({ ok: true, id: 'nueva' }); esperan[0]({ ok: true, id: 'vieja' }); f(false); esperan[2]({ ok: true, id: 'otra' });
  ok(igual(pintadas, ['nueva', 'otra']), '1 · una lectura vieja que llega tarde no vuelve a pintar a Los 4: si no, celebrarían dos veces (' + pintadas.join(', ') + ')');
}

// 2. Con quién
{
  let malos = [], n = 0;
  const E = [L, T, D, F, X, 'pide'];
  for (let k = 0; k < Math.pow(6, 4); k++) {
    const est = [0, 1, 2, 3].map((i) => E[Math.floor(k / Math.pow(6, i)) % 6]), ent = ROL.filter((r, i) => est[i] === F); if (!ent.length) continue;
    const v = V(est.map((e) => (e === 'pide' ? D : e)), null, est.map((e) => (e === 'pide' ? 'aprobacion' : ''))), plan = REG.chocaPlan(ent, v), van = plan.flatMap((c) => [c.a, c.b]).filter((i) => i >= 0); n++;
    if (new Set(van).size !== van.length) malos.push(est + ': uno choca dos veces');
    if (ent.some((r) => !van.includes(ROL.indexOf(r)))) malos.push(est + ': alguien que entregó no celebra');
    plan.forEach((c) => {
      if (est[c.a] !== F || (c.b >= 0 && (Math.abs(c.a - c.b) !== 1 || est[c.b] === X || est[c.b] === 'pide'))) malos.push(est + ': choca con quien no debe (' + c.a + ', ' + c.b + ')');
      if (c.b < 0 && [c.a - 1, c.a + 1].some((j) => j >= 0 && j < 4 && !van.includes(j) && [L, T, D].includes(est[j]))) malos.push(est + ': salta solo con un vecino libre al lado');
    });
  }
  ok(REG.JUAN.indexOf('aprobacion') >= 0 && !malos.length, '2 · en ' + n + ' combinaciones, cada entrega se celebra una vez, con un vecino libre (nunca uno trabado ni que espera a Juan) o solo' + (malos.length ? ': ' + malos.slice(0, 3).join(' | ') : ''));
  const par = (est) => REG.chocaPlan(ROL.filter((r, i) => est[i] === F), V(est)).map((c) => c.a + '-' + c.b + (c.juntos ? '*' : '')).join(' ');
  ok(par([L, L, F, L]) === '2-3' && par([L, L, L, F]) === '3-2' && par([L, L, F, D]) === '2-1', '2 · choca con el de su derecha; el último, con el de su izquierda; mejor uno despierto');
  ok(par([L, F, F, L]) === '1-2*' && par([F, L, F, L]) === '0-1 2-3' && par([F, F, F, F]) === '0-1* 2-3*' && par([L, X, F, X]) === '2--1', '2 · dos vecinos a la vez chocan entre ellos; si no son vecinos, dos choques; sin vecino libre, salta solo');
}

// 3. Cómo
{
  const malos = []; let peor = { cadena: 9, rebote: 9 };
  const PASOS = [[20, 12], [18, 12.4], [25.5, 12.4], [34, 12.4], [34 * 1.25, 12.4 * 1.25], [9, 3.2]];   // la fila de la isla y la barra, de la más apretada al iPad
  [['LLFL', [L, L, F, L]], ['FLLL', [F, L, L, L]], ['LFFL', [L, F, F, L]], ['FLFL', [F, L, F, L]], ['LXFX', [L, X, F, X]], ['FFFF', [F, F, F, F]]].forEach(([nom, est]) => PASOS.forEach(([paso, cara]) => {
    const plan = REG.chocaPlan(ROL.filter((r, i) => est[i] === F), V(est)), xs = [0, 1, 2, 3].map((i) => i * paso), M = REG.choca(plan, xs, { cara }), u = cara / 12, di = nom + ' a ' + paso + ' px';
    const en = (i, ms) => M.cuadros[i].reduce((a, c) => (Math.abs(c.offset * M.ms - ms) < Math.abs(a.offset * M.ms - ms) ? c : a));
    M.cuadros.forEach((cs, i) => {
      const a = cs[0], b = cs[cs.length - 1];
      if ([a.x, a.y, a.sx - 1, b.x, b.y, b.sx - 1].some((x) => Math.abs(x) > 0.01)) malos.push(di + ': ' + ROL[i] + ' no empieza o no termina en su sitio');
      if (cs.some((c) => ![c.x, c.y, c.sx, c.sy].every(isFinite) || c.sx < 0.75 || c.sx > 1.3 || c.y > 0.01)) malos.push(di + ': ' + ROL[i] + ' se deforma de más o se hunde');
      for (let k = 1; k < cs.length; k++) if (Math.hypot(cs[k].x - cs[k - 1].x, cs[k].y - cs[k - 1].y) > 0.11 * paso + 1.2 * u) { malos.push(di + ': ' + ROL[i] + ' da un salto'); break; }
      for (let k = 0; k < cs.length; k++) for (let j = i + 1; j < 4; j++) if (Math.abs(xs[j] + M.cuadros[j][k].x - xs[i] - cs[k].x) < 0.8 * cara) { malos.push(di + ': ' + ROL[i] + ' se encima con ' + ROL[j]); k = 1e9; break; }
    });
    if (M.toques.length !== plan.length) malos.push(di + ': ' + M.toques.length + ' destellos para ' + plan.length);
    M.toques.forEach((t, k) => {
      if (k && (t.ms - M.toques[k - 1].ms) / 0.6 < 1000 / 3) malos.push(di + ': destellos muy seguidos');
      if (t.b < 0) return;
      const d = Math.abs(xs[t.b] + en(t.b, t.ms).x - xs[t.a] - en(t.a, t.ms).x);
      if (d > 1.02 * cara || d < 0.85 * cara) malos.push(di + ': al chocar quedan a ' + d.toFixed(1) + ' px (miden ' + cara + ')');
      if (en(t.a, t.ms).y > -3.5 * u) malos.push(di + ': no chocan en lo alto');
      const s = Math.sign(xs[t.b] - xs[t.a]), pasa = (i, signo) => Math.max(...M.cuadros[i].filter((c) => c.offset * M.ms > t.ms).map((c) => c.x * signo));
      peor.rebote = Math.min(peor.rebote, pasa(t.a, -s) / u, pasa(t.b, s) / u);
    });
    if (plan.length === 1 && plan[0].b >= 0) [0, 1, 2, 3].filter((i) => i !== plan[0].a && i !== plan[0].b).forEach((i) => {
      const m = Math.max(...M.cuadros[i].map((c) => Math.abs(c.x))) / u; peor.cadena = Math.min(peor.cadena, m); if (m > 3) malos.push(di + ': ' + ROL[i] + ' se mueve de más sin haber chocado');
    });
    if (M.ms / 0.6 > (plan.length > 1 ? 1800 : 1400)) malos.push(di + ': dura ' + Math.round(M.ms / 0.6) + ' ms');
  }));
  ok(!malos.length, '3 · se tocan en lo alto sin encimarse, sin saltos, terminan justo en su sitio, en menos de 1,4 s (dos choques, 1,8 s) y con 3 destellos por segundo o menos' + (malos.length ? ': ' + [...new Set(malos)].slice(0, 5).join(' | ') : ''));
  ok(peor.rebote >= 0.6, '3 · el rebote: cada uno se pasa de su sitio y vuelve (' + peor.rebote.toFixed(2) + ' pt o más; Juan: «every bounce… a recoil»)');
  ok(peor.cadena >= 0.25, '3 · la cadena: los que no chocan también lo sienten, apenas (' + peor.cadena.toFixed(2) + ' pt o más; Juan: «a chain effect»)');
  const ipad = REG.choca([{ a: 2, b: 3 }], [0, 20, 40, 60], { cara: 12, salto: 3 }); ok(Math.min(...ipad.cuadros[2].map((c) => c.y)) >= -3.05, '3 · junto a la isla no sube más de lo que cabe');
}

// 4. La página
{
  const corre = (quieto) => {
    const anims = [], puestos = [];
    const el = (n) => ({ n, style: {}, setAttribute() {}, remove() { puestos.splice(puestos.indexOf(this), 1); }, animate(k, o) { const a = { n, k, o }; anims.push(a); return a; } });
    global.matchMedia = () => ({ matches: quieto }); global.document = { createElement: () => el('destello') };
    const caja = { firstChild: null, insertBefore: (s) => puestos.push(s) }; let fin = 0;
    const d = REG.chocar(ROL.map((r, i) => ({ mueve: el('m' + i), calma: el('c' + i), desde: i === 2 ? 'matrix(1, 0, 0, 1, 3, 0)' : null, x: i * 20 })), REG.chocaPlan(['navegador'], V([L, T, F, T])), { ms: (x) => x / 0.6, cara: 12, retraso: 50, caja, y: 80, colores: ['#1', '#2', '#3', '#4'], fin: () => { fin++; } });
    return { d, anims, puestos, fin: () => fin };
  };
  const a = corre(false), mueven = a.anims.filter((x) => /^m/.test(x.n)), calma = a.anims.filter((x) => /^c/.test(x.n)), gota = a.anims.filter((x) => x.n === 'destello');
  ok(a.d > 0 && mueven.length === 4 && mueven.every((x) => x.k.every((k) => igual(Object.keys(k).sort(), ['offset', 'scale', 'translate']))), '4 · solo mueve translate y scale: el dibujo de Los 4 no cambia (Decisión 200)');
  ok(igual(calma.map((x) => x.n), ['c2', 'c3']) && calma[0].k[0].transform.includes('matrix') && calma[1].k[0].offset > 0 && calma.every((x) => x.k[x.k.length - 1].offset < 1), '4 · los dos que chocan se aquietan desde donde iban y vuelven a su movimiento, sin saltar; los demás siguen en lo suyo');
  const antes = a.puestos.length; gota.forEach((g) => g.onfinish()); mueven[0].onfinish();
  ok(antes === 1 && !a.puestos.length && a.fin() === 1 && a.anims.every((x) => !x.o.iterations), '4 · un destello por choque, se quita solo y nada queda en bucle');
  const q = corre(true); ok(q.d === 0 && !q.anims.length && !q.puestos.length, '4 · con «reducir movimiento», quieto: ni salto ni destello');
  delete global.matchMedia; delete global.document;
  const INI = leer('alma/inicio.html'), ISLA = leer('js/alma-isla.js'), css = (INI.match(/\.los4-choca[^{]*\{[^}]*\}/g) || []).join('\n');
  ok([INI, ISLA].every((t) => /\.porChocar\(/.test(t) && /REG\.chocaPlan\(/.test(t) && /REG\.chocar\(/.test(t)), '4 · la barra (alma/inicio.html) y la isla (js/alma-isla.js) usan la misma pieza (AlmaIslaReglas): no copies el movimiento, llámala');
  ok(/pointer-events: none/.test(css) && !/blur|backdrop|animation/.test(css), '4 · el destello no tapa lo que se toca ni lleva desenfoque o bucle');
}
if (fallo) { console.log('Cómo celebran Los 4 al entregar lo eligió Juan (Decisión 270): corrige lo de arriba.'); process.exit(1); }
console.log('OK · Los 4 chocan los cinco una vez por entrega');
