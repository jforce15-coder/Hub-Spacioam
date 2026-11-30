/* ═══ A LA MANO · LLEGADAS Y SALIDAS (24-nov-2026) ═════════════════════════════════════════════════════════════════
   «¿Quién llega hoy?» en la voz rápida (calleRapida, #1029) tardaba 9 a 15 s dentro del Hub (robot voz_rapida_medir,
   24-nov-2026): en cada pregunta leía la hoja de reservas entera, la bandeja y le preguntaba a Hospitable. Ahora el Hub
   deja preparado un paquete más de A la mano, «llegadas_salidas», en segundo plano (procesarCola):
     · Las llegadas y salidas de HOY y MAÑANA: nombre de pila, propiedad, hora si la hoja la trae, registro (los registros
       de hola, formsOk_), pago si la hoja lo trae, canal y estado.
     · Se rehace cada AMLS_CADA_MIN_ (5 min de 6:00 a 22:00 en Guatemala, 10 min de noche: Juan vive en España y su
       mañana es la madrugada de aquí), al cambiar el día y en la pasada siguiente a un aviso de Hospitable de una reserva
       (reservaCambio_ → amlsSucio_).
     · Sin internet y sin gastar cupo: lee la hoja de reservas (una vez por pasada) y lo que ya está en la caché del Hub.
       Las cancelaciones salen de la hoja, de los avisos de Hospitable (amlsSucio_ guarda el estado del aviso) y del estado
       en vivo que buscar_reservas ya dejó en la caché (agest_); nunca se pregunta a Hospitable desde aquí.
   Quién lo usa (sin leer hojas, < 0,5 s):
     · La respuesta instantánea «¿Quién llega / sale hoy / mañana?» (instOperacion_, instantaneas.js), que es la que usan
       la voz rápida (calleRapida), la secretaria (opAgente_ → instAgente_) y el chat.
     · El modelo rápido y la secretaria con IA reciben el paquete en A LA MANO si el mensaje habla de llegadas o salidas
       (amanoBloque_ → amlsBloque_), y la herramienta de voz a_mano (amanoVoz_).
     · La limpieza de A la mano toma de aquí «Hoy N llegadas y M salidas» en vez de volver a leer la hoja.
   Con más de AMLS_VIEJO_MIN_ minutos (o si falta el día que se pregunta) no se usa: va el camino de siempre (la hoja y
   Hospitable en vivo). AMLS_ON = 0 en las Propiedades lo apaga (AMANO_ON = 0 también). Robot amano_llegadas: la edad, los
   números y qué columnas trae la hoja (sin nombres). Check: .github/a-la-mano-llegadas.js. */

var AMLS_CLAVE_ = 'llegadas_salidas';
var AMLS_VIEJO_MIN_ = 15;              // con más de esto, el paquete no se usa (va el camino de siempre)
var AMLS_CADA_MIN_ = 5, AMLS_CADA_NOCHE_MIN_ = 10, AMLS_DIA_ = [6, 22];   // cada cuánto se rehace (hora de Guatemala)
var AMLS_EST_S_ = 172800;              // el estado que trajo un aviso de Hospitable, 2 días en la caché
var AMLS_BLOQUE_MAX_ = 1200;           // lo que entra al prompt del modelo rápido o la secretaria
var AMLS_LIBRES_MAX_ = 1400;           // y lo que se le suma cuando pregunta por lo libre (dos noches de hasta ~60 propiedades)
/* Columnas opcionales de la hoja de reservas: se usan si existen (el robot dice cuáles hay). */
var AMLS_COL_HORA_LLEGA_ = ['hora_llegada', 'arrival_time', 'eta', 'checkin_time', 'check_in_time', 'hora_checkin', 'hora_entrada'];
var AMLS_COL_HORA_SALE_ = ['hora_salida', 'departure_time', 'checkout_time', 'check_out_time', 'hora_checkout'];
var AMLS_COL_PAGO_ = ['estado_pago', 'payment_status', 'pago', 'paid', 'payout_status'];
var AMLS_COL_CANAL_ = ['platform', 'source', 'channel', 'canal'];
/* Lo que no llega ni sale: canceladas, rechazadas, vencidas, no aceptadas (como el calendario, calprops.js). */
var AMLS_FUERA_RE_ = /cancel|declin|rechaz|expir|vencid|denied|not.?accepted|no aceptada/i;

