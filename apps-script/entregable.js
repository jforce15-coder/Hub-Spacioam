/* ═══ EL ENTREGABLE DEL PEDIDO: EL ENVÍO O LA REDACCIÓN (Juan, 6-dic-2026) ═══════════════════════════════════════════════
   «Cualquier palabra vale: claro, sí, está bien, que sea similar o que implique lo mismo. Pero en este caso no era ni
   siquiera necesaria una verificación, porque en la solicitud nosotros específicamente estamos pidiendo "envía un
   mensaje". […] Diferente si yo le digo "prepárame un borrador" o "prepárame un texto": ahí el entregable es texto.
   Tenemos que entender cuál es el entregable: si el entregable es el envío o el entregable es la redacción.»
   Lo que pasó (6-dic, dos llamadas): Juan dictó «hay que explicarle a ella…» (la orden, con el texto) y la voz preguntó
   «¿Quieres que lo envíe ahora?» antes de llamar a la secretaria; el juez vio la pregunta sin contestar y el mensaje quedó
   como borrador. En la segunda llamada su «…mándalo tú» al final tampoco contaba (#1388). Es la segunda corrección: la
   primera fue el 2-dic («LA ORDEN SIGUE VIVA», envioconfirma.js).
   Ahora la guardia de envíos decide por el entregable, en este orden:
     1. Las reglas (envioTurnoConfirma_, puras y probadas): un sí con cualquier palabra, la orden de enviar (también
        «hay que explicarle…», «coméntale…», al principio o al final), o lo que la frena: una pregunta de estado
        («¿qué pasó con…?»: consulta), «no / espera / cambia» (retirado) o pedir el texto («prepárame un borrador»,
        «muéstramelo antes»: texto). «No quiero ni revisar el borrador» o «sin borrador» NO es pedir el texto
        (envioPideVer_, enviodirecto.js).
     2. Si las reglas no lo saben (no hay sí, ni orden, ni freno), el modelo rápido lee las palabras de Juan y el pedido y
        dice el entregable (entregableModelo_). Solo puede abrir lo que las reglas dejaron sin decidir: nunca deja salir
        una pregunta de estado, un «no / espera» ni un pedido de texto. Si el modelo falla o no contesta, no sale (borrador
        y «¿Lo envío?», como antes): falla cerrado.
   En la llamada, la orden sigue viva aunque la voz pregunte «¿Lo envío?» después (envioLlamadaTurno_): Juan ya dio su
   orden y no tiene que darla dos veces. Un «sí» corto no sigue vivo así: solo la orden.
   Necesitan el sí de Juan, aparte: el dinero que se aplica en la plataforma, lo que gasta créditos (video, imágenes) y lo
   irreversible que no es un mensaje (cancelar una reserva). Esas herramientas tienen su propia confirmación; un mensaje
   que solo cuenta algo de dinero sale con la orden como cualquier otro.
   Decisión 012 (docs/decisiones/012-entregable-envio-o-redaccion.md).
   Check: .github/envio-confirma.js (sección 6). */

var ENTREGABLE_MODELO_ = 'claude-haiku-5-5';   // el modelo rápido (rapido.js); la propiedad ENTREGABLE_MODELO lo cambia, «0» lo apaga
var ENTREGABLE_COSTOSO_RE_ = /(?:^|[^a-záéíóúñ])(?:cr[eé]a(?:r|me)?|gen[eé]ra(?:r|me)?|haz(?:me)?|hacer)\s+(?:un|una|el|la|unos|unas)?\s*(?:video|v[ií]deo|imagen|im[aá]genes|foto|fotos|reel|anuncio|campa[ñn]a)(?![a-záéíóúñ])|cr[eé]ditos/i;
var ENTREGABLE_CACHE_ = {};   // en esta ejecución: el mismo texto no se le pregunta dos veces al modelo

