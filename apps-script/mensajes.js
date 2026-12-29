/* ═══ EL MENSAJE DE ALMA, CON SU CONTEXTO (Juan, 17-dic-2026) ═══════════════════════════════════════════════════════
   «Alma te dejó un mensaje» llegaba al iPhone y, al tocarlo, no se abría el mensaje; al abrir Alma tampoco aparecía. Y el
   mismo día: «todos estos mensajes siempre deberían de ir con contexto detrás, explicado cuál es el contexto del mensaje,
   para ayudar al usuario a que tome una mejor decisión».
   · Cada aviso (vozAvisoPoner_, voz.js, la única puerta) guarda su contexto con mensajeContexto_: qué pasó, por qué te llega,
     las opciones (la recomendada marcada) y dónde se decide. Sin qué pasó, vozAvisoPoner_ no lo guarda. El por qué sale
     del tipo del aviso (notifTipo_) si quien avisa no lo dio; quien pide una decisión pasa sus opciones en o.contexto.
   · En la pantalla bloqueada sigue saliendo lo que dicen los ajustes (sin vista previa, solo de qué tipo es): el
     contexto completo vive DENTRO de la app.
   · Al tocar la notificación, la app abre ese mensaje (SADestino, js/sa-destino.js: ?ver=noti:av:<id>:<ts>) y al abrir
     Alma con mensajes sin leer de las últimas MENSAJE_VENTANA_H_ horas aparece el más reciente en una ventanita hasta que
     tocas «Entendido» o vas a decidir. Leído = mensajeLeido_ (por usuario, sin datos del mensaje).
   Decisión 090 (docs/decisiones/090-el-mensaje-de-alma-con-su-contexto.md). */
var MENSAJE_LEIDOS_ = 'VOZ_LEIDOS_', MENSAJE_VENTANA_H_ = 12, MENSAJE_LEIDOS_MAX_ = 120;
/* «Por qué te llega» solo con una razón concreta (la que da quien avisa). Antes salía uno genérico por tipo («Lo pediste tú
   o espera tu decisión»): Juan, 17-dic-2026, «no hay jerarquía de texto». Solo lo urgente dice por qué, porque eso sí es
   concreto: alguien espera. Decisión 099 (docs/decisiones/099-la-ventanita-solo-sale-con-una-decision.md) */
var MENSAJE_PORQUE_ = { urgentes: 'Es urgente: alguien espera una respuesta y tú puedes destrabarlo.' };

function mensajeLimpio_(x, max) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, max || 300); }

/* La única pieza que arma el contexto. o: lo que vozAvisoPoner_ recibe (contexto, datos, origen, tipo, nivel, conv).
   null si no hay qué contar (y entonces el aviso no se guarda). */
function mensajeContexto_(texto, o) {
  o = o || {}; var c = o.contexto || {};
  var pasaba = mensajeLimpio_(c.pasaba || texto, 400);
  if (!pasaba) return null;
  var tipo = typeof notifTipo_ === 'function' ? notifTipo_({ tipo: o.tipo, origen: o.origen, nivel: o.nivel, conferencia: o.conferencia }) : 'pendientes';
  var porque = mensajeLimpio_(c.porque, 200) || MENSAJE_PORQUE_[tipo] || '';
  var opciones = (Array.isArray(c.opciones) ? c.opciones : []).map(function (x) {
    if (typeof x === 'string') return { texto: mensajeLimpio_(x, 120) };
    var y = { texto: mensajeLimpio_(x && x.texto, 120), recomendada: !!(x && x.recomendada) };
    if (x && x.ir) y.ir = true;            // la respuesta rápida que abre (Decisión 117): se conserva al guardar
    if (x && x.despues) y.despues = true;  // «Más tarde»: la pospone la página
    return y;
  }).filter(function (x) { return x.texto; }).slice(0, 4);
  /* La recomendada de una decisión (decisionContexto_): marcada en sus opciones y con su porqué en una línea. */
  var rec = c.recomendada && typeof c.recomendada === 'object' ? c.recomendada : null;
  if (rec && rec.texto) opciones.forEach(function (x) { if (x.texto === mensajeLimpio_(rec.texto, 120)) x.recomendada = true; });
  var out = { pasaba: pasaba };
  if (porque) out.porque = porque;
  if (c.problema) out.problema = mensajeLimpio_(c.problema, 240);
  if (opciones.length) out.opciones = opciones;
  if (c.necesito) out.necesito = mensajeLimpio_(c.necesito, 200);
  if (rec && rec.porque && opciones.some(function (x) { return x.recomendada; })) out.porque_rec = mensajeLimpio_(rec.porque, 200);
  return out;
}

/* ═══ LA DECISIÓN CON SU RECOMENDADA (Juan, 17-dic-2026, con la captura de la tarjeta «Promesa vencida»: «me muestra una
   descripción del problema, pero no me dice nada. Me tiene que dar un resumen que me diga qué pasó, cuál es el problema,
   qué necesita de nosotros, y poder tomar decisiones fáciles… una opción recomendada»).
   La única pieza que arma el contexto de una tarjeta del Centro de mando (pendCrear_, pendientes.js) y el de su mensaje
   (la ventanita de js/sa-destino.js): qué pasó · el problema · qué necesito de ti · las opciones (botones que dicen lo que
   hacen) · UNA recomendada, que es una de las opciones, con su porqué en una línea. null si falta algo: pendCrear_ no
   crea la tarjeta (y lo deja en el registro), y la revisión «decision-sin-contexto» no deja escribir una sin él.
   Decisión 091 (docs/decisiones/091-la-decision-con-su-recomendada.md). */
