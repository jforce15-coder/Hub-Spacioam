/* ═══ DECISIÓN DEL EQUIPO (issue #325) ═══════════════════════════════════════════════════════════════════
   Cuando un caso de un huésped espera al equipo (Alma le dijo «lo confirmo con el equipo», el caso quedó en rojo o
   escalado, o el huésped eligió algo que requiere al equipo), la IA propone 3 respuestas cortas, A, B y C, más
   «Otra respuesta» para escribir a mano. Se muestran en la conversación del Hub (tarjeta de acción), en el chat con
   Alma (op:) y en el chat de la app (bloque [[opciones]]), y por WhatsApp al responsable de turno (3 botones).
   En el Hub y en el chat con Alma, elegir deja un borrador para revisar. Por WhatsApp no: tocar una opción (o responder
   CITANDO el aviso con la respuesta propia) es el envío con deshacer: Alma muestra el texto con «Deshacer» y sale solo al minuto
   (decSalidaProgramar_ → decisionesSalir_). Una sola decisión por conversación: lo que se elige o envía en un canal cierra los demás
   («Resuelto por Ana · opción B»).
   Hoja DECISIONES. Estados: abierta → elegida → enviada. La salida sola (sale_estado): programado → enviando → enviado,
   o deshecho / al_hub / error. «enviando» se marca con el candado antes de mandar: así nunca sale dos veces.
   Disparo (sin duplicar, una abierta por conversación): avisarRojo_ (rojo y escalados), promesaRegistrar_ («lo
   confirmo con el equipo») y avisarSeguimiento_ (el huésped eligió algo que requiere al equipo). decisionCrear_ solo
   anota el caso (rápido, dentro de la cola de huéspedes); las opciones con IA y los avisos salen en la siguiente
   pasada de procesarCola (decisionesProcesar_), que es de huéspedes y nunca se pausa por cupo.
   Un mensaje del huésped = un caso = un aviso por persona (3-nov: el caso de Alejandra llegó dos veces a Juan, con
   opciones A/B/C distintas: dos pasadas de procesarCola se cruzaron y cada una llamó a la IA y avisó). Por eso:
   · clave: la conversación + el mensaje del huésped; el mismo mensaje procesado otra vez devuelve el mismo caso (24 h);
   · reserva: con el candado, antes de llamar a la IA, la pasada marca el caso como suyo; otra pasada no lo toca;
   · avisado: con el candado, antes de mandar; solo la pasada dueña de la reserva guarda las opciones y avisa. */
var DEC_CAB_ = ['id', 'resId', 'creado', 'opciones', 'estado', 'quien', 'opcion', 'cuando', 'origen', 'motivo', 'contexto', 'borrador', 'intentos', 'enviado_por', 'enviado_ts', 'sale_ts', 'sale_wa', 'sale_estado', 'texto_libre', 'sin_texto', 'clave', 'reserva', 'avisado'];
var DEC_RESERVA_MS_ = 5 * 60000;   // una reserva más vieja (la pasada se cayó a medias) la puede tomar otra pasada
var DEC_CLAVE_MS_ = 24 * 3600000;   // el mismo mensaje del huésped, dentro de este tiempo, es el mismo caso
var DEC_LETRAS_ = ['A', 'B', 'C'];
var DEC_ACCIONES_ = ['tarea', 'devolucion', 'ninguna'];
var DEC_WA_MIN_ = 20;   // minutos después del aviso en que un texto sin citar PUEDE ser la respuesta al caso (lo decide decEsParaCaso_)
var DEC_SALE_MS_ = 60000;   // envío con deshacer: lo elegido por WhatsApp sale solo a este tiempo, si no tocan «Deshacer»
/* Lo que contesta un botón viejo (de un caso que ya se cerró por otro lado: respuesta propia, Hub, conversación resuelta). */
var DEC_RESUELTO_ = 'Ese caso ya quedó resuelto.';
var DEC_DESHACER_RE_ = /^(deshacer|desh[aá]zlo|no lo mandes|no lo env[ií]es|no lo envies|cancela(lo)?|det[eé]nlo)[.!]*$/i;
/* «no era para Alejandra», «no es el caso», «es otro tema»: el texto anterior no era para el huésped (3-nov). */
var DEC_CORRIGE_RE_ = /\bno (era|es|iba|va) (para|dirigid[oa] a)\b|\bno (era|es) (el|ese|del|de ese|para el) caso\b|\bno es (la|una) respuesta\b|\b(es )?(otro|un) tema( aparte| distinto| diferente)?\b|\btema aparte\b|\bno tiene (nada )?que ver\b|\bno se lo (mandes|env[ií]es) a\b/i;
/* Órdenes para Alma («escríbele a…», «manda…», «recuérdame…»): nunca son la respuesta al caso. */
var DEC_ORDEN_RE_ = /^\W*(oye,? |alma,? |porfa,? |por favor,? )?(escr[ií]b[ea]?le|escribe|m[aá]nda(le|me|lo)?|env[ií]a(le|me|lo)?|recu[eé]rda(me|le)|ll[aá]ma(le|me)?|av[ií]sa(le|me)|dile|d[ií]gale|preg[uú]nta(le)?|agenda(me)?|crea|programa|busca(me)?|revisa|necesito que|quiero que|p[ií]de(le)?|cot[ií]za(me)?|reserva|ag[eé]ndame|apunta|anota|contacta)\b/i;

function hojaDec_() {
  var sh = hojaCrear_('DECISIONES', DEC_CAB_);
  try { if (sh.getMaxColumns && sh.getMaxColumns() < DEC_CAB_.length) sh.insertColumnsAfter(sh.getMaxColumns(), DEC_CAB_.length - sh.getMaxColumns()); } catch (e) {}
  if (sh.getLastColumn() < DEC_CAB_.length) sh.getRange(1, 1, 1, DEC_CAB_.length).setValues([DEC_CAB_]);
  return sh;
}
function decFilas_() {
  var sh = hojaDec_(), n = sh.getLastRow(); if (n < 2) return { sh: sh, filas: [] };
  var ini = Math.max(2, n - 399), v = sh.getRange(ini, 1, n - ini + 1, DEC_CAB_.length).getValues();
  return { sh: sh, filas: v.map(function (r, i) { var o = { fila: ini + i }; DEC_CAB_.forEach(function (k, j) { o[k] = r[j] instanceof Date ? r[j].toISOString() : String(r[j] == null ? '' : r[j]); }); return o; }) };
}
function decGuardar_(sh, f, cambios) {
  Object.keys(cambios).forEach(function (k) { f[k] = cambios[k]; sh.getRange(f.fila, DEC_CAB_.indexOf(k) + 1).setValue(celdaSegura_(cambios[k])); });
}
/* Candado: si quien llama ya lo tiene, no se suelta aquí. Devuelve cómo soltarlo, o null. Es el del usuario
   (vozColaLock_, retomar.js), no el del script: procesarCola tiene ese toda su pasada y un toque de Juan en WhatsApp
   («Deshacer», una opción) no puede esperar a las respuestas de los huéspedes (ESTANDARES, Apps Script). */
function decCandado_() {
  return candadoTomar_(10000, { usuario: true });   // candado.js
}
function decOpciones_(f) { try { var o = JSON.parse(f.opciones || '[]'); return Array.isArray(o) ? o : []; } catch (e) { return []; } }
function decCtx_(f) { try { return JSON.parse(f.contexto || '{}') || {}; } catch (e) { return {}; } }
function decViva_(f) { return f.estado === 'abierta' || f.estado === 'elegida'; }
function decEnlace_(resId) { return CFG.HUB_URL + '/?conv=' + encodeURIComponent(resId); }
/* «Resuelto por Ana · B»: lo que ven los demás cuando alguien ya decidió (P3 A, la misma línea en cada pantalla; ui.js). */
function decResueltoTxt_(f) { return uiResueltoTxt_(f.quien, f.opcion); }
/* La decisión como superficie «dec:<id>» (A2UI v1.0, ui.js): A, B y C más «Otra respuesta…», que abre su campo dentro de la
   misma tarjeta (P1 A: «Enviar» apagado mientras esté vacío) y queda como borrador, como siempre en el Hub y en el chat.
   El estado va en sus datos: resuelto = «Resuelto por Ana · B» cuando el caso ya no espera (decViva_). */
var DEC_OTRA_CHECKS_ = [{ condition: { '@call': 'required', args: { value: { '@path': '/otra' } } }, message: 'Falta escribir' },
  { condition: { '@call': 'length', args: { value: { '@path': '/otra' }, max: 1500 } }, message: 'Es muy largo' }];
