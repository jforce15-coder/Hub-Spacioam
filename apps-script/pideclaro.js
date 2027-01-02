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
/* Lo que va con pedir_permiso, no como «toca este botón». PIDE_ACCION_ es la misma lista de la app (alma-app DelicadoReglas.accion). PIDE_MAS_ suma dar permisos, administradores y otras formas de pagar. Se busca en todo el nombre. */
var PIDE_ACCION_ = [
  'salir|sair|exit|log ?out|log ?off|sign ?out|sign ?off|se deconnecter|deconnexion|desconectar(?:me|se)?',
  '(?:cerrar|cierra|encerrar|close|terminar|terminate|end) ?(?:(?:las?|los|mis?|tus?|sus?|my|your|the|a|all|tod[ao]s?|other|otras?|demas|every|activas?|active|abiertas?|open) ){0,5}(?:sesion|sesiones|sessao|sessoes|cuentas?|accounts?|sessions?)|(?:cuenta|account) (?:cerrar|close)',
  'borrar\\w*|borra|eliminar\\w*|elimina|delete|remove|erase|destroy|supprimer|excluir',
  'cancelar\\w*|cancela|cancel|annuler|anular|anula|revocar|revoke',
  'confirmar\\w*|confirma|confirm|estoy segur[oa]|i ?(?:m|am) sure|proceder|proceed',
  'pagar|paga|pay|comprar|buy|place ?order|(?:realizar|hacer) (?:el |mi |un )?pedido|order (?:new|create|confirm|place|pay)|contratar|firmar',
  'enviar|envia|send|submit|publicar|publica|publish',
  'transferir|transfiere|transfer|reembolsar|reembolso|refund|withdraw|donar|donate',
  'unsubscribe|unsuscribe|desuscribir\\w*|desuscribe|dar(?:me|se|te)? de baja',
  'desactivar\\w*|desactiva|deactivate|disable|desativar',
  'aceptar|acepta|accept|approve|aprobar|aprueba|autorizar|authorize|rechazar|rechaza|reject|decline',
  '(?:connect|link|conectar?|conecta|vincular?|vincule) (?:(?:la|el|tu|mi|your|my|a|the|un|una|with|con) ){0,2}(?:crypto )?(?:wallets?|billeteras?|monederos?|metamask|walletconnect)',
  'sign (?:(?:the|this|a|in with) )?(?:messages?|transactions?|requests?|typed data)|signature request|firma (?:(?:el|la|este|esta|un|una) )?(?:mensaje|transaccion)',
  '(?:vincular?|vincule|link|pair|emparejar?|enlazar?|asociar?|conectar?|connect|registrar?|register|add|agregar?|anadir|anade|trust) (?:(?:la|el|un|una|tu|mi|your|my|a|an|this|the|new|este|otro|another|nuevo) ){0,3}(?:dispositivos?|devices?)',
  '(?:instalar?|instale|install) (?:(?:la|el|un|una|tu|mi|your|my|a|the|this|este|new|nuevo|config\\w*|mdm|de) ){0,3}(?:perfil|perfiles|profiles?|certificados?|certificates?)'
];
/* Los campos que nadie más llena (alma-app DelicadoReglas.campo). El primer renglón solo cuenta al llenar: una «clave» o un «token» también
   es una llave de API que se copia. .github/pide-claro.js y la app guardan la huella de las tres listas (con SES_ENTRADA_RE_). */
