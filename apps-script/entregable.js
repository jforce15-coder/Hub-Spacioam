/* ═══ EL ENTREGABLE DEL PEDIDO: ALMA RAZONA SI ALGO SALE (Juan, 6-dic-2026) ═══════════════════════════════════════════════
   «Cualquier palabra vale: claro, sí, está bien, que sea similar o que implique lo mismo. Pero en este caso no era ni
   siquiera necesaria una verificación, porque en la solicitud nosotros específicamente estamos pidiendo "envía un
   mensaje". […] Tenemos que entender cuál es el entregable: si el entregable es el envío o el entregable es la redacción.»
   Y después: «el problema no es la lista, es un problema de razonamiento».
   Lo que pasó (6-dic, dos llamadas): Juan dictó un mensaje para una huésped pidiendo que se lo explicaran, la voz preguntó
   «¿Quieres que lo envíe ahora?» antes de pasarlo y el juez (una lista de palabras de sí) lo dejó como borrador; en la
   segunda llamada su orden al final de la frase tampoco contaba (#1388). Es la segunda corrección del mismo tipo (la
   primera, el 2-dic: «LA ORDEN SIGUE VIVA», envioconfirma.js).
   Ahora decide el modelo rápido RAZONANDO con tres criterios, no con listas de palabras ni de acciones
   (ENTREGABLE_SYSTEM_): 1) ¿qué quiere Juan como resultado final: que algo le llegue a alguien (envío), tener un texto
   (redacción), saber algo (consulta) u otra cosa?; 2) ¿hacerlo gasta dinero o créditos, o no se puede deshacer? (solo
   entonces pide su sí); 3) ¿después lo retiró o lo cambió? Lee la conversación (lo que dijo Juan y lo que le dijo Alma),
   no solo la última frase. Su razonamiento corto queda en la traza (robot envio_juez_traza) para revisar las malas.
   Las reglas viejas (envioTurnoConfirma_, envioconfirma.js) quedan SOLO de red si el modelo no contesta o está apagado
   (propiedad ENTREGABLE_MODELO = 0): una pregunta nunca envía, una orden clara envía y lo demás pregunta «¿Lo envío?».
   Decisión 012 (docs/decisiones/012-entregable-envio-o-redaccion.md).
   Cuarto criterio, la prisa (Juan, 6-dic-2026, ventana para deshacer): lo que sale espera 2 min para poder deshacerlo; si
   Juan pidió explícitamente que salga ya («mándalo ya mismo», «sin esperar», «es urgente»), el modelo lo razona y da ya =
   true, y sale en el momento (envioespera.js). La red de reglas nunca da ya: espera. Decisión 013 (docs/decisiones/013-ventana-para-deshacer.md).
   Check: .github/envio-confirma.js (sección 6). */

var ENTREGABLE_MODELO_ = 'claude-haiku-5-5';   // el modelo rápido (rapido.js); la propiedad ENTREGABLE_MODELO lo cambia, «0» lo apaga
var ENTREGABLE_CACHE_ = {};   // en esta ejecución: la misma conversación no se le pregunta dos veces al modelo
var ENTREGABLE_TRAZA_MAX_ = 40;
var ENTREGABLE_TOKENS_ = 900;   // holgura: con esfuerzo bajo el modelo igual puede pensar antes del JSON (con 160 no llegaba a contestar)
var ENTREGABLE_FALLA_ = '';   // por qué el modelo no decidió (va a la traza)
var ENVIO_ULTIMO_JUICIO_ = null;   // el último juicio de esta ejecución: su campo ya (prisa) lo lee la ventana para deshacer (envioespera.js)

