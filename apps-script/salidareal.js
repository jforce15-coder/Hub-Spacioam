/* ═══ SALIDA REAL · lo que escribe el huésped (Juan, 31-dic-2026: «saber exactamente cuándo el huésped ya salió») ═══════
   La cerradura no dice quién salió. Cuando el huésped lo escribe el día de su salida, el Hub se lo cuenta a Epi (acción
   «salidaRealAnotar», Epi-spacioam apps-script/salidareal.js), que junta las señales y decide el estado.
   Es más estricto que la despedida: RE_DESPEDIDA_ también acepta «gracias por todo» o un «ok», y eso no prueba que salió.
   · salidaRealDice_(texto): 'salio' solo si lo dice en pasado y en primera persona, y TODO lo demás del mensaje está en la lista
     de lo permitido (saludo, gracias, llaves, luces y puerta, hora, elogio corto; SALIDA_REAL_VALE_). Una palabra fuera de la
     lista y no cuenta: así no hay que adivinar quién se queda. Una hora escrita tiene que haber pasado ya. 'adentro' si dice que
     él u otra persona sigue ahí. '' en lo demás.
   · Si el turno trae varios mensajes, «ya salió» necesita además que el texto junto lo diga; «adentro» manda en cada mensaje.
   · salidaRealDesdice_: si después de contar llega algo que lo desmiente («volvemos en una hora»), va como «sigo adentro».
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

var SALIDA_REAL_DIA_ = 'SALIDA_REAL_DIA';       // solo lo de hoy (al cambiar el día o al apagarla se borra): { f, q: [{ r, que, t, n, v }], s: { <reserva>: { que, t } } }
var SALIDA_REAL_NOTAS_ = 'SALIDA_REAL_NOTAS';   // las últimas 40: [{ t, apto, que, como }]
var SALIDA_REAL_SUELTAS_ = 'SALIDA_REAL_SUELTAS';   // «1»: hay algo apuntado con el candado ocupado
var SALIDA_REAL_SUELTA_ = 'SALIDA_REAL_S|';          // cada mensaje suelto en su propia propiedad, <esto><reserva>|<ms>|<que>: dos a la vez no se pisan
var SALIDA_REAL_TOPE_ = { cola: 30, vistas: 40, sueltas: 30, porReserva: 2, largo: 8000 };   // una propiedad aguanta 9 KB
var SALIDA_REAL_INTENTOS_ = 5, SALIDA_REAL_TOMADA_MS_ = 360000;   // lo que otra pasada ya tomó: lo que dura una ejecución

function salidaRealOn_() { return PropertiesService.getScriptProperties().getProperty('SALIDA_REAL') === '1'; }

/* ── Qué dice el mensaje (sin acentos y en minúsculas) ── */
var SALIDA_REAL_LUGAR_ = '(?:(?:el|la|del|de la|the|o|do|nuestro|our) )?(?:apartamento|apartamentos|apto|apt|depa|departamento|unidad|alojamiento|propiedad|edificio|apartment|unit|place|property|building|airbnb)(?: \\d{1,4}| [a-z]\\d{1,2})?';
/* Lo permitido, por pedazos. El mensaje entero tiene que armarse con estos (salidaRealTodo_); los de SALIO son los que prueban la salida. */
var SALIDA_REAL_SALIO_ = [], SALIDA_REAL_VALE_ = [];
(function () {
  var L = SALIDA_REAL_LUGAR_, DEL = '(?: (?:de |del |of )?' + L + ')?';
  var UNID = '(?: (?:am|pm|a m|p m|min|mins|minutos?|minutes?|horas?|hours?|hrs?|h|ago|oclock|en punto|de la manana|in the morning))';
  var CUANDO = '(?:(?:como |mas o menos |at |hace )?(?:a las|a la|at|hace(?: como| unos)?|around|about) \\d{1,2}(?::\\d\\d)?' + UNID + '{0,2}|hace (?:un )?(?:rato|ratito|momento|poco)|hace unos minutos|a (?:few minutes|while|moment) ago|hoy|today|this morning|esta manana|temprano|early|already|now|ahorita|just now)';
  var AERO = '(?:(?:rumbo|camino|ya vamos camino|vamos camino|vamos rumbo|estamos camino|ya vamos|vamos|on our way|on my way|we are on our way|heading|headed|we are heading) )?(?:a|al|hacia el|para el|to|to the|for the) (?:aeropuerto|airport)';
  var COLA = '(?: todos| all)?(?: ' + CUANDO + '){0,2}(?: ' + AERO + ')?(?: ' + CUANDO + ')?';
  var LLAVES = '(?:(?:la|las|el|los|the|our|both|all the) )?(?:llaves?|tarjetas?|control|controles|llavero|keys?|key ?cards?|cards?|remotes?)(?: (?:y|and) (?:la|las|el|the) (?:tarjetas?|control|controles|llaves?|keys?|cards?|remotes?))?(?: (?:de acceso|del parqueo|del edificio|del apartamento))?';
  var ENTREGA = '(?:al|(?:en|a|con|at|with|in)(?: la| el| the)?) (?:recepcion|garita|porteria|lobby|seguridad|guardia|portero|recepcionista|front desk|reception|security|doorman|concierge)';
  var PUESTO = '(?:(?:en|on|in|at|sobre|encima de|inside|adentro de|dentro de) (?:la |el |los |las |the )?(?:mesa|mesita|table|kitchen table|dining table|coffee table|kitchen counter|kitchen|counter|countertop|counter top|cocina|encimera|barra|desayunador|comedor|sala|caja|cajita|cajita de seguridad|caja de seguridad|lock ?box|mailbox|buzon|entrada|gavetero|mueble|sofa|cama|desk|escritorio|puerta|door|' + L + ')(?: (?:de|del|of|in) (?:la |el |the )?(?:cocina|sala|comedor|entrada|kitchen|living room|dining room|entrance))?|adentro|inside|ahi|there|' + ENTREGA + ')';
  var BIEN = '(?:muy |super |todo |tan |so |very |really |absolutely |truly |just )?(?:bien|bueno|buena|buenisimo|buenisima|excelente|excelentes|perfecto|perfecta|increible|hermoso|hermosa|precioso|preciosa|lindo|linda|bonito|bonita|genial|espectacular|maravilloso|maravillosa|comodo|comoda|limpio|limpia|ordenado|agradable|en orden|de maravilla|de lujo|al cien|great|good|perfect|amazing|excellent|wonderful|lovely|beautiful|awesome|fantastic|nice|clean|incredible|comfortable|in order|in good order|fine)';
  var SITIO = '(?:(?:el|la|su|un|una|tu|the|your|a|an|this|este|esta) )?(?:(?:muy |super )?(?:gran|excelente|lindo|linda|hermoso|bonito|buen|buena|great|amazing|lovely|beautiful|wonderful|perfect|excellent|nice|awesome|fantastic|incredible) )?(?:lugar|apartamento|apto|depa|estadia|estancia|experiencia|servicio|atencion|ubicacion|vista|place|apartment|unit|stay|time|experience|service|location|view|host|hospitality)';
  var NOS = '(?:(?:nosotros|todos|yo|mi [a-z]+ y yo|mi familia y yo|my [a-z]+ and i) )?', WE = '(?:(?:we all|we both|we|i|my [a-z]+ and i) (?:have |are |am )?)?';
  SALIDA_REAL_SALIO_ = [
    NOS + '(?:ya|recien) (?:nosotros )?(?:salimos|sali|hemos salido|he salido|nos fuimos|me fui|nos hemos ido)' + DEL + COLA,
    'todos (?:ya )?salimos' + DEL + COLA, '(?:nosotros )?hemos salido (?:de|del) ' + L + COLA,
    '(?:ya )?(?:acabamos|acabo) de (?:salir|desocupar|entregar|dejar|irnos|irme|hacer (?:el )?checkout)' + DEL + COLA,
    NOS + '(?:ya )?(?:desocupamos|desocupe)' + DEL + COLA, NOS + 'ya (?:entregamos|entregue)' + COLA, NOS + '(?:ya )?(?:entregamos|entregue) ' + L + COLA, NOS + 'ya (?:dejamos|deje|hemos dejado|he dejado) ' + L + COLA,
    'checkout (?:done|complete|completed|hecho|listo|realizado)', '(?:ya |acabamos de |acabo de )?(?:entregamos|entregue|entregar) ' + L + ' ' + ENTREGA + COLA,
    '(?:ya )?(?:entregamos|entregue) ' + LLAVES + '(?: ' + ENTREGA + ')?' + COLA, '(?:ya )?(?:dejamos|deje) ' + LLAVES + ' ' + ENTREGA + COLA,
    '(?:we|i) (?:just |already |have )?(?:left|dropped|dropped off|returned) ' + LLAVES + '(?: off)? ' + ENTREGA + COLA,
    NOS + '(?:ya )?(?:hicimos|hice|hemos hecho|he hecho) (?:el |nuestro |mi )?checkout' + DEL + COLA,
    WE + '(?:(?:just|already|now|all|officially) ){0,2}(?:checkedout(?: (?:of|from) ' + L + ')?|vacated(?: ' + L + ')?|departed(?: ' + L + ')?|moved out(?: of ' + L + ')?)' + COLA,
    '(?:we all|we both|we|i|my [a-z]+ and i) (?:have )?(?:(?:just|already|now|all) ){0,2}left' + DEL + COLA, 'just left' + DEL + COLA,
    '(?:we|i) (?:are|am) (?:(?:just|already|now|all) ){0,2}out of ' + L + COLA,
    'ja (?:saimos|sai|fizemos o checkout|fiz o checkout)' + DEL + COLA, 'acabamos de sair' + DEL + COLA
  ];
  SALIDA_REAL_VALE_ = [
    /* saludo y despedida */
    'hola|holaa+|hello|hi|hey|ola|oi|buenas tardes|buenas noches|buenas|buen(?:os)? dias?|feliz (?:dia|tarde|noche|ano nuevo|ano|navidad)|good (?:morning|afternoon|evening|day)|bom dia|boa tarde|boa noite|happy new year|merry christmas',
    '(?:hola|buenas(?: tardes| noches)?|buen(?:os)? dias?),? que tal', 'alma|equipo|team|there|everyone|a todos|spacio am|spacio|que tal|estimad[oa]s?',
    'saludos|bendiciones|exitos|(?:un )?abrazos?|un fuerte abrazo|adios|bye bye|bye|goodbye|hasta (?:luego|pronto|la proxima|siempre)|nos vemos(?: pronto)?|cuidense|take care|cheers|best(?: regards)?|regards|tchau|see you(?: soon| next time| again)?|safe travels|god bless(?: you)?',
    '(?:que )?(?:tengan?|tenga usted|pasen?)(?: un| una)? (?:muy |super )?(?:buen|buena|lindo|linda|bonito|bonita|excelente|feliz|gran) (?:dia|tarde|noche|semana|fin de semana|ano)', 'que (?:esten|este) (?:muy )?bien', '(?:have|hope you have) (?:a|an) (?:very )?(?:great|good|nice|wonderful|lovely|amazing|awesome|blessed) (?:day|one|week|weekend|year|afternoon|evening|night)',
    /* aviso */
    '(?:solo |solamente |nada mas )?(?:para |queria |queriamos |quiero |queremos )?(?:avisar|avisarles|avisarte|avisarle|informar|informarles|confirmar|confirmarles|comentar|comentarles|decirles|decirle|contarles)(?: que)?', '(?:les|le|te) (?:aviso|avisamos|informo|informamos|confirmo|confirmamos|comento|cuento)(?: que)?', 'solo aviso(?: que)?|aviso(?: que)?',
    '(?:(?:i|we) )?(?:just )?(?:(?:want|wanted) to )?(?:let|letting) you know(?: that)?', '(?:(?:i|we) )?(?:just )?(?:want|wanted) to (?:say|inform you|confirm)(?: that)?|just a heads up(?: that)?|fyi',
    'ok|okay|okey|listo|listos|perfecto|perfect|genial|claro|vale|dale|bueno|bien|yes|yep|super|excelente|great|all good|all set|all done|todo bien|todo listo|perdon(?: por la demora)?|disculpen?(?: la demora)?|sorry(?: for the delay)?',
    /* gracias */
    '(?:(?:muchas|muchisimas|mil|infinitas|many|a million|again|de nuevo|nuevamente|y|muito) )?(?:gracias|thanks|thank you|thank u|thx|ty|obrigad[oa])(?: (?:so much|very much|a lot|a ton|again|de nuevo|nuevamente|otra vez|a ustedes|a todos|igualmente|alma|equipo|team|all))*(?: (?:por|for|per) (?:(?:todo|toda|todas|su|sus|la|las|el|los|tu|tan|una|un|the|your|a|an|all|muy|such|such a|nuestra|our|this) ){0,2}(?:(?:gran|excelente|excelentes|buena|buen|linda|lindo|bonita|hermosa|maravillosa|great|wonderful|amazing|lovely|nice|kind|fantastic|perfect|excellent|awesome|beautiful) )?(?:todo|atencion|atenciones|hospitalidad|ayuda|apoyo|estadia|estancia|servicio|amabilidad|amables|recibirnos|hospedarnos|alojarnos|lugar|apartamento|apartment|unit|home|casa|hospitality|help|support|stay|service|kindness|attention|everything|having us|hosting us|hosting me|having me|hosting|place|time|tudo)(?: (?:recibida|prestada|recibido|brindada|brindado|prestado|you did|during our stay|durante la estadia|durante nuestra estadia))?)?', 'muy amables?|you are (?:great|the best|amazing)|se les agradece|(?:les |se los )?agradecemos(?: mucho| todo)?|much appreciated|we appreciate (?:it|everything|you)|(?:muy )?agradecidos?',
    /* llaves, luces, puerta y orden */
    '(?:ya )?(?:dejamos|deje|dejo|(?:we |i )?(?:have )?left|(?:we |i )?(?:just )?(?:put|placed)|deixamos) ' + LLAVES + ' ' + PUESTO, LLAVES + ' (?:(?:quedaron|quedo|se quedaron|se quedo|estan|esta|quedan|queda|are|is|were left|was left|were|ficaram) )?' + PUESTO,
    '(?:ya )?(?:dejamos|deje|quedo|queda|esta|se quedo|(?:we |i )?left)? ?(?:todo|everything|all) (?:(?:quedo|queda|esta|fue|estuvo|estaba|ha estado|salio|is|was|has been|were) )?(?:(?:bien|limpio|muy) (?:y )?)?(?:' + BIEN + '|cerrado|apagado|recogido|listo|closed|locked|turned off|off|locked up)(?: (?:y|and) (?:' + BIEN + '|cerrado|apagado|recogido|locked|off))?', '(?:todo )?en orden', '(?:dejamos|deje|we left) (?:' + L + '|la puerta|the door) (?:muy )?(?:limpio|ordenado|en orden|cerrado|cerrada|clean|in order|locked|closed)',
    '(?:ya )?(?:apagamos|apague|cerramos|cerre|dejamos cerrada|dejamos apagadas?|dejamos apagados?|(?:we |i )?(?:have )?(?:turned off|closed|locked|shut|locked up|shut off))(?: (?:todo|everything|(?:la|las|el|los|the|all the|todas las) (?:luces|luz|aires?|aires? acondicionados?|ac|puertas?|ventanas?|llave|estufa|gas|agua|tv|tele|lights?|air conditioning|air|doors?|windows?|stove|water|front door|unit|place)))(?: (?:y|and) (?:todo|everything|(?:la|las|el|los|the) (?:luces|luz|aires?|ac|puertas?|ventanas?|lights?|doors?|windows?|water|gas|agua|estufa)))?(?: con llave| behind us)?',
    '(?:la|las|el|the) (?:puertas?|luces|luz|aires?|ventanas?|doors?|lights?|ac|windows?) (?:(?:quedo|quedaron|se quedo|se quedaron|esta|estan|is|are|was|were) )?(?:cerrad[oa]s?|apagad[oa]s?|con llave|abiertas?|locked|closed|off|turned off|open|unlocked)', '(?:ya )?(?:sacamos|saque|(?:we |i )?(?:took out|threw out)) (?:la basura|the trash|the garbage)', '(?:la )?basura (?:afuera|en su lugar)',
    '(?:ya )?no (?:queda|hay|se quedo|quedo) nadie(?: mas)?(?: (?:adentro|dentro|ahi|en ' + L + '))?|nadie (?:mas )?(?:quedo|queda|se quedo)(?: (?:adentro|dentro|ahi))?|(?:nobody|no one) (?:is|is left)(?: (?:inside|there|in ' + L + '))?',
    /* hora, lugar y camino */
    AERO, '(?:de |del )' + L + '|(?:el |la |the )?(?:apartamento|apto|apt|unidad|unit|apartment) (?:\\d{1,4}|[a-z]\\d{1,2})', '(?:ya )?(?:vamos|nos vamos|nos regresamos|vamos de regreso|regresamos|heading|we are heading|on our way|we are on our way) (?:a casa|para casa|home|back home)',
    /* elogio corto */
    BIEN + '(?: todo)?', '(?:fue |es |esta |estuvo |que |it was |what |such )?' + SITIO + '(?: (?:es|esta|estaba|estuvo|fue|is|was|are|were))?(?: ' + BIEN + ')?', '(?:it was|it is|estuvo|fue|es|esta|estaba|que) ' + BIEN,
    '(?:todo )?(?:nos|me) (?:encanto|gusto|fascino)(?: mucho)?(?: todo| ' + SITIO + ')?', '(?:a )?(?:mi|my) (?:familia|family) (?:le (?:encanto|gusto|fascino)|(?:really |absolutely )?(?:loved|enjoyed) (?:it|' + SITIO + '|everything))',
    '(?:we |i )?(?:really |absolutely |truly )?(?:loved|enjoyed) (?:it|everything|' + SITIO + ')(?: so much| very much| a lot)?', '(?:we |i )?had (?:a|an|such a) (?:really |very )?(?:great|good|wonderful|amazing|lovely|nice|fantastic|awesome|excellent|perfect) (?:time|stay|experience|trip)', '(?:la |lo )?(?:pasamos|pase) (?:muy |super )?(?:bien|increible|genial|excelente|lindo|bonito)', '(?:nos |me )?senti(?:mos)? (?:muy )?(?:como en casa|bien|comodos)',
    '(?:esperamos|espero|ojala|nos encantaria|nos gustaria|sin duda|seguro|definitivamente) (?:poder )?(?:volver|volvamos|regresar|regresemos|volveremos|regresaremos)(?: pronto| algun dia| otra vez)?|volveremos|regresaremos', '(?:we |i )?(?:hope|hoping|would love|cant wait) to (?:come back|be back|return|stay again|visit again)(?: soon| again| someday)?', '(?:we |i )?(?:will |would )?(?:definitely|highly) (?:recommend(?: it)?|come back|be back|return|stay again)(?: again)?', '(?:muy |super |100 )?(?:recomendado|recomendable)|(?:(?:lo|los|la|las) )?recomenda(?:mos|remos)'
  ];
  var re = function (x) { return new RegExp('(?:' + x + ')(?![a-z0-9])', 'y'); };
  SALIDA_REAL_SALIO_ = SALIDA_REAL_SALIO_.map(re); SALIDA_REAL_VALE_ = SALIDA_REAL_VALE_.map(re);
})();
var SALIDA_REAL_SIGUE_ = /^(?:muchas|muchisimas|mil|infinitas|many|gracias|thanks|thank you|obrigad[oa]|todo|everything (?:was|is)|all good|excelente|nos encanto|saludos|bendiciones|nos vemos|que (?:tengan?|esten))(?![a-z])/;
var SALIDA_REAL_UNE_ = /(?:[ ,]+(?:(?:y|and|e|pero|but|que|so|tambien|also)(?![a-z0-9]))?)+/y;

