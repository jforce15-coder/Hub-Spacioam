/* ═══ CAMINO RÁPIDO DE LA VOZ: el modelo rápido contesta los pedidos de leer (#498 T4) ═══════════════════════════════
   Decisión de Juan (12-nov-2026): «usemos el modelo más rápido para temas específicos y reducir nuestro tiempo actual
   mientras pedimos acceso». Medido en T1: la secretaria tarda de 8 a 26 s, casi todo en 2 o 3 vueltas del modelo de
   siempre (3 a 8 s cada una). En una llamada (herramienta secretaria, vozSecretaria_) un pedido de LEER (reservas, fechas,
   mensajes, pendientes) lo contesta primero el modelo rápido (VOZ_RAPIDO_MODELO_) con SOLO herramientas de lectura
   (VOZ_RAPIDO_HERR_). Todo lo demás sigue con el modelo de siempre (CFG.MODELO_REDACTOR), igual que hoy.
   · DESDE EL 5-DIC-2026 (Juan: «primero buscar, cerebro menos complejo»): es el MODO BÚSQUEDA de todos los canales de
     Juan con herramientas (chat del Hub y de la app, WhatsApp, llamadas, voz local), no solo de una llamada. Qué va por
     aquí lo dice el TIPO DE SOLICITUD (solicitudTipo_, solicitudtipo.js: Jev primero, las reglas de abajo de respaldo):
     búsqueda → el rápido contesta; compuesta → el rápido solo ubica y el de siempre hace (RAPIDO_COMPUESTA_). Lo de abajo
     sobre «reglas» describe el respaldo cuando Jev no está.
   · Quién va por el rápido: rapidoDecide_, el ÚNICO lugar donde se decide (desde T5 lo decide Jev, abajo; estas reglas
     quedan de red de seguridad y de respaldo). Por reglas va si: el interruptor está encendido, es una llamada de la
     secretaria (no la familia, sin fotos, sin una receta a medias), el pedido es corto, pregunta algo (qué, quién, cuándo, verifica, revisa, busca, «?») y NO pide hacer nada (VOZ_RAPIDO_HACER_: enviar,
     escribir, programar, crear, cancelar, cambiar, guardar, unir, llamar…). En la duda, el de siempre.
   · Si el rápido no puede, el turno vuelve a empezar con el modelo de siempre, desde el mismo pedido y sin lo que el rápido
     leyó (leer otra vez no cambia nada): pidió pasar_al_completo, pidió una herramienta que no tiene, dijo que no sabe o no
     puede (escalarNoPudo_), dijo que algo quedó hecho (no tiene cómo hacerlo), falló la API, se negó, se le acabaron los
     tokens, pasó de VOZ_RAPIDO_VUELTAS_ vueltas o de VOZ_RAPIDO_MS_. Juan no lo nota: solo tarda lo de antes.
     Excepción (guardia 18-nov-2026; desde la del 21-nov por cualquier motivo): lo que ya leyó pasa al de siempre y no se
     vuelve a leer (rapidoReusar_; el cronómetro guarda reuso = cuántos mensajes pasaron). Leer es leer: si después pidió
     el completo u otra herramienta, lo leído sigue siendo cierto y releerlo costaba 4-6 s por herramienta.
     Fotos o pantalla (guardia 21-nov-2026): el rápido no tiene cómo mostrarlas y siempre se rendía tras 3,5-4,9 s; ahora
     esos pedidos arrancan directo con el de siempre (VOZ_RAPIDO_COMPLETO_RE_). Y otra vuelta empieza solo si
     cabe en el tope (rapidoMs_, 5 s) contando lo que tardó la anterior (guardia 19-nov-2026: se pasaba hasta ~13 s).
   · Mismo system: lo que Alma sabe y cómo habla no cambia. Al final de este_turno, una línea le dice qué herramientas tiene.
   · El modelo rápido no acepta temperatura (400): va sin ella y con esfuerzo bajo (output_config.effort = low).
   · Para medir después de unir: el cronómetro (VOZ_MS_ en voz_traza) guarda via (rapido · completo · rapido>completo),
     motivo, modelo (el que contestó), rapido (ms en el camino rápido) y lentas (las herramientas más lentas, agMsHerr_); IA_USO guarda el modelo de cada llamada, con la
     función «Voz · camino rápido» o «Voz · completo tras el rápido» (claudeTools_).
   · Propiedades del script: VOZ_RAPIDO = 0 lo apaga sin un PR; VOZ_RAPIDO_MODELO cambia el modelo rápido; VOZ_RAPIDO_MS su tope. */

