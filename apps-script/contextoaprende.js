/* ═══ EL CONTEXTO QUE APRENDE (Juan, 17-dic-2026) ═══════════════════════════════════════════════════════════════════
   Lo que pasó: a Juan le llegó la decisión de una promesa («el 7 dic le prometimos confirmar con el equipo el cambio de
   huéspedes y avisar si hay cargo adicional») sin lo que hacía falta para decidir. Juan: «Necesito saber: el huésped, ¿qué
   es lo que está pidiendo? ¿Qué es lo que nosotros le prometimos? ¿Tenemos alguna regla, alguna política de esto? También
   si es viable… cuál es la capacidad del espacio». Y: «te voy a empezar a dar respuestas con cosas que necesito… que la
   próxima notificación de ese tipo ya sabemos que hay que agregarle o revisar primero antes de entregarla».
   Lo que hace este archivo (docs/PIRAMIDE.md, escalón 1; Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md)):
   · promContextoCompleto_: la única que completa la decisión de una promesa: lo que pidió el huésped (1-2 frases fáciles
     y el fragmento exacto de su mensaje), lo que le prometimos con sus palabras, la regla de la casa citada (o «no hay
     regla escrita»), ¿es viable? con los datos que deciden (huésped adicional: cuántos son hoy, cuántos serían, capacidad,
     cargo por persona extra y cuánto sumaría) y la recomendada con su porqué usando esos datos. Lo que no pudo leer lo dice;
     nunca lo inventa (el fragmento y la regla tienen que estar escritos tal cual en la conversación o en las fuentes).
   · «Lo que siempre debe traer»: una lista por TIPO de decisión (promesa · huésped adicional, promesa · factura…).
     contextoTraerAgregar_ es la única que agrega; contextoRevisar_ la única que revisa una decisión contra su lista antes
     de entregarla (pendCrear_, pendientes.js). Juan la ve en la tarjeta y quita lo que no quiere (contextoTraerQuitar_).
   · Cuando Juan responde una decisión con «me falta X» (texto, Otra respuesta o voz: todas pasan por pendResponder_),
     contextoPideFalta_ lo reconoce, X entra a la lista de ese tipo, Alma lo busca y vuelve a mandar la MISMA decisión
     completa (contextoFaltaRecibida_). Desde ahí, toda decisión de ese tipo lo trae.
   · decisionContexto_ (mensajes.js) se niega con una decisión de promesa sin lo que pidió, lo que prometimos, la regla y la
     revisión contra su lista; pendCrear_ se niega con una decisión de origen «promesa» que no pasó por aquí.
   Revisión: «promesa-sin-contexto-completo» en .github/correcciones.js. Prueba: .github/contexto-aprende.js. */

var CTX_TRAER_K_ = 'CTX_TRAER';   // Propiedades del script: { tipo: { mas: [{ clave, texto, ts }], menos: [clave] } }
var CTX_TRAER_MAX_ = 12;
var CTX_TIPO_NOMBRE_ = {
  'promesa·huesped_adicional': 'promesa · huésped adicional', 'promesa·factura': 'promesa · factura',
  'promesa·confirmacion': 'promesa · confirmación', 'promesa·otra': 'promesa · otra'
};
/* Lo que se sabe buscar solo (el código, sin el modelo, o el modelo con la conversación y las fuentes). */
var CTX_DATOS_ = {
  personas_hoy: { texto: 'Cuántas personas son hoy', rx: /(cu[aá]nt[oa]s|n[uú]mero de) (personas|hu[eé]spedes)( son| hay)?( hoy| ahora)?|cu[aá]ntos son|personas (hospedadas|hoy)|cantidad de personas/ },
  personas_serian: { texto: 'Cuántas personas serían', rx: /ser[ií]an|quedar[ií]an|con (la|el|las|los) (nueva|nuevo|adicional|extra)/ },
  capacidad: { texto: 'Capacidad del apartamento', rx: /capacidad|m[aá]ximo de (personas|hu[eé]spedes)|cu[aá]ntos caben|caben/ },
  cargo_extra: { texto: 'Cargo por persona extra', rx: /cargo|cobr|precio por persona|tarifa por persona|fee/ },
  regla: { texto: 'La regla de la casa', rx: /regla|pol[ií]tica|norma/ },
  noches: { texto: 'Noches que quedan', rx: /noches|d[ií]as (que )?quedan/ },
  fechas: { texto: 'Fechas de la estadía', rx: /fechas|cu[aá]ndo (llega|sale)|check.?(in|out)/ }
};
/* La lista con la que arranca cada tipo (Juan, 17-dic-2026: «hay que entregar la cantidad de personas, por ejemplo»). */
var CTX_BASE_ = {
  'promesa·huesped_adicional': ['personas_hoy', 'personas_serian', 'capacidad', 'cargo_extra', 'regla']
};
var CTX_NO_LEIDO_ = 'No lo pude leer';
var CTX_SIN_REGLA_ = 'No hay regla escrita para esto.';

function ctxNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function ctxL_(t, n) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, n || 200); }
function ctxTipoNombre_(tipo) { return CTX_TIPO_NOMBRE_[tipo] || String(tipo || '').replace(/·/g, ' · ').replace(/_/g, ' '); }

