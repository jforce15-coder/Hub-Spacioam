/* ═══ La reunión de la Sala de Alma, guardada en el Hub (15-dic-2026) ═══
   Decisión 060 (docs/decisiones/060-sala-enlace-reunion-isla.md). La Sala (sala/index.html) es pública: la abren invitados
   sin sesión. Solo el ESCENARIO con sesión del administrador principal abre la reunión aquí; lo demás de la reunión
   (notas, diapositivas, quién entra y sale, la grabación) lo manda con la LLAVE de esa reunión, que solo sirve para ella.
     reunionAbrir   { sala, id? }                       → { id, llave }   solo el principal (sesión); la llave cambia cada vez
     reunionGuardar { id, llave, eventos[], participantes[], grabacion{}, fin } → lotes de ~20 s (máx. 150 eventos)
     reunionGrabar  { id, llave, parte, desde, total, fin, mime, data } → la grabación por trozos al Drive privado de alma@
   Robot (dsBotApi_): reunion_lista { dias?, limite? } y reunion_ver { id } → notas, participantes, diapositivas y enlaces.
   Lo guardado vive en hojas privadas (ALMA_REUNIONES, ALMA_REUNION_EVENTOS) y en la carpeta privada REUNION_CARPETA; el
   repo es público: aquí nunca van nombres ni textos de una reunión. */
var REU_HOJA_ = 'ALMA_REUNIONES';
var REU_CAB_ = ['id', 'sala', 'creada', 'actualizada', 'email', 'llave', 'estado', 'participantes', 'grabacion', 'eventos'];
var REU_EV_HOJA_ = 'ALMA_REUNION_EVENTOS';
var REU_EV_CAB_ = ['reunion', 'k', 'ts', 'tipo', 'quien', 'color', 'texto', 'n', 'total'];
var REU_TIPOS_ = ['nota', 'alma', 'pregunta', 'diapo', 'entra', 'sale', 'grabacion'];
var REU_TOPES_ = { lote: 150, eventos: 20000, texto: 2000, quien: 40, personas: 30, partes: 60, parte: 1536 * 1048576, trozo: 8 * 1048576, horas: 12, escribir_h: 72 };
var REU_ALINEA_ = 262144;   // Drive pide trozos múltiplos de 256 KiB (menos el último)

function reuHoja_() { return hojaCrear_(REU_HOJA_, REU_CAB_); }
function reuEvHoja_() { return hojaCrear_(REU_EV_HOJA_, REU_EV_CAB_); }
function reuHash_(t) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function reuSala_(s) { s = String(s || '').toLowerCase(); return /^[a-z0-9]{2,12}(-[a-z0-9]{2,12}){0,3}$/.test(s) && s.length <= 40 ? s : ''; }
function reuId_(s) { s = String(s || ''); return /^reu-[a-z0-9]{6,30}$/.test(s) ? s : ''; }
function reuJSON_(t, d) { try { var o = JSON.parse(String(t || '')); return o == null ? d : o; } catch (e) { return d; } }

/* Las filas de reuniones (la hoja es chica: una fila por reunión) */
function reuFilas_() {
  var sh = reuHoja_(), n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, REU_CAB_.length).getValues().map(function (r, i) {
    var o = { fila: i + 2 }; REU_CAB_.forEach(function (k, j) { o[k] = r[j]; });
    o.creada = String(o.creada instanceof Date ? o.creada.toISOString() : o.creada || '');
    o.actualizada = String(o.actualizada instanceof Date ? o.actualizada.toISOString() : o.actualizada || '');
    o.participantes = reuJSON_(o.participantes, []); o.grabacion = reuJSON_(o.grabacion, {}); o.eventos = Number(o.eventos) || 0;
    return o;
  });
}
function reuBuscar_(id) { id = reuId_(id); if (!id) return null; return reuFilas_().filter(function (r) { return String(r.id) === id; })[0] || null; }
function reuEscribir_(r) {
  reuHoja_().getRange(r.fila, 1, 1, REU_CAB_.length).setValues(celdaSegura_([[r.id, r.sala, r.creada, r.actualizada, r.email, r.llave, r.estado,
    JSON.stringify(r.participantes || []).slice(0, 4000), JSON.stringify(r.grabacion || {}).slice(0, 20000), r.eventos || 0]], true));
}
/* Quién puede escribir en una reunión: el principal con su sesión, o quien trae la llave de ESA reunión. Son las únicas
   acciones que hubApi_ deja seguir sin sesión (hubPuertaConLlave_, puertaadmin.js): aquí se comprueba que la llave sea la suya. */
