/* ═══ REPASO DE HOSPITABLE: lo que no llegó por el aviso ═══
   Hospitable avisa al Hub de cada mensaje y de cada cambio de reserva. Si un aviso no llega, el respaldo de la bandeja
   (sincronizarInbox_, Código.js) relee solo las conversaciones que el Hub ya conoce. Este repaso encuentra lo demás:
     1. Conversaciones (cada CUPO_RESPALDO_MIN, como el respaldo): pide a Hospitable las reservas y consultas con mensajes de
        las últimas RECUP_VENTANA_H_ horas. La que no está en la bandeja, o tiene un mensaje más nuevo que lo último que se
        leyó, se relee con el código de siempre (sincronizarInboxReleer_). Si lo último es de un huésped, es reciente y es más
        nuevo que lo que tenía la fila antes de releer, el equipo recibe el aviso de mensaje nuevo de siempre (pushNuevo_).
        La primera vez solo se pone al día: sin avisos, y al terminar un solo resumen.
     2. Cambios de reserva (cada RECUP_CAMBIOS_MIN_): compara las reservas de RECUP_ATRAS_ a RECUP_ADELANTE_ días con lo
        último que se guardó de cada una (rsnap_, el mismo dato del aviso). La que cambió se vuelve a pedir y entra por
        reservaCambio_, como el aviso. La primera vez solo se pone al día, sin avisos.
   Nunca le escribe a un huésped ni pone nada en ALMA_COLA: eso espera la decisión de Juan.
   Si algo de la primera vez sigue sin terminar al día siguiente, el principal recibe un aviso (recupPuestaAlDia_).
   Gasto: un tope de RECUP_LLAMADAS_ por pasada, que cuenta hosp_ (HOSP_TOPE_): cada lectura y cada reintento; con un 429 de Hospitable la pasada se corta y espera RECUP_PAUSA_MIN_.
   Prueba con dobles: node .github/hosp-recupera.js */
var RECUP_VENTANA_H_ = 48;       // conversaciones con mensajes en estas horas, igual que el respaldo
var RECUP_GRACIA_MIN_ = 5;       // lo de los últimos 5 min se le deja al aviso de Hospitable
var RECUP_AVISO_H_ = 6;          // un mensaje más viejo entra a la bandeja sin aviso
var RECUP_CAMBIOS_MIN_ = 60;
var RECUP_ATRAS_ = 30, RECUP_ADELANTE_ = 365;   // días de llegada que se comparan
var RECUP_CONVS_ = 8, RECUP_CAMBIOS_ = 8;       // cuántas se releen por pasada; las demás, en la siguiente
var RECUP_LLAMADAS_ = 30;        // tope de llamadas a Hospitable por pasada
var RECUP_PAUSA_MIN_ = 30;       // después de un 429
var RECUP_ESTADOS_ = ['accepted', 'request', 'checkpoint', 'not_accepted', 'cancelled'];

/* El tope de la pasada en curso, o null. Mientras está puesto, hosp_ (Código.js) cuenta aquí cada lectura que sale. */
var HOSP_TOPE_ = null;
function hospTopeCabe_(g) { if (g.corte) return false; if (g.n >= RECUP_LLAMADAS_) { g.corte = 1; return false; } g.n++; return true; }

