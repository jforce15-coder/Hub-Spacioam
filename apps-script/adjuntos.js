/* ═══ ADJUNTOS AL HUÉSPED desde el «+» del nuevo chat (issue #304 · T5) ══════════════════════════════════════════
   Lo que cada canal acepta (comprobado contra las APIs):
     · Hospitable, reserva: solo FOTOS, hasta 3 por mensaje, por dirección pública, y siempre con texto. Si no escribiste
       nada, va «📷» (decisión de Juan). Airbnb no deja mandar fotos a una reserva que todavía no está aceptada.
     · Hospitable, consulta (inq:): solo texto.
     · WhatsApp: fotos, PDF, Word, Excel y audio (#544, 16-nov-2026). Se suben directo a Meta (/media) y salen como «image»,
       «document» o «audio», con tu texto como pie en el primero (el audio no lleva pie: el texto sale después, aparte).
       Solo dentro de las 24 h desde su último mensaje: fuera de la ventana WhatsApp no deja mandar archivos.
   Las fotos para Hospitable se guardan en la carpeta de Drive «Adjuntos a huéspedes (Alma)» con enlace público (cualquiera
   con el enlace la ve; decisión de Juan: es lo mismo que recibe el huésped). Solo se mandan archivos de ESA carpeta: así
   nadie puede compartir por aquí otro archivo del Drive. Propiedad del script: ADJ_CARPETA_ID (se crea sola). */

var ADJ_MIME_ = { 'image/jpeg': 'foto', 'image/png': 'foto', 'image/webp': 'foto', 'application/pdf': 'pdf',
  'application/msword': 'documento', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'documento',
  'application/vnd.ms-excel': 'documento', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'documento',
  'audio/mpeg': 'audio', 'audio/mp4': 'audio', 'audio/aac': 'audio', 'audio/ogg': 'audio', 'audio/amr': 'audio' };
var ADJ_TIPOS_TXT_ = 'Solo fotos (JPG, PNG, WebP), PDF, Word, Excel o audio (MP3, M4A, AAC, OGG).';
var ADJ_MAX_ = 3;

function adjCarpeta_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('ADJ_CARPETA_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { console.error('ADJ_CARPETA_ID inválida: ' + e); } }
  var f = DriveApp.createFolder('Adjuntos a huéspedes (Alma)');
  p.setProperty('ADJ_CARPETA_ID', f.getId());
  return f;
}

/* Sube un adjunto (base64) y devuelve { ok, id, nombre, mime, tipo }. Todavía no se manda a nadie: se sube al elegirlo, mientras
   escribes, y queda PRIVADO; el enlace se abre solo al mandarlo (adjPublicar_). Si lo quitas antes, se bota (adjDescartar_).
   Decisión 195 (docs/decisiones/195-al-instante.md) */
function adjSubir_(ses, b) {
  var mime = String(b.mime || '').split(';')[0].toLowerCase(); if (mime === 'audio/x-m4a') mime = 'audio/mp4';   // la nota de voz del iPhone
  if (!ADJ_MIME_[mime]) return { ok: false, error: ADJ_TIPOS_TXT_ };
  var data = String(b.data || '').replace(/^data:[^,]*,/, '');
  if (!data || data.length > 11500000) return { ok: false, error: 'El archivo está vacío o pasa de 8 MB.' };
  var nombre = String(b.nombre || '').replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim().slice(0, 80) || ('adjunto-' + Date.now() + (mime === 'application/pdf' ? '.pdf' : '.jpg'));
  var blob = Utilities.newBlob(Utilities.base64Decode(data), mime, nombre);
  var f = adjCarpeta_().createFile(blob);
  try { f.setDescription('Subido desde el Hub por ' + String((ses && ses.email) || 'el equipo') + ' · ' + new Date().toISOString()); } catch (e) {}
  return { ok: true, id: f.getId(), nombre: nombre, mime: mime, tipo: ADJ_MIME_[mime] };
}

/* Al mandarlo: el archivo pasa a «cualquiera con el enlace» (lo que recibe el huésped) y queda marcado como enviado.
   La ÚNICA que abre el enlace de lo que se sube con el «+». false si Drive no dejó. */
