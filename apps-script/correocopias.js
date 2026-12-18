/* ═══ CORREO · PUENTE DE COPIAS (Juan, 18-dic-2026) ════════════════════════════════════════════════════════════════════
   Juan: «Necesito configurar estos correos para poder verlos desde el app de Alma en la sección de correos… sobre todo
   jovalle@ y hola@, esos dos debería de poder revisarlos hoy mismo.»
   Por qué hace falta: spacioam.com recibe en el cPanel de GoDaddy (su MX es el servidor del cPanel), no en Google. Ahí no
   corre el puente de Gmail (correo-puente/Codigo.gs), que vive dentro de una cuenta de Google.
   Cómo entra: en el cPanel, cada buzón lleva un reenviador (Email → Forwarders) a la bandeja del Hub (alma@). El buzón se
   queda con su copia; a la bandeja del Hub llega otra con el «Para» intacto.
   Lo que hace este archivo: lo mismo que el puente de una cuenta, pero leyendo esas copias en la bandeja del Hub.
     · Cada CCOP_CADA_MIN_ minutos (procesarCola) busca lo nuevo dirigido a cada cuenta de copias (propiedad CORREO_COPIAS,
       robot correo_copias; las direcciones nunca van en el repo) y lo pasa por correoPuente_ con la llave de esa cuenta:
       se clasifica y aparece en Correos de la app como cualquier cuenta con puente.
     · Lo que pide la app se hace en la copia: Spam, Archivar y traerle el hilo a Alma.
     · Responder: sale desde la cuenta SOLO si Gmail del Hub la tiene en «Enviar como» (verificada con el SMTP del cPanel).
       Si no, nada sale desde alma@ (sería otra dirección): el hilo vuelve a borrador y la app dice qué falta.
   Las copias pueden caer en Spam de Gmail (el reenvío del cPanel rompe el SPF del remitente): se buscan también ahí. */

var CCOP_CADA_MIN_ = 10, CCOP_DIAS_ = 2, CCOP_HILOS_ = 50;

function ccopCfg_() {
  try { var l = JSON.parse(PropertiesService.getScriptProperties().getProperty('CORREO_COPIAS') || '[]'); return Array.isArray(l) ? l.map(function (d) { return String(d || '').toLowerCase(); }).filter(Boolean) : []; } catch (e) { return []; }
}
function ccopEsCopia_(cuenta) { return ccopCfg_().indexOf(String(cuenta || '').toLowerCase()) >= 0; }
/* ¿Este mensaje de la bandeja del Hub vino a una cuenta de copias? (el «Para» o la copia lo dicen; solo lee) */
function ccopPara_(m) {
  var l = ccopCfg_(); if (!l.length) return false;
  var para = ''; try { para = (String(m.getTo() || '') + ',' + String(m.getCc() || '')).toLowerCase(); } catch (e) { return false; }
  return l.some(function (d) { return para.indexOf(d) >= 0; });
}
/* ¿Gmail del Hub puede enviar como esa cuenta? (Ajustes → Cuentas → Enviar como, verificada) */
function ccopEnviaComo_(cuenta) {
  try { return (GmailApp.getAliases() || []).map(function (a) { return String(a).toLowerCase(); }).indexOf(String(cuenta || '').toLowerCase()) >= 0; } catch (e) { return false; }
}

function ccopAutomatico_(m) {
  var h = function (n) { try { return String(m.getHeader(n) || ''); } catch (e) { return ''; } }, as = h('Auto-Submitted').toLowerCase();
  return (as && as !== 'no') || /^(bulk|junk|list|auto_reply)$/i.test(h('Precedence').trim()) || !!h('X-Autoreply') || !!h('X-Autorespond') ||
    /^(respuesta automática|automatic reply|auto(matic)?[ -]?reply|out of (the )?office|fuera de la oficina)/i.test(String(m.getSubject() || ''));
}

