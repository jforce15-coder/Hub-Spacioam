/* ═══ KINDLE · PORTADAS OFICIALES (Juan, 29-nov-2026, Ronda 7) ═══════════════════════════════════════════════════════
   «Me gustaría que hiciéramos el intento de que todos tuvieran su portada oficial»: para los libros de Libros (Kindle)
   sin una portada propia buena (PDF, sin imagen o muy chica), el complemento de KOReader manda SOLO título, autor e ISBN
   (si el libro lo trae) con su id corto:
     Kindle → Worker «kindle-pantalla» (POST /libros/portadas, hasta 20, la llave solo en X-Kindle-Llave) → aquí (op
     «portadas», por kpResponder_ de kindlepantalla.js, con la llave ya revisada) → Open Library (search.json → cover_i)
     y, si no, Google Books (volumes → imageLinks) → [{ id, img }] con img «ol:<cover_i>», «gb:<volumeId>» o «» (no hay).
   La imagen NO pasa por aquí: el Kindle la pide al Worker (GET /libros/portada/ol/<n>.jpg o gb/<id>.jpg), que la baja de
   covers.openlibrary.org o books.google.com; el Kindle no habla con otros hosts.
   · La mejor coincidencia (kpoPuntaje_): las palabras del título (sin tildes, sin «the», «el», «de»…; «Meditaciones» y
     «Meditations» o «Enquiridion» y «Enchiridion» cuentan como la misma), el autor (si los dos lo traen y no coincide,
     no vale), el idioma que sugiere el título y, en Open Library, las ediciones. Solo resultados con imagen.
   · Caché por huella del título, autor e ISBN normalizados: lo hallado se guarda en la propiedad KINDLE_PORTADAS (las 150
     más recientes, para no pasar los 9 KB de una propiedad) y en la caché 6 h; lo no hallado solo en la caché 6 h (así se reintenta). «Buscar portada otra vez»
     (forzar) salta las dos, hasta 60 libros cada 10 min.
   · Google Books sin llave comparte un cupo diario que se agota; si hay una llave en la propiedad GOOGLE_BOOKS_LLAVE (de
     Google Cloud, solo Books API) se usa. Nunca en el repo.
   Check: .github/kindle-pantalla.js (sección 10). Nombres con kpo. */

var KPO_MAX_ = 20, KPO_CACHE_S_ = 21600, KPO_GUARDADAS_ = 150, KPO_FORZAR_MAX_ = 60, KPO_FORZAR_S_ = 600, KPO_MINIMO_ = 0.62;
var KPO_VACIAS_ = {};
['the', 'an', 'of', 'and', 'to', 'for', 'on', 'in', 'at', 'by', 'with', 'from', 'el', 'la', 'los', 'las', 'lo', 'de', 'del', 'un',
  'una', 'unos', 'unas', 'en', 'al', 'por', 'para', 'con', 'le', 'les', 'du', 'des', 'der', 'die', 'das', 'und', 'il', 'di']
  .forEach(function (w) { KPO_VACIAS_[w] = 1; });
var KPO_ES_ = /[ñáéíóú¿¡]|\b(el|la|los|las|del|y|una|cartas|libro|historia|vida)\b/i;   // ¿el título suena a español?

/* Minúsculas, sin tildes y la puntuación como espacio. */
function kpoNorm_(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim();
}
function kpoPalabras_(s) { return kpoNorm_(s).split(' ').filter(function (w) { return w.length > 1 && !KPO_VACIAS_[w]; }); }

/* Distancia de edición (pocas letras: palabras de un título). */
function kpoLev_(a, b) {
  var p = [], i, j;
  for (j = 0; j <= b.length; j++) p[j] = j;
  for (i = 1; i <= a.length; i++) {
    var ant = p[0]; p[0] = i;
    for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, ant + (a[i - 1] === b[j - 1] ? 0 : 1)); ant = t; }
  }
  return p[b.length];
}
/* La misma palabra, o casi (de 5 letras o más: 1 de diferencia; de 8 o más: 2). */
function kpoIgual_(a, b) {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5) return false;
  var max = Math.max(a.length, b.length) >= 8 ? 2 : 1;
  return Math.abs(a.length - b.length) <= max && kpoLev_(a, b) <= max;
}
function kpoEn_(w, lista) { for (var i = 0; i < lista.length; i++) if (kpoIgual_(w, lista[i])) return true; return false; }

