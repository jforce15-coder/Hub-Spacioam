/* ═══ SALIDA REAL · lo que escribe el huésped (Juan, 31-dic-2026: «saber exactamente cuándo el huésped ya salió») ═══════
   La cerradura no dice quién salió. Cuando el huésped lo escribe el día de su salida, el Hub se lo cuenta a Epi (acción
   «salidaRealAnotar», Epi-spacioam apps-script/salidareal.js), que junta las señales y decide el estado.
   Es más estricto que la despedida: RE_DESPEDIDA_ también acepta «gracias por todo» o un «ok», y eso no prueba que salió.
   · salidaRealDice_(texto): 'salio' solo si lo dice en pasado y en primera persona, y lo que sigue cabe en una lista corta
     («ya salimos a desayunar» no). 'adentro' si dice que sigue ahí. '' en todo lo demás: ante la duda, nada.
   · salidaRealNotar_: en el turno del huésped solo apunta (sin internet), aunque Alma no le vaya a contestar.
   · salidaRealProcesar_: después, en la pasada de cada minuto, mira que la reserva salga hoy y le avisa a Epi. Si Epi no
     contesta, reintenta hasta 5 veces ese día. Nada de esto frena la respuesta al huésped.
   Una vez por reserva; se vuelve a contar si después escribe que sigue adentro, o que ahora sí salió. «Sigo adentro» se cuenta
   aunque no haya escrito antes que salió: puede que lo haya dicho recepción, y eso solo lo sabe Epi.
   A Epi viajan el apartamento, la fecha, la señal y la hora: nunca el nombre, el mensaje ni el código. No le escribe a nadie.
   Apagado de fábrica: SALIDA_REAL = 1 en Ajustes › Diagnóstico. Con Epi apagado, solo lo anota aquí.
   Robot salida_real: si está encendido, lo último que anotó y cómo lo ve Epi, sin mensajes ni reservas. Check con dobles: .github/salida-real.js. */

var SALIDA_REAL_DIA_ = 'SALIDA_REAL_DIA';       // solo lo de hoy: { f, q: [{ r, que, t, n, v }], s: { <reserva>: { que, t } } }
var SALIDA_REAL_NOTAS_ = 'SALIDA_REAL_NOTAS';   // las últimas 40: [{ t, apto, que, como }]
var SALIDA_REAL_OTRA_MS_ = 1800000, SALIDA_REAL_INTENTOS_ = 5, SALIDA_REAL_TOMADA_MS_ = 360000;   // lo que otra pasada ya tomó: lo que dura una ejecución

function salidaRealOn_() { return PropertiesService.getScriptProperties().getProperty('SALIDA_REAL') === '1'; }

/* ── Qué dice el mensaje (sin acentos y en minúsculas) ── */
var SALIDA_REAL_LUGAR_ = '(?:(?:el|la|del|de la|the|o|do|nuestro|our) )?(?:apartamento|apartamentos|apto|apt|depa|departamento|unidad|alojamiento|propiedad|edificio|apartment|unit|place|property|building|airbnb)(?: \\d{1,4}| [a-z]\\d{1,2})?';
/* Lo único que puede seguir a «ya salimos»: nada, el lugar, el aeropuerto, la hora o un gracias. */
var SALIDA_REAL_SIGUE_ = '(?= *(?:$|[,:)(-]|(?:y |and |e )?(?:muchas |mil |many )?(?:gracias|thanks|thank you|obrigad[oa])|(?:rumbo |camino |on our way )?(?:al|hacia el|para el|to the|for the) (?:aeropuerto|airport)|(?:como )?(?:a las|at|hace|around) \\d|(?:hoy|today|this morning|esta manana|temprano|early|already|now)(?: *$| *[,:)(-])|(?:y|and|e) (?:dejamos|deje|entregamos|entregue|todo|we left|i left|left|everything|deixamos)|todos? *$))';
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
var SALIDA_REAL_COSA_ = /\b(?:maletas?|equipaje|cargador|cosas|llaves?|bolsas?|bags?|luggage|charger|stuff|things|carro|car)\b/;

