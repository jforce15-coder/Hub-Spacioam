/* ═══ KINDLE · LA PANTALLA DE BLOQUEO (Juan, 28-nov-2026, #1128 T4 y T6) ════════════════════════════════════════════
   La imagen que el Kindle de Juan (Paperwhite 2, 758 × 1024, 16 grises; con jailbreak) muestra dormido. Juan eligió:
   «Mosaico» (como su iPhone: fichas oscuras con los relojes de Guatemala «GC» y Madrid «MAD» con marcas de minutos, la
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
   Check: .github/kindle-pantalla.js. */

var KP_MODOS_ = ['mosaico', 'familia', 'fecha', 'portada', 'apagado'];
var KP_MODO_NOMBRE_ = { mosaico: 'Mosaico', familia: 'Familia', fecha: 'Solo fecha', portada: 'Portada del libro', apagado: 'Apagado' };
var KP_CON_IMAGEN_ = ['mosaico', 'familia', 'fecha'];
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
function kpEtiquetaZona_(tz) { return tz === KP_ZONAS_.gc ? 'GC' : tz === KP_ZONAS_.mad ? 'MAD' : String(tz || '').split('/').pop().replace(/_/g, ' '); }
/* La fecha y la hora de un instante en una zona: { anio, mes (1-12), dia, h, m, dow (1 lunes … 7 domingo), off (min) }. */
function kpEn_(t, tz) {
  var s = Utilities.formatDate(new Date(t), tz, 'yyyy-MM-dd-HH-mm-u-Z').split('-'), z = s[6] === '' ? '-' + s[7] : s[6];
  var off = (z.charAt(0) === '-' ? -1 : 1) * (Number(z.slice(1, 3)) * 60 + Number(z.slice(3, 5)));
  return { anio: Number(s[0]), mes: Number(s[1]), dia: Number(s[2]), h: Number(s[3]), m: Number(s[4]), dow: Number(s[5]), off: off };
}
function kpHm_(f) { return f.h + ':' + ('0' + f.m).slice(-2); }
function kpHhmm_(f) { return ('0' + f.h).slice(-2) + ':' + ('0' + f.m).slice(-2); }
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
  var o = {}, nombres = ['llave', 'ancho', 'alto', 'bateria', 'cargando', 'modo', 'op', 'boleto'];
  String(cuerpo || '').split('&').forEach(function (par) {
    var i = par.indexOf('='), k = i < 0 ? par : par.slice(0, i), v = i < 0 ? '' : par.slice(i + 1);
    try { k = decodeURIComponent(k.replace(/\+/g, ' ')); v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (x) { return; }
    if (nombres.indexOf(k) >= 0 && !(k in o)) o[k] = v.slice(0, 100);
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
  var d = kpDeLlave_(String(c.llave || ''));
  if (!d) return { ok: false, estado: 401, error: 'Esta llave no es de una pantalla de bloqueo o ya se revocó. Crea otra en la app de Alma: Ajustes → Kindle.' };
  var modo = String(c.modo || '');
  if (KP_MODOS_.indexOf(modo) >= 0 && modo !== d.modo) kpCambiarModo_(d.id, modo);
  else modo = KP_MODOS_.indexOf(d.modo) >= 0 ? d.modo : 'mosaico';
  var bat = /^\d{1,3}$/.test(String(c.bateria || '')) ? Math.min(100, Number(c.bateria)) : null, carga = String(c.cargando) === '1';
  kpMarcarUltimo_(d, bat, carga);
  var base = { ok: true, modo: modo, nombre: KP_MODO_NOMBRE_[modo], renovar: KP_RENOVAR_ };
  if (KP_CON_IMAGEN_.indexOf(modo) < 0) { base.png = null; return base; }
  var w = Math.round(Number(c.ancho) || 758), h = Math.round(Number(c.alto) || 1024);
  if (!(w >= 300 && w <= 2000 && h >= 400 && h <= 2800)) { w = 758; h = 1024; }
  var img = kpImagen_(modo, w, h, { bateria: bat, cargando: carga });
  base.actualizado = img.actualizado; base.ancho = w; base.alto = h;
  if (c.op === 'boleto') { base.boleto = kpDejarBoleto_(img.png); base.png = null; } else base.png = img.png;
  return base;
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
function kpMarcarUltimo_(d, bat, carga) {
  try {
    var u = kpLeer_(KP_PROP_ULT_, {}); if (!u || typeof u !== 'object') u = {};
    var ant = u[d.id] || {};
    if (Date.now() - Number(ant.t || 0) < KP_ULT_MIN_ * 60000 && ant.c === carga) return;
    u[d.id] = { t: Date.now(), b: bat, c: carga }; kpGuardar_(KP_PROP_ULT_, u);
  } catch (e) { console.error('kpMarcarUltimo_: ' + e); }
}
/* La imagen de un modo (base64), una vez por minuto: la caché la comparten los Kindle con el mismo modo y tamaño. */
function kpImagen_(modo, w, h, extra) {
  extra = extra || {};
  var ahora = Date.now(), tz = kpZonaJuan_(), act = kpHhmm_(kpEn_(ahora, tz));
  var clave = ['kp_img', modo, w, h, Math.floor(ahora / 60000), extra.bateria == null ? '' : extra.bateria, extra.cargando ? 1 : 0].join('_'), cache = CacheService.getScriptCache();
  try { var g = cache.get(clave); if (g) return { png: g, actualizado: act }; } catch (e) {}
  var lz = kpDibujar_(modo, w, h, ahora, extra), b64 = kpBase64_(kpPng_(lz));
  if (b64.length < 95000) { try { cache.put(clave, b64, 120); } catch (e) {} }
  return { png: b64, actualizado: act, textos: lz.textos };
}
/* Dibuja un modo y devuelve el lienzo (las pruebas leen lienzo.textos). */
function kpDibujar_(modo, w, h, ahora, extra) {
  var tz = kpZonaJuan_(), datos = { ahora: ahora, tz: tz, etiqueta: kpEtiquetaZona_(tz), gc: kpEn_(ahora, KP_ZONAS_.gc), mad: kpEn_(ahora, KP_ZONAS_.mad),
    hoy: kpEn_(ahora, tz), bateria: extra && extra.bateria, cargando: !!(extra && extra.cargando) };
  if (modo === 'familia') { datos.ritmo = kpRitmo_(ahora); return kpFamilia_(w, h, datos); }
  if (modo === 'fecha') return kpFecha_(w, h, datos);
  return kpMosaico_(w, h, datos);
}

/* ── 2. El calendario «Nuestro ritmo» (solo lectura) ── */
function kpCalRitmo_() {
  var id = String(PropertiesService.getScriptProperties().getProperty(KP_PROP_RITMO_) || '').trim(), cal = null;
  if (id) { try { cal = CalendarApp.getCalendarById(id); } catch (e) {} if (!cal) { try { cal = CalendarApp.subscribeToCalendar(id); } catch (e) {} } }
  if (!cal) { try { cal = (CalendarApp.getCalendarsByName('Nuestro ritmo') || [])[0] || null; } catch (e) {} }
  if (!cal) { try { cal = CalendarApp.getAllCalendars().filter(function (c) { return /^nuestro ritmo/i.test(String(c.getName() || '')); })[0] || null; } catch (e) {} }
  if (cal && kpEsDeJuan_(cal.getId())) return null;
  return cal;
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
  var cal = kpCalRitmo_();
  if (!cal) return { estado: 'sin', hoy: [], manana: [] };
  var r;
  try {
    var tz = cal.getTimeZone() || kpZonaJuan_(), f = kpEn_(ahora, tz);
    var ini = Date.UTC(f.anio, f.mes - 1, f.dia) - f.off * 60000, dia = 864e5;
    var de = function (a, b) {
      return (cal.getEvents(new Date(a), new Date(b)) || []).map(function (ev) {
        var t0 = ev.getStartTime().getTime(), t1 = ev.getEndTime().getTime(), todo = ev.isAllDayEvent && ev.isAllDayEvent();
        var desc = ''; try { desc = String(ev.getDescription() || '').split(/\n|<br\s*\/?>/i)[0]; } catch (x) {}
        return { t0: t0, t1: t1, todo: !!todo, ini: todo ? '' : kpHhmm_(kpEn_(Math.max(t0, a), tz)), fin: todo ? '' : (t1 >= b ? '' : kpHhmm_(kpEn_(t1, tz))),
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
function kpPie_(d) { return 'actualizado ' + kpHhmm_(d.hoy) + ' · ' + d.etiqueta; }

/* A · Mosaico. */
function kpMosaico_(w, h, d) {
  var fondo = 204, ficha = 51, claro = 255, k = kpEscala_(w, h), lz = kpLienzo_(w, h, fondo);
  kpCaja_(lz, 0, 0, w, h, 0, fondo);
  var g = 60, t = (1264 - 3 * g) / 2, r = 84, top = 150, X = k.X, Y = k.Y, S = k.S;
  var caja = function (c, f) { var x = g + c * (t + g), y = top + f * (t + g); return [X(x), Y(y), X(x + t), Y(y + t)]; };
  if (d.bateria != null) kpTexto_(lz, X(1264 - g - 8), Y(92), 'batería ' + d.bateria + ' %' + (d.cargando ? ' · cargando' : ''), 'medio', S(26), 102, 'rm');
  [['GC', d.gc, 'Guatemala'], ['MAD', d.mad, kpDifHoras_(d) + ' h']].forEach(function (z, c) {
    var bx = caja(c, 0), cx = (bx[0] + bx[2]) / 2; kpCaja_(lz, bx[0], bx[1], bx[2], bx[3], S(r), ficha);
    kpMarcas_(lz, k, bx, z[1].m, claro, 102);
    kpTexto_(lz, cx, bx[1] + S(150), z[0], 'semi', S(44), claro, 'mm');
    var hora = kpHm_(z[1]);
    kpTexto_(lz, cx, bx[1] + S(t / 2 + 28), hora, 'reloj', S(hora.length <= 4 ? 250 : 205), claro, 'mm');
    kpTexto_(lz, cx, bx[3] - S(130), z[2], 'medio', S(36), 170, 'mm');
  });
  var hoy = d.hoy, bx = caja(0, 1), cx = (bx[0] + bx[2]) / 2;
  kpCaja_(lz, bx[0], bx[1], bx[2], bx[3], S(r), ficha);
  var dia = KP_DIAS_[hoy.dow - 1], dd = dia.charAt(0).toUpperCase() + dia.slice(1, 3), mm = KP_MESES_[hoy.mes - 1].slice(0, 3);
  kpTexto_(lz, cx - S(8), bx[1] + S(118), dd, 'negra', S(78), claro, 'rm');
  kpTexto_(lz, cx + S(8), bx[1] + S(118), mm, 'negra', S(78), 170, 'lm');
  kpTexto_(lz, cx, bx[1] + S(t / 2 + 70), String(hoy.dia), 'negra', S(330), claro, 'mm');
  bx = caja(1, 1); kpCaja_(lz, bx[0], bx[1], bx[2], bx[3], S(r), ficha);
  kpTexto_(lz, bx[0] + S(52), bx[1] + S(78), KP_MESES_[hoy.mes - 1].toUpperCase(), 'negra', S(38), claro, 'lm');
  var cw = (t - 80) / 7, x0 = 40, y0 = 140, rh = 60;
  ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach(function (l, i) { kpTexto_(lz, bx[0] + S(x0 + cw * (i + 0.5)), bx[1] + S(y0), l, 'medio', S(30), 170, 'mm'); });
  var primero = (hoy.dow - 1 - (hoy.dia - 1) % 7 + 7) % 7, dias = new Date(Date.UTC(hoy.anio, hoy.mes, 0)).getUTCDate();
  var paso = rh;
  for (var n = 1; n <= dias; n++) {
    var pos = primero + n - 1, col = pos % 7, fil = Math.floor(pos / 7), xx = bx[0] + S(x0 + cw * (col + 0.5)), yy = bx[1] + S(y0 + paso * (fil + 1));
    if (n === hoy.dia) { kpCirculo_(lz, xx, yy, S(30), claro); kpTexto_(lz, xx, yy, String(n), 'negra', S(32), ficha, 'mm'); }
    else kpTexto_(lz, xx, yy, String(n), 'semi', S(32), col >= 5 ? 153 : claro, 'mm');
  }
  var yf = top + 2 * (t + g); kpCaja_(lz, X(g), Y(yf), X(1264 - g), Y(yf + 240), S(r), ficha);
  var cw2 = (1264 - 2 * g - 80) / 7, nombres = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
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
  kpTexto_(lz, X(g), Y(120), 'Nuestro ritmo', 'serif', S(92), tinta, 'ls');
  var todoDia = (R.hoy || []).filter(function (x) { return x.todo; })[0];
  var sub = KP_DIAS_[hoy.dow - 1] + ' ' + hoy.dia + ' de ' + KP_MESES_[hoy.mes - 1] + (todoDia ? ' · ' + todoDia.t : '');
  kpTexto_(lz, X(g), Y(185), kpRecortar_(sub, 'cursiva', S(46), S(760)), 'cursiva', S(46), gris, 'ls');
  kpTexto_(lz, X(1264 - g), Y(95), 'GC  ' + kpHhmm_(d.gc), 'semi', S(40), tinta, 'rs');
  kpTexto_(lz, X(1264 - g), Y(150), 'MAD  ' + kpHhmm_(d.mad), 'medio', S(40), gris, 'rs');
  kpCaja_(lz, X(g), Y(223), X(1264 - g), Y(227), 0, tinta);
  var y = 270, rh = 112, max = 10, lista = (R.hoy || []).filter(function (x) { return !x.todo; });
  if (R.estado !== 'ok' || !lista.length) {
    var aviso = R.estado === 'ok' ? ['Hoy no hay nada en «Nuestro ritmo».', 'Disfruten el día.']
      : ['Todavía no veo el calendario «Nuestro ritmo».', '1. En Google Calendar, ábrelo → Configuración y uso compartido.', '2. Compártelo con la cuenta del Hub: «Ver todos los detalles».', '3. En la app de Alma: Ajustes → Kindle → pega su id.'];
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
      kpTexto_(lz, X(g + 10), Y(top + 36), x.ini, 'semi', S(42), c1, 'lm');
      if (x.fin) kpTexto_(lz, X(g + 10), Y(top + 80), x.fin, 'medio', S(28), c3, 'lm');
      kpRaya_(lz, X(g + 190), Y(top + 6), X(g + 190), Y(bot - 6), S(3), c3);
      var etiqueta = x.ahora ? 'AHORA' : x.sigue ? 'SIGUE' : '', anchoT = 1264 - 2 * g - 240 - (etiqueta ? 150 : 0);
      kpTexto_(lz, X(g + 230), Y(top + 36), kpRecortar_(x.t, 'semi', S(46), S(anchoT)), 'semi', S(46), c2, 'lm');
      if (x.s) kpTexto_(lz, X(g + 230), Y(top + 80), kpRecortar_(x.s, 'medio', S(30), S(1264 - 2 * g - 240)), 'medio', S(30), c3, 'lm');
      if (etiqueta) kpTexto_(lz, X(1264 - g - 10), Y(top + 36), etiqueta, 'negra', S(30), x.ahora ? papel : tinta, 'rm');
      y += rh;
    });
    y = Math.max(y, 270 + Math.min(lista.length, max) * rh);
  }
  kpCaja_(lz, X(g), Y(y + 8), X(1264 - g), Y(y + 11), 0, tinta);
  var man = (R.manana || []).slice(0, 4).map(function (x) { return x.todo ? x.t : x.t + ' ' + x.ini; });
  var dm = KP_DIAS_[hoy.dow % 7];
  kpTexto_(lz, X(g), Y(y + 80), 'Mañana', 'serif', S(54), tinta, 'lm');
  kpTexto_(lz, X(g + 230), Y(y + 80), kpRecortar_([dm].concat(man.length ? man : R.estado === 'ok' ? ['nada todavía'] : []).join(' · '), 'medio', S(32), S(1264 - 2 * g - 230)), 'medio', S(32), gris, 'lm');
  kpTexto_(lz, w / 2, Y(1680 - 92), KP_FRASE_, 'cursiva', S(34), gris, 'mm');
  kpTexto_(lz, w / 2, Y(1680 - 38), kpPie_(d), 'medio', S(24), gris, 'mm');
  return lz;
}

/* Solo fecha: el día grande, tranquilo. */
function kpFecha_(w, h, d) {
  var papel = 238, tinta = 17, gris = 119, k = kpEscala_(w, h), lz = kpLienzo_(w, h, papel), X = k.X, Y = k.Y, S = k.S, hoy = d.hoy;
  kpCaja_(lz, 0, 0, w, h, 0, papel);
  kpTexto_(lz, w / 2, Y(330), KP_DIAS_[hoy.dow - 1], 'cursiva', S(130), tinta, 'mm');
  kpCaja_(lz, X(380), Y(450), X(884), Y(453), 0, tinta);
  kpTexto_(lz, w / 2, Y(860), String(hoy.dia), 'negra', S(kpCabe_(String(hoy.dia), 'negra', 640, 1000)), tinta, 'mm');
  kpCaja_(lz, X(380), Y(1250), X(884), Y(1253), 0, tinta);
  kpTexto_(lz, w / 2, Y(1370), KP_MESES_[hoy.mes - 1] + ' ' + hoy.anio, 'serif', S(110), tinta, 'mm');
  kpTexto_(lz, w / 2, Y(1680 - 48), kpPie_(d), 'medio', S(26), gris, 'mm');
  return lz;
}

/* ── 4. Ajustes → Kindle → Pantalla de bloqueo (alma/kindle.html): solo el administrador principal con su sesión ── */
function kpVista_(d, u) {
  var x = (u || {})[d.id] || {};
  return { id: d.id, nombre: d.nombre, modo: KP_MODOS_.indexOf(d.modo) >= 0 ? d.modo : 'mosaico', creado: kpFecha2_(d.creado), revocado: !!d.revocado,
    ultimo: kpFecha2_(x.t), bateria: x.b == null ? null : x.b, cargando: !!x.c };
}
function kpFecha2_(t) { return t ? Utilities.formatDate(new Date(Number(t)), kpZonaJuan_(), 'yyyy-MM-dd HH:mm') : ''; }
function kindlePantallaListaApi_(ses) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal ve la pantalla de bloqueo.' };
  var u = kpLeer_(KP_PROP_ULT_, {}) || {}, cal = null, ritmo = { listo: false };
  try { cal = kpCalRitmo_(); } catch (e) {}
  if (cal) ritmo = { listo: true, nombre: kpLimpio_(cal.getName(), 40) };
  var cuenta = ''; try { cuenta = String(Session.getEffectiveUser().getEmail() || ''); } catch (e) {}
  ritmo.cuenta = cuenta;
  return { ok: true, pantallas: kpPantallas_().filter(function (d) { return !d.revocado; }).map(function (d) { return kpVista_(d, u); }).reverse(),
    modos: KP_MODOS_.map(function (m) { return { id: m, nombre: KP_MODO_NOMBRE_[m] }; }), renovar: KP_RENOVAR_, ritmo: ritmo };
}
/* { nombre } → una llave nueva para el archivo de configuración del Kindle. Se devuelve UNA vez; el Hub guarda su huella. */
function kindlePantallaCrearApi_(ses, b) {
  var adm = llavesAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal crea la llave de la pantalla.' };
  var l = kpPantallas_(), vivas = l.filter(function (d) { return !d.revocado; });
  if (vivas.length >= KP_MAX_) return { ok: false, error: 'Ya hay ' + KP_MAX_ + ' pantallas de bloqueo. Revoca una antes de crear otra.' };
  var semilla = Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid() + Date.now();
  var llave = 'kdl_' + kpHuella_(semilla), ahora = Date.now();
  var nombre = String((b && b.nombre) || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Kindle';
  var d = { id: 'p' + ahora.toString(36), nombre: nombre, huella: kpHuella_(llave), modo: 'mosaico', creado: ahora, revocado: 0, por: adm.email };
  l = l.filter(function (x) { return !(x.revocado && ahora - x.revocado > 30 * 864e5); }); l.push(d); kpGuardar_(KP_PROP_, l);
  return { ok: true, llave: llave, pantalla: kpVista_(d, {}) };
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
/* { modo, ancho, alto } → la imagen de ese modo, para verla en Ajustes antes de elegirla. */
function kindlePantallaMuestraApi_(ses, b) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal.' };
  var modo = String((b && b.modo) || 'mosaico');
  if (KP_CON_IMAGEN_.indexOf(modo) < 0) return { ok: true, modo: modo, png: null };
  var img = kpImagen_(modo, 758, 1024, {});
  return { ok: true, modo: modo, png: img.png, actualizado: img.actualizado };
}
