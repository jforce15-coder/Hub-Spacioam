/* La vara (Juan, 8-dic-2026): «No solo tomar una decisión basada o en precio o en calidad: eficacia, efectividad,
   eficiencia y calidad en su conjunto deben tener un [puntaje]… con diferentes pesos; lo que más pesa es el resultado
   final, la calidad… Tú determinas los pesos.» Una sola función, sin red, que pone a cada versión un puntaje de 0 a 100
   (el puntaje de la vara) y dice cuál gana. La usan la prueba A/B, la compuerta del Equipo de ahorro y mejora continua,
   el reemplazo de Macros y la elección de modelo o camino.
   Las cuatro partes (cada una de 0 a 100) y su peso:
     Calidad      40  la nota del juez ciego.
     Eficacia     25  ¿logra el objetivo? (0 a 1, o sí/no).
     Efectividad  20  lo logra siempre y sin retoques: 100 − % de errores − % que hubo que corregir.
     Eficiencia   15  relativa entre las dos: la más barata, rápida o corta tiene 100; la otra 100 × raíz(barata / cara),
                      en promedio de costo, tiempo y pasos (1,3 veces ≈ 88 · el doble ≈ 71 · el triple ≈ 58).
   Lo que no se mide en las dos no cuenta y su peso se reparte entre lo demás.
   Las guardas: una versión con eficacia menor que 0,5, o con calidad más de 10 puntos por debajo de la otra, pierde
   aunque su puntaje sea alto (no se gana barato sin lograr el objetivo).
   La decisión, con la diferencia de puntaje:
     5 o más       gana la de más puntaje (el precio ya pesa adentro).
     menos de 1    empate práctico: gana la más barata (misma calidad y resultado pero el doble de caro: la barata).
     de 1 a 5      si la de más puntaje no cuesta más: gana. Si cuesta más, pero menos de 1,5 veces: gana (30 % más por
                   una versión mejor, sí). Si cuesta 1,5 veces o más: «cerrada», y se le pregunta al principal A o B
                   (varaPreguntar_): ligeramente mejor pero 3 veces más cara.
   Decisión 020 (docs/decisiones/020-la-vara-con-puntaje.md) */
var VARA_ = {
  pesos: { calidad: 40, eficacia: 25, efectividad: 20, eficiencia: 15 },
  gana: 5,           // puntos de diferencia para ganar sin mirar el precio
  empate: 1,         // menos de esto es un empate práctico: gana la más barata
  cara: 1.5,         // con una diferencia de 1 a 5 puntos, la mejor que cuesta esto o más veces que la otra: cerrada
  eficaciaMin: 0.5,  // guarda: con menos eficacia pierde
  calidadBaja: 10    // guarda: si su calidad está más de esto por debajo de la otra, pierde
};
var VARA_PARTES_ = ['calidad', 'eficacia', 'efectividad', 'eficiencia'];

function varaNum_(x) { return x === '' || x == null || x === true || x === false || isNaN(Number(x)) ? null : Number(x); }
function varaEficacia_(x) { return x === true ? 1 : x === false ? 0 : varaNum_(x); }
function varaRedondo_(x) { return Math.round(x * 10) / 10; }
function varaComa_(x) { return String(x).replace('.', ','); }

/* La efectividad de una versión: 100 − errores − lo que hubo que corregir (fracciones de 0 a 1); null si no se midió. */
function varaEfectividad_(v, otra) {
  var r = 100, hay = false;
  ['errores', 'corregir'].forEach(function (k) { var x = varaNum_(v[k]), y = varaNum_(otra[k]); if (x != null && y != null) { r -= 100 * x; hay = true; } });
  return hay ? Math.max(0, Math.min(100, r)) : null;
}
/* La eficiencia de las dos, relativa: { a, b } de 0 a 100 o null si no hay costo, tiempo ni pasos en las dos. */
function varaEficiencia_(a, b) {
  var sa = 0, sb = 0, n = 0;
  ['costo', 'ms', 'pasos'].forEach(function (k) {
    var x = varaNum_(a[k]), y = varaNum_(b[k]);
    if (x == null || y == null || x <= 0 || y <= 0) return;
    var p = 100 * Math.sqrt(Math.min(x, y) / Math.max(x, y));
    sa += x <= y ? 100 : p; sb += y <= x ? 100 : p; n++;
  });
  return n ? { a: sa / n, b: sb / n } : null;
}

