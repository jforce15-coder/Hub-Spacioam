/* ═══ REPORTE DEL DÍA: GASTO + LLAMADAS (Juan, 12-dic-2026: «Quiero tener un reporte todos los días […] del día anterior y
   quiero saber exactamente cuánto se está gastando, en grande. Quiero tener un histórico […] unifiquemos todos esos reportes
   en uno y que ahí podamos ver cómo se comporta Alma en llamadas, cuánto estamos gastando […] por día, y también por mes.
   Claude Code, como es un pago mensual, deberíamos dividirlo dentro de los días del mes») ═════════════════════════════════
   Rebanada 1 (los datos). Spec: specs/2026-12-12-reporte-del-dia/. La página: A · Cifra grande (Juan la eligió en el banco
   A · B · C): rddHtml_ la arma cada mañana con ayer y llega a Centro de mando › Reportes («Gasto y llamadas de ayer»).
   · Cada mañana (RDD_HORA_, Guatemala) el Hub arma la fila de AYER en la hoja privada GASTO_DIAS: el total del día (todo),
     el desglose por clase (alma, desarrollo, operacion; las de gasto.js) y por proveedor, y las llamadas del día.
   · Cada línea dice de dónde sale: «medido» (tokens de la API del Hub en IA_USO; Claudio por la API), «prorrateado» (un plan
     fijo: lo del mes ÷ los días de ese mes, el mismo monto que cuenta Gasto de Alma para el mes) o «pago» (un pago único,
     como una recarga: cuenta el día de su fecha). Lo que no tiene monto es «falta» y el día queda «incompleto»: nunca un
     cero inventado. Un monto en otra moneda sin USD se ve aparte (sin_usd) y no suma al total en dólares.
   · El plan de Claude (Claude Code) cuenta SOLO prorrateado (Juan, 12-dic-2026): lo que costaría a precio de lista no es
     lo que paga y nunca se suma.
   · Las llamadas salen de la lista de conversaciones de ElevenLabs del día (todas las de los agentes): cuántas, minutos,
     cómo terminaron (rllFin_ de reporte_llamadas.js), cortes, cortas de menos de 10 s, por agente y por canal.
   · Los montos viven solo en GASTO_PLANES (propiedad del script) y en la hoja privada: nunca en el repo.
   · No corre dentro de aprender: aprender solo programa un disparador de una vez (reporteDia), como el Reporte de la
     operación. Si la hoja está vacía, reconstruye hacia atrás RDD_RELLENO_DIAS_ (IA_USO tiene fecha; los planes se
     prorratean; ElevenLabs deja pedir por fechas) y después llena los huecos que encuentre hasta ayer.
   · Alma no le escribe a nadie al armarlo. Solo el administrador principal lo ve. Check con dobles: .github/reporte-dia.js. */
var RDD_HOJA_ = 'GASTO_DIAS';
var RDD_CAB_ = ['dia', 'creado', 'total_usd', 'alma_usd', 'desarrollo_usd', 'operacion_usd', 'medido_usd', 'prorrateado_usd', 'pagos_usd', 'incompleto', 'faltan', 'llamadas', 'minutos', 'datos'];
var RDD_HORA_ = 7;              // a qué hora (Guatemala) se arma la fila de ayer
var RDD_RELLENO_DIAS_ = 45;     // la primera vez, cuántos días hacia atrás se reconstruyen
var RDD_HUECOS_MAX_ = 45;       // cuántos días faltantes se llenan en una vuelta
var RDD_PROP_ = 'RDD_HECHO';    // { dia: el último hoy en que salió, prog: ts del disparador }
var RDD_CLAUDIO_API_DESDE_ = '2026-12-06';   // Claudio por la API existe desde aquí (claudioapi.js); antes no aplica
/* Proveedores que no están en la tabla de Gasto de Alma (GASTO_PROV_ de gasto.js) pero sí cuestan cada día. */
var RDD_EXTRA_ = [
  { id: 'claudio_api', clase: 'desarrollo', nombre: 'Claudio por la API (tokens)', que: 'Lo que gasta Claudio cuando trabaja por la llave de la API (workflow «Claudio»). Se mide por pedido.' }
];
var RDD_CLASES_ = ['alma', 'desarrollo', 'operacion'];

/* ── Pequeñas (puras). Las fechas, con las de reporteoperacion.js (ropDiaDe_, ropMasDias_, ropTs_). ── */
function rddR2_(x) { return Math.round((Number(x) || 0) * 100) / 100; }
function rddDiasMes_(mes) { return new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0)).getUTCDate(); }
/* El día de una celda de la hoja: «AAAA-MM-DD», o la fecha que Sheets hizo de ese texto (medianoche de Guatemala). */
function rddDiaCelda_(v) {
  var s = String(v == null ? '' : v);
  if (/^\d{4}-\d\d-\d\d$/.test(s)) return s;
  var t = v instanceof Date ? v.getTime() : Date.parse(s);
  return isNaN(t) ? '' : ropDiaDe_(t);
}
/* Los días de desde a hasta (incluidos), como mucho 400. */
function rddDias_(desde, hasta) {
  var L = [], d = desde;
  while (d <= hasta && L.length < 400) { L.push(d); d = ropMasDias_(d, 1); }
  return L;
}