function amlsOn_() {
  try { var P = PropertiesService.getScriptProperties(); return String(P.getProperty('AMLS_ON') || '1') !== '0' && String(P.getProperty('AMANO_ON') || '1') !== '0'; } catch (e) { return true; }
}
function amlsHoy_() { return recHoy_(); }
function amlsEdadMin_(iso) { var t = Date.parse(iso); return isNaN(t) ? Infinity : Math.max(0, Math.round((Date.now() - t) / 60000)); }
function amlsCol_(r, l) { for (var i = 0; i < l.length; i++) { var v = r[l[i]]; if (v !== undefined && v !== null && v !== '') return v; } return ''; }
/* Una hora de la hoja («15:00», «3:30 PM», una celda de hora) → «3 p. m.», «3:30 p. m.»; si no se entiende, ''. */
function amlsHora_(v) {
  if (v === '' || v === null || v === undefined) return '';
  var t = v instanceof Date ? Utilities.formatDate(v, CFG.TZ, 'H:mm') : String(v).trim().replace(/^\d{4}-\d\d-\d\d[T ]/, '');
  var m = /^(\d{1,2})(?::(\d\d))?(?::\d\d)?\s*(am|pm|a\.?\s?m\.?|p\.?\s?m\.?|h|hrs?)?$/i.exec(t);
  if (!m || (!m[2] && !m[3])) return '';
  var h = Number(m[1]), mi = m[2] ? Number(m[2]) : 0, suf = String(m[3] || '').toLowerCase().replace(/[\s.]/g, '');
  if (suf === 'pm' && h < 12) h += 12; if (suf === 'am' && h === 12) h = 0;
  if (h > 23 || mi > 59) return '';
  return (h % 12 || 12) + (mi ? ':' + ('0' + mi).slice(-2) : '') + (h < 12 ? ' a. m.' : ' p. m.');
}
/* El canal: la columna de la hoja; sin ella, un código HM… es de Airbnb; si no, no se sabe (nunca «directa» por defecto). */
function amlsCanal_(r, cod) {
  var raw = amlsCol_(r, AMLS_COL_CANAL_);
  if (raw) return canalPlat_(raw);
  return /^HM[A-Z0-9]{8}$/.test(cod) ? 'airbnb' : '';
}
function amlsPago_(v) {
  if (v === '' || v === null || v === undefined) return '';
  if (v === true) return 'pagado'; if (v === false) return 'sin pagar';
  var t = String(v).trim().toLowerCase();
  if (/^(paid|pagad[oa]|completo|complete|si|sí|yes|true)$/.test(t)) return 'pagado';
  if (/^(unpaid|pending|pendiente|no|false|sin pagar|due)$/.test(t)) return 'pendiente de pago';
  if (/partial|parcial/.test(t)) return 'pago parcial';
  return t.slice(0, 30);
}

/* ── El aviso de Hospitable (reservaCambio_): la próxima pasada rehace el paquete; el estado del aviso queda 2 días. ── */
function amlsSucio_(codigo, snap) {
  try {
    var c = CacheService.getScriptCache(); c.put('amls_sucio', '1', 3600);
    var cod = s_(codigo).toUpperCase().replace(/\s+/g, ''), est = s_(snap && snap.estado).toLowerCase();
    if (!cod || !est) return;
    var m = {}; try { m = JSON.parse(c.get('amls_est') || '{}') || {}; } catch (e) {}
    m[cod] = estadoEs_(est) || est;
    var ks = Object.keys(m); if (ks.length > 200) ks.slice(0, ks.length - 200).forEach(function (k) { delete m[k]; });
    c.put('amls_est', JSON.stringify(m), AMLS_EST_S_);
  } catch (e) { console.error('amlsSucio_: ' + e); }
}

