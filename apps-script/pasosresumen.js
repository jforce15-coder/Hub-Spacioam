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

/* Una acción de Alma ({ tipo, resumen, nombre?, error? … }) → su paso, o null si no se cuenta. El resumen guardado es «Qué ·
   a quién · texto»: aquí se dice con las palabras de Juan. Los códigos y los valores de una propiedad no se repiten. */
function pasoDeHecha_(h, tsMsg) {
  if (!h || h.interno) return null;
  var r = String(h.resumen || h.texto || '').replace(/^⏳\s*Sale en \d+ min\s*·\s*/, ''), p = r.split(/\s+·\s+/), cola = p.slice(1).join(' · ');
  if (!r.trim()) return null;
  var t = '', a = h.nombre || h.huesped || '', d = '', m;
  switch (h.tipo) {
    case 'mensaje':
      if (/^(No entregado|No enviado|No salió)/.test(r)) { t = 'Le escribí'; a = a || p[1] || ''; }
      else if (/^Salió ya/.test(r)) { t = 'Salió tu mensaje'; a = a || p[1] || ''; }
      else if (h.canal || /^(WhatsApp a|Mensaje al|Personal)/.test(r)) {
        t = h.en_espera ? 'Preparé un mensaje' : 'Le escribí' + (h.canal === 'plataforma' ? '' : ' por WhatsApp');
        a = a || (h.rol === 'huésped' ? 'Huésped' : ((m = /^WhatsApp a ([^·]+)/.exec(r)) ? m[1] : p[1] || ''));
        d = h.en_espera ? 'Sale en unos minutos' : p.length > 2 ? p[p.length - 1] : '';
      } else t = r;
      break;
    case 'encargo':
      if (/cumplido/.test(r)) { t = 'Me respondió'; if (/^.{1,40}$/.test(cola) && !a) a = cola; else d = cola; }
      else if (/esperar respuesta/.test(r)) { t = 'Quedé esperando su respuesta'; a = a || r.replace(/^.*respuesta de\s+/, ''); }
      else if (/^Encargo · /.test(r)) { t = 'Le hice tu encargo'; d = p.slice(2).join(' · '); a = a || p[1] || ''; }
      else t = r;
      break;
    case 'programado':
      if (/^Programado (enviado|falló)/.test(r)) { t = 'Salió el mensaje programado'; a = a || cola; }
      else if (/^Cancelad/.test(r)) { t = 'Cancelé lo programado'; }
      else { t = 'Programé un mensaje'; a = a || p[1] || ''; d = h.cuando || p[2] || ''; }
      break;
    case 'correo': t = /^Respuesta/.test(r) ? 'Respondí el correo' : 'Mandé un correo'; d = cola; m = / a ([^·@<]+)(?: ·|<|$)/.exec(r); if (m) a = a || m[1]; break;
    case 'tarea': t = 'Creé una tarea'; d = cola; a = a || 'Equipo'; break;
    case 'hecha': t = 'Cerré una tarea'; d = cola; break;
    case 'comentario': t = 'Comenté una tarea'; d = cola; a = a || 'Equipo'; break;
    case 'epi': t = /^Agendar/.test(r) ? 'Agendar en Epi' : 'Agendé en Epi: ' + p[0]; d = p.slice(1, 3).join(' · '); a = a || p[3] || 'Equipo'; break;
    case 'nota': t = 'Guardé una nota'; d = cola || h.texto; break;
    case 'cuatro': t = 'Se lo pasé a Los 4'; d = cola; a = 'Los 4'; break;
    case 'pedido_desarrollo': t = 'Le pasé tu pedido'; m = /^Pedido a ([^·]+)/.exec(r); a = m ? m[1].trim() : 'Claudio'; if (/^claude$/i.test(a)) a = 'Claudio'; d = cola; break;
    case 'borrador_claude': t = 'Dejé el borrador para Claudio'; d = cola; a = 'Tú'; break;
    case 'cambio': t = 'Dejé casi listo un cambio'; d = p.slice(1).join(' · '); break;   // «Unido» es de GitHub y no se ve (Decisión 143)
    case 'archivo': t = 'Mandé un archivo'; break;
    case 'consulta': t = /^Código/.test(r) ? 'Revisé el código de la puerta' : p[0] === 'Pagos de Epi' ? 'Revisé los pagos' : r.split(':')[0]; break;
    case 'dato': t = 'Actualicé un dato de la propiedad'; break;
    case 'memoria': t = 'Lo guardé en mi memoria'; break;
    case 'resuelta': t = /reabierta/.test(r) ? 'Reabrí la conversación' : 'Marqué la conversación como resuelta'; break;
    case 'vigilancia': t = 'Quedé vigilando'; d = cola; break;
    case 'acceso': t = 'Di un acceso'; break;
    case 'pasos': return null;
    default: t = r;   // calendario, temporizador, casa, música, video…: su resumen ya dice qué se hizo
  }
  var o = { t: pasosCorto_(t, 64) || 'Lo hice', a: pasosCorto_(a, 24), ts: pasosMs_(h.ts) || pasosMs_(tsMsg) };
  d = pasosCorto_(d, 90); if (d) o.d = d;
  if (h.error) { o.error = true; o.t = pasosQuise_(o.t); o.d = pasosCorto_('No se pudo: ' + h.error, 90); }
  return o;
}