function uiDecision_(f) {
  var c = decCtx_(f), ops = decOpciones_(f); if (ops.length !== 3) return null;
  var lista = ops.map(function (o) { return { titulo: o.titulo, detalle: o.detalle, letra: o.letra, name: 'decision.elegir', context: { id: f.id, letra: o.letra }, userMessage: o.letra + ' · ' + o.titulo }; });
  lista.push({ titulo: 'Otra respuesta…', detalle: 'La escribes tú; queda como borrador', icono: 'pencil', name: 'decision.otra', context: { id: f.id, texto: { '@path': '/otra' } },
    campo: { etiqueta: 'Tu respuesta', placeholder: 'Escribe lo que le respondemos', ruta: '/otra', checks: DEC_OTRA_CHECKS_ } });
  var s = uiTarjeta_('dec:' + f.id, { pregunta: '¿Qué le respondemos?', texto: decTextoChat_(f), opciones: lista,
    datos: { estado: f.estado, opcion: f.opcion || '', resuelto: decViva_(f) ? '' : decResueltoTxt_(f), otra: '', huesped: c.huesped || '' } });
  return uiValidar_(s) ? null : s;
}

/* Clave del mensaje del huésped: su id (si viene) o el texto normalizado, junto a la conversación. Sin texto, sin clave. */
function decClave_(resId, ctx) {
  ctx = ctx || {};
  var m = String(ctx.msgId || ctx.msg_id || '').trim();
  if (!m) {
    var t = String(ctx.texto || ctx.pregunta || '').toLowerCase().replace(/\s+/g, ' ').trim(); if (!t) return '';
    var h = 5381; for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    m = 't' + h.toString(36) + t.length.toString(36);
  }
  return String(resId) + '|' + m.slice(0, 120);
}
/* ── Disparo: anota el caso (sin IA). Una sola decisión viva por conversación. ── */
/* esc (opcional, #446 T6): { asunto, texto } del escalamiento a quien está de turno. Ese WhatsApp ya no sale aparte: el
   aviso del caso lo lleva, con sus botones (decTextoWa_); si las opciones no salen, se manda el texto solo (decEscalarTexto_). */
function decisionCrear_(ctx, origen, motivo, esc) {
  ctx = ctx || {};
  var resId = String(ctx.resId || ctx.conv_id || '');
  if (!resId || /^op:/.test(resId)) return null;
  /* Lo que una regla fija ya responde (early check-in, maletas, late checkout) no se le pregunta a nadie (#1120, early.js). */
  if ((origen === 'seguimiento' || origen === 'promesa') && typeof earlyReglaResuelve_ === 'function') {
    var rf = null; try { rf = earlyReglaResuelve_(ctx, motivo); } catch (e) { rf = null; }
    if (rf) return { id: '', regla: rf.regla, sinPregunta: true };
  }
  var soltar = decCandado_(); if (!soltar) return null;
  try {
    var d = decFilas_(), clave = decClave_(resId, ctx), ahora = Date.now();
    /* El mismo mensaje otra vez (reproceso de la cola, dos disparos): el mismo caso, aunque ya se haya resuelto. */
    var mismo = clave ? d.filas.filter(function (f) { return f.resId === resId && f.clave === clave && ahora - Date.parse(f.creado) < DEC_CLAVE_MS_; }).pop() : null;
    if (mismo) return { id: mismo.id, ya: true, mismo: true };
    var viva = d.filas.filter(function (f) { return f.resId === resId && decViva_(f); }).pop();
    if (viva) return { id: viva.id, ya: true };
    var id = 'dc' + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
    var c = { huesped: s_(ctx.huesped), propiedad: s_(ctx.propiedad), codigo: s_(ctx.codigo), idioma: s_(ctx.idioma), canal: s_(ctx.canal), wa: s_(ctx.wa),
      texto: String(ctx.texto || ctx.pregunta || '').slice(0, 1500), hilo: String(ctx.hiloTexto || '').slice(-4000) };
    if (ctx.fuentesNota) c.fuentes = String(ctx.fuentesNota).slice(0, 400);   // lo que Alma ya revisó antes de llamar al equipo (fuentes.js)
    if (esc && (esc.asunto || esc.texto)) c.esc = { asunto: String(esc.asunto || '').slice(0, 200), texto: String(esc.texto || '').slice(0, 1500) };
    d.sh.appendRow(celdaSegura_(DEC_CAB_.map(function (k) {
      return ({ id: id, resId: resId, creado: new Date().toISOString(), opciones: '', estado: 'abierta', quien: '', opcion: '', cuando: '', origen: String(origen || ''),
        motivo: (String(motivo || ctx.razon || '') + (ctx.fuentesNota ? ' · ' + ctx.fuentesNota : '')).slice(0, 400), contexto: JSON.stringify(c), borrador: '', intentos: 0, enviado_por: '', enviado_ts: '', clave: clave })[k];
    })));
    PropertiesService.getScriptProperties().setProperty('DEC_PEND', '1');
    return { id: id, ya: false };
  } finally { soltar(); }
}

/* ── procesarCola: las decisiones nuevas reciben sus opciones (IA) y se avisan (WhatsApp y chat con Alma). ──
   La IA tarda y no se llama con el candado puesto (lo esperan las llamadas de voz): se reserva el caso con el candado,
   se llama a la IA sin él, y con el candado otra vez se guarda y se marca «avisado» solo si la reserva sigue siendo suya. */
function decReservaTs_(f) { var m = String(f.reserva || '').split('@')[1]; return m ? Date.parse(m) || 0 : 0; }
function decReservar_(max) {
  var soltar = decCandado_(); if (!soltar) return null;   // otra pasada lo tiene: ella se encarga
  try {
    var d = decFilas_(), ahora = Date.now(), tok = 'r' + ahora.toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    var faltan = d.filas.filter(function (f) { return f.estado === 'abierta' && !f.opciones && !f.avisado && Number(f.intentos || 0) < 3; });
    var mias = faltan.filter(function (f) { return !(ahora - decReservaTs_(f) < DEC_RESERVA_MS_); }).slice(0, max);
    mias.forEach(function (f) { decGuardar_(d.sh, f, { reserva: tok + '@' + new Date(ahora).toISOString() }); });
    return { tok: tok, mias: mias, faltan: faltan.length };
  } finally { soltar(); }
}
/* Con el candado: si la reserva sigue siendo de esta pasada, aplica los cambios y devuelve la fila; si no, null. */
function decSiEsMia_(id, tok, cambios) {
  var soltar = decCandado_(); if (!soltar) return null;
  try {
    var x = decFila_(id), f = x.f;
    if (!f || f.opciones || f.avisado || String(f.reserva || '').indexOf(tok + '@') !== 0) return null;
    decGuardar_(x.sh, f, cambios);
    return f;
  } finally { soltar(); }
}
function decisionesProcesar_() {
  var P = PropertiesService.getScriptProperties(); if (P.getProperty('DEC_PEND') !== '1') return;
  var r = decReservar_(3); if (!r) return;
  if (!r.faltan) { P.deleteProperty('DEC_PEND'); return; }
  r.mias.forEach(function (f0) {
    var ops = null; try { ops = decisionGenerar_(f0); } catch (e) { console.error('decisionGenerar_: ' + e); }
    if (!ops) {
      var fx = decSiEsMia_(f0.id, r.tok, { intentos: Number(f0.intentos || 0) + 1, reserva: '' }); if (!fx) return;
      try { decEscalarTexto_(hojaDec_(), fx); } catch (e) { console.error('decEscalarTexto_: ' + e); }   // escalado: el equipo no espera a las opciones
      return;
    }
    var f = decSiEsMia_(f0.id, r.tok, { opciones: JSON.stringify(ops), avisado: new Date().toISOString() });
    if (!f) { console.warn('decisionesProcesar_: ' + f0.id + ' ya lo avisó otra pasada'); return; }   // nunca dos avisos del mismo caso
    if (f.origen === 'bandeja') return;   // lo pidió alguien que ya lo está mirando en la Bandeja (#888 T4): sin avisos aparte
    try { decisionAvisarWa_(f); } catch (e) { console.error('decisionAvisarWa_: ' + e); }
    try { decisionAvisarChat_(f); } catch (e) { console.error('decisionAvisarChat_: ' + e); }
  });
}

