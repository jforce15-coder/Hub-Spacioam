/* ═══ EARLY CHECK-IN · REVISIÓN DE LAS 21:00 ═══════════════════════════════════════════════════════════════
   Cuando no hay salida el mismo día, ALMA ofrece tres opciones: early check-in (sujeto a confirmación a las 21:00 del
   día previo), guardar maletas o noche adicional. Si el huésped elige el early check-in, queda registrado aquí (lo
   detecta el [[SEGUIMIENTO: …]] del redactor). La noche anterior, desde las 21:15 hora de Guatemala, ALMA revisa la
   ocupación con disponibilidad_():
     · libre (sin salida el mismo día ni noche anterior ocupada) → le escribe la buena noticia;
     · ocupado → le avisa con calidez que no será posible y le ofrece guardar maletas desde las 12:00;
     · llegada HOY y noche anterior libre → aprobado al momento, sin revisión de las 21:15 (earlyHoyLibre_, Decisión 073).
   Hoja ALMA_EARLY. Propiedad EARLY_AUTO = 0 apaga los envíos (solo registra). */
var EARLY_CAB_ = ['id', 'creado', 'res_id', 'codigo', 'huesped', 'propiedad', 'checkin', 'idioma', 'canal', 'wa', 'estado', 'resultado', 'enviado'];
function hojaEarly_() { return hojaCrear_('ALMA_EARLY', EARLY_CAB_); }

/* Desde avisarSeguimiento_: ¿lo que eligió el huésped es el early check-in? */
function earlyRegistrar_(c) {
  if (!c || !c.seguimiento || !c.resId || !c.checkin) return;
  if (!/early|temprano|antes de (las )?(3|15)|21:00|9 ?p\.? ?m/i.test(c.seguimiento)) return;
  if (/maleta|equipaje|luggage|bags?/i.test(c.seguimiento) && !/early|ingres|entrar/i.test(c.seguimiento)) return;
  var sh = hojaEarly_(), n = sh.getLastRow();
  if (n >= 2 && sh.getRange(2, 3, n - 1, 9).getValues().some(function (v) { return String(v[0]) === String(c.resId) && String(v[7]) === 'pendiente'; })) return;
  sh.appendRow(celdaSegura_(['ec' + Date.now(), new Date().toISOString(), c.resId, c.codigo || '', c.huesped || '', c.propiedad || '', fecha_(c.checkin), c.idioma || '', c.canal || 'hospitable', c.wa || '', 'pendiente', '', '']));
}

/* Early check-in del día (Juan, 16-dic-2026, #1764): «si no hubo reserva la noche anterior y es el día de hoy, el early
   check-in se habilita de inmediato sin requerir autorización de Juan». Solo una reserva (no una consulta) que llega HOY
   (hora de Guatemala) sin salida de otro huésped ese día ni noche anterior ocupada. EARLY_AUTO = 0 lo apaga.
   Decisión 073 (docs/decisiones/073-early-checkin-del-dia.md). */
