/* ═══ KINDLE · MIS LIBROS DESDE DRIVE (Juan, 2-dic-2026, #1170 T7) ════════════════════════════════════════════════════
   Juan: «Libros de su elección». Por cada Kindle de familia el Hub (su cuenta, dueña) crea UNA carpeta de Drive «Mis
   libros · <nombre>» compartida con edición al correo de Google de quien lo usa (el mismo de Mi tablero; si todavía no lo
   dio, el paso «Tus libros» de la Configuración en el celular se lo pide, con la misma validación, y queda en las
   propiedades del script). Ella sube sus libros (EPUB, PDF o MOBI sin DRM) desde el celular y llegan solos al Kindle.
   · Lo guardado: KINDLE_MIS_LIBROS_<id de la pantalla> = { carpeta, correo, creado, cambiado }.
   · La lista (kmlLista_): SOLO esa carpeta (su id guardado; nunca otra, nunca sus subcarpetas, nunca una búsqueda), solo
     los tipos de KML_TIPOS_ (por extensión Y por MIME), de 1 byte a KML_MAX_BYTES_, hasta KML_LISTA_MAX_ libros, con el
     nombre limpio (sin rutas ni caracteres que el Kindle no acepta). Caché de KML_LISTA_S_ por Kindle.
   · El Kindle (Worker GET /libros/mios y GET /libros/mio/<id>, la llave solo en X-Kindle-Llave) pide la lista y baja cada
     libro por partes de KML_PARTE_ (X-Libro-Desde). El Hub solo sirve un id que ESTÁ en la carpeta de ESA llave (si no
     está en la lista guardada, la vuelve a leer una vez) y lo baja él de Drive con su permiso (nunca una dirección que
     mande el Kindle: docs/decisiones/002). La primera parte se revisa (un EPUB es un zip, un PDF dice %PDF, un MOBI dice
     BOOKMOBI). Tope de KML_BYTES_DIA_ por Kindle por día.
   · Lo que ella borra de la carpeta no se borra del Kindle (el Kindle nunca borra un libro: tablero_mislibros.lua).
   UNA sola función da la lista de un perfil: kmlLista_. Nombres con kml. Check: .github/kindle-pantalla.js, sección 15. */

var KML_PROP_ = 'KINDLE_MIS_LIBROS_', KML_CARPETA_ = 'Mis libros';
/* Los tipos que el Kindle abre: la extensión manda y el MIME tiene que ser uno de los suyos (Drive a veces no reconoce un
   EPUB o un MOBI y dice octet-stream: pasa, y la primera parte se revisa por dentro). */
var KML_TIPOS_ = {
  epub: ['application/epub+zip', 'application/zip', 'application/octet-stream', 'binary/octet-stream'],
  pdf: ['application/pdf'],
  mobi: ['application/x-mobipocket-ebook', 'application/vnd.amazon.mobi8-ebook', 'application/octet-stream', 'binary/octet-stream']
};
var KML_MAX_BYTES_ = 60 * 1024 * 1024, KML_PARTE_ = 2 * 1024 * 1024, KML_LISTA_MAX_ = 200, KML_ARCHIVOS_MAX_ = 400, KML_NOMBRE_MAX_ = 80;
var KML_LISTA_S_ = 120, KML_BYTES_DIA_ = 1024 * 1024 * 1024, KML_CARPETAS_DIA_ = 5, KML_CREAR_SES_ = 4;
var KML_ID_RX_ = /^[A-Za-z0-9_-]{20,80}$/;

