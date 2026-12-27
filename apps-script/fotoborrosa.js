/* ═══ LA FOTO BORROSA (Juan, 24-dic-2026, sobre los trucos de Instagram). Decisión 195 (docs/decisiones/195-al-instante.md) ══
   Con el texto del chat viaja una copia diminuta de cada foto (16 px, unos cientos de bytes): la pantalla la pinta agrandada
   al instante y la de verdad aparece encima con un fundido (SAFotos.fundir, js/sa-fotos.js). Nunca un cuadro gris.
   Solo las fotos que Alma puso en su respuesta (el bloque [[fotos]] de formlimpieza.js), nunca las que escribe una persona.
   Se hace una vez por foto y queda 6 h en la caché del Hub; si Drive falla, el chat sale igual, sin ella. */
var FOTO_BORROSA_PX_ = 16, FOTO_BORROSA_MAX_ = 1600, FOTO_BORROSA_CUANTAS_ = 12, FOTO_BORROSA_S_ = 21600;

function fotoBorrosaIds_(texto) {
  var m = /\[\[fotos\]\]([\s\S]*?)\[\[\/fotos\]\]/i.exec(String(texto || '')); if (!m) return [];
  return m[1].split('\n').map(function (l) { return String(l.split('|').pop() || '').trim(); }).filter(function (id) { return /^[\w-]{10,}$/.test(id); });
}
/* { id: 'data:image/…' } de estas fotos: de la caché, y lo que falte de Drive, todo junto. '' en la caché = no se pudo. */
function fotoBorrosaDe_(ids) {
  var c = CacheService.getScriptCache(), out = {}, faltan = [];
  ids = ids.filter(function (id, i) { return ids.indexOf(id) === i; }).slice(-FOTO_BORROSA_CUANTAS_);
  if (!ids.length) return out;
  var hay = c.getAll(ids.map(function (id) { return 'fbor_' + id; })) || {};
  ids.forEach(function (id) { var v = hay['fbor_' + id]; if (v) out[id] = v; else if (v == null) faltan.push(id); });
  if (!faltan.length) return out;
  var auth = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
  ufAll_(faltan.map(function (id) { return { url: 'https://drive.google.com/thumbnail?id=' + id + '&sz=w' + FOTO_BORROSA_PX_, headers: auth, muteHttpExceptions: true, followRedirects: true }; })).forEach(function (r, i) {
    var v = '';
    try {
      var b = r && r.getResponseCode() === 200 ? r.getBlob() : null, tipo = b ? String(b.getContentType() || '').split(';')[0] : '', by = b ? b.getBytes() : [];
      if (/^image\/(jpeg|png|webp)$/.test(tipo) && by.length && by.length <= FOTO_BORROSA_MAX_) v = 'data:' + tipo + ';base64,' + Utilities.base64Encode(by);
    } catch (e) {}
    c.put('fbor_' + faltan[i], v, FOTO_BORROSA_S_); if (v) out[faltan[i]] = v;
  });
  return out;
}
/* Cada mensaje de Alma con fotos sale con las suyas (m.borrosas). Nunca frena ni tumba el chat. */
function fotoBorrosaPoner_(mensajes) {
  try {
    var ids = [], con = (mensajes || []).filter(function (m) { if (!m || m.de !== 'alma') return false; m._fb = fotoBorrosaIds_(m.texto); if (!m._fb.length) { delete m._fb; return false; } ids = ids.concat(m._fb); return true; });
    var b = con.length ? fotoBorrosaDe_(ids) : {};
    con.forEach(function (m) { var o = {}; m._fb.forEach(function (id) { if (b[id]) o[id] = b[id]; }); delete m._fb; if (Object.keys(o).length) m.borrosas = o; });
  } catch (e) { console.error('fotoBorrosaPoner_: ' + e); (mensajes || []).forEach(function (m) { if (m) delete m._fb; }); }
  return mensajes;
}
/* La respuesta en vivo del chat (chatConZona_): sus fotos, igual. */
function fotoBorrosaRespuesta_(r) {
  if (!r || !r.alma || typeof r.alma !== 'object') return r;
  var m = { de: 'alma', texto: r.alma.texto || '' }; fotoBorrosaPoner_([m]);
  if (m.borrosas) r.alma.borrosas = m.borrosas;
  return r;
}