var ENTREGABLE_SYSTEM_ = 'Eres el juez de envíos de Alma, la asistente de Juan (administra alquileres temporales). Lees una ' +
  'conversación entre Juan y Alma y decides si Alma debe ejecutar ya el pedido de Juan sobre un mensaje. No busques ' +
  'palabras: razona sobre lo que Juan quiere, con estos cuatro criterios, en orden.\n' +
  '1. Resultado final. ¿Qué quiere Juan tener cuando Alma termine? Que el mensaje le llegue a otra persona (resultado ' +
  '"envio"), tener él un texto para revisarlo antes (resultado "texto"), enterarse de cómo va algo (resultado "consulta") ' +
  'u otra cosa (resultado "otro"). Si Juan pidió que el mensaje le llegue a alguien, esa ya es su instrucción: no hace falta ' +
  'que lo confirme otra vez, aunque Alma le haya preguntado después. Si Alma le propuso enviarlo y Juan lo acepta de ' +
  'cualquier forma, el resultado es "envio". Decir que no necesita ver un borrador no es pedir un texto.\n' +
  '2. Costo. ¿Ejecutarlo gasta dinero o créditos, o deja algo que no se puede deshacer? Solo entonces "costo" es true y ' +
  'Alma le pide su sí. Que el mensaje hable de algo no lo vuelve costoso: enviar un mensaje no gasta ni compromete por sí solo.\n' +
  '3. Retiro. ¿Juan, después de pedirlo, dijo que no, que espere o que lo cambie? Entonces "retirado" es true.\n' +
  '4. Prisa. Lo que Alma envía sale a los 2 minutos para que Juan pueda deshacerlo. Solo si Juan pidió de forma explícita que ' +
  'salga ya, sin esperar (porque es urgente o lo dijo así), "ya" es true. Que el tema sea importante no basta.\n' +
  'Si te dan el pedido, juzga solo ese pedido: si lo que Juan pidió era para otra persona o de otro asunto, el resultado es "otro". ' +
  'Responde solo JSON: {"resultado":"envio|texto|consulta|otro","costo":false,"retirado":false,"ya":false,"por":"tu razonamiento en una frase corta"}';

/* El modelo, una vez por conversación en esta ejecución. null si no hay modelo, está apagado o no contesta. */
function entregableModelo_(conversacion, pedido) {
  var conv = String(conversacion || '').trim(); if (!conv || typeof claude_ !== 'function') return null;
  var modelo = ENTREGABLE_MODELO_;
  try { var p = String(PropertiesService.getScriptProperties().getProperty('ENTREGABLE_MODELO') || '').trim(); if (p === '0') return null; if (p) modelo = p; } catch (e) {}
  conv = conv.slice(-2500);
  var clave = conv + '|' + String(pedido || '').slice(0, 300);
  if (Object.prototype.hasOwnProperty.call(ENTREGABLE_CACHE_, clave)) return ENTREGABLE_CACHE_[clave];
  var out = null; ENTREGABLE_FALLA_ = '';
  try {
    var r = claude_(modelo, ENTREGABLE_TOKENS_, ENTREGABLE_SYSTEM_, 'La conversación:\n' + conv + (pedido ? '\n\nEl pedido que Alma va a ejecutar: ' + String(pedido).slice(0, 300) : ''), null);
    var m = String(r || '').match(/\{[\s\S]*\}/), j = m ? JSON.parse(m[0]) : null;
    if (j && /^(envio|texto|consulta|otro)$/.test(String(j.resultado || ''))) out = { resultado: String(j.resultado), costo: j.costo === true, retirado: j.retirado === true, ya: j.ya === true, por: String(j.por || '').slice(0, 200) };
    else ENTREGABLE_FALLA_ = !String(r || '').trim() ? 'el modelo no contestó' : !m ? 'el modelo no dio JSON' : 'JSON sin resultado válido';
  } catch (e) { ENTREGABLE_FALLA_ = 'error: ' + String(e).slice(0, 80); console.error('entregableModelo_: ' + e); }
  ENTREGABLE_CACHE_[clave] = out;
  return out;
}

/* El entregable. t = las palabras de Juan de este turno (para la red); conversacion = lo que lee el modelo (si falta, t).
   → { entregable, costo, retirado, ok, por, fuente: 'modelo'|'reglas' }. ok = sale ya, sin otro sí. */