/* Cuánto de un plan cae en un día (puro). Mes y año: lo que gasto.js cuenta en el mes (gastoPlanEnMes_) ÷ los días de ese mes,
   así la suma de los días da el mes de Gasto de Alma. Una vez: el día de su fecha. → { usd|null, como, moneda?, monto? } o
   undefined si no aplica ese día. usd null = falta el monto (con moneda y monto si el recibo vino en otra moneda). */
function rddPlanEnDia_(p, dia) {
  var mes = dia.slice(0, 7), dm = rddDiasMes_(mes);
  if (p.tipo === 'una_vez') {
    if (String(p.fecha).slice(0, 10) !== dia) return undefined;
    if (p.usd == null) return { usd: null, como: 'pago', moneda: p.moneda !== 'USD' && p.monto != null ? p.moneda : null, monto: p.moneda !== 'USD' && p.monto != null ? p.monto : null };
    return { usd: p.usd, como: 'pago' };
  }
  var v = gastoPlanEnMes_(p, mes); if (v === undefined) return undefined;
  if (v === null) {
    var otra = p.moneda !== 'USD' && p.monto != null;
    return { usd: null, como: 'prorrateado', moneda: otra ? p.moneda : null, monto: otra ? (p.tipo === 'año' ? p.monto / 12 : p.monto) / dm : null };
  }
  return { usd: v / dm, como: 'prorrateado' };
}

/* IA_USO → { dias: { 'AAAA-MM-DD': { usd, n } }, desde }: desde es el primer día que se leyó entero (antes, sin dato). Pura.
   filas: [[ts, app, funcion, …, usd (col 10)]]; truncado: si la lectura no llegó a la primera fila de la hoja. */
function rddIaUsoPorDia_(filas, truncado) {
  var dias = {}, min = 0;
  (filas || []).forEach(function (v) {
    var t = ropTs_(v[0]); if (!t) return;
    if (!min || t < min) min = t;
    var d = ropDiaDe_(t), x = dias[d] || (dias[d] = { usd: 0, n: 0 });
    var gg = gastoGen_(v[2]);   // la Ruta propia (generador.js) va a su proveedor, no a Claude. Decisión 102 (docs/decisiones/102-ruta-propia-higgsfield-solo-lo-complejo.md)
    if (gg) { x.gen = x.gen || {}; x.gen[gg.ruta] = (x.gen[gg.ruta] || 0) + (Number(v[10]) || 0); return; }
    x.usd += Number(v[10]) || 0; x.n++;
  });
  Object.keys(dias).forEach(function (d) { dias[d].usd = Math.round(dias[d].usd * 10000) / 10000; });
  return { dias: dias, desde: truncado ? (min ? ropMasDias_(ropDiaDe_(min), 1) : '9999-12-31') : '' };
}

/* El gasto de un día (puro). planes: gastoPlanes_(); med: { ia: rddIaUsoPorDia_ o null (no se pudo leer), claudio: { 'AAAA-MM-DD': usd }
   o null }. → { total, clases, proveedores }. */
function rddGasto_(dia, planes, med) {
  med = med || {};
  var provs = GASTO_PROV_.concat(RDD_EXTRA_).map(function (P) {
    var lineas = [];
    (planes || []).filter(function (p) { return p.prov === P.id; }).forEach(function (p) {
      var v = rddPlanEnDia_(p, dia); if (v === undefined) return;
      if (v.usd == null) { lineas.push({ nombre: p.nombre, usd: null, como: 'falta', moneda: v.moneda || undefined, monto: v.monto != null ? Math.round(v.monto * 100) / 100 : undefined, sin: v.moneda ? 'falta el monto en USD' : 'falta el monto' }); return; }
      lineas.push({ nombre: p.nombre, usd: Math.round(v.usd * 10000) / 10000, como: v.como });
    });
    if (P.id === 'anthropic') {
      var ia = med.ia;
      if (!ia) lineas.push({ nombre: 'Tokens registrados (IA_USO)', usd: null, como: 'falta', sin: 'no pude leer IA_USO' });
      else if (ia.desde && dia < ia.desde) lineas.push({ nombre: 'Tokens registrados (IA_USO)', usd: null, como: 'falta', sin: 'IA_USO de ese día ya no se leyó' });
      else { var x = ia.dias[dia] || { usd: 0, n: 0 }; lineas.push({ nombre: 'Tokens registrados (IA_USO)', usd: x.usd, como: 'medido', n: x.n }); }
    }
    if (med.ia && !(med.ia.desde && dia < med.ia.desde)) gastoGenLineas_(P.id, (med.ia.dias[dia] || {}).gen, 'como').forEach(function (l) { lineas.push(l); });   // Ruta propia
    if (P.id === 'claudio_api') {
      if (dia < RDD_CLAUDIO_API_DESDE_) return null;
      var c = med.claudio, u = c && c[dia];
      if (c && c._desde && dia >= c._desde) lineas.push({ nombre: 'Pedidos por la API', usd: Number(u) || 0, como: 'medido' });
      else lineas.push({ nombre: 'Pedidos por la API', usd: null, como: 'falta', sin: 'se cuenta por día desde el ' + ((c && c._desde) || 'próximo pedido') });
    }
    if (!lineas.length && /_otros$|^otros$/.test(P.id)) return null;   // «Otros» solo sale si alguien le puso algo (como en gasto.js)
    if (!lineas.length) lineas.push({ nombre: 'Sin dato todavía', usd: null, como: 'falta', sin: 'no hay un plan con su monto en la tabla de gastos' });
    var usd = 0, falta = false, comos = {};
    lineas.forEach(function (l) { if (l.usd == null) falta = true; else { usd += l.usd; comos[l.como] = 1; } });
    var cs = Object.keys(comos);
    return { id: P.id, nombre: P.nombre, clase: P.clase, usd: rddR2_(usd), usd4: Math.round(usd * 10000) / 10000,
      estado: falta ? (cs.length ? 'incompleto' : 'falta') : cs.length === 1 ? cs[0] : 'mixto', lineas: lineas };
  }).filter(Boolean);
  var suma = function (L, f) { return L.reduce(function (s, p) { return s + p.lineas.filter(f || function () { return true; }).reduce(function (a, l) { return a + (l.usd || 0); }, 0); }, 0); };
  var sinUsd = {}; provs.forEach(function (p) { p.lineas.forEach(function (l) { if (l.usd == null && l.moneda && l.monto != null) sinUsd[l.moneda] = (sinUsd[l.moneda] || 0) + l.monto; }); });
  var clases = {};
  RDD_CLASES_.forEach(function (k) { var L = provs.filter(function (p) { return p.clase === k; }); clases[k] = { usd: rddR2_(suma(L)), faltan: L.filter(function (p) { return p.estado === 'falta' || p.estado === 'incompleto'; }).map(function (p) { return p.nombre; }) }; });
  var faltan = provs.filter(function (p) { return p.estado === 'falta' || p.estado === 'incompleto'; }).map(function (p) { return p.nombre; });
  provs.sort(function (a, b) { return b.usd4 - a.usd4 || (a.estado === 'falta') - (b.estado === 'falta'); });
  return { total: { usd: rddR2_(suma(provs)), medido: rddR2_(suma(provs, function (l) { return l.como === 'medido'; })), prorrateado: rddR2_(suma(provs, function (l) { return l.como === 'prorrateado'; })),
    pagos: rddR2_(suma(provs, function (l) { return l.como === 'pago'; })), incompleto: faltan.length > 0, faltan: faltan,
    sin_usd: Object.keys(sinUsd).map(function (k) { return { moneda: k, monto: Math.round(sinUsd[k] * 100) / 100 }; }) },
    clases: clases, proveedores: provs.map(function (p) { delete p.usd4; return p; }) };
}

