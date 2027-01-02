/* ═══ 15 · ALMA VOZ (ElevenLabs) ════════════════════════════════════════════════════════════════
   El agente de voz «Alma» de ElevenLabs atiende las llamadas (WhatsApp por SIP y, más adelante, teléfono).
   Su system prompt ya define cómo habla y cómo valida; aquí viven sus herramientas, con el mismo cerebro
   de datos que ALMA por mensajes (reservas, bandeja, WhatsApp vinculado, ficha de la propiedad):

     lookup_reservation  → ubica y valida la reserva (por el número que llama, código, o nombre + fecha)
     property_info       → ficha de la propiedad, solo de una reserva vigente (sin códigos de cerradura)
     post-call webhook   → cada llamada terminada aparece en «Mensajes» del Hub, como cualquier conversación

   URL (Server tool o post-call webhook, POST con JSON):
       https://script.google.com/macros/s/<despliegue del Hub>/exec?voz=1&k=<LLAVE_VOZ>&h=<herramienta>
   La llave solo vive en ElevenLabs; aquí se guarda su huella SHA-256 (este código es público).
   ═══════════════════════════════════════════════════════════════════════════════════════════════ */
var VOZ_HASH_ = '4dedaf0c70ab1f199064dc935b16a00f3419183628540516a52d48b16e53d44a';

function vozApi_(e, body) {
  var p = (e && e.parameter) || {};
  var k = String(p.k || body.k || '');
  var h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, k, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
  if (h !== VOZ_HASH_) return json_({ ok: false, error: 'llave' });
  var herr = String(p.h || body.herramienta || (body.type === 'post_call_transcription' ? 'postcall' : '')).toLowerCase();
  VOZ_T0_ = Date.now(); VOZ_MS_ = null;
  try {
    var out;
    vozLineaGuardia_(body, herr);   // línea sin confianza: sin número de quien llama, nadie queda identificado (vozlinea.js; Decisión 171 (docs/decisiones/171-linea-sin-confianza.md))
    vozWebIdentificar_(body);   // llamada desde el botón de Alma del Hub: sin número, se reconoce por su conversación
    if (herr === 'lookup_reservation') out = vozLookup_(body);
    else if (herr === 'property_info') out = vozPropertyInfo_(body);
    else if (herr === 'postcall') out = vozPostCall_(body);
    else if (herr === 'secretaria') out = vozSecretariaGuardada_(body);   // guardas del recorte (vozficha.js)
    else if (herr === 'enviar_confirmado') out = vozEnviarConfirmado_(body);
    else if (herr === 'a_mano') out = amanoVoz_(body);   // A la mano (amano.js): lo ya preparado, sin modelo
    else if (CLAUDIO_HERR_.indexOf(herr) >= 0) out = claudioHerramienta_(herr, body);   // Hablar con Claudio (claudio.js): solo el principal, por la firma de su conversación
    else if (herr === 'inicio') {
      out = vozSaludoTelefono_(vozInicio_(body)); VOZ_MS_ = out._pasos || null;   // en qué paso se fue el tiempo (guardia 25-nov-2026)
      vozTraza_(herr, body, { ok: true, found: out._tipo, error: out._pasos && out._pasos.tope ? 'tope' : '' });
      delete out._tipo; delete out._pasos; return json_(typeof secretosDatos_ === 'function' ? secretosDatos_(out) : out);
    }
    else out = { ok: false, error: 'herramienta desconocida: ' + herr };
    vozTraza_(herr, body, out);
    /* Lo que vuelve a ElevenLabs lo lee su IA: nada secreto (secretos.js). Decisión 081 (docs/decisiones/081-lo-de-ultron.md). */
    return json_(typeof secretosDatos_ === 'function' ? secretosDatos_(out) : out);
  } catch (err) {
    console.error('vozApi_: ' + (err.stack || err));
    vozTraza_(herr, body, { ok: false, error: String(err).slice(0, 120) });
    return json_({ ok: false, error: 'interno' });
  }
}