/* Las 3 opciones con IA (el modelo redactor, la voz de Spacio AM y ESTILO de ALMA_INSTRUCCIONES). */
function decisionGenerar_(f) {
  var c = decCtx_(f), hilo = c.hilo || '';
  if (!hilo) {   // el disparo de promesas no trae el hilo: se lee (Hospitable o WhatsApp)
    try {
      var hc = hiloConv_(f.resId);
      if (hc.code === 200) hilo = (hc.hilo || []).slice(-14).map(function (m) { return '[' + (m.tipo === 'guest' ? 'HUÉSPED' : m.auto ? 'SPACIO AM · automático' : 'SPACIO AM') + '] ' + String(m.texto || '').slice(0, 700); }).join('\n');
    } catch (e) { console.error('decision hilo: ' + e); }
  }
  USO_REF_ = s_(f.resId);
  var sys = 'Eres Alma, del equipo de Spacio AM (apartamentos de estadía corta en Guatemala). Un caso de un huésped espera una decisión del equipo. ' +
    'Propón exactamente 3 respuestas posibles y distintas entre sí (por ejemplo: sí, una alternativa, y un no amable), para que la persona del equipo elija con un toque.\n' +
    'Cada opción:\n· titulo: máximo 20 letras, en español, la acción concreta («Devolver la noche», «Técnico hoy», «Sin excepción»).\n' +
    '· detalle: máximo 60 letras, en español, qué implica para nosotros.\n' +
    '· mensaje: el mensaje completo para el huésped, en su idioma (IDIOMA DE RESPUESTA), listo para enviar, con la voz de Spacio AM: cálida, humana, siempre «tú», gratitud antes que disculpa, sin markdown ni firma.\n' +
    '· accion: "tarea" si elegirla obliga a que alguien del equipo haga algo (mantenimiento, limpieza, llevar algo); "devolucion" si implica devolver o compensar dinero; si no, "ninguna".\n' +
    'Nunca inventes datos (montos, códigos, horarios, números) que no estén en la conversación: si hace falta un monto, el mensaje dice que el equipo se lo confirma. Si preguntan si eres una persona: eres Alma, la asistente virtual de Spacio AM, y coordinas todas las comunicaciones.\n' +
    'Responde SOLO JSON: {"opciones":[{"titulo":"…","detalle":"…","mensaje":"…","accion":"ninguna"},{…},{…}]}' + estilo_() + ofertaAviso_(f.resId);
  var usr = 'HUÉSPED: ' + (c.huesped || 'Huésped') + '\nPROPIEDAD: ' + (c.propiedad || '-') + '\nIDIOMA DE RESPUESTA: ' + (c.idioma || 'ES') +
    '\nQUÉ ESPERA DEL EQUIPO: ' + (f.motivo || 'una decisión') + (c.fuentes ? '\nLO QUE ALMA YA REVISÓ: ' + c.fuentes : '') + '\n\nÚLTIMO MENSAJE DEL HUÉSPED:\n' + (c.texto || '(no disponible)') + '\n\nCONVERSACIÓN:\n' + (hilo || '(no disponible)');
  var raw = String(claude_(CFG.MODELO_REDACTOR, 1400, sys, usr, 0.4) || '');
  var ops = decLimpiarOpciones_(raw); return ops && ops.some(function (o) { return ofertaNoSale_(f.resId, o.mensaje); }) ? null : ops;   // con una Oferta viva, ningún otro precio. Decisión 257 (docs/decisiones/257-oferta-con-si-de-juan.md)
}
/* Del texto del modelo a 3 opciones válidas (o null). Separada para probarla sin Apps Script. */
function decLimpiarOpciones_(raw) {
  var j = null; try { var m = String(raw || '').match(/\{[\s\S]*\}/); j = m ? JSON.parse(m[0]) : null; } catch (e) { return null; }
  var lista = (j && Array.isArray(j.opciones) ? j.opciones : []).map(function (o, i) {
    o = o || {};
    var corta = function (t, max) { t = String(t || '').replace(/\s+/g, ' ').replace(/\s[-–—|]\s/g, ', ').replace(/[|]/g, ' ').trim(); if (t.length <= max) return t; var x = t.slice(0, max), k = x.lastIndexOf(' '); return (k > max * 0.5 ? x.slice(0, k) : x).replace(/[\s,;:.]+$/, ''); };
    var msg = String(o.mensaje || '').trim();
    try { msg = formatearMensaje_(limpiarSalida_(msg).texto); } catch (e) {}
    var acc = String(o.accion || 'ninguna').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return { letra: DEC_LETRAS_[i], titulo: corta(o.titulo, 20), detalle: corta(o.detalle, 60), mensaje: msg, accion: DEC_ACCIONES_.indexOf(acc) >= 0 ? acc : 'ninguna' };
  }).filter(function (o, i) { return i < 3 && o.titulo && o.mensaje; });
  return lista.length === 3 ? lista : null;
}

/* ── Lectura para el Hub: la decisión viva de la conversación (o la última, si se resolvió hace menos de 24 h). ── */
function decPublica_(f) {
  if (!f) return null;
  return { id: f.id, resId: f.resId, creado: f.creado, estado: f.estado, generando: !f.opciones && f.estado === 'abierta', motivo: f.motivo, origen: f.origen,
    opciones: f.estado === 'enviada' ? [] : decOpciones_(f), ui: uiDecision_(f), quien: f.quien, opcion: f.opcion, cuando: f.cuando, resuelto: f.estado === 'abierta' ? '' : decResueltoTxt_(f),
    enviada: f.estado === 'enviada', borrador: f.opcion === 'otra' ? f.borrador : '', sale: f.sale_estado === 'programado' ? f.sale_ts : '' };
}
function decisionLeer_(resId) {
  resId = String(resId || ''); if (!resId) return null;
  var d = decFilas_(), mias = d.filas.filter(function (f) { return f.resId === resId; });
  var viva = mias.filter(decViva_).pop();
  if (viva) return decPublica_(viva);
  var ult = mias.pop();
  return ult && Date.now() - Date.parse(ult.enviado_ts || ult.cuando || ult.creado) < 24 * 3600000 ? decPublica_(ult) : null;
}

/* ── Elegir (Hub, chat con Alma o WhatsApp): queda como borrador de quien eligió; los demás ven «Resuelto por…». ──
   quien: la sesión del Hub ({email}), un administrador ({nombre}) o un texto. opcion: 'A' | 'B' | 'C' | 'otra'. */
function decQuien_(ses, nombre) {
  if (ses && ses.nombre && !ses.email) return String(ses.nombre).slice(0, 80);
  var em = String((ses && (ses.email || ses.correo)) || '').trim().toLowerCase();
  if (em) { try { var a = adminPorEmail_(em); if (a && a.nombre) return String(a.nombre).slice(0, 80); } catch (e) {} }
  return String(nombre || 'Equipo').slice(0, 80);
}
function decisionElegir_(ses, id, opcion, nombre) {
  opcion = String(opcion || '').trim(); if (opcion !== 'otra') opcion = opcion.toUpperCase();
  if (DEC_LETRAS_.indexOf(opcion) < 0 && opcion !== 'otra') return { ok: false, error: 'opción' };
  var quien = decQuien_(ses, nombre);
  var soltar = decCandado_(); if (!soltar) return { ok: false, error: 'ocupado' };
  try {
    var d = decFilas_(), f = d.filas.filter(function (x) { return x.id === String(id || ''); })[0];
    if (!f) return { ok: false, error: 'Ya no encuentro ese caso.' };
    /* Una sola decisión: si otra persona ya eligió o ya se envió, no se puede elegir de nuevo. Quien eligió sí puede cambiar. */
    if (f.estado === 'enviada' || f.sale_estado === 'enviando' || (f.estado === 'elegida' && f.quien !== quien)) return { ok: false, resuelta: true, error: decResueltoTxt_(f), decision: decPublica_(f) };
    var op = decOpciones_(f).filter(function (o) { return o.letra === opcion; })[0];
    if (opcion !== 'otra' && !op) return { ok: false, error: 'Las opciones todavía se están preparando.' };
    var cambios = { estado: 'elegida', quien: quien, opcion: opcion, cuando: new Date().toISOString() };
    if (f.sale_estado === 'programado') { cambios.sale_estado = ''; cambios.sale_ts = ''; }   // elegir otra cosa detiene la salida anterior; WhatsApp la vuelve a programar
    decGuardar_(d.sh, f, cambios);
    return { ok: true, decision: decPublica_(f), mensaje: op ? op.mensaje : '', accion: op ? op.accion : 'ninguna' };
  } finally { soltar(); }
}

/* ── Enviada: el mensaje ya salió al huésped. Si la opción trae acción, aquí se hace: la tarea con la herramienta de
   tareas (opEjecutar_ → Epi) y la devolución solo se anota en Pendientes del administrador (no mueve dinero). ── */
