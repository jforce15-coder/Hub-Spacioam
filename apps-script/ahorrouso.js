/* ═══ AHORRO · MEDIR EL USO DE CLAUDE (IA_USO) ═════════════════════════════════════════════════════════════════════
   El equipo de ahorro (Pareto 80/20, gasto.js) le pide a Claudio bajar el gasto de un lugar de Claude («Claude · ALMA ·
   Chat operativo») y medir la línea base con datos reales. Claudio trabaja en la nube y no podía leer IA_USO: el lector
   de la Biblioteca solo medía ElevenLabs (ahorromedir.js) y datos de Mi y Epi (pedido pc1796658215007, #1440).
   Ahora el Hub lo cuenta y Claudio lo lee con el lector de su pedido (el mismo de la Biblioteca, solo lectura, 24 h):
     {mejora:1, action:'biblioteca', id, lector, uso:{funcion:'Chat operativo', app:'ALMA', desde:'2026-11-23',
      hasta:'2026-12-07', filas:true, max:1500, detalle:''}}
   Solo lectura y solo en un pedido del administrador principal (biblioteca.js). Nunca devuelve montos (ni la columna
   usd) ni la columna ref: solo tokens, conteos y porcentajes. Los números quedan en la sesión privada de Claudio; al PR
   (repo público) van solo porcentajes. */
var AHU_MAX_FILAS_ = 1500;    // tope de filas sueltas que devuelve con filas:true

function ahorroUso_(u) {
  u = u || {};
  var funcion = String(u.funcion || 'Chat operativo'), app = String(u.app || 'ALMA'), det = String(u.detalle || '');
  var dia = function (s, def, fin) { var t = s ? new Date(String(s).length <= 10 ? s + (fin ? 'T23:59:59-06:00' : 'T00:00:00-06:00') : s).getTime() : def; return isNaN(t) ? def : t; };
  var hasta = dia(u.hasta, Date.now(), true), desde = dia(u.desde, hasta - 14 * 86400000);
  var out = { ok: true, funcion: funcion, app: app, desde: new Date(desde).toISOString(), hasta: new Date(hasta).toISOString(), llamadas: 0,
    tokens: { input: 0, output: 0, cache_read: 0, cache_write: 0 }, pct_entrada: { sin_cache: 0, lectura: 0, escritura: 0 },
    por_llamada: { input: 0, output: 0, cache_read: 0, cache_write: 0 }, huecos: { menos_5: 0, de_5_a_60: 0, mas_60: 0 }, por_detalle: {}, modelos: {} };
  var sh = ssAlma_().getSheetByName('IA_USO');
  if (!sh || sh.getLastRow() < 2) return out;
  var n = sh.getLastRow(), ini = Math.max(2, n - 60000), lista = [];
  sh.getRange(ini, 1, n - ini + 1, USO_CAB_.length).getValues().forEach(function (v) {
    var t = v[0] instanceof Date ? v[0].getTime() : Date.parse(v[0]); if (!(t >= desde && t <= hasta)) return;
    if (String(v[1] || 'ALMA') !== app || String(v[2] || '') !== funcion) return;
    var d = String(v[3] || ''); if (det && d.indexOf(det) !== 0) return;
    lista.push({ t: t, detalle: d, modelo: String(v[5] || ''), input: +v[6] || 0, output: +v[7] || 0, cache_read: +v[8] || 0, cache_write: +v[9] || 0, ms: +v[11] || 0, ok: String(v[12] || '') !== 'no' });
  });
  lista.sort(function (a, b) { return a.t - b.t; });
  var T = out.tokens, ult = {};
  lista.forEach(function (x) {
    out.llamadas++; T.input += x.input; T.output += x.output; T.cache_read += x.cache_read; T.cache_write += x.cache_write;
    out.modelos[x.modelo] = (out.modelos[x.modelo] || 0) + 1;
    var D = out.por_detalle[x.detalle] = out.por_detalle[x.detalle] || { llamadas: 0, cache_read: 0, cache_write: 0 };
    D.llamadas++; D.cache_read += x.cache_read; D.cache_write += x.cache_write;
    var k = x.detalle;   // los huecos, entre llamadas seguidas del mismo detalle (las que no traen detalle van todas juntas)
    if (ult[k] != null) { var min = (x.t - ult[k]) / 60000; out.huecos[min < 5 ? 'menos_5' : min <= 60 ? 'de_5_a_60' : 'mas_60']++; }
    ult[k] = x.t;
  });
  var ent = T.input + T.cache_read + T.cache_write, p = function (a) { return ent ? Math.round(a * 1000 / ent) / 10 : 0; };
  out.pct_entrada = { sin_cache: p(T.input), lectura: p(T.cache_read), escritura: p(T.cache_write) };
  if (out.llamadas) Object.keys(T).forEach(function (k) { out.por_llamada[k] = Math.round(T[k] / out.llamadas); });
  if (u.filas) {
    var max = Math.max(1, Math.min(AHU_MAX_FILAS_, Number(u.max) || AHU_MAX_FILAS_));
    out.filas = lista.slice(-max).map(function (x) { return { ts: new Date(x.t).toISOString(), detalle: x.detalle, modelo: x.modelo, input: x.input, output: x.output, cache_read: x.cache_read, cache_write: x.cache_write, ms: x.ms, ok: x.ok }; });
  }
  return out;
}
