/* ═══ DATOS PARA CLAUDIO (solo lectura, con el lector de su pedido) ═══════════════════════════════════════════════════
   Juan, 26-nov-2026 (pedido pc1795721266146, #1086): «Necesito el reporte de Mónaco que jamás me entregaste» y «un reporte
   de las limpiezas realizadas el 20 de octubre y el 1 de noviembre: cada técnico con sus limpiezas consolidadas ambos
   días (formularios llenos) y el monto pagado total por técnico de esos días». Claudio trabaja en la nube sin la llave del
   robot (nunca va en el repo ni en el chat), así que no podía leer la hoja de Mi ni Epi y el reporte nunca salía.
   Ahora los lee con el lector de su pedido (el mismo de la Biblioteca, 24 h, solo en un pedido del administrador principal):
     {mejora:1, action:'biblioteca', id, lector, datos:{reporte_mes:{propiedad:'Mónaco', mes:'octubre', meses:6}}}
     {mejora:1, action:'biblioteca', id, lector, datos:{limpiezas:{fechas:['2026-10-20','2026-11-01']}}}
   · reporte_mes: la misma herramienta de Alma (reportemes.js), con sus mismas reglas: repite la hoja de Mi, no calcula.
   · limpiezas: los formularios de limpieza de Epi de esos días (hoja «Reportes», getAll light), agrupados por técnico,
     y cuánto se le pagó por cada uno. El monto sale del comprobante de Epi donde va ese trabajo (pg_merge, sin anulados,
     pagosepi.js); si todavía no está en un comprobante, del total del formulario, marcado como «sin comprobante».
     «Depositado» = el comprobante tiene su soporte de transferencia (igual que pagos_epi).
   · resenas (10-dic-2026, #1524): la herramienta ver_resenas de Alma (resenas.js): reseñas de Epi y, con analizar, la apelación.
   · operacion (16-dic-2026): el reporte de la operación de un rango, reporteoperacion.js (ropArmarSemana_).
   Nunca escribe en Epi ni en la hoja. Los datos quedan en la sesión privada de Claudio y se le entregan a Juan en un
   archivo privado (biblioEntregar_); nada va al repo, que es público. */
var LD_MAX_FECHAS_ = 10;     // días que se piden de una vez
var LD_MAX_DIAS_ = 400;      // hasta cuántos días atrás se busca en Epi

function claudioDatos_(d) {
  d = d || {};
  if (!d.reporte_mes && !d.limpiezas && !d.resenas && !d.operacion) return { ok: false, error: 'Pide reporte_mes:{propiedad, mes, meses}, limpiezas:{fechas:[…]}, resenas:{propiedad, huesped, max_estrellas, dias, analizar} u operacion:{desde, hasta}.' };
  var adm = adminsOp_().filter(function (a) { return a.principal; })[0] || null, out = { ok: true };
  if (d.reporte_mes) out.reporte_mes = reporteMes_(adm, d.reporte_mes);
  if (d.limpiezas) out.limpiezas = limpiezasDias_(d.limpiezas);
  if (d.resenas) out.resenas = verResenas_(adm, d.resenas);
  if (d.operacion) out.operacion = ropArmarSemana_(d.operacion.desde, d.operacion.hasta);
  return out;
}

/* Verdadero como lo guarda la hoja (true, «TRUE», «sí», 1). */
function ldSi_(x) { return x === true || /^(true|si|sí|1|x|pagado)$/i.test(String(x == null ? '' : x).trim()); }