function decisionContexto_(x) {
  x = x || {}; var L = mensajeLimpio_;
  var ops = (Array.isArray(x.opciones) ? x.opciones : []).map(function (o) { return L(typeof o === 'string' ? o : o && (o.texto || o.titulo), 100); }).filter(Boolean).slice(0, 5);
  var r = typeof x.recomendada === 'string' ? { texto: x.recomendada } : (x.recomendada || {});
  var out = { pasaba: L(x.pasaba, 360), problema: L(x.problema, 240), necesito: L(x.necesito, 240), opciones: ops, recomendada: { texto: L(r.texto, 100), porque: L(r.porque, 200) } };
  if (!out.pasaba || !out.problema || !out.necesito || !ops.length || !out.recomendada.texto || !out.recomendada.porque || ops.indexOf(out.recomendada.texto) < 0) return null;
  if (x.armada) out.armada = 1;   // la armó el modelo barato (decisionpieza.js)
  if (x.si) out.si = L(x.si, 200);
  if (x.no) out.no = L(x.no, 200);
  /* El contexto completo y lo que siempre debe traer (contextoaprende.js; Juan, 17-dic-2026: «el huésped, ¿qué es lo que
     está pidiendo? ¿Qué le prometimos? ¿Tenemos alguna regla?… si es viable»). Una decisión de promesa sin lo que pidió, lo
     que prometimos, la regla y la revisión contra su lista no sale. Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md) */
  if (x.tipo) out.tipo = L(x.tipo, 60);
  var pi = x.pidio && typeof x.pidio === 'object' ? x.pidio : null, rg = x.regla && typeof x.regla === 'object' ? x.regla : null;
  if (pi && L(pi.resumen, 240)) out.pidio = { resumen: L(pi.resumen, 240), fragmento: L(pi.fragmento, 220),
    conversacion: (Array.isArray(pi.conversacion) ? pi.conversacion : []).map(function (m) { return { de: m && m.de === 'nosotros' ? 'nosotros' : 'huesped', quien: L(m && m.quien, 40), cuando: L(m && m.cuando, 12), texto: L(m && m.texto, 420) }; }).filter(function (m) { return m.texto; }).slice(0, 2) };   // «Ver la conversación» (C)
  if (x.prometimos) out.prometimos = L(x.prometimos, 240);
  if (rg && L(rg.texto, 300)) out.regla = { texto: L(rg.texto, 300), fuente: L(rg.fuente, 60) };
  if (x.viable && typeof x.viable === 'object' && L(x.viable.conclusion, 200)) out.viable = { conclusion: L(x.viable.conclusion, 200), datos: (Array.isArray(x.viable.datos) ? x.viable.datos : []).map(function (d) { return { e: L(d && d.e, 40), v: L(d && d.v, 90) }; }).filter(function (d) { return d.e && d.v; }).slice(0, 8) };
  if (Array.isArray(x.trae)) out.trae = x.trae.map(function (t) { return { clave: L(t && t.clave, 50), texto: L(t && t.texto, 80), valor: L(t && t.valor, 200), ok: !!(t && t.ok), de: t && t.de === 'juan' ? 'juan' : 'base' }; }).filter(function (t) { return t.clave && t.texto; }).slice(0, 12);
  if (x.revisado && typeof x.revisado === 'object') out.revisado = { tipo: L(x.revisado.tipo, 60), ts: Number(x.revisado.ts) || 0, faltan: (Array.isArray(x.revisado.faltan) ? x.revisado.faltan : []).map(function (t) { return L(t, 80); }).slice(0, 12) };
  if (/^promesa/.test(out.tipo || '') && !(out.pidio && out.prometimos && out.regla && out.revisado && out.revisado.tipo === out.tipo)) return null;
  return out;
}

/* Lo que se guarda en el aviso: solo lo que quien avisa dio (lo demás se vuelve a armar al leerlo; las Propiedades del
   script tienen 9 KB por valor y el historial guarda 30 avisos). null si no dio nada. */