/* ¿El mensaje entero se arma con lo permitido y algún pedazo dice que salió? Un signo de pregunta, otra escritura o una palabra de más: no. */
function salidaRealTodo_(texto, ms) {
  var t = salidaRealLimpio_(texto);
  if (!t || t.length > 600 || /[^a-z0-9 ,:]/.test(t) || !salidaRealHoraPasada_(t, ms)) return false;
  /* Se avanza por todos los cortes posibles: llega[i] = 1 se llega a i sin decir que salió, 2 diciéndolo. Nunca vuelve atrás.
     Después de «ya salimos» va una coma, un «y» o algo de SIGUE: «we left the keys inside» no son dos pedazos. */
  var llega = { 0: 1 };
  for (var i = 0; i < t.length; i++) {
    var va = llega[i]; if (!va) continue;
    [SALIDA_REAL_SALIO_, SALIDA_REAL_VALE_].forEach(function (lista, k) {
      lista.forEach(function (r) {
        r.lastIndex = i; var m = r.exec(t); if (!m || !m[0]) return;
        var fin = i + m[0].length, vale = k === 0 ? 2 : va;
        if (fin < t.length) { SALIDA_REAL_UNE_.lastIndex = fin; var u = SALIDA_REAL_UNE_.exec(t); if (!u) return; fin += u[0].length; if (fin >= t.length) return; if (k === 0 && !/[a-z,]/.test(u[0]) && !SALIDA_REAL_SIGUE_.test(t.slice(fin, fin + 40))) return; }
        llega[fin] = Math.max(llega[fin] || 0, vale);
      });
    });
  }
  return llega[t.length] === 2;
}
/* Minúsculas, sin acentos ni emojis de cortesía, y toda la puntuación como coma. */
function salidaRealLimpio_(texto) {
  var t = String(texto || '').toLowerCase().normalize('NFC').replace(/ahora s[ií](?![a-zà-ÿ])/g, ' ').replace(/(^|[^a-zà-ÿ])sí(?![a-zà-ÿ])/g, '$1').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return t.replace(/['’`´](ve|re|m|s|ll)(?![a-z])/g, function (x, a) { return { ve: ' have', re: ' are', m: ' am', s: ' is', ll: ' will' }[a]; }).replace(/['’`´]/g, '').replace(/check[\s-]*out/g, 'checkout').replace(/checked[\s-]*out/g, 'checkedout')
    .replace(/(^|[.!\n] *)si,/g, '$1').replace(/(\d)[:.](\d\d)(?!\d)/g, '$1:$2').replace(/(\d) ?([ap])\.? ?m(?![a-z])/g, '$1 $2m').replace(/(\d)(am|pm|h|hrs|min)(?![a-z])/g, '$1 $2')
    .replace(/[.,;!¡…\n\r()"“”«»\/*_~–—-]|:(?!\d)|(?:🙏|👍|👋|❤|😊|🙂|😀|😁|😃|😄|😍|🥰|😘|🤗|✨|🎉|💕|🙌|👏|✌|🔑|🧡|💛|💚|💙|💜|🤍|😉|☺|🫶|💯|✅|✈|[\u200d\ufe0f]|\ud83c[\udffb-\udfff])/g, ',')
    .replace(/[\s,]*,[\s,]*/g, ', ').replace(/\s+/g, ' ').replace(/^[ ,]+|[ ,]+$/g, '');
}
/* «Ya salimos a las 11» escrito a las 8:00 es un plan. Toda hora escrita tiene que haber pasado cuando llegó el mensaje (hora de
   Guatemala). Sin a. m. ni p. m. se lee la más cercana, y solo si pasó hace 4 horas o menos: ante la duda, no pasó. «Hace 10 minutos» no es una hora. */
var SALIDA_REAL_RELOJ_ = '\\b(a las?|at|around|about) (\\d{1,2})(?::(\\d\\d))?(?![\\d:])((?: (?:am|pm|a m|p m|min|mins|minutos?|minutes?|horas?|hours?|hrs?|h|ago|oclock|en punto|de la manana|in the morning)\\b)*)';
function salidaRealHoraPasada_(t, ms) {
  var re = new RegExp(SALIDA_REAL_RELOJ_, 'g'), manana = /\b(?:this morning|esta manana)\b/.test(t), m;
  while ((m = re.exec(t))) if (!salidaRealPaso_(m, manana, ms)) return false;
  return true;
}
function salidaRealPaso_(m, manana, ms) {
  var u = m[4] || '', h = Number(m[2]), min = Number(m[3] || 0);
  if (/^a(?:round|bout)$/.test(m[1]) && / (?:ago|min|mins|minutos?|minutes?)\b/.test(u)) return true;
  if (!(ms > 0) || h > 23 || min > 59) return false;
  var hm = salidaRealHora_(ms).slice(11).split(':'), ya = Number(hm[0]) * 60 + Number(hm[1]);
  var pm = / p ?m\b/.test(u), am = manana || / (?:a ?m|de la manana|in the morning)\b/.test(u);
  if (pm || am || h === 0 || h > 12) return (h > 12 ? h : h % 12 + (pm ? 12 : 0)) * 60 + min <= ya;
  var hace = (ya - (h % 12 * 60 + min) + 1440) % 720;
  return hace <= 240 && hace <= ya;
}
var SALIDA_REAL_ADENTRO_ = new RegExp('\\b(?:sigo|seguimos|sigue|siguen|(?:todavia|aun) (?:estoy|estamos|esta|estan)|(?:estoy|estamos) (?:todavia|aun)) (?:aqui|ahi|adentro|dentro|en ' + SALIDA_REAL_LUGAR_ + ')(?! en (?!' + SALIDA_REAL_LUGAR_ + '))' +
  '|\\b(?:todavia|aun) no (?:salimos|salgo|he salido|hemos salido|nos vamos|nos hemos ido|me voy)\\b|\\bno (?:hemos|he) salido\\b' +
  '|\\b(?:regresamos|regrese|volvimos|volvi) (?:al?|a el) ' + SALIDA_REAL_LUGAR_ +
  '|\\b(?:is|are) still (?:there|inside|sleeping|in ' + SALIDA_REAL_LUGAR_ + ')' +
  '|\\b(?:we|i)(?: are| am|re|m) (?:still|back) (?:here|inside|in|at)\\b(?! (?:guatemala|town|the (?:city|lobby|area|country)))|\\b(?:we|i) (?:have not|havent|did not|didnt) (?:left|leave|checked out|check out)(?: yet)?\\b' +
  '|\\bainda (?:estamos|estou) (?:aqui|dentro|no ' + SALIDA_REAL_LUGAR_ + ')');
/* Otra persona, para reconocer «mi hermano sigue ahí». En el texto se cambia por QQ. No decide si salió: eso lo hace la lista de lo permitido. */
var SALIDA_REAL_PERSONA_ = new RegExp('\\b(?:(?:mi|mis|nuestr[oa]s?|el|la|los|las|un|una|unos|unas|dos|tres|otr[oa]s?|my|our|the|his|her|a|some|two|three|other|\\d) ){0,3}(?:' +
  'espos[oa]s?|marido|mujer|novi[oa]s?|prometid[oa]|pareja|mamas?|papas?|madre|padres|hij[oa]s?|nin[oa]s?|bebes?|herman[oa]s?|abuel[oa]s?|niet[oa]s?|prim[oa]s?|ti[oa]s?|sobrin[oa]s?|suegr[oa]s?|cunad[oa]s?|amig[oa]s?|familia|familiares|companer[oa]s?|acompanantes?|colegas?|jef[ea]|chic[oa]s|muchach[oa]s?|senor[oa]?s?|niner[oa]|perr[oa]s?|perrit[oa]s?|gat[oa]s?|mascotas?|' +
  'alguien|algun[oa]s|personas?|gente|huesped(?:es)?|demas|(?:los|las) otr[oa]s|resto|un[oa] de nosotros|ell[oa]s?|minha [a-z]+|meus? [a-z]+|minhas [a-z]+|' +
  'wife|husband|spouse|partner|girlfriend|boyfriend|fiancee?|moms?|dads?|mother|father|parents|kids?|child|children|baby|brothers?|sisters?|siblings?|daughters?|sons|(?:my|our) son|mi padre|cousins?|aunt|uncle|grandma|grandpa|grandmother|grandfather|grandparents|nephews?|niece|in ?laws|friends?|buddy|buddies|family|roommates?|coworkers?|colleagues?|nanny|babysitter|dog|cat|pet|' +
  'someone|somebody|people|person|guests?|others|rest|(?:some|one|two|three|half|part|most) of (?:us|them)|they|theyre|he|hes|she|shes)\\b', 'g');
/* Lo que no dice que alguien siga ahí aunque la nombre: «mi esposa y yo», «no queda nadie», «a mi familia le encantó». */
var SALIDA_REAL_LIMPIA_ = [
  [/(?:\bqq\b,? (?:(?:y|and|e) )?)+(?=qq\b)/g, ''],
  [/\bqq,? (?:y|and|e) (?=(?:yo|i|eu)\b)/g, ''],
  [/\b(?:ya )?no (?:queda|hay|esta|se quedo) nadie(?: mas)?(?: (?:ahi|aqui|adentro|dentro|en (?:el|la) [a-z]+))?|\bnadie (?:mas )?(?:sigue|queda|esta|se quedo)(?: (?:ahi|aqui|adentro|dentro|en (?:el|la) [a-z]+))?|\b(?:nobody|no one|noone)(?: else)? (?:is|s)(?: still| left)?(?: (?:here|there|inside|in the [a-z]+))?/g, ' '],
  [/\b(?:a )?qq (?:la paso|la pasaron|la pasamos|disfruto|disfrutaron|disfrutamos|(?:le|les|nos) (?:encanto|gusto)|(?:really |absolutely )?(?:loved|enjoyed))\b/g, ' ']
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
var SALIDA_REAL_COSA_ = /\b(?:maletas?|equipaje|cargador|cosas|llaves?|llavero|control|bolsas?|bags?|luggage|charger|stuff|things|keys?|remote|trash|towels?|doors?|lights?|everything|carro|car|puerta|luz|luces|ventanas?|aire|basura|toallas?|comida|todo|flight|vuelo|bus|shuttle|taxi|uber)\b/;

/* t: cuándo llegó el mensaje (ms). Sin ella, un mensaje con una hora escrita no cuenta. */
function salidaRealDice_(texto, t0) {
  var t = String(texto || '').slice(0, 1500).toLowerCase().normalize('NFC').replace(/(^|[^a-zà-ÿ])sí(?![a-zà-ÿ])/g, '$1').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(he|she)['’]s\b/g, '$1 is').replace(/\b(we|they)['’]re\b/g, '$1 are').replace(/\bi['’]m\b/g, 'i am').replace(/\b(wife|husband|mom|dad|son|daughter|friend|brother|sister|partner|boyfriend|girlfriend)['’]s (?=still|asleep|sleeping|in |inside|there|here|upstairs|packing)/g, '$1 is ')
    .replace(/[’'`´]/g, '').replace(/check[\s-]+out/g, 'checkout')
    .replace(/(^|[.!\n] *)si,|\bahora si\b/g, '$1')   // un «sí» que afirma no es un «si» de condición
    .replace(/ +/g, ' ').replace(SALIDA_REAL_PERSONA_, 'qq');
  t = SALIDA_REAL_LIMPIA_.reduce(function (x, l) { return x.replace(l[0], l[1]); }, t);
  var frases = t.split(/(?<=[.!?;\n])|(?=¿)/).map(function (f) { return f.replace(/[^a-z0-9,:)( -]+/g, ' ').replace(/ +/g, ' ').trim(); });
  for (var i = 0; i < frases.length; i++) {
    var f = frases[i], ahi = f && SALIDA_REAL_ADENTRO_.exec(f); if (!f) continue;
    if (ahi && (!SALIDA_REAL_COSA_.test(f) || /\b(?:sigo|seguimos|estoy|estamos|we|i|no|regres[a-z]+|volvi[a-z]*)\b/.test(ahi[0]))) return 'adentro';   // la duda siempre cae del lado de «hay alguien»
    if (SALIDA_REAL_ALGUIEN_.some(function (r) { return r.test(f); })) return 'adentro';
  }
  return salidaRealTodo_(texto, t0) ? 'salio' : '';
}
/* Después de contar «ya salió»: ¿este mensaje lo desmiente? Que vuelve hoy, que fue una vuelta, que todavía no, que le falta un rato o que sale a una
   hora que no ha llegado. Solo se usa si esa reserva ya había contado: entonces va como «sigo adentro». */
