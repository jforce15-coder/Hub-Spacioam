/* ═══ LA ENTRADA DE HOSPITABLE: SU LLAVE (27-dic-2026) ═══
   Los mensajes y los cambios de reserva de Hospitable entran por doPost (Código.js) con la llave WEBHOOK_KEY en su
   dirección (?k=). La entrada pide siempre esa llave: si la Propiedad falta, no entra nada hasta ponerla.
   Como Hospitable recibe la misma respuesta y no reintenta, la falta se dice aquí:
     · webhookLlaveRevisar_: desde procesarCola (cada minuto) y desde doPost; avisa como mucho una vez por hora, por las
       vías de siempre (correo de alertas y la app del administrador principal). Con la llave puesta solo lee una propiedad.
     · webhookSilencioRevisar_: con la llave puesta, avisa si lleva varias horas de día sin entrar nada (abajo).
     · webhookLlaveFalta_: lo leen la salud de Alma (saludAlma_) y la página del Hub (saludAlma, index.html).
   Check con dobles: .github/entrada-hospitable.js */
var WEBHOOK_LLAVE_AVISO_S_ = 3600;

function webhookLlaveFalta_() { return !PropertiesService.getScriptProperties().getProperty('WEBHOOK_KEY'); }

function webhookLlaveRevisar_() {
  if (!webhookLlaveFalta_()) return false;
  /* La marca va antes de avisar: sin caché no se avisa (el siguiente minuto prueba otra vez), así nunca sale una ráfaga. */
  var c = CacheService.getScriptCache();
  if (c.get('whllave_aviso')) return false;
  c.put('whllave_aviso', '1', WEBHOOK_LLAVE_AVISO_S_);
  console.error('Entrada de Hospitable: falta WEBHOOK_KEY');
  var titulo = 'ALMA · los mensajes de Hospitable no están entrando',
    texto = 'Falta la llave de la entrada de Hospitable (WEBHOOK_KEY, en las Propiedades del script del Hub). Mientras falte no entran los mensajes nuevos ni los cambios de reserva: ' +
      'atiéndelos directo en Hospitable. Se arregla poniendo ahí la misma llave que lleva la dirección guardada en Hospitable. Vuelvo a avisar en una hora si sigue igual.';
  try { notificar_(CFG.WHATSAPP_JUAN, titulo, texto); } catch (e) { console.error('webhookLlaveRevisar_ correo: ' + e); }   // sin conv: es de la entrada, no de una conversación
  try { var jefe = chatPrincipal_(); if (jefe && jefe.email) pushA_([jefe.email], titulo, texto, '', { origen: 'vigia', ver: 'noti' }); } catch (e) { console.error('webhookLlaveRevisar_ app: ' + e); }   // sin conv: es de la entrada, no de una conversación
  return true;
}

/* ── Lleva horas sin entrar nada ──
   Cuenta solo las horas de 7 a 22 (de noche casi no escribe nadie). El plazo sale del ritmo de cada día: la pausa más larga de
   cada uno de los últimos 14 días; se toma la segunda más larga (una caída vieja no cuenta) y se le suma la mitad, entre 4 y 10
   horas. Con menos de 3 días anotados, 6 horas. Un aviso al pasar el plazo y otro cada 12 horas mientras siga igual.
   WEBHOOK_TS: lo último que entró (se anota cada 10 min como mucho) · WEBHOOK_PAUSAS: { día: pausa más larga, en minutos }. */
