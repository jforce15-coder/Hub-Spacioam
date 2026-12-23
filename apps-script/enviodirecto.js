/* ═══ ENVÍO DIRECTO: la orden de Juan ya es su sí (Juan, 17-nov-2026, #633) ══════════════════════════════════════════
   «Cuando Juan dé la instrucción de responder o enviar un mensaje, enviarlo directamente sin pedir confirmación
   adicional ni preguntar "¿lo envío?", aplicando cero fricción.»
   Antes, un mensaje a un tercero (huésped, consulta, equipo o socio, respuesta de un correo) salía solo con el sí de Juan
   en un mensaje NUEVO (enviohuesped.js, consultas.js, prometer.js, correohilo.js). Ahora, si el mensaje de Juan de este
   turno ES la orden de enviar («respóndele que sí», «mándale a Gabriel…», «escríbele a recepción…», «dile que…»), sale en
   ese mismo turno, sin borrador ni «¿lo envío?».
   Sigue con borrador y su sí (como antes):
   · si pide verlo antes («borrador», «muéstrame», «antes de enviar», «redacta», «no lo mandes todavía»…);
   · si Alma tuvo que adivinar a quién va (reserva elegida por lo reciente, varias personas o reservas posibles);
   · si quien habla no es el administrador principal, si es la familia (herramientas limitadas) o una instrucción de una
     sesión de Claude (para-alma, paraalma.js);
   · con la propiedad del script ENVIO_DIRECTO = 0, todo vuelve a como era.
   El freno de «listo» sin envío (prometer.js) y el de duplicados siguen igual. */

var ENVIO_DIRECTO_ORDEN_RE_ = new RegExp('(^|[^a-záéíóúñ])(' + [
  'resp[oó]nde(le|les|selo|sela)?', 'cont[eé]sta(le|les|selo|sela)?', 'm[aá]nda(le|les|selo|sela|selos|selas)',
  'env[ií]a(le|les|selo|sela|selos|selas)', 'escr[ií]be(le|les)', 'd[ií](le|les|selo|sela)', 'av[ií]sa(le|les)',
  'p[ií]de(le|les)', 'preg[uú]nta(le|les)', 'recu[eé]rda(le|les)', 'conf[ií]rma(le|les)', 'agrad[eé]ce(le|les)',
  'expl[ií]ca(le|les)', 'com[eé]nta(le|les)', 'inf[oó]rma(le|les)', 'notif[ií]ca(le|les)',   // «explícale que…» (6-dic-2026, entregable.js)
  '(responde|contesta|escribe|manda|env[ií]a)( un| el| este| ese)? (mensaje|whatsapp|correo|respuesta)',
  '(env[ií]a|m[aá]nda|escr[ií]be|resp[oó]nde|cont[eé]sta)(le|les)? (al|a la|a los|a las) (hu[eé]sped(es)?|reserva|interesad[oa]s?|recepci[oó]n)'   // «Envía al huésped del 1808: …» (2-dic-2026)
].join('|') + ')(?![a-záéíóúñ])', 'i');
/* Quiere verlo antes, no que salga: queda el borrador con su sí, como siempre. */
var ENVIO_DIRECTO_VER_RE_ = /borrador|mu[eé]stra(me|melo|mela)?\b|ens[eé][ñn]a(me|melo|mela)?\b|d[eé]ja(me)? (ver|revisar|leer)|antes de (envi|mand)|(no|sin) (lo |la |se lo |se la )?(env[ií]|mand)|redact|prop[oó]n|sugi[eé]re|qu[eé] (le )?(dir[ií]as|pondr[ií]as|escribir[ií]as|contestar[ií]as|respond(er[ií]as|o)|contesto|digo)|c[oó]mo (le )?(respondo|contesto|digo|respondemos|contestamos)|primero (lo |la |me )?(veo|reviso|leo|muestras|ense[ñn]as)/i;

/* Decir que NO quiere borrador no es pedirlo (Juan, 6-dic-2026: «no quiero ni revisar el borrador… mándalo tú» quedó como
   borrador porque «borrador» bastaba). Antes de buscar si pide verlo, se quitan esas negaciones: «sin borrador», «no me
   mandes borrador», «no quiero ni ver el borrador», «ya no necesito borradores». Decisión 012 (docs/decisiones/012-entregable-envio-o-redaccion.md). */
