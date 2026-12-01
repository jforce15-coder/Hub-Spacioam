/* ═══ VIGÍA · CORREO (Juan eligió «A: correo + WhatsApp», 30-nov-2026) ═══════════════════════════════════════════════
   Un Apps Script aparte del Hub (cuenta alma@; lo crea y lo publica el Mudador: «vigia-correo» en traslado/proyectos.json)
   que hace una sola cosa: mandar el correo «ALMA no responde» y el de «ALMA volvió» cuando se lo pide el Vigía de ALMA en
   Cloudflare (infra/cloudflare/vigia-alma.js). Como no comparte nada con el Hub, el aviso sale aunque el Hub esté roto.
   Permisos: solo mandar correo (script.send_mail). No llama a internet, no abre hojas ni lee correos.
   Seguridad:
     · Cada pedido trae la llave del Vigía. Aquí vive solo su huella SHA-256 (VIGIA_HUELLA_; el repo es público); la llave
       está en los secretos del Worker y en las Propiedades del Hub. Para cambiarla: llave nueva en los dos y su huella aquí
       (o en la Propiedad VIGIA_HUELLA, que manda sobre la del código).
     · Los textos salen de aquí, con plantillas fijas: el pedido solo trae el tipo, horas y minutos y un motivo de una lista.
     · Tope: 4 correos por hora y 12 al día; el mismo aviso (tipo + desde) sale una sola vez.
   El destinatario: el Hub, cuando está sano, manda una vez al día el correo del administrador principal (apps-script/vigia.js)
   y queda en las Propiedades (VIGIA_DESTINATARIO); nunca en el código ni en el Worker. Sin él no sale nada (y se dice).
   El paso de Juan (una vez): abrir el proyecto en script.google.com con alma@ → función vigiaPermitir → Ejecutar → Permitir.
   Check con dobles: .github/vigia-alma.js. Glosario: «Vigía de ALMA». */

var VIGIA_HUELLA_ = 'a52f8c182c84642e919349be472f01e27fe64cc3cc1eb13b0051a2a3fe925052';
var VIGIA_V_ = 1;
var VIGIA_ZONA_ = 'America/Guatemala';
var VIGIA_TOPE_HORA_ = 4, VIGIA_TOPE_DIA_ = 12;
var VIGIA_MOTIVOS_ = {
  no_contesta: 'El Hub no contestó en 3 intentos seguidos (se cayó Google, se acabó el cupo o el script no arranca).',
  error: 'El Hub contesta con un error: su código está roto (pasa, por ejemplo, después de publicar un cambio).'
};
var VIGIA_DETALLES_ = ['SyntaxError', 'TypeError', 'ReferenceError', 'RangeError'];
var VIGIA_PIE_ = 'Te escribe el Vigía de ALMA, un programa aparte (Cloudflare y este correo), porque ALMA no puede avisarte ella misma.';

/* ── La app web ── */
function doGet() {
  var p = PropertiesService.getScriptProperties();
  return vigiaSalida_({ ok: true, vigia_correo: true, v: VIGIA_V_, destinatario: !!p.getProperty('VIGIA_DESTINATARIO') });
}
function doPost(e) {
  var b = {};
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}') || {}; } catch (x) { return vigiaSalida_({ ok: false, error: 'json' }); }
  if (!vigiaLlaveOk_(b.llave)) { Utilities.sleep(300); return vigiaSalida_({ ok: false, error: 'llave' }); }
  try {
    if (b.vigia === 'destinatario') return vigiaSalida_(vigiaGuardarDestinatario_(b.correo));
    if (b.vigia === 'aviso') return vigiaSalida_(vigiaAviso_(b, Date.now()));
    if (b.vigia === 'estado') return vigiaSalida_(vigiaEstado_(Date.now()));
    return vigiaSalida_({ ok: false, error: 'accion' });
  } catch (x) {
    console.error('vigía correo: ' + ((x && x.stack) || x));
    return vigiaSalida_({ ok: false, error: 'interno' });
  }
}
function vigiaSalida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ── El paso de Juan: da el permiso de mandar correos (no manda nada) ── */
function vigiaPermitir() {
  var quedan = MailApp.getRemainingDailyQuota();
  var hay = !!PropertiesService.getScriptProperties().getProperty('VIGIA_DESTINATARIO');
  console.log('Listo: el Vigía · correo ya puede mandar correos (' + quedan + ' disponibles hoy). Destinatario: ' +
    (hay ? 'ya lo mandó el Hub.' : 'todavía no; el Hub lo manda en la próxima hora.') + ' Avísale a Claude.');
}

