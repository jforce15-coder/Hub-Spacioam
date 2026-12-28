/* APRENDER, LAS REGLAS DE LA PRÁCTICA (Juan, 28-dic-2026: «Me gusta mucho el tema de que te espera si te equivocas y que puedes
   repetir»; Decisión 229 (docs/decisiones/229-aprender-piano.md)). Corre la lógica de verdad (js/aprender-reglas.js) con las canciones de verdad (js/aprender-canciones.js):
   1. Modo espera: el tiempo pasa y la clase NO cruza la nota que falta; una nota equivocada no avanza.
   2. Un acorde pide todas sus notas (juntas con los dedos; una por una por el micrófono).
   3. Tocar antes de que la nota llegue vale: la clase alcanza a la persona.
   4. El tramo se repite de inicio a fin y cuenta las vueltas; sin repetir, termina y dice qué compás practicar.
   5. Las manos: solo cuentan las elegidas. 6. Las canciones: compases completos, dominio público y dentro de un piano de 49 teclas.
   7. La perspectiva: la homografía lleva cada esquina a su lugar (error menor de 0,001 px).
   node .github/aprender-reglas.js */
const path = require('path'), R = path.join(__dirname, '..'); let fallo = 0;
const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
['aprender-escena.js', 'aprender-canciones.js', 'aprender-reglas.js'].forEach((f) => require(path.join(R, 'js', f)));
const A = window.Aprender, oda = A.canciones[0], pasa = (p, s) => { let r = null; for (let i = 0; i < s * 60; i++) r = p.avanzar(1 / 60) || r; return r; };
{
  const p = new A.Practica(oda, { manos: 'D', vel: 1 }); pasa(p, 60);
  ok(p.pos === 0 && p.gi === 0 && p.esperando, 'Modo espera: un minuto sin tocar y la clase sigue en la primera nota');
  const r = p.tocar(62, 0, 'pantalla'); pasa(p, 5); ok(r.mal && p.gi === 0 && p.pos === 0, 'una nota equivocada no avanza (y queda anotada en su compás)');
  ok(p.tocar(64, 0, 'pantalla').completo && p.gi === 1, 'la correcta sí avanza'); pasa(p, 5); ok(p.pos === 1 && p.esperando, '…hasta la siguiente, y ahí espera otra vez');
}
{
  const p = new A.Practica(oda, { manos: 'I', vel: 1 }); pasa(p, 3);
  ok(!p.tocar(48, 0, 'mic').completo && p.gi === 0, 'acorde: con una sola nota no pasa'); ok(p.tocar(55, 9000, 'mic').completo && p.gi === 1, 'por el micrófono, las del acorde pueden llegar una por una');
  const q = new A.Practica(oda, { manos: 'I', vel: 1 }); pasa(q, 3); q.tocar(48, 0, 'pantalla', {}); ok(!q.tocar(55, 3000, 'pantalla', { 55: 1 }).completo, 'con los dedos, dos notas separadas 3 segundos no son un acorde'); ok(q.tocar(48, 3100, 'pantalla', { 55: 1, 48: 1 }).completo, '…y juntas, sí');
}
{ const p = new A.Practica(oda, { manos: 'D', vel: .5 }); ok(p.pos < 0 && p.tocar(64, 0, 'midi').completo, 'tocar antes de que llegue vale'); pasa(p, 1); ok(p.pos > 0, 'y la clase alcanza a la persona'); }
{
  const p = new A.Practica(oda, { manos: 'D', vel: 1, a: 3, b: 5, repetir: true }), notas = p.grupos.map((g) => g.notas[0].m); ok(notas.length === 7 && p.grupos[0].b === 3 && p.grupos[6].b === 4, 'el tramo trae solo los compases 4 y 5');
  let v = 0; for (let k = 0; k < 3; k++) { notas.forEach((m) => p.tocar(m, 0, 'pantalla')); const r = pasa(p, 6); if (r && r.vuelta) v = r.vuelta; } ok(v === 3 && p.vueltas === 3 && p.gi === 0, 'el tramo se repite solo y cuenta las vueltas');
}
{
  const p = new A.Practica(oda, { manos: 'D', vel: 1 }); p.grupos.slice().forEach((g) => { if (g.b === 6) { p.tocar(30, 0, 'mic'); p.tocar(31, 0, 'mic'); } p.tocar(g.notas[0].m, 0, 'mic'); }); const r = pasa(p, 30), s = p.resumen();
  ok(r.fin && s.peor === 6 && s.a === 5 && s.b === 8, 'al terminar dice qué compás practicar (el 7) y propone repetir del 6 al 8'); ok(s.toques === p.grupos.length && s.primera < s.toques, 'cuenta cuántas salieron a la primera');
  const q = new A.Practica(oda, { manos: 'D', vel: 1 }); q.grupos.slice().forEach((g) => q.tocar(g.notas[0].m, 0, 'mic')); pasa(q, 30); ok(q.resumen().peor === null, 'si todo salió bien, no inventa un compás');
}
{ const p = new A.Practica(oda, { manos: 'D', vel: 1, modo: 'ritmo' }); pasa(p, 6); ok(p.gi > 3 && p.pos > 3, 'A ritmo: no espera, y lo que se pasó cuenta para el resumen'); }
A.canciones.forEach((c) => {
  ok(c.notas.every((n) => n.t >= 0 && n.t + n.d <= c.total + 1e-6) && c.I.length === c.D.length, c.t + ': ' + c.compases + ' compases completos en las dos manos');
  ok(c.murio === 0 ? +c.an < 1850 : new Date().getFullYear() - c.murio > 100, c.t + ' (' + c.au + ', ' + c.an + '): la composición está en dominio público');
  ok(!A.faltan(c, '2', 36, 84).length, c.t + ': cabe en un piano de 49 teclas'); const g = A.grupos(c, '2', 0, c.total); ok(g.every((q) => new Set(q.notas.map((n) => n.m)).size === q.notas.length), c.t + ': las dos manos nunca piden la misma tecla a la vez');
});
{
  let peor = 0; const S = [[0, 0], [1600, 0], [1600, 820], [0, 820]]; [[[120, 90], [900, 140], [870, 600], [90, 520]], [[10, 10], [380, 60], [350, 300], [40, 330]]].forEach((q) => { const h = A.homo(S, q); S.forEach((p, i) => { const r = A.por(h, p); peor = Math.max(peor, Math.hypot(r[0] - q[i][0], r[1] - q[i][1])); }); }); ok(peor < 1e-3, 'la perspectiva lleva las 4 esquinas a su lugar (peor error ' + peor.toExponential(1) + ' px)');
  ok(A.convexa([[0, 0], [1, 0], [1, 1], [0, 1]]) && !A.convexa([[0, 0], [1, 1], [1, 0], [0, 1]]), 'una zona cruzada no se acepta');
}
ok(A.piano(21, 108).teclas === 88 && A.piano(36, 84).conocido && !A.piano(40, 90).conocido && A.piano(40, 90).teclas === 51, 'cualquier tamaño de piano: los conocidos y cualquier otro');
{ const v = A.ventana(66, 79, 8); ok(!A.negra(v[0]) && !A.negra(v[1]) && v[0] <= 66 && v[1] >= 79, 'el teclado de la pantalla empieza y termina en blanca y cubre la canción'); }
process.exit(fallo);
