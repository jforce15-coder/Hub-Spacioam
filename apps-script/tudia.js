/* ═══ TU DÍA DE UN VISTAZO (Juan, 27-nov-2026: eligió «A y B evento») ═══════════════════════════════════════════════════
   Lo que ve el administrador principal en la llamada cuando Alma no habla de nada en concreto (el reposo de la tarjeta de
   cada turno, tarjetaturno.js): la línea del día con su riel de horas, «Lo siguiente» en una tarjeta grande con su GIF y las
   otras dos en renglones, y «Necesita tu sí», «Llegan» y «Salen» como píldoras, una sola vez. Cada bloque crece en su
   lugar al tocarlo; un EVENTO abre su hoja desde abajo (como en B) con la ruta, a qué hora salir, cuánto tarda y los botones
   «Avísame 10 min antes» y «Abrir calendario». La pinta js/alma-tudia.js con lo que viaja en la tarjeta (campo dia).
   · Los eventos: el Calendario de Juan (calendario.js), hoy y mañana, con su lugar y si se repite (5 min de caché). Si no
     se puede leer así, lo de vidaAgenda_ (sin lugar). Solo el principal: nadie más ve su vida personal.
   · La emoción del GIF la decide el código, sin IA (emocionDe_): ≤ 15 min es urgencia; luego palabras del título
     (familia y colegio → ternura, gimnasio y médico → energía, llamada, reunión y pagos → foco, cena y viaje → alegría,
     vence e impuestos → preocupación, hospital y funeral → tristeza); después de las 21:00 o sin nada, tranquilidad.
     Primero la foto real (un apartamento que nombra el título); el GIF solo del catálogo revisado por emoción
     (gifEmocion_, gif.js); sin él, un degradado limpio del color de la emoción. Nunca el catálogo de temas.
   · Navegación (Juan: «me gusta lo de avisar antes, pero también agregaría preguntar al usuario si quiere ayuda con
     navegación»): un evento con lugar o con un Lugar guardado (lugares.js) trae «Cómo llegar» de una vez; uno sin lugar,
     «¿Te ayudo a llegar?», que pregunta cómo va y a dónde, y ofrece guardarlo para el evento que se repite. El trayecto
     sale del servicio Maps de Apps Script (DirectionFinder, sin llave) desde donde está el teléfono, con caché de 20 min;
     la hora de salir = inicio − trayecto − 5 min. Navegar abre Google Maps con su enlace universal (la app si está).
   · «Avísame 10 min antes»: un aviso de la app (avisoPoner_ con el tipo agenda_salir) 10 min antes de salir (o de
     empezar, si no hay trayecto). Antes de avisar se mira que el evento siga en la agenda a la misma hora.
   Nada de esto va al repo, a la copia del teléfono (SACopia) ni a un registro: las direcciones viven en la hoja privada.
   Check: .github/tu-dia.js. */

var DIA_AG_SEG_ = 300, DIA_SEG_ = 90, DIA_RUTA_SEG_ = 1200, DIA_DEST_SEG_ = 43200, DIA_MARGEN_MIN_ = 5, DIA_AVISO_MIN_ = 10, DIA_URGENCIA_MIN_ = 15;
var DIA_RIEL_ = [7, 22], DIA_DIAS_ = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
/* La emoción por palabras del título, en este orden (la primera que coincide). */
var DIA_EMOCIONES_ = [
  ['tristeza', /\b(hospital|funeral|velorio|entierro|duelo|sepelio)\b/],
  ['ternura', /\b(nuestro ritmo|colegio|escuela|guarderia|kinder|ninos|ninas|hijos?|hijas?|familia|kids|school|nietos?)\b/],
  ['energia', /\b(gimnasio|gym|correr|carrera|entreno|entrenamiento|yoga|pilates|padel|tenis|futbol|nadar|natacion|medico|doctor|doctora|dentista|clinica|fisio|fisioterapia|workout)\b/],
  ['preocupacion', /\b(vence|vencimiento|fecha limite|deadline|impuestos?|declaracion|multa|sat)\b/],
  ['foco', /\b(llamada|reunion|meet|zoom|call|pagos?|socios?|junta|contador|banco|entrevista|revision|presentacion|trabajo|firma)\b/],
  ['alegria', /\b(cena|fiesta|night out|viaje|vuelo|cumple|cumpleanos|celebracion|boda|brunch|almuerzo|concierto|cine|vacaciones|amigos|dads)\b/]
];
var DIA_ETIQUETA_ = { ternura: 'Familia', energia: 'Salud', foco: 'Trabajo', alegria: 'Plan', preocupacion: 'Fecha límite', tristeza: 'Personal', tranquilidad: 'Agenda' };

