/* ═══ RESPUESTAS AL INSTANTE, SIN IA (idea de OpenUltron, 17-dic-2026). Decisión 079 (docs/decisiones/079-lo-de-ultron.md) ══════════════════════════════════
   OpenUltron (github.com/codeWithNitish01/OpenUltron, Apache 2.0, ver su NOTICE) contesta la hora o el volumen en ~0,1 s
   con una tabla de reglas, sin llamar a ningún modelo (_INSTANT en server/ultron_brain.py). Aquí la idea, escrita de nuevo:
   en el chat de Alma (Hub y app) y en la voz local (pasan por opAgente_), un pedido que es SOLO «¿qué hora es?» o «¿qué día
   es hoy?» se contesta al instante con la hora de la zona de esa persona (jornadaZona_) y, si no vive en Guatemala, también
   la de Guatemala (donde están los apartamentos). Ahorra una vuelta de la IA (3 a 8 s) y no puede inventar la hora.
   Solo el mensaje entero: «¿qué hora es la salida de Bonadiez?» o «qué día llega María» NO calzan y van a la IA como siempre.
   En la duda, la IA (null). Lo demás que Ultron hace al instante (abrir apps, volumen, modos) en Alma lo hacen la app y Siri. */

var INSTANTANEO_HORA_RE_ = /^(?:oye\s+)?(?:alma[\s,]+)?(?:me\s+dices\s+|dime\s+|sabes\s+)?qu[eé]\s+hora\s+es(?:\s+(?:ahora|ya|aqu[ií]))?(?:\s*,?\s*alma)?$/;
var INSTANTANEO_DIA_RE_ = /^(?:oye\s+)?(?:alma[\s,]+)?(?:me\s+dices\s+|dime\s+|sabes\s+)?(?:qu[eé]\s+(?:d[ií]a|fecha)\s+es(?:\s+hoy)?|(?:a\s+)?cu[aá]ntos\s+estamos(?:\s+hoy)?)(?:\s*,?\s*alma)?$/;
var INSTANTANEO_DIAS_ = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
var INSTANTANEO_MESES_ = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/* El pedido tal cual lo dijo, sin signos ni mayúsculas: «¿Qué hora es, Alma?» → «que hora es, alma». */
function instantaneoNorm_(t) {
  return String(t || '').toLowerCase().replace(/[¿?¡!.…]+/g, ' ').replace(/\s+/g, ' ').trim();
}
/* → 'hora' | 'dia' | '' (no es un pedido instantáneo). */
function instantaneoTipo_(texto) {
  var s = instantaneoNorm_(texto);
  if (!s || s.length > 60) return '';
  if (INSTANTANEO_HORA_RE_.test(s)) return 'hora';
  if (INSTANTANEO_DIA_RE_.test(s)) return 'dia';
  return '';
}
/* La hora en 12 horas, como los relojes de la app (#1370): «3:40 p. m.». */
function instantaneoHora_(d, zona) {
  var h = Number(Utilities.formatDate(d, zona, 'H')), m = Utilities.formatDate(d, zona, 'mm');
  return ((h % 12) || 12) + ':' + m + (h < 12 ? ' a. m.' : ' p. m.');
}
function instantaneoFecha_(d, zona) {
  var dia = INSTANTANEO_DIAS_[Number(Utilities.formatDate(d, zona, 'u')) % 7], mes = INSTANTANEO_MESES_[Number(Utilities.formatDate(d, zona, 'M')) - 1];
  return dia + ' ' + Number(Utilities.formatDate(d, zona, 'd')) + ' de ' + mes;
}
/* La respuesta (texto) para esa persona, ahora. zona: la suya; si no es Guatemala, se agrega la de Guatemala. */
function instantaneoDecir_(tipo, zona, d) {
  var gt = CFG.TZ, otra = zona && zona !== gt, donde = function (z) { return typeof jornadaZonaNombre_ === 'function' ? jornadaZonaNombre_(z) : z; };
  if (tipo === 'hora') {
    var hz = instantaneoHora_(d, zona), hg = instantaneoHora_(d, gt), la = function (h) { return /^1:/.test(h) ? 'la ' : 'las '; };   // «es la 1:05», «son las 3:40»
    return (/^1:/.test(hz) ? 'Es ' : 'Son ') + la(hz) + hz + (otra ? ' en ' + donde(zona) + '; en Guatemala, ' + la(hg) + hg : '');   // «p. m.» ya cierra con punto
  }
  var f = instantaneoFecha_(d, zona), fGt = instantaneoFecha_(d, gt);
  return 'Hoy es ' + f + (otra && fGt !== f ? ' en ' + donde(zona) + '; en Guatemala es ' + fGt + '.' : '.');
}
/* El atajo de opAgente_ (agente.js): null = sigue como siempre (la IA). */
function instantaneoAtajo_(adm, texto) {
  var tipo = instantaneoTipo_(texto);
  if (!tipo || !adm) return null;
  var zona = typeof jornadaZona_ === 'function' ? jornadaZona_(adm) : CFG.TZ;
  return { respuesta: instantaneoDecir_(tipo, zona, ahora_()), hechas: [], esfera: '', subcategoria: '', micro: '', nivel: '', noPudo: [], destinos: [] };
}
