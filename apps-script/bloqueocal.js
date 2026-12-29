/* ═══ BLOQUEO DE CALENDARIO (Juan, 13-dic-2026, pedido pc1797192138474, #1680) ══════════════════════════════════════════
   Juan: «Habilitar a Los 4 Fantásticos para que trabajen en Hospitable y bloqueen el calendario de todas las fechas
   disponibles a partir de hoy en todos los apartamentos del edificio Mónaco por la transición de venta.»
   Decisión 057 (docs/decisiones/057-bloqueo-calendario-con-si.md): bloqueo de calendario con un sí.
     · Los 4 PREPARAN el bloqueo (el Navegador, herramienta bloquear_calendario: cuatrolanzar.js) y queda como UNA propuesta
       en «Decidir» (ALMA_AG_PROPUESTAS) con cuántas noches y apartamentos. Hospitable se toca solo con el sí del
       administrador principal (agDecidir_ → agEjecutar_ → bcalEjecutar_ con CONSULTA_APROBADA_). Hora loca no salta el sí.
     · Solo las noches LIBRES, desde hoy (hora de Guatemala) hasta BCAL_DIAS_ (2 años, lo más largo que abren las
       plataformas). Lo reservado o ya bloqueado no se toca. Nunca se escribe precio ni estadía mínima: solo available:false.
     · Cada noche bloqueada queda anotada en ALMA_CAL_BLOQUEOS (una fila por apartamento, con sus rangos) para poder
       desbloquear exacto después (desbloquear no está aquí todavía).
     · Si Hospitable no acepta el PRIMER envío, se detiene ahí: un formato malo no deja nada a medias.
     · Guardia de tiempo: pasados BCAL_TIEMPO_MS_ guarda lo que falta y sigue sola en 1 min (bcalSeguir).
   Escritura: PUT /properties/{uuid}/calendar de Hospitable Public API v2 con {"dates":[{"date","available":false}]}.
   Check con dobles: .github/bloqueo-calendario.js. */

var BCAL_DIAS_ = 730, BCAL_TRAMO_ = 90, BCAL_HOJA_ = 'ALMA_CAL_BLOQUEOS';
var BCAL_CAB_ = ['ts', 'por', 'edificio', 'propiedad', 'prop_id', 'desde', 'hasta', 'noches', 'fechas', 'motivo', 'estado'];
var BCAL_TIEMPO_MS_ = 240000, BCAL_PROP_ = 'BCAL_SIGUE', BCAL_FN_ = 'bcalSeguir';