/* El paso de procesarCola. */
function hospRecuperar_() {
  var P = PropertiesService.getScriptProperties(), ahora = Date.now();
  if (ahora < Number(P.getProperty('RECUP_HASTA') || 0)) return null;
  if (typeof cupoAgotado_ === 'function' && cupoAgotado_()) return null;
  if (ahora - Number(P.getProperty('RECUP_TS') || 0) < cupoRespaldoMin_() * 60000) return null;
  P.setProperty('RECUP_TS', String(ahora));
  var g = { n: 0, corte: 0, fallas: 0 }, res = { ts: new Date(ahora).toISOString() };
  if (!P.getProperty('RECUP_DESDE')) P.setProperty('RECUP_DESDE', String(ahora));
  HOSP_TOPE_ = g;
  try {
  try { res.conversaciones = recupConversaciones_(g, ahora, P); } catch (e) { g.fallas++; console.error('recupConversaciones_: ' + e); }
  if (!g.corte && ahora - Number(P.getProperty('RECUP_CAMBIOS_TS') || 0) >= RECUP_CAMBIOS_MIN_ * 60000) {
    P.setProperty('RECUP_CAMBIOS_TS', String(ahora));
    try { res.cambios = recupCambios_(g, ahora, P); } catch (e) { g.fallas++; console.error('recupCambios_: ' + e); }
  }
  } finally { HOSP_TOPE_ = null; }
  try { recupPuestaAlDia_(P, ahora); } catch (e) { console.error('recupPuestaAlDia_: ' + e); }
  if (g.corte === 429) P.setProperty('RECUP_HASTA', String(ahora + RECUP_PAUSA_MIN_ * 60000));
  res.llamadas = g.n; res.fallas = g.fallas; res.corte = g.corte;
  P.setProperty('RECUP_ULTIMA', JSON.stringify(res));   // solo números: para medir el gasto
  return res;
}

/* La primera vez lleva más de un día sin terminar: un aviso al principal, y otro cada día mientras siga así. */
function recupPuestaAlDia_(P, ahora) {
  var falta = [!P.getProperty('RECUP_CONV_AL_DIA') && 'las conversaciones', !P.getProperty('RECUP_AL_DIA') && 'los cambios de reserva'].filter(Boolean), DIA = 86400000;
  if (!falta.length || ahora - (Number(P.getProperty('RECUP_DESDE')) || ahora) < DIA || ahora - (Number(P.getProperty('RECUP_AVISO_TS')) || 0) < DIA) return false;
  P.setProperty('RECUP_AVISO_TS', String(ahora));
  var titulo = 'ALMA · el repaso de Hospitable no ha terminado su primera vuelta', texto = 'Lleva más de un día y todavía le falta leer ' + falta.join(' y ') + '. Mientras tanto no avisa de lo que falte ahí; lo que llega por el aviso de siempre sigue igual.';
  try { notificar_(CFG.WHATSAPP_JUAN, titulo, texto); } catch (e) { console.error('recupPuestaAlDia_ correo: ' + e); }   // sin conv: es del repaso, no de una conversación
  try { var jefe = chatPrincipal_(); if (jefe && jefe.email) pushA_([jefe.email], titulo, texto, '', { origen: 'vigia', ver: 'noti' }); } catch (e) { console.error('recupPuestaAlDia_ app: ' + e); }   // sin conv: es del repaso, no de una conversación
  return true;
}

/* Un GET. null si se llegó al tope, Hospitable pidió esperar o falló. Lo cuenta hosp_. */
function recupGet_(g, ruta) {
  if (g.corte) return null;
  var r = hosp_('get', ruta, null, { sinReintentos: true });
  if (g.corte) return null;
  if (r.code !== 200) { g.fallas++; console.warn('repaso de Hospitable: HTTP ' + r.code + ' en ' + ruta.split('?')[0]); return null; }
  return r.json || {};
}
/* Todas las páginas de una lista, por grupos de 40 propiedades (como reservaBuscarHosp_, enviohuesped.js). todo = se leyó entera. */
function recupLista_(g, que, filtros) {
  var ids = idsPropiedades_(), out = [], todo = ids.length > 0;
  for (var i = 0; i < ids.length; i += 40) {
    var qs = ids.slice(i, i + 40).map(function (x) { return 'properties[]=' + encodeURIComponent(x); }).join('&');
    for (var pg = 1; ; pg++) {
      var j = recupGet_(g, '/' + que + '?' + qs + filtros + '&per_page=100&page=' + pg);
      if (!j) { todo = false; break; }
      out = out.concat(Array.isArray(j.data) ? j.data : []);
      if (!j.meta || !j.meta.last_page || pg >= j.meta.last_page) break;
    }
  }
  return { lista: out, todo: todo };
}
function recupRango_(ahora) {
  var dia = function (n) { return new Date(ahora + n * 86400000).toISOString().slice(0, 10); };
  return '&date_query=checkin&start_date=' + dia(-RECUP_ATRAS_) + '&end_date=' + dia(RECUP_ADELANTE_) + RECUP_ESTADOS_.map(function (e) { return '&status[]=' + e; }).join('');
}
/* La bandeja en un mapa: conv → { leido, checkin, checkout, propiedad }. */
function recupBandeja_() {
  var sh = hojaInbox_(), n = sh.getLastRow(), o = {}, ix = function (k) { return INBOX_CAB_.indexOf(k); };
  if (n >= 2) sh.getRange(2, 1, n - 1, INBOX_CAB_.length).getValues().forEach(function (v) {
    if (v[0]) o[String(v[0])] = { leido: tsMs_(v[ix('actualizado')]), ultimo: tsMs_(v[ix('ultimo_ts')]), auto: tsMs_(v[ix('ultimo_auto_ts')]), checkin: inboxDia_(v[ix('checkin')]), checkout: inboxDia_(v[ix('checkout')]), propiedad: s_(v[ix('propiedad')]) };
  });
  return o;
}

