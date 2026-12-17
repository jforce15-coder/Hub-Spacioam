/* ═══ EL MENSAJE DE ALMA, CON SU CONTEXTO (Juan, 17-dic-2026) ═══════════════════════════════════════════════════════
   «Alma te dejó un mensaje» llegaba al iPhone y, al tocarlo, no se abría el mensaje; al abrir Alma tampoco aparecía. Y el
   mismo día: «todos estos mensajes siempre deberían de ir con contexto detrás, explicado cuál es el contexto del mensaje,
   para ayudar al usuario a que tome una mejor decisión».
   · Cada aviso (vozAvisoPoner_, voz.js, la única puerta) guarda su contexto con mensajeContexto_: qué pasó, por qué te llega,
     las opciones (la recomendada marcada) y dónde se decide. Sin qué pasó, vozAvisoPoner_ no lo guarda. El por qué sale
     del tipo del aviso (notifTipo_) si quien avisa no lo dio; quien pide una decisión pasa sus opciones en o.contexto.
   · En la pantalla bloqueada sigue saliendo lo que dicen los ajustes (sin vista previa, «Alma te dejó un mensaje»): el
     contexto completo vive DENTRO de la app.
   · Al tocar la notificación, la app abre ese mensaje (SADestino, js/sa-destino.js: ?ver=noti:av:<id>:<ts>) y al abrir
     Alma con mensajes sin leer de las últimas MENSAJE_VENTANA_H_ horas aparece el más reciente en una ventanita hasta que
     tocas «Entendido» o vas a decidir. Leído = mensajeLeido_ (por usuario, sin datos del mensaje).
   Decisión 090 (docs/decisiones/090-el-mensaje-de-alma-con-su-contexto.md). */
var MENSAJE_LEIDOS_ = 'VOZ_LEIDOS_', MENSAJE_VENTANA_H_ = 12, MENSAJE_LEIDOS_MAX_ = 120;
var MENSAJE_PORQUE_ = {
  urgentes: 'Es urgente: alguien espera una respuesta y tú puedes destrabarlo.',
  huespedes: 'Es de un huésped de una de tus propiedades.',
  socios: 'Te lo pide un socio.',
  equipo: 'Te lo cuenta o te lo pide el equipo de Spacio AM.',
  pendientes: 'Lo pediste tú o espera tu decisión.'
};

function mensajeLimpio_(x, max) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, max || 300); }

/* La única pieza que arma el contexto. o: lo que vozAvisoPoner_ recibe (contexto, datos, origen, tipo, nivel, conv).
   null si no hay qué contar (y entonces el aviso no se guarda). */
function mensajeContexto_(texto, o) {
  o = o || {}; var c = o.contexto || {};
  var pasaba = mensajeLimpio_(c.pasaba || texto, 400);
  if (!pasaba) return null;
  var tipo = typeof notifTipo_ === 'function' ? notifTipo_({ tipo: o.tipo, origen: o.origen, nivel: o.nivel, conferencia: o.conferencia }) : 'pendientes';
  var porque = mensajeLimpio_(c.porque, 200) || MENSAJE_PORQUE_[tipo] || MENSAJE_PORQUE_.pendientes;
  var opciones = (Array.isArray(c.opciones) ? c.opciones : []).map(function (x) {
    return typeof x === 'string' ? { texto: mensajeLimpio_(x, 120) } : { texto: mensajeLimpio_(x && x.texto, 120), recomendada: !!(x && x.recomendada) };
  }).filter(function (x) { return x.texto; }).slice(0, 4);
  /* La recomendada de una decisión (decisionContexto_): marcada en sus opciones y con su porqué en una línea. */
  var rec = c.recomendada && typeof c.recomendada === 'object' ? c.recomendada : null;
  if (rec && rec.texto) opciones.forEach(function (x) { if (x.texto === mensajeLimpio_(rec.texto, 120)) x.recomendada = true; });
  var out = { pasaba: pasaba, porque: porque };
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
  if (x.si) out.si = L(x.si, 200);
  if (x.no) out.no = L(x.no, 200);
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
  try { return (JSON.parse(PropertiesService.getScriptProperties().getProperty('VOZ_AVISOS_H_' + retClave_(adm).slice(8)) || '[]') || []).filter(function (a) { return Date.now() - a.ts < 3 * 86400000; }); } catch (e) { return []; }
}
/* Lo que ve la ventanita: el aviso con su contexto y a dónde lleva «Ir a decidir» (el mismo destino de su notificación). */
function mensajeVestir_(a, adm, leidos) {
  var rets = [], pends = [];
  try { rets = retLeer_(adm); } catch (e) {}
  try { pends = pendFilas_(); } catch (e) {}
  var s = {}; try { s = vozAvisoSalida_(a, rets, pends, adm.nombre) || {}; } catch (e) {}
  var ctx = mensajeContexto_(a.texto, { contexto: a.ctx || null, origen: a.origen, tipo: a.tipo, nivel: a.nivel });
  var donde = s.abrir && s.abrir.t !== 'noti' ? s.abrir : null;   // el renglón en Notificaciones es este mismo mensaje
  return { id: 'av:' + a.id + ':' + a.ts, ts: a.ts, titulo: mensajeLimpio_(a.titulo || s.titulo || '', 80), texto: a.texto, datos: a.datos || s.lineas || [],
    contexto: ctx, donde: donde, orbita: s.orbita || '', leido: (leidos || []).indexOf(String(a.id)) >= 0 };
}
function mensajeIdDe_(id) { var m = /^av:(.+):(\d+)$/.exec(String(id || '')); return m ? { id: m[1], ts: Number(m[2]) } : { id: String(id || ''), ts: 0 }; }

/* SADestino: un mensaje por su id (av:<id>:<ts> o el id del aviso). */
function mensajeVerApi_(ses, b) {
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  var q = mensajeIdDe_(b && b.id), a = mensajeHistorial_(adm).filter(function (x) { return String(x.id) === q.id && (!q.ts || Number(x.ts) === q.ts); })[0];
  if (!a) return { ok: true, estado: 'no_existe' };
  return { ok: true, estado: 'ok', mensaje: mensajeVestir_(a, adm, mensajeLeidos_(adm)) };
}
/* SADestino al abrir Alma: los mensajes sin leer de las últimas horas, el más reciente primero. */
function mensajesSinLeerApi_(ses) {
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  var leidos = mensajeLeidos_(adm), lim = Date.now() - MENSAJE_VENTANA_H_ * 3600000;
  var l = mensajeHistorial_(adm).filter(function (a) { return a.ts >= lim && !a.prueba && leidos.indexOf(String(a.id)) < 0; }).reverse();
  return { ok: true, total: l.length, mensajes: l.slice(0, 5).map(function (a) { return mensajeVestir_(a, adm, leidos); }) };
}
/* «Entendido» o «Ir a decidir»: queda leído (solo su id). */
function mensajeLeidoApi_(ses, b) {
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  var id = mensajeIdDe_(b && b.id).id; if (!/^[A-Za-z0-9:_.-]{1,120}$/.test(id)) return { ok: false, error: 'id' };
  var p = PropertiesService.getScriptProperties(), k = mensajeLeidosK_(adm), l = mensajeLeidos_(adm);
  if (l.indexOf(id) < 0) { l.push(id); p.setProperty(k, JSON.stringify(l.slice(-MENSAJE_LEIDOS_MAX_))); }
  return { ok: true };
}
