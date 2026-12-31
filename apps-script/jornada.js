/* ═══ LA JORNADA DE ALMA (issue #1036; Juan, 25-nov-2026) ══════════════════════════════════════════════════════════
   «Que Alma tenga conversaciones semi continuas: desde que empieza el día hasta que finaliza… La conversación debe
   sentirse como una sola aunque sea por distintos medios.» Medido el 23 y 24-nov: 0 de 12 interacciones de Juan
   arrancaron con el contexto del día (6 fueron el mismo día pero más de 60 min después: el contexto reciente ya no llegaba).
   Tinta de Juan (comentarios del issue): no hay guion. El código pone los hechos y el modelo elige las palabras.
   · FASE DEL DÍA (jornadaFase_), en la zona de cada administrador (jornadaZona_: la del calendario de Juan para el
     principal, JORNADA_ZONAS para los demás, Guatemala si no hay): Mañana (lo de ayer, mejoras, preparar y planificar;
     pausado) · Hora pico, 8 a 15 h de Guatemala (ejecutar llegadas y salidas; muy breve) · Noche (cerrar todo y
     reflexionar; ordenado) · Descanso, 0 a 6 h de su zona (no molestar).
   · MOOD (jornadaUrgencias_): Urgencia le gana a la fase. Solo la lista fija de Juan, detectada con datos y sin IA: un
     huésped lleva más de 15 min esperando (y menos de 6 h), una llegada de hoy sin la limpieza lista o sin el código, algo escalado a nivel 1,
     un sistema caído o Juan dijo «esto es urgente» (jornadaOir_). Lo que no está en la lista no enciende Urgencia. Una
     limpieza de mañana sin código (el administrador no lo ha puesto) nunca enciende Urgencia; la limpieza que falta, sí
     (jornadaCodigoFuturo_; Juan, 5-dic-2026, #1329).
   · AHORA: «mood · objetivo · ritmo · qué cuenta como terminado» va en la ficha, nunca en el prompt (tope de la voz).
   · CONVERSACIÓN DEL DÍA (jornadaFicha_, ≤ JORNADA_FICHA_MAX_): la que leen todos los canales al empezar (la llamada de la
     app, la voz local e híbrida, el teléfono, el chat, WhatsApp, el Modo calle, el Hub chico y Claudio) en lugar del
     contexto de 60 min: el resumen vivo del día (lo rehace el modelo barato a lo mucho una vez por hora, en la rutina de cada
     hora o al guardar una llamada), lo último de cada canal (con «sin verificar»), los temas de hoy y «Con otros» (lo que
     Alma habla con huéspedes, equipo y socios: nombre de pila, apartamento y estado; nunca teléfonos, correos ni códigos).
     Si volvió a hablar hace menos de CTX_SALUDO_MIN, van también sus últimas líneas (la llamada que se cortó).
   · Alma nunca abre con un aviso (cambia #607 y el saludo de contextoReciente_): lo de La lista lo dice la app al terminar
     una interacción, solo en el Modo calle o en conferencia (lista.js, MomentoAviso de la app).
   · MEDICIÓN (jornadaMarcar_, robot jornada_medir, hoja JORNADA_MEDIDA): por día y administrador, cuántas interacciones
     hubo, cuántas tenían otra antes el mismo día (dentro o fuera de los 60 min), cuántas arrancaron con la Conversación del
     día, cuántas con «Con otros» y cuántas abrieron con un saludo genérico.
   Cupo: nada de internet al empezar. La ficha lee la cola del chat (opFilas_, como el contexto reciente) y lo demás sale de
   la caché (JORNADA_CACHE_S_). Lo personal de un administrador nunca llega a otro: cada ficha lee solo su chat, y «Con
   otros» de quien no es el principal no trae lo personal ni los correos (como la bandeja). Check: .github/jornada.js. */

var JORNADA_PICO_GT_ = [8, 15];        // la hora pico, en la hora de Guatemala (donde está la operación)
var JORNADA_DESCANSO_ = [0, 6];        // el descanso, en la hora de cada administrador
var JORNADA_FICHA_MAX_ = 1500;
var JORNADA_OTROS_MAX_ = 500;
var JORNADA_RESUMEN_MIN_ = 60;         // el resumen vivo se rehace a lo mucho cada hora, y solo si hay algo nuevo
var JORNADA_ESPERA_MIN_ = 15;          // un huésped que espera más que esto enciende Urgencia
/* …pero solo si la espera empezó hace menos de 6 h (Juan, 25-nov-2026, «A»): lo que lleva más es importante y sigue en
   La lista, pero ya no enciende el mood (con datos reales había esperas de 13 h que lo dejaban encendido siempre). */
var JORNADA_ESPERA_MAX_MIN_ = 360;
var JORNADA_INTERACCION_MIN_ = 10;     // otro mensaje después de esto sin hablar es otra interacción
var JORNADA_URGENTE_H_ = 2;            // «esto es urgente» vale estas horas
var JORNADA_CACHE_S_ = 120;            // lo de la bandeja (Con otros y el huésped que espera) se lee a lo mucho cada 2 min
/* Guardia 3-dic-2026 (#1069, parte 5): sin la copia de 2 min, leer la bandeja (bandejaPersonas_) se comía 8-14,7 s de la
   ficha de la llamada (i_jornada, «tope memoria»). En voz (la ficha y el turno de la calle) se usa la copia de respaldo, con
   los minutos de espera al día, y la pasada (procesarCola → jornadaBandejaRefrescar_) la renueva. Fuera de la voz, igual.
   Parte 2 de la guardia 7-dic-2026: en voz nunca se lee en vivo; sin copia sale vacía (i_j_sin) y la pasada la renueva antes
   de que venza (JORNADA_RENUEVA_S_, con la app abierta). */
var JORNADA_RESPALDO_S_ = 1800;        // la copia de respaldo de la bandeja vale 30 min en voz
var JORNADA_RAPIDA_ = false;           // la ficha de la llamada (vozInicio_) pide la Jornada: vale la copia de respaldo
var JORNADA_RESPALDO_USO_ = false;     // esta Jornada salió de la copia de respaldo (i_j_respaldo en la ficha)
var JORNADA_SIN_COPIA_ = false;        // en voz y sin copia: salió sin la bandeja o sin las tarjetas (i_j_sin en la ficha)
var JORNADA_RENUEVA_S_ = 1200;         // con la app abierta, la pasada renueva la copia de respaldo pasados estos segundos
var JORNADA_CUENTA_DIAS_ = 21;
var JORNADA_PRIMERO_H_ = 5;            // primer contacto del día: después de las 5:00 de su zona y tras 5 h sin hablar
var JORNADA_GENERICO_RX_ = /(?:en qu[eé] te (?:ayudo|puedo ayudar)|qu[eé] hacemos|cu[eé]ntame|aqu[ií] estoy|dime\b)/i;
var JORNADA_URGENTE_RX_ = /\b(?:esto|eso|es)\s+(?:es\s+)?urgente\b|\bes\s+una\s+urgencia\b/i;
var JORNADA_CANAL_ = { whatsapp: 'WhatsApp', hub: 'Hub', llamada: 'Llamada', app: 'App', calle: 'Modo calle', segundo_plano: 'Segundo plano', claude: 'Claudio' };