/* Las llamadas de un día (puro). convs: [{ inicio (s), seg, fin (termination_reason), fuente, agente, exito }] de ese día, o null si
   ElevenLabs no contestó (o ese día ya no se pudo leer entero). */
function rddLlamadas_(convs, sin) {
  if (!Array.isArray(convs)) return { n: null, sin: sin || 'ElevenLabs no contestó' };
  var fines = {}, ag = {}, ca = {}, exito = { si: 0, no: 0, sin_dato: 0 }, seg = 0, cortas = 0, cortes = 0;
  var canalN = { llamada_app: 'App de Alma', llamada_whatsapp: 'Teléfono y WhatsApp', conferencia: 'Modo conferencia', llamada_hub: 'Web (Hub) o app' };
  convs.forEach(function (c) {
    var s = Number(c.seg) || 0, f = rllFin_(c.fin); seg += s; if (s < 10) cortas++;
    fines[f] = (fines[f] || 0) + 1; if (RLL_MALOS_.indexOf(f) >= 0) cortes++;
    var a = String(c.agente || 'Otro agente'), X = ag[a] || (ag[a] = { nombre: a, n: 0, seg: 0 }); X.n++; X.seg += s;
    var k = canalN[rllModo_({ conversation_initiation_source: c.fuente }, {})] || 'Otro', Y = ca[k] || (ca[k] = { nombre: k, n: 0, seg: 0 }); Y.n++; Y.seg += s;
    if (c.exito === 'success') exito.si++; else if (c.exito === 'failure') exito.no++; else exito.sin_dato++;
  });
  var lista = function (m) { return Object.keys(m).map(function (k) { return { nombre: m[k].nombre, n: m[k].n, minutos: Math.round(m[k].seg / 6) / 10 }; }).sort(function (a, b) { return b.n - a.n || b.minutos - a.minutos; }); };
  return { n: convs.length, minutos: Math.round(seg / 6) / 10, min_promedio: convs.length ? Math.round(seg / convs.length / 6) / 10 : null, cortas_10s: cortas,
    cortes: cortes, pct_cortes: convs.length ? Math.round(1000 * cortes / convs.length) / 10 : null,
    fines: Object.keys(fines).map(function (k) { return { k: k, n: fines[k] }; }).sort(function (a, b) { return b.n - a.n; }), exito: exito, por_agente: lista(ag), por_canal: lista(ca) };
}
/* Las conversaciones por día (puro): { dias: { 'AAAA-MM-DD': [..] }, desde } — desde: el primer día completo si la lista se cortó. */
function rddConvsPorDia_(convs, truncado) {
  var dias = {}, min = 0;
  (convs || []).forEach(function (c) { var t = Number(c.inicio) * 1000; if (!t) return; if (!min || t < min) min = t; var d = ropDiaDe_(t); (dias[d] = dias[d] || []).push(c); });
  return { dias: dias, desde: truncado ? (min ? ropMasDias_(ropDiaDe_(min), 1) : '9999-12-31') : '' };
}

