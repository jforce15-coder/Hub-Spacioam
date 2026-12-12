/* ═══ KINDLE · LA PANTALLA DE BLOQUEO (Juan, 28-nov-2026, #1128 T4 y T6) ════════════════════════════════════════════
   La imagen que el Kindle de Juan (Paperwhite 2, 758 × 1024, 16 grises; con jailbreak) muestra dormido. Juan eligió:
   «Mosaico» (como su iPhone: fichas oscuras con los relojes de Guatemala «GC» y Valencia «VLC» (hora de Madrid) con marcas de minutos, la
   fecha grande, el mes y la semana), «Familia» (la rutina del día del calendario «Nuestro ritmo», con el bloque AHORA) y
   «Solo fecha». También «Portada del libro» y «Apagado»: en esos el Hub no manda imagen y el Kindle deja la suya.
   · Dónde se dibuja: AQUÍ, en Apps Script (kindlepintor.js: figuras, letras y PNG en JavaScript simple). Un Worker gratis
     de Cloudflare tiene 10 ms de CPU por pedido (no alcanza para dibujar 776 000 píxeles) y su código no se publica solo
     desde el repo; aquí sí, con sus pruebas. El Worker «kindle-pantalla» (kindle/worker/pantalla-puente.js) es solo la
     puerta: Apps Script no puede leer los encabezados de un pedido, así que el Worker lee la llave del encabezado
     X-Kindle-Llave y la pasa en el CUERPO de un POST de formulario (kpant=1); nunca en la URL.
   · El camino: KUAL «Pantalla Spacio» (kindle/extension/) → GET al Worker con la llave en el encabezado → POST aquí
     (doPost → kindlePantallaPost_, que lee SOLO e.postData.contents) → JSON { ok, modo, png (base64) } → el Worker
     devuelve el PNG (o 204 si el modo no lleva imagen) → el Kindle lo pinta con eips.
   · La llave de la pantalla: la crea Juan en Ajustes → Kindle → «Pantalla de bloqueo» (se ve UNA vez y la pega en el
     archivo de configuración del Kindle). El Hub guarda solo su huella (SHA-256) en KINDLE_PANTALLAS, separada de las
     llaves del navegador (KINDLE_DISPOSITIVOS): esta llave no abre Alma, Mi, Hola ni Todo, y aquellas no abren esto.
     No vence; Juan la revoca cuando quiera.
   · Qué sale en la imagen (lista cerrada): la fecha, las horas de GC y MAD, la batería que manda el Kindle y los eventos
     del calendario «Nuestro ritmo» (KINDLE_RITMO_CAL, compartido con la cuenta del Hub en modo lectura), cada texto por
     kpLimpio_ (sin correos, enlaces, teléfonos, montos ni números largos). NUNCA datos de huéspedes ni de finanzas: este
     archivo no lee hojas, la bandeja, Hospitable ni Mi (lo revisa .github/kindle-pantalla.js), y el calendario de Juan
     (CALENDARIO_JUAN o su correo) no se acepta como «Nuestro ritmo».
   · Dos caminos en el Kindle (la misma imagen): A) la extensión KUAL pinta la imagen al dormirse (y la deja en la
     carpeta de linkss si está instalado); B) si linkss no instala en 5.12.2.2, KOReader la muestra como su pantalla de
     descanso: con el archivo que deja la extensión o con el plugin de TRMNL contra el Worker (op «boleto» y luego
     «recoger»: la imagen se baja con un boleto de un solo uso, nunca con la llave).
   · Cuándo se renueva: lo decide el Kindle (config/pantalla.conf): con batería cada 30 min y cargando cada minuto
     (KP_RENOVAR_). La imagen dice «actualizado hh:mm». La misma imagen (modo, tamaño, minuto, batería) sale de la caché.
   · Tablero y Reposo (29-nov, diseño A): se dibujan en kindletablero.js (que tampoco lee nada); el Arte (op «arte») sale
     de kindlearte.js. Ver KP_VISTAS_.
   Check: .github/kindle-pantalla.js. */

var KP_MODOS_ = ['mosaico', 'horizontal', 'tablero', 'reposo', 'familia', 'fecha', 'portada', 'apagado'];
var KP_MODO_NOMBRE_ = { mosaico: 'Mosaico', horizontal: 'Mosaico horizontal', tablero: 'Tablero', reposo: 'Reposo', familia: 'Familia', fecha: 'Solo fecha', portada: 'Portada del libro', apagado: 'Apagado' };
var KP_CON_IMAGEN_ = ['mosaico', 'horizontal', 'tablero', 'reposo', 'familia', 'fecha', 'spacio', 'casa', 'musica', 'lectura', 'ciudades', 'configurar'];
/* Tablero y Reposo (29-nov, diseño A; kindletablero.js) se eligen como modo en Ajustes, o se piden por una sola vez como
   VISTA (campo «vista», encabezado X-Kindle-Vista): así tablero.sh muestra el tablero mientras carga sin cambiar el modo
   guardado. op «arte» → la siguiente obra (kindlearte.js) y el pie para pintar debajo. */
var KP_VISTAS_ = ['tablero', 'reposo', 'spacio', 'casa', 'musica', 'lectura', 'familia', 'ciudades', 'configurar'];
/* Las pantallas del menú del tablero (Ronda 5, kindlemenu.js): solo como vista, cada vez (sin caché: llevan sus zonas
   táctiles y, Casa, el boleto de sus botones), con los datos de kindlewidgets.js. «configurar» (#1170 T4) no está en el
   menú: es el QR de la configuración en el celular de un Kindle de familia (kindlebienvenida.js; lo abre Ajustes). */
var KP_MENU_ = ['spacio', 'casa', 'musica', 'lectura', 'familia', 'ciudades', 'configurar'];
/* SIN GIRAR (29-nov, Ronda 3: KOReader como sistema del tablero). KOReader gira la pantalla él mismo (logo a la derecha),
   así que pide el campo girar=0 (encabezado X-Kindle-Horizontal: 1 en el Worker): estos modos salen horizontales tal cual
   (w > h: el ancho y el alto del Kindle se intercambian si llegan de pie) y la respuesta trae horizontal: true y, en el
   tablero, las zonas del menú (ktZonasMenu_). Los demás modos son de pie y salen como siempre (horizontal: false). */
var KP_SIN_GIRAR_ = ['tablero', 'reposo', 'horizontal', 'spacio', 'casa', 'musica', 'lectura', 'familia', 'ciudades', 'configurar'];
var KP_ROTAR_ = { tablero: 3, arte: 5 };   // minutos mientras carga (Juan, 29-nov-2026: tablero 3 y arte 5); KINDLE_TABLERO_ROTAR los cambia
/* La extensión del Kindle solo conoce sus modos (pantalla.sh: mosaico|familia|fecha…): el horizontal le llega como
   «mosaico» (lleva imagen) y se elige en Ajustes → Kindle, sin tocar el Kindle (29-nov: el iPad no abre extensions). */
var KP_MODO_KINDLE_ = { horizontal: 'mosaico', tablero: 'mosaico', reposo: 'mosaico' };
var KP_RENOVAR_ = { bateria: 30, cargando: 1 };   // minutos (Juan, 28-nov-2026: la recomendada); el Kindle los puede cambiar
var KP_PROP_ = 'KINDLE_PANTALLAS', KP_PROP_ULT_ = 'KINDLE_PANTALLA_ULTIMO', KP_PROP_RITMO_ = 'KINDLE_RITMO_CAL';
var KP_POR_MIN_ = 60, KP_MAX_ = 5, KP_ULT_MIN_ = 10;
var KP_ZONAS_ = { gc: 'America/Guatemala', mad: 'Europe/Madrid' };
var KP_DIAS_ = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
var KP_MESES_ = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
var KP_FRASE_ = 'Los hogares tranquilos los construyen padres estables.';

/* ── Piezas ── */
function kpHuella_(llave) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(llave || ''), Utilities.Charset.UTF_8);
  return b.map(function (x) { return ('0' + ((x + 256) % 256).toString(16)).slice(-2); }).join('');
}
function kpLeer_(k, def) { try { var v = JSON.parse(PropertiesService.getScriptProperties().getProperty(k) || 'null'); return v == null ? def : v; } catch (e) { return def; } }
function kpGuardar_(k, v) { PropertiesService.getScriptProperties().setProperty(k, JSON.stringify(v)); }
function kpPantallas_() { var l = kpLeer_(KP_PROP_, []); return Array.isArray(l) ? l : []; }
function kpZonaJuan_() { try { return typeof calendarioZonaJuan_ === 'function' ? calendarioZonaJuan_() : KP_ZONAS_.mad; } catch (e) { return KP_ZONAS_.mad; } }
function kpEtiquetaZona_(tz) { return tz === KP_ZONAS_.gc ? 'GC' : tz === KP_ZONAS_.mad ? 'VLC' : String(tz || '').split('/').pop().replace(/_/g, ' '); }
/* La fecha y la hora de un instante en una zona: { anio, mes (1-12), dia, h, m, dow (1 lunes … 7 domingo), off (min) }. */
function kpEn_(t, tz) {
  var s = Utilities.formatDate(new Date(t), tz, 'yyyy-MM-dd-HH-mm-u-Z').split('-'), z = s[6] === '' ? '-' + s[7] : s[6];
  var off = (z.charAt(0) === '-' ? -1 : 1) * (Number(z.slice(1, 3)) * 60 + Number(z.slice(3, 5)));
  return { anio: Number(s[0]), mes: Number(s[1]), dia: Number(s[2]), h: Number(s[3]), m: Number(s[4]), dow: Number(s[5]), off: off };
}
/* La hora que se ve, en 12 horas (horapantalla.js): kpHm_ «5:30 p. m.» para el texto; kpHhmm_ «05:30» para los relojes,
   que llevan al lado su palabra del momento (kpMomento_). */