var ENVIO_SIN_BORRADOR_RE_ = /(?:^|[^a-záéíóúñ])(?:ya\s+)?(?:no|ni|sin)\s+(?:(?:me\s+)?(?:quiero|necesito|hace\s+falta|hacen\s+falta|mandes|env[ií]es|muestres|ense[ñn]es|pases)\s+)?(?:ni\s+)?(?:(?:ver|revisar|leer|mandarme|enviarme|mostrarme|ense[ñn]arme|pasarme)\s+)?(?:(?:el|un|ning[uú]n|los|tu|otro)\s+)?borrador(?:es)?(?![a-záéíóúñ])/gi;
/* ¿Pide ver el texto antes (el entregable es la redacción, entregable.js)? Una sola puerta para el envío directo y el freno. */
function envioPideVer_(texto) {
  var t = String(texto || '').replace(ENVIO_SIN_BORRADOR_RE_, ' ');
  return ENVIO_DIRECTO_VER_RE_.test(t);
}
/* ¿El texto de Juan es la orden de enviar (y no pide verlo antes)? Solo mira el texto. */
function envioDirectoOrden_(texto) {
  var t = String(texto || '').trim();
  return !!t && ENVIO_DIRECTO_ORDEN_RE_.test(t) && !envioPideVer_(t);
}
/* ¿Lo que se va a enviar en este turno sale directo? adm: quien habla. Lee el turno del agente (AGENTE_TEXTO_, AGENTE_CANAL_). */
function envioDirecto_(adm) {
  if (!adm || !adm.principal) return false;
  if (typeof VOZID_SIN_ACTUAR_ !== 'undefined' && VOZID_SIN_ACTUAR_) return false;   // Voice ID frenó: queda el borrador (vozid.js). Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md)
  if (typeof ENVIO_TARDE_ !== 'undefined' && ENVIO_TARDE_) return false;   // un pedido que esperó horas a que volviera la IA (envioconfirma.js)
  if (typeof AGENTE_PERMITIDAS_ !== 'undefined' && AGENTE_PERMITIDAS_) return false;   // la familia (voz.js): herramientas limitadas
  var canal = String(typeof AGENTE_CANAL_ === 'undefined' ? '' : AGENTE_CANAL_ || '');
  if (canal === (typeof PARA_ALMA_CANAL_ === 'undefined' ? 'instruccion' : PARA_ALMA_CANAL_)) return false;   // una sesión de Claude (paraalma.js)
  try { if (String(PropertiesService.getScriptProperties().getProperty('ENVIO_DIRECTO') || '').trim() === '0') return false; } catch (e) {}
  if (typeof envioGuardadoTurno_ === 'function' && envioGuardadoTurno_()) return false;   // lo pidió sin internet. Decisión 175 (docs/decisiones/175-pedido-guardado-una-sola-vez.md)
  var t = envioDirectoTexto_(canal);
  if (typeof envioArmadaTurno_ === 'function' && envioArmadaTurno_()) return false;   // la opción la escribió un modelo. Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md)
  if (typeof envioEsNota_ === 'function' && envioEsNota_(t)) return false;   // lo de Notas nunca sale directo (Decisión 148)
  /* El modelo razona el entregable sobre la conversación (entregable.js, Decisión 012): si es el envío y no gasta ni se
     deshace, sale directo. Las reglas de abajo son solo la red si el modelo no contesta. */
  if (typeof envioJuzgar_ === 'function') {
    var d = envioJuzgar_(t, '', typeof envioConversacionTurno_ === 'function' ? envioConversacionTurno_(canal === 'llamada' ? '' : t) : '');
    if (d.fuente === 'modelo') return !!d.ok;
  }
  if (envioDirectoOrden_(t)) return true;
  /* El mismo juez que el freno (envioconfirma.js, una puerta): «necesito que le respondas al huésped…» también es la orden
     (2-dic-2026: el freno lo dejaba pasar, pero el envío directo no lo veía y quedaba el borrador del modelo). Con el
     modelo (entregable.js): si las reglas no deciden y entiende que el entregable es el envío, también es la orden. */
  if (envioPideVer_(t)) return false;
  var j = typeof envioTurnoConfirma_ === 'function' ? envioTurnoConfirma_(t) : { ok: false, por: '' };
  return !!j.ok && j.por === 'orden de enviar';
}
/* Las palabras de Juan de este turno (sin las notas del Hub ni de la app, con su orden de hace un momento si contesta
   «¿Qué le digo?»: envioTurnoTexto_); en la llamada, lo que pidió la voz (como siempre: no se lee la transcripción aquí). */
function envioDirectoTexto_(canal) {
  if (canal !== 'llamada' && typeof envioTurnoTexto_ === 'function') { try { var t = envioTurnoTexto_(); if (t) return t; } catch (e) {} }
  return String(typeof AGENTE_TEXTO_ === 'undefined' ? '' : AGENTE_TEXTO_ || '');
}
