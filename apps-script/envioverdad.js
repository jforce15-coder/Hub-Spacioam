/* ═══ ¿SE ENVIÓ? UNA SOLA VERDAD (Juan, 5-dic-2026: «Alma me dijo 2 veces después del envío que el mensaje no se había
   enviado. Revisar para que no vuelva a pasar») ═══════════════════════════════════════════════════════════════════════
   Lo que pasó (5-dic, UTC): a las 17:52:27 el aviso del técnico le salió a la huésped de una unidad por la plataforma (el
   envío de fondo tras el sí de Juan en la llamada). A las 17:53:57 la app abrió una llamada para contárselo (ALMA ABRE):
   «Listo: le llegó a …». Al colgar, la auditoría de la llamada (prometerAuditarLlamada_, prometer.js) solo miró ESA
   transcripción: antes de la frase no había ninguna herramienta, así que abrió un Pendiente «… sin que hubiera salido ningún
   mensaje antes. Puede que no le haya llegado nada. ¿Lo mando?», que además quedó como el tema «Mensaje … no confirmado»
   («no hay registro de que se haya enviado»). Nadie consultó el registro de envíos, donde el envío estaba.
   Ahora toda respuesta sobre si algo se envió sale de envioVerdad_, que consulta, en este orden:
     1. el registro de envíos del Hub: las acciones hechas y sin error del chat y de las llamadas (opFilas_), de las últimas
        ENVIO_VERDAD_H_ horas o desde «desde» (un envío fallido no cuenta);
     2. la plataforma: el hilo de la reserva en la bandeja (ALMA_INBOX, lo que avisa Hospitable): un mensaje del anfitrión
        después de «desde», en la reserva cuyo huésped y unidad coinciden (no la siguiente reserva de la misma unidad);
     3. con borradores: el que espera el sí de Juan (gana solo si es más nuevo que el envío); con curso: lo que sigue en
        segundo plano.
   Nunca dice «no salió»: sin nada que lo pruebe es «sin_registro» («no lo encuentro»), y quien la usa lo dice así y revisa.
   La usan la respuesta a «¿se envió?» en el chat, la app, el Modo calle, la voz local y la secretaria de la llamada
   (vivoEstado_, turnovivo.js) y la auditoría de la llamada (si el envío está, no hay Pendiente).
   Check con dobles (el caso, con datos de ejemplo): .github/envio-verdad.js. */

var ENVIO_VERDAD_H_ = 12;   // sin «desde»: los envíos de estas horas
/* Palabras que no dicen a quién (verbos de enviar, relleno): con ellas, «le llegó» coincidiría con cualquier cosa. */
var ENVIO_VERDAD_VACIAS_ = {};
('alma que con del los las una uno para por pase paso como esta este eso esto cuentame cuenta estado quedo hizo hiciste ' +
  'escribiste mandaste enviaste respondiste contestaste mensaje mensajes huesped huespeda pendiente envio enviar enviado enviada ' +
  'salio salida pedido tema sobre tienes tiene listo lista listos listas habia pedi pediste encargue terminaste terminado ' +
  'acabaste claudio llego llegaron envie mande mando todavia hecho perfecto plataforma whatsapp').split(' ').forEach(function (w) { ENVIO_VERDAD_VACIAS_[w] = 1; });

function envioVerdadNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
/* Las palabras que dicen a quién: nombres y lugares (4 letras o más) y la unidad («64A», «1808»). */
function envioVerdadPalabras_(t) {
  var vistas = {};
  return envioVerdadNorm_(t).split(' ').filter(function (w) {
    var sirve = (w.length >= 4 && !ENVIO_VERDAD_VACIAS_[w]) || (/\d/.test(w) && w.length >= 2);
    if (!sirve || vistas[w]) return false; vistas[w] = 1; return true;
  });
}
/* Cuántas palabras del sujeto están en el texto (al inicio de una palabra o, si es larga, sus 4 primeras letras: el dictado
   escribe «Bonavides» por «Bonadiez»). Coincide con al menos min (o todas, si son menos). */
function envioVerdadCoincide_(pal, texto, min) {
  pal = pal || []; if (!pal.length) return false;
  var n = ' ' + envioVerdadNorm_(texto) + ' ', c = 0;
  pal.forEach(function (w) { if (n.indexOf(' ' + w) >= 0 || (w.length >= 6 && n.indexOf(' ' + w.slice(0, 4)) >= 0)) c++; });
  return c > 0 && c >= Math.min(min || 1, pal.length);
}