function diaHash_(s) { var h = 5381; s = String(s || ''); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
function diaJson_(k) { try { return JSON.parse(CacheService.getScriptCache().get(k) || 'null'); } catch (e) { return null; } }
function diaPon_(k, v, s) { try { CacheService.getScriptCache().put(k, JSON.stringify(v), s); } catch (e) {} }
function diaZona_(adm) { return tvPrincipal_(adm) && typeof calendarioZonaJuan_ === 'function' ? calendarioZonaJuan_() : CFG.TZ; }
/* «8:30» y la hora con decimales (8.5) en la zona dada. */
function diaHm_(ms, tz) { return horaPantalla_(ms, tz); }   // lo que se ve: «5:30 p. m.» (horapantalla.js)
function diaHoraDec_(ms, tz) { var p = horaPartes_(ms, tz); return p.h + p.m / 60; }

/* ── 1. Los eventos (hoy y mañana) ── */
/* El calendario con lo que hace falta para llegar: lugar, si se repite, la serie y el enlace al evento. Solo en la caché. */
function diaAgenda_() {
  var k = 'dia_agenda', x = diaJson_(k); if (x) return x;
  if (typeof calendarioJuan_ !== 'function') return null;
  var cal = calendarioJuan_(); if (cal.error) return null;
  var tz = calendarioZonaJuan_(), ahora = new Date(), hoy = Utilities.formatDate(ahora, tz, 'yyyy-MM-dd'), p = hoy.split('-').map(Number);
  var pasado = new Date(Date.UTC(p[0], p[1] - 1, p[2] + 2)).toISOString().slice(0, 10);
  var desde = progFecha_(hoy + ' 00:00', tz), hasta = progFecha_(pasado + ' 00:00', tz), calId = '';
  try { calId = cal.cal.getId(); } catch (e) {}
  var evs = cal.cal.getEvents(desde, hasta).slice(0, 24).map(function (e) {
    var a = e.getStartTime(), id = String(e.getId() || ''), rec = false, lugar = '';
    try { rec = !!e.isRecurringEvent(); } catch (er) {}
    try { lugar = String(e.getLocation() || '').replace(/\s+/g, ' ').trim().slice(0, 200); } catch (er) {}
    return { id: diaHash_(id + '|' + a.getTime()), serie: diaHash_(id), t: String(e.getTitle() || 'Evento').slice(0, 80), ini: a.toISOString(), fin: e.getEndTime().toISOString(),
      todo: !!e.isAllDayEvent(), lugar: lugar, rec: rec, eid: typeof calendarioEnlace_ === 'function' ? calendarioEnlace_(id, calId) : '' };
  });
  var r = { hoy: hoy, zona: tz, eventos: evs };
  diaPon_(k, r, DIA_AG_SEG_);
  return r;
}
/* Respaldo: lo de vidaAgenda_ (título, día y hora; sin lugar). */
function diaEventos_() {
  var a = null; try { a = diaAgenda_(); } catch (e) { console.error('diaAgenda_: ' + e); }
  if (a) return a;
  var v = null; try { v = typeof vidaAgenda_ === 'function' ? vidaAgenda_() : null; } catch (e) { return null; }
  if (!v) return null;
  var tz = v.zona || CFG.TZ, hoy = v.hoy || Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), p = hoy.split('-').map(Number);
  var manana = new Date(Date.UTC(p[0], p[1] - 1, p[2] + 1)).toISOString().slice(0, 10);
  return { hoy: hoy, zona: tz, eventos: (v.eventos || []).map(function (e) {
    var dia = e.dia === 'mañana' ? manana : hoy, ini = e.h && typeof progFecha_ === 'function' ? progFecha_(dia + ' ' + (e.h.length === 4 ? '0' + e.h : e.h), tz) : null;
    return { id: diaHash_(e.t + '|' + dia + '|' + e.h), serie: diaHash_(e.t), t: String(e.t || 'Evento'), ini: ini ? ini.toISOString() : '', fin: String(e.fin || ''), todo: !e.h, lugar: '', rec: false, eid: '', dia: e.dia };
  }) };
}
/* Un evento por su id (para la hoja de la página y para el aviso). */
function diaEvento_(id) {
  var a = diaEventos_(); if (!a || !id) return null;
  return (a.eventos || []).filter(function (e) { return e.id === id; })[0] || null;
}