var ADJ_ENVIADO_ = ' · enviado ';
function adjPublicar_(items) {
  return (items || []).every(function (x) {
    if (!x || !x.archivo) return true;
    try { x.archivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { console.error('adjPublicar_: ' + e); return false; }
    try { var d = String(x.archivo.getDescription() || ''); if (d.indexOf(ADJ_ENVIADO_) < 0) { x.archivo.setDescription(d + ADJ_ENVIADO_ + new Date().toISOString()); x.antes = d; } } catch (e) {}
    return true;
  });
}
/* El canal dijo que no: lo que se abrió para este envío vuelve a privado y sin marca (así la ✕ lo bota). Lo ya mandado antes no se toca. */
function adjCerrar_(items) {
  (items || []).forEach(function (x) {
    if (!x || !x.archivo || typeof x.antes !== 'string') return;
    try { x.archivo.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); x.archivo.setDescription(x.antes); delete x.antes; } catch (e) { console.error('adjCerrar_: ' + e); }
  });
}
/* La ✕ antes de mandar { id }: a la papelera SOLO esa subida, si es de esta persona, de las últimas 24 h y no se mandó. */
function adjDescartar_(ses, b) {
  if (!ses || !ses.email) return { ok: false, error: 'session' };
  var id = String((b && b.id) || ''); if (!/^[\w-]{20,}$/.test(id)) return { ok: false, error: 'Adjunto inválido.' };
  return subidaBotar_(id, adjCarpeta_().getId(), 'Subido desde el Hub por ' + String(ses.email) + ' · ');
}
/* Bota una subida sin mandar: está en esa carpeta, su descripción empieza por «de» (quién la subió), es de hoy y no se envió. */
function subidaBotar_(id, carpeta, de) {
  var f; try { f = DriveApp.getFileById(id); } catch (e) { return { ok: false, error: 'Ya no está.' }; }
  var dentro = false, ps = f.getParents(); while (ps.hasNext()) if (ps.next().getId() === carpeta) dentro = true;
  var d = String(f.getDescription() || '');
  if (!dentro || d.indexOf(de) !== 0 || d.indexOf(ADJ_ENVIADO_) >= 0 || Date.now() - f.getDateCreated().getTime() > 86400000) return { ok: false, error: 'Esa subida no se puede botar.' };
  f.setTrashed(true); return { ok: true };
}

/* Los adjuntos que llegan con el mensaje: solo ids de archivos de la carpeta de adjuntos (máximo 3). */
function adjLeer_(lista) {
  if (!Array.isArray(lista) || !lista.length) return { ok: true, items: [] };
  if (lista.length > ADJ_MAX_) return { ok: false, error: 'Máximo ' + ADJ_MAX_ + ' adjuntos por mensaje.' };
  var carpeta = adjCarpeta_().getId(), items = [];
  for (var i = 0; i < lista.length; i++) {
    var id = String((lista[i] && lista[i].id) || lista[i] || ''); if (!/^[\w-]{20,}$/.test(id)) return { ok: false, error: 'Adjunto inválido.' };
    var f; try { f = DriveApp.getFileById(id); } catch (e) { return { ok: false, error: 'Ya no encuentro uno de los adjuntos.' }; }
    var dentro = false, ps = f.getParents(); while (ps.hasNext()) if (ps.next().getId() === carpeta) { dentro = true; break; }
    if (!dentro) return { ok: false, error: 'Adjunto inválido.' };
    var mime = f.getMimeType(); if (!ADJ_MIME_[mime]) return { ok: false, error: ADJ_TIPOS_TXT_ };
    items.push({ id: id, mime: mime, tipo: ADJ_MIME_[mime], nombre: f.getName(), archivo: f,
      url: 'https://drive.google.com/uc?export=view&id=' + id });
  }
  return { ok: true, items: items };
}