function decisionEnviada_(id, quien) {
  var soltar = decCandado_() || function () {};
  var f = null, sh = null;
  try {
    var d = decFilas_(); sh = d.sh; f = d.filas.filter(function (x) { return x.id === String(id || ''); })[0];
    if (!f || f.estado === 'enviada') return { ok: !!f, ya: true };
    var cambios = { estado: 'enviada', enviado_por: String(quien || f.quien || 'Equipo').slice(0, 80), enviado_ts: new Date().toISOString() };
    if (f.estado === 'abierta') { cambios.quien = cambios.enviado_por; cambios.opcion = 'otra'; cambios.cuando = cambios.enviado_ts; }   // respondió a mano sin elegir
    decGuardar_(sh, f, cambios);
  } finally { soltar(); }
  var hecho = '';
  try { hecho = decisionAccion_(f); } catch (e) { console.error('decisionAccion_: ' + e); }
  return { ok: true, decision: decPublica_(f), accion: hecho };
}
function decisionAccion_(f) {
  var op = decOpciones_(f).filter(function (o) { return o.letra === f.opcion; })[0]; if (!op || op.accion === 'ninguna') return '';
  var c = decCtx_(f), quien = f.enviado_por || f.quien || 'Equipo';
  var adm = adminsOp_().filter(function (a) { return a.nombre === quien; })[0] || adminsOp_().filter(function (a) { return a.principal; })[0] || { email: '', nombre: quien, tels: [] };
  if (op.accion === 'tarea') {
    var cfg = epiCfg_(), props = cfg.props.map(propNombre_).filter(Boolean);
    var out = opEjecutar_(adm, [{ tipo: 'tarea', texto: op.titulo + ' · ' + (c.huesped || 'huésped') + (op.detalle ? ' · ' + op.detalle : ''), prop: c.propiedad, nota: 'Decisión del equipo (' + quien + ' · opción ' + f.opcion + '). Mensaje al huésped: ' + String(op.mensaje).slice(0, 300) }], cfg, props);
    return out[0] && !out[0].error ? out[0].resumen : 'No se pudo crear la tarea' + (out[0] && out[0].error ? ': ' + out[0].error : '');
  }
  if (op.accion === 'devolucion') {
    var ppal = adminsOp_().filter(function (a) { return a.principal; })[0]; if (!ppal) return '';
    var res = 'Devolución por revisar · ' + (c.huesped || 'huésped') + (c.propiedad ? ' (' + c.propiedad + ')' : '') + ': ' + op.titulo + (op.detalle ? ' · ' + op.detalle : '') + '. ' + quien + ' eligió la opción ' + f.opcion + '.';
    pendAvisar_(ppal, res + '\n\nMensaje enviado al huésped:\n' + op.mensaje + '\n\nConversación: ' + decEnlace_(f.resId), { origen: 'decision',
      clasif: { tipo: 'atencion', area: 'finanzas', proyecto: 'Spacio AM', titulo: 'Devolución por revisar', resumen: res.slice(0, 280), aviso: 'Hay una devolución por revisar de ' + (c.huesped || 'un huésped') + '.', importancia: 3, tarjeta: null, acciones: [] } });
    return 'Devolución anotada en el Centro de mando';
  }
  return '';
}
/* El equipo le escribió al huésped (Hub, WhatsApp del Hub o «Enviar» de WhatsApp): la decisión de esa conversación se cierra. */
function decisionAlResponder_(resId, quien) {
  resId = String(resId || ''); if (!resId || /^op:/.test(resId)) return;
  var f = decFilas_().filas.filter(function (x) { return x.resId === resId && decViva_(x); }).pop();
  if (f) decisionEnviada_(f.id, quien);
}
/* Marcar la conversación como resuelta también la cierra (sin opción). */
function decisionCerrar_(resId, quien) {
  resId = String(resId || ''); if (!resId) return;
  var d = decFilas_(), f = d.filas.filter(function (x) { return x.resId === resId && decViva_(x); }).pop(); if (!f) return;
  decGuardar_(d.sh, f, { estado: 'enviada', quien: f.quien || String(quien || 'Equipo').slice(0, 80), opcion: f.opcion || '—', cuando: f.cuando || new Date().toISOString(), enviado_por: String(quien || 'Equipo').slice(0, 80), enviado_ts: new Date().toISOString() });
}

/* ── Hub: acción «decision» (op: leer | elegir | enviada). ── */
function decisionApi_(ses, b) {
  b = b || {};
  var op = String(b.op || 'leer');
  /* Lo privado (privado.js): la decisión de una conversación privada solo la ve y la elige el principal (o con quien la compartió). */
  var resIdP = op === 'leer' ? b.resId : ((decFila_(b.id).f || {}).resId || '');
  if (resIdP && !privadoPuedeVer_(ses, resIdP)) return op === 'leer' ? { ok: true, decision: null } : { ok: false, error: 'privado' };
  if (op === 'leer') return { ok: true, decision: decisionLeer_(b.resId) };
  if (op === 'elegir') return decisionElegir_(ses, b.id, b.opcion, b.quien);
  if (op === 'enviada') return decisionEnviada_(b.id, decQuien_(ses, b.quien));
  return { ok: false, error: 'op' };
}

/* ── Chat con Alma (op:) y chat de la app: Alma avisa del caso con su superficie dec:<id> (columna «ui» del chat; la pinta
   SAUi.pintar). El texto es el de respaldo (voz, historial, apps viejas): sin [[opciones]] ni enlace que haya que releer.
   Elegir ahí vuelve como action decision.elegir { id, letra } (decisionDesdeAccion_) y deja el borrador en su conversación. ── */
function decTextoChat_(f) {
  var c = decCtx_(f), mot = decMotivoLegible_(f, c);
  return 'Un caso espera tu decisión: ' + (c.huesped || 'huésped') + (c.propiedad ? ' · ' + c.propiedad : '') + '.' + (mot ? '\n' + mot : '');
}
/* El motivo en palabras: a veces es una clave interna («urgente_sin_solucion»); entonces, lo que pasó (el texto del caso)
   o nada. Nunca la clave en el chat ni en La lista (Juan, 18-dic-2026: el chat es 100 % conversacional). */
function decMotivoLegible_(f, c) {
  var m = String((f && f.motivo) || '').trim();
  if (!/^[a-z0-9_]+$/.test(m)) return m;
  return String(((c || decCtx_(f)) || {}).texto || '').replace(/\s+/g, ' ').trim().slice(0, 160);
}
function decisionAvisarChat_(f) {
  var turno = []; try { turno = deTurno_().map(function (p) { return String(p.email || '').toLowerCase(); }).filter(Boolean); } catch (e) {}
  /* Lo privado (privado.js): de una conversación privada, solo al principal (y a quien él la compartió). */
  var para = adminsOp_().filter(function (a) { return (a.principal || turno.indexOf(a.email) >= 0) && privadoPuedeVer_(a, f.resId); });
  var txt = decTextoChat_(f), sup = uiDecision_(f);
  para.forEach(function (a) { try { opGuardar_(a, 'alma', 'hub', txt, null, null, null, sup); } catch (e) { console.error('decision chat: ' + e); } });
}
/* Lo que la persona tocó en la tarjeta del chat («B · Devolver la noche», «Otra respuesta») → la decisión de ese aviso.
   Devuelve la respuesta de Alma (ya guardada) o null si el mensaje no era una opción. */
function decisionDesdeChat_(adm, texto) {
  var t = String(texto || '').replace(/\s+/g, ' ').trim(), m = t.match(/^([ABC])\s*·\s*(.+)$/), otra = /^otra respuesta\b/i.test(t);
  if (!m && !otra) return null;
  var avisos = opFilas_(adm.email, 80).filter(function (x) { return x.de === 'alma' && /\[\[opciones\]\]/.test(x.texto) && /\?conv=/.test(x.texto); }).reverse();
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); };
  var aviso = avisos.filter(function (x) { return otra ? /\notra respuesta/i.test(x.texto) : norm(x.texto).indexOf(norm(m[1] + ' · ' + m[2])) >= 0; })[0];
  if (!aviso) return null;
  var resId = decodeURIComponent((aviso.texto.match(/\?conv=([^\s&]+)/) || [])[1] || ''), dec = decisionLeer_(resId);
  var yo = opGuardar_(adm, 'yo', 'hub', t);
  var resp = !dec || dec.estado === 'enviada' ? DEC_RESUELTO_   // una tarjeta vieja: el caso ya se cerró por otro lado
    : otra ? 'Escríbela en su conversación y la reviso contigo antes de enviarla:\n' + decEnlace_(resId) : decElegirResp_(adm, dec.id, m[1], resId);
  var alma = opGuardar_(adm, 'alma', 'hub', resp);
  return { ok: true, yo: yo, alma: alma };
}
/* Elegir A, B o C desde el chat: la línea que contesta Alma. */
function decElegirResp_(adm, id, letra, resId) {
  var r = decisionElegir_({ nombre: adm.nombre }, id, letra);
  return r.ok ? 'Listo: opción ' + letra + '. Te dejé el borrador en su conversación para que lo revises y lo envíes:\n' + decEnlace_(resId)
    : r.resuelta ? (r.decision && r.decision.estado === 'enviada' ? decResueltoTxt_(r.decision) + '.' : r.error + '. Ya no hace falta elegir.') : 'No pude elegirla: ' + (r.error || 'intenta de nuevo') + '.';
}
/* La action de la tarjeta dec:<id> (uiAccion_, ui.js): sin comparar textos ni sacar el enlace del mensaje. decision.elegir
   { id, letra } elige; decision.otra { id, texto } deja lo escrito (pulido) como borrador en su conversación, igual que
   «Otra respuesta» del Hub: nada sale solo. Un caso cerrado contesta «Resuelto por …». */