var SALIDA_REAL_DESDICE_ = (function () {
  var L = SALIDA_REAL_LUGAR_, LEJOS = '(?! (?:anos?|mes(?:es)?|semanas?|dias?|(?:few |couple of )?(?:years?|months?|weeks?|days?)))', FUERA = '(?! (?:de|del|hacia|para|al?) (?!' + L + '))';
  var VUELVE = '(?:volvemos|vuelvo|regresamos|regreso|volveremos|volvere|regresaremos|regresare|venimos|vengo|(?:vamos|voy) a (?:volver|regresar)|(?:tenemos|tengo) que (?:volver|regresar)|(?<!to |definitely )(?:be|come|coming|go|going) back|returning)\\b(?! (?:home|(?:a|para|to) (?!las? \\d|' + L + ')))';
  var EN = '(?:en|in) (?:como |about |like )?(?:una?|unos|unas|a|an|\\d+)\\b' + LEJOS;
  var LUEGO = '(?:' + EN + '|al rato|ahorita|mas tarde|luego|despues|en la (?:tarde|noche)|later|soon|tonight|this (?:afternoon|evening))';
  var VUELTA = '(?:(?:a|to|for|por) (?:desayunar|desayuno|almorzar|comer|cenar|caminar|pasear|comprar|correr|dar una vuelta|un cafe|(?:get )?(?:breakfast|brunch|lunch|dinner|coffee)|a (?:walk|coffee|run))|(?:a la|al|to the) (?:piscina|gimnasio|gym|rooftop|terraza|pool|super|supermercado|tienda|store))';
  return [
    '\\b' + VUELVE + '(?:[a-z ,]{0,20}[ ,])? ?(?:' + LUEGO + '|a las? \\d+|at \\d+|(?:por|for) (?:la|las|el|los|una?|unas|mis?|nuestr[oa]s?|algo|the|our|my|some)|(?:a|al|to) ' + L + ')\\b',
    '\\b(?:' + LUEGO + '(?: [a-z]+)?|a las? \\d{1,2}(?::\\d\\d)?),? (?:ya )?' + VUELVE, '\\b(?:be right back|brb)\\b',
    '^(?:(?:solo|solamente|nada mas|only|just) )?' + VUELTA + '\\b', '\\b(?:salimos|sali|fuimos|fui|vamos|voy|left|went|going|out) (?:solo |nada mas |just |only |out )?' + VUELTA + '\\b',
    '\\b(?:solo|just|only) (?:por |for )?(?:un rato|un momento|a (?:bit|while|moment))\\b',
    '\\b(?:todavia|aun) no(?:$|,| (?:hemos|he|salimos|salgo|estamos|terminamos|termino|desocupamos|entregamos|hacemos|listos?|nos vamos|me voy)\\b)', '\\bnot yet\\b|\\b(?:falsa alarma|false alarm|me equivoque|nos equivocamos)\\b',
    '\\b(?:casi salimos|casi listos?|(?:estamos|estoy) por salir|a punto de salir|about to (?:leave|checkout)|(?:vamos|voy) a salir|saldremos|saldre|will (?:leave|checkout|be out))\\b', '\\b(?:vamos|voy|estamos|estoy) saliendo\\b' + FUERA,
    '\\b(?:salimos|salgo|nos vamos|me voy|leaving|(?:we|i) leave|checking out)(?: ' + L + ')? (?:' + EN + '|now|soon|ahorita|al rato|mas tarde)\\b',
    '\\b(?:minutos?|minutes?|min|rato|momento|hora|hour) (?:mas|more)\\b(?! tarde)|\\b(?:mas tiempo|more (?:time|minutes))\\b',
    '\\b(?:estamos|estoy) de (?:vuelta|regreso)\\b(?! (?:a|en) (?!' + L + '))|\\bya (?:volvimos|volvi)\\b(?! a (?!' + L + '))|\\b(?:we|i) (?:are|am) back(?:$|,)'
  ].map(function (x) { return new RegExp(x); });
})();
var SALIDA_REAL_SALE_ = new RegExp('\\b(?:salimos|salgo|sali|nos vamos|nos fuimos|me voy|me fui|desocupamos|entregamos|leave|leaving|left|checkout|checkedout|checking out)(?: (?:de |del )?' + SALIDA_REAL_LUGAR_ + ')?(?: (?:hoy|today|como|mas o menos))* ' + SALIDA_REAL_RELOJ_.slice(2));
function salidaRealDesdice_(texto, ms) {
  var t = salidaRealLimpio_(String(texto || '').slice(0, 600));
  if (SALIDA_REAL_DESDICE_.some(function (r) { return r.test(t); })) return true;
  var m = SALIDA_REAL_SALE_.exec(t);
  return !!m && !salidaRealPaso_(m, /\b(?:this morning|esta manana)\b/.test(t), ms);
}

