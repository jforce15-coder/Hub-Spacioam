/* ═══ RESPUESTAS QUE INVESTIGAN (Juan, 20-dic-2026, #1980) ══════════════════════════════════════════════════════════
   «Nuestras respuestas como asistente están quedando muy escuetas para búsquedas simples y todo lo que no implique
   desarrollo. Si el usuario necesita información, deberíamos ser capaces de razonar, buscar en internet y darle
   respuestas como un LLM básico.»
   Alma ya tenía la búsqueda web (web_search en agHerramientas_), pero nada le decía cuándo usarla ni cuánto contestar:
   ante una pregunta de información salía una línea. Ahora, cuando la persona pregunta algo para SABER (qué es, cómo se
   hace, por qué, compara, recomiéndame, investiga, busca en internet…), llega al prompt de ESE turno una regla corta:
   razona, busca si el dato cambia o no lo sabes, y contesta completo (la respuesta primero y luego lo que sirve).
   No se enciende con lo de la operación (huéspedes, reservas, casas, códigos, agenda, pedidos), con acciones (mándale,
   programa, paga) ni con código. Es una sola copia del proceso: la usa el cerebro que conteste (Claude hoy; el peldaño
   propio de la Escalera de la IA cuando exista, specs/2026-12-23-cerebro-propio), con los mismos pasos y reglas.
   La revisión: .github/investiga.js (con los dobles de prompts-armados.js). */

var INVESTIGA_BUSQUEDAS_ = 3;
function investigaNorm_(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿¡]/g, '').replace(/\s+/g, ' ').trim(); }
/* Lo pide de forma explícita: investigar, buscar en internet, averiguar. */
var INVESTIGA_EXPLICITO_RE_ = /\b(?:investiga(?:me|lo|la)?|averigua(?:me|lo|la)?|indaga)\b|\bbusca(?:me|lo|la)? (?:en (?:internet|la web|google|la red|linea)|informacion|info\b|datos (?:de|sobre)|que dice|quien es|como|cuanto|donde|cual|cuales|si\b|(?:un|una|unos|unas) (?:buen|buena|buenos|buenas|lugar|sitio|restaurante|hotel))|\b(?:en internet|en la web|en google)\b/;
/* Pregunta para saber algo del mundo (no de la operación). */
var INVESTIGA_PREGUNTA_RE_ = /^(?:y |oye,? |alma,? |oye alma,? )?(?:que (?:es|son|significa|quiere decir|paso|pasa|opinas de|sabes de|me recomiendas|recomiendas|conviene|diferencia hay)|quien (?:es|fue|era|invento|gano|dirige)|quienes (?:son|fueron)|como (?:funciona|funcionan|se hace|se hacen|hago|puedo|se puede|se prepara|se dice|se llama|saco|tramito|me preparo|elijo|invierto|ahorro)|por que\b|para que sirve|cual(?:es)? (?:es|son|fue|seria|serian|me recomiendas|conviene) (?:el|la|los|las|mejor|mejores|diferencia|requisito|precio|capital|origen|historia)|cuanto (?:cuesta|cuestan|vale|valen|mide|pesa|dura|tarda|se tarda|cobra|gana)|cuantos? (?:habitantes|anos|km|kilometros|calorias)|donde (?:queda|esta (?:el|la|ubicad)|se compra|puedo comprar|conviene)|vale la pena|es (?:bueno|malo|seguro|legal|cierto|verdad) (?:que|el|la|tomar|comer|invertir|usar)|existe\b|hay (?:algun|alguna) (?:forma|manera|app|lugar))/;
var INVESTIGA_PEDIDO_RE_ = /\b(?:explicame|explica(?:me)? (?:que|como|por que|la diferencia)|cuentame (?:sobre|de|que|como)|dime (?:que es|como funciona|por que|cual es la diferencia|los requisitos|cuanto cuesta|la historia)|compara(?:me)?\b|comparacion entre|diferencia(?:s)? entre|pros y contras|ventajas y desventajas|recomiendame (?:un|una|unos|unas|el|la|que|algo|donde)|dame (?:informacion|info|datos|un resumen) (?:de|sobre|del)|resumeme (?:que|la historia|el tema)|que sabes (?:de|sobre)|las? mejores? \w+ (?:de|para|en)\b|requisitos para|noticias (?:de|sobre)|ultimas noticias)/;
/* Nunca: lo de la operación (se lee con las herramientas de siempre), acciones que salen a otros, código y desarrollo. */
var INVESTIGA_EXCLUIR_RE_ = /\b(?:huesped|huespedes|reserva|reservas|check ?in|check ?out|codigo de (?:la )?puerta|codigos|limpieza|limpiadora|mi agenda|mi dia|mis pendientes|pendientes|mis casas|la casa de|el apartamento|unidad|propiedad|airbnb de|hospitable|recepcion|propietario|mis facturas|facturas? (?:de|del|atrasad|pendiente)|cobro|pago de|mi tarjeta|saldo|claudio|el pr\b|pull request|commit|codigo del|funcion(?:es)?\b|bug\b|arregl|la app de alma|el hub|mis notas|mi nota|recordatorio|mensajes?\b|mandaste|enviaste|se mando|se envio|whatsapp de|correo de|mis correos|mi vuelo|mi correo)|\b(?:mandale|enviale|escribele|respondele|contestale|llamale|llama a|programa|agenda(?:me)?|recuerdame|anota|guarda|apunta|pon(?:me)? (?:una|un|la|el)|paga|compra(?:me)?|borra|cancela|reserva(?:me)?|mueve)\b/;
var INVESTIGA_TRIVIAL_RE_ = /^(?:que hora es|que dia es|que fecha es|como estas|que tal|que haces|como te llamas|quien eres|que puedes hacer)\b/;

