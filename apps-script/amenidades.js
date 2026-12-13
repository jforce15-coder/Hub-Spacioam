/* ═══ ESTADO DE LAS AMENIDADES DE CADA EDIFICIO (Juan, 12-dic-2026) ═══════════════════════════════════════════════════════
   28-nov: un huésped alquiló por la piscina; al llegar, recepción le dijo que estaba cerrada (mantenimiento de ese día) y
   nadie le había avisado. Error nuestro: la información existía (la administración avisa) pero no estaba en ningún lado
   que Alma leyera.
   · Hoja ALMA_AMENIDADES: cada fila es un periodo de una amenidad de un edificio (piscina, gimnasio, elevadores,
     churrasquera…): estado (cerrada o abierta), desde y hasta (AAAA-MM-DD; sin «hasta», hasta nuevo aviso), la fuente
     (administración, recepción o el equipo), una nota y quién la anotó. Nada de datos de huéspedes.
   · Alma lo consulta antes de contestar: amenBloque_ va dentro de la base de conocimiento de cada propiedad
     (conocimiento_, Código.js), que leen el redactor, las consultas, la voz y la gestión de promesas.
   · Si un huésped llega en días de cierre, se le avisa ANTES de llegar: cada día (desde promesasRevisar_) las llegadas de
     hoy a 2 días con un cierre en sus fechas dejan una tarjeta para el sí de Juan con el texto listo (no hay regla de envío
     automático para esto; promTarjetaRespondida_ lo manda con su sí). Una vez por conversación y cierre.
   · Cómo se mantiene al día: (1) quien se entere se lo dice a Alma en el chat («la piscina de Brunelo cierra del 1 al 5,
     aviso de la administración») y ella usa cambiar_dato_propiedad con campo «amenidad:piscina» (agente.js); (2) el robot amenidad_poner; (3) un cierre sin
     «hasta» que lleva 7 días deja una tarjeta para Juan: «¿sigue cerrada?» (una por semana). Preguntarle a recepción por
     WhatsApp sería escribirle a un tercero: queda propuesto, sin construir, hasta el sí de Juan.
   Prueba: .github/promesas-dueno.js. Decisión 050 (docs/decisiones/050-promesas-con-dueno.md) */

var AMEN_CAB_ = ['id', 'edificio', 'amenidad', 'estado', 'desde', 'hasta', 'fuente', 'nota', 'actualizado', 'quien'];
var AMEN_FUENTES_ = { administracion: 'aviso de la administración', recepcion: 'recepción', equipo: 'el equipo' };
var AMEN_DIAS_AVISO_ = 2;        // llegadas de hoy a 2 días se revisan
var AMEN_SIN_FIN_DIAS_ = 7;      // un cierre sin «hasta» se vuelve a confirmar cada semana

function amenNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim(); }
/* El edificio de una propiedad: «Z10 - Brunelo - 705» → «brunelo»; «Brunelo» → «brunelo». */
function amenEdificio_(propiedad) {
  var p = String(propiedad || '').split(/\s+[-–·]\s+|\s*·\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
  var cand = p.length >= 3 ? p[1] : p.filter(function (x) { return !/^z(ona)?\s*\d+$/i.test(x) && !/^\d+$/.test(x) && !/^(apto|apt)\b/i.test(x); })[0] || p[0] || '';
  return amenNorm_(cand.replace(/\b(apto|apt|apartamento)\b.*$/i, '').replace(/\d{3,}.*$/, ''));
}
function amenDia_(ms) { return Utilities.formatDate(new Date(ms || Date.now()), CFG.TZ, 'yyyy-MM-dd'); }
function amenDiaMas_(dia, n) { var t = Date.parse(String(dia) + 'T12:00:00Z'); return isNaN(t) ? '' : new Date(t + n * 86400000).toISOString().slice(0, 10); }
function amenFecha_(iso) { var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Number(m[3]) + '-' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][Number(m[2]) - 1] : ''; }
function hojaAmen_() {
  var sh = hojaCrear_('ALMA_AMENIDADES', AMEN_CAB_);
  if (sh.getLastColumn() < AMEN_CAB_.length) sh.getRange(1, 1, 1, AMEN_CAB_.length).setValues([AMEN_CAB_]);
  return sh;
}
function amenFilas_() {
  var sh = hojaAmen_(), n = sh.getLastRow(); if (n < 2) return { sh: sh, filas: [] };
  var dia = function (x) { return x instanceof Date ? Utilities.formatDate(x, CFG.TZ, 'yyyy-MM-dd') : String(x == null ? '' : x).slice(0, 10); };
  return { sh: sh, filas: sh.getRange(2, 1, n - 1, AMEN_CAB_.length).getValues().map(function (v, i) {
    var o = { fila: i + 2 }; AMEN_CAB_.forEach(function (k, j) { o[k] = k === 'desde' || k === 'hasta' ? dia(v[j]) : v[j] instanceof Date ? v[j].toISOString() : String(v[j] == null ? '' : v[j]); }); return o;
  }) };
}
/* Anota un periodo. o: { edificio (o propiedad), amenidad, estado: cerrada|abierta, desde, hasta, fuente, nota, quien }. */
function amenPoner_(o) {
  o = o || {};
  var ed = amenEdificio_(o.edificio || o.propiedad), am = amenNorm_(o.amenidad), est = /^(cerrad|closed|mantenim)/i.test(String(o.estado || '')) ? 'cerrada' : /^(abiert|open|reabr)/i.test(String(o.estado || '')) ? 'abierta' : '';
  var desde = String(o.desde || amenDia_()).slice(0, 10), hasta = String(o.hasta || '').slice(0, 10), fu = amenNorm_(o.fuente);
  fu = /admin/.test(fu) ? 'administracion' : /recep/.test(fu) ? 'recepcion' : 'equipo';
  if (!ed) return { ok: false, error: 'falta el edificio' };
  if (!am) return { ok: false, error: 'falta la amenidad (piscina, gimnasio, elevadores, churrasquera…)' };
  if (!est) return { ok: false, error: 'estado: cerrada o abierta' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(desde) || (hasta && !/^\d{4}-\d{2}-\d{2}$/.test(hasta))) return { ok: false, error: 'fechas en AAAA-MM-DD' };
  if (hasta && hasta < desde) return { ok: false, error: '«hasta» es antes de «desde»' };
  var fila = { id: 'am' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), edificio: ed, amenidad: am, estado: est, desde: desde, hasta: hasta, fuente: fu,
    nota: String(o.nota || '').replace(/\s+/g, ' ').slice(0, 200), actualizado: new Date().toISOString(), quien: String(o.quien || '').slice(0, 60) };
  hojaAmen_().appendRow(AMEN_CAB_.map(function (k) { return fila[k]; }));
  return { ok: true, id: fila.id, edificio: ed, amenidad: am, estado: est, desde: desde, hasta: hasta || 'hasta nuevo aviso', fuente: AMEN_FUENTES_[fu] };
}
/* Los cierres de un edificio que tocan [desde, hasta]: una apertura anotada después corta el cierre desde su fecha.
   → [{ amenidad, desde, hasta ('' = sin fin), fuente, nota, id }] */
function amenCierres_(propiedad, desde, hasta, filas) {
  var ed = amenEdificio_(propiedad); if (!ed) return [];
  var l = (filas || amenFilas_().filas).filter(function (f) { return f.edificio === ed; });
  desde = desde || amenDia_(); hasta = hasta || desde;
  var out = [];
  l.forEach(function (c, ic) {
    if (c.estado !== 'cerrada') return;
    var fin = c.hasta;
    l.forEach(function (a, ia) {   // reabrió antes (anotado después del cierre: más abajo en la hoja)
      if (ia > ic && a.estado === 'abierta' && a.amenidad === c.amenidad && a.desde >= c.desde && (!fin || a.desde <= fin)) fin = amenDiaMas_(a.desde, -1);
    });
    if (fin && fin < c.desde) return;
    if (c.desde <= hasta && (!fin || fin >= desde)) out.push({ id: c.id, amenidad: c.amenidad, desde: c.desde, hasta: fin, fuente: AMEN_FUENTES_[c.fuente] || c.fuente, nota: c.nota });
  });
  return out;
}
/* Lo que lee Alma antes de contestar (dentro de la base de conocimiento): los cierres de hoy a 14 días. '' si no hay. */
function amenBloque_(propiedad, desde, hasta) {
  var hoy = amenDia_(), c = [];
  try { c = amenCierres_(propiedad, desde || hoy, hasta || amenDiaMas_(hoy, 14)); } catch (e) { return ''; }
  if (!c.length) return '';
  return '## Estado de las amenidades del edificio (manda sobre la ficha y lo demás de esta base)\n' + c.map(function (x) {
    return '· ' + x.amenidad.charAt(0).toUpperCase() + x.amenidad.slice(1) + ': CERRADA ' + (x.desde <= hoy ? 'desde el ' + amenFecha_(x.desde) : 'del ' + amenFecha_(x.desde)) + (x.hasta ? ' hasta el ' + amenFecha_(x.hasta) + ' (' + x.hasta + ')' : ' hasta nuevo aviso') + ' · fuente: ' + x.fuente + (x.nota ? ' · ' + x.nota : '');
  }).join('\n') + '\nSi el huésped pregunta por ella o va a estar esos días, díselo sin rodeos. Nunca digas que está abierta en esas fechas.';
}
function amenVer_(edificio) {
  var ed = amenEdificio_(edificio), hoy = amenDia_(), d = amenFilas_();
  var c = amenCierres_(ed, hoy, amenDiaMas_(hoy, 60), d.filas);
  return { ok: true, edificio: ed, cierres: c.map(function (x) { return { amenidad: x.amenidad, desde: x.desde, hasta: x.hasta || 'hasta nuevo aviso', fuente: x.fuente, nota: x.nota }; }),
    anotadas: d.filas.filter(function (f) { return !ed || f.edificio === ed; }).slice(-15).map(function (f) { return { amenidad: f.amenidad, estado: f.estado, desde: f.desde, hasta: f.hasta, fuente: AMEN_FUENTES_[f.fuente] || f.fuente, quien: f.quien }; }) };
}