/* ── Armar el paquete (segundo plano). filas: la hoja ya leída (si quien llama la tiene); si no, se lee aquí. ── */
function amlsArmar_(filas) {
  var t0 = Date.now(), hoy = amlsHoy_(), man = sumarDias_(hoy, 1), dias = [hoy, man];
  filas = (filas || leerTabla_(CFG.TAB_RESERVAS)).filter(function (r) { return s_(r.code); });
  var c = CacheService.getScriptCache(), avisos = {}; try { avisos = JSON.parse(c.get('amls_est') || '{}') || {}; } catch (e) {}
  var forms = []; try { forms = formsOk_(); } catch (e) {}
  var del = filas.filter(function (r) { var ci = fecha_(r.checkin_date), co = fecha_(r.checkout_date); return dias.indexOf(ci) >= 0 || dias.indexOf(co) >= 0; });
  /* El estado en vivo que otra herramienta (buscar_reservas) ya dejó en la caché (agest_, 10 min), si la hoja trae el uuid
     de la reserva: sin preguntar a Hospitable ni leer la bandeja. */
  var vivos = {}, uuid = function (r) { var u = s_(r.reservation_uuid); return u && !/^(wa|op|inq):/.test(u) ? u : ''; };
  try { var claves = del.map(uuid).filter(Boolean).map(function (u) { return 'agest_' + u.slice(-40); }); if (claves.length) vivos = c.getAll(claves) || {}; } catch (e) {}
  var ficha = function (r) {
    var cod = s_(r.code).toUpperCase(), nom = [s_(r.guest_first_name), s_(r.guest_last_name)].join(' ').trim();
    var u = uuid(r), vivo = null; try { vivo = u && vivos['agest_' + u.slice(-40)] ? JSON.parse(vivos['agest_' + u.slice(-40)]) : null; } catch (e) {}
    var est = avisos[cod] || (vivo && vivo.estado) || agEstadoHoja_({ status: s_(r.status) || s_(r.reservation_status) });   // la hoja trae reservation_status, no status (robot amano_llegadas, 24-nov-2026)
    return { huesped: nom || 'Sin nombre', nombre: (s_(r.guest_first_name).trim().split(/\s+/)[0] || nom.split(' ')[0] || 'Sin nombre'), propiedad: s_(r.property_name), codigo: cod,
      entrada: fecha_(r.checkin_date), salida: fecha_(r.checkout_date), estado: est,
      registro: /complet/i.test(s_(r.status_form)) || forms.indexOf(cod) >= 0 ? 'completo' : 'pendiente',
      pago: amlsPago_(amlsCol_(r, AMLS_COL_PAGO_)), canal: amlsCanal_(r, cod), huespedes: s_(r.guest_count),
      hora_llega: amlsHora_(amlsCol_(r, AMLS_COL_HORA_LLEGA_)), hora_sale: amlsHora_(amlsCol_(r, AMLS_COL_HORA_SALE_)) };
  };
  var todas = del.map(ficha).filter(function (x) { return !AMLS_FUERA_RE_.test(x.estado); });
  var porHora = function (k) { return function (a, b) { return (a[k] ? 0 : 1) - (b[k] ? 0 : 1) || String(a.propiedad).localeCompare(String(b.propiedad)); }; };
  var out = {};
  /* «¿Cómo estuvieron los ingresos de anoche?» (Juan, 25-nov-2026): las llegadas de AYER, aparte (no en dias), para que la
     respuesta rápida lo conteste con el registro de cada una sin ir a la secretaria completa. */
  var ayer = sumarDias_(hoy, -1), llegAyer = [];
  try { llegAyer = filas.filter(function (r) { return fecha_(r.checkin_date) === ayer; }).map(ficha).filter(function (x) { return !AMLS_FUERA_RE_.test(x.estado); }).map(function (x) { return Object.assign({}, x, { hora: x.hora_llega }); }).sort(porHora('hora')); } catch (e) { console.error('amlsArmar_ ayer: ' + e); }
  dias.forEach(function (f) {
    var lleg = todas.filter(function (x) { return x.entrada === f; }).map(function (x) { return Object.assign({}, x, { hora: x.hora_llega }); }).sort(porHora('hora'));
    var sal = todas.filter(function (x) { return x.salida === f; }).map(function (x) { return Object.assign({}, x, { hora: x.hora_sale }); }).sort(porHora('hora'));
    out[f] = { llegadas: lleg, salidas: sal };
  });
  var n = function (f, k) { return out[f][k].length; };
  /* Disponibilidad: lo libre la noche de hoy y la de mañana, con el estado que ya se vio arriba (aviso, en vivo o la hoja). */
  var estados = {}; del.forEach(function (r) { try { estados[s_(r.code).toUpperCase()] = ficha(r).estado; } catch (e) {} });
  var fuera = function (r) { var cod = s_(r.code).toUpperCase(); return AMLS_FUERA_RE_.test(estados[cod] || avisos[cod] || agEstadoHoja_({ status: s_(r.status) || s_(r.reservation_status) })); };
  var catalogo = null; try { catalogo = JSON.parse(c.get('calp_catalogo') || 'null'); } catch (e) {}   // solo si ya está en la caché: aquí nunca se pregunta a Hospitable
  var libres = null; try { libres = amlsLibres_(filas, dias, fuera, catalogo); } catch (e) { console.error('amlsLibres_: ' + e); }
  var ahoraIso = new Date().toISOString();
  return { clave: AMLS_CLAVE_, titulo: 'Llegadas y salidas', hoy: hoy, dias: out, ayer: { fecha: ayer, llegadas: llegAyer }, libres: libres, de: ahoraIso, hecho: ahoraIso, ms: Date.now() - t0,
    fuente: 'hoja de reservas, registros de hola y avisos de Hospitable',
    corto: 'Hoy ' + n(hoy, 'llegadas') + (n(hoy, 'llegadas') === 1 ? ' llegada' : ' llegadas') + ' y ' + n(hoy, 'salidas') + (n(hoy, 'salidas') === 1 ? ' salida' : ' salidas') +
      '; mañana ' + n(man, 'llegadas') + ' y ' + n(man, 'salidas') + '.' };
}
/* Disponibilidad (compuerta de la voz híbrida, 30-nov-2026: «¿hay disponibilidad en Ignacio para la noche de hoy?» y el
   modelo rápido pasaba a la secretaria; el agente daba los libres): qué propiedades no tienen reserva la noche de hoy y la de
   mañana, de la misma hoja y sin internet. Las propiedades: el catálogo de Hospitable si ya está en la caché (calprops.js) y
   las de la hoja con una salida desde hace AMLS_LIBRES_DIAS_ días. Los bloqueos y la estadía mínima solo los sabe el
   calendario de Hospitable: el bloque lo dice. Pura: filas, días, fuera(fila) → cancelada, catálogo [{ nombre }]. */