var JORNADA_FASES_ = {
  manana: { nombre: 'Mañana', objetivo: 'lo de ayer, qué mejorar, preparar y planificar el día', ritmo: 'pausado; puedes proponer', terminado: 'el día quedó preparado' },
  pico: { nombre: 'Hora pico', objetivo: 'ejecutar llegadas, salidas y lo rápido', ritmo: 'muy breve, datos primero, A · B · C', terminado: 'llegadas y salidas atendidas' },
  noche: { nombre: 'Noche', objetivo: 'cerrar todo y reflexionar antes de descansar', ritmo: 'ordenado, revisa lo abierto', terminado: 'nada quedó abierto' },
  descanso: { nombre: 'Descanso', objetivo: 'no molestar', ritmo: 'mínimo, solo lo que pida', terminado: 'contestaste lo que pidió' }
};
var JORNADA_URGENCIA_ = { nombre: 'Urgencia', objetivo: 'resolverla', ritmo: 'directo, solo lo necesario', terminado: 'resuelta o en manos de alguien' };

function jornadaOn_() { try { return String(PropertiesService.getScriptProperties().getProperty('JORNADA_ON') || '1') !== '0'; } catch (e) { return true; } }
function jornadaClave_(adm) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String((adm && adm.email) || '').toLowerCase())).replace(/[^A-Za-z0-9]/g, '').slice(0, 16);
}

/* ── La zona de cada administrador: la de Juan (su calendario), la guardada (robot jornada_zona) o Guatemala. ── */
function jornadaZonas_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('JORNADA_ZONAS') || '{}') || {}; } catch (e) { return {}; } }
function jornadaZona_(adm) {
  var z = jornadaZonas_()[jornadaClave_(adm)];
  if (z && /^[A-Za-z_]+\/[A-Za-z_\/+-]+$/.test(z)) return z;
  if (adm && adm.principal && typeof calendarioZonaJuan_ === 'function') return calendarioZonaJuan_();
  return CFG.TZ;
}
/* Robot jornada_zona { email, zona }: la zona de un administrador (el correo llega en el pedido, nunca en el repo). */
function jornadaZonaFijar_(email, zona) {
  var adm = adminPorEmail_(email); zona = String(zona || '').trim();
  if (!adm) return { ok: false, error: 'No encuentro a ese administrador.' };
  var z = typeof calendarioZona_ === 'function' ? calendarioZona_(zona) : zona;
  if (zona && !z) return { ok: false, error: 'No reconozco esa zona (p. ej. Europe/Madrid o America/Guatemala).' };
  var m = jornadaZonas_(), k = jornadaClave_(adm);
  if (zona) m[k] = z; else delete m[k];
  PropertiesService.getScriptProperties().setProperty('JORNADA_ZONAS', JSON.stringify(m));
  return { ok: true, nombre: adm.nombre, zona: jornadaZona_(adm) };
}

/* ── La fase: pura (horas con decimales en su zona y en Guatemala), para probarla sola. ── */
function jornadaFaseDe_(hLocal, hGt) {
  if (hLocal >= JORNADA_DESCANSO_[0] && hLocal < JORNADA_DESCANSO_[1]) return 'descanso';
  if (hGt >= JORNADA_PICO_GT_[0] && hGt < JORNADA_PICO_GT_[1]) return 'pico';
  var dif = ((Math.round(hLocal - hGt) % 24) + 24) % 24, ini = (JORNADA_PICO_GT_[0] + dif) % 24, fin = (JORNADA_PICO_GT_[1] + dif) % 24;
  if (fin > ini) return hLocal < ini ? 'manana' : 'noche';   // la hora pico cae el mismo día en su zona
  return hLocal < 12 ? 'manana' : 'noche';
}
function jornadaHoras_(d, tz) { var p = Utilities.formatDate(d, tz, 'H:m').split(':'); return Number(p[0]) + Number(p[1]) / 60; }
function jornadaFase_(adm, ms) {
  var d = new Date(ms || Date.now()), zona = jornadaZona_(adm), hL = jornadaHoras_(d, zona), hG = jornadaHoras_(d, CFG.TZ);
  var k = jornadaFaseDe_(hL, hG), f = JORNADA_FASES_[k];
  return { fase: k, nombre: f.nombre, objetivo: f.objetivo, ritmo: f.ritmo, terminado: f.terminado, zona: zona, gt: zona === CFG.TZ,
    hora: Utilities.formatDate(d, zona, 'HH:mm'), hora_gt: Utilities.formatDate(d, CFG.TZ, 'HH:mm'), dia: Utilities.formatDate(d, zona, 'yyyy-MM-dd'),
    dia_txt: Utilities.formatDate(d, zona, 'EEEE d MMM'), h: hL };
}
function jornadaZonaNombre_(z) {
  if (z === CFG.TZ) return 'Guatemala';
  if (typeof calendarioZonaNombre_ === 'function') { var n = String(calendarioZonaNombre_(z) || ''); if (n && n !== z) return n.replace(/^hora de /, ''); }
  return { 'Europe/Madrid': 'España' }[z] || z;
}
/* La línea HOY del chat (agente.js): la de siempre (Guatemala) y, si vive en otra zona, su hora. */
function jornadaHoy_(adm, hoyGt) {
  var f = jornadaFase_(adm);
  return hoyGt + (f.gt ? '' : '; ' + f.hora + ' en ' + jornadaZonaNombre_(f.zona));
}

/* ── «Esto es urgente» (Juan lo dice): enciende Urgencia JORNADA_URGENTE_H_ horas, en todos sus canales. ── */
function jornadaOir_(adm, texto) {
  if (!adm || !adm.email || !JORNADA_URGENTE_RX_.test(String(texto || ''))) return false;
  try { CacheService.getScriptCache().put('jor_urg_' + jornadaClave_(adm), JSON.stringify({ ts: Date.now(), t: String(texto).replace(/\s+/g, ' ').slice(0, 120) }), JORNADA_URGENTE_H_ * 3600); } catch (e) {}
  return true;
}

