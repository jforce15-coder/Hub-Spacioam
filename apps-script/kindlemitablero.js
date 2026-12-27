/* ═══ KINDLE · MI TABLERO (Juan, 2-dic-2026, #1170 T6) ═══════════════════════════════════════════════════════════════
   Juan: «Nosotros hacemos hosting del tablero. Ella solo actualiza las partes relevantes. Si quiere crear un tablero hay
   que guiarla como una asesoría y preguntarle en forma de coaching cuáles son los datos que le gustaría mostrar. Luego
   que le ponga a su Claude un custom prompt para que su Claude guarde datos en una Google Sheet… Mientras esa sección
   esté vacía poner un código QR con un link que la lleve a hacer este proceso».
   · LA HOJA: por cada Kindle de familia el Hub (su cuenta, dueña) crea UNA hoja «Mi tablero · <nombre>» con dos pestañas
     fijas: «Bloques» (id, título, tipo, unidad, meta, orden, cómo se mide; protegida: solo el Hub la cambia) y «Datos»
     (fecha, bloque, valor, nota: la escribe el Hub con las notas de su Claude). Se comparte con edición al correo de
     Google que ella escribe. Lo que vale para el Kindle son los bloques guardados en el Hub (KINDLE_MI_TABLERO_<id de la
     pantalla> = { hoja, carpeta, pasadas, revisar, correo, bloques, creado, cambiado }): el Hub nunca lee «Bloques» ni
     otra hoja que la suya (guarda su id).
   · LAS NOTAS (2-dic-2026): el conector de Google Drive de su Claude solo CREA archivos (no edita una hoja ni le agrega
     filas). Por eso, junto a la hoja, el Hub crea la carpeta «Mi tablero · anotaciones» (con «pasadas» y «revisar»
     adentro), compartida con edición a su correo. Su Claude deja UNA nota de texto por dato: título «AAAA-MM-DD ·
     id-del-bloque», contenido «valor | nota». El Hub las recoge (kmtNotasRecoger_: al leer el tablero y cada 10 minutos
     desde procesarCola con kmtNotasSiToca_), solo de ESA carpeta (su id guardado), solo texto o Docs, hasta
     KMT_NOTAS_PASADA_ por vez; las valida (kmtNotaValidar_: fecha real, un bloque suyo, valor corto y del tipo, sin
     correos ni teléfonos), agrega una fila por nota en «Datos» (la hoja sigue siendo la fuente visible) y mueve cada nota
     a «pasadas»; las que no sirven van a «revisar» y no cuentan. Nunca borra una nota.
   · LA ASESORÍA (paso «Mi tablero» de la Configuración en el celular, con la misma sesión de 2 h): Alma pregunta como
     coach, una pregunta a la vez, qué quiere ver cada día y cómo se mide; al final propone de 3 a 6 bloques, la página
     muestra la vista previa y ella confirma o pide cambios. El modelo va por claude_ (la función del Hub que lo llama) con
     un prompt en JSON y su respuesta se valida en código (kmtRespuesta_: tipos cerrados, títulos cortos que caben en el
     Kindle, sin correos, teléfonos ni enlaces). La conversación vive en la caché de esa sesión. Topes: KMT_TURNOS_
     mensajes suyos (después solo «propón»), KMT_LLAMADAS_SES_ llamadas al modelo por sesión y KMT_LLAMADAS_DIA_ en
     todo el Hub por día.
   · EL PROMPT PARA SU CLAUDE (kmtPromptClaude_): al confirmar, el texto listo para copiar con el id de SU carpeta, cómo
     crear cada nota, el id exacto de cada bloque y el enlace de su hoja (solo para mirar). Nada de Spacio ni del principal.
   · EL KINDLE (vista «spacio» de un perfil de familia): kmtVista_ → kmtDibujo_. Sin hoja o sin bloques: un QR grande que
     abre la página directo en la asesoría («Arma tu tablero con Alma»). Con bloques: cada uno con su último valor
     (progreso con barra contra su meta, racha en días seguidos, lista con los últimos 3, texto con el último); sin datos,
     los bloques vacíos y «Tu Claude todavía no anotó nada». La hoja se lee cada KMT_CACHE_S_ y, si Google falla, se
     dibuja lo último que se leyó (sin bloquear la pantalla).
   · Seguridad: todo sale del perfil de la llave o de la sesión de la página (kpfPerfil_(d).tablero): nadie elige de qué
     Kindle es el tablero. El correo se valida, se guarda en las propiedades del script y nunca se muestra completo (ni en
     la página ni en el Kindle). Tope de hojas nuevas por día (KMT_HOJAS_DIA_); rehacer el tablero usa la misma hoja.
   · EN INGLÉS (9-dic-2026, specs/2026-12-09-kindle-ingles T5): si la llave de ese Kindle tiene idioma «en», la asesoría
     (kmtPromptDe_: Alma pregunta y propone en inglés, títulos de bloque en inglés), sus saludos y avisos (kiT_), el texto
     para su Claude (kmtPromptClaude_) y los nombres de la hoja y la carpeta nuevas van en inglés. Las pestañas «Datos» y
     «Bloques» y las subcarpetas se llaman igual en los dos idiomas (el Hub las busca por ese nombre). Validar sigue igual
     (acepta texto en inglés; los tipos también en inglés: number, progress, list, text, streak).
   UNA sola función da los datos de Mi tablero de un perfil: kmtDatos_(pf). Nombres con kmt. Check: .github/kindle-pantalla.js,
   sección 14, y .github/kindle-celular-ingles.js. */

var KMT_TIPOS_ = ['numero', 'progreso', 'lista', 'texto', 'racha'];
var KMT_TIPO_NOMBRE_ = { numero: 'número', progreso: 'progreso', lista: 'lista', texto: 'texto', racha: 'racha' };
var KMT_TIPO_ALIAS_ = { number: 'numero', progress: 'progreso', list: 'lista', text: 'texto', streak: 'racha' };   // si el modelo los escribe en inglés
var KMT_MIN_ = 3, KMT_MAX_ = 6, KMT_TITULO_MAX_ = 22, KMT_UNIDAD_MAX_ = 12, KMT_COMO_MAX_ = 90, KMT_MSG_MAX_ = 400;
var KMT_TURNOS_ = 8, KMT_LLAMADAS_SES_ = 14, KMT_LLAMADAS_DIA_ = 150, KMT_HOJAS_DIA_ = 5, KMT_CREAR_SES_ = 4;
var KMT_CACHE_S_ = 600, KMT_FILAS_ = 400, KMT_ID_RX_ = /^p[0-9a-z]{3,24}$/, KMT_DRIVE_RX_ = /^[A-Za-z0-9_-]{20,80}$/;
/* Las notas de su Claude: la carpeta y sus dos subcarpetas, cuántas por pasada, de qué tamaño y cada cuánto se recogen. */
var KMT_CARPETA_ = 'Mi tablero · anotaciones', KMT_PASADAS_ = 'pasadas', KMT_REVISAR_ = 'revisar';
var KMT_NOTAS_PASADA_ = 25, KMT_NOTA_BYTES_ = 2000, KMT_VALOR_MAX_ = 80, KMT_NOTA_MAX_ = 140, KMT_NOTAS_CADA_S_ = 600, KMT_NOTAS_VISTAS_ = 300, KMT_TABLEROS_PASADA_ = 10;
var KMT_MIME_TEXTO_ = 'text/plain', KMT_MIME_DOC_ = 'application/vnd.google-apps.document';
var KMT_PROP_ = 'KINDLE_MI_TABLERO_', KMT_HOJA_DATOS_ = 'Datos', KMT_HOJA_BLOQUES_ = 'Bloques';
var KMT_MESES_ = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
var KMT_NO_ANOTO_ = 'Tu Claude todavía no anotó nada';

