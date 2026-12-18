/* ═══ RESEÑAS DE HUÉSPEDES (Airbnb y Booking, guardadas en Epi) ═══════════════════════════════════════════════════════
   Juan, 10-dic-2026 (pedido pc1796915773427, #1524): la reseña negativa de Bonadiez 1001 nunca le llegó. Epi guarda las
   reseñas que manda Hospitable (webhook review.created → hoja Reviews; getHeavy las devuelve), pero nada le avisaba a Juan
   y Alma no tenía cómo leerlas (solo la pantalla Reviews del Hub).
   · ver_resenas (agente.js): Alma las lee a demanda; con analizar da el reporte de una negativa y su apelación
     (hubApelacion_, el mismo análisis de la pantalla Reviews).
   · Aviso de reseña negativa (resenasNegativasAvisar_, desde aprender() cada hora): una reseña de 3 ★ o menos de los
     últimos 14 días → reporte a Juan en el chat, notificación y un WhatsApp corto. Una sola vez por reseña
     (Propiedad RESENAS_AVISADAS), máximo 3 por corrida.
   · Claudio las lee con el lector de su pedido: datos.resenas (datosclaudio.js).
   Reseñas difíciles (Juan, 10 y 12-dic-2026, #1878):
   1) Reseña difícil = nota TOTAL de 3 ★ o menos (no por categoría).
   2) El análisis sale el día que llega (el aviso de arriba), ahora con su plan de acción (Epi o proveedor) y el tope de
      gasto: 5 % del ingreso bruto mensual promedio de los últimos 3 meses de la propiedad en Mi (resenaPlan_). El plan
      solo se propone: nada se agenda ni se le escribe a un proveedor sin el sí de Juan.
   3) A los 10 días de publicada, Alma le propone a Juan la respuesta pública en tono general (resenasRespuestaProponer_)
      y la publica solo con su «publícala» (ver_resenas con responder: true). Nunca se publica sola.
   4) El reporte para el socio (ver_resenas con para_socio) se lo da a Juan solo cuando él lo pide; nunca sale solo.
   Decisión 113 (docs/decisiones/113-resenas-dificiles.md) */
var RESENAS_CACHE_ = 'resenas_v1';
var RESENAS_CAMPOS_ = ['id', 'propiedad', 'platform', 'guest', 'checkIn', 'reviewedAt', 'ratingGeneral', 'ratingLimpieza', 'exactitud', 'llegada', 'comunicacion', 'ubicacion', 'valor', 'comentario'];
var RESENAS_RESP_DIAS_ = 10;    // días desde reviewedAt en que se propone la respuesta pública (Juan, 12-dic-2026)
var RESENAS_RESP_HASTA_ = 25;   // después de esto no se propone: Airbnb cierra el plazo
var RESENAS_TOPE_ = 0.05;       // tope del plan de acción: 5 % de los ingresos de la propiedad (Juan, 10-dic-2026)
var RESENAS_TONO_ = 'Tono general (Juan, 10-dic-2026): agradece, reconoce sin discutir ni culpar y di en una frase que el equipo ya trabajó en mejorar. Sin detalles del caso, sin nombres del equipo, sin montos ni fechas, sin datos del huésped más allá de su nombre.';
var RESENAS_CATS_ = { limpieza: 'ratingLimpieza', exactitud: 'exactitud', llegada: 'llegada', comunicacion: 'comunicacion', ubicacion: 'ubicacion', valor: 'valor' };

/* Las reseñas de Epi (10 min en caché). Lanza si Epi falla. */
function resenasLeer_() {
  var cache = CacheService.getScriptCache(), c = cache.get(RESENAS_CACHE_);
  if (c) { try { return JSON.parse(c); } catch (e) {} }
  var j = epiPost_('getHeavy', {}), d = j.data || j, l = lista_(d.reviews);
  var out = l.filter(function (r) { return r; }).map(function (r) {
    var o = {}; RESENAS_CAMPOS_.forEach(function (k) { if (r[k] != null && r[k] !== '') o[k] = k === 'comentario' ? String(r[k]).slice(0, 1500) : r[k]; }); return o;
  });
  var txt = JSON.stringify(out);
  if (txt.length > 95000) {
    var rec = out.slice().sort(function (a, b) { return resenaFecha_(b) < resenaFecha_(a) ? -1 : resenaFecha_(b) > resenaFecha_(a) ? 1 : 0; }).slice(0, 400);
    txt = JSON.stringify(rec);
  }
  try { cache.put(RESENAS_CACHE_, txt, 600); } catch (e) { console.warn('resenas caché: ' + e); }
  return out;
}