/* ── Lo de la bandeja (una lectura cada JORNADA_CACHE_S_ para todos): personas con su carril, sin textos largos. ── */
function jornadaBandeja_() {
  var c = CacheService.getScriptCache(), h = null; try { h = JSON.parse(c.get('jor_bandeja') || 'null'); } catch (e) {}
  if (h) return h;
  if (jornadaEnVoz_()) {
    var rv = jornadaRespaldo_(c); if (rv) return rv;
    /* Sin copia, la voz no la lee en vivo (4-7 s): sale vacía y la pasada la lee (guardia 7-dic-2026, parte 2). */
    try { c.put('jor_bandeja_pide', String(Date.now()), JORNADA_RESPALDO_S_); } catch (e) {}
    JORNADA_SIN_COPIA_ = true;
    return { personas: [], hoy: Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd'), t: 0 };
  }
  var r = { personas: [], hoy: Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd'), t: Date.now() };
  try {
    var b = bandejaPersonas_({ principal: true, nombre: 'Alma', adm: chatPrincipal_() });
    (b.personas || []).filter(function (p) { return p.carril && p.carril !== 'listo'; }).slice(0, 40).forEach(function (p) {
      var res = p.reserva || {};
      r.personas.push({ n: jornadaPila_(p.nombre), c: p.carpeta, k: p.carril, e: p.estado, m: p.minutos || 0, pr: p.prioridad, rz: String(p.razon || '').slice(0, 40), per: !!p.personal,
        mail: (p.canales || []).indexOf('correo') >= 0, ap: String(res.propiedad || (p.convs[0] || {}).propiedad || '').slice(0, 30), ci: String(res.checkin || '').slice(0, 10),
        conv: String((p.convs[0] || {}).conv_id || ''), dec: !!(p.decision && !p.decision.enviada) });
    });
  } catch (e) { console.error('jornadaBandeja_: ' + e); }
  try { var js = JSON.stringify(r); c.put('jor_bandeja', js, JORNADA_CACHE_S_); c.put('jor_bandeja_r', js, JORNADA_RESPALDO_S_); } catch (e) {}
  return r;
}
/* ¿La pide la voz? (la ficha de la llamada o un turno de voz con plazo, vozlocaltope.js) */
function jornadaEnVoz_() { return JORNADA_RAPIDA_ || (typeof vrTurnoVoz_ === 'function' && vrTurnoVoz_()); }
/* La copia de respaldo (menos de JORNADA_RESPALDO_S_), con los minutos de espera al día; deja dicho a la pasada que la renueve. */
function jornadaRespaldo_(c) {
  var v = null; try { v = JSON.parse(c.get('jor_bandeja_r') || 'null'); } catch (e) {}
  if (!v || !(v.t > Date.now() - JORNADA_RESPALDO_S_ * 1000)) return null;
  var min = Math.max(0, Math.floor((Date.now() - v.t) / 60000));
  (v.personas || []).forEach(function (p) { p.m = (Number(p.m) || 0) + min; });
  JORNADA_RESPALDO_USO_ = true;
  try { c.put('jor_bandeja_pide', String(Date.now()), JORNADA_RESPALDO_S_); } catch (e) {}
  return v;
}
/* La pasada (procesarCola): si la voz usó la copia de respaldo (o no la había) y ya no hay una fresca, la lee otra vez (y
   queda de respaldo). Con la app abierta, también la renueva antes de que venza (JORNADA_RENUEVA_S_). */
function jornadaBandejaRefrescar_() {
  var c = CacheService.getScriptCache(), urg = typeof jornadaUrgRefrescar_ === 'function' ? jornadaUrgRefrescar_(c) > 0 : false;   // y lo lento de la Urgencia (parte 2, 4-dic-2026)
  var pide = !!c.get('jor_bandeja_pide'), vieja = false;
  if (!pide && c.get('vc_app_abierta')) { var r = null; try { r = JSON.parse(c.get('jor_bandeja_r') || 'null'); } catch (e) {} vieja = !r || !(r.t > Date.now() - JORNADA_RENUEVA_S_ * 1000); }
  if (!pide && !vieja) return urg;
  if (pide) c.remove('jor_bandeja_pide'); if (c.get('jor_bandeja')) return false;
  var antes = JORNADA_RAPIDA_; JORNADA_RAPIDA_ = false;
  try { jornadaBandeja_(); } finally { JORNADA_RAPIDA_ = antes; }
  return true;
}
/* Solo el nombre de pila; un número o un correo no es un nombre. */
function jornadaPila_(n) {
  var t = String(n || '').trim(); if (!t || /@|\d{4,}/.test(t)) return '';
  return t.split(/\s+/)[0].slice(0, 20);
}
/* Lo que ve cada administrador: el principal todo; los demás, sin lo personal ni los correos (bandejaPersonas_) y sin
   nada privado (la puerta única de privado.js: familia, esferas personales, la marca del principal). */
function jornadaPersonas_(adm) {
  var l = jornadaBandeja_().personas || [], ppal = esAdminPrincipal_(adm);
  return l.filter(function (p) { return ppal || (!p.per && !p.mail && (!p.conv || privadoPuedeVer_(adm, p.conv))); });
}

/* ── Urgencia: la lista fija de Juan. → [{ por, texto, id? }] (vacía = sin urgencia). Sin IA ni internet. ── */
function jornadaUrgencias_(adm, o) {
  o = o || {}; var out = [], ahora = Date.now();
  if (!adm || !adm.email) return out;
  /* 5 · Juan dijo «esto es urgente». */
  try { var u = JSON.parse(CacheService.getScriptCache().get('jor_urg_' + jornadaClave_(adm)) || 'null'); if (u && ahora - u.ts < JORNADA_URGENTE_H_ * 3600000) out.push({ por: 'juan', texto: 'lo que dijiste que es urgente: «' + u.t + '»' }); } catch (e) {}
  var personas = o.personas || jornadaPersonas_(adm), hoy = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd');
  /* 1 · Un huésped lleva más de 15 min esperando respuesta (nadie le contestó), en las últimas 6 h. */
  personas.filter(function (p) { return p.c === 'huesped' && p.e === 'nuevo' && p.m > JORNADA_ESPERA_MIN_ && p.m <= JORNADA_ESPERA_MAX_MIN_; }).slice(0, 2).forEach(function (p) {
    out.push({ por: 'espera', conv: p.conv, texto: (p.n || 'un huésped') + (p.ap ? ' (' + p.ap + ')' : '') + ' espera respuesta hace ' + jornadaMin_(p.m) });
  });
  /* 2 y 3 · Tarjetas abiertas de nivel 1 y la limpieza (Red de salidas): lo lento, de su copia (jornadaUrgLentas_). */
  var le = jornadaUrgLentas_(adm, o);
  (le.n1 || []).concat(le.limp || []).forEach(function (x) { out.push(x); });
  /* 3 · La llegada de hoy sin limpieza o sin código (un caso de código o limpieza de una reserva que entra hoy). */
  personas.filter(function (p) { return p.c === 'huesped' && p.ci === hoy && p.k === 'toca' && /c[oó]digo|acceso|limpi|sucio/i.test(p.rz + ' ' + (p.dec ? 'decision' : '')); }).slice(0, 1).forEach(function (p) {
    out.push({ por: 'llegada', conv: p.conv, texto: (p.n || 'un huésped') + (p.ap ? ' (' + p.ap + ')' : '') + ' llega hoy y falta el código o la limpieza' });
  });
  /* 4 · Un sistema caído: el cupo de Google se acabó (de la copia), o lo marcó el robot (jornada_caido). */
  if (le.cupo) out.push({ por: 'sistema', texto: 'Google cortó el cupo del Hub' });
  try { var cd = JSON.parse(PropertiesService.getScriptProperties().getProperty('JORNADA_CAIDO') || 'null'); if (cd && cd.hasta > ahora) out.push({ por: 'sistema', texto: String(cd.que || 'un sistema está caído').slice(0, 80) }); } catch (e) {}
  return out;
}
/* ── Lo lento de la Urgencia, con copia (guardia 4-dic-2026, pedido pc1796420822432, parte 2 de «Alma se queda callada») ──
   i_j_urg tardaba 8,3 s en la ficha de antemano (21:25 y 21:34 UTC) y la Jornada también corre en el turno de la calle:
   las tarjetas de Pendientes (pendFilas_, una lectura de hoja) y el nivel del cupo (cupoNivel_: con su caché de 5 min
   vencida lee miles de filas y les pregunta a las otras apps). Igual que la bandeja (#1243): una copia de 2 min por
   administrador y otra de respaldo de 30 min; en voz (la ficha o un turno con plazo) se usa la de respaldo y la pasada la
   renueva (jornadaUrgRefrescar_). En voz el cupo sale solo de su caché: sin ella no enciende Urgencia (no se espera por él).
   Lo de Juan («esto es urgente»), la bandeja y JORNADA_CAIDO siguen al momento. o.pends (quien ya las leyó): sin copia.
   → { t, n1: [...], limp: [...], cupo: bool } */
function jornadaUrgClave_(adm) { return 'jor_urgl_' + jornadaClave_(adm); }
function jornadaUrgLentas_(adm, o) {
  o = o || {};
  if (o.pends) return jornadaUrgLentasArmar_(adm, o.pends, false);
  var c = CacheService.getScriptCache(), k = jornadaUrgClave_(adm), v = null, voz = jornadaEnVoz_();
  try { v = JSON.parse(c.get(k) || 'null'); } catch (e) {}
  if (v) return v;
  if (voz) {
    var r = null; try { r = JSON.parse(c.get(k + '_r') || 'null'); } catch (e) {}
    if (r && r.t > Date.now() - JORNADA_RESPALDO_S_ * 1000) { JORNADA_RESPALDO_USO_ = true; jornadaUrgPedir_(c, adm); return r; }
    jornadaUrgPedir_(c, adm); JORNADA_SIN_COPIA_ = true;   // sin copia no se lee en vivo (guardia 7-dic-2026, parte 2)
    return { t: 0, n1: [], limp: [], cupo: jornadaCupoAgotado_(true) };
  }
  var pends; try { pends = pendFilas_(); } catch (e) { pends = []; }
  var out = jornadaUrgLentasArmar_(adm, pends, voz);
  try { var js = JSON.stringify(out); c.put(k, js, JORNADA_CACHE_S_); c.put(k + '_r', js, JORNADA_RESPALDO_S_); } catch (e) {}
  return out;
}
function jornadaUrgLentasArmar_(adm, pends, soloCache) {
  var ahora = Date.now(), out = { t: ahora, n1: [], limp: [], cupo: false };
  var urgOrig = typeof CALLE_ORIGEN_URGENTE_ !== 'undefined' ? CALLE_ORIGEN_URGENTE_ : ['rojo', 'escalado', 'promesa'];
  var vivas = (pends || []).filter(function (x) { return x.tipo === 'atencion' && String(x.estado) === 'abierto' && String(x.email).toLowerCase() === String(adm.email).toLowerCase() && pendVivo_(x, ahora); });
  if (typeof vigFiltrar_ === 'function' && vivas.length) { try { vivas = vigFiltrar_('pendiente', vivas, { seco: true }); } catch (e) {} }
  var hoy = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd');
  vivas = vivas.filter(function (x) { return !jornadaCodigoFuturo_(x, hoy); });   // el código de mañana sin cargar nunca es Urgencia
  vivas.filter(function (x) { return urgOrig.indexOf(String(x.origen)) >= 0; }).slice(0, 2).forEach(function (x) { out.n1.push({ por: 'nivel1', id: String(x.id), texto: String(x.titulo || x.resumen || '').slice(0, 90) }); });
  vivas.filter(function (x) { return String(x.origen) === 'red_salidas' && ahora - x.ts < 24 * 3600000; }).slice(0, 1).forEach(function (x) { out.limp.push({ por: 'limpieza', id: String(x.id), texto: String(x.titulo || x.resumen || '').slice(0, 90) }); });
  out.cupo = jornadaCupoAgotado_(soloCache);
  return out;
}
/* ── El código de mañana sin cargar nunca es Urgencia (Juan, 5-dic-2026, pedidos pc1796462050706 y pc1796462110697, #1329:
   «una limpieza sin códigos del día de mañana nunca debe ser considerada como urgente… eso es cuando no se tiene código,
   es decir, que el administrador no ha puesto el código. Eso es lo que no es urgente. La limpieza, sí.»). Una tarjeta de
   una limpieza que habla del código (el que falta, sin cargar) con fecha después de hoy queda en Pendientes con su
   notificación, pero no enciende Urgencia. La limpieza que falta (la Red de salidas: salida sin limpieza confirmada), de
   hoy o de mañana, sí la enciende (#1330 la había quitado para mañana; este ajuste la devuelve).
   La fecha: la primera AAAA-MM-DD de la tarjeta; sin fecha, si el título dice «Mañana», el día siguiente al que se creó.
   Sin fecha ni «Mañana», cuenta como siempre. → true si es el código de una limpieza de un día futuro. */
function jornadaCodigoFuturo_(x, hoy) {
  if (!x) return false;
  var txt = [x.titulo, x.resumen, x.detalle].map(function (t) { return String(t || ''); }).join(' \n ');
  if (!/limpi/i.test(txt) || !/c[oó]digo/i.test(txt) || /sin limpieza/i.test(txt)) return false;
  var f = /\b(\d{4}-\d{2}-\d{2})\b/.exec(txt), fecha = f ? f[1] : '';
  if (!fecha && /^\s*ma[nñ]ana\b/i.test(String(x.titulo || '')) && Number(x.ts)) fecha = Utilities.formatDate(new Date(Number(x.ts) + 24 * 3600000), CFG.TZ, 'yyyy-MM-dd');
  return !!fecha && fecha > hoy;
}
/* ¿Google cortó el cupo? Fuera de la voz, cupoNivel_ (puede leer y preguntar); en voz, solo lo que ya está en la caché. */
function jornadaCupoAgotado_(soloCache) {
  if (!soloCache) { try { return typeof cupoNivel_ === 'function' && cupoEsAgotado_(cupoNivel_()); } catch (e) { return false; } }
  try {
    var c = CacheService.getScriptCache(); if (c.get('cupo_agotado')) return true;
    var n = typeof CUPO_MEMO_ !== 'undefined' && CUPO_MEMO_ ? CUPO_MEMO_ : JSON.parse(c.get('cupo_nivel') || 'null');
    return cupoEsAgotado_(n);   // sin comparar .nivel suelto: Decisión 133 (docs/decisiones/133-reserva-de-huespedes-y-fondo-en-github.md)
  } catch (e) { return false; }
}
/* La voz usó la copia de respaldo: la pasada la renueva (la lista de quiénes, sin correos: solo su clave). */
function jornadaUrgPedir_(c, adm) {
  try { var l = JSON.parse(c.get('jor_urg_pide') || '[]') || [], k = jornadaClave_(adm); if (l.indexOf(k) < 0) l.push(k); c.put('jor_urg_pide', JSON.stringify(l.slice(-10)), JORNADA_RESPALDO_S_); } catch (e) {}
}
/* La pasada (jornadaBandejaRefrescar_): rehace la copia de cada administrador cuya voz usó la de respaldo; con la app
   abierta, también la del principal antes de que venza (JORNADA_RENUEVA_S_). → cuántas */
function jornadaUrgRefrescar_(c) {
  var l = []; try { l = JSON.parse(c.get('jor_urg_pide') || '[]') || []; } catch (e) {}
  if (c.get('vc_app_abierta')) {
    try {
      var pp = typeof chatPrincipal_ === 'function' ? chatPrincipal_() : null, rp = pp ? JSON.parse(c.get(jornadaUrgClave_(pp) + '_r') || 'null') : null;
      if (pp && pp.email && (!rp || !(rp.t > Date.now() - JORNADA_RENUEVA_S_ * 1000)) && l.indexOf(jornadaClave_(pp)) < 0) l.push(jornadaClave_(pp));
    } catch (e) {}
  }
  if (!l.length) return 0;
  c.remove('jor_urg_pide');
  var antes = JORNADA_RAPIDA_, n = 0; JORNADA_RAPIDA_ = false;
  try {
    (adminsOp_() || []).forEach(function (a) {
      if (!a || !a.email || l.indexOf(jornadaClave_(a)) < 0) return;
      try { c.remove(jornadaUrgClave_(a)); jornadaUrgLentas_(a, {}); n++; } catch (e) { console.error('jornadaUrgRefrescar_: ' + e); }
    });
  } finally { JORNADA_RAPIDA_ = antes; }
  return n;
}
function jornadaMin_(m) { m = Math.round(m); return m < 120 ? m + ' min' : Math.round(m / 60) + ' h'; }

/* ── AHORA: el mood (Urgencia le gana) o la fase, con su objetivo, ritmo y qué cuenta como terminado. ── */
function jornadaAhora_(adm, o) {
  o = o || {};
  var f = o.fase || jornadaFase_(adm), urg = o.urgencias || jornadaUrgencias_(adm, o), m = urg.length ? JORNADA_URGENCIA_ : f;
  return { mood: urg.length ? 'urgencia' : f.fase, nombre: m.nombre, objetivo: urg.length ? m.objetivo + ': ' + urg[0].texto : m.objetivo, ritmo: m.ritmo, terminado: m.terminado, urgencias: urg, fase: f };
}
function jornadaAhoraLinea_(a) {
  return 'AHORA: ' + a.nombre + (a.mood === 'urgencia' ? ' (en ' + a.fase.nombre.toLowerCase() + ')' : '') + ' · objetivo: ' + a.objetivo + ' · ritmo: ' + a.ritmo + ' · terminado: ' + a.terminado + '.';
}

/* ── La Conversación del día: lo de hoy de su chat (todos los canales), en su zona. ── */
var JORNADA_MEMO_ = {};
function jornadaHoyFilas_(adm, f) {
  var k = adm.email + '|' + f.dia; if (JORNADA_MEMO_[k]) return JORNADA_MEMO_[k];
  /* Guardia 29-dic-2026 (Hub #2357): solo las columnas que usa la jornada (ts, de, canal, texto, id), sin la superficie ui. */
  var filas = []; /* Sin lo de su iPhone. Decisión 260 (docs/decisiones/260-alma-busca-en-tu-telefono.md) */ try { filas = telbSinHallado_(opFilas_(adm.email, 120, true)); } catch (e) { console.error('jornadaHoyFilas_: ' + e); }
  var hoy = filas.filter(function (m) { return String(m.texto || '').trim() && Utilities.formatDate(new Date(m.ts), f.zona, 'yyyy-MM-dd') === f.dia; });
  JORNADA_MEMO_[k] = { hoy: hoy, todas: filas };
  return JORNADA_MEMO_[k];
}
/* Lo último de cada canal hoy: una línea por canal (la más reciente), con su hora y la marca «sin verificar». */
function jornadaPorCanal_(adm, f, filas, nom) {
  var ult = {};
  filas.forEach(function (m) { if (m.canal && m.canal !== 'segundo_plano') ult[m.canal] = m; });
  return Object.keys(ult).sort(function (a, b) { return Date.parse(ult[b].ts) - Date.parse(ult[a].ts); }).slice(0, 4).map(function (c) {
    var m = ult[c]; return '· ' + (JORNADA_CANAL_[c] || c) + ' ' + Utilities.formatDate(new Date(m.ts), f.zona, 'HH:mm') + ' · ' + ctxLinea_(m, nom).slice(0, 120);
  });
}
/* Los temas de hoy (temas.js): solo los suyos, abiertos y que se movieron hoy. */
function jornadaTemas_(adm, f) {
  try {
    return temaFilas_().filter(function (t) { return t.admin === adm.email && t.estado === 'abierto' && Utilities.formatDate(new Date(t.actualizado || t.creado), f.zona, 'yyyy-MM-dd') === f.dia; })
      .slice(-4).reverse().map(function (t) { return temaNombre_(t).slice(0, 50); });
  } catch (e) { return []; }
}
/* Con otros: lo que Alma habla con huéspedes, equipo y socios que toca a este administrador. ≤ JORNADA_OTROS_MAX_. */
var JORNADA_CARRIL_ = { toca: 'espera tu sí', alma: 'Alma lo lleva', espera: 'esperando su respuesta' };
function jornadaOtros_(adm, personas) {
  var l = (personas || jornadaPersonas_(adm)).slice().sort(function (a, b) { return (a.pr - b.pr) || (b.m - a.m); });
  var t = '', n = 0;
  l.forEach(function (p) {
    var x = (p.n || (p.c === 'huesped' ? 'Huésped' : 'Contacto')) + (p.ap ? ' (' + p.ap + ')' : '') + ' · ' + (JORNADA_CARRIL_[p.k] || p.k) + (p.k === 'toca' && p.rz ? ', ' + p.rz.toLowerCase() : '');
    if ((t + x).length + 3 > JORNADA_OTROS_MAX_) return;
    t += (t ? ' | ' : '') + x; n++;
  });
  return { texto: t, n: n, total: l.length };
}

/* ── El resumen vivo del día (modelo barato, a lo mucho 1 vez por hora y solo con algo nuevo). ── */
function jornadaDiaLeer_(adm) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('JOR_DIA_' + jornadaClave_(adm)) || 'null'); } catch (e) { return null; } }
function jornadaResumir_(adm, o) {
  o = o || {}; if (!adm || !adm.email) return null;
  var f = jornadaFase_(adm), d = jornadaDiaLeer_(adm) || {}, filas = jornadaHoyFilas_(adm, f).hoy, ahora = Date.now();
  if (!filas.length) return d.dia === f.dia ? d : null;
  var ultTs = Date.parse(filas[filas.length - 1].ts) || 0;
  if (!o.forzar && d.dia === f.dia && (ultTs <= (d.t || 0) || ahora - (d.h || 0) < JORNADA_RESUMEN_MIN_ * 60000)) return d;
  var nom = String(adm.nombre || '').split(/\s+/)[0] || 'Él';
  var lineas = ctxFilas_(filas).slice(-40).map(function (m) { return '[' + (JORNADA_CANAL_[m.canal] || m.canal) + ' ' + Utilities.formatDate(new Date(m.ts), f.zona, 'HH:mm') + '] ' + ctxLinea_(m, nom); });
  USO_REF_ = 'jornada';
  var r = '';
  try {
    r = String(claude_(CFG.MODELO_CLASIFICADOR, 220, JSON.stringify({
      rol: 'Llevas la memoria del día de un administrador de Spacio AM con su asistente Alma.',
      tarea: 'Resume de qué hablaron hoy y qué quedó, en 3 a 5 líneas cortas que empiezan con «·».',
      contexto: 'Son todos sus mensajes de hoy con Alma, por cualquier canal (WhatsApp, llamadas, app, Modo calle).',
      restricciones: ['Sin teléfonos, correos, códigos ni datos de salud.', 'Un nombre que dictó él va con «(sin verificar)».', 'Nada que no esté en los mensajes.', 'Máximo 420 caracteres en total.'],
      formato_de_respuesta: 'Solo las líneas, sin título.'
    }), lineas.join('\n').slice(-6000), 0, undefined, undefined, 'redactar') || '').replace(/\r/g, '').trim();
  } catch (e) { console.error('jornadaResumir_: ' + e); }
  if (typeof ctxSinNombres_ === 'function') r = ctxSinNombres_(r);
  r = r.replace(/\+?\d[\d\s().-]{7,}\d/g, '').slice(0, 450);
  if (!r) return d.dia === f.dia ? d : null;
  var nuevo = { dia: f.dia, t: ultTs, h: ahora, hora: f.hora, r: r };
  try { PropertiesService.getScriptProperties().setProperty('JOR_DIA_' + jornadaClave_(adm), JSON.stringify(nuevo)); } catch (e) {}
  return nuevo;
}
/* La rutina de cada hora: el resumen de cada administrador que habló hoy (sin disparador nuevo). */
function jornadaRutina_(hasta) {
  if (!jornadaOn_()) return 0;
  var n = 0; try { cupoFuncion_('Jornada'); } catch (e) {}
  (adminsOp_() || []).forEach(function (a) {
    if (Date.now() > (hasta || Infinity)) return;
    try { var d0 = jornadaDiaLeer_(a), d1 = jornadaResumir_(a); if (d1 && (!d0 || d1.h !== d0.h)) n++; } catch (e) { console.error('jornadaRutina_ ' + a.nombre + ': ' + e); }
  });
  try { jornadaMedirGuardar_(1); } catch (e) { console.error('jornadaMedirGuardar_: ' + e); }
  return n;
}

