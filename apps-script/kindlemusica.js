/* ═══ MÚSICA · EL KINDLE COMO CONTROL REMOTO DE SPOTIFY (Juan, 28-nov-2026) ═══════════════════════════════════════════
   El Kindle de Juan (Paperwhite 2, sin audio ni apps) no suena: manda lo que suena en su teléfono o sus bocinas con
   Spotify Connect, por la Web API oficial de Spotify y la cuenta Premium de Juan (la misma conexión de musica.js:
   SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET y SPOTIFY_REFRESH en las Propiedades del script, nunca en el repo).
   · Pantalla «Música» del Kindle (kdlMusica_, la llama kdlVer_ de kindle.js con el dispositivo ya revisado): qué suena
     (título, artista, portada y dónde), Anterior · Pausa/Play · Siguiente, dónde suena (tocar otro dispositivo le pasa la
     música) y las playlists de Juan (tocar una la empieza). E-ink: se arma al tocar o con «Actualizar», nunca sola.
   · Cada pantalla trae su BOLETO DE BOTONES (8 letras, 10 min, de un solo uso, atado a la huella de ese Kindle): los
     botones llevan ?m=control&i=número&t=boleto y el Hub busca el dispositivo o la playlist por su número en lo que esa
     pantalla mostró. Así un enlace viejo, repetido o armado por otra página no hace nada, y el Kindle nunca manda ni ve
     un id de Spotify.
   · Lista cerrada de controles (MUSICA_CONTROLES_): play, pause, next, previous, transfer, playlist y sugerida. Nada más
     (ni volumen, ni buscar libre, ni borrar): lo demás se rechaza antes de llamar a Spotify. «sugerida» solo pone una de
     MUSICA_SUGERIDAS_ por su número (la pantalla Música del Tablero, cuando nada suena).
   · Solo el administrador principal: la cuenta de Spotify es la suya. En el Kindle, además, el Kindle lo tuvo que aprobar
     él (d.por); en la app, su sesión verificada (llavesAdmin_).
   · Caché corta: lo que suena 8 s, los dispositivos 20 s, las playlists 5 min; después de un toque se lee fresco.
     Si el permiso de Spotify venció, spotifyApi_ (musica.js) pide otro con el refresh token; si Juan lo revocó, la pantalla
     dice «Volver a conectar» (hub.spacioam.com/alma/conexiones.html).
   · Acciones con sesión (Código.js): musica_estado, musica_control { control, dispositivo, playlist, sugerida } y musica_autorizar
     (el enlace para conectar Spotify; vuelve a conexiones.html, que guarda el permiso sola).
   Nada de huéspedes: solo la música de Juan. Check: .github/kindle-musica.js. */

var MUSICA_CONTROLES_ = ['play', 'pause', 'next', 'previous', 'transfer', 'playlist', 'sugerida'];
/* La música sugerida (Juan, 14-dic-2026: «En la pestaña de Música… debería verse la música que está sonando o música
   sugerida»): funk, soul y jazz instrumental al estilo de James Brown, como guía Alma. Lista cerrada: el Tablero la recibe
   en «tablero» (tableroAlmaMusica_) y manda solo el número; el Hub la busca en Spotify y la pone. */
var MUSICA_SUGERIDAS_ = [
  { titulo: 'Cissy Strut', artista: 'The Meters' }, { titulo: 'Pass the Peas', artista: "The J.B.'s" },
  { titulo: 'Green Onions', artista: "Booker T. & the M.G.'s" }, { titulo: 'Chameleon', artista: 'Herbie Hancock' },
  { titulo: 'Gimme Some More', artista: "The J.B.'s" }, { titulo: 'Look-Ka Py Py', artista: 'The Meters' },
  { titulo: 'Cantaloupe Island', artista: 'Herbie Hancock' }, { titulo: 'Hip Hug-Her', artista: "Booker T. & the M.G.'s" }];