/* Hospitable: el texto con hasta 3 fotos. Devuelve { code, error } como hosp_. */
function adjEnviarHosp_(resId, texto, items) {
  if (String(resId).indexOf('inq:') === 0) return { code: 422, error: 'En una consulta Hospitable solo deja mandar texto. Las fotos van cuando la reserva esté aceptada.' };
  if (items.some(function (x) { return x.tipo !== 'foto'; })) return { code: 422, error: 'Por Airbnb o Booking solo se pueden mandar fotos, no PDF, documentos ni audios. Esos van por WhatsApp.' };
  if (!adjPublicar_(items)) return { code: 500, error: 'No pude preparar las fotos en el Drive. Intenta de nuevo.' };   // el enlace se abre solo aquí, al mandar
  var r = hosp_('post', '/reservations/' + resId + '/messages', { body: String(texto || '').trim() || '📷', images: items.map(function (x) { return x.url; }) });
  if (r.code >= 400 && r.code < 500) adjCerrar_(items);   // no salió. Con un 5xx o sin respuesta pudo salir: se queda abierto
  if (r.code === 422) r.error = 'Hospitable no aceptó las fotos (Airbnb no deja mandarlas si la reserva aún no está aceptada).';
  return r;
}

/* WhatsApp: cada adjunto se sube a Meta y sale como image o document; el texto va de pie en el primero. */
function adjEnviarWa_(numero, texto, items, convId, autor) {
  var espH = typeof envioEsperaRetener_ === 'function' ? envioEsperaRetener_('adjEnviarWa_', arguments) : null; if (espH) return espH;   // ventana para deshacer (envioespera.js)
  var W = waCfg_(); if (!W.token || !W.phoneId) return { ok: false, error: 'WhatsApp de ALMA sin configurar' };
  var wa = normTel_(numero); if (!wa) return { ok: false, error: 'sin número' };
  var abierta = false; try { abierta = waVentana_(wa); } catch (e) {}
  if (!abierta) return { ok: false, error: 'Pasaron más de 24 h desde su último mensaje: WhatsApp no deja mandar fotos ni archivos hasta que te escriba. Manda solo el texto.' };
  var sal = salidaHuesped_(String(texto || '').trim()); if (!sal.ok) return salidaHuespedBloqueo_(sal.motivo, String(convId || 'wa:' + wa), texto);   // sin razonamiento interno (salidahuesped.js)
  texto = acortarEnTexto_(sal.texto, 'whatsapp');   // los enlaces largos salen cortos (enlaces.js)
  var idWa = '';
  for (var i = 0; i < items.length; i++) {
    var x = items[i], blob = x.archivo.getBlob();
    var up = uf_('https://graph.facebook.com/v21.0/' + W.phoneId + '/media', { method: 'post', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + W.token }, payload: { messaging_product: 'whatsapp', type: x.mime, file: blob } });
    var mid = ''; try { mid = JSON.parse(up.getContentText()).id || ''; } catch (e) {}
    if (!mid) return { ok: false, error: 'Meta no aceptó «' + x.nombre + '» (HTTP ' + up.getResponseCode() + ')' };
    var tipoWa = x.tipo === 'foto' ? 'image' : x.tipo === 'audio' ? 'audio' : 'document';
    var pie = i === 0 && tipoWa !== 'audio' ? texto.slice(0, 1000) : '', cuerpo = { messaging_product: 'whatsapp', to: wa, type: tipoWa };
    if (i === 0 && tipoWa !== 'audio') texto = '';   // ya salió como pie
    cuerpo[tipoWa] = tipoWa === 'document' ? { id: mid, filename: x.nombre, caption: pie } : tipoWa === 'audio' ? { id: mid } : { id: mid, caption: pie };
    var r = uf_('https://graph.facebook.com/v21.0/' + W.phoneId + '/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + W.token }, payload: JSON.stringify(cuerpo) });
    var j = {}; try { j = JSON.parse(r.getContentText()) || {}; } catch (e) {}
    if (r.getResponseCode() >= 300) return { ok: false, error: (j.error && (j.error.error_user_msg || j.error.message)) || 'HTTP ' + r.getResponseCode() };
    idWa = s_(j.messages && j.messages[0] && j.messages[0].id) || idWa;
    adjPublicar_([x]);   // ya salió: el enlace que guarda la hoja y pinta el chat (a WhatsApp el archivo se subió directo)
    var ts = new Date().toISOString(), guardado = (tipoWa === 'image' ? '📷 Foto' : tipoWa === 'audio' ? '🎧 ' + x.nombre : '📄 ' + x.nombre) + (pie ? ' · ' + pie : '');
    try { hojaWA_().appendRow(celdaSegura_([ts, wa, '', 'out', guardado.slice(0, 4000), s_(j.messages && j.messages[0] && j.messages[0].id), String(convId || 'wa:' + wa), cuerpo.type, autor || 'Equipo', x.url])); } catch (e) {}
    try { inboxUpsert_(String(convId || 'wa:' + wa), { ultimo_texto: guardado.slice(0, 300), ultimo_de: 'host', ultimo_ts: ts, ultimo_host_ts: ts, ultimo_canal: 'whatsapp', wa: wa }); } catch (e) {}
  }
  /* El texto que no salió como pie (sin adjuntos, o el primero era un audio, que no lleva pie) sale solo, después. */
  if (texto) return waEnviar_(wa, texto, { yaVentana: true });
  return { ok: true, id: idWa };   // el id del último: con él se espera la confirmación de Meta (entrega.js)
}