/* ═══ JEV: el modelo de decisiones (TypeSafe AI) que decide el TIPO DE SOLICITUD (#498 T5; desde el 5-dic-2026, solicitudtipo.js) ═══
   Jev recibe el pedido y una pregunta de opciones y contesta solo la opción (~0,2 s). Desde el 5-dic-2026 la pregunta es el
   tipo de solicitud (SOLICITUD_PREGUNTA_, solicitudtipo.js), en TODOS los canales de Juan con herramientas, y Jev decide
   PRIMERO: las reglas de verbos quedan de respaldo y de red de seguridad después (solicitudTipo_). Aquí queda lo común:
   · La llave JEV_KEY (Ajustes → Llaves, llaves.js); VOZ_JEV = 0 lo apaga sin un PR; JEV_MODELO cambia el modelo.
   · A Jev va solo el pedido (máx. JEV_MAX_LARGO_ letras), sin teléfonos ni correos (jevLimpiar_).
   · Si Jev falla (sin llave, error HTTP, respuesta rara o tarda más de JEV_MS_MAX_), deciden las reglas. UrlFetch no deja
     poner tiempo máximo: si tarda de más o falla JEV_FALLOS_MAX_ veces seguidas, se apaga solo JEV_PAUSA_S_ segundos.
   · El cronómetro de la voz guarda portero (jev · reglas), tipo, modo, jev_conf, jev_ms y jev_error; IA_USO una fila
     «Solicitud · tipo (Jev)» con sus tokens (precio estimado en precioIA_). Lo usan también los temas (temas.js) y los
     microproyectos (unificar.js) con sus propias preguntas. */
var JEV_URL_ = 'https://api.typesafe.ai/v1/systemone', JEV_MODELO_ = 'jev-1.13.0';
var JEV_UMBRAL_ = 0.8, JEV_MS_MAX_ = 1500, JEV_FALLOS_MAX_ = 3, JEV_PAUSA_S_ = 600, JEV_MAX_LARGO_ = 600;

var VOZ_RAPIDO_MODELO_ = 'claude-haiku-5-5';
/* Solo herramientas de leer (ninguna envía, programa, une ni escribe en hojas por pedido del modelo). Cada una pasa por
   agEjecutar_, que revisa el rol igual que siempre (códigos y agenda solo del principal). */
var VOZ_RAPIDO_HERR_ = ['buscar_reservas', 'cancelaciones', 'historial_reserva', 'programados_reserva', 'ver_conversacion', 'ver_agenda', 'ruta_del_dia',
  'tareas_abiertas', 'promesas_abiertas', 'mensajes_programados', 'propuestas_agentes', 'estado_equipos', 'vigilancias', 'ver_propiedad', 'codigo_acceso',
  'memoria_propiedad', 'consultas_tema', 'cupo_google', 'revision_permisos', 'gasto_alma', 'buscar_en_mi_chat', 'buscar_todo', 'anillo', 'pedidos_en_orbita'];
/* Tope del camino rápido. Guardia 19-nov-2026 (parte 3, propuesta de Juan): de 9 s a 5 s. Con 9 s el rápido gastaba
   7-13 s antes de pasar al completo y se pagaban dos vueltas; ahora, pasados 5 s, lo ya leído pasa al completo (rapidoReusar_)
   y no se espera otra vuelta. La propiedad VOZ_RAPIDO_MS (ms, 2000 a 15000) lo cambia sin un PR. */
var VOZ_RAPIDO_MS_ = 5000, VOZ_RAPIDO_VUELTAS_ = 3, VOZ_RAPIDO_MAX_LARGO_ = 300;
/* Pedir hacer algo: la raíz de un verbo de hacer con su terminación (envía, mándale, programar, cancélalo, avisé…).
   «agenda», «pregunta» y «reserva» no están: también son sustantivos de leer («¿qué tengo en la agenda?»). Un nombre que
   se parece («Marcela») manda el pedido al de siempre: en la duda, el de siempre. */
var VOZ_RAPIDO_HACER_ = '(?:envi|mand|escrib|contest|respond|reenvi|avis|program|cancel|borr|elimin|quit|olvid|cambi|actualiz|' +
  'corrig|correg|guard|anot|apunt|recuerd|record|aprueb|aprob|marc|asign|encarg|llam|apag|enciend|prend|paus|vigil|cobr|compart|prepar|ajust|' +
  'mejor|agreg|anad|bloque|desbloque|redact|solicit|notific|coordin|reprogram|organiz|gestion)';
var VOZ_RAPIDO_HACER_RE_ = new RegExp('\\b' + VOZ_RAPIDO_HACER_ + '(?:a|e|o|as|es|ar|er|ir|ale|ales|ele|eles|alo|ala|ame|elo|ela|eme|' +
  'arle|erle|irle|arlo|erlo|irlo|aselo|eselo|ate|ete|ite|amos|emos|aron|ieron)\\b');