/* ── La ficha (≤ JORNADA_FICHA_MAX_) → { texto, partes: { dia, otros, reciente }, ahora } ──
   o: { canal, sinHora (el Hub chico: su paquete no cambia cada minuto), texto (lo que dijo en este turno), chat (el canal
   del turno del chat: su conversación ya va en los mensajes, así que ni su canal ni lo reciente se repiten) } */
function jornadaFicha_(adm, o) {
  o = o || {}; if (!adm || !adm.email || !jornadaOn_()) return null;
  /* Cada parte, medida en o.pasos (la ficha de la llamada: i_j_bandeja, i_j_urg, i_j_filas, i_j_dia, i_j_temas, i_j_respaldo,
     i_j_sin: salió sin la copia de la bandeja o de las tarjetas). */
  var P = o.pasos || null, mide = function (k, fn) { if (!P) return fn(); var t = Date.now(); try { return fn(); } finally { P['j_' + k] = (P['j_' + k] || 0) + Date.now() - t; } };
  JORNADA_RESPALDO_USO_ = false; JORNADA_SIN_COPIA_ = false;
  if (o.texto) jornadaOir_(adm, o.texto);
  var f = jornadaFase_(adm), personas = mide('bandeja', function () { return jornadaPersonas_(adm); }), a = mide('urg', function () { return jornadaAhora_(adm, { fase: f, personas: personas }); });
  if (P && JORNADA_RESPALDO_USO_) P.j_respaldo = 1;
  if (P && JORNADA_SIN_COPIA_) P.j_sin = 1;
  var nom = String(adm.nombre || '').trim().split(/\s+/)[0] || 'Él', d = mide('filas', function () { return jornadaHoyFilas_(adm, f); }), hoy = d.hoy, ahora = Date.now();
  /* Guardia 29-dic-2026 (Hub #2357): con i_j_filas lento, cuántas filas leyó (i_j_leidas) y si tuvo que ir hondo (i_j_hondo, hasta 3000). */
  if (P && OP_FILAS_ULT_ && P.j_filas > 1500) { P.j_leidas = OP_FILAS_ULT_.leidas; if (OP_FILAS_ULT_.hondo) P.j_hondo = 1; }
  var dia = mide('dia', function () { return jornadaDiaLeer_(adm); }); if (dia && dia.dia !== f.dia) dia = null;
  var ult = hoy.length ? hoy[hoy.length - 1] : null, hace = ult ? Math.max(1, Math.round((ahora - Date.parse(ult.ts)) / 60000)) : 0;
  var previo = d.todas.filter(function (m) { return m.de === 'yo'; }).pop(), sinHablarH = previo ? (ahora - Date.parse(previo.ts)) / 3600000 : 99;
  var primero = f.h >= JORNADA_PRIMERO_H_ && sinHablarH >= JORNADA_PRIMERO_H_;
  var L = [];
  if (!o.chat) L.push('CONVERSACIÓN DEL DÍA (una sola por todos tus canales con ' + nom + '):');
  L.push(jornadaAhoraLinea_(a));
  if (!o.sinHora && !o.chat) L.push(jornadaHoraLinea_(f, primero));
  if (dia && dia.r) L.push('RESUMEN DE HOY (de las ' + dia.hora + ', sin verificar):\n' + dia.r);
  var pc = jornadaPorCanal_(adm, f, hoy.filter(function (m) { return !o.chat || m.canal !== o.chat; }), nom); if (pc.length) L.push('LO ÚLTIMO DE CADA CANAL HOY:\n' + pc.join('\n'));
  var tm = mide('temas', function () { return jornadaTemas_(adm, f); }); if (tm.length) L.push('TEMAS DE HOY: ' + tm.join(' · ') + '.');
  var ot = jornadaOtros_(adm, personas); if (ot.texto) L.push('CON OTROS (lo que Alma lleva con huéspedes, equipo y socios; dilo solo si pregunta cómo va todo o si es la urgencia): ' + ot.texto + (ot.total > ot.n ? ' (y ' + (ot.total - ot.n) + ' más)' : '') + '.');
  /* Volvió a hablar enseguida (la llamada se cortó): sus últimas líneas, para seguir donde quedaron. */
  var reciente = false;
  if (ult && hace <= ctxSaludoMin_() && !o.chat) {
    var rec = ctxFilas_(hoy.slice(-12)).slice(-6).map(function (m) { return '[' + (JORNADA_CANAL_[m.canal] || m.canal).toLowerCase() + ' · ' + Utilities.formatDate(new Date(m.ts), f.zona, 'HH:mm') + '] ' + ctxLinea_(m, nom); });
    L.push('CONTEXTO RECIENTE (hace ' + hace + ' min' + (ult.canal === 'llamada' ? ', una llamada que terminó o se cortó' : '') + '; ESTÁ VOLVIENDO A HABLAR: no te presentes otra vez y sigue donde quedaron si él sigue):\n' + rec.join('\n'));
    reciente = true;
  }
  if (pc.length || (dia && dia.r) || reciente) L.push(CTX_SIN_VERIFICAR_);
  var t = '', out = [];
  /* Lo más útil primero; lo que no cabe se queda afuera entero (nunca a medias). */
  L.forEach(function (x) { if ((t + '\n' + x).length <= JORNADA_FICHA_MAX_) { out.push(x); t = out.join('\n'); } });
  return { texto: '\n\n' + t, ahora: a, fase: f, partes: { dia: !!(dia && dia.r) || pc.length > 0 || tm.length > 0, otros: !!ot.texto, reciente: reciente, primero: primero } };
}