function kpHm_(f) { return horaPantallaHm_(f.h, f.m); }
function kpHhmm_(f) { return horaReloj_(f.h, f.m); }
function kpMomento_(f) { return horaMomento_(f.h); }
/* «actualizado» de la respuesta: un dato para el Worker (nombre del archivo y X-Actualizado), no se ve en la pantalla. */
function kpHoraDato_(f) { return ('0' + f.h).slice(-2) + ':' + ('0' + f.m).slice(-2); }
/* Un texto del calendario, limpio: sin etiquetas, correos, enlaces, montos, teléfonos ni números largos. */
function kpLimpio_(t, n) {
  return String(t == null ? '' : t).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ')
    .replace(/\S+@\S+/g, ' ').replace(/(?:https?:\/\/|www\.)\S+/gi, ' ')
    .replace(/(?:US|GT)?[$€£]\s?\d[\d.,]*/gi, ' ').replace(/\bQ\.?\s?\d[\d.,]*/g, ' ')
    .replace(/\b(?:USD|GTQ|EUR|MXN|US)\.?\s?\d[\d.,]*/gi, ' ')
    .replace(/\d[\d.,]*\s?(?:USD|GTQ|EUR|MXN|d[oó]lares|quetzales|euros|pesos)(?![A-Za-zÀ-ÿ])/gi, ' ')
    .replace(/\+?\d[\d\s().-]{5,}\d/g, ' ').replace(/\d{4,}/g, ' ')
    .replace(/[$€£]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s·,;:.-]+|[\s·,;-]+$/g, '').trim().slice(0, n || 60);
}