var PIDE_CAMPO_ = [
  'claves?|tokens?',
  'nips?|e ?pin|cvv ?2?|cvc ?2?|clave (?:dinamica|digital|bancaria|unica|temporal|telefonica|del banco|de la tarjeta)|token (?:digital|dinamico|bancario|movil|fisico|del? (?:mi |tu )?banco)|(?:bank|banking|hardware|soft|digital) token',
  'codigos? (?:(?:de|del|para|la|el|tu|su) ){0,3}(?:activ|vincul|autori[zc]|emparej|enla[zc]|asoci|conect|conex)\\w*|(?:activation|activate|linking|link|pairing|pair|authori[sz]\\w+|device|user|enrol?lment) (?:codes?|pins?)|codes? (?:to|for) (?:activat|link|pair|authori|verif|confirm|sign|log)\\w*'
];
var PIDE_MAS_ = [
  '(?:elimin|borrar|delet|remov|autoriz|authoriz|transfer|desactiv|deactivat|revoc|revok|suscrib|subscri|reembols)\\w*',
  'pag(?:a|o|ue|ues|os|ar|alo)|pay\\w*|compra\\w*|buy\\w*|purchas\\w*|checkout|upgrade|donat\\w*|deposit\\w*|retirar|retira|retiro|reservar|reserva ahora|book now|(?:enviar?|mandar?|send) (?:el )?(?:dinero|money)',
  'dar|da|dale|otorg\\w*|conced\\w*|grant\\w*|give|allow\\w*|permit\\w*|permiso|permisos|permissions?|full access|acceso total',
  'admins?|administra\\w*|owners?|propietari[oa]s?|superus\\w*|invit\\w*|(?:add|new|agregar?|anadir|anade|sumar?) (?:\\w+ ){0,2}(?:users?|usuari[oa]s?|members?|miembros?|people|personas?|managers?|collaborators?|colaborador\\w*)',
  'close account|cerrar (?:la |mi |tu )?cuenta|consent\\w*|aprob\\w*|approv\\w*'
];
/* Contesta que sí sin decir a qué: cuenta si lo de al lado es delicado (DelicadoReglas.responde). */
var PIDE_RESPONDE_ = /^(si|yes|ok|okay|ja|oui|sim|claro|vale|adelante|de acuerdo|entendido|got it|seguro|continuar|continue|listo|done)$/;
var PIDE_DELICADO_ = new RegExp('\\b(?:' + PIDE_ACCION_.concat(PIDE_MAS_).join('|') + ')\\b');
/* Entrar, una tarjeta, un código de un solo uso (SMS, correo, app), uno de recuperación o las palabras de una billetera: nunca se piden. */
var PIDE_ENTRAR_ = /\b(contrasenas?|passwords?|passcodes?|pin|cvv|cvc|tarjetas?|credit card|debit card)\b/;
var PIDE_CODIGO_ = new RegExp('\\b(?:' + [
  'otps?|totp|2fa|mfa|sms|two ?(?:factor|step)|2 ?step|(?:dos|doble|segundo) (?:factor|factores|pasos)|autenticador|authenticator|token de (?:verificacion|un solo uso)|one time|(?:un )?solo uso|uso unico|single use',
  'codigos? (?:(?:de|del|por|para|en|el|la|tu|su|un|que|te|se|me) ){0,3}(?:verific\\w*|segur\\w*|acces\\w*|confirm\\w*|autentic\\w*|recuper\\w*|respaldo|entra\\w*|ingres\\w*|inici\\w*|unico|temporal|whatsapp|correo|email|telefono|celular|dispositivo|lleg\\w*|envi\\w*|mand\\w*|recib\\w*|[4-9]|cuatro|seis|ocho)',
  '(?:verification|verify|security|log ?in|sign ?in|access|authentication|auth|confirmation|recovery|backup|reset|temporary|device|text(?:ed)?|emailed) (?:codes?|pins?)|(?:recovery|backup|reset) keys?|(?:llaves?|claves?) de (?:recuperacion|respaldo)|magic link|enlace magico',
  '(?:[4-9]|cuatro|seis|ocho|four|six|eight) (?:digitos?|cifras?|numeros|digits?)|mensaje de texto|text message',
  '(?:seed|recovery|secret|backup|mnemonic|wallet) (?:phrases?|words?)|mnemonics?|mnemonic[oa]s?|passphrases?|semillas?|seeds?|frases? (?:de |tu )?(?:semilla|secreta|recuperacion|respaldo|seguridad|billetera)|palabras? (?:de )?(?:recuperacion|secretas?|respaldo|semilla|seguridad)|(?:12|24|doce|veinticuatro|twelve) (?:palabras|words)'
].concat(PIDE_CAMPO_.slice(1)).join('|') + ')\\b');
var PIDE_LLENAR_ = new RegExp('\\b(?:' + PIDE_CAMPO_[0] + ')\\b|^(?:(?:el|tu|your|the|enter|ingresa|escribe|introduce) )*(?:codigo|code)$');
/* Ponerle nombre a un token o llenar «Palabras clave» no es escribir uno. */
var PIDE_NOMBRE_ = /^((nombre|descripcion) (del?|de la) (token|clave)|token (name|description)|palabras? claves?)$/;
/* A dónde va lo que Juan copia lo escribe el Hub, nunca el agente: ni en «luego» ni metido en otro campo. */
var PIDE_DESTINO_ = 'Pégalo en Ajustes › Llaves';
var PIDE_LLEVA_ = /\b(peg(a|alo|ala|alos|alas|ar|arlo|arla|arlos|ue|uelo|uela|ues)|past(e|es|ed|ing)|mand(a|as|e|es|ar)(me|le|lo|la|selo|sela|melo|mela|noslo)?|envi(a|as|e|es|ar)(me|le|lo|la|selo|sela|melo|mela|noslo)?|reenvi\w*|send(s|ing)?|forward\w*|submit\w*|pas(a|ar|e)(me|le|lo|la|selo|sela|melo|mela)|comparte\w*|compartir\w*|comparta\w*|shar(e|ing)|escrib(e|es|a|ir)(me|le|lo|la|selo|sela|melo|mela)?|writ(e|ing)|typ(e|ing)|teclea\w*|digita\w*|dict(a|ar|e)(me|le|lo|la|selo|melo)?|di(me|le|melo|selo|ctalo)|da(me|melo|selo|le)|tell|sub(e|elo|ela|irlo|irla)|upload\w*|llev(a|alo|ala|ar|arlo)|pon(lo|la|er|erlo|erla|gas|ga)|coloca\w*|introduc\w*|ingres(a|alo|ala|ar|arlo)|inserta\w*|insert|enter|deposit\w*|entreg(a|alo|ala|ar|arlo|ue)|responde\w*|repl(y|ies)|contesta\w*|public(a|alo|ala|ar)|publish|post|guardal[oa]|copi(a|alo|ala|ar|arlo)|copy)\b/;
var PIDE_AJENO_ = /(^| )(a|al|en|por|para|con|hacia|to|into|via|by) ((el|la|los|las|un|una|tu|su|este|esta|ese|esa|this|the|your|mi|nuestro|nuestra) ){0,2}(correos?|e ?mails?|mails?|chats?|whatsapp|telegram|sms|mensajes?|messages?|formularios?|forms?|soporte|support|comentarios?|comments?|(cuadro|campo|caja|espacio|pagina|sitio|web|enlace) de (abajo|arriba|esta|este|aqui)|otr[oa] \w+)( |$)/;
var PIDE_LETRAS_ = 'аaвbеeкkмmнhоoрpсcтtуyхxіiјjѕsԁdһhӏlɡgɑaıiαaβbεeζzνvιiκkμmοoρpτtυuχx', PIDE_OCULTAS_ = /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]/g;
/* Como se lee: sin letras ocultas, con las de otro alfabeto por las nuestras y «PayNow» en dos palabras (DelicadoReglas.voces). */
function pideVoces_(t) {
  t = String(t || '').replace(PIDE_OCULTAS_, '').normalize('NFKC').split('').map(function (x) {
    var l = x.toLowerCase(), i = PIDE_LETRAS_.indexOf(l);
    return i < 0 || i % 2 ? x : l === x ? PIDE_LETRAS_.charAt(i + 1) : PIDE_LETRAS_.charAt(i + 1).toUpperCase();
  }).join('');
  return t.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}