/* El día completo (puro). f = { planes, ia, claudio, convs: rddConvsPorDia_ o null }. */
function rddDia_(dia, f, ahora) {
  f = f || {};
  var L = !f.convs ? rddLlamadas_(null) : f.convs.desde && dia < f.convs.desde ? rddLlamadas_(null, 'la lista de ElevenLabs de ese día ya no se leyó entera') : rddLlamadas_(f.convs.dias[dia] || []);
  return { dia: dia, generado: new Date(ahora || Date.now()).toISOString(), gasto: rddGasto_(dia, f.planes, { ia: f.ia, claudio: f.claudio }), llamadas: L };
}

/* El mes (puro): suma los días guardados de ese mes. dias: [rddDia_]; hoy: el día de hoy (Guatemala). La proyección: lo
   prorrateado por todos los días del mes, lo medido al ritmo de los días con dato y los pagos únicos tal cual (no se repiten). */
function rddMes_(mes, dias, hoy) {
  var D = (dias || []).filter(function (d) { return d && String(d.dia).slice(0, 7) === mes; }).sort(function (a, b) { return a.dia < b.dia ? -1 : 1; });
  var dm = rddDiasMes_(mes), n = D.length, s = function (f) { return rddR2_(D.reduce(function (a, d) { return a + (Number(f(d)) || 0); }, 0)); };
  if (!n) return { mes: mes, dias_con_dato: 0, dias_mes: dm, total: null, sin: 'sin dato todavía' };
  var tot = s(function (d) { return d.gasto.total.usd; }), pr = s(function (d) { return d.gasto.total.prorrateado; }), me = s(function (d) { return d.gasto.total.medido; }), pa = s(function (d) { return d.gasto.total.pagos; });
  var cerrado = hoy && hoy.slice(0, 7) > mes, faltan = {};
  D.forEach(function (d) { (d.gasto.total.faltan || []).forEach(function (k) { faltan[k] = 1; }); });
  var clases = {}; RDD_CLASES_.forEach(function (k) { clases[k] = s(function (d) { return (d.gasto.clases[k] || {}).usd; }); });
  var prov = {};
  D.forEach(function (d) { d.gasto.proveedores.forEach(function (p) { var X = prov[p.id] || (prov[p.id] = { id: p.id, nombre: p.nombre, clase: p.clase, usd: 0 }); X.usd += p.usd; }); });
  var L = D.filter(function (d) { return d.llamadas && d.llamadas.n != null; });
  return { mes: mes, dias_con_dato: n, dias_mes: dm, cerrado: !!cerrado,
    total: tot, clases: clases, medido: me, prorrateado: pr, pagos: pa,
    proyeccion: cerrado && n === dm ? tot : rddR2_(pr / n * dm + me / n * dm + pa), incompleto: Object.keys(faltan).length > 0, faltan: Object.keys(faltan),
    proveedores: Object.keys(prov).map(function (k) { prov[k].usd = rddR2_(prov[k].usd); return prov[k]; }).sort(function (a, b) { return b.usd - a.usd; }),
    llamadas: L.length ? { n: L.reduce(function (a, d) { return a + d.llamadas.n; }, 0), minutos: Math.round(10 * L.reduce(function (a, d) { return a + d.llamadas.minutos; }, 0)) / 10,
      cortes: L.reduce(function (a, d) { return a + d.llamadas.cortes; }, 0), dias_con_dato: L.length } : { n: null, sin: 'sin dato todavía' } };
}
/* El histórico (puro): los últimos n días hasta hasta (incluido), con hueco donde no hay fila (nunca un cero). */
function rddHistorico_(dias, hasta, n) {
  var por = {}; (dias || []).forEach(function (d) { if (d && d.dia) por[d.dia] = d; });
  return rddDias_(ropMasDias_(hasta, -(n - 1)), hasta).map(function (k) {
    var d = por[k]; if (!d) return { dia: k, usd: null };
    return { dia: k, usd: d.gasto.total.usd, alma: d.gasto.clases.alma.usd, desarrollo: d.gasto.clases.desarrollo.usd, operacion: d.gasto.clases.operacion.usd,
      incompleto: d.gasto.total.incompleto, llamadas: d.llamadas ? d.llamadas.n : null };
  });
}

/* ── Las fuentes (hojas, propiedades e internet). Cada una en su try: la que falla queda null y su parte dice «sin dato». ── */
function rddIaUso_(desde, hasta) {
  var sh = ssAlma_().getSheetByName('IA_USO'); if (!sh || sh.getLastRow() < 2) return rddIaUsoPorDia_([], false);
  var n = sh.getLastRow(), ini = Math.max(2, n - 60000), a = ropDiaIni_(desde), b = ropDiaIni_(hasta) + 864e5;
  var v = sh.getRange(ini, 1, n - ini + 1, USO_CAB_.length).getValues().filter(function (r) { var t = ropTs_(r[0]); return t >= a && t < b; });
  return rddIaUsoPorDia_(v, ini > 2);
}
/* Lo de Claudio por la API por día (CLAUDIO_API_DIAS, claudioapi.js).
   Sin pedidos todavía, la cuenta empieza mañana (_desde): desde ahí, un día sin pedidos es un cero medido. */