function mensajeContextoGuardar_(o) {
  var c = (o && o.contexto) || null; if (!c) return null;
  var x = mensajeContexto_('-', o), out = {};
  if (c.pasaba) out.pasaba = x.pasaba;
  if (c.porque) out.porque = x.porque;
  if (x.opciones) out.opciones = x.opciones;
  if (x.necesito) out.necesito = x.necesito;
  if (x.problema) out.problema = x.problema;
  if (x.porque_rec) out.recomendada = { texto: (x.opciones.filter(function (z) { return z.recomendada; })[0] || {}).texto, porque: x.porque_rec };
  return Object.keys(out).length ? out : null;
}
function mensajeLeidosK_(adm) { return MENSAJE_LEIDOS_ + retClave_(adm).slice(8); }
function mensajeLeidos_(adm) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(mensajeLeidosK_(adm)) || '[]') || []; } catch (e) { return []; } }
function mensajeHistorial_(adm) {
  try { return (JSON.parse(PropertiesService.getScriptProperties().getProperty('VOZ_AVISOS_H_' + retClave_(adm).slice(8)) || '[]') || []).filter(function (a) { return Date.now() - a.ts < 3 * 86400000 && !avisoTipoFuera_(a); }); } catch (e) { return []; }   // sin los tipos que ya no existen (voz.js)
}
/* Lo que ve la ventanita: el aviso con su contexto y a dónde lleva «Ir a decidir» (el mismo destino de su notificación). */
function mensajeVestir_(a, adm, leidos) {
  var rets = [], pends = [];
  try { rets = retLeer_(adm); } catch (e) {}
  try { pends = pendFilas_(); } catch (e) {}
  var s = {}; try { s = vozAvisoSalida_(a, rets, pends, adm.nombre) || {}; } catch (e) {}
  var ctx = mensajeContexto_(a.texto, { contexto: a.ctx || null, origen: a.origen, tipo: a.tipo, nivel: a.nivel });
  var donde = s.abrir && s.abrir.t !== 'noti' ? s.abrir : null;   // el renglón en Notificaciones es este mismo mensaje
  if (donde && donde.t === 'tetoca') donde = s.pendiente ? { t: 'pend', id: String(s.pendiente) } : null;   // la pestaña del agente solo existe en la app: aquí, su tarjeta
  if (!donde && !s.orbita && s.pendiente) donde = { t: 'noti', id: String(s.pendiente) };   // su tarjeta para leer, con el detalle completo
  /* «Ver el estado de cuenta» del Pago de tarjetas abre el correo del banco (tarjetas.js; irDonde 'correo', js/sa-destino.js). */
  if (/^tarjetas_/.test(String(a.tipo || '')) && typeof tarjDonde_ === 'function') { try { donde = tarjDonde_(a.id) || donde; } catch (e) {} }
  var out = { id: 'av:' + a.id + ':' + a.ts, ts: a.ts, titulo: mensajeLimpio_(a.titulo || s.titulo || '', 80), texto: a.texto, datos: a.datos || s.lineas || [],
    contexto: ctx, donde: donde, orbita: s.orbita || '', leido: (leidos || []).indexOf(String(a.id)) >= 0 };
  /* SOLO UNA DECISIÓN SALE SOLA (Juan, 17-dic-2026: «Ahí están en 1000 notificaciones todo el tiempo»): decide = tiene
     opciones (una decisión con su recomendada, decisionContexto_). Lo informativo no trae botones de respuesta: solo se
     descarta. urgente: la lista fija de La jornada de Alma (nivel 1), lo único que sale aunque Juan las haya escondido.
     Decisión 099 (docs/decisiones/099-la-ventanita-solo-sale-con-una-decision.md) */
  out.decide = !!(ctx && ctx.opciones && ctx.opciones.length);
  out.urgente = Number(a.nivel || s.nivel) === 1 && !a.conferencia;
  /* La isla solo pide o muestra el avance (Decisión 117): lo que pide algo y no trae opciones lleva sus respuestas rápidas. */
  out.isla = mensajeIsla_(a, ctx);
  var rapidas = !out.decide && out.isla === 'accion' ? mensajeRapidas_(a) : null;
  if (rapidas && ctx) ctx.opciones = rapidas;
  var ped = mensajePedido_(out); if (ped) out.pedido = ped;
  out.cara = mensajeCara_(out);
  return out;
}
/* EL PEDIDO DE UN MENSAJE (Juan, 18-dic-2026: el chat fijó «Pedido · No se pudo», el título fijo del aviso claude_fallo).
   → { nombre, motivo } o null: el nombre sale de su línea «Pedido: …» (avisotexto.js) y el motivo, en simple, de «Qué pasó»,
   «Por qué» o «La duda». La app lo usa para preguntar por el pedido y fijarlo arriba (SAChat.fijado.pedidoDe, js/sa-chat.js).
   Decisión 127 (docs/decisiones/127-la-roca-no-tapa-la-caja-del-chat.md) */
function mensajePedido_(m) {
  var nombre = '', motivo = '';
  (m && m.datos || []).forEach(function (x) {
    var r = /^Pedido\s*:\s*(.+)$/i.exec(String(x || '')); if (r && !nombre) nombre = mensajeLimpio_(r[1], 90);
    var q = /^(Qué pasó|Por qué|La duda)\s*:\s*(.+)$/i.exec(String(x || '')); if (q && !motivo) motivo = mensajeLimpio_(q[2], 200);
  });
  if (!nombre) return null;
  return { nombre: nombre, motivo: motivo || mensajeLimpio_(m.texto, 200) };
}