/* ── 2. La emoción del momento (sin IA; la misma entrada da la misma emoción) ── */
function diaEmocionBase_(ev, tz) {
  var t = ' ' + norm_(String((ev && ev.t) || '') + ' ' + ((ev && ev.cal) === 'familia' ? 'familia' : '')).replace(/[^a-z0-9]+/g, ' ') + ' ';
  var ini = Date.parse((ev && ev.ini) || '');
  if (isFinite(ini) && diaHoraDec_(ini, tz || CFG.TZ) >= 21) return 'tranquilidad';
  for (var i = 0; i < DIA_EMOCIONES_.length; i++) if (DIA_EMOCIONES_[i][1].test(t)) return DIA_EMOCIONES_[i][0];
  return 'tranquilidad';
}
function emocionDe_(ev, ahora, tz) {
  var ini = Date.parse((ev && ev.ini) || ''), falta = isFinite(ini) ? (ini - (ahora || Date.now())) / 60000 : NaN;
  if (isFinite(falta) && falta >= 0 && falta <= DIA_URGENCIA_MIN_) return 'urgencia';
  return diaEmocionBase_(ev, tz);
}

/* ── 3. Navegación: a dónde va cada evento ── */
function diaLugarCorto_(t) { return tdTxt_(String(t || '').split(',')[0], 32); }
function diaModosTexto_() { var o = {}; Object.keys(GUIA_MODOS_).forEach(function (k) { o[k] = GUIA_MODOS_[k].texto; }); return o; }
/* { destino, nombre, modo, de: 'una_vez' | 'guardado' | 'calendario' } o null (no sabe a dónde: se ofrece ayuda). */
function diaDestino_(adm, ev, lugares) {
  if (!ev) return null;
  var una = diaJson_('dia_dest_' + vivoClave_(adm.email) + '_' + ev.id);
  if (una && una.destino) return { destino: una.destino, nombre: una.nombre || diaLugarCorto_(una.destino), modo: una.modo || '', de: 'una_vez' };
  var l = lugDeEvento_(lugares || [], ev);
  if (l) return { destino: l.direccion, nombre: l.nombre, modo: l.modo, de: 'guardado', lugar: l.id };
  if (ev.lugar && !diaEnLinea_(ev)) return { destino: ev.lugar, nombre: diaLugarCorto_(ev.lugar), modo: '', de: 'calendario' };
  return null;
}
/* Una videollamada no es un lugar: no se ofrece cómo llegar. */
function diaEnLinea_(ev) {
  var l = String((ev && ev.lugar) || '');
  return /^(https?:\/\/|meet\.google|zoom\.us|teams\.)/i.test(l) || /\b(meet|zoom|teams|videollamada|virtual|en l[ií]nea|online)\b/i.test(l);
}
function diaMapsUrl_(destino, modo) {
  var lm = (typeof GUIA_LINK_MODO_ !== 'undefined' && GUIA_LINK_MODO_[modo]) || null;
  return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(destino) + (lm ? '&travelmode=' + lm[0] : '');
}
/* El mapa que se ve en la hoja: el de Google (sin llave), con la ruta si se sabe de dónde sale. */
function diaMapaUrl_(destino, lat, lng) {
  var con = isFinite(lat) && isFinite(lng) && (lat || lng);
  return 'https://maps.google.com/maps?' + (con ? 'saddr=' + lat.toFixed(3) + ',' + lng.toFixed(3) + '&daddr=' : 'q=') + encodeURIComponent(destino) + '&hl=es&output=embed';
}
/* Minutos de trayecto (Maps de Apps Script) o null. Caché de 20 min por origen (~100 m), destino y medio. */
function diaTrayecto_(lat, lng, destino, modo) {
  var k = 'dia_tr_' + diaHash_(lat.toFixed(3) + ',' + lng.toFixed(3) + '|' + destino + '|' + modo), c = diaJson_(k);
  if (c && c.m != null) return c.m;
  var m = null;
  try {
    var f = Maps.newDirectionFinder().setLanguage('es').setOrigin(lat, lng).setDestination(destino).setMode(GUIA_MODOS_[modo].maps);
    if (modo === 'bus') f.setDepart(new Date());
    var r = f.getDirections(), leg = r && r.status === 'OK' && r.routes && r.routes[0] && r.routes[0].legs && r.routes[0].legs[0];
    if (leg && leg.duration) m = Math.max(1, Math.round(leg.duration.value / 60));
  } catch (e) { console.error('diaTrayecto_: ' + e); }
  if (m != null) diaPon_(k, { m: m }, DIA_RUTA_SEG_);
  return m;
}
/* La hora de salir: inicio − trayecto − 5 min (ms) o null. */
function diaSalir_(ini, minutos) { return isFinite(ini) && minutos != null ? ini - (minutos + DIA_MARGEN_MIN_) * 60000 : null; }