function rddClaudio_() {
  var P = PropertiesService.getScriptProperties(), o = {}; try { o = JSON.parse(P.getProperty('CLAUDIO_API_DIAS') || '{}') || {}; } catch (e) { o = {}; }
  if (!o._desde) { o._desde = ropMasDias_(ropDiaDe_(Date.now()), 1); P.setProperty('CLAUDIO_API_DIAS', JSON.stringify(o)); }
  return o;
}
/* Las conversaciones de ElevenLabs de todos los agentes entre dos días (lista; sin leer cada una). */
function rddElevenLabs_(desde, hasta) {
  var key = PropertiesService.getScriptProperties().getProperty('ELEVENLABS_KEY');
  if (!key) return null;
  cupoFuncion_('rddElevenLabs_');
  var P = PropertiesService.getScriptProperties(), ids = {};
  ids[P.getProperty('ELEVENLABS_AGENT_ID') || '-'] = 'Alma'; ids[P.getProperty('CLAUDIO_AGENT_ID') || '-'] = 'Claudio'; ids[P.getProperty('ALMA_FAMILIA_AGENT_ID') || '-'] = 'Alma familia';   // los nombres de gastoElAgente_, leídos una vez
  var H = { 'xi-api-key': key }, a = Math.floor(ropDiaIni_(desde) / 1000), b = Math.floor(Math.min(ropDiaIni_(hasta) + 864e5, Date.now()) / 1000), L = [], cursor = '', mas = false;
  for (var i = 0; i < 25; i++) {
    var r = uf_('https://api.elevenlabs.io/v1/convai/conversations?page_size=100&call_start_after_unix=' + a + '&call_start_before_unix=' + b + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''), { headers: H, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) { if (!L.length) return null; mas = true; break; }
    var j = JSON.parse(r.getContentText() || '{}');
    (j.conversations || []).forEach(function (c) { L.push({ inicio: Number(c.start_time_unix_secs) || 0, seg: Number(c.call_duration_secs) || 0, fin: c.termination_reason || '', fuente: c.conversation_initiation_source || '',
      agente: ids[c.agent_id] || String(c.agent_name || 'Otro agente').slice(0, 40), exito: c.call_successful || '' }); });
    mas = !!(j.has_more && j.next_cursor); if (!mas) break; cursor = j.next_cursor;
  }
  return rddConvsPorDia_(L, mas);
}
function rddFuentes_(desde, hasta) {
  var f = {}, intenta = function (k, fn) { try { f[k] = fn(); } catch (e) { f[k] = null; console.error('reporte del día · ' + k + ': ' + e); } };
  intenta('planes', gastoPlanes_);
  intenta('ia', function () { return rddIaUso_(desde, hasta); });
  intenta('claudio', rddClaudio_);
  intenta('convs', function () { return rddElevenLabs_(desde, hasta); });
  return f;
}

/* ── Guardar ── */
function rddHoja_() { return hojaCrear_(RDD_HOJA_, RDD_CAB_); }
function rddFilas_() { return agFilas_(rddHoja_(), RDD_CAB_).map(function (r) { r.dia = rddDiaCelda_(r.dia); return r; }); }
function rddDeFila_(r) { try { return JSON.parse(r.datos); } catch (e) { return null; } }
/* La fila de la hoja de un día (pura). El día va como texto (con «'») para que Sheets no lo vuelva fecha. */
function rddFila_(rep, fila) {
  var g = rep.gasto, L = rep.llamadas;
  return { fila: fila || undefined, dia: "'" + rep.dia, creado: new Date().toISOString(), total_usd: g.total.usd, alma_usd: g.clases.alma.usd, desarrollo_usd: g.clases.desarrollo.usd,
    operacion_usd: g.clases.operacion.usd, medido_usd: g.total.medido, prorrateado_usd: g.total.prorrateado, pagos_usd: g.total.pagos, incompleto: g.total.incompleto ? 'sí' : 'no',
    faltan: g.total.faltan.join(', '), llamadas: L.n == null ? '' : L.n, minutos: L.n == null ? '' : L.minutos, datos: JSON.stringify(rep).slice(0, 49000) };
}
/* Arma y guarda los días de desde a hasta con una sola lectura de cada fuente. solo: [días] para guardar solo esos (los
   huecos); sin solo, todos (reemplaza). → los reportes guardados. */
function rddArmar_(desde, hasta, solo) {
  var f = rddFuentes_(desde, hasta), por = {}, ahora = Date.now(), sh = rddHoja_();
  rddFilas_().forEach(function (r) { por[r.dia] = r.fila; });
  return rddDias_(desde, hasta).filter(function (d) { return !solo || solo.indexOf(d) >= 0; }).map(function (d) {
    var rep = rddDia_(d, f, ahora), o = rddFila_(rep, por[d]);
    agGuardar_(sh, RDD_CAB_, o); por[d] = o.fila;
    return rep;
  });
}
/* ── La página (T3; Juan eligió A · Cifra grande): el total de ayer en grande, los últimos 14 días, el mes con su proyección,
   en qué se fue (por clase), por proveedor y las llamadas. Pura: los datos de ayer (rddDia_), el mes y el anterior
   (rddMes_) y el histórico (rddHistorico_). Lo que no tiene monto dice «sin dato», nunca cero. ── */