/* ── Antes de llegar: una tarjeta por llegada con un cierre en sus fechas, para el sí de Juan. Una vez al día. ── */
function amenAvisosLlegada_(o) {
  o = o || {}; var P = PropertiesService.getScriptProperties(), ahora = o.ahora || Date.now(), hoy = amenDia_(ahora);
  if (!o.forzar && P.getProperty('AMEN_REVISION_DIA') === hoy) return null;
  P.setProperty('AMEN_REVISION_DIA', hoy);
  var d = amenFilas_(); if (!d.filas.length) return { avisos: 0 };
  var hechos = {}; try { hechos = JSON.parse(P.getProperty('AMEN_AVISADOS') || '{}') || {}; } catch (e) {}
  Object.keys(hechos).forEach(function (k) { if (ahora - Number(hechos[k]) > 40 * 86400000) delete hechos[k]; });
  var adm = chatPrincipal_(); if (!adm) return { avisos: 0 };
  var llegadas = amenLlegadas_(hoy, amenDiaMas_(hoy, AMEN_DIAS_AVISO_)), n = 0;
  llegadas.forEach(function (r) {
    amenCierres_(r.propiedad, r.checkin, amenDiaMas_(r.checkout || r.checkin, -1) || r.checkin, d.filas).forEach(function (c) {
      var k = r.conv + '|' + c.id; if (hechos[k]) return;
      var texto = amenTextoAviso_(c, r);
      var tarjeta = { tipo: 'pregunta', esfera: '', subcategoria: 'Huéspedes', opciones: ['Sí, mándalo', 'No'], envio: { conv: r.conv, ids: [], propiedad: r.propiedad, huesped: r.huesped, propuesta: texto, falta: '', amenidad: k } };
      pendCrear_(adm, { tipo: 'atencion', area: 'proposito', proyecto: 'Spacio AM', titulo: 'Avisar antes de llegar · ' + c.amenidad + ' cerrada · ' + r.propiedad,
        resumen: (r.huesped || 'Un huésped') + ' llega el ' + amenFecha_(r.checkin) + ' y la ' + c.amenidad + ' está cerrada en sus fechas. ¿Le aviso con este texto?', importancia: 2, tarjeta: tarjeta,
        acciones: [{ texto: 'Abrir la conversación', url: decEnlace_(r.conv) }] }, { origen: 'amenidad', detalle: 'Texto propuesto (sale con tu sí):\n«' + texto + '»\n\nFuente del cierre: ' + c.fuente + (c.nota ? ' · ' + c.nota : ''), push: false });
      hechos[k] = ahora; n++;
    });
  });
  /* Un cierre sin «hasta» que lleva una semana: ¿sigue? (una tarjeta por semana y cierre). */
  d.filas.filter(function (f) { return f.estado === 'cerrada' && !f.hasta && f.desde && f.desde <= amenDiaMas_(hoy, -AMEN_SIN_FIN_DIAS_); }).forEach(function (f) {
    var k = 'sigue|' + f.id + '|' + Math.floor(ahora / (7 * 86400000)); if (hechos[k]) return;
    if (!amenCierres_(f.edificio, hoy, hoy, d.filas).some(function (c) { return c.id === f.id; })) return;   // ya reabrió
    pendCrear_(adm, { tipo: 'atencion', area: 'proposito', proyecto: 'Spacio AM', titulo: '¿Sigue cerrada? · ' + f.amenidad + ' de ' + f.edificio,
      resumen: 'La ' + f.amenidad + ' de ' + f.edificio + ' está cerrada desde el ' + amenFecha_(f.desde) + ' sin fecha de fin. ¿Sigue cerrada?', importancia: 2,
      tarjeta: { tipo: 'pregunta', esfera: '', subcategoria: 'Huéspedes', opciones: ['Sigue cerrada', 'Ya abrió'], amenidad_id: f.id } }, { origen: 'amenidad', detalle: 'Fuente: ' + (AMEN_FUENTES_[f.fuente] || f.fuente) + (f.nota ? ' · ' + f.nota : ''), push: false });
    hechos[k] = ahora; n++;
  });
  P.setProperty('AMEN_AVISADOS', JSON.stringify(hechos));
  return { avisos: n };
}
/* Las llegadas de [desde, hasta] según la bandeja (reservas, no consultas ni WhatsApp). */
function amenLlegadas_(desde, hasta) {
  var out = [];
  try {
    var sh = ssAlma_().getSheetByName('ALMA_INBOX'); if (!sh || sh.getLastRow() < 2) return out;
    var i = function (k) { return INBOX_CAB_.indexOf(k); }, dia = function (x) { return x instanceof Date ? Utilities.formatDate(x, CFG.TZ, 'yyyy-MM-dd') : String(x || '').slice(0, 10); };
    sh.getRange(2, 1, sh.getLastRow() - 1, INBOX_CAB_.length).getValues().forEach(function (v) {
      var conv = String(v[0] || ''), ci = dia(v[i('checkin')]);
      if (!conv || /^(wa|op|inq|mail|llamada|ig|fb):/.test(conv) || /consulta|inquiry/i.test(String(v[i('tipo')])) || !/^\d{4}-\d{2}-\d{2}$/.test(ci) || ci < desde || ci > hasta) return;
      out.push({ conv: conv, propiedad: String(v[i('propiedad')] || ''), huesped: String(v[i('huesped')] || '').split(/\s+/)[0], checkin: ci, checkout: dia(v[i('checkout')]) });
    });
  } catch (e) { console.error('amenLlegadas_: ' + e); }
  return out;
}
function amenTextoAviso_(c, r) {
  var nom = String(r.huesped || '').trim();
  return 'Hola' + (nom ? ' ' + nom : '') + ', te saluda Alma.\n\nAntes de tu llegada te aviso que la ' + c.amenidad + ' del edificio va a estar cerrada ' +
    (c.hasta ? 'del ' + amenFecha_(c.desde) + ' al ' + amenFecha_(c.hasta) : 'desde el ' + amenFecha_(c.desde) + ' hasta nuevo aviso') + ' (' + c.fuente + ').' +
    '\n\nLo demás de tu estadía sigue igual. Gracias por tu comprensión.';
}
/* La respuesta de Juan a «¿Sigue cerrada?» (desde pendResponder_). → respuesta o null si no es de este tipo. */
function amenTarjetaRespondida_(ses, adm, x, texto) {
  var tj = null; try { tj = JSON.parse(String(x.tarjeta || 'null')); } catch (e) {}
  if (!tj || !tj.amenidad_id) return null;
  var f = amenFilas_().filas.filter(function (r) { return r.id === tj.amenidad_id; })[0];
  try { pendResolver_(ses, x.id); } catch (e) {}
  if (!f) return { ok: true, a: 'alma', respuesta: 'Ya no encuentro ese cierre.' };
  if (/abri|abierta|reabri|ya funciona/i.test(String(texto))) { amenPoner_({ edificio: f.edificio, amenidad: f.amenidad, estado: 'abierta', desde: amenDia_(), fuente: 'equipo', quien: String(adm && adm.nombre || 'Juan') }); return { ok: true, a: 'alma', respuesta: 'Anotado: la ' + f.amenidad + ' de ' + f.edificio + ' ya abrió.' }; }
  return { ok: true, a: 'alma', respuesta: 'Anotado: sigue cerrada. Te vuelvo a preguntar en una semana.' };
}