/* 1 · Conversaciones con mensajes que la bandeja no tiene. */
/* La fila de la bandeja en este momento, o null. ultimo = la hora de su último mensaje (sin automáticos). */
function recupFila_(id) {
  var sh = hojaInbox_(), n = sh.getLastRow(); if (n < 2) return null;
  var f = sh.getRange(2, 1, n - 1, 1).createTextFinder(id).matchEntireCell(true).findNext(); if (!f) return null;
  var v = sh.getRange(f.getRow(), 1, 1, INBOX_CAB_.length).getValues()[0], o = {}; INBOX_CAB_.forEach(function (k, i) { o[k] = v[i]; });
  o.ultimo = Math.max.apply(null, ['ultimo_ts', 'ultimo_guest_ts', 'ultimo_host_ts'].map(function (k) { return tsMs_(o[k]) || 0; }));
  return o;
}
function recupConversaciones_(g, ahora, P) {
  var primera = !P.getProperty('RECUP_CONV_AL_DIA'), enteras = [];
  var desde = Utilities.formatDate(new Date(ahora - RECUP_VENTANA_H_ * 3600000), 'UTC', 'yyyy-MM-dd HH:mm:ss');
  var f = '&last_message_at=' + encodeURIComponent(desde), ban = recupBandeja_(), cache = CacheService.getScriptCache(), cids = {}, cand = [];
  var mira = function (id, x) {
    var t = tsMs_(x.last_message_at), b = ban[id];
    if (t && (t < ahora - RECUP_VENTANA_H_ * 3600000 || t > ahora - RECUP_GRACIA_MIN_ * 60000)) return;
    /* Lo último guardado manda, no la hora en que se tocó la fila: un cambio de otra cosa no tapa un mensaje que falta. */
    if (b && (!t || t <= Math.max(b.ultimo, b.auto) + 1000)) return;
    cand.push({ id: id, t: t, nueva: !b, marca: 'recup_' + id });
  };
  var lista = function (que, filtros) { var L = recupLista_(g, que, filtros); enteras.push(L.todo); return L.lista; };
  lista('reservations', recupRango_(ahora) + f).forEach(function (d) {
    var id = s_(d.id), cid = s_(d.conversation_id); if (!id) return;
    if (cid) {
      cids[cid] = id;
      var inq = 'inq:' + (vGet_('cinq_' + cid) || cid);
      if (ban[inq] || ban['inq:' + cid]) { try { vincularReserva_(cid, id, d); } catch (e) { console.error('vincular en el repaso: ' + e); } }   // la consulta ya es reserva: una sola fila
    }
    mira(id, d);
  });
  lista('inquiries', f).forEach(function (d) {
    var id = s_(d.id || d.uuid), cid = s_(d.conversation_id); if (!id) return;
    if (cids[cid] || cids[id] || vGet_('inqres_' + id)) return;   // ya es reserva
    if (cid && cid !== id && ban['inq:' + cid] && !ban['inq:' + id]) { mira('inq:' + cid, d); return; }
    if (cid && !vGet_('cinq_' + cid)) recordarConv_(cid, id);
    mira('inq:' + id, d);
  });
  /* La que ya se releyó con ese mismo mensaje espera tres horas (un hilo vacío o uno que Hospitable todavía no entrega). */
  var marcas = cand.length ? (cache.getAll(cand.map(function (c) { return c.marca; })) || {}) : {};
  var faltan = cand.filter(function (c) { return marcas[c.marca] !== String(c.t); }), leer = faltan.slice().sort(function (a, b) { return b.t - a.t; }).slice(0, RECUP_CONVS_), avisos = 0, leidas = 0, porResponder = 0;
  leer.forEach(function (c) {
    if (g.corte || g.n + 3 > RECUP_LLAMADAS_) return;   // el hilo y la ficha: lo más que pide una conversación
    var antes = (recupFila_(c.id) || {}).ultimo || 0;   // justo antes de releer: el aviso pudo llegar hace un momento
    cache.put(c.marca, String(c.t), 10800);
    sincronizarInboxReleer_([c.id]);
    var f = recupFila_(c.id), t = f ? tsMs_(f.ultimo_ts) : 0;
    if (!f || !(tsMs_(f.actualizado) >= ahora - 1000)) {   // la fila no se guardó
      if (g.corte || (hiloCacheGet_(c.id, true) || []).length) cache.remove(c.marca); else leidas++;   // a medias o sin candado: la siguiente pasada la repite; un hilo vacío ya se miró
      return;
    }
    if (t + 1000 < c.t && !hiloCacheGet_(c.id, true)) { cache.remove(c.marca); return; }   // salió de una copia vieja: la siguiente pasada la repite
    leidas++;
    if (f.ultimo_de !== 'guest' || t <= antes + 1000 || ahora - t > RECUP_VENTANA_H_ * 3600000) return;   // contestó el equipo, o ese mensaje ya estaba en la bandeja
    if (primera) { porResponder++; return; }
    if (ahora - t > RECUP_AVISO_H_ * 3600000) return;
    pushNuevo_(c.id, s_(f.huesped), s_(f.propiedad), f.ultimo_texto && f.ultimo_texto !== '[foto]' ? String(f.ultimo_texto) : 'Envió una foto'); avisos++;
  });
  if (primera) recupPrimeraConv_(P, ahora, leidas, porResponder, !g.corte && enteras.every(Boolean) && leidas === faltan.length);
  return { faltaban: cand.length, releidas: leidas, nuevas: leer.filter(function (c) { return c.nueva; }).length, avisos: avisos, primera: primera };
}