var MUSICA_SONANDO_S_ = 8, MUSICA_DISP_S_ = 20, MUSICA_PL_S_ = 300, MUSICA_BOTONES_S_ = 600, MUSICA_TRAS_TOQUE_MS_ = 700, MUSICA_PL_MAX_ = 50;
var MUSICA_PORTADA_RE_ = /^https:\/\/i\.scdn\.co\/image\/[a-f0-9]{16,64}$/;
var MUSICA_PLAYLIST_RE_ = /^spotify:playlist:[A-Za-z0-9]{10,40}$/;
var MUSICA_ERRORES_ = {
  sin_conectar: 'Spotify no está conectado. Conéctalo en hub.spacioam.com/alma/conexiones.html (Spotify → Conectar Spotify).',
  reconectar: 'Spotify pide volver a conectar: en hub.spacioam.com/alma/conexiones.html toca «Volver a conectar».',
  premium: 'Spotify pide Premium para controlar la música.',
  ocupado: 'Spotify pide esperar un momento. Toca Actualizar en un rato.',
  caido: 'Spotify no contestó. Toca Actualizar en un momento.',
  permiso: 'Spotify no dejó hacerlo.'
};
var MUSICA_HECHO_ = { play: 'Sonando.', pause: 'En pausa.', next: 'Siguiente canción.', previous: 'Canción anterior.', transfer: 'Listo: ahora suena ahí.', playlist: 'Empezó la playlist.', sugerida: 'Sonando la sugerida.' };
var MUSICA_TIPOS_ = { smartphone: 'Teléfono', computer: 'Computadora', speaker: 'Bocina', castaudio: 'Bocina', tv: 'Tele', castvideo: 'Tele', tablet: 'Tableta', avr: 'Equipo de sonido', stb: 'Tele', gameconsole: 'Consola', automobile: 'Carro' };

/* ── Piezas ── */
function musicaTxt_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 80); }
function musicaLeer_(k) { try { return JSON.parse(CacheService.getScriptCache().get(k) || 'null'); } catch (e) { return null; } }
function musicaGuardar_(k, v, s) { try { CacheService.getScriptCache().put(k, JSON.stringify(v), s); } catch (e) {} }
function musicaOlvidar_() { var c = CacheService.getScriptCache(); ['mus_sonando', 'mus_disp'].forEach(function (k) { try { c.remove(k); } catch (e) {} }); }
/* Lo que dijo Spotify → una de las claves de MUSICA_ERRORES_ (o '' si salió bien). */
function musicaFalla_(r) {
  if (!r || r.code < 300) return '';
  var m = String((r.j && r.j.error && (r.j.error.message || r.j.error)) || '');
  if (r.code === 401) return 'reconectar';
  if (r.code === 403) return /premium/i.test(m) ? 'premium' : 'permiso';
  if (r.code === 429) return 'ocupado';
  if (r.code >= 500) return 'caido';
  return 'permiso';
}
/* La portada más chica que se ve bien en el Kindle (unos 300 px), solo de i.scdn.co. */
function musicaPortada_(imgs) {
  var l = (Array.isArray(imgs) ? imgs : []).filter(function (x) { return x && MUSICA_PORTADA_RE_.test(String(x.url || '')); });
  if (!l.length) return '';
  l.sort(function (a, b) { return (Number(a.width) || 640) - (Number(b.width) || 640); });
  var bien = l.filter(function (x) { return (Number(x.width) || 640) >= 200; })[0] || l[l.length - 1];
  return String(bien.url);
}