/* ═══ LA ISLA SOLO PIDE ALGO O MUESTRA EL AVANCE (Juan, 18-dic-2026, con capturas de «Cambio listo» y «Huésped escalado»:
   «aquí solo deberíamos de poner notificaciones que necesiten nuestra acción o ver el progreso de alguna solicitud… que
   vaya poniendo los timelines y muestre cuando se quedaron atorados… Solo mostrar notificaciones cuando necesite algo de
   nosotros, con las respuestas rápidas… Todas las notificaciones de quedó pedido, ya está en proceso, esas no son
   necesarias»).
   mensajeIsla_ es la ÚNICA que decide qué hace un aviso en la isla (la ventanita del inicio, su número y la isla del iPhone
   por el push, pushapp.js):
     · 'accion': espera algo de Juan. Una decisión con sus opciones, o un tipo de MENSAJE_ACCION_, que trae sus respuestas
       rápidas (mensajeRapidas_). Nunca sale con solo «Entendido».
     · 'progreso': es un avance de una solicitud (MENSAJE_PROGRESO_: cambio listo, unido, retomado, entregado…). No es aviso:
       el avance va en la línea de tiempo de esa solicitud (apps-script/progreso.js), que la isla muestra sola (progresoAuto_).
     · 'resumen': el Resumen de la isla (MENSAJE_RESUMEN_, resumenisla.js), dos veces al día y callado.
     · '': lo demás (para leer). Se queda en Notificaciones; la isla no lo cuenta ni lo abre.
   Decisión 117 (docs/decisiones/117-la-isla-solo-pide-o-muestra-el-avance.md) */
var MENSAJE_PROGRESO_ = { claude_listo: 1, claude_unido: 1, escalar_entregado: 1, escalar_no_unido: 1, escalar_no_publico: 1,
  cola_sesion: 1, cuatro_listo: 1, claudio_nivel: 1, cuatro_cerebro: 1 };   // cuatro_cerebro: Los 4 siguen por la API, Decisión 218 (docs/decisiones/218-los-4-con-dos-cerebros.md)
/* Las respuestas rápidas de lo que pide algo sin traer opciones. ir: abre su conversación o su tarjeta (y queda leído);
   despues: vuelve mañana a las 8 (mensajePosponer_). Las demás son la respuesta de Juan (mensajeResponder_). */
var MENSAJE_LUEGO_ = { texto: 'Más tarde', despues: true };
var MENSAJE_ACCION_ = {
  huesped_espera: [{ texto: 'Abrir la conversación', ir: true, recomendada: true }, { texto: 'Ya lo atiendo yo' }, { texto: 'Que lo vea el equipo' }],
  promesa_sube: [{ texto: 'Ver la conversación', ir: true, recomendada: true }, MENSAJE_LUEGO_],
  promesa_vencida: [{ texto: 'Ver la conversación', ir: true, recomendada: true }, MENSAJE_LUEGO_],
  /* Claudio sin dónde trabajar: ni el plan ni la API (claudiodonde.js). Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md) */
  claudio_espera: [{ texto: 'Ver el gasto', ir: true, recomendada: true }, MENSAJE_LUEGO_],
  /* La cuenta de Claude llegó a su límite de uso (ia.js) */
  ia_limite: [{ texto: 'Ver el aviso', ir: true, recomendada: true }, MENSAJE_LUEGO_],
  ia_modelo_retirado: [{ texto: 'Ver el aviso', ir: true, recomendada: true }, MENSAJE_LUEGO_],
  /* La reserva de cupo para huéspedes del cupo de Google en peligro (cupodonde.js). Decisión 133 (docs/decisiones/133-reserva-de-huespedes-y-fondo-en-github.md) */
  cupo_huespedes: [{ texto: 'Ver qué gasta', ir: true, recomendada: true }, MENSAJE_LUEGO_],
  cuatro_sin_aparato: [{ texto: 'Abrir', ir: true, recomendada: true }, MENSAJE_LUEGO_],
  cuatro_necesita: [{ texto: 'Ver y decidir', ir: true, recomendada: true }, MENSAJE_LUEGO_],
  correo_autorizacion: [{ texto: 'Ver el correo', ir: true, recomendada: true }, MENSAJE_LUEGO_],
  correo_respuesta: [{ texto: 'Revisar la respuesta', ir: true, recomendada: true }, MENSAJE_LUEGO_],
  pend_repregunta: [{ texto: 'Contestar', ir: true, recomendada: true }, MENSAJE_LUEGO_],
  /* Un paso de un trámite le toca a Juan (tramitepasos.js): «Ya lo hice» lo marca y Los 4 siguen.
     Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md) */
  tramite_te_toca: [{ texto: 'Abrir', ir: true, recomendada: true }, MENSAJE_LUEGO_, { texto: 'Ya lo hice' }],
  /* Pago de tarjetas (tarjetas.js): el aviso trae «Ya pagué <banco>» por tarjeta en su contexto; esto es por si llega sin él.
     Decisión 131 (docs/decisiones/131-tarjetas-sin-ia.md) */
  tarjetas_pago: [{ texto: 'Ver el estado de cuenta', ir: true, recomendada: true }, { texto: 'Ya pagué todas' }, MENSAJE_LUEGO_],
  tarjetas_error: [{ texto: 'Ver el estado de cuenta', ir: true, recomendada: true }, MENSAJE_LUEGO_],
  /* Lo que alguien estaba haciendo y lleva 24 h sin avance (registroquieto.js): Reintentar y Cerrar los hace regQuietoResponder_.
     Decisión 170 (docs/decisiones/170-nada-se-queda-callado-24-h.md) */
  proyecto_quieto: [{ texto: 'Ver', ir: true, recomendada: true }, { texto: 'Reintentar' }, { texto: 'Cerrar' }]
};
/* Lo que solo se lee (se queda en Notificaciones, la isla no lo cuenta). Un tipo nuevo de avisotexto.js va en una de las cuatro
   listas (MENSAJE_ACCION_, MENSAJE_PROGRESO_, MENSAJE_RESUMEN_ o esta): lo revisa .github/notif-ajustes.js (bloque 14). */