/* La primera vez: se va sumando y, cuando ya no falta ninguna, sale un solo resumen al equipo. */
function recupPrimeraConv_(P, ahora, leidas, porResponder, fin) {
  var s = {}; try { s = JSON.parse(P.getProperty('RECUP_CONV_SUMA') || '{}') || {}; } catch (e) {}
  s = { n: (Number(s.n) || 0) + leidas, r: (Number(s.r) || 0) + porResponder };
  if (!fin) { P.setProperty('RECUP_CONV_SUMA', JSON.stringify(s)); return; }
  P.setProperty('RECUP_CONV_AL_DIA', new Date(ahora).toISOString()); P.deleteProperty('RECUP_CONV_SUMA');
  if (s.r) pushA_(null, 'Bandeja al día con Hospitable', 'Entraron a la bandeja ' + s.n + (s.n === 1 ? ' conversación que faltaba' : ' conversaciones que faltaban') + '; en ' + s.r + ' lo último es del huésped. Míralas en el Hub.', CFG.HUB_URL + '/', { origen: 'mensaje' });   // sin conv: es un resumen, no de una conversación
}

/* Varios vínculos de una vez (vSet_ relee la hoja entera por cada uno). false si no se consiguió el candado. */
function recupVinculos_(pares) {
  var soltar = candadoTomar_(10000); if (!soltar) return false;
  try {
    VINC_.mapa = null; vincCargar_();   // relee dentro del candado, como vSet_
    var sh = vincHoja_(), hoy = new Date(), filas = [];
    pares.forEach(function (p) {
      if (VINC_.mapa[p[0]] === p[1]) return;
      if (VINC_.filas[p[0]]) sh.getRange(VINC_.filas[p[0]], 2, 1, 2).setValues(celdaSegura_([[p[1], hoy]], true));
      else { filas.push([p[0], p[1], hoy]); VINC_.filas[p[0]] = sh.getLastRow() + filas.length; }
      VINC_.mapa[p[0]] = p[1];
    });
    if (filas.length) sh.getRange(sh.getLastRow() + 1, 1, filas.length, 3).setValues(celdaSegura_(filas));
  } finally { soltar(); }
  var c = CacheService.getScriptCache(), o = {}; pares.forEach(function (p) { o['v_' + p[0]] = p[1]; });
  try { c.putAll(o, 21600); } catch (e) {}
  return true;
}