function earlyHoyLibre_(ctx, d) {
  ctx = ctx || {};
  if (!ctx.resId || /^inq:/.test(String(ctx.resId)) || ctx.consulta) return false;
  if (!d || typeof d !== 'object' || d.salidaMismoDia || d.nocheAnteriorOcupada) return false;
  var hoy = String(ctx.hoy || '');
  if (!hoy && typeof Utilities !== 'undefined' && typeof CFG !== 'undefined') { try { hoy = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd'); } catch (e) { hoy = ''; } }
  if (!hoy || String(ctx.checkin || '').slice(0, 10) !== hoy) return false;
  try { if (typeof PropertiesService !== 'undefined' && PropertiesService.getScriptProperties().getProperty('EARLY_AUTO') === '0') return false; } catch (e) {}
  return true;
}

/* Lo anota como confirmado en ALMA_EARLY (sin duplicar) y le avisa a Juan solo «para organizar» (Decisión 073). */
function earlyAprobarHoy_(ctx) {
  ctx = ctx || {}; if (!ctx.resId || !ctx.checkin) return { ok: false };
  var sh = hojaEarly_(), n = sh.getLastRow(), ci = fecha_(ctx.checkin), col = function (k) { return EARLY_CAB_.indexOf(k); };
  var v = n >= 2 ? sh.getRange(2, 1, n - 1, EARLY_CAB_.length).getValues() : [];
  var mismo = function (r) { return String(r[col('res_id')]) === String(ctx.resId) && fecha_(r[col('checkin')]) === ci; };
  if (v.some(function (r) { return mismo(r) && String(r[col('estado')]) === 'confirmado'; })) return { ok: true, ya: true };
  var resultado = 'aprobado al momento: llegada hoy y noche anterior libre (regla de Juan, 16-dic-2026)', ahora = new Date().toISOString();
  var iPend = -1; v.forEach(function (r, i) { if (iPend < 0 && String(r[col('res_id')]) === String(ctx.resId) && String(r[col('estado')]) === 'pendiente') iPend = i; });
  if (iPend >= 0) sh.getRange(iPend + 2, col('estado') + 1, 1, 3).setValues(celdaSegura_([['confirmado', resultado, ahora]]));
  else sh.appendRow(celdaSegura_(['ec' + Date.now(), ahora, ctx.resId, ctx.codigo || '', ctx.huesped || '', ctx.propiedad || '', ci, ctx.idioma || '', ctx.canal || 'hospitable', ctx.wa || '', 'confirmado', resultado, ahora]));
  try {
    notificar_(CFG.WHATSAPP_JUAN, 'ALMA · para organizar · ' + (ctx.propiedad || ''), 'Solo para que lo sepas, no tienes que decidir nada: ' + (ctx.huesped || 'el huésped') + ' (' + (ctx.codigo || '') + ') llega hoy y la noche anterior quedó libre, así que Alma ya le confirmó el early check-in (regla del 16-dic). Que el equipo tenga el espacio listo y coordine su ingreso.', ctx.resId);
  } catch (e) {}
  return { ok: true };
}

/* ¿La regla fija ya responde este caso? (Juan, 27-nov-2026, #1120: «Eso ni siquiera me lo tuviste que haber preguntado…
   ya tenemos unas reglas preestablecidas»). Un huésped con salida de otro huésped el mismo día pidió early check-in y a Juan
   le llegó la decisión A/B/C. Early check-in, guardar maletas y late checkout ya tienen respuesta fija (conocimiento
   «Early check-in · …» y «Late checkout · …», textoDisponibilidad_): con salida el mismo día o la noche anterior ocupada,
   no hay early check-in, solo maletas desde las 12:00; sin eso, lo confirma sola la revisión de las 21:15 (earlyRevisar_);
   maletas siempre se ofrecen; late checkout nunca se concede, solo maletas hasta las 14:00. Entonces no se le pregunta a
   nadie (decisionCrear_ no abre el caso). Si toca dinero o algo más (noche adicional, precio, factura, traslado…) o no se
   pudo leer la ocupación, sí decide el equipo. Devuelve { regla } o null.
   Llegada hoy con la noche anterior libre: ya está aprobado (Juan, 16-dic-2026, Decisión 073). */
var EARLY_TEMA_RX_ = /early|check-?in (temprano|antes)|antes de (las )?(3|15|tres)\b|(llegar|entrar|ingresar|ingreso) (m[aá]s )?(antes|temprano)|maletas|equipaje|luggage|\bbags?\b|late check-?out|check-?out tarde|salir (m[aá]s )?tarde|salida tard/i;
var EARLY_OTRO_RX_ = /noche (adicional|extra|anterior)|extra night|precio|cobr|\bpag(o|ar|a)\b|tarifa|costo|cotiz|factur|reembols|descuento|traslado|aeropuerto|taxi|parqueo|estacionamiento|da[ñn]o|queja|mascota|c[oó]digo|cerradura|no (puede|pueden|pudo) (entrar|ingresar)|afuera/i;
function earlyReglaResuelve_(ctx, motivo) {
  ctx = ctx || {}; var t = String(motivo || '');
  if (!EARLY_TEMA_RX_.test(t) || EARLY_OTRO_RX_.test(t)) return null;
  var early = /early|check-?in|antes|temprano/i.test(t), late = /late|check-?out tarde|salir|salida tard/i.test(t);
  var maletas = /maletas|equipaje|luggage|\bbags?\b/i.test(t) && !early && !late;
  if (maletas) return { regla: 'Guardar maletas siempre se ofrece sin costo (desde las 12:00 al llegar, hasta las 14:00 al salir): el equipo solo lo recibe.' };
  var d = ctx.disponibilidad || null;
  if (!d && ctx.propiedad && ctx.checkin && typeof disponibilidad_ === 'function') { try { d = disponibilidad_(String(ctx.propiedad), fecha_(ctx.checkin), ctx.checkout ? fecha_(ctx.checkout) : '', String(ctx.codigo || '')); } catch (e) { d = null; } }
  if (late && !early) return { regla: 'Late checkout no se concede: la salida es a las 11:00 y se guardan sus cosas hasta las 14:00 sin costo' + (d && d.llegadaMismoDia ? ' (hay llegada el mismo día).' : '.') };
  if (!d) return null;   // sin ocupación no se sabe: decide el equipo
  if (d.salidaMismoDia || d.nocheAnteriorOcupada) return { regla: 'Early check-in no es posible (' + (d.salidaMismoDia ? 'hay salida de otro huésped el mismo día' : 'la noche anterior está ocupada') + '): solo guardar maletas desde las 12:00.' };
  if (earlyHoyLibre_(ctx, d)) return { regla: 'Early check-in aprobado: la llegada es hoy y la noche anterior quedó libre (regla de Juan, 16-dic-2026): puede entrar antes de las 15:00; el equipo solo tiene el espacio listo y coordina su ingreso.', hoy: true };
  if (PropertiesService.getScriptProperties().getProperty('EARLY_AUTO') === '0') return null;   // la revisión no envía: lo confirma el equipo
  return { regla: 'Early check-in: lo confirma sola la revisión de las 21:15 del día anterior (si la noche anterior sigue libre).' };
}

/* procesarCola: la noche anterior a la llegada, desde las 21:15 (hora de Guatemala). */
function earlyRevisar_() {
  var ahora = new Date(), hm = Utilities.formatDate(ahora, CFG.TZ, 'HH:mm');
  if (hm < '21:15') return;
  var c = CacheService.getScriptCache(); if (c.get('early_rev')) return; c.put('early_rev', '1', 300);
  var sh = hojaEarly_(), n = sh.getLastRow(); if (n < 2) return;
  var hoy = Utilities.formatDate(ahora, CFG.TZ, 'yyyy-MM-dd'), manana = sumarDias_(hoy, 1), auto = PropertiesService.getScriptProperties().getProperty('EARLY_AUTO') !== '0';
  var v = sh.getRange(2, 1, n - 1, EARLY_CAB_.length).getValues(), col = function (k) { return EARLY_CAB_.indexOf(k); };
  v.forEach(function (r, i) {
    if (r[col('estado')] !== 'pendiente') return;
    var ci = fecha_(r[col('checkin')]);
    if (ci < manana) { sh.getRange(i + 2, col('estado') + 1, 1, 2).setValues([['vencido', 'la revisión no corrió a tiempo']]); return; }
    if (ci !== manana) return;
    var d = null; try { d = disponibilidad_(String(r[col('propiedad')]), ci, '', String(r[col('codigo')])); } catch (e) {}
    if (!d) { sh.getRange(i + 2, col('estado') + 1, 1, 2).setValues([['sin_datos', 'no se pudo leer la ocupación: lo confirma el equipo']]); try { notificar_(CFG.WHATSAPP_JUAN, 'ALMA · early check-in sin datos', 'No pude revisar la ocupación de ' + r[col('propiedad')] + ' para el early check-in de ' + r[col('huesped')] + ' (' + r[col('codigo')] + '). Confírmalo tú, por favor.'); } catch (e) {} return; }   // sin conv: early check-in de una reserva (Propósito), solo a Juan
    var libre = !d.salidaMismoDia && !d.nocheAnteriorOcupada, en = String(r[col('idioma')]) === 'en';
    var nom = String(r[col('huesped')] || '').trim().split(/\s+/)[0];
    var texto = libre
      ? (en ? 'Hi' + (nom ? ' ' + nom : '') + '! Good news: we checked and you can arrive before check-in tomorrow. Your space will be ready for you early.\n\nJust message us here when you are on your way and we will coordinate your arrival.'
            : '¡Hola' + (nom ? ' ' + nom : '') + '! Qué buena noticia: revisamos y mañana sí puedes llegar antes del check-in. Tu espacio estará listo para recibirte temprano.\n\nEscríbenos por aquí cuando vengas en camino y coordinamos tu ingreso.')
      : (en ? 'Hi' + (nom ? ' ' + nom : '') + ', we checked availability for tomorrow and this time an early arrival won\'t be possible. We are happy to store your luggage from 12:00 so you can explore the area without carrying anything, and your space will be ready at 15:00.\n\nLet us know here when you are arriving and the team will welcome you.'
            : 'Hola' + (nom ? ' ' + nom : '') + ', revisamos la disponibilidad para mañana y esta vez no será posible el ingreso antes de las 15:00. Con gusto guardamos tus maletas desde las 12:00 para que recorras la zona sin cargar nada, y tu espacio estará listo a las 15:00.\n\nAvísanos por aquí cuando estés llegando y el equipo te recibe.');
    if (!auto) { sh.getRange(i + 2, col('estado') + 1, 1, 2).setValues(celdaSegura_([[libre ? 'libre_sin_enviar' : 'ocupado_sin_enviar', 'EARLY_AUTO=0']])); return; }
    var res = { ok: false };
    try {
      res = String(r[col('canal')]) === 'whatsapp' ? hubResponderWa_(String(r[col('res_id')]), texto, 'ALMA · early check-in', String(r[col('wa')] || ''))
                                                  : hubResponder_(String(r[col('res_id')]), texto, 'ALMA · early check-in', 'plataforma');
    } catch (e) { res = { ok: false, error: String(e) }; }
    sh.getRange(i + 2, col('estado') + 1, 1, 3).setValues(celdaSegura_([[res && res.ok ? (libre ? 'confirmado' : 'no_disponible') : 'error', res && res.ok ? (libre ? 'buena noticia enviada' : 'alternativa de maletas enviada') : String((res && res.error) || 'no salió').slice(0, 200), new Date().toISOString()]]));
    if (!(res && res.ok)) { try { notificar_(CFG.WHATSAPP_JUAN, 'ALMA · early check-in no enviado', 'No pude avisarle a ' + r[col('huesped')] + ' (' + r[col('codigo')] + ') el resultado del early check-in (' + (libre ? 'sí se puede' : 'no se puede') + '). Escríbele desde el Hub.'); } catch (e) {} }   // sin conv: early check-in de una reserva (Propósito), solo a Juan
  });
}

/* Robot: reemplaza el texto de una mejora aprobada (y su línea en el prompt) buscándola por un fragmento. */
function mejoraReemplazar_(buscar, nuevo) {
  var b = normL_(buscar); if (!b || !String(nuevo || '').trim()) return { ok: false, error: 'faltan buscar / nuevo' };
  var hechas = [];
  mejorasFilas_().filter(function (m) { return m.estado === 'activa' && m.tipo === 'prompt' && m.cambiosL.some(function (c) { return normL_(c.despues).indexOf(b) >= 0; }); }).forEach(function (m) {
    var cambios = m.cambiosL.map(function (c) { return normL_(c.despues).indexOf(b) >= 0 ? String(nuevo).trim() : s_(c.despues); });
    var r = hubMejoraEditar_(m.id, cambios, m.resumen); hechas.push({ id: m.id, ok: r.ok, error: r.error || '' });
  });
  return { ok: true, editadas: hechas };
}