/* claude_pregunta solo sale en la isla con sus opciones de verdad (contexto, decisionpieza.js); sin ellas se lee en
   Notificaciones. claude_fallo es técnico: nunca le pide nada a Juan. Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md) */
var MENSAJE_SOLO_LEER_ = ['claude_pregunta', 'claude_fallo', 'claude_consulta', 'agenda_salir', 'video_fallo', 'vigilancia_paso', 'vigilancia_error', 'vigilancia_vencio',
  'vuelo_sin_hora', 'vuelo_cancelado', 'vuelo_aterrizo', 'vuelo_fallo', 'voz_uso_80', 'voz_local', 'voz_iphone', 'voz_hibrida_reporte', 'kindle_nuevo', 'cuatro_pausa'];
/* El Resumen de la isla (resumenisla.js): una cuarta clase, 'resumen'. No pide algo ni es avance: sale dos veces al día,
   callado, y trae sus propios botones (los pide la página con «resumen_isla»). Va ANTES de 'accion'.
   Decisión 154 (docs/decisiones/154-el-resumen-de-la-isla.md) */
var MENSAJE_RESUMEN_ = { resumen_isla: 1 };
function mensajeIsla_(a, ctx) {
  var tipo = String((a && a.tipo) || '');
  if (MENSAJE_RESUMEN_[tipo]) return 'resumen';
  if ((ctx && ctx.opciones && ctx.opciones.length) || MENSAJE_ACCION_[tipo]) return 'accion';
  if (MENSAJE_PROGRESO_[tipo]) return 'progreso';
  return '';
}
function mensajeRapidas_(a) {
  var l = MENSAJE_ACCION_[String((a && a.tipo) || '')];
  return l ? l.map(function (o) { var x = { texto: o.texto }; if (o.recomendada) x.recomendada = true; if (o.ir) x.ir = true; if (o.despues) x.despues = true; return x; }) : null;
}
/* LA CARA DEL MENSAJE: la única que decide qué dice la ventanita arriba (Juan, 17-dic-2026, con la captura de «Ya vi el
   video…; el resumen está en el hilo de desarrollo»: «no hay jerarquía de texto»). → { de, titulo, linea }:
   · de: de qué es, corto (el título del aviso: «Ya vi el video»; una decisión: «Decisión»);
   · titulo: la cosa concreta (lo que va entre «» en el texto cuando el texto solo remite a otro lado; si no, el título);
   · linea: lo que importa. Si el texto solo dice dónde está («el resumen está en el hilo…», «en tu chat»), la línea es el
     hallazgo de sus datos (Resumen, Respuesta, La duda, Qué cambió, Qué pasó). Sirve también para los avisos que ya están
     guardados, porque se arma al leer. */
var MENSAJE_REMITE_ = /(est[aá] en |te (lo |la )?dej[eé] |en el hilo|en tu chat|en el Centro de mando)/i;
var MENSAJE_HALLAZGO_ = /^(Resumen|Respuesta|La duda|Qué cambió|Qué pasó)\s*:\s*(.+)$/i;
function mensajeCara_(m) {
  m = m || {}; var c = m.contexto || {}, texto = mensajeLimpio_(c.pasaba || m.texto, 400), dec = !!m.decide;
  var util = ''; (m.datos || []).some(function (x) { var r = MENSAJE_HALLAZGO_.exec(String(x || '')); if (r) util = mensajeLimpio_(r[2], 240); return !!util; });
  var cita = /«([^»]{3,90})»/.exec(texto), remite = MENSAJE_REMITE_.test(texto);
  var out = { de: dec ? 'Decisión' : mensajeLimpio_(m.titulo, 40) || 'Alma', titulo: mensajeLimpio_(m.titulo, 80), linea: texto };
  if (!dec && remite && util) { out.linea = util; if (cita) out.titulo = cita[1].replace(/…$/, ''); }
  /* Un aviso con título fijo («No se pudo», «Cambio listo») dice arriba de qué es y, como título, el pedido de verdad. */
  if (!dec && m.pedido && m.pedido.nombre && out.titulo === mensajeLimpio_(m.titulo, 80)) { out.de = mensajeLimpio_(m.titulo, 40) || 'Alma'; out.titulo = m.pedido.nombre; }
  if (out.titulo === out.de) out.de = dec ? 'Decisión' : 'Alma';
  return out;
}
function mensajeIdDe_(id) { var m = /^av:(.+):(\d+)$/.exec(String(id || '')); return m ? { id: m[1], ts: Number(m[2]) } : { id: String(id || ''), ts: 0 }; }

/* Lo que terminó en segundo plano no va al historial (su tarjeta ya está en Notificaciones): se lee desde la tarjeta, con la misma
   ventanita. Solo la suya. null si no es una tarjeta para leer. Decisión 150 (docs/decisiones/150-el-aviso-dice-lo-que-paso.md) */
