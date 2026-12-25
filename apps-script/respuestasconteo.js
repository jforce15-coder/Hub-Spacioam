/* ═══ RESPUESTAS A HUÉSPEDES · CONTEO DIARIO DE ENVIADAS Y RETENIDAS (Registro pjmy0heinc635) ═════════════════════════════
   Desde las Decisiones 177 y 190 ninguna respuesta de la IA a un huésped sale sin el revisor. Faltaba ver, con los días de verdad,
   cuántas salen y cuántas se quedan: si el revisor frena de más, o si se cae seguido, se nota aquí antes que en una queja.
   Lee la pestaña Log (CFG.TAB_LOG), que ya anota cada respuesta con su «accion» (log_, Código.js), y cuenta por día, en hora
   de Guatemala. Solo lee «fecha» y «accion»: nunca textos, nombres ni propiedades (sin datos de huéspedes).
   - Enviada: «ENVIADO…» que escribió Alma (lo que manda el equipo desde el Hub no cuenta: lo escribió una persona).
   - Retenida: «RETENIDO…», con su motivo: el revisor la rechazó · el revisor no contestó · otra protección del código
     (razonamiento interno, promesa sin dueño, un registro que Hola no tiene). «retenido desde el hub» es una persona que
     eligió no mandarla: no cuenta.
   Robot: {"action":"respuestas_conteo","dias":7} · sesión del principal: {"action":"respuestas_conteo"}.
   Check con dobles: .github/respuestas-conteo.js. */
var RESP_CONTEO_MAX_DIAS_ = 31, RESP_CONTEO_FILAS_ = 6000;

/* accion del Log → 'enviada' | 'rechazo' | 'sin_revision' | 'otra' | '' (no es una respuesta de Alma a un huésped). Puro. */
function respConteoTipo_(accion) {
  var a = String(accion == null ? '' : accion).trim();
  if (/^ENVIADO/.test(a)) return /^ENVIADO por el equipo/.test(a) ? '' : 'enviada';
  if (!/^RETENIDO/.test(a)) return '';
  if (a.indexOf(SIN_REVISION_) >= 0) return 'sin_revision';
  return /^RETENIDO por QA/.test(a) ? 'rechazo' : 'otra';
}

/* filas [{ dia: 'yyyy-MM-dd', accion }] → un renglón por día, de hoy hacia atrás, también los días en cero. Puro. */
function respConteoDias_(filas, hoy, dias) {
  dias = Math.max(1, Math.min(RESP_CONTEO_MAX_DIAS_, Math.floor(Number(dias) || 7)));
  var base = Date.parse(String(hoy) + 'T12:00:00Z'), orden = [], por = {};
  for (var i = 0; i < dias; i++) {
    var d = new Date(base - i * 86400000).toISOString().slice(0, 10);
    orden.push(d); por[d] = { dia: d, enviadas: 0, retenidas: 0, rechazo: 0, sin_revision: 0, otra: 0 };
  }
  var total = { enviadas: 0, retenidas: 0, rechazo: 0, sin_revision: 0, otra: 0 };
  (filas || []).forEach(function (f) {
    var r = por[String(f && f.dia || '')], t = respConteoTipo_(f && f.accion);
    if (!r || !t) return;
    var k = t === 'enviada' ? 'enviadas' : t;
    r[k]++; total[k]++;
    if (t !== 'enviada') { r.retenidas++; total.retenidas++; }
  });
  var out = orden.map(function (d) {
    var r = por[d], n = r.enviadas + r.retenidas;
    r.pct_retenidas = n ? Math.round(100 * r.retenidas / n) : null;
    return r;
  });
  var n = total.enviadas + total.retenidas;
  total.pct_retenidas = n ? Math.round(100 * total.retenidas / n) : null;
  return { dias: out, total: total };
}

/* Lee del Log solo fecha y accion, de abajo hacia arriba, hasta el primer día pedido (como mucho RESP_CONTEO_FILAS_ filas). */
function respConteo_(dias) {
  var hoy = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd');
  var sh = hoja_(CFG.TAB_LOG), n = sh.getLastRow() - 1;
  if (n < 1) return Object.assign({ ok: true, zona: CFG.TZ, hoy: hoy, incompleto: false }, respConteoDias_([], hoy, dias));
  var cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (x) { return String(x).trim().toLowerCase(); });
  var iF = cab.indexOf('fecha'), iA = cab.indexOf('accion');
  if (iF < 0 || iA < 0) return { ok: false, error: 'el Log no tiene las columnas fecha y accion' };
  var k = Math.min(n, RESP_CONTEO_FILAS_), desde = n - k + 2;
  var fechas = sh.getRange(desde, iF + 1, k, 1).getValues(), acciones = sh.getRange(desde, iA + 1, k, 1).getValues();
  var filas = fechas.map(function (v, j) { return { dia: respConteoDia_(v[0]), accion: acciones[j][0] }; });
  var r = respConteoDias_(filas, hoy, dias), primero = r.dias[r.dias.length - 1].dia;
  /* Si no alcanzó a llegar al primer día pedido, lo dice: el conteo de los días viejos se quedó corto. */
  var incompleto = k < n && !!filas.length && filas[0].dia > primero;
  return Object.assign({ ok: true, zona: CFG.TZ, hoy: hoy, incompleto: incompleto }, r);
}

/* La fecha del Log: log_ la escribe como texto «yyyy-MM-dd HH:mm» en hora de Guatemala; si Sheets la volvió fecha, se lee en la
   zona de la hoja (inboxDia_, la única forma de leerlas). */
function respConteoDia_(v) {
  if (typeof inboxDia_ === 'function') return inboxDia_(v);
  return v instanceof Date ? Utilities.formatDate(v, CFG.TZ, 'yyyy-MM-dd') : String(v == null ? '' : v).trim().slice(0, 10);
}

/* Sesión: solo el principal (son números de la operación). */
function respConteoApi_(ses, b) {
  if (!ses) return { ok: false, error: 'sesion' };
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'solo el administrador principal' };
  return respConteo_(b && b.dias);
}
