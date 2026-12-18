/* ═══ PLAN ANTES DE EJECUTAR: LA ESCALERA DE CAMINOS (Juan, 13-dic-2026; specs/2026-12-13-alma-orquestadora, T2) ═══
   Juan, 13-dic-2026: «cuando estamos dando una instrucción se está yendo directamente a la ejecución y debe haber un
   proceso donde alguien revise, planifique la mejor ruta y después ejecute». Y sobre el paralelo: «Ponga iPad, an iPhone,
   a los Cuatro Fantásticos, a todos a trabajar en lo mismo».

   Cómo va un pedido de Los 4 (cuatrolanzar.js):
     1. caminoPlan_ (aquí, sin IA y sin red): mira el pedido y sugiere el camino más corto de la escalera.
     2. El Coordinador arma el plan con UN solo llamado (herramienta planear), sin navegar: el camino, una frase para la
        píldora («Plan: …») y las partes independientes, cada una con su rol (y, si importa, su aparato).
     3. caminoRevisar_ (aquí, sin IA) lo revisa: si existe un camino más corto y el plan no dice por qué no sirve, lo
        devuelve; nunca deja pasar una sesión, un código, una tarjeta ni un pago; ninguna parte repetida.
     4. Con el plan puesto (cuatroPlanPoner_, cuatro.js), las partes se reparten solas a quien esté libre. Sin plan, la
        herramienta repartir se niega.
   Alma ejecuta sin esperar el sí de Juan (Juan, 13-dic-2026, pregunta 1: A), salvo pagar, enviar a terceros, borrar o
   reservar, que siguen pidiendo su sí donde ya lo piden (Aprobar pago, propuesta de mensaje, permiso de borrado).
   Check con dobles: .github/caminos.js. */

/* La escalera de caminos (docs/GLOSARIO.md «Escalera de caminos»), del más rápido al más lento. */
var CAMINOS_ = ['ya_sabe', 'receta', 'api', 'robot', 'navegador', 'juan'];
var CAMINOS_NOMBRE_ = { ya_sabe: 'lo que ya está en el pedido', receta: 'una receta', api: 'una API o un conector', robot: 'el robot del Hub', navegador: 'el Navegador', juan: 'Juan' };
var CAMINO_PARTES_MAX_ = 6;

function caminoNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }

/* ¿El pedido es un TRÁMITE (hacerlo, no investigarlo)? Juan, 18-dic-2026: pidió por voz «tramitemos los antecedentes
   policíacos el día de hoy… que pueda tomar acción inmediatamente en el app»; el pedido cayó en «Buscador con la búsqueda
   web», Los 4 solo buscaron y Juan nunca vio una pantalla. Un trámite va por el Navegador: abre la página oficial y lo
   lleva hasta donde le toca a Juan («Te toca a ti»). Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md) */
var CAMINO_TRAMITE_DOC_ = /\b(dpi|pasaporte|antecedentes|certificado de (nacimiento|antecedentes|matrimonio|defuncion)|renap|licencia de conducir|visa|nacionalidad|residencia|apostill\w*|sat|nit|constancia (oficial|de \w+)|partida de nacimiento|acta de nacimiento|solvencia)\b/;
var CAMINO_TRAMITE_VERBO_ = /\b(saca\w*|sacar\w*|saque\w*|solicit\w*|pedir|pide|pideme|pidan|renuev\w*|renov\w*|gestion\w*|consig\w*|obten\w*|apostillar\w*|apostillame)\b/;
function caminoEsTramite_(objetivo) {
  var o = String(objetivo || ''), n = caminoNorm_(o);
  /* Preguntas, resúmenes y lo que va a otra persona no son un trámite de Juan. */
  if (/[¿?]/.test(o) || /\b(como (se |va|van)|como tramit\w*|en que quedo|que documentos|requisitos|dime|resume\w*|resumen|correo|ya llego|ya llegaron|cuanto cuesta|cuales son)\b/.test(n)) return false;
  if (/\b(pidele|pideles|pidanle|(pide|pidan|pedir|pedirle|solicita|solicitale) (a|al|a la|a los|a las) [a-z])/.test(n)) return false;
  if (/\bcopias?\b|\bse piden?\b|\b(ssl|software|adobe|office|windows|programa)\b/.test(n)) return false;
  /* «tramita» como orden gana siempre (también con «busca y tramita» o «investiga y luego tramita»). */
  if (/\btramit\w*/.test(n)) return true;
  /* «saca, pide, solicita, renueva…» cuenta solo con un documento oficial (o un paso previo, tramitePrevio_). */
  return CAMINO_TRAMITE_VERBO_.test(n) && (CAMINO_TRAMITE_DOC_.test(n) || (typeof tramitePrevio_ === 'function' && tramitePrevio_(n)));
}