/* ── Lo que suena, dónde y las playlists (con su caché corta) ── */
function musicaSonando_(fresco) {
  var g = !fresco && musicaLeer_('mus_sonando'); if (g) return g;
  var r = spotifyApi_('get', '/me/player?additional_types=episode'), f = r.code === 204 ? '' : musicaFalla_(r);
  if (f) return { error: f };
  var j = r.code === 200 ? (r.j || {}) : {}, it = j.item || null, dv = j.device || null;
  var artista = it ? (it.artists ? it.artists.map(function (x) { return x && x.name; }).filter(Boolean).join(', ') : it.show ? it.show.name : '') : '';
  var o = { hay: !!it, suena: !!(it && j.is_playing), titulo: it ? musicaTxt_(it.name, 90) : '', artista: musicaTxt_(artista, 90),
    portada: it ? musicaPortada_((it.album && it.album.images) || it.images) : '',
    dispositivo: dv && dv.id ? musicaTxt_(dv.name, 40) : '', dispositivo_id: dv && dv.id && !dv.is_restricted ? String(dv.id).slice(0, 80) : '',
    avance: it && Number(it.duration_ms) > 0 ? Math.max(0, Math.min(1, (Number(j.progress_ms) || 0) / Number(it.duration_ms))) : null };   // la pantalla Música de KOReader
  musicaGuardar_('mus_sonando', o, MUSICA_SONANDO_S_);
  return o;
}
function musicaDispositivos_(fresco) {
  var g = !fresco && musicaLeer_('mus_disp'); if (g) return g;
  var r = spotifyApi_('get', '/me/player/devices'), f = musicaFalla_(r);
  if (f) return { error: f, lista: [] };
  var l = ((r.j && r.j.devices) || []).filter(function (x) { return x && x.id && !x.is_restricted; }).slice(0, 12).map(function (x) {
    return { id: String(x.id).slice(0, 80), nombre: musicaTxt_(x.name, 40) || 'Sin nombre', tipo: MUSICA_TIPOS_[String(x.type || '').toLowerCase()] || 'Dispositivo', activo: !!x.is_active };
  });
  var o = { lista: l }; musicaGuardar_('mus_disp', o, MUSICA_DISP_S_);
  return o;
}
function musicaPlaylists_(fresco) {
  var g = !fresco && musicaLeer_('mus_pl'); if (g) return g;
  var r = spotifyApi_('get', '/me/playlists?limit=' + MUSICA_PL_MAX_), f = musicaFalla_(r);
  if (f) return { error: f, lista: [], total: 0 };
  var l = ((r.j && r.j.items) || []).filter(function (x) { return x && MUSICA_PLAYLIST_RE_.test(String(x.uri || '')); }).map(function (x) {
    var n = x.items && x.items.total != null ? x.items.total : x.tracks && x.tracks.total != null ? x.tracks.total : null;   // feb-2026: «tracks» pasó a «items»
    return { uri: String(x.uri), nombre: musicaTxt_(x.name, 60) || 'Sin nombre', canciones: typeof n === 'number' && isFinite(n) ? n : null };
  });
  var o = { lista: l, total: Math.max(l.length, Number(r.j && r.j.total) || 0) };
  musicaGuardar_('mus_pl', o, MUSICA_PL_S_);
  return o;
}
/* Todo lo de la pantalla en una llamada. trasToque: Spotify tarda un momento en reflejar la orden. */
function musicaEstado_(fresco, trasToque) {
  if (!spotifyEstado_().conectado) return { ok: true, conectado: false, error: MUSICA_ERRORES_.sin_conectar, sonando: { hay: false }, dispositivos: [], playlists: [] };
  if (trasToque) Utilities.sleep(MUSICA_TRAS_TOQUE_MS_);
  var son = musicaSonando_(!!fresco), disp = musicaDispositivos_(!!fresco || !!trasToque), pl = musicaPlaylists_(false);
  var f = son.error || disp.error || '', lista = disp.lista || [];
  if (!son.error && son.dispositivo_id) lista.forEach(function (x) { x.activo = x.id === son.dispositivo_id; });
  var permisos = String(PropertiesService.getScriptProperties().getProperty('SPOTIFY_PERMISOS') || '');
  return { ok: true, conectado: true, error: f ? MUSICA_ERRORES_[f] : '', sonando: son.error ? { hay: false } : son, dispositivos: lista,
    playlists: pl.lista || [], playlists_total: pl.total || 0, playlists_error: pl.error ? MUSICA_ERRORES_[pl.error] : '',
    aviso: /playlist-read-private/.test(permisos) ? '' : 'Para ver también tus playlists privadas, vuelve a conectar Spotify en hub.spacioam.com/alma/conexiones.html.' };
}

