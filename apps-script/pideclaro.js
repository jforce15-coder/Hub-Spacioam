/* ── Pedido específico (Juan, 31-dic-2026: «si en OneSignal aparecía App ID, aparecían un montón de keys, crear un API key… era
   muy difícil saber para mí cuál era exactamente el que necesitaban. Tiene que ser muy claro para el usuario») ──
   Decisión 259 (docs/decisiones/259-los-4-guian-dentro-de-la-pagina.md)
   UNA sola función decide si lo que Los 4 le piden a Juan dentro de una página está claro: pideClaro_(p). La usan la herramienta
   pedir_a_juan (cuatrolanzar.js), «Conseguir la llave» (llaves.js) y, para el texto suelto de terminar, pideClaroTexto_.
   Un pedido vago («busca la llave») vuelve al agente con lo que le falta: nunca llega a Juan.
   Una sola cosa a la vez: qué hacer, su nombre tal como sale en la página, dónde está, cómo es, qué NO es y qué hacer con ella.
   Nunca pasa por aquí el valor de una llave, una contraseña ni un código: esos los pide la página y los escribe Juan. */
var PIDE_CORTO_MAX_ = 59;   // la frase de arriba en la app (alma-app InstruccionReglas.tope): menos de 60 letras
var PIDE_DETALLE_MAX_ = 420;
var PIDE_VERBO_ = { copiar: 'Copia', tocar: 'Toca', elegir: 'Elige', llenar: 'Llena' };
/* Palabras que solas no dicen cuál: con puras de estas no hay nombre. */
var PIDE_VAGO_ = /^(a|al|el|la|los|las|un|una|tu|tus|mi|su|de|del|en|the|your|esa?|ese|eso|esta?|esto|aqui|ahi|alli|abajo|arriba|pagina|sitio|web|pantalla|llaves?|claves?|keys?|tokens?|ids?|codigos?|identificador(es)?|botones|boton|button|enlaces?|link|campos?|opcion(es)?|datos?|valor(es)?|numeros?|credencial(es)?|secretos?|secret|cosas?|cuenta|nuevo|nueva|correcto|correcta|necesario|necesaria|servicio)$/;
/* Lo que va con pedir_permiso, no como «toca este botón». */
var PIDE_DELICADO_ = /^(elimin|borr|delete|remove|pag(a|o|ue)|pay|compr|buy|purchase|transfer|envia(r)? dinero|send money|autoriz|authorize|allow|permit|conceder|dar acceso|grant|cancel|cerrar (la |mi )?cuenta|close account|deactivat|desactiv|revoc|revoke)/;
function pideLlano_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[«»"“”'.,:;¿?¡!()]/g, ' ').replace(/\s+/g, ' ').trim(); }
function pideVago_(t) { var w = pideLlano_(t).split(' ').filter(Boolean); return !w.length || w.every(function (x) { return PIDE_VAGO_.test(x); }); }
function pideFrase_(t) { t = String(t || '').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, ''); return t ? t.charAt(0).toUpperCase() + t.slice(1) + '.' : ''; }