/* Lo nuevo dirigido a una cuenta, como lo arma el puente (mismos campos). */
function ccopLeer_(dir, desde) {
  var q = '{to:' + dir + ' cc:' + dir + ' deliveredto:' + dir + '} after:' + Math.floor(desde / 1000) + ' in:anywhere -in:trash -in:sent -in:drafts -in:chats';
  var hilos = []; try { hilos = GmailApp.search(q, 0, CCOP_HILOS_) || []; } catch (e) { console.error('ccopLeer_: ' + e); return []; }
  var out = [];
  hilos.forEach(function (h) {
    h.getMessages().forEach(function (m) {
      var t = m.getDate().getTime(); if (t <= desde) return;
      var para = (String(m.getTo() || '') + ',' + String(m.getCc() || '')).toLowerCase(); if (para.indexOf(dir) < 0) return;   // en el hilo, solo lo que vino a esta cuenta
      var de = String(m.getFrom() || ''), dm = de.match(/^\s*"?(.*?)"?\s*<([^>]+)>\s*$/), quien = (dm ? dm[2] : de).trim().toLowerCase();
      if (quien === dir) return;   // lo que mandó la cuenta misma
      var lu = '', lup = ''; try { lu = m.getHeader('List-Unsubscribe') || ''; lup = m.getHeader('List-Unsubscribe-Post') || ''; } catch (e) {}
      out.push({ t: t, id: m.getId(), hilo: h.getId(), de: quien, de_nombre: dm ? dm[1] : '', asunto: m.getSubject(), fecha: m.getDate().toISOString(),
        cuerpo: String(m.getPlainBody() || '').slice(0, 1500), unsub_url: (lu.match(/<(https?:[^>]+)>/) || [])[1] || '',
        unsub_mailto: (lu.match(/<mailto:([^>]+)>/) || [])[1] || '', unsub_un_clic: /one-click/i.test(lup), auto: ccopAutomatico_(m) });
    });
  });
  out.sort(function (a, b) { return a.t - b.t; });
  return out.slice(0, 60);   // lo más viejo primero; lo demás en la próxima vuelta
}

/* Lo que pidió la app, en la copia de la bandeja del Hub. Devuelve los hilos que Alma pidió leer. */
function ccopHacer_(dir, acciones) {
  var leer = [], envia = null;
  (acciones || []).forEach(function (a) {
    try {
      if (a.accion === 'leer') { if (leer.indexOf(a.hilo) < 0) leer.push(a.hilo); return; }
      var h = GmailApp.getThreadById(a.hilo); if (!h) return;
      if (a.accion === 'spam') h.moveToSpam();
      else if (a.accion === 'archivar') h.moveToArchive();
      else if (a.accion === 'responder' && a.texto) {
        if (envia === null) envia = ccopEnviaComo_(dir);
        if (!envia) { ccopSinEnvio_(dir, a); return; }   // nunca sale desde alma@ a nombre de otra cuenta
        var ms = h.getMessages().filter(function (m) { return String(m.getFrom() || '').toLowerCase().indexOf(dir) < 0; });
        if (ms.length) ms[ms.length - 1].reply(a.texto, { from: dir });
      }
    } catch (e) { console.error('ccop ' + a.accion + ': ' + e); }
  });
  return leer;
}
/* Sin «Enviar como»: el texto queda de borrador en su hilo y la app lo dice (no se pierde ni sale de otra dirección). */
function ccopSinEnvio_(dir, a) {
  var h = correoHilo_(dir, a.hilo) || { hilo: a.hilo, cuenta: dir, enviados: 0 };
  h.estado = 'borrador'; h.borrador = String(a.texto); h.instruccion = 'No salió: falta «Enviar como» ' + dir + ' en Gmail de Alma.';
  if (Number(h.enviados) > 0) h.enviados = Number(h.enviados) - 1;
  h.actualizado = new Date().toISOString();
  agGuardar_(hojaCorreoHilos_(), CORREO_HILOS_CAB_, h);
}

