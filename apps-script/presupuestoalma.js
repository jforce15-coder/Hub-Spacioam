/* ═══ PRESUPUESTO DE ALMA PARA RESOLVER (Juan, 12-dic-2026) ════════════════════════════════════════════════════════════
   «Alma tiene un límite de dinero para resolver (descuento, reembolso parcial, cortesía) sin preguntar.» Cuando Alma toma la
   gestión de una promesa vencida (promesadueno.js) y el error fue nuestro (algo que se ofrecía y no estuvo, una respuesta que
   nunca llegó), puede ofrecer una cortesía hasta este límite.
   · Dos límites en US$, en Propiedades del script: PRES_RESERVA_USD (por conversación o reserva) y PRES_MES_USD (por mes, en
     hora de Guatemala). Los dos en 0 hasta que Juan diga el monto: con 0 Alma no ofrece dinero (ni el modelo lo ve).
   · Cada uso queda anotado en ALMA_PRESUPUESTO (cuándo, conversación, propiedad, monto, tipo, motivo, estado) y le llega a
     Juan una tarjeta «Para leer» con su notificación.
   · Alma nunca mueve dinero: el uso queda «ofrecido» y el equipo lo aplica en la plataforma. Si el mensaje no sale, el uso
     se anula (presAnular_) y no cuenta.
   Robot: { action: 'presupuesto_ver' } → límites, usado del mes y los últimos usos (sin textos del huésped).
   Robot: { action: 'presupuesto_poner', reserva, mes } → pone los dos límites (Juan, 13-dic-2026: «Sí, dale el presupuesto de 30 y
     150»). Solo números de 0 a PRES_TOPE_ (por reserva) y PRES_TOPE_MES_ (por mes), y el de reserva nunca mayor que el del mes:
     un dedo de más no le da a Alma 3000 US$.
   Prueba: .github/promesas-dueno.js. Decisión 050 (docs/decisiones/050-promesas-con-dueno.md) */

var PRES_CAB_ = ['id', 'ts', 'mes', 'conv_id', 'propiedad', 'monto_usd', 'tipo', 'motivo', 'estado', 'quien'];
var PRES_TIPOS_ = { descuento: 'descuento', reembolso_parcial: 'reembolso parcial', cortesia: 'cortesía' };
var PRES_CUENTA_ = { ofrecido: 1, aplicado: 1 };   // lo anulado no cuenta

function presLimites_() {
  var P = PropertiesService.getScriptProperties(), n = function (k) { var v = Number(P.getProperty(k)); return isNaN(v) || v < 0 ? 0 : v; };
  return { reserva: n('PRES_RESERVA_USD'), mes: n('PRES_MES_USD') };
}
function hojaPres_() {
  var sh = hojaCrear_('ALMA_PRESUPUESTO', PRES_CAB_);
  if (sh.getLastColumn() < PRES_CAB_.length) sh.getRange(1, 1, 1, PRES_CAB_.length).setValues([PRES_CAB_]);
  return sh;
}
function presFilas_() {
  var sh = hojaPres_(), n = sh.getLastRow(); if (n < 2) return { sh: sh, filas: [] };
  /* 13-dic-2026: la hoja convierte el texto «2026-12» en una fecha; leído como «2026-12-01T06:00:00.000Z» no era igual a
     presMes_() y el tope del mes nunca contaba (3 cortesías ofrecidas y «usado del mes: 0»). El mes sale siempre de ts. */
  return { sh: sh, filas: sh.getRange(2, 1, n - 1, PRES_CAB_.length).getValues().map(function (v, i) { var o = { fila: i + 2 }; PRES_CAB_.forEach(function (k, j) { o[k] = v[j] instanceof Date ? v[j].toISOString() : String(v[j] == null ? '' : v[j]); }); var t = Date.parse(o.ts); if (!isNaN(t)) o.mes = presMes_(t); return o; }) };
}
function presMes_(ms) { return Utilities.formatDate(new Date(ms || Date.now()), CFG.TZ, 'yyyy-MM'); }
/* → { limite_reserva, limite_mes, usado_reserva, usado_mes, disponible } (disponible = lo que queda en el menor de los dos). */
function presDisponible_(convId, ahora, filas) {
  var L = presLimites_(), mes = presMes_(ahora), l = (filas || presFilas_().filas).filter(function (f) { return PRES_CUENTA_[f.estado]; });
  var suma = function (xs) { return Math.round(xs.reduce(function (a, f) { return a + (Number(f.monto_usd) || 0); }, 0) * 100) / 100; };
  var ur = suma(l.filter(function (f) { return f.conv_id === String(convId || ''); })), um = suma(l.filter(function (f) { return f.mes === mes; }));
  return { limite_reserva: L.reserva, limite_mes: L.mes, usado_reserva: ur, usado_mes: um, disponible: Math.max(0, Math.min(L.reserva - ur, L.mes - um)) };
}
/* Anota un uso si cabe. o: { propiedad, ahora, aprobada (Juan lo aprobó en la tarjeta: cuenta igual, pero no pide permiso) }.
   → { ok, id } o { ok: false, error }. Nunca mueve dinero. */