/* ── 1. El pedido del Kindle (por el Worker; sin sesión) ── */
/* doPost lo llama primero. Solo un POST de formulario con kpant=1 en el CUERPO; lo de la URL (e.parameter) no cuenta. */
function kindlePantallaPost_(e) {
  var pd = e && e.postData;
  if (!pd || !/^application\/x-www-form-urlencoded/i.test(String(pd.type || '')) || !/(^|&)kpant=1(&|$)/.test(String(pd.contents || ''))) return null;
  cupoCanal_('Otros'); cupoFuncion_('kindlePantallaPost_');
  var r;
  try { r = kpResponder_(kpCampos_(pd.contents)); } catch (x) { console.error('kindlePantallaPost_: ' + (x.stack || x)); r = { ok: false, estado: 500, error: 'Algo falló en el Hub.' }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function kpCampos_(cuerpo) {
  var o = {}, nombres = ['llave', 'ancho', 'alto', 'bateria', 'cargando', 'modo', 'op', 'boleto', 'vista', 'girar', 'libros', 'forzar', 'accion', 'i', 't', 'control', 'z', 'nav', 'tengo', 'navs', 'parte', 'libro', 'desde', 'version', 'diag'];
  String(cuerpo || '').split('&').forEach(function (par) {
    var i = par.indexOf('='), k = i < 0 ? par : par.slice(0, i), v = i < 0 ? '' : par.slice(i + 1);
    try { k = decodeURIComponent(k.replace(/\+/g, ' ')); v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (x) { return; }
    if (nombres.indexOf(k) >= 0 && !(k in o)) o[k] = v.slice(0, k === 'libros' ? 60000 : k === 'diag' ? 300 : 100);   // libros: títulos y autores (kindlelibros.js); diag: X-Kindle-Diag
  });
  return o;
}
/* La pantalla de esa llave, si sigue viva. */
function kpDeLlave_(llave) {
  if (typeof llave !== 'string' || !/^kdl_[a-f0-9]{64}$/.test(llave)) return null;
  var h = kpHuella_(llave);
  return kpPantallas_().filter(function (d) { return d.huella === h && !d.revocado; })[0] || null;
}
function kpResponder_(c) {
  var cache = CacheService.getScriptCache(), min = 'kp_min_' + Math.floor(Date.now() / 60000), n = Number(cache.get(min) || 0);
  if (n >= KP_POR_MIN_) return { ok: false, estado: 429, error: 'Demasiados pedidos: prueba en un minuto.' };
  cache.put(min, String(n + 1), 120);
  if (c.op === 'recoger') return kpRecoger_(String(c.boleto || ''));
  /* Emparejar el tablero desde el Kindle (#1170 T2, kindleemparejar.js): pedir un código (sin llave, con sus topes) y
     preguntar si ya lo aprobaron (con la llave que armó el Kindle, que hasta entonces no abre nada). */
  if (c.op === 'emparejar_pedir') return kpeEmparejarPedir_(c);
  if (c.op === 'emparejar_estado') return kpeEmparejarEstado_(String(c.llave || ''));
  var d = kpDeLlave_(String(c.llave || ''));
  if (!d) return { ok: false, estado: 401, error: 'Esta llave no es de una pantalla de bloqueo o ya se revocó. Crea otra en la app de Alma: Ajustes → Kindle.' };
  var modo = String(c.modo || '');
  if (KP_MODOS_.indexOf(modo) >= 0 && modo !== d.modo) kpCambiarModo_(d.id, modo);
  else modo = KP_MODOS_.indexOf(d.modo) >= 0 ? d.modo : 'mosaico';
  var bat = /^\d{1,3}$/.test(String(c.bateria || '')) ? Math.min(100, Number(c.bateria)) : null, carga = String(c.cargando) === '1';
  kpMarcarUltimo_(d, bat, carga, /^\d{1,4}$/.test(String(c.version || '')) ? Number(c.version) : null, kpDiag_(c.diag));   // la versión del tablero del Kindle (Worker: X-Kindle-Version) y su diagnóstico (X-Kindle-Diag)
  if (c.op === 'libros') return klClasificar_(String(c.libros || ''), String(c.forzar) === '1', kiIdioma_(d));   // Libros del Kindle: listas y filas sugeridas
  if (c.op === 'portadas') return kpoBuscar_(String(c.libros || ''), String(c.forzar) === '1');   // Libros del Kindle: portadas oficiales (kindleportadas.js)
  if (c.op === 'accion') return kxAccion_(d, c);   // los botones de Casa y Música desde KOReader (kindleacciones.js)
  /* Mis libros de un Kindle de familia (#1170 T7, kindlemislibros.js): la lista de SU carpeta y un libro por partes, solo
     si ese id está en su carpeta (Worker GET /libros/mios y GET /libros/mio/<id>). */
  if (c.op === 'libros_mios') return kmlParaKindle_(d);
  if (c.op === 'libro_parte') return kmlParte_(d, String(c.libro || ''), String(c.desde || ''));
  /* La Lectura de ESE perfil (#1170 T5): sus temas en el EPUB, sus fotos y su mapa (lectura.js, lecturaVista_). */
  if (c.op === 'lectura') return lecturaParaKindle_(/^\d{14}$/.test(String(c.tengo || '')) ? String(c.tengo) : '', kpfPerfil_(d));   // el EPUB de la Lectura para KOReader (lectura.js; Worker GET /lectura.epub)
  if (c.op === 'lectura_foto') return lecturaFotoUrl_(String(c.tengo || ''), String(c.t || ''), String(c.i || ''), kpfPerfil_(d));   // Ronda 8: la dirección de una foto de una edición guardada (Worker GET /lectura/foto/…)
  if (c.op === 'lectura_mapa') return lecturaMapa_(kpfPerfil_(d));   // Ronda 9: todo lo que el Kindle guarda para leer sin internet (lectura.js; Worker GET /lectura/mapa)
  var w = Math.round(Number(c.ancho) || 758), h = Math.round(Number(c.alto) || 1024);
  if (!(w >= 300 && w <= 2000 && h >= 400 && h <= 2800)) { w = 758; h = 1024; }
  if (c.op === 'arte') return kpArte_(w, h, kiIdioma_(d));
  if (c.op === 'lectura_lote') return kpLecturaLote_(d, String(c.navs || ''), w, h, bat, carga);   // Ronda 9: varias páginas de la Lectura en un solo pedido (Worker GET /lectura/lote)
  if (String(c.vista || '') === 'menu' && String(c.girar) === '0') return kpMenuTira_(d, w, h, String(c.nav || ''));   // la tira del menú de Libros, Enfoque y Ajustes (Kindle)
  var vista = KP_VISTAS_.indexOf(String(c.vista || '')) >= 0 ? String(c.vista) : '', dib = vista || modo;
  var base = { ok: true, modo: KP_MODO_KINDLE_[modo] || modo, nombre: kiT_(d, KP_MODO_NOMBRE_[modo]), renovar: KP_RENOVAR_, rotar: kpRotar_(), menu: kpfMenuTexto_(kpfPerfil_(d)) };   // menu: X-Tablero-Menu (kindleperfil.js)
  if (vista) base.vista = vista;
  if (KP_CON_IMAGEN_.indexOf(dib) < 0) { base.png = null; return base; }
  var hz = String(c.girar) === '0' && KP_SIN_GIRAR_.indexOf(dib) >= 0;
  if (hz) { var a = Math.max(w, h), b = Math.min(w, h); w = a; h = b; }
  /* Las pantallas del menú y, sin girar (KOReader), el Inicio (Ronda 8 · Inicio C): cada vez, sin caché, con sus zonas
     (Sonando cambia con un toque de ⏯ o ⏭ y el Kindle lo vuelve a pedir enseguida). */
  if ((KP_MENU_.indexOf(dib) >= 0 && vista) || (hz && dib === 'tablero' && c.op !== 'boleto')) return kpMenuVista_(d, dib, w, h, hz, bat, carga, String(c.nav || ''), base);
  var img = kpImagen_(dib, w, h, { bateria: bat, cargando: carga, horizontal: hz, perfil: kpfPerfil_(d) });
  base.actualizado = img.actualizado; base.ancho = w; base.alto = h; base.horizontal = hz;
  if (hz && dib === 'tablero') base.zonas = ktZonasMenu_(w, h);
  if (c.op === 'boleto') { base.boleto = kpDejarBoleto_(img.png); base.png = null; } else base.png = img.png;
  return base;
}
/* El menú de la izquierda solo, con «sel» marcada (Juan, 5-dic-2026: «al presionar Enfoque se cambia el menú, se ponen
   otras opciones, iconos diferentes»). Libros, Enfoque y Ajustes los dibuja el Kindle, pero su menú es ESTE: el mismo
   ktMenu_ del tablero, con las etiquetas del perfil, recortado a su franja (ancho = el borde derecho de ktZonasMenu_).
   El Kindle lo guarda y lo pinta a la izquierda (tablero_libros.lua, Libros:pintarTira). */
var KP_TIRAS_ = ['libros', 'enfoque', 'ajustes'];
function kpMenuTira_(d, w, h, sel) {
  var a = Math.max(w, h), b = Math.min(w, h), pf = kpfPerfil_(d);
  if (KP_TIRAS_.indexOf(sel) < 0) return { ok: false, estado: 400, error: kiT_(pf, 'Ese menú no existe.') };
  var lz = kpLienzo_(a, b, 34); lz.idioma = pf.idioma;
  var p = ktPincel_(lz);
  ktMenu_(p, sel, pf.menu);
  var ancho = Math.min(a, Math.round(p.X(KT_MENU_W_))), tira = kpLienzo_(ancho, b, 34);
  for (var y = 0; y < b; y++) tira.px.set(lz.px.subarray(y * a, y * a + ancho), y * ancho);
  tira.textos = lz.textos;
  return { ok: true, modo: 'menu', vista: 'menu', horizontal: true, ancho: a, alto: b, png: kpBase64_(kpPng_(tira)), zonas: ktZonasMenu_(a, b), menu: kpfMenuTexto_(pf),
    actualizado: kpHoraDato_(kpEn_(Date.now(), kpZonaJuan_())), rotar: kpRotar_() };
}
/* Una pantalla del menú (o el Inicio sin girar): cada vez, sin caché, con sus zonas (Sonando cambia con un toque de ⏯ o
   ⏭ y el Kindle lo vuelve a pedir enseguida). Deja en base el png, las zonas y lo de cada pantalla (boleto de Casa,
   versión y fotos de la Lectura). nav: Casa (pestaña, vista, página o los colores de una luz; no manda nada a la casa) o
   Lectura (índice, tema y página, archivo o búsqueda; no manda nada; lectura.js). */
function kpMenuVista_(d, dib, w, h, hz, bat, carga, nav, base) {
  var navCasa = /^(p\d|vista|pgant|pgsig|col\d{1,2})$/.test(nav) ? nav : '', pf = kpfPerfil_(d);   // lo que ve y hace esta llave (kindleperfil.js)
  var lzm = kpDibujar_(dib, w, h, Date.now(), { bateria: bat, cargando: carga, horizontal: hz, perfil: pf, casa: hz && dib === 'casa' && pf.puede('casa') ? { huella: d.huella, nav: navCasa } : null,
    lectura: dib === 'lectura' ? { nav: lecturaNavOk_(nav) ? nav : '', perfil: pf } : null,   // la Lectura de ESE perfil (#1170 T5)
    configurar: dib === 'configurar' ? kbVista_(d) : null,   // el QR de la configuración en el celular (#1170 T4, kindlebienvenida.js)
    mi_tablero: dib === 'spacio' && !pf.ve('spacio') ? kmtVista_(d) : null });   // Mi tablero de ese Kindle de familia: sus bloques o el QR de la asesoría (#1170 T6, kindlemitablero.js)
  base.png = kpBase64_(kpPng_(lzm)); base.actualizado = kpHoraDato_(kpEn_(Date.now(), kpZonaJuan_())); base.ancho = w; base.alto = h; base.horizontal = hz;
  if (hz) {
    base.zonas = [ktZonasMenu_(w, h), kmZonas_(lzm)].filter(Boolean).join(';');
    if (lzm.casa_ids && lzm.casa_ids.length) { base.boleto = kxCasaBoleto_(d, lzm.casa_ids, lzm.casa_firmas); base.firmas = (lzm.casa_firmas || []).join(','); }
    if (lzm.lectura_version) base.lectura = lzm.lectura_version;   // el Kindle baja el EPUB nuevo si no lo tiene (tablero_lectura.lua)
    if (lzm.lectura_fotos) base.fotos = lzm.lectura_fotos;   // Ronda 8: los huecos de las fotos («versión.tema.pieza:x,y,w,h;…»; kindlerevista.js)
    if (lzm.casa_visibles && typeof casaDispRevisarToca_ === 'function' && pf.puede('casa') && casaDispRevisarToca_(lzm.casa_visibles)) base.revisar = true;   // el Kindle pide corregir el estado (casadispositivos.js)
  }
  return base;
}
/* Ronda 9 · Lectura sin internet: varias páginas de la Lectura en UN pedido (lo que el Kindle guarda en segundo plano;
   Worker GET /lectura/lote). Cada pedido al Hub arranca el proyecto entero, lee la llave, la edición y el archivo: de a
   KP_LOTE_MAX_ páginas se paga eso una vez por lote y no por página. navs: «t0p0,t0p1,…» («-» = el índice); nunca una
   búsqueda (q…). Se corta a los KP_LOTE_SEG_ s (con al menos una página): lo que falte, el Kindle lo pide después. */
var KP_LOTE_MAX_ = 6, KP_LOTE_SEG_ = 20;
function kpLecturaLote_(d, navs, w, h, bat, carga) {
  var l = [];
  navs.split(',').slice(0, KP_LOTE_MAX_).forEach(function (n) { n = n === '-' ? '' : n; if ((n === '' || lecturaNavOk_(n)) && n.charAt(0) !== 'q' && l.indexOf(n) < 0) l.push(n); });
  if (!l.length) return { ok: false, estado: 400, error: kiT_(d, 'Faltan las páginas de la Lectura.') };
  var a = Math.max(w, h), b = Math.min(w, h), t0 = Date.now(), out = [], version = '';
  for (var i = 0; i < l.length; i++) {
    if (out.length && Date.now() - t0 > KP_LOTE_SEG_ * 1000) break;
    var r = kpMenuVista_(d, 'lectura', a, b, true, bat, carga, l[i], {});
    if (r.lectura) version = r.lectura;
    out.push({ nav: l[i], png: r.png, zonas: r.zonas || '', fotos: r.fotos || '' });
  }
  return { ok: true, lectura: version, ancho: a, alto: b, paginas: out };
}
/* Los minutos de tablero y de arte mientras carga: KP_ROTAR_, o KINDLE_TABLERO_ROTAR { tablero, arte } (1 a 120). */
function kpRotar_() {
  var r = kpLeer_('KINDLE_TABLERO_ROTAR', null) || {}, ok = function (v, def) { v = Math.round(Number(v)); return v >= 1 && v <= 120 ? v : def; };
  return { tablero: ok(r.tablero, KP_ROTAR_.tablero), arte: ok(r.arte, KP_ROTAR_.arte) };
}
/* op «arte»: la siguiente obra (kindlearte.js) y el pie (pantalla blanca con la franja del título), ya girado. */
function kpArte_(w, h, idioma) {
  var o = typeof kaSiguiente_ === 'function' ? kaSiguiente_() : null, rot = kpRotar_();
  if (!o) return { ok: true, arte: null, png: null, rotar: rot };
  var lz = kpGirar_(ktPieArte_(h, w, o, idioma), w, h);
  return { ok: true, arte: { url: o.url, respaldo: o.respaldo, titulo: o.titulo, artista: o.artista, fecha: o.fecha }, png: kpBase64_(kpPng_(lz)), rotar: rot, ancho: w, alto: h };
}
/* Camino B (KOReader con el plugin de TRMNL, que pide un JSON y luego baja la imagen de otra URL): la imagen queda 2 min
   bajo un BOLETO de un solo uso (32 hexadecimales al azar). En la URL de la imagen va solo el boleto, nunca la llave. */
function kpDejarBoleto_(b64) {
  var boleto = kpHuella_(Utilities.getUuid() + Utilities.getUuid()).slice(0, 32), cache = CacheService.getScriptCache(), partes = {}, n = Math.ceil(b64.length / 90000);
  for (var i = 0; i < n; i++) partes['kp_b_' + boleto + '_' + i] = b64.slice(i * 90000, (i + 1) * 90000);
  partes['kp_b_' + boleto] = String(n);
  cache.putAll(partes, 120);
  return boleto;
}
function kpRecoger_(boleto) {
  if (!/^[a-f0-9]{32}$/.test(boleto)) return { ok: false, estado: 404, error: 'Ese boleto no existe.' };
  var cache = CacheService.getScriptCache(), n = Number(cache.get('kp_b_' + boleto) || 0), trozos = [];
  if (!n) return { ok: false, estado: 404, error: 'Ese boleto ya se usó o venció.' };
  for (var i = 0; i < n; i++) { var t = cache.get('kp_b_' + boleto + '_' + i); if (t == null) return { ok: false, estado: 404, error: 'Ese boleto venció.' }; trozos.push(t); }
  cache.remove('kp_b_' + boleto);
  return { ok: true, png: trozos.join('') };
}
function kpCambiarModo_(id, modo) {
  var l = kpPantallas_(), d = l.filter(function (x) { return x.id === id; })[0];
  if (!d || KP_MODOS_.indexOf(modo) < 0) return null;
  d.modo = modo; kpGuardar_(KP_PROP_, l);
  return d;
}
/* El diagnóstico que manda el Kindle (Juan, 5-dic-2026: «al actualizar dice que no tiene internet», «no me deja hacer tap
   en … Ajustes»): la última búsqueda de actualización, cómo vio la red tablero.sh y los últimos toques (Comun.diag del
   complemento; el Worker ya lo limpió). Solo minúsculas, números y = : ; , @ . _ - y espacios, hasta 300; si no, nada. */
function kpDiag_(t) { t = String(t || ''); return /^[a-z0-9 =:;,@._-]{1,300}$/.test(t) ? t : ''; }
function kpMarcarUltimo_(d, bat, carga, ver, diag) {
  try {
    var u = kpLeer_(KP_PROP_ULT_, {}); if (!u || typeof u !== 'object') u = {};
    var ant = u[d.id] || {}, v = ver == null ? (ant.v == null ? null : ant.v) : ver, g = diag || ant.g || '';
    if (Date.now() - Number(ant.t || 0) < KP_ULT_MIN_ * 60000 && ant.c === carga && ant.v === v && (ant.g || '') === g) return;
    u[d.id] = { t: Date.now(), b: bat, c: carga, v: v, g: g }; kpGuardar_(KP_PROP_ULT_, u);
  } catch (e) { console.error('kpMarcarUltimo_: ' + e); }
}
/* La imagen de un modo (base64), una vez por minuto: la caché la comparten los Kindle con el mismo modo, tamaño y tipo
   de perfil (extra.perfil, kindleperfil.js: un Kindle de familia nunca recibe la imagen con «Hoy en Spacio»). */
function kpImagen_(modo, w, h, extra) {
  extra = extra || {};
  var ahora = Date.now(), tz = kpZonaJuan_(), act = kpHoraDato_(kpEn_(ahora, tz)), pf = extra.perfil || kpfPerfil_(null);
  var clave = ['kp_img', modo, pf.clave + (pf.idioma === 'es' ? '' : '-' + pf.idioma), w, h, Math.floor(ahora / 60000), extra.bateria == null ? '' : extra.bateria, extra.cargando ? 1 : 0, extra.horizontal ? 'h' : 'g'].join('_'), cache = CacheService.getScriptCache();
  try { var g = cache.get(clave); if (g) return { png: g, actualizado: act }; } catch (e) {}
  var lz = kpDibujar_(modo, w, h, ahora, Object.assign({}, extra, { perfil: pf })), b64 = kpBase64_(kpPng_(lz));
  if (b64.length < 95000) { try { cache.put(clave, b64, 120); } catch (e) {} }
  return { png: b64, actualizado: act, textos: lz.textos };
}
/* Dibuja un modo y devuelve el lienzo (las pruebas leen lienzo.textos). Con extra.horizontal (KP_SIN_GIRAR_), w × h ya es
   horizontal y no se gira; sin él, w × h es la pantalla de pie y lo horizontal se dibuja en h × w y se gira (kpGirar_).
   extra.perfil (kpfPerfil_ de la llave; sin él, el administrador principal en Ajustes) decide el menú y si hay Spacio:
   sin «ve spacio», los datos de Spacio ni se leen (datos.ve_spacio = false) y la pestaña es «Mi tablero». */
function kpDibujar_(modo, w, h, ahora, extra) {
  var hz = !!(extra && extra.horizontal) && KP_SIN_GIRAR_.indexOf(modo) >= 0, W = hz ? w : h, H = hz ? h : w;
  var gira = function (lz) { return hz ? lz : kpGirar_(lz, w, h); }, pf = (extra && extra.perfil) || kpfPerfil_(null);
  var tz = kpZonaJuan_(), datos = { ahora: ahora, tz: tz, etiqueta: kpEtiquetaZona_(tz), gc: kpEn_(ahora, KP_ZONAS_.gc), mad: kpEn_(ahora, KP_ZONAS_.mad),
    hoy: kpEn_(ahora, tz), bateria: extra && extra.bateria, cargando: !!(extra && extra.cargando), menu: pf.menu, ve_spacio: pf.ve('spacio'),
    idioma: pf.idioma || 'es' };   // el idioma de la llave (kindleidioma_vistas.js): kiT_(d, …) y, en el pincel, kiT_(p, …)
  if (KP_MENU_.indexOf(modo) >= 0 && extra && extra.vista !== false && (modo !== 'familia' || hz)) {
    if (modo === 'spacio' && datos.ve_spacio) datos.spacio = kmSpacio_();
    if (modo === 'casa') datos.casa = kmCasa_(extra.casa);
    if (modo === 'musica') datos.musica = kmMusica_();
    if (modo === 'lectura') datos.lectura = kmLectura_(extra.lectura);
    if (modo === 'configurar') datos.configurar = extra.configurar || null;
    if (modo === 'spacio' && !datos.ve_spacio) datos.mi_tablero = extra.mi_tablero || null;   // Mi tablero de ESA llave (#1170 T6, kmtVista_)
    if (modo === 'familia') datos.ritmo = kpRitmo_(ahora);
    if (modo === 'ciudades') { datos.climaGC = kpClima_(KP_ZONAS_.gc); datos.climaMAD = kpClima_(KP_ZONAS_.mad); }
    var lzm = gira(kmDibujar_(modo, W, H, datos));
    if (datos.lectura && datos.lectura.doc) lzm.lectura_version = datos.lectura.doc.version;
    if (datos.casa) { lzm.casa_ids = datos.casa.ids; lzm.casa_firmas = datos.casa.firmas; lzm.casa_visibles = datos.casa.visibles; }
    return lzm;
  }
  if (modo === 'familia') { datos.ritmo = kpRitmo_(ahora); return kpFamilia_(w, h, datos); }
  if (modo === 'fecha') return kpFecha_(w, h, datos);
  if (modo === 'horizontal') { datos.clima = kpClima_(tz); if (datos.ve_spacio) datos.spacio = kpSpacioHoy_(); return gira(kpHorizontal_(W, H, datos)); }
  if (modo === 'tablero') {
    /* Inicio C (Ronda 8): los mismos bloques siempre; Sonando con lo de la pantalla Música, Casa solo con cuántos. */
    datos.clima = kpClima_(tz); if (datos.ve_spacio) datos.spacio = kpSpacioHoy_(); datos.ritmo = kpRitmo_(ahora); datos.musica = kmMusica_(); datos.casa = kpCasaInicio_();
    return gira(ktTablero_(W, H, datos));
  }
  if (modo === 'reposo') return gira(ktReposo_(W, H, datos));
  return kpMosaico_(w, h, datos);
}

/* ── 2. El calendario «Nuestro ritmo» (solo lectura) ── */
function kpCalRitmo_() { return kpCalRitmoBuscar_().cal; }
/* El calendario y, si no está, POR QUÉ (arreglos del Kindle, 29-nov: Familia decía siempre «todavía no lo veo»):
   { cal, estado: ok | sin (nadie lo eligió y no hay uno con ese nombre) | no_ve (está elegido pero la cuenta del Hub no lo
   abre: p. ej. después de cambiar de cuenta) | trabajo (es el calendario de trabajo de Juan) | permiso (el Hub no tiene
   permiso de leer calendarios), detalle (el error de Google, para el robot) }. */
function kpCalRitmoBuscar_() {
  var id = String(PropertiesService.getScriptProperties().getProperty(KP_PROP_RITMO_) || '').trim(), cal = null, err = '';
  var anota = function (e) { if (!err) err = String((e && e.message) || e || ''); };
  if (id) { try { cal = CalendarApp.getCalendarById(id); } catch (e) { anota(e); } if (!cal) { try { cal = CalendarApp.subscribeToCalendar(id); } catch (e) { anota(e); } } }
  if (!cal) { try { cal = (CalendarApp.getCalendarsByName('Nuestro ritmo') || [])[0] || null; } catch (e) { anota(e); } }
  if (!cal) { try { cal = CalendarApp.getAllCalendars().filter(function (c) { return /^nuestro ritmo/i.test(String(c.getName() || '')); })[0] || null; } catch (e) { anota(e); } }
  if (cal && kpEsDeJuan_(cal.getId())) return { cal: null, estado: 'trabajo', detalle: '' };
  if (cal) return { cal: cal, estado: 'ok', detalle: '' };
  return { cal: null, estado: /permission|permiso|authoriz|autoriz/i.test(err) ? 'permiso' : id ? 'no_ve' : 'sin', detalle: err };
}
/* El calendario de trabajo de Juan nunca es «Nuestro ritmo» (ahí hay huéspedes y citas del negocio). */
function kpEsDeJuan_(id) {
  id = String(id || '').trim().toLowerCase(); if (!id) return false;
  var p = PropertiesService.getScriptProperties(), juan = String(p.getProperty('CALENDARIO_JUAN') || '').trim().toLowerCase();
  var princ = ''; try { princ = String(((typeof adminsOp_ === 'function' ? adminsOp_() : []).filter(function (a) { return a && a.principal; })[0] || {}).email || '').toLowerCase(); } catch (e) {}
  return id === juan || (!!princ && id === princ);
}
/* Los eventos de hoy y mañana (5 min en la caché): solo hora, título y la primera línea de la descripción, limpios. */
function kpRitmo_(ahora) {
  var cache = CacheService.getScriptCache(), clave = 'kp_ritmo_' + Math.floor(ahora / 300000);
  try { var g = JSON.parse(cache.get(clave) || 'null'); if (g) return kpRitmoAhora_(g, ahora); } catch (e) {}
  var b = kpCalRitmoBuscar_(), cal = b.cal;
  if (!cal) return { estado: b.estado, hoy: [], manana: [] };
  var r;
  try {
    var tz = cal.getTimeZone() || kpZonaJuan_(), f = kpEn_(ahora, tz);
    var ini = Date.UTC(f.anio, f.mes - 1, f.dia) - f.off * 60000, dia = 864e5;
    var de = function (a, b) {
      return (cal.getEvents(new Date(a), new Date(b)) || []).map(function (ev) {
        var t0 = ev.getStartTime().getTime(), t1 = ev.getEndTime().getTime(), todo = ev.isAllDayEvent && ev.isAllDayEvent();
        var desc = ''; try { desc = String(ev.getDescription() || '').split(/\n|<br\s*\/?>/i)[0]; } catch (x) {}
        return { t0: t0, t1: t1, todo: !!todo, ini: todo ? '' : kpHm_(kpEn_(Math.max(t0, a), tz)), fin: todo ? '' : (t1 >= b ? '' : kpHm_(kpEn_(t1, tz))),
          t: kpLimpio_(ev.getTitle(), 44), s: kpLimpio_(desc, 56) };
      }).filter(function (x) { return x.t; }).sort(function (x, y) { return x.t0 - y.t0; }).slice(0, 30);
    };
    r = { estado: 'ok', nombre: kpLimpio_(cal.getName(), 40), hoy: de(ini, ini + dia), manana: de(ini + dia, ini + 2 * dia) };
  } catch (e) { console.error('kpRitmo_: ' + e); r = { estado: 'error', hoy: [], manana: [] }; }
  try { cache.put(clave, JSON.stringify(r), 300); } catch (e) {}
  return kpRitmoAhora_(r, ahora);
}
/* Marca lo que ya pasó y lo de AHORA (o lo que sigue, si en este momento no hay nada). */
function kpRitmoAhora_(r, ahora) {
  var ya = false;
  (r.hoy || []).forEach(function (x) {
    x.paso = !x.todo && x.t1 <= ahora; x.ahora = !x.todo && x.t0 <= ahora && ahora < x.t1; x.sigue = false;
    if (x.ahora) ya = true;
  });
  if (!ya) { var s = (r.hoy || []).filter(function (x) { return !x.todo && x.t0 > ahora; })[0]; if (s) s.sigue = true; }
  return r;
}

/* ── 3. Los modos (diseñados en 1264 × 1680 y escalados al Kindle, centrados) ── */
function kpEscala_(w, h) {
  var U = Math.min(w / 1264, h / 1680), ox = (w - 1264 * U) / 2, oy = (h - 1680 * U) / 2;
  return { U: U, X: function (v) { return ox + v * U; }, Y: function (v) { return oy + v * U; }, S: function (v) { return v * U; } };
}
/* Marcas de minutos alrededor de una ficha (como el reloj del iPhone): 60 rayas por el borde de un «súper círculo». */
function kpMarcas_(lz, k, caja, encendidas, cOn, cOff) {
  var cx = (caja[0] + caja[2]) / 2, cy = (caja[1] + caja[3]) / 2, a = (caja[2] - caja[0]) / 2 - k.S(26), b = (caja[3] - caja[1]) / 2 - k.S(26), n = 7, N = 1200;
  var pts = [], acum = [0], i;
  for (i = 0; i <= N; i++) {
    var t = -Math.PI / 2 + 2 * Math.PI * i / N, c = Math.cos(t), s = Math.sin(t);
    pts.push([a * (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), 2 / n), b * (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), 2 / n)]);
    if (i) acum.push(acum[i - 1] + Math.sqrt(Math.pow(pts[i][0] - pts[i - 1][0], 2) + Math.pow(pts[i][1] - pts[i - 1][1], 2)));
  }
  var L = acum[N], j = 0;
  for (i = 0; i < 60; i++) {
    var meta = L * i / 60; while (acum[j] < meta) j++;
    var p = pts[j], q2 = pts[Math.min(j + 1, N)], q1 = pts[Math.max(j - 1, 0)], tx = q2[0] - q1[0], ty = q2[1] - q1[1], tl = Math.sqrt(tx * tx + ty * ty) || 1;
    var nx = ty / tl, ny = -tx / tl; if (nx * p[0] + ny * p[1] < 0) { nx = -nx; ny = -ny; }
    var l = k.S(26 * (i % 5 === 0 ? 1.35 : 1));
    kpRaya_(lz, cx + p[0], cy + p[1], cx + p[0] - nx * l, cy + p[1] - ny * l, k.S(5), i <= encendidas ? cOn : cOff);
  }
}
function kpSemana_(hoy) {   // los 7 días (lunes a domingo) de esta semana: [{ n, hoy }]
  var t = Date.UTC(hoy.anio, hoy.mes - 1, hoy.dia) - (hoy.dow - 1) * 864e5, out = [];
  for (var i = 0; i < 7; i++) { var d = new Date(t + i * 864e5); out.push({ n: d.getUTCDate(), hoy: i === hoy.dow - 1 }); }
  return out;
}
function kpDifHoras_(d) { var x = (d.mad.off - d.gc.off) / 60; return (x >= 0 ? '+' : '−') + Math.abs(x).toString().replace('.', ','); }
function kpPie_(d) { return kiT_(d, 'actualizado {h} · {zona}', { h: kivHm_(d, d.hoy.h, d.hoy.m), zona: d.etiqueta }); }

/* «batería 82 % · enchufado» (en el idioma de la llave). */
function kpBateria_(d) { return kiT_(d, 'batería {n} %', { n: d.bateria }) + (d.cargando ? kiT_(d, ' · enchufado') : ''); }
/* A · Mosaico. */
function kpMosaico_(w, h, d) {
  var fondo = 204, ficha = 51, claro = 255, k = kpEscala_(w, h), lz = kpLienzo_(w, h, fondo);
  kpCaja_(lz, 0, 0, w, h, 0, fondo);
  var g = 60, t = (1264 - 3 * g) / 2, r = 84, top = 150, X = k.X, Y = k.Y, S = k.S;
  var caja = function (c, f) { var x = g + c * (t + g), y = top + f * (t + g); return [X(x), Y(y), X(x + t), Y(y + t)]; };
  if (d.bateria != null) kpTexto_(lz, X(1264 - g - 8), Y(92), kpBateria_(d), 'medio', S(26), 102, 'rm');
  [['GC', d.gc, 'Guatemala'], ['VLC', d.mad, kpDifHoras_(d) + ' h']].forEach(function (z, c) {
    var bx = caja(c, 0), cx = (bx[0] + bx[2]) / 2; kpCaja_(lz, bx[0], bx[1], bx[2], bx[3], S(r), ficha);
    kpMarcas_(lz, k, bx, z[1].m, claro, 102);
    kpTexto_(lz, cx, bx[1] + S(150), z[0], 'semi', S(44), claro, 'mm');
    var hora = kpHhmm_(z[1]);
    kpTexto_(lz, cx, bx[1] + S(t / 2 + 28), hora, 'reloj', S(205), claro, 'mm');
    var pie = z[2] + ' · ' + kivMomento_(d, z[1].h);
    kpTexto_(lz, cx, bx[3] - S(130), pie, 'medio', S(pie.length > 14 ? 28 : 36), 170, 'mm');
  });
  var hoy = d.hoy, bx = caja(0, 1), cx = (bx[0] + bx[2]) / 2;
  kpCaja_(lz, bx[0], bx[1], bx[2], bx[3], S(r), ficha);
  var dia = kivDia_(d, hoy.dow), dd = dia.charAt(0).toUpperCase() + dia.slice(1, 3), mm = kivMes_(d, hoy.mes).slice(0, 3);
  kpTexto_(lz, cx - S(8), bx[1] + S(118), dd, 'negra', S(78), claro, 'rm');
  kpTexto_(lz, cx + S(8), bx[1] + S(118), mm, 'negra', S(78), 170, 'lm');
  kpTexto_(lz, cx, bx[1] + S(t / 2 + 70), String(hoy.dia), 'negra', S(330), claro, 'mm');
  bx = caja(1, 1); kpCaja_(lz, bx[0], bx[1], bx[2], bx[3], S(r), ficha);
  kpTexto_(lz, bx[0] + S(52), bx[1] + S(78), kivMes_(d, hoy.mes).toUpperCase(), 'negra', S(38), claro, 'lm');
  var cw = (t - 80) / 7, x0 = 40, y0 = 140, rh = 60;
  kivSemana_(d).forEach(function (l, i) { kpTexto_(lz, bx[0] + S(x0 + cw * (i + 0.5)), bx[1] + S(y0), l, 'medio', S(30), 170, 'mm'); });
  var primero = (hoy.dow - 1 - (hoy.dia - 1) % 7 + 7) % 7, dias = new Date(Date.UTC(hoy.anio, hoy.mes, 0)).getUTCDate();
  var paso = rh;
  for (var n = 1; n <= dias; n++) {
    var pos = primero + n - 1, col = pos % 7, fil = Math.floor(pos / 7), xx = bx[0] + S(x0 + cw * (col + 0.5)), yy = bx[1] + S(y0 + paso * (fil + 1));
    if (n === hoy.dia) { kpCirculo_(lz, xx, yy, S(30), claro); kpTexto_(lz, xx, yy, String(n), 'negra', S(32), ficha, 'mm'); }
    else kpTexto_(lz, xx, yy, String(n), 'semi', S(32), col >= 5 ? 153 : claro, 'mm');
  }
  var yf = top + 2 * (t + g); kpCaja_(lz, X(g), Y(yf), X(1264 - g), Y(yf + 240), S(r), ficha);
  var cw2 = (1264 - 2 * g - 80) / 7, nombres = kivSemana_(d, true);
  kpSemana_(hoy).forEach(function (x, i) {
    var xx = X(g + 40 + cw2 * (i + 0.5));
    kpTexto_(lz, xx, Y(yf + 85), nombres[i], 'medio', S(32), 170, 'mm');
    if (x.hoy) { kpCaja_(lz, xx - S(54), Y(yf + 122), xx + S(54), Y(yf + 218), S(30), claro); kpTexto_(lz, xx, Y(yf + 170), String(x.n), 'negra', S(54), ficha, 'mm'); }
    else kpTexto_(lz, xx, Y(yf + 170), String(x.n), 'semi', S(54), claro, 'mm');
  });
  kpTexto_(lz, w / 2, Y(1680 - 42), kpPie_(d), 'medio', S(26), 102, 'mm');
  return lz;
}

/* Familia · «Nuestro ritmo». */
function kpFamilia_(w, h, d) {
  var papel = 238, tinta = 17, gris = 119, k = kpEscala_(w, h), lz = kpLienzo_(w, h, papel), X = k.X, Y = k.Y, S = k.S, g = 80, hoy = d.hoy, R = d.ritmo || {};
  kpCaja_(lz, 0, 0, w, h, 0, papel);
  kpTexto_(lz, X(g), Y(120), kiT_(d, 'Nuestro ritmo'), 'serif', S(92), tinta, 'ls');
  var todoDia = (R.hoy || []).filter(function (x) { return x.todo; })[0];
  var sub = kivFecha_(d, hoy) + (todoDia ? ' · ' + todoDia.t : '');
  kpTexto_(lz, X(g), Y(185), kpRecortar_(sub, 'cursiva', S(46), S(760)), 'cursiva', S(46), gris, 'ls');
  kpTexto_(lz, X(1264 - g), Y(95), 'GC  ' + kivHm_(d, d.gc.h, d.gc.m), 'semi', S(40), tinta, 'rs');
  kpTexto_(lz, X(1264 - g), Y(150), 'VLC  ' + kivHm_(d, d.mad.h, d.mad.m), 'medio', S(40), gris, 'rs');
  kpCaja_(lz, X(g), Y(223), X(1264 - g), Y(227), 0, tinta);
  var y = 270, rh = 112, max = 10, lista = (R.hoy || []).filter(function (x) { return !x.todo; });
  if (R.estado !== 'ok' || !lista.length) {
    var aviso = R.estado === 'ok' ? [kiT_(d, 'Hoy no hay nada en «Nuestro ritmo».'), kiT_(d, 'Disfruten el día.')]
      : [kiT_(d, 'Todavía no veo el calendario «Nuestro ritmo».'), kiT_(d, '1. En Google Calendar, ábrelo → Configuración y uso compartido.'), kiT_(d, '2. Compártelo con la cuenta del Hub: «Ver todos los detalles».'), kiT_(d, '3. En la app de Alma: Ajustes → Kindle → pega su id.')];
    aviso.forEach(function (l, i) { kpTexto_(lz, X(g), Y(y + 60 + i * 70), kpRecortar_(l, i ? 'medio' : 'semi', S(i ? 34 : 42), S(1264 - 2 * g)), i ? 'medio' : 'semi', S(i ? 34 : 42), i ? gris : tinta, 'ls'); });
    y += max * rh;
  } else {
    var foco = 0; lista.forEach(function (x, i) { if (x.ahora || x.sigue) foco = i; });
    var desde = Math.max(0, Math.min(foco - 2, lista.length - max));
    lista.slice(desde, desde + max).forEach(function (x) {
      var top = y, bot = y + rh - 14, c1, c2, c3;
      if (x.ahora) { kpCaja_(lz, X(g - 16), Y(top - 6), X(1264 - g + 16), Y(bot + 6), S(20), tinta); c1 = papel; c2 = papel; c3 = 187; }
      else if (x.paso) { c1 = 153; c2 = 153; c3 = 170; }
      else { c1 = tinta; c2 = tinta; c3 = gris; }
      if (x.sigue) kpBorde_(lz, X(g - 16), Y(top - 6), X(1264 - g + 16), Y(bot + 6), S(20), S(4), tinta);
      kpTexto_(lz, X(g + 10), Y(top + 36), kivHoraTexto_(d, x.ini), 'semi', S(31), c1, 'lm');
      if (x.fin) kpTexto_(lz, X(g + 10), Y(top + 80), kivHoraTexto_(d, x.fin), 'medio', S(24), c3, 'lm');
      kpRaya_(lz, X(g + 190), Y(top + 6), X(g + 190), Y(bot - 6), S(3), c3);
      var etiqueta = x.ahora ? kiT_(d, 'AHORA') : x.sigue ? kiT_(d, 'SIGUE') : '', anchoT = 1264 - 2 * g - 240 - (etiqueta ? 150 : 0);
      kpTexto_(lz, X(g + 230), Y(top + 36), kpRecortar_(x.t, 'semi', S(46), S(anchoT)), 'semi', S(46), c2, 'lm');
      if (x.s) kpTexto_(lz, X(g + 230), Y(top + 80), kpRecortar_(x.s, 'medio', S(30), S(1264 - 2 * g - 240)), 'medio', S(30), c3, 'lm');
      if (etiqueta) kpTexto_(lz, X(1264 - g - 10), Y(top + 36), etiqueta, 'negra', S(30), x.ahora ? papel : tinta, 'rm');
      y += rh;
    });
    y = Math.max(y, 270 + Math.min(lista.length, max) * rh);
  }
  kpCaja_(lz, X(g), Y(y + 8), X(1264 - g), Y(y + 11), 0, tinta);
  var man = (R.manana || []).slice(0, 4).map(function (x) { return x.todo ? x.t : x.t + ' ' + kivHoraTexto_(d, x.ini); });
  var dm = kivDia_(d, hoy.dow % 7 + 1);
  kpTexto_(lz, X(g), Y(y + 80), kiT_(d, 'Mañana'), 'serif', S(54), tinta, 'lm');
  kpTexto_(lz, X(g + 230), Y(y + 80), kpRecortar_([dm].concat(man.length ? man : R.estado === 'ok' ? [kiT_(d, 'nada todavía')] : []).join(' · '), 'medio', S(32), S(1264 - 2 * g - 230)), 'medio', S(32), gris, 'lm');
  kpTexto_(lz, w / 2, Y(1680 - 92), kiT_(d, KP_FRASE_), 'cursiva', S(34), gris, 'mm');
  kpTexto_(lz, w / 2, Y(1680 - 38), kpPie_(d), 'medio', S(24), gris, 'mm');
  return lz;
}

/* Solo fecha: el día grande, tranquilo. */
function kpFecha_(w, h, d) {
  var papel = 238, tinta = 17, gris = 119, k = kpEscala_(w, h), lz = kpLienzo_(w, h, papel), X = k.X, Y = k.Y, S = k.S, hoy = d.hoy;
  kpCaja_(lz, 0, 0, w, h, 0, papel);
  kpTexto_(lz, w / 2, Y(330), kivDia_(d, hoy.dow), 'cursiva', S(130), tinta, 'mm');
  kpCaja_(lz, X(380), Y(450), X(884), Y(453), 0, tinta);
  kpTexto_(lz, w / 2, Y(860), String(hoy.dia), 'negra', S(kpCabe_(String(hoy.dia), 'negra', 640, 1000)), tinta, 'mm');
  kpCaja_(lz, X(380), Y(1250), X(884), Y(1253), 0, tinta);
  kpTexto_(lz, w / 2, Y(1370), kivMes_(d, hoy.mes) + ' ' + hoy.anio, 'serif', S(110), tinta, 'mm');
  kpTexto_(lz, w / 2, Y(1680 - 48), kpPie_(d), 'medio', S(26), gris, 'mm');
  return lz;
}

/* ── 4. Ajustes → Kindle → Pantalla de bloqueo (alma/kindle.html): solo el administrador principal con su sesión ── */
function kpVista_(d, u) {
  var x = (u || {})[d.id] || {};
  return { id: d.id, nombre: d.nombre, perfil: kpfVista_(d), modo: KP_MODOS_.indexOf(d.modo) >= 0 ? d.modo : 'mosaico', creado: kpFecha2_(d.creado), revocado: !!d.revocado,
    ultimo: kpFecha2_(x.t), bateria: x.b == null ? null : x.b, cargando: !!x.c, version: x.v == null ? null : x.v };
}
/* Robot kindle_versiones: qué versión del tablero tiene cada Kindle vivo, para comprobar que un cambio llegó a TODOS
   (Juan, 2-dic-2026: «cada vez que hagamos cambios en el tablero, los cambios se deben reflejar en ambos Kindle»).
   Solo nombre, versión y cuándo se vio; nada de llaves ni huellas. al_dia = todos tienen la más alta (o la pedida). */
function kpVersionesRobot_(b) {
  var u = kpLeer_(KP_PROP_ULT_, {}) || {}, l = kpPantallas_().filter(function (d) { return !d.revocado; }).map(function (d) {
    var x = u[d.id] || {}; return { nombre: d.nombre, version: x.v == null ? null : Number(x.v), ultimo: kpFecha2_(x.t), diag: x.g || '' };
  });
  var meta = /^\d{1,4}$/.test(String((b || {}).version || '')) ? Number(b.version) : l.reduce(function (m, k) { return Math.max(m, k.version || 0); }, 0);
  var atras = l.filter(function (k) { return k.version == null || k.version < meta; }).map(function (k) { return k.nombre; });   // sin versión = atrasado (null >= 0 da true en JS)
  return { ok: true, version: meta, al_dia: meta > 0 && atras.length === 0, atrasados: atras, kindles: l };
}
function kpFecha2_(t) { return t ? Utilities.formatDate(new Date(Number(t)), kpZonaJuan_(), 'yyyy-MM-dd HH:mm') : ''; }   // hora interna: alma/kindle.html la muestra con SAHora.deTexto
function kindlePantallaListaApi_(ses) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal ve la pantalla de bloqueo.' };
  var u = kpLeer_(KP_PROP_ULT_, {}) || {}, cal = null, ritmo = { listo: false };
  try { cal = kpCalRitmo_(); } catch (e) {}
  if (cal) ritmo = { listo: true, nombre: kpLimpio_(cal.getName(), 40) };
  var cuenta = ''; try { cuenta = String(Session.getEffectiveUser().getEmail() || ''); } catch (e) {}
  ritmo.cuenta = cuenta;
  return { ok: true, pantallas: kpPantallas_().filter(function (d) { return !d.revocado; }).map(function (d) { return kpVista_(d, u); }).reverse(), revocadas: kpRevocadas_(),
    modos: KP_MODOS_.map(function (m) { return { id: m, nombre: KP_MODO_NOMBRE_[m] }; }), renovar: KP_RENOVAR_, ritmo: ritmo };
}
/* { nombre, perfil (principal | familia), perfil_nombre } → una llave nueva para el archivo de configuración del Kindle.
   Se devuelve UNA vez; el Hub guarda su huella y su perfil (kindleperfil.js). Lo de siempre es que el Kindle se empareje
   solo (kindleemparejar.js, #1170 T2); esta queda para un Kindle con la extensión vieja. */