/* El tipo de una promesa: huésped adicional primero (el caso de Juan: «cambio de huéspedes… cargo adicional»). */
var CTX_HUESPED_ADICIONAL_RX_ = /(hu[eé]sped(es)?|personas?) (adicional|extra|m[aá]s)|cambio de hu[eé]sped|agregar (a )?(una|otra|un|otro|\d+) (persona|hu[eé]sped)|(una|otra|un|otro) (persona|hu[eé]sped) m[aá]s|extra guest|additional guest|more guests|ocupaci[oó]n|cu[aá]ntas personas/i;
function ctxTipoPromesa_(f) {
  var t = String((f && f.que) || '') + ' ' + String((f && f.texto) || '').slice(0, 600);
  if (CTX_HUESPED_ADICIONAL_RX_.test(t)) return 'promesa·huesped_adicional';
  var tp = f && (f.tipo || (typeof promTipo_ === 'function' ? promTipo_(f.que) : ''));
  if (tp === 'factura' || /factura|invoice|\bnit\b/i.test(t)) return 'promesa·factura';
  if (tp === 'confirmacion' || /confirm/i.test(t)) return 'promesa·confirmacion';
  return 'promesa·otra';
}

/* ── La lista: «Lo que siempre debe traer» ── */
function ctxTraerTodo_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(CTX_TRAER_K_) || '{}') || {}; } catch (e) { return {}; } }
function ctxTraerGuardar_(t) { PropertiesService.getScriptProperties().setProperty(CTX_TRAER_K_, JSON.stringify(t).slice(0, 8500)); }
/* La lista de un tipo: lo de fábrica (menos lo que Juan quitó) y lo que Juan pidió. → [{ clave, texto, de }] */
function contextoTraerLista_(tipo) {
  var t = ctxTraerTodo_()[tipo] || {}, menos = t.menos || [], out = [];
  (CTX_BASE_[tipo] || []).forEach(function (k) { if (menos.indexOf(k) < 0) out.push({ clave: k, texto: CTX_DATOS_[k].texto, de: 'base' }); });
  (t.mas || []).forEach(function (x) { if (x && x.clave && !out.some(function (o) { return o.clave === x.clave; })) out.push({ clave: x.clave, texto: ctxL_(x.texto, 80), de: 'juan' }); });
  return out.slice(0, CTX_TRAER_MAX_);
}
/* Lo que Juan dijo, en una clave: lo que ya se sabe buscar (CTX_DATOS_) o «libre:<palabras>». */
function ctxClaveDe_(texto) {
  var n = ctxNorm_(texto);
  for (var k in CTX_DATOS_) { if (CTX_DATOS_[k].rx.test(n) || ctxNorm_(CTX_DATOS_[k].texto) === n) return k; }
  return 'libre:' + n.split(' ').filter(function (w) { return w.length > 2; }).slice(0, 5).join('_').slice(0, 40);
}
/* La única que agrega a la lista de un tipo. → { ok, clave, texto, nuevo } */
function contextoTraerAgregar_(tipo, texto, de) {
  tipo = String(tipo || ''); var tx = ctxL_(String(texto || '').replace(/^(el|la|los|las|de|que|saber)\s+/i, ''), 80);
  if (!tipo || tx.length < 3) return { ok: false, error: 'vacío' };
  var clave = ctxClaveDe_(tx); if (clave === 'libre:') return { ok: false, error: 'vacío' };
  var todo = ctxTraerTodo_(), t = todo[tipo] = todo[tipo] || { mas: [], menos: [] };
  t.menos = (t.menos || []).filter(function (k) { return k !== clave; });   // lo que había quitado vuelve
  var ya = contextoTraerLista_(tipo).filter(function (x) { return x.clave === clave; })[0];
  var texto = ya ? ya.texto : CTX_DATOS_[clave] ? CTX_DATOS_[clave].texto : tx.charAt(0).toUpperCase() + tx.slice(1);
  if (!ya) (t.mas = t.mas || []).push({ clave: clave, texto: texto, ts: Date.now(), de: de || 'juan' });
  t.mas = (t.mas || []).slice(-CTX_TRAER_MAX_);
  ctxTraerGuardar_(todo);
  return { ok: true, clave: clave, texto: texto, nuevo: !ya };
}
/* Quitar algo de la lista (por su clave o lo que dijo Juan). → { ok, texto } */
function contextoTraerQuitar_(tipo, cual) {
  var l = contextoTraerLista_(tipo), n = ctxNorm_(cual), k = ctxClaveDe_(cual);
  var it = l.filter(function (x) { return x.clave === cual || x.clave === k || ctxNorm_(x.texto) === n; })[0];
  if (!it) return { ok: false, error: 'No está en la lista de «' + ctxTipoNombre_(tipo) + '».' };
  var todo = ctxTraerTodo_(), t = todo[tipo] = todo[tipo] || { mas: [], menos: [] };
  t.mas = (t.mas || []).filter(function (x) { return x.clave !== it.clave; });
  if ((CTX_BASE_[tipo] || []).indexOf(it.clave) >= 0 && (t.menos = t.menos || []).indexOf(it.clave) < 0) t.menos.push(it.clave);
  ctxTraerGuardar_(todo);
  return { ok: true, texto: it.texto };
}