function entregableDe_(t, pedido, conversacion) {
  var m = entregableModelo_(conversacion || (t ? 'Juan: ' + t : ''), pedido);
  if (m) {
    var ok = m.resultado === 'envio' && !m.retirado && !m.costo;
    var por = ok ? 'orden de enviar (razonada): ' + m.por
      : m.retirado ? 'Juan lo retiró o lo cambió: ' + m.por
      : m.resultado === 'texto' ? ENVIO_POR_TEXTO_ + ': ' + m.por
      : m.resultado === 'envio' ? 'necesita su sí (gasta o no se deshace): ' + m.por
      : m.resultado === 'consulta' ? 'el mensaje de Juan es una pregunta, no un pedido de enviar: ' + m.por
      : ENVIO_POR_NADA_ + ': ' + m.por;
    return { entregable: m.resultado, costo: m.costo, retirado: m.retirado, ya: ok && m.ya === true, ok: ok, por: por, fuente: 'modelo' };
  }
  /* La red (sin modelo): una pregunta nunca envía, una orden clara envía, lo demás pregunta. */
  var c = envioTurnoConfirma_(t), cp = String(c.por || '');
  return { entregable: c.ok ? 'envio' : /pregunta/.test(cp) ? 'consulta' : cp === ENVIO_POR_TEXTO_ ? 'texto' : 'otro', costo: false,
    retirado: cp === 'Juan pide esperar o cambiar algo', ya: false, ok: !!c.ok, por: cp, fuente: 'reglas' };
}
/* El juez de las herramientas que envían (freno, llamada, segundo plano, envío directo): el entregable y su traza. */
function envioJuzgar_(t, pedido, conversacion) {
  var d = entregableDe_(t, pedido, conversacion);
  entregableTraza_(d);
  ENVIO_ULTIMO_JUICIO_ = d;
  return d;
}
/* La traza de las últimas decisiones: solo el razonamiento, nunca lo que dijo Juan. 6 h en la caché. Robot envio_juez_traza. */
function entregableTraza_(d) {
  try {
    var c = CacheService.getScriptCache(), l = [];
    try { l = JSON.parse(c.get('envio_juez_traza') || '[]'); } catch (x) {}
    l.unshift({ t: new Date().toISOString(), fuente: d.fuente, entregable: d.entregable, costo: !!d.costo, retirado: !!d.retirado, sale: !!d.ok, ya: !!d.ya,
      por: String(d.por || '').slice(0, 240), falla_modelo: d.fuente === 'reglas' ? ENTREGABLE_FALLA_ || 'sin modelo' : undefined, canal: typeof AGENTE_CANAL_ === 'undefined' ? '' : String(AGENTE_CANAL_ || '') });
    c.put('envio_juez_traza', JSON.stringify(l.slice(0, ENTREGABLE_TRAZA_MAX_)), 21600);
  } catch (x) {}
}
/* La conversación del chat para el modelo: los últimos mensajes de antes (de más viejo a más nuevo). Sin las notas de la app. */
var ENVIO_PREVIO_ = '';   // opProcesar_ lo pone con envioPrevio_(previos) y lo limpia al terminar
function envioPrevio_(filas) {
  return (filas || []).slice(-4).map(function (f) {
    var t = String((f && f.texto) || '').replace(/\[\[[^\]]*\]\]/g, '').replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim();
    return t ? (f.de === 'alma' ? 'Alma: ' : 'Juan: ') + t.slice(0, 500) : '';
  }).filter(Boolean).join('\n');
}
/* Lo que lee el modelo en este turno (t = las palabras de Juan, envioTurnoTexto_). En la llamada en vivo, la conversación
   leída de ElevenLabs (envioLlamadaPalabras_); en el chat, lo de antes (ENVIO_PREVIO_) y lo que Juan dice ahora; en segundo
   plano, solo sus palabras guardadas. */
function envioConversacionTurno_(t) {
  var ahora = String(t || '').trim(), canal = String(typeof AGENTE_CANAL_ === 'undefined' ? '' : AGENTE_CANAL_ || '');
  if (!ENVIO_FONDO_ && !ENVIO_TURNO_ && canal === 'llamada' && ENVIO_LLAMADA_ && ENVIO_LLAMADA_.conversacion) return ENVIO_LLAMADA_.conversacion;
  var previo = ENVIO_FONDO_ ? '' : String(ENVIO_PREVIO_ || '').trim();
  return (previo ? previo + '\n' : '') + (ahora ? 'Juan: ' + ahora : '');
}