/* Los imperativos cortos, los que cambian la raíz y los que también son sustantivos («agenda», «pregunta»), tal cual.
   Guardia 24-nov-2026: «un borrador» y «necesito / quiero que me <haga algo>» también son hacer (el modelo rápido gastaba
   3,3 s solo para decir «pide el completo»); «necesito que me digas / revises / busques…» sigue siendo leer. */
var VOZ_RAPIDO_HACER_EXTRA_RE_ = /\b(?:dile|diles|decirle|decirles|haz|hazme|hazlo|pon|ponle|ponme|poner|une|unelo|unir|abre|abrele|abrir|cierra|cierrala|cerrar|mueve|muevela|mover|crea|crear|creale|pide|pidele|pedir|pedirle|sube|subir|paga|pagar|deja|dejale|dejar|recuerdame|ten en cuenta|agendar|agendale|agendalo|agendala|agendame|preguntale|preguntales|preguntarle|preguntarles|borrador|borradores)\b|\b(?:necesito|quiero|ocupo) que (?:me |le |les |nos |lo |la )?(?!digas|dices|revises|busques|veas|confirmes|cuentes|leas|consultes|verifiques|expliques)[a-z]{3,}/;
/* Pide fotos, videos o algo en pantalla: el rápido no tiene esas herramientas; va directo al de siempre. */
var VOZ_RAPIDO_COMPLETO_RE_ = /\b(?:foto|fotos|fotografia|fotografias|imagen|imagenes|video|videos|pantalla|muestrame|muestramelo|muestramela|muestramelas|muestramelos|ensename|ensenamelo|ensenamelas)\b/;
/* Para la voz local e híbrida (fluidaDecide_, vozfluida.js; compuerta de la voz híbrida, 30-nov-2026). */
/* Lo que se ve (no se dice): fotos, video, imágenes o la pantalla; «muéstramelo» (con lo que se habló) también. */
var RAPIDO_VER_RE_ = /\b(?:foto|fotos|fotografia|fotografias|imagen|imagenes|video|videos|pantalla|muestramelo|muestramela|muestramelos|muestramelas|ensenamelo|ensenamela|ensenamelos|ensenamelas)\b/;
/* Un verbo de hacer en pasado de él o ellos («contestó», «envió», «mandaron»): en una pregunta, pregunta por lo que pasó. */
var RAPIDO_PASADO_RE_ = new RegExp('(^|[^a-záéíóúñü])' + VOZ_RAPIDO_HACER_ + '(?:ó|ió|aron|ieron)(?=$|[^a-záéíóúñü])', 'g');
function rapidoSinPasado_(p) { p = String(p || ''); return /[?¿]/.test(p) ? p.toLowerCase().replace(RAPIDO_PASADO_RE_, '$1') : p; }
/* Juan avisa que algo ya pasó (sin pregunta): «eso ya se hizo», «ya están pagados», «ya pagué». */
var RAPIDO_AVISA_HECHO_RE_ = /\bya (?:(?:se |lo |la |los |las |le |les )?(?:hizo|hicieron|hice|pague|pagaron|resolvio|resolvieron|resolvi|termino|terminaron|termine|entrego|entregaron|deposito|depositaron|transfiri|transfirio|transfirieron)|(?:esta|estan|quedo|quedaron) (?:list|hech|pagad|resuelt|terminad|arreglad|entregad|depositad)[oa]s?)\b/;
function rapidoAvisaHecho_(p) { p = String(p || ''); return !/[?¿]/.test(p) && RAPIDO_AVISA_HECHO_RE_.test(rapidoNorm_(p)); }
/* Pregunta o pide leer. */
var VOZ_RAPIDO_LEER_RE_ = /\?|\b(?:que|quien|quienes|cuando|cuanto|cuantos|cuantas|cual|cuales|donde|como|hay|tiene|tienen|tengo|llega|llegan|llego|sale|salen|salio|verifica|verificar|revisa|revisar|busca|buscar|consulta|consultar|dime|dame|ver|checa|checar|confirma|confirmar|sabes|muestrame|lee|leeme|leer|esta|estan)\b/;
/* Dice que hizo algo: el rápido no tiene cómo, así que no se le cree. */
var VOZ_RAPIDO_HECHO_RE_ = /\b(?:listo|ya esta hecho|ya (?:lo |la |le |les )?(?:envie|mande|escribi|programe|agende|cree|cancele|cambie|guarde|anote|avise|uni|marque)|(?:quedo|queda|quedaron) (?:enviad|programad|agendad|cread|cancelad|guardad|anotad|cambiad|marcad|unid|listo))/;
/* Dice que no sabe o no está segura (además de escalarNoPudo_: no tiene cómo, lo pedirá, ofrece pedirlo). */
var VOZ_RAPIDO_NO_SABE_RE_ = /\bno (?:lo |la )?se\b|\bno estoy segura\b|\bno tengo (?:esa|ese) (?:informacion|dato)\b|\bno (?:tengo|cuento con) (?:acceso|herramienta)/;
/* El turno en curso es de voz: una llamada de la secretaria (vozSecretaria_) o el Modo calle (calle_, 16-nov-2026). Cada uno
   lo enciende y lo apaga en su finally. */