/* ── Los controles (lista cerrada) ── */
function musicaControl_(inp) {
  inp = inp || {};
  var ctl = String(inp.control || '');
  if (MUSICA_CONTROLES_.indexOf(ctl) < 0) return { ok: false, error: 'Ese control no existe. Solo: ' + MUSICA_CONTROLES_.join(', ') + '.' };
  if (!spotifyEstado_().conectado) return { ok: false, error: MUSICA_ERRORES_.sin_conectar };
  var r, el = null, uri = '';
  if (ctl === 'transfer') {
    var id = String(inp.dispositivo || ''), d = musicaDispositivos_(true);
    if (d.error) return { ok: false, error: MUSICA_ERRORES_[d.error] };
    el = (d.lista || []).filter(function (x) { return x.id === id; })[0];
    if (!el) return { ok: false, error: 'Ese dispositivo ya no aparece en Spotify. Toca Actualizar.' };
    r = spotifyApi_('put', '/me/player', { device_ids: [el.id] });
    el = { id: el.id, name: el.nombre };
  } else {
    if (ctl === 'playlist') {
      uri = String(inp.playlist || '');
      var pl = musicaPlaylists_(false);
      if (!MUSICA_PLAYLIST_RE_.test(uri) || !(pl.lista || []).some(function (x) { return x.uri === uri; })) return { ok: false, error: 'Esa playlist no está en tu lista. Toca Actualizar.' };
    }
    var cuerpo = { context_uri: uri };
    if (ctl === 'sugerida') {
      var n = String(inp.sugerida == null ? '' : inp.sugerida), su = /^\d{1,2}$/.test(n) ? MUSICA_SUGERIDAS_[Number(n)] : null;
      if (!su) return { ok: false, error: 'Esa sugerida ya no está. Toca Otra.' };
      var bu = spotifyApi_('get', '/search?type=track&limit=1&market=from_token&q=' + encodeURIComponent('track:' + su.titulo + ' artist:' + su.artista));
      var tr = (((bu && bu.j) || {}).tracks || {}).items || [], tu = tr[0] && String(tr[0].uri || '');
      if (!/^spotify:track:[A-Za-z0-9]{10,40}$/.test(tu || '')) return { ok: false, error: musicaFalla_(bu) ? MUSICA_ERRORES_[musicaFalla_(bu)] : 'No la encontré en Spotify. Toca Otra.' };
      cuerpo = { uris: [tu] };
    }
    var son = musicaSonando_(true);
    if (son.error) return { ok: false, error: MUSICA_ERRORES_[son.error] };
    if (son.dispositivo_id) el = { id: son.dispositivo_id, name: son.dispositivo, is_active: true };
    else {
      if (ctl === 'pause') return { ok: true, hecho: 'Ya estaba en pausa.' };
      el = musicaDispositivo_('').el;   // musica.js: el último donde sonó, el teléfono o la compu
      if (!el) return { ok: false, error: MUSICA_SIN_DISPOSITIVO_ };
      musicaActivar_(el, false);
    }
    var q = '?device_id=' + encodeURIComponent(el.id);
    r = ctl === 'play' ? musicaOrden_(el, 'put', '/me/player/play' + q)
      : ctl === 'pause' ? musicaOrden_(el, 'put', '/me/player/pause' + q)
      : ctl === 'next' ? musicaOrden_(el, 'post', '/me/player/next' + q)
      : ctl === 'previous' ? musicaOrden_(el, 'post', '/me/player/previous' + q)
      : musicaOrden_(el, 'put', '/me/player/play' + q, cuerpo);   // playlist (context_uri) o sugerida (uris)
  }
  musicaOlvidar_();
  if (r && r.code < 300) {
    // Lo que Juan pausó no lo retoma «La música vuelve» (musica.js); lo que siguió o puso, sí.
    var p = { SPOTIFY_PAUSA_ALMA: ctl === 'pause' ? String(Date.now()) : '0' };
    if (ctl === 'transfer') { p.SPOTIFY_ULTIMO = el.id; p.SPOTIFY_ULTIMO_NOMBRE = String(el.name || '').slice(0, 60); }
    PropertiesService.getScriptProperties().setProperties(p);
    return { ok: true, hecho: MUSICA_HECHO_[ctl] };
  }
  return { ok: false, error: MUSICA_ERRORES_[musicaFalla_(r) || 'permiso'] };
}

/* ── Acciones con sesión: solo el administrador principal (Código.js) ── */
var MUSICA_SOLO_PRINCIPAL_ = 'La música está conectada a la cuenta de Spotify del administrador principal; solo él la usa.';
/* La sugerida del día para Alma guía: la misma regla que musSugerida de js/alma-tablero.js.
   Decisión 121 (docs/decisiones/121-alma-guia.md) */
function musicaSugeridaDia_() {
  var n = MUSICA_SUGERIDAS_.length, i = ((Math.floor(Date.now() / 864e5) % n) + n) % n, x = MUSICA_SUGERIDAS_[i];
  return { n: i, titulo: musicaTxt_(x.titulo, 60), artista: musicaTxt_(x.artista, 50) };
}
function musicaEstadoApi_(ses, b) {
  if (!llavesAdmin_(ses)) return { ok: false, error: MUSICA_SOLO_PRINCIPAL_ };
  var r = musicaEstado_(!!(b && b.fresco), false);
  if (r && r.ok) r.sugerida = musicaSugeridaDia_();
  return r;
}
function musicaControlApi_(ses, b) {
  if (!llavesAdmin_(ses)) return { ok: false, error: MUSICA_SOLO_PRINCIPAL_ };
  b = b || {};
  return musicaControl_({ control: b.control, dispositivo: b.dispositivo, playlist: b.playlist, sugerida: b.sugerida });
}
function musicaAutorizarApi_(ses) { return llavesAdmin_(ses) ? spotifyAutorizar_() : { ok: false, error: MUSICA_SOLO_PRINCIPAL_ }; }