var WEBHOOK_DIA_ = [7, 22], WEBHOOK_PLAZO_H_ = { min: 4, max: 10, sin: 6 }, WEBHOOK_UTC_H_ = -6;   // Guatemala no cambia de hora
/* Minutos de día (de 7 a 22, hora de Guatemala) entre dos momentos. */
function webhookMinDia_(a, b) {
  var D = 86400000, H = 3600000, des = WEBHOOK_UTC_H_ * H, x = a + des, y = b + des, t = 0;
  for (var d = Math.floor(Math.max(x, y - 30 * D) / D); d * D < y; d++) t += Math.max(0, Math.min(y, d * D + WEBHOOK_DIA_[1] * H) - Math.max(x, d * D + WEBHOOK_DIA_[0] * H));
  return Math.round(t / 60000);
}
function webhookPausas_(p) { var o = null; try { o = JSON.parse(p.getProperty('WEBHOOK_PAUSAS') || '{}'); } catch (e) {} return o && typeof o === 'object' ? o : {}; }
function webhookPlazoMin_(pausas) {
  var v = Object.keys(pausas).map(function (k) { return Number(pausas[k]) || 0; }).sort(function (a, b) { return b - a; }), L = WEBHOOK_PLAZO_H_;
  return v.length < 3 ? L.sin * 60 : Math.round(Math.max(L.min * 60, Math.min(L.max * 60, v[1] * 1.5)));
}
/* Entró algo con su llave (doPost). */
function webhookLlego_() {
  var c = CacheService.getScriptCache(), p = PropertiesService.getScriptProperties(), ahora = Date.now();
  if (c.get('wh_llego') && !p.getProperty('WEBHOOK_SILENCIO')) return;
  c.put('wh_llego', '1', 600);
  var antes = Number(p.getProperty('WEBHOOK_TS')) || 0;
  p.setProperty('WEBHOOK_TS', String(ahora));
  if (p.getProperty('WEBHOOK_SILENCIO')) p.deleteProperty('WEBHOOK_SILENCIO');
  if (!antes) return;
  var o = webhookPausas_(p), hoy = new Date(ahora + WEBHOOK_UTC_H_ * 3600000).toISOString().slice(0, 10), m = webhookMinDia_(antes, ahora);
  if (o[hoy] != null && m <= o[hoy]) return;
  o[hoy] = m; Object.keys(o).sort().slice(0, -14).forEach(function (k) { delete o[k]; });
  p.setProperty('WEBHOOK_PAUSAS', JSON.stringify(o));
}
/* Desde procesarCola, cada 15 min como mucho. */
function webhookSilencioRevisar_() {
  var c = CacheService.getScriptCache(); if (c.get('wh_silencio')) return false;
  c.put('wh_silencio', '1', 900);
  var p = PropertiesService.getScriptProperties(), ahora = Date.now(), ult = Number(p.getProperty('WEBHOOK_TS')) || 0;
  if (!ult) { p.setProperty('WEBHOOK_TS', String(ahora)); return false; }   // la primera vez empieza a contar
  var min = webhookMinDia_(ult, ahora); if (min < webhookPlazoMin_(webhookPausas_(p))) return false;
  var h = new Date(ahora + WEBHOOK_UTC_H_ * 3600000).getUTCHours(); if (h < WEBHOOK_DIA_[0] || h >= WEBHOOK_DIA_[1]) return false;
  if (ahora - (Number(p.getProperty('WEBHOOK_SILENCIO')) || 0) < 12 * 3600000) return false;
  p.setProperty('WEBHOOK_SILENCIO', String(ahora));
  var titulo = 'ALMA · hace ' + Math.floor(min / 60) + ' horas que no entra nada de Hospitable',
    texto = 'No ha entrado ningún mensaje ni cambio de reserva de Hospitable desde el ' + Utilities.formatDate(new Date(ult), CFG.TZ, 'dd/MM HH:mm') + ' (sin contar la noche), más que lo normal de estos días. ' +
      'Abre Hospitable: si ahí hay mensajes nuevos que no están en el Hub, atiéndelos directo y revisa que la dirección del webhook siga activa y con la misma llave. Si no hay nada nuevo, solo fue un día tranquilo.';
  try { notificar_(CFG.WHATSAPP_JUAN, titulo, texto); } catch (e) { console.error('webhookSilencioRevisar_ correo: ' + e); }   // sin conv: es de la entrada, no de una conversación
  try { var jefe = chatPrincipal_(); if (jefe && jefe.email) pushA_([jefe.email], titulo, texto, '', { origen: 'vigia', ver: 'noti' }); } catch (e) { console.error('webhookSilencioRevisar_ app: ' + e); }   // sin conv: es de la entrada, no de una conversación
  return true;
}
