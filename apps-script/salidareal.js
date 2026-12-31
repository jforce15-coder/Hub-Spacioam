/* ═══ SALIDA REAL · lo que escribe el huésped (Juan, 31-dic-2026: «saber exactamente cuándo el huésped ya salió») ═══════
   La cerradura no dice quién salió. Cuando el huésped lo escribe el día de su salida, el Hub se lo cuenta a Epi (acción
   «salidaRealAnotar», Epi-spacioam apps-script/salidareal.js), que junta las señales y decide el estado.
   Es más estricto que la despedida: RE_DESPEDIDA_ también acepta «gracias por todo» o un «ok», y eso no prueba que salió.
   · salidaRealDice_(texto): 'salio' solo si lo dice en pasado y en primera persona, lo que sigue cabe en una lista corta
     («ya salimos a desayunar» no) y el mensaje no nombra a otra persona que pueda quedarse. 'adentro' si dice que él u otra
     persona sigue ahí. '' en todo lo demás: ante la duda, nada.
   · salidaRealNotar_: en el turno del huésped solo apunta (sin internet), aunque Alma no le vaya a contestar.
   · salidaRealProcesar_: después, en la pasada de cada minuto, mira que la reserva salga hoy y le avisa a Epi. Si Epi no
     contesta, «ya salió» se intenta 5 veces; «sigo adentro», todo el día y cada vez más espaciado (hasta cada 30 min).
     Nada de esto frena la respuesta al huésped.
   «Ya salió» va una vez por reserva; se vuelve a contar si después escribe que sigue adentro y luego que ahora sí salió. «Sigo
   adentro» se cuenta cada vez que lo escribe, aunque no haya escrito antes que salió: puede que lo haya dicho recepción, y
   eso solo lo sabe Epi. Epi ordena las señales por la hora del mensaje: no importa cuál llegue primero.
   A Epi viajan el apartamento, la fecha, la señal y la hora: nunca el nombre, el mensaje ni el código. No le escribe a nadie.
   Apagado de fábrica: SALIDA_REAL = 1 en Ajustes › Diagnóstico. Con Epi apagado, solo lo anota aquí.
   Robot salida_real: si está encendido, lo último que anotó y cómo lo ve Epi, sin mensajes ni reservas. Check con dobles: .github/salida-real.js. */

var SALIDA_REAL_DIA_ = 'SALIDA_REAL_DIA';       // solo lo de hoy: { f, q: [{ r, que, t, n, v }], s: { <reserva>: { que, t } } }
var SALIDA_REAL_NOTAS_ = 'SALIDA_REAL_NOTAS';   // las últimas 40: [{ t, apto, que, como }]
var SALIDA_REAL_SUELTAS_ = 'SALIDA_REAL_SUELTAS';   // lo que se apuntó con el candado ocupado: [{ r, m: [{ que, t }] }]
var SALIDA_REAL_INTENTOS_ = 5, SALIDA_REAL_TOMADA_MS_ = 360000;   // lo que otra pasada ya tomó: lo que dura una ejecución

function salidaRealOn_() { return PropertiesService.getScriptProperties().getProperty('SALIDA_REAL') === '1'; }