function kindlePantallaCrearApi_(ses, b) {
  var adm = llavesAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal crea la llave de la pantalla.' };
  var semilla = Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid() + Date.now();
  var llave = 'kdl_' + kpHuella_(semilla), r = kpNueva_(adm, b, kpHuella_(llave));
  if (!r.ok) return r;
  return { ok: true, llave: llave, pantalla: kpVista_(r.d, {}) };
}
/* Una pantalla nueva en KINDLE_PANTALLAS (solo su huella) con el perfil que eligió el principal (kpfDeAjustes_): la usan
   «Crear llave» y la aprobación del código de un tablero (kindlePantallaAprobarApi_). → { ok, d } o { ok: false, error }. */
function kpNueva_(adm, b, huella) {
  var pf = kpfDeAjustes_(b); if (!pf.ok) return pf;
  if (!/^[a-f0-9]{64}$/.test(String(huella || ''))) return { ok: false, error: 'Esa llave no tiene la forma de siempre.' };
  var l = kpPantallas_(), vivas = l.filter(function (d) { return !d.revocado; });
  if (vivas.some(function (d) { return d.huella === huella; })) return { ok: false, error: 'Ese Kindle ya está aprobado.' };
  if (vivas.length >= KP_MAX_) return { ok: false, error: 'Ya hay ' + KP_MAX_ + ' pantallas de bloqueo. Revoca una antes de crear otra.' };
  var ahora = Date.now(), nombre = String((b && b.nombre) || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Kindle';
  var id = 'p' + ahora.toString(36); while (l.some(function (x) { return x.id === id; })) id += 'x';   // único: también es el pid de su Lectura (#1170 T5)
  var d = { id: id, nombre: nombre, huella: huella, modo: 'mosaico', creado: ahora, revocado: 0, por: adm.email, perfil: pf.perfil };
  l = l.filter(function (x) { return !(x.revocado && ahora - x.revocado > 30 * 864e5); }); l.push(d); kpGuardar_(KP_PROP_, l);
  return { ok: true, d: d };
}
/* { id, modo } → el modo de esa pantalla (lo toma en su próxima renovación). */
function kindlePantallaModoApi_(ses, b) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal cambia la pantalla de bloqueo.' };
  var modo = String((b && b.modo) || '');
  if (KP_MODOS_.indexOf(modo) < 0) return { ok: false, error: 'Ese modo no existe.' };
  var d = kpCambiarModo_(String((b && b.id) || ''), modo);
  if (!d || d.revocado) return { ok: false, error: 'Esa pantalla ya no está en la lista.' };
  return { ok: true, pantalla: kpVista_(d, kpLeer_(KP_PROP_ULT_, {}) || {}) };
}
function kindlePantallaRevocarApi_(ses, b) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal revoca la pantalla de bloqueo.' };
  var l = kpPantallas_(), d = l.filter(function (x) { return x.id === String((b && b.id) || ''); })[0];
  if (!d) return { ok: false, error: 'Esa pantalla ya no está en la lista.' };
  if (!d.revocado) { d.revocado = Date.now(); kpGuardar_(KP_PROP_, l); }
  return { ok: true };
}
/* Deshacer un revocado (Juan, 2-dic-2026: «Revoqué mi Kindle por error»). La misma llave vuelve a abrir su pantalla
   durante 30 días; después el Hub ya la borró y hay que emparejarlo de nuevo. Solo el principal. */
