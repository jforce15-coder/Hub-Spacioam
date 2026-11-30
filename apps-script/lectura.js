/* ═══ LECTURA DE LA SEMANA (docs/specs/kindle-tablero.md, historia 6 · T6; Juan, 29-nov-2026) ═══
   Cada sábado a las 7:00 de Madrid el Hub arma un documento con lo mejor de la semana de fuentes confiables y poco comunes
   sobre los temas de Juan y lo manda a su Kindle por Send-to-Kindle (un .html adjunto al correo de su Kindle).
   · Temas y fuentes: la propiedad LECTURA_CFG (JSON); sin ella, LECTURA_DEF_. Se cambian pidiéndoselo a Alma
     (herramienta lectura_ajustar) o con el robot (lectura_fuente, lectura_tema). Una fuente nueva se prueba antes de
     guardarla: tiene que ser un RSS o Atom que responda (o una página que anuncie el suyo).
   · Armado (lecturaArmar_): baja los feeds con uf_, toma lo de los últimos 7 días y hace UN solo pase de resumen por tema
     (claude_ con el modelo barato del escalón básico, LECTURA_MODELO lo cambia): el modelo solo elige números de la lista
     y escribe título y resumen; el enlace y la fuente salen del feed, nunca del modelo.
   · Guardar para el Kindle (Ronda 7, Juan 29-nov-2026: «al hacer clic en un tag, la lectura ahí mismo» y el .azw3 de
     Amazon que KOReader no abre): lecturaEnviar_ arma la Lectura y la GUARDA (lecturaGuardarDoc_: un JSON en el Drive
     del Hub, su id en LECTURA_DOC). Con ella el tablero la dibuja por tema (kindlemenu.js) y el Kindle baja el libro en
     EPUB directo del Hub (lecturaParaKindle_ → Worker GET /lectura.epub; lecturaEpub_ arma el zip a mano).
   · Correo a Amazon (Send-to-Kindle): solo con LECTURA_CORREO = si (Juan, 29-nov: «no»; sin la propiedad no se manda).
     Con él, a KINDLE_EMAIL desde la cuenta del Hub; Juan aprueba ese remitente en Amazon (lectura_cfg dice cuál es).
   · Cuándo: el activador semanal lecturaSemanal (lecturaAsegurarActivador_, idempotente; aprender lo vuelve a crear si
     falta, por ejemplo después de un traslado) y aprender repasa el sábado y el domingo por si el activador no corrió.
     Una semana = un envío (LECTURA_SEMANA, reservado con el candado). LECTURA_ACTIVA = 0 la apaga.
   · Revista (Ronda 8, Juan 30-nov-2026: «que las noticias tuvieran fotografías, como leer una revista con diseño editorial
     fino, elegante, minimalista» y «poder leer newsletters anteriores: ir hacia atrás y buscar información»): cada pieza
     lleva su foto (lecturaFotoDe_ del feed o og:image de su página; lecturaFotos_ la revisa y anota su tamaño) y una
     bajada; ninguna edición se tira (el archivo: lecturaArchivar_, lecturaBuscar_) y el tablero del Kindle la lee como
     revista (kmLectura_ arma los datos aquí; kindlerevista.js la dibuja). La foto no la pinta el Hub: la página deja su
     hueco y el Kindle la baja por el Worker (GET /lectura/foto/<versión>/<tema>/<pieza>.jpg), que pide la dirección al
     Hub (lecturaFotoUrl_: solo fotos de ediciones guardadas); el Kindle nunca manda una dirección.
   · Texto completo (Juan, 30-nov-2026: «al leer completo deberíamos leer, en lugar de un link, el texto de los artículos.
     Todo debería quedar interno»): al armar, cada pieza elegida guarda su artículo entero y limpio (lecturaCompletos_:
     del feed si lo trae entero o de su página, lecturaCuerpo_), en su idioma y hasta 25 000 letras, en otro JSON del
     Drive (doc.textos). El tablero lo abre con «Leer completo ›» (nav t<n>k<m>c<p>), el EPUB lo lleva debajo de cada
     resumen (sin enlaces) y la búsqueda también busca en él. Todo texto pasa por lecturaLimpio_ (nunca queda HTML) y
     las notas de versión o de puro código no llegan al modelo (lecturaEsRuido_).
   Prueba: .github/lectura.js (dobles: feeds de ejemplo y claude_ falso). */
var LECTURA_ZONA_ = 'Europe/Madrid';
var LECTURA_DIAS_ = 7, LECTURA_MAX_TEMAS_ = 8, LECTURA_MAX_FUENTES_ = 8, LECTURA_POR_FUENTE_ = 8, LECTURA_CANDIDATAS_ = 24, LECTURA_PIEZAS_ = 5;
var LECTURA_MESES_ = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/* Por defecto: los temas que aprobó Juan el 29-nov-2026, 5 o 6 fuentes cada uno. v = la dirección del feed se confirmó
   al elegirla (sin v, se confirma en el primer armado: lectura_armar dice qué fuente falla). Por qué cada una:
   renta: análisis independiente de renta corta (RSU), industria de viajes (Skift, PhocusWire), Europa y sus reglas
   (ShortTermRentalz), datos de precios (AirDNA) y turismo en español (Hosteltur).
   ia: practicantes y no prensa: Simon Willison, Ethan Mollick, Jack Clark (Import AI), Nathan Lambert, Latent Space, Benedict Evans.
   crianza: estoicismo práctico (Daily Stoic, Modern Stoicism, Massimo Pigliucci) y crianza con datos (Emily Oster,
   Melinda Wenner Moyer) y psicología con rigor (Psyche, de Aeon).
   finanzas: blogs de inversores con evidencia (Ben Carlson, Abnormal Returns, Nick Maggiulli, Joachim Klement) e indexación desde España (Indexa).
   noticias: periodismo independiente de Guatemala (Ocote, Plaza Pública, Prensa Comunitaria) y de España con datos
   (Civio, Nada es Gratis, El Orden Mundial). */
var LECTURA_DEF_ = { temas: [
  { id: 'renta', nombre: 'Renta corta y hospitalidad', enfoque: 'tendencias, precios, Airbnb y reglas de la renta corta; lo que sirve a un operador de apartamentos en Guatemala y España', fuentes: [
    { nombre: 'Rental Scale-Up', url: 'https://www.rentalscaleup.com/feed/', v: 1 },
    { nombre: 'Skift', url: 'https://skift.com/feed/' },
    { nombre: 'PhocusWire', url: 'https://www.phocuswire.com/rss' },
    { nombre: 'ShortTermRentalz', url: 'https://shorttermrentalz.com/feed/' },
    { nombre: 'AirDNA', url: 'https://www.airdna.co/blog/rss.xml' },
    { nombre: 'Hosteltur', url: 'https://www.hosteltur.com/rss' }] },
  { id: 'ia', nombre: 'IA y asistentes para negocios', enfoque: 'IA aplicada a un negocio pequeño: asistentes, agentes, modelos nuevos y lo que de verdad cambia; nada de propaganda', fuentes: [
    { nombre: 'Simon Willison', url: 'https://simonwillison.net/atom/everything/', v: 1 },
    { nombre: 'One Useful Thing (Ethan Mollick)', url: 'https://www.oneusefulthing.org/feed' },
    { nombre: 'Import AI (Jack Clark)', url: 'https://importai.substack.com/feed', v: 1 },
    { nombre: 'Interconnects (Nathan Lambert)', url: 'https://www.interconnects.ai/feed' },
    { nombre: 'Latent Space', url: 'https://www.latent.space/feed' },
    { nombre: 'Benedict Evans', url: 'https://www.ben-evans.com/benedictevans?format=rss' }] },
  { id: 'crianza', nombre: 'Crianza y estoicismo', enfoque: 'criar hijos con calma y evidencia, y estoicismo práctico para el día a día de un padre que dirige un negocio', fuentes: [
    { nombre: 'Daily Stoic', url: 'https://dailystoic.com/feed/', v: 1 },
    { nombre: 'Modern Stoicism', url: 'https://modernstoicism.com/feed/', v: 1 },
    { nombre: 'Figs in Winter (Massimo Pigliucci)', url: 'https://figsinwinter.substack.com/feed' },
    { nombre: 'ParentData (Emily Oster)', url: 'https://parentdata.org/feed/' },
    { nombre: 'Science-Based Parenting (Melinda Wenner Moyer)', url: 'https://melindawmoyer.substack.com/feed', v: 1 },
    { nombre: 'Psyche', url: 'https://psyche.co/feed' }] },
  { id: 'finanzas', nombre: 'Finanzas personales e inversión', enfoque: 'inversión a largo plazo, indexación, mercados explicados con datos y finanzas de familia; nada de recomendaciones de moda', fuentes: [
    { nombre: 'A Wealth of Common Sense', url: 'https://awealthofcommonsense.com/feed/', v: 1 },
    { nombre: 'Abnormal Returns', url: 'https://abnormalreturns.com/feed/', v: 1 },
    { nombre: 'Of Dollars and Data', url: 'https://ofdollarsanddata.com/feed/' },
    { nombre: 'Klement on Investing', url: 'https://klementoninvesting.substack.com/feed' },
    { nombre: 'Indexa Capital (blog)', url: 'https://blog.indexacapital.com/feed/' }] },
  { id: 'noticias', nombre: 'Noticias clave de Guatemala y España', piezas: 6, enfoque: 'solo lo importante de la semana en cada país (mitad Guatemala, mitad España): política, economía y lo que afecta a vivir o hacer negocios allí; nada de sucesos ni farándula', fuentes: [
    { nombre: 'Agencia Ocote', url: 'https://www.agenciaocote.com/feed/' },
    { nombre: 'Plaza Pública', url: 'https://www.plazapublica.com.gt/rss.xml' },
    { nombre: 'Prensa Comunitaria', url: 'https://prensacomunitaria.org/feed/' },
    { nombre: 'Civio', url: 'https://civio.es/feed/' },
    { nombre: 'Nada es Gratis', url: 'https://nadaesgratis.es/feed' },
    { nombre: 'El Orden Mundial', url: 'https://elordenmundial.com/feed/' }] }
] };

/* ── Configuración ── */
function lecturaProp_(k) { try { return PropertiesService.getScriptProperties().getProperty(k); } catch (e) { return null; } }
function lecturaCfg_() {
  var c = null; try { c = JSON.parse(lecturaProp_('LECTURA_CFG') || 'null'); } catch (e) { c = null; }
  if (!c || !Array.isArray(c.temas)) c = JSON.parse(JSON.stringify(LECTURA_DEF_));
  c.temas = c.temas.filter(function (t) { return t && t.id && t.nombre; }).map(function (t) { t.fuentes = Array.isArray(t.fuentes) ? t.fuentes.filter(function (f) { return f && lecturaUrlOk_(f.url); }) : []; return t; });
  return c;
}
function lecturaGuardar_(c) {
  var s = JSON.stringify({ temas: c.temas });
  if (s.length > 8500) return { ok: false, error: 'La configuración quedó muy grande: quita una fuente o un tema antes.' };
  PropertiesService.getScriptProperties().setProperty('LECTURA_CFG', s);
  return { ok: true };
}
function lecturaNorm_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function lecturaUrlOk_(u) { return typeof u === 'string' && u.length <= 300 && /^https?:\/\/[^\s"'<>\\]+$/i.test(u); }
function lecturaUrlNorm_(u) { return String(u || '').trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, ''); }
/* Un tema por su id o su nombre: exacto o, si no, el único que lo contiene. */
function lecturaTemaDe_(c, q) {
  var n = lecturaNorm_(q); if (!n) return null;
  var ex = c.temas.filter(function (t) { return t.id === n || lecturaNorm_(t.nombre) === n; });
  if (ex.length) return ex[0];
  var par = c.temas.filter(function (t) { var tn = lecturaNorm_(t.nombre); return tn.indexOf(n) >= 0 || (' ' + tn + ' ').indexOf(' ' + n.split(' ')[0] + ' ') >= 0 && n.split(' ')[0].length > 3; });
  return par.length === 1 ? par[0] : null;
}
function lecturaCfgVer_() {
  var c = lecturaCfg_(), u = null; try { u = JSON.parse(lecturaProp_('LECTURA_ULTIMA') || 'null'); } catch (e) {}
  var yo = ''; try { yo = Session.getEffectiveUser().getEmail(); } catch (e) {}
  var act = false; try { act = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'lecturaSemanal'; }); } catch (e) {}
  return { ok: true, propia: !!lecturaProp_('LECTURA_CFG'), temas: c.temas.map(function (t) { return { id: t.id, nombre: t.nombre, enfoque: t.enfoque || '', piezas: t.piezas || LECTURA_PIEZAS_, fuentes: t.fuentes.map(function (f) { return { nombre: f.nombre, url: f.url, verificado: !!f.v }; }) }; }),
    kindle_email: lecturaKindle_() !== '', remitente: yo, activador: act, apagada: lecturaProp_('LECTURA_ACTIVA') === '0', ultima: u,
    correo: lecturaCorreo_(), correo_explica: 'LECTURA_CORREO = si manda también el .html a Amazon (Send-to-Kindle); sin ella, la Lectura llega solo al tablero y a KOReader (EPUB).',
    para_el_kindle: lecturaDocInfo_() };
}
/* El correo a Amazon: apagado salvo LECTURA_CORREO = si (Juan, 29-nov-2026, opción A: la Lectura va directo al Kindle). */
function lecturaCorreo_() { return /^(si|sí|1|true)$/i.test(String(lecturaProp_('LECTURA_CORREO') || '').trim()); }
function lecturaKindle_() { var k = String(lecturaProp_('KINDLE_EMAIL') || '').trim(); return /^[^\s@]+@(kindle\.com|free\.kindle\.com|kindle\.cn)$/i.test(k) ? k : ''; }

/* ── Texto limpio (Juan, 30-nov-2026: en el Kindle salía «<p><strong>Release:</strong> <a href=…>» de Simon Willison) ──
   Decodifica las entidades y quita las etiquetas EN BUCLE hasta que no quede ninguna: así caen también las que vienen
   escapadas (&lt;p&gt;) o escapadas dos veces (&amp;lt;p&amp;gt;), los CDATA, los comentarios, scripts, estilos y
   <div style>. parrafos = true conserva los párrafos (separados por una línea en blanco; cada <li> con «· »); si no,
   todo en una línea. Lo usan el armado, el tablero (kmLecturaTexto_), el EPUB y la búsqueda: nunca queda HTML. */
var LECTURA_ENT_ = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '’', rdquo: '”', ldquo: '“',
  laquo: '«', raquo: '»', middot: '·', bull: '·', copy: '©', reg: '®', trade: '™', euro: '€', pound: '£', deg: '°', times: '×', iexcl: '¡', iquest: '¿', ordm: 'º', ordf: 'ª',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', Uuml: 'Ü',
  ccedil: 'ç', agrave: 'à', egrave: 'è', ouml: 'ö', auml: 'ä', thinsp: ' ', ensp: ' ', emsp: ' ', hairsp: ' ', zwj: '', zwnj: '', shy: '', lrm: '', rlm: '' };