/* vara_(a, b) con { calidad (0-100), eficacia (0-1 o sí/no), errores y corregir (0-1), costo, ms, pasos, nombre?, precio? }
   (lo que falta no cuenta). Dice cómo le va a b (la nueva o la otra) contra a →
   { veredicto: 'gana' | 'pierde' | 'empata' | 'cerrada', por, efectiva, puntajeA, puntajeB, desglose: { parte: { a, b, peso } },
     pregunta? (con «cerrada»: { texto, a, b }) }. */
function vara_(a, b) {
  a = a || {}; b = b || {};
  var ea = varaEficacia_(a.eficacia), eb = varaEficacia_(b.eficacia), qa = varaNum_(a.calidad), qb = varaNum_(b.calidad);
  var sub = { calidad: [qa, qb], eficacia: [ea == null ? null : 100 * ea, eb == null ? null : 100 * eb],
    efectividad: [varaEfectividad_(a, b), varaEfectividad_(b, a)] };
  var ef = varaEficiencia_(a, b); sub.eficiencia = ef ? [ef.a, ef.b] : [null, null];
  var desglose = {}, pa = 0, pb = 0, w = 0;
  VARA_PARTES_.forEach(function (k) { if (sub[k][0] != null && sub[k][1] != null) w += VARA_.pesos[k]; });
  VARA_PARTES_.forEach(function (k) {
    var x = sub[k][0], y = sub[k][1]; if (x == null || y == null) return;
    var p = VARA_.pesos[k] / w; pa += p * x; pb += p * y;
    desglose[k] = { a: varaRedondo_(x), b: varaRedondo_(y), peso: Math.round(100 * p) };
  });
  pa = varaRedondo_(pa); pb = varaRedondo_(pb);
  var r = function (v, por, extra) { return Object.assign({ veredicto: v, por: por, efectiva: v === 'gana', puntajeA: pa, puntajeB: pb, desglose: desglose }, extra || {}); };
  var gana = function (quien, por) { return r(quien === 'b' ? 'gana' : 'pierde', por); };
  if (ea != null && eb == null) return r('empata', 'falta medir si logra el objetivo');
  if (qa != null && qb == null) return r('empata', 'falta medir la calidad');
  if (!w) return r('empata', 'no hay nada medido en las dos');
  /* Las guardas: lograr el objetivo y no bajar la calidad van antes que el puntaje. */
  var bajaA = ea != null && ea < VARA_.eficaciaMin, bajaB = eb != null && eb < VARA_.eficaciaMin;
  if (bajaA !== bajaB) return gana(bajaA ? 'b' : 'a', 'la otra no logra el objetivo (eficacia menor que ' + VARA_.eficaciaMin + ')');
  if (qa != null && qb != null && Math.abs(qa - qb) > VARA_.calidadBaja) return gana(qb > qa ? 'b' : 'a', 'la calidad de la otra está más de ' + VARA_.calidadBaja + ' puntos abajo');
  var d = varaRedondo_(pb - pa), dif = Math.abs(d), mejor = d > 0 ? 'b' : 'a', peor = mejor === 'b' ? 'a' : 'b';
  var pts = 'puntaje ' + (mejor === 'b' ? varaComa_(pb) + ' contra ' + varaComa_(pa) : varaComa_(pa) + ' contra ' + varaComa_(pb));
  /* La más cara: por el costo si está en las dos; si no, la menos eficiente. */
  var ca = varaNum_(a.costo), cb = varaNum_(b.costo), veces = ca > 0 && cb > 0 ? Math.max(ca, cb) / Math.min(ca, cb) : null;
  var cara = veces != null ? (ca > cb ? 'a' : cb > ca ? 'b' : '') : ef && Math.abs(ef.a - ef.b) > 1e-9 ? (ef.a < ef.b ? 'a' : 'b') : '';
  if (dif >= VARA_.gana) return gana(mejor, pts);
  if (dif < VARA_.empate) return cara ? gana(cara === 'a' ? 'b' : 'a', 'empate práctico (' + pts + '): gana la más barata') : r('empata', 'mismo puntaje (' + varaComa_(pa) + ')');
  if (cara !== mejor) return gana(mejor, pts + (cara ? ', y es la más barata' : ', al mismo precio'));
  if (veces == null || veces < VARA_.cara) return gana(mejor, pts + (veces != null ? ', y cuesta solo ' + varaVeces_(veces) + ' más' : ''));
  var v = r('cerrada', 'muy cerrada (' + pts + ') y la mejor cuesta ' + varaVeces_(veces) + ' más');
  v.pregunta = varaPregunta_(a, b, desglose, cara);
  return v;
}
function varaVeces_(x) { return String(Math.round(x * 10) / 10).replace('.', ',') + ' veces'; }
/* Las dos opciones de la pregunta, simples: «A: <nombre> — <qué gana> · <cuánto cuesta>» (la raya separa el título del
   botón de su detalle, uiOpcion_). */
