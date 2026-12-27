/* ═══ LLEGA HOY Y NO TIENE SU PIN (27-dic-2026) ══════════════════════════════════════════════════════════════════════
   Una reserva confirmada para el mismo día no recibió el PIN automático de igloohome y nadie lo supo hasta que el huésped iba
   en camino: el Hub solo miraba el código cuando el huésped lo pedía (codigoPendiente_) o cuando el suyo vencía (codigoextension.js).
   Lo que hace (pinFaltaRevisar_, desde procesarCola, cada 5 min; nunca se pausa por cupo: es acceso de un huésped):
   · Cada reserva que llega hoy, desde las 8:00, en un apartamento con cerradura igloohome: ¿hay un código vigente en su
     conversación (codigoVigenteEnHilo_)? Cuenta el de igloohome y el que mandó el equipo a mano.
   · Si falta, espera PINF_GRACIA_MIN_ (el PIN de una reserva recién hecha tarda) y vuelve a leer la conversación y la reserva sin
     caché. Si sigue faltando y sigue confirmada, avisa al equipo por la vía de siempre (avisarAdmins_).
   · Si PINF_RECORDAR_MIN_ después todavía falta, un recordatorio. Dos avisos como mucho por reserva (y un
     reintento si la ejecución se cortó antes de avisar).
   · Si no se pudo leer su conversación en media hora, también avisa: no saber no es tenerlo.
   Al huésped no le manda nada y el aviso nunca lleva un código. A quién se le manda uno no cambia (Decisión 174).
   Estado en la propiedad PIN_FALTA. Decisión 219 (docs/decisiones/219-lo-que-alma-dice-tiene-una-persona.md). Prueba: .github/codigos-acceso.js. */
var PINF_PROP_ = 'PIN_FALTA', PINF_GRACIA_MIN_ = 20, PINF_RECORDAR_MIN_ = 45, PINF_CADA_SEG_ = 300, PINF_DESDE_ = '08:00', PINF_FALLOS_ = 6;