/* ── Las fuentes (puras) ── */
/* 1 · El registro de envíos del Hub: las acciones hechas, sin error, de Alma. → [{ para, resumen, ts, fuente }] */
function envioVerdadEnvios_(filas, desde) {
  var out = [];
  (filas || []).forEach(function (m) {
    var t = m ? new Date(m.ts).getTime() : 0;
    if (!m || m.de !== 'alma' || !(t >= desde)) return;
    (m.acciones || []).forEach(function (a) {
      var r = String((a && a.resumen) || ''); if (!a || a.error || a.en_espera || !(a.tipo === 'mensaje' || /^(Mensaje al huésped|WhatsApp a)/.test(r))) return;
      var partes = r.split(' · '), para = a.nombre || (/^WhatsApp a /.test(r) ? partes[0].replace(/^WhatsApp a /, '') : String(partes[1] || '').split(',')[0]);
      out.push({ para: String(para || '').trim(), resumen: r, ts: t, fuente: 'registro' });
    });
  });
  return out;
}
/* 2 · La plataforma: la bandeja (ALMA_INBOX) con lo último que escribió el anfitrión en cada reserva. → [{ para, resumen, texto, ts, fuente }] */
function envioVerdadHilos_(inbox, desde) {
  var out = [];
  (inbox || []).forEach(function (x) {
    if (!x || /^(wa|llamada|ig|fb|mail):/.test(String(x.conv_id || ''))) return;   // WhatsApp y los demás ya están en el registro
    var t = Date.parse(x.ultimo_host_ts || (x.ultimo_de === 'host' ? x.ultimo_ts : '') || '') || 0;
    if (!(t >= desde)) return;
    if (Math.abs((Date.parse(x.ultimo_auto_ts || '') || 0) - t) < 60000) return;   // lo último fue un automático de Hospitable, no un envío nuestro
    if (x.ultimo_de === 'host' && envioVerdadEsAcuse_(x.ultimo_texto)) return;   // el acuse «Recibido…» de Alma no es el mensaje que se pidió (abajo)
    var quien = String(x.huesped || '').trim(), unidad = String(x.propiedad || '').trim();
    out.push({ para: quien, resumen: 'Mensaje en la plataforma · ' + quien + (unidad ? ', ' + unidad : ''), texto: quien + ' ' + unidad + ' ' + String(x.codigo || ''), ts: t, fuente: 'plataforma' });
  });
  return out;
}

/* ═══ EL ACUSE NO ES EL ENVÍO (Juan, 6-dic-2026) ═══════════════════════════════════════════════════════════════════════
   6-dic: la huésped escribió una queja; Alma le contestó al momento el acuse de contención («Recibido. Ya lo estamos
   revisando y una persona del equipo te escribe aquí en breve.», CONTENCION_BANCO_). Después, en una llamada, la voz dijo
   «ya quedó enviado» del mensaje que Juan dictó, y nada salió; la auditoría al colgar vio ese acuse en la plataforma, lo
   contó como el envío y no avisó. Ahora el último texto del anfitrión que es un acuse del banco no cuenta como «salió». */
function envioVerdadEsAcuse_(texto) {
  var t = String(texto || '').trim(); if (!t || typeof CONTENCION_BANCO_ === 'undefined' || !CONTENCION_BANCO_) return false;
  return Object.keys(CONTENCION_BANCO_).some(function (k) { return (CONTENCION_BANCO_[k] || []).some(function (v) { return String(v).trim() === t; }); });
}

/* ── El juez (puro): pal = palabras del sujeto; d = { envios, hilos, borradores, curso }; o = { min, unico } ──
   d.espera: lo que todavía está en la ventana para deshacer (envioespera.js): «en camino», nunca «salió».
   → { estado: 'espera_si' | 'en_espera' | 'salio' | 'en_curso' | 'sin_registro', envio, borrador, espera, curso } */