/* La calificación general: la de la reseña o el promedio de sus categorías (como rv2Vals en index.html). */
function resenaGeneral_(r) {
  var g = parseFloat(r && r.ratingGeneral); if (!isNaN(g)) return g;
  var v = Object.keys(RESENAS_CATS_).map(function (k) { return parseFloat(r && r[RESENAS_CATS_[k]]); }).filter(function (x) { return !isNaN(x); });
  return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null;
}
function resenaFecha_(r) { return String((r && (r.reviewedAt || r.checkIn)) || '').slice(0, 10); }
function resenaNorm_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim(); }
/* Cada palabra de la consulta está en el texto («bonadiez 1001» ↔ «Z15 - Bonadiez - 1001»). */
function resenaCoincide_(texto, consulta) {
  var t = ' ' + resenaNorm_(texto) + ' ', q = resenaNorm_(consulta); if (!q) return true;
  return q.split(' ').every(function (w) { return t.indexOf(w) >= 0; });
}
function resenaDesde_(dias) { return Utilities.formatDate(new Date(ahora_().getTime() - dias * 864e5), CFG.TZ, 'yyyy-MM-dd'); }

/* Una reseña como la ve Alma. */
function resenaVista_(r) {
  var g = resenaGeneral_(r), cats = {};
  Object.keys(RESENAS_CATS_).forEach(function (k) { var x = parseFloat(r[RESENAS_CATS_[k]]); if (!isNaN(x)) cats[k] = x; });
  return { id: r.id, propiedad: String(r.propiedad || ''), plataforma: String(r.platform || ''), huesped: String(r.guest || ''), check_in: String(r.checkIn || '').slice(0, 10),
    fecha: resenaFecha_(r), estrellas: g == null ? null : Math.round(g * 10) / 10, categorias: cats, comentario: String(r.comentario || '') };
}
function resenaApelar_(v, contexto) {
  var c = v.categorias || {};
  var a = hubApelacion_({ huesped: v.huesped, plataforma: v.plataforma, listing: v.propiedad, check_in: v.check_in, general: v.estrellas, limpieza: c.limpieza, comentario: v.comentario }, contexto || '');
  return a && a.ok ? a.data : { error: (a && a.error) || 'sin respuesta' };
}

/* Herramienta ver_resenas. inp: propiedad, huesped, max_estrellas, dias (30; máx. 365), analizar, contexto. */
function verResenas_(adm, inp) {
  if (!adm) return { ok: false, error: 'Solo administradores.' };
  inp = inp || {};
  var dias = Math.min(365, Math.max(1, parseInt(inp.dias, 10) || 30)), max = parseFloat(inp.max_estrellas), todas;
  try { todas = resenasLeer_(); }
  catch (e) { return { ok: false, error: 'No pude leer las reseñas de Epi (' + (e && e.message || e) + '). Dilo así; no inventes.' }; }
  var desde = resenaDesde_(dias);
  var l = todas.filter(function (r) {
    if (resenaFecha_(r) < desde) return false;
    if (inp.propiedad && !resenaCoincide_(r.propiedad, inp.propiedad)) return false;
    if (inp.huesped && !resenaCoincide_(r.guest, inp.huesped)) return false;
    if (!isNaN(max)) { var g = resenaGeneral_(r); if (g == null || g > max) return false; }
    return true;
  }).sort(function (a, b) { return resenaFecha_(b) < resenaFecha_(a) ? -1 : resenaFecha_(b) > resenaFecha_(a) ? 1 : 0; }).slice(0, 8).map(resenaVista_);
  if (!l.length) {
    var out = { ok: true, resenas: [], nota: 'No hay reseñas que coincidan en los últimos ' + dias + ' días. Dilo así; no inventes.' };
    if (inp.propiedad) {
      var pal = resenaNorm_(inp.propiedad).split(' ').filter(function (w) { return w.length > 1; }), vistos = [];
      todas.forEach(function (r) {
        var p = String(r.propiedad || ''); if (!p || vistos.indexOf(p) >= 0 || vistos.length >= 5) return;
        var n = ' ' + resenaNorm_(p) + ' '; if (pal.some(function (w) { return n.indexOf(' ' + w + ' ') >= 0; })) vistos.push(p);
      });
      out.propiedades_parecidas = vistos;
    }
    return out;
  }
  var res = { ok: true, resenas: l };
  if (inp.analizar === true || inp.analizar === 'true') {
    var apel; try { apel = resenaApelar_(l[0], inp.contexto); } catch (e) { apel = { error: String(e && e.message || e) }; }
    res.reporte = { resena: l[0], apelacion: apel };
    res.nota = 'Este es el reporte: di las estrellas, lo que molestó, si la apelación es viable y por qué. El mensaje para Airbnb es apelacion.mensaje (en inglés): ofrécelo, no lo leas entero en voz.';
  }
  if (inp.para_socio === true || inp.para_socio === 'true') {   // Juan, 10-dic-2026: solo cuando él lo pide, y se lo da a él
    res.reporte_socio = resenaSocioTexto_(l[0]);
    res.nota_socio = 'Dáselo a Juan para que él lo reenvíe si quiere. Nunca se lo mandes tú al socio (Juan, 10-dic-2026).';
  }
  return res;
}