var AMLS_LIBRES_DIAS_ = 120;
function amlsClaveProp_(n) { return String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ''); }
/* «Z10 - Brunelo - 1203» → «Brunelo 1203» (la zona sobra para decirlo; así caben las dos noches en el bloque). */
function amlsCortoProp_(n) { var x = String(n || '').split(/\s+-\s+/); return x.length >= 3 ? x.slice(1).join(' ') : String(n || ''); }
function amlsLibres_(filas, dias, fuera, catalogo) {
  var props = {}, add = function (n) { n = s_(n).trim(); var k = amlsClaveProp_(n); if (k && !props[k]) props[k] = n; };
  (Array.isArray(catalogo) ? catalogo : []).forEach(function (x) { add(x && x.nombre); });
  var corte = sumarDias_(dias[0], -AMLS_LIBRES_DIAS_);
  (filas || []).forEach(function (r) { var co = fecha_(r.checkout_date); if (co && co >= corte) add(r.property_name); });
  var out = {};
  dias.forEach(function (f) {
    var ocup = {};
    (filas || []).forEach(function (r) { var ci = fecha_(r.checkin_date), co = fecha_(r.checkout_date); if (ci && co && ci <= f && f < co && !fuera(r)) ocup[amlsClaveProp_(r.property_name)] = 1; });
    out[f] = Object.keys(props).filter(function (k) { return !ocup[k]; }).map(function (k) { return props[k]; }).sort();
  });
  return { dias: out, total: Object.keys(props).length };
}

/* procesarCola, cada minuto: rehace el paquete si le toca (cada 5 min de día, 10 de noche), si cambió el día o si llegó un
   aviso de una reserva. Una pasada por minuto como mucho (amls_t). */
function amlsSiToca_() {
  if (!amlsOn_()) return null;
  var c = CacheService.getScriptCache(); if (c.get('amls_t')) return null;
  var p = amanoLeer_(AMLS_CLAVE_), h = amanoHora_(), cada = h >= AMLS_DIA_[0] && h < AMLS_DIA_[1] ? AMLS_CADA_MIN_ : AMLS_CADA_NOCHE_MIN_;
  var sucio = !!c.get('amls_sucio');
  if (p && p.hoy === amlsHoy_() && !sucio && amlsEdadMin_(p.hecho) < cada) return null;
  c.put('amls_t', '1', 55);
  var n = null; try { n = amlsArmar_(); } catch (e) { console.error('amlsArmar_: ' + (e.stack || e)); return null; }
  if (sucio) c.remove('amls_sucio');
  amanoGuardar_(n);
  return { ms: n.ms };
}

