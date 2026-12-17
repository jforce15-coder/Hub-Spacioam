/* ═══ VIGÍA DE ALMA, LA PARTE DEL HUB (Juan eligió «A: correo + WhatsApp», 30-nov-2026) ═══════════════════════════════
   El Vigía vive en Cloudflare (infra/cloudflare/vigia-alma.js): cada 10 min pregunta {"salud":1} y decide. Aquí, con la
   llave del robot (dsBotApi_, Código.js), solo lo que el Hub sabe hacer:
     · vigia_avisar { tipo: reloj | volvio, min, desde, duracion_min, whatsapp, peor }: ALMA contesta pero su reloj de cada
       minuto no corre → ALMA misma le escribe al principal por WhatsApp (waEnviar_: fuera de las 24 h va la plantilla).
       Antes de escribir revisa que siga siendo cierto (saludAlma_): si el reloj ya corre, no dice nada (vigente: false);
       «volví» solo si de verdad está sana. Textos fijos de aquí: el Worker solo manda el tipo y números. El mismo tipo,
       una vez cada 20 min. Todo queda en el registro (VIGIA_REGISTRO, los últimos 30), también la caída que solo avisó
       el correo (whatsapp: false).
     · vigia_config { url, llave }: guarda el /exec del Vigía · correo y su llave (solo si calza con la huella; nunca la
       devuelve). vigia_destinatario: le manda ya el correo del principal. vigia_estado: config (sí/no), registro y día.
   Una vez al día, desde aprender, el Hub le manda al Vigía · correo (vigia-correo/) el correo del administrador principal:
   así el destinatario no vive en el repo ni en el Worker. Check con dobles: .github/vigia-alma.js. */

var VIGIA_HUELLA_ = 'a52f8c182c84642e919349be472f01e27fe64cc3cc1eb13b0051a2a3fe925052';   // la misma de vigia-correo/vigia.js
var VIGIA_URL_RE_ = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
var VIGIA_WA_CADA_MIN_ = 20;
var VIGIA_PULSO_MAX_MIN_ = 10;   // como PULSO_MAX_MIN del Worker: hasta 10 min sin pulso todavía es «corre»

function vigiaRobot_(b) {
  b = b || {};
  if (b.action === 'vigia_avisar') return vigiaAvisar_(b);
  if (b.action === 'vigia_config') return vigiaConfig_(b);
  if (b.action === 'vigia_destinatario') return vigiaDestinatario_(true);
  if (b.action === 'vigia_estado') return vigiaEstado_();
  return { ok: false, error: 'accion' };
}

function vigiaHuellaOk_(llave) {
  llave = String(llave || ''); if (llave.length < 32) return false;
  var h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, llave, Utilities.Charset.UTF_8)
    .map(function (x) { return ('0' + (x & 0xff).toString(16)).slice(-2); }).join('');
  return h === VIGIA_HUELLA_;
}

function vigiaAnotar_(o) {
  try {
    var p = PropertiesService.getScriptProperties(), l = [];
    try { l = JSON.parse(p.getProperty('VIGIA_REGISTRO') || '[]') || []; } catch (e) {}
    l.push(Object.assign({ t: new Date().toISOString() }, o));
    p.setProperty('VIGIA_REGISTRO', JSON.stringify(l.slice(-30)));
  } catch (e) { console.error('vigiaAnotar_: ' + e); }
  console.log('Vigía: ' + JSON.stringify(o));
}

function vigiaMin_(x) { var n = Math.round(Number(x)); return isFinite(n) && n >= 0 ? Math.min(n, 525600) : 0; }
function vigiaDuracion_(min) {
  if (min < 60) return min + ' min';
  var h = Math.floor(min / 60), m = min % 60;
  if (h < 24) return h + ' h' + (m ? ' ' + m + ' min' : '');
  var d = Math.floor(h / 24), hh = h % 24;
  return d + (d === 1 ? ' día' : ' días') + (hh ? ' ' + hh + ' h' : '');
}
function vigiaTexto_(tipo, b) {
  if (tipo === 'reloj') {
    var min = vigiaMin_(b.min);
    return 'Alma · Mi reloj de cada minuto se detuvo' + (min ? ' hace ' + vigiaDuracion_(min) : '') +
      '. Sigo contestando, pero no atiendo la cola de huéspedes ni los envíos. Pídele a Claude que lo revise.';
  }
  var desde = Number(b.desde) > 0 ? Utilities.formatDate(new Date(Number(b.desde)), CFG.TZ, 'HH:mm') : '';
  return 'Alma · Ya volví a la normalidad. Estuve con problemas ' + vigiaDuracion_(vigiaMin_(b.duracion_min)) + (desde ? ' (desde las ' + desde + ')' : '') + '.';
}

