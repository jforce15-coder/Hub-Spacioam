/* Spacio AM · Segunda mirada limpia (Juan, 10-dic-2026: «Segunda mirada con contexto limpio antes de enviar, gastar o
   publicar», ajustes del mapa «Una conversación con Alma», lo que adaptamos de Chase AI).
   Decisión 028 (docs/decisiones/028-segunda-mirada.md).
   Lo que sale por orden de Juan (la ventana para deshacer, envioespera.js) pasa, justo antes de salir, por OTRO Claude que NO
   ve la conversación: solo lo que pidió Juan, a quién va y el mensaje. Así no arrastra la confusión del turno.
   · Frena SOLO 4 cosas graves (dato que contradice lo pedido, va a otra persona, dice lo contrario, datos privados ajenos).
   · Ante la duda sale: sin respuesta válida o con error, el mensaje sigue (Juan ya lo aprobó).
   · Si frena, el mensaje vuelve a borrador y Juan recibe el aviso con push (envioEsperaFallo_).
   · La propiedad SEGUNDA_MIRADA = 0 la apaga. Con ENVIO_ESPERA = 0 (sin ventana) no hay segunda mirada: sale en el momento.
   · A huéspedes ya existía la suya (verificar_, Código.js). Los pagos esperan el sí de Juan y unir cambios tiene su compuerta. */

var SEGUNDA_MIRADA_PROMPT_ = 'Eres la segunda mirada de Spacio AM. NO ves la conversación: solo LO QUE PIDIÓ JUAN, A QUIÉN VA y EL MENSAJE. ' +
  'Devuelve SOLO JSON {"ok":true} o {"ok":false,"categoria":N,"problema":"una frase"}. Frena SOLO si: ' +
  '(1) el mensaje trae un dato concreto (monto, fecha, hora, código, dirección) que contradice lo que pidió Juan; ' +
  '(2) el mensaje es claramente para otra persona distinta de A QUIÉN VA; (3) el mensaje dice lo contrario de lo que Juan pidió; ' +
  '(4) trae datos privados de otra persona (teléfono, correo, código de puerta de otra reserva) sin que Juan lo pidiera. ' +
  'Estilo, tono o largo NUNCA frenan. Si no hay palabras de Juan, solo revisa (2) y (4).';

function segundaMiradaOn_() {
  try { return String(PropertiesService.getScriptProperties().getProperty('SEGUNDA_MIRADA') || '') !== '0'; } catch (e) { return true; }
}
/* o = { pedido (palabras de Juan), para, texto, canal } → { ok, problema, categoria } */
function segundaMirada_(o) {
  o = o || {};
  var texto = String(o.texto || '').trim();
  if (!segundaMiradaOn_() || !texto) return { ok: true, salto: true };
  var txt = '';
  try {
    txt = claude_(CFG.MODELO_CLASIFICADOR, 200, SEGUNDA_MIRADA_PROMPT_, 'LO QUE PIDIÓ JUAN: ' + (String(o.pedido || '').trim() || '(sin dato)') +
      '\nA QUIÉN VA: ' + String(o.para || '(sin dato)') + ' (' + String(o.canal || '') + ')\nEL MENSAJE:\n' + texto.slice(0, 3000), 0, undefined, undefined, 'revisar');
  } catch (e) { console.error('segundaMirada_: ' + e); return { ok: true, sin_respuesta: true }; }
  try {
    var p = JSON.parse(String(txt).match(/\{[\s\S]*\}/)[0]);
    if (p.ok === true) return { ok: true, problema: '' };
    var cat = parseInt(p.categoria, 10);
    if ([1, 2, 3, 4].indexOf(cat) < 0) return { ok: true, problema: '', nota: String(p.problema || '').slice(0, 200) };
    return { ok: false, problema: String(p.problema || 'no cuadra con lo que pediste').slice(0, 300), categoria: cat };
  } catch (e) { return { ok: true, sin_respuesta: true }; }   // ante la duda sale: Juan ya lo aprobó
}