/* ── utilidades ─────────────────────────────────────────────────────────────────────────── */
function vozNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
function vozHoy_() { return Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd'); }
/* "Z10 - Airali - 1508" → "Zona 10 – Airali" (nunca el tercer segmento: número de apartamento). */
function vozZona_(nombre) {
  var seg = String(nombre || '').split(/\s+-\s+|\s+–\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
  if (!seg.length) return '';
  var z = seg[0].match(/^Z(\d+)$/i);
  return (z ? 'Zona ' + z[1] : seg[0]) + (seg[1] ? ' – ' + seg[1] : '');
}
function vozPrefijo_(nombre) { return String(nombre || '').split(/\s+-\s+/)[0].trim().toLowerCase(); }
function vozVigente_(ci, co, hoy) { return !!ci && !!co && sumarDias_(ci, -30) <= hoy && hoy <= sumarDias_(co, 1); }

function vozRespuesta_(r, metodo, hoy, rapido) {
  var ci = fecha_(r.checkin_date), co = fecha_(r.checkout_date);
  var out = { ok: true, found: true, verified: true, ambiguous: false, metodo: metodo, today: hoy,
    code: s_(r.code), guest_name: [s_(r.guest_first_name), s_(r.guest_last_name)].filter(Boolean).join(' '),
    check_in: ci, check_out: co, property: vozZona_(r.property_name), guests: s_(r.guest_count),
    form_status: (/complet/i.test(s_(r.status_form)) || (function () { try { return formsOk_().indexOf(s_(r.code).toUpperCase()) >= 0; } catch (e) { return false; } })()) ? 'completo' : 'pendiente',
    stay: hoy < ci ? 'antes_del_checkin' : hoy > co ? 'despues_del_checkout' : 'estadia_activa',
    momento: vozMomento_(hoy < ci ? 'antes_del_checkin' : hoy > co ? 'despues_del_checkout' : 'estadia_activa', ci, co) };   // A10 (vozficha.js)
  if (!vozReservaOk_(r, rapido)) { out.verified = false; out.reserva_confirmada = false; out.decir = 'La reserva no está confirmada: solo edificio, zona y políticas generales, nunca apartamento, WiFi, códigos ni dirección exacta. No pidas más datos para validarla.'; }   // Decisión 220 (docs/decisiones/220-refuerzos-de-privacidad.md)
  return out;
}

/* ── lookup_reservation ─────────────────────────────────────────────────────────────────── */
/* Quién llama. Fuente principal: Control de usuarios (todas sus pestañas), con nombre, rol y apps de cada persona.
   Respaldos: propietarios del Hub, técnicos de EPI, lista de escalamiento y WA_EQUIPO. WA_PRUEBA = equipo tratado como huésped. */
function vozUsuarioPorTel_(tel) {
  var k = fin8_(tel), c = CacheService.getScriptCache(), ck = 'vozusr_' + k, c0 = c.get(ck);
  if (c0) return c0 === '-' ? null : JSON.parse(c0);
  var norm = function (x) { return String(x || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var lleno = function (x) { var t = norm(x); return !!t && t !== 'no' && t !== 'false' && t !== '0'; };
  var hit = null;
  try {
    SpreadsheetApp.openById(SHEET_ACCESOS_ID).getSheets().forEach(function (sh) {
      if (hit) return;
      var v = sh.getDataRange().getDisplayValues(); if (v.length < 2) return;
      var cab = v[0].map(norm);
      var tels = cab.map(function (x, i) { return /^(telefono|telefonos|tel|celular|whatsapp|phone|movil)$/.test(x) ? i : -1; }).filter(function (i) { return i >= 0; });
      if (!tels.length) return;
      var cn = cab.findIndex(function (x) { return /^(nombre|name|primer_nombre)$/.test(x); }), cr = cab.findIndex(function (x) { return /^(rol|role|perfil|tipo_usuario|tipo)$/.test(x); });
      var cEst = cab.findIndex(function (x) { return /^(estado|activo|active)$/.test(x); });
      v.slice(1).forEach(function (r) {
        if (hit || (cEst >= 0 && /inactiv|baja|bloque|suspend|^no$|false/.test(norm(r[cEst])))) return;
        if (!tels.some(function (i) { return telsDe_(r[i]).some(function (t) { return fin8_(t) === k; }); })) return;
        var apps = {}; cab.forEach(function (x, i) { var m = x.replace(/\s+/g, '_').match(/^perm_(.+)$/); if (m && lleno(r[i])) apps[m[1]] = String(r[i]).trim(); });
        var flagsSocio = cab.some(function (x, i) { return /^(es_)?(dueno|duenio|duena|socio|socia|propietario)$/.test(x) && /^(si|yes|true|x|1|verdadero)$/.test(norm(r[i])); });
        hit = { nombre: cn >= 0 ? String(r[cn]).trim() : '', rol: cr >= 0 ? String(r[cr]).trim() : '', apps: apps, socio: flagsSocio, hoja: sh.getName() };
      });
    });
  } catch (e) { console.error('vozUsuarioPorTel_: ' + e); }
  c.put(ck, hit ? JSON.stringify(hit) : '-', 1800);
  return hit;
}

function vozQuien_(tel) {
  if (!tel) return { tipo: 'externo' };
  var p = PropertiesService.getScriptProperties();
  if (String(p.getProperty('VOZ_INTERNOS') || '').split(/[\s,;]+/).some(function (n) { n = n.replace(/\D/g, ''); return n && fin8_(n) === fin8_(tel); })) return { tipo: 'registro' };
  var prueba = String(p.getProperty('WA_PRUEBA') || '').split(/[,;\s]+/).some(function (x) { return x && fin8_(x) === fin8_(tel); });
  if (prueba) return { tipo: 'externo' };
  var u = vozUsuarioPorTel_(tel), nombre = u && u.nombre ? u.nombre.split(' ')[0] : '';
  if (!nombre) { try { var esc = escalamiento_().filter(function (x) { return fin8_(x.telefono) === fin8_(tel); })[0]; if (esc && esc.nombre) nombre = String(esc.nombre).split(' ')[0]; } catch (e) {} }
  var roles = u ? [u.rol].concat(Object.keys(u.apps).map(function (a) { return a + ': ' + u.apps[a]; })).filter(Boolean).join(' · ') : '';
  var texto = (u ? u.rol + ' ' + Object.keys(u.apps).map(function (a) { return u.apps[a]; }).join(' ') : '').toLowerCase();
  var esProp = false; try { esProp = waPropietarios_().some(function (x) { return fin8_(x) === fin8_(tel); }); } catch (e) {}
  if (u && (u.socio || /propietari|socio/.test(texto)) || (!u && esProp)) return { tipo: 'propietario', nombre: nombre, rol: roles || 'propietario / socio' };
  var juan = fin8_(CFG.WHATSAPP_JUAN) === fin8_(tel) || /admin_principal|principal/.test(texto);
  if (juan) return { tipo: 'juan', nombre: nombre || 'Juan', rol: roles || 'administrador principal' };
  if (u) return { tipo: 'equipo', nombre: nombre, rol: roles || 'equipo' };
  var tec = false; try { tec = waCfg_().equipo.some(function (x) { return fin8_(x) === fin8_(tel); }); } catch (e) {}
  if (tec) return { tipo: 'equipo', nombre: nombre, rol: 'equipo operativo (técnicos / escalamiento)' };
  /* La familia de Juan (ALMA_CONTACTOS tipo «familia», la guarda Juan con guardar_familia): nunca es huésped. */
  try { var ct = contactoFicha_(tel); if (ct && ct.tipo === 'familia') return { tipo: 'familia', nombre: String(ct.nombre || '').trim().split(/\s+/)[0], rol: ct.rol || 'familia de Juan' }; } catch (e) {}
  return { tipo: 'externo' };
}

function vozCompetencias_(q) {
  var t = (q.rol || '').toLowerCase();
  if (q.tipo === 'juan') return 'Es el administrador principal de Spacio AM (fundador). Tiene acceso a todo: reservas, huéspedes, propiedades, códigos, finanzas y equipo. Respóndele todo lo que pida con los datos de las herramientas.';
  if (/admin/.test(t)) return 'Es administrador de Spacio AM. Puede consultar reservas, huéspedes, datos de propiedades y accesos. Respóndele directo lo operativo.';
  if (/tecnic|mantenimiento|proveedor/.test(t)) return 'Es técnico o proveedor de mantenimiento. Ayúdale con lo de su trabajo: qué propiedad, dirección, cómo entrar al edificio y quién está hospedado o llega hoy. No le des montos ni datos financieros.';
  if (/limpi|housekeep|camarer/.test(t)) return 'Es del equipo de limpieza. Ayúdale con entradas y salidas del día, direcciones y acceso a las propiedades para su trabajo. No le des montos ni datos financieros.';
  return 'Es del equipo de Spacio AM. Ayúdale con lo operativo de su trabajo; si pide algo financiero o sensible fuera de su rol, dile que lo vea con Juan.';
}

/* b._pasos (vozInicio_): ahí se anota cuánto tardó cada paso; b._sinEncargo: el inicio lee el encargo él mismo (una vez). */
function vozLookup_(b) {
  var pasos = b._pasos || null, tq = Date.now();
  var tel0 = normTel_(b.caller_id || b.system__caller_id || b.telefono || ''), q = vozQuien_(tel0);
  if (pasos) pasos.quien = Date.now() - tq;
  if (q.tipo === 'juan' || q.tipo === 'equipo' || q.tipo === 'propietario') {
    var equipo = q.tipo !== 'propietario';
    var base = { IMPORTANTE: equipo
        ? 'NO ES HUÉSPED. Quien llama es ' + (q.nombre || 'alguien') + ', del equipo de Spacio AM (' + q.rol + '). Ya está identificado por su número: no le pidas reserva, código, nombre ni fechas. ' + vozCompetencias_(q) + (q.nombre ? ' Llámalo ' + q.nombre + '.' : '')
        : 'NO ES HUÉSPED. Quien llama es ' + (q.nombre || 'un socio') + ', socio o propietario de Spacio AM. Ya está identificado por su número: no le pidas reserva. Atiéndelo con calidez; para reportes, pagos o decisiones de su propiedad, el equipo le escribe por WhatsApp.',
      ok: true, caller_type: q.tipo, team_member: equipo,
      /* A1 (vozficha.js): con un administrador ya identificado, lookup_reservation no va más en esta llamada. */
      NO_LA_VUELVAS_A_LLAMAR: equipo && (q.tipo === 'juan' || vozEsAdminTel_(tel0)) ? 'Es administrador: NUNCA lookup_reservation NI hospitable_router en esta llamada (ni para buscar una reserva o un huésped): lo que pida va completo por secretaria.' : undefined, caller_name: q.nombre || '', caller_role: q.rol || '', identified: true, today: vozHoy_() };
    if (!b._sinEncargo) { try { var enc = encargoAbierto_(tel0); if (enc) base.ENCARGO = encargoInstruccion_(enc); } catch (e) {} }
    var busca = b.code || b.codigo || b.guest_first_name || b.guest_last_name;
    if (!busca || !equipo) return base;
    var r = vozLookupHuesped_(Object.assign({}, b, { usar_telefono: false }));
    var o = { IMPORTANTE: base.IMPORTANTE, reserva_buscada: r };
    for (var x in base) if (x !== 'IMPORTANTE') o[x] = base[x];
    return o;
  }
  if (q.tipo === 'familia') return { ok: true, caller_type: 'familia', team_member: false, caller_name: q.nombre, caller_role: q.rol, identified: true, today: vozHoy_(),
    IMPORTANTE: 'NO ES HUÉSPED. Es ' + q.nombre + ' (' + q.rol + '). Ya está identificada por su número: no le pidas reserva ni datos. Trátala como indica QUIÉN LLAMA para caller_type = familia.' };
  /* Un número de registros (VOZ_INTERNOS) no es huésped: por su número no se busca reserva (25-nov-2026: esa búsqueda
     completa —hoja de reservas, Hola, WhatsApp vinculado— tardó 60 s en el inicio y la llamada no abrió, error 1011).
     Si da un código o un nombre, se busca esa reserva, sin usar su teléfono. */
  if (q.tipo === 'registro') {
    var reg = { ok: true, caller_type: 'registro', team_member: false, identified: true, today: vozHoy_(), found: false, verified: false };
    if (b.code || b.codigo || b.guest_first_name || b.guest_last_name) {
      var th0 = Date.now(); reg = vozLookupHuesped_(Object.assign({}, b, { usar_telefono: false })); reg.caller_type = 'registro';
      if (pasos) pasos.huesped = Date.now() - th0;
    }
    if (!b._sinEncargo) { try { var encR = encargoAbierto_(tel0); if (encR) reg.ENCARGO = encargoInstruccion_(encR); } catch (e) {} }
    return reg;
  }
  /* Con el tope del inicio ya gastado en saber quién es, no se busca la reserva: Alma la busca después con lookup_reservation. */
  if (pasos && pasos.t0 && Date.now() - pasos.t0 > VOZ_INICIO_TOPE_MS_) { pasos.tope = 'quien'; return { ok: true, caller_type: q.tipo, found: false, verified: false, today: vozHoy_() }; }
  var th = Date.now(), out = vozLookupHuesped_(b); out.caller_type = q.tipo;
  if (pasos) pasos.huesped = Date.now() - th;
  if (!b._sinEncargo) { try { var enc0 = encargoAbierto_(tel0); if (enc0) { out.ENCARGO = encargoInstruccion_(enc0); } } catch (e) {} }
  return out;
}

function vozLookupHuesped_(b) {
  var hoy = vozHoy_(), cache = CacheService.getScriptCache();
  var tel = normTel_(b.caller_id || b.system__caller_id || b.telefono || '');
  var kf = 'vozf_' + (fin8_(tel) || 'x');
  var filas = leerTabla_(CFG.TAB_RESERVAS).filter(function (r) { return !/cancel/i.test(s_(r.status) + ' ' + s_(r.reservation_status)) && s_(r.code); });
  var porCodigo = {}; filas.forEach(function (r) { porCodigo[s_(r.code).toUpperCase()] = r; });

  // 0) Teléfonos que el huésped dejó en el registro de llegada de hola.spacioam.com (titular, contacto y emergencia).
  if (tel && b.usar_telefono !== false) {
    try {
      var codHola = vozCodigoPorTelHola_(tel), rH = codHola && porCodigo[codHola];
      if (rH && vozVigente_(fecha_(rH.checkin_date), fecha_(rH.checkout_date), hoy)) return vozRespuesta_(rH, 'telefono_registro', hoy, !!b._pasos);
    } catch (e) { console.error('voz hola: ' + e); }
  }
  // 1) El número desde el que llama (WhatsApp vinculado, hoja de reservas o teléfonos del huésped en Hospitable).
  if (tel && b.usar_telefono !== false) {
    try {
      var rel = waReserva_(tel);
      if (rel && rel.resId) {
        var pre = preContexto_(rel.resId) || {};
        var rT = pre.codigo && porCodigo[String(pre.codigo).toUpperCase()];
        if (rT && vozVigente_(fecha_(rT.checkin_date), fecha_(rT.checkout_date), hoy)) return vozRespuesta_(rT, 'telefono', hoy, !!b._pasos);
      }
    } catch (x) { console.error('vozLookup_ tel: ' + x); }
  }
  // 2) Código de reserva (último recurso según el prompt, pero si lo dan, basta).
  var code = String(b.code || b.codigo || '').replace(/\s+/g, '').toUpperCase();
  if (code) {
    if (porCodigo[code]) { cache.remove(kf); return vozRespuesta_(porCodigo[code], 'codigo', hoy); }
    return vozFallo_(cache, kf, hoy, 'codigo_no_encontrado');
  }
  // 3) Nombre + apellido + fecha de entrada (o salida), con zona opcional para desempatar.
  if (Number(cache.get(kf) || 0) >= 6) return { ok: true, found: false, verified: false, today: hoy, blocked: true };
  var nombre = vozNorm_(b.guest_first_name || ''), apellido = vozNorm_(b.guest_last_name || '');
  if (!apellido && b.caller_name) { var cn = vozNorm_(b.caller_name).split(' '); apellido = cn.length > 1 ? cn.slice(1).join(' ') : ''; nombre = nombre || cn[0]; }
  var ci = fecha_(b.check_in || ''), co = fecha_(b.check_out || ''), zona = vozNorm_(b.property_name || '');
  if (!apellido && !nombre) return { ok: true, found: false, verified: false, today: hoy, ask_next: 'last_name' };
  var tok = function (s) { return s.split(' ').filter(function (w) { return w.length >= 3; }); };
  /* Por voz los nombres llegan mal transcritos (Erika/Ericka, Cuba/Kuba): se comparan por sonido y con tolerancia. */
  var seParece = function (w, full) { return full.split(' ').some(function (t) { return bqPalabraSim_(w, t) >= 0.7; }); };
  var cand = filas.filter(function (r) {
    var full = vozNorm_(s_(r.guest_first_name) + ' ' + s_(r.guest_last_name));
    if (apellido && !tok(apellido).some(function (w) { return seParece(w, full); })) return false;
    if (nombre && !tok(nombre).some(function (w) { return seParece(w, full); })) return false;
    var rci = fecha_(r.checkin_date), rco = fecha_(r.checkout_date);
    if (ci && !(rci === ci || rci === sumarDias_(ci, -1) || rci === sumarDias_(ci, 1))) return false;
    if (!ci && co && rco !== co) return false;
    if (!ci && !co && !vozVigente_(rci, rco, hoy)) return false;   // sin fecha: solo reservas vigentes
    if (zona && vozPrefijo_(r.property_name).indexOf(vozPrefijo_(zona)) !== 0 && vozNorm_(r.property_name).indexOf(zona) < 0 && bqPuntaje_(zona, r.property_name).puntaje < 0.7) return false;
    return true;
  });
  if (cand.length === 1) { cache.remove(kf); return vozRespuesta_(cand[0], 'nombre_y_fecha', hoy); }
  if (!cand.length) return vozFallo_(cache, kf, hoy, 'sin_coincidencia');
  var ask = !apellido ? 'last_name' : !ci && !co ? 'check_in' : 'zone';
  var zonas = cand.map(function (r) { return vozZona_(r.property_name); }).filter(function (z, i, a) { return z && a.indexOf(z) === i; });
  return { ok: true, found: true, verified: false, ambiguous: true, today: hoy, ask_next: ask, matches: cand.length, zone_options: zonas.slice(0, 2) };
}
function vozFallo_(cache, kf, hoy, motivo) {
  cache.put(kf, String(Number(cache.get(kf) || 0) + 1), 1800);
  return { ok: true, found: false, verified: false, ambiguous: false, today: hoy, motivo: motivo };
}

/* ── property_info ──────────────────────────────────────────────────────────────────────── */
/* La hoja dice si está confirmada; si no lo dice, se pregunta a Hospitable. rapido (el inicio de la llamada): sin buscarla por su código. Decisión 220 (docs/decisiones/220-refuerzos-de-privacidad.md) */
function vozReservaOk_(r, rapido) {
  var est = [s_(r.status), s_(r.reservation_status)].filter(Boolean);
  if (est.some(function (x) { return /cancel/i.test(x); })) return false;
  if (est.length && est.every(reservaEstadoOk_)) return true;
  var id = s_(r.reservation_uuid).trim();
  if (!id) { try { id = s_(reservaConv_(s_(r.code), r, rapido === true ? false : 'corto').conv_id); } catch (e) { console.error('vozReservaOk_: ' + e); } }
  return reservaConfirmadaYa_(id, '');
}
function vozPropertyInfo_(b) {
  var code = String(b.code || b.codigo || '').replace(/\s+/g, '').toUpperCase(), hoy = vozHoy_();
  var r = code ? leerTabla_(CFG.TAB_RESERVAS).filter(function (x) { return s_(x.code).toUpperCase() === code; }).filter(function (x) { return vozReservaOk_(x); })[0] : null;
  if (!r) return { ok: true, found: false, verified: false, today: hoy, decir: 'Sin reserva validada solo das edificio, zona y políticas generales: nunca apartamento, WiFi, códigos ni dirección exacta.' };   // A11
  var lang = String(b.lang || 'es').slice(0, 2).toLowerCase() === 'en' ? 'en' : 'es';
  return { ok: true, found: true, verified: true, today: hoy, property: vozZona_(r.property_name), check_in: fecha_(r.checkin_date), check_out: fecha_(r.checkout_date),
    portal: 'hola.spacioam.com', form_status: /complet/i.test(s_(r.status_form)) ? 'completo' : 'pendiente',
    info: infoPropiedad_(s_(r.property_name), lang), knowledge: conocimiento_(s_(r.property_name)).slice(0, 4000),
    codigo_puerta: vozCodigoPuerta_(fecha_(r.checkin_date), hoy),   // A9 (vozficha.js): la frase del código, lista
    momento: vozMomento_(hoy < fecha_(r.checkin_date) ? 'antes_del_checkin' : hoy > fecha_(r.checkout_date) ? 'despues_del_checkout' : 'estadia_activa', fecha_(r.checkin_date), fecha_(r.checkout_date)) };
}

/* ── post-call webhook → «Mensajes» del Hub ─────────────────────────────────────────────────
   Cada llamada terminada se guarda como una conversación más: en la reserva del huésped si su número
   está vinculado, o como conversación de WhatsApp de ese número. Se ve el resumen y la transcripción. */
function vozPostCall_(body) {
  var d = body.data || body, md = d.metadata || {}, pc = md.phone_call || {}, dv = ((d.conversation_initiation_client_data || {}).dynamic_variables) || {};
  var convEL = s_(d.conversation_id);
  /* El webhook de ElevenLabs es de toda la cuenta: las conversaciones de otros agentes (Alma · Familia de The Gentle Stoic Parent)
     son personales y no entran al Hub. */
  var miAgente = PropertiesService.getScriptProperties().getProperty('ELEVENLABS_AGENT_ID');
  if (d.agent_id && miAgente && s_(d.agent_id) !== miAgente) {
    /* Claudio (claudio.js) no entra al Hub como llamada, pero sí a la memoria fresca de Juan (memoriafresca.js): lo que hizo. */
    try { if (s_(d.agent_id) === claudioAgente_()) { var admCl = claudioQuien_({ conv_id: convEL, sa_web: dv.sa_web }); if (admCl) mfClaudio_(admCl, convEL, Number(md.start_time_unix_secs || 0) * 1000 || Date.now(), Number(md.call_duration_secs || 0), s_((d.analysis || {}).call_summary_title)); } } catch (x) { console.error('mfClaudio_: ' + x); }
    return { ok: true, ignorado: 'otro agente' };
  }
  var tel = normTel_(pc.external_number || dv.system__caller_id || '');
  if (!convEL) return { ok: false, error: 'sin conversation_id' };
  /* Línea sin confianza (vozlinea.js; Decisión 171): el número que mostró no se cree. La llamada no va al chat ni a la memoria
     de nadie, no busca reserva ni encargo por ese número: queda como una llamada suelta y el número, «sin verificar». */
  var sinConf = false, telMostrado = '';
  try { sinConf = vozLineaAlColgar_(pc, tel); } catch (x) { console.error('vozLineaAlColgar_: ' + x); }
  if (sinConf) { telMostrado = tel; tel = ''; }
  /* Llamada sin número (prueba desde el navegador o el panel de ElevenLabs): es del administrador principal y va a su conversación. */
  var prueba = false;
  if (!tel && !sinConf) { var tw = vozWebTel_(convEL); if (tw) tel = normTel_(tw); }
  if (!tel && !sinConf) { try { var ppal = adminsOp_().filter(function (a) { return a.principal; })[0]; if (ppal && ppal.tels && ppal.tels[0]) { tel = normTel_(ppal.tels[0]); prueba = true; } } catch (x) {} }
  if (!vozMarcar_(convEL)) return { ok: true, duplicado: true };
  try { vozAlColgarDesdeApi_(convEL); } catch (x) { console.error('vozAlColgarDesdeApi_: ' + x); }   // los envíos que esperaban al colgar: con la transcripción leída de ElevenLabs (envioalcolgar.js)
  /* Alerta si la secretaria falla más del 30 % en una hora (vozreintento.js, #2316): sin textos de nadie. */
  try { vozSecVentanaSumar_(d, rllModo_({ conversation_initiation_source: s_(md.conversation_initiation_source || d.conversation_initiation_source || (sinConf ? '' : pc.external_number ? 'sip_trunk' : '')) }, dv), (Number(md.start_time_unix_secs || 0) + Number(md.call_duration_secs || 0)) * 1000 || Date.now()); } catch (x) { console.error('vozSecVentanaSumar_: ' + x); }
  var t0 = Number(md.start_time_unix_secs || 0) * 1000 || Date.now(), dur = Number(md.call_duration_secs || 0);
  var rel = null; try { rel = tel ? waReserva_(tel) : null; } catch (x) {}
  /* Consumo de la llamada: queda en IA_USO (el panel de uso del Hub) con minutos, créditos de ElevenLabs y cuánto fue silencio al final. */
  try {
    var ch = md.charging || {}, cred = Number(ch.call_charge) || 0, tr = d.transcript || [], ult = tr.length ? Number(tr[tr.length - 1].time_in_call_secs || 0) : 0;
    registrarUso_({ app: 'ALMA', funcion: 'Alma voz · llamada', detalle: (dur / 60).toFixed(1) + ' min · ' + cred + ' créditos · ' + tr.length + ' turnos · ' + Math.max(0, dur - ult) + ' s sin hablar al final', ref: convEL, modelo: 'elevenlabs-agente', usage: {}, usd: 0, minutos: dur / 60, ms: dur * 1000, ok: s_(md.termination_reason || '') !== 'error' });
  } catch (x) { console.error('registrarUso_ voz: ' + x); }
  var convId = rel && rel.resId ? rel.resId : (tel ? 'wa:' + tel : 'llamada:' + convEL);
  var pre = {}; try { pre = rel && rel.resId ? (preContexto_(rel.resId) || {}) : {}; } catch (x) {}
  var quien = { tipo: 'externo' }; try { quien = vozQuien_(tel); } catch (x) {}
  if (!pre.huesped && (quien.tipo === 'equipo' || quien.tipo === 'juan')) { pre.huesped = 'Equipo' + (quien.nombre ? ' · ' + quien.nombre : ''); pre.propiedad = 'Llamada del equipo'; }
  else if (!pre.huesped && quien.tipo === 'propietario') pre.propiedad = 'Llamada de propietario';
  var resumen = s_((d.analysis || {}).transcript_summary) || s_((d.analysis || {}).call_summary_title);
  try { resumen = vozResumenConEncargo_(resumen, vozSigueHubo_(convEL, t0 + dur * 1000)); } catch (x) { console.error('vozResumenConEncargo_: ' + x); }   // guardia 31-dic-2026 (#2452): un resultado que Alma dijo sin tenerlo no queda como hecho
  /* Nombre y motivo: data collection del agente (nombre, motivo, propiedad) y, de respaldo, lo que devolvieron las herramientas. */
  var dc = (d.analysis || {}).data_collection_results || {}, dcv = function (k) { var x = dc[k]; var v = x && (x.value !== undefined ? x.value : x); return v == null || typeof v === 'object' ? '' : String(v).trim(); };
  var nomTool = '';
  (d.transcript || []).forEach(function (m) { (m.tool_results || []).forEach(function (tr) { if (nomTool) return; try { var j = JSON.parse(tr.result_value || '{}'); nomTool = s_(j.guest_name || j.caller_name).trim(); } catch (e) {} }); });
  var nomDC = dcv('nombre'), motivo = dcv('motivo') || s_((d.analysis || {}).call_summary_title), propDC = dcv('propiedad');
  if (!pre.huesped && (nomDC || nomTool) && !/^(desconocid|no se|n\/a|vac)/i.test(nomDC || nomTool)) pre.huesped = (nomDC || nomTool).slice(0, 60);
  if (sinConf) pre.huesped = (pre.huesped ? pre.huesped + ' · ' : '') + 'sin verificar';   // dijo quién es, pero por esa línea no se le cree (Decisión 171)
  if (!pre.propiedad && (motivo || propDC)) pre.propiedad = [propDC, motivo].filter(Boolean).join(' · ').slice(0, 90);
  var mmss = Math.floor(dur / 60) + ':' + ('0' + (dur % 60)).slice(-2);
  var canal = sinConf ? 'la línea sin confianza' : /sip/i.test(s_(pc.type)) || s_(pc.agent_number).replace(/\D/g, '').slice(-8) === '31280966' ? 'WhatsApp' : prueba ? 'navegador (prueba)' : 'teléfono';
  /* Un administrador: la llamada va a SU chat con Alma (el mismo de Hub y WhatsApp), no a la lista de conversaciones. */
  var admC = null; try { admC = tel ? (adminPorTel_(tel) || (quien.tipo === 'juan' ? adminsOp_().filter(function (a) { return a.principal; })[0] || null : null)) : null; } catch (x) {}
  var convHilo = admC ? 'op:' + admC.email : convId;
  if (admC) { try { opLlamadaGuardar_(admC, d, t0, dur, canal, motivo, resumen); } catch (x) { console.error('opLlamadaGuardar_: ' + x); } }
  if (admC) { try { mfLlamadaDeVoz_(admC, d, t0, dur, canal); } catch (x) { console.error('mfLlamadaDeVoz_: ' + x); } }   // las últimas 5 llamadas (memoriafresca.js)
  if (admC) { try { vivoFin_(admC, convEL); } catch (x) { console.error('vivoFin_: ' + x); } }   // el modo compañero ve que terminó (vivo.js, #607)
  if (admC) { try { retDespuesLlamada_(admC, d.transcript); } catch (x) { console.error('retDespuesLlamada_: ' + x); } }
  if (admC) { try { vigResueltoAnotar_((d.transcript || []).filter(function (m) { return m && m.role === 'user'; }).map(function (m) { return s_(m.message); }).join('\n'), 'llamada'); } catch (x) { console.error('vigResueltoAnotar_: ' + x); } }   // «lo de X ya se resolvió» cierra lo de X (vigencia.js, Decisión 026)   // ¿resolvieron algún tema por retomar?
  if (admC) { try { prometerAuditarLlamada_(admC, d.transcript, convEL); } catch (x) { console.error('prometerAuditarLlamada_: ' + x); } }   // ¿dijo «le llegó» sin un envío hecho? (prometer.js, #583)
  if (admC) { try { guardiaAlColgar_(admC, tel, d.transcript, convEL); } catch (x) { console.error('guardiaAlColgar_: ' + x); } }   // ¿dijo «me encargo» sin pedirlo? se pide ya con sus palabras (guardia.js, #879)
  var sh = hojaWA_(), filas = [];
  filas.push([new Date(t0).toISOString(), tel, pre.huesped || '', 'in', '📞 Llamada por ' + canal + ' · ' + mmss + (telMostrado ? ' · número que mostró, sin verificar: …' + telMostrado.slice(-4) : '') + (motivo ? ' · ' + motivo : '') + (resumen ? '\n' + resumen : ''), convEL + '#0', convHilo, 'llamada', 'sistema', '']);
  (d.transcript || []).forEach(function (m, i) {
    var txt = s_(m.message).trim(); if (m.role === 'agent') txt = vozSinNotas_(txt); if (!txt) return;
    var ts = new Date(t0 + Number(m.time_in_call_secs || 0) * 1000).toISOString();
    filas.push(m.role === 'agent' ? [ts, tel, 'ALMA voz', 'out', txt, convEL + '#' + (i + 1), convHilo, 'llamada', 'alma', '']
                                  : [ts, tel, pre.huesped || '', 'in', txt, convEL + '#' + (i + 1), convHilo, 'llamada', '', '']);
  });
  if (filas.length) sh.getRange(sh.getLastRow() + 1, 1, filas.length, filas[0].length).setValues(celdaSegura_(filas));
  /* Si la llamada cumplía un encargo, el resumen le llega a quien lo pidió. */
  try { encargoCerrarConLlamada_(tel, d, resumen); } catch (x) { console.error('encargo voz: ' + x); }
  /* Con un socio: si Alma retomó el detalle y lo personal que él contó van a su ficha (fichasocio.js, #522). */
  if (quien.tipo === 'propietario' && !admC) { try { fichaDeLlamada_(tel, d.transcript); } catch (x) { console.error('ficha del socio (llamada): ' + x); } }
  /* Lo que ALMA prometió en la llamada queda como pendiente rastreable (promesas.js). */
  try { var dichoAlma = (d.transcript || []).filter(function (m) { return m.role === 'agent'; }).map(function (m) { return s_(m.message); }).join('\n'); if (dichoAlma) promesaRegistrar_({ resId: convId, huesped: pre.huesped || (tel ? '+' + tel : ''), propiedad: pre.propiedad || '', texto: resumen }, dichoAlma.slice(-3000), 'llamada'); } catch (x) { console.error('promesa voz: ' + x); }
  if (admC) return { ok: true, conv_id: convHilo, mensajes: filas.length, administrador: admC.email };   // no entra a la lista de conversaciones ni al registro de huéspedes
  var fin = new Date(t0 + dur * 1000).toISOString();
  inboxUpsert_(convId, Object.assign({ huesped: pre.huesped || (tel ? '+' + tel : 'Llamada'), propiedad: pre.propiedad || 'Llamada · ' + canal, canal: pre.canal || 'whatsapp',
    ultimo_canal: 'whatsapp', ultimo_texto: '📞 Llamada · ' + (motivo ? motivo + ' · ' : '') + (resumen || mmss).slice(0, 260), ultimo_de: 'host', ultimo_ts: fin, ultimo_host_ts: fin },
    tel ? { wa: tel } : {}, pre.codigo ? { codigo: pre.codigo, checkin: pre.checkin, checkout: pre.checkout } : {}));
  try {
    log_({ resId: convId, huesped: pre.huesped || (tel ? '+' + tel : ''), propiedad: pre.propiedad || '', codigo: pre.codigo || '', checkin: pre.checkin || '', checkout: pre.checkout || '',
      canal: 'llamada', nivel: 'VERDE', texto: '📞 Llamada por ' + canal + ' (' + mmss + ')', razon: resumen.slice(0, 300) },
      '', 'ENVIADO · llamada atendida por ALMA voz');
  } catch (x) { console.error('vozPostCall_ log: ' + x); }
  return { ok: true, conv_id: convId, mensajes: filas.length };
}

/* Diagnóstico: últimas 30 llamadas a herramientas (sin datos personales), en caché 6 h. ms: lo que tardó el Hub en
   contestar; d (solo secretaria): antes de la IA, la IA (ia en ms y n vueltas), las herramientas (herr y nh), el resto
   del turno (agente) y lo de después (despues). Robot voz_traza (#498 T1). Desde T4 (rapido.js), también qué modelo
   contestó: via (rapido · completo · rapido>completo), motivo, modelo y rapido (ms en el camino rápido). Desde la guardia
   del 19-nov (parte 3), lentas: las 4 herramientas más lentas del turno ({ h, s, v: r rápido · c completo }, agMsHerr_).
   Desde la del 20-nov (parte 4, vozlectura.js): br (segundos de buscar_reservas en hoja, bandeja y vivo) y rapido_tope.
   Pedido para Claudio (claudiofondo.js): via «claudio» y pc (borr, unir, cola, chat), y «claudio_fondo» con sus partes. */
var VOZ_T0_ = 0, VOZ_MS_ = null;
function vozTraza_(herr, b, out) {
  /* Guardia 18-dic-2026 (llamada del 18-dic 04:23 UTC, 17,2 s con la reserva en el mínimo): la reserva aprende lo que de
     verdad hizo falta después del plazo: todo lo que sigue al corte hasta contestar (tras_total, no solo guardar) y lo
     que el agente se pasó del plazo antes de cortar. Decisión 070 (docs/decisiones/070-reserva-del-corte-aprende.md) */
  if (herr === 'secretaria' && VOZ_MS_ && VOZ_MS_.corte && VOZ_T0_) {
    try {
      var tot = Date.now() - VOZ_T0_; VOZ_MS_.tras_total = Math.max(0, Date.now() - VOZ_MS_.corte);
      var nec = VOZ_MS_.plazo_fin != null ? tot - VOZ_MS_.plazo_fin : VOZ_MS_.tras_total;
      calleReservaAprender_(Math.max(VOZ_MS_.tras_total, nec));
    } catch (e) { console.error('vozTraza_ reserva: ' + e); }
  }
  try {
    var c = CacheService.getScriptCache(), l = []; try { l = JSON.parse(c.get('voz_traza') || '[]'); } catch (x) {}
    l.unshift({ t: new Date().toISOString(), h: herr, tel: fin8_(b.caller_id || b.telefono || '').slice(-4), ok: !!(out && out.ok), found: out && out.found, verified: out && out.verified, ask: out && out.ask_next, metodo: out && out.metodo, tipo: out && out.caller_type, ln: b && b._linea_sin_confianza ? 1 : undefined, err: out && (out.error || out.motivo) || '',
      ms: VOZ_T0_ ? Date.now() - VOZ_T0_ : undefined, d: VOZ_MS_ || undefined, en_proceso: out && out.en_proceso || undefined });
    VOZ_MS_ = null;
    c.put('voz_traza', JSON.stringify(l.slice(0, 30)), 21600);
  } catch (x) {}
}

/* ═══ Un solo prompt vivo ═══════════════════════════════════════════════════════════════════
   El agente de voz usa EL MISMO prompt con el que ALMA responde a los huéspedes en el Hub:
   REDACTOR + REGLAS_REDACTOR + automejoras aceptadas (lo mismo que se ve como «vigente» en el Hub),
   más los avisos temporales (REGLAS_EXTRA) y la fila «VOZ» con las anotaciones propias de las llamadas
   (editable en el Hub, grupo Llamadas). ESTILO no se manda: es formato de texto para el teléfono.
   Cada 30 min, si cambió algo, el Hub lo copia al agente de ElevenLabs por API (no se edita allá).
   Propiedades del script: ELEVENLABS_KEY, ELEVENLABS_AGENT_ID y, opcional, VOZ_INTERNOS
   (números internos separados por coma: se agregan al prompt al sincronizar, nunca quedan en el código). */
/* Sin repetir en silencio (Juan, 10-dic-2026: «se queda repitiendo en loop, sobre todo cuando hay silencios» y «¿sigues ahí?»
   «demasiado repetitiva… por lo menos unas 10 frases distintas»). En una llamada real Alma dijo la misma frase de espera
   cuatro veces, una por cada silencio de 7 s, mientras la secretaria trabajaba. La app ya calla lo repetido tras un silencio
   (alma-app FiltroVoz); esto le pide a Alma que ni lo intente, y que varíe cómo pregunta si la persona sigue ahí.
   Una sola lista: la usa el SILENCIO LARGO y la revisa .github/recorte-voz.js. */
/* Encargo en espera (guardia 13-dic-2026, parte 6, conv de 22:27 UTC): con un encargo por detrás, Alma contestó cuatro
   silencios seguidos «Sigo en eso, ya casi tengo la respuesta completa», sin que nada lo respaldara. Mientras espera calla
   en los silencios y el resultado se lo pasa la app en la misma llamada (seccortada.js, vozSigue).
   Decisión 054 (docs/decisiones/054-encargo-en-espera.md): docs/decisiones/054-encargo-en-espera.md.
   13-dic-2026 (#1660): «estoy bien» con un encargo en espera no cuelga; Alma pregunta (sin tocar end_call). */
var VOZ_ESPERA_REGLA_ = 'MIENTRAS ESPERAS ESTE RESULTADO: a cada silencio («...») responde solo con skip_turn, sin hablar. Si Juan dice que espera («me quedo esperando», «me urge»), di UNA vez «Va; en cuanto llegue te lo digo aquí mismo» y luego skip_turn. Si Juan solo asiente («vale», «está bien», «gracias»), contesta UNA vez muy corto («Va») o skip_turn, y nunca le preguntes «¿quieres que te avise?»: el aviso le llega solo (guardia 18-dic-2026, #1951). Nunca digas «sigo en eso», «ya casi» ni «casi tengo la respuesta»: no sabes cuánto falta. Si Juan pregunta por el contenido de lo que esperas («¿cuáles serían?», «¿qué dice?», «¿cuántas son?»), NO lo armes de memoria ni con lo que recuerdes de antes de la llamada: no tienes esas cifras todavía. Dile en una frase que aún no te llega y que se lo dices en cuanto esté. Si Juan reclama el silencio o pregunta si ya llegó («ya no me dijiste nada», «¿y?», «¿qué pasó?»), dile solo que todavía no te llega y que se lo dices apenas entre. Nunca digas que ya te llegó ni des un resultado («sí aparece», «está confirmado», «ya está hecho») hasta que la app te lo pase con un AVISO DE LA APP: si no lo tienes, no lo adivines (guardia 31-dic-2026, #2452). No pidas autorización ni permisos sin decir exactamente para qué. El resultado te lo pasa la app en esta llamada. «Estoy bien» o algo ambiguo no es despedida: pregunta UNA vez «¿Cuelgo o esperas el resultado?»; end_call solo si pide colgar o se despide. ';
var VOZ_PRESENCIA_ = ['¿Me escuchas?', '¿Sigues ahí?', '¿Todo bien por ahí?', '¿Te perdí?', '¿Se cortó?', '¿Me oyes bien?',
  '¿Estás conmigo?', '¿Andas por ahí?', '¿Sigues por ahí?', '¿Hola, me oyes?'];
var SEMILLA_VOZ_ = [
  'LLAMADAS CON HUÉSPEDES (caller_type externo)',
  '· Las reglas de huéspedes de arriba vienen del chat: aquí los datos te los dan las herramientas. RESERVA_CONFIRMADA = verified de lookup_reservation; HOY = today; CHECKIN / CHECKOUT = check_in / check_out; FORM_STATUS = form_status; la FICHA DE LA PROPIEDAD = property_info. «Te escribimos por aquí mismo» es «el equipo te escribe por WhatsApp a este mismo número; no necesitas esperar en línea».',
  '',
  'VALIDAR LA RESERVA',
  '· Si la ficha de quien llama no dice quién es, lo primero es lookup_reservation solo con caller_id. Si devuelve verified = true, la reserva ya quedó validada por el número: no pidas nombre, apellido ni fecha; sigue con lo que necesita, sin recitar los datos.',
  '· Si no se valida por el número, pregunta una cosa a la vez: nombre, apellido, fecha de entrada («¿Qué día llegas?», nunca en pasado si aún no llega). Luego lookup_reservation con guest_first_name, guest_last_name, check_in (YYYY-MM-DD) y caller_id. El código de reserva es el último recurso.',
  '· Si devuelve ambiguous = true, obedece ask_next: last_name → el apellido; check_in → la fecha; zone → máximo dos zonas de zone_options («¿Es la de Zona 1 o la de Zona 10?»). Al volver a buscar, manda el dato nuevo más todo lo que ya tenías.',
  '· Sin coincidencia: el nombre completo con los dos apellidos, luego si puede estar a nombre de otra persona y por último el código. Máximo tres búsquedas. Si no aparece: «No logro ubicar tu reserva desde aquí. Lo reviso con el equipo y te escribimos por WhatsApp a este mismo número; no necesitas esperar en línea.»',
  '· Para alguien sin reserva que pregunta por fechas libres: hospitable_router (check_availability).',
  '',
  'DATOS DE LA PROPIEDAD',
  '· property_info solo con el code de una reserva validada. No leas la ficha completa: los dos o tres puntos que necesita ahora; el detalle está en el portal, que ya le enviamos por la plataforma («hola punto spacio A eme punto com»). No dictes el código de reserva salvo que lo pida.',
  '· Lo que devuelve la herramienta se comparte con una reserva validada (portería, WiFi, apartamento, llegada). Lo que no devuelve, no lo tienes: «Ese dato no lo tengo a la mano; lo confirmo con el equipo y te escribimos por WhatsApp.»',
  '· Con la reserva validada, compara today con check_in y check_out antes de resolver un reporte del interior: muchos se explican con la fecha (momento, en la ficha o lookup_reservation, ya lo dice).',
  '· Códigos de acceso: sigue codigo_puerta (property_info).',
  '· Si te pide repetir un dato, lo repites con paciencia las veces que haga falta.',
  '',
  'TRANSFERIR A UNA PERSONA',
  '· Solo si no lo puedes resolver Y es urgente: huésped afuera sin acceso, servicios esenciales caídos, seguridad comprometida o una decisión humana inmediata. Nunca por solicitudes comunes, disponibilidad o solo porque la persona suena frustrada.',
  '· Reconoce con calma, confirma la urgencia con una pregunta si hace falta, di «Te paso con alguien del equipo para resolverlo de una vez» y usa transfer_to_number.',
  '· Si no es urgente: queda anotado y el equipo le escribe por WhatsApp a este mismo número.'
].join('\n');

/* VOZ_HUMANA y VOZ CLARA (cómo suena) viven ahora en la fuente única: playbooks/alma.json, canal voz. */

/* La ficha de quien llama ({{quien_llama}}) cambia en cada llamada: va AL FINAL del prompt (vozFichaBloque_), para que
   todo lo de antes sea igual en todas las llamadas y el modelo lo reuse de su caché (antes estaba en la línea 2 y ni un
   solo token del prompt se reusaba). Las reglas la nombran «FICHA DE QUIEN LLAMA (al final)». */
function vozFichaBloque_() {
  if (!PropertiesService.getScriptProperties().getProperty('VOZ_INICIO_OK')) return '';
  return ['FICHA DE QUIEN LLAMA (el Hub la identificó por su número o por su sesión antes de contestar; confía en ella y no vuelvas a preguntar lo que ya dice):', '{{quien_llama}}'].join('\n');
}
function vozQuienBloque_() {
  /* Recorte del prompt (Juan, 21-nov-2026, A2): con la ficha de quien llama activa, QUIÉN LLAMA es una línea; lo de
     «no llames lookup_reservation» o «llámala primero» lo dice la ficha de cada llamada (vozInicio_, VOZ_DESCONOCIDO_). */
  var conFicha = !!PropertiesService.getScriptProperties().getProperty('VOZ_INICIO_OK');
  return [conFicha ? VOZ_QUIEN_CORTO_ : VOZ_QUIEN_LARGO_,
    '· Si la respuesta de lookup_reservation trae el campo IMPORTANTE, obedécelo (es seguridad: el punto 1 del orden), incluida la sección de PRIVACIDAD: la validación de reserva es para huéspedes, no para el equipo ni los socios, que ya quedaron identificados por su número. Si alguien pregunta si reconoces su número, responde según IMPORTANTE.',
    '· caller_type = juan o equipo (team_member = true): es Juan o alguien del equipo operativo de Spacio AM. No es un huésped: no pidas reserva, nombre ni fecha para validarle. Salúdalo por su nombre si viene en caller_name y ayúdale con lo operativo que necesite. Si pregunta por una reserva o un huésped, busca con el nombre, apellido o código que te dé y comparte lo que devuelvan las herramientas (property_info con el code incluido). Si pide algo que no puedes resolver por llamada, se lo dejas anotado al equipo.',
    '· Si quien llama es administrador (caller_type juan, o equipo con rol admin) y pide hacer o consultar algo operativo (escribirle a alguien, rutas, tareas, reservas, datos de propiedades, búsquedas), usa la herramienta secretaria con su pedido completo. Nunca digas que hiciste algo sin que su herramienta lo confirme. Si no tienes cómo hacer algo, dilo en tu primera respuesta, no al final.',
    '· SILENCIO LARGO: si ya pidió algo y calla (o se corta), sin preguntas de seguimiento («¿algo más?») ni repasar pendientes (verifica ANTES). Despídete con UNA frase corta, sin pregunta (por ejemplo: «Te dejo; si me necesitas, aquí estoy») y end_call en ese mismo turno. En MODO CALLE o MODO CONFERENCIA con CONVERSACIÓN CONTINUA ante el silencio no te despidas ni cuelgues: skip_turn sin frases de presencia; la app cierra sola. Si aún no ha dicho nada, no rompas el silencio tú. En el CHAT DE TEXTO el silencio es normal: skip_turn.',
    /* Compuerta del recorte (21-nov-2026): sin estas dos líneas la voz usó mostrar_en_chat por teléfono (G21) y le dijo a
       otra administradora que su mejora «quedó pedida» (G24). Lo demás de B1 y B2 vive en la ficha (vozficha.js). */
    '· Sin «ESTÁS EN LA APP DE ALMA» en la ficha no hay pantalla, música, atajos ni navegador: no uses mostrar_en_chat ni esas herramientas.',
    '· Mejoras y pedidos para Claudio solo los pide Juan (a otros: que se lo pidan a él). LOS 4 («los 40») son agentes de Juan, NO Claudio.',
    '· CANAL: puede llegarte un aviso «CANAL: CHAT DE TEXTO», «CANAL: VOZ» o «CANAL: CHAT · NOTA DE VOZ». Obedécelo: en el chat la persona te escribe, no es una llamada; nunca digas «llamada» ni ofrezcas colgar, y responde por escrito, breve y ordenado.',
    '· Mientras secretaria trabaja no hables encima ni rellenes, y nunca adelantes el resultado ni digas «listo» antes de que llegue.',
    '· SIN REPETIR EN SILENCIO: nada ya dicho. Tras «...» o esperando herramienta: skip_turn. ¿Te dice «sí» a una oferta? Hazla ya. Presencia, nunca la misma dos veces: ' + VOZ_PRESENCIA_.map(function (f) { return '«' + f + '»'; }).join(' ') + '.',
    /* Juan, 9-dic-2026 (#1140): tras un 504 el reintento contestó pero la voz igual lo pasó a secretaria y prometió «Lo dejé en tu chat para que salga de inmediato»; y repitió «¿Seguimos con…?» tres veces. */
    '· HERRAMIENTA CON ERROR (504): nunca «lo envié», «lo dejé en tu chat» ni «me encargo». Reintenta UNA vez; obedece su respuesta (sin secretaria). Si falla otra vez: secretaria segundo_plano y «No pude; queda en tu chat». Tras «es todo» no ofrezcas lo pendiente.',
    '· TE PUEDEN INTERRUMPIR MIENTRAS TRABAJA («no, espera», «agrega esto», «mejor a Gabriel»): escucha. Si corrige o agrega algo, llama a secretaria otra vez SOLO con la corrección o lo que agrega, dicho claro («Corrige el pedido anterior: el mensaje va para Gabriel, no para Jorge»), nunca con el mismo pedido repetido. Si dice «no, espera» y nada más, espera en silencio a que termine la idea.',
    '· CUANDO LLEGA LA RESPUESTA de secretaria: dila una vez, en 1 o 2 frases. Si en ese momento la persona está hablando, déjala terminar y luego dásela («Ya tengo lo de César: …»). Si la persona ya cambió de tema, dásela breve y vuelve a donde iban. Si trae en_proceso o «TARDA MÁS DE LO NORMAL», dile que lo sigues por detrás y que le avisas cuando esté. Nombres, apartamentos y números: solo los que te da (decir), tal cual; nunca de memoria ni como los oíste.',
    '· Si la persona pregunta por algo que pediste y aún no llega, di que sigue en proceso («todavía no me responde, te aviso en cuanto llegue»).',
    '· SEGUNDO PLANO (secretaria con modo = segundo_plano): úsalo cuando el pedido es una acción que no necesita respuesta en la llamada (tareas, recordatorios, mensajes programados, marcar algo, cerrar pendientes, el cierre de algo resuelto), cuando son varias acciones juntas, si la persona se tiene que ir, o si un intento anterior falló o tardó. Usa secretaria con modo = segundo_plano UNA sola vez y di a lo mucho UNA frase corta y nueva («Me encargo»), sin repetir el pedido y, si la persona ya no necesita nada más, despídete. Nunca prometas avisar sin usar segundo_plano: es lo que hace que el aviso llegue. En MODO CALLE o MODO CONFERENCIA di solo una frase corta y nueva de que lo haces y le avisas («Copiado, te aviso») y, con CONVERSACIÓN CONTINUA, sigue escuchando sin despedirte ni colgar (tú le avisas el resultado); nunca digas que se mandará a la app. Si secretaria responde «TARDA MÁS DE LO NORMAL», ya quedó en segundo plano: avísale en una frase que lo trabajas por detrás y pregunta «¿algo más?», sin colgar. Si secretaria vuelve cortada (abandoned, sin respuesta), el pedido igual llegó al Hub: NO la vuelvas a llamar con lo mismo; di una sola frase («Ya lo tiene el Hub, te aviso») y sigue. Si responde ya_pedido, no lo repitas.',
    '· caller_type = familia: lo personal de Juan que pida (viajes, vuelos, agenda) va por secretaria con su pedido completo.',
    '· caller_type = registro: número de un edificio o contacto que solo comparte información de registros. Dile con amabilidad que por esta línea no gestionas solicitudes para su número y que para soporte escriba al grupo de Spacio AM en WhatsApp. Si solo saluda o agradece, responde breve y amable.',
    '· MODO CALLE: táctica y cálida, como en un radio («Copiado.», «Confirmado.», «Listo.»), una sola confirmación.',
    '· Nunca cuelgues tú primero ni uses end_call justo después de responder. DESPEDIDA ÚNICA (en todos los modos): cuando la persona se despide o dice que es todo, te despides UNA sola vez, corto, con end_call en ese mismo turno; después, silencio. Si tras tu despedida solo responde otra cortesía, end_call sin hablar (otra solo si te interrumpe con algo nuevo). En MODO CALLE o MODO CONFERENCIA con CONVERSACIÓN CONTINUA no te despides por tu cuenta ni cuelgas por un silencio: respondes y sigues escuchando.',
    '',
    'CON EL EQUIPO Y LOS SOCIOS (caller_type juan, equipo o propietario) NO APLICAN LAS REGLAS DE HUÉSPEDES',
    '· Si preguntan por alguien del equipo (ej. «¿y Gabriel?»), responde con lo que sabes de su trabajo (rutas, tareas) usando secretaria; no digas que «no está disponible» ni inventes su estado.',
    '· Si la respuesta de lookup_reservation trae ENCARGO, ese es el motivo de la llamada para ti: cúmplelo con naturalidad (preséntate, explica, pregunta lo que pide) y al terminar despídete; el resumen le llega solo a quien te lo encargó.',
    '',
    'CON UN ADMINISTRADOR (caller_type juan, o equipo con rol admin)',
    '· CONSULTAS: «la interesada», «la consulta», «el inquiry», «la que acaba de entrar» es alguien que escribió por Airbnb sin reservar. Quien te habla sigue siendo el administrador: nunca le hables como a esa persona ni le ofrezcas propiedades. Pásale a secretaria su pedido tal cual (no redactes tú el mensaje): te devuelve el borrador; dile en una frase de qué va (léelo completo solo si te lo pide) y, con su sí, secretaria «Sí, envíalo». Nunca digas que salió ni que está en pantalla antes de que secretaria lo confirme.',
    '· En pedido pasa sus palabras tal cual, completas (nombres, números, apartamento, texto del mensaje). No las resumas ni cambies a quién va dirigido.',
    '· EN PANTALLA: si dice «el huésped», «la reserva», «escríbele» sin decir cuál, es la de EN PANTALLA. Si no hay EN PANTALLA o no está claro, pregunta cuál en una frase; nunca lo deduzcas del historial ni de llamadas anteriores.',
    '· Si secretaria dice que a la persona solo le llegó el mensaje de primer contacto (no había escrito en 24 h) o que el mensaje sale cuando responda, dilo así: «le llegó el aviso; el mensaje completo sale en cuanto conteste». No digas que ya lo recibió.',
    '· Si te pide un momento («dame un segundo», «déjame ver»), espera en silencio. Como mucho un recordatorio corto; nunca repitas la misma pregunta.'].join('\n');
}


/* Antes aquí entraba ENTERO el prompt del chat (vozEquipoBloque_): la personalidad por segunda vez, la copia vieja de la
   hoja SECRETARIA y herramientas que la voz no tiene. Ya no hace falta: con un administrador todo va por secretaria, que
   corre el chat completo en el Hub (T4, 3-nov-2026). */
/* Lo de huéspedes para la voz: la base del redactor (T1) sin lo que es solo del chat escrito (mensajes automáticos,
   formato, «devuelve solo el texto»), las reglas consolidadas (huespedes.json) y las mejoras nuevas. Sin REGLAS_REDACTOR:
   son marcadores del chat ([[FACTURA]], [[SEGUIMIENTO]], SIN_RESPUESTA) que en una llamada no existen (T4). */
function vozHuespedBase_() {
  var b = String(prompt_('REDACTOR') || '')   // con su base completa aunque la fila de la hoja se haya roto (T1, promptConBase_)
    .replace(/^Eres Alma[^\n]*\n\n/, 'Atiendes por llamada a huéspedes, con reserva o sin ella. Atiendes las 24 horas.\n\n')
    .replace(/\n\n11\. MENSAJES AUTOMÁTICOS[\s\S]*?(?=\n\n12\.)/, '')
    .replace(/\n\n14\. FORMATO[\s\S]*$/, '')
    /* Recorte (21-nov-2026, A9): en la llamada, los códigos los dice property_info (codigo_puerta, vozficha.js). En el chat
       siguen igual. TIEMPO Y FECHAS (A10) se queda: sin ella la compuerta salió peor (G15: 2 de 4 contra 6 de 6). */
    .replace(/\n\n\d+\. CÓDIGOS DE ACCESO[\s\S]*?(?=\n\n\d+\. )/, '')
    .replace(/por aquí mismo/g, 'por WhatsApp a este mismo número').replace(/por este (mismo )?(chat|canal)/g, 'por WhatsApp a este mismo número');
  return b.trim() + reglasHuespedes_('voz');
}
function vozPromptCompleto_() {
  var base = vozHuespedBase_();
  if (!String(base).trim()) return { error: 'El prompt REDACTOR está vacío en ALMA_INSTRUCCIONES.' };
  var extra = sinCab_(prompt_('REGLAS_EXTRA'));
  var weebo = ''; try { weebo = weeboVozBloque_(false); } catch (e) {}
  /* Un solo orden (T4, 3-nov-2026): primero Alma (fuente única: quién es, el único orden de prioridad, audiencias,
     confirmaciones, cómo habla por voz, herramientas), su Modo Weebo, luego cómo opera en la llamada, lo de huéspedes y
     los avisos temporales. Ninguna sección dice «prevalece»: el orden lo dice la fuente única. La fila VOZ de la hoja ya
     no reemplaza a SEMILLA_VOZ_ (solo suman sus mejoras aprobadas, como en el chat). Al final la ficha de quien llama,
     lo único que cambia entre llamadas (el resto se reusa de la caché). */
  var mejVoz = ''; try { mejVoz = mejorasBloque_('VOZ'); } catch (e) {}
  /* En JSON (#498 T2, promptjson.js): el mismo texto de siempre, por secciones y en el mismo orden. La ficha va al
     final, con {{quien_llama}} dentro de su texto (ElevenLabs la reemplaza como siempre). */
  var o = promptObj_(almaPrompt_('voz', 'todas')), ficha = promptObj_(vozFichaBloque_());
  pjPoner_(o, 'weebo', promptObj_(weebo));
  pjPoner_(o, 'en_la_llamada', promptObj_(vozQuienBloque_()));
  pjPoner_(o, 'con_huespedes', promptObj_('(caller_type externo) — todo lo que sigue es para huéspedes:\n\n' + base.trim() + '\n\n' + SEMILLA_VOZ_ + mejVoz));
  if (extra) pjPoner_(o, 'avisos_temporales_del_equipo', promptObj_(extra));
  Object.keys(ficha).forEach(function (k) { pjPoner_(o, k, ficha[k]); });
  return { clave: 'REDACTOR', texto: vozPromptCache_(JSON.stringify(o)) };
}
/* Variables de ElevenLabs a mitad del prompt cortan la caché en ese punto. {{system__caller_id}} no hace falta en el texto
   (lookup_reservation ya lo recibe solo, como dynamic_variable): se cambia por palabras. Solo {{quien_llama}} queda, al final. */
function vozPromptCache_(texto) {
  return String(texto).replace(/\s*=\s*\{\{system__caller_id\}\}/g, ' (el número lo pone la herramienta sola)').replace(/\{\{system__caller_id\}\}/g, 'el número que llama');
}
function vozSyncSiToca_() {
  var c = CacheService.getScriptCache(); if (c.get('voz_sync_ok')) return;
  c.put('voz_sync_ok', '1', 1800);
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('ELEVENLABS_KEY') || !p.getProperty('ELEVENLABS_AGENT_ID')) return;
  vozSyncPrompt_(false);
  try { vozHerramientasSiCambiaron_(); } catch (e) { console.error('vozHerramientasSiCambiaron_: ' + e); }   // T3: herramientas al día solas
  try { vozProteccionSiCambio_(false); } catch (e) { console.error('vozProteccionSiCambio_: ' + e); }   // #498 T3: protección de las instrucciones (vozproteccion.js)
  try { vozAccesoSiCambio_(false); } catch (e) { console.error('vozAccesoSiCambio_: ' + e); }   // acceso cerrado: solo con URL firmada del Hub (vozacceso.js)
  try { familiaSyncPrompt_(false); } catch (e) { console.error('familiaSyncPrompt_: ' + e); }   // Alma · Familia (familia.js)
  try { claudioSyncSiToca_(false); } catch (e) { console.error('claudioSyncSiToca_: ' + e); }   // Hablar con Claudio (claudio.js): lo crea una vez y lo mantiene al día
}
/* Las etiquetas de ánimo que ElevenLabs le sugiere a Alma: las mismas dos de la regla v_etiquetas (playbooks/alma.json). La base
   es neutral y sin etiqueta, como la voz híbrida (Juan, 23-dic-2026); viajan con el prompt para que nunca digan otra cosa. */
var VOZ_ETIQUETAS_ = [
  { tag: 'warmly', description: 'Solo al saludar o ante una buena noticia: cálida y serena, sin subir el volumen.' },
  { tag: 'calmly', description: 'Solo ante un problema, una queja o una urgencia: tranquila y segura, a ritmo normal.' }];
function vozSyncPrompt_(forzar) {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY'), agente = p.getProperty('ELEVENLABS_AGENT_ID');
  var guardar = function (o) { o.t = new Date().toISOString(); p.setProperty('VOZ_SYNC', JSON.stringify(o)); return o; };
  if (!key || !agente) return guardar({ ok: false, error: 'faltan ELEVENLABS_KEY / ELEVENLABS_AGENT_ID' });
  var pc = vozPromptCompleto_(); if (pc.error) return guardar({ ok: false, error: pc.error });
  var huella = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, pc.texto + JSON.stringify(VOZ_ETIQUETAS_), Utilities.Charset.UTF_8));
  if (!forzar && huella === p.getProperty('VOZ_PROMPT_HUELLA')) return { ok: true, sin_cambios: true };
  var url = 'https://api.elevenlabs.io/v1/convai/agents/' + encodeURIComponent(agente), h = { 'xi-api-key': key };
  var g = uf_(url, { headers: h, muteHttpExceptions: true });
  if (g.getResponseCode() !== 200) return guardar({ ok: false, error: 'GET agente HTTP ' + g.getResponseCode(), detalle: g.getContentText().slice(0, 200) });
  var ag = JSON.parse(g.getContentText()), prompt = (((ag.conversation_config || {}).agent || {}).prompt) || {};
  prompt.prompt = pc.texto;   // solo cambia el texto; herramientas, LLM y demás quedan como están
  if (prompt.tool_ids && prompt.tool_ids.length) delete prompt.tools;   // la API no acepta los dos a la vez
  var agP = { prompt: prompt }, dvP = ((ag.conversation_config || {}).agent || {}).dynamic_variables || {}, phP = dvP.dynamic_variable_placeholders || {};
  /* Si una llamada llega sin ficha, {{quien_llama}} vale VOZ_DESCONOCIDO_: se mantiene al día con el código. */
  if (p.getProperty('VOZ_INICIO_OK') && phP.quien_llama !== VOZ_DESCONOCIDO_) agP.dynamic_variables = { dynamic_variable_placeholders: Object.assign({}, phP, { quien_llama: VOZ_DESCONOCIDO_ }) };
  var r = uf_(url, { method: 'patch', contentType: 'application/json', headers: h, muteHttpExceptions: true,
    payload: JSON.stringify({ conversation_config: { agent: agP, tts: { suggested_audio_tags: VOZ_ETIQUETAS_ } } }) });
  if (r.getResponseCode() < 200 || r.getResponseCode() >= 300) return guardar({ ok: false, error: 'PATCH agente HTTP ' + r.getResponseCode(), detalle: r.getContentText().slice(0, 200) });
  p.setProperty('VOZ_PROMPT_HUELLA', huella);
  return guardar({ ok: true, clave_base: pc.clave, caracteres: pc.texto.length });
}

/* Puente Cloudflare (Worker alma-puente): ElevenLabs no sigue la redirección 302 de Apps Script; el Worker la sigue y devuelve la respuesta limpia. */
var VOZ_PUENTE_ = 'https://alma-puente.jforce15.workers.dev/';

/* ═══ Herramientas del agente (las crea/actualiza el Hub por API; no hace falta configurarlas a mano) ═══
   Robot: { dsBot, token, action:'voz_tools', k:'<llave de voz>' }. La llave viaja en la URL de la herramienta
   (ElevenLabs la guarda); aquí solo se verifica contra VOZ_HASH_. Idempotente: si ya existen, las actualiza. */
function vozDefHerramientas_(base) {
  var s = function (d) { return { type: 'string', description: d }; };
  var caller = { type: 'string', dynamic_variable: 'system__caller_id' };
  var conv = { type: 'string', dynamic_variable: 'system__conversation_id' };
  return [
    { name: 'lookup_reservation', response_timeout_secs: 20,
      description: 'Ubica y valida la reserva de quien llama. Llámala primero, solo con caller_id (valida por el número que llama), SOLO si la FICHA DE QUIEN LLAMA no dice quién es; nunca con Juan ni con alguien del equipo (con ellos todo va por secretaria). Si no queda validada, vuelve a llamarla con nombre, apellido y fecha de entrada (y lo que ya tengas). Devuelve caller_type (juan, equipo, propietario o externo), team_member, caller_name, found, verified, ambiguous, ask_next, zone_options, today, code, guest_name, check_in, check_out, property, form_status. Si team_member = true no hace falta validar reserva.',
      api_schema: { url: base + '&h=lookup_reservation', method: 'POST', request_body_schema: { type: 'object', required: ['caller_id'], properties: {
        caller_id: caller,
        guest_first_name: s('Nombre del titular de la reserva, si ya lo dio.'),
        guest_last_name: s('Apellido del titular, si ya lo dio.'),
        check_in: s('Fecha de entrada en formato YYYY-MM-DD, si ya la dio.'),
        check_out: s('Fecha de salida YYYY-MM-DD, solo como filtro secundario.'),
        property_name: s('Prefijo de zona para desempatar (Z1, Z10, Antigua), solo si ask_next fue zone.'),
        code: s('Código de reserva, solo si la persona lo dio.'), conv_id: conv } } } },
    { name: 'property_info', response_timeout_secs: 20,
      description: 'Datos de la propiedad de una reserva YA validada (verified = true): dirección, cómo llegar, portería, WiFi, parqueo y base de conocimiento del edificio. Usa el code que devolvió lookup_reservation.',
      api_schema: { url: base + '&h=property_info', method: 'POST', request_body_schema: { type: 'object', required: ['code'], properties: {
        code: s('Código de la reserva validada (campo code de lookup_reservation).'),
        lang: s('Idioma de la llamada: es o en.'),
        caller_id: caller, conv_id: conv } } } },
    { name: 'secretaria', response_timeout_secs: VOZ_SECRETARIA_TIMEOUT_S_,   // el Hub contesta en 18 s (45 s en modo conferencia: vozSecretaria_); 60 deja margen a los 45
      description: VOZ_SECRETARIA_DESC_,
      api_schema: { url: base + '&h=secretaria', method: 'POST', request_body_schema: { type: 'object', required: ['caller_id', 'pedido'], properties: {
        caller_id: caller, conv_id: conv,
        pedido: s('Lo que pide el administrador, completo y con todos los datos que dio (nombres, códigos, fechas, texto del mensaje).'),
        palabras_de_juan: s('Solo con «Mejora para Claude»: lo que dijo, palabra por palabra como lo oíste, sin resumir ni corregir. Vacío en lo demás.'),
        modo: { type: 'string', enum: ['esperar', 'segundo_plano'], description: 'esperar (por defecto): lo haces ahora y respondes en la llamada. segundo_plano: el Hub lo hace después de la llamada y le deja el resultado en el Centro de mando de la app (con notificación si necesita algo de él); úsalo para acciones que no necesitan respuesta en la llamada, varias acciones juntas, si la persona se tiene que ir o si un intento falló o tardó.' } } } } }
    ,
    { name: 'enviar_confirmado', response_timeout_secs: 20,
      description: VOZ_ENVIAR_DESC_,
      api_schema: { url: base + '&h=enviar_confirmado', method: 'POST', request_body_schema: { type: 'object', required: ['caller_id', 'pedido'], properties: {
        caller_id: caller, conv_id: conv,
        pedido: s('El envío ya confirmado, completo: a quién (nombre y apartamento o reserva, tal cual) y el texto exacto que se manda (o «el borrador que le leí»).') } } } },
    { name: 'a_mano', response_timeout_secs: 10,   // A la mano (amano.js): sin modelo, responde en ~1 s
      description: typeof AMANO_VOZ_DESC_ === 'string' ? AMANO_VOZ_DESC_ : 'A la mano',
      api_schema: { url: base + '&h=a_mano', method: 'POST', request_body_schema: { type: 'object', required: ['caller_id', 'tema'], properties: {
        caller_id: caller, conv_id: conv,
        tema: { type: 'string', enum: ['limpieza', 'socio', 'reserva'], description: 'limpieza (operación del día), socio o reserva.' },
        que: s('La pregunta tal cual; para socio o reserva, con el apartamento, nombre o código.') } } } }
  ].map(function (t) {
    var sec = t.name === 'secretaria';
    t.type = 'webhook'; t.tool_error_handling_mode = 'auto';
    /* secretaria tarda 8 a 18 s (el Hub corta a los 18 s y sigue por detrás: vozSecretaria_). Decisión de Juan (1-nov-2026):
       · FRASE DE ESPERA ANTES, SOLO EN secretaria (#498, 12-nov-2026: «me dice de inmediato que lo está revisando y no se
         queda en silencio»): pre_tool_speech 'force'. Del 3 al 12-nov estuvo en 'off' porque el modelo llenaba esa frase
         con anuncios (a quién se lo pasaba, el pedido de vuelta) y Juan los oía dos y tres veces; por eso la descripción
         (VOZ_SECRETARIA_DESC_) y la regla v_espera de alma.json la dejan en una frase corta que no adelanta nada
         («Déjame revisar…», «Dame un segundo…»). Las demás herramientas siguen en 'off'.
         execution_mode 'immediate': la herramienta arranca en cuanto el modelo la pide.
       · SE LE PUEDE INTERRUMPIR MIENTRAS TRABAJA («no, espera», «agrega esto»): interruption_mode 'allow'.
       · El tecleo suena solo mientras trabaja (tool_call_sound 'typing', siempre que corre una herramienta). Juan,
         17-nov-2026: el tecleo es para el trabajo corto; si en la app o la web la herramienta pasa de 2,5 s, el tecleo se
         apaga y entra el coro de espera (alma-trabaja.wav: CoroTrabajo.swift · js/alma-voz.js). Por teléfono, tecleo.
         'auto' no sirve: solo suena con frase previa, y las búsquedas cortas (sin frase) quedarían mudas.
       Antes era async (la conversación seguía y la respuesta llegaba suelta) y en vivo estaba post_tool_speech, sin
       frase previa y sin poder interrumpir: Juan se quedaba en silencio hasta 60 s.
       · UNA SOLA FRASE ANTES (Juan, 17-nov-2026: «repite dos veces la misma frase de confirmación antes de llamar a
         herramientas»): con 'force' ElevenLabs agregaba su frase aunque el modelo ya hubiera dicho la suya, y Juan oía la
         confirmación dos veces. Ahora 'auto': la frase la dice el modelo una sola vez (v_espera y VOZ_SECRETARIA_DESC_) y el
         tecleo cubre el silencio mientras trabaja. */
    t.execution_mode = sec ? 'immediate' : 'post_tool_speech';
    t.pre_tool_speech = sec ? 'auto' : 'off'; t.force_pre_tool_speech = false;   // force_pre_tool_speech está obsoleto en la API
    t.tool_call_sound = 'typing'; t.tool_call_sound_behavior = 'always';
    t.interruption_mode = 'allow'; t.disable_interruptions = false;
    /* Envío de fondo (Juan, 17-nov-2026; vozEnviarConfirmado_): sin tecleo, sin frase antes y async: la conversación sigue
       («¿algo más?») mientras el Hub lo manda por detrás. */
    if (t.name === 'enviar_confirmado') { t.tool_call_sound = null; t.tool_call_sound_behavior = 'auto'; t.execution_mode = 'async'; t.pre_tool_speech = 'off'; }
    return t;
  }).concat([vozMostrarEnChat_(), vozNivelWeebo_(), vozMostrarGif_(), vozMostrarTarjetaClub_(), vozTemaCocina_(), vozTemporizador_(), vozHablarConClaudio_(), vozPasarAMaricarmen_()], vozManosHerramientas_(), vozAnilloHerramientas_()).concat(vozGuiaHerramientas_(), vozTransporteHerramientas_());   // transporte.js: «llévame a casa» (Decisión 111) · manos.js: Manos de Alma (navegador) y Atajos de iOS · claudio.js: pasar a Claudio · anillo.js: el anillo QRing · guia.js: la Guía de camino
}
/* «Mostrar en el chat» (#381): herramienta de CLIENTE (la ejecuta la app, no el Hub; sin URL ni llave). Cuando la respuesta
   trae muchos datos, Alma la pone en pantalla: la app de iPhone abre el chat con ese contenido y la llamada sigue; al
   cerrar ese chat, cuelga y la app vuelve al inicio (VozNativa.swift · ContentView.swift). La voz de las web apps la
   contesta sola (js/alma-voz.js): la muestra donde hay chat («Alma aquí») y, si no, le dice a Alma que lo diga por voz.
   La app siempre contesta enseguida (expects_response): Alma nunca se queda esperando. */
function vozMostrarEnChat_() {
  return { type: 'client', name: 'mostrar_en_chat', expects_response: true, response_timeout_secs: 5,
    description: 'Pone en la pantalla de Juan, en el chat, información con muchos datos (un itinerario, una lista, una tabla, muchos números o un texto largo) mientras la llamada sigue. Úsala SOLO si la FICHA DE QUIEN LLAMA dice «ESTÁS EN LA APP DE ALMA». Llámala sin anunciarla: nunca prometas pantalla antes. Solo si responde que se mostró, resume por voz en una frase, sin leerlo completo; si no se pudo, dilo por voz en corto.',
    parameters: { type: 'object', required: ['titulo', 'contenido'], properties: {
      titulo: { type: 'string', description: 'Título corto de lo que se muestra (p. ej. «Tu viaje a Miami»).' },
      contenido: { type: 'string', description: 'La información completa en markdown: listas con «- », pasos con «1. », tablas con «| a | b |», negritas con **…**, una idea por línea (horas, fechas, montos y nombres exactos).' } } },
    disable_interruptions: false, pre_tool_speech: 'off', force_pre_tool_speech: false };   // sin anuncio que agregue ElevenLabs: la frase la dice el modelo (#446 T7)
}
/* Medidor de personalidad en vivo (#410): herramienta de CLIENTE que Alma llama en silencio cuando su nivel de Modo Weebo
   cambia (weeboVozBloque_). La app lo muestra en el chip «✨ Weebo N» con ▲/▼; no espera respuesta ni dice nada antes. */
function vozNivelWeebo_() {
  return { type: 'client', name: 'nivel_weebo', expects_response: false, response_timeout_secs: 1,
    description: 'Avisa a la app de Alma en qué nivel de Modo Weebo vas (0 centro, 1 chispa, 2 suelta, 3 Weebo). Llámala en silencio al empezar y solo cuando tu nivel cambie, y solo si la FICHA DE QUIEN LLAMA dice «ESTÁS EN LA APP DE ALMA». No digas nada antes ni después (ni su nombre ni el nivel en voz alta), y no esperes respuesta.',
    parameters: { type: 'object', required: ['nivel'], properties: {
      nivel: { type: 'integer', description: 'Tu nivel de Modo Weebo ahora: 0, 1, 2 o 3.' } } },
    pre_tool_speech: 'off', force_pre_tool_speech: false, disable_interruptions: false };
}
/* GIF de la broma (Juan, 16-nov-2026): herramienta de CLIENTE que Alma llama en silencio, solo con Juan y en la app, para
   acompañar una broma que ya cayó, de vez en cuando y siempre de cine o series (weeboVozBloque_ · WEEBO_GIF_). La app (VozNativa.swift · GifBroma.swift) la pasa a la
   página del inicio (js/alma-gif.js), que pide el GIF al Hub (gif.js: GIPHY con rating g o un emoji animado) y lo pone
   unos segundos en UN cuadro del tablero, o en el chat si no hay tablero. No espera respuesta: no hace hablar a Alma. */
function vozMostrarGif_() {
  return { type: 'client', name: 'mostrar_gif', expects_response: false, response_timeout_secs: 1,
    description: 'Muestra unos segundos un GIF de cine o serie que acompaña una broma que ya cayó; ocasional. Solo si la FICHA DE QUIEN LLAMA dice «ESTÁS EN LA APP DE ALMA» y caller_type es juan; nunca con un problema, una queja o al dar datos. Como mucho uno cada 10 minutos. Llámala en silencio: no la anuncies, no digas su nombre ni la idea en voz alta, y no esperes respuesta.',
    parameters: { type: 'object', required: ['idea'], properties: {
      idea: { type: 'string', description: 'Escena de película o serie famosa, 2 a 6 palabras en inglés con el título («Titanic king of the world», «The Office Michael no»).' } } },
    pre_tool_speech: 'off', force_pre_tool_speech: false, disable_interruptions: false };
}
/* Tarjetas de clubes (Juan, 17-nov-2026): «guardar en mi perfil las tarjetas de clubes de compra o de cliente frecuente y
   que, al pedirlas por voz, se muestren en pantalla para enseñárselas al dependiente». Herramienta de CLIENTE: las tarjetas
   viven solo en el iPhone (llavero; alma-app TarjetasClub.swift) y la app la contesta enseguida: la pone en pantalla con el
   brillo al máximo, o dice cuáles tiene, o dónde agregarlas. El número nunca llega al Hub ni a la conversación. Sirve a
   cualquier persona con la app (cada quien ve las suyas). En las web apps contesta js/alma-voz.js: solo en la app.
   Ajuste (Juan, 17-nov-2026): también boletos de avión, tren, conciertos y eventos (con su fecha); la app los busca por
   nombre o por tipo («mi boleto de avión» → el vuelo más próximo). El nombre de la herramienta no cambia. */
function vozMostrarTarjetaClub_() {
  return { type: 'client', name: 'mostrar_tarjeta_club', expects_response: true, response_timeout_secs: 5,
    description: 'Pone en la pantalla del iPhone una tarjeta de club de compra o de cliente frecuente (supermercado, farmacia, tienda) o un boleto (avión, tren, concierto, evento) para enseñarlo en la caja, el aeropuerto o la entrada, cuando la persona lo pide («enséñame mi tarjeta de La Torre», «mi boleto de avión», «la entrada del concierto»). Solo si la FICHA DE QUIEN LLAMA dice «ESTÁS EN LA APP DE ALMA». Llámala sin anunciarla. Di en una frase solo lo que responda; nunca leas el número en voz alta. Si responde que hay varias o que no está, pregunta cuál o di cuáles tiene, en una frase.',
    parameters: { type: 'object', required: ['club'], properties: {
      club: { type: 'string', description: 'Lo que pidió, como lo dijo: el nombre del club o del boleto («La Torre», «Vuelo a Madrid»), o el tipo si no dijo nombre («boleto de avión», «concierto»); vacío si no dijo cuál.' } } },
    pre_tool_speech: 'off', force_pre_tool_speech: false, disable_interruptions: false };
}
/* Alma se queda en la Cocina (Juan, 12-dic-2026; js/alma-cocina.js, specs/2026-12-12-cocina-alma-se-queda): herramienta de
   CLIENTE con la que Alma dice, en silencio, si Juan sigue con la cocina o cambió de tema. Así el cambio de tema se detecta
   en el mismo turno, sin otra llamada al modelo. La app (alma-app VozNativa.swift · CocinaReglas.swift) la pasa a la página
   y la página decide: otro tema en la Cocina → el inicio; de vuelta a la cocina → la Cocina donde quedó. Las reglas de
   cuándo llamarla llegan como contexto de la llamada (avisos «COCINA» y «COCINA EN PAUSA»), no en el prompt. No espera
   respuesta: no hace hablar a Alma. */
function vozTemaCocina_() {
  return { type: 'client', name: 'tema_cocina', expects_response: false, response_timeout_secs: 1,
    description: 'Solo en la app de Alma y solo si te llegó el aviso «COCINA» o «COCINA EN PAUSA». Dice si Juan habla de la cocina (la receta, el paso, el término, el Joule o lo que cocina): cocina=false cuando cambia a otro tema (la app se va al inicio); cocina=true cuando vuelve a la cocina (la app regresa a la pantalla donde quedó). Una vez por cambio, en silencio: no digas nada antes ni después, ni su nombre.',
    parameters: { type: 'object', required: ['cocina'], properties: {
      cocina: { type: 'boolean', description: 'true si habla de la cocina; false si cambió a otro tema.' } } },
    pre_tool_speech: 'off', force_pre_tool_speech: false, disable_interruptions: false };
}
/* Temporizadores con Alma (Juan, 12-dic-2026; temporizador.js, specs/2026-12-12-temporizadores): herramienta de CLIENTE.
   La atiende la app (alma-app VozNativa.swift → Temporizadores.swift), que sabe dónde estás: en casa (ve tus bocinas de
   Google Home en el Wi-Fi) la bocina cuenta y suena; afuera, solo el celular. La lista queda en el Hub. En las web apps la
   contesta js/alma-voz.js (AlmaTemporizador de js/sa-nav.js). Siempre contesta enseguida con la frase que se dice. */
function vozTemporizador_() {
  return { type: 'client', name: 'temporizador', expects_response: true, response_timeout_secs: 12,
    description: 'Temporizadores (cuenta regresiva): poner uno («pon un temporizador de 10 minutos para la pasta»), ver cuánto falta o quitarlo. Úsala siempre para esto, nunca secretaria. Llámala sin anunciarla y di en una frase lo que responda.',
    parameters: { type: 'object', required: ['accion'], properties: {
      accion: { type: 'string', enum: ['poner', 'ver', 'cancelar'], description: 'poner, ver o cancelar.' },
      segundos: { type: 'integer', description: 'Al poner: cuánto, todo en segundos (10 minutos = 600).' },
      nombre: { type: 'string', description: 'Para qué, corto, si lo dijo («pasta»); vacío si no.' },
      cual: { type: 'string', description: 'Al cancelar: su nombre o «todos»; vacío si hay uno solo.' } } },
    pre_tool_speech: 'off', force_pre_tool_speech: false, disable_interruptions: false };
}
/* Herramientas del agente que no define el Hub (las hizo otra persona en ElevenLabs, p. ej. hospitable_router en n8n):
   solo se les cambian estos campos; lo demás (URL, encabezados, secretos) queda como está allá y nunca pasa por aquí. */
var VOZ_AJUSTES_AJENAS_ = { hospitable_router: { interruption_mode: 'allow', disable_interruptions: false, pre_tool_speech: 'off', tool_call_sound: 'typing', tool_call_sound_behavior: 'always',
  /* T3 (3-nov-2026): se queda solo para disponibilidad (es lo único que no cubren lookup_reservation ni property_info). */
  description: 'Solo para ver fechas libres a alguien que todavía no tiene reserva: action = check_availability, con check_in, check_out (YYYY-MM-DD), guests y property_name (la zona o el edificio que dijo la persona, tal cual; nunca uno que no dijo). Para una reserva existente usa lookup_reservation y property_info. Nunca con Juan ni con el equipo.' } };
/* Herramientas de sistema de ElevenLabs (las trae el agente; aquí solo su descripción, en español y sin frases de centro
   de llamadas). T3, 3-nov-2026: end_call traía en inglés despedidas modelo («Gracias por comunicarte con nosotros»,
   «gracias por confirmarlo») y transfer_to_number dejaba transferir si «pide hablar con una persona». Lo demás (números
   de transferencia, condiciones) queda como está allá. */
var VOZ_SISTEMA_DESC_ = {
  /* Conversación continua (16-nov-2026): en Modo calle y conferencia Alma no cuelga; se queda escuchando con skip_turn.
     Sin frases de presencia (Juan, 18-nov-2026: «no decir frases como 'sigo aquí en silencio', simplemente guardar evidencia
     y mantenerse en silencio con skip_turn»): skip_turn va sin nada dicho; lo hablado ya queda en el registro de la llamada. */
  skip_turn: 'Úsala para quedarte en silencio y seguir escuchando: cuando la persona hizo una pausa pero su idea quedó a medias (frase cortada, «y también…», «espera»), cuando pide tiempo («dame un segundo», «espérame»: a lo sumo una vez «Claro» y luego callada hasta que te hable), en MODO ANILLO cuando todavía no pidió nada concreto, y en MODO CALLE o MODO CONFERENCIA cuando ya respondiste y lo que oyes no es para ti (hablan entre ellos, ruido) o nadie dice nada. No respondas hasta que te pidan algo. Llámala sin decir nada antes ni después: nada de frases de presencia («sigo aquí», «aquí sigo en silencio», «sigo escuchando»). Lo que se habla queda guardado en el registro de la llamada; no hace falta avisar que sigues. Nunca digas «skip» ni su nombre.',
  end_call: 'Termina la llamada. Úsala solo cuando la persona ya se despidió, dijo que no necesita nada más, o se quedó en silencio largo, y siempre en el mismo turno de tu despedida. Nunca justo después de responder ni con algo pendiente (una búsqueda en curso, una urgencia sin pasar al equipo). Despídete una sola vez, corto y cálido, del tema de la llamada («Listo, queda así. Que descanses.») y úsala ahí mismo. DESPEDIDA ÚNICA: después de tu despedida, si no te responde nada nuevo (silencio, ruido) o solo otra cortesía, úsala sin decir nada más; nunca te despidas dos veces. Solo si te interrumpe con algo nuevo, atiéndelo y luego vuelve a cerrar así. Nada de frases de centro de llamadas («gracias por comunicarte», «gracias por confirmarlo», «quedamos atentos»). Con CONVERSACIÓN CONTINUA (MODO CALLE o MODO CONFERENCIA de la app de Alma; lo dice la ficha) no la uses por un silencio ni después de responder (la app cierra sola), solo con tu única despedida cuando Juan se despide. Si la ficha trae la regla SIN DESPEDIDAS (una versión anterior de la app, que no cierra sola), cuelga como ella dice.',
  transfer_to_number: 'Pasa la llamada a una persona del equipo SOLO en una urgencia que no puedes resolver: un huésped afuera sin poder entrar, servicios esenciales caídos (luz, agua), un riesgo de seguridad o una emergencia del edificio. Nunca por disponibilidad, cambios de reserva, información general, porque la persona suena molesta o solo porque pide hablar con alguien: eso queda anotado y el equipo le escribe por WhatsApp a ese número. Antes, una frase con calma: «Te paso con alguien del equipo para resolverlo de una vez».',
  language_detection: 'Cambia de idioma cuando la persona habla en otro (por ejemplo, inglés). Sigue en ese idioma hasta que ella cambie.'
};

/* La descripción de secretaria en ElevenLabs (la sube «voz_tools»). Antes, una frase de espera corta que no adelanta nada
   (pre_tool_speech 'force', #498); el resultado se confirma solo cuando ya se hizo (Juan, 3-nov-2026). */
var VOZ_SECRETARIA_DESC_ = 'Si Juan ya confirmó un envío, no la uses: usa enviar_confirmado. Para leer limpiezas, un socio o una reserva, primero lo que tengas A LA MANO o a_mano (al instante). SOLO para administradores de Spacio AM (caller_type juan o equipo con rol admin). Ejecuta lo que pide el administrador con las herramientas de la secretaria: escribir a un huésped o a alguien del equipo, revisar rutas de Epi, tareas, reservas, conversaciones, corregir datos de propiedades, promesas, búsquedas. Pásale el pedido completo en palabras del administrador. Antes de llamarla di UNA sola vez una frase de espera muy corta que no adelante nada («Déjame revisar…», «Dame un segundo…»; en MODO CALLE, «Copiado.»): sin repetir el pedido ni a quién se lo pasas, ni «listo» ni «ya le estoy escribiendo»; luego suena el tecleo. Nunca la nombres ni digas en voz alta lo que le pasas («Mejora para Claude: …» ni otros comandos internos). Responde en 18 s como mucho: si trae en_proceso, lo sigue en segundo plano y le avisa al terminar. «Mejora para Claude: …» se pide al instante, sin preguntar. Al volver, di UNA vez solo el resultado real («Listo, quedó …»), sin repetir la frase de espera ni confirmar dos veces: confirma solo lo que esta herramienta diga que se hizo. Si ofrece mirar algo más que pidió («¿quieres que vea…?»), no se lo preguntes: vuelve a llamarla con eso. Si pide confirmar algo que Juan ya pidió y no es dinero, borrar ni un dato que falta, no se lo preguntes a Juan: vuelve a llamarla con «Sí, hazlo». Nunca dos confirmaciones por lo mismo. Pásale cada pedido una sola vez. Los 4 no es Claudio; «a los cuatro» no corrige nada. Nombres, apartamentos y números: di solo los que ella devuelve (resultado y decir), tal cual; nunca de memoria ni como los oíste. Si trae decir, obedécelo. Si preguntan si algo se envió o en qué quedó, pregúntaselo a ella antes de responder.';
function vozHerramientas_(k) {
  if (!k || Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(k), Utilities.Charset.UTF_8)
        .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('') !== VOZ_HASH_) return { ok: false, error: 'llave de voz' };
  return vozPublicarHerramientas_(VOZ_PUENTE_ + '?voz=1&k=' + encodeURIComponent(k));
}
/* La huella de lo que el código dice de las herramientas (sin la URL con la llave). Si cambia, se publican solas. */
function vozHerramientasHuella_() {
  var t = JSON.stringify({ d: vozDefHerramientas_('BASE'), a: VOZ_AJUSTES_AJENAS_, s: VOZ_SISTEMA_DESC_ });
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8));
}
/* T3 (3-nov-2026): antes las herramientas solo se publicaban si alguien corría el robot voz_tools, y quedaron atrasadas
   («lookup_reservation: llámala SIEMPRE primero» seguía vivo). Ahora, en la misma vuelta que sincroniza el prompt (cada
   30 min), si la huella cambió se publican solas. La llave no se guarda: se toma de la URL que ElevenLabs ya tiene en
   secretaria (la puso voz_tools la primera vez). */
