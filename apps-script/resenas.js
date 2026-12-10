/* ═══ RESEÑAS DE HUÉSPEDES (Airbnb y Booking, guardadas en Epi) ═══════════════════════════════════════════════════════
   Juan, 10-dic-2026 (pedido pc1796915773427, #1524): la reseña negativa de Bonadiez 1001 nunca le llegó. Epi guarda las
   reseñas que manda Hospitable (webhook review.created → hoja Reviews; getHeavy las devuelve), pero nada le avisaba a Juan
   y Alma no tenía cómo leerlas (solo la pantalla Reviews del Hub).
   · ver_resenas (agente.js): Alma las lee a demanda; con analizar da el reporte de una negativa y su apelación
     (hubApelacion_, el mismo análisis de la pantalla Reviews).
   · Aviso de reseña negativa (resenasNegativasAvisar_, desde aprender() cada hora): una reseña de 3 ★ o menos de los
     últimos 14 días → reporte a Juan en el chat, notificación y un WhatsApp corto. Una sola vez por reseña
     (Propiedad RESENAS_AVISADAS), máximo 3 por corrida.
   · Claudio las lee con el lector de su pedido: datos.resenas (datosclaudio.js). */
var RESENAS_CACHE_ = 'resenas_v1';
var RESENAS_CAMPOS_ = ['id', 'propiedad', 'platform', 'guest', 'checkIn', 'reviewedAt', 'ratingGeneral', 'ratingLimpieza', 'exactitud', 'llegada', 'comunicacion', 'ubicacion', 'valor', 'comentario'];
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
  return res;
}

/* El reporte en texto simple (chat, notificación). */
function resenaReporteTexto_(v, apel) {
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
    var texto = resenaReporteTexto_(v, apel), titulo = 'Reseña de ' + v.estrellas + ' ★ · ' + v.propiedad, salio = false;
    salio = pendAvisar_(adm, texto, { origen: 'resenas', push: false, clasif: { tipo: 'aviso', area: 'proposito', proyecto: 'Spacio AM', titulo: titulo, resumen: texto, aviso: texto, importancia: 3, tarjeta: null, acciones: [] } }) === true;
    try { if (adm.email) { pushA_([adm.email], titulo, texto, CFG.HUB_URL + '/', { origen: 'resenas' }); salio = true; } } catch (e) { console.warn('resenas push: ' + e); }   // sin conv: el aviso de una reseña al principal
    if (adm.tels && adm.tels[0]) { try { waEnviar_(adm.tels[0], 'Alma · ' + titulo + '. Te dejé el reporte en el chat; pídeme el mensaje para Airbnb si quieres apelarla.'); } catch (e) { console.warn('resenas WhatsApp: ' + e); } }
    if (salio) { avisadas.push(String(r.id)); cambio = true; }
  });
  if (cambio) props.setProperty('RESENAS_AVISADAS', JSON.stringify(avisadas.slice(-400)));
}