/* Los formularios de limpieza de unos días, por técnico, con lo pagado. inp: {fechas:['YYYY-MM-DD', …]}. */
function limpiezasDias_(inp) {
  inp = inp || {};
  var fechas = (Array.isArray(inp.fechas) ? inp.fechas : [inp.fechas]).map(function (f) { return String(f || '').slice(0, 10); })
    .filter(function (f, i, a) { return /^\d{4}-\d{2}-\d{2}$/.test(f) && a.indexOf(f) === i; }).sort();
  if (!fechas.length) return { ok: false, error: 'Las fechas van como YYYY-MM-DD.' };
  if (fechas.length > LD_MAX_FECHAS_) return { ok: false, error: 'Como mucho ' + LD_MAX_FECHAS_ + ' días de una vez.' };
  var hoyG = Utilities.formatDate(new Date(), 'America/Guatemala', 'yyyy-MM-dd');
  var dias = Math.min(LD_MAX_DIAS_, Math.max(3, Math.ceil((new Date(hoyG) - new Date(fechas[0])) / 864e5) + 5));
  var reps, cfg;
  try { var j = epiPost_('getAll', { light: true, days: dias }); reps = (j.data || j).reports || []; }
  catch (e) { return { ok: false, error: 'Epi no respondió: ' + String(e.message || e).slice(0, 150) }; }
  try { var c = epiPost_('getConfig', { slim: true }); cfg = c.data || c; }
  catch (e) { return { ok: false, error: 'No pude leer los pagos de Epi: ' + String(e.message || e).slice(0, 150) }; }

  /* Cada trabajo pagado → su comprobante (el más nuevo si saliera en dos). */
  var pagos = {};
  pagosEpiHistorial_(cfg).forEach(function (p) {
    var dep = !!(p.soporte && (p.soporte.url || p.soporte.data || p.soporte.name));
    (p.tecnicos || []).forEach(function (t) {
      (t.trabajos || []).forEach(function (w) {
        if (!w || w.repId == null || pagos[String(w.repId)]) return;
        pagos[String(w.repId)] = { folio: String(p.folio || ''), fecha_pago: String(p.fechaPago || '').slice(0, 10), depositado: dep, monto: pagosEpiNum_(w.monto), tecnico: String(t.vendorName || '') };
      });
    });
  });

  var limp = reps.filter(function (r) { return r && /limpieza/i.test(s_(r.categoria)) && fechas.indexOf(s_(r.fecha).slice(0, 10)) >= 0; });
  var grupos = {};
  limp.forEach(function (r) {
    var quien = s_(r.reportadoPor).trim() || '(sin nombre)', k = pagosEpiNorm_(quien), pg = pagos[String(r.id)] || null;
    var g = grupos[k] || (grupos[k] = { tecnico: '', formularios: [], por_dia: {}, total: 0, en_comprobante: 0, depositado: 0, sin_comprobante: 0 });
    if (pg && pg.tecnico) g.tecnico = pg.tecnico; else if (!g.tecnico) g.tecnico = quien;
    var fecha = s_(r.fecha).slice(0, 10), monto = pg ? pg.monto : pagosEpiNum_(r.total);
    g.por_dia[fecha] = (g.por_dia[fecha] || 0) + 1;
    g.total += monto;
    if (pg) { g.en_comprobante += monto; if (pg.depositado) g.depositado += monto; } else g.sin_comprobante += monto;
    g.formularios.push({
      fecha: fecha, propiedad: s_(r.propiedad), tipo: s_(r.categoria), llenado_el: flHora_(r.createdAt), monto: pagosEpiNum_(monto),
      pago: pg ? 'comprobante ' + pg.folio + ' del ' + pg.fecha_pago + (pg.depositado ? ' · depositado' : ' · sin soporte de depósito')
        : (ldSi_(r.paid) ? 'marcado pagado en Epi, sin comprobante' : 'sin comprobante (pendiente de pago)'),
      comentarios: s_(r.comentarios) || undefined, danios: ldSi_(r.hayDanios) ? 'marcó que hay daños' : undefined,
      calidad: r.qaStatus ? [s_(r.qaStatus), s_(r.qaComentario)].filter(Boolean).join(' · ') : undefined
    });
  });
  var tecnicos = Object.keys(grupos).map(function (k) {
    var g = grupos[k];
    g.formularios.sort(function (a, b) { return a.fecha.localeCompare(b.fecha) || a.llenado_el.localeCompare(b.llenado_el); });
    return { tecnico: g.tecnico, limpiezas: g.formularios.length, por_dia: g.por_dia, total: pagosEpiNum_(g.total), total_texto: pagosEpiQ_(g.total),
      en_comprobante: pagosEpiNum_(g.en_comprobante), depositado: pagosEpiNum_(g.depositado), sin_comprobante: pagosEpiNum_(g.sin_comprobante), formularios: g.formularios };
  }).sort(function (a, b) { return b.limpiezas - a.limpiezas || a.tecnico.localeCompare(b.tecnico); });
  var suma = function (f) { return pagosEpiNum_(tecnicos.reduce(function (s, t) { return s + t[f]; }, 0)); };
  var porDia = {}; fechas.forEach(function (f) { porDia[f] = limp.filter(function (r) { return s_(r.fecha).slice(0, 10) === f; }).length; });
  return {
    ok: true, fechas: fechas, limpiezas: limp.length, por_dia: porDia, tecnicos: tecnicos,
    total: suma('total'), total_texto: pagosEpiQ_(suma('total')), en_comprobante: suma('en_comprobante'), depositado: suma('depositado'), sin_comprobante: suma('sin_comprobante'),
    como_se_cuenta: 'Un formulario de limpieza de Epi = una limpieza. Monto = lo que dice el comprobante de Epi donde va ese trabajo; si aún no está en un comprobante, el total del formulario. Depositado = el comprobante tiene soporte de la transferencia. En quetzales.'
  };
}