var RDD_CLASE_N_ = { alma: 'Gasto de Alma (agente)', desarrollo: 'Desarrollo (empresa)', operacion: 'Operación (empresa)' };
var RDD_COMO_N_ = { medido: 'medido', prorrateado: 'prorrateado', pago: 'pago único', falta: 'sin dato todavía', incompleto: 'incompleto', mixto: 'mixto' };
function rddNum_(x, dec) {
  var t = (Number(x) || 0).toFixed(dec), e = t.split('.')[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return dec ? e + ',' + t.split('.')[1] : e;
}
function rddUsd_(x) { return x == null ? '—' : 'US$ ' + rddNum_(x, Math.abs(x) >= 100 ? 0 : 2); }
function rddDiaCorto_(dia) { return Number(dia.slice(8, 10)) + ' ' + ROP_MESES_[Number(dia.slice(5, 7)) - 1].slice(0, 3); }
function rddHtml_(rep, mes, antes, hist, ruta) {
  var E = ropEsc_, g = rep.gasto, tot = g.total.usd, P = g.proveedores || [], L = rep.llamadas || {}, ks = RDD_CLASES_;
  var fecha = ropFechaLarga_(rep.dia).replace(/^./, function (c) { return c.toUpperCase(); });
  var claseV = function (k) { var Q = P.filter(function (p) { return p.clase === k; }); return Q.length && Q.every(function (p) { return p.estado === 'falta'; }) ? 'sin dato' : rddUsd_(g.clases[k].usd); };
  var H = (hist || []).map(function (h) { return h.usd; }), max = Math.max.apply(null, H.filter(function (x) { return x != null; }).concat([0])) || 1, w = 100 / Math.max(1, H.length);
  var barras = H.map(function (x, i) {
    var X = (i * w + w * .15).toFixed(2), W = (w * .7).toFixed(2);
    if (x == null) return '<rect x="' + X + '" y="2" width="' + W + '" height="56" rx="1.5" fill="none" stroke="#E7E1D8" stroke-dasharray="2 2" vector-effect="non-scaling-stroke"/>';
    var h = Math.max(2, 54 * x / max); return '<rect x="' + X + '" y="' + (60 - h).toFixed(1) + '" width="' + W + '" height="' + h.toFixed(1) + '" rx="1.5" fill="' + (i === H.length - 1 ? '#3E3F3F' : '#E9826A') + '"/>';
  }).join('');
  var fila = function (a, b) { return '<div class="fil"><span>' + a + '</span><b>' + b + '</b></div>'; };
  var prov = P.map(function (p) {
    var otra = p.lineas.filter(function (l) { return l.usd == null && l.moneda && l.monto != null; })[0];
    var v = p.estado === 'falta' ? (otra ? E(otra.moneda + ' ' + rddNum_(otra.monto, 2)) : '—') : rddUsd_(p.usd);
    return fila('<i class="pt ' + p.clase + '"></i>' + E(p.nombre) + '<span class="que ' + (p.estado === 'pago' ? 'pago' : p.estado === 'falta' || p.estado === 'incompleto' ? 'falta' : '') + '">' + (RDD_COMO_N_[p.estado] || '') + '</span>', v);
  }).join('');
  var mesN = ropNombreMes_(rep.dia.slice(0, 7)).replace(/ de \d+$/, ''), mesT = mesN.replace(/^./, function (c) { return c.toUpperCase(); });
  var mesH = !mes || mes.total == null ? '<div class="sin">Sin dato todavía del mes.</div>' : fila('Hasta ayer', rddUsd_(mes.total)) + fila('A este ritmo cierra en', rddUsd_(mes.proyeccion)) +
    (antes && antes.total != null ? fila(ropNombreMes_(antes.mes).replace(/ de \d+$/, '').replace(/^./, function (c) { return c.toUpperCase(); }), rddUsd_(antes.total)) : '');
  var llam = L.n == null ? '<div class="tarj"><h2>Llamadas de ayer</h2><div class="sin">Sin dato todavía: ' + E(L.sin || 'ElevenLabs no contestó') + '. No es cero.</div></div>'
    : '<div class="tarj"><h2>Llamadas de ayer <span>' + L.cortes + ' corte' + (L.cortes === 1 ? '' : 's') + '</span></h2><div class="mini"><div><b>' + L.n + '</b><span>llamadas</span></div><div><b>' + rddNum_(L.minutos, 1).replace(/,0$/, '') +
      '</b><span>minutos</span></div><div><b>' + (L.min_promedio == null ? '—' : rddNum_(L.min_promedio, 1).replace(/,0$/, '')) + '</b><span>min por llamada</span></div></div><div style="margin-top:8px">' +
      (L.fines || []).map(function (f) { return fila(E(f.k), f.n); }).join('') + fila('Duraron menos de 10 s', L.cortas_10s) + '</div>' +
      ((L.por_canal || []).length ? '<p class="nota">Por canal: ' + L.por_canal.map(function (c) { return E(c.nombre) + ' ' + c.n; }).join(' · ') + '</p>' : '') + '</div>';
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gasto y llamadas del ' + E(ropDiaMes_(rep.dia)) + '</title><style>' +
    ':root{--bg:#FAF8F6;--fg:#3E3F3F;--muted:#7A7672;--line:#E7E1D8;--panel:#fff;--suave:#F3EFEA;--k:#E9826A;--des:#6F7A8C;--ope:#C2B6A6;--mal:#C8553D}' +
    '@media(prefers-color-scheme:dark){:root{--bg:#1C1B1A;--fg:#EEE9E2;--muted:#A9A39B;--line:#3A3631;--panel:#26241F;--suave:#2F2C27}}' +
    '*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.4 Montserrat,-apple-system,system-ui,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}' +
    'main{max-width:560px;margin:0 auto;padding:20px 16px 40px}.eti{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--k);font-weight:700}.fecha{font-size:13px;color:var(--muted);margin:2px 0 0}' +
    '.gr{font-size:52px;line-height:1;margin:8px 0 2px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums}.gr small{font-size:18px;font-weight:600;color:var(--muted);margin-right:4px;letter-spacing:0}' +
    '.aviso{display:inline-block;font-size:12px;font-weight:600;color:var(--mal);background:#F8E6E1;border-radius:999px;padding:3px 10px;margin:4px 0 0}.nota{font-size:12px;color:var(--muted);margin:4px 0 0}' +
    '.tarj{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin-top:12px}' +
    '.tarj h2{margin:0 0 6px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:700;display:flex;justify-content:space-between;align-items:baseline;gap:6px}.tarj h2 span{text-transform:none;letter-spacing:0;font-weight:500}' +
    '.fil{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:4px 0;font-size:14px;border-bottom:1px dashed var(--line)}.fil:last-child{border-bottom:0}.fil b{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.que{font-size:10px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin-left:4px}.que.pago{color:var(--k)}.que.falta{color:var(--mal)}' +
    '.pt{width:8px;height:8px;border-radius:50%;display:inline-block;margin-right:6px;vertical-align:1px}.pt.alma{background:var(--k)}.pt.desarrollo{background:var(--des)}.pt.operacion{background:var(--ope)}' +
    '.hist svg{display:block;width:100%;height:96px}.ejes{display:flex;justify-content:space-between;font-size:10px;color:var(--muted);margin-top:2px}' +
    '.barra{height:10px;border-radius:999px;background:var(--suave);display:flex;overflow:hidden;margin:6px 0 4px}.barra i{display:block;height:100%}' +
    '.mini{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:6px}.mini div{background:var(--suave);border-radius:12px;padding:7px 8px}.mini b{display:block;font-size:17px;font-weight:700;font-variant-numeric:tabular-nums}.mini span{font-size:10px;color:var(--muted)}' +
    '.sin{font-size:13px;color:var(--muted);background:var(--suave);border-radius:10px;padding:8px 10px}footer{color:var(--muted);font-size:11px;margin-top:16px}' +
    '</style></head><body><main><div class="eti">Reporte del día</div><p class="fecha">' + E(fecha) + '</p>' +
    '<div class="gr"><small>US$</small>' + rddNum_(tot, 2) + '</div><p class="nota">Lo que costó todo ayer: Alma, construirla y la operación.</p>' +
    (g.total.faltan.length ? '<div class="aviso">Incompleto: sin dato de ' + E(g.total.faltan.join(' y ')) + '</div>' : '') +
    (H.length ? '<div class="tarj hist"><h2>Últimos ' + H.length + ' días <span>hueco = sin dato</span></h2><svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">' + barras + '</svg><div class="ejes"><span>' + E(rddDiaCorto_(hist[0].dia)) + '</span><span>ayer</span></div></div>' : '') +
    '<div class="tarj"><h2>' + E(mesT) + (mes && mes.total != null ? ' <span>' + mes.dias_con_dato + ' de ' + mes.dias_mes + ' días</span>' : '') + '</h2>' + mesH + '</div>' +
    '<div class="tarj"><h2>En qué se fue</h2><div class="barra">' + ks.map(function (k) { return '<i style="width:' + (tot > 0 ? 100 * g.clases[k].usd / tot : 0).toFixed(1) + '%;background:var(--' + (k === 'alma' ? 'k' : k === 'desarrollo' ? 'des' : 'ope') + ')"></i>'; }).join('') + '</div>' +
    ks.map(function (k) { return fila('<i class="pt ' + k + '"></i>' + RDD_CLASE_N_[k], claseV(k)); }).join('') + '</div>' +
    '<div class="tarj"><h2>Por proveedor</h2>' + prov + '</div>' + llam +
    (ruta && ruta.texto ? '<div class="tarj"><h2>Ruta propia y Higgsfield <span>' + ruta.dias + ' días</span></h2><p class="nota" style="font-size:14px;color:var(--fg)">' + E(ruta.texto) + '</p></div>' : '') +
    '<footer>Medido = lo que registró el Hub; prorrateado = el plan del mes ÷ los días del mes; pago único = cuenta el día de su fecha. «Sin dato» nunca es un cero.</footer></main></body></html>';
}
/* Entregar ayer: la página A con lo guardado y su entrega en Reportes (REP_FIJOS_ «gasto-dia», hoja: true, como la Operación). */
var RDD_ID_REP_ = 'gasto-dia';
function rddEntregar_(dia) {
  var D = rddFilas_().map(rddDeFila_).filter(Boolean), rep = D.filter(function (r) { return r.dia === dia; })[0]; if (!rep) return '';
  var hoy = ropDiaDe_(Date.now()), m = dia.slice(0, 7), ma = ropMasDias_(m + '-01', -1).slice(0, 7);
  var ruta = null; try { ruta = genCompararSiToca_(dia); } catch (e) { console.error('reporte del día · ruta propia: ' + e); }   // a los 30 días de la Ruta propia (generador.js)
  var html = rddHtml_(rep, rddMes_(m, D, hoy), rddMes_(ma, D, hoy), rddHistorico_(D, dia, 14), ruta);
  var nom = ropFechaLarga_(dia).replace(/^./, function (c) { return c.toUpperCase(); }), pag = repPaginaGuardar_(agPrincipal_(), 'Gasto y llamadas del ' + ropDiaMes_(dia), html, 'sistema');
  repEntregar_({ id: RDD_ID_REP_, titulo: 'Gasto y llamadas de ayer', proyecto: 'Alma app', tema: 'Gasto', pedido: 'Reporte del día (lo arma el Hub con código; Juan, 12-dic-2026)', origen: 'sistema', periodo: dia, nombre: nom }, pag);
  return pag;
}
/* ── Cuándo: aprender (cada hora) programa un disparador de una vez; el armado corre en su propia ejecución. ── */
function rddEstado_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(RDD_PROP_) || '{}') || {}; } catch (e) { return {}; } }
function rddEstadoPoner_(o) { PropertiesService.getScriptProperties().setProperty(RDD_PROP_, JSON.stringify(o)); }
/* Qué días armar (pura): ayer y los huecos desde la última fila (como mucho RDD_HUECOS_MAX_); con la hoja vacía, RDD_RELLENO_DIAS_ hacia atrás. */
function rddPorArmar_(hechos, ayer) {
  var ya = {}; (hechos || []).forEach(function (d) { ya[d] = 1; });
  var desde = ropMasDias_(ayer, -((hechos || []).length ? RDD_HUECOS_MAX_ : RDD_RELLENO_DIAS_) + 1);
  return rddDias_(desde, ayer).filter(function (d) { return !ya[d]; });
}
function rddSiToca_(ahora) {
  ahora = ahora || Date.now();
  var hoy = ropDiaDe_(ahora), est = rddEstado_();
  if (!ropToca_(hoy, Math.floor(ropHoraDe_(ahora)), est, ahora)) return false;   // las mismas reglas que el Reporte de la operación (desde las 7, RDD_HORA_ = ROP_HORA_; una vez; reintento cada hora)
  try {
    ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'reporteDia'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('reporteDia').timeBased().after(90000).create();
  } catch (e) { console.error('rddSiToca_: ' + e); return false; }
  est.prog = ahora; rddEstadoPoner_(est);
  return true;
}
/* El disparador: ayer y los días que falten. Lo que ya está hecho no se repite. */
function reporteDia() {
  try { ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'reporteDia'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); }); } catch (e) {}
  cupoCanal_('Mejoras y fondo'); cupoFuncion_('reporteDia');
  var hoy = ropDiaDe_(Date.now()), ayer = ropMasDias_(hoy, -1);
  var faltan = rddPorArmar_(rddFilas_().map(function (r) { return r.dia; }), ayer);
  if (faltan.length) rddArmar_(faltan[0], ayer, faltan);
  try { rddEntregar_(ayer); } catch (e) { console.error('reporte del día · página: ' + e); }   // la página A y su entrega en Reportes
  rddEstadoPoner_({ dia: hoy, prog: 0 });
}