/* ── 1. Lo guardado ── */
/* El id de Mis libros de un perfil (el de su pantalla), solo si el perfil los tiene (familia). */
function kmlPid_(pf) {
  var x = String((pf && pf.tablero) || '');
  return pf && typeof pf.permite === 'function' && pf.permite('mis_libros') && KMT_ID_RX_.test(x) ? x : '';
}
function kmlCfg_(pid) {
  if (!pid) return null;
  var o = null; try { o = JSON.parse(kmtProps_().getProperty(KML_PROP_ + pid) || 'null'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object') return null;
  return { carpeta: KML_ID_RX_.test(String(o.carpeta || '')) ? String(o.carpeta) : '', correo: kmtCorreo_(o.correo), creado: Number(o.creado) || 0, cambiado: Number(o.cambiado) || 0 };
}
/* El correo que ya dio (el de Mis libros o, si no, el de Mi tablero), o ''. */
function kmlCorreoConocido_(pid) {
  var c = kmlCfg_(pid);
  if (c && c.correo) return c.correo;
  var t = typeof kmtCfg_ === 'function' ? kmtCfg_(pid) : null;
  return t && t.correo ? t.correo : '';
}
function kmlCarpetaUrl_(id) { return id ? 'https://drive.google.com/drive/folders/' + id : ''; }

/* ── 2. La lista: lo único que lee la carpeta ── */
/* El nombre limpio de un libro («Cien años.epub»): sin carpetas, sin caracteres que el Kindle no acepta, sin punto al
   inicio, hasta KML_NOMBRE_MAX_ letras más su extensión (en minúsculas). '' si no es de un tipo permitido. */
function kmlNombre_(n) {
  var s = String(n == null ? '' : n);
  if (s.normalize) s = s.normalize('NFC');
  var m = /^([\s\S]*)\.([A-Za-z0-9]{2,5})$/.exec(s.trim());
  if (!m) return '';
  var ext = m[2].toLowerCase();
  if (!KML_TIPOS_[ext]) return '';
  var base = m[1].replace(/[\u0000-\u001f\u007f\/\\:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').replace(/^[\s.]+|[\s.]+$/g, '').slice(0, KML_NOMBRE_MAX_).replace(/[\s.]+$/, '');
  return (base || 'Libro') + '.' + ext;
}
function kmlTipoOk_(nombre, mime) {
  var ext = (/\.([a-z0-9]+)$/.exec(nombre) || [])[1];
  return !!ext && !!KML_TIPOS_[ext] && KML_TIPOS_[ext].indexOf(String(mime || '').toLowerCase()) >= 0;
}
/* Los libros de la carpeta de ese perfil → { ok, libros: [{ id, n, b, t }] } (n = nombre limpio y único, b = bytes, t =
   cuándo se subió), en el orden en que se subieron. Solo la carpeta guardada, solo lo de arriba (getFiles no entra a las
   subcarpetas), solo los tipos permitidos y de hasta KML_MAX_BYTES_. fresca = sin la caché. */
function kmlLista_(pid, cfg, fresca) {
  if (!pid || !cfg || !cfg.carpeta) return { ok: true, libros: [] };
  var c = CacheService.getScriptCache(), k = 'kml_l_' + pid;
  if (!fresca) { var y = null; try { y = JSON.parse(c.get(k) || 'null'); } catch (e) { y = null; } if (y && Array.isArray(y.libros)) return { ok: true, libros: y.libros }; }
  var l = [];
  try {
    var it = DriveApp.getFolderById(cfg.carpeta).getFiles(), n = 0;
    while (it.hasNext() && n < KML_ARCHIVOS_MAX_) {
      var f = it.next(); n++;
      var id = String(f.getId() || ''), nombre = kmlNombre_(f.getName()), b = Number(f.getSize()) || 0, t = 0;
      if (!KML_ID_RX_.test(id) || !nombre || !kmlTipoOk_(nombre, f.getMimeType()) || !(b > 0 && b <= KML_MAX_BYTES_)) continue;
      try { t = f.getDateCreated().getTime(); } catch (e) { t = 0; }
      l.push({ id: id, n: nombre, b: b, t: t });
    }
  } catch (e) { console.error('kmlLista_: ' + e); return { ok: false, estado: 502, error: 'No pude leer tu carpeta de libros ahora: prueba en un rato.' }; }
  l.sort(function (a, b) { return a.t - b.t || (a.n < b.n ? -1 : 1); });
  l = l.slice(0, KML_LISTA_MAX_);
  var usados = {};
  l.forEach(function (x) {   // dos libros con el mismo nombre: «Nombre (2).epub»
    var m = /^(.*)(\.[a-z0-9]+)$/.exec(x.n), nom = x.n, i = 2;
    while (usados[nom.toLowerCase()]) nom = m[1] + ' (' + (i++) + ')' + m[2];
    usados[nom.toLowerCase()] = 1; x.n = nom;
  });
  try { c.put(k, JSON.stringify({ libros: l }), KML_LISTA_S_); } catch (e) { console.error('kmlLista_ caché: ' + e); }
  return { ok: true, libros: l };
}

/* ── 3. El Kindle (Worker GET /libros/mios y GET /libros/mio/<id>) ── */
/* op «libros_mios» → { ok, carpeta, libros: [{ id, n, b }] }. Un perfil sin Mis libros (el principal) o sin carpeta todavía:
   la lista vacía. */
function kmlParaKindle_(d) {
  var pf = kpfPerfil_(d), pid = kmlPid_(pf), cfg = pid ? kmlCfg_(pid) : null;
  if (!cfg || !cfg.carpeta) return { ok: true, carpeta: false, libros: [] };
  var r = kmlLista_(pid, cfg);
  if (!r.ok) { r.error = kiT_(pf, r.error); return r; }   // el aviso en el idioma de ESTE Kindle
  return { ok: true, carpeta: true, libros: r.libros.map(function (x) { return { id: x.id, n: x.n, b: x.b }; }) };
}
/* La primera parte de un libro tiene que ser de su tipo: un EPUB es un zip (PK\3\4), un PDF dice %PDF (en el primer KB) y
   un MOBI dice BOOKMOBI en el byte 60. bytes: los de Apps Script (con signo). */
function kmlFormatoOk_(nombre, bytes) {
  var ext = (/\.([a-z0-9]+)$/.exec(nombre) || [])[1], u = function (i) { return bytes[i] & 255; }, txt = function (i, n) { var s = ''; for (var k = 0; k < n && i + k < bytes.length; k++) s += String.fromCharCode(u(i + k)); return s; };
  if (!bytes || !bytes.length) return false;
  if (ext === 'epub') return txt(0, 4) === 'PK\u0003\u0004';
  if (ext === 'pdf') return txt(0, Math.min(1024, bytes.length)).indexOf('%PDF') >= 0;
  if (ext === 'mobi') return txt(60, 8) === 'BOOKMOBI';
  return false;
}
/* Decisión 002 (docs/decisiones/002-worker-kindle-sin-proxy.md)
   op «libro_parte» { libro, desde } → { ok, desde, total, parte (base64, hasta KML_PARTE_) } o { ok: false, estado, error }.
   Solo un libro que está en la carpeta de ESA llave. */
function kmlParte_(d, id, desde) {
  var pf = kpfPerfil_(d), pid = kmlPid_(pf), cfg = pid ? kmlCfg_(pid) : null;   // los errores en el idioma de ESTE Kindle (kiT_)
  if (!cfg || !cfg.carpeta) return { ok: false, estado: 404, error: kiT_(pf, 'Este Kindle no tiene carpeta de libros.') };
  if (!KML_ID_RX_.test(id)) return { ok: false, estado: 404, error: kiT_(pf, 'Ese libro no existe.') };
  if (!/^\d{1,9}$/.test(desde)) return { ok: false, estado: 400, error: kiT_(pf, 'Falta desde dónde (X-Libro-Desde).') };
  var buscar = function (l) { return l.filter(function (x) { return x.id === id; })[0] || null; };
  var r = kmlLista_(pid, cfg), x = r.ok ? buscar(r.libros) : null;
  if (!x) { r = kmlLista_(pid, cfg, true); x = r.ok ? buscar(r.libros) : null; }   // quizá lo subió hace un momento
  if (!r.ok) { r.error = kiT_(pf, r.error); return r; }
  if (!x) return { ok: false, estado: 404, error: kiT_(pf, 'Ese libro ya no está en tu carpeta.') };
  var a = Number(desde);
  if (a >= x.b) return { ok: false, estado: 416, error: kiT_(pf, 'Ese libro ya está completo.') };
  var z = Math.min(x.b, a + KML_PARTE_) - 1, n = z - a + 1;
  var c = CacheService.getScriptCache(), kd = 'kml_d_' + pid + '_' + kmtHoy_(), usados = Number(c.get(kd) || 0);
  if (usados + n > KML_BYTES_DIA_) return { ok: false, estado: 429, error: kiT_(pf, 'Hoy ya bajaste muchos libros: sigo mañana.') };
  var resp = null;
  try {
    resp = uf_('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media',
      { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), Range: 'bytes=' + a + '-' + z } }, 'Kindle · Mis libros');
  } catch (e) { console.error('kmlParte_: ' + e); resp = null; }
  var cod = resp ? resp.getResponseCode() : 0;
  if (cod !== 206 && cod !== 200) return { ok: false, estado: 502, error: kiT_(pf, 'Google no me dio el libro ahora: prueba en un rato.') };
  var bytes = resp.getContent() || [];
  if (cod === 200 && bytes.length === x.b && (a > 0 || n < x.b)) bytes = bytes.slice(a, z + 1);   // Google mandó el libro entero
  if (bytes.length !== n) return { ok: false, estado: 502, error: kiT_(pf, 'Llegó un pedazo raro del libro: prueba otra vez.') };
  if (a === 0 && !kmlFormatoOk_(x.n, bytes)) return { ok: false, estado: 415, error: kiT_(pf, 'Ese archivo no es un {t} que el Kindle pueda abrir.', { t: x.n.split('.').pop().toUpperCase() }) };
  c.put(kd, String(usados + n), 90000);
  return { ok: true, desde: a, total: x.b, parte: Utilities.base64Encode(bytes) };
}

/* ── 4. La página del celular (paso «Tus libros» de la Configuración en el celular, con la sesión de 2 h) ── */
/* accion «libros» → { ok, libros: { estado: listo | sin_carpeta, correo (con máscara), carpeta (enlace), lista: [{ nombre,
   tam }], max_mb, tipos, aviso? } }. Nunca un id de libro ni el correo entero. */
function kmlVer_(pf) {
  var pid = kmlPid_(pf); if (!pid) return { ok: false, error: 'Tus libros son para un Kindle de familia.' };
  var cfg = kmlCfg_(pid), conocido = kmlCorreoConocido_(pid);
  var o = { estado: cfg && cfg.carpeta ? 'listo' : 'sin_carpeta', correo: kmtMascara_(cfg && cfg.correo ? cfg.correo : conocido), carpeta: '', lista: [], max_mb: Math.round(KML_MAX_BYTES_ / 1048576), tipos: ['EPUB', 'PDF', 'MOBI'] };
  if (o.estado === 'listo') {
    o.carpeta = kmlCarpetaUrl_(cfg.carpeta);
    var r = kmlLista_(pid, cfg);
    if (r.ok) o.lista = r.libros.map(function (x) { return { nombre: x.n, tam: x.b }; });
    else o.aviso = r.error;
  }
  return { ok: true, libros: o };
}
/* accion «libros_crear» { correo? }: crea (o comparte otra vez) la carpeta «Mis libros» de ESE Kindle con su correo (el que
   escribe o, si no escribe, el que ya dio). Cambiar de correo comparte con el nuevo y deja de compartir con el anterior. */
function kmlCrear_(pf, h, b) {
  var pid = kmlPid_(pf); if (!pid) return { ok: false, error: 'Tus libros son para un Kindle de familia.' };
  var escrito = String((b && b.correo) || '').trim(), correo = escrito ? kmtCorreo_(escrito) : kmlCorreoConocido_(pid);
  if (!correo) return { ok: false, error: 'Escribe tu correo de Google (el de tu cuenta de Gmail o de Google).' };
  var c = CacheService.getScriptCache(), ks = 'kml_cr_' + h, n = Number(c.get(ks) || 0);
  if (n >= KML_CREAR_SES_) return { ok: false, error: 'Ya lo intentaste varias veces: vuelve a escanear el código más tarde.' };
  c.put(ks, String(n + 1), KB_SESION_S_);
  var hacer = function () {
    var cfg = kmlCfg_(pid) || { carpeta: '', correo: '', creado: 0 }, P = kmtProps_(), f = null, nueva = false;
    var guardar = function (correoG) { P.setProperty(KML_PROP_ + pid, JSON.stringify({ carpeta: cfg.carpeta, correo: correoG, creado: cfg.creado || Date.now(), cambiado: Date.now() })); };
    if (cfg.carpeta) { try { f = DriveApp.getFolderById(cfg.carpeta); } catch (e) { f = null; } }
    if (!f) {
      var dia = kmtHoy_(), t = null; try { t = JSON.parse(P.getProperty('KINDLE_MIS_LIBROS_CARPETAS') || 'null'); } catch (e) { t = null; }
      var hoy = t && t.d === dia ? Number(t.n) || 0 : 0;
      if (hoy >= KML_CARPETAS_DIA_) return { ok: false, error: 'Hoy ya se armaron muchas carpetas. Prueba mañana, por favor.' };
      P.setProperty('KINDLE_MIS_LIBROS_CARPETAS', JSON.stringify({ d: dia, n: hoy + 1 }));
      try { f = DriveApp.createFolder(KML_CARPETA_ + (pf.nombre ? ' · ' + pf.nombre : '')); } catch (e) { console.error('kmlCrear_: ' + e); return { ok: false, error: 'Google no me dejó armar tu carpeta ahora. Prueba otra vez en un momento.' }; }
      cfg.carpeta = f.getId(); nueva = true;
    }
    if (nueva || correo !== cfg.correo) {
      try { f.addEditor(correo); } catch (e) { console.error('kmlCrear_ compartir: ' + e); guardar(cfg.correo); return { ok: false, error: 'No pude compartir tu carpeta con ese correo. Revisa que sea tu cuenta de Google.' }; }
      if (cfg.correo && cfg.correo !== correo) { try { f.removeEditor(cfg.correo); } catch (e) { console.error('kmlCrear_ quitar: ' + e); } }
    }
    guardar(correo);
    try { CacheService.getScriptCache().remove('kml_l_' + pid); } catch (e) {}
    return { ok: true };
  };
  var r = typeof conCandado_ === 'function' ? conCandado_(hacer, { espera: 8000, ocupado: { ok: false, error: 'Un momento: prueba otra vez.' } }) : hacer();
  return r.ok ? Object.assign({ ok: true, creado: true }, kmlVer_(pf)) : r;
}