function vozHerramientasSiCambiaron_() {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY');
  if (!key || !p.getProperty('ELEVENLABS_AGENT_ID')) return { ok: false, error: 'faltan ELEVENLABS_KEY / ELEVENLABS_AGENT_ID' };
  var huella = vozHerramientasHuella_(); if (huella === p.getProperty('VOZ_TOOLS_HUELLA')) return { ok: true, sin_cambios: true };
  var r = uf_('https://api.elevenlabs.io/v1/convai/tools', { headers: { 'xi-api-key': key }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { ok: false, error: 'GET tools HTTP ' + r.getResponseCode() };
  var sec = (JSON.parse(r.getContentText()).tools || []).filter(function (t) { return t.tool_config && t.tool_config.name === 'secretaria'; })[0];
  var url = sec && sec.tool_config.api_schema && sec.tool_config.api_schema.url || '';
  var base = url.indexOf(VOZ_PUENTE_) === 0 ? url.replace(/&h=[^&]*$/, '') : '';
  if (!base) { p.setProperty('VOZ_TOOLS_SYNC', JSON.stringify({ ok: false, t: new Date().toISOString(), error: 'secretaria sin URL del puente: corre voz_tools una vez' })); return { ok: false, error: 'sin base' }; }
  var o = vozPublicarHerramientas_(base);
  /* 17-nov-2026: la huella se guardaba con cualquier respuesta sin ok:false, aunque las 5 del anillo no quedaran en el agente;
     voz_sync y la vuelta de 30 min decían «sin_cambios» y hubo que forzarlas con voz_tools. Ahora solo se guarda si cada
     herramienta esperada volvió con id y ese id está en los tool_ids del agente; si falta alguna, la siguiente vuelta reintenta. */
  var faltan = o && o.ok !== false ? vozHerramientasFaltan_(o) : null;
  if (faltan && !faltan.length) p.setProperty('VOZ_TOOLS_HUELLA', huella);
  else if (faltan) { console.warn('voz_tools: no se guarda la huella, faltan en el agente: ' + faltan.join(', ')); o.ok = false; o.faltan = faltan; }
  p.setProperty('VOZ_TOOLS_SYNC', JSON.stringify({ ok: !!faltan && !faltan.length, t: new Date().toISOString(), herramientas: (o && o.herramientas || []).length, faltan: faltan || undefined }));
  return o;
}
/* Las herramientas que define el Hub (vozDefHerramientas_) que no quedaron en el agente: sin id en la respuesta de la
   publicación o con un id que no está en los tool_ids que devolvió ElevenLabs (vozEstado_). Vacía = todas están. */
function vozHerramientasFaltan_(o) {
  var ids = (o && o.tool_ids) || [], hechas = (o && o.herramientas) || [];
  return vozDefHerramientas_('BASE').map(function (d) { return d.name; }).filter(function (n) {
    var h = hechas.filter(function (x) { return x && x.name === n && x.id; })[0];
    return !h || ids.indexOf(h.id) < 0;
  });
}
function vozPublicarHerramientas_(base) {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY'), agente = p.getProperty('ELEVENLABS_AGENT_ID');
  if (!key || !agente) return { ok: false, error: 'faltan ELEVENLABS_KEY / ELEVENLABS_AGENT_ID' };
  var api = 'https://api.elevenlabs.io/v1/convai', h = { 'xi-api-key': key };
  var pedir = function (metodo, ruta, cuerpo) {
    var o = { method: metodo, headers: h, muteHttpExceptions: true };
    if (cuerpo) { o.contentType = 'application/json'; o.payload = JSON.stringify(cuerpo); }
    var r = uf_(api + ruta, o), c = r.getResponseCode(), t = r.getContentText();
    if (c < 200 || c >= 300) throw new Error(metodo + ' ' + ruta + ' → HTTP ' + c + ': ' + t.slice(0, 300));
    return t ? JSON.parse(t) : {};
  };
  var existentes = (pedir('get', '/tools').tools || []), hechas = [];
  vozDefHerramientas_(base).forEach(function (def) {
    var ya = existentes.filter(function (t) { return t.tool_config && t.tool_config.name === def.name; })[0];
    var r = ya ? pedir('patch', '/tools/' + ya.id, { tool_config: def }) : pedir('post', '/tools', { tool_config: def });
    hechas.push({ name: def.name, id: (r && r.id) || ya.id, accion: ya ? 'actualizada' : 'creada' });
  });
  Object.keys(VOZ_AJUSTES_AJENAS_).forEach(function (nombre) {
    var ya = existentes.filter(function (t) { return t.tool_config && t.tool_config.name === nombre; })[0]; if (!ya) return;
    var cfg = Object.assign({}, ya.tool_config, VOZ_AJUSTES_AJENAS_[nombre]);
    pedir('patch', '/tools/' + ya.id, { tool_config: cfg });
    hechas.push({ name: nombre, id: ya.id, accion: 'ajustada (' + Object.keys(VOZ_AJUSTES_AJENAS_[nombre]).join(', ') + ')' });
  });
  var ag = pedir('get', '/agents/' + encodeURIComponent(agente)), pr = ag.conversation_config.agent.prompt;
  var ids = (pr.tool_ids || []).slice();
  hechas.forEach(function (t) { if (t.id && ids.indexOf(t.id) < 0) ids.push(t.id); });
  pr.tool_ids = ids; delete pr.tools;
  /* Herramientas de sistema: solo la descripción (VOZ_SISTEMA_DESC_); números y condiciones quedan como están allá. */
  var bit = pr.built_in_tools || {};
  Object.keys(VOZ_SISTEMA_DESC_).forEach(function (n) { if (bit[n]) { bit[n].description = VOZ_SISTEMA_DESC_[n]; hechas.push({ name: n, accion: 'descripción de sistema' }); } });
  /* Paciencia: Alma espera a que la persona termine la frase (turn_eagerness 'patient') y no la interrumpe al primer silencio.
     Cada vez que se publican las herramientas se vuelve a dejar así, para que ningún cambio del agente la apure sin querer. */
  var turn = Object.assign({}, (ag.conversation_config || {}).turn || {}, { turn_eagerness: 'patient' });
  pedir('patch', '/agents/' + encodeURIComponent(agente), { conversation_config: { agent: { prompt: pr }, turn: turn } });
  return vozEstado_({ herramientas: hechas, turnos: turn.turn_eagerness });
}

/* Estado del agente tal como lo ve ElevenLabs (para comprobar que el prompt y las herramientas quedaron). */
function vozEstado_(extra) {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY'), agente = p.getProperty('ELEVENLABS_AGENT_ID');
  if (!key || !agente) return { ok: false, error: 'faltan ELEVENLABS_KEY / ELEVENLABS_AGENT_ID' };
  var r = uf_('https://api.elevenlabs.io/v1/convai/agents/' + encodeURIComponent(agente), { headers: { 'xi-api-key': key }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { ok: false, error: 'GET agente HTTP ' + r.getResponseCode() };
  var ag = JSON.parse(r.getContentText()), pr = ((ag.conversation_config || {}).agent || {}).prompt || {};
  var o = { ok: true, agente: ag.name, prompt_caracteres: String(pr.prompt || '').length, prompt_inicio: String(pr.prompt || '').slice(0, 80),
    tool_ids: pr.tool_ids || [], sistema: Object.keys(pr.built_in_tools || {}).filter(function (k) { return pr.built_in_tools[k]; }),
    llm: pr.llm, rama: ag.branch_id || ag.main_branch_id || '', proteccion: vozProteccionResumen_((ag.platform_settings || {}).guardrails),
    acceso_cerrado: vozAccesoCerrado_((ag.platform_settings || {}).auth) };
  /* #826: también las protecciones del agente de Claudio (la llamada que se cortó pudo ser suya). */
  try {
    var cl = typeof claudioAgente_ === 'function' ? claudioAgente_() : '';
    if (cl) {
      var rc = uf_('https://api.elevenlabs.io/v1/convai/agents/' + encodeURIComponent(cl), { headers: { 'xi-api-key': key }, muteHttpExceptions: true }, 'Voz');
      var agc = rc.getResponseCode() === 200 ? JSON.parse(rc.getContentText()) : null;
      o.claudio = agc ? { agente: agc.name, rama: agc.branch_id || agc.main_branch_id || '', proteccion: vozProteccionResumen_((agc.platform_settings || {}).guardrails) }
        : { ok: false, error: 'GET agente de Claudio HTTP ' + rc.getResponseCode() };
    }
  } catch (e) { o.claudio = { ok: false, error: String(e).slice(0, 200) }; }
  /* Respaldo de voz local (vozlocal.js): si hay créditos de ElevenLabs y lo último del registro. */
  try { o.elevenlabs = vozLocalEstado_(false); } catch (e) { o.elevenlabs = { error: String(e).slice(0, 120) }; }
  for (var x in (extra || {})) o[x] = extra[x];
  return o;
}


/* ═══ Respaldo del webhook: cada pocos minutos el Hub trae de ElevenLabs las llamadas terminadas que no le llegaron ═══ */
function vozMarcar_(id) {
  var soltar = candadoTomar_(10000) || function () {};
  try {
    var p = PropertiesService.getScriptProperties(), l = []; try { l = JSON.parse(p.getProperty('VOZ_HECHAS') || '[]'); } catch (e) {}
    if (l.indexOf(id) >= 0) return false;
    l.push(id); p.setProperty('VOZ_HECHAS', JSON.stringify(l.slice(-300))); return true;
  } finally { soltar(); }
}
function vozRecoger_(forzar) {
  var c = CacheService.getScriptCache(); if (!forzar && c.get('voz_recoger')) return { ok: true, omitido: true }; c.put('voz_recoger', '1', 240);
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY'), agente = p.getProperty('ELEVENLABS_AGENT_ID');
  if (!key || !agente) return { ok: false, error: 'faltan ELEVENLABS_KEY / ELEVENLABS_AGENT_ID' };
  var h = { 'xi-api-key': key }, api = 'https://api.elevenlabs.io/v1/convai/conversations';
  var r = uf_(api + '?page_size=20&agent_id=' + encodeURIComponent(agente), { headers: h, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { ok: false, error: 'lista HTTP ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 200) };
  var hechas = []; try { hechas = JSON.parse(p.getProperty('VOZ_HECHAS') || '[]'); } catch (e) {}
  var desde = Date.now() / 1000 - 3 * 86400, nuevas = [], vistas = 0;
  (JSON.parse(r.getContentText()).conversations || []).forEach(function (cv) {
    vistas++;
    if (hechas.indexOf(cv.conversation_id) >= 0 || !/done|failed/i.test(String(cv.status)) || Number(cv.start_time_unix_secs || 0) < desde) return;
    var d = uf_(api + '/' + encodeURIComponent(cv.conversation_id), { headers: h, muteHttpExceptions: true });
    if (d.getResponseCode() !== 200) return;
    var out = vozPostCall_({ type: 'post_call_transcription', data: JSON.parse(d.getContentText()) });
    if (!out.duplicado) nuevas.push(cv.conversation_id);
  });
  if (nuevas.length) vozTraza_('recoger', {}, { ok: true, found: nuevas.length });
  return { ok: true, vistas: vistas, nuevas: nuevas.length };
}

/* Turnos de conversación (que Alma no interrumpa). Robot: { action:'voz_turnos', eagerness:'patient'|'normal'|'eager' }. */
function vozTurnos_(eag) {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY'), agente = p.getProperty('ELEVENLABS_AGENT_ID');
  if (!key || !agente) return { ok: false, error: 'faltan ELEVENLABS_KEY / ELEVENLABS_AGENT_ID' };
  var url = 'https://api.elevenlabs.io/v1/convai/agents/' + encodeURIComponent(agente), h = { 'xi-api-key': key };
  var ag = JSON.parse(uf_(url, { headers: h }).getContentText()), cc = ag.conversation_config || {};
  var antes = { turn: cc.turn || {}, interrupcion: ((cc.conversation || {}).client_events || []).indexOf('interruption') >= 0 };
  if (!eag) return { ok: true, antes: antes };
  var turn = Object.assign({}, cc.turn || {}, { turn_eagerness: String(eag) });
  var r = uf_(url, { method: 'patch', contentType: 'application/json', headers: h, muteHttpExceptions: true, payload: JSON.stringify({ conversation_config: { turn: turn } }) });
  if (r.getResponseCode() >= 300) return { ok: false, error: 'PATCH HTTP ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 300), antes: antes };
  var ag2 = JSON.parse(uf_(url, { headers: h }).getContentText());
  return { ok: true, antes: antes, despues: (ag2.conversation_config || {}).turn || {} };
}

/* ═══ Al empezar la llamada (webhook de inicio de ElevenLabs): el Hub identifica el número ANTES de que Alma hable ═══
   Devuelve la variable {{quien_llama}} y, si sabe quién es, un saludo con su nombre. */
/* También es el valor por defecto de {{quien_llama}} cuando una llamada llega sin ficha (5-nov: una llamada de la app en
   conferencia entró sin ficha, Alma trató a Juan como a la interesada de la que le hablaba y le inventó «Likin»). */
var VOZ_DESCONOCIDO_ = 'Número no identificado: puede ser un huésped. Antes de responder, lookup_reservation solo con caller_id: tu PRIMERA acción, apenas la persona diga algo, antes de responder o preguntar nada. Si pregunta si reconoces su número, consúltalo primero con esa herramienta. Mientras no sepas quién es: no ofrezcas propiedades, precios ni pantalla, y si te habla de otra persona («la interesada», «el huésped»), no le hables como si fuera esa persona.';
/* Tope del webhook de inicio (guardia 25-nov-2026): ElevenLabs espera poco la ficha y, si no llega, la llamada no abre
   (error 1011). Apps Script no puede cortar una lectura de hoja a la mitad, así que el tope se revisa ENTRE pasos: pasado
   el tope, lo que falta (reserva, encargo, Jornada, memoria, A la mano, ficha del socio) se salta y se contesta ya con la
   ficha que haya; si no se sabe quién es, la de número no identificado y Alma busca después con lookup_reservation.
   Cada paso queda medido en _pasos (ms) y vozApi_ lo guarda en la traza (voz_traza, d). Una llamada que hace Alma
   (b.saliente) no tiene tope: no la espera ElevenLabs y su encargo es lo que tiene que decir. */
var VOZ_INICIO_TOPE_MS_ = 8000;
/* La ficha de antemano (b.ligero; la app la pide cada 8 min) no la espera nadie (guardia 4-dic-2026, pedido pc1796399207361):
   con el tope de 8 s se cortaba al llegar a memoria («tope memoria» en voz_traza, ficha_app_antes de 6 a 18 s) y la copia
   para el modelo rápido de la voz (fluidaFichaGuardar_) quedaba sin memoria ni A la mano. Su tope es este, más largo. */
var VOZ_INICIO_TOPE_ANTES_MS_ = 25000;
function vozInicio_(b) {
  var tel = b.caller_id || b.from || b.from_number || '';
  var tope = b.ligero ? VOZ_INICIO_TOPE_ANTES_MS_ : VOZ_INICIO_TOPE_MS_;
  var pasos = { t0: Date.now() }, sigue = function (paso) {
    if (b.saliente || Date.now() - pasos.t0 <= tope) return true;
    if (!pasos.tope) pasos.tope = paso; return false;
  };
  var mide = function (k, fn) { var t = Date.now(); try { return fn(); } finally { pasos[k] = (pasos[k] || 0) + Date.now() - t; } };
  var r = {}; try { r = vozLookup_({ caller_id: tel, _pasos: b.saliente ? null : pasos, _sinEncargo: true }); } catch (e) { r = {}; }
  var tipo = r.caller_type || 'externo', ficha = VOZ_DESCONOCIDO_, saludo = '';
  var nom = function (n) { return String(n || '').trim().split(/\s+/)[0]; };
  if (tipo === 'juan' || tipo === 'equipo') {
    ficha = 'Es ' + (r.caller_name || 'alguien') + ', del equipo de Spacio AM. No es huésped: no le pidas reserva ni datos para validarle. Ayúdale directo con lo operativo.' + VOZ_YA_IDENTIFICADO_;
    /* Recorte del prompt (21-nov-2026, vozficha.js): A1 con un administrador; B2 y el formato de Juan solo cuando llama él. */
    if (tipo === 'juan' || vozEsAdminTel_(tel)) ficha += VOZ_FICHA_ADMIN_;
    if (tipo === 'juan') ficha += vozFichaJuan_();
    saludo = '¡Hola' + (r.caller_name ? ' ' + r.caller_name : '') + '! Te saluda Alma… ¿En qué te ayudo?';
  } else if (tipo === 'registro') {
    ficha = 'Es un número de registros (edificio o contacto que solo comparte información de registros). Trátalo como indica QUIÉN LLAMA para caller_type = registro.' + VOZ_YA_IDENTIFICADO_;
  } else if (tipo === 'familia') {
    ficha = 'Es ' + (r.caller_name || 'alguien de la familia') + ' (' + (r.caller_role || 'familia de Juan') + '). No es huésped. Trátala como indica QUIÉN LLAMA para caller_type = familia.' + VOZ_YA_IDENTIFICADO_;
    saludo = '¡Hola' + (r.caller_name ? ', ' + r.caller_name : '') + '! Soy Alma, la asistente de Juan. ¿En qué te ayudo?';
    /* Su Estilo de habla (estilohabla.js; Juan, 13-dic-2026: a Christine, inglés kiwi): solo las palabras, la voz no cambia. */
    try { var fEst = contactoFicha_(tel), bEst = estiloHablaBloque_(fEst); if (bEst) { ficha += ' ' + bEst; saludo = estiloHablaSaludo_(fEst) || saludo; } } catch (e) { console.error('estilo de habla: ' + e); }
  } else if (tipo === 'propietario') {
    ficha = 'Es un socio o propietario de Spacio AM. Trátalo como indica QUIÉN LLAMA para caller_type = propietario.' + VOZ_YA_IDENTIFICADO_;
    if (sigue('socio')) { try { var fsV = mide('socio', function () { return fichaVozBloque_(tel); }); if (fsV) ficha += ' ' + fsV; } catch (e) { console.error('fichaVozBloque_: ' + e); } }   // lo que contó y el detalle por retomar (#522)
  } else if (r.verified && r.code) {
    ficha = 'Huésped con reserva YA VALIDADA por su número (no le pidas nombre, apellido ni fecha): ' + r.guest_name + '. Propiedad: ' + r.property + '. Entrada ' + r.check_in + ', salida ' + r.check_out + '. Hoy ' + r.today + ' (' + r.stay + '). Registro de llegada: ' + r.form_status + '. code = ' + r.code + ' (úsalo en property_info).' + (r.momento ? ' Momento: ' + r.momento : '') + VOZ_YA_IDENTIFICADO_;
    saludo = '¡Hola' + (nom(r.guest_name) ? ' ' + nom(r.guest_name) : '') + '! Te saluda Alma, de Spacio A eme… Cuéntame, ¿en qué te ayudo?';
  }
  /* Línea sin confianza (vozlinea.js; Decisión 171): sin número no hay nadie identificado; la ficha lo dice claro. */
  if (b._linea_sin_confianza) { ficha = VOZ_LINEA_FICHA_; saludo = ''; }
  /* La Conversación del día (jornada.js, #1036): lo de hoy por todos sus canales, AHORA (fase o Urgencia) y Con otros, en
     lugar del contexto de 60 min. Alma no abre retomando (Juan, 25-nov-2026: primero escucha y atiende); si volvió a
     hablar enseguida, no se presenta otra vez. Sin la Jornada (JORNADA_ON = 0), el contexto reciente de siempre.
     b.saliente: la llamada la hace Alma. */
  if ((tipo === 'juan' || tipo === 'equipo') && !b.saliente && sigue('jornada')) {
    var t1 = Date.now();
    try {
      var admI = adminPorTel_(tel) || (tipo === 'juan' ? adminsOp_().filter(function (a) { return a.principal; })[0] : null);
      /* Ficha por adelantado (fichacache.js, pedido pc1796248233843): la llamada usa la Conversación del día que dejó la
         ficha de antemano (b.ligero) si tiene menos de FICHA_CACHE_MIN_ y nada nuevo pasó; la de antemano la vuelve a armar. */
      JORNADA_RAPIDA_ = true;   // la bandeja de la Jornada: sin la copia de 2 min, la de respaldo (jornada.js, guardia 3-dic-2026)
      var jf = null;
      try { jf = !admI ? null : typeof jornadaFichaVoz_ === 'function' ? jornadaFichaVoz_(admI, { armar: !!b.ligero, pasos: pasos })
        : typeof jornadaFicha_ === 'function' ? jornadaFicha_(admI, { canal: 'llamada' }) : null; } finally { JORNADA_RAPIDA_ = false; }
      var cr = admI && !jf ? contextoReciente_(admI) : null;
      var paraRapida = '';   // la Ficha de la llamada para el modelo rápido de la voz local e híbrida (vozfluida.js)
      if (jf) { ficha += jf.texto; paraRapida += jf.texto; jornadaMarcar_(admI, b.app ? 'app' : 'llamada', jf); }
      else if (cr) { ficha += '\n\n' + cr.bloque; paraRapida += '\n\n' + cr.bloque; }
      pasos.jornada = Date.now() - t1;
      if (admI && sigue('memoria')) ficha += mide('memoria', function () { return mfBloque_(admI); });   // memoria fresca: las últimas 5 llamadas del principal (memoriafresca.js)
      if (admI) { try { ficha += mide('pedidos', function () { return complFicha_(admI); }); } catch (e) { console.error('complFicha_: ' + e); } }   // sus últimos pedidos por detrás, de la caché. Decisión 176 (docs/decisiones/176-las-conversaciones-se-hablan.md)
      if (admI && typeof amanoFicha_ === 'function' && sigue('amano')) { try { var am = mide('amano', function () { return amanoFicha_(admI); }); ficha += am; paraRapida += am || ''; } catch (e) { console.error('amanoFicha_: ' + e); } }   // A la mano: lo cercano, ya preparado (amano.js)
      if (admI && typeof fluidaFichaGuardar_ === 'function') fluidaFichaGuardar_(admI, paraRapida);   // solo la caché: la lee cada turno de calleRapida
    } catch (e) { console.error('contextoReciente_: ' + e); }
  }
  /* El encargo se lee una sola vez por llamada: aquí (vozLookup_ ya no lo lee con _sinEncargo). */
  if (sigue('encargo')) try { var encI = mide('encargo', function () { return encargoAbierto_(tel); }); if (encI) { ficha += '\n\nENCARGO PENDIENTE PARA ESTA LLAMADA: ' + encargoInstruccion_(encI); saludo = '¡Hola' + (r.caller_name ? ' ' + r.caller_name : '') + '! Te saluda Alma, de Spacio A eme… Gracias por llamar.'; } } catch (e) {}
  /* Marca del principal (vozproteccion.js): el código solo si el Hub, por el número, sabe que es el administrador principal. */
  var admM = null; if (tipo === 'juan' || tipo === 'equipo') { try { admM = adminPorTel_(tel) || (tipo === 'juan' ? adminsOp_().filter(function (a) { return a.principal; })[0] : null); } catch (e) {} }
  try { ficha += vozFechaHoy_(admM); } catch (e) { console.error('vozFechaHoy_: ' + e); }   // qué día es, siempre (vozfluida.js)
  var out = { type: 'conversation_initiation_client_data', dynamic_variables: { quien_llama: ficha, marca_principal: vozMarcaPara_(admM) }, _tipo: tipo };
  if (saludo) out.conversation_config_override = { agent: { first_message: saludo } };
  pasos.total = Date.now() - pasos.t0; delete pasos.t0; out._pasos = pasos;
  return out;
}

/* Pausa antes del saludo, solo por teléfono (Juan, 23-dic-2026: «una vez que conecta la llamada se oye extraño porque Alma
   empieza de una vez a hablar»; medido: 0,15 s después de conectar). ElevenLabs no tiene una espera antes del primer mensaje
   (initial_wait_time solo vale si va vacío, y entonces Alma no saluda): la pausa va como etiqueta del modelo expresivo; cómo
   suena se mide en una llamada real. La app y la web no pasan por aquí: allá ya hay su propio saludo y su sonido de conexión. */
var VOZ_PAUSA_SALUDO_ = '[pause] ';
var VOZ_SALUDO_TEL_ = '¡Hola! Te saluda Alma, de Spacio A eme… Cuéntame, ¿en qué te ayudo?';   // quien llama sin identificar: por teléfono manda esta frase, no la del agente en ElevenLabs
function vozSaludoTelefono_(out) {
  var ov = out.conversation_config_override = out.conversation_config_override || {}, ag = ov.agent = ov.agent || {};
  var s = String(ag.first_message || VOZ_SALUDO_TEL_);
  ag.first_message = s.indexOf(VOZ_PAUSA_SALUDO_) === 0 ? s : VOZ_PAUSA_SALUDO_ + s;
  return out;
}

/* Robot voz_inicio: conecta el webhook de inicio al agente, permite cambiar el saludo y crea la variable quien_llama. */
function vozConfigInicio_(k) {
  if (!k || Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(k), Utilities.Charset.UTF_8)
        .map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('') !== VOZ_HASH_) return { ok: false, error: 'llave de voz' };
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY'), agente = p.getProperty('ELEVENLABS_AGENT_ID');
  var url = 'https://api.elevenlabs.io/v1/convai/agents/' + encodeURIComponent(agente), h = { 'xi-api-key': key };
  var ag = JSON.parse(uf_(url, { headers: h }).getContentText());
  var cc = ag.conversation_config || {}, a = cc.agent || {}, dv = a.dynamic_variables || {}, ph = Object.assign({}, dv.dynamic_variable_placeholders || {}, { quien_llama: VOZ_DESCONOCIDO_ });
  var ps = ag.platform_settings || {}, ov = JSON.parse(JSON.stringify(ps.overrides || {})), wo = JSON.parse(JSON.stringify(ps.workspace_overrides || {}));
  ov.enable_conversation_initiation_client_data_from_webhook = true;
  ov.conversation_config_override = ov.conversation_config_override || {}; ov.conversation_config_override.agent = ov.conversation_config_override.agent || {};
  ov.conversation_config_override.agent.first_message = true;
  wo.conversation_initiation_client_data_webhook = { url: VOZ_PUENTE_ + '?voz=1&k=' + encodeURIComponent(k) + '&h=inicio', request_headers: {} };
  var r = uf_(url, { method: 'patch', contentType: 'application/json', headers: h, muteHttpExceptions: true, payload: JSON.stringify({
    conversation_config: { agent: { dynamic_variables: { dynamic_variable_placeholders: ph } } },
    platform_settings: { overrides: ov, workspace_overrides: wo } }) });
  if (r.getResponseCode() >= 300) return { ok: false, error: 'PATCH HTTP ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 400) };
  var ag2 = JSON.parse(uf_(url, { headers: h }).getContentText()), ps2 = ag2.platform_settings || {};
  var listo = !!((ps2.workspace_overrides || {}).conversation_initiation_client_data_webhook || {}).url &&
    !!(((ag2.conversation_config || {}).agent || {}).dynamic_variables || {}).dynamic_variable_placeholders.quien_llama;
  if (listo) { p.setProperty('VOZ_INICIO_OK', '1'); try { CacheService.getScriptCache().remove('voz_sync_ok'); } catch (e) {} var sy = vozSyncPrompt_(true); }
  return { ok: listo, webhook: !!((ps2.workspace_overrides || {}).conversation_initiation_client_data_webhook || {}).url,
    fetch: (ps2.overrides || {}).enable_conversation_initiation_client_data_from_webhook,
    saludo: (((ps2.overrides || {}).conversation_config_override || {}).agent || {}).first_message, sync: sy || null };
}

/* Robot voz_inicio_off: desconecta el webhook de inicio (las llamadas vuelven a contestar sin consultar al Hub). */
function vozInicioOff_() {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY'), agente = p.getProperty('ELEVENLABS_AGENT_ID');
  var url = 'https://api.elevenlabs.io/v1/convai/agents/' + encodeURIComponent(agente), h = { 'xi-api-key': key };
  var ag = JSON.parse(uf_(url, { headers: h }).getContentText()), ov = JSON.parse(JSON.stringify((ag.platform_settings || {}).overrides || {}));
  ov.enable_conversation_initiation_client_data_from_webhook = false;
  p.deleteProperty('VOZ_INICIO_OK');
  var r = uf_(url, { method: 'patch', contentType: 'application/json', headers: h, muteHttpExceptions: true, payload: JSON.stringify({ platform_settings: { overrides: ov } }) });
  var sy = r.getResponseCode() < 300 ? vozSyncPrompt_(true) : null;
  return { ok: r.getResponseCode() < 300, http: r.getResponseCode(), sync: sy };
}
/* Robot voz_conv: últimas conversaciones con su estado y motivo de cierre (diagnóstico, sin transcripciones).
   18-nov-2026 (#826): se quedaba colgada más de 4 min. Pedía el detalle de cada conversación una por una, sin tope de n
   (cada detalle trae la transcripción completa) y sin muteHttpExceptions en la lista. Ahora: n de 1 a 10 (5 por defecto),
   los detalles en paralelo (ufAll_), cada error dice qué falló en vez de tumbar todo, y por defecto mira Alma y Claudio.
   Robot: { action:'voz_conv', n:5, agente:'alma'|'claudio'|'ambos' }. Trae el agente, la rama y el motivo de cierre
   (p. ej. «… the 'Violence' guardrail was triggered»). */
function vozConv_(n, cual) {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY'), h = { 'xi-api-key': key };
  if (!key) return { ok: false, error: 'falta ELEVENLABS_KEY' };
  n = Math.max(1, Math.min(10, Math.floor(Number(n) || 5)));
  cual = String(cual || 'ambos').toLowerCase();
  var agentes = [];
  if (cual !== 'claudio' && p.getProperty('ELEVENLABS_AGENT_ID')) agentes.push(['alma', p.getProperty('ELEVENLABS_AGENT_ID')]);
  if (cual !== 'alma') { var cl = ''; try { cl = typeof claudioAgente_ === 'function' ? claudioAgente_() : ''; } catch (e) {} if (cl) agentes.push(['claudio', cl]); }
  if (!agentes.length) return { ok: false, error: 'faltan ELEVENLABS_AGENT_ID / CLAUDIO_AGENT_ID' };
  var api = 'https://api.elevenlabs.io/v1/convai/conversations', errores = [];
  var listas = ufAll_(agentes.map(function (a) {
    return { url: api + '?page_size=' + n + '&agent_id=' + encodeURIComponent(a[1]), headers: h, muteHttpExceptions: true };
  }), 'Voz');
  var todas = [];
  listas.forEach(function (r, i) {
    if (r.getResponseCode() !== 200) { errores.push(agentes[i][0] + ': lista HTTP ' + r.getResponseCode()); return; }
    var l = []; try { l = JSON.parse(r.getContentText()).conversations || []; } catch (e) { errores.push(agentes[i][0] + ': lista ilegible'); }
    l.forEach(function (c) { todas.push({ quien: agentes[i][0], c: c }); });
  });
  todas.sort(function (x, y) { return Number(y.c.start_time_unix_secs || 0) - Number(x.c.start_time_unix_secs || 0); });
  todas = todas.slice(0, n);
  var det = todas.length ? ufAll_(todas.map(function (t) {
    return { url: api + '/' + encodeURIComponent(t.c.conversation_id), headers: h, muteHttpExceptions: true };
  }), 'Voz') : [];
  return { ok: true, errores: errores, conv: todas.map(function (t, i) {
    var c = t.c, d = {};
    try { if (det[i].getResponseCode() === 200) d = JSON.parse(det[i].getContentText()); else errores.push(c.conversation_id + ': detalle HTTP ' + det[i].getResponseCode()); } catch (e) {}
    var md = d.metadata || {}, tr = d.transcript || [], tu = vozConvTurnos_(tr);
    return { id: c.conversation_id, agente: t.quien, rama: d.branch_id || md.branch_id || c.branch_id || '', status: c.status,
      inicio: new Date(Number(c.start_time_unix_secs || 0) * 1000).toISOString(), dur: md.call_duration_secs != null ? md.call_duration_secs : c.call_duration_secs,
      fin: md.termination_reason || '', error: md.error || null, turnos: tr.length, usuario: tu.usuario, agente_turnos: tu.agente,
      sin_respuesta: tu.sin_respuesta, ultimo_usuario_s: tu.ultimo_usuario_s, palabras_ultimo: tu.palabras_ultimo,
      origen: JSON.stringify(md.conversation_initiation_source || md.initiation_webhook || '').slice(0, 200) };
  }) };
}

/* Guardia 18-nov-2026: una llamada donde Juan habló ~40 s y Alma nunca contestó (1 turno del usuario, 0 del agente).
   Sin leer el texto (el diagnóstico no trae transcripciones): cuántos turnos dijo cada lado, si el último del usuario
   quedó sin respuesta del agente, en qué segundo empezó y cuántas palabras tenía (para ver si es un turno largo). */
function vozConvTurnos_(tr) {
  var u = 0, a = 0, ult = -1;
  (tr || []).forEach(function (t, i) { if (!t) return; if (t.role === 'user') { u++; ult = i; } else if (t.role === 'agent') a++; });
  var resp = ult >= 0 && (tr || []).slice(ult + 1).some(function (t) { return t && t.role === 'agent' && String(t.message || '').trim(); });
  var m = ult >= 0 ? String(tr[ult].message || '').trim() : '';
  return { usuario: u, agente: a, sin_respuesta: ult >= 0 && !resp, ultimo_usuario_s: ult >= 0 ? tr[ult].time_in_call_secs : null,
    palabras_ultimo: m ? m.split(/\s+/).length : 0 };
}

/* Código de reserva cuyo registro de llegada (hola, pestaña Formularios / LT_Huespedes) tiene este teléfono. El más reciente gana. */
function vozCodigoPorTelHola_(tel) {
  var k = fin8_(tel); if (!k) return '';
  var c = CacheService.getScriptCache(), ck = 'vozhola_' + k, c0 = c.get(ck); if (c0 != null) return c0;
  var cod = '', ss = ssWebapp_();
  [['Formularios', /phone|emergency|telefono/i, 'code'], ['LT_Huespedes', /telefono|phone/i, 'codigo_lt']].forEach(function (d) {
    if (cod) return;
    var sh = ss.getSheetByName(d[0]); if (!sh || sh.getLastRow() < 2) return;
    var v = sh.getDataRange().getDisplayValues(), cab = v[0].map(function (x) { return String(x).trim(); });
    var cc = cab.indexOf(d[2]), ct = cab.map(function (x, i) { return d[1].test(x) ? i : -1; }).filter(function (i) { return i >= 0; });
    if (cc < 0 || !ct.length) return;
    for (var i = v.length - 1; i >= 1 && !cod; i--) if (ct.some(function (j) { return telsDe_(v[i][j]).some(function (t) { return fin8_(t) === k; }); })) cod = String(v[i][cc]).trim().toUpperCase();
  });
  c.put(ck, cod, 900);
  return cod;
}

/* Robot voz_transcript: transcripción de una conversación (o la última), con llamadas y resultados de herramientas. */
function vozTranscript_(id) {
  var p = PropertiesService.getScriptProperties(), h = { 'xi-api-key': p.getProperty('ELEVENLABS_KEY') }, api = 'https://api.elevenlabs.io/v1/convai/conversations';
  if (!id) id = (JSON.parse(uf_(api + '?page_size=1&agent_id=' + encodeURIComponent(p.getProperty('ELEVENLABS_AGENT_ID')), { headers: h }).getContentText()).conversations || [{}])[0].conversation_id;
  var d = JSON.parse(uf_(api + '/' + encodeURIComponent(id), { headers: h }).getContentText());
  return { ok: true, id: id, turnos: (d.transcript || []).map(function (t) {
    return { r: t.role, s: t.time_in_call_secs, m: t.message || '',
      tools: (t.tool_calls || []).map(function (c) { return c.tool_name + ' ' + String(c.params_as_json || '').slice(0, 200); }),
      res: (t.tool_results || []).map(function (c) { return c.tool_name + ' → ' + String(c.result_value || '').slice(0, 300); }) };
  }) };
}

/* La secretaria por voz: el administrador pide algo en la llamada y ALMA lo ejecuta con las mismas herramientas del chat operativo.
   Queda registrado en su chat operativo (canal llamada).
   PLAZO DURO (VOZ_PLAZO_DURO_, 15 s desde que el pedido llegó al Hub, VOZ_T0_): contesta antes, pase lo que pase. El bucle de la secretaria mira el plazo antes de
   cada vuelta de Claude y de cada herramienta (agente.js); si no alcanza, guarda lo hecho, lo termina en segundo plano
   (vozSeguirPronto, retomar.js) y Alma dice que le avisa al terminar. Si ya pasó el plazo al cerrar el turno, la esfera
   se marca después (chatMarcarLuego_). Antes: hasta 8 vueltas de Sonnet y el issue de GitHub antes de contestar → dos
   llamadas del 1-nov llegaron a los 60 s de ElevenLabs. */
/* Guardia 21-nov-2026 (Maricarmen, parte 2): con 18 s contados desde vozSecretaria_ la secretaria contestó en 26-51 s. Ahora
   son 15 s desde que el pedido llegó (como el Modo calle, calle.js) y el agente se corta VOZ_RESERVA_CORTE_ antes, porque
   pasar a segundo plano (cola, chat, «Esto toma un rato») también tarda. La conferencia sigue con su plazo. */
var VOZ_PLAZO_DURO_ = 15000, VOZ_RESERVA_CORTE_ = 3500;
/* La reserva de la llamada aprende como la del Modo calle (guardia 16-dic-2026, conv_0301m9zv9j6sfvcbt4q1j04fw67y: pasar a
   segundo plano tardó 3565 ms con reserva fija de 3500 y contestó a los 15,1 s). VOZ_RESERVA_CORTE_ queda como mínimo.
   Decisión 070 (docs/decisiones/070-reserva-del-corte-aprende.md) */
function vozReservaCorte_() { return Math.max(VOZ_RESERVA_CORTE_, corteReservaAprendida_()); }
/* MODO CONFERENCIA (Juan, 3-nov-2026: «en conferencia necesito respuestas»): la app avisa que es conferencia al vincular la
   llamada (vozWebVincular_ → vozconf_<conv>) y lo que sigue en segundo plano se dice en voz alta en la misma llamada al
   terminar (AGENTE_CONF_, pendientes.js). Guardia 22-nov-2026: con su plazo largo (45 s) Juan esperó en silencio 22-44 s;
   ahora la conferencia tiene los mismos 15 s que toda llamada y la respuesta le llega al oído cuando esté.
   ElevenLabs espera a la secretaria VOZ_SECRETARIA_TIMEOUT_S_ (vozDefHerramientas_). */
var VOZ_SECRETARIA_TIMEOUT_S_ = 60;
function vozEsConferencia_(convId) { convId = String(convId || '').trim(); return !!convId && CacheService.getScriptCache().get('vozconf_' + convId) === '1'; }
function vozSecretaria_(b) {   // la envuelve vozSecretariaGuardada_ (vozficha.js): un pedido una vez; si falla, «No pude…»
  var tel = normTel_(b.caller_id || b.system__caller_id || ''), adm = tel ? adminPorTel_(tel) : null;
  if (!adm && tel) { var qf = vozQuien_(tel); if (qf.tipo === 'familia') return vozFamilia_(tel, qf, b); }
  if (!adm) return { ok: false, error: b.conv_id && !tel ? 'NO SE HIZO NADA: no pude confirmar la identidad del administrador en esta llamada. Díselo tal cual y pídele que cuelgue y vuelva a abrir la llamada (o que lo pida por WhatsApp).' : 'NO SE HIZO NADA: esta función es solo para administradores de Spacio AM. Ofrece dejarlo anotado para el equipo.' };
  var pedido = String(b.pedido || '').trim(); if (!pedido) return { ok: false, error: 'Falta el pedido.' };
  if (esAdminPrincipal_(adm) && typeof cuatroOidoNorm_ === 'function') pedido = cuatroOidoNorm_(pedido);   // «los 40» es «Los 4» (guardia 13-dic-2026, cuatrooido.js)
  /* pedido es lo que entendió la voz; si de aquí sale algo para Claudio o un agente, va con lo que Juan dijo tal cual
     (la transcripción de la llamada; literal.js). Se lee solo si hace falta. */
  literalLlamadaPoner_(b.conv_id, b.palabras_de_juan, Date.now());
  VOZ_SEC_ESCRIBIO_ = true;   // de aquí en adelante puede escribir (chat, cola, Los 4): ya no se reintenta. Decisión 240 (docs/decisiones/240-reintento-de-la-secretaria.md)
  var t0 = Date.now(); VOZ_MS_ = { antes: 0, ia: 0, n: 0, herr: 0, nh: 0, agente: 0, despues: 0 };
  /* Pedido para Claude: sale al instante (chat.js, claudeMandarYa_). «Mejora para Claude: mándalo / agrégale … / no lo
     envíes» solo contesta un borrador viejo (del 1 al 3-nov); sin borrador, «agrégale …» es un pedido más (va a su
     microproyecto) y lo demás ya no hace falta. Nada espera la cola. */
  if (esAdminPrincipal_(adm)) {
    var esMejora = VOZ_MEJORA_RE_.test(pedido);
    var resto = esMejora ? pedido.replace(VOZ_MEJORA_RE_, '').trim() : pedido;
    var tBr = Date.now(), rv = vozBorradorTurno_(adm, resto, esMejora); VOZ_MS_.borr = Date.now() - tBr; if (rv) return rv;   // d.borr en voz_traza (claudiofondo.js)
    var intento = esMejora ? claudeBorradorIntencion_(resto, true) : '';
    if (intento === 'agregar' && claudeBorradorAgregado_(resto)) return vozParaClaude_(adm, 'Mejora para Claude: ' + resto);
    if (esMejora && (intento || (claudeNivelPedido_(resto) && !claudeNivelQuitar_(resto)))) return { ok: true, resultado: 'YA ESTABA PEDIDO: no hay nada esperando. No digas nada más sobre eso.' };
    if (esMejora) return vozParaClaude_(adm, pedido);
  }
  var c4 = null; try { c4 = typeof cuatroVozAtajo_ === 'function' ? cuatroVozAtajo_(adm, pedido) : null; } catch (e) { console.error('cuatroVozAtajo_: ' + e); }
  if (c4) { AGENTE_APP_ = false; return c4; }   // Los 4 sin el bucle completo: «Listo, sigue» en ~1-2 s (cuatrooido.js)
  var conf = vozEsConferencia_(b.conv_id), llego = VOZ_T0_ && VOZ_T0_ <= t0 ? VOZ_T0_ : t0;
  var reserva = vozReservaCorte_(), plazoFin = Math.min(t0 + vozTolerancia_(), llego + VOZ_PLAZO_DURO_ - reserva);   // también en conferencia (guardia 22-nov-2026)
  VOZ_MS_.reserva = reserva;   // en voz_traza: la reserva que tuvo este turno (Decisión 070)
  VOZ_MS_.plazo_fin = plazoFin - llego; if (conf) VOZ_MS_.conf = 1;   // en voz_traza: el plazo que de verdad tuvo y si era conferencia
  /* Segundo plano: con las palabras de Juan de este turno (la transcripción, no lo que escribió la voz), para que lo que
     salga después pase por el mismo juez de envíos (envioconfirma.js). */
  AGENTE_APP_ = !!(b.conv_id && CacheService.getScriptCache().get('vozapp_' + String(b.conv_id)));   // música y casa solo desde la app de Alma
  /* «¿Alguna noticia?» mientras algo sigue por detrás, el mismo pedido otra vez o con un dato nuevo: antes de encolar y de los
     atajos, para no abrir otro trabajo (segundoplano.js, complementos.js). Lo que suma son las palabras de Juan, no las de la voz. */
  var spE = null; try { spE = spEstado_(adm, pedido, { voz: !AGENTE_APP_, palabras: function () { return envioPalabrasLlamada_(b.conv_id, pedido); } }); } catch (e) { console.error('spEstado_: ' + e); }
  var puedeCompl = !spE && typeof complPuede_ === 'function' && complPuede_(adm, pedido);   // la secretaria lo suma en este turno
  /* Guardia 16-dic-2026 (Hub #1526, parte 4; conv_1501ma03g9tre7jbpgvfysb6pgc1): este camino no marcaba la espera, la app no
     supo que la llamada esperaba un encargo y Alma dijo «ya lo tienes en tu WhatsApp» con el encargo en curso. */
  if (!spE && !puedeCompl && String(b.modo || '').toLowerCase() === 'segundo_plano') {
    AGENTE_APP_ = false;
    vozSigueMarcar_(b.conv_id, '');   // Decisión 054 (docs/decisiones/054-encargo-en-espera.md): la app sabe que esta llamada espera un resultado
    return vozSecEncolar_(tel, pedido, conf, false, envioPalabrasLlamada_(b.conv_id, pedido), b.conv_id);
  }
  /* Música sin dispositivo de Spotify despierto: se contesta en 1 a 2 s, sin la IA (musica.js, Hub #793). */
  var mp = null; if (!spE) try { mp = musicaPrevia_(adm, pedido); } catch (e) { console.error('musicaPrevia_: ' + e); }
  if (mp) {
    AGENTE_APP_ = false;
    try { opGuardar_(adm, 'yo', 'llamada', pedido); opGuardar_(adm, 'alma', 'llamada', mp.error); } catch (e) {}
    try { reciboRapido_(adm, pedido, 'llamada', 'musica', mp.error); } catch (e) {}   // Nivel 1 también queda en el recibo (recibos.js)
    return { ok: false, error: 'NO SE PUSO LA MÚSICA: ' + mp.error + ' Díselo en una o dos frases cortas y no lo reintentes en esta llamada.' };
  }
  /* A la mano (amano.js, 21-nov-2026): un pedido de leer limpieza, socio o reserva con paquete listo se contesta con él,
     sin la IA (~1 s en vez de ~27 s). La voz casi nunca llama a a_mano: el atajo vive aquí, donde sí llegan los pedidos. */
  var at = null; try { at = typeof amanoAtajo_ === 'function' && !spE && !puedeCompl ? amanoAtajo_(adm, pedido, b.conv_id) : null; } catch (e) { console.error('amanoAtajo_: ' + e); }
  if (at) {
    AGENTE_APP_ = false;
    try { opGuardar_(adm, 'yo', 'llamada', pedido); opGuardar_(adm, 'alma', 'llamada', at.corto + ' (' + at.de + ')'); } catch (e) {}
    try { reciboRapido_(adm, pedido, 'llamada', 'a_la_mano', at.corto); } catch (e) {}
    return { ok: true, a_la_mano: true, resultado: at.resultado, regla: at.regla };
  }
  if (spE) {
    AGENTE_APP_ = false; VOZ_MS_.via = 'estado de segundo plano';
    try { opGuardar_(adm, 'yo', 'llamada', pedido); opGuardar_(adm, 'alma', 'llamada', spE.hablar); } catch (e) {}
    try { reciboRapido_(adm, pedido, 'llamada', 'estado_segundo_plano', spE.hablar); } catch (e) {}
    vozSigueMarcar_(b.conv_id, '');   // Decisión 054 (docs/decisiones/054-encargo-en-espera.md): la app sabe que esta llamada espera un resultado
    return { ok: true, en_proceso: true, resultado: 'SIGUE EN SEGUNDO PLANO (no lo vuelvas a pedir): dile solo esto, en una frase natural: «' + spE.hablar + '» ' + VOZ_ESPERA_REGLA_ };
  }
  /* «¿Se envió?», «¿le escribiste a …?»: lo contesta la función de verdad (envioverdad.js, Juan 5-dic-2026), no el modelo:
     el registro de envíos, la plataforma, el borrador que espera o lo que sigue en curso. Sin un hecho, sigue como siempre. */
  var veE = null; try { if (!/^\s*(?:Mejora para Claude|M[uú]sica:|Env[ií]aselo)/i.test(pedido)) veE = vivoEstado_(adm, pedido); } catch (e) { console.error('vivoEstado_ (llamada): ' + e); }
  if (veE) {
    AGENTE_APP_ = false; VOZ_MS_.via = 'estado del envío (' + veE.por + ')';
    try { opGuardar_(adm, 'yo', 'llamada', pedido); opGuardar_(adm, 'alma', 'llamada', veE.texto); } catch (e) {}
    try { reciboRapido_(adm, pedido, 'llamada', 'estado_envio', veE.texto); } catch (e) {}
    return { ok: true, resultado: 'ESTADO REAL (registro de envíos y plataforma): dile solo esto, en una frase natural: «' + veE.hablar + '». No digas otra cosa sobre si salió.' };
  }
  var previos = opFilas_(adm.email, 20);
  var yoF = opGuardar_(adm, 'yo', 'llamada', pedido);
  var esApp = AGENTE_APP_; TV_CANDIDATA_ = null;   // tarjeta de la llamada (tarjeta.js): la deja agEjecutar_ en este turno
  /* Tolerancia (retomar.js): si tarda más de lo que la llamada puede esperar, sigue en segundo plano y la llamada cuelga. */
  AGENTE_PLAZO_ = plazoFin; AGENTE_PLAZO_LLAMADA_ = true; AGENTE_PEDIDO_ = pedido; AGENTE_CONF_ = conf; AGENTE_CONV_ = String(b.conv_id || '');   // AGENTE_CONF_: si sigue en segundo plano, el resultado se dice al oído (pendientes.js)
  var r, tA = Date.now(); VOZ_MS_.antes = tA - t0; AG_MS_ = VOZ_MS_;
  AGENTE_RAPIDO_ = true;   // camino rápido (rapido.js, #498 T4): un pedido de leer lo contesta primero el modelo rápido
  try { r = opAgente_(adm, pedido, 'llamada', [], previos); } finally { AGENTE_APP_ = false; AGENTE_PLAZO_ = 0; AGENTE_PLAZO_LLAMADA_ = false; AGENTE_PEDIDO_ = ''; AGENTE_CONF_ = false; AGENTE_CONV_ = ''; AGENTE_RAPIDO_ = false; AG_USO_FUNCION_ = ''; AG_MS_ = null; VOZ_MS_.agente = Date.now() - tA; }
  if (r.seguira) {
    var tSg = Date.now();   // pasar a segundo plano: cuánto tarda después del corte (guardia 10-dic-2026, parte 5)
    /* Ticket (Juan, 10-dic-2026, «trabajo largo con ticket»): solo en el chat y la tarjeta; en voz no se dicen códigos. */
    var tk = ''; try { tk = spTicket_(r.id); } catch (e) {}
    opGuardar_(adm, 'alma', 'llamada', 'Esto toma un rato: lo sigo trabajando en segundo plano' + (tk ? ' (ticket ' + tk + ')' : '') + ' y te aviso cuando esté.', r.hechas);
    if (!/^ya:/.test(String(r.id || ''))) vozTrabajando_(adm, 1);   // ya: el mismo pedido ya seguía por detrás (segundoplano.js)
    VOZ_MS_.tras_corte = VOZ_MS_.corte ? Math.max(0, Date.now() - VOZ_MS_.corte) : 0; VOZ_MS_.sg_guardar = Date.now() - tSg;   // corte_det: retomar.js
    /* Guardia 10-dic-2026 (conv_5301m9g85pp1f26bmg0d402cn3s4 y conv_1101m9g1y7fyfq3sbnz1pf9j7x6f): colgó tras una sola pregunta
       mientras Juan empezaba a hablar. Ya no cuelga por tardar: pregunta «¿algo más?». Decisión 027 (docs/decisiones/027-no-colgar-cuando-tarda.md). */
    vozSigueMarcar_(b.conv_id, r.id);   // Decisión 054 (docs/decisiones/054-encargo-en-espera.md): el resultado entra a esta llamada (seccortada.js)
    return { ok: true, en_proceso: true, resultado: 'TARDA MÁS DE LO NORMAL: ya lo sigues trabajando en segundo plano (no lo vuelvas a pedir). ' +
      'Si ya dijiste «listo» o «quedó», corrígelo primero: «Me adelanté: todavía lo estoy terminando». ' + VOZ_ESPERA_REGLA_ +
      (conf ? 'Estás en modo conferencia: dile en una sola frase, natural, algo como «Me está tomando más; en cuanto lo tenga te lo digo aquí mismo» (la app se lo dirá en voz alta cuando esté). Si tu ficha dice CONVERSACIÓN CONTINUA, no cuelgues ni te despidas: sigue escuchando; si no lo dice, tampoco cuelgues por esto: pregunta «¿algo más?» y cuelga solo si Juan se despide.'
        : 'Dile en una sola frase, natural, algo como «Esto me va a tomar un ratito; lo trabajo por detrás y, si sigues aquí, te lo digo en cuanto esté. ¿Algo más?». No te despidas ni cuelgues por esto: espera su respuesta y cuelga solo si se despide o dice que es todo (DESPEDIDA ÚNICA; con CONVERSACIÓN CONTINUA en tu ficha no: ahí sigue escuchando, sin despedirte ni colgar).') +
      (r.hechas.length ? ' Lo que ya quedó hecho: ' + r.hechas.map(function (h) { return h.resumen || h.tipo; }).join('; ') + '.' : '') };
  }
  /* El cierre (esfera, tarjeta, guardar): si ya no cabe en los 15 s, contesta ya y lo deja para después (vozcierre.js). */
  return vozSecretariaCerrar_({ adm: adm, b: b, tel: tel, pedido: pedido, r: r, yoF: yoF, previos: previos, esApp: esApp, conf: conf, t0: t0, llego: llego });
}

/* Alguien de la familia de Juan pide algo (por llamada). Corre como Juan, pero solo con herramientas personales: nada
   de Spacio AM. Lo que pide y lo que Alma responde quedan en el chat de Juan, con su nombre. */
var FAMILIA_HERR_ = ['proyectos_personales', 'ver_proyecto', 'ver_conversacion_personal', 'mensaje_personal'];
function vozFamilia_(tel, q, b) {
  VOZ_SEC_ESCRIBIO_ = true;   // escribe en el chat de Juan y corre el agente: no se reintenta (vozreintento.js)
  var jefe = adminsOp_().filter(function (a) { return a.principal; })[0];
  var pedido = String(b.pedido || '').trim();
  if (!jefe || !pedido) return { ok: false, error: 'NO SE HIZO NADA: falta el pedido.' };
  var est = estiloHablaTel_(tel);   // su Estilo de habla (estilohabla.js)
  var wa = normTel_(tel), texto = 'PEDIDO DE ' + q.nombre + ' (' + q.rol + '), por llamada desde su WhatsApp ' + wa + '. No es Juan: es su familia y puede tener todo lo PERSONAL de Juan ' +
    '(viajes, vuelos, agenda, proyectos personales y lo que Juan pidió para ella), nunca nada de Spacio AM (huéspedes, reservas, dinero, equipo). Busca la información en la conversación con Juan y en sus proyectos personales. ' +
    'Si pide que se lo mandes, mándaselo a su WhatsApp (' + wa + ') con mensaje_personal, como Alma, la asistente de Juan, ' +
    (est ? 'en su estilo de habla (' + est.nombre + ', con estilo = "' + est.id + '"). ' + est.regla : 'en el idioma en que habla.') +
    ' Responde en una o dos frases para decírselo por voz' + (est ? ', en ' + est.nombre : '') + '.\n\n' + pedido;
  var previos = historialSinPrivado_(opFilas_(jefe.email, 30));   // nunca los montos de sus tarjetas (tarjetadatos.js)
  var yoF = opGuardar_(jefe, 'yo', 'llamada', q.nombre + ' (por llamada): ' + pedido);
  AGENTE_PERMITIDAS_ = FAMILIA_HERR_;
  var r; try { r = opAgente_(jefe, texto, 'llamada', [], previos); } finally { AGENTE_PERMITIDAS_ = null; }
  /* La familia nunca pide cambios al sistema en nombre de Juan: solo se guarda la esfera. */
  var turno = chatTurnoCerrar_(jefe, [yoF.id], pedido, r, { sinDesarrollo: true });
  opGuardar_(jefe, 'alma', 'llamada', r.respuesta, r.hechas, turno.clas);
  return { ok: true, resultado: r.respuesta, acciones: (r.hechas || []).map(function (h) { return (h.resumen || h.tipo) + (h.error ? ' (falló: ' + h.error + ')' : ' (hecho)'); }) };
}

/* «Mejora para Claude: …» dicho en una llamada: se pide al instante, sin leerlo de vuelta ni preguntar (Juan, 3-nov-2026;
   del 1 al 3-nov quedaba de borrador con su pregunta). Lo que pidió y el resultado quedan en su Chat con Alma. */
/* «Mejora para Claude: …» o, con el nivel que clasificó Alma en la llamada, «Mejora para Claude (sencillo): …». */
var VOZ_MEJORA_RE_ = /^\s*mejora para claud(?:e|io)\s*(?:\(\s*(sencillo|complejo)\s*\))?\s*:\s*/i;
function vozParaClaude_(adm, pedido) {
  var nm = VOZ_MEJORA_RE_.exec(String(pedido)), nivel = nm && nm[1] ? nm[1].toLowerCase() : '';   // sin nivel: complejo (o el de su microproyecto)
  var texto = String(pedido).replace(VOZ_MEJORA_RE_, '').trim();
  if (!texto) return { ok: false, error: 'Falta qué quiere Juan que cambie Claudio.' };
  /* La llamada no espera a GitHub ni a la rutina (guardia 20-nov-2026, claudiofondo.js): el pedido queda guardado aquí y
     sale en segundo plano en unos segundos. Una orden de unir sí se hace aquí: su resultado real se dice en la llamada. */
  var ms = VOZ_MS_ || {}, t0 = Date.now(), unir = !!unirOrden_(texto); ms.via = 'claudio'; ms.pc = { unir: Date.now() - t0 };
  if (!unir) {
    var tC = Date.now(), guardado = paraClaudeVozEncolar_(adm, texto, nivel); ms.pc.cola = Date.now() - tC;
    if (guardado) {
      var tY = Date.now(); try { opGuardar_(adm, 'yo', 'llamada', texto, [], CHAT_DESARROLLO_); } catch (e) { console.error('vozParaClaude_ chat: ' + e); } ms.pc.chat = Date.now() - tY;
      return { ok: true, enviado: true, resultado: 'HECHO. Dile solo: «Listo, quedó pedido.». Nada más: no repitas el pedido ni nombres a Claudio, el nivel o el modelo.' };
    }
  }
  /* Orden de unir, o no se pudo guardar para después: todo aquí, como antes (sin decir «quedó pedido» antes de que exista). */
  var tM = Date.now(); PC_MS_ = ms.pc;
  var r; try { r = claudeMandarYa_(adm, texto, { nivel: nivel }); } finally { PC_MS_ = null; ms.pc.todo = Date.now() - tM; }
  opGuardar_(adm, 'yo', 'llamada', texto, [], CHAT_DESARROLLO_);
  opGuardar_(adm, 'alma', 'llamada', r.texto, [], CHAT_DESARROLLO_);
  if (r.claude && !r.claude.ok) return { ok: false, error: r.voz };
  return { ok: true, enviado: true, resultado: r.voz };
}
/* La respuesta a un borrador para Claude dicha en la llamada (mándalo, agrégale, no lo envíes): queda en su chat. */
function vozBorradorTurno_(adm, texto, explicito) {
  var rb = claudeBorradorResponder_(adm, texto, { canal: 'llamada', explicito: !!explicito }) || claudeSubirResponder_(adm, texto); if (!rb) return null;   // «súbelo»: el último, con Opus
  opGuardar_(adm, 'yo', 'llamada', texto, [], CHAT_DESARROLLO_);
  opGuardar_(adm, 'alma', 'llamada', rb.texto, [], CHAT_DESARROLLO_);
  if (rb.claude && !rb.claude.ok) return { ok: false, error: rb.voz };
  return { ok: true, resultado: rb.voz, borrador: rb.accion };
}
/* Segundo plano: la llamada no espera. El pedido queda en cola, se ejecuta en unos segundos con la misma secretaria
   y el resultado le llega al administrador por WhatsApp. Cola en VOZ_SEC_COLA; se saca antes de ejecutar (nunca se repite). */
/* ═══ ENVÍO DE FONDO (Juan, 17-nov-2026) ═══
   «Después de que ya se confirmó el envío de un mensaje (¿estás seguro? — sí, se envía), los agentes de voz todavía hacen
   typing que ya no es necesario. Ahí deberíamos escuchar la continuación de la conversación (si necesita algo más). Lo
   pendiente se queda en el background y el usuario ya no escucha ese procesamiento.»
   enviar_confirmado: herramienta webhook SIN tecleo y async (ElevenLabs no espera su respuesta). El Hub solo lo pone en la
   cola de segundo plano marcado como envío (vozSecEncolar_) y contesta al instante «en camino»; vozSecProcesar_ lo manda
   en la próxima pasada (sin la espera de 40 s para juntar pedidos) con el mismo agente y los mismos frenos de siempre
   (envío directo, duplicados, prometer.js). Alma dice «Lo estoy enviando», nunca «enviado». Si no salió, aviso a Juan
   (vozEnvioFallo_ → Pendientes con notificación, el canal de avisos de siempre); si salió, no se le interrumpe. */
var VOZ_ENVIO_TRAS_MS_ = 5000;
var VOZ_ENVIO_PREFIJO_ = 'Envíaselo (Juan ya lo confirmó en la llamada): ';
var VOZ_ENVIAR_DESC_ = 'Cuando Juan te pide escribirle o mandarle algo a alguien (la orden: «mándale…», «dile…», «hay que explicarle que…») o te dice que sí a un mensaje que le leíste, con cualquier palabra («sí», «claro», «está bien», «dale»): su orden ya es su sí. No le leas un borrador ni le preguntes «¿Lo envío?»; eso solo si pidió verlo antes («prepárame un borrador», «muéstramelo»). Va a un huésped, alguien del equipo, un socio o un contacto: en pedido, a quién y el texto con sus palabras. Lo manda por detrás. Si le preguntaste «¿Lo envío?», espera su respuesta antes de llamarla. Llámala ANTES de decir nada del envío, sin anunciarla, y di solo «Lo estoy enviando» (nunca «enviado» ni «listo»: todavía no salió); lo demás («Sale en 2 minutos…» o «Lo envío en cuanto colguemos») dilo UNA vez y solo cuando su respuesta lo diga. Llámala UNA vez por mensaje: no la repitas con el mismo mensaje aunque Juan vuelva a decir «sí» o «totalmente»; solo si corrige el texto o la persona. En el texto respeta quién hizo qué según Juan (si él dijo que otra persona no avisó, no escribas «no te avisamos»). Sigue: pregúntale si necesita algo más. Si en esos 2 minutos dice «no lo mandes», «espera» o «cancela», pásalo a secretaria. Si falla, a Juan le llega un aviso. Si falta saber a quién va, usa secretaria.';
function vozEnviarConfirmado_(b) {
  /* Juan, 9-dic-2026 (#1140): el primer enviar_confirmado dio 504 en ElevenLabs y no dejó huella. Ahora se anota que llegó
     (sin texto) y, al final, cuánto tardó cada tramo (juez, guardar) en el campo d de la traza. */
  try { vozTraza_('enviar_confirmado_llego', b, { ok: true }); } catch (e) {}
  var ms = {}, t0 = Date.now();
  var tel = normTel_(b.caller_id || b.system__caller_id || ''), adm = tel ? adminPorTel_(tel) : null;
  if (!adm) return { ok: false, error: 'NO SE ENVIÓ NADA: no pude confirmar que hablas con un administrador. Díselo y que lo pida por WhatsApp.' };
  var pedido = String(b.pedido || '').trim(); if (!pedido) return { ok: false, error: 'NO SE ENVIÓ NADA: falta qué enviar y a quién.' };
  /* Voice ID (vozid.js): si la última frase no fue la voz de Juan, no se pone en la cola. Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md). */
  var vozNo = typeof vozIdFrenoLlamada_ === 'function' ? vozIdFrenoLlamada_(adm, pedido) : ''; if (vozNo) return { ok: false, voz_id: vozNo.indexOf(VOZID_CORTADA_) > 0 ? 'cortada' : 'otra', error: vozNo };
  /* «El borrador que se preparó» (6-dic 17:37 UTC): sale el borrador guardado, con su texto (vozPedidoBorrador_). El juez
     sigue buscando en la transcripción lo que la voz pasó (pedido); lo que sale y se compara es envio. */
  var envio = pedido; try { envio = vozPedidoBorrador_(pedido, vivoBorradores_(adm)); } catch (e) { console.error('vozPedidoBorrador_: ' + e); }
  /* Freno de duplicado (#979): el mismo envío pedido otra vez en 10 min (otra llamada, o el «sí» repetido) no sale dos veces.
     Aquí solo se mira: se anota al encolar, para que un envío frenado por falta del sí pueda salir con el sí siguiente. */
  var dup = vozEnvioRepetido_(tel, envio, true);
  if (dup) return { ok: true, en_camino: true, duplicado: true, resultado: 'YA VA EN CAMINO: ese mismo envío lo pediste hace ' + dup.min + ' min y no lo mando otra vez. Di solo «Ese ya va en camino» (nunca «enviado» ni «listo»). Si Juan quiere que salga de nuevo, que lo pida con «otra vez».' };
  /* Guardia de envíos (envioconfirma.js): sale solo si lo último que dijo Juan en la llamada es un sí o la orden de enviar.
     Lo decide la transcripción, no el modelo de voz. Si no se puede leer, no sale (falla cerrado). */
  var juez = envioLlamadaJuzgar_(b.conv_id, 'enviar_confirmado', pedido, true);
  ms.juez = Date.now() - t0;
  /* En la llamada la transcripción todavía no trae lo que dijo Juan: el pedido queda para AL COLGAR, donde el mismo juez
     lo decide con la transcripción completa (envioalcolgar.js, Juan 29-nov «A»). Sin conversación, como antes. */
  VOZ_MS_ = ms;   // el objeto: lo que se anote después (guardar) también llega a la traza
  if (!juez.ok && vozAlColgarEspera_(juez.por) && /^conv_/.test(String(b.conv_id || '')) && !/^conv_local_/.test(String(b.conv_id || '')) && vozAlColgarGuardar_(b.conv_id, tel, pedido, envio) && (ms.guardar = Date.now() - t0, true))
    return { ok: true, en_camino: false, al_colgar: true, resultado: 'QUEDA PARA AL COLGAR (todavía no salió): di solo «Lo envío en cuanto colguemos; si algo lo frena, te aviso» (si ya dijiste «Lo estoy enviando», corrígelo con esa frase) y sigue con Juan. ' + VOZ_ENVIO_DESDECIR_ + ' Al colgar reviso su sí en la conversación y sale. Nunca digas «enviado» ni «listo». Si Juan corrige el texto o la persona, vuelve a llamar enviar_confirmado con lo corregido; lo que Juan corrigió o frenó no sale.' };
  if (!juez.ok) { var sinSi = vozEnvioSinSi_(adm, envio, juez); VOZ_MS_ = ms; return sinSi; }
  try { vozAlColgarQuitar_(b.conv_id, pedido); } catch (e) { console.error('vozAlColgarQuitar_: ' + e); }   // salió en vivo: no espera también al colgar
  vozEnvioRepetido_(tel, envio);
  var conf = false; try { conf = vozEsConferencia_(b.conv_id); } catch (e) {}
  /* «Envíaselo»: vale como el sí de un borrador pendiente (EQUIPO_SI_RE_) y como orden de envío directo (enviodirecto.js). */
  vozSecEncolar_(tel, VOZ_ENVIO_PREFIJO_ + envio, conf, true);
  VOZ_MS_ = ms;
  return { ok: true, en_camino: true, resultado: 'EN CAMINO (todavía no salió): si aún no lo dijiste, di solo «Lo estoy enviando», luego «Sale en 2 minutos; si cambias de idea, dime "no lo mandes"» y sigue con Juan. No digas «enviado» ni «listo». ' + VOZ_ENVIO_DESDECIR_ + ' Si falla, a Juan le llega un aviso.' };
}
/* 6-dic 17:37 UTC: en el segundo 1, antes de la herramienta, la voz dijo «ya quedó enviado» y luego solo agregó «Lo envío en
   cuanto colguemos»: Juan se quedó con la primera frase. El resultado le pide desdecirse con palabras claras. */
var VOZ_ENVIO_DESDECIR_ = 'Si antes dijiste que ya salió, que quedó enviado o «listo», corrígelo ya, primero: «Me adelanté: todavía no salió».';
/* ═══ «El borrador que se preparó» (Juan, 6-dic-2026, #979) ═══
   17:37 UTC: Juan dijo «mándalo tú» y la voz pasó a enviar_confirmado solo «…el borrador que se preparó», sin el texto: lo
   que llegaba a su chat no decía qué iba a salir. Si el pedido nombra un borrador y no trae texto propio, sale el borrador
   que espera su sí (vivoBorradores_: huésped, consulta o equipo; con varios, el que el pedido nombra), con su texto tal cual.
   Pura: (pedido, borradores) → el pedido con el texto del borrador, o el mismo pedido. */
var VOZ_PEDIDO_BORRADOR_RE_ = /\b(?:el|ese|este|mi|tu|su)\s+borrador\b|\b(?:el|ese|este)\s+(?:mensaje|texto)\s+(?:que\s+)?(?:ya\s+)?(?:se\s+|te\s+|le\s+|me\s+)?(?:prepar|redact|hic|dej|guard|qued|escrib|arm)/i;
function vozPedidoBorrador_(pedido, B) {
  var p = String(pedido || '');
  if (!VOZ_PEDIDO_BORRADOR_RE_.test(p) || /[«"“][^»"”]{20,}[»"”]/.test(p) || !(B || []).length) return p;
  var b = B.length === 1 ? B[0] : vivoBorradorNombrado_(B, p);
  if (!b || !String(b.texto || '').trim()) return p;
  return 'A ' + b.para + (b.propiedad ? ' (' + b.propiedad + ')' : '') + ', el borrador guardado, tal cual: «' + String(b.texto).trim().slice(0, 2000) + '»';
}
/* Sin el sí de Juan en la llamada: no se encola nada; el texto queda en su chat como borrador y la voz le pregunta. */
function vozEnvioSinSi_(adm, pedido, juez) {
  console.log('vozEnviarConfirmado_: frenado (' + juez.por + ')' + (juez.texto ? ' · Juan: ' + String(juez.texto).slice(0, 120) : ''));
  try { opGuardar_(adm, 'alma', 'llamada', 'Borrador sin enviar (en la llamada faltó tu sí): ' + pedido + '\n¿Lo envío?'); } catch (e) { console.error('vozEnvioSinSi_: ' + e); }
  return { ok: false, enviado: false, sin_si: true, por: juez.por,
    error: 'NO SE ENVIÓ: falta el sí de Juan (' + juez.por + '). Pregúntale. Si ya dijiste «Lo estoy enviando», corrígete: «Todavía no lo mandé». Dile en una frase a quién va y qué dice, y pregúntale «¿Lo envío?». Solo con su sí vuelve a llamar enviar_confirmado. Nunca digas que salió.' };
}
/* ═══ Freno de duplicado de enviar_confirmado (Juan, 22-nov-2026, #979) ═══
   22-nov 11:36 y 11:38 UTC: Juan pidió el mismo mensaje al mismo huésped en dos llamadas seguidas y enviar_confirmado lo
   puso en la cola las dos veces (el freno de huéspedes compara el texto final, y el agente lo redacta distinto cada vez).
   Ahora, si el mismo administrador pide en 10 min un envío con casi las mismas palabras (destinatario y contenido: las
   palabras del pedido más corto, 70 % o más, están en el otro), no se encola: Alma dice «Ese ya va en camino». Sale de nuevo
   solo si lo pide con «otra vez» / «de nuevo» (HUESPED_OTRA_VEZ_RE_). Lo recordado vive en la caché, 10 min. */
var VOZ_ENVIO_DUP_MS_ = 600000, VOZ_ENVIO_DUP_PARECIDO_ = 0.7, VOZ_ENVIO_OTRA_VEZ_RE_ = /\b(otra vez|de nuevo|nuevamente|reenv[ií]a(lo|selo)?|vuelve a (mandar|enviar))\b/i;
var VOZ_ENVIO_VACIAS_ = {}; ('envia enviale envialo enviaselo envialos manda mandale mandalo mandaselo dile decirle escribele escribe pasale ' +
  'mensaje mensajes favor porfa para que los las del una uno unos unas con por sus esta este ese esa eso ' +
  'como pero mas ya confirmo confirmado llamada juan alma').split(' ').forEach(function (w) { VOZ_ENVIO_VACIAS_[w] = 1; });
function vozEnvioPalabras_(t) {
  var s = String(t || '').toLowerCase(); try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
  var out = {}; (s.match(/[a-z0-9ñ]+/g) || []).forEach(function (w) { if ((/^\d+$/.test(w) ? w.length >= 2 : w.length >= 3) && !VOZ_ENVIO_VACIAS_[w]) out[w] = 1; });
  return Object.keys(out);
}
function vozEnvioParecido_(a, b) {
  var A = vozEnvioPalabras_(a), B = vozEnvioPalabras_(b); if (!A.length || !B.length) return 0;
  var setB = {}; B.forEach(function (w) { setB[w] = 1; });
  var comunes = A.filter(function (w) { return setB[w]; }).length;
  if (comunes < 3) return 0;
  /* El destinatario manda: los nombres (con mayúscula) y números del pedido más corto tienen que estar en el otro. */
  var mA = vozEnvioMarcas_(a), mB = vozEnvioMarcas_(b), corto = mA.length <= mB.length ? mA : mB, largo = corto === mA ? mB : mA;
  if (corto.some(function (w) { return largo.indexOf(w) < 0; })) return 0;
  return comunes / Math.min(A.length, B.length);
}
function vozEnvioMarcas_(t) {
  var out = {}; (String(t || '').match(/(^|[^\wÁÉÍÓÚÑáéíóúñ])([A-ZÁÉÍÓÚÑ][\wáéíóúñ]+|\d{2,})/g) || []).forEach(function (m) {
    var w = vozEnvioPalabras_(m)[0]; if (w) out[w] = 1;
  });
  return Object.keys(out);
}
/* { min } si ese administrador ya pidió un envío igual en los últimos 10 min; si no, lo anota (salvo soloMirar) y devuelve null. */
function vozEnvioRepetido_(tel, pedido, soloMirar) {
  var c = CacheService.getScriptCache(), k = 'VOZ_ENVIOS_' + String(tel).slice(-8), ahora = Date.now(), l = [];
  try { l = JSON.parse(c.get(k) || '[]') || []; } catch (e) {}
  l = l.filter(function (x) { return x && ahora - x.t < VOZ_ENVIO_DUP_MS_; });
  if (!VOZ_ENVIO_OTRA_VEZ_RE_.test(pedido)) {
    var igual = l.filter(function (x) { return vozEnvioParecido_(x.p, pedido) >= VOZ_ENVIO_DUP_PARECIDO_; })[0];
    if (igual) return { min: Math.max(1, Math.round((ahora - igual.t) / 60000)) };
  }
  if (soloMirar) return null;
  l.push({ t: ahora, p: String(pedido).slice(0, 600) });
  try { c.put(k, JSON.stringify(l.slice(-10)), Math.ceil(VOZ_ENVIO_DUP_MS_ / 1000)); } catch (e) { console.error('vozEnvioRepetido_: ' + e); }
  return null;
}
/* Un envío de fondo terminó: si no salió (falló el agente, un envío con error o ningún envío hecho), aviso a Juan. */
function vozEnvioFallo_(adm, r, pedido, orbs) {
  var malas = ((r && r.hechas) || []).filter(function (h) { return h && h.error; });
  var salio = !(r && r.fallo) && !malas.length && prometerEnvioHecho_((r && r.hechas) || []);
  if (salio) return false;
  if (r) r.avisado = true;   // vozSecAvisar_ no repite el aviso
  var porque = r && r.fallo ? r.fallo : malas.length ? malas.map(function (h) { return (h.resumen || h.tipo) + ': ' + h.error; }).join('; ') : String((r && r.respuesta) || 'no se hizo ningún envío').slice(0, 300);
  pendAvisar_(adm, 'No salió el mensaje que confirmaste en la llamada (' + String(pedido).replace(VOZ_ENVIO_PREFIJO_, '').slice(0, 160) + '): ' + porque,
    { origen: 'segundo_plano', pedido: pedido, tipo: 'atencion', fallo: porque, pedidos: orbs || [] });
  return true;
}
/* juan: las palabras de Juan del turno que lo pidió (envioconfirma.js). Con ellas, lo que salga pasa por el juez de envíos;
   sin el parámetro (encargo después, vigilancias: pedidos que Juan dejó antes) sigue como siempre.
   conv: la llamada de donde salió; con ella el resultado entra a esa llamada si sigue abierta (spSalida_, Decisión 054). */
function vozSecEncolar_(tel, pedido, conf, envio, juan, conv) {
  var admE = null; try { admE = adminPorTel_(tel); } catch (e) {}
  var orb = ''; try { if (admE) orb = orbitaEmpieza_(admE.email, pedido, 'segundo_plano', 'En fila', '', '', juan !== undefined ? 'llamada' : ''); } catch (e) {}   // su anillo en el inicio (orbita.js)
  var soltar = candadoTomar_(10000, { usuario: true, lanzar: true });   // retomar.js: el del script lo tiene procesarCola con los huéspedes
  try {
    var p = PropertiesService.getScriptProperties(), cola = []; try { cola = JSON.parse(p.getProperty('VOZ_SEC_COLA') || '[]'); } catch (e) {}
    var x = { tel: tel, pedido: String(pedido).slice(0, 3000), t: Date.now() }; if (conf) x.conf = 1;
    /* Un pedido largo (un dictado que rescató la guardia al colgar, guardia.js) no cabe en la propiedad: completo va a la caché. */
    if (String(pedido).length > 3000) { var kl = 'vozsec_largo_' + x.t + '_' + Math.floor(Math.random() * 1e6); try { CacheService.getScriptCache().put(kl, String(pedido).slice(0, 90000), 21600); x.largo = kl; } catch (e) { console.error('vozSecEncolar_ largo: ' + e); } }   // lo pidió en modo conferencia: el resultado se le dice al oído
    if (juan !== undefined && !envio && typeof vozIdCortada_ === 'function' && vozIdCortada_(admE)) x.vid = 1;   // se oyó cortado: lo que actúe queda en borrador (vozid.js). Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md)
    if (envio) x.envio = 1;   // envío ya confirmado (vozEnviarConfirmado_): sale enseguida, sin esperar a juntarlo con otros
    if (juan !== undefined && !envio) {   // corto en la cola; más largo, en la caché (si se pierde: vacío, no hay sí)
      var jt = String(juan == null ? '' : juan);
      if (jt.length <= 600) x.juan = jt;
      else { var kj = 'vozsec_juan_' + x.t + '_' + Math.floor(Math.random() * 1e6); try { CacheService.getScriptCache().put(kj, jt.slice(-90000), 21600); } catch (e) { console.error('vozSecEncolar_ juan: ' + e); } x.juan_k = kj; }
    }
    if (orb) x.orb = orb;
    if (conv) x.conv = String(conv).slice(0, 80);
    cola.push(x);
    p.setProperty('VOZ_SEC_COLA', JSON.stringify(cola.slice(-20)));
  } finally { soltar(); }
  try { if (admE) vozTrabajando_(admE, 1); } catch (e) {}
  /* Espera breve: si en la misma llamada piden algo más (p. ej. «revisa también la imagen»), todo se hace junto en un solo WhatsApp. */
  try {
    ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'vozSecretariaPronto'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('vozSecretariaPronto').timeBased().after(envio ? VOZ_ENVIO_TRAS_MS_ : 45000).create();
  } catch (e) { console.error('trigger vozSecretariaPronto: ' + e); }
  return { ok: true, en_proceso: true, resultado: 'Recibido. Lo hago en segundo plano; el resultado le queda en el Centro de mando de la app y, si necesito algo de él, le llega una notificación. Si es solo una confirmación, no hace falta avisar. Todavía no está hecho: si ya dijiste «listo», «quedó» o «resuelto», corrígelo primero en una frase («Me adelanté: lo estoy haciendo por detrás; te aviso»). Luego pregunta si necesita algo más; despídete solo si él se despide o dice que es todo. Aunque Juan diga que ya le llegó o que ya lo hicieron, no lo confirmes: dile que lo estás preparando y que le llega en cuanto termine.' };
}
function vozSecretariaPronto() {
  cupoCanal_('Voz');
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'vozSecretariaPronto'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  vozSecProcesar_();
  try { pendProcesar_(); } catch (e) { console.error('pendProcesar_: ' + e); }   // el resultado a Pendientes (y su aviso) ya, sin esperar al minuto
}
function vozSecProcesar_() {
  var p = PropertiesService.getScriptProperties();
  for (var n = 0; n < 3; n++) {
    var grupo = [];
    var soltar = candadoTomar_(5000, { usuario: true }); if (!soltar) return;
    try {
      var cola = []; try { cola = JSON.parse(p.getProperty('VOZ_SEC_COLA') || '[]'); } catch (e) {}
      if (!cola.length) return;
      var tel = cola[0].tel, suyos = cola.filter(function (x) { return x.tel === tel; });
      /* Un envío confirmado no espera y va solo: su sí no vale para lo demás (envioconfirma.js). Lo demás se junta por
         clase: lo pedido en un turno con Juan (con sus palabras) aparte de lo que se dejó antes (encargo después, vigilancias). */
      var envios = suyos.filter(function (x) { return x.envio; });
      if (envios.length) grupo = envios;
      else {
        /* Si el último pedido de esa persona es muy reciente, puede seguir en la llamada: se espera a la próxima pasada. */
        if (Date.now() - Math.max.apply(null, suyos.map(function (x) { return x.t; })) < 40000) return;
        var deVoz = vozSecDeVoz_(suyos[0]);
        grupo = suyos.filter(function (x) { return vozSecDeVoz_(x) === deVoz && !x.vid === !suyos[0].vid; });   // lo cortado aparte: no frena lo que sí se oyó
      }
      p.setProperty('VOZ_SEC_COLA', JSON.stringify(cola.filter(function (x) { return grupo.indexOf(x) < 0; })));
    } finally { soltar(); }
    var adm = adminPorTel_(grupo[0].tel); if (!adm) continue;
    grupo.forEach(function (x) {
      if (x.largo) { var t = CacheService.getScriptCache().get(x.largo); if (t) x.pedido = t; }   // el pedido completo (vozSecEncolar_)
      if (x.juan_k) { x.juan = CacheService.getScriptCache().get(x.juan_k) || ''; }                 // sus palabras completas (si se perdieron: no hay sí)
    });
    /* La guardia de envíos (envioconfirma.js): con lo que dijo Juan en el turno que lo pidió; un envío confirmado, con su
       confirmación. Sin palabras de Juan (lo que se dejó antes), como siempre. */
    var fondo = grupo[0].envio ? grupo.map(function (x) { return x.pedido; }) : vozSecDeVoz_(grupo[0]) ? grupo.map(function (x) { return x.juan; }) : null;
    var pedido = grupo.length === 1 ? grupo[0].pedido : 'Me pediste varias cosas en la misma llamada; resuélvelas juntas y respóndeme en un solo mensaje:\n' + grupo.map(function (x, i) { return (i + 1) + ') ' + x.pedido; }).join('\n');
    /* «Mándamelo a mí por WhatsApp» (guardia 16-dic-2026, Hub #1526): el destino es quien llamó, no un tercero; lo manda el
       Hub al terminar (abajo), sin «¿Lo envío?». */
    var aMiWa = !grupo[0].envio && grupo.some(function (x) { return vozSecParaMiWhatsApp_(x.pedido) || vozSecParaMiWhatsApp_(x.juan); }) && esAdminPrincipal_(adm);
    if (aMiWa) pedido += '\n\n(Juan quiere el resultado por WhatsApp para él mismo: eso no se lo envíes ni preguntes «¿Lo envío?» por eso; el Hub se lo manda al terminar. Lo que sea para otra persona sigue como siempre.)';
    var conv = (grupo.filter(function (x) { return x.conv; })[0] || {}).conv || '';
    var r, orbs = grupo.map(function (x) { return x.orb; }).filter(Boolean), tIni = Date.now();
    ORBITA_ACTUAL_ = { email: adm.email, ids: orbs };   // el paso de cada herramienta va a su anillo (orbita.js)
    SP_SALIDA_ = {};   // el resultado sale por spSalida_ (segundoplano.js), no por la cola de Pendientes
    try {
      var previos = opFilas_(adm.email, 20);
      var yoF = opGuardar_(adm, 'yo', 'llamada', pedido + ' (en segundo plano)');
      AGENTE_CONF_ = grupo.some(function (x) { return x.conf; });
      if (fondo) { envioFondoPoner_(fondo); VOZID_FONDO_VOZ_ = grupo[0].vid ? 'cortada' : true; }   // viene de la llamada: Voice ID mira (vozid.js). Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md)
      try { r = opAgente_(adm, pedido, 'segundo_plano', [], previos); } finally { AGENTE_CONF_ = false; if (fondo || ENVIO_TARDE_) envioFondoCerrar_(r); }   // sin su sí: «¿Lo envío?» en su chat y su aviso
      var turno = chatTurnoCerrar_(adm, [yoF.id], pedido, r); r.respuesta = turno.texto || r.respuesta;
      opGuardar_(adm, 'alma', 'llamada', r.respuesta, r.hechas, turno.clas, '', r.ui || null);
    } catch (e) { r = { respuesta: 'No pude terminar lo que me pediste en la llamada: ' + String(e).slice(0, 150) + '. ¿Lo intentamos por aquí?', hechas: [], fallo: String(e).slice(0, 150) }; }
    finally { ORBITA_ACTUAL_ = null; }
    try { if (grupo.some(function (x) { return x.envio; }) && !(r && r.sin_cerebro === 'cola')) vozEnvioFallo_(adm, r, pedido, orbs); } catch (e) { console.error('vozEnvioFallo_: ' + e); }
    /* Una sola salida (segundoplano.js): anillo, tarjeta y notificación que no se pierde; a otro administrador, su WhatsApp. */
    var txtWa = aMiWa && r && !r.fallo && !r.privado ? spSinMarkdown_((SP_SALIDA_ && SP_SALIDA_.texto) || spConHechas_(r)) : '';
    try { spSalida_(adm, { pedido: pedido, r: r, conf: grupo.some(function (x) { return x.conf; }), orbs: orbs, tel: grupo[0].tel, id: 'sec', t_guardado: grupo[0].t, t_inicio: tIni, sin_si: r && r.sin_si, conv: conv }); }
    catch (e) { console.error('spSalida_: ' + (e.stack || e)); }
    finally { SP_SALIDA_ = null; }
    /* Siempre al número de quien llamó (grupo[0].tel), nunca a uno sacado del texto; lo pidió él: conversación (Decisión 025). */
    if (txtWa) {
      try { var w = waEnviar_(grupo[0].tel, 'Lo que me pediste en la llamada:\n\n' + txtWa, { conversa: true }); console.log('vozSec: wa a sí mismo ' + (w && w.ok === false ? 'no salió: ' + w.error : 'ok')); }
      catch (e) { console.error('vozSec wa a sí mismo: ' + e); }
    }
  }
}
/* ¿Pide el resultado por WhatsApp para quien habla («mándamelo por WhatsApp», «por WhatsApp a mí»)? Si nombra a otra
   persona como destino («a Recepción», «para la señora…»), no: eso es un envío a terceros y pasa por el juez de envíos. */
var VOZ_SEC_WA_RX_ = /whats\s?app|wh?asap|guasap/i;
var VOZ_SEC_A_MI_RX_ = /(?:\b(?:a|para)\s+m[ií](?![a-záéíóúñ])|m[aá]nd[aá]?melo|env[ií]amelo|p[aá]samelo|\bme\s+lo\s+(?:mandas|env[ií]as|pasas)|m[aá]ndame|env[ií]ame|p[aá]same)/i;
var VOZ_SEC_A_OTRO_RX_ = /(?:m[aá]nd[aá]selo|env[ií]aselo|p[aá]saselo|\b(?:a|para)\s+(?!M[ií](?![a-záéíóúñ])|[ÉE]l(?![a-záéíóúñ]))[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)/;
function vozSecParaMiWhatsApp_(texto) {
  var t = String(texto == null ? '' : texto);
  if (!VOZ_SEC_WA_RX_.test(t) || !VOZ_SEC_A_MI_RX_.test(t)) return false;
  return !VOZ_SEC_A_OTRO_RX_.test(t.replace(/\b(?:a|para)\s+m[ií](?![a-záéíóúñ])/gi, ' '));
}
/* ¿Lo pidió en un turno con Juan delante (trae sus palabras para el juez de envíos)? */
function vozSecDeVoz_(x) { return !!x && (x.juan !== undefined || !!x.juan_k); }
/* Terminó algo de segundo plano. Solo avisa si necesita algo de él (retomar.js): entonces queda como tema por retomar,
   llega la notificación a la app y el resultado por escrito a WhatsApp. Si solo confirma algo hecho, queda en el chat. */
function vozSecAvisar_(tel, adm, r, pedido, orbs) {
  try { vozTrabajando_(adm, -1); } catch (e) {}
  /* Al principal el resultado ya le llega a Pendientes (opAgente_ → pendientes.js, con notificación si necesita algo de él):
     el WhatsApp queda solo para conversar. Si falló antes de responder, el aviso va directo. */
  if (esAdminPrincipal_(adm)) { if (r.fallo && !r.avisado) pendAvisar_(adm, r.respuesta, { origen: 'segundo_plano', pedido: pedido, tipo: 'atencion', fallo: r.fallo, pedidos: orbs || [] }); return; }   // pedidos: Alma abre (almaabre.js)
  var malas = (r.hechas || []).filter(function (h) { return h.error; });
  var txt = String(r.respuesta || 'Listo.').trim() + (malas.length ? '\n\nOjo, esto no salió: ' + malas.map(function (h) { return (h.resumen || h.tipo) + ' (' + h.error + ')'; }).join('; ') : '');
  var c = retClasificar_(pedido, txt, malas.length ? malas.map(function (h) { return h.resumen || h.tipo; }).join('; ') : '');
  if (!c.requiere) return;
  try { var it = retPoner_(adm, { texto: c.aviso, tema: c.tema, detalle: txt, importancia: c.importancia, origen: 'segundo_plano' }); vozAvisoPoner_(adm, c.aviso, it && it.id); } catch (e) { console.error('vozAvisoPoner_: ' + e); }
  var w = waEnviarAlguien_(tel, 'Sobre lo que me pediste en la llamada:\n\n' + txt, { nombre: adm.nombre });
  if (!w.ok) console.error('vozSecAvisar_ WhatsApp: ' + w.error);
}

/* ═══ LLAMADAS SALIENTES POR WHATSAPP ═══════════════════════════════════════════════════════════
   WhatsApp exige que la persona acepte recibir llamadas de la empresa (call_permission_request). Flujo:
   vozLlamar_(tel, motivo): si hay permiso → ElevenLabs llama por el SIP trunk de WhatsApp con la ficha y el encargo
   cargados; si no → se envía la solicitud de permiso y la llamada queda pendiente (VOZ_PEND_<tel>) hasta que acepte
   (el webhook de WhatsApp avisa con call_permission_reply y se llama sola).
   Propiedad: ELEVENLABS_PHONE_ID (id del número «WhatsApp ALMA» en ElevenLabs; si falta se busca solo). */
function vozGraph_(metodo, ruta, cuerpo) {
  var W = waCfg_(), o = { method: metodo, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + W.token } };
  if (cuerpo) { o.contentType = 'application/json'; o.payload = JSON.stringify(cuerpo); }
  var r = uf_('https://graph.facebook.com/v21.0/' + ruta, o), j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  return { code: r.getResponseCode(), j: j, txt: r.getContentText().slice(0, 500) };
}
function vozPermiso_(tel) {
  var W = waCfg_(), r = vozGraph_('get', W.phoneId + '/call_permissions?user_wa_id=' + normTel_(tel));
  var p = (r.j && r.j.permission) || {}, acc = (r.j && r.j.actions) || [];
  var puede = acc.some(function (a) { return a.action_name === 'start_call' && a.can_perform_action; });
  return { ok: r.code < 300, estado: p.status || '', puede_llamar: puede, detalle: r.code < 300 ? '' : r.txt };
}
function vozPedirPermiso_(tel, texto) {
  var W = waCfg_();
  var r = vozGraph_('post', W.phoneId + '/messages', { messaging_product: 'whatsapp', recipient_type: 'individual', to: normTel_(tel), type: 'interactive',
    interactive: { type: 'call_permission_request', action: { name: 'call_permission_request' }, body: { text: String(texto || 'Hola, soy Alma, la asistente virtual de Spacio AM. ¿Me permites llamarte por WhatsApp?').slice(0, 1024) } } });
  return { ok: r.code < 300, detalle: r.code < 300 ? '' : r.txt };
}
function vozPhoneId_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('ELEVENLABS_PHONE_ID'); if (id) return id;
  var r = uf_('https://api.elevenlabs.io/v1/convai/phone-numbers', { headers: { 'xi-api-key': p.getProperty('ELEVENLABS_KEY') }, muteHttpExceptions: true });
  var l = []; try { l = JSON.parse(r.getContentText()); } catch (e) {}
  l = Array.isArray(l) ? l : (l.phone_numbers || []);
  var hit = l.filter(function (x) { return /50231280966|whatsapp/i.test(String(x.phone_number || '') + ' ' + String(x.label || '')); })[0];
  if (hit) { id = hit.phone_number_id || hit.id; p.setProperty('ELEVENLABS_PHONE_ID', id); }
  return id || '';
}
function vozLlamar_(tel, motivo) {
  tel = normTel_(tel); if (!tel) return { ok: false, error: 'número inválido' };
  var perm = vozPermiso_(tel);
  if (!perm.puede_llamar) {
    PropertiesService.getScriptProperties().setProperty('VOZ_PEND_' + fin8_(tel), JSON.stringify({ tel: tel, motivo: motivo || '', t: Date.now() }));
    var pp = vozPedirPermiso_(tel);
    return { ok: false, pendiente: true, permiso: perm.estado || 'sin permiso', solicitud_enviada: pp.ok, detalle: pp.detalle || perm.detalle };
  }
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY'), agente = p.getProperty('ELEVENLABS_AGENT_ID'), phone = vozPhoneId_();
  if (!phone) return { ok: false, error: 'No encontré el número de WhatsApp en ElevenLabs (ELEVENLABS_PHONE_ID).' };
  var ini = {}; try { ini = vozInicio_({ caller_id: tel, saliente: true }); delete ini._tipo; delete ini._pasos; } catch (e) {}
  ini = vozSaludoTelefono_(ini);   // la pausa, también si la ficha falló
  if (motivo) { ini.dynamic_variables = ini.dynamic_variables || {}; ini.dynamic_variables.quien_llama = (ini.dynamic_variables.quien_llama || '') + '\n\nESTA LLAMADA LA HACES TÚ (saliente). Motivo: ' + motivo; }
  var r = uf_('https://api.elevenlabs.io/v1/convai/sip-trunk/outbound-call', { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'xi-api-key': key },
    payload: JSON.stringify({ agent_id: agente, agent_phone_number_id: phone, to_number: '+' + tel, conversation_initiation_client_data: ini }) });
  var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  p.deleteProperty('VOZ_PEND_' + fin8_(tel));
  vozTraza_('saliente', { caller_id: tel }, { ok: r.getResponseCode() < 300 && j.success !== false, error: r.getResponseCode() < 300 ? '' : r.getContentText().slice(0, 120) });
  return r.getResponseCode() < 300 && j.success !== false ? { ok: true, conversation_id: j.conversation_id || '', sip_call_id: j.sip_call_id || '' } : { ok: false, error: 'ElevenLabs HTTP ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300) };
}
/* Webhook de WhatsApp: la persona respondió a la solicitud de permiso. Si aceptó y había llamada pendiente, se llama. */
function vozPermisoRespuesta_(m) {
  var i = m.interactive || {}, rep = i.call_permission_reply || {}, tel = normTel_(m.from);
  vozTraza_('permiso', { caller_id: tel }, { ok: rep.response === 'accept', error: rep.response || '' });
  if (rep.response !== 'accept') return;
  var p = PropertiesService.getScriptProperties(), pend = p.getProperty('VOZ_PEND_' + fin8_(tel)); if (!pend) return;
  var o = {}; try { o = JSON.parse(pend); } catch (e) {}
  if (Date.now() - Number(o.t || 0) > 24 * 3600000) { p.deleteProperty('VOZ_PEND_' + fin8_(tel)); return; }
  Utilities.sleep(4000);
  vozLlamar_(tel, o.motivo || '');
}

/* Una vez: las llamadas de prueba que quedaron como conversaciones sueltas (llamada:<id>) pasan a la conversación de WhatsApp
   del administrador principal, y se quitan de la bandeja las filas sueltas. */
function vozUnirPruebas_() {
  var ppal = adminsOp_().filter(function (a) { return a.principal; })[0];
  var tel = ppal && ppal.tels && ppal.tels[0] ? normTel_(ppal.tels[0]) : ''; if (!tel) return { ok: false, error: 'sin número del administrador principal' };
  var sh = hojaWA_(), n = sh.getLastRow(), movidas = 0;
  if (n >= 2) {
    var v = sh.getRange(2, 1, n - 1, 7).getValues();
    v.forEach(function (r, i) { if (/^llamada:/.test(String(r[6]))) { r[1] = tel; r[6] = 'wa:' + tel; movidas++; } });
    if (movidas) sh.getRange(2, 1, n - 1, 7).setValues(celdaSegura_(v, true));
  }
  var shI = hojaInbox_(), nI = shI.getLastRow(), borradas = 0;
  if (nI >= 2) {
    var ids = shI.getRange(2, 1, nI - 1, 1).getValues();
    for (var k = ids.length - 1; k >= 0; k--) if (/^llamada:/.test(String(ids[k][0]))) { shI.deleteRow(k + 2); borradas++; }
  }
  try { CacheService.getScriptCache().removeAll(['inbox', 'hub_inbox']); } catch (e) {}
  return { ok: true, mensajes_movidos: movidas, conversaciones_quitadas: borradas };
}


/* ═══ Alma por voz dentro de las apps (botón del menú compartido) ═══════════════════════════════
   El Hub pide una URL firmada de ElevenLabs para el administrador con sesión iniciada. La llamada web no
   trae número: queda ligada a ese administrador por su conversation_id (lo envía el Hub al conectar) y,
   mientras eso llega, por un aviso de 90 s. Así las herramientas lo reconocen igual que por teléfono. */
function vozWebAdmin_(ses) {
  /* Usuario unificado: la sesión trae el correo principal del Control de usuarios y sus alternos; el administrador
     puede estar registrado con cualquiera de ellos. */
  var adm = null;
  if (ses) {
    var cs = [ses.email].concat(String(ses.email_alterno || '').split(/[\s,;]+/)).map(function (x) { return String(x || '').trim().toLowerCase(); }).filter(Boolean);
    adm = adminsOp_().filter(function (a) { return a.tels && a.tels.length && cs.some(function (c) { return c === a.email || (a.alternos || []).indexOf(c) >= 0; }); })[0] || null;
  }
  if (!ses) { var ppal = adminsOp_().filter(function (a) { return a.principal; })[0]; if (ppal) adm = ppal; }   // llave antigua del Hub: solo administradores
  return adm && adm.tels && adm.tels.length ? adm : null;
}
/* Quita las notas de actuación del modelo de voz ([warm], [softly]…) de lo que se guarda o se muestra. */
/* Lo que se dice o se guarda como dicho por Alma: sin notas de voz ([softly]…) ni nombres de herramientas.
   Juan (16-nov-2026): «que Alma no lea en voz alta nivel_weebo ni otros comandos al ejecutarlos». Un nombre con
   guion bajo (nivel_weebo, skip_turn, mostrar_gif(…)) nunca es español hablado: se quita (los correos no se tocan).
   Juan (19-nov-2026): «que no estés narrando los comandos internos como nivel weebo». También la forma con espacio,
   como sale al hablar («nivel weebo dos», «skip turn», «end call», «mostrar gif»), con su valor si lo trae.
   Juan (19-nov-2026): «en llamadas, Alma no debe pronunciar comandos internos como skip»: también «skip» solo. */
var VOZ_HERRAMIENTA_RX_ = /(^|[\s«"'(¿¡])[A-Za-z]+(?:_[A-Za-z0-9]+)+(?:\s*\([^)\n]{0,80}\))?(?=$|[\s,.;:!?…»"')])/g;
var VOZ_HERRAMIENTA_HABLADA_RX_ = /(^|[\s«"'(¿¡])(?:nivel[\s_-]+weebo|skip(?:[\s_-]+turn)?|end[\s_-]+call|mostrar[\s_-]+gif)(?:\s*[:=]?\s*(?:\d|cero|uno|dos|tres)\b)?(?:\s*\([^)\n]{0,80}\))?(?=$|[\s,.;:!?…»"')])/gi;
function vozSinNotas_(t) { return String(t || '').replace(/\[[^\]\n]{1,40}\]/g, '').replace(VOZ_HERRAMIENTA_RX_, '$1').replace(VOZ_HERRAMIENTA_HABLADA_RX_, '$1').replace(/\s{2,}/g, ' ').replace(/\s+([,.;:!?…])/g, '$1').replace(/,([.;:!?…])/g, '$1').replace(/^[\s,.;:]+/, '').trim(); }
/* Ficha para la llamada desde la app: quién es, cómo tratarlo y lo último que habló con Alma por WhatsApp o el Hub,
   para que la voz sea la misma Alma que ya lo conoce y no la del protocolo de huéspedes. */
function vozWebFicha_(adm, nom) {
  var t = 'LLAMADA DESDE LA APP DEL HUB DE SPACIO AM. Quien habla es ' + (adm.nombre || nom) + (adm.principal ? ', el administrador principal (caller_type juan)' : ', administrador del equipo') +
    '. Ya está identificado por su sesión: NO es huésped, aunque lookup_reservation no reconozca un número. Nunca le pidas reserva, nombre ni fecha y nunca uses con él los patrones de huésped («el equipo te escribirá», «te confirmamos por aquí mismo»).' +
    ' Háblale como su compañera de trabajo de confianza: por su nombre, serena, directa, cálida y resolutiva, en frases cortas. Para todo lo operativo (reservas, huéspedes, equipo, rutas, códigos, tareas, propiedades) usa la herramienta secretaria con su pedido completo.' + VOZ_FICHA_ADMIN_;
  try { t += paraClaudeNovedades_(adm); } catch (e) {}
  if ((typeof jornadaOn_ === 'function' && jornadaOn_()) || contextoReciente_(adm)) return t;   // vozInicio_ ya agrega la Conversación del día (jornada.js) o el contexto reciente
  try {
    var corte = Date.now() - 24 * 3600000;
    var ult = telbSinHallado_(opFilas_(adm.email, 12)).filter(function (m) { return new Date(m.ts).getTime() >= corte && String(m.texto || '').trim(); }).slice(-6);
    if (ult.length) t += '\nLO ÚLTIMO QUE HABLARON (WhatsApp / Hub):\n' + ult.map(function (m) { return ctxLinea_(m, nom); }).join('\n') + '\n' + CTX_SIN_VERIFICAR_;
  } catch (e) {}
  return t;
}
var VOZ_CONFERENCIA_RETOMA_ = 30;   // segundos que la app deja el micrófono abierto tras la despedida por silencio, por si la persona retoma
/* Conversación continua (Juan, 16-nov-2026): en una llamada que abre el modo conferencia Alma responde y se queda
   escuchando (no se despide ni cuelga); Juan sigue sin volver a decir «Alma». La app cierra sola la conversación de
   ElevenLabs, sin despedida, tras `silencio` segundos sin que nadie hable después de que Alma habló, o a los `tope`
   segundos sin que Alma hable (aunque sigan hablando entre ellos: cada minuto abierto gasta créditos), y vuelve a escuchar
   «Alma» en el teléfono. Se ajustan sin otra versión con las Propiedades del script CONF_SILENCIO_S (10 a 120) y
   CONF_TOPE_S (20 a 300). En el Modo calle mandan los del sueño (calleSueno_). Las reglas de la voz hablan de
   «CONVERSACIÓN CONTINUA (lo dice la ficha)»: la app que ya cierra sola lo dice en su ficha; con una app de antes (que
   todavía pide colgar con end_call y no sabe cerrar sola) Alma sigue colgando, y ninguna llamada se queda abierta. */
var CONF_SILENCIO_S_ = 30, CONF_TOPE_S_ = 60;
function confSueno_() {
  var p = PropertiesService.getScriptProperties();
  var num = function (k, d, min, max) { var n = Number(p.getProperty(k)); return n > 0 ? Math.max(min, Math.min(max, n)) : d; };
  return { silencio: num('CONF_SILENCIO_S', CONF_SILENCIO_S_, 10, 120), tope: num('CONF_TOPE_S', CONF_TOPE_S_, 20, 300) };
}
var VOZ_CONFERENCIA_TRAS_ = 240;   // segundos: desde el minuto 4 el silencio pasa del 50 % y cada palabra útil cuesta el triple (27 llamadas, 24–31 oct 2026)

/* La ficha de la llamada desde la app o el Hub. Mide cuánto tarda cada paso (consola + propiedad VOZWEB_TIEMPOS, las
   últimas 20) para ver qué demora el «Iniciar llamada». La URL firmada de ElevenLabs no depende de la ficha: se pide
   primero (si falla, falla rápido). saludo_corto: «Dime, Juan» para cuando la app despierta a Alma con el anillo o con
   «Alma» en conferencia (la app decide si lo usa como first_message; el saludo normal y retomar siguen igual).
   saludos: el Saludo variado (#410), la app de Alma elige uno; saludo_tema = el first_message trae un tema (retomar), no un hola. */
var VOZ_PEND_ANTES_S_ = 600;   // la app usa la ficha de antemano hasta 540 s (alma-app VozNativa.swift «< 540»); el vínculo pendiente dura un poco más (guardia 8-dic-2026, conv de 16:34Z)
function vozWebInicio_(ses, ligero, app, claudio, vueltaDe, maricarmen) {
  var t0 = Date.now(), marcas = {}, marca = function (k) { marcas[k] = Date.now() - t0; };
  /* Acceso cerrado (vozacceso.js): la voz solo se abre con la sesión verificada del Hub, nunca con la llave antigua. */
  if (!ses) return { ok: false, error: VOZ_SIN_SESION_ };   // no 'session': ese error cierra la sesión del navegador
  var adm = vozWebAdmin_(ses);
  if (!adm) return { ok: false, error: 'Tu usuario' + (ses && ses.email ? ' (' + ses.email + ')' : '') + ' no tiene un teléfono registrado como administrador.' };
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY'), agente = p.getProperty('ELEVENLABS_AGENT_ID');
  if (!key || !agente) return { ok: false, error: 'faltan ELEVENLABS_KEY / ELEVENLABS_AGENT_ID' };
  var tel = normTel_(adm.tels[0]), ini = {};
  marca('admin');
  if (app && ligero) { try { CacheService.getScriptCache().put('vc_app_abierta', '1', 600); } catch (e) {} }   // el Hub chico tibio (vozchico.js, guardia 7-dic-2026)
  /* Respaldo de voz local (vozlocal.js, Juan 23-nov-2026): sin créditos de ElevenLabs la app de Alma empieza directo con su
     voz local. Entonces no se pide la URL firmada (no sirve y tarda); con la prueba ligera (elevenlabs_probar), sí. */
  var el = { elevenlabs_disponible: true }; try { el = vozLocalFicha_(); } catch (e) { console.error('vozLocalFicha_: ' + e); }
  var sinEleven = app && el.elevenlabs_disponible === false && !el.elevenlabs_probar;
  marca('local');
  /* Siempre con URL firmada (también la ficha «ligera» que la app web guarda): el agente pide autenticación. */
  var uf = sinEleven ? { ok: true, url: '' } : vozFirmaSinCupo_();
  /* La app de Alma sabe seguir con su voz local: si ElevenLabs no da la URL firmada (sin créditos, caído), igual recibe la ficha. */
  if (!uf.ok && app && !uf.sin_cupo) { el = { elevenlabs_disponible: false, elevenlabs_motivo: 'ElevenLabs no dio la URL firmada (' + String(uf.error || '').slice(0, 60) + ').' }; uf = { ok: true, url: '' }; }
  if (!uf.ok) return uf;
  var firmada = uf.url; marca('url_firmada');
  try { ini = vozInicio_({ caller_id: tel, app: !!app, ligero: !!ligero }); } catch (e) {}
  marca('inicio'); vozWebPasos_(marcas, ini._pasos);
  var nom = String(adm.nombre || '').trim().split(/\s+/)[0];
  var dv = Object.assign({}, ini.dynamic_variables || {});
  dv.quien_llama = vozFichaWeb_(adm, nom, app, dv.quien_llama);
  /* Hablar con Claudio (claudio.js, #550): solo el principal y solo en una app que sabe cambiar de agente (la pide con «claudio»). */
  if (claudio) { var pc = claudioPermiso_(adm); if (pc) dv.quien_llama += '\n' + pc; }
  /* Pasar con Maricarmen (maricarmen.js, #707): igual, solo el principal y solo si la app sabe hacerlo (la pide con «maricarmen»). */
  if (maricarmen) { var pm = maricarmenPermiso_(adm); if (pm) dv.quien_llama += '\n' + pm; }
  /* Archivos en órbita (archivosorbita.js): lo que Juan cargó en las últimas 5 conversaciones, con su resumen. */
  try { dv.quien_llama += archivosFicha_(adm); } catch (e) { console.error('archivosFicha_: ' + e); }
  marca('ficha');
  dv.sa_web = vozWebToken_(tel);   /* firma del Hub: identifica la llamada aunque la vinculación llegue tarde */
  dv.marca_principal = vozMarcaPara_(adm);   /* por su sesión del Hub, no por el número (vozproteccion.js) */
  /* T de la llamada larga (app de Alma): pasados estos segundos, la primera pausa larga se cambia por una despedida y la
     app pasa al modo conferencia. Sale de los datos de las llamadas (minuto en que deja de rendir); se ajusta aquí. */
  var out = { ok: true, agent_id: agente, dynamic_variables: dv, nombre: nom, conferencia_tras: VOZ_CONFERENCIA_TRAS_, conferencia_retoma: VOZ_CONFERENCIA_RETOMA_, saludo_corto: 'Dime' + (nom ? ', ' + nom : ''),
    first_message: '¡Hola, ' + nom + '! Aquí estoy. ¿Qué hacemos?', saludo_tema: false };   // Alma no abre retomando ni con un aviso (jornada.js, #1036)
  /* Saludo variado y medidores de personalidad (medidores.js, #410): la app elige un saludo distinto cada vez y muestra los
     chips de Weebo y Adaptación; si Juan fijó el Weebo, Alma lo sabe por la ficha. */
  out.saludos = saludosVoz_(nom);
  /* Saludos grabados (saludosgrabados.js, #724): la versión de los que la app tiene en el teléfono; si cambió, los vuelve a bajar. */
  if (app) { try { out.saludos_grabados = sgVersion_(nom); } catch (e) { console.error('sgVersion_: ' + e); } }
  /* Sueño del Modo calle (calle.js): cuándo cuelga sola una llamada que abrió el Modo calle. */
  try { var cs = calleSueno_(); out.calle_silencio_s = cs.silencio; out.calle_tope_s = cs.tope; } catch (e) { console.error('calleSueno_: ' + e); }
  /* Conversación continua en conferencia: cuándo cierra sola la app (confSueno_). */
  try { var cf = confSueno_(); out.conferencia_silencio_s = cf.silencio; out.conferencia_tope_s = cf.tope; } catch (e) { console.error('confSueno_: ' + e); }
  try { var pf = personalidadFicha_(adm); if (pf) { dv.quien_llama += pf.bloque + (pf.clasico_regla || ''); delete pf.bloque; delete pf.clasico_regla; Object.assign(out, pf); } } catch (e) { console.error('personalidadFicha_: ' + e); }
  marca('personalidad');
  /* Pendientes (retomar.js; #1036 cambia #607): el saludo es el normal y Alma nunca abre con un pendiente; la ficha trae lo
     más alto de La lista para cuando él pregunte. Lo dice la app al terminar, en el Modo calle o en conferencia (lista.js). */
  /* La lista sale siempre de su copia (hasta 30 min); la renueva la pasada (fichaListaRenovar_). Sin copia, la ficha va sin
     ella y Alma la pide con secretaria si él pregunta (guardia 7-dic-2026, parte 2). */
  var ret = null; try { ret = typeof retFichaVoz_ === 'function' ? retFichaVoz_(adm, nom, { armar: !!ligero, t0: t0, marcas: marcas }) : retFicha_(adm, nom); } catch (e) { console.error('retFicha_: ' + e); }
  if (ret) {
    dv.quien_llama += ret.bloque; out.retomar_total = ret.total;
    if (ret.saludo) { out.first_message = ret.saludo; out.retomar = ret.saludo; out.saludo_tema = true; }
    if (ret.id) CacheService.getScriptCache().put('vozret_' + adm.email, ret.id, 1200);
  }
  marca('retomar');
  /* Vuelve de Claudio (claudio.js, Juan 16-nov-2026): Alma cierra en una frase con lo que Claudio de verdad hizo (sus
     herramientas, no lo que se dijo) y la app cuelga si Juan no sigue hablando. */
  if (vueltaDe) { try { var vu = claudioVuelta_(adm, vueltaDe); dv.quien_llama += vu.linea; out.vuelta = vu.frase; out.cerrar_tras_vuelta = true; } catch (e) { console.error('claudioVuelta_: ' + e); } }
  /* Mientras el navegador conecta, la primera herramienta de la llamada (lookup_reservation) ya sabe que es él:
     sin esto podía llegar antes que vozWebVincular y Alma lo trataba como huésped. La de antemano vale 10 min: la app la usa hasta 9 min. */
  CacheService.getScriptCache().put('vozweb_pend', tel, ligero ? VOZ_PEND_ANTES_S_ : 90);
  /* ligero: la app web guarda esta ficha para la próxima llamada; la URL firmada la usa enseguida o la pide aparte (vozFirma). */
  if (firmada) out.signed_url = firmada;
  if (app) Object.assign(out, el);   // elevenlabs_disponible, elevenlabs_probar, elevenlabs_motivo (vozlocal.js)
  /* Voz híbrida (vozhibrida.js, #1012): si va con el ajuste «auto» y si se puede encender a mano en la app. */
  if (app) { try { out.voz_hibrida = vozHibridaFicha_(adm, el.elevenlabs_disponible !== false); } catch (e) { console.error('vozHibridaFicha_: ' + e); } }
  marca('total'); vozWebTiempos_(marcas, ligero, app);
  vozWebTraza_(marcas, ligero, app, tel, ini._tipo);
  out.tiempos = marcas;
  return out;
}
/* Solo la URL firmada, sin la ficha (acción vozFirma): la app web ya guarda la ficha y la pide por adelantado al abrir la
   página, al volver a ella y al empezar a jalar el botón, para que el «Iniciar llamada» no espere al Hub. */
var VOZ_SIN_SESION_ = 'Inicia sesión en el Hub para hablar con Alma.';
function vozWebUrlApi_(ses) {
  if (!ses) return { ok: false, error: VOZ_SIN_SESION_ };
  if (!vozWebAdmin_(ses)) return { ok: false, error: 'usuario' };
  var uf = vozFirmaSinCupo_();
  return uf.ok ? { ok: true, signed_url: uf.url } : uf;
}
/* La URL firmada, pero sin cupo de Google (#737) un mensaje claro (CUPO_VOZ_SIN_, cupo.js) en vez de «Exception: Service
   invoked too many times…»: la app lo muestra y no saluda para luego colgar. Con el cupo marcado como agotado igual se
   intenta (Google puede haberlo reiniciado: si sale bien, se quita la marca). */
function vozFirmaSinCupo_() {
  try { return vozUrlFirmada_(); }
  catch (e) { if (cupoSinGoogle_(e)) return { ok: false, error: CUPO_VOZ_SIN_, sin_cupo: true }; throw e; }
}
/* Los tiempos de los últimos 20 inicios (ms desde que entró): consola y propiedad VOZWEB_TIEMPOS. Barato y sin internet. */
function vozWebTiempos_(marcas, ligero, app) {
  try {
    console.log('vozWebInicio_ tiempos ' + JSON.stringify(marcas));
    var P = PropertiesService.getScriptProperties(), l = []; try { l = JSON.parse(P.getProperty('VOZWEB_TIEMPOS') || '[]'); } catch (e) {}
    l.push(Object.assign({ t: new Date().toISOString(), ligero: !!ligero, app: !!app }, marcas));
    P.setProperty('VOZWEB_TIEMPOS', JSON.stringify(l.slice(-20)));
  } catch (e) {}
}
/* Guardia 2-dic-2026 (pedido pc1796204803789): Juan llamó desde la app, la ficha tardó 16 s y colgó a los 5 s; voz_traza
   no tenía nada de esa ficha (solo guardaba el webhook de inicio de ElevenLabs, no la ficha que pide la app). Ahora cada
   ficha de la app o del Hub deja su línea en voz_traza (h «ficha_app», «ficha_web»; «…_antes» si es la pedida de
   antemano) con cuánto tardó cada paso en d: admin, local, url_firmada, inicio y sus pasos de adentro (i_quien,
   i_jornada, i_memoria, i_amano, i_encargo, i_total), ficha, personalidad, retomar y total. Si la app vio más segundos
   que el total del Hub, la diferencia es el arranque en frío de Apps Script o la red (la app pone los dos en su paso).
   La pedida de antemano (ligero; la app de Alma la pide cada 8 min mientras está abierta) solo entra si tardó más de
   VOZ_FICHA_LENTA_MS_: así no saca de la traza (30 líneas) las herramientas de las llamadas. */
var VOZ_FICHA_LENTA_MS_ = 4000;
function vozWebPasos_(marcas, pasos) {
  if (!pasos) return marcas;
  Object.keys(pasos).forEach(function (k) { if (k !== 't0') marcas['i_' + k] = pasos[k]; });
  return marcas;
}
function vozWebTraza_(marcas, ligero, app, tel, tipo) {
  if (ligero && !((marcas.total || 0) > VOZ_FICHA_LENTA_MS_)) return;
  var t0Antes = VOZ_T0_, msAntes = VOZ_MS_;
  try {
    VOZ_T0_ = Date.now() - (marcas.total || 0); VOZ_MS_ = marcas;
    vozTraza_('ficha_' + (app ? 'app' : 'web') + (ligero ? '_antes' : ''), { caller_id: tel }, { ok: true, caller_type: tipo, error: marcas.i_tope ? 'tope ' + marcas.i_tope : marcas.r_sin ? 'retomar sin copia' : marcas.r_tope ? 'tope retomar' + (marcas.r_vieja ? ' (lista vieja)' : '') : '' });
  } catch (e) {}
  VOZ_T0_ = t0Antes; VOZ_MS_ = msAntes;
}
function vozWebVincular_(ses, convId, app, b, m, mide) {
  b = b || {}; m = m || {}; mide = mide || function (k, fn) { return fn(); };   // medido: vozWebVincularMedido_ (abajo)
  var adm = mide('admin', function () { return vozWebAdmin_(ses); }); convId = String(convId || '').trim();
  if (!adm || !convId) { m.motivo = 1; return { ok: false }; }
  CacheService.getScriptCache().put('vozweb_' + convId, normTel_(adm.tels[0]), 21600);
  if (app) CacheService.getScriptCache().put('vozapp_' + convId, '1', 21600);   // la llamada es de la app de Alma (música, casa)
  var conf = !!app && (b.conferencia === true || b.conferencia === 1 || b.conferencia === '1');
  if (conf) CacheService.getScriptCache().put('vozconf_' + convId, '1', 21600);   // abierta desde el modo conferencia: plazo largo (vozSecretaria_)
  /* Tarjeta de la llamada (tarjeta.js): la app dice si Juan ve la pantalla (Modo calle o anillo con el teléfono bloqueado: no).
     «1» solo cuando lo dice: en conferencia la tarjeta sale únicamente con ese aviso (la app de antes nunca lo manda ahí).
     tablero «estado» (#508 T3): la app deja el tablero hasta que llega otro o se cuelga (tvCerrar_). */
  if (app && (b.pantalla === false || b.pantalla === 0 || b.pantalla === '0')) CacheService.getScriptCache().put('vozpant_' + convId, '0', 21600);
  else if (app && (b.pantalla === true || b.pantalla === 1 || b.pantalla === '1')) CacheService.getScriptCache().put('vozpant_' + convId, '1', 21600);
  if (app && b.tablero === 'estado') CacheService.getScriptCache().put('voztvest_' + convId, '1', 21600);
  /* Los tipos de tarjeta que esta app pinta (#508 Fase 2): uno nuevo («socio») sale en pantalla solo si la app lo nombra. */
  if (app && Array.isArray(b.tipos)) CacheService.getScriptCache().put('voztvtipos_' + convId, JSON.stringify(b.tipos.map(String).filter(function (x) { return /^[a-z]{2,20}$/.test(x); }).slice(0, 20)), 21600);
  /* El Hub con la voz de Alma expandida (al centro, no minimizada) es el otro lugar donde puede haber tarjeta (tvPermitida_). */
  if (!app && (b.expandida === true || b.expandida === 1 || b.expandida === '1')) CacheService.getScriptCache().put('vozexp_' + convId, '1', 21600);
  mide('vivo', function () { try { vivoInicio_(adm, convId); } catch (e) { console.error('vivoInicio_: ' + e); } });   // el modo compañero ve que empezó (vivo.js, #607)
  mide('archivos', function () { try { archivosInteraccion_(adm.email, 'voz:' + convId); } catch (e) { console.error('archivosInteraccion_: ' + e); } });   // una vuelta de los Archivos en órbita (archivosorbita.js)
  var c = CacheService.getScriptCache(), rid = c.get('vozret_' + adm.email);
  /* Alma abre (#509 T4): la llamada empezó por un aviso (b.aviso_id), no por el saludo de retomar. Ese aviso cuenta como
     dicho (su tema por retomar no vuelve a salir en el próximo saludo) y el tema del saludo, que no se dijo, sigue igual. */
  var avisoId = String(b.aviso_id || '').slice(0, 80);
  mide('retomar', function () {
    if (rid) { c.remove('vozret_' + adm.email); if (!avisoId) { try { retMencionado_(adm, rid); } catch (e) {} } }
    if (avisoId) { try { retMencionado_(adm, avisoId); } catch (e) {} }
  });
  var out = { ok: true };
  /* La frase de espera con la voz de Alma, en el formato de audio de la llamada: la app la dice si la secretaria pasa de
     espera_tras segundos. Sin audio, la app no dice nada (queda el tecleo de siempre). */
  if (conf) { var au = mide('espera', function () { try { return vozEsperaAudio_(b.hz); } catch (e) { console.error('vozEsperaAudio_: ' + e); return ''; } }); if (au) out.espera = { audio: au, hz: Number(b.hz), texto: VOZ_ESPERA_FRASE_, tras: VOZ_ESPERA_TRAS_S_ }; }
  return out;
}
/* Guardia 29-dic-2026 (Hub #2357): en una llamada desde la app el vínculo agotó dos veces su plazo de 20 s y no se supo si fue
   el Hub o la red: vozWebVincular_ no dejaba nada en voz_traza. Ahora la ruta vozWebVincular (Código.js) pasa por aquí y deja su fila, solo con sesión válida (h «vincular», una por intento)
   con lo que tardó cada paso en d: antes (desde que llegó a doPost: la sesión), admin, vivo, archivos, retomar, espera (la
   frase de espera, que puede ir a ElevenLabs) y total; más intento y causa_antes, que manda la app al reintentar. Si la app
   vio más que total, la diferencia es el arranque en frío de Apps Script o la red. */
function vozWebVincularMedido_(ses, convId, app, b) {
  b = b || {};
  var t0 = Date.now(), m = { antes: PETICION_T0_ && t0 - PETICION_T0_ < 120000 ? t0 - PETICION_T0_ : 0 }, mide = function (k, fn) { var t = Date.now(); try { return fn(); } finally { m[k] = Date.now() - t; } };
  var intento = Math.max(0, Math.min(9, Math.floor(Number(b.intento) || 0)));
  if (intento) m.intento = intento + 1;
  if (b.causa_antes) m.causa_antes = String(b.causa_antes).replace(/[^\w ()áéíóúñ.-]/gi, '').slice(0, 40);
  var out = vozWebVincular_(ses, convId, app, b, m, mide);
  /* Solo con administrador (sesión válida): sin ella no se escribe la traza (nadie sin sesión desplaza las 30 filas) ni se dice por qué. */
  if (m.motivo) return { ok: false };
  try { m.total = Date.now() - (PETICION_T0_ && t0 - PETICION_T0_ < 120000 ? PETICION_T0_ : t0); vozVincularTraza_(m, out, app); } catch (e) {}
  return out;
}
function vozVincularTraza_(m, out, app) {
  var t0Antes = VOZ_T0_, msAntes = VOZ_MS_;
  try {
    VOZ_T0_ = Date.now() - (m.total || 0); VOZ_MS_ = m;
    vozTraza_('vincular', {}, { ok: !!(out && out.ok), caller_type: app ? 'app' : 'web', error: out && out.ok ? '' : 'sin vínculo' });
  } catch (e) {}
  VOZ_T0_ = t0Antes; VOZ_MS_ = msAntes;
}
/* «Sigo en eso, ya casi.» en PCM 16 bits (el formato de la llamada de ElevenLabs, sin cabecera: la app lo pone en la misma
   salida que la voz del agente). Se hace una vez por formato y queda 6 h en caché, en partes (la caché guarda 100 KB por valor). */
var VOZ_ESPERA_FRASE_ = 'Sigo en eso, ya casi.', VOZ_ESPERA_TRAS_S_ = 15, VOZ_ESPERA_HZ_ = [16000, 22050, 24000, 44100];
function vozEsperaAudio_(hz) {
  hz = Number(hz); if (VOZ_ESPERA_HZ_.indexOf(hz) < 0) return '';
  var c = CacheService.getScriptCache(), k = 'vozespera_' + hz, n = Number(c.get(k) || 0);
  if (n) { var ks = []; for (var i = 0; i < n; i++) ks.push(k + '_' + i); var v = c.getAll(ks), s = ks.map(function (x) { return v[x] || ''; }).join(''); if (ks.every(function (x) { return v[x]; })) return s; }
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY'); if (!key) return '';
  var voz = vozVozId_() || CALLE_VOZ_RESPALDO_;
  var r = uf_('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(voz) + '?output_format=pcm_' + hz, {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'xi-api-key': key },
    payload: JSON.stringify({ text: VOZ_ESPERA_FRASE_, model_id: 'eleven_flash_v2_5', voice_settings: { stability: 0.6, similarity_boost: 0.8, speed: 1.05 } }) }, 'Voz');
  if (r.getResponseCode() !== 200) { console.error('vozEsperaAudio_ ' + r.getResponseCode() + ': ' + String(r.getContentText()).slice(0, 200)); return ''; }
  var b64 = Utilities.base64Encode(r.getBlob().getBytes()), partes = {}, m = 0;
  for (var j = 0; j < b64.length; j += 90000) partes[k + '_' + (m++)] = b64.slice(j, j + 90000);
  partes[k] = String(m);
  try { c.putAll(partes, 21600); } catch (e) {}
  return b64;
}
function vozWebTel_(convId) { convId = String(convId || '').trim(); return convId ? (CacheService.getScriptCache().get('vozweb_' + convId) || '') : ''; }
function vozWebIdentificar_(b) {
  if (b._linea_sin_confianza) return;   // llamada por la línea sin confianza: nunca toma un vínculo pendiente (vozlinea.js; Decisión 171)
  if (normTel_(b.caller_id || b.system__caller_id || '')) return;
  var conv = String(b.conv_id || '').trim(); if (!conv) return;
  var c = CacheService.getScriptCache(), tel = c.get('vozweb_' + conv);
  /* Sin vínculo todavía: la propia llamada trae la ficha firmada por el Hub (variable sa_web al conectar). Se lee de
     ElevenLabs y se verifica la firma: no depende de que vozWebVincular llegue a tiempo ni de una marca global. */
  var otro = false, inf = null;
  if (!tel) { try { inf = vozWebConvInfo_(conv); tel = inf.tel; otro = inf.otro; } catch (e) { console.error('vozWebConvInfo_: ' + e); inf = { motivo: 'error: ' + String(e).slice(0, 80) }; } if (tel) c.put('vozweb_' + conv, tel, 21600); }
  /* El aviso «pendiente» es solo para el botón de voz del Hub: una llamada de otro agente (Alma · Familia) se identifica
     únicamente por su firma, así nadie más de la familia puede quedar como administrador. */
  var pend = '';
  if (!tel && !otro) { pend = tel = c.get('vozweb_pend'); if (tel) { c.put('vozweb_' + conv, tel, 21600); c.remove('vozweb_pend'); } }
  /* Guardia 8-dic-2026 (conv de 16:34Z): fallaron las tres defensas y la traza no decía cuál; aquí queda cuál y el código
     HTTP de ElevenLabs. Una sola línea por conversación. */
  if (!tel && !otro && !c.get('vozidfallo_' + conv)) {
    c.put('vozidfallo_' + conv, '1', 21600);
    var ms = VOZ_MS_;   // vozTraza_ limpia los pasos: son de la herramienta que sigue, no de esta línea
    vozTraza_('identidad', { caller_id: '' }, { ok: false, error: 'sin vínculo · ' + (inf && inf.motivo || 'convinfo sin respuesta') + ' · pend ' + (pend ? 'otro' : 'vencido') });
    VOZ_MS_ = ms;
  }
  if (tel) b.caller_id = tel;
}
function vozWebSecreto_() {
  var p = PropertiesService.getScriptProperties(), k = p.getProperty('VOZ_WEB_SECRETO');
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('VOZ_WEB_SECRETO', k); }
  return k;
}
function vozWebFirma_(txt) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(String(txt), vozWebSecreto_())).replace(/=+$/, '');
}
function vozWebToken_(tel) { var exp = Date.now() + 36 * 3600000, base = normTel_(tel) + '.' + exp; return base + '.' + vozWebFirma_(base); }
function vozWebTokenTel_(tok) {
  var p = String(tok || '').split('.'); if (p.length !== 3) return '';
  var base = p[0] + '.' + p[1]; if (+p[1] < Date.now() || vozWebFirma_(base) !== p[2]) return '';
  return p[0];
}
/* Por qué una firma sa_web no sirvió (solo para la traza «identidad»). */
function vozWebTokenMotivo_(tok) { var p = String(tok || '').split('.'); if (p.length !== 3) return 'firma mal formada'; if (+p[1] < Date.now()) return 'firma vencida'; return vozWebFirma_(p[0] + '.' + p[1]) === p[2] ? '' : 'firma no cuadra'; }
function vozWebConvInfo_(conv) {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY');
  if (!key) return { tel: '', otro: false, agente: '', motivo: 'sin llave' };
  if (!/^conv_/.test(conv)) return { tel: '', otro: false, agente: '', motivo: 'conv' };
  var url = 'https://api.elevenlabs.io/v1/convai/conversations/' + encodeURIComponent(conv), op = { headers: { 'xi-api-key': key }, muteHttpExceptions: true };
  var r = uf_(url, op), code = r.getResponseCode();
  /* Un reintento solo si ElevenLabs estaba ocupado o falló de su lado (guardia 8-dic-2026). */
  if (code === 429 || code >= 500) { Utilities.sleep(600); r = uf_(url, op); code = r.getResponseCode(); }
  if (code !== 200) return { tel: '', otro: false, agente: '', http: code, motivo: 'http ' + code };
  var j = JSON.parse(r.getContentText() || '{}'), dv = ((j.conversation_initiation_client_data || {}).dynamic_variables) || {};
  var mio = p.getProperty('ELEVENLABS_AGENT_ID'), tel = vozWebTokenTel_(dv.sa_web), motivo = '';
  if (!tel) motivo = !j.conversation_initiation_client_data ? 'sin datos de inicio (' + (j.status || '?') + ')' : !dv.sa_web ? 'sin sa_web' : vozWebTokenMotivo_(dv.sa_web);
  return { tel: tel, otro: !!(j.agent_id && mio && j.agent_id !== mio), agente: String(j.agent_id || ''), http: 200, motivo: motivo };
}

/* ═══ CONTEXTO RECIENTE ════════════════════════════════════════════════════════════════════════════════════
   Todo lo que un administrador habla con Alma (Hub, WhatsApp y llamadas) vive en un solo chat: ALMA_OPERATIVO.
   La última hora de ese chat es el «contexto reciente»: si la llamada se corta y vuelve a llamar, Alma saluda por su
   nombre y ofrece retomar («¿Retomamos lo de …?») en lugar de presentarse otra vez. CTX_RECIENTE_MIN (propiedad) cambia
   la ventana; por defecto 60 minutos. */
/* Solo un tema de hace poco (CTX_SALUDO_MIN, por defecto 10 min) se ofrece retomar en el saludo; lo de antes queda como contexto. */
function ctxSaludoMin_() { var n = Number(PropertiesService.getScriptProperties().getProperty('CTX_SALUDO_MIN')); return n >= 1 && n <= 120 ? n : 10; }
function ctxRecienteMin_() { var n = Number(PropertiesService.getScriptProperties().getProperty('CTX_RECIENTE_MIN')); return n >= 5 && n <= 720 ? n : 60; }
/* Corto a propósito (cada token entra en cada llamada): CTX_LINEAS_ líneas de CTX_LARGO_ caracteres como mucho. Una llamada
   ya guardada se ve solo por su línea de resumen (📞 …), no turno por turno, y un texto repetido va una sola vez. */
var CTX_LINEAS_ = 15, CTX_LARGO_ = 160, CTX_MEMO_ = {};
function ctxFilas_(filas) {
  /* Llamadas con su resumen (fila opl<conv>_0): sus turnos (opl<conv>_1, _2…) sobran. */
  var conResumen = {};
  filas.forEach(function (m) { var k = /^(opl.+)_0$/.exec(m.id); if (k) conResumen[k[1]] = 1; });
  var vistos = {}, out = [];
  filas.forEach(function (m) {
    var k = /^(opl.+)_(\d+)$/.exec(m.id); if (k && k[2] !== '0' && conResumen[k[1]]) return;
    var clave = m.de + '|' + chatNorm_(m.texto).slice(0, 200); if (vistos[clave]) return;
    vistos[clave] = 1; out.push(m);
  });
  return out.slice(-CTX_LINEAS_);
}
/* Nunca un dato sin fuente (#583 T5): el resumen de ElevenLabs y lo que Juan dicta traen nombres como se oyeron («la
   huésped Jimena») y la voz los repetía durante una hora. Aquí lo dicho por Juan queda marcado «sin verificar» y en lo de
   una llamada (sus turnos y el resumen 📞) también, y se quita el nombre que sigue a un rol («la huésped (nombre sin
   verificar)»). Lo que Alma escribió en el Hub o WhatsApp salió de sus herramientas y queda igual. */
var CTX_SIN_VERIFICAR_ = 'Lo marcado «sin verificar» lo dictó o resumió alguien: un nombre, apartamento o número de aquí solo lo dices si te lo confirma tu sistema.';
var CTX_ROL_NOMBRE_ = /\b(hu[ée]sped(?:es|a)?|soci[oa]s?|propietari[oa]s?|client[ea]s?|inquilin[oa]s?|interesad[oa]s?|se[ñn]or(?:a)?|don|do[ñn]a|guest|host|owner|partner|tenant|client|named)(,?\s+(?:Mr\.?|Mrs\.?|Ms\.?)?\s*)([A-ZÁÉÍÓÚÑ][a-záéíóúñü]+(?: (?!(?:Juan|Alma|Claudio|Spacio)\b)[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+)?)/g;
function ctxSinNombres_(t) { return String(t || '').replace(CTX_ROL_NOMBRE_, function (x, rol, esp, n) { return /^(Juan|Alma|Claudio|Spacio)\b/.test(n) ? x : rol + ' (nombre sin verificar)'; }); }
function ctxLinea_(m, nom) {
  var t = String(m.texto || '');
  if (m.canal === 'llamada') t = ctxSinNombres_(t);
  t = t.replace(/\s+/g, ' ');
  var quien = m.de === 'yo' ? nom + ' (sin verificar)' : m.canal === 'llamada' ? 'Alma (' + (/^📞/.test(t) ? 'resumen' : 'por voz') + ', sin verificar)' : 'Alma';
  return quien + ': ' + t.slice(0, CTX_LARGO_);
}
function contextoReciente_(adm, fresco) {
  if (!adm || !adm.email) return null;
  /* En una misma ejecución (vozWebInicio_ → vozInicio_ → vozWebFicha_) se calculaba 3 veces, con 3 lecturas de la hoja. */
  if (!fresco && CTX_MEMO_.hasOwnProperty(adm.email)) return CTX_MEMO_[adm.email];
  var r = contextoRecienteCalc_(adm); CTX_MEMO_[adm.email] = r; return r;
}
function contextoRecienteCalc_(adm) {
  var corte = Date.now() - ctxRecienteMin_() * 60000, nom = String(adm.nombre || '').trim().split(/\s+/)[0] || 'Él';
  var filas = ctxFilas_(telbSinHallado_(opFilas_(adm.email, 120)).filter(function (m) { return new Date(m.ts).getTime() >= corte && String(m.texto || '').trim(); }));
  if (!filas.length) return null;
  var CAN = { whatsapp: 'WhatsApp', hub: 'Hub', llamada: 'llamada', app: 'app' };
  var lineas = filas.map(function (m) { return '[' + (CAN[m.canal] || m.canal) + ' · ' + Utilities.formatDate(new Date(m.ts), CFG.TZ, 'HH:mm') + '] ' + ctxLinea_(m, nom); });
  var tema = ctxTema_(adm, filas, lineas);
  var ult = filas[filas.length - 1], hace = Math.max(1, Math.round((Date.now() - new Date(ult.ts).getTime()) / 60000));
  var fresco = hace <= ctxSaludoMin_();
  return {
    tema: tema, minutos: hace, fresco: fresco,
    bloque: 'CONTEXTO RECIENTE (su última hora con Alma, por cualquier canal; lo último fue hace ' + hace + ' min' + (ult.canal === 'llamada' ? ', en una llamada que terminó o se cortó' : '') + '):\n' + lineas.join('\n') +
      '\n' + CTX_SIN_VERIFICAR_ +
      (fresco ? '\nESTÁ VOLVIENDO A HABLAR CONTIGO: no te presentes otra vez («te saluda Alma»). Ya le ofreciste retomar en el saludo.' : '\nYA PASÓ UN RATO (más de ' + ctxSaludoMin_() + ' min): no le preguntes por ese tema ni ofrezcas retomarlo; úsalo solo si él lo menciona. No te presentes otra vez.') + ' Si quiere retomar, sigue exactamente donde quedaron, sin repetir lo que ya se dijo ni volver a preguntar lo que ya respondió. Si quiere otra cosa, cámbiate de tema sin más.',
    saludo: function (n) { n = n || nom; return '¡Hola, ' + n + '! ' + (tema ? '¿Retomamos lo ' + (/^el\s/i.test(tema) ? 'del ' + tema.slice(3) : 'de ' + tema) + ', o hablamos de otra cosa?' : '¿Retomamos donde nos quedamos, o hablamos de otra cosa?'); }
  };
}
/* De qué venían hablando, en pocas palabras. Lo da el título de la llamada (ElevenLabs) o, si no, un resumen corto con
   el modelo rápido; se guarda en caché por último mensaje para que el saludo no espere. */
function ctxTema_(adm, filas, lineas) {
  var cache = CacheService.getScriptCache(), ult = filas[filas.length - 1], k = 'ctxtema_' + Utilities.base64EncodeWebSafe(adm.email + '|' + ult.id).slice(0, 200);
  var c0 = cache.get(k); if (c0 != null) return c0;
  var t = '', titulo = '';
  try {
    var llam = filas.slice().reverse().filter(function (m) { return m.canal === 'llamada' && m.acciones && m.acciones[0] && m.acciones[0].tema; })[0];
    if (llam) titulo = ctxSinNombres_(String(llam.acciones[0].tema)).replace(/\s*\(nombre sin verificar\)/g, '');
  } catch (e) {}
  try {
    t = String(claude_(CFG.MODELO_CLASIFICADOR, 30, 'Lees una conversación entre un administrador y su asistente Alma. Di de qué estaban hablando en 2 a 6 palabras, empezando con artículo, para completar la frase «¿Retomamos lo de …?». Sin punto final, sin comillas, en minúsculas salvo nombres propios. Sin nombres de huéspedes ni de lo marcado «sin verificar». Ej.: la reserva de 1104 · el pago de la luz de Rue · la ruta de mañana de Kevin.',
      (titulo ? 'Título de la última llamada: ' + titulo + '\n\n' : '') + lineas.slice(-14).join('\n'), 0) || '').replace(/["«»“”.]/g, '').replace(/^lo de\s+/i, '').trim();
    t = ctxSinNombres_(t).replace(/\s*\(nombre sin verificar\)/g, '');   // el saludo lo dice en voz alta: sin nombres dictados (#583 T5)
    if (t.length > 60 || /\n/.test(t)) t = '';
  } catch (e) { t = ''; }
  if (!t && titulo) t = titulo;
  try { cache.put(k, t, 3600); } catch (e) {}
  return t;
}
/* La llamada de un administrador queda en su chat: una línea de resumen y cada turno con su hora real. */
function opLlamadaGuardar_(adm, d, t0, dur, canal, motivo, resumen) {
  var sh = hojaOp_(), filas = [], mmss = Math.floor(dur / 60) + ':' + ('0' + (dur % 60)).slice(-2);
  var titulo = s_((d.analysis || {}).call_summary_title) || motivo || '';
  /* Chat único: toda la llamada lleva una esfera (la de sus turnos con la secretaria o la de su resumen, chat.js). */
  var clas = { esfera: '', subcategoria: '' }; try { clas = chatClasLlamada_(adm, t0, dur, titulo, resumen); } catch (e) { console.error('chatClasLlamada_: ' + e); }
  var id = function (i) { return 'opl' + s_(d.conversation_id).slice(-10) + '_' + i; };
  var tx = function (x) { x = String(x || '').slice(0, 4000); return /^[=+\-@]/.test(x) || /^\d[\d\s.]*$/.test(x) ? "'" + x : x; };
  (d.transcript || []).forEach(function (m, i) {
    var t = s_(m.message).trim(); if (m.role === 'agent') t = vozSinNotas_(t); if (!t) return;
    filas.push([new Date(t0 + Number(m.time_in_call_secs || 0) * 1000).toISOString(), adm.email, adm.nombre, m.role === 'agent' ? 'alma' : 'yo', 'llamada', tx(t), '', id(i + 1), clas.esfera, clas.esfera ? clas.subcategoria : '']);
  });
  /* Lo de su iPhone lleva su marca también en la llamada (telefonobusca.js). Decisión 260 (docs/decisiones/260-alma-busca-en-tu-telefono.md) */
  var suyas = telbLlamada_(adm, filas.map(function (f) { return { de: f[3], texto: f[5] }; })), algo = suyas.some(Boolean);
  suyas.forEach(function (h, i) { if (h) filas[i][6] = JSON.stringify(telbHereda_(adm, '', [], true)); });
  filas.push([new Date(t0 + dur * 1000).toISOString(), adm.email, adm.nombre, 'alma', 'llamada', tx('📞 Llamada por ' + canal + ' · ' + mmss + (titulo ? ' · ' + titulo : '') + (resumen ? '\n' + resumen : '')),
    JSON.stringify(telbHereda_(adm, titulo + '\n' + resumen, [{ tipo: 'llamada', resumen: titulo || 'Llamada', tema: titulo ? titulo.charAt(0).toLowerCase() + titulo.slice(1) : '' }], algo)), id(0), clas.esfera, clas.esfera ? clas.subcategoria : '']);
  if (filas.length) sh.getRange(sh.getLastRow() + 1, 1, filas.length, filas[0].length).setValues(celdaSegura_(filas));
  try { SpreadsheetApp.flush(); if (typeof jornadaResumir_ === 'function' && jornadaOn_()) { JORNADA_MEMO_ = {}; jornadaResumir_(adm); } else contextoReciente_(adm, true); } catch (e) {}   // el resumen vivo del día (a lo mucho 1 vez por hora, jornada.js)
}

/* ═══ AVISOS EN LA APP ═════════════════════════════════════════════════════════════════════════════════════
   Cuando Alma termina algo de segundo plano que necesita algo de ti (o Claude responde un pedido), deja un aviso para la
   app de iPhone: la app pregunta cada 45 s (vozAvisos) y lo muestra como notificación; si la app duerme, el aviso sale
   además como notificación push (pushapp.js, Ticket #28) y llega aunque esté cerrada. Con la notificación hablada
   (calle.js) la app dice al oído los de nivel 1 y 2 y escucha la respuesta; lo demás Alma lo cuenta al retomar, cuando
   vuelves a hablarle (temas por retomar, retomar.js). Si la app no la recoge en 10 min (cerrada o dormida), lo que pide algo
   del principal o terminó en segundo plano le llega por WhatsApp (avisowa.js, marca `wa`).
   Propiedades: VOZ_AVISOS (cola por correo), VOZ_TTS_MODELO (por defecto eleven_multilingual_v2, para vozTts_).
   Nivel de notificaciones (calle.js, avisoNivel_): o.nivel 1 urgente · 2 acción · 3 aviso; sin nivel se calcula al leer.
   o.historial = false: no entra al historial de Notificaciones (lo que ya se ve ahí como tarjeta, p. ej. un «Para leer»).
   La cola guarda hasta VOZ_AVISOS_MAX_; si se llena, sale primero lo de nivel 3 más viejo. El mismo id no entra dos veces. */
var VOZ_AVISOS_MAX_ = 10;
/* Tipos de aviso que no existen más: no se ponen, y los que quedaron en la cola o en el historial no se entregan ni se
   muestran. «video_visto» (Juan, 18-dic-2026: «Notificaciones donde me dices que ya viste el video. No tiene ningún
   sentido. No me mandes ese tipo de notificaciones»): el resumen es de quien pidió el video (vvContar_, vervideo.js). */
var AVISO_TIPOS_FUERA_ = ['video_visto'];
function avisoTipoFuera_(a) { return !!a && AVISO_TIPOS_FUERA_.indexOf(String(a.tipo || '')) >= 0; }
function vozAvisoPoner_(adm, texto, retId, o) {
  o = o || {};
  if (!adm || !adm.email || !String(texto || '').trim()) return;
  if (avisoTipoFuera_(o)) return;
  /* Lo privado (privado.js): el aviso de una conversación privada solo lo recibe el principal (o con quien él la compartió). */
  if (o.conv && !privadoPuedeVer_(adm, o.conv)) return;
  /* Todo mensaje lleva su contexto (mensajes.js; Juan, 17-dic-2026): sin qué pasó, no hay mensaje.
     Decisión 090 (docs/decisiones/090-el-mensaje-de-alma-con-su-contexto.md). */
  if (typeof mensajeContexto_ === 'function' && !mensajeContexto_(texto, o)) return;
  var p = PropertiesService.getScriptProperties(), nuevo = null, soltar = candadoTomar_(10000, { lanzar: true });
  try {
    var t = {}; try { t = JSON.parse(p.getProperty('VOZ_AVISOS') || '{}'); } catch (e) {}
    var l = (t[adm.email] || []).filter(function (a) { return Date.now() - a.ts < 6 * 3600000; });
    var yaEsta = retId ? l.filter(function (a) { return String(a.id) === String(retId); })[0] : null;
    if (yaEsta) return yaEsta;   // el mismo id no entra dos veces (y quien lo puso sabe que está: spTarjeta_, segundoplano.js)
    /* Se dice y se lee en una notificación: sin markdown (**, #, ---) ni comillas de código (25-nov-2026). */
    nuevo = { id: retId || 'av' + Date.now(), ts: Date.now(), texto: (typeof spSinMarkdown_ === 'function' ? spSinMarkdown_(texto) : String(texto)).replace(/\s+/g, ' ').trim().slice(0, 400) };
    if ([1, 2, 3].indexOf(Number(o.nivel)) >= 0) nuevo.nivel = Number(o.nivel);
    if (o.toca) nuevo.toca = String(o.toca).slice(0, 20);   // «Te toca a ti»: de qué agente de Los 4 (sesAbre_, sesiones.js)
    if (o.resultado) nuevo.resultado = true;   // terminó algo de segundo plano: en modo conferencia la app lo dice por voz en la llamada
    if (o.conferencia) nuevo.conferencia = true;   // lo pidió él en una llamada del modo conferencia: se dice y suena siempre (nivel 1, salvo «Silencio»)
    /* Notificación humana (#509 T2, avisotexto.js): debajo de la frase de entrada, los datos ordenados (la app los pone
       con viñetas, como las líneas de una tarjeta de Pendientes) y un título corto. */
    var datos = (Array.isArray(o.datos) ? o.datos : []).map(function (d) { return String(d || '').replace(/\s+/g, ' ').trim().slice(0, 110); }).filter(Boolean).slice(0, 3);
    if (datos.length) nuevo.datos = datos;
    if (o.titulo) nuevo.titulo = String(o.titulo).replace(/\s+/g, ' ').trim().slice(0, 60);
    if (o.voz) nuevo.voz = String(o.voz).replace(/\s+/g, ' ').trim().slice(0, 240);   // el detalle que se agrega al decirla
    /* Alma abre (#509 T4, almaabre.js): el tipo (¿es un resultado?) y de qué pedidos de la fila es resultado. */
    if (o.tipo) nuevo.tipo = String(o.tipo).slice(0, 40);
    /* Lo que firma Claudio o el Consejo: si es reservado se decide aquí, con el texto entero (chatsReserva_, chats.js). */
    if (typeof chatsQuien_ === 'function' && chatsQuien_(o.tipo)) { var rsv = o.reservado || chatsReserva_([texto, o.titulo, o.voz].concat(Array.isArray(o.datos) ? o.datos : []).join(' · ')); if (rsv) nuevo.reservado = String(rsv); }
    if (o.origen) nuevo.origen = String(o.origen).slice(0, 30);
    if (o.conv) nuevo.conv = String(o.conv).slice(0, 120);   // la conversación del huésped: al entregarla se mira si el caso sigue vigente (vigencia.js)   // de dónde viene: su tipo en Ajustes → Notificaciones (notifajustes.js)
    /* por qué, el problema, opciones y la recomendada (mensajes.js): solo en el historial, que es de donde lo lee la ventanita;
       la cola (VOZ_AVISOS, de todos los administradores) no lo lleva. Decisión 091 (docs/decisiones/091-la-decision-con-su-recomendada.md) */
    var ctxG = null; try { ctxG = typeof mensajeContextoGuardar_ === 'function' ? mensajeContextoGuardar_(o) : null; } catch (e) {}
    if (ctxG && ctxG.opciones && ctxG.opciones.length) nuevo.decide = true;   // espera una decisión: lo único que sale solo (Decisión 099)
    if (o.historial === false) nuevo.sin_historial = true;   // no se guarda: al tocarlo abre su tarjeta, no su ventanita (avisoAbrir_)
    if (o.privado) nuevo.privado = true;   // lo de sus tarjetas: el push va sin título, líneas ni dígitos (pushAppCuerpo_)
    if (o.prueba) nuevo.prueba = true;   // «Probar con Siri» desde el Hub web (notifPruebaApi_): la app la arma con Siri y no la dice
    try { var ped = abrePedidosDe_(adm, o); if (ped.length) nuevo.pedidos = ped; } catch (e) {}
    /* Notificación push (pushapp.js): con la app dormida y su push listo, sale también por OneSignal; la marca hace que la
       app, al despertar, no arme otra notificación con el mismo aviso. */
    try { if (pushAppToca_(adm, nuevo)) nuevo.push = true; } catch (e) { console.error('pushAppToca_: ' + e); }
    l.push(nuevo);
    while (l.length > VOZ_AVISOS_MAX_) {
      var k = -1; l.forEach(function (a, i) { if (k < 0 && a.nivel === 3) k = i; });
      l.splice(k < 0 ? 0 : k, 1);
    }
    t[adm.email] = l; p.setProperty('VOZ_AVISOS', JSON.stringify(t));
    if (o.historial !== false) {
      /* Historial (botón «Notificaciones» de la app): la cola de arriba se vacía al entregarse; esta se queda 3 días. */
      var hk = 'VOZ_AVISOS_H_' + retClave_(adm).slice(8), h = []; try { h = JSON.parse(p.getProperty(hk) || '[]'); } catch (e) {}
      h = h.filter(function (a) { return Date.now() - a.ts < 3 * 86400000; });
      /* El mismo aviso otra vez (un tema por retomar que se repite): queda el nuevo; con el viejo, tocar la notificación no lo encontraba. */
      if (retId) h = h.filter(function (a) { return String(a.id) !== String(retId); });
      h.push(ctxG ? Object.assign({}, nuevo, { ctx: ctxG }) : nuevo); h = h.slice(-30);
      /* Cada valor de las Propiedades llega hasta 9 KB: primero se suelta el contexto de los más viejos, luego los más viejos. */
      while (h.length > 1 && JSON.stringify(h).length > 8500) { var vj = -1; h.forEach(function (a, i) { if (vj < 0 && a.ctx && i < h.length - 1) vj = i; }); if (vj >= 0) delete h[vj].ctx; else h.shift(); }
      p.setProperty(hk, JSON.stringify(h)); try { pcSucio_(); } catch (e) {}   // Notificaciones lo muestra en su próxima consulta (pendcache.js)
    }
  } finally { soltar(); }
  /* La voz lista antes (#509 T1, calle.js): su audio se arma en segundo plano, sin hacer esperar a quien la creó. */
  if (nuevo && !nuevo.prueba && !o.sinVoz) { try { avisoVozEncolar_(adm, nuevo); } catch (e) { console.error('avisoVozEncolar_: ' + e); } }
  if (nuevo && nuevo.push) { try { nuevo.pushRes = pushAppMandar_(adm, nuevo); } catch (e) { console.error('pushAppMandar_: ' + e); } }
  return nuevo;
}
/* App de Alma: las notificaciones que ya llegaron (las últimas 30, de los últimos 3 días), la más nueva primero. */
function vozNotificaciones_(ses) {
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  var h = []; try { h = JSON.parse(PropertiesService.getScriptProperties().getProperty('VOZ_AVISOS_H_' + retClave_(adm).slice(8)) || '[]'); } catch (e) {}
  return { ok: true, lista: h.filter(function (a) { return Date.now() - a.ts < 3 * 86400000 && !avisoTipoFuera_(a); }).reverse() };
}
/* Lo que Alma dirá: una o dos frases, sin enlaces. */
function vozAvisoCorto_(texto) {
  var s = String(texto || '').replace(/https?:\/\/\S+/g, '').replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim();
  if (s.length <= 220) return s;
  var t = '';
  try { t = String(claude_(CFG.MODELO_CLASIFICADOR, 120, 'Convierte este mensaje en un aviso hablado de 1 o 2 frases (máx. 30 palabras), en español simple, como se lo contarías a Juan en una conversación: primero qué pasó y después qué necesitas de él, con el dato clave (nombre, cifra o fecha). Sin enlaces, listas, teléfonos ni correos. Devuelve solo el aviso.', s.slice(0, 3000), 0.3, undefined, undefined, 'redactar')).trim(); } catch (e) {}
  return t || s.slice(0, 220).replace(/\s+\S*$/, '') + '…';
}
/* App de iPhone: los avisos nuevos (se muestran como notificación; se entregan una sola vez), cuántos temas hay por retomar
   y cuántas cosas sigue trabajando Alma en segundo plano (mientras haya, la app queda lista para el anillo). resultado = terminó algo de segundo plano: en modo conferencia la app lo dice por voz en la llamada, sea cual sea su nivel. */
function vozAvisos_(ses, b) {
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  /* Guardia Hub #1526 parte 4 (16-dic-2026): una llamada se cortó a los 36 s y la app no dejó rastro, porque sus pasos solo
     salían aquí y a media llamada no pregunta. Ahora, a media llamada, la app manda solo sus pasos (solo_pasos): no se lleva
     la cola de avisos (se entregan una sola vez y se perderían), ni push, ni ajustes. Así un cierre de la app ya no deja
     al Hub sin rastro. */
  if (b && b.solo_pasos === true) {
    if (Array.isArray(b.pasos) && b.pasos.length) { try { anilloPasosGuardar_(adm, b.pasos, b.anillo); } catch (e) { console.error('anilloPasosGuardar_: ' + e); } }
    return { ok: true, solo_pasos: true };
  }
  var mios = vozAvisosTomar_(adm, b);
  /* Notificación hablada (calle.js): cada aviso trae su nivel (1 urgente · 2 acción · 3 aviso), su frase corta para decirla
     al oído e importante (nivel 1 o 2: pide algo de él). */
  /* Con su tarjeta de Pendientes, la notificación lleva la respuesta: titulo y hasta 3 líneas cortas del resultado (avisoLineas_). */
  var rets = retLeer_(adm), pends = mios.length ? pendFilas_() : [];
  if (mios.length && typeof vigFiltrar_ === 'function') mios = vigFiltrar_('aviso', mios, { rets: rets, pends: pends });   // vigencia.js: lo ya resuelto no se dice (queda en Notificaciones)
  /* La voz de Alma viene con el texto (avisosConVoz_, calle.js): la app la dice sin otra vuelta al Hub. */
  /* Solo en conferencia se espera respuesta; en el Modo calle se dice y sigue, sin pregunta (Juan, 25-nov-2026). */
  var sinPreg = !!(b && b.ahora === true && b.conf !== true);
  /* La lista de Alma (lista.js, #1036): con la app en el Modo calle o en conferencia (b.ahora), lo más alto de la lista o la
     urgencia, como mucho 1, para decirlo al terminar la interacción (la app elige el momento, MomentoAviso). */
  if (b && b.ahora === true && typeof listaDecir_ === 'function') {
    try { var ya = {}; mios.forEach(function (a) { ya[String(a.id)] = 1; }); var ld = listaDecir_(adm, { sinPregunta: sinPreg, ids: ya }); if (ld) { mios.push(ld); if (!pends.length) pends = pendFilas_(); } } catch (e) { console.error('listaDecir_: ' + e); }
  }
  var salida = mios.map(function (a) { return vozAvisoSalida_(a, rets, pends, adm.nombre, { sinPregunta: sinPreg }); });
  /* Alma abre la conversación (#509 T4, almaabre.js): con la app en Modo calle o conferencia (b.abre), el resultado de un
     pedido reciente del principal lleva { primer_mensaje, contexto }; cada aviso dice por qué sí o por qué no (abre_por). */
  try { abreAvisos_(adm, mios, salida, b); } catch (e) { console.error('abreAvisos_: ' + e); }
  var resp = { ok: true, avisos: avisosConVoz_(salida, b), pendientes: rets.length, trabajando: vozTrabajando_(adm, 0), aviso_silencio_s: typeof spSilencioS_ === 'function' ? spSilencioS_() : 30 };   // el silencio antes del aviso hablado (segundoplano.js)
  /* Notificación push (pushapp.js): la app está despierta (o avisa que se duerme), dice si su push está listo y recibe
     con qué registrarse (push: { app_id, externo }) solo si están las llaves de OneSignal del iPhone. */
  try { pushAppAlPreguntar_(adm, b, resp); } catch (e) { console.error('pushAppAlPreguntar_: ' + e); }
  /* Ajustes por tipo (#551, notifajustes.js): el tipo de cada aviso, los ajustes de quien pregunta y el número del ícono. */
  try { notifAvisos_(adm, mios, salida, rets, resp); } catch (e) { console.error('notifAvisos_: ' + e); }
  var deId = {}; mios.forEach(function (a) { deId[String(a.id)] = a; });
  resp.avisos = (resp.avisos || []).map(function (o) { return avisoFuera_(o, deId[String(o.id)]); });   // la notificación local, tan limpia como la push
  /* Diagnóstico del anillo (anillo.js): los pasos nuevos de la voz de la app, ya sin datos personales. */
  if (b && Array.isArray(b.pasos) && b.pasos.length) { try { anilloPasosGuardar_(adm, b.pasos, b.anillo); } catch (e) { console.error('anilloPasosGuardar_: ' + e); } }
  return resp;
}
/* Lo que la app se lleva de la cola (se entrega una sola vez). Lo que terminó en segundo plano y la app no puede decir
   ahora (b.ahora = false) queda «por decir» y vuelve cuando sí puede (spPorDecir_, segundoplano.js; 25-nov-2026). */
function vozAvisosTomar_(adm, b) {
  var p = PropertiesService.getScriptProperties(), mios = [];
  var soltar = candadoTomar_(10000, { lanzar: true });
  try {
    var t = {}; try { t = JSON.parse(p.getProperty('VOZ_AVISOS') || '{}'); } catch (e) {}
    mios = (t[adm.email] || []).filter(function (a) { return Date.now() - a.ts < 6 * 3600000; });
    if (mios.length) { delete t[adm.email]; p.setProperty('VOZ_AVISOS', JSON.stringify(t)); }
    mios = mios.filter(function (a) { return !avisoTipoFuera_(a); });   // los «video_visto» que quedaron en la cola se van sin decirse
    try { mios = spPorDecir_(p, adm, mios, b); } catch (e) { console.error('spPorDecir_: ' + e); }
  } finally { soltar(); }
  return mios;
}
/* Un aviso de la cola como lo recibe la app: en vozAvisos y en la notificación push (pushapp.js), igual en los dos. Su nivel,
   su frase y, con su tarjeta de Pendientes, el título y hasta 3 líneas cortas del resultado (avisoLineas_). push = ya salió
   como notificación push: la app no arma otra. */
function vozAvisoSalida_(a, rets, pends, nombre, op) {
  var h = avisoHablarDe_(a, rets, pends, nombre, !!(op && op.sinPregunta)), pd = callePendDeAviso_(pends, a.id);
  var o = { id: a.id, ts: a.ts, texto: a.texto, nivel: h.nivel, hablar: h.hablar, importante: h.importante, resultado: !!a.resultado };
  if (a.conferencia) o.conferencia = true;
  if (a.prueba) { o.prueba = true; o.hablar = ''; o.importante = false; }   // la prueba de Siri no se dice en voz alta
  if (a.push) o.push = true;
  if (a.lista) o.lista = true;   // La lista de Alma (lista.js): la app lo dice una sola vez y sin notificación (RitmoAvisos.unaVez)
  if (a.tipo) o.aviso_tipo = String(a.tipo).slice(0, 40);   // la app dice un solo aviso de promesas por llamada (alma-app, MomentoAviso.unoPorLlamada)
  /* El id para abrir el chat al tocarla (#583 T1.3): el anillo del que es resultado o el tema de su tarjeta. */
  var orb = (a.pedidos || [])[0] || (pd && pd.tema_id) || '';
  if (orb) o.orbita = String(orb).slice(0, 90);
  if (typeof chatsFirma_ === 'function') Object.assign(o, chatsFirma_(a, pd));   // quién escribe y de qué (Decisión 226 (docs/decisiones/226-chats-lo-que-espera-a-juan.md))
  if (pd) { o.titulo = String(pd.titulo || '').slice(0, 80); o.lineas = avisoLineas_(pd.detalle || pd.resumen, 3); o.pendiente = String(pd.id); }
  else if (a.datos && a.datos.length) { o.titulo = String(a.titulo || ''); o.lineas = a.datos.slice(0, 3); }   // los datos ordenados del aviso (avisotexto.js)
  /* ¿Espera una decisión de Juan? (Con la app abierta nada sale del sistema: el mensaje va a la isla, alma-app
     delSistemaConAppAbierta.) Decisión 099 (docs/decisiones/099-la-ventanita-solo-sale-con-una-decision.md) */
  o.decide = !!(a.decide || (pd && pd.tipo === 'atencion'));
  var ab = typeof avisoAbrir_ === 'function' ? avisoAbrir_(a, pd, orb) : null; if (ab) o.abrir = ab;   // al tocar la notificación (local o push), a dónde lleva
  return o;
}
/* AL TOCAR LA NOTIFICACIÓN (Juan, 27-nov-2026: «al hacer click en push notifications nos debe llevar directamente a la
   conversación o al ítem que se está notificando para tomar acción»). Una sola decisión, la misma para la notificación local
   (vozAvisos) y la push (pushapp.js), y la app solo la sigue (alma-app NotifPush.destino):
     · conv: un huésped (su conversación en el Hub, ?conv=<reserva o conversación>);
     · pend: una tarjeta que necesita su sí (Pendientes, abierta en esa tarjeta);
     · noti: lo demás, el aviso mismo en su ventanita, con lo que pasó (av:<id>:<hora>); desde ahí, «Ver todo» lleva al chat de
       su pedido o a su tarjeta. Antes el resultado de un pedido abría el chat y le preguntaba a Alma qué había pasado: se
       esperaba una respuesta para leer lo que el aviso ya decía (Juan, 22-dic-2026).
       Decisión 150 (docs/decisiones/150-el-aviso-dice-lo-que-paso.md)
     · si el aviso no se guardó (lo que terminó en segundo plano), su tarjeta para leer, también en la ventanita
       (mensajeDeTarjeta_); sin tarjeta, el chat de su pedido.
   Solo ids con letras, números y «:_.-» (nunca llegan a la página otra cosa). → { t, id } o null. */
var AVISO_ABRIR_ID_RE_ = /^[A-Za-z0-9:_.\-]{1,120}$/;
function avisoAbrir_(a, pd, orb) {
  a = a || {};
  var de = function (t, id) { id = String(id == null ? '' : id).trim(); return AVISO_ABRIR_ID_RE_.test(id) ? { t: t, id: id } : null; };
  if (a.prueba) return null;
  return (a.toca && typeof sesAbre_ === 'function' && sesAbre_(a.toca))
    || (a.conv && de('conv', a.conv))
    || (pd && pd.tipo === 'atencion' && de('pend', pd.id))
    || (a.tipo === 'claude_pregunta' && a.decide && (a.pedidos || [])[0] && de('pend', 'mp:' + a.pedidos[0]))   // su respuesta va al mismo trabajo (pendResponder_)
    || (a.lista || a.sin_historial ? null : de('noti', 'av:' + a.id + ':' + a.ts))
    || (pd && de('noti', pd.id))
    || (orb && de('orbita', orb));
}
/* Cuántas cosas está trabajando Alma en segundo plano para él (delta +1 al empezar, −1 al terminar; 0 solo consulta).
   Cada una caduca a los 30 min por si algo se cayó a medio camino. */
function vozTrabajando_(adm, delta) {
  var c = CacheService.getScriptCache(), k = 'voztrab_' + Utilities.base64EncodeWebSafe(String(adm.email)).slice(0, 200), l = [];
  try { l = JSON.parse(c.get(k) || '[]'); } catch (e) {}
  l = l.filter(function (t) { return Date.now() - t < 30 * 60000; });
  if (delta > 0) l.push(Date.now()); else if (delta < 0) l.shift();
  if (delta) c.put(k, JSON.stringify(l), 1800);
  return l.length;
}
/* La voz de Alma: la del agente de ElevenLabs (se pregunta una vez y queda en VOZ_VOICE_ID). También la usa el modo calle (calle.js). */
function vozVozId_() {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY'), agente = p.getProperty('ELEVENLABS_AGENT_ID');
  var voz = p.getProperty('VOZ_VOICE_ID');
  if (!voz && key && agente) {
    var a = JSON.parse(uf_('https://api.elevenlabs.io/v1/convai/agents/' + encodeURIComponent(agente), { headers: { 'xi-api-key': key }, muteHttpExceptions: true }, 'Voz').getContentText() || '{}');
    voz = (((a.conversation_config || {}).tts) || {}).voice_id || ''; if (voz) p.setProperty('VOZ_VOICE_ID', voz);
  }
  return voz || '';
}
function vozTts_(texto) {
  texto = vozSinNotas_(texto);   // sin [softly], [whispers] ni otras notas: la voz siempre clara
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY');
  if (!key || !texto) return '';
  try {
    var voz = vozVozId_(); if (!voz) return '';
    var r = uf_('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(voz) + '?output_format=mp3_44100_64', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'xi-api-key': key },
      payload: JSON.stringify({ text: texto, model_id: p.getProperty('VOZ_TTS_MODELO') || 'eleven_multilingual_v2', voice_settings: { stability: 0.65, similarity_boost: 0.8, speed: 1.05 } }) });
    if (r.getResponseCode() !== 200) { console.error('vozTts_ ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200)); return ''; }
    return Utilities.base64Encode(r.getBlob().getBytes());
  } catch (e) { console.error('vozTts_: ' + e); return ''; }
}
