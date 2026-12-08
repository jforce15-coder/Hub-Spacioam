/* La vara (Juan, 8-dic-2026, Q3 de specs/2026-12-08-mejora-continua: «El stop en la mejora lo define el resultado, hay que
   evaluar muchas cosas: efectividad, eficiencia, eficacia, calidad. Esto debe ser nuestro parámetro para elegir qué modelo
   usar y qué camino tomar»). Una sola función, sin red, que dice si una versión gana a otra. El orden:
    1. Eficacia: ¿logra el objetivo? (sí o no, o la parte lograda de 0 a 1). Si logra menos, pierde.
    2. Calidad: la nota del juez ciego. Nunca puede bajar: si baja, pierde.
    3. Eficiencia: con 1 y 2 iguales o mejores, gana la que usa menos costo, tiempo y pasos.
   Efectividad = pasa las tres: no pierde en ninguna y gana en alguna. Mejor calidad o eficacia que cuesta más no gana sola.
   La usan la prueba A/B, la compuerta del Equipo de ahorro y mejora continua y la elección de modelo o camino.
   Decisión 016 (docs/decisiones/016-la-vara.md) */
var VARA_TOL_ = { eficacia: 0.05, calidad: 0.5, eficiencia: 0.1 };

function varaNum_(x) { return x === '' || x == null || isNaN(Number(x)) ? null : Number(x); }
function varaEficacia_(x) { return x === true ? 1 : x === false ? 0 : varaNum_(x); }

/* vara_(antes, despues, tol?) con { eficacia, calidad, costo, ms, pasos } (lo que falta no cuenta) →
   { veredicto: 'gana' | 'empata' | 'pierde', por, efectiva } */
function vara_(a, b, tol) {
  a = a || {}; b = b || {};
  var t = { eficacia: VARA_TOL_.eficacia, calidad: VARA_TOL_.calidad, eficiencia: VARA_TOL_.eficiencia };
  Object.keys(tol || {}).forEach(function (k) { if (varaNum_(tol[k]) != null) t[k] = Number(tol[k]); });
  var r = function (v, por) { return { veredicto: v, por: por, efectiva: v === 'gana' }; };
  var ea = varaEficacia_(a.eficacia), eb = varaEficacia_(b.eficacia), de = ea != null && eb != null ? eb - ea : 0;
  if (ea != null && eb == null) return r('empata', 'falta medir si logra el objetivo');
  if (de < -t.eficacia) return r('pierde', 'eficacia: logra menos el objetivo');
  var qa = varaNum_(a.calidad), qb = varaNum_(b.calidad), dq = qa != null && qb != null ? qb - qa : 0;
  if (qa != null && qb == null) return r('empata', 'falta medir la calidad');
  if (dq < -t.calidad) return r('pierde', 'calidad: bajó');
  var mejor = [], peor = [];
  [['costo', 'menos costo', 'más costo'], ['ms', 'menos tiempo', 'más tiempo'], ['pasos', 'menos pasos', 'más pasos']].forEach(function (k) {
    var x = varaNum_(a[k[0]]), y = varaNum_(b[k[0]]);
    if (x == null || y == null || x <= 0) return;
    if (y <= x * (1 - t.eficiencia)) mejor.push(k[1]); else if (y >= x * (1 + t.eficiencia)) peor.push(k[2]);
  });
  var sube = de > t.eficacia ? 'eficacia: logra más el objetivo' : dq > t.calidad ? 'calidad: subió' : '';
  if (peor.length) return sube ? r('empata', sube + ', pero ' + peor.join(' y ') + ': no gana sola') : r('pierde', 'eficiencia: ' + peor.join(' y '));
  if (sube) return r('gana', sube + (mejor.length ? ' y ' + mejor.join(' y ') : ''));
  if (mejor.length) return r('gana', 'eficiencia: ' + mejor.join(' y ') + ', con la misma eficacia y calidad');
  return r('empata', 'igual en eficacia, calidad y eficiencia');
}

/* El stop de la mejora: dos revisiones seguidas sin ninguna versión que gane con la vara. `revisiones` en orden, cada una
   con { gano: true|false }. */
function varaParar_(revisiones) {
  var l = (Array.isArray(revisiones) ? revisiones : []).slice(-2);
  return l.length === 2 && l.every(function (x) { return x && x.gano === false; });
}