/* La línea de la hora (también la pone al día la ficha guardada de la llamada, fichacache.js). */
function jornadaHoraLinea_(f, primero) {
  return 'HORA: ' + f.hora + (f.gt ? ' en Guatemala' : ' en ' + jornadaZonaNombre_(f.zona) + ' (su zona) · ' + f.hora_gt + ' en Guatemala') + '.' + (primero ? ' Es su primer contacto del día.' : '');
}

/* ── Medición: cada inicio de interacción deja su marca (una cuenta por día, en su zona). ── */
function jornadaMarcar_(adm, canal, ficha) {
  if (!adm || !adm.email || !ficha) return;
  try {
    var P = PropertiesService.getScriptProperties(), k = 'JOR_CUENTA_' + jornadaClave_(adm), c = {}; try { c = JSON.parse(P.getProperty(k) || '{}') || {}; } catch (e) {}
    var dia = ficha.fase.dia, x = c[dia] || (c[dia] = { n: 0, dia: 0, otros: 0, urg: 0, canales: {} });
    x.n++; if (ficha.partes.dia) x.dia++; if (ficha.partes.otros) x.otros++; if (ficha.ahora.mood === 'urgencia') x.urg++;
    x.canales[canal] = (x.canales[canal] || 0) + 1;
    var dias = Object.keys(c).sort(); while (dias.length > JORNADA_CUENTA_DIAS_) delete c[dias.shift()];
    P.setProperty(k, JSON.stringify(c));
  } catch (e) { console.error('jornadaMarcar_: ' + e); }
}
/* ¿Este mensaje empieza una interacción? (previos: su chat; nada de ese canal en los últimos JORNADA_INTERACCION_MIN_) */
function jornadaEmpieza_(previos, canal) {
  var corte = Date.now() - JORNADA_INTERACCION_MIN_ * 60000;
  return !(previos || []).some(function (m) { return m.canal === canal && Date.parse(m.ts) >= corte; });
}
/* El chat (opAgente_): la ficha del día en cada turno y la marca solo al empezar una interacción. → texto o '' */
function jornadaTurno_(adm, texto, canal, previos) {
  if (!adm || !adm.email || canal === 'segundo_plano') return '';
  var fi = jornadaFicha_(adm, { canal: canal, texto: texto, chat: canal === 'llamada' ? '' : canal }); if (!fi) return '';
  if (canal !== 'llamada' && jornadaEmpieza_(previos, canal)) jornadaMarcar_(adm, canal, fi);   // la llamada ya se contó al empezar (vozInicio_)
  return fi.texto;
}