/* El reporte en texto simple (chat, notificación). */
function resenaReporteTexto_(v, apel, plan) {
  var nom = { limpieza: 'limpieza', exactitud: 'exactitud', llegada: 'llegada', comunicacion: 'comunicación', ubicacion: 'ubicación', valor: 'valor' };
  var t = ['Reseña de ' + v.estrellas + ' ★ en ' + v.propiedad + (v.plataforma ? ' (' + v.plataforma + ')' : '')];
  if (v.huesped) t.push('Huésped: ' + v.huesped);
  if (v.check_in) t.push('Check-in: ' + v.check_in);
  var cs = Object.keys(v.categorias || {}).map(function (k) { return nom[k] + ' ' + v.categorias[k]; });
  if (cs.length) t.push('Calificaciones: ' + cs.join(', '));
  if (v.comentario) t.push('Lo que escribió: "' + String(v.comentario).slice(0, 700) + '"');
  if (!apel || apel.error) t.push('No pude analizar la apelación: ' + ((apel && apel.error) || 'sin respuesta') + '.');
  else {
    t.push(apel.viable ? 'Apelación: viable' + (apel.probabilidad ? ' (probabilidad ' + apel.probabilidad + ')' : '') : 'Apelación: no es viable');
    if (apel.resumen) t.push(String(apel.resumen));
    (apel.razones || []).forEach(function (r) { if (r) t.push('• ' + (r.politica || '') + ': ' + (r.porque || '')); });
    if (apel.falta) t.push('Falta: ' + (Array.isArray(apel.falta) ? apel.falta.join(', ') : apel.falta));
    if (apel.mensaje) t.push('El mensaje para Airbnb está listo: pídemelo y te lo paso.');
  }
  if (plan && plan.acciones && plan.acciones.length) {
    t.push('Plan de acción:');
    plan.acciones.forEach(function (a) { t.push('• ' + a.que + ' (' + a.con + ')'); });
    t.push(plan.tope_texto);
    t.push('Dime «hazlo» y lo agendo en Epi; a proveedores no les escribo sin tu sí.');
  }
  return t.join('\n');
}

var RESENAS_NOM_ = { limpieza: 'limpieza', exactitud: 'exactitud', llegada: 'llegada', comunicacion: 'comunicación', ubicacion: 'ubicación', valor: 'valor' };
var RESENAS_ACCION_ = {
  limpieza: { que: 'Repaso de limpieza profunda con el técnico de limpieza', con: 'Epi' },
  exactitud: { que: 'Revisar el anuncio y las fotos contra el apartamento', con: 'anuncio' },
  llegada: { que: 'Revisar instrucciones y código de llegada, y prueba de llegada', con: 'Epi' },
  comunicacion: { que: 'Revisar tiempos de respuesta del equipo en esa estadía', con: 'equipo' },
  ubicacion: { que: 'Aclarar la ubicación y el entorno en el anuncio', con: 'anuncio' },
  valor: { que: 'Revisar precio y lo que incluye; si falta algo, cotizarlo con un proveedor', con: 'proveedor' }
};

