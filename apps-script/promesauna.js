/* ═══ UNA PROMESA POR MENSAJE, NUNCA UN CONTEO (Juan, 17-dic-2026) ═══════════════════════════════════════════════════
   Lo que pasó: a Juan le llegaba la ventanita «Promesa sin cumplir · Hay 16 cosas que le prometimos a huéspedes y nadie ha
   cumplido todavía», con «La más reciente: …» y «Promesas vencidas: 16». Juan: «no tiene sentido que me digas hay 16
   promesas sin cumplir, porque no me sirve de nada. Necesito saber cuál es la promesa, o sea, una, por lo menos que
   atendamos una». La causa: promesasRevisar_ (promesas.js) juntaba cada 6 h las promesas viejas sin dueño (las que no
   pasan por promesadueno.js) en UN aviso con su número.
   Lo que hace este archivo (docs/PIRAMIDE.md, escalón 1; Decisión 094 (docs/decisiones/094-una-promesa-por-mensaje.md)):
   · promUnaSiguiente_: de las vencidas sin dueño, elige UNA, la más urgente (la llegada o la salida del huésped más cerca;
     si empatan, la más vieja), y le pone a Juan una decisión (pendCrear_ con decisionContexto_) y su mensaje: quién, qué le
     prometimos con sus palabras, cuándo y hace cuánto, de quién era y por qué sigue viva. A · que el equipo la cumpla hoy,
     B · que Alma le prepare la respuesta (Juan ve el texto y lo aprueba con «Sí, mándalo», el camino de siempre:
     promTarjetaRespondida_; nunca sale solo), C · ya no aplica. Mientras esa decisión esté abierta no llega otra; al
     resolverla, llega la siguiente. La cabecera dice «quedan N»; el cuerpo es siempre una.
   · El aviso 'promesa_vencida' (avisotexto.js) se niega con un conteo: pide una promesa con sus datos.
   Revisión: «promesa-conteo» en .github/correcciones.js. Prueba: .github/promesas-dueno.js (sección 8). */

var PROM_UNA_A_ = 'Que el equipo la cumpla hoy';
var PROM_UNA_B_ = 'Que Alma le prepare la respuesta';
var PROM_UNA_C_ = 'Ya no aplica: ciérrala';
var PROM_UNA_QUIEN_ = 'Juan (Centro de mando)';
var PROM_UNA_MESES_ = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
var PROM_UNA_SIN_FECHA_ = 1e6;   // sin fechas de estadía: después de las que tienen llegada o salida

/* «12 nov» (en Guatemala) y «hace 3 días». */
function promUnaFecha_(ms) { var d = promdDia_(ms); return Number(d.slice(8, 10)) + ' ' + PROM_UNA_MESES_[Number(d.slice(5, 7)) - 1]; }
function promUnaDiaTexto_(dia) { return /^\d{4}-\d{2}-\d{2}$/.test(String(dia)) ? Number(dia.slice(8, 10)) + ' ' + PROM_UNA_MESES_[Number(dia.slice(5, 7)) - 1] : ''; }
function promUnaHace_(ms, ahora) {
  var min = Math.max(1, Math.round((ahora - ms) / 60000));
  if (min < 60) return 'hace ' + min + ' min';
  var h = Math.round(min / 60); if (h < 48) return 'hace ' + h + ' h';
  return 'hace ' + Math.round(h / 24) + ' días';
}
function promUnaDias_(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000); }

/* Las que pueden llegarle a Juan: vencidas de verdad (ya repasadas), sin dueño (las que tienen dueño suben una por una en
   promesadueno.js) y que todavía no le llegaron (sin marca de subida: si dijo «Yo le escribo», no vuelve). */
function promUnaCandidatas_(d) {
  var l = typeof vigFiltrar_ === 'function' ? vigFiltrar_('promesa', d.filas, { sh: d.sh, filas: d.filas }) : d.filas;   // vigencia.js
  return l.filter(function (f) { return f.estado === 'vencida' && f.revisada && !f.dueno && !promdEsc_(f); });
}
/* Qué tan pronto llega o se va el huésped (días; 0 = hoy). Sin fechas, al final. */
function promUnaClave_(res) {
  var hoy = res.hoy, l = [res.checkin, res.checkout].filter(function (x) { return /^\d{4}-\d{2}-\d{2}$/.test(String(x)) && x >= hoy; });
  return l.length ? Math.min.apply(null, l.map(function (x) { return promUnaDias_(hoy, x); })) : PROM_UNA_SIN_FECHA_;
}
/* Por qué sigue viva, en palabras (las mismas razones que la limpieza, promPorQueSigue_). */
function promUnaPorQue_(f, res) {
  if (PROM_DESPUES_[f.tipo || promTipo_(f.que)]) return 'es una factura: no se cierra sola cuando el huésped se va';
  if (!res.checkin && !res.checkout) return /^(wa|llamada|op|mail):/.test(String(f.conv_id)) ? 'no tiene estadía y todavía no cumple 3 días' : 'no encuentro las fechas de su reserva, así que no sé si ya pasó';
  if (res.tipo === 'consulta') return 'es una consulta para el ' + promUnaDiaTexto_(res.checkin) + ', que todavía no pasa';
  if (res.checkin && res.hoy < res.checkin) return 'el huésped llega el ' + promUnaDiaTexto_(res.checkin);
  return 'el huésped está hospedado' + (res.checkout ? ' (sale el ' + promUnaDiaTexto_(res.checkout) + ')' : '');
}
/* La recomendada con su porqué: lo que se tiene que hacer a mano va al equipo; un dato lo contesta Alma (con tu sí); lo
   viejo sin reserva se cierra. */