/* La única que revisa una decisión contra la lista de su tipo. encontrado: { clave: valor } (lo que ya se buscó).
   → { trae: [{ clave, texto, valor, ok, de }], revisado: { tipo, ts, faltan: [texto] } } */
function contextoRevisar_(tipo, encontrado) {
  encontrado = encontrado || {}; var trae = [], faltan = [];
  contextoTraerLista_(tipo).forEach(function (it) {
    var v = ctxL_(encontrado[it.clave], 200), ok = !!v && v.indexOf(CTX_NO_LEIDO_) !== 0;
    if (!ok) faltan.push(it.texto);
    trae.push({ clave: it.clave, texto: it.texto, valor: v || CTX_NO_LEIDO_ + '.', ok: ok, de: it.de });
  });
  return { trae: trae, revisado: { tipo: tipo, ts: Date.now(), faltan: faltan } };
}

/* ── Reconocer «me falta X» (o «ya no me traigas X») en una respuesta de Juan. → { falta: [X…] } | { quitar: [X…] } | null ── */
/* Las frases con que Juan pide contexto; lo que viene después de la ÚLTIMA es lo que falta («No puedo decidir, me falta X»). */
var CTX_FALTA_RX_ = /no (?:la |lo )?puedo (?:decidir|responder|contestar)(?: (?:esto|esta notificaci[oó]n|esta decisi[oó]n|esta))?(?: porque| sin| si no s[eé])?|me falta(?:n)?(?: (?:el|un) contexto de)?|falta(?:n)? (?:el )?contexto de|me hace(?:n)? falta|necesito saber|para decidir necesito|tr[aá]eme|agr[eé]ga(?:le)?(?: a la decisi[oó]n)?/gi;
var CTX_QUITAR_RX_ = /^(?:ya no (?:me )?(?:traigas|revises|pongas|incluyas)|qu[ií]ta(?:le)?(?: de la lista)?|no necesito)\s*:?\s*(.+)$/i;
function contextoPideFalta_(texto) {
  var t = String(texto || '').replace(/\s·\sNota de voz:.*$/i, '').replace(/\s+/g, ' ').trim(); if (t.length < 8 || t.length > 400) return null;
  var partes = function (s) {
    return String(s).replace(/^(?:el|un) contexto de\s+/i, '').replace(/^(?:saber|conocer)\s+/i, '').split(/[.?!¿]|\s+(?:y tambi[eé]n|tambi[eé]n|y)\s+|,\s*/i)
      .map(function (x) { return ctxL_(x.replace(/^(?:esto|lo siguiente|de)\s+/i, ''), 80); }).filter(function (x) { return x.length >= 3 && !/^(por favor|gracias)$/i.test(x); }).slice(0, 3);
  };
  var q = CTX_QUITAR_RX_.exec(t); if (q) { var lq = partes(q[1]); return lq.length ? { quitar: lq } : null; }
  var m, fin = -1; CTX_FALTA_RX_.lastIndex = 0;
  while ((m = CTX_FALTA_RX_.exec(t))) { fin = m.index + m[0].length; if (!m[0].length) CTX_FALTA_RX_.lastIndex++; }
  if (fin < 0) return null;
  var l = partes(t.slice(fin).replace(/^\s*:?\s*/, '')); return l.length ? { falta: l } : null;
}