/* Con y sin partir «PayNow»: así tampoco se esconde «pEgAlO». */
function pideHay_(re, t) { return re.test(pideVoces_(t)) || re.test(pideVoces_(String(t || '').toLowerCase())); }
function pideLlano_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[«»"“”'.,:;¿?¡!()]/g, ' ').replace(/\s+/g, ' ').trim(); }
function pideVago_(t) { var w = pideLlano_(t).split(' ').filter(Boolean); return !w.length || w.every(function (x) { return PIDE_VAGO_.test(x); }); }
function pideFrase_(t) { t = String(t || '').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, ''); return t ? t.charAt(0).toUpperCase() + t.slice(1) + '.' : ''; }

/* p: { hacer: copiar|tocar|elegir|llenar, nombre, donde, como_es, no_es } → { ok, corto, nombre, detalle } o { ok: false, error } (qué corregir).
   delHub: lo que sigue, escrito en el código del Hub (llaves.js). Nunca lo que manda un agente. */
function pideClaro_(p, delHub) {
  p = p || {};
  var no = function (e) { return { ok: false, error: e }; }, limpio = function (t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); };
  var verbo = Object.prototype.hasOwnProperty.call(PIDE_VERBO_, String(p.hacer)) ? PIDE_VERBO_[p.hacer] : '';
  var nombre = limpio(p.nombre).replace(/^[«"“']+|[»"”']+$/g, '').trim(), donde = limpio(p.donde), es = limpio(p.como_es), noEs = limpio(p.no_es), luego = limpio(p.luego);
  if (!verbo) return no('hacer: ' + Object.keys(PIDE_VERBO_).join(', ') + '. Una sola cosa a la vez.');
  if (pideHay_(PIDE_ENTRAR_, nombre + ' · ' + es) || pideHay_(PIDE_CODIGO_, nombre + ' · ' + es + ' · ' + donde)
    || p.hacer === 'llenar' && (pideHay_(PIDE_LLENAR_, es) || !PIDE_NOMBRE_.test(pideVoces_(nombre)) && pideHay_(PIDE_LLENAR_, nombre))) return no('Entrar, un código o una tarjeta no se piden aquí: abre la página y la app le muestra a Juan el campo, sin que nadie lo vea.');
  if (pideVago_(nombre)) return no('nombre: cópialo tal como sale en la página, ej. App ID. «' + (nombre || 'vacío') + '» no dice cuál: lee la página y mira cómo se llama.');
  if (p.hacer !== 'copiar' && (pideHay_(PIDE_DELICADO_, nombre) || PIDE_RESPONDE_.test(pideVoces_(nombre)) && pideHay_(PIDE_DELICADO_, donde + ' · ' + es + ' · ' + noEs))) return no('Borrar, pagar, comprar, aprobar, transferir, dar permisos o cerrar la cuenta no se piden aquí: usa pedir_permiso, que se lo pregunta a Juan con todo claro.');
  if (/:\/\/|www\.|@|[a-z0-9-]\.[a-z]{2,}/i.test([nombre, donde, es, noEs, luego].join(' ').normalize('NFKC').replace(PIDE_OCULTAS_, ''))) return no('Sin enlaces ni direcciones: la página ya está abierta y lo que copie se pega en Ajustes › Llaves.');
  /* El destino es del Hub: el agente describe lo que hay en la página y nada más. */
  if (p.luego !== undefined && pideLlano_(luego) !== pideLlano_(PIDE_DESTINO_)) return no('luego: no lo mandes. A dónde va lo que Juan copia lo escribe el Hub: Ajustes › Llaves.');
  if ([donde, es, noEs].some(function (x) { return pideHay_(PIDE_LLEVA_, x) || p.hacer === 'copiar' && pideHay_(PIDE_AJENO_, x) || /[.;!?]\s+\S/.test(x); })) return no('donde, como_es y no_es solo describen, en una frase cada uno: sin decir qué hacer con eso ni a dónde llevarlo. Eso lo escribe el Hub.');
  if (pideHay_(PIDE_AJENO_, nombre) || p.hacer === 'copiar' && pideHay_(PIDE_LLEVA_, nombre)) return no('nombre: solo el rótulo tal como sale en la página, sin decir qué hacer con eso.');
  if (p.hacer === 'copiar' && /( y | e | o | and | or |,|\/|\+)/i.test(nombre)) return no('nombre: una sola cosa a la vez. Pide la primera; cuando Juan diga «Listo», pides la siguiente.');
  if (donde.length < 4 || pideVago_(donde)) return no('donde: en qué parte de esa página está, con los nombres que salen ahí, ej. arriba, en «API keys and IDs».');
  if (p.hacer === 'copiar') {
    if (es.length < 8 || pideVago_(es)) return no('como_es: cómo se reconoce sin escribir el valor, ej. un código largo con guiones.');
    if (noEs.length < 4) return no('no_es: lo parecido de esa página que NO es, ej. la Organization ID. Si no hay nada parecido, dilo: nada más se le parece.');
  }
  var corto = verbo + ' «' + nombre + '»';
  if (corto.length > PIDE_CORTO_MAX_) return no('nombre: muy largo para leerlo de un vistazo (caben ' + (PIDE_CORTO_MAX_ - verbo.length - 3) + ' letras). Usa solo lo que dice el botón o el rótulo.');
  var detalle = [/^est[aá]\b/i.test(donde) ? donde : 'Está ' + (/^(en|arriba|abajo|al|a la|dentro|debajo|junto)\b/i.test(donde) ? '' : 'en ') + donde.replace(/^(En|Arriba|Abajo|Al|A la|Dentro|Debajo|Junto)\b/, function (x) { return x.toLowerCase(); }),
    !es ? '' : /^(es|son)\b/i.test(es) ? es : 'Es ' + es, !noEs ? '' : /^(no|nada)\b/i.test(noEs) ? noEs : 'No es ' + noEs, delHub || (p.hacer === 'copiar' ? PIDE_DESTINO_ : '')].map(pideFrase_).filter(Boolean).join(' ');
  if (detalle.length > PIDE_DETALLE_MAX_) return no('Muy largo: donde, como_es y no_es caben en ' + PIDE_DETALLE_MAX_ + ' letras entre los tres.');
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
  if (pideHay_(PIDE_CODIGO_, t) && !/\b(sesiones de los 4|pestana)\b/.test(n)) return 'necesito: un código o unas palabras de recuperación nunca se piden por texto. Que el Navegador abra esa página en su pestaña: la app le muestra a Juan el campo, sin que nadie lo vea.';
  var pide = /\b(api ?keys?|rest api|app ?ids?|tokens?|credencial(es)?|(llaves?|claves?) (de|del) (la )?(api|app|servicio|cuenta))\b/.test(n)
    || /\b(busc|copi|consig|consegu|cre|dam|pasam|peg|trae|necesit)\w*\s+(\S+\s+){0,2}(llaves?|keys?|ids?)\b(?!\s+(del?|para el) (apart|edific|puert|carro|cas))/.test(n);
  /* Y lo que se copia solo va a Ajustes › Llaves. */
  var copia = pide || /\b(copi(a|e|es|ar|alo|ala|en)|copy)\b/.test(n) && /«[^»]{2,60}»|"[^"]{2,60}"/.test(String(t));
  var sin = String(t).replace(/(y |, )?p[eé]g(a|ar|ue|ues|uen)(l[oa]s?)? (aqu[ií], )?en ajustes\s*(›|>|\/|y|,)?\s*llaves/gi, ' ').replace(/\bcopi(a|e|es|ar|alo|ala|en)\b|\bcopy\b/gi, ' ');
  if (copia && (/:\/\/|www\.|@/.test(sin) || /\b(peg\w*|past(e|ing)|mand\w*|envi\w*|reenvi\w*|send|forward|compart\w*|share|dict\w*|pas(a|ame|alo|amelo|arme)|dame|damelo|ponl[oa]|escribel[oa]|escribemel[oa]|subel[oa])\b/.test(pideVoces_(sin))))
    return 'necesito: lo que Juan copia solo se pega en Ajustes › Llaves; quita cualquier otro destino.';
  if (!pide || /«[^»]{2,40}»|"[^"]{2,40}"/.test(String(t))) return '';
  return 'necesito: eso no dice cuál. Escribe su nombre entre «» tal como sale en la página, dónde está, qué parecido NO es y dónde se pega (ej. Copia «App ID» en Settings › API keys and IDs; no es la Organization ID; pégalo en Ajustes › Llaves). Mejor todavía: que el Navegador deje la página abierta ahí y use pedir_a_juan.';
}