function varaPregunta_(a, b, desglose, cara) {
  var gana = { calidad: 'mejor calidad', eficacia: 'logra más el objetivo', efectividad: 'menos retoques' };
  var linea = function (letra, v, yo, otro) {
    var dif = function (k) { return desglose[k] ? desglose[k].peso * (desglose[k][yo] - desglose[k][otro]) : 0; };
    var mas = Object.keys(gana).filter(function (k) { return desglose[k] && desglose[k][yo] - desglose[k][otro] >= 2; })
      .sort(function (i, j) { return dif(j) - dif(i); }).map(function (k) { return gana[k]; });
    if (mas.length > 1) mas = [mas.slice(0, -1).join(', ') + ' y ' + mas[mas.length - 1]];
    var ca = varaNum_(a.costo), cb = varaNum_(b.costo), veces = ca > 0 && cb > 0 ? Math.max(ca, cb) / Math.min(ca, cb) : null;
    var ma = varaNum_(a.ms), mb = varaNum_(b.ms), rapida = ma > 0 && mb > 0 && (yo === 'a' ? ma < mb : mb < ma);
    var mas_ = veces && cara === yo ? varaVeces_(veces) + ' más' : '';
    var cuesta = v.precio ? 'cuesta ' + v.precio + (mas_ ? ' (' + mas_ + ')' : '') : mas_ ? 'cuesta ' + mas_ : cara === yo ? 'cuesta más' : 'la más barata' + (rapida ? ' y más rápida' : '');
    return letra + ': ' + String(v.nombre || (letra === 'A' ? 'La de ahora' : 'La nueva')) + ' — ' + (mas.length ? mas[0] : 'resultado un poco menor') + ' · ' + cuesta;
  };
  return { texto: '¿Prefieres A o B?', a: linea('A', a, 'a', 'b'), b: linea('B', b, 'b', 'a') };
}

/* El stop de la mejora: dos revisiones seguidas sin ninguna versión que gane con la vara. `revisiones` en orden, cada una
   con { gano: true|false }. */
function varaParar_(revisiones) {
  var l = (Array.isArray(revisiones) ? revisiones : []).slice(-2);
  return l.length === 2 && l.every(function (x) { return x && x.gano === false; });
}

/* ── «Cerrada»: la pregunta al principal ─────────────────────────────────────────────────────────────────────────────
   UNA tarjeta en el Centro de mando con dos opciones («A: … » / «B: …»), por el camino de siempre (pendAvisar_ con una
   tarjeta de pregunta: se contesta en un toque o con la voz; la letra de cada botón la pone la tarjeta). Una sola por clave: si ya está abierta, no se repite; si ya
   respondió, no se vuelve a preguntar. La respuesta (pendResponder_ → varaRespondida_) queda en VARA_RESPUESTAS y vuelve a
   quien preguntó: cada uno la lee con varaRespuesta_(clave) en su siguiente vuelta.
   o: { clave ('pab:resumir_dia', 'gasto:<repo>#<n>', 'macro:<id>'), quien (quién pregunta, simple), titulo, v (vara_
   cerrada), proyecto? } → { ok, id?, ya?: 'abierta' | 'respondida', eleccion? }. */