function vigiaAvisar_(b) {
  var tipo = String(b.tipo || '');
  if (tipo !== 'reloj' && tipo !== 'volvio') return { ok: false, error: 'tipo' };
  var salud = {}; try { salud = saludAlma_() || {}; } catch (e) {}
  var corre = Number(salud.pulso_min) >= 0 && Number(salud.pulso_min) <= VIGIA_PULSO_MAX_MIN_;
  var anota = { tipo: tipo, min: vigiaMin_(tipo === 'reloj' ? b.min : b.duracion_min), peor: String(b.peor || '').slice(0, 10) };
  /* Nada se dice sin comprobar que sigue siendo cierto: el reloj ya corre → no hay aviso; no está sana → no «volví». */
  if (tipo === 'reloj' && corre) { vigiaAnotar_(Object.assign(anota, { canal: 'whatsapp', ok: true, nota: 'ya corre' })); return { ok: true, vigente: false }; }
  if (tipo === 'volvio' && !corre) { vigiaAnotar_(Object.assign(anota, { canal: 'registro', ok: false, nota: 'aún sin reloj' })); return { ok: true, vigente: false, whatsapp: false }; }
  if (tipo === 'volvio' && !b.whatsapp) { vigiaAnotar_(Object.assign(anota, { canal: 'registro', ok: true, nota: 'avisó el correo' })); return { ok: true, whatsapp: false }; }
  var jefe = null; try { jefe = chatPrincipal_(); } catch (e) {}
  var num = jefe && (jefe.wa || (jefe.tels || [])[0]);
  if (!num) { vigiaAnotar_(Object.assign(anota, { canal: 'whatsapp', ok: false, nota: 'sin número' })); return { ok: false, error: 'sin_numero', whatsapp: false }; }
  var p = PropertiesService.getScriptProperties(), ult = {};
  try { ult = JSON.parse(p.getProperty('VIGIA_WA_ULTIMO') || '{}') || {}; } catch (e) {}
  if (ult[tipo] && Date.now() - Number(ult[tipo]) < VIGIA_WA_CADA_MIN_ * 60000) return { ok: true, ya: true, whatsapp: true };
  var r = {}; try { r = waEnviar_(num, vigiaTexto_(tipo, b)) || {}; } catch (e) { r = { ok: false, error: String(e) }; }
  /* Al principal el WhatsApp no le lleva avisos (Decisión 025): el aviso del vigía va a la app. */
  if (r.modo === 'app') { try { pushA_(jefe.email ? [jefe.email] : null, tipo === 'reloj' ? 'Alma · el reloj se detuvo' : 'Alma · volví a la normalidad', vigiaTexto_(tipo, b), '', { origen: 'vigia', ver: 'noti' }); } catch (e) {} }   // sin conv: la salud de Alma
  if (r.ok) { ult[tipo] = Date.now(); p.setProperty('VIGIA_WA_ULTIMO', JSON.stringify(ult)); }
  vigiaAnotar_(Object.assign(anota, { canal: 'whatsapp', ok: !!r.ok, modo: r.modo || '', nota: r.ok ? '' : String(r.error || '').slice(0, 120) }));
  return r.ok ? { ok: true, whatsapp: true, modo: r.modo || '' } : { ok: false, error: 'whatsapp', whatsapp: false };
}

function vigiaConfig_(b) {
  var p = PropertiesService.getScriptProperties(), hecho = {};
  if (b.url != null) {
    if (!VIGIA_URL_RE_.test(String(b.url))) return { ok: false, error: 'url' };
    p.setProperty('VIGIA_CORREO_URL', String(b.url)); hecho.url = true;
  }
  if (b.llave != null) {
    if (!vigiaHuellaOk_(b.llave)) return { ok: false, error: 'llave (no calza con la huella)' };
    p.setProperty('VIGIA_LLAVE', String(b.llave)); hecho.llave = true;
  }
  if (hecho.url || hecho.llave) p.deleteProperty('VIGIA_DEST_DIA');   // con datos nuevos, el destinatario se vuelve a mandar
  return Object.assign({ ok: true }, hecho);
}

/* Le manda al Vigía · correo el correo del principal: una vez al día (desde aprender) o ya (forzar). Nunca lo devuelve. */
function vigiaDestinatario_(forzar) {
  var p = PropertiesService.getScriptProperties(), url = p.getProperty('VIGIA_CORREO_URL'), llave = p.getProperty('VIGIA_LLAVE');
  if (!url || !llave) return { ok: false, error: 'sin_config' };
  var dia = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd');
  if (!forzar && p.getProperty('VIGIA_DEST_DIA') === dia) return { ok: true, ya: true };
  var jefe = null; try { jefe = chatPrincipal_(); } catch (e) {}
  if (!jefe || !jefe.email) return { ok: false, error: 'sin_principal' };
  var res = uf_(url, { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, followRedirects: true,
    payload: JSON.stringify({ vigia: 'destinatario', llave: llave, correo: jefe.email }) }, 'Otros');
  var j = {}; try { j = JSON.parse(res.getContentText()) || {}; } catch (e) {}
  if (!j.ok) return { ok: false, error: 'vigia_correo: ' + (j.error || ('respondió ' + res.getResponseCode())) };
  p.setProperty('VIGIA_DEST_DIA', dia);
  return { ok: true, cambio: !!j.cambio };
}
function vigiaDestinatarioSiToca_() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('VIGIA_CORREO_URL') || !p.getProperty('VIGIA_LLAVE')) return;
  var r = vigiaDestinatario_(false);
  if (!r.ok) console.error('vigiaDestinatario_: ' + r.error);
}

function vigiaEstado_() {
  var p = PropertiesService.getScriptProperties(), l = [];
  try { l = JSON.parse(p.getProperty('VIGIA_REGISTRO') || '[]') || []; } catch (e) {}
  return { ok: true, url: !!p.getProperty('VIGIA_CORREO_URL'), llave: !!p.getProperty('VIGIA_LLAVE'),
    destinatario_dia: p.getProperty('VIGIA_DEST_DIA') || '', registro: l.slice(-15) };
}
