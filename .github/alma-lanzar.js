/* LANZAR A ALMA (Juan, 28-dic-2026): hacia arriba, voz; hacia abajo, texto; en pantalla completa, hacia abajo, la caja de escribir.
   Decisión 227 (docs/decisiones/227-alma-expandida.md). Corre las funciones puras de js/sa-nav.js, sin navegador:
   1. Corto rebota, largo queda, y la raya es la misma del zoom. Un tirón corto y rápido cuenta; un roce, no.
   2. Un dedo que cambia de idea: volver al centro, irse de lado o pasar de arriba abajo antes de soltar.
   3. De lado es de la esfera y nunca se vuelve un lanzamiento; lo que no se puede ahora cede poquito y rebota.
   4. HACIA ABAJO NUNCA CUELGA: ni la piedra, ni el botón minimizado, ni la cabeza del chat; el anillo pide dos seguidos.
   La parte con navegador es .github/alma-expandida-navegador.js.   node .github/alma-lanzar.js [raíz] */
const fs = require('fs'), path = require('path');
const RA = process.argv[2] || path.join(__dirname, '..'), NAV = fs.readFileSync(path.join(RA, 'js/sa-nav.js'), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=js/sa-nav.js::' + m); fallo = 1; } };
const T = JSON.parse(fs.readFileSync(path.join(RA, 'ds/tokens/roca.json'), 'utf8')).expandida;
const cuerpo = (n) => { const i = NAV.indexOf('function ' + n + '('); if (i < 0) return ''; let k = NAV.indexOf('{', i), c = 0; for (; k < NAV.length; k++) { if (NAV[k] === '{') c++; else if (NAV[k] === '}' && --c === 0) break; } return NAV.slice(i, k + 1); };
const F = new Function(['rocaLanzaDe', 'rocaLanzaMueve', 'rocaLanzaSuelta'].map(cuerpo).join('\n') + '; return { de: rocaLanzaDe, mueve: rocaLanzaMueve, suelta: rocaLanzaSuelta };')();
const H = 844, Y = 330, QUIETA = { arriba: true, abajo: true }, LLAMADA = { arriba: false, abajo: true }, LLENA = { arriba: false, abajo: true };
/* puntos: [[dx, dy, ms], …] desde el toque; pausa: el dedo quieto antes de soltar */
function dedo(puntos, si, o) {
  o = o || {}; const g = F.de(T, o.H || H, o.y || Y); let t = 0, a = [0, 0], golpes = 0, ys = [];
  const va = (dx, dy, dt) => { t += dt; F.mueve(T, g, dx, dy, t, si || QUIETA); if (g.golpe) golpes++; ys.push(g.y); };
  for (const [dx, dy, ms] of puntos) { const n = Math.max(2, Math.round(ms / 16)); for (let i = 1; i <= n; i++) va(a[0] + (dx - a[0]) * i / n, a[1] + (dy - a[1]) * i / n, ms / n / 1000); a = [dx, dy]; }
  if (o.pausa !== 0) for (let i = 0; i < 12; i++) va(a[0], a[1], .016);
  return { s: F.suelta(T, g), g, golpes, ys };
}
/* 1 */
ok(dedo([[0, -50, 200]]).s === 0 && dedo([[0, 50, 200]]).s === 0, '1 · corto, arriba o abajo: rebota y no pasa nada');
ok(dedo([[0, -160, 300]]).s === -1 && dedo([[4, 160, 300]]).s === 1, '1 · largo: arriba voz, abajo texto');
ok(dedo([[0, 150, 260]], LLAMADA).s === 1 && dedo([[0, 45, 200]], LLAMADA).s === 0, '1 · en la llamada, hacia abajo: largo escribe, corto rebota');
ok(dedo([[0, -160, 300]]).golpes === 1, '1 · un solo toquecito al pasar la raya');
ok(dedo([[0, 60, 80]], null, { pausa: 0 }).s === 1 && dedo([[0, 22, 40]], null, { pausa: 0 }).s === 0, '1 · un tirón corto y rápido cuenta; un roce, no');
{ const y = dedo([[0, 200, 400]]).ys, uno = dedo([[0, 40, 200]]).g.y; ok(Math.abs(uno - 40) < .5 && y.every((v, i) => !i || v >= y[i - 1] - 1e-9) && y[y.length - 1] < 200 && y[y.length - 1] > T.lanzar.libre_px, '1 · sigue al dedo 1 a 1 y luego pesa, sin saltos'); }
ok(dedo([[0, 55, 200]], null, { y: 800 }).s === 1 && dedo([[0, 24, 200]], null, { y: 800 }).s === 0, '1 · con Alma en la esquina de abajo alcanza el sitio que hay hasta el borde');
{ const r = dedo([[0, 60, 80]], null, { pausa: 0 }); ok(F.suelta(T, r.g, r.g.t + .02) === 1 && F.suelta(T, r.g, r.g.t + .3) === 0, '1 · si el dedo se para antes de soltar, ya no es un tirón'); }
/* 2 */
ok(dedo([[0, -160, 300], [0, -30, 250]]).s === 0 && dedo([[0, 160, 300], [0, 10, 250]]).s === 0, '2 · se arrepiente y vuelve al centro: no pasa nada');
ok(dedo([[0, -160, 300], [0, 160, 500]]).s === 1 && dedo([[0, 160, 300], [0, -160, 500]]).s === -1, '2 · cambia de arriba abajo antes de soltar: manda donde soltó');
ok(dedo([[0, 130, 300], [190, 130, 300]]).s === 0, '2 · se va de lado antes de soltar: no pasa nada');
{ const g = dedo([[0, 101, 300]]); let c = 0; for (let i = 0; i < 20; i++) { F.mueve(T, g.g, 0, i % 2 ? 100 : 103, 10 + i * .016, QUIETA); if (g.g.golpe) c++; } ok(c <= 1, '2 · no tiembla sobre la raya'); }
/* 3 */
ok(['h'].includes(dedo([[60, 8, 150], [60, 170, 300]]).g.eje) && dedo([[60, 8, 150], [60, 170, 300]]).s === 0, '3 · empezó de lado (la esfera): ya no es un lanzamiento');
ok(dedo([[9, 9, 100]]).g.eje === '' && dedo([[2, -12, 60]]).g.eje === '', '3 · un toque que tiembla sigue siendo un toque');
{ const r = dedo([[0, -200, 300]], LLAMADA); ok(r.s === 0 && !r.golpes && Math.abs(r.g.y) <= 22, '3 · en la llamada, hacia arriba (ya estás hablando): cede poquito y rebota'); }
ok(dedo([[0, -200, 300]], LLENA).s === 0 && dedo([[0, 200, 300]], LLENA).s === 1, '3 · en pantalla completa, solo hacia abajo');
/* 4 */
const piedra = cuerpo('bindStone'), tira = cuerpo('pullMove'), anillo = cuerpo('anilloSwipe');
ok(!/\bsEnd\b/.test(NAV) && (piedra.match(/almaEnd\(/g) || []).length === 1 && /if \(qt === "colgar"\) almaEnd\(false\)/.test(piedra), '4 · en la piedra solo un toque cuelga: ningún deslizamiento');
ok(!/almaEnd\(/.test(cuerpo('lanzaHace') + cuerpo('lanzaSuelta') + cuerpo('lanzaMueve')), '4 · lanzarla nunca cuelga');
ok(/AL\.min && v\[1\] > -\.3 && along < -PULL_MIN/.test(tira), '4 · el botón minimizado abajo no cuelga al jalarlo hacia abajo');
ok(/if \(enLlamada\(\)\) almaChat\(false\); else almaEnd\(false\);/.test(NAV), '4 · bajar la cabeza del chat con una llamada viva vuelve a la llamada, no la cuelga');
{ const o = { fin: 0 }, D = new Function('o', 'var RING = {}, AL = { on: true }, st = { S: 1 }, ROCA = { expandida: o.T }, Date = { now: function () { return o.t; } }; function activity() {} function status() {} function setTimeout() {} function almaEnd() { o.fin++; } function minimizarEn() {}' + anillo + '; return anilloSwipe;')(Object.assign(o, { T, t: 1e6 }));
  D('down'); const uno = o.fin; o.t += 9000; D('down'); const lejos = o.fin; o.t += 800; D('down'); ok(uno === 0 && lejos === 0 && o.fin === 1, '4 · con el anillo, uno hacia abajo no cuelga; dos seguidos, sí'); }
process.exit(fallo);