/* Lo que no se pudo no se cuenta como hecho: «Le escribí» → «Quise escribirle». Pura. */
var PASOS_QUISE_ = { 'Le escribí': 'escribirle', 'Le hice': 'hacerle', 'Le pasé': 'pasarle', 'Se lo pasé': 'pasárselo', 'Salió tu': 'mandar tu', 'Salió el': 'mandar el', 'Preparé': 'preparar', 'Programé': 'programar', 'Cancelé': 'cancelar', 'Mandé': 'mandar', 'Respondí': 'responder', 'Creé': 'crear', 'Cerré': 'cerrar',
  'Comenté': 'comentar', 'Agendé': 'agendar', 'Guardé': 'guardar', 'Lo guardé': 'guardarlo', 'Actualicé': 'actualizar', 'Reabrí': 'reabrir', 'Marqué': 'marcar', 'Revisé': 'revisar', 'Di': 'dar' };
function pasosQuise_(t) {
  var k = Object.keys(PASOS_QUISE_).filter(function (x) { return t === x || t.indexOf(x + ' ') === 0; })[0];
  return k ? 'Quise ' + PASOS_QUISE_[k] + t.slice(k.length) : t;
}

/* ── El turno que corre ──
   pasosAnota_, desde el bucle del agente, después de cada herramienta: la hora de lo que acaba de hacer o lo que revisó. n0:
   cuántas hechas había antes. En segundo plano, también a su anillo (orbitaLinea_), para verlo mientras trabaja. */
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
  var l = pasosOrden_((antes || []).concat(pasosDeFila_(m)));
  if (!l.length && !enCurso) return null;
  if (enCurso) l.push({ t: 'Sigo trabajando en esto', a: '', ts: pasosMs_(m.ts) });
  return pasosArmar_({ de: 'alma', pasos: l, enCurso: enCurso, seguir: m.tema });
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
    if (!curso && mi.pregunta) l.push({ t: 'Te hice una pregunta', d: pasosCorto_(mi.pregunta, 90), a: 'Tú', ts: Number(x.fin) || 0 });
  } else {
    l = l.concat(x.linea || (x.hechas || []).map(function (h) { return pasoDeHecha_({ resumen: h }, x.fin); }).filter(Boolean));
    if (curso) l.push({ t: x.paso && !/^actualizando$/i.test(x.paso) ? pasosCorto_(x.paso, 64) : 'Sigo trabajando en esto', a: '', ts: 0 });
    else if (!fallo) l.push({ t: 'Te respondí', a: 'Tú', ts: Number(x.fin) || 0 });
  }
  if (fallo) l.push({ t: 'No pude terminar', d: pasosCorto_(x.motivo || '', 90), a: '', ts: Number(x.fin) || 0, error: true });
  return pasosArmar_({ de: claudio ? 'claudio' : 'alma', pasos: l, enCurso: curso, fallo: fallo, seguir: x.id });
}

/* ── «Seguir» (chatEnviar_, b.seguir) ── id: el tema del mensaje o el pedido de Lo que pienso. El mensaje va a esa misma
   solicitud y es un pedido de verdad: a diferencia de tocar un anillo (orbitaTurno_), no es una pregunta de estado y puede
   llegar a Claudio. Solo lo de quien escribe (orbitaTema_ y orbitaExplicar_ lo revisan). null si no es suyo. */
function pasosSeguir_(adm, id) {
  id = String(id || '').trim().slice(0, 90); if (!adm || !adm.email || !ORBITA_ID_RE_.test(id)) return null;
  var tema = '', ctx = null;
  try { tema = orbitaTema_(adm, id); } catch (e) { console.error('pasosSeguir_ tema: ' + e); }
  try { ctx = orbitaContexto_(adm, id); } catch (e) { console.error('pasosSeguir_: ' + e); }
  if (!tema && !ctx) return null;
  return { o: tema ? { tema: tema, por: 'tarjeta' } : null,
    nota: ctx ? 'SIGUE CON ESTA SOLICITUD («' + ctx.nombre + '»), no es una nueva: haz lo que te pide sobre ella.\nCÓMO VA: ' + JSON.stringify(ctx) : '' };
}