function decisionDesdeAccion_(adm, a, canal) {
  canal = canal === 'app' || canal === 'calle' ? canal : 'hub';
  var x = decFila_(a.context.id), f = x.f, l = f ? uiLeer_(uiDecision_(f)) : null;
  var mal = uiRevisarCampos_(l, a); if (mal) return { ok: false, error: mal };
  var yo = opGuardar_(adm, 'yo', canal, a.userMessage), resp;
  if (!f || !decViva_(f)) resp = f ? decResueltoTxt_(f) + '.' : DEC_RESUELTO_;
  else if (a.name === 'decision.elegir') resp = decElegirResp_(adm, f.id, String(a.context.letra || ''), f.resId);
  else {
    var e0 = decisionElegir_({ nombre: adm.nombre }, f.id, 'otra'), texto = String(a.context.texto || a.userMessage).slice(0, 1500);
    if (!e0.ok) resp = e0.resuelta && e0.decision ? decResueltoTxt_(e0.decision) + '.' : 'No pude tomarla: ' + (e0.error || 'intenta de nuevo') + '.';
    else {
      var pul = null; try { pul = hubRedactar_(f.resId, texto, []); } catch (e) { console.error('decision otra: ' + e); }
      var d2 = decFila_(f.id); if (d2.f) decGuardar_(d2.sh, d2.f, { borrador: String(pul && pul.ok ? pul.texto : texto).slice(0, 3000) });
      resp = 'Listo: dejé tu respuesta, pulida, como borrador en su conversación para que la revises y la envíes:\n' + decEnlace_(f.resId);
    }
  }
  var alma = opGuardar_(adm, 'alma', canal, resp);
  return { ok: true, yo: yo, alma: alma };
}

/* ── WhatsApp al responsable: 3 botones de respuesta rápida (dentro de las 24 h) o, fuera, texto con el enlace al Hub. ── */
/* resId: la conversación del caso. Si es privada (privado.js), el WhatsApp sale solo al número del principal. */
function decResponsables_(resId) {
  var out = [], add = function (tel, nombre) { var n = normTel_(tel); if (n && privadoWa_(resId, n) && !out.some(function (x) { return fin8_(x.wa) === fin8_(n); })) out.push({ wa: n, nombre: nombre || '' }); };
  try { deTurno_().forEach(function (p) { add(p.telefono, p.nombre); }); } catch (e) {}
  if (!out.length) add(CFG.WHATSAPP_NOCTURNO, '');
  if (!out.length && resId && privadoEs_(resId)) { try { var jp = (adminsOp_().filter(function (a) { return a.principal; })[0] || {}).tels || []; if (jp[0]) add(jp[0], ''); } catch (e) {} }   // nadie de turno: al principal
  return out;
}
function decNombreWa_(wa) {
  try { var a = adminPorTel_(wa); if (a) return a.nombre; } catch (e) {}
  try { var p = escalamiento_().filter(function (x) { return fin8_(x.telefono) === fin8_(wa); })[0]; if (p && p.nombre) return p.nombre; } catch (e) {}
  return '+' + String(wa).replace(/\D/g, '');
}
/* Mensaje interactivo de Meta con hasta 3 botones (título ≤ 20 letras). Devuelve { ok, id }. */
function waBotones_(wa, cuerpo, botones) {
  cuerpo = acortarEnTexto_(String(cuerpo), 'whatsapp');   // «Editar en el Hub» y los demás enlaces salen cortos (enlaces.js)
  var W = waCfg_(); if (!W.token || !W.phoneId) return { ok: false, error: 'falta WA_TOKEN o WA_PHONE_ID' };
  var payload = { messaging_product: 'whatsapp', to: wa, type: 'interactive', interactive: { type: 'button', body: { text: String(cuerpo).slice(0, 1024) },
    action: { buttons: botones.slice(0, 3).map(function (b) { return { type: 'reply', reply: { id: String(b.id).slice(0, 256), title: String(b.titulo).slice(0, 20) } }; }) } } };
  var r = uf_('https://graph.facebook.com/v21.0/' + W.phoneId + '/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + W.token }, payload: JSON.stringify(payload) });
  var j = {}; try { j = JSON.parse(r.getContentText()) || {}; } catch (e) {}
  if (r.getResponseCode() >= 300) { console.error('waBotones_ ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300)); return { ok: false, error: (j.error && j.error.message) || 'HTTP ' + r.getResponseCode() }; }
  var id = s_(j.messages && j.messages[0] && j.messages[0].id);
  try { hojaWA_().appendRow(celdaSegura_([new Date().toISOString(), wa, '', 'out', String(cuerpo).slice(0, 4000), id, 'dec:' + String(botones[0].id).split(':')[1], 'interactive', 'decision', ''])); } catch (e) {}
  return { ok: true, id: id };
}
/* Qué decisión espera respuesta de cada responsable (para tomar su texto como «otra respuesta»). */
function decWaMapa_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('DEC_WA') || '{}') || {}; } catch (e) { return {}; } }
function decWaMarcar_(wa, id, msgId) {
  var m = decWaMapa_(), lim = Date.now() - 24 * 3600000, k = fin8_(wa), prev = m[k];
  Object.keys(m).forEach(function (x) { if (!(m[x].ts > lim)) delete m[x]; });
  /* msgs: el aviso del caso y sus borradores. Citar cualquiera de ellos es responder al caso. */
  var msgs = prev && prev.id === id ? (prev.msgs || [prev.msg]).filter(Boolean) : [];
  if (msgId && msgs.indexOf(msgId) < 0) msgs.push(msgId);
  if (id) m[k] = { id: id, msg: msgId || '', msgs: msgs.slice(-8), ts: Date.now() }; else delete m[k];
  PropertiesService.getScriptProperties().setProperty('DEC_WA', JSON.stringify(m));
}
/* Encabezado del aviso: un caso escalado a quien está de turno dice que Alma necesita al equipo (#446 T6). */
function decTituloWa_(f) {
  var c = decCtx_(f);
  return (c.esc ? 'Alma necesita al equipo · ' : 'Un caso espera tu decisión · ') + (c.huesped || 'huésped') + (c.propiedad ? ' · ' + c.propiedad : '');
}
function decTextoWa_(f) {
  var c = decCtx_(f), ops = decOpciones_(f);
  return decTituloWa_(f) + '\n' + (f.motivo ? f.motivo + '\n' : '') +
    (c.texto ? '\nEl huésped dijo: «' + String(c.texto).slice(0, 300) + '»\n' : '') + '\n' +
    ops.map(function (o) { return o.letra + ') ' + o.titulo + (o.detalle ? ' — ' + o.detalle : ''); }).join('\n') +
    '\n\nToca una opción y sale en 1 minuto; te dejo «Deshacer». Para otra respuesta, responde a este mensaje.';
}
function decisionAvisarWa_(f) {
  var ops = decOpciones_(f); if (ops.length !== 3) return;
  decResponsables_(f.resId).forEach(function (p) {
    if (typeof waPrincipalEs_ === 'function' && waPrincipalEs_(p.wa)) return;   // al principal, el caso lo espera en el Centro de mando, no por WhatsApp · Decisión 025 (docs/decisiones/025-whatsapp-solo-conversacion.md)
    var abierta = false; try { abierta = waVentana_(p.wa); } catch (e) {}
    if (abierta) {
      /* La misma superficie dec:<id> del chat y del Hub, por el adaptador de WhatsApp (ui.js): 3 opciones = 3 botones con
         id dec:<id>:<letra>; «Otra respuesta» allá es responder citando este aviso. */
      var r = uiEnviarWa_(p.wa, uiAWhatsApp_(uiDecision_(f), { cuerpo: decTextoWa_(f), sin: ['decision.otra'] }));
      if (r.ok) { decWaMarcar_(p.wa, f.id, r.id); return; }
    }
    /* Fuera de las 24 h (o si Meta rechazó los botones): solo texto con el enlace al Hub. waEnviar_ manda la plantilla
       aprobada si pasaron las 24 h y el texto sale en cuanto responde (waRetomar_). Un escalado lleva su detalle completo. */
    var c = decCtx_(f);
    waEnviar_(p.wa, (c.esc && c.esc.texto ? c.esc.asunto + '\n\n' + c.esc.texto : decTituloWa_(f) + (f.motivo ? '\n' + f.motivo : '')) + '\n\nAlma te dejó 3 opciones en su conversación:\n' + decEnlace_(f.resId));
  });
  decEscMarcar_(f);
}
/* Escalado sin opciones (la IA falló): el WhatsApp de siempre a quien está de turno, una sola vez. Sus opciones, si salen
   en el siguiente intento, llegan después como cualquier caso. */
function decEscalarTexto_(sh, f) {
  var c = decCtx_(f); if (!c.esc || c.esc_av) return false;
  decResponsables_(f.resId).forEach(function (p) { waEnviar_(p.wa, c.esc.asunto + '\n\n' + c.esc.texto + '\n\nConversación: ' + decEnlace_(f.resId)); });
  decEscMarcar_(f, sh);
  return true;
}
function decEscMarcar_(f, sh) {
  var c = decCtx_(f); if (!c.esc || c.esc_av) return;
  c.esc_av = new Date().toISOString();
  decGuardar_(sh || hojaDec_(), f, { contexto: JSON.stringify(c) });
}
/* ── Envío con deshacer (WhatsApp): lo elegido sale solo en DEC_SALE_MS_ si no tocan «Deshacer». ──
   Alma muestra enseguida el texto que va a salir con «Deshacer» y «Editar en el Hub»; al minuto lo manda con
   hubResponder_ (igual que «Enviar»: cierra la decisión y hace su acción) y confirma «Enviado a <huésped>». */