/* ── Los datos de la reserva y la propiedad (Hospitable), sin el modelo ── */
/* Plataforma de la reserva → la llave de los precios (airbnb, booking, vrbo, direct, agoda). */
function ctxCanal_(p) { p = String(p || '').toLowerCase(); return /airbnb/.test(p) ? 'airbnb' : /booking/.test(p) ? 'booking' : /vrbo|homeaway/.test(p) ? 'vrbo' : /agoda/.test(p) ? 'agoda' : /direct|manual|website/.test(p) ? 'direct' : ''; }
function ctxPorCanal_(campo, canal) { if (!campo || typeof campo !== 'object') return null; var o = campo.overrides || {}; return canal && o[canal] != null ? o[canal] : campo['default']; }
/* { huespedes, checkin, checkout, canal, capacidad, incluidos, extra: { usd, por }, leido: { reserva, propiedad, precios } } */
function ctxReservaDatos_(conv) {
  conv = String(conv || ''); var out = { leido: {} };
  var cache = null; try { cache = CacheService.getScriptCache(); var c0 = cache.get('ctxres_' + conv); if (c0) return JSON.parse(c0); } catch (e) {}
  var pid = '';
  try {
    if (/^inq:/.test(conv)) { var q = preContexto_(conv) || {}; out.huespedes = Number(q.huespedes) || 0; out.checkin = q.checkin || ''; out.checkout = q.checkout || ''; out.canal = ctxCanal_(q.canal); out.leido.reserva = !!q.checkin; }
    else if (/^[0-9a-f-]{20,}$/i.test(conv)) {
      var r = hosp_('get', '/reservations/' + conv + '?include=properties');
      if (r && r.code === 200 && r.json && r.json.data) {
        var d = r.json.data, g = d.guests || {}, prop = (d.properties && d.properties[0]) || d.property || {};
        out.huespedes = Number(g.total || ((g.adult_count || 0) + (g.child_count || 0) + (g.infant_count || 0))) || 0;
        out.checkin = String(d.arrival_date || d.check_in || '').slice(0, 10); out.checkout = String(d.departure_date || d.check_out || '').slice(0, 10);
        out.canal = ctxCanal_(d.platform || d.channel || d.source); pid = String(prop.id || '');
        if (prop.capacity && Number(prop.capacity.max)) out.capacidad = Number(prop.capacity.max);
        out.leido.reserva = true;
      }
    }
  } catch (e) { console.error('ctxReservaDatos_ reserva: ' + e); }
  if (pid) {
    try { if (!out.capacidad) { var p = hosp_('get', '/properties/' + pid); var cp = p && p.code === 200 && p.json && p.json.data && p.json.data.capacity; if (cp && Number(cp.max)) out.capacidad = Number(cp.max); } out.leido.propiedad = !!out.capacidad; } catch (e) { console.error('ctxReservaDatos_ propiedad: ' + e); }
    /* Los precios de la propiedad (los mismos que ve get-property-pricing): ocupación máxima, incluidos y cargo por persona extra. */
    try {
      var pr = hosp_('get', '/properties/' + pid + '/pricing'), pd = pr && pr.code === 200 && pr.json && pr.json.data;
      if (pd) {
        var mx = Number(ctxPorCanal_(pd.maximum_occupancy, out.canal)); if (mx > 0) out.capacidad = mx;
        var inc = Number(ctxPorCanal_(pd.guests_included, out.canal)); if (inc > 0) out.incluidos = inc;
        var fee = ctxPorCanal_(pd.extra_guest_fee, out.canal);
        if (fee && fee.type === 'fixed' && fee.value && fee.value.amount != null) out.extra = { usd: Number(fee.value.amount) / 100, por: String(fee.calculation_method || ''), moneda: String(pd.currency || 'USD') };
        else if (fee === null) out.extra = { usd: 0, por: '', moneda: String(pd.currency || 'USD'), sin: true };
        out.leido.precios = true;
      }
    } catch (e) { console.error('ctxReservaDatos_ precios: ' + e); }
  }
  try { if (cache && out.leido.reserva) cache.put('ctxres_' + conv, JSON.stringify(out), 1800); } catch (e) {}
  return out;
}
function ctxDias_(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000); }
function ctxUsd_(n, moneda) { var v = Math.round(Number(n) * 100) / 100; return (moneda && moneda !== 'USD' ? moneda + ' ' : '$') + (v % 1 ? v.toFixed(2) : String(v)); }

/* ¿Es viable? (huésped adicional), con los números que deciden. Puro. rd: ctxReservaDatos_; mas: cuántas personas más pide
   (del modelo, o null si la conversación no lo dice); hoy: 'yyyy-MM-dd'.
   → { conclusion, datos: [{ e, v }], valores: { clave: valor }, cabe: true|false|null, suma, cargo_conocido } */
function ctxViableHuesped_(rd, mas, hoy) {
  rd = rd || {}; var datos = [], val = {}, mon = (rd.extra && rd.extra.moneda) || 'USD';
  var hoyN = Number(rd.huespedes) || 0, serian = hoyN && mas > 0 ? hoyN + mas : 0, cap = Number(rd.capacidad) || 0;
  var desde = rd.checkin && rd.checkin > hoy ? rd.checkin : hoy, noches = rd.checkout && rd.checkout > desde ? ctxDias_(desde, rd.checkout) : 0;
  val.personas_hoy = hoyN ? hoyN + ' personas (según la reserva)' : CTX_NO_LEIDO_ + ' (la reserva no lo dice)';
  val.personas_serian = serian ? serian + ' personas (' + hoyN + ' + ' + mas + ')' : CTX_NO_LEIDO_ + (mas > 0 ? ' (no sé cuántos son hoy)' : ' (la conversación no dice cuántos más)');
  val.capacidad = cap ? cap + ' personas como máximo' : CTX_NO_LEIDO_ + ' (Hospitable no la dio)';
  val.noches = noches ? noches + ' noches' : CTX_NO_LEIDO_;
  var porPersona = rd.extra && !rd.extra.sin ? rd.extra.usd : null, cargoTx = '';
  if (rd.extra && rd.extra.sin) cargoTx = 'No hay cargo por persona extra configurado';
  else if (porPersona != null) cargoTx = ctxUsd_(porPersona, mon) + ' por persona' + (/night/.test(rd.extra.por) ? ' por noche' : /stay/.test(rd.extra.por) ? ' por estadía' : '') + (rd.incluidos ? ' (desde la persona ' + (rd.incluidos + 1) + ')' : '');
  val.cargo_extra = cargoTx || CTX_NO_LEIDO_ + ' (no lo encontré en los precios)';
  var extras = serian && rd.incluidos ? Math.max(0, serian - Math.max(hoyN, rd.incluidos)) : serian ? mas : 0;
  var suma = porPersona != null && extras && (noches || !/night/.test(rd.extra.por)) ? porPersona * extras * (/night/.test(rd.extra.por) ? noches : 1) : (rd.extra && rd.extra.sin ? 0 : null);
  datos.push({ e: 'Hoy son', v: hoyN ? String(hoyN) : '—' }, { e: 'Serían', v: serian ? String(serian) : '—' }, { e: 'Capacidad', v: cap ? String(cap) : '—' });
  datos.push({ e: 'Cargo por persona extra', v: cargoTx || '—' }, { e: 'Noches que quedan', v: noches ? String(noches) : '—' });
  if (suma != null && serian) datos.push({ e: 'Sumaría', v: suma ? ctxUsd_(suma, mon) : 'Nada' });
  var cabe = serian && cap ? serian <= cap : null, conc;
  if (cabe === false) conc = 'No cabe: serían ' + serian + ' y el máximo es ' + cap + '.';
  else if (cabe === true) conc = 'Sí cabe: serían ' + serian + ' de ' + cap + (suma != null ? (suma ? ' y sumaría ' + ctxUsd_(suma, mon) + (noches && /night/.test(rd.extra && rd.extra.por) ? ' por ' + noches + ' noches' : '') : ' y no hay cargo extra') : ', pero no encontré el cargo por persona extra') + '.';
  else conc = 'No lo puedo saber todavía: ' + [!hoyN && 'cuántos son hoy', !(mas > 0) && 'cuántos más serían', !cap && 'la capacidad'].filter(Boolean).join(', ') + '.';
  return { conclusion: conc, datos: datos, valores: val, cabe: cabe, suma: suma, cargo_conocido: suma != null };
}