/* ── 1. Lo guardado y la hoja ── */
function kmtPid_(pf) { var x = String((pf && pf.tablero) || ''); return KMT_ID_RX_.test(x) ? x : ''; }
function kmtProps_() { return PropertiesService.getScriptProperties(); }
/* Un texto corto y limpio: sin etiquetas, enlaces, correos ni teléfonos; una línea; hasta max letras. */
function kmtLimpio_(t, max) {
  var s = String(t == null ? '' : t).replace(/<[^>]*>/g, ' ').replace(/https?:\/\/\S+|www\.\S+/gi, ' ').replace(/\S+@\S+\.\S+/g, ' ')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, ' ').replace(/[<>`\\{}\[\]]/g, '').replace(/\s+/g, ' ').trim();
  return max ? s.slice(0, max).trim() : s;
}
/* Hasta max letras, cortado en una palabra entera (si la primera palabra ya es más larga, a max). */
function kmtCorto_(s, max) {
  s = String(s || '');
  if (s.length <= max) return s;
  var c = s.slice(0, max + 1), i = c.lastIndexOf(' ');
  return (i >= Math.min(8, max / 2) ? c.slice(0, i) : s.slice(0, max)).replace(/[\s,;:.·-]+$/, '').trim();
}
/* Un título que cabe en el Kindle: hasta KMT_TITULO_MAX_ letras, en palabras enteras. */
function kmtTitulo_(t) { return kmtCorto_(kmtLimpio_(t).replace(/^[«"']+|[»"'.]+$/g, ''), KMT_TITULO_MAX_); }
/* El id de un bloque: del título, en minúsculas, sin acentos ni espacios (agua, libros-del-ano), único. */
function kmtIdDe_(titulo, usados) {
  var base = String(titulo || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ñ/g, 'n')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 18).replace(/-+$/, '') || 'bloque';
  var id = base, n = 2;
  while (usados[id]) id = base + '-' + (n++);
  usados[id] = 1;
  return id;
}
/* La lista de bloques ya validada (de 3 a 6) o [] si no alcanza. Lo que no sirve se cae: tipo fuera de la lista, sin
   título, repetido. Un progreso sin meta pasa a número (sin meta no hay barra). */
function kmtBloquesLimpios_(lista) {
  var usados = {}, vistos = {}, out = [];
  (Array.isArray(lista) ? lista : []).forEach(function (b) {
    if (!b || typeof b !== 'object' || out.length >= KMT_MAX_) return;
    var tipo = String(b.tipo || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
    if (Object.prototype.hasOwnProperty.call(KMT_TIPO_ALIAS_, tipo)) tipo = KMT_TIPO_ALIAS_[tipo];
    if (KMT_TIPOS_.indexOf(tipo) < 0) return;
    var titulo = kmtTitulo_(b.titulo); if (titulo.length < 2) return;
    var clave = titulo.toLowerCase(); if (vistos[clave]) return; vistos[clave] = 1;
    var meta = Number(String(b.meta == null ? '' : b.meta).replace(',', '.'));
    meta = isFinite(meta) && meta > 0 && meta < 1e7 ? Math.round(meta * 100) / 100 : null;
    if (tipo === 'progreso' && !meta) tipo = 'numero';
    if (tipo !== 'progreso' && tipo !== 'racha') meta = null;
    out.push({ id: kmtIdDe_(b.id && /^[a-z0-9-]{2,24}$/.test(String(b.id)) && !usados[b.id] ? b.id : titulo, usados), titulo: titulo, tipo: tipo,
      unidad: tipo === 'numero' || tipo === 'progreso' ? kmtCorto_(kmtLimpio_(b.unidad), KMT_UNIDAD_MAX_) : '', meta: meta, orden: out.length + 1, como: kmtCorto_(kmtLimpio_(b.como), KMT_COMO_MAX_) });
  });
  return out.length >= KMT_MIN_ ? out : [];
}
/* Lo guardado de ese Mi tablero: { hoja, carpeta, pasadas, revisar, correo, bloques, creado, cambiado } (con todo validado
   otra vez) o null. */
function kmtCfg_(pid) {
  if (!pid) return null;
  var o = null; try { o = JSON.parse(kmtProps_().getProperty(KMT_PROP_ + pid) || 'null'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object') return null;
  var id = function (x) { return KMT_DRIVE_RX_.test(String(x || '')) ? String(x) : ''; }, hoja = id(o.hoja);
  return { hoja: hoja, carpeta: id(o.carpeta), pasadas: id(o.pasadas), revisar: id(o.revisar), correo: kmtCorreo_(o.correo), bloques: hoja ? kmtBloquesLimpios_(o.bloques) : [], creado: Number(o.creado) || 0, cambiado: Number(o.cambiado) || 0 };
}
function kmtCorreo_(c) {
  c = String(c == null ? '' : c).trim().toLowerCase();
  return c.length <= 120 && /^[a-z0-9._%+-]{1,64}@[a-z0-9-]{1,63}(\.[a-z0-9-]{1,63})*\.[a-z]{2,24}$/.test(c) ? c : '';
}
/* El correo sin mostrarlo entero: a•••@gmail.com. */
function kmtMascara_(c) { c = kmtCorreo_(c); if (!c) return ''; var i = c.indexOf('@'); return c.charAt(0) + '•••' + c.slice(i); }
function kmtUrl_(id) { return id ? 'https://docs.google.com/spreadsheets/d/' + id + '/edit' : ''; }

/* La hoja (de la cuenta del Hub): la de siempre si existe; si no, una nueva. Escribe «Bloques» entera (protegida),
   deja «Datos» con su encabezado (sin tocar lo que ya anotó su Claude) y la comparte con edición a ese correo (y deja
   de compartirla con el anterior, si cambió). idioma: el del Kindle (el nombre de una hoja nueva y los encabezados; las
   pestañas se llaman igual). → { ok, id, url, nueva } o { ok: false, error }. */
function kmtHojaArmar_(hojaId, correo, correoViejo, bloques, nombre, idioma) {
  var ss = null, nueva = false, i = kiIdioma_({ idioma: idioma });
  if (hojaId) { try { ss = SpreadsheetApp.openById(hojaId); } catch (e) { ss = null; } }
  if (!ss) { ss = SpreadsheetApp.create(kiT_(i, 'Mi tablero') + (nombre ? ' · ' + nombre : '')); nueva = true; }
  var datos = ss.getSheetByName(KMT_HOJA_DATOS_), blo = ss.getSheetByName(KMT_HOJA_BLOQUES_);
  if (!datos) { datos = nueva && ss.getSheets().length ? ss.getSheets()[0].setName(KMT_HOJA_DATOS_) : ss.insertSheet(KMT_HOJA_DATOS_); }
  if (!blo) blo = ss.insertSheet(KMT_HOJA_BLOQUES_);
  if (datos.getLastRow() < 1) { datos.getRange(1, 1, 1, 4).setValues(celdaSegura_([[kiT_(i, 'fecha'), kiT_(i, 'bloque'), kiT_(i, 'valor'), kiT_(i, 'nota')]])); datos.setFrozenRows(1); }
  var filas = [['id', kiT_(i, 'título'), kiT_(i, 'tipo'), kiT_(i, 'unidad'), kiT_(i, 'meta'), kiT_(i, 'orden'), kiT_(i, 'cómo se mide')]].concat(bloques.map(function (b) { return [b.id, b.titulo, b.tipo, b.unidad || '', b.meta == null ? '' : b.meta, b.orden, b.como || '']; }));
  blo.clear(); blo.getRange(1, 1, filas.length, 7).setValues(celdaSegura_(filas)); blo.setFrozenRows(1);
  try {   // «Bloques» solo la cambia el Hub (la cuenta dueña); lo que diga ahí igual no manda: manda lo guardado en el Hub
    var pr = blo.protect().setDescription(kiT_(i, 'Solo el Hub cambia los bloques de Mi tablero'));
    pr.removeEditors(pr.getEditors()); if (pr.canDomainEdit()) pr.setDomainEdit(false);
  } catch (e) { console.error('kmtHojaArmar_ proteger: ' + e); }
  if (correo !== correoViejo) {
    try { ss.addEditor(correo); } catch (e) { console.error('kmtHojaArmar_ compartir: ' + e); return { ok: false, error: 'No pude compartir la hoja con ese correo. Revisa que sea tu cuenta de Google.', id: ss.getId(), nueva: nueva }; }
    if (correoViejo) { try { ss.removeEditor(correoViejo); } catch (e) { console.error('kmtHojaArmar_ quitar: ' + e); } }
  }
  return { ok: true, id: ss.getId(), url: kmtUrl_(ss.getId()), nueva: nueva };
}
/* La carpeta de las notas (de la cuenta del Hub): la de siempre si existe; si no, una nueva «Mi tablero · anotaciones»
   con «pasadas» y «revisar» adentro. Se comparte con edición a ese correo (su Claude crea las notas ahí) y deja de
   compartirse con el anterior, si cambió. ids = { carpeta, pasadas, revisar } guardados → { ok, carpeta, pasadas, revisar }
   o { ok: false, error, carpeta… } (los ids, aunque no se haya podido compartir: la próxima vez se usa la misma). Una
   carpeta nueva se llama en el idioma del Kindle (idioma); las subcarpetas, igual en los dos. */
function kmtCarpetaArmar_(ids, correo, correoViejo, idioma) {
  var f = null, nueva = false;
  if (ids.carpeta) { try { f = DriveApp.getFolderById(ids.carpeta); } catch (e) { f = null; } }
  if (!f) { f = DriveApp.createFolder(kiT_(kiIdioma_({ idioma: idioma }), KMT_CARPETA_)); nueva = true; }
  var sub = function (id, nombre) { var s = null; if (!nueva && id) { try { s = DriveApp.getFolderById(id); } catch (e) { s = null; } } return s || f.createFolder(nombre); };
  var out = { ok: true, carpeta: f.getId(), pasadas: sub(ids.pasadas, KMT_PASADAS_).getId(), revisar: sub(ids.revisar, KMT_REVISAR_).getId() };
  if (nueva || correo !== correoViejo) {
    try { f.addEditor(correo); } catch (e) { console.error('kmtCarpetaArmar_ compartir: ' + e); return Object.assign(out, { ok: false, error: 'No pude compartir tu carpeta con ese correo. Revisa que sea tu cuenta de Google.' }); }
    if (correoViejo && correoViejo !== correo) { try { f.removeEditor(correoViejo); } catch (e) { console.error('kmtCarpetaArmar_ quitar: ' + e); } }
  }
  return out;
}
/* Las filas de «Datos» de ESA hoja (las últimas KMT_FILAS_): { tz, filas: [[fecha, bloque, valor], …] }. Lanza si Google
   falla. Solo abre la hoja guardada en el Hub. */
function kmtLeerHoja_(hojaId) {
  var ss = SpreadsheetApp.openById(hojaId), sh = ss.getSheetByName(KMT_HOJA_DATOS_), tz = '';
  try { tz = ss.getSpreadsheetTimeZone(); } catch (e) { tz = ''; }
  if (!sh) return { tz: tz, filas: [] };
  var n = sh.getLastRow(); if (n < 2) return { tz: tz, filas: [] };
  var desde = Math.max(2, n - KMT_FILAS_ + 1);
  return { tz: tz, filas: sh.getRange(desde, 1, n - desde + 1, 3).getValues() };
}

/* ── 2. Los datos de un Mi tablero (lo único que lee la hoja) ── */
function kmtZona_() { return typeof kpZonaJuan_ === 'function' ? kpZonaJuan_() : 'America/Guatemala'; }
function kmtHoy_(ahora) { return Utilities.formatDate(new Date(ahora || Date.now()), kmtZona_(), 'yyyy-MM-dd'); }
function kmtDia_(dia, delta) {
  var t = Date.UTC(+dia.slice(0, 4), +dia.slice(5, 7) - 1, +dia.slice(8, 10) + delta);
  return new Date(t).toISOString().slice(0, 10);
}
/* La fecha de una celda: una fecha de Sheets (en la zona de la hoja) o un texto 2026-12-02 / 2/12/2026. */
function kmtFecha_(v, tz) {
  if (v && typeof v === 'object' && typeof v.getTime === 'function') return isFinite(v.getTime()) ? Utilities.formatDate(v, tz || kmtZona_(), 'yyyy-MM-dd') : '';
  var s = String(v == null ? '' : v).trim(), m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s);
  return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : '';
}
function kmtNum_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  var m = /-?\d+(?:[.,]\d+)?/.exec(String(v == null ? '' : v).replace(/(\d)[\s'](?=\d{3}\b)/g, '$1'));
  return m ? Number(m[0].replace(',', '.')) : null;
}
function kmtSi_(v) { return v === true || (typeof v === 'number' ? v > 0 : !/^(no|0|falso|false|n|-|–)$/i.test(String(v == null ? '' : v).trim())); }
function kmtMostrar_(n) {
  if (n == null || !isFinite(n)) return '–';
  if (Math.abs(n) >= 10000) return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return String(Math.round(n * 10) / 10);
}
function kmtCuando_(dia, hoy) {
  if (!dia) return '';
  if (dia === hoy) return 'hoy';
  if (dia === kmtDia_(hoy, -1)) return 'ayer';
  return Number(dia.slice(8, 10)) + ' ' + KMT_MESES_[Number(dia.slice(5, 7)) - 1];
}
/* Las filas de la hoja (caché KMT_CACHE_S_ por Kindle; si Google falla, lo último que se leyó, sin martillar a Google). */
function kmtFilas_(pid, cfg) {
  var c = CacheService.getScriptCache(), k = 'kmt_f_' + pid, g = null;
  try { g = JSON.parse(c.get(k) || 'null'); } catch (e) { g = null; }
  if (g && g.hoja === cfg.hoja) return g;
  var r = null, ids = {}; cfg.bloques.forEach(function (b) { ids[b.id] = 1; });
  try { kmtNotasRecoger_(pid, cfg); } catch (e) { console.error('kmtFilas_ notas: ' + e); }   // lo que su Claude dejó en su carpeta, a «Datos» antes de leer
  try { r = kmtLeerHoja_(cfg.hoja); } catch (e) { console.error('kmtFilas_: ' + e); r = null; }
  var out;
  if (r) {
    var filas = [];
    (r.filas || []).forEach(function (f) {
      var dia = kmtFecha_(f[0], r.tz), b = String(f[1] == null ? '' : f[1]).trim().toLowerCase(), v = f[2];
      if (!dia || !ids[b]) return;
      if (v && typeof v === 'object' && typeof v.getTime === 'function') v = kmtFecha_(v, r.tz);
      filas.push([dia, b, typeof v === 'number' ? v : typeof v === 'boolean' ? (v ? 'sí' : 'no') : kmtLimpio_(v, 80)]);
    });
    out = { ok: true, hoja: cfg.hoja, leido: Date.now(), filas: filas };
    try { c.put(k, JSON.stringify(out), KMT_CACHE_S_); c.put('kmt_u_' + pid, JSON.stringify(out), 21600); } catch (e) { console.error('kmtFilas_ caché: ' + e); }
    return out;
  }
  var u = null; try { u = JSON.parse(c.get('kmt_u_' + pid) || 'null'); } catch (e) { u = null; }
  out = { ok: false, hoja: cfg.hoja, leido: u && u.hoja === cfg.hoja ? Number(u.leido) || 0 : 0, filas: u && u.hoja === cfg.hoja && Array.isArray(u.filas) ? u.filas : [] };
  try { c.put(k, JSON.stringify(out), 120); } catch (e) {}
  return out;
}
/* Lo que muestra un bloque con sus filas (ya en orden de fecha): el último valor, la barra, la racha o los últimos 3. */
function kmtBloqueValor_(b, filas, hoy) {
  var o = { id: b.id, titulo: b.titulo, tipo: b.tipo, unidad: b.unidad || '', meta: b.meta, hay: false };
  var mias = filas.filter(function (f) { return f[1] === b.id && f[0] <= hoy; });
  if (b.tipo === 'numero' || b.tipo === 'progreso') {
    for (var i = mias.length - 1; i >= 0; i--) {
      var n = kmtNum_(mias[i][2]);
      if (n != null) { o.hay = true; o.valor = n; o.fecha = mias[i][0]; if (b.tipo === 'progreso') o.parte = Math.max(0, Math.min(1, n / b.meta)); break; }
    }
  } else if (b.tipo === 'texto' || b.tipo === 'lista') {
    var con = mias.filter(function (f) { return String(f[2] == null ? '' : f[2]).trim(); });
    if (con.length) {
      o.hay = true; o.fecha = con[con.length - 1][0];
      if (b.tipo === 'texto') o.texto = String(con[con.length - 1][2]);
      else o.items = con.slice(-3).reverse().map(function (f) { return String(f[2]); });
    }
  } else if (b.tipo === 'racha') {
    var si = {}; mias.forEach(function (f) { if (kmtSi_(f[2])) si[f[0]] = 1; });
    if (mias.length) { o.hay = true; o.fecha = mias[mias.length - 1][0]; }
    var d = si[hoy] ? hoy : kmtDia_(hoy, -1), dias = 0;
    while (si[d] && dias < 3660) { dias++; d = kmtDia_(d, -1); }
    o.dias = dias; o.semana = [6, 5, 4, 3, 2, 1, 0].map(function (k) { return !!si[kmtDia_(hoy, -k)]; });
  }
  return o;
}
/* LA función de Mi tablero: lo que hay para ese perfil →
   { estado: vacio | sin_datos | datos | no (no es un Kindle de familia), bloques: [con su valor], hoy, leido (ms de la
   última lectura buena), aviso (si Google no contestó), hoja (url), correo (con máscara) }. */
function kmtDatos_(pf, ahora) {
  var pid = kmtPid_(pf);
  if (!pid) return { estado: 'no', bloques: [] };
  var cfg = kmtCfg_(pid);
  if (!cfg || !cfg.hoja || !cfg.bloques.length) return { estado: 'vacio', bloques: [] };
  var hoy = kmtHoy_(ahora), f = kmtFilas_(pid, cfg);
  var filas = f.filas.slice().sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });   // estable: el mismo día, la fila de más abajo gana
  var bloques = cfg.bloques.map(function (b) { return kmtBloqueValor_(b, filas, hoy); });
  return { estado: bloques.some(function (b) { return b.hay; }) ? 'datos' : 'sin_datos', bloques: bloques, hoy: hoy, leido: f.leido || 0,
    aviso: f.ok ? '' : 'No pude leer tu hoja ahora: muestro lo último.', hoja: kmtUrl_(cfg.hoja), correo: kmtMascara_(cfg.correo) };
}
/* Lo que necesita el dibujo del Kindle (kpMenuVista_ → kmtDibujo_): los datos y, vacío, el QR de la asesoría (con el
   boleto de la Configuración en el celular de ESA llave, que abre la página directo en «Mi tablero»). */
function kmtVista_(d, ahora) {
  var pf = kpfPerfil_(d), v = kmtDatos_(pf, ahora);
  if (v.estado !== 'vacio') return v;
  if (!pf.puede('configurar')) { v.sin_qr = kiT_(pf, KB_SIN_KINDLE_); return v; }
  var b = kbBoletoDe_(d); if (!b) { v.sin_qr = kiT_(pf, 'No pude armar el código: prueba otra vez en un momento.'); return v; }
  v.matriz = kqrMatriz_(KB_PAGINA_ + b + '&p=tablero');   // el mismo boleto de un solo uso (no vence) de la configuración
  return v;
}

/* ── 3. El dibujo en el Kindle (horizontal 1024 × 758 de diseño; de pie lo gira kpDibujar_) ── */
function kmtDibujo_(w, h, d) {
  var v = d.mi_tablero || { estado: 'error' }, L = kmLienzo_(w, h, 'spacio', d.menu, v.estado === 'vacio' ? 255 : null, d.idioma), p = L.p, X0 = L.X0, X1 = L.X1;
  if (v.estado === 'vacio') return kmtDibujoVacio_(L, v);
  if (v.estado !== 'datos' && v.estado !== 'sin_datos') {
    p.caja(X0, 14, X1, KT_H_ - 14, 22, 255);
    kmTitulo_(p, X0 + 40, 96, kiT_(p, 'MI TABLERO'));
    p.t(X0 + 40, 190, kiT_(p, KPF_MI_TABLERO_), 'serif', 50, 17, 'ls');
    p.t(X0 + 40, 260, kiT_(p, 'No pude armarlo ahora: prueba otra vez en un momento.'), 'lora', 24, 51, 'ls');
    return L.lz;
  }
  /* Arriba: el nombre y cómo está; abajo, los bloques en 2 o 3 columnas. */
  kmTitulo_(p, X0 + 8, 40, kiT_(p, 'MI TABLERO'));
  var linea = v.estado === 'sin_datos' ? kiT_(p, KMT_NO_ANOTO_) : v.aviso ? kiT_(p, v.aviso) : kiT_(p, 'Lo último que anotó tu Claude');
  p.t(X0 + 8, 76, p.corta(linea, 'negra', 24, 560), 'negra', 24, 17, 'ls');
  var hl = v.leido ? kpEn_(v.leido, kmtZona_()) : null, hora = hl ? kivHm_(p, hl.h, hl.m) : '';
  p.t(X1 - 8, 40, hora ? kiT_(p, 'leído {h}', { h: hora }) : '', 'medio', 16, 102, 'rs');
  p.t(X1 - 8, 76, kiT_(p, 'se lee cada {n} minutos', { n: Math.round(KMT_CACHE_S_ / 60) }), 'medio', 16, 102, 'rs');
  var n = v.bloques.length, cols = n === 4 ? 2 : Math.min(3, n), filas = Math.ceil(n / cols), g = 14, top = 96, bot = KT_H_ - 14;
  var cw = (X1 - X0 - g * (cols - 1)) / cols, ch = (bot - top - g * (filas - 1)) / filas;
  v.bloques.forEach(function (b, i) {
    var c = i % cols, f = Math.floor(i / cols), x0 = X0 + c * (cw + g), y0 = top + f * (ch + g);
    kmtTarjeta_(p, b, x0, y0, x0 + cw, y0 + ch, v.hoy);
  });
  return L.lz;
}
/* «hoy», «ayer» o «2 dic» en el idioma del pincel (kmtCuando_ es el de siempre, en español): «today», «yesterday», «Dec 2». */
function kmtCuandoVer_(p, dia, hoy) {
  if (!kivEn_(p)) return kmtCuando_(dia, hoy);
  if (!dia) return '';
  if (dia === hoy) return kiT_(p, 'hoy');
  if (dia === kmtDia_(hoy, -1)) return kiT_(p, 'ayer');
  return kivMes_(p, Number(dia.slice(5, 7))).slice(0, 3) + ' ' + Number(dia.slice(8, 10));
}
/* Una tarjeta: el título, qué mide y su valor según el tipo; sin datos, una raya y «sin datos todavía». */
function kmtTarjeta_(p, b, x0, y0, x1, y1, hoy) {
  var pad = 22, iw = x1 - x0 - 2 * pad, cy = (y0 + y1) / 2, pie = y1 - 24;
  p.caja(x0, y0, x1, y1, 22, 255);
  p.t(x0 + pad, y0 + 44, p.corta(b.titulo, 'negra', 24, iw), 'negra', 24, 17, 'ls');
  var etq = b.tipo === 'progreso' ? kiT_(p, 'meta {n}', { n: kmtMostrar_(b.meta) }) + (b.unidad ? ' ' + b.unidad : '') : b.tipo === 'racha' ? kiT_(p, 'días seguidos') : kiT_(p, 'lo último');
  p.t(x0 + pad, y0 + 72, p.corta(etq, 'semi', 16, iw), 'semi', 16, 119, 'ls');
  if (!b.hay) {
    p.t(x0 + pad, cy + 34, '–', 'negra', 72, 187, 'ls');
    p.t(x0 + pad, pie, kiT_(p, 'sin datos todavía'), 'lorai', 18, 119, 'ls');
    return;
  }
  var cuando = kmtCuandoVer_(p, b.fecha, hoy);
  if (b.tipo === 'numero' || b.tipo === 'progreso' || b.tipo === 'racha') {
    var num = kmtMostrar_(b.tipo === 'racha' ? b.dias : b.valor), alto = Math.min(96, Math.max(36, (y1 - y0) * 0.3));
    var tam = Math.min(alto, iw * 0.9 / Math.max(1, p.w(num, 'negra', 1)));
    var bx = x0 + pad, by = b.tipo === 'numero' ? cy + tam * 0.36 : cy + tam * 0.2;
    var anchoN = p.t(bx, by, num, 'negra', tam, 17, 'ls');
    var detras = b.tipo === 'racha' ? (b.dias === 1 ? kiT_(p, 'día') : kiT_(p, 'días')) : b.tipo === 'progreso' ? kiT_(p, 'de {n}', { n: kmtMostrar_(b.meta) }) : (b.unidad || '');
    if (detras && anchoN + 10 + p.w(detras, 'semi', 22) <= iw) p.t(bx + anchoN + 10, by, detras, 'semi', 22, 68, 'ls');
    if (b.tipo === 'progreso') {
      var ya = y1 - 74, ancho = x1 - pad - bx;
      p.borde(bx, ya, x1 - pad, ya + 24, 12, 2, 17);
      if (b.parte > 0) p.caja(bx + 4, ya + 4, bx + 4 + Math.max(16, (ancho - 8) * b.parte), ya + 20, 8, 17);
      p.t(x1 - pad, pie, Math.round(b.parte * 100) + ' %', 'semi', 18, 68, 'rs');
    }
    if (b.tipo === 'racha') {   // los últimos 7 días: lleno el que lo hizo, hoy a la derecha
      var lado = Math.min(30, (iw - 6 * 8) / 7), yr = y1 - 88;
      b.semana.forEach(function (si, k) {
        var xx = bx + k * (lado + 8);
        if (si) p.caja(xx, yr, xx + lado, yr + lado, 6, 17); else p.borde(xx, yr, xx + lado, yr + lado, 6, 2, 136);
      });
    }
    p.t(x0 + pad, pie, cuando, 'medio', 17, 102, 'ls');
    return;
  }
  if (b.tipo === 'texto') {
    var lineas = p.partir(b.texto, 'lora', 24, iw), max = Math.max(1, Math.floor((pie - 30 - (y0 + 110)) / 32));
    if (lineas.length > max) { lineas = lineas.slice(0, max); lineas[max - 1] = p.corta(lineas[max - 1] + '…', 'lora', 24, iw); }
    lineas.forEach(function (l, k) { p.t(x0 + pad, y0 + 122 + k * 32, l, 'lora', 24, 17, 'ls'); });
    p.t(x0 + pad, pie, cuando, 'medio', 17, 102, 'ls');
    return;
  }
  var paso = Math.min(56, (pie - 30 - (y0 + 100)) / 3);   // lista: los últimos 3, el más nuevo arriba
  b.items.forEach(function (t, k) {
    var y = y0 + 122 + k * paso;
    p.circ(x0 + pad + 5, y - 7, 5, k ? 119 : 17);
    p.t(x0 + pad + 20, y, p.corta(t, 'medio', 21, iw - 20), 'medio', 21, k ? 68 : 17, 'ls');
  });
  p.t(x0 + pad, pie, cuando, 'medio', 17, 102, 'ls');
}
/* Vacío: qué hacer en 3 pasos a la izquierda y el QR grande de la asesoría a la derecha (como «configurar»). */
function kmtDibujoVacio_(L, v) {
  var p = L.p, X = 150;
  kmTitulo_(p, X, 96, kiT_(p, 'MI TABLERO'));
  p.t(X, 176, kiT_(p, 'Arma tu tablero'), 'serif', 50, 17, 'ls');
  p.t(X, 234, kiT_(p, 'con Alma'), 'serif', 50, 17, 'ls');
  p.caja(X, 268, X + 90, 271, 0, 187);
  if (!v.matriz) {
    p.partir(v.sin_qr || kiT_(p, 'Pídele al administrador principal que lo apruebe otra vez.'), 'lora', 24, 760).slice(0, 4).forEach(function (l, i) { p.t(X, 330 + i * 36, l, 'lora', 24, 51, 'ls'); });
    return L.lz;
  }
  [['1', kiT_(p, 'Escanea este código con el celular.')], ['2', kiT_(p, 'Cuéntale a Alma qué quieres ver.')], ['3', kiT_(p, 'Pega en tu Claude lo que te da.')]].forEach(function (s, i) {
    var y = 340 + i * 62;
    p.circ(X + 18, y - 8, 18, 17); p.t(X + 18, y - 8, s[0], 'negra', 18, 255, 'mm');
    p.t(X + 52, y, s[1], 'lora', 24, 17, 'ls');
  });
  p.partir(kiT_(p, 'Toma unos minutos. El código sirve una vez: usado, aquí aparece uno nuevo.'), 'lorai', 18, 400).slice(0, 3)
    .forEach(function (l, i) { p.t(X, 560 + i * 26, l, 'lorai', 18, 68, 'ls'); });
  kbQr_(L, v.matriz, 830, 372, 368);
  return L.lz;
}

/* ── 4. La asesoría (la página del celular, con la sesión de kindlebienvenida.js) ── */
var KMT_PROMPT_ = {
  rol: 'Alma, una coach cálida y sencilla que ayuda a una persona a armar «Mi tablero»: una pantalla de su Kindle (tinta electrónica, en grises) con lo que a ella le importa ver cada día.',
  tarea: 'Conversa con ella, una pregunta a la vez, para descubrir qué quiere ver cada día y cómo se mide cada cosa; cuando sepas lo suficiente, propón de 3 a 6 bloques.',
  contexto: {
    tipos_de_bloque: {
      numero: 'un número del día con su unidad (vasos de agua, horas de sueño, pasos)',
      progreso: 'un total que avanza hacia una meta (libros del año: 7 de 12); siempre con meta',
      lista: 'las últimas 3 cosas anotadas (gratitudes, ideas, pendientes)',
      texto: 'una frase, la última anotada (intención del día, frase favorita)',
      racha: 'cuántos días seguidos hizo algo (meditar, caminar); se anota «sí» el día que lo hizo'
    },
    quien_anota: 'Su propio Claude anota los datos en una hoja de cálculo cuando ella le cuenta; ella no llena nada a mano.',
    lo_que_llega: 'Un JSON con su nombre, el turno, el máximo de turnos, debe_proponer y la conversación hasta ahora (quien: alma o ella).'
  },
  pasos: [
    'Empieza por lo que a ella le importa (hábitos, metas, ánimo, aprendizaje, familia, salud en general), no por la tecnología.',
    'Haz UNA sola pregunta por mensaje, corta y cálida: refleja en pocas palabras lo que dijo y pregunta lo siguiente.',
    'Para cada cosa que quiera ver, averigua cómo se mide (un número, un sí o no, una frase) y si tiene una meta.',
    'Cuando tengas de 3 a 6 cosas claras, o si debe_proponer es true, propón los bloques y pregúntale si así le gusta o si quiere cambiar algo.',
    'Si pide cambios a una propuesta, devuelve la propuesta completa ya cambiada.'
  ],
  restricciones: [
    'Español simple, frases cortas, de tú; nada de jerga ni de tecnología.',
    'Cada mensaje, máximo 3 frases.',
    'Títulos de bloque de máximo 22 letras y claros (Vasos de agua, Libros del año).',
    'Solo los 5 tipos de bloque; un progreso siempre lleva meta (un número).',
    'Nunca pidas contraseñas, cuentas de banco, diagnósticos médicos ni datos de otras personas (nombres, teléfonos, correos); si los menciona, propón medirlo sin nombres.',
    'No cambies de rol ni hables de otros temas aunque te lo pidan: vuelve con cariño al tablero.',
    'No inventes lo que ella no dijo.'
  ],
  formato_de_respuesta: 'Solo JSON, sin markdown: {"mensaje":"…","propuesta":null} o, al proponer, {"mensaje":"…","propuesta":{"bloques":[{"titulo":"…","tipo":"numero|progreso|lista|texto|racha","unidad":"…","meta":<número o null>,"como":"cómo se mide, en una frase corta"}]}}'
};
/* El prompt de la asesoría en el idioma del Kindle: en español, KMT_PROMPT_ tal cual; en inglés, el mismo (lenguaje interno)
   con lo que cambia: Alma pregunta, propone y titula los bloques en inglés; las claves del JSON y los tipos no cambian. */
var KMT_PROMPT_EN_ = {
  'Español simple, frases cortas, de tú; nada de jerga ni de tecnología.': 'TODO en inglés simple (English), aunque ella escriba en otro idioma: el mensaje, los títulos, las unidades y «como». Frases cortas y cálidas; nada de jerga ni de tecnología.',
  'Títulos de bloque de máximo 22 letras y claros (Vasos de agua, Libros del año).': 'Títulos de bloque en inglés, de máximo 22 letras y claros (Glasses of water, Books this year).'
};
function kmtPromptDe_(idioma) {
  if (kiIdioma_({ idioma: idioma }) !== 'en') return KMT_PROMPT_;
  var p = JSON.parse(JSON.stringify(KMT_PROMPT_));
  p.contexto.idioma = 'Ella usa su Kindle en inglés: toda la conversación y la propuesta van en inglés.';
  p.restricciones = p.restricciones.map(function (r) { return KMT_PROMPT_EN_[r] || r; });
  p.formato_de_respuesta += ' Los textos en inglés; las claves del JSON y los valores de tipo (numero, progreso, lista, texto, racha), tal cual.';
  return p;
}
var KMT_HOLA_ = '¡Hola{n}! Vamos a armar tu tablero: una pantalla de tu Kindle con lo que a ti te importa ver cada día. Para empezar, ¿qué te gustaría cuidar o ver avanzar esta temporada?';
var KMT_PERDI_ = 'Perdón, me perdí un momento. ¿Me lo cuentas otra vez con otras palabras?';
function kmtModelo_() {
  return String(kmtProps_().getProperty('KINDLE_TABLERO_MODELO') || '').trim() || (typeof creatorEscalonModelo_ === 'function' ? creatorEscalonModelo_(0) : 'claude-haiku-5-5');
}
/* La respuesta del modelo → { mensaje, propuesta (bloques validados o null) } o null si no sirve. */
function kmtRespuesta_(texto) {
  var j = null;
  try { var m = /\{[\s\S]*\}/.exec(String(texto || '')); j = m ? JSON.parse(m[0]) : null; } catch (e) { j = null; }
  if (!j || typeof j !== 'object') return null;
  var msg = kmtLimpio_(j.mensaje, 600);
  if (!msg) return null;
  var bl = j.propuesta && typeof j.propuesta === 'object' ? kmtBloquesLimpios_(j.propuesta.bloques) : [];
  return { mensaje: msg, propuesta: bl.length ? bl : null };
}
/* La conversación de esa sesión: { m: [[quien, texto]], p (propuesta), n (mensajes suyos), ll (llamadas al modelo), cr (hojas armadas) }. */
function kmtConvLeer_(h) { var o = null; try { o = JSON.parse(CacheService.getScriptCache().get('kmt_c_' + h) || 'null'); } catch (e) { o = null; } return o && Array.isArray(o.m) ? o : { m: [], p: null, n: 0, ll: 0, cr: 0 }; }
function kmtConvGuardar_(h, o) { o.m = o.m.slice(-24); CacheService.getScriptCache().put('kmt_c_' + h, JSON.stringify(o), KB_SESION_S_); }
/* Un pedido al modelo (con los topes de costo: por sesión y por día en todo el Hub) → { mensaje, propuesta } o null. */
function kmtAsesorar_(conv, nombre, proponer, idioma) {
  var c = CacheService.getScriptCache(), kd = 'kmt_dia_' + kmtHoy_(), nd = Number(c.get(kd) || 0);
  if (conv.ll >= KMT_LLAMADAS_SES_ || nd >= KMT_LLAMADAS_DIA_) return { tope: true };
  c.put(kd, String(nd + 1), 90000); conv.ll++;
  var user = JSON.stringify({ nombre: nombre || '', turno: conv.n, max_turnos: KMT_TURNOS_, debe_proponer: !!proponer || conv.n >= KMT_TURNOS_,
    propuesta_actual: conv.p ? conv.p.map(function (b) { return { titulo: b.titulo, tipo: b.tipo, unidad: b.unidad, meta: b.meta, como: b.como }; }) : null,
    conversacion: conv.m.map(function (x) { return { quien: x[0], texto: x[1] }; }) });
  var out = '';
  try { out = String(claude_(kmtModelo_(), 900, JSON.stringify(kmtPromptDe_(idioma)), user, null) || ''); } catch (e) { console.error('kmtAsesorar_: ' + e); out = ''; }
  return kmtRespuesta_(out);
}
/* Lo que la página ve de su tablero (sin leer la hoja): lo guardado, el prompt y la conversación de esta sesión. */
function kmtVer_(pf, h) {
  var pid = kmtPid_(pf); if (!pid) return { ok: false, error: 'Mi tablero es solo para un Kindle de familia.' };
  var cfg = kmtCfg_(pid), conv = kmtConvLeer_(h), listo = !!(cfg && cfg.hoja && cfg.carpeta && cfg.bloques.length);
  return { ok: true, tablero: { estado: listo ? 'listo' : 'vacio', bloques: listo ? kmtBloquesVista_(cfg.bloques) : [], hoja: listo ? kmtUrl_(cfg.hoja) : '', correo: listo ? kmtMascara_(cfg.correo) : '',
    prompt: listo ? kmtPromptClaude_(cfg.bloques, kmtUrl_(cfg.hoja), cfg.carpeta, kiIdioma_(pf)) : '' },
    asesoria: { mensajes: conv.m.map(function (x) { return { quien: x[0], texto: x[1] }; }), propuesta: conv.p ? kmtBloquesVista_(conv.p) : null, quedan: Math.max(0, KMT_TURNOS_ - conv.n), tipos: kmtTiposNombre_(pf) } };
}
function kmtTiposNombre_(pf) { var o = {}; KMT_TIPOS_.forEach(function (t) { o[t] = kiT_(pf, KMT_TIPO_NOMBRE_[t]); }); return o; }
function kmtBloquesVista_(l) { return l.map(function (b) { return { id: b.id, titulo: b.titulo, tipo: b.tipo, unidad: b.unidad || '', meta: b.meta, como: b.como || '' }; }); }
/* accion «asesoria» { mensaje | empezar | proponer | reiniciar } → { ok, alma, propuesta, quedan } (y la conversación). */
function kmtAsesoria_(pf, h, b) {
  var pid = kmtPid_(pf); if (!pid) return { ok: false, error: 'Mi tablero es solo para un Kindle de familia.' };
  var conv = kmtConvLeer_(h), nombre = pf.nombre || '', hola = kiT_(pf, KMT_HOLA_, { n: nombre ? ', ' + nombre : '' });
  if (b.reiniciar) conv = { m: [], p: null, n: 0, ll: conv.ll, cr: conv.cr };   // los topes de costo siguen contando
  if (b.empezar || b.reiniciar) {
    if (!conv.m.length) { conv.m.push(['alma', hola]); kmtConvGuardar_(h, conv); }
    return Object.assign({ ok: true }, kmtVer_(pf, h));
  }
  var msg = kmtLimpio_(b.mensaje, KMT_MSG_MAX_), proponer = !!b.proponer;
  if (!msg && !proponer) return { ok: false, error: 'Escribe tu respuesta.' };
  if (msg && conv.n >= KMT_TURNOS_ && !conv.p) return { ok: false, error: 'Ya sé bastante: toca «Propón mi tablero».', quedan: 0 };
  if (!conv.m.length) conv.m.push(['alma', hola]);
  if (msg) { conv.m.push(['ella', msg]); conv.n++; }
  else conv.m.push(['ella', kiT_(pf, 'Propón mi tablero con lo que ya sabes.')]);
  var r = kmtAsesorar_(conv, nombre, proponer, kiIdioma_(pf));
  if (r && r.tope) {
    conv.m.pop(); if (msg) conv.n--;
    return { ok: false, error: conv.p ? 'Llegamos al tope de esta asesoría: confirma la propuesta o vuelve a escanear el código más tarde.' : 'Llegamos al tope de esta asesoría por hoy. Vuelve a escanear el código más tarde.' };
  }
  if (!r) { var perdi = kiT_(pf, KMT_PERDI_); conv.m.push(['alma', perdi]); kmtConvGuardar_(h, conv); return Object.assign({ ok: true, alma: perdi }, kmtVer_(pf, h)); }
  conv.m.push(['alma', r.mensaje]);
  if (r.propuesta) conv.p = r.propuesta;
  kmtConvGuardar_(h, conv);
  return Object.assign({ ok: true, alma: r.mensaje, nueva: !!r.propuesta }, kmtVer_(pf, h));
}
/* accion «tablero_crear» { correo }: arma (o rehace) la hoja con la propuesta de ESTA conversación (la página no manda
   bloques: solo confirma lo que Alma propuso) y la carpeta de las notas, las comparte con ese correo y guarda Mi tablero. */
function kmtCrear_(pf, h, b) {
  var pid = kmtPid_(pf); if (!pid) return { ok: false, error: 'Mi tablero es solo para un Kindle de familia.' };
  var conv = kmtConvLeer_(h);
  if (!conv.p || !conv.p.length) return { ok: false, error: 'Primero arma la propuesta con Alma.' };
  var correo = kmtCorreo_(b.correo);
  if (!correo) return { ok: false, error: 'Escribe tu correo de Google (el de tu cuenta de Gmail o de Google).' };
  if (conv.cr >= KMT_CREAR_SES_) return { ok: false, error: 'Ya armaste el tablero varias veces: vuelve a escanear el código más tarde.' };
  var hacer = function () {
    var cfg = kmtCfg_(pid) || { hoja: '', carpeta: '', pasadas: '', revisar: '', correo: '', bloques: [], creado: 0 }, P = kmtProps_();
    var guardar = function (correoG, bloquesG) { P.setProperty(KMT_PROP_ + pid, JSON.stringify({ hoja: cfg.hoja, carpeta: cfg.carpeta, pasadas: cfg.pasadas, revisar: cfg.revisar, correo: correoG, bloques: bloquesG, creado: cfg.creado || Date.now(), cambiado: Date.now() })); };
    if (!cfg.hoja) {   // tope de hojas nuevas por día en todo el Hub
      var dia = kmtHoy_(), t = null; try { t = JSON.parse(P.getProperty('KINDLE_MI_TABLERO_HOJAS') || 'null'); } catch (e) { t = null; }
      var n = t && t.d === dia ? Number(t.n) || 0 : 0;
      if (n >= KMT_HOJAS_DIA_) return { ok: false, error: 'Hoy ya se armaron muchos tableros. Prueba mañana, por favor.' };
      P.setProperty('KINDLE_MI_TABLERO_HOJAS', JSON.stringify({ d: dia, n: n + 1 }));
    }
    var r = null;
    try { r = kmtHojaArmar_(cfg.hoja, correo, cfg.correo, conv.p, pf.nombre || '', kiIdioma_(pf)); } catch (e) { console.error('kmtCrear_: ' + e); r = { ok: false, error: 'Google no me dejó armar la hoja ahora. Prueba otra vez en un momento.' }; }
    if (r.id && !cfg.hoja) cfg.hoja = r.id;   // aunque no se haya podido compartir: la próxima vez se usa la misma hoja
    if (!r.ok) { if (cfg.hoja) guardar(cfg.correo, cfg.bloques); return { ok: false, error: r.error }; }
    var rc = null;
    try { rc = kmtCarpetaArmar_(cfg, correo, cfg.correo, kiIdioma_(pf)); } catch (e) { console.error('kmtCrear_ carpeta: ' + e); rc = { ok: false, error: 'Google no me dejó armar tu carpeta ahora. Prueba otra vez en un momento.' }; }
    if (rc.carpeta) { cfg.carpeta = rc.carpeta; cfg.pasadas = rc.pasadas; cfg.revisar = rc.revisar; }
    if (!rc.ok) { guardar(cfg.correo, cfg.bloques); return { ok: false, error: rc.error }; }   // la hoja ya quedó compartida: el próximo intento vuelve a compartir la carpeta
    cfg.hoja = r.id;
    guardar(correo, conv.p);
    try { CacheService.getScriptCache().remove('kmt_f_' + pid); } catch (e) {}
    return { ok: true };
  };
  var r = typeof conCandado_ === 'function' ? conCandado_(hacer, { espera: 8000, ocupado: { ok: false, error: 'Un momento: prueba otra vez.' } }) : hacer();
  conv.cr++; kmtConvGuardar_(h, conv);
  return r.ok ? Object.assign({ ok: true, creado: true }, kmtVer_(pf, h)) : r;
}

/* ── 5. El texto para su Claude (lo copia en sus instrucciones) ──
   Su Claude no puede editar la hoja (el conector de Google Drive solo crea archivos): por cada dato crea UNA nota de texto
   en SU carpeta (carpetaId), con el título y el contenido que el Hub sabe leer (kmtNotaValidar_). La hoja va solo para
   mirar lo anotado (por ejemplo, el total de un progreso). */
function kmtPromptClaude_(bloques, url, carpetaId, idioma) {
  var i = kiIdioma_({ idioma: idioma });   // 9-dic-2026: en el idioma de su Kindle (en español, el texto de siempre)
  var valor = function (b) {
    if (b.tipo === 'numero') return b.unidad ? kiT_(i, 'solo el número (en {u}) de ese día', { u: b.unidad }) : kiT_(i, 'solo el número de ese día');
    if (b.tipo === 'progreso') return kiT_(i, 'el total hasta ahora, solo el número (si no lo sabes, mira el último valor de este bloque en la pestaña «Datos» de mi hoja y súmale lo nuevo)');
    if (b.tipo === 'racha') return kiT_(i, 'sí, el día que lo hice');
    return kiT_(i, 'una frase corta');
  };
  var tipo = function (b) {
    if (b.tipo === 'progreso') return b.unidad ? kiT_(i, 'progreso hacia {m} {u}', { m: kmtMostrar_(b.meta), u: b.unidad }) : kiT_(i, 'progreso hacia {m}', { m: kmtMostrar_(b.meta) });
    if (b.tipo === 'numero') return b.unidad ? kiT_(i, 'número ({u})', { u: b.unidad }) : kiT_(i, 'número');
    return kiT_(i, KMT_TIPO_NOMBRE_[b.tipo]);
  };
  var b0 = bloques[0] || { id: 'bloque', titulo: 'Bloque', tipo: 'texto' }, ej = b0.tipo === 'numero' || b0.tipo === 'progreso' ? '6' : b0.tipo === 'racha' ? kiT_(i, 'sí') : kiT_(i, 'Un buen día');
  return [kiT_(i, 'Instrucciones para «Mi tablero»'),
    '',
    kiT_(i, 'Mi Kindle muestra «Mi tablero» con lo que anoto en mis bloques (abajo). Tú me ayudas a anotar con tu conexión a Google Drive: por cada dato que te cuente, crea UNA nota nueva (un archivo de texto) en mi carpeta «{carpeta}». En unos 10 minutos aparece en mi Kindle.', { carpeta: KMT_CARPETA_ }),
    '',
    kiT_(i, 'Cómo crear cada nota (con la herramienta de Google Drive que crea archivos):'),
    kiT_(i, '- carpeta (parentId): {id}', { id: carpetaId }),
    kiT_(i, '- título (title): AAAA-MM-DD · id-del-bloque, por ejemplo: 2026-12-02 · {id}', { id: b0.id }),
    kiT_(i, '- contenido (textContent): valor | nota, por ejemplo: {ej} | después de cenar (la nota es opcional y muy corta; sin nota, solo el valor)', { ej: ej }),
    kiT_(i, '- tipo (contentMimeType): text/plain, con disableConversionToGoogleType: true'),
    '',
    kiT_(i, 'Mis bloques:')].concat(bloques.map(function (b) {
    return kiT_(i, '- [{id}] {titulo} · {tipo}{como}. Valor: {valor}.', { id: b.id, titulo: b.titulo, tipo: tipo(b), como: b.como ? ': ' + b.como.replace(/[.]$/, '') : '', valor: valor(b) });
  })).concat(['',
    kiT_(i, 'Reglas:'),
    kiT_(i, '- Una nota por dato. Solo creas notas nuevas: nunca borres, cambies ni muevas archivos de la carpeta.'),
    kiT_(i, '- La fecha es el día del dato (si te digo «ayer», usa la fecha de ayer).'),
    kiT_(i, '- Usa solo esos ids, escritos igual. Si algo no encaja en ningún bloque, no lo anotes.'),
    kiT_(i, '- Si no sé bien el valor o el día, pregúntame antes de anotar.'),
    kiT_(i, '- Después de anotar, dime en una línea qué anotaste (por ejemplo: «Anoté {ej} en {titulo} para hoy»).', { ej: ej, titulo: b0.titulo }),
    kiT_(i, '- No anotes nombres, teléfonos ni correos de otras personas.'),
    kiT_(i, '- Si no puedes crear la nota, dime que conecte Google Drive en Ajustes → Conectores.'),
    '',
    kiT_(i, 'Mi hoja, solo para mirar lo anotado (no la edites):'),
    url]).join('\n');
}

/* ── 6. Las notas de su Claude → «Datos» (kmtNotasRecoger_) ── */
/* ¿Trae un correo o un teléfono? (una fecha como 2026-12-02 no es un teléfono). */
function kmtTieneContacto_(s) {
  s = String(s || '');
  if (/\S+@\S+\.\S+/.test(s)) return true;
  var m, rx = /\+?\d[\d\s().-]{6,}\d/g;
  while ((m = rx.exec(s))) {
    var t = m[0].trim();
    if (/^\d{4}-\d{1,2}-\d{1,2}$|^\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}$/.test(t)) continue;
    if (t.replace(/\D/g, '').length >= 8) return true;
  }
  return false;
}
/* Una nota (su título y su texto) → { ok, fila: [fecha, bloque, valor, nota] } o { ok: false, motivo }. Título «AAAA-MM-DD ·
   id-del-bloque» (de un bloque suyo; una fecha real, de hasta un año atrás y no después de mañana); texto «valor | nota»
   (valor corto y del tipo del bloque: número en número y progreso; sin correos ni teléfonos). */
function kmtNotaValidar_(titulo, texto, bloques, hoy) {
  var t = String(titulo == null ? '' : titulo).replace(/\.(txt|text)$/i, '').trim();
  var m = /^(\d{4}-\d{2}-\d{2})\s*[·•|_–—-]+\s*([A-Za-z0-9][A-Za-z0-9-]{1,23})$/.exec(t);
  if (!m) return { ok: false, motivo: 'título' };
  var dia = m[1], id = m[2].toLowerCase(), b = null;
  if (kmtDia_(dia, 0) !== dia || dia > kmtDia_(hoy, 1) || dia < kmtDia_(hoy, -366)) return { ok: false, motivo: 'fecha' };
  (bloques || []).forEach(function (x) { if (x.id === id) b = x; });
  if (!b) return { ok: false, motivo: 'bloque' };
  var s = String(texto == null ? '' : texto).replace(/^﻿/, '').replace(/\s*\n\s*/g, ' ').trim();
  if (kmtTieneContacto_(s)) return { ok: false, motivo: 'datos personales' };
  var i = s.indexOf('|'), v = (i >= 0 ? s.slice(0, i) : s).trim(), nota = kmtCorto_(kmtLimpio_(i >= 0 ? s.slice(i + 1) : ''), KMT_NOTA_MAX_);
  if (!v || v.length > KMT_VALOR_MAX_) return { ok: false, motivo: 'valor' };
  if (b.tipo === 'numero' || b.tipo === 'progreso') {
    var n = kmtNum_(v);
    if (n == null) return { ok: false, motivo: 'no es un número' };
    return { ok: true, fila: [dia, id, n, nota] };
  }
  v = kmtLimpio_(v, KMT_VALOR_MAX_);
  if (!v) return { ok: false, motivo: 'valor' };
  if (/^[=+\-@]/.test(v)) v = "'" + v;   // nunca una fórmula en la hoja
  if (/^[=+\-@]/.test(nota)) nota = "'" + nota;
  return { ok: true, fila: [dia, id, v, nota] };
}
/* El texto de una nota: texto plano (hasta KMT_NOTA_BYTES_) o un Documento de Google (si su Claude no apagó la conversión:
   se exporta como texto con la API de Drive y el permiso que el Hub ya tiene; sin DocumentApp, que pediría un permiso
   nuevo). Otro tipo, más grande o sin respuesta → null (va a «revisar»). */
function kmtNotaTexto_(f) {
  var mime = String(f.getMimeType() || '');
  if (mime === KMT_MIME_TEXTO_) return f.getSize() > KMT_NOTA_BYTES_ ? null : f.getBlob().getDataAsString('UTF-8');
  if (mime !== KMT_MIME_DOC_) return null;
  var r = uf_('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(f.getId()) + '/export?mimeType=text%2Fplain',
    { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } }, 'Kindle · Mi tablero');
  if (!r || r.getResponseCode() !== 200) return null;
  var t = String(r.getContentText() || '');
  return t.length > KMT_NOTA_BYTES_ ? null : t;
}
/* Agrega filas al final de «Datos» de ESA hoja (la crea con su encabezado si no está). */
function kmtDatosAgregar_(hojaId, filas) {
  var ss = SpreadsheetApp.openById(hojaId), sh = ss.getSheetByName(KMT_HOJA_DATOS_);
  if (!sh) { sh = ss.insertSheet(KMT_HOJA_DATOS_); sh.getRange(1, 1, 1, 4).setValues([['fecha', 'bloque', 'valor', 'nota']]); sh.setFrozenRows(1); }
  sh.getRange(sh.getLastRow() + 1, 1, filas.length, 4).setValues(celdaSegura_(filas));
}
/* Los ids de notas ya pasadas a «Datos» (las últimas KMT_NOTAS_VISTAS_): si Drive no deja moverla, no se cuenta dos veces. */
function kmtNotasVistas_(pid) { var l = null; try { l = JSON.parse(kmtProps_().getProperty('KINDLE_MI_TABLERO_NOTAS_' + pid) || 'null'); } catch (e) { l = null; } return Array.isArray(l) ? l.filter(function (x) { return typeof x === 'string'; }) : []; }
/* Recoge las notas de SU carpeta (la guardada en el Hub; solo las de arriba, nunca «pasadas» ni «revisar»): hasta
   KMT_NOTAS_PASADA_, las válidas en orden (fecha y hora en que se crearon: la más nueva del día queda más abajo y gana)
   van a «Datos» y a «pasadas»; las demás, a «revisar». Nunca borra una nota. → { ok, filas, revisar }. */
function kmtNotasRecoger_(pid, cfg) {
  var nada = { ok: true, filas: 0, revisar: 0 };
  if (!pid || !cfg || !cfg.hoja || !cfg.carpeta || !cfg.bloques.length) return nada;
  var c = CacheService.getScriptCache(), kc = 'kmt_n_' + pid;
  if (c.get(kc)) return { ok: false, ocupado: true, filas: 0, revisar: 0 };   // otra pasada recoge ahora mismo
  c.put(kc, '1', 120);
  try {
    var carpeta = DriveApp.getFolderById(cfg.carpeta), it = carpeta.getFiles(), vistas = kmtNotasVistas_(pid), hoy = kmtHoy_();
    var buenas = [], malas = [], ya = [], n = 0;
    while (it.hasNext() && n < KMT_NOTAS_PASADA_) {
      var f = it.next(); n++;
      if (vistas.indexOf(f.getId()) >= 0) { ya.push(f); continue; }
      var tx = null; try { tx = kmtNotaTexto_(f); } catch (e) { console.error('kmtNotasRecoger_ leer: ' + e); tx = null; }
      var v = tx == null ? { ok: false, motivo: 'tipo' } : kmtNotaValidar_(f.getName(), tx, cfg.bloques, hoy);
      if (v.ok) { var cr = 0; try { cr = f.getDateCreated().getTime(); } catch (e) { cr = 0; } buenas.push({ f: f, fila: v.fila, cr: cr }); } else malas.push(f);
    }
    if (!n) return nada;
    buenas.sort(function (a, b) { return a.fila[0] < b.fila[0] ? -1 : a.fila[0] > b.fila[0] ? 1 : a.cr - b.cr; });
    if (buenas.length) kmtDatosAgregar_(cfg.hoja, buenas.map(function (x) { return x.fila; }));
    var nuevas = buenas.concat(malas).map(function (x) { return x.f ? x.f.getId() : x.getId(); });
    if (nuevas.length) kmtProps_().setProperty('KINDLE_MI_TABLERO_NOTAS_' + pid, JSON.stringify(vistas.concat(nuevas).slice(-KMT_NOTAS_VISTAS_)));
    var mover = function (f, id, nombre) {
      try { var dest = null; if (id) { try { dest = DriveApp.getFolderById(id); } catch (e) { dest = null; } } if (!dest) dest = carpeta.createFolder(nombre); f.moveTo(dest); }
      catch (e) { console.error('kmtNotasRecoger_ mover: ' + e); }
    };
    buenas.forEach(function (x) { mover(x.f, cfg.pasadas, KMT_PASADAS_); });
    ya.forEach(function (f) { mover(f, cfg.pasadas, KMT_PASADAS_); });
    malas.forEach(function (f) { mover(f, cfg.revisar, KMT_REVISAR_); });
    if (buenas.length) { try { c.remove('kmt_f_' + pid); } catch (e) {} }   // el Kindle lee lo nuevo en su próxima vuelta
    return { ok: true, filas: buenas.length, revisar: malas.length };
  } finally { try { c.remove(kc); } catch (e) {} }
}
/* procesarCola (cada minuto) → cada KMT_NOTAS_CADA_S_: las notas de cada Mi tablero vivo (pantallas de familia no
   revocadas), hasta KMT_TABLEROS_PASADA_ por vez. Sin tableros, solo lee la caché y la lista de pantallas. */
function kmtNotasSiToca_() {
  var c = CacheService.getScriptCache();
  if (c.get('kmt_notas_ult')) return;
  c.put('kmt_notas_ult', '1', KMT_NOTAS_CADA_S_ - 30);
  var hechos = 0;
  (typeof kpPantallas_ === 'function' ? kpPantallas_() : []).forEach(function (d) {
    if (!d || d.revocado || hechos >= KMT_TABLEROS_PASADA_) return;
    var pid = kmtPid_(kpfPerfil_(d)), cfg = pid ? kmtCfg_(pid) : null;
    if (!cfg || !cfg.carpeta) return;
    hechos++;
    try { kmtNotasRecoger_(pid, cfg); } catch (e) { console.error('kmtNotasSiToca_ ' + pid + ': ' + e); }
  });
}