function reuAcceso_(ses, b) {
  var r = reuBuscar_(b && b.id); if (!r) return { error: 'No encuentro esa reunión.' };
  var llave = String(b.llave || '');
  var conLlave = llave.length >= 32 && llave.length <= 80 && r.llave && reuHash_(llave) === String(r.llave);
  if (!conLlave && !paraClaudePrincipalSes_(ses)) return { error: 'Esta reunión no es tuya.' };
  if (Date.now() - new Date(r.creada).getTime() > REU_TOPES_.escribir_h * 3600000) return { error: 'La reunión ya se cerró.' };
  return { r: r };
}

function reunionAbrirApi_(ses, b) {
  var adm = paraClaudePrincipalSes_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal guarda la reunión en el Hub.' };
  var sala = reuSala_(b && b.sala); if (!sala) return { ok: false, error: 'Sala no válida.' };
  var soltar = candadoTomar_(10000, { lanzar: true });
  try {
    var ahora = new Date().toISOString(), filas = reuFilas_(), pedido = reuId_(b.id);
    var abierta = function (r) { return String(r.sala) === sala && String(r.estado) !== 'terminada' && Date.now() - new Date(r.creada).getTime() < REU_TOPES_.horas * 3600000; };
    /* la misma reunión si el escenario recarga (trae su id) o si vuelve a abrir la misma sala en menos de 12 h */
    var r = filas.filter(function (x) { return String(x.id) === pedido && abierta(x); })[0] || filas.filter(abierta).sort(function (a, c) { return a.creada < c.creada ? 1 : -1; })[0] || null;
    var llave = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
    if (r) { r.llave = reuHash_(llave); r.actualizada = ahora; reuEscribir_(r); }
    else {
      var id = 'reu-' + Utilities.formatDate(new Date(), 'Etc/UTC', 'yyMMdd') + Utilities.getUuid().replace(/-/g, '').slice(0, 10).toLowerCase();
      var sh = reuHoja_(); sh.appendRow(celdaSegura_([id, sala, ahora, ahora, String(adm.email || ''), reuHash_(llave), 'abierta', '[]', '{}', 0]));
      r = { id: id };
    }
    return { ok: true, id: String(r.id), llave: llave };
  } finally { soltar(); }
}