/* ── La pantalla Música del Kindle ── */
/* El Kindle lo aprobó el administrador principal de hoy (si cambia el principal, la música deja de responder ahí). */
function kdlMusicaDeJuan_(adm, d) {
  if (!adm || !adm.principal || !d || !d.por) return false;
  var por = String(d.por).trim().toLowerCase();
  return [adm.email].concat(adm.alternos || []).some(function (x) { return String(x || '').trim().toLowerCase() === por; });
}
/* El boleto de botones: lo que esta pantalla mostró, por número, para ese Kindle y una sola vez. */
function kdlMusicaBoleto_(d, e) {
  var t = Utilities.getUuid().replace(/-/g, '').slice(0, 8).toLowerCase();
  musicaGuardar_('kdl_mt_' + t, { h: d.huella, d: (e.dispositivos || []).map(function (x) { return x.id; }), p: (e.playlists || []).map(function (x) { return x.uri; }) }, MUSICA_BOTONES_S_);
  return t;
}
function kdlMusicaToque_(c, d) {
  var m = String(c.m || ''), t = String(c.t || ''), i = /^\d{1,3}$/.test(String(c.i || '')) ? Number(c.i) : -1;
  if (MUSICA_CONTROLES_.indexOf(m) < 0) return { ok: false, error: 'Ese botón no existe.' };
  if (!/^[a-f0-9]{8}$/.test(t)) return { ok: false, error: 'Ese botón ya no vale. Toca otra vez.' };
  var cache = CacheService.getScriptCache(), k = 'kdl_mt_' + t, b = musicaLeer_(k);
  try { cache.remove(k); } catch (x) {}
  if (!b || b.h !== d.huella) return { ok: false, error: 'Ese botón ya venció. Toca otra vez.' };
  var inp = { control: m };
  if (m === 'transfer') { inp.dispositivo = (b.d || [])[i]; if (!inp.dispositivo) return { ok: false, error: 'Ese dispositivo ya no está. Toca Actualizar.' }; }
  if (m === 'playlist') { inp.playlist = (b.p || [])[i]; if (!inp.playlist) return { ok: false, error: 'Esa playlist ya no está. Toca Actualizar.' }; }
  return musicaControl_(inp);
}
/* Lo que suena: la portada a la izquierda (el e-ink la pinta en grises), título, artista y dónde. */
function kdlMusicaAhora_(son, m) {
  var alto = m.fila * 3 - 2, lado = alto - 16;
  var img = son.portada ? '<td style="width:' + (lado + 8) + 'px;vertical-align:middle"><img src="' + kdlEsc_(son.portada) + '" width="' + lado + '" height="' + lado + '" alt="" style="display:block;border:1px solid #000" /></td>' : '';
  var donde = !son.hay ? 'Toca Play o una playlist para empezar' : (son.suena ? 'Sonando' : 'En pausa') + (son.dispositivo ? ' en ' + son.dispositivo : '');
  return '<div id="k-ahora" style="height:' + alto + 'px;border-bottom:2px solid #000;overflow:hidden"><table style="width:100%;height:100%;border-collapse:collapse;table-layout:fixed"><tr>' + img
    + '<td style="vertical-align:middle;padding:0 0 0 ' + Math.round(m.f * 0.5) + 'px;overflow:hidden">'
    + '<div id="k-titulo-cancion" style="font-size:' + Math.round(m.f * 1.25) + 'px;line-height:1.15;max-height:' + Math.round(m.f * 1.25 * 1.15 * 2) + 'px;overflow:hidden">' + kdlEsc_(son.hay ? son.titulo : 'Nada suena ahora') + '</div>'
    + (son.artista ? '<div class="s" style="font-size:' + Math.round(m.f * 0.95) + 'px;color:#333">' + kdlEsc_(son.artista) + '</div>' : '')
    + '<div class="s">' + kdlEsc_(donde) + '</div></td></tr></table></div>';
}
/* Anterior · Pausa o Play · Siguiente: tres botones de más de 60 px. */
function kdlMusicaBotones_(son, t, m) {
  var alto = Math.round(m.fila * 1.5) - 12, boton = function (ctl, txt, fuerte) {
    return '<td style="width:33%"><a id="k-m-' + ctl + '" href="' + kdlEsc_(kdlUrl_({ ver: 'musica', m: ctl, t: t })) + '" style="display:block;height:' + alto + 'px;line-height:' + (alto - 6) + 'px;border:3px solid #000;text-align:center;white-space:nowrap;overflow:hidden;font-size:' + Math.round(m.f * 1.05) + 'px' + (fuerte ? ';background:#000;color:#fff' : '') + '">' + txt + '</a></td>';
  };
  return '<div id="k-controles" style="height:' + Math.round(m.fila * 1.5) + 'px;overflow:hidden"><table style="width:100%;border-collapse:separate;border-spacing:' + Math.round(m.f * 0.3) + 'px 6px;table-layout:fixed"><tr>'
    + boton('previous', '&#8249;&#8249; Anterior') + (son.suena ? boton('pause', 'Pausa', true) : boton('play', 'Play', true)) + boton('next', 'Siguiente &#8250;&#8250;') + '</tr></table></div>';
}
function kdlMusica_(c, d) {
  if (!kdlMusicaDeJuan_(kdlPrincipal_(), d)) return kdlDoc_(c, { titulo: 'Música', filas: [{ tipo: 'aviso', a: 'La música es la cuenta de Spotify del administrador principal: este Kindle no la controla.' }], pie: { volver: true } });
  var m = kdlMedidas_(c), hecho = c.m ? kdlMusicaToque_(c, d) : null, e;
  try { e = musicaEstado_(!!c.m || c.fresco === '1', !!(hecho && hecho.ok)); }
  catch (x) { console.error('kdlMusica_: ' + (x.stack || x)); e = { conectado: true, error: MUSICA_ERRORES_.caido, sonando: { hay: false }, dispositivos: [], playlists: [] }; }
  var hora = horaPantalla_(Date.now(), kdlZona_()), f = [];
  if (hecho && !hecho.ok) f.push({ tipo: 'aviso', a: hecho.error });
  if (!e.conectado) return kdlDoc_(c, { titulo: 'Música', filas: f.concat([{ tipo: 'aviso', a: e.error }]), pie: { volver: true, ver: 'musica' } });
  if (e.error) f.push({ tipo: 'aviso', a: e.error });
  var t = kdlMusicaBoleto_(d, e), son = e.sonando || { hay: false };
  f.push({ tipo: 'html', alto: 3, html: kdlMusicaAhora_(son, m) }, { tipo: 'html', alto: 1.5, html: kdlMusicaBotones_(son, t, m) });
  f.push({ tipo: 'sec', a: 'Dónde suena' });
  if (!e.dispositivos.length) f.push({ tipo: 'vacio', a: 'Ningún Spotify despierto: ábrelo en el teléfono.' });
  e.dispositivos.forEach(function (x, i) {
    f.push({ tipo: 'fila', a: x.nombre, s: x.tipo, b: x.activo ? 'Sonando aquí' : 'Pasar aquí', url: x.activo ? '' : kdlUrl_({ ver: 'musica', m: 'transfer', i: i, t: t }) });
  });
  f.push({ tipo: 'sec', a: 'Tus playlists · ' + (e.playlists_total || e.playlists.length) });
  if (e.aviso) f.push({ tipo: 'vacio', a: 'Solo las públicas: vuelve a conectar Spotify.' });
  if (e.playlists_error) f.push({ tipo: 'vacio', a: e.playlists_error });
  else if (!e.playlists.length) f.push({ tipo: 'vacio', a: 'Todavía no tienes playlists.' });
  e.playlists.forEach(function (x, i) {
    f.push({ tipo: 'fila', a: x.nombre, s: x.canciones == null ? '' : kdlPlural_(x.canciones, 'canción', 'canciones'), url: kdlUrl_({ ver: 'musica', m: 'playlist', i: i, t: t }) });
  });
  if (e.playlists_total > e.playlists.length) f.push({ tipo: 'vacio', a: 'Y ' + (e.playlists_total - e.playlists.length) + ' más en Spotify.' });
  return kdlDoc_(c, { titulo: 'Música', hora: (hecho && hecho.ok ? hecho.hecho + ' · ' : '') + 'Actualizado ' + hora, filas: f, pie: { volver: true, ver: 'musica' } });
}