function promUnaRecomendada_(f, res, ahora) {
  var dias = Math.floor((ahora - promTs_(f.creada)) / 86400000), clase = promClase_(f);
  if (!res.checkin && !res.checkout && dias >= 14 && !PROM_DESPUES_[f.tipo || promTipo_(f.que)])
    return { texto: PROM_UNA_C_, porque: 'Tiene ' + dias + ' días y no encuentro su reserva: lo más probable es que ya no aplique.', si: 'La cierro como «ya no aplica» y no vuelve a salir.' };
  if (clase === 'informacion')
    return { texto: PROM_UNA_B_, porque: 'Es un dato: Alma lo contesta con la ficha y tú ves el texto antes de que salga.', si: 'Preparo la respuesta y te la muestro; no sale nada sin tu sí.' };
  return { texto: PROM_UNA_A_, porque: clase === 'factura' ? 'Una factura la tiene que hacer el equipo: Alma no puede emitirla.' : 'Hace falta que alguien del equipo lo haga: Alma no puede.',
    si: 'Le aviso a quien está de turno, con plazo; si no la cumple, te vuelve a llegar.' };
}
/* Qué pasó · el problema · qué necesito · A · B · C · la recomendada (decisionContexto_, mensajes.js; Decisión 091). */
function promUnaContexto_(f, huesped, res, ahora, quedan) {
  var rec = promUnaRecomendada_(f, res, ahora), creada = promTs_(f.creada) || ahora;
  return { pasaba: huesped + (f.propiedad ? ' (' + f.propiedad + ')' : '') + ': el ' + promUnaFecha_(creada) + ' (' + promUnaHace_(creada, ahora) + ') le prometimos «' + String(f.que).trim() + '». No tenía responsable: era «del equipo».',
    problema: 'Nadie la ha cumplido y sigue viva porque ' + promUnaPorQue_(f, res) + '.',
    necesito: 'Que elijas qué hacemos con esta promesa.' + (quedan > 0 ? ' Cuando la resuelvas te llega la siguiente (quedan ' + quedan + ').' : ''),
    opciones: [PROM_UNA_A_, PROM_UNA_B_, PROM_UNA_C_], recomendada: { texto: rec.texto, porque: rec.porque }, si: rec.si };
}

/* ¿Ya hay una decisión de «una promesa» abierta? Entonces no llega otra. */
function promUnaAbierta_() {
  return pendFilas_().filter(function (x) { if (String(x.estado) !== 'abierto' || String(x.origen) !== 'promesa') return false; var e = promdEnvioDe_(x); return !!(e && e.una); })[0] || null;
}

/* La siguiente promesa para Juan, si no hay una esperándolo. o: { ahora, forzar (sin el horario de 7:00 a 21:00) }.
   → { ok, id, quedan } | { ok: false, motivo } */
