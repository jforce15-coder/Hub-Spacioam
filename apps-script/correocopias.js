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
   Riesgo aceptado (Consejo, 18-dic): el «Para» decide la cuenta; alguien podría escribirle directo a alma@ con un «Para»
   falso y aparecería en Correos de esa cuenta. Es lo mismo que escribirle directo al buzón, no dispara envíos ni acciones.
   Las copias pueden caer en Spam de Gmail (el reenvío del cPanel rompe el SPF del remitente): se buscan también ahí. */

var CCOP_CADA_MIN_ = 10, CCOP_DIAS_ = 2, CCOP_HILOS_ = 50, CCOP_PAGINAS_ = 4, CCOP_MARGEN_MS_ = 30 * 60000;

var CCOP_MEMO_ = null;   // por ejecución: el triage pregunta por cada mensaje
function ccopCfg_() {
  if (CCOP_MEMO_) return CCOP_MEMO_;
  try { var l = JSON.parse(PropertiesService.getScriptProperties().getProperty('CORREO_COPIAS') || '[]'); return Array.isArray(l) ? (CCOP_MEMO_ = l.map(function (d) { return String(d || '').toLowerCase(); }).filter(Boolean)) : []; } catch (e) { return []; }
}
function ccopEsCopia_(cuenta) { return ccopCfg_().indexOf(String(cuenta || '').toLowerCase()) >= 0; }
/* ¿Este mensaje de la bandeja del Hub vino a una cuenta de copias? (el «Para» o la copia lo dicen; solo lee) */
function ccopPara_(m) {
  var l = ccopCfg_(); if (!l.length) return false;
  var para = ccopDirs_(m), t = 0; try { t = m.getDate().getTime(); } catch (e) {}
  var sp = PropertiesService.getScriptProperties();
  /* solo lo que el puente ya cubre (desde que la cuenta empezó): lo de antes sigue saliendo en el resumen */
  return l.some(function (d) { return para.indexOf(d) >= 0 && t >= Number(sp.getProperty('CORREO_COPIAS_INICIO_' + d) || 9e15); });
}
/* Las direcciones completas del «Para» y la «Copia» (nunca un pedazo de texto: hola@ no encaja en xhola@). */
function ccopDirs_(m) {
  var t = ''; try { t = String(m.getTo() || '') + ',' + String(m.getCc() || ''); } catch (e) { return []; }
  try { t += ',' + String(m.getHeader('X-Original-To') || ''); } catch (e) {}   // copia oculta: el cPanel deja el buzón aquí
  return (t.toLowerCase().match(/[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}/g) || []);
}
function ccopDe_(m) { var de = String(m.getFrom() || ''), dm = de.match(/<([^>]+)>/); return (dm ? dm[1] : de).trim().toLowerCase(); }
/* ¿Este mensaje del hilo es de la cuenta? (vino a ella o lo mandó ella). Gmail junta en un hilo lo de Juan, alma@ y el equipo. */
function ccopDeLaCuenta_(m, dir) { return ccopDe_(m) === dir || ccopDirs_(m).indexOf(dir) >= 0; }
/* ¿Gmail del Hub puede enviar como esa cuenta? (Ajustes → Cuentas → Enviar como, verificada) */
/* Si la cuenta es de copias y Gmail de alma@ no puede enviar como ella: el texto para la app; si no, ''. */
function ccopFaltaEnvio_(cuenta) {
  if (!ccopEsCopia_(cuenta) || ccopEnviaComo_(cuenta)) return '';
  return 'No se envió: falta agregar ' + cuenta + ' en Gmail de Alma (Ajustes → Cuentas → Enviar como). Tu texto quedó guardado.';
}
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
  var hilos = [];
  try { for (var p = 0; p < CCOP_PAGINAS_; p++) { var pg = GmailApp.search(q, p * CCOP_HILOS_, CCOP_HILOS_) || []; hilos = hilos.concat(pg); if (pg.length < CCOP_HILOS_) break; } }
  catch (e) { console.error('ccopLeer_: ' + e); return null; }
  var out = [];
  hilos.forEach(function (h) {
    h.getMessages().forEach(function (m) {
      var t = m.getDate().getTime(); if (t < desde) return;
      if (ccopDirs_(m).indexOf(dir) < 0) return;   // en el hilo, solo lo que vino a esta cuenta
      var de = String(m.getFrom() || ''), dm = de.match(/^\s*"?(.*?)"?\s*<([^>]+)>\s*$/), quien = (dm ? dm[2] : de).trim().toLowerCase();
      if (quien === dir) return;   // lo que mandó la cuenta misma
      var lu = '', lup = ''; try { lu = m.getHeader('List-Unsubscribe') || ''; lup = m.getHeader('List-Unsubscribe-Post') || ''; } catch (e) {}
      out.push({ t: t, id: m.getId(), hilo: h.getId(), de: quien, de_nombre: dm ? dm[1] : '', asunto: m.getSubject(), fecha: m.getDate().toISOString(),
        cuerpo: String(m.getPlainBody() || '').slice(0, 1500), unsub_url: (lu.match(/<(https?:[^>]+)>/) || [])[1] || '',
        unsub_mailto: (lu.match(/<mailto:([^>]+)>/) || [])[1] || '', unsub_un_clic: /one-click/i.test(lup), auto: ccopAutomatico_(m) });
    });
  });
  out.sort(function (a, b) { return a.t - b.t; });
  return out;   // lo más viejo primero; quien llama toma 60 y decide hasta dónde avanza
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
        /* solo al último de afuera que vino a esta cuenta: nunca a Juan, a alma@ ni al equipo que estén en el mismo hilo */
        var ms = h.getMessages().filter(function (m) { return ccopDirs_(m).indexOf(dir) >= 0 && ccopDe_(m) !== dir; });
        if (!ms.length) { ccopSinEnvio_(dir, a, 'en el hilo no hay un correo de afuera que haya llegado a esta cuenta'); return; }
        var cc = correoCuenta_(dir) || {};
        ms[ms.length - 1].reply(a.texto, cc.nombre ? { from: dir, name: cc.nombre } : { from: dir });
      }
    } catch (e) { console.error('ccop ' + a.accion + ': ' + e); }
  });
  return leer;
}
/* Sin «Enviar como»: el texto queda de borrador en su hilo y la app lo dice (no se pierde ni sale de otra dirección). */
function ccopSinEnvio_(dir, a, motivo) {
  var h = correoHilo_(dir, a.hilo) || { hilo: a.hilo, cuenta: dir, enviados: 0 };
  h.estado = 'borrador'; h.borrador = String(a.texto); h.instruccion = 'No salió: ' + (motivo || 'falta «Enviar como» ' + dir + ' en Gmail de Alma') + '.';
  if (Number(h.enviados) > 0) h.enviados = Number(h.enviados) - 1;
  h.actualizado = new Date().toISOString();
  agGuardar_(hojaCorreoHilos_(), CORREO_HILOS_CAB_, h);
  try { var adm = agPrincipal_(); if (adm) pendAvisar_(adm, 'Un correo de ' + dir.split('@')[0] + ' no salió: ' + h.instruccion, { origen: 'correo', tipo: 'atencion' }); } catch (e) {}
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
    var inicio = Date.now(), todos = ccopLeer_(dir, desde);
    if (todos === null) { res.push({ cuenta: i, error: 'gmail' }); return; }
    var correos = todos.slice(0, 60);
    var j = correoPuente_({ cuenta: dir, llave: c.llave, correos: correos.map(function (m) { var o = Object.assign({}, m); delete o.t; return o; }) });
    if (!j.ok) { res.push({ cuenta: i, error: j.error }); return; }
    /* Avanza con margen: lo repetido lo descarta correoPuente_ por id. Si quedó más de 60, sigue desde el último leído. */
    sp.setProperty(k, String(todos.length > correos.length ? correos[correos.length - 1].t : inicio - CCOP_MARGEN_MS_));
    var leer = ccopHacer_(dir, j.acciones);
    if (leer.length) {
      var hilos = leer.slice(0, 5).map(function (id) {
        var h = GmailApp.getThreadById(id); if (!h) return null;
        return { hilo: id, mensajes: h.getMessages().filter(function (m) { return ccopDeLaCuenta_(m, dir); }).slice(-8).map(function (m) { return { de: m.getFrom(), fecha: m.getDate().toISOString(), cuerpo: String(m.getPlainBody() || '').slice(0, 3000), auto: ccopAutomatico_(m) }; }) };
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
  var sp = PropertiesService.getScriptProperties(), rechazadas = [];
  if (Array.isArray(b.cuentas)) {
    /* Solo buzones del dominio propio que no son el Hub ni tienen ya su puente de Gmail (si no, este se llevaría sus acciones). */
    var hub = String(correoCuentaHub_() || '').toLowerCase(), antes = ccopCfg_();
    var l = b.cuentas.filter(function (c) {
      var d = String((c && c.dir) || '').toLowerCase(), p = correoCuenta_(d);
      var bien = /^[^@\s]+@spacioam\.com$/.test(d) && d !== hub && !(p && p.ultima && antes.indexOf(d) < 0);
      if (!bien) rechazadas.push(String((c && c.nombre) || 'sin nombre')); return bien;
    });
    l.forEach(function (x) {
      var dir = String(x.dir).toLowerCase(), c = correoCuenta_(dir) || { cuenta: dir, creada: new Date().toISOString(), acciones: '[]' };
      c.nombre = String(x.nombre || c.nombre || dir.split('@')[0]).slice(0, 60); c.proyecto = String(x.proyecto || c.proyecto || '').slice(0, 60);
      if (!c.llave) c.llave = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
      agGuardar_(hojaCorreoCuentas_(), CORREO_CUENTAS_CAB_, c);
    });
    l.forEach(function (x) { var d = String(x.dir).toLowerCase(), ki = 'CORREO_COPIAS_INICIO_' + d; if (!sp.getProperty(ki)) sp.setProperty(ki, String(Date.now() - CCOP_DIAS_ * 86400000)); });
    sp.setProperty('CORREO_COPIAS', JSON.stringify(l.map(function (c) { return String(c.dir).toLowerCase(); }))); CCOP_MEMO_ = null;
  }
  var vuelta = b.revisar ? correoCopiasRevisar_(true) : null;
  return { ok: true, rechazadas: rechazadas || [], vuelta: vuelta, cuentas: ccopCfg_().map(function (d) { var c = correoCuenta_(d) || {}; return { nombre: c.nombre || '', proyecto: c.proyecto || '', ultima: c.ultima || '', envia_como: ccopEnviaComo_(d) }; }) };
}
