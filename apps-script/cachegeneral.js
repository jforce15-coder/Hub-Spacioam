/* Lo general primero, para la caché (ahorro, 23-dic-2026).
   La caché de la IA solo reusa lo que es igual desde la primera letra. El redactor y el control de calidad mandaban la base
   de conocimiento detrás de NIVEL, HOY y HORA LOCAL, que cambian en cada mensaje: se pagaba completa cada vez.
   Aquí se separan las entradas iguales para todas las propiedades (aplica_a vacío o «*») de las de esta propiedad: las
   generales se mudan al inicio, con la marca de caché, y en el mensaje quedan las demás. No se pierde ni se reescribe nada.
   El bloque tiene que ser idéntico en TODAS las conversaciones: si unas lo llevaran y otras no, habría dos cachés y se
   escribiría más de lo que se ahorra. Por eso, si la base entera no cabe en su tope (a alguna propiedad se le podría cortar
   una entrada general), nadie lo lleva y todo sigue como antes. El robot ia_cache dice si cabe.
   Check: .github/cache-prefijo.js. */
var KB_TOPE_ = 8000;       // letras de la base que recibe un turno (conocimiento_)
var KB_GENERAL_ = null;    // lo general de la última lectura de la base, en esta ejecución
var GENERAL_NOTA_ = '(las entradas generales ya están arriba, en «BASE DE CONOCIMIENTO GENERAL»)';

function kbSeccion_(r) { return '## ' + s_(r.tema).trim() + '\n' + s_(r.contenido).trim(); }
/* filas: las entradas activas de la base, sin parqueo. → { secciones: las generales, en orden, letras, cabe } */
function kbGeneral_(filas) {
  var letras = filas.map(kbSeccion_).join('\n\n').length;
  return { letras: letras, cabe: letras <= KB_TOPE_,
    secciones: filas.filter(function (r) { var a = s_(r.aplica_a).trim(); return !a || a === '*'; }).map(kbSeccion_) };
}
/* kb: la base de este turno (conocimiento_). → { general, propio }; general vacío = como siempre, todo en el mensaje. */
function cacheGeneral_(kb) {
  var todo = { general: '', propio: kb }, g = KB_GENERAL_;
  if (!kb || !g || !g.cabe || !g.secciones.length) return todo;
  var resto = '\n\n' + kb + '\n\n';
  for (var n = 0; n < g.secciones.length; n++) {
    var i = resto.indexOf('\n\n' + g.secciones[n] + '\n\n');
    if (i < 0) return todo;
    resto = resto.slice(0, i) + resto.slice(i + 2 + g.secciones[n].length);
  }
  resto = resto.trim();
  return { general: 'BASE DE CONOCIMIENTO GENERAL DE SPACIO AM (políticas y datos vigentes, iguales para todas las propiedades):\n' + g.secciones.join('\n\n'),
    propio: GENERAL_NOTA_ + (resto ? '\n' + resto : '') };
}

/* Cuánto dura la caché de lo fijo del chat: 5 minutos, o 1 hora con la propiedad IA_CHAT_CACHE_1H = 1. Escribirla por 1 h
   cuesta 2 veces la entrada (la de 5 min, 1,25): solo conviene si evita más del 40 % de los arranques en frío. Eso lo dice
   el robot ia_cache (frias y frias_que_salva_1h de «Chat operativo»); de fábrica, apagada. */
function cacheChat_() {
  var si = false; try { si = PropertiesService.getScriptProperties().getProperty('IA_CHAT_CACHE_1H') === '1'; } catch (e) {}
  return si ? { type: 'ephemeral', ttl: '1h' } : { type: 'ephemeral' };
}