function decTexto_(f) {
  if (f.opcion === 'otra') return String(f.borrador || '');
  var op = decOpciones_(f).filter(function (o) { return o.letra === f.opcion; })[0];
  return op ? String(op.mensaje || '') : '';
}
function decFila_(id) { var d = decFilas_(); return { sh: d.sh, filas: d.filas, f: d.filas.filter(function (x) { return x.id === String(id || ''); })[0] }; }
/* Cuándo vence la próxima salida (propiedad DEC_SALE): procesarCola no lee la hoja si no hay nada. */
function decSaleProximo_(filas) {
  var prox = 0;
  (filas || []).forEach(function (f) { if (f.sale_estado === 'programado' && f.estado === 'elegida') { var t = Date.parse(f.sale_ts); if (t && (!prox || t < prox)) prox = t; } });
  var P = PropertiesService.getScriptProperties();
  if (prox) P.setProperty('DEC_SALE', String(prox)); else P.deleteProperty('DEC_SALE');
  return prox;
}
/* Un disparador corto para que salga al minuto (procesarCola, cada minuto, es el respaldo). */
function decSaleAgendar_(ms) {
  try {
    ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'decisionSalirPronto'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('decisionSalirPronto').timeBased().after(Math.max(1000, Math.round(ms))).create();
  } catch (e) { console.error('decSaleAgendar_: ' + e); }
}
/* Programa la salida de lo elegido (opción o respuesta propia). Devuelve { ok, ts } o { ok: false, error }. */
function decSalidaProgramar_(id, wa) {
  var soltar = decCandado_(); if (!soltar) return { ok: false, error: 'ocupado' };
  var ts;
  try {
    var d = decFila_(id), f = d.f;
    if (!f || f.estado !== 'elegida' || f.sale_estado === 'enviando') return { ok: false, error: f ? decResueltoTxt_(f) : 'Ya no encuentro ese caso.' };
    if (!decTexto_(f)) return { ok: false, error: 'No tengo el texto' };
    ts = new Date(Date.now() + DEC_SALE_MS_).toISOString();
    decGuardar_(d.sh, f, { sale_ts: ts, sale_wa: String(wa || ''), sale_estado: 'programado' });
    decSaleProximo_(d.filas);
  } finally { soltar(); }
  decSaleAgendar_(DEC_SALE_MS_ + 2000);
  return { ok: true, ts: ts };
}
/* Lo que Alma le muestra al responsable: el texto que va a salir, con «Deshacer» y «Editar en el Hub». */
function decMostrarSalida_(wa, f, texto) {
  var c = decCtx_(f);
  var cuerpo = 'Sale en 1 minuto para ' + (c.huesped || 'el huésped') + ' (' + (f.opcion === 'otra' ? 'tu respuesta, pulida' : 'opción ' + f.opcion) + '):\n\n' + texto +
    '\n\nSi no quieres que salga, toca «Deshacer».';
  var p = decSalidaProgramar_(f.id, wa);
  if (!p.ok) { waEnviar_(wa, 'No lo pude dejar listo para salir (' + p.error + '). Ábrelo en el Hub:\n' + decEnlace_(f.resId), { yaVentana: true }); return; }
  var r = waBotones_(wa, cuerpo, [{ id: 'dec:' + f.id + ':deshacer', titulo: 'Deshacer' }, { id: 'dec:' + f.id + ':hub', titulo: 'Editar en el Hub' }]);
  if (r.ok) { decWaMarcar_(wa, f.id, r.id); return; }
  /* Sin el botón no hay cómo deshacer: no sale solo, queda en el Hub. */
  decSalidaParar_(f.id, 'al_hub');
  waEnviar_(wa, 'Borrador para ' + (c.huesped || 'el huésped') + ':\n\n' + texto + '\n\nNo lo mandé: revísalo y envíalo desde el Hub:\n' + decEnlace_(f.resId), { yaVentana: true });
}
/* «Deshacer» o «Editar en el Hub»: detiene la salida. Devuelve 'parado' o 'salio' (ya había salido o está saliendo). */
function decSalidaParar_(id, motivo) {
  var soltar = decCandado_(); if (!soltar) return 'ocupado';
  try {
    var d = decFila_(id), f = d.f; if (!f) return 'parado';
    if (f.estado === 'enviada' || f.sale_estado === 'enviando' || f.sale_estado === 'enviado') return 'salio';
    if (f.sale_estado === 'programado') { decGuardar_(d.sh, f, { sale_estado: motivo || 'deshecho', sale_ts: '' }); decSaleProximo_(d.filas); }
    return 'parado';
  } finally { soltar(); }
}
/* Con el candado: la marca «enviando» antes de mandar. Solo una ejecución la consigue: nunca sale dos veces.
   vence = true (la salida sola): solo si está programada y ya pasó su minuto. vence = false («Enviar» de antes): si está elegida. */
function decSalidaTomar_(id, vence) {
  var soltar = decCandado_(); if (!soltar) return null;
  try {
    var d = decFila_(id), f = d.f;
    if (!f || f.estado !== 'elegida' || f.sale_estado === 'enviando' || f.sale_estado === 'enviado') return null;
    if (vence && !(f.sale_estado === 'programado' && Date.parse(f.sale_ts) <= Date.now())) return null;
    decGuardar_(d.sh, f, { sale_estado: 'enviando' });
    decSaleProximo_(d.filas);
    return f;
  } finally { soltar(); }
}
/* Manda lo tomado con decSalidaTomar_ y deja el resultado en la hoja. Devuelve la respuesta de hubResponder_. */
function decSalidaMandar_(f, quien) {
  var r = null, msg = decTexto_(f), no = msg && ofertaNoSale_(f.resId, msg);
  try { r = no ? { ok: false, error: no } : msg ? hubResponder_(f.resId, msg, quien || f.quien || 'Equipo', '', null) : { ok: false, error: 'sin texto' }; }   // cierra la decisión (decisionAlResponder_) y hace la acción
  catch (e) { r = { ok: false, error: String(e && e.message || e) }; }
  var soltar = decCandado_() || function () {};
  try { var d = decFila_(f.id); if (d.f) decGuardar_(d.sh, d.f, { sale_estado: r && r.ok ? 'enviado' : 'error' }); } finally { soltar(); }
  return r;
}
/* procesarCola (cada minuto) y el disparador corto: manda lo que ya cumplió su minuto. */
function decisionesSalir_() {
  var prox = Number(PropertiesService.getScriptProperties().getProperty('DEC_SALE') || 0);
  if (!prox || prox > Date.now()) return 0;
  var vencidas = decFilas_().filas.filter(function (f) { return f.estado === 'elegida' && f.sale_estado === 'programado' && Date.parse(f.sale_ts) <= Date.now(); });
  var n = 0;
  vencidas.forEach(function (v) {
    var f = decSalidaTomar_(v.id, true); if (!f) return;
    var r = decSalidaMandar_(f, f.quien), c = decCtx_(f), wa = f.sale_wa;
    n++;
    if (!wa) return;
    try { decWaMarcar_(wa, null); } catch (e) {}
    try {
      waEnviar_(wa, r && r.ok ? 'Enviado a ' + (c.huesped || 'el huésped') + '.' : 'No salió: ' + ((r && r.error) || 'error') + '. Ábrelo en el Hub:\n' + decEnlace_(f.resId), { yaVentana: true });
    } catch (e) { console.error('decisionesSalir_ aviso: ' + e); }
  });
  var otra = decSaleProximo_(decFilas_().filas);
  if (otra) decSaleAgendar_(otra - Date.now() + 2000);
  return n;
}
function decisionSalirPronto() {
  cupoCanal_('Huéspedes');   // es una respuesta a un huésped: nunca se pausa por cupo
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'decisionSalirPronto'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  if (typeof trasladoApagado_ === 'function' && trasladoApagado_()) return;   // Hub apagado tras el corte: no atiende la cola aunque un webhook lo despierte (trasladocorte.js)
  decisionesSalir_();
}

/* ── Texto libre del responsable: ¿es la respuesta al caso? (3-nov, Alejandra y Diana) ──
   Antes, cualquier texto en los 20 min siguientes al aviso se tomaba como «tu respuesta» para el huésped: el pedido de
   Juan de escribirle a una socia salió como mensaje para Alejandra. Ahora el texto es la respuesta al caso solo si:
   1. cita (responde a) el aviso del caso o uno de sus borradores, o
   2. sin citar, el modelo clasificador dice que va claramente dirigido al huésped sobre ese tema.
   Una orden («escríbele a…», «manda…»), un número de teléfono, un caso marcado «no contestar con texto libre» o la
   duda: no es respuesta al caso; sigue a Alma (el agente), que recibe el caso pendiente como contexto (decNotaAgente_). */