/* ── La llave: solo su huella ── */
function vigiaHex_(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}
function vigiaLlaveOk_(llave) {
  llave = String(llave || ''); if (llave.length < 32) return false;
  var h = vigiaHex_(llave), propia = PropertiesService.getScriptProperties().getProperty('VIGIA_HUELLA');
  return vigiaIgual_(h, propia || VIGIA_HUELLA_);
}
function vigiaIgual_(a, b) {
  a = String(a); b = String(b); if (a.length !== b.length) return false;
  var d = 0; for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/* ── El destinatario (lo manda el Hub) ── */
function vigiaGuardarDestinatario_(correo) {
  correo = String(correo || '').trim().toLowerCase();
  if (!/^[^\s@<>(),;:"]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(correo) || correo.length > 120) return { ok: false, error: 'correo' };
  var p = PropertiesService.getScriptProperties(), antes = p.getProperty('VIGIA_DESTINATARIO');
  if (antes !== correo) p.setProperty('VIGIA_DESTINATARIO', correo);
  p.setProperty('VIGIA_DESTINATARIO_EL', String(Date.now()));
  return { ok: true, cambio: antes !== correo };
}

/* ── El aviso ── */
function vigiaHora_(t) { return Utilities.formatDate(new Date(Number(t)), VIGIA_ZONA_, 'd MMM HH:mm'); }
function vigiaDuracion_(min) {
  min = Math.max(0, Math.round(Number(min) || 0));
  if (min < 60) return min + ' min';
  var h = Math.floor(min / 60), m = min % 60;
  if (h < 24) return h + ' h' + (m ? ' ' + m + ' min' : '');
  var d = Math.floor(h / 24), hh = h % 24;
  return d + (d === 1 ? ' día' : ' días') + (hh ? ' ' + hh + ' h' : '');
}
/* Asunto y texto con plantillas fijas: del pedido solo se usan números y códigos de una lista. */
function vigiaTexto_(b, ahora) {
  var desde = Number(b.desde) > 0 && Number(b.desde) <= ahora ? Number(b.desde) : ahora;
  if (b.tipo === 'caida') {
    var motivo = VIGIA_MOTIVOS_[b.motivo] || VIGIA_MOTIVOS_.no_contesta;
    var detalle = VIGIA_DETALLES_.indexOf(String(b.detalle || '')) >= 0 ? ' Google dice: ' + b.detalle + '.' : '';
    return { asunto: 'ALMA no responde', texto: [
      'ALMA no responde desde el ' + vigiaHora_(desde) + ' (hora de Guatemala).', '',
      motivo + detalle, '',
      'Mientras siga así, ALMA no contesta a huéspedes ni procesa WhatsApp, el Hub ni los envíos a recepción.',
      'Qué hacer: pídele a Claude que lo revise. Te escribo otra vez cuando ALMA vuelva.', '', VIGIA_PIE_].join('\n') };
  }
  if (b.tipo === 'reloj') {
    var min = Math.max(0, Math.round(Number(b.min) || 0));
    return { asunto: 'El reloj de ALMA está detenido', texto: [
      'ALMA contesta, pero su reloj de cada minuto no corre' + (min ? ' desde hace ' + vigiaDuracion_(min) : '') + ' (lo vi el ' + vigiaHora_(desde) + ', hora de Guatemala).', '',
      'Mientras siga así, ALMA no atiende la cola de huéspedes ni los envíos. Suele ser el activador detenido o el cupo de Google.',
      'Te escribo por correo porque el WhatsApp no salió. Qué hacer: pídele a Claude que lo revise. Te escribo otra vez cuando vuelva.', '', VIGIA_PIE_].join('\n') };
  }
  if (b.tipo === 'volvio') {
    var dur = Number(b.duracion_min) >= 0 && b.duracion_min !== '' && b.duracion_min != null ? Number(b.duracion_min) : Math.round((ahora - desde) / 60000);
    return { asunto: 'ALMA volvió', texto: [
      'ALMA volvió a la normalidad el ' + vigiaHora_(ahora) + ' (hora de Guatemala).', '',
      'Estuvo con problemas ' + vigiaDuracion_(dur) + ', desde el ' + vigiaHora_(desde) + '.', '', VIGIA_PIE_].join('\n') };
  }
  return null;
}
function vigiaAviso_(b, ahora) {
  var t = vigiaTexto_(b, ahora); if (!t) return { ok: false, error: 'tipo' };
  var p = PropertiesService.getScriptProperties(), para = p.getProperty('VIGIA_DESTINATARIO');
  if (!para) return { ok: false, error: 'sin_destinatario' };
  var candado = LockService.getScriptLock(); candado.waitLock(10000);
  try {
    var hechos = []; try { hechos = JSON.parse(p.getProperty('VIGIA_ENVIOS') || '[]') || []; } catch (x) {}
    hechos = hechos.filter(function (h) { return h && ahora - Number(h.t) < 86400000; });
    var clave = String(b.tipo) + ':' + String(Number(b.desde) || 0);
    if (hechos.some(function (h) { return h.k === clave; })) return { ok: true, ya: true };
    if (hechos.filter(function (h) { return ahora - Number(h.t) < 3600000; }).length >= VIGIA_TOPE_HORA_ || hechos.length >= VIGIA_TOPE_DIA_)
      return { ok: false, error: 'tope' };
    MailApp.sendEmail({ to: para, subject: t.asunto, body: t.texto, name: 'Vigía de ALMA' });
    hechos.push({ t: ahora, k: clave });
    p.setProperty('VIGIA_ENVIOS', JSON.stringify(hechos.slice(-30)));
    return { ok: true };
  } finally { candado.releaseLock(); }
}
function vigiaEstado_(ahora) {
  var p = PropertiesService.getScriptProperties(), hechos = [];
  try { hechos = JSON.parse(p.getProperty('VIGIA_ENVIOS') || '[]') || []; } catch (x) {}
  return { ok: true, v: VIGIA_V_, destinatario: !!p.getProperty('VIGIA_DESTINATARIO'),
    enviados_hora: hechos.filter(function (h) { return ahora - Number(h.t) < 3600000; }).length,
    enviados_dia: hechos.filter(function (h) { return ahora - Number(h.t) < 86400000; }).length };
}