/* ── «Ver la conversación» (Juan eligió C en la prueba «Contexto de la decisión», 17-dic-2026): el mensaje del huésped donde
   está el fragmento y lo que le contestamos justo después, copiados TAL CUAL del hilo (sin modelo: nada inventado). → [{ de:
   «huesped» | «nosotros», quien, cuando, texto }] (vacío si el fragmento no está en el hilo). Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md) */
var CTX_MESES_ = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function ctxVerConversacion_(hilo, frN) {
  var h = (hilo || []).filter(function (m) { return m && String(m.texto || '').trim(); }), i = -1;
  for (var k = h.length - 1; k >= 0; k--) if (h[k].tipo === 'guest' && ctxNorm_(h[k].texto).indexOf(frN) >= 0) { i = k; break; }
  if (i < 0) return [];
  var dia = function (c) { var m = String(c || '').match(/^\d{4}-(\d{2})-(\d{2})/); return m ? Number(m[2]) + ' ' + CTX_MESES_[Number(m[1]) - 1] : ''; };
  var corto = function (t) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > 420 ? t.slice(0, 419) + '…' : t; };
  var out = [{ de: 'huesped', quien: ctxL_(h[i].nombre, 40) || 'Huésped', cuando: dia(h[i].created), texto: corto(h[i].texto) }];
  for (var j = i + 1; j < h.length; j++) if (h[j].tipo !== 'guest') { out.push({ de: 'nosotros', quien: 'Spacio AM', cuando: dia(h[j].created), texto: corto(h[j].texto) }); break; }
  return out;
}