/* ── Leer (en el turno: solo la caché) ── */
function amlsUsable_(p) { return !!p && !!p.dias && amlsEdadMin_(p.de) <= AMLS_VIEJO_MIN_; }
/* El día f del paquete → { llegadas, salidas, de, edad_min } o null (viejo, sin ese día o apagado: el camino de siempre). */
function amlsDia_(f, sinUso) {
  if (!amlsOn_()) return null;
  var p = amanoLeer_(AMLS_CLAVE_); if (!amlsUsable_(p) || !p.dias[f]) { if (!sinUso) amlsUso_('falta'); return null; }
  if (!sinUso) amlsUso_('usado');
  return { llegadas: p.dias[f].llegadas, salidas: p.dias[f].salidas, de: p.de, edad_min: amlsEdadMin_(p.de), paquete: true };
}
/* ¿El pedido es «quién llega / sale (hoy, mañana…)»? La misma regla de la respuesta instantánea. */
function amlsEsPregunta_(t) { try { var r = instReconocer_(t); return r && r.tipo === 'operacion' ? r : null; } catch (e) { return null; } }
/* Para el modelo rápido y la secretaria con IA: el paquete si el mensaje habla de llegadas o salidas. */
var AMLS_MENCION_RE_ = /\b(lleg\w*|sale|salen|salida|salidas|se van?|check ?-?(in|out)s?|entra|entran|entrada|entradas|ingres\w*|hu[eé]sped(es)?)\b/i;
var AMLS_AYER_RE_ = /\b(anoche|ayer|de la noche|esta noche|en la noche)\b/i;   // las llegadas de ayer también (25-nov-2026)
/* Pregunta por lo libre (disponibilidad, una noche, desocupado…): el bloque trae los libres de hoy y mañana primero. */
var AMLS_LIBRE_RE_ = /\b(disponib\w*|libres?|desocupad\w*|vac[ií]os?|ocupad\w*|cupo|hospedaje|una noche|esta noche|noche de hoy|hay (alg[uú]n|alguno|alguna|espacio|lugar))\b/i;
function amlsBloque_(texto) {
  var libre = AMLS_LIBRE_RE_.test(String(texto || ''));
  if (!amlsOn_() || !(libre || AMLS_MENCION_RE_.test(String(texto || '')))) return '';
  var p = amanoLeer_(AMLS_CLAVE_); if (!amlsUsable_(p)) return '';
  var linea = function (x, llega) { return [x.nombre + ' (' + x.huesped + ')', x.propiedad, x.hora, llega ? 'registro ' + x.registro : '', x.pago, x.canal, x.estado !== 'confirmada' ? x.estado : ''].filter(Boolean).join(' · '); };
  var partes = [];
  Object.keys(p.dias).sort().forEach(function (f) {
    var d = p.dias[f], dt = f === amlsHoy_() ? 'Hoy' : f === sumarDias_(amlsHoy_(), 1) ? 'Mañana' : f;
    partes.push(dt + ' llegan ' + d.llegadas.length + (d.llegadas.length ? ': ' + d.llegadas.map(function (x) { return linea(x, true); }).join('; ') : '') + '.');
    partes.push(dt + ' salen ' + d.salidas.length + (d.salidas.length ? ': ' + d.salidas.map(function (x) { return linea(x, false); }).join('; ') : '') + '.');
  });
  var conAyer = AMLS_AYER_RE_.test(String(texto || '')) && p.ayer && Array.isArray(p.ayer.llegadas);
  if (conAyer) partes.unshift('Ayer (anoche) llegaron ' + p.ayer.llegadas.length + (p.ayer.llegadas.length ? ': ' + p.ayer.llegadas.map(function (x) { return linea(x, true); }).join('; ') : '') + '.');
  var lib = libre && p.libres && p.libres.dias ? Object.keys(p.libres.dias).sort().map(function (f) {
    var l = p.libres.dias[f] || [], dt = f === amlsHoy_() ? 'la noche de hoy' : f === sumarDias_(amlsHoy_(), 1) ? 'la noche de mañana' : f;
    return 'Libres ' + dt + ' (' + l.length + ' de ' + p.libres.total + '): ' + (l.length ? l.map(amlsCortoProp_).join('; ') : 'ninguna') + '.';
  }) : [];
  if (lib.length) partes = lib.concat(['Según la hoja de reservas: los bloqueos y la estadía mínima del calendario no se ven aquí; las que salen hoy quedan libres después de la limpieza.']).concat(partes);
  amlsUso_('bloque');
  var m = amlsEdadMin_(p.de);
  return amanoCorta_('Llegadas y salidas (dato de las ' + amanoHoraTxt_(p.de) + (m >= 1 ? ', hace ' + m + ' min' : '') + '; ' + p.fuente + '): ' + partes.join(' '), (conAyer ? AMLS_BLOQUE_MAX_ + 600 : AMLS_BLOQUE_MAX_) + (lib.length ? AMLS_LIBRES_MAX_ : 0));
}
/* Para a_mano (amanoVoz_): el día que pide, como la respuesta instantánea (sin IA). null si no aplica. */
function amlsVoz_(adm, que, tema) {
  var modo = tema === 'llegadas' ? 'llegadas' : tema === 'salidas' ? 'salidas' : '';
  var r = amlsEsPregunta_(que) || (modo ? { tipo: 'operacion', extra: { modo: modo }, dia: /ma[nñ]ana/i.test(String(que || '')) ? 'manana' : 'hoy' } : null);
  if (!r) return null;
  var f = instFechaDe_(r.dia), d = amlsDia_(f); if (!d) return null;
  var txt = ''; try { txt = instOperacion_(adm, r, 'llamada', null, d); } catch (e) { console.error('amlsVoz_: ' + e); return null; }
  return { de: amanoDe_(d), resumen: txt, detalle: amlsBloque_('llegadas salidas'), fuente: 'hoja de reservas, registros de hola y avisos de Hospitable' };
}

