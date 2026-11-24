/* ═══ UNA PREGUNTA, UNA VEZ (Juan, 23-nov-2026, issue #991) ═══════════════════════════════════════════════════════════
   Ese día Alma le preguntó a Juan por unos pagos; él respondió claro («O ISR también. Y todo lo que teníamos antes») y
   Alma volvió a hacerle la misma pregunta. Juan: «no tiene sentido lo que me estás preguntando y volviendo a preguntar lo
   mismo cuando yo te estoy dando una respuesta clara». Nada lo impedía: la regla de preguntar «solo ese dato» no decía
   que su respuesta lo cierra, y el código no miraba lo que Alma ya había preguntado.
   Aquí, en el bucle del agente (agente.js, opAgenteBucle_; vale en el chat, la app, WhatsApp, la calle y lo que la voz
   le pide a su sistema):
     1. al empezar el turno se guardan las preguntas que Alma hizo en sus 2 últimas respuestas (de los últimos 30 min);
     2. si la respuesta nueva trae una pregunta casi igual (mismas palabras de contenido), no sale: el modelo recibe una
        nota con lo que Juan ya contestó y vuelve a pensar UNA vez, con la respuesta tomada como dada. Una respuesta corta
        que suma («X también», «y todo lo de antes») se suma a lo anterior; «ya está», «ya lo pagué» lo da por hecho;
     3. si aun así la repite, sale como está (nunca se queda sin respuesta) y queda en el registro para revisarlo.
   Sin IA para detectarlo: solo palabras. Una pregunta de un dato distinto («¿qué día?» después de «¿cuál Gabriel?») no
   cuenta. */
var REPREG_MIN_ = 30, REPREG_PARECIDO_ = 0.6, REPREG_PALABRAS_MIN_ = 2;
var REPREG_VACIAS_ = ('que como cual cuales cuando donde quien quienes cuanto cuanta cuantos cuantas para por con sin del los las una uno unos unas ' +
  'esto esta este eso esa ese esos esas estos estas aqui alli ahi algo nada todo todos todas tambien solo mas menos muy ya aun asi pero porque ' +
  'te le les lo la me nos se mi mis tu tus su sus yo tu usted ustedes ella ellos el al de en a y o u e ni si no es son fue era hay ' +
  'quieres quiere quieras puedo puedes debo hago haga hace hacer hacemos dime digas decir confirmas confirma confirmame confirmar ' +
  'favor entonces bueno vale listo claro perfecto okay ok juan alma').split(' ');

function repregNorm_(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
/* Las preguntas de un texto: lo que va entre «¿» y «?» (o la frase que termina en «?»). */
function repregPreguntas_(texto) {
  var t = String(texto || ''), out = [], re = /[^.!?\n¿]*¿?[^.!?\n¿]*\?/g, m;
  while ((m = re.exec(t))) { var p = m[0].replace(/^[\s,;:—–-]+/, '').trim(); if (p.length > 3) out.push(p); }
  return out;
}
/* Palabras de contenido (sin las vacías ni las de 1-2 letras; «isr», «iva» sí cuentan). */
function repregPalabras_(t) {
  var vistas = {};
  return repregNorm_(t).split(' ').filter(function (w) {
    if (!w || vistas[w] || REPREG_VACIAS_.indexOf(w) >= 0 || (w.length < 3 && !/\d/.test(w))) return false;
    vistas[w] = 1; return true;
  });
}
/* ¿Es la misma pregunta? Coinciden al menos REPREG_PARECIDO_ de las palabras de la más corta (y 2 como mínimo). */
function repregParecida_(a, b) {
  var pa = repregPalabras_(a), pb = repregPalabras_(b);
  if (pa.length < REPREG_PALABRAS_MIN_ || pb.length < REPREG_PALABRAS_MIN_) return false;
  var raiz = function (w) { return w.length > 5 ? w.slice(0, 5) : w; };   // «pagaste» y «pagado», «pagos» y «pago»
  var rb = pb.map(raiz), comunes = pa.filter(function (w) { return rb.indexOf(raiz(w)) >= 0; }).length;
  return comunes >= REPREG_PALABRAS_MIN_ && comunes / Math.min(pa.length, pb.length) >= REPREG_PARECIDO_;
}
/* Paso 1: lo que Alma preguntó en sus 2 últimas respuestas (30 min) y lo que Juan contestó después. previos: los
   mensajes del chat único (de: 'yo' | 'alma'), del más viejo al más nuevo; texto: el mensaje de este turno. */
function repregContexto_(previos, texto, ahoraMs) {
  var corte = (ahoraMs || Date.now()) - REPREG_MIN_ * 60000, l = (previos || []).filter(function (m) { return m && new Date(m.ts).getTime() >= corte; });
  var preguntas = [], respuestas = [], almas = 0;
  for (var i = l.length - 1; i >= 0 && almas < 2; i--) {
    if (l[i].de === 'yo') { respuestas.unshift(String(l[i].texto || '')); continue; }
    almas++; repregPreguntas_(l[i].texto).forEach(function (p) { preguntas.push(p); });
  }
  if (!preguntas.length) return null;
  respuestas.push(String(texto || ''));
  return { preguntas: preguntas, respuesta: respuestas.filter(Boolean).join(' · ').replace(/\s+/g, ' ').slice(-600) };
}
/* Paso 2: la pregunta de la respuesta nueva que ya se hizo, o ''. */
function repregRepetida_(ctxRep, final) {
  if (!ctxRep || !ctxRep.preguntas || !ctxRep.preguntas.length) return '';
  var nuevas = repregPreguntas_(final);
  for (var i = 0; i < nuevas.length; i++) {
    for (var j = 0; j < ctxRep.preguntas.length; j++) if (repregParecida_(nuevas[i], ctxRep.preguntas[j])) return nuevas[i];
  }
  return '';
}
/* La nota con que el modelo vuelve a pensar (no la ve Juan). */
function repregNota_(pregunta, respuesta) {
  return '(Sistema: esa pregunta ya la hiciste («' + String(pregunta).slice(0, 200) + '») y ya te respondió: «' + String(respuesta || '').slice(0, 600) +
    '». Tómala como respuesta: no la repitas ni la pidas con otras palabras. Si suma («X también», «y todo lo de antes»), súmalo a lo anterior; ' +
    'si dice que ya está hecho o pagado, dalo por hecho. Avanza con eso y di solo el resultado. Pregunta solo si falta un dato distinto, en una frase.)';
}