/* ── Lo que dice la conversación (el modelo, con la conversación y las fuentes; nunca inventa: se comprueba) ── */
/* → { pidio, fragmento, conversacion, mas, regla: { cita, fuente } | null, respuestas: { clave: texto }, leyo: true|false } */
function ctxLeerConversacion_(f, hilo, propiedad, preguntas, politicas) {
  var guest = (hilo || []).filter(function (m) { return m && m.tipo === 'guest' && String(m.texto || '').trim(); });
  var out = { pidio: '', fragmento: '', mas: null, regla: null, respuestas: {}, leyo: false, sin_mensajes: !guest.length };
  var ficha = '', kb = '';
  try { ficha = propiedad ? String(infoPropiedad_(propiedad, '') || '') : ''; } catch (e) {}
  try { kb = String(conocimiento_(propiedad) || ''); } catch (e) {}
  var hiloTxt = (hilo || []).slice(-16).map(function (m) { return '[' + (m.tipo === 'guest' ? 'HUÉSPED' : 'SPACIO AM') + '] ' + String(m.texto || '').slice(0, 500); }).join('\n');
  var sys = 'Lees una conversación con un huésped de Spacio AM para que el administrador decida rápido. Devuelve SOLO JSON: ' +
    '{"pidio":"lo que pide el huésped, en 1 o 2 frases muy fáciles","fragmento":"una frase CORTA copiada TAL CUAL de un mensaje del huésped donde lo pide","personas_mas":número o null,' +
    '"regla":{"cita":"la regla que aplica copiada TAL CUAL de la FICHA, la BASE o las POLÍTICAS","fuente":"ficha|base|politicas"} o null,"respuestas":{"clave":"respuesta corta"}}. ' +
    'Reglas: nunca inventes; si algo no está escrito, deja la cadena vacía o null. personas_mas = cuántas personas más quiere agregar, solo si lo dice. ' +
    'En respuestas contesta cada PREGUNTA (por su clave) solo con lo que esté escrito en la conversación, la reserva, la FICHA o la BASE; si no está, vacío.';
  var usr = 'LO QUE LE PROMETIMOS: ' + String(f && f.que || '') + '\nPOLÍTICAS: ' + politicas + '\nFICHA:\n' + ficha.slice(0, 3000) + '\nBASE:\n' + kb.slice(0, 4000) +
    '\nPREGUNTAS: ' + JSON.stringify((preguntas || []).map(function (p) { return { clave: p.clave, pregunta: p.texto }; })) + '\nCONVERSACIÓN:\n' + (hiloTxt || '(sin mensajes)');
  var raw = ''; try { raw = String(claude_(CFG.MODELO_CLASIFICADOR, 700, sys, usr, 0) || ''); } catch (e) { console.error('ctxLeerConversacion_: ' + e); return out; }
  var m = raw.match(/\{[\s\S]*\}/), j = null; try { j = m ? JSON.parse(m[0]) : null; } catch (e) {}
  if (!j) return out;
  out.leyo = true;
  out.pidio = ctxL_(j.pidio, 240);
  /* El fragmento tiene que estar tal cual en un mensaje del huésped; si no, no sale. */
  var fr = ctxL_(j.fragmento, 220), frN = ctxNorm_(fr);
  if (frN.length >= 6 && guest.some(function (g) { return ctxNorm_(g.texto).indexOf(frN) >= 0; })) { out.fragmento = fr; out.conversacion = ctxVerConversacion_(hilo, frN); }
  var n = Number(j.personas_mas); if (n > 0 && n < 20 && Math.round(n) === n) out.mas = n;
  /* La regla tiene que estar escrita en la ficha, la base o las políticas; si no, «no hay regla escrita». */
  var rg = j.regla && typeof j.regla === 'object' ? ctxL_(j.regla.cita, 300) : '', rgN = ctxNorm_(rg);
  if (rgN.length >= 8) {
    var fuente = ctxNorm_(ficha).indexOf(rgN) >= 0 ? 'la ficha de la propiedad' : ctxNorm_(kb).indexOf(rgN) >= 0 ? 'la base de conocimiento' : ctxNorm_(politicas).indexOf(rgN) >= 0 ? 'las políticas de la casa' : '';
    if (fuente) out.regla = { texto: rg, fuente: fuente };
  }
  var rs = j.respuestas && typeof j.respuestas === 'object' ? j.respuestas : {};
  (preguntas || []).forEach(function (p) { var v = ctxL_(rs[p.clave], 200); if (v) out.respuestas[p.clave] = v; });
  return out;
}

/* ── La pieza única: la decisión de una promesa, completa ──
   base: lo que ya trae (pasaba, problema, necesito, opciones, recomendada, si, no). o: { f (la promesa), conv, propiedad,
   ahora, hilo (si ya se leyó) }. Devuelve base con tipo, pidio, prometimos, regla, viable, trae y revisado (y la recomendada
   con los números, si la opción existe). Nunca falla: lo que no pudo leer lo dice. */
function promContextoCompleto_(base, o) {
  o = o || {}; var f = o.f || {}, conv = String(o.conv || f.conv_id || ''), ahora = o.ahora || Date.now(), propiedad = o.propiedad || f.propiedad || '';
  var tipo = ctxTipoPromesa_(f), lista = contextoTraerLista_(tipo), hoy = typeof promdDia_ === 'function' ? promdDia_(ahora) : new Date(ahora).toISOString().slice(0, 10);
  var hilo = o.hilo;
  if (!hilo) { try { var hc = hiloConv_(conv); hilo = hc && hc.code === 200 ? hc.hilo || [] : null; } catch (e) { hilo = null; } }
  var rd = {}; try { rd = ctxReservaDatos_(conv) || {}; } catch (e) { console.error('promContextoCompleto_ reserva: ' + e); }
  var politicas = typeof PROMD_POLITICAS_ === 'string' ? PROMD_POLITICAS_ : '';
  var deterministas = { personas_hoy: 1, capacidad: 1, cargo_extra: 1, noches: 1, fechas: 1 };
  var preguntas = lista.filter(function (it) { return !deterministas[it.clave] && it.clave !== 'regla' && it.clave !== 'personas_serian'; });
  var lc = hilo ? ctxLeerConversacion_(f, hilo, propiedad, preguntas, politicas) : { leyo: false, respuestas: {}, sin_hilo: true };
  var out = Object.assign({}, base, { tipo: tipo });
  /* 1. Lo que pidió */
  out.pidio = { resumen: lc.pidio || (hilo === null ? 'No pude leer la conversación ahora: ábrela con «Abrir la conversación».' : lc.sin_mensajes ? 'En la conversación no hay mensajes del huésped.' : !lc.leyo ? 'No pude resumir lo que pidió (falló la lectura); está en la conversación.' : 'No encontré qué pidió en la conversación.'), fragmento: lc.fragmento || '', conversacion: lc.conversacion || [] };
  /* 2. Lo que le prometimos, con sus palabras */
  out.prometimos = ctxL_(f.que, 240) || 'No quedó escrito qué le prometimos.';
  /* 3. La regla que aplica, citada */
  out.regla = lc.regla ? lc.regla : { texto: lc.leyo ? CTX_SIN_REGLA_ : 'No pude revisar las reglas ahora (falló la lectura).', fuente: '' };
  /* 4. ¿Es viable? */
  var enc = {}, vi = null;
  if (tipo === 'promesa·huesped_adicional') {
    vi = ctxViableHuesped_(rd, lc.mas, hoy);
    out.viable = { conclusion: vi.conclusion, datos: vi.datos };
    Object.assign(enc, vi.valores);
  } else {
    enc.noches = rd.checkout && rd.checkout > hoy ? ctxDias_(rd.checkin > hoy ? rd.checkin : hoy, rd.checkout) + ' noches' : '';
  }
  enc.fechas = rd.checkin || rd.checkout ? (rd.checkin || '?') + ' → ' + (rd.checkout || '?') : '';
  enc.regla = lc.regla ? '«' + lc.regla.texto + '» (' + lc.regla.fuente + ')' : out.regla.texto;
  Object.keys(lc.respuestas || {}).forEach(function (k) { enc[k] = lc.respuestas[k]; });
  var rv = contextoRevisar_(tipo, enc);
  out.trae = rv.trae; out.revisado = rv.revisado;
  /* 5. La recomendada con su porqué usando esos datos (solo si esa opción está en la decisión) */
  if (vi && typeof PROM_UNA_B_ === 'string') {
    var rec = vi.cabe === false ? { texto: PROM_UNA_B_, porque: 'Serían ' + (rd.huespedes + lc.mas) + ' y el máximo es ' + rd.capacidad + ': la regla no deja pasarse. Alma le explica que no se puede y tú ves el texto antes.' }
      : vi.cabe === true && vi.cargo_conocido ? { texto: PROM_UNA_B_, porque: 'Cabe (' + (rd.huespedes + lc.mas) + ' de ' + rd.capacidad + ') y el cargo está escrito: Alma le confirma con esos números y tú ves el texto antes.' }
      : vi.cabe === true ? { texto: PROM_UNA_A_, porque: 'Cabe, pero no encontré el cargo por persona extra: alguien del equipo tiene que confirmarlo.' } : null;
    if (rec && (out.opciones || []).indexOf(rec.texto) >= 0) out.recomendada = rec;
  }
  return out;
}