/* El id de la decisión de un mensaje citado: el aviso o un borrador (la marca, o la hoja de WhatsApp, columna dec:<id>). */
function decCitada_(msgId, marca) {
  msgId = String(msgId || ''); if (!msgId) return '';
  if (marca && (marca.msgs || [marca.msg]).indexOf(msgId) >= 0) return marca.id;
  try {
    var sh = hojaWA_(), n = sh.getLastRow(); if (n < 2) return '';
    var desde = Math.max(2, n - 399), v = sh.getRange(desde, 1, n - desde + 1, 7).getValues();
    for (var i = v.length - 1; i >= 0; i--) if (String(v[i][5]) === msgId) { var mm = String(v[i][6] || '').match(/^dec:([\w-]+)$/); return mm ? mm[1] : ''; }
  } catch (e) { console.error('decCitada_: ' + e); }
  return '';
}
/* Una orden para Alma o un texto que habla de otra persona (un número de teléfono): nunca es para el huésped del caso. */
function decEsOrden_(texto) {
  var t = String(texto || '').replace(/\s+/g, ' ').trim();
  if (DEC_ORDEN_RE_.test(t)) return true;
  if (/\+\s?\d[\d\s().\-]{6,}\d|\b\d{4}[\s\-]?\d{4}\b/.test(t)) return true;   // trae un número: es de otra persona
  return false;
}
/* Sin citar: el modelo clasificador (barato) decide. Solo «sí» claro cuenta; la duda o un error es «no». */
function decEsParaCaso_(f, texto) {
  var c = decCtx_(f);
  var sys = 'Eres el filtro de Alma (Spacio AM). Un caso de un huésped espera la decisión del equipo y un administrador acaba de escribirle a Alma por WhatsApp SIN citar el aviso del caso. ' +
    'Decide si ese texto es, claramente, lo que hay que contestarle a ESE huésped sobre ESE tema (una respuesta para él). ' +
    'Es NO si: es una orden o pedido para Alma (escribir, mandar, recordar, llamar, preguntar a alguien), habla de otra persona, otro número, otro apartamento u otro tema, ' +
    'corrige a Alma, es una pregunta para Alma, o no estás seguro. Responde SOLO JSON: {"caso": true} o {"caso": false}.';
  var usr = 'HUÉSPED DEL CASO: ' + (c.huesped || 'huésped') + '\nPROPIEDAD: ' + (c.propiedad || '-') + '\nQUÉ ESPERA: ' + (f.motivo || '-') +
    '\nLO QUE DIJO EL HUÉSPED: ' + String(c.texto || '-').slice(0, 400) + '\n\nTEXTO DEL ADMINISTRADOR:\n' + String(texto).slice(0, 1200);
  try {
    USO_REF_ = s_(f.resId);
    var raw = String(claude_(CFG.MODELO_CLASIFICADOR, 30, sys, usr, 0, undefined, undefined, 'clasificar') || '');
    return /"caso"\s*:\s*true/.test(raw);
  } catch (e) { console.error('decEsParaCaso_: ' + e); return false; }
}
/* Para Alma (el agente): el caso que sigue esperando, como contexto. '' si no hay. */
function decNotaAgente_(wa) {
  try {
    var marca = decWaMapa_()[fin8_(wa)]; if (!marca) return '';
    var f = decFilas_().filas.filter(function (x) { return x.id === marca.id; })[0]; if (!f || !decViva_(f)) return '';
    var c = decCtx_(f);
    return '(Contexto: sigue esperando su decisión el caso de ' + (c.huesped || 'un huésped') + (c.propiedad ? ' · ' + c.propiedad : '') + (f.motivo ? ': ' + f.motivo : '') +
      '. Este mensaje NO se tomó como respuesta a ese caso. Atiende el mensaje tal como es. Solo si parece ser para ese huésped, pregúntale en una línea si quiere mandárselo: para eso responde (cita) el aviso del caso o toca una opción.)';
  } catch (e) { return ''; }
}
/* El texto de un administrador vuelve a entrar como un pedido normal para Alma (su chat operativo por WhatsApp). */
function decAlAgente_(wa, texto, msgId) {
  var adm = null;
  try { adm = opActivo_() ? (adminPorTel_(wa) || (fin8_(CFG.WHATSAPP_JUAN) === fin8_(wa) ? (adminsOp_().filter(function (a) { return a.principal; })[0] || null) : null)) : null; } catch (e) {}
  if (!adm) return false;
  hojaWA_().appendRow(celdaSegura_([new Date().toISOString(), wa, adm.nombre || '', 'in', celdaTexto_(String(texto).slice(0, 4000)), String(msgId || '') + ':otra_vez', 'op:' + adm.email, 'text', 'operativo_pend', '']));
  PropertiesService.getScriptProperties().setProperty('OP_WA_PEND', '1');
  try { opWaProgramar_(); } catch (e) { console.error('decAlAgente_: ' + e); }
  return true;
}
/* «no era para Alejandra»: detiene lo que iba a salir, el caso vuelve a esperar (sin texto libre hasta que citen el aviso
   o toquen una opción) y el texto desviado vuelve a Alma como un pedido normal. */
function decCorregir_(wa, f) {
  var c = decCtx_(f), libre = null, salio = false;
  var soltar = decCandado_(); if (!soltar) { waEnviar_(wa, 'No pude detenerlo, intenta otra vez.', { yaVentana: true }); return; }
  try {
    var d = decFila_(f.id), g = d.f || f;
    try { libre = JSON.parse(g.texto_libre || 'null'); } catch (e) {}
    salio = g.opcion === 'otra' && (g.sale_estado === 'enviado' || g.sale_estado === 'enviando');
    var cambios = { sin_texto: new Date().toISOString(), texto_libre: '' };
    if (g.sale_estado === 'programado') { cambios.sale_estado = 'deshecho'; cambios.sale_ts = ''; }   // lo que iba a salir, no sale
    if (g.estado === 'elegida' && g.opcion === 'otra' && !salio) Object.assign(cambios, { estado: 'abierta', quien: '', opcion: '', cuando: '', borrador: '' });   // el caso vuelve a esperar
    if (d.f) { decGuardar_(d.sh, d.f, cambios); decSaleProximo_(d.filas); }
  } finally { soltar(); }
  var linea = 'Entendido, no era para ' + (c.huesped || 'el huésped') + '.';
  if (salio) linea += ' Ese mensaje ya le había salido; revísalo en su conversación:\n' + decEnlace_(f.resId);
  waEnviar_(wa, linea, { yaVentana: true });
  if (libre && libre.texto) decAlAgente_(wa, libre.texto, libre.msg);
}