function envioVerdadDe_(pal, d, o) {
  o = o || {}; d = d || {};
  var min = o.min || 1, co = function (t) { return envioVerdadCoincide_(pal, t, min); };
  /* Con min ≥ 2 (la auditoría) o en la plataforma, también tiene que coincidir el nombre: la siguiente reserva de la misma
     unidad (otro huésped) comparte la unidad, no la persona. */
  var aEsa = function (x) { return envioVerdadCoincide_(pal, x.para, 1); };
  var eM = (d.envios || []).filter(function (x) { return co(x.resumen + ' ' + x.para) && (min < 2 || aEsa(x)); })
    .concat((d.hilos || []).filter(function (x) { return aEsa(x) && envioVerdadCoincide_(pal, x.texto, Math.max(min, 2)); }))
    .sort(function (a, b) { return a.ts - b.ts; });
  var B = d.borradores || [], bM = B.filter(function (b) { return co(b.para + ' ' + (b.propiedad || '') + ' ' + (b.texto || '')); });
  if (!bM.length && o.unico && B.length === 1 && !eM.length) bM = B;   // pregunta por un mensaje y solo uno espera su sí
  var e = eM.length ? eM[eM.length - 1] : null, b = bM[0] || null;
  if (b && !(e && b.ts && e.ts > b.ts)) return { estado: 'espera_si', borrador: b };
  var wM = (d.espera || []).filter(function (x) { return co(x.resumen + ' ' + x.para) && (min < 2 || aEsa(x)); });
  if (!wM.length && o.unico && (d.espera || []).length === 1 && !eM.length) wM = d.espera;
  var w = wM.length ? wM[wM.length - 1] : null;
  if (w && !(e && e.ts > w.ts)) return { estado: 'en_espera', espera: w };
  if (e) return { estado: 'salio', envio: e };
  var cM = (d.curso || []).filter(function (c) { return !pal.length || co((c.nombre || '') + ' ' + (c.pedido || c.texto || '')); });
  if (cM.length) return { estado: 'en_curso', curso: cM[cM.length - 1] };
  return { estado: 'sin_registro' };
}

/* ── La función de verdad ──
   sujeto: el texto («Listo: le llegó a Ana · Ciudad 12B») o sus palabras ya sacadas.
   o: { desde (ms), filas (las del registro, si ya se leyeron), min (palabras que deben coincidir), plataforma (false: sin la
        bandeja), borradores, curso, unico }.
   → lo de envioVerdadDe_ más { envios (todos los del registro en la ventana), palabras }. Nunca lanza. */
function envioVerdad_(adm, sujeto, o) {
  o = o || {};
  var desde = o.desde || (Date.now() - ENVIO_VERDAD_H_ * 3600000);
  var pal = Array.isArray(sujeto) ? sujeto : envioVerdadPalabras_(sujeto);
  var filas = o.filas; if (!filas) { try { filas = opFilas_(adm.email, 120); } catch (e) { console.error('envioVerdad_ registro: ' + e); filas = []; } }
  var d = { envios: envioVerdadEnvios_(filas, desde), hilos: [], borradores: [], curso: [], espera: [] };
  /* La ventana para deshacer (envioespera.js): lo que espera es «en camino»; lo que ya salió de ahí, al registro. Decisión 013 (docs/decisiones/013-ventana-para-deshacer.md). */
  if (typeof envioEsperaVerdad_ === 'function') { var V0 = envioEsperaVerdad_(adm, desde); d.espera = V0.pendientes; d.envios = d.envios.concat(V0.salidos).sort(function (a, b) { return a.ts - b.ts; }); }
  if (o.borradores && typeof vivoBorradores_ === 'function') { try { d.borradores = vivoBorradores_(adm); } catch (e) { console.error('envioVerdad_ borradores: ' + e); } }
  if (o.curso && typeof spEnCurso_ === 'function') { try { d.curso = spEnCurso_(adm); } catch (e) { console.error('envioVerdad_ en curso: ' + e); } }
  var v = envioVerdadDe_(pal, d, o);
  /* La plataforma solo si el registro no lo resolvió (leer la bandeja cuesta una hoja). */
  if (v.estado !== 'salio' && v.estado !== 'espera_si' && v.estado !== 'en_espera' && o.plataforma !== false && pal.length && typeof hubInbox_ === 'function') {
    try { d.hilos = envioVerdadHilos_(hubInbox_(), desde); if (d.hilos.length) v = envioVerdadDe_(pal, d, o); } catch (e) { console.error('envioVerdad_ plataforma: ' + e); }
  }
  v.envios = d.envios; v.palabras = pal;
  return v;
}