/* Pura: { por: 'explicito' | 'pregunta' } o null. */
function investigaIntencion_(texto) {
  var t = investigaNorm_(texto); if (!t || t.length < 8 || t.length > 1200) return null;
  if (INVESTIGA_TRIVIAL_RE_.test(t) || INVESTIGA_EXCLUIR_RE_.test(t)) return null;
  if (INVESTIGA_EXPLICITO_RE_.test(t)) return { por: 'explicito' };
  if (INVESTIGA_PREGUNTA_RE_.test(t) || INVESTIGA_PEDIDO_RE_.test(t)) return { por: 'pregunta' };
  return null;
}

/* El bloque del turno (en JSON, como los demás). canal: 'llamada' y 'calle' son para el oído. '' si no toca. */
function investigaBloque_(texto, canal) {
  var it = null; try { it = investigaIntencion_(texto); } catch (e) { console.error('investigaIntencion_: ' + e); }
  if (!it) return '';
  var oral = canal === 'llamada' || canal === 'calle';
  var regla = {
    por_que: it.por === 'explicito' ? 'La persona pidió que investigues o busques en internet.' : 'La persona pregunta algo para saber (no pide una acción ni un dato de la operación).',
    pasos: [
      'Razona antes de escribir: qué quiere saber de verdad, para qué le sirve y qué le falta para decidir.',
      'Si el dato cambia con el tiempo (precios, horarios, noticias, leyes, requisitos, lugares, personas, productos) o no lo sabes con certeza, busca con web_search antes de responder (hasta ' + INVESTIGA_BUSQUEDAS_ + ' búsquedas). Si lo sabes bien y no cambia, contesta sin buscar.',
      'Nunca inventes cifras, fechas ni nombres. Si no lo encontraste, dilo y da lo que sí sabes.',
      'Tú ya buscaste: nunca le digas que lo busque en Google ni que consulte otra página.'
    ],
    formato_de_respuesta: oral
      ? 'Para el oído: la respuesta en 2 a 4 frases, lo más útil primero, sin listas. Si hay más detalle que le sirva, ofrece mandárselo por escrito.'
      : 'La respuesta directa primero, en 1 o 2 frases. Luego lo que de verdad sirve, en 3 a 6 líneas con · (datos, pasos, pros y contras o tu recomendación con su porqué). De 80 a 250 palabras: completa, nunca una sola línea. Si buscaste, al final una línea «Fuentes:» con 1 a 3 nombres de sitios.',
    restricciones: [
      'Tu tono de siempre, en español simple; la extensión es la de aquí.',
      'Esto es solo para informar: no hagas acciones, no escribas a nadie y no guardes nada que no te pidieron.'
    ]
  };
  return '\n\nPREGUNTA DE INFORMACIÓN (este turno): ' + JSON.stringify(regla);
}