/* ═══ ARCHIVOS AL CHAT DE ALMA (#544, 16-nov-2026) ══════════════════════════════════════════════════════════════
   Juan: «no está permitiendo unir archivos; se intentan agregar y no los agrega». El «+» del chat de Alma (js/sa-nav.js)
   solo aceptaba fotos. Ahora también «Archivo»: PDF, Word, Excel, CSV, texto o audio (las fotos siguen por almaFoto_).
   El archivo se guarda en una carpeta PRIVADA del Drive del Hub («Archivos del chat con Alma», ALMA_ARCH_CARPETA_ID; sin
   enlace público: es lo que el equipo le pasa a Alma, no lo que recibe un huésped) y Alma recibe lo que dice, con lo que
   el Hub ya sabe leer: PDF con el modelo de visión (correoAdjuntoVer_), Excel y CSV como tabla (correohilo.js), Word su
   texto, texto tal cual y el audio transcrito (transcribir_). Un .doc o .xls viejo se guarda pero no se lee. */
var ALMA_ARCH_MIME_ = { 'application/pdf': 'pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'word',
  'application/msword': 'viejo', 'application/vnd.ms-excel': 'viejo', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'excel',
  'text/csv': 'csv', 'text/plain': 'texto', 'audio/mpeg': 'audio', 'audio/mp4': 'audio', 'audio/aac': 'audio',
  'audio/ogg': 'audio', 'audio/wav': 'audio', 'audio/webm': 'audio', 'audio/amr': 'audio' };
var ALMA_ARCH_TEXTO_ = 2500;

function almaArchCarpeta_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('ALMA_ARCH_CARPETA_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { console.error('ALMA_ARCH_CARPETA_ID inválida: ' + e); } }
  var f = DriveApp.createFolder('Archivos del chat con Alma');
  p.setProperty('ALMA_ARCH_CARPETA_ID', f.getId());
  return f;
}
/* Una foto del chat de Alma (almaFoto_, no las capturas de pantalla): se guarda en la misma carpeta privada y vuelve su
   drive_id ('' si no se pudo; la foto igual se describe). Así Alma también puede mandarla (abajo, adjAlmaLeer_). */