function reuTexto_(t, max) { return String(t == null ? '' : t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, max); }
function reuEvento_(e) {
  if (!e || typeof e !== 'object') return null;
  var tipo = String(e.tipo || ''), k = String(e.k || ''); if (REU_TIPOS_.indexOf(tipo) < 0 || !/^[\w-]{1,40}$/.test(k)) return null;
  var ts = new Date(String(e.ts || '')); if (isNaN(ts.getTime()) || Math.abs(Date.now() - ts.getTime()) > 7 * 86400000) ts = new Date();
  var num = function (x) { var v = Number(x); return isFinite(v) && v >= 0 && v <= 1e7 ? Math.round(v) : ''; };
  var texto = reuTexto_(e.texto, REU_TOPES_.texto); if (/^[=+\-@]/.test(texto)) texto = "'" + texto;   // que la hoja nunca lo lea como fórmula
  var quien = reuTexto_(e.quien, REU_TOPES_.quien); if (/^[=+\-@]/.test(quien)) quien = "'" + quien;
  return [k, ts.toISOString(), tipo, quien, /^#[0-9a-fA-F]{6}$/.test(String(e.color || '')) ? String(e.color) : '', texto, num(e.n), num(e.total)];
}
function reunionGuardarApi_(ses, b) {
  b = b || {};
  var a = reuAcceso_(ses, b); if (a.error) return { ok: false, error: a.error };
  var lista = Array.isArray(b.eventos) ? b.eventos : [];
  if (lista.length > REU_TOPES_.lote) return { ok: false, error: 'Demasiados eventos en un lote.' };
  var soltar = candadoTomar_(10000, { lanzar: true });
  try {
    var r = reuBuscar_(b.id);
    /* sin repetir: si la respuesta anterior se perdió, el cliente vuelve a mandar el lote (las claves de las últimas 6 h) */
    var cache = CacheService.getScriptCache(), ck = 'reu_k_' + r.id, vistos = reuJSON_(cache.get(ck), []), set = {};
    vistos.forEach(function (k) { set[k] = 1; });
    var filas = [];
    lista.forEach(function (e) { var f = reuEvento_(e); if (f && !set[f[0]]) { set[f[0]] = 1; vistos.push(f[0]); filas.push([r.id].concat(f)); } });
    if (r.eventos + filas.length > REU_TOPES_.eventos) return { ok: false, error: 'La reunión llegó a su tope de notas.' };
    if (filas.length) {
      var sh = reuEvHoja_(); sh.getRange(sh.getLastRow() + 1, 1, filas.length, REU_EV_CAB_.length).setValues(celdaSegura_(filas));
      try { cache.put(ck, JSON.stringify(vistos.slice(-1500)), 21600); } catch (e) {}
    }
    /* quién estuvo: solo nombres (se suman, nunca se borran) */
    var ps = r.participantes.slice();
    (Array.isArray(b.participantes) ? b.participantes : []).slice(0, REU_TOPES_.personas).forEach(function (n) {
      n = reuTexto_(n, REU_TOPES_.quien).trim(); if (n && ps.indexOf(n) < 0 && ps.length < REU_TOPES_.personas) ps.push(n);
    });
    var g = b.grabacion && typeof b.grabacion === 'object' ? b.grabacion : {}, gr = r.grabacion || {};
    if (['', 'grabando', 'subiendo', 'subida', 'en el aparato'].indexOf(String(g.estado || '')) >= 0 && g.estado) gr.estado = String(g.estado);
    ['partes', 'subidas', 'bytes'].forEach(function (k) { var v = Number(g[k]); if (isFinite(v) && v >= 0 && v < 1e12) gr[k] = Math.round(v); });
    r.participantes = ps; r.grabacion = gr; r.eventos += filas.length; r.actualizada = new Date().toISOString();
    if (b.fin) r.estado = 'terminada';
    reuEscribir_(r);
    return { ok: true, guardados: filas.length };
  } finally { soltar(); }
}

/* La carpeta privada de las grabaciones (en el Drive de alma@; nunca se comparte desde aquí) */
function reuCarpeta_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('REUNION_CARPETA');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('ALMA · Reuniones de la Sala (privado)'); p.setProperty('REUNION_CARPETA', f.getId()); return f;
}
function reuSubidaAbrir_(r, parte, mime) {
  var ext = mime === 'video/mp4' ? '.mp4' : '.webm', fecha = Utilities.formatDate(new Date(r.creada), 'America/Guatemala', 'yyyy-MM-dd HH.mm');
  var nombre = 'Sala de Alma · ' + fecha + ' · ' + r.id + ' · parte ' + (parte + 1) + ext;
  try {
    var rr = uf_('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', {
      method: 'post', contentType: 'application/json; charset=UTF-8', muteHttpExceptions: true,
      payload: JSON.stringify({ name: nombre, parents: [reuCarpeta_().getId()], mimeType: mime, description: 'Grabación de la Sala de Alma · ' + r.id }),
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': mime } });
    if (rr.getResponseCode() !== 200) { console.error('reuSubidaAbrir_ ' + rr.getResponseCode() + ' ' + String(rr.getContentText()).slice(0, 200)); return ''; }
    var h = rr.getHeaders() || {}; return String(h.Location || h.location || '');
  } catch (e) { console.error('reuSubidaAbrir_: ' + e); return ''; }
}
function reunionGrabarApi_(ses, b) {
  b = b || {};
  var a = reuAcceso_(ses, b); if (a.error) return { ok: false, error: a.error };
  var r = a.r, parte = Number(b.parte), desde = Number(b.desde), fin = !!b.fin, mime = String(b.mime || '');
  if (!(parte >= 0 && parte < REU_TOPES_.partes && parte % 1 === 0) || !(desde >= 0 && desde % REU_ALINEA_ === 0 && desde < REU_TOPES_.parte)) return { ok: false, error: 'Trozo no válido.' };
  if (['video/mp4', 'video/webm'].indexOf(mime) < 0) return { ok: false, error: 'Formato no válido.' };
  var datos; try { datos = Utilities.base64Decode(String(b.data || '')); } catch (e) { return { ok: false, error: 'El trozo llegó dañado.' }; }
  var len = datos.length;
  if (!len || len > REU_TOPES_.trozo || (!fin && len % REU_ALINEA_ !== 0)) return { ok: false, error: 'Trozo no válido.' };
  var total = fin ? desde + len : 0;
  if (fin && Number(b.total) !== total) return { ok: false, error: 'El tamaño no cuadra.' };
  if (desde + len > REU_TOPES_.parte) return { ok: false, error: 'La parte es demasiado grande.' };
  var cache = CacheService.getScriptCache(), ck = 'reu_up_' + r.id + '_' + parte, sub = reuJSON_(cache.get(ck), null);
  if (!sub) {
    if (desde !== 0) return { ok: false, error: 'Se perdió la subida; empieza esa parte de nuevo.', reiniciar: true };
    var url = reuSubidaAbrir_(r, parte, mime); if (!url) return { ok: false, error: 'Drive no abrió la subida. Intenta de nuevo.' };
    sub = { url: url, off: 0 };
  }
  if (sub.off !== desde) return { ok: false, error: 'Ese trozo no sigue.', recibido: sub.off };
  var resp;
  try {
    resp = uf_(sub.url, { method: 'put', contentType: mime, payload: datos, muteHttpExceptions: true, followRedirects: false,
      headers: { 'Content-Range': 'bytes ' + desde + '-' + (desde + len - 1) + '/' + (fin ? total : '*') } });
  } catch (e) { console.error('reunionGrabar_ trozo: ' + e); return { ok: false, error: 'No pude mandar el trozo a Drive.' }; }
  var cod = resp.getResponseCode();
  if (cod === 308) {
    var h = resp.getHeaders() || {}, rg = String(h.Range || h.range || ''), m = /bytes=0-(\d+)/.exec(rg), recibido = m ? Number(m[1]) + 1 : 0;
    sub.off = recibido; cache.put(ck, JSON.stringify(sub), 21600);
    if (recibido !== desde + len) return { ok: false, error: 'Drive guardó menos.', recibido: recibido };
    return { ok: true, listo: false, recibido: recibido };
  }
  if (cod === 404 || cod === 410) { cache.remove(ck); return { ok: false, error: 'La subida venció; esa parte empieza de nuevo.', reiniciar: true }; }
  if (cod !== 200 && cod !== 201) { console.error('reunionGrabar_ Drive ' + cod + ' ' + String(resp.getContentText()).slice(0, 200)); return { ok: false, error: 'Drive no aceptó el trozo (' + cod + ').' }; }
  var archivo = ''; try { archivo = JSON.parse(resp.getContentText() || '{}').id || ''; } catch (e) { archivo = ''; }
  cache.remove(ck);
  var enlace = archivo ? 'https://drive.google.com/file/d/' + archivo + '/view' : '';
  var soltar = candadoTomar_(10000, { lanzar: true });
  try {
    var r2 = reuBuscar_(r.id), g = r2.grabacion || {}, arch = Array.isArray(g.archivos) ? g.archivos.filter(function (x) { return x.parte !== parte; }) : [];
    arch.push({ parte: parte, id: archivo, url: enlace, bytes: total, mime: mime });
    arch.sort(function (x, y) { return x.parte - y.parte; });
    g.archivos = arch.slice(0, REU_TOPES_.partes); r2.grabacion = g; r2.actualizada = new Date().toISOString(); reuEscribir_(r2);
  } finally { soltar(); }
  return { ok: true, listo: true, url: enlace };
}

/* ── Robot: leer las reuniones (privado: solo con la llave del robot) ── */
function reuEventos_(id) {
  var sh = reuEvHoja_(), n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, REU_EV_CAB_.length).getValues().filter(function (f) { return String(f[0]) === id; }).map(function (f) {
    return { k: String(f[1]), ts: f[2] instanceof Date ? f[2].toISOString() : String(f[2]), tipo: String(f[3]), quien: String(f[4]).replace(/^'/, ''), color: String(f[5]), texto: String(f[6]).replace(/^'/, ''), n: f[7] === '' ? null : Number(f[7]), total: f[8] === '' ? null : Number(f[8]) };
  }).sort(function (a, b) { return a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0; });
}
function reuResumen_(r) {
  var g = r.grabacion || {};
  return { id: String(r.id), sala: String(r.sala), creada: r.creada, actualizada: r.actualizada, estado: String(r.estado), participantes: r.participantes, eventos: r.eventos,
    grabacion: { estado: g.estado || '', partes: g.partes || 0, subidas: g.subidas || 0, bytes: g.bytes || 0, archivos: (g.archivos || []).map(function (x) { return { parte: x.parte, url: x.url, bytes: x.bytes }; }) } };
}
function reunionRobot_(body) {
  if (body.action === 'reunion_lista') {
    var dias = Math.min(365, Math.max(1, Number(body.dias) || 30)), limite = Math.min(100, Math.max(1, Number(body.limite) || 20)), desde = Date.now() - dias * 86400000;
    var l = reuFilas_().filter(function (r) { return new Date(r.creada).getTime() >= desde; }).sort(function (a, b) { return a.creada < b.creada ? 1 : -1; }).slice(0, limite);
    return { ok: true, reuniones: l.map(reuResumen_) };
  }
  var r = reuBuscar_(body.id); if (!r) return { ok: false, error: 'No encuentro esa reunión.' };
  var ev = reuEventos_(String(r.id)), hora = function (ts) { try { return Utilities.formatDate(new Date(ts), 'America/Guatemala', 'h:mm a'); } catch (e) { return ''; } };
  var o = reuResumen_(r);
  o.notas = ev.filter(function (e) { return ['nota', 'alma', 'pregunta'].indexOf(e.tipo) >= 0; }).map(function (e) { return { ts: e.ts, hora: hora(e.ts), tipo: e.tipo, quien: e.quien, texto: e.texto }; });
  o.diapositivas = ev.filter(function (e) { return e.tipo === 'diapo'; }).map(function (e) { return { ts: e.ts, hora: hora(e.ts), n: e.n, total: e.total }; });
  o.personas = ev.filter(function (e) { return e.tipo === 'entra' || e.tipo === 'sale'; }).map(function (e) { return { ts: e.ts, hora: hora(e.ts), que: e.tipo, quien: e.quien, color: e.color }; });
  o.grabacion.momentos = ev.filter(function (e) { return e.tipo === 'grabacion'; }).map(function (e) { return { ts: e.ts, hora: hora(e.ts), que: e.texto, segundos: e.n }; });
  /* la diapositiva que se veía en cada nota (lo que pidió Juan: «la diapositiva mostrada en cada momento») */
  var d = null; ev.forEach(function (e) { if (e.tipo === 'diapo') d = e.n; else if (['nota', 'alma', 'pregunta'].indexOf(e.tipo) >= 0) e._d = d; });
  var i = 0; ev.forEach(function (e) { if (['nota', 'alma', 'pregunta'].indexOf(e.tipo) >= 0) { o.notas[i].diapositiva = e._d; i++; } });
  return Object.assign({ ok: true }, { reunion: o });
}