function salidaRealDice_(texto) {
  var t = String(texto || '').slice(0, 1500).toLowerCase().normalize('NFC').replace(/(^|[^a-zà-ÿ])sí(?![a-zà-ÿ])/g, '$1').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`´]/g, '').replace(/check[\s-]+out/g, 'checkout')
    .replace(/(^|[.!\n] *)si,|\bahora si\b/g, '$1');   // un «sí» que afirma no es un «si» de condición
  var salio = false, duda = SALIDA_REAL_VUELVE_.test(t);
  var frases = t.split(/(?<=[.!?;\n])|(?=¿)/).map(function (f) { return { pregunta: /[?¿]/.test(f), f: f.replace(/[^a-z0-9,:)( -]+/g, ' ').replace(/ +/g, ' ').trim() }; });
  for (var i = 0; i < frases.length; i++) {
    var f = frases[i].f; if (!f) continue;
    if (SALIDA_REAL_ADENTRO_.test(f) && (!SALIDA_REAL_COSA_.test(f) || /\b(?:sigo|seguimos|estoy|estamos|we|i)\b/.test(f))) return 'adentro';   // la duda siempre cae del lado de «hay alguien»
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
  return conCandado_(function () {
    var P = PropertiesService.getScriptProperties(), d = salidaRealLeer_(P, hoy), n = 0;
    dicen.forEach(function (m) {
      var u = d.s[resId];
      if (u && (m.t <= u.t || (m.que === u.que && !(m.que === 'adentro' && m.t - u.t >= SALIDA_REAL_OTRA_MS_)))) return;   // lo mismo, una vez; «sigo adentro», otra vez a la media hora: puede ser después de su hora
      d.s[resId] = { que: m.que, t: m.t }; d.q.push({ r: resId, que: m.que, t: m.t, n: 0 }); n++;
    });
    if (n) P.setProperty(SALIDA_REAL_DIA_, JSON.stringify(d));
    return n;
  }, { espera: 2000, ocupado: 0 });
}

/* ── Contárselo a Epi, fuera del turno ── */
function salidaRealProcesar_() {
  var P = PropertiesService.getScriptProperties();
  if (!P.getProperty(SALIDA_REAL_DIA_) || !salidaRealOn_()) return 0;
  var hoy = salidaRealHoy_(), clave = function (x) { return x.r + '|' + x.t; };
  var mias = conCandado_(function () {
    var d = salidaRealLeer_(P, hoy), ahora = Date.now(), van = {}, l = d.q.filter(function (x) {
      if (van[x.r]) return false;
      van[x.r] = 1;   // de cada reserva, una por pasada y en orden: la corrección nunca se adelanta
      return !(x.v > ahora);
    }).slice(0, 5);
    if (l.length) { l.forEach(function (x) { x.v = ahora + SALIDA_REAL_TOMADA_MS_; x.n++; }); P.setProperty(SALIDA_REAL_DIA_, JSON.stringify(d)); }
    return l;
  }, { espera: 2000, ocupado: [] });
  if (!mias.length) return 0;
  var res = {};
  mias.forEach(function (x) { try { res[clave(x)] = salidaRealContar_(x, hoy); } catch (e) { console.error('salidaRealContar_: ' + e); res[clave(x)] = { otra: true, como: 'sin respuesta' }; } });
  conCandado_(function () {
    var d = salidaRealLeer_(P, hoy), notas = [];
    d.q = d.q.filter(function (x) {
      var r = res[clave(x)]; if (!r) return true;
      if (r.otra && x.n < SALIDA_REAL_INTENTOS_) { x.v = 0; return true; }
      notas.push({ t: x.t, apto: r.apto || '', que: x.que, como: r.como });
      return false;
    });
    P.setProperty(SALIDA_REAL_DIA_, JSON.stringify(d));
    if (notas.length) P.setProperty(SALIDA_REAL_NOTAS_, JSON.stringify(salidaRealNotas_(P).concat(notas).slice(-40)));
  }, { espera: 10000, ocupado: null });   // si no lo consigue, vuelve a salir en 6 min: Epi reconoce la misma señal
  return mias.length;
}
function salidaRealNotas_(P) { var l = []; try { l = JSON.parse(P.getProperty(SALIDA_REAL_NOTAS_) || '[]'); } catch (e) {} return Array.isArray(l) ? l : []; }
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
  return { como: 'Epi: ' + String(e.error || 'sin respuesta').slice(0, 40), apto: apto, otra: e.error === 'ocupado' || !e.error };
}

/* Robot salida_real: solo lectura. epi: cómo ve Epi las salidas de hoy (apartamento, estado, texto y hora), o por qué no. */
function salidaRealRobot_() {
  var P = PropertiesService.getScriptProperties(), d = salidaRealLeer_(P, salidaRealHoy_()), on = salidaRealOn_(), epi = null;
  if (on) { try { cupoCanal_('Epi'); epi = (epiPost_('salidaReal', {}) || {}).data || null; } catch (e) { epi = { ok: false, error: 'sin respuesta' }; } }
  return { ok: true, encendido: on, epi: epi, en_espera: d.q.length, notas: salidaRealNotas_(P).map(function (n) { return { cuando: salidaRealHora_(n.t), apartamento: n.apto, dijo: n.que, resultado: n.como }; }) };
}
function salidaRealHora_(t) { return Utilities.formatDate(new Date(t), CFG.TZ, 'yyyy-MM-dd HH:mm'); }