/* Tope del plan de acción: 5 % del ingreso bruto mensual promedio de los últimos 3 meses de la propiedad en Mi.
   null si la hoja falla o no tiene la propiedad (nunca se inventa). */
function resenaTope_(propiedad) {
  try {
    var q = rmesClaveProp_(propiedad); if (!q) return null;
    var filas = rmesFilas_() || [];
    var de = filas.filter(function (f) { return rmesClaveProp_(f.prop) === q; });
    if (!de.length) de = filas.filter(function (f) { var k = rmesClaveProp_(f.prop); return k && (k.indexOf(q) >= 0 || q.indexOf(k) >= 0); });
    if (!de.length) return null;
    var meses = [];
    de.forEach(function (f) { if (meses.indexOf(f.mes) < 0) meses.push(f.mes); });
    meses = meses.sort().slice(-3);
    var suma = 0; meses.forEach(function (m) { var x = rmesMes_(de, m); suma += x ? x.bruto : 0; });
    var prom = suma / meses.length;
    return { tope: Math.round(prom * RESENAS_TOPE_), base: prom, meses: meses };
  } catch (e) { console.warn('resenaTope_: ' + e); return null; }
}

/* Plan de acción de una reseña difícil (sin modelo): una acción por categoría de 3 ★ o menos, con su tope. Solo propone. */
function resenaPlan_(v, apel) {
  var c = (v && v.categorias) || {}, acciones = [];
  Object.keys(RESENAS_ACCION_).forEach(function (k) { if (c[k] != null && c[k] <= 3) acciones.push({ que: RESENAS_ACCION_[k].que, con: RESENAS_ACCION_[k].con, categoria: k }); });
  if (!acciones.length) acciones.push({ que: 'Revisar con el equipo lo que dice el comentario', con: 'equipo' });
  var t = resenaTope_(v && v.propiedad);
  return { acciones: acciones, tope: t ? t.tope : null,
    tope_texto: t ? 'Hasta US$ ' + t.tope + ' (5 % del ingreso bruto mensual promedio de ' + t.meses.join(', ') + ')' : 'Sin ingresos en el reporte de Mi: pregúntale a Juan el tope' };
}

/* Reporte para el socio dueño: sin el nombre del huésped, sin el comentario literal y sin montos. Nunca se envía solo. */
function resenaSocioTexto_(v) {
  var c = v.categorias || {}, bajas = Object.keys(c).filter(function (k) { return c[k] <= 3; }).map(function (k) { return RESENAS_NOM_[k] + ' (' + c[k] + ' ★)'; });
  var t = ['Reseña de ' + v.estrellas + ' ★ en ' + v.propiedad + (v.plataforma ? ' (' + v.plataforma + ')' : '') + (v.fecha ? ', del ' + v.fecha : '') + '.'];
  t.push(bajas.length ? 'Lo que se calificó bajo: ' + bajas.join(', ') + '.' : 'El huésped no calificó categorías por debajo de 3 ★; su comentario lo revisamos con el equipo.');
  t.push('Plan de acción:');
  resenaPlan_(v).acciones.forEach(function (a) { t.push('• ' + a.que + '.'); });
  return t.join('\n');
}