/* ── Qué dice el mensaje (sin acentos y en minúsculas) ── */
var SALIDA_REAL_LUGAR_ = '(?:(?:el|la|del|de la|the|o|do|nuestro|our) )?(?:apartamento|apartamentos|apto|apt|depa|departamento|unidad|alojamiento|propiedad|edificio|apartment|unit|place|property|building|airbnb)(?: \\d{1,4}| [a-z]\\d{1,2})?';
/* Lo único que puede seguir a «ya salimos»: nada, el lugar, el aeropuerto, la hora o un gracias. */
var SALIDA_REAL_SIGUE_ = '(?= *(?:$|[,:)(-]|(?:y |and |e )?(?:muchas |mil |many )?(?:gracias|thanks|thank you|obrigad[oa])|(?:rumbo |camino |on our way )?(?:al|hacia el|para el|to the|for the) (?:aeropuerto|airport)|(?:como )?(?:a las|at|hace|around) \\d[\\d: ]*(?:(?:am|pm|a m|p m|min|mins|minutos?|minutes?|horas?|hours?|hrs?|h|ago|oclock|de la manana|en punto) *)*(?:$|[,:)(-]|(?:y |and )?(?:muchas |mil |many )?(?:gracias|thanks|thank you)|(?:al|hacia el|para el|to the|for the) (?:aeropuerto|airport)|(?:y|and) (?:dejamos|deje|entregamos|entregue|todo|left|everything))|(?:hoy|today|this morning|esta manana|temprano|early|already|now)(?: *$| *[,:)(-])|(?:y|and|e) (?:dejamos|deje|entregamos|entregue|todo|we left|i left|left|everything|deixamos)|todos? *$))';
var SALIDA_REAL_SI_ = [
  '\\bya (?:nosotros )?(?:salimos|sali|hemos salido)(?: (?:de|del) ' + SALIDA_REAL_LUGAR_ + ')?',
  '\\bya (?:nos fuimos|me fui)(?: (?:de|del) ' + SALIDA_REAL_LUGAR_ + ')?',
  '\\b(?:ya )?(?:desocupamos|desocupe)(?: ' + SALIDA_REAL_LUGAR_ + ')?',
  '\\bya (?:entregamos|entregue|dejamos|deje)(?: ' + SALIDA_REAL_LUGAR_ + ')',
  '\\bya (?:entregamos|entregue)(?: (?:las?|el) (?:llaves?|tarjetas?|control(?:es)?))?(?: (?:en|a) (?:la )?(?:recepcion|garita|porteria|lobby|seguridad))?',
  '\\b(?:ya )?(?:dejamos|deje|entregamos|entregue) (?:las?|el) (?:llaves?|tarjetas?) (?:en|a|con) (?:la |el )?(?:recepcion|garita|porteria|lobby|seguridad|guardia|recepcionista)',
  '\\b(?:ya )?(?:hicimos|hice|hemos hecho|he hecho) (?:el |nuestro |mi )?check ?out',
  '\\b(?:we|i)(?: have|ve)?(?: just| already| now)* (?:checked out|vacated|moved out)(?: (?:of )?' + SALIDA_REAL_LUGAR_ + ')?',
  '\\b(?:we|i)(?: have|ve)?(?: just| already| now)* left(?: ' + SALIDA_REAL_LUGAR_ + ')?',
  '\\b(?:we|i)(?: are| am|re|m)(?: just| already| now| all)* (?:checked out|out of ' + SALIDA_REAL_LUGAR_ + ')',
  '\\bja (?:saimos|sai|fizemos o check ?out|fiz o check ?out)(?: (?:de|do) ' + SALIDA_REAL_LUGAR_ + ')?'
].map(function (x) { return new RegExp(x + SALIDA_REAL_SIGUE_); });
/* Lo que le quita certeza a esa frase: va a pasar, casi, una condición, una negación, o piensa volver a entrar. */
var SALIDA_REAL_DUDA_ = /\b(?:casi|cuando|si|apenas|en cuanto|hasta|antes|despues de que|una vez|no|nunca|todavia|aun|manana|ayer|vamos|saliendo|estamos por|por salir|pronto|when|once|if|until|before|after|almost|about to|going to|will|gonna|not|havent|never|yesterday|tomorrow|soon|quando|se|nao|quase)\b|\ben (?:unos |un |una )?(?:\d+ )?(?:min|minutos?|rato|ratito|momento|hora|horas)\b|\bin (?:a |an )?(?:\d+ )?(?:min|minutes?|hours?|bit|while)\b/;
var SALIDA_REAL_VUELVE_ = /\b(?:regres|volv|vuelv)\w* (?:por|al? (?:apartamento|apto|depa|edificio|recoger|traer)|en (?:un|una|unos|\d)|a las|mas tarde|luego|despues)\b|\b(?:come|coming|go|going|be|heading) back (?:for|to (?:the|get|grab|pick)|in (?:a|an|\d)|at \d|later)\b|\bsalen? (?:a las|en|mas tarde|luego|despues)\b|\b(?:falta|faltan|queda|quedan|quedo) (?:mi|un|una|alguien|\d|el resto)\b/;
var SALIDA_REAL_ADENTRO_ = new RegExp('\\b(?:sigo|seguimos|sigue|siguen|(?:todavia|aun) (?:estoy|estamos|esta|estan)|(?:estoy|estamos) (?:todavia|aun)) (?:aqui|ahi|adentro|dentro|en ' + SALIDA_REAL_LUGAR_ + ')(?! en (?!' + SALIDA_REAL_LUGAR_ + '))' +
  '|\\b(?:todavia|aun) no (?:salimos|salgo|he salido|hemos salido|nos vamos|nos hemos ido|me voy)\\b|\\bno (?:hemos|he) salido\\b' +
  '|\\b(?:regresamos|regrese|volvimos|volvi) (?:al?|a el) ' + SALIDA_REAL_LUGAR_ +
  '|\\b(?:is|are) still (?:there|inside|sleeping|in ' + SALIDA_REAL_LUGAR_ + ')' +
  '|\\b(?:we|i)(?: are| am|re|m) (?:still|back) (?:here|inside|in|at)\\b(?! (?:guatemala|town|the (?:city|lobby|area|country)))|\\b(?:we|i) (?:have not|havent|did not|didnt) (?:left|leave|checked out|check out)(?: yet)?\\b' +
  '|\\bainda (?:estamos|estou) (?:aqui|dentro|no ' + SALIDA_REAL_LUGAR_ + ')');