/* ── 4. Tu día, armado (sin IA ni Hospitable; la agenda, Pendientes y las estadías ya están en caché) ── */
function diaEventoVista_(adm, ev, ahora, tz, lugares, hoy) {
  var ini = Date.parse(ev.ini || ''), fin = Date.parse(ev.fin || ''), base = diaEmocionBase_(ev, tz), emo = emocionDe_(ev, ahora, tz);
  var dia = isFinite(ini) ? Utilities.formatDate(new Date(ini), tz, 'yyyy-MM-dd') : (ev.dia === 'mañana' ? 'mañana' : hoy);
  var foto = '', prop = null;
  try { prop = ttPropiedad_(ev.t, ttCatalogo_()); } catch (e) {}
  if (prop && prop.nombre) { var x = ttCatalogo_().filter(function (c) { return c && c.nombre === prop.nombre; })[0]; if (x && /^https:\/\//.test(String(x.foto || ''))) foto = String(x.foto); }
  var g = foto ? null : (typeof gifEmocion_ === 'function' ? gifEmocion_(emo, ev.id) : null);
  var d = null; try { d = diaDestino_(adm, ev, lugares); } catch (e) {}
  return { id: ev.id, t: tdTxt_(ev.t, 70) || 'Evento', h: isFinite(ini) ? (dia !== hoy ? 'Mañana ' : '') + diaHm_(ini, tz) : (ev.todo ? 'Todo el día' : ''),
    ini_ms: isFinite(ini) ? ini : null, dur_min: isFinite(ini) && isFinite(fin) ? Math.max(0, Math.round((fin - ini) / 60000)) : null,
    falta_min: isFinite(ini) ? Math.round((ini - ahora) / 60000) : null, en_curso: isFinite(ini) && isFinite(fin) && ini <= ahora && fin > ahora,
    emocion: emo, etiqueta: prop && prop.nombre ? 'Spacio AM' : (DIA_ETIQUETA_[base] || 'Agenda'), foto: foto, gif: g ? { url: g.url, alt: g.alt || '' } : null,
    lugar: d ? tdTxt_(d.nombre, 32) : diaEnLinea_(ev) ? 'En línea' : '', nav: d ? 'ir' : diaEnLinea_(ev) ? 'en_linea' : 'ofrecer', rec: !!ev.rec, manana: dia !== hoy };
}
/* Lo que espera su sí, con la urgencia primero (la lista fija de #1036: jornadaUrgencias_). */
function diaSi_(adm) {
  var p = ttPendientes_(adm); if (!p) return null;
  var urg = {};
  try { (jornadaUrgencias_(adm) || []).forEach(function (u) { if (u.id) urg[u.id] = 1; }); } catch (e) {}
  var nombres = {}; (typeof AREAS_ !== 'undefined' ? AREAS_ : []).forEach(function (a) { nombres[a.k] = a.n; });
  var items = (p.atencion || []).map(function (x, i) { return { t: x.titulo, d: nombres[x.area] || '', urg: !!(x.id && urg[x.id]), i: i }; })
    .sort(function (a, b) { return (b.urg - a.urg) || (a.i - b.i); }).map(function (x) { delete x.i; return x; });
  return { n: p.n != null ? p.n : items.length, items: items.slice(0, 8) };
}
function diaHoyEstadias_() {
  var est = ttEstadias_(), hoy = tvHoy_(), fila = function (e) { return { t: tvLugar_(e.propiedad), d: tdTxt_(String(e.huesped || '').split(' ')[0], 20) }; };
  if (!est.length) return null;
  var vivas = est.filter(function (e) { return e && e.tipo !== 'consulta'; });
  return { llegan: vivas.filter(function (e) { return e.checkin === hoy; }).map(fila).slice(0, 8), salen: vivas.filter(function (e) { return e.checkout === hoy; }).map(fila).slice(0, 8) };
}
function tuDia_(adm, o) {
  o = o || {};
  if (!adm || !adm.email) return null;
  var k = 'dia_' + vivoClave_(adm.email), c = o.fresco ? null : diaJson_(k);
  if (c) return c;
  var ppal = tvPrincipal_(adm), tz = diaZona_(adm), ahora = Date.now(), hoy = Utilities.formatDate(new Date(ahora), tz, 'yyyy-MM-dd');
  var ag = ppal ? diaEventos_() : null, lugares = [];
  if (ppal) { try { lugares = lugLeer_(adm.email); } catch (e) { console.error('lugLeer_: ' + e); } }
  var evs = ((ag && ag.eventos) || []).filter(function (e) { return e && !e.todo; }).sort(function (a, b) { return (Date.parse(a.ini) || 0) - (Date.parse(b.ini) || 0); });
  var deHoy = function (e) { var i = Date.parse(e.ini); return isFinite(i) ? Utilities.formatDate(new Date(i), tz, 'yyyy-MM-dd') === hoy : e.dia !== 'mañana'; };
  var vivos = evs.filter(function (e) { var f = Date.parse(e.fin || ''); return !isFinite(f) || f > ahora; });
  var proximas = vivos.slice(0, 3).map(function (e) { return diaEventoVista_(adm, e, ahora, tz, lugares, hoy); });
  var resto = vivos.slice(3).filter(deHoy).slice(0, 8).map(function (e) { var i = Date.parse(e.ini); return { id: e.id, h: isFinite(i) ? diaHm_(i, tz) : '', t: tdTxt_(e.t, 60), emocion: diaEmocionBase_(e, tz) }; });
  /* El riel: las horas de hoy (de 7 a 22, o más si hay algo antes o después), un punto por evento y la raya de ahora. */
  var hoyEvs = evs.filter(deHoy), horas = hoyEvs.map(function (e) { var i = Date.parse(e.ini); return isFinite(i) ? diaHoraDec_(i, tz) : null; }).filter(function (h) { return h != null; });
  var desde = Math.min.apply(null, [DIA_RIEL_[0]].concat(horas.map(Math.floor))), hasta = Math.max.apply(null, [DIA_RIEL_[1]].concat(horas.map(Math.ceil)));
  var riel = { desde: desde, hasta: hasta, ahora: diaHoraDec_(ahora, tz), puntos: hoyEvs.map(function (e) {
    var i = Date.parse(e.ini), f = Date.parse(e.fin); return isFinite(i) ? { id: e.id, h: diaHoraDec_(i, tz), e: diaEmocionBase_(e, tz), pasado: isFinite(f) && f <= ahora } : null; }).filter(Boolean) };
  var si = null; if (ppal) { try { si = diaSi_(adm); } catch (e) { console.error('diaSi_: ' + e); } }
  var estadias = null; try { estadias = diaHoyEstadias_(); } catch (e) {}
  var hoyN = vivos.filter(deHoy).length, dow = Number(Utilities.formatDate(new Date(ahora), tz, 'u')) % 7;
  var r = { ok: true, fecha: DIA_DIAS_[dow] + ' ' + Number(Utilities.formatDate(new Date(ahora), tz, 'd')), zona: tz, agenda: !!ag, principal: ppal,
    cosas: hoyN, proximas: proximas, resto: resto, riel: riel, si: si, hoy: estadias, modos: diaModosTexto_() };
  diaPon_(k, r, DIA_SEG_);
  return r;
}

/* ── 5. Acciones de la página (sesión de un administrador; la agenda, solo el principal) ── */
function diaAdm_(ses) { return ses && ses.email ? vozWebAdmin_(ses) : null; }
/* tuDia { fresco? } → { ok, dia } */
function tuDiaApi_(ses, b) {
  var adm = diaAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  return { ok: true, dia: tuDia_(adm, { fresco: !!(b && b.fresco) }) };
}
/* tuDiaRuta { id, lat?, lng?, modo?, destino?, nombre? } → cómo llegar a ese evento: destino, medio, minutos, a qué hora
   salir, el enlace de Google Maps y el mapa. Sin destino: { ofrecer: true } («¿Te ayudo a llegar?»). destino solo sirve
   para esta vez (se guarda 12 h para este evento); guardarlo para siempre es lugarGuardar. */
function tuDiaRutaApi_(ses, b) {
  b = b || {};
  var adm = diaAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  if (!tvPrincipal_(adm)) return { ok: false, error: 'La agenda es solo del administrador principal.' };
  var ev = diaEvento_(String(b.id || '')); if (!ev) return { ok: false, error: 'Ese evento ya no está en tu agenda.' };
  var clave = vivoClave_(adm.email), dicho = lugModo_(b.modo), una = String(b.destino || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (una.length >= 3) diaPon_('dia_dest_' + clave + '_' + ev.id, { destino: una, nombre: String(b.nombre || '').trim().slice(0, 40), modo: dicho }, DIA_DEST_SEG_);
  var lugares = []; try { lugares = lugLeer_(adm.email); } catch (e) {}
  var d = diaDestino_(adm, ev, lugares), tz = diaZona_(adm), ini = Date.parse(ev.ini || '');
  var base = { ok: true, id: ev.id, t: tdTxt_(ev.t, 70), rec: !!ev.rec, calendario: ev.eid || '', modos: diaModosTexto_(), aviso: diaAvisoDe_(adm, ev.id, tz) };
  if (!d && diaEnLinea_(ev)) return Object.assign(base, { en_linea: true });
  if (!d) return Object.assign(base, { ofrecer: true });
  var recordado = !dicho && typeof guiaPrefModo_ === 'function' ? guiaPrefModo_(adm.email, d.destino) : null;
  var modo = dicho || d.modo || (recordado && recordado.modo) || 'carro';
  if (dicho && typeof guiaPrefGuardar_ === 'function') { try { guiaPrefGuardar_(adm.email, d.destino, dicho); } catch (e) {} }
  if (dicho && d.de === 'guardado' && d.lugar) { var l = lugares.filter(function (x) { return x.id === d.lugar; })[0]; if (l && l.modo !== dicho) { try { lugGuardar_(adm, { id: l.id, nombre: l.nombre, direccion: l.direccion, modo: dicho }); } catch (e) {} } }
  var lat = Number(b.lat), lng = Number(b.lng), conOrigen = isFinite(lat) && isFinite(lng) && !!(lat || lng);
  var min = conOrigen ? diaTrayecto_(Math.round(lat * 1000) / 1000, Math.round(lng * 1000) / 1000, d.destino, modo) : null;
  var salir = diaSalir_(ini, min);
  if (salir) diaPon_('dia_salir_' + clave + '_' + ev.id, { ms: salir }, DIA_RUTA_SEG_);
  return Object.assign(base, { nombre: d.nombre, destino: d.destino, de: d.de, modo: modo, modo_texto: GUIA_MODOS_[modo].texto, minutos: min,
    salir: salir ? diaHm_(salir, tz) : '', salir_ms: salir, url: diaMapsUrl_(d.destino, modo),
    mapa: diaMapaUrl_(d.destino, conOrigen ? lat : NaN, conOrigen ? lng : NaN), sin_origen: !conOrigen });
}

/* ── 6. «Avísame 10 min antes» ── Los avisos esperan en la propiedad DIA_AVISOS ({ correo: [{ id, t, ini, salir, cuando }] })
   y procesarCola mira cada minuto solo si ya toca (DIA_AVISO_PROX), sin internet. */
function diaAvisosLeer_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('DIA_AVISOS') || '{}') || {}; } catch (e) { return {}; } }
function diaAvisosGuardar_(t) {
  var p = PropertiesService.getScriptProperties(), prox = 0;
  Object.keys(t).forEach(function (k) { if (!(t[k] || []).length) { delete t[k]; return; } t[k].forEach(function (a) { if (!prox || a.cuando < prox) prox = a.cuando; }); });
  p.setProperty('DIA_AVISOS', JSON.stringify(t)); p.setProperty('DIA_AVISO_PROX', String(prox));
}
function diaAvisoDe_(adm, id, tz) {
  var a = (diaAvisosLeer_()[String(adm.email).toLowerCase()] || []).filter(function (x) { return x.id === id; })[0];
  return a ? diaHm_(a.cuando, tz) : '';
}
/* tuDiaAvisar { id, quitar? } → { ok, cuando } */
function tuDiaAvisarApi_(ses, b) {
  b = b || {};
  var adm = diaAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  if (!tvPrincipal_(adm)) return { ok: false, error: 'La agenda es solo del administrador principal.' };
  var ev = diaEvento_(String(b.id || '')); if (!ev) return { ok: false, error: 'Ese evento ya no está en tu agenda.' };
  var email = String(adm.email).toLowerCase(), tz = diaZona_(adm), ini = Date.parse(ev.ini || '');
  if (!isFinite(ini)) return { ok: false, error: 'Ese evento no tiene hora.' };
  var sal = diaJson_('dia_salir_' + vivoClave_(adm.email) + '_' + ev.id), salir = sal && sal.ms && sal.ms < ini ? Number(sal.ms) : null;
  var cuando = (salir || ini) - DIA_AVISO_MIN_ * 60000;
  if (!b.quitar && cuando < Date.now() + 30000) return { ok: false, error: salir ? 'Ya es casi hora de salir.' : 'Ya falta muy poco para que empiece.' };
  var soltar = candadoTomar_(8000); if (!soltar) return { ok: false, error: 'Prueba otra vez en un momento.' };
  try {
    var t = diaAvisosLeer_(), l = (t[email] || []).filter(function (x) { return x.id !== ev.id && x.cuando > Date.now() - 3600000; });
    if (!b.quitar) l.push({ id: ev.id, t: String(ev.t).slice(0, 80), ini: ini, salir: salir || 0, cuando: cuando });
    t[email] = l.slice(-20); diaAvisosGuardar_(t);
  } finally { soltar(); }
  return b.quitar ? { ok: true, quitado: true } : { ok: true, cuando: diaHm_(cuando, tz), antes_de: salir ? 'salir' : 'empezar' };
}
/* procesarCola (cada minuto): lo que ya toca sale como aviso de la app, solo si el evento sigue a la misma hora. */
function diaAvisosProcesar_() {
  var prox = Number(PropertiesService.getScriptProperties().getProperty('DIA_AVISO_PROX') || 0);
  if (!prox || prox > Date.now()) return;
  var soltar = candadoTomar_(5000); if (!soltar) return;
  var salen = [];
  try {
    var t = diaAvisosLeer_(), ahora = Date.now();
    Object.keys(t).forEach(function (email) {
      t[email] = (t[email] || []).filter(function (a) { if (a.cuando > ahora) return true; if (ahora - a.cuando < 30 * 60000) salen.push({ email: email, a: a }); return false; });
    });
    diaAvisosGuardar_(t);
  } finally { soltar(); }
  salen.forEach(function (x) {
    try {
      var adm = typeof adminPorEmail_ === 'function' ? adminPorEmail_(x.email) : null; if (!adm) return;
      var ev = diaEvento_(x.a.id), tz = diaZona_(adm);
      if (!ev || Date.parse(ev.ini) !== Number(x.a.ini)) return;   // vigencia: se movió o se canceló; no se avisa
      var d = null; try { d = diaDestino_(adm, ev, lugLeer_(adm.email)); } catch (e) {}
      avisoPoner_(adm, 'agenda_salir', { titulo: ev.t, hora: diaHm_(x.a.ini, tz), salir: x.a.salir ? diaHm_(x.a.salir, tz) : '', lugar: d ? d.nombre : '' }, 'dia_' + x.a.id, { nivel: 2, origen: 'agenda' });
    } catch (e) { console.error('diaAvisosProcesar_: ' + e); }
  });
}

/* Robot tu_dia: lo que vería el principal, solo números y nombres de campo (sin títulos ni direcciones). */
function tuDiaRobot_() {
  var adm = null; try { adm = chatPrincipal_(); } catch (e) {}
  var d = adm ? tuDia_(adm, { fresco: true }) : null;
  if (!d) return { ok: false, error: 'sin principal' };
  return { ok: true, agenda: d.agenda, cosas: d.cosas, proximas: d.proximas.map(function (p) { return { h: p.h, emocion: p.emocion, gif: !!p.gif, foto: !!p.foto, nav: p.nav, rec: p.rec }; }),
    resto: d.resto.length, si: d.si ? d.si.n : null, llegan: d.hoy ? d.hoy.llegan.length : null, salen: d.hoy ? d.hoy.salen.length : null,
    lugares: (function () { try { return lugLeer_(adm.email).length; } catch (e) { return null; } })(), avisos: (diaAvisosLeer_()[String(adm.email).toLowerCase()] || []).length };
}