/* Robot reporte_dia (solo números, nunca al repo):
     {}                         la fila de ayer, el mes y los últimos 14 días (lo guardado)
     { dia, ver: true }         calcula ese día sin guardar
     { desde, hasta }           vuelve a armar y guarda esos días (reemplaza)
     { mes: 'AAAA-MM' }         el mes con lo guardado
     { entregar: true, dia? }   arma la página A de ese día (ayer) con lo guardado y la deja en Reportes */
function rddRobot_(b) {
  b = b || {};
  var hoy = ropDiaDe_(Date.now()), ayer = ropMasDias_(hoy, -1), re = /^\d{4}-\d\d-\d\d$/;
  if (b.ver) { var d = String(b.dia || ayer); if (!re.test(d)) return { ok: false, error: 'dia: AAAA-MM-DD' }; return { ok: true, rep: rddDia_(d, rddFuentes_(d, d), Date.now()) }; }
  if (b.entregar) { var de0 = String(b.dia || ayer); if (!re.test(de0)) return { ok: false, error: 'dia: AAAA-MM-DD' }; var pg = rddEntregar_(de0); return pg ? { ok: true, dia: de0, pagina: pg } : { ok: false, error: 'Ese día no está guardado: pide primero { desde, hasta }.' }; }
  if (b.desde) {
    var de = String(b.desde), ha = String(b.hasta || ayer);
    if (!re.test(de) || !re.test(ha) || de > ha || ha > ayer) return { ok: false, error: 'desde y hasta: AAAA-MM-DD, hasta ayer como mucho' };
    var L = rddArmar_(de, ha);
    return { ok: true, armados: L.length, dias: L.map(function (r) { return { dia: r.dia, usd: r.gasto.total.usd, incompleto: r.gasto.total.incompleto, llamadas: r.llamadas.n }; }) };
  }
  var D = rddFilas_().map(rddDeFila_).filter(Boolean);
  if (b.mes) { if (!/^\d{4}-\d\d$/.test(String(b.mes))) return { ok: false, error: 'mes: AAAA-MM' }; return { ok: true, mes: rddMes_(String(b.mes), D, hoy) }; }
  return { ok: true, ayer: D.filter(function (r) { return r.dia === ayer; })[0] || null, mes: rddMes_(ayer.slice(0, 7), D, hoy), historico: rddHistorico_(D, ayer, 14), filas: D.length };
}