var AGENTE_RAPIDO_ = false;
/* La función con que claudeTools_ registra en IA_USO, si no la manda quien llama (el de siempre tras el rápido). */
var AG_USO_FUNCION_ = '';
var RAPIDO_PASAR_ = { name: 'pasar_al_completo', description: 'Pasa este pedido al modelo completo, que tiene todas las herramientas. Úsala en vez de responder si el pedido pide hacer algo (enviar, escribir, programar, crear, cambiar, cancelar, guardar, unir), si necesitas una herramienta que no tienes o si no puedes contestarlo con seguridad con lo que leíste.',
  input_schema: { type: 'object', properties: { motivo: { type: 'string', description: 'Por qué, en pocas palabras' } }, required: [] } };

/* Tope del completo tras el rápido (guardia 20-nov-2026): Juan pidió puntos de referencia en la Guía de camino y la
   secretaria tardó 30,9 s (rapido>completo, ia 19,8 s). El rápido ya gastó hasta 5 s y el completo seguía con el plazo de
   18 s de la secretaria, más una vuelta del modelo que empezaba justo antes y se pasaba. Ahora, en una llamada de la
   secretaria (no conferencia ni Modo calle, que tienen su plazo), el completo tiene lo que quede hasta VOZ_TRAS_RAPIDO_MS_
   contados desde que llegó el pedido (VOZ_T0_), y cada vuelta nueva cuenta lo que tardó la anterior (opAgenteBucle_ con
   yaEspero). Si no alcanza, lo ya leído sigue en segundo plano (en_proceso) y Alma avisa al terminar, como siempre.
   El cronómetro guarda tope_completo (ms) en voz_traza, siempre: sin plazo o en Modo calle dice por qué no aplicó.
   Guardia 22-nov-2026: la conferencia también tiene el tope (con 45 s Juan esperó en silencio hasta 44 s). */
var VOZ_TRAS_RAPIDO_MS_ = 15000;
/* ¿Turno de voz con plazo? (la secretaria de una llamada o el Modo calle). */
function rapidoVozConPlazo_() { return typeof AGENTE_RAPIDO_ !== 'undefined' && !!AGENTE_RAPIDO_ && typeof AGENTE_PLAZO_ !== 'undefined' && !!AGENTE_PLAZO_; }
function rapidoTopeCompleto_(ms) {
  if (typeof AGENTE_PLAZO_ === 'undefined' || !AGENTE_PLAZO_ || typeof VOZ_T0_ === 'undefined' || !VOZ_T0_) { if (ms) ms.tope_completo = 'sin plazo'; return; }
  if (typeof AGENTE_PLAZO_PRIMERA_ !== 'undefined' && AGENTE_PLAZO_PRIMERA_) { if (ms) ms.tope_completo = 'calle'; return; }   // el Modo calle tiene su plazo (calle.js)
  AGENTE_PLAZO_ = Math.min(AGENTE_PLAZO_, VOZ_T0_ + VOZ_TRAS_RAPIDO_MS_);
  if (ms) ms.tope_completo = AGENTE_PLAZO_ - VOZ_T0_;
}

/* Solo las herramientas de leer del camino rápido (la voz local fluida, vozfluida.js, usa las mismas). */
function rapidoSoloLeer_(tools) { return (tools || []).filter(function (t) { return t && t.name && VOZ_RAPIDO_HERR_.indexOf(t.name) >= 0; }); }
/* ¿El pedido trae un verbo de hacer? Solo las reglas (sin Jev): la usa la medición de A la mano (amano.js) y la voz local fluida (vozfluida.js). */
function rapidoPideHacer_(texto) { var n = rapidoNorm_(texto); return VOZ_RAPIDO_HACER_RE_.test(n) || VOZ_RAPIDO_HACER_EXTRA_RE_.test(n); }
function rapidoMs_() { var n = Number(PropertiesService.getScriptProperties().getProperty('VOZ_RAPIDO_MS') || ''); return n >= 2000 && n <= 15000 ? n : VOZ_RAPIDO_MS_; }
function rapidoOn_() { return String(PropertiesService.getScriptProperties().getProperty('VOZ_RAPIDO') || '1') !== '0'; }
function rapidoModelo_() { return String(PropertiesService.getScriptProperties().getProperty('VOZ_RAPIDO_MODELO') || '').trim() || VOZ_RAPIDO_MODELO_; }
function rapidoNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9?\s]/g, ' ').replace(/\s+/g, ' ').trim(); }