function almaFotoGuardar_(ses, foto) {
  try {
    var m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(foto || '')); if (!m) return '';
    var nombre = 'foto-' + Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd-HHmmss') + (m[1] === 'image/png' ? '.png' : m[1] === 'image/webp' ? '.webp' : '.jpg');
    var f = almaArchCarpeta_().createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], nombre));
    try { f.setDescription('Foto del chat de Alma de ' + String((ses && ses.email) || '') + ' · ' + new Date().toISOString()); } catch (e) {}
    return f.getId();
  } catch (e) { console.error('almaFotoGuardar_: ' + e); return ''; }
}
/* Word (.docx) sin servicios extra: es un zip; el texto está en word/document.xml, un párrafo por <w:p>. */
function almaDocxTexto_(blob) {
  try {
    var xml = ''; Utilities.unzip(blob.copyBlob().setContentType('application/zip')).forEach(function (p) { if (p.getName() === 'word/document.xml') xml = p.getDataAsString(); });
    if (!xml) return { error: 'No pude abrir el Word.' };
    var t = xml.split(/<\/w:p>/).map(function (par) { return (par.match(/<w:t[^>]*>[\s\S]*?<\/w:t>/g) || []).map(correoXml_).join(''); })
      .filter(function (x) { return x.trim(); }).join('\n');
    return t ? { texto: t } : { error: 'El Word no tiene texto.' };
  } catch (e) { return { error: 'No pude abrir el Word.' }; }
}
/* b = { data (base64), mime, nombre }. Devuelve { ok, nombre, tipo, drive_id, texto } o { ok, …, nota } si no se pudo leer. */
function almaArchivo_(ses, b) {
  if (!ses || !ses.email) return { ok: false, error: 'session' };
  b = b || {};
  var mime = String(b.mime || '').split(';')[0].toLowerCase(); if (mime === 'audio/x-m4a') mime = 'audio/mp4';   // la nota de voz del iPhone
  var tipo = ALMA_ARCH_MIME_[mime];
  if (!tipo) return { ok: false, error: 'Ese tipo de archivo no lo puedo abrir. Mándame un PDF, Word, Excel, CSV, una foto o un audio.' };
  var data = String(b.data || '').replace(/^data:[^,]*,/, '');
  if (!data || data.length > 11500000) return { ok: false, error: 'El archivo está vacío o pasa de 8 MB.' };
  var nombre = String(b.nombre || '').replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim().slice(0, 100) || ('archivo-' + Date.now());
  var blob = Utilities.newBlob(Utilities.base64Decode(data), mime, nombre), f;
  try { f = almaArchCarpeta_().createFile(blob); } catch (e) { console.error('almaArchivo_ guardar: ' + e); return { ok: false, error: 'No pude guardar el archivo en el Drive del Hub. Intenta de nuevo.' }; }
  try { f.setDescription('Subido al chat de Alma por ' + String(ses.email) + ' · ' + new Date().toISOString()); } catch (e) {}
  var r = {};
  try {
    r = tipo === 'pdf' ? correoAdjuntoVer_(blob, 'pdf', mime, nombre) : tipo === 'excel' ? correoXlsxTabla_(blob) : tipo === 'csv' ? correoCsvTabla_(blob)
      : tipo === 'word' ? almaDocxTexto_(blob) : tipo === 'texto' ? { texto: blob.getDataAsString() }
      : tipo === 'audio' ? { texto: transcribir_(blob) || '', error: '' } : { error: 'Es un formato viejo (.doc o .xls): lo guardé, pero para leerlo mándalo como .docx, .xlsx o PDF.' };
  } catch (e) { console.error('almaArchivo_ leer: ' + e); r = { error: 'Lo guardé, pero no pude leerlo ahora.' }; }
  if (tipo === 'audio' && !r.texto) r.error = 'Lo guardé, pero no entendí el audio.';
  var out = { ok: true, nombre: nombre, tipo: tipo, drive_id: f.getId() };
  if (r.texto) out.texto = String(r.texto).trim().slice(0, ALMA_ARCH_TEXTO_) + (r.recortado || String(r.texto).trim().length > ALMA_ARCH_TEXTO_ ? ' (recortado)' : '');
  else out.nota = r.error || 'Lo guardé, pero no pude leerlo ahora.';
  return out;
}

/* ═══ ALMA MANDA UN ARCHIVO DEL CHAT A UN TERCERO (Juan, 26-nov-2026, «B») ══════════════════════════════════════════════
   Juan quería mandarle a un propietario una presentación en PDF y ni Alma ni el robot podían: solo el «+» de la bandeja.
   Ahora Juan suelta el archivo en el Chat con Alma (queda en la carpeta privada, almaArchivo_ o almaFoto_, y Alma recibe su
   drive_id) y dice «envíaselo a Gustavo». enviar_a_huesped y escribir_a_equipo aceptan adjuntos (drive_id con comas):
     · Qué archivo: solo de la carpeta privada del chat con Alma o de la carpeta de adjuntos, y solo lo que WhatsApp acepta
       (fotos, PDF, Word, Excel, audio). Lo decide una sola función, adjAlmaLeer_: cualquier otro id del Drive se niega.
     · Con archivo, primero el borrador SIEMPRE (archivo + pie): el pie lo escribe Alma y Juan no lo vio. Sale solo con su sí
       en un mensaje nuevo (envioconfirma.js), con los mismos archivos del borrador; otros archivos son otro borrador.
     · Fuera de las 24 h WhatsApp no deja mandar archivos: se dice antes del borrador (adjVentanaNota_), no después del sí.
     · Al salir, lo del chat con Alma se copia a la carpeta de adjuntos con enlace, como adjSubir_ (el original sigue
       privado), y sale por adjEnviarWa_ con el texto como pie. Si no sale, la copia se borra.
     · Por Hospitable solo salen fotos (adjEnviarHosp_); un PDF a una reserva de Airbnb o Booking va por WhatsApp.
   Prueba con dobles (sin Meta ni Drive): .github/alma-archivos.js.

   DEL DRIVE DEL HUB (Juan, 26-nov-2026, pc1795732181255: Alma le dijo «no puedo enviar archivos de Drive directamente a
   huéspedes por WhatsApp» y él contestó «Sí, menciónale a Claudio que no puedes»). Cuando lo pide el administrador
   principal, la misma puerta acepta también cualquier archivo que el Hub abre en su Drive (el que encuentra buscar_todo,
   los de la órbita, la Carpeta de archivos o la Biblioteca): de = «drive». Los demás siguen solo con lo del chat. Un Google
   Docs, Slides o Sheets sale como PDF (adjAlmaPdfNativo_). Lo demás no cambia: borrador primero, sale con su sí en un
   mensaje nuevo y lo que sale es una copia con enlace en la carpeta de adjuntos (el original no se toca ni se comparte). */
