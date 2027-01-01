/* ═══ EL RESUMEN DE PASOS (Juan, 18-dic-2026) ══════════════════════════════════════════════════════════════════════════
   Juan: «Las cosas que narra Claudio de las cinco cosas que hizo: que siempre esté disponible, sin presionar narrar, tal vez
   minimizado para ampliarlo. Y después de cada solicitud, y cuando Alma cierre una anterior, poner minimizado algo así: sus
   últimos cinco pasos, qué hizo, qué asignó, a quién se lo mandó, y que desde ahí se le pueda dar seguimiento». Eligió la C:
   una línea de tiempo de 5 puntos.
   Decisión 147 (docs/decisiones/147-el-resumen-de-pasos.md)
   LA ÚNICA PIEZA QUE ARMA EL RESUMEN es pasosArmar_: la usan el chat (pasosDePagina_, pasosEnVivo_) y Lo que pienso
   (pasosDePedido_). La única que lo pinta es SAPasos (js/sa-pasos.js). Sin IA: sale de lo que ya se guarda.
     { de: 'alma'|'claudio', estado: 'en_curso'|'cerrado'|'error'|'vacio', pasos: [≤ 5], seguir: '<id>'|'' }
     paso: { t: qué hizo, d: detalle (opcional), a: a quién ('Tú', 'Recepción', ''), ts, ahora: true|–, error: true|– }
   De dónde sale cada paso (solo lo que de verdad pasó):
   · lo que Alma hizo en el turno (hechas de agente.js), dicho con las palabras de Juan (pasoDeHecha_). pasosAnota_, desde el
     bucle, le pone su hora (ts);
   · lo que Alma revisó sin dejar una acción (PASOS_LEE_): pasosAnota_ lo junta y opGuardar_ lo guarda con el mensaje como una
     acción «interno» (pasosConTurno_): nadie más la ve (chatDicho_ la quita) y no hace falta otra columna;
   · en Lo que pienso, lo que ya guardan la órbita (linea), el microproyecto (ajustes) y el Progreso (su historia).
   Una herramienta que no está en PASOS_LEE_ y no dejó una acción no sale: su nombre es interno y nunca se ve. */
var PASOS_MAX_ = 5;
var PASOS_VENTANA_MS_ = 48 * 3600000;   // al cerrar una solicitud anterior: lo de su tema en las últimas 48 h
var PASOS_SIGUE_RX_ = /^Esto toma un rato/;   // el mensaje de «lo sigo en segundo plano» (opProcesar_)
var PASOS_TURNO_ = null;                // el turno que corre: { h: sus hechas, l: lo que revisó }

/* Lo que solo se mira o se busca, por la herramienta que lo hace. El primero que coincide gana. */
var PASOS_LEE_ = [
  [/^(ver_conversacion|buscar_en_conversaciones)/, 'Leí la conversación'],
  [/^buscar_en_mi_chat$/, 'Busqué en nuestro chat'],
  [/^(buscar_reservas|lookup_reservation|historial_reserva|cancelaciones)$/, 'Revisé las reservas'],
  [/^codigo_acceso$/, 'Revisé el código de la puerta'],
  [/^(ver_agenda|buscar_reuniones)$/, 'Revisé tu agenda'],
  [/^(leer_correo|resumen_correos)$/, 'Revisé el correo'],
  [/^buscar_contacto$/, 'Busqué el contacto'],
  [/^(ver_propiedad|property_info|memoria_propiedad)$/, 'Revisé la propiedad'],
  [/^tareas_abiertas$/, 'Revisé las tareas'],
  [/^(ruta_del_dia|calcular_distancia)$/, 'Revisé la ruta'],
  [/^(mensajes_programados|programados_reserva)$/, 'Revisé los mensajes programados'],
  [/^(reporte_mes|reporte_operacion)$/, 'Saqué el reporte'],
  [/^pagos_epi$/, 'Revisé los pagos'],
  [/^precio_por_noche$/, 'Revisé los precios'],
  [/^ver_vuelos$/, 'Busqué el vuelo'],
  [/^ver_resenas$/, 'Leí las reseñas'],
  [/^(ver_imagenes|grow_fotos_visita)$/, 'Miré las fotos'],
  [/^(proyectos_personales|ver_proyecto|grow_proyectos)$/, 'Revisé los proyectos'],
  [/^(pedidos_en_orbita|estado_equipos|promesas_abiertas)$/, 'Revisé cómo van tus pedidos'],
  [/^ficha_socio$/, 'Revisé la ficha del socio'],
  [/^(buscar_todo|buscar_en_cerebro|consultas_tema)$/, 'Busqué en lo que tengo guardado']
];
function pasoDeLectura_(herramienta) {
  for (var i = 0; i < PASOS_LEE_.length; i++) if (PASOS_LEE_[i][0].test(String(herramienta || ''))) return PASOS_LEE_[i][1];
  return '';
}