/* 2 · Reservas que cambiaron sin aviso. */
/* prev = lo último guardado (rsnap_); la fila de la bandeja solo sirve para las fechas, como en reservaCambio_. */
function recupDistinta_(a, b, prev) {
  return (prev ? ['checkin', 'checkout', 'huespedes', 'estado', 'propiedad'] : ['checkin', 'checkout']).some(function (k) { return a[k] && b[k] && a[k] !== b[k]; });
}
function recupCambios_(g, ahora, P) {
  var L = recupLista_(g, 'reservations', recupRango_(ahora) + '&include=properties'), ban = recupBandeja_(), primera = !P.getProperty('RECUP_AL_DIA');
  var ayer = new Date(ahora - 2 * 86400000).toISOString().slice(0, 10), nuevas = [], cambio = [], sembradas = 0;
  vincCargar_();   // los vínculos de una sola lectura, no uno por uno
  L.lista.forEach(function (d) {
    var id = s_(d.id); if (!id) return;
    var n = snapReserva_(d), prev = null; try { prev = JSON.parse(vGet_('rsnap_' + id) || 'null'); } catch (e) {}
    var antes = prev || ban[id];
    if (!antes) {
      nuevas.push(['rsnap_' + id, JSON.stringify(n)]);
      if (!primera) { try { if (typeof amlsSucio_ === 'function') amlsSucio_(d.code || d.platform_id, n); } catch (e) { console.error('amlsSucio_ en el repaso: ' + e); } }   // reserva nueva: A la mano se rehace, como con el aviso
    }
    else if (!recupDistinta_(antes, n, prev)) { if (!prev) nuevas.push(['rsnap_' + id, JSON.stringify(n)]); }
    else if (primera) { nuevas.push(['rsnap_' + id, JSON.stringify(n)]); if (ban[id]) cambio.push({ id: id, d: d, callado: true }); }
    else if (!n.checkout || n.checkout >= ayer) cambio.push({ id: id });
    else nuevas.push(['rsnap_' + id, JSON.stringify(n)]);   // una estadía que ya pasó: se anota, sin aviso
  });
  /* Se guarda primero lo que no necesita aviso; si el candado no se consigue, la siguiente pasada lo repite. */
  if (nuevas.length) { if (!recupVinculos_(nuevas)) return { vistas: L.lista.length, espera: true }; sembradas = nuevas.length; }
  var hechas = 0;
  cambio.slice(0, primera ? cambio.length : RECUP_CAMBIOS_).forEach(function (c) {
    if (c.callado) { bandejaReservaCompletar_(c.id, c.d, true); return; }
    /* Se pide otra vez: entre la lista y este momento pudo llegar el aviso, y manda lo último. */
    var j = recupGet_(g, '/reservations/' + c.id + '?include=properties,property,guest'), d = j && j.data; if (!d || s_(d.id) !== c.id) return;
    reservaCambio_('reservation.changed', d); hechas++;
  });
  if (primera && L.todo) P.setProperty('RECUP_AL_DIA', new Date(ahora).toISOString());
  if (!primera && cambio.length > RECUP_CAMBIOS_) P.setProperty('RECUP_CAMBIOS_TS', '0');   // quedaron cambios: siguen en la próxima pasada
  return { vistas: L.lista.length, anotadas: sembradas, cambios: hechas, primera: primera };
}