function kindlePantallaRestaurarApi_(ses, b) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal restaura una pantalla.' };
  return kpRestaurar_(String((b && b.id) || ''));
}
function kpRestaurar_(id) {
  var l = kpPantallas_(), d = l.filter(function (x) { return x.id === id; })[0];
  if (!d) return { ok: false, error: 'Esa pantalla ya no está: se borró a los 30 días. Empareja el Kindle de nuevo.' };
  if (!d.revocado) return { ok: true, pantalla: kpVista_(d, {}) };
  var vivas = l.filter(function (x) { return !x.revocado; });
  if (vivas.some(function (x) { return x.huella === d.huella; })) return { ok: false, error: 'Ese Kindle ya tiene otra pantalla aprobada.' };
  if (vivas.length >= KP_MAX_) return { ok: false, error: 'Ya hay ' + KP_MAX_ + ' pantallas de bloqueo. Revoca una antes de restaurar esta.' };
  d.revocado = 0; kpGuardar_(KP_PROP_, l);
  return { ok: true, pantalla: kpVista_(d, kpLeer_(KP_PROP_ULT_, {}) || {}) };
}
/* Las revocadas que aún se pueden restaurar (las de los últimos 30 días), sin llaves ni huellas. */
function kpRevocadas_() {
  var ahora = Date.now();
  return kpPantallas_().filter(function (d) { return d.revocado && ahora - d.revocado <= 30 * 864e5; })
    .map(function (d) { return { id: d.id, nombre: d.nombre, revocado: kpFecha2_(d.revocado) }; }).reverse();
}
/* Robot: { id? } → sin id, la lista de revocadas; con id, la restaura (lo pidió Juan). */
function kpRestaurarRobot_(b) {
  var id = String((b && b.id) || '');
  return id ? kpRestaurar_(id) : { ok: true, revocadas: kpRevocadas_() };
}
/* { calendario } → el id de «Nuestro ritmo» (compartido con la cuenta del Hub). Nunca el calendario de trabajo de Juan. */
function kindlePantallaRitmoApi_(ses, b) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal elige el calendario.' };
  var id = String((b && b.calendario) || '').trim();
  if (!/^[^\s<>"']{5,200}$/.test(id)) return { ok: false, error: 'Pega el id del calendario: está en Google Calendar → Configuración de «Nuestro ritmo» → Integrar el calendario.' };
  if (kpEsDeJuan_(id)) return { ok: false, error: 'Ese es tu calendario de trabajo (tiene huéspedes). Aquí va solo «Nuestro ritmo».' };
  var cal = null; try { cal = CalendarApp.getCalendarById(id); } catch (e) {}
  if (!cal) { try { cal = CalendarApp.subscribeToCalendar(id); } catch (e) {} }
  if (!cal) return { ok: false, error: 'La cuenta del Hub todavía no ve ese calendario: compártelo con ella con «Ver todos los detalles».' };
  PropertiesService.getScriptProperties().setProperty(KP_PROP_RITMO_, id);
  return { ok: true, nombre: kpLimpio_(cal.getName(), 40) };
}
/* { modo, id } → la imagen de ese modo, para verla en Ajustes antes de elegirla; con id, como la ve ese Kindle (su perfil). */
function kindlePantallaMuestraApi_(ses, b) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal.' };
  var modo = String((b && b.modo) || 'mosaico'), id = String((b && b.id) || '');
  if (KP_CON_IMAGEN_.indexOf(modo) < 0) return { ok: true, modo: modo, png: null };
  var d = id ? kpPantallas_().filter(function (x) { return x.id === id && !x.revocado; })[0] : null;
  var img = kpImagen_(modo, 758, 1024, { perfil: kpfPerfil_(d || null) });
  return { ok: true, modo: modo, png: img.png, actualizado: img.actualizado };
}