function lecturaEntidades_(s) {
  return s.replace(/&(#[xX][0-9a-fA-F]{1,6}|#\d{1,7}|[A-Za-z][A-Za-z0-9]{1,8});/g, function (m, e) {
    if (e.charAt(0) === '#') { var n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)); return n > 8 && n < 0x110000 && !(n >= 0xD800 && n <= 0xDFFF) ? String.fromCodePoint(n) : ' '; }
    var v = LECTURA_ENT_[e]; if (v === undefined) v = LECTURA_ENT_[e.toLowerCase()];
    return v === undefined ? m : v;
  });
}
var LECTURA_BLOQUES_RX_ = /<\/?(p|div|h[1-6]|blockquote|section|article|header|footer|aside|figure|figcaption|ul|ol|li|tr|table|tbody|thead|pre|hr|dd|dt|dl|main|nav|center)\b[^<>]*>/gi;
function lecturaLimpio_(s, parrafos) {
  s = String(s == null ? '' : s);
  for (var k = 0; k < 6; k++) {
    var antes = s;
    s = s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<![A-Za-z][^<>]*>|<\?[^<>]*\?>/g, ' ')
      .replace(/<(script|style|noscript|svg|iframe|template|object|head|select|button|math|title)\b[^<>]*>[\s\S]*?<\/\1\s*>/gi, ' ');
    if (parrafos) s = s.replace(/<li\b[^<>]*>/gi, '\n\n· ').replace(/<br\s*\/?>/gi, '\n\n').replace(LECTURA_BLOQUES_RX_, '\n\n');
    s = s.replace(/<br\s*\/?>/gi, ' ').replace(LECTURA_BLOQUES_RX_, ' ').replace(/<\/?(td|th|img|input)\b[^<>]*>/gi, ' ').replace(/<\/?[A-Za-z][A-Za-z0-9:-]*(?:\s[^<>]*)?\/?>/g, '');
    s = lecturaEntidades_(s);
    if (s === antes) break;
  }
  s = s.replace(/<\/?[A-Za-z][A-Za-z0-9:-]*(?:\s[^<>]*)?\/?>/g, '').replace(/[​-‍⁠﻿­]/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ');
  if (!parrafos) return s.replace(/\s+/g, ' ').trim();
  return s.replace(/\r/g, '').split(/\n[ \t ]*\n/).map(function (p) { return p.replace(/\s+/g, ' ').trim(); }).filter(function (p) { return p && p !== '·'; }).join('\n\n');
}

/* ── Leer un feed (RSS 2.0, RSS 1.0 o Atom) sin XmlService: la misma lectura en el Hub y en la prueba ── */
function lecturaTexto_(s) { return lecturaLimpio_(s, false); }
function lecturaEtiqueta_(b, nombres) {
  for (var i = 0; i < nombres.length; i++) {
    var m = new RegExp('<' + nombres[i] + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + nombres[i] + '>', 'i').exec(b);
    if (m && m[1].trim()) return m[1];
  }
  return '';
}
function lecturaEnlace_(b) {
  var links = b.match(/<link\b[^>]*>/gi) || [];
  for (var i = 0; i < links.length; i++) {
    var href = (/\bhref\s*=\s*["']([^"']+)["']/i.exec(links[i]) || [])[1], rel = (/\brel\s*=\s*["']([^"']+)["']/i.exec(links[i]) || [])[1] || 'alternate';
    if (href && rel === 'alternate') return lecturaTexto_(href);
  }
  var t = lecturaTexto_(lecturaEtiqueta_(b, ['link']));
  if (lecturaUrlOk_(t)) return t;
  var g = lecturaTexto_(lecturaEtiqueta_(b, ['guid']));
  return lecturaUrlOk_(g) ? g : '';
}
function lecturaParsear_(xml, fuente) {
  xml = String(xml || '');
  var bloques = xml.match(/<item\b[\s\S]*?<\/item>/gi) || xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  return bloques.map(function (b) {
    var f = Date.parse(lecturaTexto_(lecturaEtiqueta_(b, ['pubDate', 'dc:date', 'published', 'updated', 'a10:updated']))), enlace = lecturaEnlace_(b);
    /* html: el cuerpo más largo que trae el feed (content:encoded, content, description o summary), crudo: si es el
       artículo entero, lecturaCompletos_ lo usa sin bajar la página. */
    var html = ['content:encoded', 'content', 'description', 'summary'].map(function (n) { return lecturaEtiqueta_(b, [n]); }).sort(function (a, c) { return c.length - a.length; })[0];
    return { titulo: lecturaTexto_(lecturaEtiqueta_(b, ['title'])).slice(0, 220), enlace: enlace, fecha: isFinite(f) ? f : 0,
      texto: lecturaTexto_(lecturaEtiqueta_(b, ['description', 'summary', 'content:encoded', 'content'])).slice(0, 700), fuente: fuente || '', foto: lecturaFotoDe_(b, enlace), html: html.slice(0, 400000) };
  }).filter(function (x) { return x.titulo && lecturaUrlOk_(x.enlace); });
}
/* Notas de versión y piezas de puro código (Juan, 30-nov-2026: «noticias en formato HTML, extrañas, no tan relevantes»):
   regla general, para todos los temas. «datasette-charts-pie 0.1a0», «Release: …», changelogs o un texto lleno de
   llaves, punto y coma y flechas no llegan ni al modelo. */
