/* ═══ LO QUE SE VE EN EL CHAT: solo lo que Alma dice, nunca lo que piensa (Juan, 18-dic-2026) ═══════════════════════════
   Juan: «ALMA en el Chat me está poniendo comandos internos… “el usuario me pidió esto, tengo que buscar, tengo que
   pasárselo a los cuatro fantásticos”… eso no lo debería estar poniendo en el Chat. El Chat es 100 % conversacional».
   Causa (18-dic-2026, datos reales de op_rango):
   · La tarjeta 📞 de cada llamada (opLlamadaGuardar_, voz.js) guarda debajo del título el transcript_summary de ElevenLabs,
     escrito como acta en tercera persona: «El usuario solicitó al agente que… El agente inició una llamada a la herramienta
     `secretaria`…». Ese texto se mostraba tal cual en el chat.
   · Una instrucción de Claude (paraalma.js) se guardaba como «Claude me pidió (de tu parte): «…arma el plan con Los 4…»»
     antes de la respuesta. Desde este cambio paraalma.js guarda la instrucción fuera del texto (acción interna); el filtro
     queda para las filas viejas (PARA_ALMA_INICIO_VIEJO_, aquí abajo).
   El texto guardado de la llamada NO cambia: la memoria de Alma lo necesita (ctxLinea_ y la Conversación del día leen el
   resumen 📞). Lo que cambia es lo que llega a la pantalla. TODOS los caminos a la pantalla del chat pasan por aquí:
     chatPagina_ (opHilo) · chatTemasDe_ (lista de temas) · chatLista_ (último mensaje) · opHiloHub_ (hilo op: del Hub) ·
     la respuesta en vivo (chatConZona_ en chatEnviar_, chatResponderOp_ y el «responder» op: de Código.js: chatRespVista_).
   Un camino nuevo a la pantalla usa chatDicho_ o chatRespVista_ (lo revisa .github/chat-dicho.js).
   · chatDichoTexto_(texto, de, canal) → el texto que se ve. Solo toca los mensajes de Alma:
     - tarjeta 📞 de una llamada (canal «llamada»): queda la primera línea (canal · duración · título);
     - «Claude me pidió (de tu parte): «…»» + respuesta (filas viejas): queda solo la respuesta;
     - bloques <thinking>…</thinking> (o abiertos hasta el final; RAZONAMIENTO_BLOQUE_RX_, salidahuesped.js) y las notas
       «[Hecho con herramienta en ese turno: …]» (agSinNotaImitada_, agente.js): fuera.
     - la marca <datos_web> del Buscador en paralelo (bparSinMarca_, buscarparalelo.js): se ve la respuesta, sin la marca.
     Lo demás sale igual, sin tocar ni un carácter.
   · chatDicho_(m) → copia del mensaje con su texto, el texto de su superficie (m.ui) y sus acciones ya para la pantalla
     (las acciones con «interno» no se ven). El original no se toca. */
/* Hasta el 18-dic-2026 paraalma.js guardaba la fila así, con la instrucción entre comillas. Las nuevas guardan la instrucción
   fuera del texto (acción interna «pedido_claude»); esta constante solo limpia las filas viejas. */
var PARA_ALMA_INICIO_VIEJO_ = 'Claude me pidió (de tu parte): «';
function chatDichoTexto_(texto, de, canal) {
  var t = String(texto == null ? '' : texto);
  if (de && de !== 'alma') return t;
  if (canal === 'llamada' && /^📞/.test(t)) return t.split('\n')[0].trim();
  var orig = t;
  if (t.indexOf(PARA_ALMA_INICIO_VIEJO_) === 0) {
    var cierre = t.indexOf('»\n\n');
    t = cierre < 0 ? '' : t.slice(cierre + 3).trim();
  }
  if (/<(?:thinking|analysis|reasoning|scratchpad)>/i.test(t)) t = razonamientoSinBloques_(t);
  if (/\[(?:Hecho con herramienta en ese turno|No se pudo en ese turno):/.test(t)) t = agSinNotaImitada_(t);
  if (/<datos_web>/.test(t)) t = bparSinMarca_(t);
  return t === orig ? orig : (t || 'Listo.');
}
function chatDicho_(m) {
  if (!m || typeof m !== 'object') return m;
  var o = null, copia = function () { if (!o) { o = {}; Object.keys(m).forEach(function (k) { o[k] = m[k]; }); } return o; };
  var t = chatDichoTexto_(m.texto, m.de, m.canal);
  if (t !== m.texto) copia().texto = t;
  var ui = m.ui && typeof m.ui === 'object' ? m.ui : null, dm = ui && ui.createSurface && ui.createSurface.dataModel;
  if (dm && typeof dm.texto === 'string') {
    var tu = chatDichoTexto_(dm.texto, m.de, m.canal);
    if (tu !== dm.texto) { var n = JSON.parse(JSON.stringify(ui)); n.createSurface.dataModel.texto = tu; copia().ui = n; }
  }
  if (Array.isArray(m.acciones) && m.acciones.some(function (a) { return a && a.interno; })) copia().acciones = m.acciones.filter(function (a) { return !(a && a.interno); });
  return o || m;
}
/* La respuesta en vivo ({ ok, yo, alma }): su mensaje de Alma, ya para la pantalla. */
function chatRespVista_(r) {
  if (r && typeof r === 'object' && r.alma && typeof r.alma === 'object') r.alma = chatDicho_(r.alma);
  return r;
}