/* Webhook: ¿este mensaje del responsable es parte de una decisión? (botón o texto como «otra respuesta»). true = atendido. */
function decisionWaEntrante_(m, wa, ts) {
  var ir = m.type === 'interactive' && m.interactive ? m.interactive.button_reply || m.interactive.list_reply : null;   // botón o fila de lista (ui.js)
  var boton = ir ? s_(ir.id) : '';
  var mb = boton.match(/^dec:([\w-]+):(A|B|C|enviar|hub|deshacer)$/);
  var marca = decWaMapa_()[fin8_(wa)], texto = m.type === 'text' ? s_(m.text && m.text.body).trim() : '';
  if (!mb && !texto) return false;
  var citada = !mb && m.context && m.context.id ? decCitada_(m.context.id, marca) : '';
  if (!mb && !citada && !marca) return false;
  /* Citó un relevo de contacto (relevo.js): es para esa persona, nunca para un caso de un huésped. */
  if (!mb && !citada && m.context && m.context.id) { try { if (relevoCitado_(m.context.id)) return false; } catch (e) {} }
  var id = mb ? mb[1] : citada || marca.id, f = decFilas_().filas.filter(function (x) { return x.id === id; })[0];
  /* Un botón de un caso que ya se cerró (o tan viejo que ya no está en la hoja) no hace nada: una línea y listo (#446 T5B).
     En WhatsApp no se puede borrar el mensaje ya enviado; así sus botones dejan de estorbar. «Deshacer» de algo que ya
     salió sigue diciendo «Ya había salido.». */
  if (mb && (!f || !decViva_(f))) {
    var salio = f && mb[2] === 'deshacer' && (f.sale_estado === 'enviado' || f.sale_estado === 'enviando');
    if (f && marca && marca.id === f.id) { try { decWaMarcar_(wa, null); } catch (e) {} }
    waEnviar_(wa, salio ? 'Ya había salido.' : f && f.quien ? decResueltoTxt_(f) + '.' : DEC_RESUELTO_, { yaVentana: true });   // P3 A: «Resuelto por Ana · B.»
    return true;
  }
  if (!f) return false;
  var t1 = texto.replace(/\s+/g, ' ');
  /* «deshacer» escrito a mano mientras algo está por salir es «Deshacer», nunca una respuesta para el huésped. */
  var deshacerEscrito = !mb && DEC_DESHACER_RE_.test(t1);
  var corrige = !mb && !deshacerEscrito && DEC_CORRIGE_RE_.test(t1) && !!(f.texto_libre || f.sin_texto || f.sale_estado === 'programado');
  var esCaso = !!mb || deshacerEscrito || corrige || !!citada;
  if (!esCaso) {
    if (!decViva_(f)) { decWaMarcar_(wa, null); return false; }   // ya se resolvió: su texto sigue su camino normal
    if (f.sin_texto) return false;                                  // «no era para…»: hasta que citen el aviso o toquen una opción
    if (!(Date.now() - marca.ts < DEC_WA_MIN_ * 60000)) return false;
    if (decEsOrden_(texto)) return false;                           // una orden para Alma: al agente
    if (ppClasificar_(texto).personal) return false;                // su agenda, su familia: nunca es para el caso (pedidopersonal.js)
    if (!decEsParaCaso_(f, texto)) return false;                    // la duda: al agente, con el caso como contexto
  }
  if (!mb && !deshacerEscrito && !corrige && !decViva_(f)) { decWaMarcar_(wa, null); return false; }
  var quien = decNombreWa_(wa);
  try { hojaWA_().appendRow(celdaSegura_([ts || new Date().toISOString(), wa, quien, 'in', celdaTexto_((mb ? '[botón] ' + s_(ir.title) : String(texto)).slice(0, 4000)), s_(m.id), 'dec:' + id, s_(m.type), 'decision', ''])); } catch (e) { console.error('decisiones · guardar entrante: ' + e); }   // celdaTexto_: «-no» o «+502…» no se vuelven fórmula
  if (corrige) { decCorregir_(wa, f); return true; }
  var accion = mb ? mb[2] : deshacerEscrito ? 'deshacer' : 'otra';
  if (accion === 'deshacer') {
    var pd = decSalidaParar_(f.id, 'deshecho');
    waEnviar_(wa, pd === 'salio' ? 'Ya había salido.' : pd === 'ocupado' ? 'No pude detenerlo, intenta otra vez.' : 'Listo, no lo mandé.', { yaVentana: true });
    return true;
  }
  if (accion === 'hub') {
    var ph = decSalidaParar_(f.id, 'al_hub');
    waEnviar_(wa, (ph === 'salio' ? 'Ya había salido. ' : ph === 'parado' && f.sale_estado === 'programado' ? 'Lo detuve: no sale solo. ' : '') + 'Ábrelo aquí, el borrador te espera en el cuadro:\n' + decEnlace_(f.resId), { yaVentana: true });
    return true;
  }
  if (accion === 'enviar') {   // el botón de los borradores de antes del envío con deshacer
    if (f.estado === 'enviada' || (f.estado === 'elegida' && f.quien !== quien)) { waEnviar_(wa, decResueltoTxt_(f) + '. Ya no hace falta enviarlo.', { yaVentana: true }); return true; }
    if (!decTexto_(f)) { waEnviar_(wa, 'Primero elige una opción.', { yaVentana: true }); return true; }
    var ft = decSalidaTomar_(f.id, false);
    if (!ft) { waEnviar_(wa, 'Ya había salido.', { yaVentana: true }); return true; }
    var r = decSalidaMandar_(ft, quien);
    decWaMarcar_(wa, null);
    waEnviar_(wa, r && r.ok ? 'Enviado a ' + (decCtx_(f).huesped || 'el huésped') + '.' : 'No salió: ' + ((r && r.error) || 'error') + '. Ábrelo en el Hub:\n' + decEnlace_(f.resId), { yaVentana: true });
    return true;
  }
  if (accion === 'otra') {
    var e0 = decisionElegir_({ nombre: quien }, f.id, 'otra');
    if (!e0.ok) { waEnviar_(wa, (e0.error || 'No pude tomarla') + '.', { yaVentana: true }); return true; }
    var pul = null; try { pul = hubRedactar_(f.resId, texto, []); } catch (e) { console.error('decision otra: ' + e); }
    var final = pul && pul.ok ? pul.texto : texto;
    /* texto_libre: lo que escribió, para devolvérselo a Alma si después dice «no era para…». */
    var d2 = decFilas_(), f2 = d2.filas.filter(function (x) { return x.id === f.id; })[0];
    if (f2) { decGuardar_(d2.sh, f2, { borrador: String(final).slice(0, 3000), texto_libre: JSON.stringify({ texto: texto.slice(0, 3000), msg: s_(m.id) }), sin_texto: '' }); f = f2; }
    decMostrarSalida_(wa, f, final);
    return true;
  }
  var r2 = decisionElegir_({ nombre: quien }, f.id, accion);
  if (!r2.ok) { waEnviar_(wa, (r2.error || 'No pude elegirla') + (r2.resuelta ? '. Ya no hace falta elegir.' : '.'), { yaVentana: true }); return true; }
  try { var d3 = decFila_(f.id); if (d3.f && (d3.f.sin_texto || d3.f.texto_libre)) decGuardar_(d3.sh, d3.f, { sin_texto: '', texto_libre: '' }); } catch (e) {}   // tocó una opción: el caso vuelve a aceptar texto libre
  var f3 = decFilas_().filas.filter(function (x) { return x.id === f.id; })[0] || f;
  decMostrarSalida_(wa, f3, r2.mensaje);
  return true;
}

/* ── Caso cerrado por otro lado (#446 T5B) ──────────────────────────────────────────────────────────────────────────
   Juan (o el equipo) le contestó al huésped por su cuenta, desde el Hub o marcó la conversación como resuelta: el caso
   queda «enviada» (decisionAlResponder_ / decisionCerrar_) y sus opciones dejan de estorbar en todas partes:
   · WhatsApp: no se puede borrar lo ya enviado; sus botones contestan «Ese caso ya quedó resuelto.» (decisionWaEntrante_).
   · Hub (conversación del huésped): decPublica_ ya no trae opciones y la tarjeta no se pinta.
   · Chat con Alma y chat de la app: el bloque [[opciones]] del aviso se cambia por esa misma línea al leer el chat. */
/* Los mensajes del chat (opFilas_) con el aviso de un caso que ya se cerró, sin sus opciones. Lee la hoja una sola vez. */
function decChatSinOpciones_(mensajes) {
  mensajes = mensajes || [];
  var esDec = function (m) { return !!(m && m.ui && /^dec:/.test(String(m.ui.createSurface && m.ui.createSurface.surfaceId))); };
  var avisos = mensajes.filter(function (m) { return m && m.de === 'alma' && (esDec(m) || uiDecisionVieja_(m.texto)); });
  if (!avisos.length) return mensajes;
  var filas = []; try { filas = decFilas_().filas; } catch (e) { return mensajes; }
  return mensajes.map(function (m) {
    if (avisos.indexOf(m) < 0) return m;
    /* Con superficie (desde #1113): sus datos dicen el estado de hoy; la tarjeta se encoge a «Resuelto por Ana · B» (P3 A). */
    if (esDec(m)) {
      var fd = filas.filter(function (x) { return 'dec:' + x.id === m.ui.createSurface.surfaceId; })[0];
      var nd = Object.assign({}, m); nd.ui = uiActualizar_(m.ui, { estado: fd ? fd.estado : 'enviada', opcion: fd ? fd.opcion : '', resuelto: fd && decViva_(fd) ? '' : fd ? decResueltoTxt_(fd) : DEC_RESUELTO_.replace(/\.$/, '') });
      return nd;
    }
    var resId = decodeURIComponent((String(m.texto).match(/\?conv=([^\s&]+)/) || [])[1] || ''), t = Date.parse(m.ts) || Date.now();
    /* La decisión de ese aviso: la última de esa conversación creada antes del aviso (el aviso sale después de crearla). */
    var f = filas.filter(function (x) { return x.resId === resId && (Date.parse(x.creado) || 0) <= t + 60000; }).pop();
    if (f && decViva_(f)) return m;
    var n = Object.assign({}, m);
    n.texto = String(m.texto).replace(/¿Qué le respondemos\?\s*\n?\[\[opciones\]\][\s\S]*?\[\[\/opciones\]\]/, DEC_RESUELTO_);
    return n;
  });
}
/* Webhook de Hospitable: alguien del equipo le escribió al huésped fuera del Hub (la app de Airbnb, Booking o
   Hospitable). Lo que sale por la API (Alma y el Hub, que ya cierra el caso) llega como public_api; lo automático y la
   contención de Alma tampoco cuentan. Solo cierra un caso creado al menos 2 min antes de ese mensaje. */
function decisionHumanoHosp_(convId, d) {
  convId = String(convId || ''); d = d || {};
  if (!convId || /^op:/.test(convId) || String(d.sender_type || '').toLowerCase() === 'guest') return false;
  var src = String(d.source || '').toLowerCase(), texto = s_(d.body).trim();
  if (!texto || src === 'public_api' || /automat|schedul|rule|template|trigger/.test(src)) return false;
  var f = decFilas_().filas.filter(function (x) { return x.resId === convId && decViva_(x); }).pop(); if (!f) return false;
  var cuando = Date.parse(s_(d.created_at)) || Date.now();
  if (cuando - (Date.parse(f.creado) || 0) < 2 * 60000) return false;
  try { if (esAutoHosp_(d) || esContencion_(texto)) return false; } catch (e) {}
  try { var pre = preContexto_(convId) || {}; if (textosAlma_(pre.codigo).indexOf(texto) >= 0) return false; } catch (e) {}
  decisionAlResponder_(convId, 'Equipo');
  return true;
}