function lecturaEsRuido_(x) {
  var t = String(x && x.titulo || '').trim(), d = String(x && x.texto || '');
  if (/^(release|releases|released|changelog|release notes|notas de (la )?versi[oó]n)\b/i.test(t) || /^release\s*:/i.test(d) || /\b(changelog|release notes)\b/i.test(t)) return true;
  if (/^[\w.\/@-]+\s+v?\d+(\.\d+)+[a-z]*\d*$/i.test(t)) return true;   // «paquete 0.1a0»
  var cod = (d.match(/[{};`$]|=>|\(\)|==|<\/|\/>/g) || []).length;
  return d.length >= 200 && cod / d.length > 0.04;
}
/* Las candidatas de un tema: lo de cada fuente por turnos (la más nueva de cada una, luego la segunda…), para que una
   fuente diaria no tape a una semanal; sin repetidas. Al final, lo más nuevo primero. */
function lecturaMezclar_(listas, max) {
  var out = [], vistos = {}, ronda = 0, quedan = true;
  while (out.length < max && quedan) {
    quedan = false;
    listas.forEach(function (l) {
      var x = l[ronda]; if (!x) return;
      quedan = true;
      var k = lecturaUrlNorm_(x.enlace);
      if (vistos[k] || out.length >= max) return;
      vistos[k] = 1; out.push(x);
    });
    ronda++;
  }
  return out.sort(function (a, b) { return b.fecha - a.fecha; });
}
function lecturaEsFeed_(txt) { return /<(rss|feed|rdf:RDF)\b/i.test(String(txt || '').slice(0, 4000)); }

/* ── La foto de una pieza (Ronda 8 · Revista) ──
   Del feed: media:content o media:thumbnail de imagen, un enclosure image/* o la primera <img> de content:encoded o
   description (la grande antes que la miniatura). Solo direcciones http(s) sin espacios; nada de GIF, SVG, píxeles de
   seguimiento, avatares ni emojis. Si el feed no trae, lecturaFotos_ busca og:image en la página de la pieza elegida. */
function lecturaAttr_(tag, n) { var m = new RegExp('\\s' + n + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i').exec(tag); return m ? lecturaTexto_(m[1] !== undefined ? m[1] : m[2]) : ''; }
function lecturaAbsoluta_(u, base) {
  u = String(u || '').trim();
  if (/^\/\//.test(u)) u = 'https:' + u;
  else if (u.charAt(0) === '/' && !/^\/\//.test(u)) { var o = /^(https?:\/\/[^\/?#]+)/i.exec(base || ''); u = o ? o[1] + u : ''; }
  return u;
}
function lecturaFotoOk_(u) {
  return lecturaUrlOk_(u) && !/^https?:\/\/[^\/]*@/i.test(u) && !/\.(gif|svg|ico)(\?|#|$)/i.test(u)
    && !/(pixel|spacer|blank\.|gravatar\.com|feedburner|feedblitz|doubleclick|\/emoji\/|wp-includes\/images)/i.test(u) && !/(^|[\/_.-])(logo|avatar|icon)s?([\/_.-]|$)/i.test(u.replace(/^https?:\/\/[^\/]+/i, ''));
}
function lecturaFotoDe_(b, enlace) {
  var cands = [];
  (String(b).match(/<media:(?:content|thumbnail)\b[^>]*>/gi) || []).forEach(function (t) {
    var mini = /^<media:thumbnail/i.test(t), medio = lecturaAttr_(t, 'medium'), tipo = lecturaAttr_(t, 'type');
    if (!mini && (medio && medio !== 'image' || tipo && !/^image\//i.test(tipo))) return;
    cands.push({ u: lecturaAttr_(t, 'url'), w: Number(lecturaAttr_(t, 'width')) || 0, orden: mini ? 3 : 0 });
  });
  (String(b).match(/<enclosure\b[^>]*>/gi) || []).forEach(function (t) { if (/^image\//i.test(lecturaAttr_(t, 'type'))) cands.push({ u: lecturaAttr_(t, 'url'), w: 0, orden: 1 }); });
  var cuerpo = lecturaEtiqueta_(b, ['content:encoded', 'description', 'content', 'summary']).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'");
  (cuerpo.match(/<img\b[^>]*>/gi) || []).slice(0, 4).forEach(function (t) {
    var w = Number(lecturaAttr_(t, 'width')) || 0, h = Number(lecturaAttr_(t, 'height')) || 0;
    if (w && w < 150 || h && h < 100) return;
    cands.push({ u: lecturaAttr_(t, 'src') || lecturaAttr_(t, 'data-src'), w: w, orden: 2 });
  });
  cands.sort(function (a, c) { return a.orden - c.orden || c.w - a.w; });
  for (var i = 0; i < cands.length; i++) { var u = lecturaAbsoluta_(cands[i].u, enlace); if (lecturaFotoOk_(u)) return u; }
  return '';
}
/* og:image (o twitter:image) de la página de una pieza. */
function lecturaOgImagen_(html, enlace) {
  var metas = String(html || '').slice(0, 200000).match(/<meta\b[^>]*>/gi) || [];
  for (var k = 0; k < 2; k++) {
    for (var i = 0; i < metas.length; i++) {
      var prop = (lecturaAttr_(metas[i], 'property') || lecturaAttr_(metas[i], 'name')).toLowerCase();
      if (prop === ['og:image', 'twitter:image'][k] || k === 0 && prop === 'og:image:url' || k === 1 && prop === 'twitter:image:src') {
        var u = lecturaAbsoluta_(lecturaAttr_(metas[i], 'content'), enlace);
        if (lecturaFotoOk_(u)) return u;
      }
    }
  }
  return '';
}
/* Ancho y alto de un JPEG o PNG por sus primeros bytes (0 a 255 o con signo, como los da Apps Script), o null. */
function lecturaMedidas_(b) {
  if (!b || b.length < 24) return null;
  var u = function (i) { return b[i] & 255; };
  if (u(0) === 0x89 && u(1) === 0x50 && u(2) === 0x4E && u(3) === 0x47) return { tipo: 'png', w: u(16) * 16777216 + u(17) * 65536 + u(18) * 256 + u(19), h: u(20) * 16777216 + u(21) * 65536 + u(22) * 256 + u(23) };
  if (u(0) !== 0xFF || u(1) !== 0xD8) return null;
  var p = 2;
  while (p + 9 < b.length) {
    if (u(p) !== 0xFF) { p++; continue; }
    var m = u(p + 1);
    if (m === 0xD8 || m === 0x01 || m >= 0xD0 && m <= 0xD7 || m === 0xFF) { p += m === 0xFF ? 1 : 2; continue; }
    var largo = u(p + 2) * 256 + u(p + 3);
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { tipo: 'jpeg', h: u(p + 5) * 256 + u(p + 6), w: u(p + 7) * 256 + u(p + 8) };
    if (largo < 2) return null;
    p += 2 + largo;
  }
  return null;
}
var LECTURA_FOTO_MAX_ = 3000000;   // el Worker no deja pasar fotos más grandes (el Kindle las decodifica)
/* La respuesta de una foto: JPEG o PNG, de 1,5 KB a 3 MB, de 400 px o más de lado mayor y no más alargada que 3:1. */
function lecturaFotoInfo_(r) {
  try {
    var code = r.getResponseCode(); if (code !== 200 && code !== 206) return null;
    var h = {}, hs = r.getHeaders ? r.getHeaders() : {}; Object.keys(hs || {}).forEach(function (k) { h[k.toLowerCase()] = String(hs[k]); });
    var b = r.getContent(), total = code === 206 ? Number((/\/(\d+)\s*$/.exec(h['content-range'] || '') || [])[1]) || 0 : b.length;
    if (code === 200 && b.length < 1500 || total > LECTURA_FOTO_MAX_) return null;
    var m = lecturaMedidas_(b);
    if (!m || Math.max(m.w, m.h) < 400 || Math.min(m.w, m.h) < 200 || m.w / m.h > 3 || m.h / m.w > 3) return null;
    return m;
  } catch (e) { return null; }
}
/* A cada pieza elegida le busca y revisa su foto: la del feed y, si no sirve, og:image de su página. Deja foto (dirección),
   fw y fh (su tamaño) o nada. Tres tandas de descargas a lo mucho; nunca lanza. Devuelve cuántas quedaron con foto. */
function lecturaFotos_(temas) {
  var piezas = []; (temas || []).forEach(function (t) { (t.piezas || []).forEach(function (p) { piezas.push(p); }); });
  piezas = piezas.slice(0, 48);
  var probar = function (lista) {   // [{ p, u }] → anota la primera que sirve
    if (!lista.length) return;
    var rs = null; try { rs = ufAll_(lista.map(function (x) { return { url: x.u, muteHttpExceptions: true, followRedirects: true, headers: { Accept: 'image/jpeg,image/png;q=0.9,*/*;q=0.1', Range: 'bytes=0-65535' } }; })); } catch (e) { rs = null; }
    lista.forEach(function (x, i) { var m = rs && rs[i] ? lecturaFotoInfo_(rs[i]) : null; if (m && !x.p.fw) { x.p.foto = x.u; x.p.fw = m.w; x.p.fh = m.h; } });
  };
  piezas.forEach(function (p) { p.foto0 = lecturaFotoOk_(p.foto) ? p.foto : ''; delete p.foto; delete p.fw; delete p.fh; });
  probar(piezas.filter(function (p) { return p.foto0; }).map(function (p) { return { p: p, u: p.foto0 }; }));
  var sin = piezas.filter(function (p) { return !p.fw && lecturaUrlOk_(p.enlace); }), og = [];
  if (sin.length) {
    var traer = sin.filter(function (p) { return typeof p.pagina0 !== 'string'; });   // la página que ya bajó lecturaCompletos_ no se baja otra vez
    var rs = null; try { rs = traer.length ? ufAll_(traer.map(function (p) { return { url: p.enlace, muteHttpExceptions: true, followRedirects: true, headers: { Accept: 'text/html' } }; })) : []; } catch (e) { rs = null; }
    traer.forEach(function (p, i) { try { var r = rs && rs[i]; p.pagina0 = r && r.getResponseCode() === 200 ? r.getContentText().slice(0, 200000) : ''; } catch (e) { p.pagina0 = ''; } });
    sin.forEach(function (p) { try { var u = p.pagina0 ? lecturaOgImagen_(p.pagina0, p.enlace) : ''; if (u && u !== p.foto0) og.push({ p: p, u: u }); } catch (e) {} });
    probar(og);
  }
  piezas.forEach(function (p) { delete p.foto0; delete p.pagina0; });
  return piezas.filter(function (p) { return p.fw; }).length;
}

/* ── El texto completo de cada pieza (Juan, 30-nov-2026: «al leer completo deberíamos leer, en lugar de un link, el texto
   de los artículos. Todo debería quedar interno») ──
   Para cada pieza elegida: primero el cuerpo que trae el feed (content:encoded o content) si es el artículo entero (1500
   letras o más y sin «Continue reading» ni «[…]» al final); si no, se baja la página de la pieza y se saca el cuerpo
   principal (lecturaCuerpo_: el bloque con más párrafos, sin menús, pies, comentarios, anuncios ni código) y gana el más
   largo de los dos. Tope LECTURA_COMPLETO_MAX_ letras (se corta en un párrafo); en su idioma (no se traduce: el título y
   la bajada ya van en español). Menos de LECTURA_COMPLETO_MIN_ letras = sin texto completo (la pieza lo dice y queda el
   resumen). Nunca lanza; devuelve cuántas piezas quedaron con su texto completo. */
var LECTURA_COMPLETO_MAX_ = 25000, LECTURA_COMPLETO_MIN_ = 500, LECTURA_COMPLETO_FEED_ = 1500;
var LECTURA_BASURA_RX_ = /^(share|shares|compartir|tweet|subscribe|suscr[ií]bete|sign up|log ?in|follow (us|me)|advertisement|publicidad|anuncio|sponsored|patrocinado|related( posts| articles| stories)?|art[ií]culos relacionados|read more|leer m[aá]s|sigue leyendo|continue reading|keep reading|click here|haz clic|copyright|©|all rights reserved|todos los derechos|the post .* appeared first on|this (post|article) (first )?appeared|we use cookies|usamos cookies|cookies?\b|thanks for reading|gracias por leer|leave a (comment|reply)|deja un comentario|comments?\b|comentarios?\b|tags?:|etiquetas:|posted in|filed under|share this|photo:|image:|credit:)/i;
var LECTURA_CORTADO_RX_ = /(\[\s*(…|\.\.\.)\s*\]|read more|continue reading|keep reading|sigue leyendo|leer m[aá]s|seguir leyendo)\s*[»›→.]*\s*$/i;
/* Los párrafos de un trozo de HTML del feed: { ps, cortado } (cortado = termina en «Continue reading», «[…]»…). */
function lecturaParrafosHtml_(html) {
  var ps = lecturaLimpio_(html, true).split('\n\n').filter(Boolean);
  var cortado = ps.slice(-2).some(function (p) { return LECTURA_CORTADO_RX_.test(p); }) || /\bclass\s*=\s*["'][^"']*\bmore-link\b/i.test(String(html || ''));
  return { ps: lecturaFiltrar_(ps), cortado: cortado };
}
/* Fuera lo que no es el artículo: renglones cortos de botones, pies y avisos, direcciones sueltas y repetidos. */
function lecturaFiltrar_(ps) {
  var vistos = {};
  return ps.filter(function (p) {
    if (p.length < 200 && LECTURA_BASURA_RX_.test(p)) return false;
    if (/^(https?:\/\/|www\.)\S+$/i.test(p) || /^[·\s\W]*$/.test(p)) return false;
    var k = p.toLowerCase(); if (vistos[k]) return false; vistos[k] = 1;
    return true;
  });
}
/* Párrafos → texto (separados por una línea en blanco), hasta LECTURA_COMPLETO_MAX_ letras: se corta en un párrafo. */
function lecturaJuntar_(ps) {
  var out = [], n = 0;
  for (var i = 0; i < ps.length; i++) {
    if (n + ps[i].length > LECTURA_COMPLETO_MAX_) { if (!out.length) out.push(ps[i].slice(0, LECTURA_COMPLETO_MAX_ - 1).replace(/\s+\S*$/, '') + '…'); else out.push('[Texto recortado: sigue en la fuente.]'); break; }
    out.push(ps[i]); n += ps[i].length + 2;
  }
  return out.join('\n\n');
}
/* El cuerpo principal de una página (algo como «readability», sin DOM): se quitan scripts, estilos, menús, pies, barras,
   formularios, figuras y código; se juntan los bloques de texto (<p>, <h2>–<h4>, <li>, <blockquote>) que están cerca uno
   del otro y gana el grupo con más texto (el que cae dentro de <article> o del cuerpo marcado, con ventaja); lo que viene
   después de los comentarios no cuenta. Bloques con muchos enlaces (menús, «relacionados») no entran. Texto o ''. */
function lecturaCuerpo_(html) {
  var h = String(html || '').slice(0, 800000), b = /<body\b[^>]*>/i.exec(h);
  if (b) h = h.slice(b.index);
  h = h.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|svg|iframe|template|form|nav|footer|aside|button|select|pre|figure|header)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ');
  var reg = /<[a-z]+\b[^>]*(?:itemprop\s*=\s*["']articleBody["']|class\s*=\s*["'][^"']*\b(?:entry-content|post-content|article-body|article__body|articleBody|story-body|post-body|available-content|body-markup|c-entry-content|article-content|post__content|blog-post|rich-text|prose)\b)[^>]*>/i.exec(h);
  var ini = reg ? reg.index : h.search(/<article\b/i);
  var corte = h.search(/<[a-z]+\b[^>]*\bid\s*=\s*["'](?:comments|disqus_thread|respond|comments-section|comment-section)["']|<[a-z]+\b[^>]*\bclass\s*=\s*["'][^"']*\b(?:comments-area|comment-list|commentlist|comments-section)\b/i);
  if (!/<\/p\s*>/i.test(h) && (h.match(/<p\b/gi) || []).length > 2) h = h.replace(/<p\b([^>]*)>/gi, '</p><p$1>').replace(/<\/body\s*>/i, '</p></body>');   // HTML viejo: <p> sin cerrar
  var rx = /<(p|h[2-4]|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi, m, bloques = [];
  while ((m = rx.exec(h)) && bloques.length < 3000) {
    var inner = m[2], txt = lecturaLimpio_(inner, true); if (!txt) continue;
    var plano = txt.replace(/\s+/g, ' '), enl = 0, tipo = m[1].toLowerCase();
    (inner.match(/<a\b[^>]*>[\s\S]*?<\/a\s*>/gi) || []).forEach(function (a) { enl += lecturaLimpio_(a, false).length; });
    if (enl / Math.max(1, plano.length) > (tipo === 'li' ? 0.3 : 0.5)) continue;
    bloques.push({ i: m.index, f: rx.lastIndex, tipo: tipo, ps: txt.split('\n\n'), n: plano.length });
  }
  if (corte > 0 && corte > ini) {
    var antes = bloques.filter(function (x) { return x.i < corte; });
    if (antes.reduce(function (s, x) { return s + x.n; }, 0) >= LECTURA_COMPLETO_MIN_) bloques = antes;
  }
  var grupos = [], g = null;
  bloques.forEach(function (x) {
    if (!g || x.i - g.f > 6000) { g = { f: x.f, bl: [], pts: 0, dentro: ini >= 0 && x.i >= ini }; grupos.push(g); }
    g.bl.push(x); g.f = x.f;
    if (x.n >= 40) g.pts += x.tipo === 'li' ? x.n / 2 : x.n;
  });
  var mejor = null;
  grupos.forEach(function (x) { var p = x.pts * (x.dentro ? 1.5 : 1); if (!mejor || p > mejor.p) mejor = { g: x, p: p }; });
  if (!mejor || !mejor.g.pts) return '';
  /* Un subtítulo como «More articles», «Related», «Community» o «Comments» cierra el artículo (si ya hay texto). */
  var ps = [], n = 0;
  mejor.g.bl.some(function (x) {
    if (n >= LECTURA_COMPLETO_MIN_ && x.n < 80 && LECTURA_FIN_RX_.test(x.ps[0] || '')) return true;
    ps = ps.concat(x.ps); n += x.n; return false;
  });
  return lecturaJuntar_(lecturaRecortarCola_(lecturaFiltrar_(ps)));
}
var LECTURA_FIN_RX_ = /^(more (articles|posts|stories|from)|related|recommended|read next|up next|you (may|might) also like|popular|trending|community|comments?|discussion|art[ií]culos relacionados|m[aá]s (art[ií]culos|noticias|de)|te puede interesar|tambi[eé]n te puede|comentarios?|lo m[aá]s le[ií]do)\b/i;
/* Al final de una página suelen quedar renglones sueltos (titulares de otras notas, «+1», «Sign up to comment»): se
   quitan los últimos párrafos cortos que no terminan como una frase. */
function lecturaRecortarCola_(ps) {
  ps = ps.slice();
  while (ps.length > 1 && ps[ps.length - 1].length < 90 && !/[.!?…»”"):]$/.test(ps[ps.length - 1])) ps.pop();
  return ps;
}
function lecturaCompletos_(temas) {
  var piezas = []; (temas || []).forEach(function (t) { (t.piezas || []).forEach(function (p) { piezas.push(p); }); });
  piezas = piezas.slice(0, 48);
  var falta = [];
  piezas.forEach(function (p) {
    p.completo = ''; p.origen = '';
    var f = { ps: [], cortado: true }; try { if (p.html) f = lecturaParrafosHtml_(p.html); } catch (e) {}
    var tf = lecturaJuntar_(f.ps);
    if (tf.length >= LECTURA_COMPLETO_FEED_ && !f.cortado) { p.completo = tf; p.origen = 'feed'; return; }
    p.feed0 = f.cortado ? '' : tf;
    if (lecturaUrlOk_(p.enlace)) falta.push(p);
    else if (p.feed0.length >= LECTURA_COMPLETO_MIN_) { p.completo = p.feed0; p.origen = 'feed'; }
  });
  if (falta.length) {
    var op = function (u) { var o = { muteHttpExceptions: true, followRedirects: true, headers: { Accept: 'text/html,application/xhtml+xml' } }; if (u) o.url = u; return o; };
    var rs = null; try { rs = ufAll_(falta.map(function (p) { return op(p.enlace); })); } catch (e) { rs = null; }
    falta.forEach(function (p, i) {
      var r = rs ? rs[i] : null, html = '';
      if (!rs) { try { r = uf_(p.enlace, op()); } catch (e) { r = null; } }
      try { if (r && r.getResponseCode() === 200) html = r.getContentText(); } catch (e) { html = ''; }
      p.pagina0 = html.slice(0, 200000);   // lecturaFotos_ busca ahí og:image sin bajarla otra vez
      var tp = ''; try { tp = html ? lecturaCuerpo_(html) : ''; } catch (e) { tp = ''; }
      var mejor = tp.length > p.feed0.length ? tp : p.feed0;
      if (mejor.length >= LECTURA_COMPLETO_MIN_) { p.completo = mejor; p.origen = mejor === tp ? 'pagina' : 'feed'; }
      delete p.feed0;
    });
  }
  piezas.forEach(function (p) { delete p.html; delete p.feed0; });
  return piezas.filter(function (p) { return p.completo; }).length;
}

/* Baja los feeds de golpe (ufAll_); si uno tumba el lote, uno por uno. Nunca lanza: cada fuente dice si salió. */
function lecturaBajar_(fuentes) {
  var op = function (u) { var o = { muteHttpExceptions: true, followRedirects: true, headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5' } }; if (u) o.url = u; return o; };
  var rs = null;
  try { rs = fuentes.length ? ufAll_(fuentes.map(function (f) { return op(f.url); })) : []; } catch (e) { rs = null; }
  return fuentes.map(function (f, i) {
    var r = rs && rs[i];
    if (!r) { try { r = uf_(f.url, op()); } catch (e) { return { fuente: f, ok: false, error: String(e && e.message || e).slice(0, 120), items: [] }; } }
    var code = r.getResponseCode(), txt = code === 200 ? r.getContentText() : '';
    if (code !== 200) return { fuente: f, ok: false, error: 'HTTP ' + code, items: [] };
    if (!lecturaEsFeed_(txt)) return { fuente: f, ok: false, error: 'no es RSS ni Atom', items: [] };
    return { fuente: f, ok: true, items: lecturaParsear_(txt, f.nombre) };
  });
}
/* Lo de los últimos 7 días (nada del futuro ni sin fecha), lo más nuevo primero y a lo mucho 8 por fuente. */
function lecturaRecientes_(items, ahora) {
  var desde = ahora - LECTURA_DIAS_ * 864e5, vistos = {};
  return items.filter(function (x) { return x.fecha >= desde && x.fecha <= ahora + 864e5; })
    .sort(function (a, b) { return b.fecha - a.fecha; })
    .filter(function (x) { var k = lecturaUrlNorm_(x.enlace); if (vistos[k]) return false; vistos[k] = 1; return true; });
}

/* ── Un solo pase de resumen por tema ── */
var LECTURA_PROMPT_ = {
  rol: 'Editor de la «Lectura de la semana» de Juan, que la lee en su Kindle el fin de semana.',
  tarea: 'De la lista numerada de piezas de esta semana sobre un tema, elige las mejores y resume cada una en español simple.',
  pasos: ['Lee el tema y su enfoque.', 'Elige hasta el número de piezas que se pide: lo más útil, nuevo o profundo; nada repetido ni promocional.',
    'Por cada una: un título claro en español, una bajada (una sola frase de 8 a 20 palabras que diga por qué importa) y un resumen de 3 a 5 líneas que diga qué cuenta y por qué le sirve a Juan.'],
  restricciones: ['Usa solo lo que dice la lista: no inventes datos, cifras ni nombres.', 'No escribas enlaces: el número basta.',
    'Descarta notas de versión o de cambios (por ejemplo «Release: paquete 0.1a0»), piezas que son sobre todo código o un tutorial de programación, y propaganda.',
    'Si nada vale la pena, devuelve la lista vacía.', 'Español simple, frases cortas, sin jerga.'],
  formato_de_respuesta: 'Solo JSON, sin markdown: {"piezas":[{"n":<número de la lista>,"titulo":"…","bajada":"…","resumen":"…"}]}'
};
function lecturaModelo_() { return lecturaProp_('LECTURA_MODELO') || (typeof creatorEscalonModelo_ === 'function' ? creatorEscalonModelo_(0) : 'claude-haiku-5-5'); }
function lecturaResumir_(tema, cands) {
  var max = Math.max(1, Math.min(8, Number(tema.piezas) || LECTURA_PIEZAS_));
  var lista = cands.map(function (x, i) {
    return '[' + (i + 1) + '] ' + x.fuente + ' · ' + new Date(x.fecha).toISOString().slice(0, 10) + ' · ' + x.titulo + (x.texto ? '\n' + x.texto.slice(0, 500) : '');
  }).join('\n\n');
  var user = 'TEMA: ' + tema.nombre + '\nENFOQUE: ' + (tema.enfoque || '') + '\nPIEZAS A ELEGIR: hasta ' + max + '\n\nLISTA:\n' + lista;
  var out = '', j = null;
  try { out = String(claude_(lecturaModelo_(), 1800, JSON.stringify(LECTURA_PROMPT_), user, null) || ''); } catch (e) { console.error('lecturaResumir_: ' + e); }
  try { var m = /\{[\s\S]*\}/.exec(out); j = m ? JSON.parse(m[0]) : null; } catch (e) { j = null; }
  var usados = {}, piezas = [];
  ((j && Array.isArray(j.piezas)) ? j.piezas : []).forEach(function (p) {
    var n = Math.round(Number(p && p.n)), x = cands[n - 1];
    if (!x || usados[n] || piezas.length >= max) return;
    usados[n] = 1;
    piezas.push(lecturaPiezaDe_(x, { titulo: lecturaTexto_(p.titulo).slice(0, 200) || x.titulo, bajada: lecturaTexto_(p.bajada).slice(0, 200), resumen: lecturaTexto_(p.resumen).slice(0, 900) }));
  });
  if (j) return { piezas: piezas, ia: true };
  /* Sin respuesta del modelo: lo más nuevo con su propia entradilla, para que el documento salga igual. */
  return { ia: false, piezas: cands.slice(0, max).map(function (x) { return lecturaPiezaDe_(x); }) };
}
/* Una pieza elegida: lo del modelo (título, bajada, resumen) o, sin él, lo del feed; el enlace, la fuente, la fecha, la
   foto y el cuerpo del feed (html, para el texto completo) salen siempre del feed. */
function lecturaPiezaDe_(x, m) {
  m = m || {};
  return { titulo: m.titulo || x.titulo, bajada: m.bajada || '', resumen: m.resumen !== undefined ? m.resumen : x.texto.slice(0, 400), fuente: x.fuente, fecha: x.fecha, enlace: x.enlace, foto: x.foto || '', html: x.html || '' };
}

/* ── Armar ── opc: { sinIA (sin resumen, para probar fuentes gratis), sinFotos (sin buscar fotos), sinCompleto (sin el
   texto completo), ahora (ms) } */
function lecturaArmar_(opc) {
  opc = opc || {};
  try { cupoFuncion_('lectura'); } catch (e) {}
  var ahora = Number(opc.ahora) || Date.now(), c = lecturaCfg_(), temas = [];
  c.temas.slice(0, LECTURA_MAX_TEMAS_).forEach(function (t) {
    var bajadas = lecturaBajar_(t.fuentes.slice(0, LECTURA_MAX_FUENTES_)), listas = [];
    var fuentes = bajadas.map(function (b) {
      var rec = lecturaRecientes_(b.items, ahora), limpias = rec.filter(function (x) { return !lecturaEsRuido_(x); }).slice(0, LECTURA_POR_FUENTE_);
      listas.push(limpias);
      return { nombre: b.fuente.nombre, url: b.fuente.url, ok: b.ok, items: b.items.length, recientes: limpias.length, ruido: rec.length - rec.filter(function (x) { return !lecturaEsRuido_(x); }).length, error: b.error || '' };
    });
    var cands = lecturaMezclar_(listas, LECTURA_CANDIDATAS_);
    var r = !cands.length ? { piezas: [], ia: false } : opc.sinIA ? { piezas: cands.slice(0, Number(t.piezas) || LECTURA_PIEZAS_).map(function (x) { return lecturaPiezaDe_(x); }), ia: false } : lecturaResumir_(t, cands);
    temas.push({ id: t.id, nombre: t.nombre, piezas: r.piezas, ia: r.ia, candidatas: cands.length, fuentes: fuentes });
  });
  var fecha = new Date(ahora), completos = 0;
  if (!opc.sinCompleto) { try { completos = lecturaCompletos_(temas); } catch (e) { console.error('lecturaCompletos_: ' + e); } }
  temas.forEach(function (t) { t.piezas.forEach(function (p) { delete p.html; }); });
  var fotos = opc.sinFotos ? 0 : lecturaFotos_(temas);
  temas.forEach(function (t) { t.piezas.forEach(function (p) { delete p.pagina0; }); });
  return { ok: true, ahora: ahora, fotos: fotos, completos: completos, fecha: lecturaFechaLarga_(fecha), corta: lecturaFechaCorta_(fecha), semana: lecturaSemana_(fecha), temas: temas,
    piezas: temas.reduce(function (n, t) { return n + t.piezas.length; }, 0), html: lecturaHtml_(temas, fecha) };
}
/* Lo que devuelve el robot lectura_armar: conteos y títulos, sin el documento. */
function lecturaResumenCorto_(r) {
  return { ok: r.ok, fecha: r.fecha, piezas: r.piezas, fotos: r.fotos || 0, completos: r.completos || 0, tamano: r.html.length, temas: r.temas.map(function (t) {
    return { tema: t.nombre, piezas: t.piezas.length, con_foto: t.piezas.filter(function (p) { return p.fw; }).length, con_texto_completo: t.piezas.filter(function (p) { return p.completo; }).length, candidatas: t.candidatas, resumido: t.ia,
      titulos: t.piezas.map(function (p) { return p.titulo + ' · ' + p.fuente + (p.completo ? ' · texto completo ' + p.completo.length + ' letras (' + p.origen + ')' : ' · sin texto completo'); }),
      fuentes: t.fuentes.map(function (f) { return { nombre: f.nombre, ok: f.ok, items: f.items, recientes: f.recientes, notas_de_version: f.ruido || 0, error: f.error }; }) };
  }) };
}

/* ── El documento para el Kindle: HTML simple (letra, títulos, enlaces), sin imágenes ni scripts ── */
function lecturaEsc_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function lecturaFechaLarga_(d) { var p = Utilities.formatDate(d, LECTURA_ZONA_, 'd|M|yyyy').split('|'); return p[0] + ' de ' + LECTURA_MESES_[Number(p[1]) - 1] + ' de ' + p[2]; }
function lecturaFechaCorta_(d) { var p = Utilities.formatDate(d, LECTURA_ZONA_, 'd|M|yyyy').split('|'); return p[0] + '-' + LECTURA_MESES_[Number(p[1]) - 1].slice(0, 3) + '-' + p[2]; }
function lecturaHtml_(temas, fecha) {
  var desde = new Date(fecha.getTime() - (LECTURA_DIAS_ - 1) * 864e5), titulo = 'Lectura de la semana · ' + lecturaFechaCorta_(fecha);
  var h = ['<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>' + lecturaEsc_(titulo) + '</title>',
    '<style>body{font-family:Georgia,serif;line-height:1.5;margin:0 4%}h1{font-size:1.6em;margin:.6em 0 .2em}h2{font-size:1.3em;border-bottom:1px solid #000;padding-bottom:.2em;page-break-before:always}',
    'h2.primero{page-break-before:auto}h3{font-size:1.05em;margin:1.2em 0 .2em}p{margin:.3em 0}.f{font-size:.85em;font-style:italic}.nada{font-style:italic}a{color:#000}</style></head><body>',
    '<h1>Lectura de la semana</h1><p class="f">Del ' + lecturaEsc_(lecturaFechaLarga_(desde)) + ' al ' + lecturaEsc_(lecturaFechaLarga_(fecha)) + ' · hecha por Alma</p>',
    '<h2 class="primero">Índice</h2><ol>'];
  temas.forEach(function (t) { h.push('<li><a href="#t-' + lecturaEsc_(t.id) + '">' + lecturaEsc_(t.nombre) + '</a> (' + t.piezas.length + ')</li>'); });
  h.push('</ol>');
  temas.forEach(function (t) {
    h.push('<h2 id="t-' + lecturaEsc_(t.id) + '">' + lecturaEsc_(t.nombre) + '</h2>');
    if (!t.piezas.length) h.push('<p class="nada">Esta semana no hubo nada nuevo en sus fuentes.</p>');
    t.piezas.forEach(function (p) {
      h.push('<h3>' + lecturaEsc_(p.titulo) + '</h3><p class="f">' + lecturaEsc_(p.fuente) + ' · ' + lecturaEsc_(lecturaFechaLarga_(new Date(p.fecha))) + '</p>');
      if (p.resumen) h.push('<p>' + lecturaEsc_(p.resumen) + '</p>');
      if (/^https?:\/\//i.test(p.enlace)) h.push('<p><a href="' + lecturaEsc_(p.enlace) + '">Leer completo</a></p>');
    });
  });
  h.push('</body></html>');
  return h.join('\n');
}

/* ── Enviar ── arma, GUARDA para el Kindle (tablero y EPUB) y, solo con LECTURA_CORREO = si y KINDLE_EMAIL, manda el
   .html a Amazon. LECTURA_ULTIMA: «lista» (guardada para el Kindle), «enviada» (guardada y por correo), «sin enviar»
   (ninguna fuente trajo nada) o «error». */
function lecturaEnviar_(opc) {
  opc = opc || {};
  var correo = lecturaCorreo_(), para = correo ? lecturaKindle_() : '', P = PropertiesService.getScriptProperties();
  var anota = function (o) { o.ts = new Date().toISOString(); try { P.setProperty('LECTURA_ULTIMA', JSON.stringify(o)); } catch (e) {} };
  var r = lecturaArmar_(opc);
  if (!r.piezas) { anota({ estado: 'sin enviar', motivo: 'ninguna fuente trajo nada de la semana', semana: r.semana }); return { ok: false, enviado: false, error: 'Ninguna fuente trajo nada de la semana.', resumen: lecturaResumenCorto_(r) }; }
  var g = lecturaGuardarDoc_(r), o = lecturaResumenCorto_(r);
  o.guardada = g.ok; o.version = g.version || ''; o.correo = correo; o.enviado = false;
  if (!g.ok) o.error_guardar = g.error;
  var aviso = '';
  if (correo && !para) aviso = lecturaProp_('KINDLE_EMAIL') ? 'KINDLE_EMAIL no es un correo de Kindle (…@kindle.com).' : 'Falta KINDLE_EMAIL: el correo de Send-to-Kindle de Juan va en las Propiedades del script o en Ajustes → Llaves.';
  if (correo && para) {
    var nombre = 'Lectura de la semana · ' + r.corta + '.html';
    var texto = acortarEnTexto_('Lectura de la semana del ' + r.fecha + ': ' + r.piezas + ' piezas en ' + r.temas.length + ' temas. Va adjunta para el Kindle.', 'correo');
    try { GmailApp.sendEmail(para, 'Lectura de la semana · ' + r.corta, texto, { name: 'Alma', attachments: [Utilities.newBlob(r.html, 'text/html', nombre)] }); o.enviado = true; o.archivo = nombre; }
    catch (e) { aviso = 'No salió el correo: ' + String(e).slice(0, 200); }
  }
  if (aviso) { o.aviso = aviso; console.error('Lectura de la semana: ' + aviso); }
  if (!g.ok && !o.enviado) { anota({ estado: 'error', motivo: String(g.error || aviso).slice(0, 200), semana: r.semana }); o.ok = false; o.error = g.error || aviso; return o; }
  anota({ estado: o.enviado ? 'enviada' : 'lista', semana: r.semana, piezas: r.piezas, version: o.version, archivo: o.archivo || '', motivo: aviso });
  o.ok = true;
  return o;
}

/* ── Guardar la Lectura para el Kindle ── un JSON en el Drive del Hub (privado; textos de fuentes públicas) con lo que
   el tablero dibuja y el EPUB lleva: temas → piezas { titulo, bajada, resumen, fuente, fecha, enlace, foto, fw, fh,
   completo (cuántas letras tiene su texto completo; 0 = no se pudo traer) }. Los textos completos van en OTRO JSON del
   Drive ({ "tema.pieza": texto }, su id en doc.textos): la edición queda chica y cabe en la caché; el texto de una pieza
   se lee solo al abrir «Leer completo» (lecturaTextoDe_) y para el EPUB (lecturaTextos_).
   LECTURA_DOC = { id, version, corta, semana, n } es la de esta semana (la versión = la hora en que se armó, 14 cifras
   UTC; n = su número de edición). Ronda 8: la anterior ya NO va a la papelera: queda en el archivo (lecturaArchivar_);
   solo la misma semana armada otra vez reemplaza la suya (mismo número). */
var LECTURA_DOC_MEMO_ = null;
function lecturaVersion_(ts) { return new Date(ts).toISOString().replace(/\D/g, '').slice(0, 14); }
function lecturaGuardarDoc_(r) {
  var ts = Date.now(), version = lecturaVersion_(ts), desde = new Date(Number(r.ahora || ts) - (LECTURA_DIAS_ - 1) * 864e5);
  var idx = lecturaIndice_(), misma = idx.filter(function (e) { return e.semana === r.semana; })[0];
  while (idx.some(function (e) { return e.version === version; })) { ts += 1000; version = lecturaVersion_(ts); }   // dos en el mismo segundo: versiones distintas
  var n = misma ? misma.n : idx.reduce(function (m, e) { return Math.max(m, Number(e.n) || 0); }, 0) + 1;
  var textos = {}, nt = 0, idT = '';
  r.temas.forEach(function (t, i) { t.piezas.forEach(function (p, j) { var c = lecturaLimpio_(p.completo || '', true).slice(0, LECTURA_COMPLETO_MAX_ + 100); if (c.length >= LECTURA_COMPLETO_MIN_) { textos[i + '.' + j] = c; nt++; } }); });
  if (nt) { try { idT = DriveApp.createFile('Lectura · textos completos · ' + r.corta + ' (Kindle).json', JSON.stringify(textos), 'application/json').getId(); } catch (e) { idT = ''; console.error('lecturaGuardarDoc_ textos: ' + e); } }
  var doc = { v: 3, version: version, ts: ts, n: n, semana: r.semana, fecha: r.fecha, corta: r.corta, desde: lecturaFechaLarga_(desde), textos: idT,
    temas: r.temas.map(function (t, i) { return { id: t.id, nombre: t.nombre, piezas: t.piezas.map(function (p, j) {
      var q = { titulo: p.titulo, bajada: p.bajada || '', resumen: p.resumen, fuente: p.fuente, fecha: p.fecha, enlace: lecturaUrlOk_(p.enlace) ? p.enlace : '', completo: idT && textos[i + '.' + j] ? textos[i + '.' + j].length : 0 };
      if (p.fw && p.fh && lecturaFotoOk_(p.foto)) { q.foto = p.foto; q.fw = p.fw; q.fh = p.fh; }
      return q;
    }) }; }) };
  var txt = JSON.stringify(doc), P = PropertiesService.getScriptProperties(), f;
  try { f = DriveApp.createFile('Lectura de la semana · ' + r.corta + ' (Kindle).json', txt, 'application/json'); }
  catch (e) { return { ok: false, error: 'No pude guardar la Lectura en el Drive del Hub: ' + String(e).slice(0, 160) }; }
  P.setProperty('LECTURA_DOC', JSON.stringify({ id: f.getId(), version: version, corta: r.corta, semana: r.semana, n: n }));
  var a = lecturaArchivar_(idx, doc, f.getId(), textos);
  if (misma && misma.id && misma.id !== f.getId()) { [misma.id, misma.textos].forEach(function (x) { if (x) { try { DriveApp.getFileById(x).setTrashed(true); } catch (e) {} } }); }
  LECTURA_DOC_MEMO_ = doc;
  if (idT) { LECTURA_TEXTOS_MEMO_[version] = textos; Object.keys(textos).forEach(function (k) { lecturaCacheTexto_(version, k, textos[k]); }); }
  try { if (txt.length < 95000) CacheService.getScriptCache().put('lectura_doc_' + version, txt, 21600); } catch (e) {}
  var o = { ok: true, version: version, n: n, textos_completos: idT ? nt : 0 };
  if (!a.ok) o.aviso_archivo = a.error;
  return o;
}
/* ── Los textos completos de una edición guardada ── */
var LECTURA_TEXTOS_MEMO_ = {};
function lecturaCacheTexto_(version, k, t) { try { if (t.length < 90000) CacheService.getScriptCache().put('lectura_c_' + version + '_' + k.replace('.', '_'), t, 21600); } catch (e) {} }
/* Todos: { "tema.pieza": texto } (memoria → Drive). {} si la edición no tiene. */
function lecturaTextos_(d) {
  if (!d || !d.textos || !/^\d{14}$/.test(String(d.version))) return {};
  var v = String(d.version);
  if (LECTURA_TEXTOS_MEMO_[v]) return LECTURA_TEXTOS_MEMO_[v];
  var m = lecturaDriveLeer_(d.textos);
  m = m && typeof m === 'object' && !Array.isArray(m) ? m : {};
  Object.keys(m).forEach(function (k) { if (typeof m[k] === 'string') lecturaCacheTexto_(v, k, m[k]); });
  return (LECTURA_TEXTOS_MEMO_[v] = m);
}
/* El de una pieza (caché 6 h → todos): texto o ''. Para «Leer completo» (kmLectura_). */
function lecturaTextoDe_(d, t, p) {
  if (!d || !d.textos || !/^\d{14}$/.test(String(d.version))) return '';
  var c = null; try { c = CacheService.getScriptCache().get('lectura_c_' + d.version + '_' + Number(t) + '_' + Number(p)); } catch (e) { c = null; }
  if (typeof c === 'string' && c) return c;
  return String(lecturaTextos_(d)[Number(t) + '.' + Number(p)] || '');
}
function lecturaDocInfo_() { try { var i = JSON.parse(lecturaProp_('LECTURA_DOC') || 'null'); return i && i.id && /^\d{14}$/.test(String(i.version)) ? i : null; } catch (e) { return null; } }

/* ── El archivo de ediciones (Ronda 8 · Revista: «poder leer newsletters anteriores: ir hacia atrás y buscar información») ──
   Cada edición sigue en su JSON del Drive del Hub y el archivo guarda dos índices, también en el Drive (privados), cuyos
   ids van en LECTURA_ARCHIVO = { indice, busqueda }:
   · indice: [{ n, version, id (su JSON), semana, ts, piezas, temas: [nombres], titulares: [3], portada: [tema, pieza] |
     null }], la más nueva primero, hasta LECTURA_ARCHIVO_MAX_ (las más viejas se van a la papelera);
   · busqueda: [[n, tema, pieza, título, texto sin tildes ni mayúsculas (título, bajada, resumen, fuente y tema)], …].
   Nada de esto va al repo. La primera vez, la Lectura guardada de antes entra como la edición 1 (lecturaMigrar_). */
var LECTURA_ARCHIVO_MAX_ = 160, LECTURA_INDICE_MEMO_ = null, LECTURA_BUSQUEDA_MEMO_ = null, LECTURA_EDICIONES_MEMO_ = {};
function lecturaArchivoIds_() { try { var a = JSON.parse(lecturaProp_('LECTURA_ARCHIVO') || 'null'); return a && typeof a === 'object' ? a : {}; } catch (e) { return {}; } }
function lecturaDriveLeer_(id) { try { return JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8')); } catch (e) { console.error('lecturaDriveLeer_: ' + e); return null; } }
function lecturaDriveEscribir_(id, nombre, txt) {
  if (id) { try { DriveApp.getFileById(id).setContent(txt); return id; } catch (e) {} }
  return DriveApp.createFile(nombre, txt, 'application/json').getId();
}
function lecturaCacheJson_(clave, txt) { try { var c = CacheService.getScriptCache(); if (txt.length < 95000) c.put(clave, txt, 21600); else c.remove(clave); } catch (e) {} }
function lecturaIndice_() {
  if (LECTURA_INDICE_MEMO_) return LECTURA_INDICE_MEMO_;
  var ids = lecturaArchivoIds_(), l = null;
  try { var c = CacheService.getScriptCache().get('lectura_indice'); if (c) l = JSON.parse(c); } catch (e) { l = null; }
  if (!Array.isArray(l) && ids.indice) { l = lecturaDriveLeer_(ids.indice); if (Array.isArray(l)) lecturaCacheJson_('lectura_indice', JSON.stringify(l)); }
  if (!Array.isArray(l)) l = ids.indice ? [] : lecturaMigrar_();
  return (LECTURA_INDICE_MEMO_ = l);
}
function lecturaBusqueda_() {
  if (LECTURA_BUSQUEDA_MEMO_) return LECTURA_BUSQUEDA_MEMO_;
  var ids = lecturaArchivoIds_(), l = null;
  try { var c = CacheService.getScriptCache().get('lectura_busqueda'); if (c) l = JSON.parse(c); } catch (e) { l = null; }
  if (!Array.isArray(l) && ids.busqueda) { l = lecturaDriveLeer_(ids.busqueda); if (Array.isArray(l)) lecturaCacheJson_('lectura_busqueda', JSON.stringify(l)); }
  return (LECTURA_BUSQUEDA_MEMO_ = Array.isArray(l) ? l : []);
}
function lecturaArchivoGuardar_(indice, busqueda) {
  var ids = lecturaArchivoIds_(), ti = JSON.stringify(indice), tb = JSON.stringify(busqueda);
  ids.indice = lecturaDriveEscribir_(ids.indice, 'Lectura · archivo de ediciones (Kindle).json', ti);
  ids.busqueda = lecturaDriveEscribir_(ids.busqueda, 'Lectura · búsqueda (Kindle).json', tb);
  PropertiesService.getScriptProperties().setProperty('LECTURA_ARCHIVO', JSON.stringify({ indice: ids.indice, busqueda: ids.busqueda }));
  LECTURA_INDICE_MEMO_ = indice; LECTURA_BUSQUEDA_MEMO_ = busqueda;
  lecturaCacheJson_('lectura_indice', ti); lecturaCacheJson_('lectura_busqueda', tb);
}
/* La entrada del índice y las filas de búsqueda de una edición. */
function lecturaEntrada_(d, id) {
  var tit = [], portada = null, piezas = 0;
  (d.temas || []).forEach(function (t, i) { (t.piezas || []).forEach(function (q, j) { piezas++; if (j === 0 && tit.length < 3) tit.push(String(q.titulo || '').slice(0, 140)); if (!portada && q.fw && q.foto) portada = [i, j]; }); });
  if (tit.length < 3) (d.temas || []).forEach(function (t) { (t.piezas || []).slice(1).forEach(function (q) { if (tit.length < 3) tit.push(String(q.titulo || '').slice(0, 140)); }); });
  var e = { n: Number(d.n) || 1, version: String(d.version), id: id, semana: d.semana || '', ts: Number(d.ts) || 0, piezas: piezas,
    temas: (d.temas || []).map(function (t) { return String(t.nombre || '').slice(0, 60); }), titulares: tit, portada: portada };
  if (d.textos) e.textos = String(d.textos);
  return e;
}
/* Las filas de búsqueda de una edición: título, bajada, resumen, fuente y tema y, del texto completo (textos), sus
   palabras distintas de 3 letras o más que no estén ya (en el orden en que aparecen, hasta 3000 letras por pieza). */
var LECTURA_BUSCA_TEXTO_ = 3000;
function lecturaBuscables_(d, textos) {
  var l = [];
  (d.temas || []).forEach(function (t, i) { (t.piezas || []).forEach(function (q, j) {
    var base = lecturaNorm_(lecturaLimpio_([q.titulo, q.bajada, q.resumen, q.fuente, t.nombre].join(' '), false)).slice(0, 1200), mas = '', ya = {};
    (' ' + base + ' ').split(' ').forEach(function (w) { ya[w] = 1; });
    var c = textos && textos[i + '.' + j];
    if (c) lecturaNorm_(c).split(' ').some(function (w) { if (w.length < 3 || ya[w]) return false; ya[w] = 1; if (mas.length + w.length + 1 > LECTURA_BUSCA_TEXTO_) return true; mas += ' ' + w; return false; });
    l.push([Number(d.n) || 1, i, j, lecturaLimpio_(q.titulo, false).slice(0, 200), base + mas]);
  }); });
  return l;
}
/* Pone una edición en el archivo (la misma semana o versión se reemplaza). Nunca lanza: { ok } o { ok: false, error }. */
function lecturaArchivar_(idx, d, id, textos) {
  try {
    var e = lecturaEntrada_(d, id), l = (idx || []).filter(function (x) { return x.semana !== e.semana && x.version !== e.version && x.n !== e.n; });
    l.unshift(e); l.sort(function (a, b) { return b.n - a.n; });
    var fuera = l.slice(LECTURA_ARCHIVO_MAX_); l = l.slice(0, LECTURA_ARCHIVO_MAX_);
    fuera.forEach(function (x) { [x.id, x.textos].forEach(function (y) { if (y) { try { DriveApp.getFileById(y).setTrashed(true); } catch (err) {} } }); });
    var vivos = {}; l.forEach(function (x) { vivos[x.n] = 1; });
    var b = lecturaBusqueda_().filter(function (x) { return vivos[x[0]] && x[0] !== e.n; }).concat(lecturaBuscables_(d, textos));
    lecturaArchivoGuardar_(l, b);
    return { ok: true, n: e.n };
  } catch (err) { console.error('lecturaArchivar_: ' + err); return { ok: false, error: 'No pude guardar el archivo de ediciones: ' + String(err).slice(0, 160) }; }
}
/* Antes de la Ronda 8 solo había una edición (LECTURA_DOC): entra como la 1. */
function lecturaMigrar_() {
  var i = lecturaDocInfo_(), d = i ? lecturaDoc_() : null;
  if (!d) return [];
  d.n = Number(d.n) || Number(i.n) || 1;
  var e = lecturaEntrada_(d, i.id);
  try { lecturaArchivoGuardar_([e], lecturaBuscables_(d)); } catch (err) { console.error('lecturaMigrar_: ' + err); }
  return [e];
}
/* Una edición por su versión (14 cifras) o por su número: la de esta semana sale de lecturaDoc_; las anteriores, de la
   memoria, la caché (6 h) o su JSON del Drive. null si no está en el archivo. */
function lecturaEdicion_(clave) {
  var porVersion = /^\d{14}$/.test(String(clave)), info = lecturaDocInfo_();
  var e = lecturaIndice_().filter(function (x) { return porVersion ? x.version === String(clave) : x.n === Number(clave); })[0];
  if (info && (porVersion ? info.version === String(clave) : e && e.version === info.version || !e && Number(info.n || 1) === Number(clave))) return lecturaDoc_();
  if (!e) return null;
  if (LECTURA_EDICIONES_MEMO_[e.version]) return LECTURA_EDICIONES_MEMO_[e.version];
  var txt = null; try { txt = CacheService.getScriptCache().get('lectura_doc_' + e.version); } catch (x) {}
  var d = null;
  if (txt) { try { d = JSON.parse(txt); } catch (x) { d = null; } }
  if (!d) { d = lecturaDriveLeer_(e.id); if (d) lecturaCacheJson_('lectura_doc_' + e.version, JSON.stringify(d)); }
  if (!d || !Array.isArray(d.temas)) return null;
  d.version = e.version; d.n = e.n;
  return (LECTURA_EDICIONES_MEMO_[e.version] = d);
}
/* Buscar en todas las ediciones: cada palabra (sin tildes ni mayúsculas, 2 letras o más, hasta 6) tiene que estar en el
   título, la bajada, el resumen, la fuente, el tema o el texto completo. Lo más nuevo primero; hasta 200. */
function lecturaBuscar_(q) {
  var palabras = lecturaNorm_(String(q == null ? '' : q).replace(/_/g, ' ')).split(' ').filter(function (w) { return w.length >= 2; }).slice(0, 6);
  var idx = lecturaIndice_(), por = {};
  idx.forEach(function (e) { por[e.n] = e; });
  if (!palabras.length) return { ok: true, palabras: [], ediciones: idx.length, total: 0, resultados: [] };
  var res = lecturaBusqueda_().filter(function (x) { var t = ' ' + x[4] + ' '; return por[x[0]] && palabras.every(function (w) { return t.indexOf(w) >= 0; }); });
  res.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1] || a[2] - b[2]; });
  return { ok: true, palabras: palabras, ediciones: idx.length, total: res.length, resultados: res.slice(0, 200).map(function (x) {
    var e = por[x[0]]; return { n: x[0], t: x[1], p: x[2], titulo: x[3], tema: (e.temas || [])[x[1]] || '', ts: e.ts, version: e.version };
  }) };
}
/* La dirección de la foto de una pieza de una edición guardada, para el Worker (GET /lectura/foto/…). Solo lo guardado. */
function lecturaFotoUrl_(version, t, p) {
  if (!/^\d{14}$/.test(String(version)) || !/^\d{1,2}$/.test(String(t)) || !/^\d{1,2}$/.test(String(p))) return { ok: false, estado: 404, error: 'Esa foto no existe.' };
  var d = null; try { d = lecturaEdicion_(String(version)); } catch (e) { d = null; }
  var tema = d && (d.temas || [])[Number(t)], q = tema && (tema.piezas || [])[Number(p)];
  return q && q.fw && lecturaFotoOk_(q.foto) ? { ok: true, url: q.foto } : { ok: false, estado: 404, error: 'Esa foto no existe.' };
}

/* La última Lectura guardada (o null): memoria → caché (6 h) → Drive. */
function lecturaDoc_() {
  var i = lecturaDocInfo_(); if (!i) return null;
  if (LECTURA_DOC_MEMO_ && LECTURA_DOC_MEMO_.version === i.version) return LECTURA_DOC_MEMO_;
  var txt = null, cache = null;
  try { cache = CacheService.getScriptCache(); txt = cache.get('lectura_doc_' + i.version); } catch (e) {}
  if (!txt) {
    try { txt = DriveApp.getFileById(i.id).getBlob().getDataAsString('UTF-8'); } catch (e) { console.error('lecturaDoc_: ' + e); return null; }
    try { if (cache && txt.length < 95000) cache.put('lectura_doc_' + i.version, txt, 21600); } catch (e) {}
  }
  var d = null; try { d = JSON.parse(txt); } catch (e) { return null; }
  if (!d || !Array.isArray(d.temas)) return null;
  d.version = i.version;
  if (!d.n && i.n) d.n = Number(i.n);
  return (LECTURA_DOC_MEMO_ = d);
}

/* ── El EPUB para KOReader (Worker GET /lectura.epub) ── tengo = la versión que el Kindle ya tiene: si es la misma, igual
   (el Worker contesta 304 y no se arma nada). Sin Lectura guardada, version vacía (204). */
function lecturaParaKindle_(tengo) {
  var d = lecturaDoc_();
  if (!d) return { ok: true, version: '' };
  var o = { ok: true, version: d.version, fecha: d.corta };
  if (tengo && tengo === d.version) { o.igual = true; return o; }
  var k = 'lectura_epub_' + d.version, b64 = lecturaCacheGrandeLeer_(k);
  if (!b64) {
    b64 = Utilities.base64Encode(lecturaEpub_(d).map(function (b) { return b > 127 ? b - 256 : b; }));
    lecturaCacheGrande_(k, b64);
  }
  o.epub = b64;
  return o;
}
/* Un texto de más de 100 KB en la caché (6 h): en trozos de 90 000 letras (hasta 40) y la cuenta en la clave misma. */
function lecturaCacheGrande_(k, t) {
  try {
    var c = CacheService.getScriptCache(), n = Math.ceil(t.length / 90000);
    if (n > 40) return;
    for (var i = 0; i < n; i++) c.put(k + '_' + i, t.slice(i * 90000, (i + 1) * 90000), 21600);
    c.put(k, 'trozos:' + n, 21600);
  } catch (e) {}
}
function lecturaCacheGrandeLeer_(k) {
  try {
    var c = CacheService.getScriptCache(), m = /^trozos:(\d+)$/.exec(String(c.get(k) || ''));
    if (!m) return null;
    var out = '';
    for (var i = 0; i < Number(m[1]); i++) { var x = c.get(k + '_' + i); if (typeof x !== 'string') return null; out += x; }
    return out;
  } catch (e) { return null; }
}
/* Texto seguro para XML: escapado y sin los caracteres de control que XML no acepta. */
function lecturaX_(s) { return lecturaEsc_(String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')); }
function lecturaUtf8_(s) {
  var b = []; s = String(s);
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i);
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) { var d2 = s.charCodeAt(i + 1); if (d2 >= 0xDC00 && d2 <= 0xDFFF) { c = 0x10000 + ((c - 0xD800) << 10) + (d2 - 0xDC00); i++; } }
    if (c >= 0xD800 && c <= 0xDFFF) c = 0xFFFD;
    if (c < 0x80) b.push(c);
    else if (c < 0x800) b.push(0xC0 | c >> 6, 0x80 | c & 63);
    else if (c < 0x10000) b.push(0xE0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63);
    else b.push(0xF0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63);
  }
  return b;
}
var LECTURA_CRC_ = null;
function lecturaCrc_(b) {
  if (!LECTURA_CRC_) { LECTURA_CRC_ = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; LECTURA_CRC_[n] = c >>> 0; } }
  var x = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) x = LECTURA_CRC_[(x ^ b[i]) & 255] ^ (x >>> 8);
  return (x ^ 0xFFFFFFFF) >>> 0;
}
/* Un zip SIN comprimir (método 0): el primero, mimetype, como pide EPUB. archivos: [[nombre, texto]] → bytes (0 a 255). */
function lecturaZip_(archivos, ts) {
  var d = new Date(ts), hora = (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1), dia = ((d.getUTCFullYear() - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate();
  var out = [], central = [], u16 = function (a, v) { a.push(v & 255, v >>> 8 & 255); }, u32 = function (a, v) { a.push(v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255); };
  archivos.forEach(function (f) {
    var nombre = lecturaUtf8_(f[0]), datos = lecturaUtf8_(f[1]), crc = lecturaCrc_(datos), pos = out.length, cab = [];
    u32(cab, 0x04034b50); u16(cab, 10); u16(cab, 0); u16(cab, 0); u16(cab, hora); u16(cab, dia); u32(cab, crc); u32(cab, datos.length); u32(cab, datos.length); u16(cab, nombre.length); u16(cab, 0);
    Array.prototype.push.apply(out, cab); Array.prototype.push.apply(out, nombre); for (var i = 0; i < datos.length; i++) out.push(datos[i]);
    var c = []; u32(c, 0x02014b50); u16(c, 20); u16(c, 10); u16(c, 0); u16(c, 0); u16(c, hora); u16(c, dia); u32(c, crc); u32(c, datos.length); u32(c, datos.length); u16(c, nombre.length); u16(c, 0); u16(c, 0); u16(c, 0); u16(c, 0); u32(c, 0); u32(c, pos);
    central.push(c.concat(nombre));
  });
  var ini = out.length, largo = 0;
  central.forEach(function (c) { largo += c.length; for (var i = 0; i < c.length; i++) out.push(c[i]); });
  var e = []; u32(e, 0x06054b50); u16(e, 0); u16(e, 0); u16(e, archivos.length); u16(e, archivos.length); u32(e, largo); u32(e, ini); u16(e, 0);
  return out.concat(e);
}
/* El libro: portada con el índice, un XHTML por tema, nav (EPUB 3) y toc.ncx (para lectores viejos), con cada pieza en
   el índice. Cada pieza: titular, fuente y fecha, bajada, el resumen y, debajo, su TEXTO COMPLETO (Juan, 30-nov-2026:
   «en lugar de un link, el texto de los artículos»); sin enlaces ni QR. Sin texto completo, lo dice en una línea. */
function lecturaEpub_(d) {
  var titulo = 'Lectura de la semana · ' + d.corta, x = lecturaX_, ts = Number(d.ts) || Date.now(), textos = {};
  try { textos = lecturaTextos_(d); } catch (e) { textos = {}; }
  var L = function (t) { return lecturaLimpio_(t, false); };
  var xhtml = function (t, cuerpo) { return '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="es" lang="es">\n<head><meta charset="UTF-8"/><title>' + x(t) + '</title><link rel="stylesheet" type="text/css" href="estilo.css"/></head>\n<body>\n' + cuerpo + '\n</body>\n</html>\n'; };
  var temas = (d.temas || []).slice(0, LECTURA_MAX_TEMAS_), archivos = [['mimetype', 'application/epub+zip'],
    ['META-INF/container.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">\n<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>\n</container>\n'],
    ['OEBPS/estilo.css', 'body{font-family:serif;line-height:1.45;margin:0 3%}h1{font-size:1.6em;margin:.8em 0 .2em}h2{font-size:1.35em;border-bottom:1px solid #000;padding-bottom:.2em}h3{font-size:1.15em;margin:1.3em 0 .15em;page-break-before:always}h3.primera{page-break-before:auto}p{margin:.35em 0}.f{font-size:.85em;font-style:italic}.b{font-style:italic}.nada{font-style:italic}.r{font-size:.95em;border-left:2px solid #000;padding-left:.6em;margin:.6em 0}.e{font-size:.75em;letter-spacing:.12em;text-transform:uppercase;margin-top:1em}.c p{text-indent:1.2em;margin:0}.c p.p1{text-indent:0}.sep{text-align:center;margin:1em 0}a{color:#000}\n']];
  var indice = temas.map(function (t, i) { return '<li><a href="tema-' + (i + 1) + '.xhtml">' + x(L(t.nombre)) + '</a> (' + (t.piezas || []).length + ')</li>'; }).join('\n');
  archivos.push(['OEBPS/portada.xhtml', xhtml(titulo, '<h1>Lectura de la semana</h1>\n<p class="f">Del ' + x(d.desde || '') + ' al ' + x(d.fecha || '') + ' · hecha por Alma</p>\n<h2>Temas</h2>\n<ol>\n' + indice + '\n</ol>')]);
  temas.forEach(function (t, i) {
    var c = ['<h2>' + x(L(t.nombre)) + '</h2>'];
    if (!(t.piezas || []).length) c.push('<p class="nada">Esta semana no hubo nada nuevo en sus fuentes.</p>');
    (t.piezas || []).forEach(function (p, j) {
      c.push('<h3 id="p' + (j + 1) + '"' + (j ? '' : ' class="primera"') + '>' + x(L(p.titulo)) + '</h3>', '<p class="f">' + x(L(p.fuente)) + (p.fecha ? ' · ' + x(lecturaFechaLarga_(new Date(p.fecha))) : '') + '</p>');
      if (p.bajada) c.push('<p class="b">' + x(L(p.bajada)) + '</p>');
      if (p.resumen) c.push('<p class="r">' + x(L(p.resumen)) + '</p>');
      var ps = String(textos[i + '.' + j] || '').split('\n\n').map(L).filter(Boolean);
      if (ps.length) c.push('<p class="e">Texto completo</p>', '<div class="c">' + ps.map(function (q, k) { return '<p' + (k ? '' : ' class="p1"') + '>' + x(q) + '</p>'; }).join('\n') + '</div>', '<p class="sep">· · ·</p>');
      else c.push('<p class="nada">No se pudo traer el texto completo de esta pieza: queda el resumen.</p>');
    });
    archivos.push(['OEBPS/tema-' + (i + 1) + '.xhtml', xhtml(L(t.nombre), c.join('\n'))]);
  });
  var nav = '<nav epub:type="toc" id="toc"><h1>Índice</h1>\n<ol>\n<li><a href="portada.xhtml">Lectura de la semana</a></li>\n' + temas.map(function (t, i) {
    var sub = (t.piezas || []).map(function (p, j) { return '<li><a href="tema-' + (i + 1) + '.xhtml#p' + (j + 1) + '">' + x(L(p.titulo)) + '</a></li>'; }).join('');
    return '<li><a href="tema-' + (i + 1) + '.xhtml">' + x(L(t.nombre)) + '</a>' + (sub ? '<ol>' + sub + '</ol>' : '') + '</li>';
  }).join('\n') + '\n</ol></nav>';
  archivos.push(['OEBPS/nav.xhtml', xhtml('Índice', nav)]);
  var uid = 'urn:spacioam:lectura:' + d.version, orden = 0, punto = function (id, txt, src, hijos) { orden++; return '<navPoint id="' + id + '" playOrder="' + orden + '"><navLabel><text>' + x(txt) + '</text></navLabel><content src="' + src + '"/>' + (hijos || []).map(function (h) { return h(); }).join('') + '</navPoint>'; };
  var puntos = [punto('portada', 'Lectura de la semana', 'portada.xhtml')].concat(temas.map(function (t, i) {
    return punto('tema' + (i + 1), L(t.nombre), 'tema-' + (i + 1) + '.xhtml', (t.piezas || []).map(function (p, j) { return function () { return punto('t' + (i + 1) + 'p' + (j + 1), L(p.titulo), 'tema-' + (i + 1) + '.xhtml#p' + (j + 1)); }; }));
  }));
  archivos.push(['OEBPS/toc.ncx', '<?xml version="1.0" encoding="UTF-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1" xml:lang="es">\n<head><meta name="dtb:uid" content="' + x(uid) + '"/><meta name="dtb:depth" content="2"/><meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head>\n<docTitle><text>' + x(titulo) + '</text></docTitle>\n<navMap>\n' +
    puntos.join('\n') + '\n</navMap>\n</ncx>\n']);
  var items = ['<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>', '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>', '<item id="css" href="estilo.css" media-type="text/css"/>', '<item id="portada" href="portada.xhtml" media-type="application/xhtml+xml"/>']
    .concat(temas.map(function (t, i) { return '<item id="tema' + (i + 1) + '" href="tema-' + (i + 1) + '.xhtml" media-type="application/xhtml+xml"/>'; }));
  var spine = ['<itemref idref="portada"/>'].concat(temas.map(function (t, i) { return '<itemref idref="tema' + (i + 1) + '"/>'; }));
  archivos.push(['OEBPS/content.opf', '<?xml version="1.0" encoding="UTF-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="es">\n<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">\n<dc:identifier id="uid">' + x(uid) + '</dc:identifier>\n<dc:title>' + x(titulo) + '</dc:title>\n<dc:creator>Alma · Spacio AM</dc:creator>\n<dc:language>es</dc:language>\n<meta property="dcterms:modified">' + new Date(ts).toISOString().slice(0, 19) + 'Z</meta>\n</metadata>\n<manifest>\n' + items.join('\n') + '\n</manifest>\n<spine toc="ncx">\n' + spine.join('\n') + '\n</spine>\n</package>\n']);
  return lecturaZip_(archivos, ts);
}

/* ── Cuándo ── la semana se nombra por su sábado (en Madrid). */
function lecturaSemana_(d) {
  var dia = Number(Utilities.formatDate(d, LECTURA_ZONA_, 'u'));   // 1 lunes … 7 domingo
  return Utilities.formatDate(new Date(d.getTime() - (dia === 7 ? 1 : dia === 6 ? 0 : dia + 1) * 864e5), LECTURA_ZONA_, 'yyyy-MM-dd');
}
/* Sábado desde las 7 o domingo (Madrid), una vez por semana. Devuelve null si no tocaba. */
function lecturaSiToca_(ahora) {
  if (lecturaProp_('LECTURA_ACTIVA') === '0') return null;
  var d = ahora ? new Date(ahora) : new Date(), dia = Number(Utilities.formatDate(d, LECTURA_ZONA_, 'u')), hora = Number(Utilities.formatDate(d, LECTURA_ZONA_, 'H'));
  if (!(dia === 6 && hora >= 7 || dia === 7)) return null;
  var semana = lecturaSemana_(d), P = PropertiesService.getScriptProperties();
  var mia = conCandado_(function () { if (P.getProperty('LECTURA_SEMANA') === semana) return false; P.setProperty('LECTURA_SEMANA', semana); return true; }, { espera: 5000, ocupado: false });
  if (!mia) return null;
  return lecturaEnviar_({ ahora: d.getTime() });
}
/* El activador semanal (sábado 7:00 de Madrid). */
function lecturaSemanal() {
  if (typeof trasladoApagado_ === 'function' && trasladoApagado_()) return;
  cupoCanal_('Mejoras y fondo'); cupoFuncion_('lectura');
  if (!cupoPermite_('fondo')) { console.log('Lectura de la semana: en pausa por cupo; aprender la manda más tarde.'); return; }
  lecturaSiToca_();
}
/* Idempotente: deja exactamente un activador lecturaSemanal. true si lo creó. */
function lecturaAsegurarActivador_() {
  if (lecturaProp_('LECTURA_ACTIVA') === '0') return false;
  var ya = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'lecturaSemanal'; });
  ya.slice(1).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  if (ya.length) return false;
  ScriptApp.newTrigger('lecturaSemanal').timeBased().onWeekDay(ScriptApp.WeekDay.SATURDAY).atHour(7).nearMinute(0).inTimezone(LECTURA_ZONA_).create();
  return true;
}
/* Para correr a mano en el editor (o con el robot lectura_instalar). */
function lecturaInstalar() { var r = { ok: true, creado: lecturaAsegurarActivador_() }; console.log(JSON.stringify(r)); return r; }

/* ── Cambiar fuentes y temas ── */
/* Prueba una dirección: un RSS o Atom con piezas, o una página que anuncie el suyo (<link rel="alternate">). */
function lecturaProbar_(url) {
  var leer = function (u) { try { var r = uf_(u, { muteHttpExceptions: true, followRedirects: true }); return r.getResponseCode() === 200 ? r.getContentText() : null; } catch (e) { return null; } };
  var t = leer(url);
  if (t === null) return { ok: false, error: 'No pude abrir ' + url + '.' };
  if (lecturaEsFeed_(t)) { var n = lecturaParsear_(t, '').length; return n ? { ok: true, url: url, items: n } : { ok: false, error: 'Ese RSS no trae piezas.' }; }
  var tag = (t.match(/<link\b[^>]*>/gi) || []).filter(function (l) { return /rel\s*=\s*["']alternate["']/i.test(l) && /application\/(rss|atom)\+xml/i.test(l); })[0];
  var href = tag && (/\bhref\s*=\s*["']([^"']+)["']/i.exec(tag) || [])[1];
  if (!href) return { ok: false, error: 'Esa página no tiene RSS ni Atom. Busca la dirección de su feed.' };
  href = lecturaTexto_(href);
  if (!/^https?:\/\//i.test(href)) href = (/^(https?:\/\/[^\/]+)/i.exec(url) || [])[1] + (href.charAt(0) === '/' ? '' : '/') + href;
  if (!lecturaUrlOk_(href)) return { ok: false, error: 'El RSS que anuncia esa página no es una dirección válida.' };
  var t2 = leer(href);
  if (t2 === null || !lecturaEsFeed_(t2) || !lecturaParsear_(t2, '').length) return { ok: false, error: 'La página anuncia un RSS (' + href + ') pero no responde con piezas.' };
  return { ok: true, url: href, items: lecturaParsear_(t2, '').length };
}
/* { tema, url, nombre, quitar, sin_probar } → agrega (probada) o quita una fuente. */
function lecturaFuente_(b) {
  b = b || {};
  var c = lecturaCfg_(), url = String(b.url || '').trim(), nombre = lecturaTexto_(b.nombre).slice(0, 80);
  if (b.quitar) {
    var temas = b.tema ? [lecturaTemaDe_(c, b.tema)].filter(Boolean) : c.temas;
    if (b.tema && !temas.length) return { ok: false, error: 'No encontré el tema «' + b.tema + '».', temas: c.temas.map(function (t) { return t.nombre; }) };
    var quitadas = [];
    temas.forEach(function (t) {
      t.fuentes = t.fuentes.filter(function (f) {
        var es = url ? lecturaUrlNorm_(f.url) === lecturaUrlNorm_(url) : nombre && lecturaNorm_(f.nombre) === lecturaNorm_(nombre);
        if (es) quitadas.push(f.nombre + ' (' + t.nombre + ')');
        return !es;
      });
    });
    if (!quitadas.length) return { ok: false, error: 'No encontré esa fuente.' };
    var g = lecturaGuardar_(c); if (!g.ok) return g;
    return { ok: true, quitadas: quitadas };
  }
  var t = lecturaTemaDe_(c, b.tema);
  if (!t) return { ok: false, error: b.tema ? 'No encontré el tema «' + b.tema + '».' : 'Falta el tema.', temas: c.temas.map(function (x) { return x.nombre; }) };
  if (!lecturaUrlOk_(url)) return { ok: false, error: 'Falta la dirección (https://…) del sitio o de su RSS.' };
  if (t.fuentes.length >= LECTURA_MAX_FUENTES_) return { ok: false, error: 'El tema ya tiene ' + LECTURA_MAX_FUENTES_ + ' fuentes: quita una antes.' };
  var ya = function (u) { return t.fuentes.some(function (f) { return lecturaUrlNorm_(f.url) === lecturaUrlNorm_(u); }); };
  if (ya(url)) return { ok: true, ya_estaba: true, tema: t.nombre };
  var p = b.sin_probar ? { ok: true, url: url, sinProbar: true } : lecturaProbar_(url);
  if (!p.ok) return { ok: false, error: p.error };
  if (ya(p.url)) return { ok: true, ya_estaba: true, tema: t.nombre };
  var f = { nombre: nombre || (/^https?:\/\/(?:www\.)?([^\/]+)/i.exec(p.url) || [])[1] || 'Fuente', url: p.url };
  if (!p.sinProbar) f.v = 1;
  t.fuentes.push(f);
  var g2 = lecturaGuardar_(c); if (!g2.ok) return g2;
  return { ok: true, agregada: f.nombre, url: f.url, tema: t.nombre, verificado: !!f.v, piezas_en_el_feed: p.items || 0 };
}
/* { tema, enfoque, piezas, nombre_nuevo, quitar } → agrega, cambia (también su nombre) o quita un tema. */
function lecturaTema_(b) {
  b = b || {};
  var c = lecturaCfg_(), nombre = lecturaTexto_(b.tema).slice(0, 80);
  if (!nombre) return { ok: false, error: 'Falta el nombre del tema.' };
  var t = lecturaTemaDe_(c, nombre);
  if (b.quitar) {
    if (!t) return { ok: false, error: 'No encontré el tema «' + nombre + '».', temas: c.temas.map(function (x) { return x.nombre; }) };
    c.temas = c.temas.filter(function (x) { return x !== t; });
    var g = lecturaGuardar_(c); return g.ok ? { ok: true, quitado: t.nombre } : g;
  }
  var nuevo = !t;
  if (nuevo) {
    if (c.temas.length >= LECTURA_MAX_TEMAS_) return { ok: false, error: 'Ya hay ' + LECTURA_MAX_TEMAS_ + ' temas: quita uno antes.' };
    var id = lecturaNorm_(nombre).replace(/ /g, '-').slice(0, 30) || 'tema';
    while (c.temas.some(function (x) { return x.id === id; })) id += '-2';
    t = { id: id, nombre: nombre, enfoque: '', fuentes: [] }; c.temas.push(t);
  }
  if (b.nombre_nuevo) {
    var nn = lecturaTexto_(b.nombre_nuevo).slice(0, 80);
    if (!nn) return { ok: false, error: 'El nombre nuevo está vacío.' };
    if (c.temas.some(function (x) { return x !== t && lecturaNorm_(x.nombre) === lecturaNorm_(nn); })) return { ok: false, error: 'Ya hay otro tema que se llama «' + nn + '».' };
    t.nombre = nn;   // el id no cambia: las ediciones guardadas siguen igual
  }
  if (b.enfoque) t.enfoque = lecturaTexto_(b.enfoque).slice(0, 300);
  if (Number(b.piezas) >= 1) t.piezas = Math.min(8, Math.round(Number(b.piezas)));
  var g2 = lecturaGuardar_(c); if (!g2.ok) return g2;
  return { ok: true, tema: t.nombre, nuevo: nuevo, fuentes: t.fuentes.length, aviso: t.fuentes.length ? '' : 'El tema no tiene fuentes todavía: agrégale al menos una con su RSS.' };
}

/* ── Herramienta lectura_ajustar del chat de Alma (agente.js): solo el principal ──
   Sin datos: los temas y sus fuentes. tema solo: lo agrega (quitar: lo quita). Con url o nombre: la fuente de ese tema. */
function lecturaHerramienta_(adm, inp) {
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal cambia su Lectura de la semana.' };
  inp = inp || {};
  if (!inp.tema && !inp.url && !inp.nombre) { var v = lecturaCfgVer_(); return { ok: true, temas: v.temas.map(function (t) { return { tema: t.nombre, fuentes: t.fuentes.map(function (f) { return f.nombre; }) }; }), kindle_listo: !!v.para_el_kindle, correo_amazon: v.correo }; }
  if (inp.url || inp.nombre) return lecturaFuente_({ tema: inp.tema, url: inp.url, nombre: inp.nombre, quitar: !!inp.quitar });
  return lecturaTema_({ tema: inp.tema, quitar: !!inp.quitar });
}

/* ── La revista en el tablero del Kindle (Ronda 8; la dibuja kindlerevista.js, que no lee nada) ──
   kmLectura_({ nav }) arma los datos ya limpios de lo que se ve. nav (X-Kindle-Lectura, lo valida LECTURA_NAV_RX_):
   «» el índice de esta semana · «e47» el índice de la edición 47 · «t2», «t2p1», «t2k3» un tema (su página, o la página
   donde empieza su pieza 3), con «e47» delante si es de otra edición · «t2k3c0» el TEXTO COMPLETO de la pieza 3 del tema
   2 (su página 0; «Leer completo ›», Juan 30-nov-2026) · «a0» el archivo (página 0) · «q0_renta_corta» la
   búsqueda (página 0; solo letras y números sin tildes, unidas con _, hasta 40). Son textos de fuentes públicas: se quitan
   etiquetas, enlaces y correos (kmLecturaTexto_), pero no las cifras. Ninguna foto viaja: solo si la pieza tiene (fw, fh)
   y su clave [versión, tema, pieza] para el hueco. La nota destacada del índice rota cada 3 h entre las piezas con foto,
   sin repetir hasta pasar por todas (lecturaDestacada_). */
var LECTURA_NAV_RX_ = /^(?:(?:e(\d{1,3}))?(?:t(\d{1,2})(?:p(\d{1,3})|k(\d{1,2})(?:c(\d{1,3}))?)?)?|a(\d{1,3})|q(\d{1,3})_([a-z0-9_]{1,40}))$/;
var LECTURA_ROTA_MS_ = 3 * 3600e3;
function lecturaNavOk_(s) { return typeof s === 'string' && LECTURA_NAV_RX_.test(s); }
function kmLecturaTexto_(t, n) {
  return lecturaLimpio_(t, false).replace(/\S+@\S+\.\S+/g, ' ').replace(/(?:https?:\/\/|www\.)\S+/gi, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 200);
}
/* El texto completo para el tablero: limpio, por párrafos (una línea en blanco entre ellos), sin direcciones ni correos. */
function kmLecturaParrafos_(t) {
  return lecturaLimpio_(t, true).split('\n\n').map(function (p) { return p.replace(/\S+@\S+\.\S+/g, ' ').replace(/(?:https?:\/\/|www\.)\S+/gi, ' ').replace(/\s+/g, ' ').trim(); })
    .filter(function (p) { return p && !/^[·\s]*$/.test(p); }).join('\n\n').slice(0, LECTURA_COMPLETO_MAX_ + 200);
}
/* «22 – 28 nov» y «22 – 28 de noviembre de 2026»: la semana que termina el día en que se armó (Madrid). */
function lecturaRango_(ts) {
  var f = function (t) { var x = Utilities.formatDate(new Date(t), LECTURA_ZONA_, 'yyyy-MM-dd').split('-'); return { a: Number(x[0]), m: Number(x[1]), d: Number(x[2]) }; };
  var b = f(ts), a = f(ts - (LECTURA_DIAS_ - 1) * 864e5), M = LECTURA_MESES_, c = function (m) { return M[m - 1].slice(0, 3); };
  return { corto: a.m === b.m ? a.d + ' – ' + b.d + ' ' + c(b.m) : a.d + ' ' + c(a.m) + ' – ' + b.d + ' ' + c(b.m),
    largo: a.m === b.m ? a.d + ' – ' + b.d + ' de ' + M[b.m - 1] + ' de ' + b.a : a.d + ' de ' + M[a.m - 1] + (a.a !== b.a ? ' de ' + a.a : '') + ' – ' + b.d + ' de ' + M[b.m - 1] + ' de ' + b.a };
}
/* La pieza destacada del índice: entre las que tienen foto (si ninguna, entre todas), un orden fijo por edición y cada
   3 h la siguiente. [tema, pieza] o null. */
function lecturaDestacada_(d, ahora) {
  var c = [], h = function (x) { var v = 7; for (var i = 0; i < x.length; i++) v = (v * 31 + x.charCodeAt(i)) % 1000003; return v; };
  (d.temas || []).forEach(function (t, i) { (t.piezas || []).forEach(function (q, j) { if (q.fw && q.foto) c.push([i, j]); }); });
  if (!c.length) (d.temas || []).forEach(function (t, i) { (t.piezas || []).forEach(function (q, j) { c.push([i, j]); }); });
  if (!c.length) return null;
  c.sort(function (a, b) { return h(d.version + a.join('.')) - h(d.version + b.join('.')) || a[0] - b[0] || a[1] - b[1]; });
  return c[Math.floor(Number(ahora) / LECTURA_ROTA_MS_) % c.length];
}
function kmLecturaPieza_(q, i, j) {
  q = q || {};
  var o = { t: i, p: j, titulo: kmLecturaTexto_(q.titulo, 200) || 'Sin título', bajada: kmLecturaTexto_(q.bajada, 220), fuente: kmLecturaTexto_(q.fuente, 60),
    fecha: isFinite(Number(q.fecha)) ? Number(q.fecha) : 0, resumen: kmLecturaTexto_(q.resumen, 1400), completo: Number(q.completo) > 0 };
  if (q.fw && q.fh && q.foto) { o.fw = Math.round(Number(q.fw)) || 0; o.fh = Math.round(Number(q.fh)) || 0; }
  return o;
}
/* Lo que el dibujo sabe de una edición: número, versión (para las fotos), fechas, temas y piezas. */
function kmLecturaEdicion_(d, idx) {
  var e = (idx || []).filter(function (x) { return x.version === String(d.version); })[0];
  var ts = Number(d.ts) || (e && e.ts) || 0, r = ts ? lecturaRango_(ts) : { corto: kmLecturaTexto_(d.corta, 20), largo: kmLecturaTexto_(d.fecha, 40) };
  var temas = (d.temas || []).slice(0, LECTURA_MAX_TEMAS_).map(function (t, i) { return { nombre: kmLecturaTexto_(t.nombre, 40) || 'Tema', piezas: (Array.isArray(t.piezas) ? t.piezas : []).slice(0, 8), i: i }; });
  return { n: Number(d.n) || (e && e.n) || 1, version: String(d.version), rango: r.corto, rangoLargo: r.largo,
    piezas: temas.reduce(function (n, t) { return n + t.piezas.length; }, 0), temas: temas };
}
/* Una edición del archivo para la lista (y su miniatura). */
function kmLecturaEntrada_(e) {
  return { n: Number(e.n) || 0, rango: e.ts ? lecturaRango_(e.ts).corto : '', piezas: Math.round(Number(e.piezas) || 0),
    titulares: (e.titulares || []).slice(0, 3).map(function (x) { return kmLecturaTexto_(x, 140); }).filter(Boolean),
    foto: Array.isArray(e.portada) && /^\d{14}$/.test(String(e.version)) ? [String(e.version), Number(e.portada[0]) || 0, Number(e.portada[1]) || 0] : null };
}
/* La Lectura de la semana para el tablero: { kindle (hay correo del Kindle), ultima: { estado, fecha, piezas }, temas:
   [nombres de la configuración], doc: { version, n, desde, fecha, corta, piezas, temas: [{ nombre, n }] } | null, ver }.
   ver.que: «indice» { ed, pre, temas, destacada, anteriores, mas } · «tema» { ed, pre, tema: { i, nombre, pagina, k,
   siguiente, piezas } } · «completo» { ed, pre, tema: { i, nombre }, pieza (con texto: el texto completo o ''), pagina }
   · «archivo» { pagina, ediciones } · «busqueda» { texto, pagina, total, ediciones, resultados }.
   pre = «» en la edición de esta semana o «e47» en otra (va delante de las zonas). */
function kmLectura_(o) {
  o = o || {};
  var r = { kindle: false, ultima: null, temas: [], doc: null, ver: null };
  try { r.kindle = lecturaKindle_() !== ''; } catch (e) {}
  try { r.temas = (lecturaCfg_().temas || []).slice(0, 8).map(function (t) { return kmLecturaTexto_(t.nombre, 34); }).filter(Boolean); } catch (e) {}
  try {
    var u = JSON.parse(PropertiesService.getScriptProperties().getProperty('LECTURA_ULTIMA') || 'null');
    if (u && u.ts) r.ultima = { estado: ['enviada', 'lista', 'sin enviar', 'error'].indexOf(u.estado) >= 0 ? u.estado : '', fecha: Date.parse(u.ts) || null, piezas: Math.round(Number(u.piezas) || 0) };
  } catch (e) {}
  var d = null; try { d = lecturaDoc_(); } catch (e) { console.error('kmLectura_: ' + e); }
  if (!d || !Array.isArray(d.temas) || !/^\d{14}$/.test(String(d.version))) return r;
  var idx = []; try { idx = lecturaIndice_() || []; } catch (e) { idx = []; }
  var act = kmLecturaEdicion_(d, idx);
  r.doc = { version: act.version, n: act.n, desde: kmLecturaTexto_(d.desde, 40), fecha: kmLecturaTexto_(d.fecha, 40), corta: kmLecturaTexto_(d.corta, 20),
    rango: act.rango, piezas: act.piezas, temas: act.temas.map(function (t) { return { nombre: t.nombre, n: t.piezas.length }; }) };
  var nav = lecturaNavOk_(String(o.nav || '')) ? String(o.nav || '') : '', m = LECTURA_NAV_RX_.exec(nav) || [];
  var otras = idx.filter(function (e) { return e.version !== act.version; });
  if (m[6] !== undefined) { r.ver = { que: 'archivo', pagina: Number(m[6]), ediciones: otras.map(kmLecturaEntrada_) }; return r; }
  if (m[7] !== undefined) {
    var b = lecturaBuscar_(m[8]);
    r.ver = { que: 'busqueda', texto: b.palabras.join(' '), pagina: Number(m[7]), total: b.total, ediciones: b.ediciones, resultados: b.resultados.map(function (x) {
      return { n: x.n, t: x.t, p: x.p, titulo: kmLecturaTexto_(x.titulo, 200) || 'Sin título', tema: kmLecturaTexto_(x.tema, 40), rango: x.ts ? lecturaRango_(x.ts).corto : '' };
    }) };
    return r;
  }
  var ed = act, dd = d;
  if (m[1] !== undefined && Number(m[1]) !== act.n) { var d2 = null; try { d2 = lecturaEdicion_(Number(m[1])); } catch (e) { d2 = null; } if (d2) { dd = d2; ed = kmLecturaEdicion_(d2, idx); } }
  var pre = ed.n === act.n ? '' : 'e' + ed.n;
  var temaDe = function (i) { var t = ed.temas[i]; return t ? t.piezas.map(function (q, j) { return kmLecturaPieza_(q, i, j); }) : []; };
  if (m[5] !== undefined && ed.temas[Number(m[2])] && ed.temas[Number(m[2])].piezas[Number(m[4])]) {   // «Leer completo»: el artículo entero de una pieza
    var ic = Number(m[2]), jc = Number(m[4]), qc = ed.temas[ic].piezas[jc], tx = '';
    try { tx = Number(qc.completo) > 0 ? lecturaTextoDe_(dd, ic, jc) : ''; } catch (e) { tx = ''; }
    var pz = kmLecturaPieza_(qc, ic, jc); pz.texto = kmLecturaParrafos_(tx);
    r.ver = { que: 'completo', ed: { n: ed.n, version: ed.version, rango: ed.rango }, pre: pre, tema: { i: ic, nombre: ed.temas[ic].nombre }, pieza: pz, pagina: Number(m[5]) };
    return r;
  }
  if (m[2] !== undefined && ed.temas[Number(m[2])]) {
    var i = Number(m[2]), sig = -1;
    for (var k = i + 1; k < ed.temas.length; k++) if (ed.temas[k].piezas.length) { sig = k; break; }
    r.ver = { que: 'tema', ed: { n: ed.n, version: ed.version, rango: ed.rango }, pre: pre, tema: { i: i, nombre: ed.temas[i].nombre, pagina: m[3] !== undefined ? Number(m[3]) : 0,
      k: m[4] !== undefined ? Number(m[4]) : -1, siguiente: sig, piezas: temaDe(i) } };
    return r;
  }
  var dest = lecturaDestacada_(dd, Date.now()), antes = otras.filter(function (e) { return e.n < ed.n; }).slice(0, pre ? 2 : 3).map(kmLecturaEntrada_);
  r.ver = { que: 'indice', ed: { n: ed.n, version: ed.version, rango: ed.rango, rangoLargo: ed.rangoLargo, piezas: ed.piezas }, pre: pre,
    temas: ed.temas.map(function (t) { return { nombre: t.nombre, n: t.piezas.length }; }),
    destacada: dest ? Object.assign(kmLecturaPieza_(ed.temas[dest[0]].piezas[dest[1]], dest[0], dest[1]), { tema: ed.temas[dest[0]].nombre }) : null,
    anteriores: antes, archivo: otras.length };
  return r;
}

/* ── Lectura sin internet (Ronda 9, Juan 30-nov-2026: «Que esté todo precargado… El newsletter de la semana se debe poder
   ver localmente, sin internet: se baja una vez, se guarda. Y todos los de semanas anteriores que estén ahí visualmente,
   con las imágenes cargadas, pero los artículos completos habrá que cargarlos») ──
   El MAPA de la Lectura (op «lectura_mapa», Worker GET /lectura/mapa): todo lo que el Kindle puede guardar, para que
   sepa qué bajar sin adivinar. { ok, version (la de esta semana: el contexto de todas las páginas), n, archivo (páginas
   del archivo a<p>), ediciones: [{ n, v, temas: [[páginas, [la página donde empieza cada pieza], [páginas del texto
   completo de cada pieza] (solo la de esta semana)], …], fotos: [[tema, pieza], …] }] } — primero la de esta semana y
   luego hasta LECTURA_MAPA_ANTES_ anteriores (las más nuevas). Las páginas se cuentan con el MISMO reparto que dibuja
   (krPaginas_ de kindlerevista.js, que no depende del tamaño de la imagen), así «t2k3» es «t2p<inicio>» y el Kindle no
   baja dos veces la misma página. Caché de 6 h por versión (una edición guardada no cambia). Nada de esto lleva
   direcciones: las fotos se nombran por [tema, pieza] y el Worker las baja (lecturaFotoUrl_). */
var LECTURA_MAPA_ANTES_ = 8, LECTURA_MAPA_V_ = 1;   // V_: súbelo si cambia el reparto de páginas (krPaginas_)
/* Una edición en el mapa: sus temas (páginas, inicio de cada pieza y, si completos, las páginas del texto completo). */
function lecturaMapaEdicion_(p, d, idx, completos) {
  var ed = kmLecturaEdicion_(d, idx), fotos = [];
  var temas = ed.temas.map(function (t, i) {
    var piezas = t.piezas.map(function (q, j) { var o = kmLecturaPieza_(q, i, j); if (o.fw) fotos.push([i, j]); return o; });
    if (!piezas.length) return [0, []];
    var pags = krPaginas_(p, { tema: { i: i, nombre: t.nombre, piezas: piezas }, ed: ed, pre: '' });
    var x = [pags.length, piezas.map(function (q) { for (var k = 0; k < pags.length; k++) if (pags[k].j === q.p) return k; return 0; })];
    if (completos) x.push(piezas.map(function (q, j) {
      if (!q.completo) return 0;
      var tx = ''; try { tx = lecturaTextoDe_(d, i, j); } catch (e) { tx = ''; }
      var pz = Object.assign({}, q, { texto: kmLecturaParrafos_(tx) });
      return krPaginas_(p, { tema: { nombre: t.nombre, piezas: [pz] }, ed: ed, pre: '', completo: true, volver: ['Volver', 'temas'] }).length;
    }));
    return x;
  });
  return { n: ed.n, v: ed.version, temas: temas, fotos: fotos };
}
function lecturaMapa_() {
  var d = lecturaDoc_();
  if (!d || !Array.isArray(d.temas) || !/^\d{14}$/.test(String(d.version))) return { ok: true, version: '' };
  var idx = []; try { idx = lecturaIndice_() || []; } catch (e) { idx = []; }
  var act = kmLecturaEdicion_(d, idx), otras = idx.filter(function (e) { return e.version !== act.version; });
  var clave = 'lectura_mapa_' + LECTURA_MAPA_V_ + '_' + act.version + '_' + otras.length, cache = null;
  try { cache = CacheService.getScriptCache(); var c = cache.get(clave); if (c) return JSON.parse(c); } catch (e) {}
  var p = ktPincel_({ w: KT_W_, h: KT_H_ }), eds = [lecturaMapaEdicion_(p, d, idx, true)];
  otras.filter(function (e) { return Number(e.n) < act.n; }).slice(0, LECTURA_MAPA_ANTES_).forEach(function (e) {
    var d2 = null; try { d2 = lecturaEdicion_(e.version); } catch (x) { d2 = null; }
    if (d2 && Array.isArray(d2.temas)) eds.push(lecturaMapaEdicion_(p, d2, idx, false));
  });
  var o = { ok: true, version: act.version, n: act.n, archivo: Math.max(1, Math.ceil(otras.length / KR_ARCHIVO_POR_)), ediciones: eds };
  try { var t = JSON.stringify(o); if (cache && t.length < 95000) cache.put(clave, t, 21600); } catch (e) {}
  return o;
}
/* Cuánto pesa guardar la Lectura (robot «lectura_mapa», solo lee): páginas y fotos de esta semana y de las anteriores. */
function lecturaMapaResumen_(m) {
  var cuenta = function (e, completos) { var n = 1; (e.temas || []).forEach(function (t) { n += t[0] || 0; if (completos) (t[2] || []).forEach(function (c) { n += c; }); }); return n; };
  var eds = m.ediciones || [];
  return { ok: true, version: m.version || '', n: m.n || 0, semana: eds[0] ? { paginas: cuenta(eds[0], true) + (m.archivo || 0), fotos: eds[0].fotos.length } : null,
    anteriores: eds.slice(1).map(function (e) { return { n: e.n, paginas: cuenta(e, false), fotos: e.fotos.length }; }) };
}

/* ── Robot (dsBotApi_) ── */
function lecturaRobot_(b) {
  switch (b.action) {
    case 'lectura_armar': { var ra = lecturaArmar_({ sinIA: !!b.sin_ia }), oa = lecturaResumenCorto_(ra); if (b.guardar && ra.piezas) { var ga = lecturaGuardarDoc_(ra); oa.guardada = ga.ok; oa.version = ga.version || ''; if (!ga.ok) oa.error = ga.error; } return oa; }   // guardar: true la deja lista para el Kindle (sin correo)
    case 'lectura_correo': { var si = /^(si|sí|1|true)$/i.test(String(b.correo)), no = /^(no|0|false)$/i.test(String(b.correo)); if (!si && !no) return { ok: false, error: 'correo: «si» o «no».', correo: lecturaCorreo_() }; PropertiesService.getScriptProperties().setProperty('LECTURA_CORREO', si ? 'si' : 'no'); return { ok: true, correo: si }; }   // la decisión es de Juan
    case 'lectura_enviar': return lecturaEnviar_({});
    case 'lectura_cfg': return lecturaCfgVer_();
    case 'lectura_fuente': return lecturaFuente_(b);
    case 'lectura_tema': return lecturaTema_(b);
    case 'lectura_instalar': return lecturaInstalar();
    case 'lectura_archivo': return { ok: true, ediciones: lecturaIndice_().map(function (e) { return { n: e.n, version: e.version, semana: e.semana, piezas: e.piezas, titulares: e.titulares, con_foto: !!e.portada }; }) };   // solo lee
    case 'lectura_mapa': return lecturaMapaResumen_(lecturaMapa_());   // solo lee: cuántas páginas y fotos guarda el Kindle
    case 'lectura_buscar': { var rb = lecturaBuscar_(b.q || b.texto || ''); return { ok: true, palabras: rb.palabras, ediciones: rb.ediciones, total: rb.total, resultados: rb.resultados.slice(0, 30) }; }   // solo lee
  }
  return { ok: false, error: 'accion' };
}
