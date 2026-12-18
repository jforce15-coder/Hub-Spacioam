/* ═══ EL CHAT ES 100 % CONVERSACIONAL: solo lo que Alma dice, nunca lo que piensa (Juan, 18-dic-2026) ═══════════════════
   Juan: «ALMA en el Chat me está poniendo comandos internos… “el usuario me pidió esto, tengo que buscar, tengo que
   pasárselo a los cuatro fantásticos”… eso no lo debería estar poniendo en el Chat. El Chat es 100 % conversacional».
   Causa (18-dic-2026, datos reales de op_rango):
   · La tarjeta 📞 de cada llamada (opLlamadaGuardar_, voz.js) guarda debajo del título el transcript_summary de ElevenLabs,
     escrito como acta en tercera persona: «El usuario solicitó al agente que… El agente inició una llamada a la herramienta
     `secretaria`…». Ese texto se mostraba tal cual en el chat.
   · Una instrucción de Claude (paraalma.js) se guardaba como «Claude me pidió (de tu parte): «…arma el plan con Los 4…»»
     antes de la respuesta: el pedido interno entre agentes quedaba en el chat de Juan.
   El texto guardado NO cambia: la memoria de Alma lo necesita (ctxLinea_ y la Conversación del día leen el resumen 📞).
   Lo que cambia es lo que llega a la pantalla: chatPagina_ (la única página del chat, chatHilo_ / opHilo) y la lista de
   temas (chatTemasDe_) pasan cada mensaje por aquí. Un camino nuevo a la pantalla del chat debe usar chatDicho_.
   · chatDichoTexto_(texto, de) → el texto que se ve. Solo toca los mensajes de Alma:
     - tarjeta 📞: queda la primera línea (canal · duración · título); el acta de ElevenLabs no se ve;
     - «Claude me pidió (de tu parte): «…»» + respuesta: queda solo la respuesta;
     - bloques <thinking>/<analysis>/<reasoning>/<scratchpad> y notas «[Hecho con herramienta en ese turno: …]»: fuera.
     Lo demás sale igual, sin tocar ni un carácter.
   · chatDicho_(m) → copia del mensaje con su texto ya dicho (el original no se toca). Prueba: .github/chat-dicho.js. */
var CHAT_DICHO_PARA_ALMA_ = /^Claude me pidió \(de tu parte\): «[\s\S]*?»\s*(?:\n\s*\n|$)/;
var CHAT_DICHO_BLOQUE_ = /<(thinking|analysis|reasoning|scratchpad)>[\s\S]*?<\/\1>\s*/gi;
var CHAT_DICHO_NOTA_ = /\s*\[(?:Hecho con herramienta en ese turno|No se pudo en ese turno):[^\]]*(?:\]|$)/g;
function chatDichoTexto_(texto, de) {
  var t = String(texto == null ? '' : texto);
  if (de && de !== 'alma') return t;
  if (/^📞/.test(t)) return t.split('\n')[0].trim();
  var orig = t;
  if (CHAT_DICHO_PARA_ALMA_.test(t)) t = t.replace(CHAT_DICHO_PARA_ALMA_, '').trim() || 'Listo.';
  if (/<(?:thinking|analysis|reasoning|scratchpad)>/i.test(t)) t = t.replace(CHAT_DICHO_BLOQUE_, '').trim();
  if (/\[(?:Hecho con herramienta en ese turno|No se pudo en ese turno):/.test(t)) t = t.replace(CHAT_DICHO_NOTA_, '').trim();
  return t === orig ? orig : (t || 'Listo.');
}
function chatDicho_(m) {
  if (!m || typeof m !== 'object') return m;
  var t = chatDichoTexto_(m.texto, m.de);
  if (t === m.texto) return m;
  var o = {}; Object.keys(m).forEach(function (k) { o[k] = m[k]; });
  o.texto = t;
  return o;
}