var ADJ_ALMA_FUERA_ = 'Solo mando archivos que Juan soltó en el Chat con Alma (o del «+» de la bandeja); ese no es uno de ellos.';
var ADJ_ALMA_NATIVOS_ = { 'application/vnd.google-apps.document': 1, 'application/vnd.google-apps.presentation': 1, 'application/vnd.google-apps.spreadsheet': 1 };
/* Pura: el nombre con el que sale un Google Docs/Slides/Sheets convertido: «Guía Likin» → «Guía Likin.pdf». */
function adjAlmaPdfNombre_(n) { n = String(n || 'archivo').replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim().slice(0, 90) || 'archivo'; return /\.pdf$/i.test(n) ? n : n + '.pdf'; }

/* Pura: «id1, id2» o [id | { id }] → los ids, sin vacíos ni repetidos. */
function adjAlmaIds_(v) {
  var l = Array.isArray(v) ? v : String(v == null ? '' : v).split(/[\s,;]+/), out = [];
  l.forEach(function (x) { x = String((x && x.id) || x || '').trim(); if (x && out.indexOf(x) < 0) out.push(x); });
  return out;
}
/* La única puerta: ¿qué archivos puede mandar Alma a un tercero? → { ok, items: [{ id, nombre, mime, tipo, archivo, de }] }
   (de: «alma» = carpeta privada del chat, «adj» = carpeta de adjuntos) o { ok: false, error }. adm: quien lo pide; la
   carpeta privada guarda lo de todos, así que alguien que no es el principal solo manda lo que él mismo subió (su correo
   va en la descripción del archivo: almaArchivo_, almaFotoGuardar_). */
function adjAlmaLeer_(v, adm) {
  var ids = adjAlmaIds_(v); if (!ids.length) return { ok: true, items: [] };
  if (ids.length > ADJ_MAX_) return { ok: false, error: 'Máximo ' + ADJ_MAX_ + ' archivos por mensaje.' };
  var alma = almaArchCarpeta_().getId(), adj = adjCarpeta_().getId(), items = [];
  for (var i = 0; i < ids.length; i++) {
    var id = ids[i]; if (!/^[\w-]{20,}$/.test(id)) return { ok: false, error: ADJ_ALMA_FUERA_ };
    var f; try { f = DriveApp.getFileById(id); } catch (e) { return { ok: false, error: 'Ya no encuentro ese archivo en el Drive del Hub. Pídele a Juan que lo suelte otra vez en el chat.' }; }
    var de = '', ps = f.getParents();
    while (ps.hasNext() && !de) { var pid = ps.next().getId(); de = pid === alma ? 'alma' : pid === adj ? 'adj' : ''; }
    if (f.isTrashed && f.isTrashed()) return { ok: false, error: ADJ_ALMA_FUERA_ };
    if (!de && adm && adm.principal) de = 'drive';   // el principal: también lo demás del Drive del Hub (arriba)
    if (!de) return { ok: false, error: ADJ_ALMA_FUERA_ };
    if (de === 'alma' && adm && !adm.principal && String(f.getDescription() || '').toLowerCase().indexOf(String(adm.email || '-').toLowerCase()) < 0) return { ok: false, error: 'Ese archivo lo subió otra persona al chat con Alma: solo mando lo que tú me pasaste.' };
    var mime = String(f.getMimeType() || '').toLowerCase(), nombre = f.getName(), pdf = false; if (mime === 'audio/x-m4a') mime = 'audio/mp4';
    if (de === 'drive' && ADJ_ALMA_NATIVOS_[mime]) { mime = 'application/pdf'; nombre = adjAlmaPdfNombre_(nombre); pdf = true; }   // Docs/Slides/Sheets: sale en PDF
    if (!ADJ_MIME_[mime]) return { ok: false, error: '«' + f.getName() + '» no se puede mandar por WhatsApp. ' + ADJ_TIPOS_TXT_ };
    items.push({ id: id, nombre: nombre, mime: mime, tipo: ADJ_MIME_[mime], archivo: f, de: de, pdf: pdf || undefined });
  }
  return { ok: true, items: items };
}
/* Al enviar: lo de la carpeta privada o del Drive del Hub se copia a la de adjuntos con enlace (como adjSubir_); un Google
   Docs/Slides/Sheets se copia ya en PDF. El original no se toca. → { ids, copias }. */