/* ── Uso (solo en la caché: la respuesta no espera a escribir nada) y robot amano_llegadas ── */
function amlsUso_(que) {
  if (typeof AMANO_PRUEBA_ !== 'undefined' && AMANO_PRUEBA_) return;
  try { var c = CacheService.getScriptCache(), k = 'AMLS_USO_' + amlsHoy_(), u = {}; try { u = JSON.parse(c.get(k) || '{}') || {}; } catch (e) {} u[que] = (u[que] || 0) + 1; c.put(k, JSON.stringify(u), 172800); } catch (e) {}
}
/* Robot amano_llegadas { rehacer? }: edad, cuántas por día, qué datos trae (hora, pago, canal) y las columnas de la hoja.
   Sin nombres ni códigos (el repo es público y la salida puede ir a un PR). */
function amlsRobot_(b) {
  b = b || {};
  var hecho = null;
  if (b.rehacer) { try { var n = amlsArmar_(); amanoGuardar_(n); CacheService.getScriptCache().remove('amls_sucio'); hecho = { ms: n.ms }; } catch (e) { return { ok: false, error: String(e) }; } }
  var p = amanoLeer_(AMLS_CLAVE_), cols = [];
  try { var sh = hoja_(CFG.TAB_RESERVAS); cols = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (x) { return String(x).trim().toLowerCase(); }).filter(Boolean); } catch (e) {}
  var cuenta = function (l, k) { return l.filter(function (x) { return !!x[k]; }).length; };
  var dias = {};
  if (p && p.dias) Object.keys(p.dias).forEach(function (f) {
    var d = p.dias[f], todas = d.llegadas.concat(d.salidas);
    dias[f] = { llegadas: d.llegadas.length, salidas: d.salidas.length, con_hora: cuenta(todas, 'hora'), con_pago: cuenta(todas, 'pago'), con_canal: cuenta(todas, 'canal'),
      registro_pendiente: d.llegadas.filter(function (x) { return x.registro === 'pendiente'; }).length };
  });
  var uso = {}; try { uso = JSON.parse(CacheService.getScriptCache().get('AMLS_USO_' + amlsHoy_()) || '{}'); } catch (e) {}
  if (p && p.libres && p.libres.dias) { dias.libres_total = p.libres.total; Object.keys(p.libres.dias).forEach(function (f) { if (dias[f]) dias[f].libres = p.libres.dias[f].length; }); }   // solo cuántas
  return { ok: true, on: amlsOn_(), rehecho: hecho, hay_paquete: !!p, edad_min: p ? amlsEdadMin_(p.de) : null, usable: amlsUsable_(p), ms_armar: p ? p.ms : null, dias: dias,
    columnas_hoja: cols, columnas_hora: cols.filter(function (c) { return AMLS_COL_HORA_LLEGA_.concat(AMLS_COL_HORA_SALE_).indexOf(c) >= 0; }),
    columnas_pago: cols.filter(function (c) { return AMLS_COL_PAGO_.indexOf(c) >= 0; }), columnas_canal: cols.filter(function (c) { return AMLS_COL_CANAL_.indexOf(c) >= 0; }), uso_hoy: uso };
}