/* ═══ MOSAICO HORIZONTAL (Juan, 29-nov-2026: «A», logo a la derecha) ═══════════════════════════════════════════════
   El Kindle acostado con el logo a la derecha: arriba los relojes de Guatemala y Valencia y el clima de donde está Juan;
   abajo «Hoy en Spacio» (solo cuántas llegadas, salidas y limpiezas: nunca nombres) y «Tu semana». Se dibuja en
   horizontal (1680 × 1264 de diseño) y se gira para la pantalla vertical del Kindle (kpGirar_). Los datos (clima y los
   números de hoy) los trae apps-script/kindlewidgets.js, que solo devuelve números: este archivo no lee nada. */
function kpEscalaH_(w, h) {
  var U = Math.min(w / 1680, h / 1264), ox = (w - 1680 * U) / 2, oy = (h - 1264 * U) / 2;
  return { U: U, X: function (v) { return ox + v * U; }, Y: function (v) { return oy + v * U; }, S: function (v) { return v * U; } };
}
/* Gira un lienzo horizontal (Wl × Hl) a uno vertical (w × h = Hl × Wl): lo de la derecha queda abajo (el logo del Kindle). */
function kpGirar_(lz, w, h) {
  var out = kpLienzo_(w, h, 0), Wl = lz.w, a = lz.px, b = out.px;
  for (var py = 0; py < h; py++) for (var px = 0; px < w; px++) b[py * w + px] = a[(w - 1 - px) * Wl + py];
  out.textos = lz.textos; return out;
}
function kpSolIcono_(lz, k, cx, cy, r, color) {
  var S = k.S; kpCirculo_(lz, cx, cy, S(r), color);
  for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); kpRaya_(lz, cx + c * S(r * 1.45), cy + s * S(r * 1.45), cx + c * S(r * 1.95), cy + s * S(r * 1.95), S(r * 0.22), color); }
}
function kpNubeIcono_(lz, k, cx, cy, r, color) {
  var S = k.S;
  kpCirculo_(lz, cx - S(r * 0.55), cy + S(r * 0.15), S(r * 0.6), color);
  kpCirculo_(lz, cx + S(r * 0.15), cy - S(r * 0.25), S(r * 0.8), color);
  kpCirculo_(lz, cx + S(r * 0.8), cy + S(r * 0.2), S(r * 0.55), color);
  kpCaja_(lz, cx - S(r * 0.55), cy + S(r * 0.1), cx + S(r * 0.8), cy + S(r * 0.75), 0, color);
}
function kpHFicha_(lz, k, bx, f, ficha) { kpCaja_(lz, bx[0], bx[1], bx[2], bx[3], k.S(84 * f), ficha); }
function kpHReloj_(lz, k, bx, z, t, claro, ficha, d) {
  var S = k.S, cx = (bx[0] + bx[2]) / 2, f = t / 547, hora = kpHhmm_(z[1]);
  kpHFicha_(lz, k, bx, f, ficha); kpMarcas_(lz, k, bx, z[1].m, claro, 102);
  kpTexto_(lz, cx, bx[1] + S(150 * f), z[0], 'semi', S(44 * f), claro, 'mm');
  kpTexto_(lz, cx, bx[1] + S(t / 2 + 28 * f), hora, 'reloj', S(205 * f), claro, 'mm');
  var pie = z[2] + ' · ' + kivMomento_(d, z[1].h);
  kpTexto_(lz, cx, bx[3] - S(130 * f), pie, 'medio', S((pie.length > 14 ? 28 : 36) * f), 170, 'mm');
}
function kpHClima_(lz, k, bx, c, t, claro, ficha, d) {
  var S = k.S, f = t / 547, x0 = bx[0] + S(52 * f);
  kpHFicha_(lz, k, bx, f, ficha);
  kpTexto_(lz, x0, bx[1] + S(78 * f), kiT_(d, String(c.ciudad || '')).toUpperCase(), 'negra', S(38 * f), claro, 'lm');
  if (c.error || !isFinite(c.temp)) { kpTexto_(lz, x0, bx[1] + S(t / 2), kiT_(d, 'Sin clima por ahora'), 'semi', S(40 * f), 170, 'lm'); return; }
  var ix = bx[2] - S(140 * f), iy = bx[1] + S(190 * f);
  if (c.icono === 'sol') kpSolIcono_(lz, k, ix, iy, 42 * f, claro);
  else if (c.icono === 'solnube') { kpSolIcono_(lz, k, ix + S(40 * f), iy - S(34 * f), 28 * f, 170); kpNubeIcono_(lz, k, ix - S(10 * f), iy + S(10 * f), 58 * f, claro); }
  else {
    kpNubeIcono_(lz, k, ix, iy, 58 * f, claro);
    if (c.icono === 'lluvia') for (var i = -1; i <= 1; i++) kpRaya_(lz, ix + S((i * 34 + 6) * f), iy + S(70 * f), ix + S((i * 34 - 6) * f), iy + S(100 * f), S(9 * f), 170);
  }
  var temp = String(c.temp), tam = S(230 * f);
  kpTexto_(lz, x0, bx[1] + S(250 * f), temp, 'reloj', tam, claro, 'lm');
  kpTexto_(lz, x0 + kpMedir_(temp, 'reloj', tam) + S(6 * f), bx[1] + S(190 * f), '°', 'semi', S(110 * f), claro, 'lm');
  kpTexto_(lz, x0, bx[1] + S(395 * f), kpRecortar_(kiT_(d, c.cielo || ''), 'semi', S(40 * f), t * k.U - S(104 * f)), 'semi', S(40 * f), claro, 'lm');
  kpTexto_(lz, x0, bx[1] + S(455 * f), kiT_(d, 'máx {max}°  ·  mín {min}°  ·  lluvia {lluvia} %', { max: c.max, min: c.min, lluvia: c.lluvia }), 'medio', S(30 * f), 170, 'lm');
}
function kpHSpacio_(lz, k, bx, sp, t, claro, ficha, d) {
  var S = k.S, f = t / 547, x0 = bx[0] + S(52 * f);
  kpHFicha_(lz, k, bx, f, ficha);
  kpTexto_(lz, x0, bx[1] + S(78 * f), kiT_(d, 'HOY EN SPACIO'), 'negra', S(38 * f), claro, 'lm');
  sp = sp || {};
  var filas = [[sp.llegadas, sp.llegadas === 1 ? kiT_(d, 'llegada') : kiT_(d, 'llegadas')], [sp.salidas, sp.salidas === 1 ? kiT_(d, 'salida') : kiT_(d, 'salidas')], [sp.limpiezas, sp.limpiezas === 1 ? kiT_(d, 'limpieza') : kiT_(d, 'limpiezas')]], rh = (t - 150 * f) / 3;
  filas.forEach(function (r, i) {
    var yy = bx[1] + S(140 * f + rh * (i + 0.5)), n = r[0] == null ? '–' : String(Math.min(99, r[0]));
    kpTexto_(lz, x0, yy, n, 'reloj', S(120 * f), claro, 'lm');
    kpTexto_(lz, x0 + S(120 * f), yy, r[1], 'semi', S(38 * f), 170, 'lm');
  });
}
function kpHSemana_(lz, k, x0, y0, x1, y1, hoy, claro, ficha, d) {
  var X = k.X, Y = k.Y, S = k.S;
  kpCaja_(lz, X(x0), Y(y0), X(x1), Y(y1), S(84), ficha);
  kpTexto_(lz, X(x0 + 52), Y(y0 + 78), kiT_(d, 'TU SEMANA'), 'negra', S(38), claro, 'lm');
  var nombres = kivSemana_(d, true), cw = (x1 - x0 - 80) / 7, ym = (y0 + y1) / 2 + 30;
  kpSemana_(hoy).forEach(function (x, i) {
    var xx = x0 + 40 + cw * (i + 0.5);
    kpTexto_(lz, X(xx), Y(ym - 80), nombres[i], 'medio', S(36), 170, 'mm');
    if (x.hoy) { kpCaja_(lz, X(xx - 78), Y(ym - 4), X(xx + 78), Y(ym + 124), S(36), claro); kpTexto_(lz, X(xx), Y(ym + 60), String(x.n), 'negra', S(76), ficha, 'mm'); }
    else kpTexto_(lz, X(xx), Y(ym + 60), String(x.n), 'semi', S(76), claro, 'mm');
  });
}
/* Dibuja la vista horizontal en un lienzo w × h horizontal (w > h). */
function kpHorizontal_(w, h, d) {
  var fondo = 204, ficha = 51, claro = 255, k = kpEscalaH_(w, h), lz = kpLienzo_(w, h, fondo), X = k.X, Y = k.Y, S = k.S;
  var g = 44, top = 96, t = Math.min((1680 - 4 * g) / 3, (1264 - top - 84 - g) / 2), ox = (1680 - 3 * t - 2 * g) / 2;
  var caja = function (c, f) { var x = ox + c * (t + g), y = top + f * (t + g); return [X(x), Y(y), X(x + t), Y(y + t)]; };
  if (d.bateria != null) kpTexto_(lz, X(1680 - ox - 8), Y(58), kpBateria_(d), 'medio', S(26), 102, 'rm');
  kpHReloj_(lz, k, caja(0, 0), ['GC', d.gc, 'Guatemala'], t, claro, ficha, d);
  kpHReloj_(lz, k, caja(1, 0), ['VLC', d.mad, kpDifHoras_(d) + ' h'], t, claro, ficha, d);
  kpHClima_(lz, k, caja(2, 0), d.clima || { ciudad: 'Clima', error: true }, t, claro, ficha, d);
  if (d.ve_spacio) kpHSpacio_(lz, k, caja(0, 1), d.spacio, t, claro, ficha, d);   // sin Spacio (perfil de familia): Tu semana a lo ancho
  kpHSemana_(lz, k, d.ve_spacio ? ox + t + g : ox, top + t + g, ox + 3 * t + 2 * g, top + 2 * t + g, d.hoy, claro, ficha, d);
  kpTexto_(lz, w / 2, Y(1264 - 40), kpPie_(d), 'medio', S(26), 102, 'mm');
  return lz;
}