function mensajeDeTarjeta_(adm, id) {
  if (!/^pd/.test(id)) return null;
  var x = pendFilas_().filter(function (r) { return String(r.id) === id && String(r.email).toLowerCase() === String(adm.email).toLowerCase(); })[0];
  if (!x || x.tipo === 'atencion') return null;
  var texto = String(x.resumen || x.titulo || ''), det = String(x.detalle || '');
  var m = { id: id, ts: Number(x.ts) || 0, titulo: mensajeLimpio_(x.titulo, 80), texto: texto, datos: det && det !== texto ? avisoLineas_(det, 3) : [], contexto: { pasaba: texto },
    donde: { t: 'noti', id: id }, orbita: '', leido: false, decide: false, urgente: false, isla: '' };
  m.cara = mensajeCara_(m);
  return m;
}
/* SADestino: un mensaje por su id (av:<id>:<ts>, el id del aviso o el de una tarjeta para leer). */
function mensajeVerApi_(ses, b) {
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  var q = mensajeIdDe_(b && b.id), a = mensajeHistorial_(adm).filter(function (x) { return String(x.id) === q.id && (!q.ts || Number(x.ts) === q.ts); })[0];
  if (!a && !q.ts) { var tj = mensajeDeTarjeta_(adm, q.id); if (tj) return { ok: true, estado: 'ok', mensaje: tj }; }
  if (!a) a = mensajeHistorial_(adm).filter(function (x) { return String(x.id) === q.id; }).slice(-1)[0];   // se repitió después: el de ahora
  if (!a) return { ok: true, estado: 'no_existe' };
  return { ok: true, estado: 'ok', mensaje: mensajeVestir_(a, adm, mensajeLeidos_(adm)) };
}
/* SADestino al abrir Alma: los mensajes sin leer de las últimas horas, el más reciente primero. */
function mensajesSinLeerApi_(ses) {
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  var leidos = mensajeLeidos_(adm), desp = mensajeDespues_(adm), l = mensajesPorAtender_(adm, leidos, desp);
  var vs = l.slice(0, 5).map(function (a) { return mensajeVestir_(a, adm, leidos); }).filter(function (m) { return m.isla === 'accion'; });
  return { ok: true, total: l.length, para_despues: mensajeParaDespues_(adm, leidos, desp), mensajes: vs };
}
/* LO QUE ESPERA A JUAN, la única cuenta: lo que pide algo, sin leer, de las últimas horas (o pospuesto que ya llegó a su hora),
   sin lo ya atendido (vigencia). La usan la isla (mensajesSinLeerApi_) y el Resumen de la isla (resumenisla.js). */
function mensajesPorAtender_(adm, leidos, desp) {
  leidos = leidos || mensajeLeidos_(adm); desp = desp || mensajeDespues_(adm);
  var lim = Date.now() - MENSAJE_VENTANA_H_ * 3600000, ahora = Date.now();
  /* lo pospuesto no sale hasta su hora; al llegar, vuelve aunque ya no sea de las últimas horas (Decisión 093) */
  var l = mensajeHistorial_(adm).filter(function (a) {
    var h = desp[String(a.id)]; if (a.prueba || leidos.indexOf(String(a.id)) >= 0 || h > ahora) return false;
    return a.ts >= lim || !!h;
  }).filter(function (a) { return a.decide || mensajeIsla_(a, a.ctx) === 'accion'; }).reverse();   // antes de vestir: vestir lee hojas
  /* Lo ya atendido se cierra solo (vigencia.js, vigAvisos_): el caso del huésped que alguien respondió, la tarjeta que se
     cerró, el tema que ya no está. Y a la isla solo llega lo que pide algo (mensajeIsla_, Decisión 117). */
  if (typeof vigFiltrar_ === 'function' && l.length) { try { var vr = [], vp = []; try { vr = retLeer_(adm); } catch (e) {} try { vp = pendFilas_(); } catch (e) {} l = vigFiltrar_('aviso', l, { rets: vr, pends: vp }); } catch (e) { console.error('mensajesSinLeer vigencia: ' + e); } }
  return l;
}
/* «Entendido» o «Ir a decidir»: queda leído (solo su id). */
function mensajeLeidoApi_(ses, b) {
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  var id = mensajeIdDe_(b && b.id).id; if (!/^[A-Za-z0-9:_.-]{1,120}$/.test(id)) return { ok: false, error: 'id' };
  mensajeLeidoPoner_(adm, id);
  return { ok: true };
}
function mensajeLeidoPoner_(adm, id) {
  var p = PropertiesService.getScriptProperties(), k = mensajeLeidosK_(adm), l = mensajeLeidos_(adm);
  if (l.indexOf(id) < 0) { l.push(id); p.setProperty(k, JSON.stringify(l.slice(-MENSAJE_LEIDOS_MAX_))); }
}