/* Aviso de reseña negativa: desde aprender() cada hora. */
function resenasNegativasAvisar_() {
  var todas; try { todas = resenasLeer_(); } catch (e) { console.error('resenasNegativasAvisar_: ' + e); return; }
  var props = PropertiesService.getScriptProperties(), avisadas = [];
  try { avisadas = JSON.parse(props.getProperty('RESENAS_AVISADAS') || '[]'); } catch (e) { avisadas = []; }
  var desde = resenaDesde_(14), cambio = false, malas = [];
  todas.forEach(function (r) {
    var g = resenaGeneral_(r), id = String(r.id || ''); if (!id || g == null || g > 3 || avisadas.indexOf(id) >= 0) return;
    if (resenaFecha_(r) < desde) { avisadas.push(id); cambio = true; return; }   // vieja: se marca sin avisar
    malas.push(r);
  });
  malas.sort(function (a, b) { return resenaFecha_(b) < resenaFecha_(a) ? -1 : resenaFecha_(b) > resenaFecha_(a) ? 1 : 0; });
  var adm = malas.length ? agPrincipal_() : null;
  malas.slice(0, 3).forEach(function (r) {
    if (!adm) return;
    var v = resenaVista_(r), apel;
    try { apel = resenaApelar_(v, ''); } catch (e) { apel = { error: String(e && e.message || e) }; }
    var plan = null; try { plan = resenaPlan_(v, apel); } catch (e) { console.warn('resenaPlan_: ' + e); }
    var texto = resenaReporteTexto_(v, apel, plan), titulo = 'Reseña de ' + v.estrellas + ' ★ · ' + v.propiedad, salio = false;
    salio = pendAvisar_(adm, texto, { origen: 'resenas', push: false, clasif: { tipo: 'aviso', area: 'proposito', proyecto: 'Spacio AM', titulo: titulo, resumen: texto, aviso: texto, importancia: 3, tarjeta: null, acciones: [] } }) === true;
    try { if (adm.email) { pushA_([adm.email], titulo, texto, CFG.HUB_URL + '/', { origen: 'resenas' }); salio = true; } } catch (e) { console.warn('resenas push: ' + e); }   // sin conv: el aviso de una reseña al principal
    if (adm.tels && adm.tels[0]) { try { waEnviar_(adm.tels[0], 'Alma · ' + titulo + '. Te dejé el reporte en el chat; pídeme el mensaje para Airbnb si quieres apelarla.'); } catch (e) { console.warn('resenas WhatsApp: ' + e); } }
    if (salio) { avisadas.push(String(r.id)); cambio = true; }
  });
  if (cambio) props.setProperty('RESENAS_AVISADAS', JSON.stringify(avisadas.slice(-400)));
  try { resenasRespuestaProponer_(); } catch (e) { console.error('resenasRespuestaProponer_: ' + e); }   // a los 10 días (Juan, 12-dic-2026); va aquí para no alargar aprender()
}

/* Días entre la reseña (reviewedAt) y hoy; null si no tiene fecha. */
function resenaDias_(r) {
  var f = String((r && r.reviewedAt) || '').slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return null;
  return Math.round((Date.parse(resenaDesde_(0) + 'T00:00:00Z') - Date.parse(f + 'T00:00:00Z')) / 864e5);
}
function resenasLista_(k) { try { var x = JSON.parse(PropertiesService.getScriptProperties().getProperty(k) || 'null'); return x; } catch (e) { return null; } }
function resenaBorradorGuardar_(id, texto) {
  var b = resenasLista_('RESENAS_BORRADORES') || {}; delete b[id];
  if (texto) b[id] = texto;
  var ks = Object.keys(b); while (ks.length > 20) { delete b[ks.shift()]; }
  PropertiesService.getScriptProperties().setProperty('RESENAS_BORRADORES', JSON.stringify(b));
}
function resenaRespondida_(id) {
  var l = resenasLista_('RESENAS_RESP_PROPUESTAS') || [];
  if (l.indexOf(id) < 0) { l.push(id); PropertiesService.getScriptProperties().setProperty('RESENAS_RESP_PROPUESTAS', JSON.stringify(l.slice(-400))); }
}

/* A los 10 días de una reseña difícil, el borrador de la respuesta pública para Juan (desde aprender() cada hora).
   Sin WhatsApp (no es urgente) y nunca publica: con su «publícala», ver_resenas con responder. Máximo 2 por corrida. */
