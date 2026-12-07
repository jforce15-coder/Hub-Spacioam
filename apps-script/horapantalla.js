/* ═══ LA HORA QUE SE VE (Juan, 5-dic-2026) ═════════════════════════════════════════════════════════════════════════
   «Las horas en los relojes siempre se van a reproducir en todos los tableros, Kindle, el Alma App, en desktop, móvil,
   siempre formato de 12 horas.» Toda hora que el Hub dibuja o manda a una pantalla (las imágenes del Kindle, la agenda
   del Tablero, Tu día) sale de aquí:
     · horaPantalla_(fecha, zona)  → «5:30 p. m.»  (texto: agenda, familia, avisos, listas; sin cero adelante)
     · horaPantallaHm_(h, m)       → «5:30 p. m.»  (lo mismo desde la hora de 0 a 23 y los minutos)
     · horaReloj_(h, m)            → «05:30»       (reloj de paletas: 4 cifras, 12 horas, con cero adelante)
     · horaMomento_(h)             → «madrugada» (<6), «mañana» (<12), «tarde» (<19) o «noche»: la palabra del momento
                                     que acompaña al reloj de paletas, porque sus 4 cifras no dicen a. m. ni p. m.
   La zona de cada reloj: la que se pasa; sin zona, la de Juan (calendarioZonaJuan_, CALENDARIO_ZONA, Europe/Madrid por
   defecto). La lógica interna (comparar horas, fases del día, modo noche) puede seguir en 0–23: solo cambia lo que se ve.
   La revisión «hora-24» de .github/correcciones.js detiene 'H:mm', 'HH:mm' y los relojes de 24 h en el código de pantalla.
   Lo que lee el modelo (prompts y herramientas) va por horaParaAlma_ (apps-script/horaalma.js). */
function horaMomento_(h) { h = Number(h) || 0; return h < 6 ? 'madrugada' : h < 12 ? 'mañana' : h < 19 ? 'tarde' : 'noche'; }
function horaPantallaHm_(h, m) {
  h = ((Number(h) || 0) % 24 + 24) % 24; m = Number(m) || 0;
  return (h % 12 || 12) + ':' + ('0' + m).slice(-2) + (h < 12 ? ' a. m.' : ' p. m.');
}
function horaReloj_(h, m) { h = ((Number(h) || 0) % 24 + 24) % 24; return ('0' + (h % 12 || 12)).slice(-2) + ':' + ('0' + (Number(m) || 0)).slice(-2); }
/* La hora (0–23) y los minutos de un instante en una zona: { h, m }; null si no es una fecha. */
function horaPartes_(v, zona) {
  if (v === null || v === undefined || v === '') return null;
  var ms = v instanceof Date ? v.getTime() : typeof v === 'number' ? v : Date.parse(String(v).trim());
  if (isNaN(ms)) return null;
  var tz = zona || (typeof calendarioZonaJuan_ === 'function' ? calendarioZonaJuan_() : CFG.TZ);
  var p = Utilities.formatDate(new Date(ms), tz, 'H:mm').split(':');   // hora interna (0–23), solo para armar la que se ve
  return { h: Number(p[0]), m: Number(p[1]) };
}
function horaPantalla_(v, zona) { var p = horaPartes_(v, zona); return p ? horaPantallaHm_(p.h, p.m) : ''; }