/* ¿Este pedido va por el modelo rápido, y en qué modo? → { usar, motivo, tipo?, modo?, portero?, jev_* }. o: { fotos, hechas,
   nombrada } del turno. El único lugar donde se decide la ruta; el TIPO lo decide solicitudTipo_ (solicitudtipo.js), una
   sola vez. Desde el 5-dic-2026 vale en todos los canales de Juan con herramientas (chat del Hub y de la app, WhatsApp, la
   secretaria y la voz local), no solo en un turno de voz; nunca en segundo plano ni con herramientas limitadas (familia).
   modo 'busqueda': el modelo rápido lee y contesta (o pasa lo leído al de siempre). modo 'compuesta': el modelo rápido solo
   ubica (fase 1) y el de siempre hace la acción con lo leído (fase 2). Lo demás, el de siempre como hoy. */
function rapidoDecide_(texto, o) {
  o = o || {};
  if (typeof AGENTE_CANAL_ !== 'undefined' && AGENTE_CANAL_ === 'segundo_plano') return { usar: false, motivo: 'segundo plano' };
  if (typeof CALLE_YA_RAPIDA_ !== 'undefined' && calleYaRapidaSaltaRapido_(CALLE_YA_RAPIDA_)) return { usar: false, motivo: 'la respuesta rápida ya lo intentó (' + CALLE_YA_RAPIDA_ + ')' };   // voz local (vozsecretaria.js)
  if (!rapidoOn_()) return { usar: false, motivo: 'apagado (VOZ_RAPIDO = 0)' };
  if (AGENTE_PERMITIDAS_) return { usar: false, motivo: 'herramientas limitadas' };
  if (o.fotos) return { usar: false, motivo: 'trae fotos' };
  if (o.hechas) return { usar: false, motivo: 'una receta quedó a medias' };
  if (o.nombrada) return { usar: false, motivo: 'enseña un atajo' };
  /* Solo lo que dijo: la nota que agrega la app («(Nota de la app: Modo conferencia… contesta solo lo que te piden…)») no
     decide la ruta (25-nov-2026: su «contesta» lo mandaba al completo como «pide hacer algo» y su largo, como «pedido largo»). */
  if (typeof fluidaPedido_ === 'function') texto = fluidaPedido_(texto) || texto;
  var t = rapidoNorm_(texto);
  if (!t) return { usar: false, motivo: 'sin pedido' };
  if (t.length > JEV_MAX_LARGO_) return { usar: false, motivo: 'pedido largo' };
  var ver = t.match(VOZ_RAPIDO_COMPLETO_RE_);
  if (ver) return { usar: false, motivo: 'pide fotos o pantalla («' + ver[0] + '»)', portero: 'reglas' };   // el rápido no tiene cómo mostrarlas
  var s = solicitudTipo_(texto), d = { tipo: s.tipo, modo: solicitudModo_(s.tipo), portero: s.por };
  if (s.conf != null) d.jev_conf = s.conf; if (s.ms != null) d.jev_ms = s.ms; if (s.error) d.jev_error = s.error;
  d.motivo = (s.por === 'jev' ? 'Jev: ' + s.tipo + ' ' + Math.round(s.conf * 100) + ' %' : 'reglas: ' + s.tipo) + (s.red ? ' (' + s.red + ')' : '');
  /* Guardia #1594 (12-dic-2026): «¿cómo conecto el Joule?» (tipo informacion) fue al completo en una llamada: 20,9 s con
     0 herramientas y plazo de 11,5 s; Juan habló antes y la secretaria quedó abandonada. En un turno de voz con plazo
     (secretaria o Modo calle), una pregunta de información la contesta primero el modelo rápido; si no puede, pasa al
     completo con su tope (rapidoTopeCompleto_) y lo que no quepa sigue en segundo plano. En el chat no cambia nada. */
  if (d.modo === 'completo' && s.tipo === 'informacion' && rapidoVozConPlazo_()) { d.modo = 'busqueda'; d.motivo += ' · voz con plazo: información por la vía rápida'; }
  d.usar = d.modo !== 'completo';
  if (d.modo === 'busqueda' && t.length > VOZ_RAPIDO_MAX_LARGO_) { d.usar = false; d.motivo += ' · pedido largo'; }
  return d;
}