/* Pura. Las palabras de Juan → { entregable: 'envio'|'texto'|'consulta'|'costoso'|'otro', retirado, ok, por }. */
function entregableDe_(t) {
  var c = envioTurnoConfirma_(t), por = String(c.por || '');
  if (c.ok) return { entregable: 'envio', retirado: false, ok: true, por: por };
  if (por === 'Juan pide esperar o cambiar algo') return { entregable: 'envio', retirado: true, ok: false, por: por };
  if (/pregunta/.test(por)) return { entregable: typeof envioPideVer_ === 'function' && envioPideVer_(t) ? 'texto' : 'consulta', retirado: false, ok: false, por: por };   // «¿Qué le dirías?» pide el texto
  if (por === ENVIO_POR_TEXTO_) return { entregable: 'texto', retirado: false, ok: false, por: por };
  if (ENTREGABLE_COSTOSO_RE_.test(String(t || ''))) return { entregable: 'costoso', retirado: false, ok: false, por: 'pide algo con costo: necesita su sí' };
  return { entregable: 'otro', retirado: false, ok: false, por: por };
}
/* ¿Las reglas lo dejaron sin decidir? Solo ahí puede opinar el modelo. */
function entregableSinDecidir_(d) { return !!d && !d.ok && d.entregable === 'otro' && d.por === ENVIO_POR_NADA_; }

/* El juez completo (con el modelo): las reglas y, si no deciden, el modelo. Mismo formato que envioTurnoConfirma_. */
function envioJuzgar_(t, pedido) {
  var d = entregableDe_(t);
  if (!entregableSinDecidir_(d)) return { ok: d.ok, por: d.por, entregable: d.entregable };
  var m = entregableModelo_(t, pedido);
  if (m && m.entregable === 'envio' && !m.retirado) return { ok: true, por: 'orden de enviar (entendida)', entregable: 'envio' };
  return { ok: false, por: m ? 'el modelo entendió «' + m.entregable + '»: ' + (m.por || ENVIO_POR_NADA_) : ENVIO_POR_NADA_, entregable: m ? m.entregable : 'otro' };
}

var ENTREGABLE_SYSTEM_ = 'Eres el juez de envíos de Alma, la asistente de Juan (administra alquileres). Lees lo que Juan dijo ' +
  '(sus palabras, en orden) y decides cuál es el ENTREGABLE de su pedido sobre ese mensaje:\n' +
  '- "envio": Juan pidió que el mensaje SALGA (una orden: «envíale», «dile», «hay que explicarle que…», «mándalo», o un sí con ' +
  'cualquier palabra a «¿lo envío?»: «claro», «está bien», «dale», «vale»). Si pidió enviar, no hace falta otro sí.\n' +
  '- "texto": pidió el texto para verlo antes (borrador, redacción, «muéstramelo», «qué le dirías»). «No quiero ni ver el ' +
  'borrador» NO es pedir texto.\n- "consulta": pregunta cómo va o si ya salió.\n- "costoso": crear un video, imágenes, gastar ' +
  'créditos o aplicar dinero (reembolso, cobro).\n- "otro": nada de eso.\n' +
  '"retirado": true si DESPUÉS de pedirlo dijo que no, que espere o que cambie algo.\n' +
  'Si hay un pedido, el entregable es sobre ESE pedido: si Juan habló de otra persona u otro asunto, es "otro".\n' +
  'Responde solo JSON: {"entregable":"…","retirado":false,"por":"máximo 12 palabras"}';
/* El modelo rápido, una vez por texto en esta ejecución. null si no hay modelo, está apagado o falla (falla cerrado). */
function entregableModelo_(t, pedido) {
  var juan = String(t || '').trim(); if (!juan || typeof claude_ !== 'function') return null;
  var modelo = ENTREGABLE_MODELO_;
  try { var p = String(PropertiesService.getScriptProperties().getProperty('ENTREGABLE_MODELO') || '').trim(); if (p === '0') return null; if (p) modelo = p; } catch (e) {}
  var clave = juan.slice(-1500) + '|' + String(pedido || '').slice(0, 300);
  if (Object.prototype.hasOwnProperty.call(ENTREGABLE_CACHE_, clave)) return ENTREGABLE_CACHE_[clave];
  var out = null;
  try {
    var r = claude_(modelo, 120, ENTREGABLE_SYSTEM_, 'Lo que dijo Juan:\n' + juan.slice(-1500) + (pedido ? '\n\nEl pedido: ' + String(pedido).slice(0, 300) : ''), null);
    var m = String(r || '').match(/\{[\s\S]*\}/), j = m ? JSON.parse(m[0]) : null;
    if (j && /^(envio|texto|consulta|costoso|otro)$/.test(String(j.entregable || ''))) out = { entregable: String(j.entregable), retirado: j.retirado === true, por: String(j.por || '').slice(0, 120) };
  } catch (e) { console.error('entregableModelo_: ' + e); }
  ENTREGABLE_CACHE_[clave] = out;
  return out;
}