/* ── jornada_medir: por día, de su chat (ALMA_OPERATIVO), más las marcas. Una interacción es una llamada (por su
   conversación) o los mensajes de un canal sin un hueco de más de JORNADA_INTERACCION_MIN_. ── */
var JORNADA_MEDIDA_CAB_ = ['dia', 'admin', 'interacciones', 'con_otra_antes', 'dentro_60', 'mas_60_mismo_dia', 'con_conversacion_del_dia', 'con_otros', 'saludo_generico', 'urgencia', 'canales', 'medido'];
function jornadaInteracciones_(filas, zona) {
  var out = [], abierta = {};
  filas.slice().sort(function (a, b) { return Date.parse(a.ts) - Date.parse(b.ts); }).forEach(function (m) {
    if (m.canal === 'segundo_plano') return;
    var t = Date.parse(m.ts); if (!t) return;
    var llam = /^opl(.+)_\d+$/.exec(String(m.id || '')), clave = llam ? 'll:' + llam[1] : m.canal;
    var x = abierta[clave];
    if (!x || (!llam && t - x.fin > JORNADA_INTERACCION_MIN_ * 60000)) {
      if (m.de !== 'yo' && !llam) return;   // lo que Alma escribe sola no abre una interacción
      x = abierta[clave] = { canal: m.canal, ini: t, fin: t, dia: Utilities.formatDate(new Date(t), zona, 'yyyy-MM-dd'), primeraAlma: '' };
      out.push(x);
    }
    x.fin = Math.max(x.fin, t);
    if (m.de !== 'yo' && !x.primeraAlma && !/^📞/.test(String(m.texto))) x.primeraAlma = String(m.texto || '').slice(0, 200);
  });
  return out;
}
function jornadaMedir_(adm, dias) {
  dias = Math.max(1, Math.min(14, Number(dias) || 2));
  var zona = jornadaZona_(adm), hoy = Utilities.formatDate(new Date(), zona, 'yyyy-MM-dd'), filas = [];
  try { filas = opFilas_(adm.email, 1500); } catch (e) {}
  var ints = jornadaInteracciones_(filas, zona), cuenta = {};
  try { cuenta = JSON.parse(PropertiesService.getScriptProperties().getProperty('JOR_CUENTA_' + jornadaClave_(adm)) || '{}') || {}; } catch (e) {}
  var lista = [];
  for (var i = dias; i >= 1; i--) lista.push(Utilities.formatDate(new Date(Date.now() - i * 86400000), zona, 'yyyy-MM-dd'));
  lista.push(hoy);
  return lista.map(function (dia) {
    var del = ints.filter(function (x) { return x.dia === dia; }), r = { dia: dia, admin: String(adm.nombre || '').split(/\s+/)[0], interacciones: del.length, con_otra_antes: 0, dentro_60: 0, mas_60_mismo_dia: 0, saludo_generico: 0, canales: {} };
    del.forEach(function (x, j) {
      r.canales[x.canal] = (r.canales[x.canal] || 0) + 1;
      if (JORNADA_GENERICO_RX_.test(x.primeraAlma)) r.saludo_generico++;
      var antes = del.slice(0, j).filter(function (y) { return y.fin <= x.ini; }); if (!antes.length) return;
      r.con_otra_antes++;
      var cerca = antes.some(function (y) { return x.ini - y.fin <= 60 * 60000; });
      if (cerca) r.dentro_60++; else r.mas_60_mismo_dia++;
    });
    var c = cuenta[dia] || {};
    r.con_conversacion_del_dia = c.dia || 0; r.con_otros = c.otros || 0; r.urgencia = c.urg || 0; r.marcas = c.n || 0;
    return r;
  });
}
/* Robot jornada_medir { dias, guardar }: los números (sin textos) y, con guardar, las filas en JORNADA_MEDIDA. */
function jornadaMedirRobot_(b) {
  b = b || {};
  var adms = b.todos ? adminsOp_() : [chatPrincipal_()].filter(Boolean), out = [];
  adms.forEach(function (a) { jornadaMedir_(a, b.dias).forEach(function (r) { out.push(r); }); });
  if (b.guardar) jornadaMedidaEscribir_(out);
  return { ok: true, linea_base: 'Antes de la Jornada (23 y 24-nov-2026): 0 de 12 interacciones arrancaron con el contexto del día.', dias: out };
}
function jornadaMedidaEscribir_(filas) {
  if (!filas.length) return 0;
  var sh = hojaCrear_('JORNADA_MEDIDA', JORNADA_MEDIDA_CAB_), n = sh.getLastRow(), v = n >= 2 ? sh.getRange(2, 1, n - 1, 2).getDisplayValues() : [], idx = {};
  v.forEach(function (r, i) { idx[r[0] + '|' + r[1]] = i + 2; });
  var ahora = new Date().toISOString();
  filas.forEach(function (r) {
    var fila = [r.dia, r.admin, r.interacciones, r.con_otra_antes, r.dentro_60, r.mas_60_mismo_dia, r.con_conversacion_del_dia, r.con_otros, r.saludo_generico, r.urgencia, JSON.stringify(r.canales), ahora];
    var en = idx[r.dia + '|' + r.admin];
    if (en) sh.getRange(en, 1, 1, fila.length).setValues(celdaSegura_([fila], true)); else { sh.appendRow(celdaSegura_(fila)); idx[r.dia + '|' + r.admin] = sh.getLastRow(); }
  });
  return filas.length;
}
/* Una vez al día (la primera vuelta de la rutina de cada hora después de medianoche): la fila de ayer de cada administrador. */
function jornadaMedirGuardar_(dias) {
  var P = PropertiesService.getScriptProperties(), hoy = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd');
  if (P.getProperty('JORNADA_MEDIDA_DIA') === hoy) return 0;
  var out = []; (adminsOp_() || []).forEach(function (a) { jornadaMedir_(a, dias || 1).forEach(function (r) { if (r.interacciones) out.push(r); }); });
  var n = jornadaMedidaEscribir_(out);
  P.setProperty('JORNADA_MEDIDA_DIA', hoy);
  return n;
}

