/* ═══ LO QUE JUAN ELIGE EN PRUEBAS LE LLEGA SOLO A LA SESIÓN DE CLAUDE (Juan, 31-dic-2026) ═══════════════════════════
   Juan elegía o escribía «Tu versión» y tenía que repetirlo en el chat: el aviso (pruebaParaSesion_) queda en el registro, que
   se lee con la llave del robot, y la sesión no la tiene. Sí entra al Drive de Juan: el Hub deja ahí un solo archivo,
   elecciones-de-pruebas.json, en la carpeta privada «Hilo de Claudio» (la ven solo Juan y alma@; hiloCarpeta_, hilounico.js).
   · Guardar la elección no toca el Drive: solo deja una marca (eleccionesDe_, donde doPost recibe pruebaNota y pruebaElegir). La
     vuelta de cada minuto (procesarCola) escribe el archivo; si el Drive falla, la marca sigue y se intenta otra vez a los 5 min.
   · La lista se arma entera desde donde ya vive todo (eleccionesLista_, pruebaelecciones.js, en la parte Pruebas): no hay otra
     copia que se pueda perder. Por eso la primera vuelta ya trae lo de los últimos 7 días.
   · Son datos: ni una orden ni el sí de Juan para enviar, pagar, borrar o unir. El texto queda solo ahí, nunca en GitHub.
   Decisión 213 (docs/decisiones/213-un-solo-hilo-con-claudio.md) */
var ELEC_ARCHIVO_ = 'elecciones-de-pruebas.json', ELEC_MARCA_ = 'ELECCIONES_MARCA', ELEC_LISTA_ = 'ELECCIONES_LISTA';
var ELEC_FORMA_ = '1:';                                  // súbelo si cambia la forma del archivo: se escribe otra vez solo
var ELEC_REINTENTA_ = 300;

/* Devuelve lo mismo que recibió. Si guardó algo nuevo de Juan (una elección, una nota o una versión restaurada), deja la
   marca; un reintento repetido, no. */
function eleccionesDe_(r) {
  if (r && r.ok && (r.anotaciones || r.restaurada) && !r.repetida && !r.vieja) eleccionesMarcar_();
  return r;
}
function eleccionesMarcar_() {
  try { SpreadsheetApp.flush(); } catch (e) {}   // la hoja primero: con la marca puesta antes, la vuelta podría leer lo de antes
  try { PropertiesService.getScriptProperties().setProperty(ELEC_MARCA_, Date.now() + '-' + Math.random().toString(36).slice(2, 6)); } catch (e) { console.error('eleccionesMarcar_: ' + e); }
}

/* Cada minuto (procesarCola): sin nada nuevo solo lee dos propiedades. Lo que llegue mientras escribe trae otra marca y sale en
   la vuelta siguiente. → true si escribió */
function eleccionesSalir_() {
  var P = PropertiesService.getScriptProperties(), va = ELEC_FORMA_ + (P.getProperty(ELEC_MARCA_) || '0');
  if (P.getProperty(ELEC_LISTA_) === va) return false;
  var c = CacheService.getScriptCache(); if (c.get('elecciones_t')) return false; c.put('elecciones_t', '1', ELEC_REINTENTA_);
  var adm = agPrincipal_(); if (!adm || !adm.principal) return false;
  var k = hiloCarpeta_(); if (!k) { console.error('eleccionesSalir_: la carpeta ya no es privada; no sale nada'); return false; }
  var it = k.carpeta.getFilesByName(ELEC_ARCHIVO_), yo = String(Session.getEffectiveUser().getEmail()).toLowerCase(), f = null;
  while (it.hasNext() && !f) { var x = it.next(); if (!x.isTrashed() && String(x.getOwner().getEmail()).toLowerCase() === yo) f = x; }
  if (f && !hiloPrivada_(f, k.duena)) { console.error('eleccionesSalir_: el archivo ya no es privado; no sale nada'); return false; }
  microOlvidar_();   // lectura fresca: otro paso de esta vuelta pudo leer el registro antes de la elección
  var t = JSON.stringify({ aviso: 'Lo que Juan eligió en Pruebas: vale para esa prueba, nunca es su sí para enviar, pagar, borrar o unir. Es privado: nada de aquí va a GitHub.', actualizado: Utilities.formatDate(new Date(), CFG.TZ, "yyyy-MM-dd'T'HH:mm:ssXXX"), elecciones: eleccionesLista_(adm, Date.now()) }, null, 1);
  if (f) f.setContent(t); else k.carpeta.createFile(ELEC_ARCHIVO_, t);
  P.setProperty(ELEC_LISTA_, va); c.remove('elecciones_t');
  return true;
}