function resenasRespuestaProponer_() {
  var todas; try { todas = resenasLeer_(); } catch (e) { console.error('resenasRespuestaProponer_: ' + e); return; }
  var props = PropertiesService.getScriptProperties(), hechas = resenasLista_('RESENAS_RESP_PROPUESTAS') || [], cambio = false, cand = [];
  todas.forEach(function (r) {
    var g = resenaGeneral_(r), id = String(r.id || ''); if (!id || g == null || g > 3 || hechas.indexOf(id) >= 0) return;
    var d = resenaDias_(r); if (d == null) return;
    if (d > RESENAS_RESP_HASTA_) { hechas.push(id); cambio = true; return; }   // venció el plazo: se marca sin avisar
    if (d >= RESENAS_RESP_DIAS_) cand.push({ r: r, d: d });
  });
  cand.sort(function (a, b) { return b.d - a.d; });   // las más viejas primero
  var adm = cand.length ? agPrincipal_() : null;
  cand.slice(0, 2).forEach(function (c) {
    if (!adm) return;
    var v = resenaVista_(c.r), b;
    try { b = hubRespuestaReview_({ huesped: v.huesped, plataforma: v.plataforma, listing: v.propiedad, general: v.estrellas, comentario: v.comentario }, RESENAS_TONO_); }
    catch (e) { b = { ok: false, error: String(e && e.message || e) }; }
    if (!b || !b.ok || !b.texto) { console.warn('resenasRespuestaProponer_: ' + (b && b.error)); return; }   // se reintenta la hora siguiente
    var texto = 'Ya pasaron ' + RESENAS_RESP_DIAS_ + ' días de la reseña de ' + v.estrellas + ' ★ en ' + v.propiedad + '. Te propongo esta respuesta pública (tono general):\n\n«' + b.texto + '»\n\nDime «publícala» y la publico; o dime qué cambiar.';
    var titulo = 'Responder reseña · ' + v.propiedad, salio = false;
    salio = pendAvisar_(adm, texto, { origen: 'resenas', push: false, clasif: { tipo: 'aviso', area: 'proposito', proyecto: 'Spacio AM', titulo: titulo, resumen: texto, aviso: texto, importancia: 2, tarjeta: null, acciones: [] } }) === true;
    try { if (adm.email) { pushA_([adm.email], titulo, texto, CFG.HUB_URL + '/', { origen: 'resenas' }); salio = true; } } catch (e) { console.warn('resenas push: ' + e); }   // sin conv: el borrador de la respuesta al principal
    if (salio) { resenaBorradorGuardar_(String(v.id), b.texto); hechas.push(String(v.id)); cambio = true; }
  });
  if (cambio) props.setProperty('RESENAS_RESP_PROPUESTAS', JSON.stringify(hechas.slice(-400)));
}

/* ver_resenas con responder: true (solo el principal). Sin confirmado: el borrador. Con confirmado y texto: publica en Hospitable. */
function responderResena_(adm, inp) {
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal.' };
  inp = inp || {};
  var v = null;
  if (inp.id) {
    var todas; try { todas = resenasLeer_(); } catch (e) { return { ok: false, error: 'No pude leer las reseñas de Epi (' + (e && e.message || e) + '). Dilo así; no inventes.' }; }
    var r = todas.filter(function (x) { return String(x.id) === String(inp.id); })[0]; if (r) v = resenaVista_(r);
  }
  if (!v) {
    var l = verResenas_(adm, { propiedad: inp.propiedad, huesped: inp.huesped, max_estrellas: 3, dias: 60 });
    if (!l.ok) return l;
    v = l.resenas[0] || null;
  }
  if (!v) return { ok: false, error: 'No encontré una reseña de 3 ★ o menos que coincida en los últimos 60 días. Dilo así; no inventes.' };
  if (inp.confirmado === true && inp.texto) {   // con el sí de Juan
    var p = hubPublicarRespuesta_(v.id, inp.texto);
    if (p && p.ok) { resenaRespondida_(String(v.id)); resenaBorradorGuardar_(String(v.id), ''); }
    else if (p && p.error) p.nota = 'Dilo así.';
    return p;
  }
  var guardado = (resenasLista_('RESENAS_BORRADORES') || {})[String(v.id)], texto = '';
  if (guardado && !inp.ajuste) texto = guardado;
  else {
    var b = hubRespuestaReview_({ huesped: v.huesped, plataforma: v.plataforma, listing: v.propiedad, general: v.estrellas, comentario: v.comentario }, RESENAS_TONO_, inp.ajuste || '', inp.ajuste ? (inp.texto || guardado || '') : '');
    if (!b || !b.ok) return { ok: false, error: 'No pude redactar la respuesta (' + ((b && b.error) || 'sin respuesta') + '). Dilo así.' };
    texto = b.texto; resenaBorradorGuardar_(String(v.id), texto);
  }
  return { ok: true, resena: v, texto: texto, nota: 'Léele el texto a Juan y pregúntale UNA vez si lo publicas. Con su sí, llama otra vez con texto y confirmado = true.' };
}