/* ── Apuntar, en el turno del huésped: sin internet ── */
function salidaRealHoy_(d) { return Utilities.formatDate(d || ahora_(), CFG.TZ, 'yyyy-MM-dd'); }
function salidaRealLeer_(P, hoy) {
  var d = null; try { d = JSON.parse(P.getProperty(SALIDA_REAL_DIA_) || 'null'); } catch (e) {}
  return d && d.f === hoy && Array.isArray(d.q) && d.s ? d : { f: hoy, q: [], s: {} };   // lo de ayer no se usa; lo borra salidaRealBorrar_
}
/* mensajes: [{ texto, t (ms) }], del más viejo al más nuevo. */
function salidaRealNotar_(resId, mensajes) {
  resId = String(resId || '');
  if (!resId || /^[a-z]+:/.test(resId) || !salidaRealOn_()) return 0;   // consultas y números sin reserva no tienen salida
  mensajes = mensajes || [];
  var hoy = salidaRealHoy_(), varios = mensajes.length > 1 && salidaRealDice_(mensajes.map(function (m) { return m.texto; }).join('\n'), Math.max.apply(null, mensajes.map(function (m) { return Number(m.t); })));
  var dicen = mensajes.map(function (m) {
    var t = Number(m.t), que = salidaRealDice_(m.texto, t);
    if (que === 'salio' && varios !== false && varios !== 'salio') que = '';   // «Ya salimos» y «a desayunar, volvemos en una hora»: el turno completo no dice que salió
    return { t: t, que: que || (salidaRealDesdice_(m.texto, t) ? 'desdice' : '') };
  })
    .filter(function (m) { return m.que && m.t > 0 && salidaRealHoy_(new Date(m.t)) === hoy; });
  if (!dicen.length) return 0;
  var P = PropertiesService.getScriptProperties();
  return conCandado_(function () {
    var d = salidaRealLeer_(P, hoy), n = salidaRealApuntar_(d, resId, dicen);
    if (n) salidaRealGuardar_(P, d);
    return n;
  }, { espera: 2000, ocupado: function () { salidaRealSuelta_(P, resId, dicen); return 0; } });   // con el candado ocupado no se pierde: queda suelto y la pasada lo junta
}
/* Con el candado ocupado: solo lo último de cada señal, una propiedad por mensaje, y la marca al final. */
function salidaRealSuelta_(P, resId, dicen) {
  var pre = SALIDA_REAL_SUELTA_ + resId + '|', ult = {};
  dicen.forEach(function (m) { if (!ult[m.que] || m.t > ult[m.que]) ult[m.que] = m.t; });
  Object.keys(ult).forEach(function (que) { P.setProperty(pre + ult[que] + '|' + que, '1'); });
  var hay = salidaRealSueltas_(P), quita = function (l, tope) { l.slice(0, Math.max(0, l.length - tope)).forEach(function (x) { P.deleteProperty(x.clave); x.fuera = true; }); };
  ['salio', 'desdice', 'adentro'].forEach(function (que) { quita(hay.filter(function (x) { return x.r === resId && x.que === que; }), SALIDA_REAL_TOPE_.porReserva / 2); });   // de cada reserva, la última de cada señal
  quita(hay.filter(function (x) { return !x.fuera; }).sort(function (a, b) { return (a.que !== 'salio') - (b.que !== 'salio') || a.t - b.t; }), SALIDA_REAL_TOPE_.sueltas);   // en total, lo último en soltarse es «sigo adentro»
  P.setProperty(SALIDA_REAL_SUELTAS_, '1');
}
function salidaRealSueltas_(P) {
  return P.getKeys().filter(function (k) { return k.indexOf(SALIDA_REAL_SUELTA_) === 0; }).map(function (k) { var x = k.slice(SALIDA_REAL_SUELTA_.length).split('|'); return { clave: k, r: x[0], t: Number(x[1]), que: x[2] }; })
    .sort(function (a, b) { return a.t - b.t; });
}
/* Borra lo apuntado que no es de hoy; sin «hoy» (apagada), todo. Con el candado puesto. */
function salidaRealBorrar_(P, hoy) {
  var f = null; try { f = (JSON.parse(P.getProperty(SALIDA_REAL_DIA_) || 'null') || {}).f; } catch (e) {}
  if (hoy && f === hoy) return;
  P.deleteProperty(SALIDA_REAL_DIA_);
  salidaRealSueltas_(P).forEach(function (x) { if (!hoy || !(x.t > 0) || salidaRealHoy_(new Date(x.t)) !== hoy) P.deleteProperty(x.clave); });
  if (!hoy) P.deleteProperty(SALIDA_REAL_SUELTAS_);
}
/* Guarda la cola con sus topes: si no cabe, sale primero el «ya salió» más viejo; las vistas que se sueltan son las más viejas que ya no esperan. */
function salidaRealGuardar_(P, d) {
  var T = SALIDA_REAL_TOPE_, txt, sacaCola = function () {
    var i = d.q.map(function (x) { return x.que; }).indexOf('salio'), x = d.q.splice(i < 0 ? 0 : i, 1)[0]; salidaRealSoltar_(d, x);
  }, sacaVista = function () {
    var esperan = {}; d.q.forEach(function (x) { esperan[x.r] = 1; });
    var k = Object.keys(d.s).filter(function (r) { return !esperan[r]; }).sort(function (a, b) { return d.s[a].t - d.s[b].t; })[0];
    if (k) delete d.s[k]; return !!k;
  };
  while (d.q.length > T.cola) sacaCola();
  while (Object.keys(d.s).length > T.vistas && sacaVista()) {}
  while ((txt = JSON.stringify(d)).length > T.largo && (sacaVista() || d.q.length && (sacaCola(), true))) {}
  P.setProperty(SALIDA_REAL_DIA_, txt);
}
/* Suma a la cola de hoy lo que es nuevo de esa reserva. Devuelve cuántas. */
function salidaRealApuntar_(d, resId, dicen) {
  var n = 0;
  dicen.forEach(function (m) {
    var u = d.s[resId];
    if (m.que === 'desdice') { if (!u || u.que === 'adentro') return; m = { t: m.t, que: 'adentro' }; }   // solo corrige lo que ya se contó
    if (u && (m.t <= u.t || (m.que === u.que && m.que === 'salio'))) return;   // «ya salió», una vez; «sigo adentro», cada vez que lo escribe
    d.q = d.q.filter(function (x) { return !(x.r === resId && x.que === m.que); });   // la nueva toma el lugar de la que esperaba y sale ya: dos por reserva como mucho
    d.s[resId] = { que: m.que, t: m.t }; d.q.push({ r: resId, que: m.que, t: m.t, n: 0 }); n++;
  });
  return n;
}
function salidaRealLista_(P, clave) { var l = []; try { l = JSON.parse(P.getProperty(clave) || '[]'); } catch (e) {} return Array.isArray(l) ? l : []; }