function adjAlmaPreparar_(items) {
  var dest = adjCarpeta_(), ids = [], copias = [];
  (items || []).forEach(function (x) {
    if (x.de === 'adj') { ids.push(x.id); return; }
    var c = x.pdf ? dest.createFile(x.archivo.getAs('application/pdf').setName(x.nombre)) : x.archivo.makeCopy(x.nombre, dest);
    try { c.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { console.error('adjAlmaPreparar_ compartir: ' + e); }
    try { c.setDescription('Copia de un archivo ' + (x.de === 'drive' ? 'del Drive del Hub' : 'del chat con Alma') + ' para mandarlo por WhatsApp · ' + new Date().toISOString()); } catch (e) {}
    ids.push(c.getId()); copias.push(c);
  });
  return { ids: ids, copias: copias };
}
/* No salió: las copias se borran (el original sigue en la carpeta privada). */
function adjAlmaDeshacer_(prep) { ((prep && prep.copias) || []).forEach(function (c) { try { c.setTrashed(true); } catch (e) {} }); }
/* Lo que Alma le muestra a Juan: «presentación.pdf», «foto.jpg». */
function adjAlmaNombres_(items) { return (items || []).map(function (x) { return '«' + (x.nombre || x) + '»'; }).join(', '); }
/* Para el borrador (caché): ids y nombres, sin el archivo. */
function adjAlmaGuardable_(items) { return (items || []).map(function (x) { return { id: x.id, nombre: x.nombre }; }); }
/* ¿Los mismos archivos? (otros archivos = otro borrador). */
function adjAlmaIguales_(a, b) { return adjAlmaIds_(a).join(',') === adjAlmaIds_(b).join(','); }
/* Fuera de las 24 h WhatsApp no deja mandar archivos: '' = se puede; si no, lo que Alma le dice a Juan. */
function adjVentanaNota_(tel, nombre) {
  var wa = normTel_(tel || ''); if (!wa) return '';   // sin número lo dice el envío
  var abierta = false; try { abierta = waVentana_(wa); } catch (e) {}
  return abierta ? '' : 'NO SE PUEDE MANDAR EL ARCHIVO: pasaron más de 24 h desde el último mensaje de ' + (nombre || 'esa persona') +
    ' por WhatsApp, y WhatsApp no deja mandar archivos hasta que escriba. Díselo así a Juan y ofrécele mandarle primero un mensaje sin el archivo para que responda; cuando conteste, mandas el archivo.';
}
/* La nota del borrador con archivo: lo que Alma le muestra a Juan antes de mandarlo. */
function adjAlmaNotaBorrador_(para, items, texto, herr) {
  return 'Todavía NO salió: con archivo, primero el borrador. Muéstrale a Juan tal cual: «Le mando a ' + (para || 'esa persona') + ' ' + adjAlmaNombres_(items) +
    (String(texto || '').trim() ? ' con este pie: ' + String(texto).trim() : ' sin texto') + '. ¿Lo envío?». Con su sí en un mensaje nuevo, ' + herr + ' con confirmado = true (salen esos mismos archivos).';
}
