/* ═══ KINDLE · LOS DATOS DEL MOSAICO HORIZONTAL (Juan, 29-nov-2026) ═══════════════════════════════════════════════
   Lo único que la pantalla de bloqueo lee de afuera, aparte del calendario «Nuestro ritmo», y siempre como NÚMEROS:
   · kpClima_: el clima de donde está Juan (Open-Meteo, gratis y sin llave; 30 min en caché): temperatura, máxima,
     mínima, probabilidad de lluvia y el cielo de una lista fija (kpCielo_). Si no responde: { error: true }.
   · kpSpacioHoy_: cuántas llegadas, salidas y limpiezas hay hoy (10 min en caché). Nunca nombres ni apartamentos.
   Para el Tablero (29-nov; desde el 30-nov, Ronda 8, el «Inicio C») se suman, como datos mínimos:
   · en kpClima_, si es de día (dia 1/0) y la temperatura de las próximas horas (horas: [[hora, grados] × 3], números);
   · Sonando: lo mismo que la pantalla Música (kmMusica_: título, artista y dónde limpios por kpLimpio_, o qué falta);
   · kpCasaInicio_: cuántas cosas de Casa hay y cuántas están prendidas (números; del estado que recuerda el Hub).
   La agenda de Juan NO entra: su calendario de trabajo tiene huéspedes y no hay una función que lo limpie; Familia
   sale de «Nuestro ritmo» (kpRitmo_, ya limpio).
   Para las pantallas del menú (Ronda 5, 29-nov; se dibujan en kindlemenu.js):
   · kmSpacio_: hoy en Guatemala: cuántas llegadas, salidas y limpiezas y la lista por hora con apartamento, tipo y el
     técnico solo con su nombre de pila. NUNCA el nombre del huésped (de kdlHola_ se toman solo «donde» y «hora»).
   · kmCasa_: los dispositivos de Casa con su estado (etiqueta y sala limpias, y su huella corta), sus pestañas y la vista
     elegida; sus id se quedan en el Hub (boleto de kindleacciones.js).
   · kmMusica_: título, artista, dónde, avance (0 a 1), si suena y la portada (solo de i.scdn.co); si no suena, el último
     dispositivo; si Spotify no está listo, qué falta (motivo y aviso). También la usan el Tablero (tableroalma.js) y Alma
     en el chat (la herramienta suena de agente.js).
   · kmLectura_ (Lectura de la semana): en lectura.js desde la Ronda 8 (Revista; la dibuja kindlerevista.js).
   · kpClima_ suma el amanecer y el anochecer (minutos del día, números) para Ciudades.
   kindlepantalla.js y kindletablero.js no leen nada (su check lo prohíbe); .github/kindle-pantalla.js revisa que esto
   devuelva solo números o textos limpios. */