/* ── Contárselo a Epi, fuera del turno ── */
function salidaRealProcesar_() {
  var P = PropertiesService.getScriptProperties();
  if (!(P.getProperty(SALIDA_REAL_DIA_) || P.getProperty(SALIDA_REAL_SUELTAS_))) return 0;
  if (!salidaRealOn_()) { conCandado_(function () { salidaRealBorrar_(P); }, { espera: 2000, ocupado: null }); return 0; }   // apagada no guarda nada
  var hoy = salidaRealHoy_(), clave = function (x) { return x.r + '|' + x.t; };
  var mias = conCandado_(function () {
    salidaRealBorrar_(P, hoy);
    var d = salidaRealLeer_(P, hoy), ahora = Date.now(), sueltas = [], cambio = false, notas = [];
    if (P.getProperty(SALIDA_REAL_SUELTAS_)) {
      P.deleteProperty(SALIDA_REAL_SUELTAS_);   // primero la marca: lo que se apunte mientras tanto la vuelve a poner
      sueltas = salidaRealSueltas_(P);
      sueltas.forEach(function (x) { if (x.t > 0 && salidaRealHoy_(new Date(x.t)) === hoy) salidaRealApuntar_(d, x.r, [{ que: x.que, t: x.t }]); });
      cambio = true;
    }
    d.q = d.q.filter(function (x) {   // el tope se mira aquí, antes de mandar: vale también si la pasada anterior se cortó
      if (x.v > ahora || !salidaRealAgotada_(x)) return true;
      salidaRealSoltar_(d, x); notas.push({ t: x.t, apto: '', que: x.que, como: 'sin respuesta' }); cambio = true; return false;
    });
    var l = d.q.filter(function (x) { return !(x.v > ahora); }).sort(function (a, b) { return (b.que === 'adentro') - (a.que === 'adentro') || a.t - b.t; }).slice(0, 5);   // primero «sigo adentro»
    l.forEach(function (x) { x.n++; x.v = ahora + Math.max(SALIDA_REAL_TOMADA_MS_, salidaRealEspera_(x)); });
    if (l.length || cambio) salidaRealGuardar_(P, d);
    sueltas.forEach(function (x) { P.deleteProperty(x.clave); });   // ya están en la cola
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
    salidaRealGuardar_(P, d);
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