/* ── Antes de entregar cualquier decisión (pendCrear_): la revisión contra la lista de su tipo ──
   Lo de promesas ya viene revisado (promContextoCompleto_). Las demás: tipo «decision·<origen>»; si Juan ya le pidió algo a
   ese tipo, se busca en lo que la decisión trae (su resumen, su detalle y su conversación) y se dice si no está. */
function contextoAntesDeEntregar_(ctx, o) {
  o = o || {}; if (!ctx) return ctx;
  var tipo = ctx.tipo || ('decision·' + String(o.origen || 'otra').replace(/[^a-z0-9_]/gi, '').slice(0, 30));
  if (/^promesa/.test(tipo)) return ctx;   // ya pasó por promContextoCompleto_ (decisionContexto_ lo exige)
  var lista = contextoTraerLista_(tipo); ctx = Object.assign({}, ctx, { tipo: tipo });
  if (!lista.length) return ctx;
  var enc = {};
  (ctx.trae || []).forEach(function (t) { if (t.ok) enc[t.clave] = t.valor; });
  var faltan = lista.filter(function (it) { return !enc[it.clave]; });
  if (faltan.length) {
    var hilo = '';
    if (o.conv) { try { var hc = hiloConv_(o.conv); if (hc && hc.code === 200) hilo = (hc.hilo || []).slice(-12).map(function (m) { return (m.tipo === 'guest' ? 'HUÉSPED: ' : 'NOSOTROS: ') + String(m.texto || '').slice(0, 400); }).join('\n'); } catch (e) {} }
    var sys = 'Contestas preguntas cortas sobre una decisión para el administrador, solo con lo que está escrito en el TEXTO. Devuelve SOLO JSON {"clave":"respuesta corta"}; si no está escrito, cadena vacía. Nunca inventes.';
    var usr = 'PREGUNTAS: ' + JSON.stringify(faltan.map(function (p) { return { clave: p.clave, pregunta: p.texto }; })) + '\nTEXTO:\n' + [ctx.pasaba, ctx.problema, o.resumen, String(o.detalle || '').slice(0, 3000), hilo].filter(Boolean).join('\n');
    try { var raw = String(claude_(CFG.MODELO_CLASIFICADOR, 400, sys, usr, 0) || ''), m = raw.match(/\{[\s\S]*\}/), j = m ? JSON.parse(m[0]) : {}; faltan.forEach(function (it) { var v = ctxL_(j[it.clave], 200); if (v) enc[it.clave] = v; }); } catch (e) { console.error('contextoAntesDeEntregar_: ' + e); }
  }
  var rv = contextoRevisar_(tipo, enc); ctx.trae = rv.trae; ctx.revisado = rv.revisado;
  return ctx;
}