var VARA_RESP_PROP_ = 'VARA_RESPUESTAS', VARA_RESP_MAX_ = 60;
function varaRespuestas_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(VARA_RESP_PROP_) || '{}') || {}; } catch (e) { return {}; } }
function varaRespuesta_(clave) { var x = varaRespuestas_()[String(clave || '')]; return x && /^[AB]$/.test(x.eleccion) ? x.eleccion : ''; }
function varaPreguntar_(o) {
  o = o || {}; var clave = String(o.clave || ''), v = o.v || {};
  if (!clave || v.veredicto !== 'cerrada' || !v.pregunta) return { ok: false, error: 'solo se pregunta una decisión cerrada, con su clave' };
  var ya = varaRespuesta_(clave); if (ya) return { ok: true, ya: 'respondida', eleccion: ya };
  var abierta = pendFilas_().filter(function (x) {
    if (String(x.origen) !== 'vara' || String(x.estado) !== 'abierto') return false;
    try { return JSON.parse(x.tarjeta || '{}').vara === clave; } catch (e) { return false; }
  })[0];
  if (abierta) return { ok: true, ya: 'abierta', id: String(abierta.id) };
  var jefe = chatPrincipal_(); if (!jefe) return { ok: false, error: 'sin administrador principal' };
  var titulo = String(o.titulo || 'Dos versiones'), quien = String(o.quien || 'el equipo');
  var cuerpo = 'Las dos versiones de «' + titulo + '» quedaron muy parejas con la vara (' + varaComa_(v.puntajeA) + ' y ' + varaComa_(v.puntajeB) +
    ' de 100), pero una cuesta mucho más. ¿Prefieres A o B?\n' + v.pregunta.a + '\n' + v.pregunta.b + '\n\nTu respuesta vuelve a ' + quien + '.';
  var hecho = pendAvisar_(jefe, cuerpo, { origen: 'vara', push: true, clasif: { tipo: 'atencion', area: 'proposito', proyecto: String(o.proyecto || 'Alma › Mejora continua'),
    titulo: tituloCorto_('¿A o B? · ' + titulo, 100), resumen: ('Muy parejas, una cuesta mucho más. ' + v.pregunta.a + ' / ' + v.pregunta.b).slice(0, 300),
    aviso: 'Las dos versiones de ' + titulo + ' quedaron muy parejas y una cuesta mucho más: ¿prefieres A o B?', importancia: 2,
    tarjeta: { tipo: 'pregunta', opciones: [v.pregunta.a, v.pregunta.b].map(function (t) { return t.replace(/^[AB]: /, ''); }), vara: clave, quien: quien }, acciones: [] } });
  return hecho ? { ok: true } : { ok: false, error: 'no se pudo dejar la tarjeta' };
}
/* La respuesta del principal a una tarjeta de la vara (pendResponder_): A o B (el toque trae la opción exacta; si la
   escribe o la dice, «la A», «opción B», «B: …»). La guarda para quien preguntó y cierra la tarjeta. */
function varaRespondida_(ses, x, texto, accion) {
  var tj = {}; try { tj = JSON.parse(x.tarjeta || '{}') || {}; } catch (e) {}
  var n = accion && accion.context && String(accion.context.id) === String(x.id) ? Number(accion.context.opcion) : 0;
  var m = /^\s*(?:la|opci[oó]n)?\s*([ab])\s*(?:[:.)·,]|$)/i.exec(String(texto || '')), el = n === 1 ? 'A' : n === 2 ? 'B' : m ? m[1].toUpperCase() : '';
  if (!el || !tj.vara) return { ok: false, error: 'Dime A o B.' };
  var p = PropertiesService.getScriptProperties(), todas = varaRespuestas_();
  todas[tj.vara] = { eleccion: el, ts: Date.now() };
  var claves = Object.keys(todas).sort(function (i, j) { return todas[j].ts - todas[i].ts; }).slice(0, VARA_RESP_MAX_), queda = {};
  claves.forEach(function (k) { queda[k] = todas[k]; });
  p.setProperty(VARA_RESP_PROP_, JSON.stringify(queda));
  try { pendResolver_(ses, String(x.id), {}); } catch (e) { console.error('varaRespondida_: ' + e); }
  return { ok: true, a: 'alma', respuesta: 'Listo: elegiste la ' + el + '. Se lo paso a ' + String(tj.quien || 'quien preguntó') + '.' };
}