/* ── Lo puro (sin red) ── */
function bcalNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
function bcalFecha_(t) { return /^\d{4}-\d{2}-\d{2}$/.test(String(t || '')) ? String(t) : ''; }
function bcalSumar_(ymd, n) { var d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function bcalHoy_() { return Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd'); }
/* Las propiedades de un edificio: por la parte «edificio» del nombre («Z10 - Monaco - D4»); si ninguna, las que tienen la
   palabra completa en el nombre. */
function bcalDelEdificio_(catalogo, edificio) {
  var ed = bcalNorm_(edificio); if (ed.length < 3) return [];
  var L = (catalogo || []).filter(function (p) { return p && p.id && bcalNorm_(calpPartes_(p.nombre).edificio) === ed; });
  if (L.length) return L;
  var re = new RegExp('(^|[^a-z0-9])' + ed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)');
  return (catalogo || []).filter(function (p) { return p && p.id && re.test(bcalNorm_(p.nombre)); });
}
function bcalEdificios_(catalogo) {
  var v = {}; (catalogo || []).forEach(function (p) { var e = calpPartes_(p.nombre).edificio; if (e) v[e] = 1; });
  return Object.keys(v).sort();
}
/* Tramos de fechas [ini, fin] (inclusivos) desde «desde», «dias» días en total, de «tramo» días cada uno. */
function bcalTramos_(desde, dias, tramo) {
  var out = [], i = 0; tramo = Math.max(1, tramo || BCAL_TRAMO_);
  while (i < dias) { var n = Math.min(tramo, dias - i); out.push({ ini: bcalSumar_(desde, i), fin: bcalSumar_(desde, i + n - 1) }); i += n; }
  return out;
}
/* Las fechas libres de una lectura del calendario (días crudos de Hospitable), desde hoy y hasta «hasta». */
function bcalLibres_(dias, hoy, hasta) {
  return (dias || []).map(calpDia_).filter(function (d) { return d.fecha && d.libre === true && d.fecha >= hoy && (!hasta || d.fecha <= hasta); })
    .map(function (d) { return d.fecha; }).sort();
}
/* «2026-12-13..2026-12-20, 2027-01-02»: los rangos seguidos, cortos (para la hoja; máx. 2000 letras). */
function bcalRangos_(fechas) {
  var F = (fechas || []).slice().sort(), out = [], ini = '', ant = '';
  F.forEach(function (f) {
    if (ini && bcalSumar_(ant, 1) === f) { ant = f; return; }
    if (ini) out.push(ini === ant ? ini : ini + '..' + ant);
    ini = ant = f;
  });
  if (ini) out.push(ini === ant ? ini : ini + '..' + ant);
  var t = out.join(', ');
  return t.length > 2000 ? t.slice(0, 1990) + '… (+)' : t;
}
function bcalCuerpo_(fechas) { return { dates: (fechas || []).map(function (d) { return { date: d, available: false }; }) }; }
function bcalDias_(r) { var cd = (r && r.json && r.json.data) || {}; return Array.isArray(cd) ? cd : (cd.days || []); }

/* ── Leer (no escribe): cuántas noches libres se bloquearían. Lo usan el Navegador y el robot (calendario_bloqueo_seco). ── */
function bcalPreparar_(edificio, desde) {
  var hoy = bcalHoy_(); desde = bcalFecha_(desde) && desde >= hoy ? desde : hoy;
  var hasta = bcalSumar_(desde, BCAL_DIAS_ - 1), cat = calpCatalogo_(), props = bcalDelEdificio_(cat, edificio);
  if (!props.length) return { ok: false, error: 'No encontré apartamentos del edificio ' + String(edificio || '') + '. Edificios: ' + bcalEdificios_(cat).join(', ') };
  var total = 0, lista = props.map(function (p) {
    var n = 0, err = '';
    bcalTramos_(desde, BCAL_DIAS_, BCAL_TRAMO_).forEach(function (t) {
      if (err) return;
      var r = hosp_('get', '/properties/' + p.id + '/calendar?start_date=' + t.ini + '&end_date=' + t.fin);
      if (r.code !== 200) { err = 'Hospitable respondió ' + r.code; return; }
      n += bcalLibres_(bcalDias_(r), hoy, hasta).length;
    });
    total += n;
    return err ? { nombre: p.nombre, id: p.id, noches: n, error: err } : { nombre: p.nombre, id: p.id, noches: n };
  });
  return { ok: true, edificio: String(edificio || ''), desde: desde, hasta: hasta, propiedades: lista, total: total };
}

/* ── Ejecutar (con el sí de Juan): agDecidir_ → agEjecutar_('bloquear_calendario') ── */
function bcalEjecutar_(adm, inp, ctx) {
  inp = inp || {};
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal bloquea calendarios.' };
  if (!CONSULTA_APROBADA_) return { ok: false, falta_confirmar: true, error: 'Bloquear un calendario necesita el sí de Juan (propuesta).' };
  var hoy = bcalHoy_(), desde = bcalFecha_(inp.desde) && inp.desde >= hoy ? String(inp.desde) : hoy;   // aprobado días después: desde hoy
  var props = bcalDelEdificio_(calpCatalogo_(), inp.edificio);
  if (!props.length) return { ok: false, error: 'No encontré apartamentos del edificio ' + String(inp.edificio || '') + '.' };
  return bcalCorrer_({ edificio: String(inp.edificio || ''), desde: desde, motivo: String(inp.motivo || ''), por: (adm && adm.email) || '',
    pendientes: props.map(function (p) { return { id: p.id, nombre: p.nombre }; }), noches: 0, hechas: 0, revisar: [], primero: true });
}
/* Recorre las propiedades pendientes; con la guardia de tiempo agotada guarda lo que falta y sigue en 1 min. */
function bcalCorrer_(st) {
  var t0 = Date.now(), hoy = bcalHoy_(), desde = st.desde < hoy ? hoy : st.desde, hasta = bcalSumar_(desde, BCAL_DIAS_ - 1);
  var sh = hojaCrear_(BCAL_HOJA_, BCAL_CAB_);
  while (st.pendientes.length) {
    if (Date.now() - t0 > BCAL_TIEMPO_MS_) { bcalProgramar_(st); return { ok: true, propiedades: st.hechas, noches: st.noches, revisar: st.revisar, sigue: true }; }
    var p = st.pendientes[0], fechas = [], err = '';
    bcalTramos_(desde, BCAL_DIAS_, BCAL_TRAMO_).forEach(function (t) {
      if (err) return;
      var r = hosp_('get', '/properties/' + p.id + '/calendar?start_date=' + t.ini + '&end_date=' + t.fin);
      if (r.code !== 200) { err = 'Hospitable respondió ' + r.code + ' al leer'; return; }
      var libres = bcalLibres_(bcalDias_(r), hoy, hasta); if (!libres.length) return;
      var w = hosp_('put', '/properties/' + p.id + '/calendar', bcalCuerpo_(libres));
      if (!(w.code >= 200 && w.code < 300)) { err = 'Hospitable no aceptó el bloqueo (código ' + w.code + '): ' + String(w.error || (w.json && (w.json.message || JSON.stringify(w.json.errors || ''))) || '').slice(0, 200); return; }
      st.primero = false; fechas = fechas.concat(libres);
    });
    /* El primer envío de la corrida rechazado: se detiene ahí, sin seguir con las demás. */
    if (err && st.primero) {
      sh.appendRow(celdaSegura_([new Date().toISOString(), st.por, st.edificio, p.nombre, p.id, desde, hasta, 0, '', st.motivo, 'error']));
      bcalLimpiar_(); return { ok: false, error: err, propiedades: st.hechas, noches: st.noches };
    }
    var estado = err ? 'error' : 'bloqueado';
    if (!err && fechas.length) {   // comprobar: relee el primer tramo y mira que lo enviado ya no esté libre
      var t1 = bcalTramos_(desde, BCAL_DIAS_, BCAL_TRAMO_)[0], rr = hosp_('get', '/properties/' + p.id + '/calendar?start_date=' + t1.ini + '&end_date=' + t1.fin);
      var siguen = rr.code === 200 ? bcalLibres_(bcalDias_(rr), hoy, hasta).filter(function (f) { return fechas.indexOf(f) >= 0; }) : ['?'];
      if (siguen.length) { estado = 'revisar'; st.revisar.push(p.nombre); }
    }
    if (err) st.revisar.push(p.nombre);
    sh.appendRow(celdaSegura_([new Date().toISOString(), st.por, st.edificio, p.nombre, p.id, desde, hasta, fechas.length, bcalRangos_(fechas), st.motivo, estado]));
    st.noches += fechas.length; st.hechas++; st.pendientes.shift();
  }
  bcalLimpiar_();
  return { ok: true, propiedades: st.hechas, noches: st.noches, revisar: st.revisar, sigue: false };
}
function bcalProgramar_(st) {
  PropertiesService.getScriptProperties().setProperty(BCAL_PROP_, JSON.stringify(st));
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === BCAL_FN_) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger(BCAL_FN_).timeBased().after(60000).create();
}
function bcalLimpiar_() {
  PropertiesService.getScriptProperties().deleteProperty(BCAL_PROP_);
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === BCAL_FN_) ScriptApp.deleteTrigger(t); });
}
/* El disparador de un solo uso: sigue con lo que faltó (ya tenía el sí de Juan). */
function bcalSeguir() {
  var raw = PropertiesService.getScriptProperties().getProperty(BCAL_PROP_);
  if (!raw) { bcalLimpiar_(); return; }
  var st; try { st = JSON.parse(raw); } catch (e) { bcalLimpiar_(); return; }
  CONSULTA_APROBADA_ = true;
  try { bcalCorrer_(st); } catch (e) { console.error('bcalSeguir: ' + e); } finally { CONSULTA_APROBADA_ = false; }
}
