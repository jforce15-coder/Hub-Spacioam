/* ═══ KINDLE · ARTE (Juan, 29-nov-2026, T9) ══════════════════════════════════════════════════════════════════════════
   Mientras el Kindle carga, el tablero se muestra un rato (1 min) y luego una obra famosa de dominio público (10 min), y
   así rota. Las obras salen del Art Institute of Chicago (api.artic.edu, gratis y sin llave): óleos famosos, grabados
   japoneses (Hokusai, Hiroshige), grabado y linografía (Durero, Rembrandt, Kollwitz, Kirchner, Vallotton),
   impresionistas y más (KA_BUSQUEDAS_).
   · El catálogo (hasta KA_MAX_ obras) lo arma kaArmarCatalogo_ en Apps Script: una búsqueda por tema con
     query[term][is_public_domain]=true y los campos id, title, artist_title, date_display, image_id, is_public_domain;
     se queda solo con lo que el museo marca como dominio público y tiene imagen. Se guarda en las Propiedades del script
     en trozos (KINDLE_ARTE_0…n) y se renueva cada KA_RENOVAR_DIAS_ días (solo, la primera vez que hace falta).
   · Cada obra se sirve como dirección IIIF (Image API 2: región/tamaño/rotación/calidad.formato) ya girada 90° y en gris:
     https://www.artic.edu/iiif/2/<image_id>/full/!1024,706/90/gray.jpg (cabe en 1024 × 706: la pantalla acostada menos la
     franja del pie). El Kindle la baja DIRECTO del museo (sin llave) y la dibuja con su tramado; si el museo no acepta
     «gray», el respaldo es la misma en color (default.jpg) y el Kindle la pasa a gris.
   · kaSiguiente_: la siguiente obra sin repetir hasta agotar el catálogo (un orden barajado en KINDLE_ARTE_ROTA); al
     volver a barajar, la primera nunca es la última que se vio.
   Nada de huéspedes ni de Juan: solo datos públicos del museo. Check: .github/kindle-pantalla.js. Nombres con ka. */

var KA_MAX_ = 300, KA_POR_BUSQUEDA_ = 20, KA_TROZO_ = 45, KA_RENOVAR_DIAS_ = 30;
var KA_PROP_ = 'KINDLE_ARTE_', KA_PROP_META_ = 'KINDLE_ARTE_META', KA_PROP_ROTA_ = 'KINDLE_ARTE_ROTA';
var KA_API_ = 'https://api.artic.edu/api/v1/artworks/search';
var KA_IIIF_ = 'https://www.artic.edu/iiif/2/';
var KA_IMAGEN_RE_ = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/* Los temas, mezclados: [búsqueda, cuántas como mucho]. */
var KA_BUSQUEDAS_ = [
  ['Hokusai', 20], ['Hiroshige', 20], ['Utamaro', 8], ['Kuniyoshi', 8], ['Hasui', 6],
  ['Albrecht Durer', 15], ['Rembrandt', 15], ['Kathe Kollwitz', 10], ['Ernst Ludwig Kirchner', 10], ['Felix Vallotton', 10], ['Edvard Munch', 8],
  ['linocut', 10], ['woodcut', 10], ['etching', 8], ['engraving', 6],
  ['Claude Monet', 15], ['Pierre-Auguste Renoir', 8], ['Camille Pissarro', 8], ['Mary Cassatt', 8], ['Edgar Degas', 8], ['Gustave Caillebotte', 4], ['Georges Seurat', 4],
  ['Vincent van Gogh', 8], ['Paul Cezanne', 8], ['Paul Gauguin', 8], ['Toulouse-Lautrec', 8],
  ['El Greco', 4], ['Francisco Goya', 8], ['J.M.W. Turner', 6], ['Winslow Homer', 8], ['Whistler', 8], ['John Singer Sargent', 6]
];

/* La dirección de búsqueda de un tema (solo dominio público; los campos justos). */
function kaUrlBusqueda_(q, n) {
  return KA_API_ + '?q=' + encodeURIComponent(q) + '&query%5Bterm%5D%5Bis_public_domain%5D=true' +
    '&fields=id,title,artist_title,date_display,image_id,is_public_domain&limit=' + Math.max(1, Math.min(100, n || KA_POR_BUSQUEDA_));
}
/* Las direcciones IIIF de una obra: girada 90° y en gris (y su respaldo en color). */
/* 29-nov: el museo solo deja tamaños fijos (IIIF allowlist) y le niega la obra al Kindle. Las obras ya preparadas (giradas,
   16 grises con tramado, con su pie) viven en el Hub: KA_HUB_ + <image_id>.png, y su lista en KA_HUB_ + indice.json. */
var KA_HUB_ = 'https://hub.spacioam.com/arte/';
function kaUrlImagen_(imageId) {
  if (!KA_IMAGEN_RE_.test(String(imageId || ''))) return '';
  return KA_HUB_ + imageId + '.png';
}
function kaTexto_(t, n) {
  return String(t == null ? '' : t).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u2028\u2029]/g, ' ')
    .replace(/(?:https?:\/\/|www\.)\S+/gi, ' ').replace(/\S+@\S+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
}
/* Un resultado del museo → [image_id, título, artista, fecha], o null si no es de dominio público o no tiene imagen. */
function kaObra_(x) {
  if (!x || x.is_public_domain !== true || !KA_IMAGEN_RE_.test(String(x.image_id || ''))) return null;
  var t = kaTexto_(x.title, 140).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/,? from the series.*$/i, '').replace(/\s+/g, ' ').trim().slice(0, 90);
  if (!t) return null;
  return [String(x.image_id), t, kaTexto_(x.artist_title, 50), kaTexto_(x.date_display, 30)];
}