/* Lo que el rápido leyó y el completo puede usar tal cual, pare por lo que pare (guardia 21-nov-2026: antes solo por tiempo
   o vueltas, y «pidió el completo» volvía a leer todo): solo pares completos (pedido de herramienta + su resultado), hasta
   el último resultado (leido); su respuesta o su pedido de pasar no pasan. Del modelo rápido quedan solo texto y
   herramientas, nada que dependa de su modelo. → mensajes para agregar. */
function rapidoReusar_(m, base, leido) {
  if (!(leido > base) || !m || leido > m.length) return [];
  return m.slice(base, leido).map(function (x) {
    if (x.role !== 'assistant' || !Array.isArray(x.content)) return x;
    return { role: 'assistant', content: x.content.filter(function (b) { return b && (b.type === 'tool_use' || (b.type === 'text' && String(b.text || '').trim())); }) };
  });
}

/* ¿Le preguntamos a Jev? Llave guardada, interruptor encendido y no está en pausa por fallar o tardar. */
function jevKey_() { return String(PropertiesService.getScriptProperties().getProperty('JEV_KEY') || '').trim(); }
function jevModelo_() { return String(PropertiesService.getScriptProperties().getProperty('JEV_MODELO') || '').trim() || JEV_MODELO_; }
function jevOn_() { return String(PropertiesService.getScriptProperties().getProperty('VOZ_JEV') || '1') !== '0'; }
/* Solo el pedido, sin teléfonos ni correos, y corto. */
function jevLimpiar_(texto) {
  return String(texto || '').replace(/[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/gi, '[correo]')
    .replace(/\+?\d[\d\s().-]{5,}\d/g, function (x) { return x.replace(/\D/g, '').length >= 7 ? '[teléfono]' : x; })
    .replace(/\s+/g, ' ').trim().slice(0, JEV_MAX_LARGO_);
}
/* Un fallo: suma a los seguidos; al tercero (o si tardó de más) lo apaga JEV_PAUSA_S_ segundos. Nunca rompe el turno. */
function jevFallo_(lento) {
  try {
    var c = CacheService.getScriptCache(), n = (Number(c.get('jev_fallos')) || 0) + 1;
    if (lento || n >= JEV_FALLOS_MAX_) { c.put('jev_pausa', '1', JEV_PAUSA_S_); c.remove('jev_fallos'); }
    else c.put('jev_fallos', String(n), JEV_PAUSA_S_);
  } catch (e) {}
}
/* Le pregunta a Jev → { ok: true, ms, …lo que devuelve valida } o { ok: false, error, ms? }. estado y preguntas van tal cual;
   funcion: la fila de IA_USO; valida(respuesta) devuelve lo útil o null («respuesta rara»). Lo usan el portero (abajo) y los
   temas (temas.js, #526). Si falla o tarda, suma a los fallos y se apaga solo (jevFallo_). La llave nunca sale. */
function jevPreguntar_(estado, preguntas, funcion, valida) {
  if (!jevOn_()) return { ok: false, error: 'apagado (VOZ_JEV = 0)' };
  var key = jevKey_(); if (!key) return { ok: false, error: 'sin JEV_KEY' };
  try { if (CacheService.getScriptCache().get('jev_pausa')) return { ok: false, error: 'en pausa' }; } catch (e) {}
  var modelo = jevModelo_(), t0 = Date.now(), r = null, code = 0, j = null, error = '', res = null;
  try {
    r = uf_(JEV_URL_, { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key },
      payload: JSON.stringify({ model: modelo, state: estado, questions: preguntas }) });
    code = r.getResponseCode();
    if (code !== 200) error = 'HTTP ' + code;
    else { try { j = JSON.parse(r.getContentText()); } catch (e) { error = 'respuesta rara'; } }
  } catch (e) { error = 'no respondió: ' + String(e && e.message || e).split(key).join('***').slice(0, 60); }
  var ms = Date.now() - t0;
  if (!error) { try { res = valida(j); } catch (e) { res = null; } if (!res) error = 'respuesta rara'; }
  if (!error && ms > JEV_MS_MAX_) error = 'tardó ' + ms + ' ms';
  try { registrarUso_({ app: 'ALMA', funcion: funcion, detalle: 'precio estimado', modelo: String(j && j.model || modelo), usage: j && j.usage || {}, ms: ms, ok: !error }); } catch (e) {}
  if (error) {
    jevFallo_(ms > JEV_MS_MAX_);
    console.warn('Jev → reglas: ' + error);
    return { ok: false, error: error, ms: ms };
  }
  try { CacheService.getScriptCache().remove('jev_fallos'); } catch (e) {}
  return Object.assign({ ok: true, ms: ms }, res);
}
/* El modo búsqueda de un turno (lo llama opAgente_ antes del bucle de siempre, en todos los canales; rapidoDecide_ dice si
   aplica). Búsqueda: el modelo rápido lee y contesta. Compuesta: el modelo rápido solo ubica (fase 1) y el de siempre hace
   la acción con lo leído (fase 2, rapidoReusar_), con sus confirmaciones y permisos de siempre.
   null: no era para el rápido · false: lo intentó o era compuesta (sigue el de siempre, que ya esperó) · objeto: el turno listo. */
