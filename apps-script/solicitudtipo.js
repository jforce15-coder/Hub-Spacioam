/* ═══ TIPO DE SOLICITUD: qué clase de pedido es, decidido una sola vez y en un solo lugar (Juan, 5-dic-2026) ══════════════
   «Tenemos que empezar a clasificar las solicitudes y crear sus propias clasificaciones para adaptar el comportamiento de
   Alma a cada una. […] Primero buscar: cerebro menos complejo […] modo búsqueda → activo Jev → busco → encuentro → vuelvo a
   razonar y contesto. […] El segundo: COMPUESTO, p. ej. «mándale un mensaje a tal persona de tal apartamento»: primero
   modo búsqueda para ubicar la reserva y luego modo razonar para mandar el mensaje.»
   Antes (medido el 5-dic): Jev solo corría con la marca de turno de voz (AGENTE_RAPIDO_: la secretaria de las llamadas y la
   acción calle), y aun ahí las reglas de verbos decidían antes de preguntarle; el chat del Hub y de la app, WhatsApp y la
   respuesta rápida de la voz local (fluidaDecide_, solo reglas) nunca lo llamaban. En diciembre: 0 filas de Jev en el
   cronómetro de la voz y 1 sola «Voz · completo tras el rápido» en IA_USO.

   · solicitudTipo_(texto) es EL ÚNICO lugar que decide el tipo. Jev (TypeSafe AI) decide PRIMERO con una pregunta de
     opciones (SOLICITUD_PREGUNTA_): busqueda · compuesta · accion · informacion · charla. Si Jev no está (sin JEV_KEY,
     VOZ_JEV = 0, en pausa, falla, tarda o duda: menos de JEV_UMBRAL_), deciden las reglas (solicitudTipoReglas_).
   · Red de seguridad DESPUÉS de Jev: si Jev dice búsqueda pero el pedido trae un verbo de hacer (rapidoPideHacer_), es
     compuesta (empieza buscando y termina el modelo de siempre). El modelo rápido nunca cierra un pedido de hacer.
   · Una vez por solicitud: el resultado de Jev queda en la caché (SOLICITUD_CACHE_S_) con el pedido normalizado; la
     respuesta rápida de la voz local (calleRapida) y la secretaria que la sigue (acción calle) usan el mismo.
   · Qué hace Alma con cada tipo (solicitudModo_): búsqueda → modo búsqueda (el modelo rápido con solo herramientas de
     leer y esfuerzo bajo; contesta él una lectura simple o pasa lo leído al de siempre) · compuesta → fase 1 modo búsqueda
     (ubica reserva, persona, propiedad o fecha) y fase 2 el de siempre con lo leído (rapidoReusar_), que hace la acción con
     sus confirmaciones y permisos de siempre · accion, informacion y charla → el de siempre, como hoy (informacion en
     un turno de voz con plazo: modo búsqueda, rapidoDecide_, guardia #1594).
   · Los tipos que faltan los descubre el Vigilante de solicitudes (vigilantesolicitudes.js).
   · Check: .github/solicitud-tipo.js (y .github/voz-rapido.js con dobles). */
var SOLICITUD_TIPOS_ = ['busqueda', 'compuesta', 'accion', 'informacion', 'charla'];
var SOLICITUD_PREGUNTA_ = { tipo: { type: 'choice',
  instructions: 'Qué tipo de solicitud le hace la persona a su asistente (administra apartamentos de renta corta)',
  criteria: {
    busqueda: 'Pide encontrar o consultar datos en los sistemas sin cambiar nada: una reserva, un huésped, quién llega o sale, fechas, mensajes, códigos, tareas, pagos, agenda, propiedades',
    compuesta: 'Pide hacer algo (enviar, escribir, avisar, programar, cambiar, cancelar) con o sobre alguien o algo que primero hay que ubicar en los sistemas: el huésped de un apartamento, una reserva, una fecha',
    accion: 'Pide hacer algo que no necesita buscar nada antes: enviar o programar algo a alguien ya conocido, crear, guardar, anotar, unir, llamar, poner música',
    informacion: 'Pide una explicación, un consejo, una opinión o cómo funciona algo; no hay que buscar en los sistemas',
    charla: 'Saludo, agradecimiento, despedida, broma, o no es claro qué pide'
  } } };
var SOLICITUD_CACHE_S_ = 300;   // la respuesta rápida y la secretaria de la misma frase (segundos)
/* Reglas de respaldo: un verbo de hacer más alguien o algo que hay que ubicar (el huésped, la reserva, el apartamento, «al
   9901», el que llega o sale) es compuesta. Un número suelto no («guarda una nota: el 9901 no tiene plancha» es acción). */