/* Otra persona: nombrarla ya es una duda, porque «ya salí» no dice que ella también. En el texto se cambia por QQ. */
var SALIDA_REAL_PERSONA_ = new RegExp('\\b(?:(?:mi|mis|nuestr[oa]s?|el|la|los|las|un|una|unos|unas|dos|tres|otr[oa]s?|my|our|the|his|her|a|some|two|three|other|\\d) ){0,3}(?:' +
  'espos[oa]s?|marido|mujer|novi[oa]s?|prometid[oa]|pareja|mamas?|papas?|madre|padres|hij[oa]s?|nin[oa]s?|bebes?|herman[oa]s?|abuel[oa]s?|niet[oa]s?|prim[oa]s?|ti[oa]s?|sobrin[oa]s?|suegr[oa]s?|cunad[oa]s?|amig[oa]s?|familia|familiares|companer[oa]s?|acompanantes?|colegas?|jef[ea]|chic[oa]s|muchach[oa]s?|senor[oa]?s?|niner[oa]|perr[oa]s?|perrit[oa]s?|gat[oa]s?|mascotas?|' +
  'alguien|algun[oa]s|personas?|gente|huesped(?:es)?|demas|(?:los|las) otr[oa]s|resto|un[oa] de nosotros|ell[oa]s?|minha [a-z]+|meus? [a-z]+|minhas [a-z]+|' +
  'wife|husband|spouse|partner|girlfriend|boyfriend|fiancee?|moms?|dads?|mother|father|parents|kids?|child|children|baby|brothers?|sisters?|siblings?|daughters?|sons|(?:my|our) son|mi padre|cousins?|aunt|uncle|grandma|grandpa|grandmother|grandfather|grandparents|nephews?|niece|in ?laws|friends?|buddy|buddies|family|roommates?|coworkers?|colleagues?|nanny|babysitter|dog|cat|pet|' +
  'someone|somebody|people|person|guests?|others|rest|(?:some|one|two|three|half|part|most) of (?:us|them)|they|theyre|he|hes|she|shes)\\b', 'g');