/* Una vuelta: cada cuenta de copias, como una vuelta del puente. */
function correoCopiasRevisar_(forzar) {
  var dirs = ccopCfg_(); if (!dirs.length) return { ok: true, sin_cuentas: true };
  var sp = PropertiesService.getScriptProperties(), ult = Number(sp.getProperty('CORREO_COPIAS_ULTIMA') || 0);
  if (!forzar && Date.now() - ult < CCOP_CADA_MIN_ * 60000) return { ok: true, espera: true };
  sp.setProperty('CORREO_COPIAS_ULTIMA', String(Date.now()));
  var res = [];
  dirs.forEach(function (dir, i) {
    var c = correoCuenta_(dir); if (!c || !c.llave) { res.push({ cuenta: i, error: 'sin cuenta' }); return; }
    var k = 'CORREO_COPIAS_DESDE_' + dir, desde = Number(sp.getProperty(k) || (Date.now() - CCOP_DIAS_ * 86400000));
    var correos = ccopLeer_(dir, desde);
    var j = correoPuente_({ cuenta: dir, llave: c.llave, correos: correos.map(function (m) { var o = Object.assign({}, m); delete o.t; return o; }) });
    if (!j.ok) { res.push({ cuenta: i, error: j.error }); return; }
    if (correos.length) sp.setProperty(k, String(correos[correos.length - 1].t));
    var leer = ccopHacer_(dir, j.acciones);
    if (leer.length) {
      var hilos = leer.slice(0, 5).map(function (id) {
        var h = GmailApp.getThreadById(id); if (!h) return null;
        return { hilo: id, mensajes: h.getMessages().slice(-8).map(function (m) { return { de: m.getFrom(), fecha: m.getDate().toISOString(), cuerpo: String(m.getPlainBody() || '').slice(0, 3000), auto: ccopAutomatico_(m) }; }) };
      }).filter(Boolean);
      var j2 = correoPuente_({ cuenta: dir, llave: c.llave, correos: [], hilos: hilos });
      if (j2.ok) ccopHacer_(dir, j2.acciones);
    }
    res.push({ cuenta: i, nuevos: correos.length, guardados: j.guardados || 0 });
  });
  return { ok: true, cuentas: res };
}

/* Robot correo_copias: { cuentas: [{dir, nombre, proyecto}] } nombra las cuentas de copias (crea su fila con llave, como
   «conectar»); { revisar: true } corre una vuelta ya. Responde sin direcciones: nombre, última vuelta y si puede enviar. */
function ccopRobot_(b) {
  var sp = PropertiesService.getScriptProperties();
  if (Array.isArray(b.cuentas)) {
    var l = b.cuentas.filter(function (c) { return c && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(c.dir || '')); });
    l.forEach(function (x) {
      var dir = String(x.dir).toLowerCase(), c = correoCuenta_(dir) || { cuenta: dir, creada: new Date().toISOString(), acciones: '[]' };
      c.nombre = String(x.nombre || c.nombre || dir.split('@')[0]).slice(0, 60); c.proyecto = String(x.proyecto || c.proyecto || '').slice(0, 60);
      if (!c.llave) c.llave = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
      agGuardar_(hojaCorreoCuentas_(), CORREO_CUENTAS_CAB_, c);
    });
    sp.setProperty('CORREO_COPIAS', JSON.stringify(l.map(function (c) { return String(c.dir).toLowerCase(); })));
  }
  var vuelta = b.revisar ? correoCopiasRevisar_(true) : null;
  return { ok: true, vuelta: vuelta, cuentas: ccopCfg_().map(function (d) { var c = correoCuenta_(d) || {}; return { nombre: c.nombre || '', proyecto: c.proyecto || '', ultima: c.ultima || '', envia_como: ccopEnviaComo_(d) }; }) };
}
