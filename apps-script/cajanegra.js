/* Caja negra de las páginas (Juan, 5-dic-2026: «crashes» del Hub, la conversación se cierra y vuelve al inicio).
   ---------------------------------------------------------------------------
   Cada página anota en el teléfono por qué se cargó (js/sa-sesion.js · SACaja) y lo manda aquí en lotes chicos:
     hub · cajaNegra { eventos: [{ t, a, c, d, v }] }   (con sesión)
   t = hora del teléfono, a = app y ruta SIN ids (hub/, hub/alma/inicio.html), c = causa, d = detalle chico, v = versión.
   Causas: navegacion, atras, arranque, bfcache (lo normal); recarga (la pidió el código: d.quien dice quién),
   recarga_sin_dueno, proceso_muerto (d.primer_plano: estaba a la vista), app_reabierta (iOS la cerró).
   Se guarda en la hoja CAJA_NEGRA (privada, en la hoja de ALMA): nada de huéspedes, textos ni ids; quien = el rol.
   El robot lo lee con recargas_listar { horas?: 48, causa?, raras?: true } → el resumen por causa y los últimos.
   --------------------------------------------------------------------------- */
var CAJA_HOJA_ = 'CAJA_NEGRA';
var CAJA_CAB_ = ['recibido', 'hora', 'quien', 'app', 'causa', 'detalle', 'version'];
var CAJA_MAX_FILAS_ = 6000;
var CAJA_NORMAL_ = { navegacion: 1, atras: 1, arranque: 1, bfcache: 1 };
var CAJA_CAUSAS_ = ['navegacion', 'atras', 'arranque', 'bfcache', 'recarga', 'recarga_sin_dueno', 'proceso_muerto', 'app_reabierta'];

/* Un texto corto y sin datos: sin correos, teléfonos ni tramos que parezcan ids. */
function cajaLimpio_(v, max) {
  return String(v == null ? '' : v).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '@').replace(/\+?\d[\d\s-]{6,}\d/g, '#')
    .replace(/[?#].*$/, '').slice(0, max || 80);
}
/* El detalle: solo claves y valores cortos conocidos (lo demás se tira). */
function cajaDetalle_(d) {
  d = d && typeof d === 'object' ? d : {};
  var o = {};
  ['nav', 'quien', 'desde', 'lugar_antes', 'vis_antes'].forEach(function (k) { if (d[k] != null && d[k] !== '') o[k] = cajaLimpio_(d[k], 70); });
  ['hace_s', 'vivio_s'].forEach(function (k) { if (d[k] != null && !isNaN(d[k])) o[k] = Math.max(0, Math.round(Number(d[k]))); });
  if (d.primer_plano != null) o.primer_plano = !!d.primer_plano;
  var m = d.medidas_antes; if (m && typeof m === 'object') o.medidas_antes = { dom: Number(m.dom) || 0, iv: Number(m.iv) || 0, mb: Number(m.mb) || 0 };
  if (Array.isArray(d.errores_antes)) o.errores_antes = d.errores_antes.slice(0, 3).map(function (x) { return cajaLimpio_(x, 160); });
  return o;
}
function cajaHoja_() { return hojaCrear_(CAJA_HOJA_, CAJA_CAB_); }

/* hub · cajaNegra: guarda el lote (máximo 30 por vez). */
function cajaNegraApi_(ses, body) {
  if (!ses || !ses.email) return { ok: false, error: 'session' };
  var ev = Array.isArray(body.eventos) ? body.eventos.slice(0, 30) : [];
  if (!ev.length) return { ok: true, n: 0 };
  var quien = 'usuario', ahora = new Date();
  try { quien = paraClaudePrincipalSes_(ses) ? 'principal' : adminPorEmail_(ses.email) ? 'admin' : 'usuario'; } catch (e) {}
  var filas = ev.filter(function (e) { return e && CAJA_CAUSAS_.indexOf(String(e.c)) >= 0; }).map(function (e) {
    var t = Number(e.t); var hora = t > 1.6e12 && t < Date.now() + 864e5 ? new Date(t) : ahora;
    return [ahora, hora, quien, cajaLimpio_(e.a, 80), String(e.c), JSON.stringify(cajaDetalle_(e.d)), cajaLimpio_(e.v, 40)];
  });
  if (!filas.length) return { ok: true, n: 0 };
  var sh = cajaHoja_();
  sh.getRange(sh.getLastRow() + 1, 1, filas.length, CAJA_CAB_.length).setValues(celdaSegura_(filas));
  var sobra = sh.getLastRow() - 1 - CAJA_MAX_FILAS_;
  if (sobra > 500) sh.deleteRows(2, sobra);
  return { ok: true, n: filas.length };
}

/* Robot dsBot · recargas_listar { horas?: 48, causa?, raras?: true, max?: 200 }: el resumen por causa y app, y los eventos. */
function cajaNegraListar_(body) {
  body = body || {};
  var sh = ssAlma_().getSheetByName(CAJA_HOJA_);
  if (!sh || sh.getLastRow() < 2) return { ok: true, n: 0, resumen: {}, eventos: [], nota: 'La caja negra todavía no recibió nada.' };
  var horas = Math.min(24 * 30, Math.max(1, Number(body.horas) || 48)), desde = Date.now() - horas * 3600000;
  var max = Math.min(1000, Math.max(1, Number(body.max) || 200));
  var n = sh.getLastRow() - 1, leer = Math.min(n, 4000);
  var v = sh.getRange(sh.getLastRow() - leer + 1, 1, leer, CAJA_CAB_.length).getValues();
  var ev = v.map(function (r) {
    var d = {}; try { d = JSON.parse(r[5] || '{}'); } catch (e) {}
    return { hora: r[1] instanceof Date ? Utilities.formatDate(r[1], 'America/Guatemala', 'yyyy-MM-dd HH:mm:ss') : String(r[1]), t: r[1] instanceof Date ? r[1].getTime() : 0,
      quien: r[2], app: r[3], causa: r[4], detalle: d, version: r[6] };
  }).filter(function (e) { return e.t >= desde; });
  if (body.causa) ev = ev.filter(function (e) { return e.causa === String(body.causa); });
  if (body.raras) ev = ev.filter(function (e) { return !CAJA_NORMAL_[e.causa]; });
  var resumen = {};
  ev.forEach(function (e) {
    var k = e.causa + (e.causa === 'recarga' && e.detalle.quien ? ' · ' + String(e.detalle.quien).split(':')[0] : '') + (e.detalle.primer_plano ? ' · a la vista' : '');
    resumen[k] = (resumen[k] || 0) + 1;
  });
  return { ok: true, horas: horas, n: ev.length, resumen: resumen, eventos: ev.slice(-max).map(function (e) { delete e.t; return e; }) };
}