/* ── «Me falta X»: X entra a la lista y la MISMA decisión vuelve completa ── */
function contextoGuardarEn_(x, ctx) {
  x.contexto = JSON.stringify(ctx);
  hojaPend_().getRange(x.fila, PEND_CAB_.indexOf('contexto') + 1).setValue(celdaSegura_(x.contexto));
  try { pcSucio_(); } catch (e) {}
}
/* Vuelve a armar el contexto de una decisión abierta con la lista de hoy. → { ok, ctx, motivo } */
function contextoRearmar_(x) {
  var cx = {}; try { cx = JSON.parse(String(x.contexto || '{}')) || {}; } catch (e) {}
  var tipo = cx.tipo || '', n = null;
  if (String(x.origen) === 'promesa' && /^promesa/.test(tipo)) {
    var e = typeof promdEnvioDe_ === 'function' ? promdEnvioDe_(x) : null, f = null;
    try { f = e ? promFilas_().filas.filter(function (z) { return (e.ids || []).indexOf(z.id) >= 0; })[0] : null; } catch (er) {}
    if (!f) return { ok: false, motivo: 'ya no encuentro la promesa' };
    n = decisionContexto_(promContextoCompleto_(cx, { f: f, conv: e.conv, propiedad: e.propiedad }));
  } else {
    var tj = null; try { tj = JSON.parse(String(x.tarjeta || 'null')); } catch (er) {}
    var c2 = Object.assign({}, cx); delete c2.trae;
    n = decisionContexto_(contextoAntesDeEntregar_(c2, { origen: x.origen, resumen: x.resumen, detalle: x.detalle, conv: tj && tj.envio && tj.envio.conv }));
  }
  if (!n) return { ok: false, motivo: 'quedó incompleta' };
  contextoGuardarEn_(x, n);
  return { ok: true, ctx: n };
}
/* pendResponder_ (pendientes.js) la llama cuando contextoPideFalta_ reconoce la respuesta. → lo mismo que pendResponder_ */
function contextoFaltaRecibida_(ses, adm, x, pedido) {
  var cx = {}; try { cx = JSON.parse(String(x.contexto || '{}')) || {}; } catch (e) {}
  var tipo = cx.tipo || ('decision·' + String(x.origen || 'otra').replace(/[^a-z0-9_]/gi, '').slice(0, 30)), nombre = ctxTipoNombre_(tipo);
  if (!cx.tipo && x.contexto) { cx.tipo = tipo; try { contextoGuardarEn_(x, cx); } catch (e) {} }
  if (pedido.quitar) {
    var q = pedido.quitar.map(function (t) { return contextoTraerQuitar_(tipo, t); }), hechos = q.filter(function (r) { return r.ok; }).map(function (r) { return '«' + r.texto + '»'; });
    if (!hechos.length) return { ok: true, a: 'alma', sigue: true, respuesta: q[0].error };
    try { cx.trae = (cx.trae || []).filter(function (t) { return !q.some(function (r) { return r.ok && r.texto === t.texto; }); }); contextoGuardarEn_(x, cx); } catch (e) {}
    return { ok: true, a: 'alma', sigue: true, respuesta: 'Listo: ya no traigo ' + hechos.join(' ni ') + ' en las decisiones de «' + nombre + '».' };
  }
  var ag = pedido.falta.map(function (t) { return contextoTraerAgregar_(tipo, t, 'juan'); }).filter(function (r) { return r.ok; });
  if (!ag.length) return null;
  var r = contextoRearmar_(x), dice = ag.map(function (a) { return '«' + a.texto + '»'; }).join(', ');
  if (r.ok) {
    var faltan = (r.ctx.revisado && r.ctx.revisado.faltan) || [], noHay = ag.filter(function (a) { return faltan.indexOf(a.texto) >= 0; }).map(function (a) { return a.texto; });
    try { vozAvisoPoner_(adm, 'Te traje la misma decisión con lo que te faltaba: ' + dice + '.', String(x.id) + ':ctx' + Date.now().toString(36), { nivel: 2, origen: String(x.origen || ''), titulo: String(x.titulo || 'Decisión').slice(0, 80), contexto: r.ctx }); } catch (e) { console.error('contextoFaltaRecibida_ aviso: ' + e); }
    return { ok: true, a: 'alma', sigue: true, respuesta: 'Anotado: desde hoy toda decisión de «' + nombre + '» trae ' + dice + '. Te la mandé otra vez completa' + (noHay.length ? '; ' + noHay.join(', ') + ' no lo pude encontrar y lo dice ahí' : '') + '.' };
  }
  return { ok: true, a: 'alma', sigue: true, respuesta: 'Anotado: desde hoy toda decisión de «' + nombre + '» trae ' + dice + '. Esta no la pude rearmar (' + r.motivo + ').' };
}

/* Robot: contexto_traer → las listas de cada tipo; con { tipo, quitar } quita una cosa; con { tipo, agregar } la agrega. */
function contextoTraerRobot_(b) {
  b = b || {};
  if (b.tipo && b.quitar) return contextoTraerQuitar_(String(b.tipo), String(b.quitar));
  if (b.tipo && b.agregar) return contextoTraerAgregar_(String(b.tipo), String(b.agregar), 'sesion');
  var tipos = {}; Object.keys(CTX_BASE_).concat(Object.keys(ctxTraerTodo_())).forEach(function (t) { tipos[t] = { nombre: ctxTipoNombre_(t), lista: contextoTraerLista_(t) }; });
  return { ok: true, tipos: tipos };
}