/* ═══ PARA DESPUÉS Y RESPONDER DESDE LA VENTANITA (Juan, 17-dic-2026) ════════════════════════════════════════════════
   «Igual que los correos, deberíamos de poder hacer el swipe left, swipe right para ir posponiendo notificaciones. Y
   debemos tener respuestas inteligentes… opciones ya precargadas con opción ABC». Y: «que las notificaciones también se
   puedan contestar con voz».
   · Los gestos son los de Revisar deslizando (js/sa-deslizar.js, los mismos de Correos): derecha = Listo (leído),
     izquierda = Después. mensajePosponer_ es la única que pospone: vuelve mañana a las 8, como el correo (correo.js).
     Mientras espera, no sale en la ventanita y cuenta en «Para después».
   · mensajeResponder_ es la única que responde un mensaje: una opción (A · B · C de su decisión), un texto o una nota de
     voz. Lo informativo ya no trae respuestas cortas: solo se descarta (Decisión 099). Si el mensaje es una decisión del
     Centro de mando, la respuesta va por pendResponderAnotado_ (el mismo camino que el botón de la tarjeta). La nota de voz se guarda en el Drive de Alma (sin
     compartir) y se pasa a texto SIN ElevenLabs (transcribirDiag_ con sinEleven): el audio de Juan nunca va ahí.
   Decisión 093 (docs/decisiones/093-para-despues-y-responder-desde-la-ventanita.md). */