/* Lo que no es una duda aunque la nombre: «mi esposa y yo», «no queda nadie», «a mi familia le encantó», «esperamos volver». */
var SALIDA_REAL_LIMPIA_ = [
  [/(?:\bqq\b,? (?:(?:y|and|e) )?)+(?=qq\b)/g, ''],
  [/\bqq,? (?:y|and|e) (?=(?:yo|i|eu)\b)/g, ''],
  [/\b(?:ya )?no (?:queda|hay|esta|se quedo) nadie(?: mas)?(?: (?:ahi|aqui|adentro|dentro|en (?:el|la) [a-z]+))?|\bnadie (?:mas )?(?:sigue|queda|esta|se quedo)(?: (?:ahi|aqui|adentro|dentro|en (?:el|la) [a-z]+))?|\b(?:nobody|no one|noone)(?: else)? (?:is|s)(?: still| left)?(?: (?:here|there|inside|in the [a-z]+))?/g, ' '],
  [/\b(?:a )?qq (?:la paso|la pasaron|la pasamos|disfruto|disfrutaron|disfrutamos|(?:le|les|nos) (?:encanto|gusto)|(?:really |absolutely )?(?:loved|enjoyed))\b/g, ' '],
  [/\b(?:hope|hoping|love|like|want|cant wait|esperamos|espero|ojala|encantaria|gustaria|quisieramos)(?: [a-z]+)? (?:come back|be back|coming back|going back|go back|return|volver|volvamos|regresar|regresemos)(?: (?:soon|pronto|again))?\b/g, ' ']
];
var SALIDA_REAL_CUARTO_ = '(?:(?:el|la|su|the|my|our|his|her) )?(?:bano|cuarto|habitacion|cama|sala|cocina|ducha|room|bedroom|bathroom|bed|shower|kitchen)';
/* «Aquí en el lobby» o «se queda en otro hotel» no es adentro. */
var SALIDA_REAL_OTRO_LADO_ = '(?! (?:en|at|in|with|con) (?!' + SALIDA_REAL_LUGAR_ + '|' + SALIDA_REAL_CUARTO_ + '))';
var SALIDA_REAL_AHI_ = '(?:aqui|ahi|alla|alli|arriba|adentro|dentro|here|there|inside|upstairs|(?:en|in|inside|at) (?:' + SALIDA_REAL_LUGAR_ + '|' + SALIDA_REAL_CUARTO_ + '))\\b' + SALIDA_REAL_OTRO_LADO_;
var SALIDA_REAL_HACE_ = '(?:durmiendo|dormid[oa]s?|dormindo|descansando|banando(?:se)?|duchando(?:se)?|empacando|recogiendo|alistando(?:se)?|arreglando(?:se)?|vistiendo(?:se)?|terminando de|sleeping|asleep|resting|showering|in the shower|packing|getting ready|getting dressed|finishing up)\\b';
var SALIDA_REAL_UNAS_ = '(?: (?!no\\b|not\\b)[a-z]+){0,3}? ';   // hasta tres palabras en medio, sin una negación
/* QQ sigue ahí, haciendo algo ahí, se queda, falta o sale más tarde. */
var SALIDA_REAL_ALGUIEN_ = [
  '\\bqq' + SALIDA_REAL_UNAS_ + '(?:esta|estan|sigue|siguen|todavia|aun|ainda|anda|andan|is|are|still|s)' + SALIDA_REAL_UNAS_ + '?(?:' + SALIDA_REAL_AHI_ + '|' + SALIDA_REAL_HACE_ + ')',
  '\\bqq (?:' + SALIDA_REAL_AHI_ + '|' + SALIDA_REAL_HACE_ + ')',
  '\\b(?:sigue|siguen|sigo|seguimos|esta|estan|estoy|estamos|anda|andan|todavia|aun|is|are|am|im|re|still)(?: (?:todavia|aun|still|all|just))? ' + SALIDA_REAL_HACE_,
  '\\b(?:hay|there is|theres|there are)(?: (?:todavia|aun|still))? qq(?: (?:' + SALIDA_REAL_AHI_ + '|still\\b))',
  '\\bqq' + SALIDA_REAL_UNAS_ + '(?:se quedan?|se quedo|se quedaron|se quedaran?|va a quedarse|quedan?|quedo|stays?|stayed|staying|remains?)\\b(?! (?:encantad|fascinad|feli|sorprendid|impresionad|maravillad|con ganas))' + SALIDA_REAL_OTRO_LADO_,
  '\\b(?:se )?(?:quedan?|quedo|quedaron)(?: (?:solo|todavia|aun|ahi|adentro))? qq\\b' + SALIDA_REAL_OTRO_LADO_,
  '\\b(?:falta|faltan)(?: solo)? qq\\b',
  '\\bqq' + SALIDA_REAL_UNAS_ + '(?:salen?|saldran?|se van?|leaves?|leaving|checks? ?out|checking ?out|be out) (?:a las|como a las|hasta|mas tarde|despues|luego|at|by|around|later|after|soon)\\b',
  '\\bqq (?:(?:todavia |aun )?no (?:ha|han) salido|(?:hasnt|havent|has not|have not|didnt|did not) (?:left|leave|checked ?out|check ?out))',
  '\\b(?:nadie ha salido|nos quedamos (?:aqui |adentro )?hasta|me quedo (?:aqui |adentro )?hasta|se (?:quedan?|quedo|quedaron) (?:aqui|ahi|adentro|dentro|hasta)(?! en (?:el lobby|recepcion)))\\b'
].map(function (x) { return new RegExp(x); });
/* Salió por un rato, pide más tiempo, o no salieron todos. */
var SALIDA_REAL_RATO_ = /\b(?:a|para|por|to|for|get|grab|having|tomar) (?:(?:un|una|el|la|some|a|the|our|dar) ){0,2}(?:desayun|almorz|almuerz|comer|comida|cenar?\b|cafe|caminar|caminata|pasear|paseo|vuelta|compras|comprar|super\b|supermercado|tour|gimnasio|gym|breakfast|brunch|lunch|dinner|coffee|walk|shopping|hike|groceries|food|swim|eat)|\b(?:regresamos|regreso|volvemos|vuelvo)\b(?! a (?!las|la |el ))|\b(?:be|coming|come|heading) (?:right )?back\b(?! home)|\bbrb\b|\b(?:un rato|un ratito|for a (?:bit|while))\b|\b(?:solo yo|yo sol[oa]|only me|just me|not (?:everyone|everybody|all)|no todos|excepto|menos|except|la mitad)\b|\b(?:necesit[a-z]+|ocupamos|need|give us|danos|denos|dennos|nos dan|bajamos|bajo|ya casi) (?:[a-z0-9]+ ){0,4}?(?:min|mins|minutos?|minutes?|momento|momentito|rato|ratito|hora|hour|tiempo|time)\b/;
/* Alguien o algo que no se sabe si es persona («Ana está arriba», «Ana sale a las 11»): no se cuenta ninguna de las dos. */
var SALIDA_REAL_NOSABE_ = new RegExp('\\b(?:esta|estan|sigue|siguen|is|are)' + SALIDA_REAL_UNAS_ + '?(?:' + SALIDA_REAL_AHI_ + ')|\\bs (?:' + SALIDA_REAL_HACE_ + ')|\\b(?:se quedan?|se quedo|se quedaron|leaves?|leaving|stays|staying) (?:at|until|till|later|hasta|conmigo)\\b');
var SALIDA_REAL_COSA_ = /\b(?:maletas?|equipaje|cargador|cosas|llaves?|llavero|control|bolsas?|bags?|luggage|charger|stuff|things|keys?|remote|trash|towels?|doors?|lights?|everything|carro|car|puerta|luz|luces|ventanas?|aire|basura|toallas?|comida|todo|flight|vuelo|bus|shuttle|taxi|uber)\b/;