function promUnaSiguiente_(o) {
  o = o || {}; var ahora = o.ahora || Date.now();
  var h = +Utilities.formatDate(new Date(ahora), CFG.TZ, 'H');
  if (!o.forzar && (h < 7 || h >= 21)) return { ok: false, motivo: 'fuera de horario' };
  if (promUnaAbierta_()) return { ok: false, motivo: 'ya hay una esperando' };
  var d = promFilas_(), cand = promUnaCandidatas_(d); if (!cand.length) return { ok: false, motivo: 'no hay' };
  var adm = chatPrincipal_(); if (!adm) return { ok: false, motivo: 'sin principal' };
  var res = {}; cand.forEach(function (f) { res[f.id] = promReservaRapida_(f.conv_id, {}, ahora); f._clave = promUnaClave_(res[f.id]); });
  cand.sort(function (a, b) { return a._clave - b._clave || promTs_(a.creada) - promTs_(b.creada); });
  var f = cand[0], quedan = cand.length - 1, r = res[f.id], conv = f.conv_id, huesped = promdNombre_(conv, f), propiedad = f.propiedad || '';
  /* Lo que pidió, lo que prometimos, la regla, ¿es viable? y lo que siempre debe traer (contextoaprende.js). Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md) */
  var ctx = decisionContexto_(promContextoCompleto_(promUnaContexto_(f, huesped, r, ahora, quedan), { f: f, conv: conv, propiedad: propiedad, ahora: ahora })); if (!ctx) return { ok: false, motivo: 'contexto incompleto' };
  var tarjeta = { tipo: 'pregunta', esfera: '', subcategoria: 'Huéspedes', opciones: ctx.opciones.slice(),
    envio: { conv: conv, ids: [f.id], propiedad: propiedad, huesped: huesped, propuesta: '', falta: '', una: true } };
  var detalle = 'Le prometimos: «' + String(f.que).trim() + '»\nCuándo: el ' + promUnaFecha_(promTs_(f.creada) || ahora) + ' (' + promUnaHace_(promTs_(f.creada) || ahora, ahora) + ')\nDe quién era: del equipo (sin responsable)\nSigue viva porque ' + promUnaPorQue_(f, r) + '.';
  var fila = pendCrear_(adm, { tipo: 'atencion', contexto: ctx, area: 'proposito', proyecto: 'Spacio AM', titulo: 'Promesa vencida · ' + (propiedad || huesped),
    resumen: 'Le prometimos a ' + huesped + ' «' + String(f.que).trim().slice(0, 120) + '» y nadie lo ha cumplido.', importancia: 1, tarjeta: tarjeta,
    acciones: [{ texto: 'Abrir la conversación', url: decEnlace_(conv) }] }, { origen: 'promesa', detalle: detalle, push: false });
  if (!fila) return { ok: false, motivo: 'no se creó la decisión' };
  promdEscGuardar_(d.sh, f, { pd: fila.id, ts: ahora, gestion: '', una: 1 });
  try {
    avisoPoner_(adm, 'promesa_vencida', { huesped: huesped, propiedad: propiedad, que: f.que, cuando: promUnaFecha_(promTs_(f.creada) || ahora), hace: promUnaHace_(promTs_(f.creada) || ahora, ahora), porque: promUnaPorQue_(f, r), quedan: quedan },
      fila.id, { nivel: 1, conv: conv, origen: 'promesa', contexto: ctx });
  } catch (e) { console.error('promUnaSiguiente_ aviso: ' + e); }
  return { ok: true, id: fila.id, promesa: f.id, quedan: quedan };
}

/* La respuesta de Juan (A · B · C) a la decisión de una promesa. null si no es de este tipo o no es una de las tres (sigue
   promTarjetaRespondida_: «Sí, mándalo», «Yo le escribo» o el dato que faltaba). */