var MENSAJE_DESPUES_ = 'VOZ_DESPUES_', MENSAJE_RESP_ = 'VOZ_RESP_';
function mensajeDespuesK_(adm) { return MENSAJE_DESPUES_ + retClave_(adm).slice(8); }
function mensajeDespues_(adm) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(mensajeDespuesK_(adm)) || '{}') || {}; } catch (e) { return {}; } }
/* La única que pospone un mensaje: vuelve en «dias» días a las 8 de la mañana (como Después del correo). */
function mensajePosponer_(adm, id, dias) {
  var hasta = new Date(Date.now() + Math.max(1, Math.min(7, Number(dias) || 1)) * 86400000); hasta.setHours(8, 0, 0, 0);
  var m = mensajeDespues_(adm), lim = Date.now() - 3 * 86400000, out = {};
  Object.keys(m).forEach(function (k) { if (m[k] > lim) out[k] = m[k]; });
  out[String(id)] = hasta.getTime();
  var ks = Object.keys(out).sort(function (a, b) { return out[b] - out[a]; }).slice(0, 60), fin = {};
  ks.forEach(function (k) { fin[k] = out[k]; });
  PropertiesService.getScriptProperties().setProperty(mensajeDespuesK_(adm), JSON.stringify(fin));
  return hasta.getTime();
}
function mensajeParaDespues_(adm, leidos, desp) {
  var ahora = Date.now();
  return mensajeHistorial_(adm).filter(function (a) { return desp[String(a.id)] > ahora && (leidos || []).indexOf(String(a.id)) < 0; }).length;
}
function mensajePosponerApi_(ses, b) {
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  var id = mensajeIdDe_(b && b.id).id; if (!/^[A-Za-z0-9:_.-]{1,120}$/.test(id)) return { ok: false, error: 'id' };
  var hasta = mensajePosponer_(adm, id, b && b.dias);
  return { ok: true, hasta: hasta, para_despues: mensajeParaDespues_(adm, mensajeLeidos_(adm), mensajeDespues_(adm)) };
}
/* «la B», «opción A», «la primera» o el texto de la opción: el índice (0, 1, 2…) o -1 si no lo dice claro. */
function mensajeOpcionDe_(texto, opciones) {
  var t = ' ' + String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  var n = (opciones || []).length; if (!n) return -1;
  var hall = [], m, re = /\b(?:la|opcion|letra)\s+([a-e])\b/g;
  while ((m = re.exec(t))) hall.push(m[1].charCodeAt(0) - 97);
  [['primera', 0], ['segunda', 1], ['tercera', 2], ['cuarta', 3]].forEach(function (x) { if (t.indexOf(' la ' + x[0] + ' ') >= 0 || t.indexOf(' opcion ' + x[0] + ' ') >= 0) hall.push(x[1]); });
  (opciones || []).forEach(function (o, i) {
    var ot = ' ' + String(o && o.texto || o || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
    if (ot.trim().length > 3 && t.indexOf(ot) >= 0) hall.push(i);
  });
  hall = hall.filter(function (i, k) { return i >= 0 && i < n && hall.indexOf(i) === k; });
  return hall.length === 1 ? hall[0] : -1;
}
function mensajeAudioCarpeta_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('MENSAJE_VOZ_CARPETA_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { console.error('MENSAJE_VOZ_CARPETA_ID inválida: ' + e); } }
  var f = DriveApp.createFolder('Respuestas con voz (Alma)'); p.setProperty('MENSAJE_VOZ_CARPETA_ID', f.getId()); return f;
}
/* La única que responde un mensaje. b: { id, opcion (índice o texto), texto, audio (base64), mime }. */
function mensajeResponder_(ses, b) {
  b = b || {}; var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  var q = mensajeIdDe_(b.id); if (!/^[A-Za-z0-9:_.-]{1,120}$/.test(q.id)) return { ok: false, error: 'id' };
  var a = mensajeHistorial_(adm).filter(function (x) { return String(x.id) === q.id && (!q.ts || Number(x.ts) === q.ts); })[0];
  if (!a) return { ok: false, error: 'Ese mensaje ya no está.' };
  var m = mensajeVestir_(a, adm, []), ops = (m.contexto && m.contexto.opciones) || [], lista = ops.map(function (o) { return o.texto; });
  var out = { id: q.id, ts: Date.now(), opcion: '', texto: mensajeLimpio_(b.texto, 600), audio: '' };
  if (b.audio) {
    var mime = String(b.mime || 'audio/mp4').split(';')[0]; if (!/^audio\/(mp4|webm|ogg|mpeg|wav|x-m4a|aac)$/.test(mime)) mime = 'audio/mp4';
    if (String(b.audio).length > 12000000) return { ok: false, error: 'La nota de voz es muy larga.' };
    var blob = Utilities.newBlob(Utilities.base64Decode(String(b.audio)), mime, 'respuesta-' + Date.now() + (mime === 'audio/webm' ? '.webm' : '.m4a'));
    try { out.audio = mensajeAudioCarpeta_().createFile(blob).getUrl(); } catch (e) { console.error('mensajeResponder_ audio: ' + e); return { ok: false, error: 'No pude guardar la nota de voz.' }; }
    var tx = ''; try { tx = transcribirDiag_(blob, { sinEleven: true, max: 2000 }).texto; } catch (e) { console.error('mensajeResponder_ transcribir: ' + e); }
    out.texto = mensajeLimpio_(tx, 600) || out.texto;
  }
  var i = typeof b.opcion === 'number' ? b.opcion : b.opcion != null && b.opcion !== '' ? lista.indexOf(String(b.opcion)) : -1;
  if (i < 0 && out.texto) i = mensajeOpcionDe_(out.texto, lista);
  if (i >= 0 && i < lista.length) out.opcion = lista[i];
  if (!out.opcion && !out.texto && !out.audio) return { ok: false, error: 'Elige una opción, escribe o graba tu respuesta.' };
  /* «Abrir la conversación» o «Más tarde» (mensajeRapidas_) no son una respuesta: los hace la página (ir o posponer). */
  var oe = i >= 0 && i < ops.length ? ops[i] : null;
  if (oe && (oe.ir || oe.despues)) return { ok: false, error: oe.ir ? 'Esa opción abre su conversación.' : 'Esa opción lo deja para después.' };
  var r = null;
  /* «Ya lo hice» de un paso de un trámite (Decisión 124): queda listo y, si un agente lo esperaba, sigue. */
  var tram = a.tipo === 'tramite_te_toca' && typeof tramiteDeAviso_ === 'function' ? tramiteDeAviso_(a.id) : null;
  if (tram && out.opcion === 'Ya lo hice') {
    r = tramiteYaLoHice_(adm, tram.pedido, tram.paso);
    if (!r.ok) return r;
    r.respuesta = r.dice;
  }
  /* «Reintentar» o «Cerrar» del aviso «Sin avance en 24 h» (registroquieto.js; Decisión 170). */
  var rq = a.tipo === 'proyecto_quieto' && typeof regQuietoResponder_ === 'function' ? regQuietoResponder_(adm, a.id, out.opcion) : null;
  if (rq) { if (!rq.ok) return rq; r = { respuesta: rq.dice }; }
  /* «Ya pagué …» del aviso de tarjetas (tarjetas.js): deja de recordar esa tarjeta hasta el estado de cuenta siguiente. */
  if (a.tipo === 'tarjetas_pago' && typeof tarjYaPague_ === 'function' && /^\s*ya pagu[eé]/i.test(out.opcion || out.texto)) {
    if (typeof tarjEsPrincipal_ === 'function' && !tarjEsPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal marca sus tarjetas.' };
    r = tarjYaPague_(out.opcion || out.texto, a.id, adm);
    if (!r.ok) return r;   // no se sabe cuál: la pregunta vuelve y el mensaje sigue abierto
  }
  var sigue = !!(r && r.sigue);   // «Ya pagué» de una y no se pudo reponer el aviso con las otras: este queda abierto
  if (m.donde && m.donde.t === 'pend' && m.donde.id) {
    var dice = out.opcion || (out.texto + (out.audio ? ' · Nota de voz: ' + out.audio : ''));
    try { r = pendResponderAnotado_(ses, { id: m.donde.id, texto: dice }); } catch (e) { console.error('mensajeResponder_ pend: ' + e); }
    if (!r || !r.ok) return { ok: false, error: (r && r.error) || 'No pude pasar tu respuesta a la decisión.' };
  }
  var p = PropertiesService.getScriptProperties(), k = MENSAJE_RESP_ + retClave_(adm).slice(8), l = [];
  try { l = JSON.parse(p.getProperty(k) || '[]') || []; } catch (e) {}
  l.push(Object.assign({ titulo: m.titulo }, out)); l = l.slice(-30);
  while (JSON.stringify(l).length > 8500 && l.length > 1) l.shift();
  p.setProperty(k, JSON.stringify(l));
  if (!sigue) mensajeLeidoApi_(ses, { id: q.id });
  return { ok: true, opcion: out.opcion, texto: out.texto, audio: out.audio, respuesta: r && r.respuesta || '' };
}
/* Lo que Juan respondió desde la ventanita (para Alma, Claudio o una sesión): el más nuevo primero. */
function mensajeRespuestas_(adm) {
  try { return (JSON.parse(PropertiesService.getScriptProperties().getProperty(MENSAJE_RESP_ + retClave_(adm).slice(8)) || '[]') || []).reverse(); } catch (e) { return []; }
}