/* Qué tanto se parece un resultado { t, sub, a, idiomas, ediciones } a lo que pidió el Kindle { t, a }: de 0 a 1. */
function kpoPuntaje_(q, c) {
  var qa = kpoPalabras_(q.a), ct = kpoPalabras_(c.t), ca = kpoPalabras_((c.a || []).join(' ')), cs = kpoPalabras_(c.sub);
  if (!ct.length) return 0;
  var aut = !qa.length || !ca.length ? 0.5 : (qa.some(function (w) { return kpoEn_(w, ca); }) ? 1 : 0);
  if (aut === 0) return 0;   // los dos traen autor y no coincide: es otro libro
  var mejor = 0, principal = String(q.t || '').split(/\s*[:;]\s+|\s+[-–—]\s+|\s*[(\[]/)[0];
  [q.t, principal].forEach(function (titulo) {
    var qt = kpoPalabras_(titulo);
    if (!qt.length || !qt.some(function (w) { return kpoEn_(w, ct); })) return;   // al menos una palabra del título
    var todo = ct.concat(cs, ca), conA = qt.concat(qa);
    var rec = qt.filter(function (w) { return kpoEn_(w, todo); }).length / qt.length;
    var pre = ct.filter(function (w) { return kpoEn_(w, conA); }).length / ct.length;
    if (rec < 0.6 || pre < 0.6) return;   // «Preámbulo» no es «Preamble to the Constitution» ni «Dune» es «Dune Messiah»
    var p = 0.55 * rec + 0.3 * pre + 0.15 * aut;
    if (c.ediciones) p += Math.min(0.05, Math.log(1 + c.ediciones) / Math.LN10 / 40);
    var es = KPO_ES_.test(q.t || '') ? /^(spa|es)/ : /^(eng|en)/;
    if ((c.idiomas || []).some(function (l) { return es.test(String(l)); })) p += 0.03;
    mejor = Math.max(mejor, p);
  });
  return Math.min(1, mejor);
}

/* El ISBN, si es uno de verdad (10 o 13 cifras con su dígito de control); si no, ''. */
function kpoIsbn_(s) {
  var d = String(s || '').toUpperCase().replace(/[^0-9X]/g, ''), i, n = 0;
  if (/^\d{13}$/.test(d) && /^97[89]/.test(d)) { for (i = 0; i < 13; i++) n += Number(d[i]) * (i % 2 ? 3 : 1); return n % 10 === 0 ? d : ''; }
  if (/^\d{9}[\dX]$/.test(d)) { for (i = 0; i < 10; i++) n += (d[i] === 'X' ? 10 : Number(d[i])) * (10 - i); return n % 11 === 0 ? d : ''; }
  return '';
}

/* Lo que manda el Kindle → [{ id, t, a, isbn }] (solo esos campos; lo demás se tira). */
function kpoEntrada_(texto) {
  var j = null; try { j = JSON.parse(String(texto || '')); } catch (e) { return []; }
  var l = Array.isArray(j) ? j : (j && Array.isArray(j.libros) ? j.libros : []), vistos = {}, out = [];
  l.forEach(function (x) {
    if (out.length >= KPO_MAX_ || !x || typeof x !== 'object') return;
    var id = String(x.id || ''), t = klTexto_(x.t, 120);
    if (!/^[a-z0-9]{6,16}$/.test(id) || vistos[id] || kpoPalabras_(t).length === 0) return;
    vistos[id] = 1; out.push({ id: id, t: t, a: klTexto_(x.a, 80), isbn: kpoIsbn_(x.isbn) });
  });
  return out;
}

function kpoHuella_(x) { return kpHuella_(kpoNorm_(x.t) + '|' + kpoNorm_(x.a) + '|' + x.isbn).slice(0, 12); }

/* Lo hallado que dura (propiedad KINDLE_PORTADAS: { huella: img }, las más recientes al final). */
function kpoGuardadas_() {
  var g = null; try { g = JSON.parse(PropertiesService.getScriptProperties().getProperty('KINDLE_PORTADAS') || 'null'); } catch (e) { g = null; }
  return g && typeof g === 'object' && !Array.isArray(g) ? g : {};
}
function kpoGuardar_(nuevas) {
  if (!Object.keys(nuevas).length) return;
  var g = kpoGuardadas_();
  Object.keys(nuevas).forEach(function (k) { delete g[k]; g[k] = nuevas[k]; });
  var ks = Object.keys(g);
  while (ks.length > KPO_GUARDADAS_) delete g[ks.shift()];
  try { PropertiesService.getScriptProperties().setProperty('KINDLE_PORTADAS', JSON.stringify(g)); } catch (e) { console.error('kpoGuardar_: ' + e); }
}

/* Los pedidos a probar para un libro, en orden: por ISBN, título y autor, y todo junto; primero Open Library. */
function kpoIntentos_(x, llave) {
  var ol = 'https://openlibrary.org/search.json?limit=8&fields=key,title,subtitle,author_name,cover_i,language,edition_count&';
  var gb = function (q) { return 'https://www.googleapis.com/books/v1/volumes?maxResults=8&printType=books&fields=items(id,volumeInfo(title,subtitle,authors,language,imageLinks))&q=' + encodeURIComponent(q) + (llave ? '&key=' + encodeURIComponent(llave) : ''); };
  var l = [], junto = (x.t + ' ' + x.a).trim();
  if (x.isbn) l.push({ f: 'ol', url: ol + 'isbn=' + x.isbn, isbn: true });
  l.push({ f: 'ol', url: ol + 'title=' + encodeURIComponent(x.t) + (x.a ? '&author=' + encodeURIComponent(x.a) : '') });
  l.push({ f: 'ol', url: ol + 'q=' + encodeURIComponent(junto) });
  if (x.isbn) l.push({ f: 'gb', url: gb('isbn:' + x.isbn), isbn: true });
  l.push({ f: 'gb', url: gb('intitle:' + x.t + (x.a ? ' inauthor:' + x.a : '')) });
  l.push({ f: 'gb', url: gb(junto) });
  return l;
}

/* Una respuesta → el img del mejor resultado con imagen, '' si no hay ninguno bueno, o null si falló (se reintenta). */
function kpoElegir_(x, intento, r) {
  var codigo = 0, j = null;
  try { codigo = r.getResponseCode(); j = JSON.parse(r.getContentText() || 'null'); } catch (e) { j = null; }
  if (codigo !== 200 || !j) return null;
  var mejor = { p: 0, img: '' };
  var ver = function (c, img) {
    var p = intento.isbn ? 1 : kpoPuntaje_(x, c);   // por ISBN, el libro es ese
    if (p >= KPO_MINIMO_ && p > mejor.p) mejor = { p: p, img: img };
  };
  if (intento.f === 'ol') {
    (Array.isArray(j.docs) ? j.docs : []).forEach(function (d) {
      if (!d || !/^\d{1,10}$/.test(String(d.cover_i || '')) || Number(d.cover_i) <= 0) return;
      ver({ t: d.title, sub: d.subtitle, a: d.author_name, idiomas: d.language, ediciones: Number(d.edition_count) || 0 }, 'ol:' + d.cover_i);
    });
  } else {
    (Array.isArray(j.items) ? j.items : []).forEach(function (it) {
      var v = it && it.volumeInfo, im = v && v.imageLinks;
      if (!v || !im || !(im.thumbnail || im.smallThumbnail || im.large) || !/^[A-Za-z0-9_-]{8,16}$/.test(String(it.id || ''))) return;
      ver({ t: v.title, sub: v.subtitle, a: v.authors, idiomas: [v.language] }, 'gb:' + it.id);
    });
  }
  return mejor.img;
}

/* op «portadas» (la llave ya la revisó kpResponder_). forzar = «Buscar portada otra vez». */
function kpoBuscar_(texto, forzar) {
  var libros = kpoEntrada_(texto);
  if (!libros.length) return { ok: false, estado: 400, error: 'No llegó ningún libro (id, t, a).' };
  try { cupoFuncion_('kpoBuscar_'); } catch (e) {}
  var cache = CacheService.getScriptCache(), guardadas = kpoGuardadas_(), res = {}, nuevas = {}, falta = [], llave = '';
  try { llave = PropertiesService.getScriptProperties().getProperty('GOOGLE_BOOKS_LLAVE') || ''; } catch (e) { llave = ''; }
  if (forzar) {
    var n = Number(cache.get('kpo_forzados') || 0);
    if (n + libros.length > KPO_FORZAR_MAX_) forzar = false; else cache.put('kpo_forzados', String(n + libros.length), KPO_FORZAR_S_);
  }
  libros.forEach(function (x) {
    x.huella = kpoHuella_(x);
    var c = forzar ? null : (guardadas[x.huella] !== undefined ? guardadas[x.huella] : cache.get('kpo_' + x.huella));
    if (c !== null && c !== undefined && (c === '' || /^(ol:\d{1,10}|gb:[A-Za-z0-9_-]{8,16})$/.test(c))) res[x.id] = { id: x.id, img: c, cache: true };
    else { x.intentos = kpoIntentos_(x, llave); x.paso = 0; x.fallo = false; falta.push(x); }
  });
  var caido = {};   // un buscador que contestó 429 o 5xx: no se le pide más en esta vuelta
  for (var vuelta = 0; vuelta < 6 && falta.length; vuelta++) {
    var ahora = [];
    falta.forEach(function (x) {
      while (x.paso < x.intentos.length && caido[x.intentos[x.paso].f]) { x.paso++; x.fallo = true; }
      if (x.paso < x.intentos.length) ahora.push(x);
    });
    if (!ahora.length) break;
    var rs = [];
    try { rs = ufAll_(ahora.map(function (x) { return { url: x.intentos[x.paso].url, muteHttpExceptions: true }; })); } catch (e) { console.error('kpoBuscar_: ' + String(e).replace(/key=[^&\s]+/g, 'key=…')); break; }   // la llave de Google nunca al registro
    var siguen = [];
    ahora.forEach(function (x, i) {
      var intento = x.intentos[x.paso], r = rs[i], img = r ? kpoElegir_(x, intento, r) : null;
      if (img === null) { x.fallo = true; var cod = 0; try { cod = r.getResponseCode(); } catch (e) {} if (cod === 429 || cod >= 500) caido[intento.f] = true; }
      if (img) { res[x.id] = { id: x.id, img: img, fuente: intento.f }; nuevas[x.huella] = img; try { cache.put('kpo_' + x.huella, img, KPO_CACHE_S_); } catch (e) {} return; }
      x.paso++;
      if (x.paso < x.intentos.length) siguen.push(x);
      else { res[x.id] = { id: x.id, img: '', error: x.fallo }; if (!x.fallo) { try { cache.put('kpo_' + x.huella, '', KPO_CACHE_S_); } catch (e) {} } }
    });
    falta = siguen.concat(falta.filter(function (x) { return ahora.indexOf(x) < 0 && x.paso < x.intentos.length; }));
  }
  falta.forEach(function (x) { if (!res[x.id]) res[x.id] = { id: x.id, img: '', error: true }; });
  libros.forEach(function (x) { if (!res[x.id]) res[x.id] = { id: x.id, img: '', error: true }; });
  kpoGuardar_(nuevas);
  return { ok: true, portadas: libros.map(function (x) { var r = res[x.id]; return r.error ? { id: r.id, img: '', error: true } : { id: r.id, img: r.img }; }) };
}