function promUnaOpcion_(texto) {
  var n = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim(); };
  var t = n(texto), ops = [PROM_UNA_A_, PROM_UNA_B_, PROM_UNA_C_];
  if (/^(la )?(opcion )?[abc]$/.test(t)) return ops['abc'.indexOf(t.slice(-1))];
  return ops.filter(function (o) { var k = n(o); return t === k || t.indexOf(k.split(' ').slice(0, 4).join(' ')) === 0; })[0] || '';
}
function promUnaRespondida_(ses, adm, x, texto) {
  var e = promdEnvioDe_(x); if (!e || !e.una) return null;
  var op = promUnaOpcion_(texto); if (!op) return null;
  var ahora = Date.now(), d = promFilas_(), f = d.filas.filter(function (z) { return (e.ids || []).indexOf(z.id) >= 0; })[0];
  var siguiente = function () { try { var s = promUnaSiguiente_({ ahora: ahora }); return s.ok ? ' Te llega la siguiente' + (s.quedan ? ' (quedan ' + s.quedan + ' después de esa).' : '.') : ''; } catch (er) { return ''; } };
  if (!f || !promViva_(f)) { try { pendResolver_(ses, x.id); } catch (er) {} return { ok: true, a: 'alma', respuesta: 'Esa promesa ya se había cerrado.' + siguiente() }; }
  var huesped = e.huesped || f.huesped || 'el huésped';
  if (op === PROM_UNA_C_) {
    promCerrar_(d.sh, f, PROM_NO_APLICA_, 'Juan: ya no aplica', '', PROM_UNA_QUIEN_);
    promInboxSync_(f.conv_id, d.filas);
    try { pendResolver_(ses, x.id); } catch (er) {}
    return { ok: true, a: 'alma', respuesta: 'Listo, la cerré: ya no aplica.' + siguiente() };
  }
  if (op === PROM_UNA_A_) {
    var res = promReservaRapida_(f.conv_id, {}, ahora), dueno = promDueno_(f.conv_id) || String(adm && adm.nombre || 'Juan'), vence = ahora + promPlazoMin_(res, ahora) * 60000;
    var col = function (k, v) { f[k] = v; d.sh.getRange(f.fila, PROM_CAB_.indexOf(k) + 1).setValue(celdaSegura_(v)); };
    col('dueno', dueno); col('vence', new Date(vence).toISOString()); col('escalada', '');   // desde aquí sigue el camino de las promesas con dueño (promesadueno.js)
    promCerrar_(d.sh, f, 'abierta', 'Juan pidió que el equipo la cumpla hoy', '');
    promInboxSync_(f.conv_id, d.filas);
    var esJuan = String(dueno).split(/\s+/)[0] === String(adm && adm.nombre || 'Juan').split(/\s+/)[0];
    if (!esJuan) {
      try { escalar_('Promesa para hoy · ' + (e.propiedad || huesped), 'Juan pidió que se cumpla hoy lo que le prometimos a ' + huesped + (e.propiedad ? ' (' + e.propiedad + ')' : '') + ': «' + String(f.que).trim() + '».\nResponsable: ' + dueno + '. Plazo: antes de las ' + promdHora_(vence) + '.\n' + decEnlace_(f.conv_id), { conv: f.conv_id, sinWa: true }); } catch (er) { console.error('promUnaRespondida_ equipo: ' + er); }
    }
    try { pendResolver_(ses, x.id); } catch (er) {}
    return { ok: true, a: 'alma', respuesta: (esJuan ? 'No hay nadie de turno: queda contigo hasta las ' + promdHora_(vence) + '.' : 'Listo: se la pasé a ' + dueno + ', con plazo hasta las ' + promdHora_(vence) + '.') + ' Si no se cumple, te vuelve a llegar.' + siguiente() };
  }
  /* B: Alma prepara el texto; Juan lo ve y lo aprueba con «Sí, mándalo» (promTarjetaRespondida_). Nunca sale solo. */
  var hc = null; try { hc = hiloConv_(f.conv_id); } catch (er) {}
  if (!hc || hc.code !== 200) return { ok: true, a: 'alma', respuesta: 'No pude leer la conversación ahora. Inténtalo en un rato o escríbele tú: ' + decEnlace_(f.conv_id) };
  var prop = promdPropuesta_(f.conv_id, [f], hc.hilo || [], promReserva_(f.conv_id, ahora), { disponible: 0 });   // sin dinero: es una promesa vieja
  if (!prop.ok) {
    return { ok: true, a: 'alma', respuesta: 'No logré una respuesta segura' + (prop.falta ? ': me falta un dato (' + prop.falta + '). Contéstamelo aquí y armo el texto.' : ' (' + (prop.motivo || 'sin respuesta') + '). Escríbele tú: ' + decEnlace_(f.conv_id)) };
  }
  promdTarjetaCambiar_(x, { propuesta: prop.mensaje, falta: '' }, 'Respuesta propuesta (sale con tu sí):\n«' + prop.mensaje + '»');
  promUnaConPropuesta_(x, huesped);
  return { ok: true, a: 'alma', respuesta: 'Así le quedaría: «' + prop.mensaje + '». ¿Se lo mando? Toca «' + PROMD_SI_ + '» en la decisión.' };
}
/* Ya hay un texto para el huésped: la decisión pasa a «Sí, mándalo» · «Yo le escribo» (también cuando Juan dio el dato que
   faltaba: promTarjetaRespondida_). */
function promUnaConPropuesta_(x, huesped) {
  return promUnaCtxCambiar_(x, { necesito: 'Que apruebes el texto que preparé o le escribas tú.', opciones: [PROMD_SI_, PROMD_YO_],
    recomendada: { texto: PROMD_SI_, porque: 'El texto ya está listo y cumple lo que le prometimos; no sale sin tu sí.' }, si: 'Le mando a ' + (huesped || 'el huésped') + ' el texto propuesto.' });
}
/* Cambia el contexto guardado de la decisión (lo que muestra la tarjeta): solo si sigue completo. */
function promUnaCtxCambiar_(x, cambios) {
  var c = {}; try { c = JSON.parse(String(x.contexto || '{}')) || {}; } catch (e) {}
  var n = decisionContexto_(Object.assign({}, c, cambios)); if (!n) return false;
  x.contexto = JSON.stringify(n);
  hojaPend_().getRange(x.fila, PEND_CAB_.indexOf('contexto') + 1).setValue(celdaSegura_(x.contexto));
  try { pcSucio_(); } catch (e) {}
  return true;
}