/* ── Robots ── */
/* jornada_estado { email?, ficha? }: la fase, el mood y AHORA de cada administrador (o de uno), su hora y la de Guatemala,
   y, con ficha, el tamaño de su Conversación del día (sin textos de personas). */
function jornadaEstadoRobot_(b) {
  b = b || {};
  var adms = b.email ? [adminPorEmail_(b.email)].filter(Boolean) : adminsOp_();
  return { ok: true, on: jornadaOn_(), pico_gt: JORNADA_PICO_GT_, descanso: JORNADA_DESCANSO_, admins: adms.map(function (a) {
    var f = jornadaFase_(a, b.ms ? Number(b.ms) : 0), ah = jornadaAhora_(a, { fase: f });
    var r = { nombre: String(a.nombre || '').split(/\s+/)[0], principal: !!a.principal, zona: f.zona, hora: f.hora, hora_gt: f.hora_gt, fase: f.fase, mood: ah.mood,
      urgencias: ah.urgencias.map(function (u) { return u.por; }), ahora: jornadaAhoraLinea_(ah) };
    if (b.ficha) { var fi = jornadaFicha_(a, {}); r.ficha = fi ? { largo: fi.texto.length, partes: fi.partes } : null; var d = jornadaDiaLeer_(a); r.resumen_de = d ? d.dia + ' ' + d.hora : ''; }
    return r;
  }) };
}
/* dia_ver { email?, resumir }: la Conversación del día del principal tal como la recibe un canal (para revisarla). */
function jornadaDiaRobot_(b) {
  b = b || {}; var a = b.email ? adminPorEmail_(b.email) : chatPrincipal_(); if (!a) return { ok: false, error: 'sin administrador' };
  if (b.resumir) jornadaResumir_(a, { forzar: true });
  var fi = jornadaFicha_(a, {}); return { ok: true, ficha: fi ? fi.texto.trim() : '', largo: fi ? fi.texto.length : 0, partes: fi ? fi.partes : null };
}
/* jornada_caido { que, horas }: marca un sistema caído (enciende Urgencia) o lo apaga sin «que». */
function jornadaCaido_(b) {
  b = b || {}; var P = PropertiesService.getScriptProperties();
  if (!b.que) { P.deleteProperty('JORNADA_CAIDO'); return { ok: true, caido: false }; }
  P.setProperty('JORNADA_CAIDO', JSON.stringify({ que: String(b.que).slice(0, 80), hasta: Date.now() + Math.min(24, Number(b.horas) || 6) * 3600000 }));
  return { ok: true, caido: true };
}