/* ── El catálogo ── */
function kaPropiedades_() { return PropertiesService.getScriptProperties(); }
function kaCatalogo_() {
  var p = kaPropiedades_(), meta = kpLeer_(KA_PROP_META_, null), out = [];
  if (!meta || !meta.partes) return [];
  for (var i = 0; i < meta.partes; i++) {
    var l = kpLeer_(KA_PROP_ + i, []);
    if (Array.isArray(l)) l.forEach(function (o) { if (Array.isArray(o) && KA_IMAGEN_RE_.test(String(o[0]))) out.push(o); });
  }
  return out;
}
/* Arma el catálogo con todas las búsquedas a la vez (fetchAll) y lo guarda en trozos. Devuelve el catálogo. */
function kaArmarCatalogo_() {
  /* La lista de obras ya preparadas en el Hub (indice.json: [[image_id, título, artista, fecha], …]). */
  var listas = [];
  try {
    var r = uf_(KA_HUB_ + 'indice.json', { muteHttpExceptions: true });
    var l = r.getResponseCode() === 200 ? JSON.parse(r.getContentText() || '[]') : [];
    listas = [(Array.isArray(l) ? l : []).filter(function (o) { return Array.isArray(o) && KA_IMAGEN_RE_.test(String(o[0])); })
      .map(function (o) { return [String(o[0]), kaTexto_(o[1], 90), kaTexto_(o[2], 50), kaTexto_(o[3], 30)]; })];
  } catch (e) { console.error('kaArmarCatalogo_: ' + e); return []; }
  /* Mezcla: uno de cada tema por vuelta, sin repetir imagen. */
  var cat = [], vistos = {}, i = 0, hay = true;
  while (hay && cat.length < KA_MAX_) {
    hay = false;
    for (var k = 0; k < listas.length && cat.length < KA_MAX_; k++) {
      var o = listas[k][i]; if (!o) continue; hay = true;
      if (!vistos[o[0]]) { vistos[o[0]] = 1; cat.push(o); }
    }
    i++;
  }
  if (!cat.length) return [];
  var p = kaPropiedades_(), viejo = kpLeer_(KA_PROP_META_, null), partes = Math.ceil(cat.length / KA_TROZO_);
  for (var j = 0; j < partes; j++) p.setProperty(KA_PROP_ + j, JSON.stringify(cat.slice(j * KA_TROZO_, (j + 1) * KA_TROZO_)));
  for (var q = partes; viejo && q < viejo.partes; q++) { try { p.deleteProperty(KA_PROP_ + q); } catch (e) {} }
  p.setProperty(KA_PROP_META_, JSON.stringify({ n: cat.length, partes: partes, t: Date.now() }));
  return cat;
}
/* El catálogo, armándolo si falta o es viejo (como mucho un intento cada 6 h). */
function kaCatalogoListo_() {
  var meta = kpLeer_(KA_PROP_META_, null), cat = kaCatalogo_();
  var viejo = !meta || Date.now() - Number(meta.t || 0) > KA_RENOVAR_DIAS_ * 864e5;
  if (cat.length && !viejo) return cat;
  var c = CacheService.getScriptCache();
  if (c.get('ka_intento')) return cat;
  c.put('ka_intento', '1', 6 * 3600);
  var nuevo = kaArmarCatalogo_();
  return nuevo.length ? nuevo : cat;
}
/* Un orden al azar de 0…n-1 (Fisher-Yates). */
function kaBarajar_(n) {
  var o = []; for (var i = 0; i < n; i++) o.push(i);
  for (var j = n - 1; j > 0; j--) { var k = Math.floor(Math.random() * (j + 1)), t = o[j]; o[j] = o[k]; o[k] = t; }
  return o;
}
/* La siguiente obra: { url, respaldo, titulo, artista, fecha, image_id } o null si todavía no hay catálogo. */
function kaSiguiente_() {
  var cat = kaCatalogoListo_(); if (!cat.length) return null;
  var soltar = typeof candadoTomar_ === 'function' ? candadoTomar_(5000) : null;   // candado.js; ocupado: sigue igual (a lo sumo repite una obra)
  try {
    var r = kpLeer_(KA_PROP_ROTA_, null);
    if (!r || !Array.isArray(r.orden) || r.n !== cat.length || !(r.i < r.orden.length)) {
      var orden = kaBarajar_(cat.length), ult = r && typeof r.ult === 'string' ? r.ult : '';
      if (orden.length > 1 && cat[orden[0]][0] === ult) { var t = orden[0]; orden[0] = orden[1]; orden[1] = t; }
      r = { n: cat.length, orden: orden, i: 0, ult: ult };
    }
    var o = cat[r.orden[r.i]] || cat[0]; r.i++; r.ult = o[0];
    kpGuardar_(KA_PROP_ROTA_, r);
    return { image_id: o[0], titulo: o[1], artista: o[2], fecha: o[3], url: kaUrlImagen_(o[0]), respaldo: '' };
  } finally { if (soltar) soltar(); }
}