/* ¿Le toca un PIN de igloohome? Sin ficha o sin el dato, sí: un aviso de más es mejor que un huésped en la puerta. */
function pinFaltaAplica_(propiedad) {
  var j = null; try { j = (fichaJson_(propiedad) || {}).j; } catch (e) { console.error('pinFaltaAplica_: ' + e); }
  if (!j || !j.lock) return true;
  return j.lock === 'smart' && (!j.smartBrand || /igloo/i.test(j.smartBrand));
}
/* → 'si' | 'no' | 'nose' (la conversación no apareció o Hospitable no la dio). */
function pinFaltaTiene_(resId, r) {
  if (!resId) return 'nose';
  var h = null; try { h = hiloConv_(resId); } catch (e) { console.error('pinFaltaTiene_: ' + e); }
  if (!h || h.code !== 200) return 'nose';
  return codigoVigenteEnHilo_(h.hilo || [], { checkout: fecha_(r.checkout_date), propiedad: s_(r.property_name) }) ? 'si' : 'no';
}
/* La reserva como está ahora: cancelada, cambiada de fecha o todavía una solicitud no avisa. Si no se pudo leer, vale la hoja. */
function pinFaltaSigue_(resId, hoy) {
  if (!resId) return true;
  var q = null; try { q = hosp_('get', '/reservations/' + resId); } catch (e) {}
  if (!q || q.code !== 200) return true;
  var d = (q.json && q.json.data) || {}, est = s_(d.status) || s_(d.reservation_status && d.reservation_status.current && d.reservation_status.current.category), ci = (s_(d.check_in) || s_(d.arrival_date)).slice(0, 10);
  return (!est || reservaEstadoOk_(est)) && (!ci || ci === hoy);
}
function pinFaltaRevisar_() {
  var cache = CacheService.getScriptCache(); if (cache.get('pinf_rev')) return; cache.put('pinf_rev', '1', PINF_CADA_SEG_);
  var ahora = Date.now(), hoy = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd');
  if (Utilities.formatDate(new Date(ahora), CFG.TZ, 'HH:mm') < PINF_DESDE_) return;
  var p = PropertiesService.getScriptProperties(), antes = p.getProperty(PINF_PROP_) || '{}', E = {}; try { E = JSON.parse(antes) || {}; } catch (e) {}
  Object.keys(E).forEach(function (k) { if (E[k].dia !== hoy) delete E[k]; });
  leerTabla_(CFG.TAB_RESERVAS).filter(function (r) { return s_(r.code) && fecha_(r.checkin_date) === hoy && !/cancel|not.?accepted|denied|declin|request|pending|expired/i.test(s_(r.reservation_status || r.status)); }).forEach(function (r) {
    try { pinFaltaUna_(E, r, ahora, hoy); } catch (e) { console.error('pinFaltaUna_ ' + s_(r.code) + ': ' + e); }
  });
  var luego = JSON.stringify(E); if (luego !== antes) p.setProperty(PINF_PROP_, luego);
}
function pinFaltaUna_(E, r, ahora, hoy) {
  var k = s_(r.code), e = E[k], min = function (t) { return (ahora - t) / 60000; };
  var otra = !!(e && e.enviando && !e.re);   // se cortó entre la marca y el aviso: se reintenta una sola vez por reserva
  if (e && (e.ok || e.n >= 2 && !otra)) return;
  if (e && !otra && min(e.n ? e.avisado : e.visto) < (e.n ? PINF_RECORDAR_MIN_ : PINF_GRACIA_MIN_)) return;   // todavía no toca: ni una lectura
  if (!e && !pinFaltaAplica_(s_(r.property_name))) { E[k] = { dia: hoy, ok: 1 }; return; }
  var resId = extConv_(r), tiene = pinFaltaTiene_(resId, r);
  if (tiene === 'si') { E[k] = { dia: hoy, ok: 1 }; return; }
  if (!e) { E[k] = { dia: hoy, visto: ahora, n: 0 }; return; }
  if (tiene === 'nose' && (e.f = (e.f || 0) + 1) < PINF_FALLOS_) return;
  if (!pinFaltaSigue_(resId, hoy)) { e.ok = 1; return; }
  if (resId && codigoAvisoAbierto_(resId)) return;   // el huésped ya lo pidió y esa revisión avisa (codigoaviso.js)
  /* La marca va antes que el aviso: si la ejecución se corta después, no se repite cada 5 min. Sin marca no hay aviso.
     enviando se quita al volver: si sigue puesto, el aviso pudo no salir y la próxima pasada lo reintenta (otra). Tope: 3 envíos. */
  var de = Object.assign({ re: 0, enviando: 0, avisado: 0 }, e); if (otra) e.re = 1; else e.n++; e.avisado = ahora; e.enviando = 1;
  try { PropertiesService.getScriptProperties().setProperty(PINF_PROP_, JSON.stringify(E)); } catch (x) { Object.assign(e, de); console.error('pinFaltaUna_ ' + k + ': no pude guardar la marca, no aviso en esta pasada: ' + x); return; }
  avisarAdmins_('🔑 ALMA · ' + (e.n > 1 ? 'recordatorio, ' : '') + 'un huésped llega hoy sin su PIN · ' + s_(r.property_name),
    'Huésped: ' + [s_(r.guest_first_name), s_(r.guest_last_name)].join(' ').trim() + '\nPropiedad: ' + s_(r.property_name) + '\nReserva: ' + k + '\n\n' +
    (tiene === 'no' ? 'Llega hoy y en su conversación no hay ningún código de acceso vigente. El PIN de igloohome no salió solo.' : 'Llega hoy y no pude leer su conversación para saber si ya tiene su código.') +
    ' Revísalo y mándaselo desde su conversación.' + (e.n > 1 ? '' : ' Si en ' + PINF_RECORDAR_MIN_ + ' min sigue sin tenerlo, te vuelvo a avisar.'), true, resId || '');
  e.enviando = 0; try { PropertiesService.getScriptProperties().setProperty(PINF_PROP_, JSON.stringify(E)); } catch (x) { console.error('pinFaltaUna_ ' + k + ': avisé y no pude quitar la marca: ' + x); }
}