/* El camino más corto que se ve en el pedido (reglas, sin IA ni red). → { camino, texto, tramite? } */
function caminoPlan_(objetivo) {
  var n = caminoNorm_(objetivo), C = function (c, t) { return { camino: c, texto: t }; };
  if (caminoEsTramite_(objetivo)) return { camino: 'navegador', tramite: true, texto: 'Trámite: el Navegador abre la página oficial en su pestaña y lo lleva hasta donde le toca a Juan (entrar, pagar, firmar, la cita); el Buscador solo si falta dar con la página' };
  if (/\b(bloque\w*|cierr\w*|cerrar)\b/.test(n) && /\b(calendario|fechas?|noches?|disponib\w*)\b/.test(n)) return C('api', 'Hospitable por API: el Navegador prepara el bloqueo (bloquear_calendario) y Juan lo aprueba con un sí');   // Decisión 057
  if (/\b(enlace|link|url)\b/.test(n) && /\b(public\w*|airbnb|booking|anuncio)\b/.test(n) && !/\bfoto/.test(n)) return C('api', 'Hospitable por API (ver_propiedad), sin abrir pestañas');
  if (/\b(hospitable|regla|reglas|mensajes? automaticos?|plantilla)\b/.test(n) && /\b(cambi|edit|reemplaz|corrig|actualiz|pon|quit)\w*/.test(n)) return C('receta', 'Receta del editor de Hospitable (reemplazar, tecla, esperar 4 s, salir)');
  if (/\bfoto/.test(n) && /\b(sub|reemplaz|cambi|corregid|pon)\w*/.test(n)) return C('navegador', 'Navegador en las pestañas de agente: un anuncio por aparato; el Revisor mira la página pública');
  if (/\b(reservas?|huesped\w*|check ?in|calendario)\b/.test(n)) return C('api', 'Hospitable por API (solo leer), sin abrir pestañas');
  return C('api', 'Buscador con la búsqueda web; pestaña solo si hace falta una página');
}

/* Revisar el plan del Coordinador. p = { texto, camino, porque_no, partes: [{ rol, objetivo, aparato }] }; ped: el pedido
   (sus roles permitidos); sug: caminoPlan_ del pedido. → { ok, plan (limpio), avisos } o { ok: false, error } */