function pasosCorto_(t, n) {
  t = orbitaLimpio_(String(t || '').replace(/[*_`#]/g, '')).replace(/^[\s·:,;()–—-]+|[\s·:,;(–—-]+$/g, '');
  return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t;
}
function pasosMs_(t) { var n = typeof t === 'number' ? t : new Date(t || 0).getTime(); return isNaN(n) ? 0 : n; }

/* LA TABLA de lo que Alma hace: por tipo de acción (y su variante, «tipo:variante»), [lo que hizo, lo que quiso hacer]. Es lo
   único que se dice de una acción: su resumen interno nunca se copia tal cual. Un tipo nuevo en ctx.hechas lleva su fila aquí
   (lo exige .github/resumen-pasos.js); uno viejo que no la tenga sale con el texto general, «otro». */
var PASOS_FRASES_ = {
  otro: ['Hice algo más de tu pedido', 'Quise hacer algo más de tu pedido'],
  mensaje: ['Le escribí', 'Quise escribirle'],
  'mensaje:wa': ['Le escribí por WhatsApp', 'Quise escribirle por WhatsApp'],
  'mensaje:espera': ['Preparé un mensaje', 'Quise preparar un mensaje'],
  'mensaje:salio': ['Salió tu mensaje', 'Quise mandar tu mensaje'],
  deshecho: ['Detuve un mensaje antes de que saliera', 'Quise detener un mensaje'],
  encargo: ['Le hice tu encargo', 'Quise hacerle tu encargo'],
  'encargo:espera': ['Quedé esperando su respuesta', 'Quise quedar pendiente de su respuesta'],
  'encargo:respondio': ['Me respondió', 'Quise cerrar el encargo'],
  'encargo:cerrado': ['Cerré el encargo', 'Quise cerrar el encargo'],
  programado: ['Programé un mensaje', 'Quise programar un mensaje'],
  'programado:salio': ['Salió el mensaje programado', 'Quise mandar el mensaje programado'],
  'programado:quito': ['Cancelé lo programado', 'Quise cancelar lo programado'],
  correo: ['Mandé un correo', 'Quise mandar un correo'],
  'correo:responde': ['Respondí el correo', 'Quise responder el correo'],
  tarea: ['Creé una tarea', 'Quise crear una tarea'],
  hecha: ['Cerré una tarea', 'Quise cerrar una tarea'],
  comentario: ['Comenté una tarea', 'Quise comentar una tarea'],
  epi: ['Lo agendé en Epi', 'Quise agendarlo en Epi'],
  nota: ['Guardé una nota', 'Quise guardar una nota'],
  cuatro: ['Se lo pasé a Los 4', 'Quise pasárselo a Los 4'],
  pedido_desarrollo: ['Le pasé tu pedido', 'Quise pasarle tu pedido'],
  borrador_claude: ['Dejé el borrador para Claudio', 'Quise dejar el borrador para Claudio'],
  cambio: ['Dejé casi listo un cambio', 'Quise terminar un cambio'],   // «Unido» es de GitHub y no se ve (Decisión 143)
  archivo: ['Mandé un archivo', 'Quise mandar un archivo'],
  complemento: ['Sumé el dato a tu pedido', 'Quise sumar un dato a tu pedido'],
  consulta: ['Revisé un dato', 'Quise revisar un dato'],
  'consulta:codigo': ['Revisé el código de la puerta', 'Quise revisar el código de la puerta'],
  'consulta:pagos': ['Revisé los pagos', 'Quise revisar los pagos'],
  dato: ['Actualicé un dato de la propiedad', 'Quise actualizar un dato de la propiedad'],
  memoria: ['Lo guardé en mi memoria', 'Quise guardarlo en mi memoria'],
  'memoria:olvido': ['Lo olvidé, como pediste', 'Quise olvidarlo'],
  resuelta: ['Marqué la conversación como resuelta', 'Quise marcar la conversación como resuelta'],
  'resuelta:reabrio': ['Reabrí la conversación', 'Quise reabrir la conversación'],
  vigilancia: ['Quedé vigilando', 'Quise quedar vigilando'],
  'vigilancia:quito': ['Dejé de vigilar', 'Quise dejar de vigilar'],
  'vigilancia:vuelo': ['Puse el aviso de aterrizaje', 'Quise poner el aviso de aterrizaje'],
  'vigilancia:sinvuelo': ['Quité el aviso de aterrizaje', 'Quise quitar el aviso de aterrizaje'],
  acceso: ['Di un acceso', 'Quise dar un acceso'],
  calendario: ['Actualicé tu calendario', 'Quise actualizar tu calendario'],
  uber: ['Dejé listo el Uber', 'Quise dejar listo el Uber'],
  tarjetas: ['Anoté el pago de tus tarjetas', 'Quise anotar el pago de tus tarjetas'],   // sin montos ni dígitos (Decisión 131)
  'tarjetas:limite': ['Actualicé el límite de tu tarjeta', 'Quise actualizar el límite de tu tarjeta'],
  grow: ['Actualicé un proyecto de Grow', 'Quise actualizar un proyecto de Grow'],
  proyecto: ['Actualicé un proyecto', 'Quise actualizar un proyecto'],
  lectura: ['Actualicé tu Lectura de la semana', 'Quise actualizar tu Lectura de la semana'],
  navegacion: ['Hice una gestión en una página web', 'Quise hacer una gestión en una página web'],
  telefono: ['Busqué en tu iPhone', 'Quise buscar en tu iPhone'],
  temporizador: ['Puse un temporizador', 'Quise poner un temporizador'],
  'temporizador:quito': ['Quité un temporizador', 'Quise quitar un temporizador'],
  casa: ['Moví algo de la casa', 'Quise mover algo de la casa'],
  musica: ['Puse música', 'Quise poner música'],
  oferta: ['Preparé una oferta', 'Quise preparar una oferta'],   // sin huésped ni monto (oferta.js)
  agente: ['Ajusté cómo trabaja un agente', 'Quise ajustar cómo trabaja un agente'],
  familia: ['Guardé a alguien como familia', 'Quise guardar a alguien como familia'],
  personalidad: ['Cambié mi forma de hablar', 'Quise cambiar mi forma de hablar'],
  kit: ['Avancé un trabajo de varios pasos', 'Quise avanzar un trabajo de varios pasos'],
  video: ['Pedí un video', 'Quise pedir un video'],
  busqueda: ['Abrí varias páginas para buscar', 'Quise abrir varias páginas para buscar'],
  pagina: ['Preparé una página', 'Quise preparar una página'],
  libro: ['Anoté un libro', 'Quise anotar un libro'],
  receta: ['Guardé tu receta', 'Quise guardar tu receta'],
  'receta:cambio': ['Cambié tu receta', 'Quise cambiar tu receta'],
  'receta:quito': ['Borré tu receta', 'Quise borrar tu receta'],
  biblioteca: ['Le pasé tu correo', 'Quise pasarle tu correo']
};
/* Un detalle para la pantalla: nunca los datos de acceso ni los montos. Pura. */
var PASOS_ACCESO_RX_ = /c[oó]digo|\bclave|contrase[ñn]a|\bpins?\b|wi-?\s?fi|password|\d\s*#|#\s*\d/i;
var PASOS_MONTO_RX_ = /[$€£]\s*\d|\bQ\s*\.?\s*\d|\d[\d.,]*\s*(?:[$€£]|(?:quetzales|d[oó]lares|euros|pesos|usd|gtq|eur|mil|millones)\b|Q\b)/i;
/* trabajo: el detalle es un pedido a Claudio; ahí «código» suele ser el de un programa: tampoco se copia, pero no se dice que
   lleva datos de acceso. */
function pasosDetalle_(t, trabajo) {
  t = String(t || ''); if (PASOS_ACCESO_RX_.test(t)) return trabajo ? '' : 'Con los datos de acceso';
  return PASOS_MONTO_RX_.test(t) ? '' : pasosCorto_(t, 90);
}
/* Por qué no se pudo, en simple. El error técnico nunca se copia: sin una razón conocida, ''. Pura. */
var PASOS_MOTIVOS_ = [
  [/sin_numero|(falta|no hay|sin).{0,20}n[uú]mero/i, 'falta su número'],
  [/24 ?h|ventana de/i, 'hace más de 24 horas que no escribe'],
  [/propiedad no reconocida/i, 'no reconocí la propiedad'],
  [/falta la fecha|fecha y hora/i, 'falta la fecha'],
  [/revisi[oó]n|check/i, 'no pasó una revisión'],
  [/conexi[oó]n|http|timeout|tiempo|fetch|network|\bred\b|address unavailable/i, 'falló la conexión'],
  [/permis|autoriz|denied/i, 'falta un permiso'],
  [/plantilla|meta\b|undeliver|no entregad/i, 'WhatsApp no lo entregó']
];
function pasosMotivo_(e) { var m = PASOS_MOTIVOS_.filter(function (x) { return x[0].test(String(e || '')); })[0]; return m ? m[1] : ''; }

/* Una acción de Alma ({ tipo, resumen, nombre?, error? … }) → su paso, o null si no se cuenta. De su resumen solo salen la
   persona y, en los tipos que lo permiten, un detalle ya limpio (pasosDetalle_). */
function pasoDeHecha_(h, tsMsg) {
  if (!h || h.interno || h.tipo === 'pasos') return null;
  var r = String(h.resumen || h.texto || '').replace(/^⏳\s*Sale en \d+ min\s*·\s*/, ''), p = r.split(/\s+·\s+/), cola = p.slice(1).join(' · ');
  if (!r.trim()) return null;
  var v = '', a = h.nombre || h.huesped || '', d = '', m;
  switch (h.tipo) {
    case 'mensaje':
      if (/^Salió ya/.test(r)) { v = 'salio'; a = a || p[1] || ''; }
      else if (h.en_espera) { v = 'espera'; a = a || p[1] || ''; d = 'Sale en unos minutos'; }
      else {
        v = h.canal === 'whatsapp' || h.canal === 'personal' || /^(WhatsApp a|Personal)/.test(r) ? 'wa' : '';
        a = a || (h.rol === 'huésped' ? 'Huésped' : (m = /^WhatsApp a ([^·]+)/.exec(r)) ? m[1] : p[1] || '');
        if (p.length > 2) d = p[p.length - 1];
      }
      break;
    case 'deshecho': a = p[1] || ''; break;
    case 'encargo':
      if (/cumplido/.test(r)) { v = a ? 'respondio' : 'cerrado'; d = a && cola !== a ? cola : ''; }
      else if (/esperar respuesta/.test(r)) { v = 'espera'; a = a || r.replace(/^.*respuesta de\s+/, ''); }
      else { d = p.slice(2).join(' · '); a = a || p[1] || ''; }
      break;
    case 'programado':
      if (/^Programado (enviado|falló)/.test(r)) { v = 'salio'; a = a || cola; }
      else if (/^Cancelad/.test(r)) v = 'quito';
      else { a = a || p[1] || ''; d = h.cuando || p[2] || ''; }
      break;
    case 'correo': if (/^Respuesta/.test(r)) v = 'responde'; d = cola; m = / a ([^·@<]+)(?: ·|<|$)/.exec(r); if (m) a = a || m[1]; break;
    case 'tarea': case 'comentario': d = cola; a = a || 'Equipo'; break;
    case 'epi': if (p.length > 1) d = p.slice(0, 2).join(' · '); a = a || p[3] || 'Equipo'; break;
    case 'nota': d = cola || h.texto; break;
    case 'cuatro': d = cola; a = 'Los 4'; break;
    case 'biblioteca': d = cola; a = 'Claudio'; break;
    case 'pedido_desarrollo': m = /^Pedido a ([^·]+)/.exec(r); a = m ? m[1].trim() : 'Claudio'; if (/^claude$/i.test(a)) a = 'Claudio'; d = cola; break;
    case 'borrador_claude': d = cola; a = 'Tú'; break;
    case 'cambio': case 'hecha': case 'libro': case 'pagina': case 'video': case 'busqueda': d = cola; break;
    case 'consulta': v = /^Código/.test(r) ? 'codigo' : /^Pagos/.test(r) ? 'pagos' : ''; break;
    case 'memoria': if (/^Olvidado/.test(r)) v = 'olvido'; break;
    case 'tarjetas': if (/(guardé|borré) el límite/.test(r)) v = 'limite'; break;
    case 'resuelta': if (/reabierta/.test(r)) v = 'reabrio'; break;
    case 'vigilancia': v = /^Dejé de vigilar/.test(r) ? 'quito' : /^Sin aviso/.test(r) ? 'sinvuelo' : /^Aviso de aterrizaje/.test(r) ? 'vuelo' : ''; d = cola; break;
    case 'temporizador': if (/quitado/.test(r)) v = 'quito'; break;
    case 'receta': v = /cambiada/.test(r) ? 'cambio' : /borrada/.test(r) ? 'quito' : ''; d = cola; break;
  }
  var f = (Object.prototype.hasOwnProperty.call(PASOS_FRASES_, h.tipo) && PASOS_FRASES_[v ? h.tipo + ':' + v : h.tipo]) || PASOS_FRASES_.otro;
  var o = { t: f[h.error ? 1 : 0], a: pasosCorto_(a, 24), ts: pasosMs_(h.ts) || pasosMs_(tsMsg) };
  if (PASOS_ACCESO_RX_.test(o.a)) o.a = '';
  if (h.error) { m = pasosMotivo_(h.error); o.error = true; o.d = 'No se pudo' + (m ? ': ' + m : ''); }
  else {
    if (d && PASOS_ACCESO_RX_.test(r)) d = r;   // el resto del texto habla de un acceso: su última parte sola podría ser la clave
    d = pasosDetalle_(d, /^(pedido_desarrollo|borrador_claude|cambio)$/.test(h.tipo)); if (d) o.d = d;
  }
  return o;
}

/* ── El turno que corre ──
   pasosAnota_, desde el bucle del agente, después de cada herramienta: la hora de lo que acaba de hacer o lo que revisó. n0:
   cuántas hechas había antes. En segundo plano, también a su anillo (orbitaLinea_). */
function pasosAnota_(ctx, herramienta, n0, res) {
  if (!ctx || !Array.isArray(ctx.hechas)) return;
  if (!PASOS_TURNO_ || PASOS_TURNO_.h !== ctx.hechas) PASOS_TURNO_ = { h: ctx.hechas, l: [] };
  var ahora = Date.now(), nuevas = ctx.hechas.slice(n0), pasos = [];
  nuevas.forEach(function (h) { if (h && !h.ts) h.ts = ahora; var p = pasoDeHecha_(h, ahora); if (p) pasos.push(p); });
  if (!nuevas.length && !(res && (res.error || res.ok === false))) {
    var t = pasoDeLectura_(herramienta), l = PASOS_TURNO_.l;
    if (t && !l.some(function (x) { return x.t === t; })) { l.push({ t: t, a: '', ts: ahora }); if (l.length > PASOS_MAX_) l.shift(); pasos.push(l[l.length - 1]); }
  }
  if (pasos.length && typeof ORBITA_ACTUAL_ !== 'undefined' && ORBITA_ACTUAL_ && typeof orbitaLinea_ === 'function') orbitaLinea_(pasos);
}
/* opGuardar_: las acciones del mensaje de Alma, con lo que revisó en ese turno. Solo si son las de ese turno (la misma
   lista): otro mensaje que se guarda en medio no se lo lleva. */
function pasosConTurno_(acciones) {
  var x = PASOS_TURNO_; if (!x || x.h !== acciones) return acciones;
  PASOS_TURNO_ = null;
  return x.l.length ? acciones.concat([{ tipo: 'pasos', interno: true, pasos: x.l }]) : acciones;
}

/* Los pasos de un mensaje guardado de Alma, en orden. */
function pasosDeFila_(m) {
  var out = [];
  (Array.isArray(m && m.acciones) ? m.acciones : []).forEach(function (a) {
    if (a && a.tipo === 'pasos' && Array.isArray(a.pasos)) { a.pasos.forEach(function (p) { if (p && p.t) out.push({ t: pasosCorto_(p.t, 64), a: '', ts: pasosMs_(p.ts), reviso: true }); }); return; }
    var p = pasoDeHecha_(a, m.ts); if (p) out.push(p);
  });
  return pasosOrden_(out.filter(function (p) { return p.reviso; }).concat(out.filter(function (p) { return !p.reviso; })).map(function (p) { delete p.reviso; return p; }));   // con la misma hora, primero revisó y después hizo
}
/* Por hora (los que no la tienen, donde estaban) y sin repetir el mismo paso. */
function pasosOrden_(l) {
  var visto = {}, ult = 0;
  return l.map(function (p, i) { ult = p.ts || ult; return { p: p, i: i, t: ult }; })
    .sort(function (x, y) { return x.t - y.t || x.i - y.i; })
    .map(function (x) { return x.p; })
    .filter(function (p) { var k = [p.t, p.a, p.d || '', p.ts].join('|'); if (visto[k]) return false; visto[k] = 1; return true; });
}
/* LA FORMA ÚNICA del resumen. o: { de, pasos, enCurso, fallo, seguir }. */
function pasosArmar_(o) {
  var l = (o.pasos || []).slice(-PASOS_MAX_).map(function (p) { var x = {}; Object.keys(p).forEach(function (k) { if (k !== 'ahora') x[k] = p[k]; }); return x; }), u = l[l.length - 1];
  var estado = !u ? 'vacio' : o.enCurso ? 'en_curso' : o.fallo || u.error ? 'error' : 'cerrado';
  if (estado === 'en_curso') { u.ahora = true; delete u.error; }
  if (estado === 'error') u.error = true;
  return { de: o.de === 'claudio' ? 'claudio' : 'alma', estado: estado, pasos: l, seguir: String(o.seguir || '') };
}

/* ── El chat ──
   La respuesta en vivo de un turno: { ok, yo, alma, seguira? }. Sin pasos (un saludo) no lleva resumen. */
function pasosEnVivo_(r) {
  if (!r || !r.alma || r.alma.de !== 'alma') return r;
  var x = pasosDeMensaje_(r.alma, [], !!r.seguira); if (x) r.alma.pasos = x;
  return r;
}
function pasosDeMensaje_(m, antes, enCurso) {
  var hecho = pasosArmado_(m); if (hecho) return hecho;
  var l = pasosOrden_((antes || []).concat(pasosDeFila_(m)));
  if (!l.length && !enCurso) return null;
  if (enCurso) l.push({ t: 'Sigo trabajando en esto', a: '', ts: pasosMs_(m.ts) });
  return pasosArmar_({ de: 'alma', pasos: l, enCurso: enCurso, seguir: m.tema });
}
/* El mensaje con que Claudio devuelve un pedido (paraClaudeRespuesta_) guarda el resumen de ESE pedido ya armado, el mismo de
   Lo que pienso, en una acción interna; aquí solo se lee. */
function pasosArmado_(m) {
  var a = (Array.isArray(m && m.acciones) ? m.acciones : []).filter(function (x) { return x && x.tipo === 'pasos' && x.armado && Array.isArray(x.armado.pasos); })[0];
  return a ? a.armado : null;
}
function pasosDeClaudio_(adm, micro, estado) {
  var x = micro ? orbitaDesarrollo_(adm, true).filter(function (y) { return y.mid === String(micro); })[0] : null; if (!x) return [];
  var y = {}; Object.keys(x).forEach(function (k) { y[k] = x[k]; });
  y.estado = estado === 'fallo' ? 'fallo' : 'listo'; y.fin = Date.now(); y.id = 'mp' + String(micro).replace(/\W/g, '');   // respondió: en este mensaje ya no está en curso
  return [{ tipo: 'pasos', interno: true, armado: pasosDePedido_(y) }];
}
/* Una página del chat (chatPagina_): cada mensaje de Alma con sus pasos. filas: todo el chat, en orden; pag: lo que se ve.
   Cuando Alma habla sola (lo de antes no es tuyo, o es de otro tema) está cerrando una solicitud anterior: el resumen trae
   también lo de antes de ese tema, desde tu pedido. No cambia lo guardado: devuelve copias. */
function pasosDePagina_(filas, pag, ahora) {
  ahora = ahora || Date.now();
  var lugar = {}, porTema = {}, ver = {};
  pag.forEach(function (m) { ver[m.id] = 1; });
  filas.forEach(function (m, i) { lugar[m.id] = i; if (m.tema) (porTema[m.tema] = porTema[m.tema] || []).push(i); });
  return pag.map(function (m) {
    if (!m || m.de !== 'alma' || lugar[m.id] == null) return m;
    var i = lugar[m.id], ant = filas[i - 1], suyos = m.tema ? porTema[m.tema] : [], ts = pasosMs_(m.ts);
    if (pasosArmado_(m)) { var ca = {}; Object.keys(m).forEach(function (q) { ca[q] = m[q]; }); ca.pasos = pasosArmado_(m); return ca; }
    var propia = !ant || (ant.de === 'yo' && (!m.tema || !ant.tema || ant.tema === m.tema));
    var sigue = PASOS_SIGUE_RX_.test(String(m.texto || '')) && ahora - ts < ORBITA_VIVO_MS_ && !suyos.some(function (k) { return k > i && filas[k].de === 'alma'; });
    var antes = [], cierra = pasosDeFila_(m).length > 0;   // un aviso suelto, sin nada hecho, no lleva resumen
    if (!propia) for (var k = suyos.indexOf(i) - 1; k >= 0; k--) {
      var f = filas[suyos[k]]; if (ts - pasosMs_(f.ts) > PASOS_VENTANA_MS_) break;
      if (f.de === 'yo') { if (antes.length || cierra) antes.unshift({ t: 'Recibí tu pedido', a: 'Tú', ts: pasosMs_(f.ts) }); break; }
      if (PASOS_SIGUE_RX_.test(String(f.texto || ''))) cierra = true;   // lo que siguió en segundo plano, ya con su respuesta
      antes = pasosDeFila_(f).concat(antes);
    }
    if (!cierra) antes = [];
    var x = pasosDeMensaje_(m, antes, sigue); if (!x) return m;
    var c = {}; Object.keys(m).forEach(function (q) { c[q] = m[q]; }); c.pasos = x; return c;
  });
}

/* ── Lo que pienso (piensa.js) ── x: el pedido de la órbita, con su detalle (det). */
var PASOS_ETAPA_ = { analizando: ['Armé el plan', 'Estoy armando el plan'], construyendo: ['Hice el cambio', 'Estoy haciendo el cambio'], probando: ['Lo puse a prueba', 'Lo estoy probando'],
  choco: ['Chocó con otro cambio', 'Chocó con otro cambio'], adaptando: ['Lo adapté al otro cambio', 'Lo estoy adaptando'], reintentando: ['Lo probé otra vez', 'Lo estoy probando otra vez'],
  decision: ['Te pedí una decisión', 'Espero tu decisión', 'Tú'], detenido: ['Se detuvo', 'Se detuvo'], unido: ['Lo dejé casi listo', 'Ya casi está listo'], publicado: ['Lo publiqué', 'Lo publiqué'], en_app: ['Ya está en tu app', 'Ya está en tu app', 'Tú'] };
var PASOS_ESCALAR_ = { pedido: 'construyendo', por_unir: 'probando', publicando: 'unido', publicado: 'publicado', entregando: 'publicado', entregada: 'publicado' };
function pasosDePedido_(x) {
  var claudio = x.fuente === 'desarrollo', curso = x.estado === 'en_curso', fallo = x.estado === 'fallo', d = x.det || {}, mi = d.micro || {}, l = [];
  if (Number(x.desde)) l.push({ t: 'Recibí tu pedido', a: 'Tú', ts: Number(x.desde) });
  if (claudio) {
    (d.hablaron || []).forEach(function (a) { l.push({ t: a.de === 'claude' ? 'Te respondí' : 'Sumé lo que agregaste', a: 'Tú', ts: Number(a.ts) || 0 }); });
    /* La historia del Progreso (progreso.js): cada etapa con la hora en que entró. Sin ella, la etapa que se sabe, sin hora. */
    var log = []; try { log = x.mid && typeof progresoMemLeer_ === 'function' ? progresoMemLeer_(x.mid).l || [] : []; } catch (e) { console.error('pasosDePedido_: ' + e); }
    if (curso && log.length && log[log.length - 1][0] === 'detenido') { curso = false; fallo = true; x = { motivo: String(log[log.length - 1][2] || ''), fin: Number(log[log.length - 1][1]) || 0, id: x.id }; log = log.slice(0, -1); }
    log.forEach(function (e, i) { var k = PASOS_ETAPA_[e[0]]; if (k) l.push({ t: k[curso && i === log.length - 1 ? 1 : 0], a: k[2] || '', ts: Number(e[1]) || 0 }); });
    l = pasosOrden_(l);
    if (!log.length && !fallo) {
      var et = PASOS_ESCALAR_[d.etapa] || (curso ? 'construyendo' : ''), kk = PASOS_ETAPA_[et];
      if (kk) l.push({ t: kk[curso ? 1 : 0], a: kk[2] || '', ts: 0 });
    }
    if (curso && l.length && /^(Te respondí|Sumé lo que agregaste)$/.test(l[l.length - 1].t)) l.push({ t: 'Sigo trabajando en esto', a: '', ts: 0 });
    if (!curso && mi.pregunta) l.push({ t: 'Te hice una pregunta', d: pasosDetalle_(mi.pregunta, true), a: 'Tú', ts: Number(x.fin) || 0 });
  } else {
    l = l.concat(x.linea || (x.hechas || []).map(function (h) { return pasoDeHecha_({ resumen: h }, x.fin); }).filter(Boolean));
    if (curso) l.push({ t: x.paso && !/^actualizando$/i.test(x.paso) ? pasosCorto_(x.paso, 64) : 'Sigo trabajando en esto', a: '', ts: 0 });
    else if (!fallo) l.push({ t: 'Te respondí', a: 'Tú', ts: Number(x.fin) || 0 });
  }
  var mot = fallo ? pasosMotivo_(x.motivo) : '';
  if (fallo) l.push({ t: 'No pude terminar', d: mot ? mot.charAt(0).toUpperCase() + mot.slice(1) : '', a: '', ts: Number(x.fin) || 0, error: true });
  return pasosArmar_({ de: claudio ? 'claudio' : 'alma', pasos: l, enCurso: curso, fallo: fallo, seguir: x.id });
}

/* ── «Seguir» (chatEnviar_, b.seguir) ── id: el tema del mensaje o el pedido de Lo que pienso. El mensaje va a esa misma
   solicitud y es un pedido de verdad: a diferencia de tocar un anillo (orbitaTurno_), no es una pregunta de estado y puede
   llegar a Claudio. Solo lo de quien escribe (orbitaTema_ y orbitaExplicar_ lo revisan): si no es suyo o ya no está, el mensaje
   sigue sin tema, pero o.seguir queda siempre: es lo que cuida los borradores (abajo). */
function pasosSeguir_(adm, id) {
  id = String(id || '').trim().slice(0, 90);
  var tema = '', ctx = null, vale = !!(adm && adm.email) && ORBITA_ID_RE_.test(id);
  if (vale) {
    try { tema = orbitaTema_(adm, id); } catch (e) { console.error('pasosSeguir_ tema: ' + e); }
    try { ctx = orbitaContexto_(adm, id); } catch (e) { console.error('pasosSeguir_: ' + e); }
  }
  return { o: { tema: tema || '', por: 'tarjeta', seguir: true },
    nota: ctx ? 'SIGUE CON ESTA SOLICITUD («' + ctx.nombre + '»), no es una nueva: haz lo que te pide sobre ella.\nCÓMO VA: ' + JSON.stringify(ctx) : '' };
}

/* ── UN «SÍ» DESDE «SEGUIR» ES SOLO DE ESA SOLICITUD ── Con un borrador de otra solicitud esperando, «sí, envíalo» en la tarjeta
   de esta lo habría mandado a otra persona. Cada borrador guarda su tema (borradorSellar_, al cerrar el turno, o el del turno
   al guardarse) y, en un turno de «Seguir», solo existe si es del mismo tema: ni la respuesta directa (vivoTurno_), ni la
   herramienta, ni el borrador para Claudio lo ven. Sin tema conocido, tampoco. Y un «sí» sin borrador suyo no autoriza ningún
   envío (envioFreno_): queda como borrador a la vista. Fuera de «Seguir», todo igual.
   Decisión 147 (docs/decisiones/147-el-resumen-de-pasos.md) */
var SEGUIR_TURNO_ = null;   // { tema }: este turno viene de «Seguir» (opProcesar_ lo pone y lo quita)
function borradorTemaTurno_(adm) { var s = typeof TEMA_ACT_ !== 'undefined' ? TEMA_ACT_ : null; return s && s.id && adm && s.email === adm.email ? String(s.id) : ''; }
function borradorVale_(b) { return !SEGUIR_TURNO_ || !!(b && b.tema && b.tema === SEGUIR_TURNO_.tema); }
/* ¿Es un «sí» suelto («sí, envíalo», «listo, mándalo»), que no dice qué ni a quién? Pura. */
function borradorSiSuelto_(t) {
  t = String(t || '').trim(); if (envioEsSi_(t)) return true;
  var corto = t.split(/\s+/).length <= 6;
  return corto && (envioTurnoConfirma_(t).por === 'sí' || /(?:^|[^a-záéíóúñ])(?:m[aá]nda|env[ií]a|manden|respond[ea]|contesta)(?:se)?l[oa]s?(?![a-záéíóúñ])/i.test(t));
}
/* pregunta: para lo que no guarda borrador (un correo, un encargo): vale si lo último que Alma dijo en esa solicitud fue
   preguntarle si lo mandaba. */
function borradorSiAjeno_(adm, texto, pregunta) {
  if (!SEGUIR_TURNO_ || !borradorSiSuelto_(texto)) return '';
  adm = adm || { email: SEGUIR_TURNO_.email };
  if (reservaBorradorPendiente_(adm) || consultaPendiente_(adm) || equipoBorradorPendiente_(adm)) return '';
  if (pregunta && SEGUIR_TURNO_.tema) {
    var u = null; try { u = opFilas_(adm.email, 60).filter(function (m) { return m.de === 'alma' && m.tema === SEGUIR_TURNO_.tema; }).pop(); } catch (e) { console.error('borradorSiAjeno_: ' + e); }
    if (u && /¿[^?]*(?:env[ií]|mand|escrib|encarg|respond|contest)[^?]*\?/i.test(String(u.texto || ''))) return '';
  }
  return 'su «sí» es de esta solicitud, y aquí no hay ningún mensaje esperándolo';
}
/* Al cerrar el turno ya se sabe su tema: lo llevan los borradores que nacieron en él (desde: cuándo empezó). */
function borradorSellar_(adm, tema, desde) {
  if (!adm || !adm.email || !tema) return;
  var c = CacheService.getScriptCache(), em = String(adm.email).toLowerCase();
  [['RESERVA_BORR_', RESERVA_BORRADOR_SEG_], ['EQUIPO_BORR_', EQUIPO_BORRADOR_SEG_], ['CONSULTA_BORR_', CONSULTA_BORRADOR_SEG_]].forEach(function (k) {
    var b = null; try { b = JSON.parse(c.get(k[0] + em) || 'null'); } catch (e) {}
    if (b && Number(b.t || b.ts || 0) >= desde && b.tema !== tema) { b.tema = tema; c.put(k[0] + em, JSON.stringify(b), k[1]); }
  });
  var bc = claudeBorradorLeer_(adm.email);
  if (bc && Number(bc.t || 0) >= desde && bc.tema !== tema) { bc.tema = tema; claudeBorradorGuardar_(adm.email, bc); }
}