var SOLICITUD_UBICAR_RE_ = /\b(?:apartamento|apartamentos|apto|aptos|depa|departamento|unidad|reserva|reservas|huesped|huespedes|inquilino|inquilinos|propiedad|edificio|torre|habitacion|que (?:llega|llegan|sale|salen|entra|entran|esta|estan) (?:hoy|manana|el|en)|de la reserva|del (?:huesped|apartamento|apto|depa)|al (?:apartamento |apto |depa |de )?\d{3,4})\b/;
var SOL_MEMO_ = {};   // en esta ejecución: el mismo pedido no se pregunta dos veces

/* Las reglas de respaldo → 'busqueda' | 'compuesta' | 'accion' | 'charla'. Pura (el check la prueba sin red). */
function solicitudTipoReglas_(texto) {
  var p = typeof fluidaPedido_ === 'function' ? (fluidaPedido_(texto) || texto) : texto;
  var n = rapidoNorm_(p); if (!n) return 'charla';
  if (rapidoPideHacer_(rapidoSinPasado_(p)) || rapidoAvisaHecho_(p)) return SOLICITUD_UBICAR_RE_.test(n) ? 'compuesta' : 'accion';
  if (VOZ_RAPIDO_LEER_RE_.test(n)) return 'busqueda';
  return 'charla';
}

/* El tipo de la solicitud → { tipo, por: 'jev' | 'reglas', conf?, ms?, error?, choice? }. texto: lo que dijo o escribió
   (la nota de la app se quita aquí). Nunca rompe el turno: si algo falla, las reglas. */
function solicitudTipo_(texto) {
  var p = typeof fluidaPedido_ === 'function' ? (fluidaPedido_(texto) || texto) : texto, n = rapidoNorm_(p);
  if (!n) return { tipo: 'charla', por: 'reglas' };
  if (SOL_MEMO_[n]) return SOL_MEMO_[n];
  var k = solicitudCacheClave_(n), c = null;
  try { c = k ? JSON.parse(CacheService.getScriptCache().get(k) || 'null') : null; } catch (e) { c = null; }
  if (c && c.tipo) { c.cache = 1; return (SOL_MEMO_[n] = c); }
  var j = solicitudJev_(p), r;
  if (j.ok && j.confianza >= JEV_UMBRAL_) {
    r = { tipo: j.choice, por: 'jev', conf: j.confianza, ms: j.ms };
    if (r.tipo === 'busqueda' && rapidoPideHacer_(rapidoSinPasado_(p))) { r.tipo = 'compuesta'; r.red = 'verbo de hacer'; }   // la red de seguridad, después de Jev
  } else {
    r = { tipo: solicitudTipoReglas_(p), por: 'reglas' };
    if (j.ok) { r.choice = j.choice; r.conf = j.confianza; r.error = 'Jev dudó'; }
    else if (j.error) r.error = j.error;
    if (j.ms != null) r.ms = j.ms;
  }
  if (j.ok && k) { try { CacheService.getScriptCache().put(k, JSON.stringify(r), SOLICITUD_CACHE_S_); } catch (e) {} }   // solo lo que dijo Jev: las reglas son gratis
  return (SOL_MEMO_[n] = r);
}
function solicitudCacheClave_(n) {
  try { return 'soltipo_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, n)).slice(0, 22); } catch (e) { return ''; }
}
/* Le pregunta a Jev el tipo → { ok, choice, confianza, ms } o { ok: false, error, ms? }. Solo el pedido, sin teléfonos ni
   correos (jevLimpiar_). La llave nunca sale (jevPreguntar_). */
function solicitudJev_(texto) {
  if (!jevOn_()) return { ok: false, error: 'apagado (VOZ_JEV = 0)' };
  if (!jevKey_()) return { ok: false, error: 'sin JEV_KEY' };
  var pedido = jevLimpiar_(texto); if (!pedido) return { ok: false, error: 'sin pedido' };
  return jevPreguntar_({ pedido: pedido }, SOLICITUD_PREGUNTA_, 'Solicitud · tipo (Jev)', function (j) {
    var a = j && j.answers && j.answers.tipo, choice = a && String(a.choice || '');
    var conf = Number(a && a.confidence != null ? a.confidence : a && a.probabilities && a.probabilities[choice]);
    if (!a || SOLICITUD_TIPOS_.indexOf(choice) < 0 || !(conf >= 0 && conf <= 1)) return null;
    return { choice: choice, confianza: conf };
  });
}
/* Qué hace Alma con el tipo: 'busqueda' (modo búsqueda), 'compuesta' (búsqueda y luego el de siempre) o 'completo'. */
function solicitudModo_(tipo) { return tipo === 'busqueda' ? 'busqueda' : tipo === 'compuesta' ? 'compuesta' : 'completo'; }