function presUsar_(convId, monto, tipo, motivo, o) {
  o = o || {}; monto = Math.round((Number(monto) || 0) * 100) / 100;
  if (!(monto > 0)) return { ok: false, error: 'monto inválido' };
  var soltar = candadoTomar_(10000) || function () {};
  try {
    var d = presFilas_(), disp = presDisponible_(convId, o.ahora, d.filas);
    if (!o.aprobada && monto > disp.disponible) return { ok: false, error: 'no cabe: quedan ' + disp.disponible + ' US$ (límite ' + disp.limite_reserva + ' por reserva y ' + disp.limite_mes + ' al mes)' };
    var t = PRES_TIPOS_[tipo] ? tipo : 'cortesia', id = 'ps' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), ahora = o.ahora || Date.now();
    var fila = { id: id, ts: new Date(ahora).toISOString(), mes: presMes_(ahora), conv_id: String(convId || ''), propiedad: String(o.propiedad || ''), monto_usd: monto, tipo: t, motivo: String(motivo || '').slice(0, 200), estado: 'ofrecido', quien: o.aprobada ? 'Juan (aprobada)' : 'Alma' };
    d.sh.appendRow(celdaSegura_(PRES_CAB_.map(function (k) { return fila[k]; })));
  } finally { soltar(); }
  try {
    var adm = chatPrincipal_();
    if (adm && typeof pendAvisar_ === 'function') pendAvisar_(adm, (o.aprobada ? 'Aprobaste' : 'Alma ofreció') + ' una ' + PRES_TIPOS_[t] + ' de ' + monto + ' US$' + (o.propiedad ? ' en ' + o.propiedad : '') + ' (' + String(motivo || '').slice(0, 80) + '). Nada se movió: el equipo la aplica en la plataforma. Del mes van ' + Math.round((disp.usado_mes + monto) * 100) / 100 + ' de ' + disp.limite_mes + ' US$.',
      { tipo: 'aviso', area: 'finanzas', proyecto: 'Spacio AM', origen: 'presupuesto', clasif: { tipo: 'aviso', area: 'finanzas', proyecto: 'Spacio AM', titulo: 'Presupuesto de Alma · ' + monto + ' US$', resumen: PRES_TIPOS_[t] + ' de ' + monto + ' US$' + (o.propiedad ? ' · ' + o.propiedad : ''), importancia: 2, acciones: [] } });
  } catch (e) { console.error('presUsar_ aviso: ' + e); }
  return { ok: true, id: id };
}
function presAnular_(id, motivo) {
  var d = presFilas_(), f = d.filas.filter(function (x) { return x.id === String(id); })[0]; if (!f || f.estado !== 'ofrecido') return false;
  d.sh.getRange(f.fila, PRES_CAB_.indexOf('estado') + 1).setValue('anulado');
  d.sh.getRange(f.fila, PRES_CAB_.indexOf('motivo') + 1).setValue(celdaSegura_((f.motivo + ' · anulado: ' + String(motivo || '')).slice(0, 200)));
  return true;
}
var PRES_TOPE_ = 200, PRES_TOPE_MES_ = 1000;
function presPoner_(o) {
  o = o || {};
  var r = Number(o.reserva), m = Number(o.mes);
  if (!isFinite(r) || !isFinite(m) || r < 0 || m < 0) return { ok: false, error: 'reserva y mes deben ser números de 0 en adelante' };
  if (r > PRES_TOPE_ || m > PRES_TOPE_MES_) return { ok: false, error: 'tope: hasta ' + PRES_TOPE_ + ' US$ por reserva y ' + PRES_TOPE_MES_ + ' US$ al mes' };
  if (r > m) return { ok: false, error: 'el límite por reserva no puede ser mayor que el del mes' };
  r = Math.round(r * 100) / 100; m = Math.round(m * 100) / 100;
  var P = PropertiesService.getScriptProperties();
  P.setProperty('PRES_RESERVA_USD', String(r)); P.setProperty('PRES_MES_USD', String(m));
  return { ok: true, limite_reserva_usd: r, limite_mes_usd: m };
}
function presupuestoVer_() {
  var d = presFilas_(), r = presDisponible_('', Date.now(), d.filas);
  return { ok: true, limite_reserva_usd: r.limite_reserva, limite_mes_usd: r.limite_mes, usado_mes_usd: r.usado_mes, mes: presMes_(),
    ultimos: d.filas.slice(-10).reverse().map(function (f) { return { ts: f.ts, propiedad: f.propiedad, monto_usd: Number(f.monto_usd) || 0, tipo: f.tipo, estado: f.estado, quien: f.quien }; }) };
}