function salidaRealDice_(texto) {
  var t = String(texto || '').slice(0, 1500).toLowerCase().normalize('NFC').replace(/(^|[^a-zà-ÿ])sí(?![a-zà-ÿ])/g, '$1').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(he|she)['’]s\b/g, '$1 is').replace(/\b(we|they)['’]re\b/g, '$1 are').replace(/\bi['’]m\b/g, 'i am').replace(/\b(wife|husband|mom|dad|son|daughter|friend|brother|sister|partner|boyfriend|girlfriend)['’]s (?=still|asleep|sleeping|in |inside|there|here|upstairs|packing)/g, '$1 is ')
    .replace(/[’'`´]/g, '').replace(/check[\s-]+out/g, 'checkout')
    .replace(/(^|[.!\n] *)si,|\bahora si\b/g, '$1')   // un «sí» que afirma no es un «si» de condición
    .replace(/ +/g, ' ').replace(SALIDA_REAL_PERSONA_, 'qq');
  t = SALIDA_REAL_LIMPIA_.reduce(function (x, l) { return x.replace(l[0], l[1]); }, t);
  var salio = false, duda = SALIDA_REAL_VUELVE_.test(t) || SALIDA_REAL_RATO_.test(t) || /\bqq\b/.test(t);
  var frases = t.split(/(?<=[.!?;\n])|(?=¿)/).map(function (f) { return { pregunta: /[?¿]/.test(f), f: f.replace(/[^a-z0-9,:)( -]+/g, ' ').replace(/ +/g, ' ').trim() }; });
  for (var i = 0; i < frases.length; i++) {
    var f = frases[i].f; if (!f) continue;
    var cosa = SALIDA_REAL_COSA_.test(f), ahi = SALIDA_REAL_ADENTRO_.exec(f);
    if (ahi && (!cosa || /\b(?:sigo|seguimos|estoy|estamos|we|i|no|regres[a-z]+|volvi[a-z]*)\b/.test(ahi[0]))) return 'adentro';   // la duda siempre cae del lado de «hay alguien»
    if (SALIDA_REAL_ALGUIEN_.some(function (r) { return r.test(f); })) return 'adentro';
    if (!cosa && SALIDA_REAL_NOSABE_.test(f)) duda = true;
    if (frases[i].pregunta) continue;
    /* La duda se busca en el pedazo que lo dice y en lo que va antes, no en el resto del mensaje. */
    f.split(/,|\bpero\b|\bbut\b/).reduce(function (antes, x) {
      var va = (antes + ' ' + x).trim();
      if (!SALIDA_REAL_DUDA_.test(va) && SALIDA_REAL_SI_.some(function (r) { return r.test(x.trim()); })) salio = true;
      return va;
    }, '');
  }
  return salio && !duda ? 'salio' : '';
}

/* ── Apuntar, en el turno del huésped: sin internet ── */
function salidaRealHoy_(d) { return Utilities.formatDate(d || ahora_(), CFG.TZ, 'yyyy-MM-dd'); }
function salidaRealLeer_(P, hoy) {
  var d = null; try { d = JSON.parse(P.getProperty(SALIDA_REAL_DIA_) || 'null'); } catch (e) {}
  return d && d.f === hoy && Array.isArray(d.q) && d.s ? d : { f: hoy, q: [], s: {} };   // lo de ayer se suelta
}
/* mensajes: [{ texto, t (ms) }], del más viejo al más nuevo. */
function salidaRealNotar_(resId, mensajes) {
  resId = String(resId || '');
  if (!resId || /^[a-z]+:/.test(resId) || !salidaRealOn_()) return 0;   // consultas y números sin reserva no tienen salida
  var hoy = salidaRealHoy_(), dicen = (mensajes || []).map(function (m) { return { t: Number(m.t), que: salidaRealDice_(m.texto) }; })
    .filter(function (m) { return m.que && m.t > 0 && salidaRealHoy_(new Date(m.t)) === hoy; });
  if (!dicen.length) return 0;
  var P = PropertiesService.getScriptProperties();
  return conCandado_(function () {
    var d = salidaRealLeer_(P, hoy), n = salidaRealApuntar_(d, resId, dicen);
    if (n) P.setProperty(SALIDA_REAL_DIA_, JSON.stringify(d));
    return n;
  }, { espera: 2000, ocupado: function () {   // con el candado ocupado no se pierde: queda suelto y la pasada lo junta
    P.setProperty(SALIDA_REAL_SUELTAS_, JSON.stringify(salidaRealLista_(P, SALIDA_REAL_SUELTAS_).concat([{ r: resId, m: dicen }])));
    return 0;
  } });
}
/* Suma a la cola de hoy lo que es nuevo de esa reserva. Devuelve cuántas. */
function salidaRealApuntar_(d, resId, dicen) {
  var n = 0;
  dicen.forEach(function (m) {
    var u = d.s[resId];
    if (u && (m.t <= u.t || (m.que === u.que && m.que === 'salio'))) return;   // «ya salió», una vez; «sigo adentro», cada vez que lo escribe
    if (m.que === 'adentro') d.q = d.q.filter(function (x) { return !(x.r === resId && x.que === 'adentro'); });   // la nueva toma el lugar de la que esperaba y sale ya
    d.s[resId] = { que: m.que, t: m.t }; d.q.push({ r: resId, que: m.que, t: m.t, n: 0 }); n++;
  });
  return n;
}
function salidaRealLista_(P, clave) { var l = []; try { l = JSON.parse(P.getProperty(clave) || '[]'); } catch (e) {} return Array.isArray(l) ? l : []; }

/* ── Contárselo a Epi, fuera del turno ── */
function salidaRealProcesar_() {
  var P = PropertiesService.getScriptProperties();
  if (!(P.getProperty(SALIDA_REAL_DIA_) || P.getProperty(SALIDA_REAL_SUELTAS_)) || !salidaRealOn_()) return 0;
  var hoy = salidaRealHoy_(), clave = function (x) { return x.r + '|' + x.t; };
  var mias = conCandado_(function () {
    var d = salidaRealLeer_(P, hoy), ahora = Date.now(), sueltas = salidaRealLista_(P, SALIDA_REAL_SUELTAS_), cambio = false, notas = [];
    if (sueltas.length) {
      sueltas.forEach(function (x) { salidaRealApuntar_(d, x.r, (x.m || []).filter(function (m) { return salidaRealHoy_(new Date(m.t)) === hoy; })); });
      P.deleteProperty(SALIDA_REAL_SUELTAS_); cambio = true;
    }
    d.q = d.q.filter(function (x) {   // el tope se mira aquí, antes de mandar: vale también si la pasada anterior se cortó
      if (x.v > ahora || !salidaRealAgotada_(x)) return true;
      salidaRealSoltar_(d, x); notas.push({ t: x.t, apto: '', que: x.que, como: 'sin respuesta' }); cambio = true; return false;
    });
    var l = d.q.filter(function (x) { return !(x.v > ahora); }).sort(function (a, b) { return (b.que === 'adentro') - (a.que === 'adentro') || a.t - b.t; }).slice(0, 5);   // primero «sigo adentro»
    l.forEach(function (x) { x.n++; x.v = ahora + Math.max(SALIDA_REAL_TOMADA_MS_, salidaRealEspera_(x)); });
    if (l.length || cambio) P.setProperty(SALIDA_REAL_DIA_, JSON.stringify(d));
    salidaRealNotasMas_(P, notas);
    return l;
  }, { espera: 2000, ocupado: [] });
  if (!mias.length) return 0;
  var res = {};
  mias.forEach(function (x) { try { res[clave(x)] = salidaRealContar_(x, hoy); } catch (e) { console.error('salidaRealContar_: ' + e); res[clave(x)] = { otra: true, como: 'sin respuesta' }; } });
  conCandado_(function () {
    var d = salidaRealLeer_(P, hoy), notas = [];
    d.q = d.q.filter(function (x) {
      var r = res[clave(x)]; if (!r) return true;
      if (r.otra && !salidaRealAgotada_(x)) { x.v = Date.now() + salidaRealEspera_(x); return true; }
      if (r.otra) salidaRealSoltar_(d, x);
      notas.push({ t: x.t, apto: r.apto || '', que: x.que, como: r.como });
      return false;
    });
    P.setProperty(SALIDA_REAL_DIA_, JSON.stringify(d));
    salidaRealNotasMas_(P, notas);
  }, { espera: 10000, ocupado: null });   // si no lo consigue, vuelve a salir en 6 min: Epi reconoce la misma señal
  return mias.length;
}
/* «Sigo adentro» no se agota: 1, 2, 4… hasta 30 minutos entre intentos, todo el día. */
function salidaRealAgotada_(x) { return x.que !== 'adentro' && x.n >= SALIDA_REAL_INTENTOS_; }
function salidaRealEspera_(x) { return x.que === 'adentro' ? Math.min(30, Math.pow(2, Math.min(x.n, 6) - 1)) * 60000 : 0; }
/* No se pudo contar: si el huésped lo vuelve a escribir, cuenta otra vez. */
function salidaRealSoltar_(d, x) { var u = d.s[x.r]; if (u && u.t === x.t) u.que = ''; }
function salidaRealNotas_(P) { return salidaRealLista_(P, SALIDA_REAL_NOTAS_); }
function salidaRealNotasMas_(P, notas) { if (notas.length) P.setProperty(SALIDA_REAL_NOTAS_, JSON.stringify(salidaRealNotas_(P).concat(notas).slice(-40))); }
/* Una señal: la reserva tiene que estar confirmada y salir hoy. { como, apto, otra: hay que reintentar } */
function salidaRealContar_(x, hoy) {
  var r = hosp_('get', '/reservations/' + x.r + '?include=properties');
  if (r.code !== 200) return { otra: true, como: 'sin reserva' };
  var d = (r.json && r.json.data) || {}, apto = s_(d.properties && d.properties[0] && d.properties[0].name);
  var estado = s_(d.status || (d.reservation_status && d.reservation_status.current && d.reservation_status.current.category));
  if (!apto || !reservaEstadoOk_(estado) || s_(d.check_out || d.departure_date).slice(0, 10) !== hoy) return { como: 'no sale hoy' };
  cupoCanal_('Epi');
  var j = epiPost_('salidaRealAnotar', { propiedad: apto, fecha: hoy, senal: x.que, ts: x.t }), e = (j && j.data) || {};
  if (e.ok) return { como: e.modo === 'ensayo' ? 'ensayo' : 'anotada', apto: apto };
  return { como: 'Epi: ' + String(e.error || 'sin respuesta').slice(0, 40), apto: apto, otra: e.error === 'ocupado' || !e.error || (x.que === 'adentro' && e.error === 'sin_salida') };   // «sin_salida»: a Epi le puede faltar traer la reserva
}

/* Robot salida_real: solo lectura. epi: cómo ve Epi las salidas de hoy (apartamento, estado, texto y hora), o por qué no. */
function salidaRealRobot_() {
  var P = PropertiesService.getScriptProperties(), d = salidaRealLeer_(P, salidaRealHoy_()), on = salidaRealOn_(), epi = null;
  if (on) { try { cupoCanal_('Epi'); epi = (epiPost_('salidaReal', {}) || {}).data || null; } catch (e) { epi = { ok: false, error: 'sin respuesta' }; } }
  return { ok: true, encendido: on, epi: epi, en_espera: d.q.length, notas: salidaRealNotas_(P).map(function (n) { return { cuando: salidaRealHora_(n.t), apartamento: n.apto, dijo: n.que, resultado: n.como }; }) };
}
function salidaRealHora_(t) { return Utilities.formatDate(new Date(t), CFG.TZ, 'yyyy-MM-dd HH:mm'); }