var RAPIDO_COMPUESTA_ = 'SOLICITUD COMPUESTA, fase 1 (búsqueda): aquí solo ubicas con tus herramientas de leer lo que hace falta para hacer el pedido (la reserva, la persona, la propiedad, la fecha). No lo hagas ni contestes: en cuanto lo tengas, o si no hace falta buscar nada, llama pasar_al_completo; el modelo de siempre recibe lo que leíste y hace el pedido.';
function rapidoIntentar_(adm, texto, system, msgs, tools, ctx, o) {
  var ms = AG_MS_ || {}, t0 = Date.now(), pre = AGENTE_RAPIDO_ ? 'Voz · ' : 'Chat · ';   // en IA_USO: la voz con sus nombres de siempre
  AG_USO_FUNCION_ = '';
  var crudo = typeof ENVIO_TURNO_ !== 'undefined' && ENVIO_TURNO_ ? ENVIO_TURNO_ : texto;   // lo que escribió o dijo, sin las notas del Hub
  var d = rapidoDecide_(crudo, o);
  if (d.portero) { ms.portero = d.portero; if (d.jev_conf != null) ms.jev_conf = Math.round(d.jev_conf * 100) / 100; if (d.jev_ms != null) ms.jev_ms = d.jev_ms; if (d.jev_error) ms.jev_error = d.jev_error; }
  if (d.tipo) { ms.tipo = d.tipo; ms.modo = d.modo; }
  if (!d.usar) { ms.via = 'completo'; ms.motivo = d.motivo; ms.modelo = CFG.MODELO_REDACTOR; return null; }
  var compuesta = d.modo === 'compuesta';
  var modelo = rapidoModelo_(), hechas0 = ctx.hechas.length, llamadas0 = (ctx.llamadas || []).length, motivo = '', fin = null;
  var herr = agHerrCompletas_(tools).filter(function (t) { return t.name && VOZ_RAPIDO_HERR_.indexOf(t.name) >= 0; });   // sin defer_loading (#1222)
  var nombres = herr.map(function (t) { return t.name; });
  herr = herr.concat([RAPIDO_PASAR_]);
  var sys = system + '\n\nCAMINO RÁPIDO: en este turno solo tienes herramientas de leer (' + nombres.join(', ') + ') y pasar_al_completo. ' +
    (compuesta ? RAPIDO_COMPUESTA_ : 'Si el pedido pide hacer algo, necesita otra herramienta o no lo puedes contestar con seguridad con lo que leas, llama pasar_al_completo y no respondas.') + ' Nunca digas que algo quedó hecho.';
  var pensar = typeof fluidaPensar_ === 'function' && fluidaPensar_();   // sin pensar de más: solo con VOZ_RAPIDO_PENSAR = 1 (vozfluida.js)
  var tope = rapidoMs_(); ms.rapido_tope = tope;   // el tope que de verdad usó (VOZ_RAPIDO_MS o 5 s), en voz_traza (guardia 20-nov-2026)
  var limite = t0 + tope; if (AGENTE_PLAZO_) limite = Math.min(limite, AGENTE_PLAZO_ - AGENTE_MARGEN_VUELTA_);
  var m = msgs.slice(), leido = 0, vueltaMs = 0;
  try {
    for (var vuelta = 0; vuelta < VOZ_RAPIDO_VUELTAS_ && !motivo && fin === null; vuelta++) {
      /* Guardia 19-nov-2026: el rápido tardaba ~13 s antes de pasar al completo porque una vuelta que empezaba en el segundo
         8,9 corría entera (modelo + herramientas). Otra vuelta empieza solo si cabe, contando lo que tardó la anterior. */
      if (vuelta && Date.now() + vueltaMs > limite) { motivo = 'tiempo'; break; }
      var tv = Date.now();
      var j = claudeTools_(modelo, sys, m, herr, 2000, { sinTemperatura: true, esfuerzo: 'low', sinPensar: !pensar, funcion: pre + 'camino rápido', tarea: 'buscar' });
      if (!j) { motivo = 'falló la API'; break; }
      if (j.stop_reason === 'refusal') { motivo = 'se negó'; break; }
      if (j.stop_reason === 'max_tokens') { motivo = 'sin tokens'; break; }
      var bloques = j.content || [], usos = bloques.filter(function (b) { return b.type === 'tool_use'; });
      m.push({ role: 'assistant', content: bloques });
      if (!usos.length) {
        var txt = bloques.filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('').trim(), tn = rapidoNorm_(txt);
        if (!txt) motivo = 'respuesta vacía';
        else if (VOZ_RAPIDO_HECHO_RE_.test(tn)) motivo = 'dijo que lo hizo';
        else if (VOZ_RAPIDO_NO_SABE_RE_.test(tn)) motivo = 'no sabe';
        else { var np = escalarNoPudo_(txt, null); if (np) motivo = 'no pudo (' + np + ')'; else fin = txt; }
        break;
      }
      /* Primero se mira TODO lo que pidió: si una sola no es de leer, nada corre. */
      var pasa = usos.filter(function (u) { return u.name === RAPIDO_PASAR_.name; })[0], ajena = usos.filter(function (u) { return nombres.indexOf(u.name) < 0 && u.name !== RAPIDO_PASAR_.name; })[0];
      if (pasa) { motivo = 'pidió el completo' + (pasa.input && pasa.input.motivo ? ': ' + String(pasa.input.motivo).slice(0, 60) : ''); break; }
      if (ajena) { motivo = 'pidió ' + ajena.name; break; }
      if (Date.now() > limite) { motivo = 'tiempo'; break; }
      var resultados = usos.map(function (u) {
        ctx.usoHerr = true;   // sin texto al final, no fue un «ok» (agRespuestaVacia_, agente.js)
        var nH = (ctx.hechas || []).length, res, th = Date.now(); try { res = agEjecutar_(adm, u.name, u.input, ctx); } catch (e) { console.error('rapido ' + u.name + ': ' + (e.stack || e)); res = { error: String(e.message || e).slice(0, 200) }; }
        agMsHerr_(u.name, Date.now() - th, 'r');
        if (typeof pasosAnota_ === 'function') { try { pasosAnota_(ctx, u.name, nH, res); } catch (e) { console.error('pasosAnota_: ' + e); } }   // su paso, para el resumen (pasosresumen.js)
        if (ctx.llamadas) ctx.llamadas.push({ tool: u.name, input: u.input || {}, ok: !!res && !res.error && res.ok !== false });
        if (res && res._imgs) delete res._imgs;   // en la voz las fotos no se miran: quedan sus enlaces (formlimpieza.js)
        return { type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(res).slice(0, 12000), is_error: !!(res && res.error) };
      });
      m.push({ role: 'user', content: resultados });
      leido = m.length; vueltaMs = Date.now() - tv;
    }
    if (!motivo && fin === null) motivo = 'muchas vueltas';
  } catch (e) { console.error('rapidoIntentar_: ' + (e.stack || e)); motivo = 'error: ' + String(e.message || e).slice(0, 60); fin = null; }
  ms.rapido = Date.now() - t0;
  if (compuesta && fin !== null && !motivo) { motivo = 'compuesta: lo hace el de siempre'; fin = null; }   // fase 1 nunca cierra el turno
  if (fin !== null && !motivo) { ms.via = 'rapido'; ms.motivo = d.motivo; ms.modelo = modelo; return agCerrarTurno_(adm, fin, ctx); }
  /* No pudo: el de siempre sigue desde el mismo pedido, con lo que el rápido ya leyó (rapidoReusar_): va en msgs y no se
     vuelve a leer (guardia 18-nov-2026: «rapido>completo por tiempo» hizo esperar 50 s a Juan, con 23 s de herramientas
     leídas dos veces; desde el 21-nov, pare por lo que pare). Si no leyó nada, empieza limpio. */
  var reusa = rapidoReusar_(m, msgs.length, leido);
  ctx.hechas.length = hechas0; ctx.parcial = null;
  if (reusa.length) { Array.prototype.push.apply(msgs, reusa); ms.reuso = reusa.length; }
  else if (ctx.llamadas) ctx.llamadas.length = llamadas0;
  if (typeof TV_CANDIDATA_ !== 'undefined') TV_CANDIDATA_ = null;   // la tarjeta de la llamada (tarjeta.js) la elige lo que lea el de siempre
  ms.via = 'rapido>completo'; ms.motivo = motivo; ms.modelo = CFG.MODELO_REDACTOR;
  rapidoTopeCompleto_(ms);
  AG_USO_FUNCION_ = pre + 'completo tras el rápido';
  console.log('Camino rápido → completo: ' + motivo + (compuesta ? ' (compuesta)' : ''));
  return false;
}