/* p: { hacer: copiar|tocar|elegir|llenar, nombre, donde, como_es, no_es, luego } → { ok, corto, nombre, detalle } o { ok: false, error } (qué corregir). */
function pideClaro_(p) {
  p = p || {};
  var no = function (e) { return { ok: false, error: e }; }, limpio = function (t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); };
  var verbo = Object.prototype.hasOwnProperty.call(PIDE_VERBO_, String(p.hacer)) ? PIDE_VERBO_[p.hacer] : '';
  var nombre = limpio(p.nombre).replace(/^[«"“']+|[»"”']+$/g, '').trim(), donde = limpio(p.donde), es = limpio(p.como_es), noEs = limpio(p.no_es), luego = limpio(p.luego);
  if (!verbo) return no('hacer: ' + Object.keys(PIDE_VERBO_).join(', ') + '. Una sola cosa a la vez.');
  if (/\b(contrasena|password|passcode|pin|codigo de (verificacion|seguridad|acceso)|cvv|cvc|tarjeta)\b/.test(pideLlano_(nombre))) return no('Entrar, un código o una tarjeta no se piden aquí: abre la página y la app le muestra a Juan el campo, sin que nadie lo vea.');
  if (pideVago_(nombre)) return no('nombre: cópialo tal como sale en la página, ej. App ID. «' + (nombre || 'vacío') + '» no dice cuál: lee la página y mira cómo se llama.');
  if (p.hacer !== 'copiar' && PIDE_DELICADO_.test(pideLlano_(nombre))) return no('Borrar, pagar, transferir, dar acceso o cerrar la cuenta no se piden aquí: usa pedir_permiso, que se lo pregunta a Juan con todo claro.');
  if (/https?:|www\.|\b[a-z0-9-]+\.(com|net|org|io|app|co|gt|me|dev|info|xyz)\b/i.test([nombre, donde, es, noEs, luego].join(' '))) return no('Sin enlaces ni direcciones: la página ya está abierta y lo que copie se pega en Ajustes › Llaves.');
  if (p.hacer === 'copiar' && /( y | e | o | and | or |,|\/|\+)/i.test(nombre)) return no('nombre: una sola cosa a la vez. Pide la primera; cuando Juan diga «Listo», pides la siguiente.');
  if (donde.length < 4 || pideVago_(donde)) return no('donde: en qué parte de esa página está, con los nombres que salen ahí, ej. arriba, en «API keys and IDs».');
  if (p.hacer === 'copiar') {
    if (es.length < 8 || pideVago_(es)) return no('como_es: cómo se reconoce sin escribir el valor, ej. un código largo con guiones.');
    if (noEs.length < 4) return no('no_es: lo parecido de esa página que NO es, ej. la Organization ID. Si no hay nada parecido, dilo: nada más se le parece.');
    if (luego.length < 8) return no('luego: qué hace Juan con eso, ej. pégalo en Ajustes › Llaves.');
  }
  var corto = verbo + ' «' + nombre + '»';
  if (corto.length > PIDE_CORTO_MAX_) return no('nombre: muy largo para leerlo de un vistazo (caben ' + (PIDE_CORTO_MAX_ - verbo.length - 3) + ' letras). Usa solo lo que dice el botón o el rótulo.');
  var detalle = [/^est[aá]\b/i.test(donde) ? donde : 'Está ' + (/^(en|arriba|abajo|al|a la|dentro|debajo|junto)\b/i.test(donde) ? '' : 'en ') + donde.replace(/^(En|Arriba|Abajo|Al|A la|Dentro|Debajo|Junto)\b/, function (x) { return x.toLowerCase(); }),
    !es ? '' : /^(es|son)\b/i.test(es) ? es : 'Es ' + es, !noEs ? '' : /^(no|nada)\b/i.test(noEs) ? noEs : 'No es ' + noEs, luego].map(pideFrase_).filter(Boolean).join(' ');
  if (detalle.length > PIDE_DETALLE_MAX_) return no('Muy largo: donde, como_es, no_es y luego caben en ' + PIDE_DETALLE_MAX_ + ' letras entre los cuatro.');
  /* El valor nunca viaja: ni una llave, ni una tarjeta, aunque la haya visto en la página. */
  var todo = corto + ' ' + detalle;
  if (typeof cuatroPareceLlave_ === 'function' && cuatroPareceLlave_(todo) || typeof cuatroPareceTarjeta_ === 'function' && cuatroPareceTarjeta_(todo) || /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/i.test(todo)) return no('Eso trae el valor. Di cómo se reconoce, sin escribirlo.');
  return { ok: true, corto: corto, nombre: nombre, detalle: detalle };
}
/* Lo que el Coordinador escribe suelto en «necesito»: si pide una llave, un ID o un token sin decir cuál («Copia la API key de
   OneSignal»), vuelve. Si pide entrar a un sitio sin decir en qué pestaña, también. Lo demás (elegir, una duda) pasa como siempre. → el error, o '' */
function pideClaroTexto_(t) {
  var n = pideLlano_(t); if (!n) return '';
  /* Entrar: la sesión de la pestaña de un agente es suya. Si Juan entra en su propio navegador, ahí no sirve: hay que decirle dónde. */
  if (/\b(inici\w* (la |tu )?sesion|log ?in|sign ?in|loguea\w*|(entres|entra|entrar) (a|en) tu cuenta|tu contrasena)\b/.test(n) && !/\b(sesiones de los 4|pestana)\b/.test(n))
    return 'necesito: dile dónde entrar para que sirva. Lo mejor: que el Navegador abra esa página en su pestaña; la app se la muestra a Juan ahí mismo y, al entrar, lo lleva a la página del encargo. Si hoy no se puede, escribe que entre en Sesiones de los 4, en la pestaña del Navegador: entrar en otra parte no sirve.';
  var pide = /\b(api ?keys?|rest api|app ?ids?|tokens?|credencial(es)?|(llaves?|claves?) (de|del) (la )?(api|app|servicio|cuenta))\b/.test(n)
    || /\b(busc|copi|consig|consegu|cre|dam|pasam|peg|trae|necesit)\w*\s+(\S+\s+){0,2}(llaves?|keys?|ids?)\b(?!\s+(del?|para el) (apart|edific|puert|carro|cas))/.test(n);
  if (!pide || /«[^»]{2,40}»|"[^"]{2,40}"/.test(String(t))) return '';
  return 'necesito: eso no dice cuál. Escribe su nombre entre «» tal como sale en la página, dónde está, qué parecido NO es y dónde se pega (ej. Copia «App ID» en Settings › API keys and IDs; no es la Organization ID; pégalo en Ajustes › Llaves). Mejor todavía: que el Navegador deje la página abierta ahí y use pedir_a_juan.';
}