var KP_CIUDADES_ = { 'Europe/Madrid': { n: 'Valencia', lat: 39.4699, lon: -0.3763 }, 'America/Guatemala': { n: 'Guatemala', lat: 14.6349, lon: -90.5069 } };
/* Código del cielo de Open-Meteo (WMO) → { cielo, icono }. */
function kpCielo_(c) {
  c = Number(c);
  if (c === 0) return { cielo: 'Despejado', icono: 'sol' };
  if (c <= 2) return { cielo: 'Parcialmente nublado', icono: 'solnube' };
  if (c === 3) return { cielo: 'Nublado', icono: 'nube' };
  if (c === 45 || c === 48) return { cielo: 'Niebla', icono: 'nube' };
  if (c >= 71 && c <= 77 || c === 85 || c === 86) return { cielo: 'Nieve', icono: 'lluvia' };
  if (c >= 95) return { cielo: 'Tormenta', icono: 'lluvia' };
  if (c >= 51) return { cielo: 'Lluvia', icono: 'lluvia' };
  return { cielo: '', icono: 'nube' };
}
function kpClima_(tz) {
  var lugar = KP_CIUDADES_[tz] || KP_CIUDADES_['Europe/Madrid'], k = 'kp_clima3_' + lugar.n, c = CacheService.getScriptCache();
  try { var g = JSON.parse(c.get(k) || 'null'); if (g) return g; } catch (e) {}
  try {
    var r = uf_('https://api.open-meteo.com/v1/forecast?latitude=' + lugar.lat + '&longitude=' + lugar.lon + '&current=temperature_2m,weather_code,is_day' +
      '&hourly=temperature_2m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=2', { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return { ciudad: lugar.n, error: true };
    var j = JSON.parse(r.getContentText() || '{}'), cu = j.current || {}, d = j.daily || {}, cielo = kpCielo_(cu.weather_code);
    var o = { ciudad: lugar.n, temp: Math.round(cu.temperature_2m), cielo: cielo.cielo, icono: cielo.icono,
      max: Math.round((d.temperature_2m_max || [])[0]), min: Math.round((d.temperature_2m_min || [])[0]), lluvia: Math.round((d.precipitation_probability_max || [])[0] || 0) };
    if (!isFinite(o.temp)) return { ciudad: lugar.n, error: true };
    o.dia = cu.is_day === 0 ? 0 : 1; o.horas = kpClimaHoras_(j.hourly || {}, String(cu.time || ''));
    var minDe = function (t) { var m = /T(\d\d):(\d\d)/.exec(String(t || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
    var am = minDe((d.sunrise || [])[0]), an = minDe((d.sunset || [])[0]);
    if (am != null && an != null) { o.amanece = am; o.anochece = an; }
    try { c.put(k, JSON.stringify(o), 1800); } catch (e) {}
    return o;
  } catch (e) { console.error('kpClima_: ' + e); return { ciudad: lugar.n, error: true }; }
}
/* Las próximas 3 temperaturas cada 3 horas, desde la hora actual (hora local del lugar): [[hora, grados], …]. */
function kpClimaHoras_(hr, ahora) {
  var t = hr.time || [], v = hr.temperature_2m || [], i0 = 0, out = [];
  var h0 = ahora.slice(0, 13);
  for (var i = 0; i < t.length; i++) if (String(t[i]).slice(0, 13) >= h0) { i0 = i; break; }
  for (var k = 1; k <= 3; k++) {
    var j = i0 + 3 * k, h = Number(String(t[j] || '').slice(11, 13)), g = Math.round(v[j]);
    if (isFinite(h) && String(t[j] || '').length >= 13 && isFinite(g)) out.push([h, g]);
  }
  return out;
}
/* Hoy en Spacio, en Guatemala: solo cuántos (la pantalla nunca lleva nombres). null si no se pudo leer. */
function kpSpacioHoy_() {
  var c = CacheService.getScriptCache(), k = 'kp_spacio_hoy';
  try { var g = JSON.parse(c.get(k) || 'null'); if (g) return g; } catch (e) {}
  var o = { llegadas: null, salidas: null, limpiezas: null };
  try { var h = kdlHola_(), d0 = (h.dias || [])[0] || {}; o.llegadas = (d0.llegadas || []).length; o.salidas = (d0.salidas || []).length; } catch (e) { console.error('kpSpacioHoy_ hola: ' + e); }
  try { var cfg = epiSnapCache_(); if (epiSnapUtil_(cfg)) { var rt = agRutaTrabajos_(cfg, recHoy_(), ''); if (!rt.error) o.limpiezas = (rt.trabajos || []).length; } } catch (e) { console.error('kpSpacioHoy_ epi: ' + e); }
  if (o.llegadas != null || o.limpiezas != null) { try { c.put(k, JSON.stringify(o), 600); } catch (e) {} }
  return o;
}
/* Casa en el Inicio (Ronda 8 · Inicio C, Juan 30-nov-2026): solo cuántos dispositivos hay (sin la música), cuántos se
   saben prendidos y de cuántos se sabe el estado, del estado que recuerda el Hub (kmCasa_; no le pregunta a Google). */
function kpCasaInicio_() {
  try {
    var l = (kmCasa_({}).lista || []).filter(function (x) { return x.tipo !== 'musica'; });
    return { total: l.length, prendidos: l.filter(function (x) { return x.on === true && !x.err; }).length, sabidos: l.filter(function (x) { return x.on !== null; }).length };
  } catch (e) { console.error('kpCasaInicio_: ' + e); return { total: 0, prendidos: 0, sabidos: 0 }; }
}

/* ═══ Para las pantallas del menú (kindlemenu.js) ═══ */
/* Hoy en Spacio con su lista por hora: { llegadas, salidas, limpiezas, filas: [{ hora, apto, tipo, tecnico }] }.
   Del Hola de hoy se toman SOLO el apartamento y la hora (nunca quién llega); de Epi, la hora, el apartamento, el tipo y el
   nombre de pila del técnico. Todo pasa por kpLimpio_ (sin montos, teléfonos, correos ni números largos). */
function kmHora_(h) {
  var m = /^(\d{1,2})(?::(\d\d))?\s*(?:([ap])\.?\s*m\.?)?$/i.exec(String(h || '').trim());
  if (!m) return '';
  var hh = Number(m[1]), mm = Number(m[2] || 0);
  if (m[3]) { if (/p/i.test(m[3]) && hh < 12) hh += 12; if (/a/i.test(m[3]) && hh === 12) hh = 0; }
  return hh < 24 && mm < 60 ? ('0' + hh).slice(-2) + ':' + ('0' + mm).slice(-2) : '';   // hora interna (ordena la lista); kmSpacio_dibujo_ la pinta con kmHoraVer_
}
function kmPila_(n) { var p = kpLimpio_(n, 40).replace(/[^A-Za-zÀ-ÿñÑ' -]/g, ' ').trim().split(/\s+/)[0] || ''; return p.slice(0, 14); }
function kmSpacio_() {
  var c = CacheService.getScriptCache(), k = 'km_spacio';
  try { var g = JSON.parse(c.get(k) || 'null'); if (g) return g; } catch (e) {}
  var o = { llegadas: null, salidas: null, limpiezas: null, filas: [] };
  try {
    var d0 = (kdlHola_().dias || [])[0] || {};
    o.llegadas = (d0.llegadas || []).length; o.salidas = (d0.salidas || []).length;
    [['llegada', d0.llegadas], ['salida', d0.salidas]].forEach(function (z) {
      (z[1] || []).forEach(function (x) { o.filas.push({ hora: kmHora_(x.hora), apto: kpLimpio_(x.donde, 18), tipo: z[0], tecnico: '' }); });
    });
  } catch (e) { console.error('kmSpacio_ hola: ' + e); }
  try {
    var cfg = epiSnapCache_();
    if (epiSnapUtil_(cfg)) {
      var rt = agRutaTrabajos_(cfg, recHoy_(), '');
      if (!rt.error) {
        o.limpiezas = (rt.trabajos || []).length;
        (rt.trabajos || []).forEach(function (t) {
          var x = t.x || {}, tipo = /manten|repar|t[eé]cnic/i.test(String(x.tipo || '')) ? 'mantenimiento' : 'limpieza';
          o.filas.push({ hora: kmHora_(x.hora), apto: kpLimpio_(typeof kdlDonde_ === 'function' ? kdlDonde_(x.propiedad) : x.propiedad, 18), tipo: tipo, tecnico: kmPila_(t.quien) });
        });
      }
    }
  } catch (e) { console.error('kmSpacio_ epi: ' + e); }
  o.filas = o.filas.filter(function (f) { return f.apto || f.hora; }).sort(function (a, b) { return (a.hora || '99') < (b.hora || '99') ? -1 : (a.hora || '99') > (b.hora || '99') ? 1 : 0; }).slice(0, 12);
  if (o.llegadas != null || o.limpiezas != null) { try { c.put(k, JSON.stringify(o), 600); } catch (e) {} }
  return o;
}
/* Casa por dispositivo (Ronda 6 · Casa C, casadispositivos.js): { lista, ids (se quedan en el Hub, en el boleto), firmas,
   salas (las pestañas), sala, vista, pagina, paginas, visibles (los ids de la pestaña elegida), listo, paleta (Ronda 7: los
   8 colores de la luz, [{ n: etiqueta, g: gris }]), abierto (en A y B, el i de la luz con la fila de colores abierta, o -1) }.
   lista: [{ i, etiqueta, sala, tipo, regulable, toda, controles («eams»…), on (true|false|null), valor (brillo,
   temperatura o volumen), conf (lo confirmó Google), hace (minutos desde que lo confirmó), pend (la letra de la orden que
   va en camino: «Prendiendo…»), err («no respondió»), color (el número del color recordado en la paleta, o null) }].
   Nunca el nombre en Google Home ni una frase.
   f (kmFirma_ del id) es la huella corta de cada dispositivo: con ella el Kindle reconoce el mismo aunque la lista cambie.
   o: { huella (la pantalla), nav (la zona de navegación que tocó: p0…p9, vista, pgant, pgsig, col<i> = abrir o cerrar
   los colores de esa luz) }; la pestaña, la vista, la página y la luz con los colores abiertos se guardan por pantalla
   (kmCasaUi_). */
function kmFirma_(t) { return kpHuella_(String(t == null ? '' : t)).slice(0, 6); }
var KM_CASA_CAMPO_ = { luz: 'brillo', aire: 'temp', musica: 'vol' };
function kmCasa_(o) {
  o = o || {};
  var l = [], est = {}, listo = false, ahora = Date.now();
  try { l = typeof casaDispLeer_ === 'function' ? (casaDispLeer_(false) || []).slice(0, 16) : []; } catch (e) { console.error('kmCasa_: ' + e); }
  try { est = typeof casaDispEstados_ === 'function' ? casaDispEstados_() || {} : {}; } catch (e) {}
  try { listo = typeof casaConfig_ === 'function' && !!casaConfig_().listo; } catch (e) {}
  l = l.filter(function (x) { return x && x.id && kpLimpio_(x.etiqueta, 30); });
  var lista = l.map(function (x, i) {
    var s = est[x.id] || {}, campo = KM_CASA_CAMPO_[x.tipo], v = campo ? s[campo] : null;
    return { i: i, etiqueta: kpLimpio_(x.etiqueta, 30), sala: kpLimpio_(x.sala, 22) || 'Casa', tipo: x.tipo, regulable: !!x.regulable, toda: !!x.toda,
      controles: (typeof casaDispControles_ === 'function' ? casaDispControles_(x) : []).join(''),
      on: s.on === true ? true : s.on === false ? false : null, valor: v !== null && v !== undefined && isFinite(v) ? Math.round(Number(v)) : null,
      conf: !!s.conf, hace: s.ct ? Math.max(0, Math.round((ahora - s.ct) / 60000)) : null,
      pend: s.pend && ahora - (s.pt || 0) < 90000 ? String(s.pend).slice(0, 1) : '', err: s.err && ahora - (s.et || 0) < 600000 ? kpLimpio_(s.err, 20) : '',
      color: x.tipo === 'luz' && x.color && /^[0-7]$/.test(String(s.color)) ? Number(s.color) : null };
  });
  var paleta = (typeof CASA_COLORES_ !== 'undefined' ? CASA_COLORES_ : []).slice(0, 8).map(function (c) { return { n: kpLimpio_(c.etiqueta, 16), g: Math.max(0, Math.min(255, Math.round(Number(c.gris) || 0))) }; });
  var salas = [], pos = {};
  lista.forEach(function (x) {
    if (x.tipo === 'musica') return;
    if (!(x.sala in pos)) { pos[x.sala] = salas.length; salas.push({ nombre: x.sala, total: 0, prendidos: 0, sabidos: 0 }); }
    var s = salas[pos[x.sala]]; s.total++; if (x.on !== null) s.sabidos++; if (x.on) s.prendidos++;
  });
  var firmasDisp = l.map(function (x) { return kmFirma_(x.id); });
  var ui = kmCasaUi_(o.huella, o.nav, salas, lista, firmasDisp), sel = salas[ui.sala];
  return { lista: lista, ids: l.map(function (x) { return String(x.id); }), firmas: firmasDisp, salas: salas,
    sala: ui.sala, vista: ui.vista, pagina: ui.pagina, paginas: ui.paginas, listo: listo, paleta: paleta, abierto: ui.abierto,
    visibles: lista.filter(function (x) { return sel && x.tipo !== 'musica' && x.sala === sel.nombre; }).map(function (x) { return String(l[x.i].id); }) };
}
/* La pestaña, la vista (a tarjetas · b lista · c cuarto grande; la de fábrica, C), la página y la luz con los colores
   abiertos (en A y B; k = su huella corta) de Casa en esa pantalla (propiedad KINDLE_CASA_UI, por huella corta). nav
   cambia lo guardado; no manda nada a la casa. «col3» abre los colores de la luz 3 (otra vez, los cierra); cambiar de
   pestaña, vista o página los cierra. */
var KM_CASA_UI_K_ = 'KINDLE_CASA_UI', KM_CASA_VISTAS_ = { c: 'a', a: 'b', b: 'c' };
function kmCasaUi_(huella, nav, salas, lista, firmasDisp) {
  var P = PropertiesService.getScriptProperties(), k = String(huella || '').slice(0, 16), m = {};
  try { m = JSON.parse(P.getProperty(KM_CASA_UI_K_) || '{}') || {}; } catch (e) { m = {}; }
  var u = (k && m[k]) || {}, firmas = salas.map(function (s) { return kmFirma_(s.nombre); });
  var sala = Math.max(0, firmas.indexOf(u.s)), vista = /^[abc]$/.test(String(u.v)) ? u.v : 'c', pagina = Math.max(0, Math.round(Number(u.g) || 0)), cambio = false;
  var fd = firmasDisp || [], abre = /^[0-9a-f]{6}$/.test(String(u.k || '')) ? String(u.k) : '';
  nav = String(nav || '');
  if (/^p\d$/.test(nav) && Number(nav.slice(1)) < salas.length) { sala = Number(nav.slice(1)); pagina = 0; abre = ''; cambio = true; }
  else if (nav === 'vista') { vista = KM_CASA_VISTAS_[vista]; pagina = 0; abre = ''; cambio = true; }
  else if (nav === 'pgant' || nav === 'pgsig') { pagina += nav === 'pgsig' ? 1 : -1; abre = ''; cambio = true; }
  else if (/^col\d{1,2}$/.test(nav) && fd[Number(nav.slice(3))]) { var f = fd[Number(nav.slice(3))]; abre = abre === f ? '' : f; cambio = true; }
  var n = lista.filter(function (x) { return x.tipo !== 'musica' && salas[sala] && x.sala === salas[sala].nombre; }).length;
  var paginas = Math.max(1, Math.ceil(n / ((typeof KM_CASA_POR_PAG_ !== 'undefined' ? KM_CASA_POR_PAG_[vista] : 0) || 2)));
  pagina = Math.min(Math.max(0, pagina), paginas - 1);
  /* Los colores abiertos: solo en A y B, de una luz con color de la pestaña que se ve. */
  var ia = abre ? fd.indexOf(abre) : -1, la = ia >= 0 ? lista.filter(function (x) { return x.i === ia; })[0] : null;
  var abierto = la && vista !== 'c' && la.controles.indexOf('c') >= 0 && salas[sala] && la.sala === salas[sala].nombre ? ia : -1;
  if (cambio && k) {
    delete m[k]; m[k] = { s: firmas[sala] || '', v: vista, g: pagina, k: abierto >= 0 ? abre : '' };
    var ks = Object.keys(m); while (ks.length > 8) delete m[ks.shift()];
    try { P.setProperty(KM_CASA_UI_K_, JSON.stringify(m)); } catch (e) {}
  }
  return { sala: sala, vista: vista, pagina: pagina, paginas: paginas, abierto: abierto };
}
/* Lo que suena: { conectado, suena, titulo, artista, donde, avance (0 a 1 o null), ultimo }. Si Spotify no está listo o
   no responde: motivo (una clave de KM_MUSICA_AVISOS_) y aviso (qué falta y dónde se arregla), para que la pantalla lo diga
   en vez de «no respondió» (arreglos del Kindle, 29-nov: Juan veía Música «sin funcionar» y la causa no salía). */
var KM_MUSICA_AVISOS_ = {
  sin_credenciales: 'En hub.spacioam.com/alma/conexiones.html pega el Client ID y el Client Secret de Spotify y toca «Conectar Spotify».',
  sin_conectar: 'En hub.spacioam.com/alma/conexiones.html toca «Conectar Spotify».',
  reconectar: 'En hub.spacioam.com/alma/conexiones.html toca «Volver a conectar».',
  permiso: 'Vuelve a conectar en hub.spacioam.com/alma/conexiones.html. Si sigue igual, la app de Spotify tiene que permitir tu cuenta (developer.spotify.com).',
  premium: 'Controlar la música desde aquí necesita Spotify Premium.',
  ocupado: 'Spotify pidió esperar un momento.',
  caido: 'Spotify no contestó esta vez.',
  cupo: 'El Hub llegó a su tope de internet por ahora; Música vuelve sola en un rato.'
};
var KM_PORTADA_RE_ = /^https:\/\/i\.scdn\.co\/image\/[a-f0-9]{16,64}$/;   // la portada solo de Spotify (como MUSICA_PORTADA_RE_ de kindlemusica.js)
function kmMusicaFalla_(motivo, conectado, ultimo) {
  var m = KM_MUSICA_AVISOS_[motivo] ? motivo : 'caido';
  return { conectado: !!conectado, error: true, motivo: m, aviso: KM_MUSICA_AVISOS_[m], ultimo: ultimo || '' };
}
function kmMusica_() {
  try {
    if (typeof spotifyEstado_ !== 'function') return kmMusicaFalla_('sin_conectar', false);
    var e = spotifyEstado_() || {};
    if (!e.conectado) return kmMusicaFalla_(e.credenciales ? 'sin_conectar' : 'sin_credenciales', false);
    var s = musicaSonando_(false) || {}, ult = '';
    try { ult = kpLimpio_(PropertiesService.getScriptProperties().getProperty('SPOTIFY_ULTIMO_NOMBRE') || '', 30); } catch (e2) {}
    if (s.error) return kmMusicaFalla_(String(s.error), true, ult);
    var av = Number(s.avance);
    if (s.hay && s.titulo) kmMusicaRecuerda_(kpLimpio_(s.titulo, 60), kpLimpio_(s.artista, 50));
    return { conectado: true, hay: !!s.hay, suena: !!s.suena, titulo: kpLimpio_(s.titulo, 60), artista: kpLimpio_(s.artista, 50), donde: kpLimpio_(s.dispositivo, 30),
      avance: isFinite(av) && s.avance != null ? Math.max(0, Math.min(1, av)) : null, ultimo: ult,
      portada: KM_PORTADA_RE_.test(String(s.portada || '')) ? String(s.portada) : '' };   // la de Spotify (i.scdn.co), para la pantalla Música del Tablero
  } catch (e) { console.error('kmMusica_: ' + e); return kmMusicaFalla_(/too many times|reserva|cupo/i.test(String(e)) ? 'cupo' : 'caido', true); }
}
/* Lo último que sonó (pantalla Música del Tablero): Spotify no lo da sin otro permiso (user-read-recently-played), así que
   el Hub recuerda las últimas 4 canciones distintas que vio sonar, 6 h en la caché (solo título y artista, nunca ids). */
function kmMusicaRecuerda_(titulo, artista) {
  try {
    var c = CacheService.getScriptCache(), l = JSON.parse(c.get('mus_recientes') || '[]');
    if (l[0] && l[0].titulo === titulo && l[0].artista === artista) return;
    l = [{ titulo: titulo, artista: artista }].concat(l.filter(function (x) { return x && !(x.titulo === titulo && x.artista === artista); })).slice(0, 4);
    c.put('mus_recientes', JSON.stringify(l), 21600);
  } catch (e) {}
}
function kmMusicaRecientes_() { try { var l = JSON.parse(CacheService.getScriptCache().get('mus_recientes') || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
/* La Lectura de la semana (kmLectura_) vive en lectura.js desde la Ronda 8 (Revista). */

/* ═══ Diagnóstico de una pantalla del menú (robot dsBot «kindle_vista_prueba», arreglos del Kindle, 29-nov) ═══
   Dibuja la vista con los datos de verdad, como si la pidiera el Kindle (horizontal, 1024 × 758), y devuelve SOLO
   { ok, error, bytes, ms, zonas (los ids), diagnostico }: nunca la imagen ni lo que dice. diagnostico son números, sí/no y
   las claves de lo que falta (sin títulos, nombres ni correos). Solo lee: no manda nada a la casa ni a Spotify. */
function kpVistaPrueba_(vista) {
  vista = String(vista || '');
  if (KP_VISTAS_.indexOf(vista) < 0) return { ok: false, error: 'Esa vista no existe. Las que hay: ' + KP_VISTAS_.join(', ') + '.' };
  var t0 = Date.now(), o = { ok: true, vista: vista };
  try {
    var lz = kpDibujar_(vista, 1024, 758, Date.now(), { horizontal: true }), b64 = kpBase64_(kpPng_(lz));
    o.bytes = Math.round(b64.length * 3 / 4); o.zonas = (lz.zonas || []).map(function (z) { return z[0]; });
  } catch (e) { o.ok = false; o.error = String((e && e.stack) || e).slice(0, 400); }
  o.ms = Date.now() - t0;
  try { o.diagnostico = kpVistaDiag_(vista); } catch (e) { o.diagnostico = { error: String(e).slice(0, 200) }; }
  return o;
}
function kpVistaDiag_(vista) {
  if (vista === 'musica') {
    var e = typeof spotifyEstado_ === 'function' ? spotifyEstado_() : {}, m = kmMusica_();
    var permisos = String(PropertiesService.getScriptProperties().getProperty('SPOTIFY_PERMISOS') || '');
    return { credenciales: !!e.credenciales, conectado: !!e.conectado, motivo: m.motivo || '', hay: !!m.hay, suena: !!m.suena,
      permiso_reproduccion: /user-read-playback-state/.test(permisos), permiso_playlists: /playlist-read-private/.test(permisos) };
  }
  if (vista === 'familia') {
    var p = PropertiesService.getScriptProperties(), b = kpCalRitmoBuscar_(), cuenta = '';
    try { cuenta = String(Session.getEffectiveUser().getEmail() || '').replace(/^(.{2})[^@]*/, '$1…'); } catch (x) {}
    var r = b.cal ? kpRitmo_(Date.now()) : null;
    return { calendario_puesto: !!String(p.getProperty(KP_PROP_RITMO_) || '').trim(), estado: b.estado, detalle: kpLimpio_(b.detalle || '', 160),
      cuenta_hub: cuenta, eventos_hoy: r ? (r.hoy || []).length : 0, eventos_manana: r ? (r.manana || []).length : 0 };
  }
  if (vista === 'casa') {
    var c = kmCasa_();
    return { dispositivos: c.lista.length, salas: c.salas.length, con_estado: c.lista.filter(function (x) { return x.on !== null; }).length,
      confirmados: c.lista.filter(function (x) { return x.conf; }).length, puente_listo: !!c.listo,
      sin_estado_real: !!CacheService.getScriptCache().get('casa_sin_estado') };
  }
  if (vista === 'spacio') { var s = kmSpacio_(); return { llegadas: s.llegadas, salidas: s.salidas, limpiezas: s.limpiezas, filas: (s.filas || []).length }; }
  if (vista === 'lectura') { var l = kmLectura_(); return { correo_kindle: !!l.kindle, temas: (l.temas || []).length, ultima: l.ultima ? l.ultima.estado : '', guardada: !!l.doc, version: l.doc ? l.doc.version : '', temas_guardados: l.doc ? l.doc.temas.length : 0, piezas: l.doc ? l.doc.piezas : 0 }; }
  if (vista === 'ciudades') return { clima_gc: !kpClima_(KP_ZONAS_.gc).error, clima_mad: !kpClima_(KP_ZONAS_.mad).error };
  if (vista === 'tablero') {   // Inicio C (Ronda 8): qué tiene cada bloque, solo números y claves
    var mi = kmMusica_(), si = kpSpacioHoy_(), ri = kpRitmo_(Date.now());
    return { clima: !kpClima_(kpZonaJuan_()).error, llegadas: si.llegadas, salidas: si.salidas, limpiezas: si.limpiezas, ritmo: ri.estado || '',
      eventos_hoy: (ri.hoy || []).length, musica: mi.error ? mi.motivo : mi.suena ? 'suena' : mi.hay ? 'en_pausa' : 'nada', casa: kpCasaInicio_() };
  }
  return {};
}