function caminoRevisar_(p, ped, sug) {
  p = p || {}; sug = sug || {};
  var no = function (m) { return { ok: false, error: m }; };
  var texto = String(p.texto || '').replace(/\s+/g, ' ').trim();
  if (texto.length < 10) return no('Falta el plan en una frase (sale en la píldora como «Plan: …»).');
  var camino = String(p.camino || '');
  if (CAMINOS_.indexOf(camino) < 0) return no('camino: ' + CAMINOS_.join(', ') + ' (la escalera, del más rápido al más lento).');
  var secreto = typeof cuatroSecreto_ === 'function' ? cuatroSecreto_ : function () { return ''; };
  var noPaso = typeof cuatroNoEsPaso_ === 'function' ? cuatroNoEsPaso_ : secreto;
  var s = secreto(texto); if (s) return no(s);
  /* La revisión: un camino más corto que el elegido necesita el porqué (no se navega lo que la API ya trae). */
  var porque = String(p.porque_no || '').trim(), corto = CAMINOS_.indexOf(sug.camino);
  if (corto >= 0 && CAMINOS_.indexOf(camino) > corto && porque.length < 10)
    return no('Hay un camino más corto: ' + CAMINOS_NOMBRE_[sug.camino] + ' (' + sug.texto + '). Úsalo, o di en porque_no por qué no sirve.');
  var roles = (ped && ped.roles) || ['buscador', 'navegador', 'revisor'], vistos = {}, partes = [], avisos = [];
  var L = Array.isArray(p.partes) ? p.partes : [];
  if (!L.length) return no('Faltan las partes del plan: cada una con su rol y lo que debe traer.');
  if (L.length > CAMINO_PARTES_MAX_) return no('Máximo ' + CAMINO_PARTES_MAX_ + ' partes: junta las que van juntas.');
  for (var i = 0; i < L.length; i++) {
    var x = L[i] || {}, rol = String(x.rol || ''), obj = String(x.objetivo || '').replace(/\s+/g, ' ').trim(), ap = String(x.aparato || '');
    if (['buscador', 'navegador', 'revisor'].indexOf(rol) < 0) return no('Parte ' + (i + 1) + ': rol buscador, navegador o revisor.');
    if (roles.indexOf(rol) < 0) return no('En este pedido solo se reparte a: ' + (roles.join(', ') || 'nadie') + '.');
    if (obj.length < 8) return no('Parte ' + (i + 1) + ': falta qué debe traer, en una frase.');
    var m = noPaso(obj); if (m) return no('Parte ' + (i + 1) + ': ' + m);
    if (ap && ['ipad', 'iphone'].indexOf(ap) < 0) return no('Parte ' + (i + 1) + ': aparato ipad, iphone o vacío (el Hub elige).');
    var k = caminoNorm_(obj); if (vistos[k]) return no('La parte ' + (i + 1) + ' repite otra: nada se hace dos veces.');
    vistos[k] = 1;
    /* Reservar: la parte llega hasta antes de confirmar; el sí es de Juan. */
    if (/\b(reserv(ar|a ya|en)|confirmar la reserva|hacer la reserva)\b/.test(k) && !/sin confirmar/.test(k)) { obj += ' (sin confirmar: se detiene antes de reservar)'; avisos.push('La parte ' + (i + 1) + ' se detiene antes de reservar: el sí es de Juan.'); }
    /* El especialista de la Agencia para esta parte (agencia.js, Decisión 072): un id limpio o nada; cuatrolanzar.js
       comprueba que esté entre los candidatos del pedido. */
    partes.push({ rol: rol, objetivo: obj, aparato: ap, especialista: String(x.especialista || ''), porque_especialista: String(x.porque_especialista || '').slice(0, 140) });
  }
  /* Un trámite se hace, no se investiga: sin una parte del Navegador el plan vuelve (Decisión 124). */
  var yaNav = !!(ped && ped.plan && (ped.plan.partes || []).some(function (x) { return x.rol === 'navegador'; }));   // un previo del Navegador ya salió
  if ((sug.tramite || (ped && ped.tramite)) && roles.indexOf('navegador') >= 0 && !yaNav && !partes.some(function (x) { return x.rol === 'navegador'; }))
    return no('Es un trámite: falta una parte del Navegador que abra la página oficial y lo lleve hasta donde le toca a Juan («Te toca a ti»). Buscar no basta.');
  if (camino === 'navegador' && partes.length === 1 && partes[0].rol !== 'revisor') avisos.push('Una sola parte con navegador: si el pedido tiene partes independientes (un anuncio por aparato), pártelo para que trabajen a la vez.');
  return { ok: true, plan: { texto: texto, camino: camino, porque_no: porque.slice(0, 200), partes: partes }, avisos: avisos };
}
