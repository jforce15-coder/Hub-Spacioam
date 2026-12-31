/* ═══ PRIMER CONTACTO POR WHATSAPP ═════════════════════════════════════════════════════════════════════════
   WhatsApp solo deja escribir texto libre a quien nos escribió en las últimas 24 h. A alguien nuevo (o que no ha
   escrito en un día) Meta le rechaza el mensaje, y antes ALMA decía «enviado» igual. Ahora:
   · Dentro de las 24 h: texto libre, como siempre.
   · Fuera: plantilla aprobada contacto_alma («Soy Alma… {{2}} me pidió contactarte… respóndeme este mensaje»)
     y el mensaje completo queda guardado; en cuanto la persona responde, ALMA se lo envía (waPendienteSoltar_).
   · El resultado es real: si Meta lo rechaza, ALMA lo dice. */

var CONTACTO_PLANTILLA_ = 'contacto_alma';

/* Devuelve { ok, modo: 'texto' | 'plantilla', error } */
function waEnviarAlguien_(numero, texto, o) {
  var espH = typeof envioEsperaRetener_ === 'function' ? envioEsperaRetener_('waEnviarAlguien_', arguments) : null; if (espH) return espH;   // ventana para deshacer (envioespera.js)
  o = o || {};
  var piensa = o.forzarPlantilla ? '' : salidaHuespedPiensa_(texto, true);   // forzarPlantilla: viene de waResponder_, que ya lo revisó, o de un aviso al equipo, que puede citar el texto retenido
  if (piensa) return salidaHuespedBloqueo_(piensa, 'wa:' + normTel_(numero), texto);   // Alma pensando en voz alta no sale (salidahuesped.js)
  texto = acortarEnTexto_(texto, 'whatsapp');   // también lo que queda guardado para cuando responda (enlaces.js)
  var wa = normTel_(numero); if (!wa) return { ok: false, error: 'número inválido' };
  var abierta = false; if (!o.forzarPlantilla) { try { abierta = waVentana_(wa); } catch (e) {} }   // forzarPlantilla: Meta ya dijo que pasaron las 24 h
  if (abierta) {
    var r = waEnviar_(wa, texto, { yaVentana: true });
    if (r && r.ok) { contactoRegistrar_(wa, o.nombre, texto, '', r.id); return { ok: true, modo: r.modo || 'texto', id: r.id || '' }; }
    if (!(r && /131047|24 hour|re-engagement/i.test(r.error || ''))) return { ok: false, error: (r && r.error) || 'no salió' };
  }
  /* Un socio o propietario recibe la plantilla para socios (Utilidad, sobre su cuenta; socios.js): la de primer
     contacto Meta la trata como marketing y a los números +1 no se la entrega. Si la de socios no se puede usar (no se
     sabe el apartamento, todavía no está aprobada o Meta la rechaza), va la de primer contacto: fuera de las 24 h
     siempre sale una plantilla (Juan, 13-nov). A un +1 no: Meta no le entrega la de primer contacto (Marketing). Un +1 que
     no es socio (nuevo o potencial socio) recibe la plantilla de seguimiento si está aprobada (masuno.js, #497); el equipo
     también, con el tema de la operación (#1098: Meta le bloqueaba la de primer contacto al coordinador). */
  /* Al principal nunca la plantilla (Decisión 025 (docs/decisiones/025-whatsapp-solo-conversacion.md)); a cualquier otra persona, una sola cada 24 h: lo demás queda guardado y
     sale cuando responda (Juan, 9-dic-2026: le llegaba una plantilla por aviso, «que no pase con nadie más»). */
  if (typeof waPrincipalEs_ === 'function' && waPrincipalEs_(wa)) return { ok: false, error: 'sin ventana de 24 h: al principal no se le manda la plantilla' };
  if (waPlantillaReciente_(wa)) {
    waGuardarPend_(wa, texto, o.nombre);
    contactoRegistrar_(wa, o.nombre, '[guardado: ya recibió una plantilla en las últimas 24 h] · pendiente: ' + texto);
    return { ok: true, modo: 'guardado', aviso: 'Ya le llegó una plantilla hoy: el mensaje queda guardado y sale en cuanto responda.' };
  }
  var soc = socioSeguro_(wa), W = waCfg_(), etiqueta, rr = null, aviso = '';
  var primerContacto = function () {
    if (!contactoPlantillaOk_()) return { error: 'No le puedo escribir: no ha escrito al número de ALMA en las últimas 24 h y la plantilla de primer contacto (' + CONTACTO_PLANTILLA_ + ') aún no está aprobada por Meta.' };
    return { payload: { messaging_product: 'whatsapp', to: wa, type: 'template', template: { name: CONTACTO_PLANTILLA_, language: { code: 'es' }, components: [
      { type: 'body', parameters: [/^[+\d]/.test(String(o.nombre || '')) || !o.nombre ? 'qué tal' : String(o.nombre).split(' ')[0], String(o.de || 'Spacio AM')].map(function (v) { return { type: 'text', text: v.slice(0, 60) }; }) }] } } };
  };
  var mandar = function (pl) { return uf_('https://graph.facebook.com/v21.0/' + W.phoneId + '/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + W.token }, payload: JSON.stringify(pl) }); };
  var masUno = /^1\d{10}$/.test(String(wa));
  if (soc) {
    var sp = socioPlantillaPayload_(wa, { nombre: soc.nombre || o.nombre, propiedad: o.propiedad || soc.propiedad, idioma: o.idioma, texto: texto });   // el detalle ({{4}}) sale del mensaje real
    if (!sp.error) {
      rr = mandar(sp.payload); etiqueta = 'plantilla para socios';
      if (rr.getResponseCode() >= 300 && masUno) return { ok: false, error: waErrorMeta_(rr.getResponseCode(), rr.getContentText(), wa, true) };
      if (rr.getResponseCode() >= 300) { aviso = 'Meta rechazó la plantilla para socios; salió la de primer contacto.'; rr = null; }
    } else if (masUno) return { ok: false, error: sp.error };   // a un +1 la de primer contacto (Marketing) no le llega
    else aviso = 'Sin la plantilla para socios (' + sp.error + '): salió la de primer contacto.';
  }
  var equipo = !soc && !masUno && esEquipoWa_(wa);   // #1098: al equipo, la de primer contacto (Marketing) Meta se la bloquea
  if (!rr && !soc && (masUno || equipo)) {
    var sg = seguimPayload_(wa, { nombre: o.nombre, propiedad: o.propiedad || seguimTema_(wa) || (equipo ? SEGUIM_TEMA_EQUIPO_[socioIdioma_(wa, o) === 'en' ? 'en' : 'es'] : ''), idioma: o.idioma, texto: texto });
    if (!sg.error) {
      rr = mandar(sg.payload); etiqueta = 'plantilla de seguimiento';
      if (rr.getResponseCode() >= 300) { aviso = 'Meta rechazó la plantilla de seguimiento; salió la de primer contacto.'; rr = null; }
    }
  }
  if (!rr) {
    var pc = primerContacto(); if (pc.error) return { ok: false, error: pc.error };
    rr = mandar(pc.payload); etiqueta = 'plantilla de primer contacto';
    if (rr.getResponseCode() >= 300) return { ok: false, error: waErrorMeta_(rr.getResponseCode(), rr.getContentText(), wa, !!soc) };
  }
  var idT = ''; try { idT = ((JSON.parse(rr.getContentText()).messages || [])[0] || {}).id || ''; } catch (e) {}
  masUnoMarcar_(idT, etiqueta === 'plantilla para socios' ? 'socio' : etiqueta === 'plantilla de seguimiento' ? 'seguim' : '');   // un 131049 de esta no se reintenta con la misma
  waPlantillaMarcar_(wa);
  waGuardarPend_(wa, texto, o.nombre);
  contactoRegistrar_(wa, o.nombre, '[' + etiqueta + '] · pendiente: ' + texto, '', idT);
  return { ok: true, modo: 'plantilla', socio: etiqueta === 'plantilla para socios', plantilla: etiqueta, id: idT, aviso: aviso || undefined };
}

/* El mensaje queda guardado para cuando responda (WA_PEND, a lo mucho 3 por número y 7 días). Un seguimiento (volver a
   escribirle) no duplica el mensaje que le llegará: se guarda una sola vez, con la fecha del primero. */
function waGuardarPend_(wa, texto, nombre) {
  var p = PropertiesService.getScriptProperties(), pend = {}; try { pend = JSON.parse(p.getProperty('WA_PEND') || '{}'); } catch (e) {}
  var k = fin8_(wa), tx = String(texto).slice(0, 3500), prev = (pend[k] || []).filter(function (m) { return m.texto === tx; })[0];
  pend[k] = (pend[k] || []).filter(function (m) { return m.texto !== tx; }); pend[k].push({ texto: tx, ts: prev ? prev.ts : Date.now(), nombre: nombre || '' });
  Object.keys(pend).forEach(function (x) { pend[x] = pend[x].filter(function (m) { return Date.now() - m.ts < 7 * 86400000; }).slice(-3); if (!pend[x].length) delete pend[x]; });
  p.setProperty('WA_PEND', JSON.stringify(pend));
}
/* Una plantilla por número cada WA_PLANTILLA_HORAS_ (WA_TPL_ULT: { fin8: ms }, los 300 más recientes). */
var WA_PLANTILLA_HORAS_ = 24;
function waPlantillaReciente_(wa) {
  var m = {}; try { m = JSON.parse(PropertiesService.getScriptProperties().getProperty('WA_TPL_ULT') || '{}'); } catch (e) {}
  var t = Number(m[fin8_(wa)] || 0); return !!t && Date.now() - t < WA_PLANTILLA_HORAS_ * 3600000;
}
function waPlantillaMarcar_(wa) {
  var p = PropertiesService.getScriptProperties(), m = {}; try { m = JSON.parse(p.getProperty('WA_TPL_ULT') || '{}'); } catch (e) {}
  m[fin8_(wa)] = Date.now();
  var ks = Object.keys(m); if (ks.length > 300) ks.sort(function (a, b) { return m[a] - m[b]; }).slice(0, ks.length - 300).forEach(function (x) { delete m[x]; });
  p.setProperty('WA_TPL_ULT', JSON.stringify(m));
}

/* A un huésped fuera de las 24 h sin la plantilla para retomar (WA_PLANTILLA sin configurar o rechazada por Meta): la plantilla
   aprobada de primer contacto o de seguimiento, como a cualquier persona, y el mensaje queda guardado para cuando responda
   (28-nov-2026: el mensaje de check-in a una huésped nueva no salió «por la ventana de 24 h»). waResponder_ (Código.js). */
function waHuespedPrimerContacto_(wa, texto, nombre) {
  var r = waEnviarAlguien_(wa, texto, { nombre: String(nombre || '').trim(), de: 'Spacio AM', forzarPlantilla: true });
  return r.ok ? { ok: true, code: 200, plantilla: true, modo: r.plantilla || 'plantilla' } : { ok: false, error: r.error || 'no salió' };
}
/* Alguien respondió: si tenía mensajes guardados, se le envían ahora (ya hay ventana de 24 h).
   o = { texto, ts } de lo que acaba de escribir. Si es algo de verdad (no un «hola», «sí, dime»), el mensaje guardado
   queda anotado justo ANTES de lo suyo: así su mensaje sigue siendo el turno pendiente y Alma le contesta. Antes quedaba
   después y la cola lo daba por respondido («el equipo ya respondió»): la persona escribía primero y nadie le respondía. */
function waPendienteSoltar_(wa, o) {
  o = o || {};
  var p = PropertiesService.getScriptProperties(), raw = p.getProperty('WA_PEND'); if (!raw || raw === '{}') return false;
  var pend = {}; try { pend = JSON.parse(raw); } catch (e) { return false; }
  var k = fin8_(wa), L = pend[k]; if (!L || !L.length) return false;
  delete pend[k]; p.setProperty('WA_PEND', JSON.stringify(pend));
  var tsIn = Date.parse(o.ts || '') || 0, antes = tsIn && !esAcuseCorto_(o.texto);
  L.forEach(function (m, i) { var r = waEnviar_(wa, m.texto, { yaVentana: true }); if (r && r.ok) { contactoRegistrar_(wa, m.nombre, m.texto, antes ? new Date(tsIn - (L.length - i) * 1000).toISOString() : '', r.id); try { personalNotar_(wa, 'alma', m.texto); } catch (e) {} } });
  try { laminasSalir_(wa, 'inicio', { yaVentana: true }); } catch (e) { console.error('laminasSalir_: ' + e); }   // con el primer mensaje, sus láminas (encargos.js). Decisión 225 (docs/decisiones/225-encargo-preparado-y-laminas.md)
  return true;
}
/* «Hola», «sí, dime», «ok», «buenas tardes»: un saludo o acuse que no pide nada (no hace falta contestarlo después de
   que salió el mensaje completo). Una nota de voz, una foto o una pregunta sí piden respuesta. */
function esAcuseCorto_(texto) {
  var t = String(texto || '').trim(); if (!t || t.length > 45 || /\?|\[/.test(t)) return !t;
  return /^(hola+|holi|buen[oa]s?( (d[ií]as|tardes|noches))?|qu[eé] tal|s[ií]+|ok+|okey|okay|va|vale|dale|claro|listo|perfecto|dime|d[ií]game|cu[eé]ntame|digame|gracias|muchas gracias|mucho gusto|hello|hi|hey|yes|sure|thanks?( you)?|good (morning|afternoon|evening))([\s,.!¡]+(hola|s[ií]|dime|d[ií]game|cu[eé]ntame|claro|gracias|alma|juan|buen[oa]s?( (d[ií]as|tardes|noches))?|en qu[eé] te (ayudo|puedo ayudar)|tell me))*[\s.!¡😊🙂👍🙏]*$/i.test(t);
}
/* ═══ FUERA DE LAS 24 H ═══════════════════════════════════════════════════════════════════════════════════
   Cualquier mensaje a alguien que no ha escrito en 24 h: la plantilla aprobada («¿tienes un minuto?» si es un tema
   personal de un administrador; la de primer contacto de Spacio AM en lo demás) y el mensaje guardado para cuando
   responda. Lo usan waEnviar_ (antes de mandar) y el aviso de Meta 131047 (si igual se mandó y no llegó). */
function waRetomar_(wa, texto, o) {
  o = o || {}; wa = normTel_(wa); if (!wa) return { ok: false, error: 'número inválido' };
  texto = acortarEnTexto_(texto, 'whatsapp');   // lo guardado sale corto cuando responda (enlaces.js)
  var rel = null; try { rel = personalDe_(wa); } catch (e) {}
  var nombre = o.nombre || (rel && rel.nombre) || '';
  var pend = function (etiqueta) {
    var p = PropertiesService.getScriptProperties(), m = {}; try { m = JSON.parse(p.getProperty('WA_PEND') || '{}'); } catch (e) {}
    var k = fin8_(wa), tx = String(texto).slice(0, 3500);
    m[k] = (m[k] || []).filter(function (x) { return x.texto !== tx; }); m[k].push({ texto: tx, ts: Date.now(), nombre: nombre });
    Object.keys(m).forEach(function (x) { m[x] = m[x].filter(function (y) { return Date.now() - y.ts < 7 * 86400000; }).slice(-3); if (!m[x].length) delete m[x]; });
    p.setProperty('WA_PEND', JSON.stringify(m));
    contactoRegistrar_(wa, nombre, '[' + etiqueta + '] · pendiente: ' + texto);
  };
  if (rel && personalPlantillaOk_() && !waPlantillaReciente_(wa)) {
    var W = waCfg_(), primer = /^[+\d]/.test(nombre) || !nombre ? '' : String(nombre).split(' ')[0];
    var rr = uf_('https://graph.facebook.com/v21.0/' + W.phoneId + '/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + W.token },
      payload: JSON.stringify({ messaging_product: 'whatsapp', to: wa, type: 'template', template: { name: PERSONAL_PLANTILLA_, language: { code: 'es' }, components: [
        { type: 'body', parameters: [{ type: 'text', text: primer || 'qué tal' }, { type: 'text', text: rel.de || 'Juan' }] }] } }) });
    if (rr.getResponseCode() >= 300) return { ok: false, error: 'Meta rechazó la plantilla: ' + rr.getContentText().slice(0, 200) };
    waPlantillaMarcar_(wa);
    pend('plantilla personal: ¿tienes un minuto?');
    return { ok: true, modo: 'plantilla' };
  }
  var r = waEnviarAlguien_(wa, texto, { nombre: nombre, de: o.de || 'Spacio AM', forzarPlantilla: true });   // plantilla + guardado
  return r;
}

/* El último texto libre a cada número (para retomarlo si Meta avisa después que no llegó por las 24 h). */
function waUltimoGuardar_(wa, id, texto, o) {
  if (o && o.sin_copia) return;   // lo de su iPhone no deja otra copia. Decisión 260 (docs/decisiones/260-alma-busca-en-tu-telefono.md)
  try {
    var p = PropertiesService.getScriptProperties(), m = {}; try { m = JSON.parse(p.getProperty('WA_ULTIMO') || '{}'); } catch (e) {}
    m[fin8_(wa)] = { id: id, texto: String(texto).slice(0, 3500), ts: Date.now(), nombre: (o && o.nombre) || '' };
    var ks = Object.keys(m); if (ks.length > 200) ks.sort(function (a, b) { return m[a].ts - m[b].ts; }).slice(0, ks.length - 200).forEach(function (x) { delete m[x]; });
    p.setProperty('WA_ULTIMO', JSON.stringify(m));
  } catch (e) {}
}
/* Meta avisó 131047 (pasaron las 24 h): se manda la plantilla con ese mismo mensaje guardado. true si se pudo. */
function waRetomarFallido_(wa, idMsg) {
  var c = CacheService.getScriptCache(), kc = 'wa_retomar_' + fin8_(wa); if (c.get(kc)) return false;
  var m = {}; try { m = JSON.parse(PropertiesService.getScriptProperties().getProperty('WA_ULTIMO') || '{}'); } catch (e) {}
  var u = m[fin8_(wa)]; if (!u || (idMsg && u.id && u.id !== idMsg) || Date.now() - u.ts > 6 * 3600000) return false;
  c.put(kc, '1', 21600);
  var r = waRetomar_(wa, u.texto, { nombre: u.nombre });
  return !!(r && r.ok);
}

/* id: el de Meta, para que una respuesta que lo CITE se asocie a este mensaje (waCitado_ busca por id; antes iba vacío). */
function contactoRegistrar_(wa, nombre, texto, ts, id) {
  var t = ts || new Date().toISOString();
  try { hojaWA_().appendRow(celdaSegura_([t, wa, nombre || '', 'out', String(texto).slice(0, 4000), id || '', 'wa:' + wa, 'text', 'alma', ''])); } catch (e) {}
  try { contactoBandeja_(wa, nombre, texto, t); } catch (e) { console.error('contactoBandeja_: ' + e); }
}

/* ═══ LA CONVERSACIÓN QUE ABRE ALMA, EN LA BANDEJA ═══════════════════════════════════════════════════════════════
   Guardia 27-nov-2026: Alma le escribió a alguien nuevo (plantilla de primer contacto), la persona respondió y luego salió
   un audio, pero en el inbox del Hub no se encontraba esa conversación. Antes lo que Alma enviaba quedaba solo en
   ALMA_WHATSAPP; la fila de la bandeja (ALMA_INBOX) nacía recién con la respuesta, y si esa no llegaba a escribirse
   (candado ocupado) o la persona no respondía, la conversación no existía para el equipo. Ahora toda salida de Alma por
   contactoRegistrar_ (primer contacto, retomar, el mensaje guardado que sale al responder) deja la fila con nombre,
   canal y etiqueta; lo que ya sabe la fila (el nombre de WhatsApp, la reserva) no se pisa (_siVacio en inboxUpsert_).
   No entra lo personal de un administrador (va a su chat, no a la lista del equipo) ni un administrador. */
var CONTACTO_BANDEJA_ETIQUETA_ = 'WhatsApp · Contacto de Alma';
function contactoBandeja_(wa, nombre, texto, ts) {
  wa = normTel_(wa); if (!wa) return null;
  if (contactoBandejaFuera_(wa)) return null;
  var t = ts || new Date().toISOString();
  var o = { ultimo_texto: String(texto || '').slice(0, 300), ultimo_de: 'host', ultimo_ts: t, ultimo_host_ts: t, ultimo_canal: 'whatsapp', wa: wa };
  /* Con una reserva unida, la conversación es la de la reserva: solo se completa si ya existe (no se abre otra). */
  var res = null; try { res = waReserva_(wa); } catch (e) {}
  if (res && res.resId) { o._soloSiExiste = true; inboxUpsert_(res.resId, o); return res.resId; }
  var n = String(nombre || '').trim();
  o._siVacio = { huesped: n && !/^[+\d]/.test(n) ? n : '+' + wa, propiedad: CONTACTO_BANDEJA_ETIQUETA_, canal: 'whatsapp' };
  inboxUpsert_('wa:' + wa, o);
  return 'wa:' + wa;
}
/* true: ese número no va a la lista del equipo (administrador, contacto personal de un administrador). */
function contactoBandejaFuera_(wa) {
  try { if (personalDe_(wa)) return true; } catch (e) {}
  try { if (adminPorTel_(wa)) return true; } catch (e) {}
  try { if (CFG.WHATSAPP_JUAN && fin8_(CFG.WHATSAPP_JUAN) === fin8_(wa)) return true; } catch (e) {}
  return false;
}
/* Robot inbox_contactos: las conversaciones de WhatsApp de los últimos días (o de un número) que están en ALMA_WHATSAPP
   pero no en la bandeja. Sin aplicar, solo cuenta y dice cuáles; con aplicar, las pone en la bandeja con su nombre,
   canal y su último mensaje. No envía nada a nadie. o = { tel, dias (1–30, por omisión 7), aplicar }. */
function inboxContactos_(o) {
  o = o || {};
  var dias = Math.max(1, Math.min(30, Number(o.dias) || 7)), lim = Date.now() - dias * 86400000, k8 = o.tel ? fin8_(o.tel) : '';
  var shW = ssAlma_().getSheetByName('ALMA_WHATSAPP'); if (!shW || shW.getLastRow() < 2) return { ok: true, faltan: [], puestas: 0 };
  var n = shW.getLastRow(), desde = Math.max(2, n - 3000);
  var filas = shW.getRange(desde, 1, n - desde + 1, WA_CAB_.length).getValues();
  var sh = hojaInbox_(), ni = sh.getLastRow(), hay = {};
  if (ni >= 2) sh.getRange(2, 1, ni - 1, 1).getValues().forEach(function (v) { hay[String(v[0])] = 1; });
  var convs = inboxContactosDe_(filas, { lim: lim, k8: k8, hay: hay, fuera: contactoBandejaFuera_ });
  var puestas = 0;
  if (o.aplicar) convs.forEach(function (c) {
    inboxUpsert_(c.conv_id, { _siVacio: { huesped: c.nombre || '+' + c.wa, propiedad: CONTACTO_BANDEJA_ETIQUETA_, canal: 'whatsapp' }, wa: c.wa, ultimo_canal: 'whatsapp',
      ultimo_texto: c.ultimo_texto, ultimo_de: c.ultimo_de, ultimo_ts: c.ultimo_ts, ultimo_guest_ts: c.ultimo_guest_ts, ultimo_host_ts: c.ultimo_host_ts });
    puestas++;
  });
  return { ok: true, dias: dias, faltan: convs.map(function (c) { return { conv: 'wa:…' + c.wa.slice(-4), nombre: c.nombre ? String(c.nombre).split(' ')[0] : '', mensajes: c.n, ultimo: c.ultimo_ts }; }), puestas: puestas };
}
/* Separada para probarla sin Apps Script. filas: las de ALMA_WHATSAPP (WA_CAB_); o = { lim, k8, hay, fuera }.
   Solo conversaciones «wa:» que empezó Alma (su primer mensaje en la ventana salió del número de Alma) y que no están. */
var INBOX_CONTACTOS_AUTORES_FUERA_ = { personal: 1, recepcion: 1, sistema: 1, operativo_pend: 1, operativo: 1 };
function inboxContactosDe_(filas, o) {
  var por = {}, orden = [];
  (filas || []).forEach(function (v) {
    var conv = String(v[6] || ''); if (conv.indexOf('wa:') !== 0 || (o.hay && o.hay[conv])) return;
    var wa = normTel_(conv.slice(3)); if (!wa || (o.k8 && fin8_(wa) !== o.k8)) return;
    var ts = v[0] instanceof Date ? v[0].getTime() : Date.parse(v[0]) || 0; if (!ts || ts < (o.lim || 0)) return;
    var c = por[conv]; if (!c) { c = por[conv] = { conv_id: conv, wa: wa, n: 0, nombre: '', primero: String(v[3]), fuera: false }; orden.push(conv); }
    c.n++;
    if (INBOX_CONTACTOS_AUTORES_FUERA_[String(v[8] || '')]) c.fuera = true;
    var nom = String(v[2] || '').trim(); if (nom && nom !== 'ALMA' && !/^[+\d]/.test(nom) && (String(v[3]) === 'in' || !c.nombre)) c.nombre = nom;
    var iso = new Date(ts).toISOString(), de = String(v[3]) === 'in' ? 'guest' : 'host';
    c.ultimo_texto = String(v[4] || '').slice(0, 300); c.ultimo_de = de; c.ultimo_ts = iso;
    if (de === 'guest') c.ultimo_guest_ts = iso; else c.ultimo_host_ts = iso;
  });
  return orden.map(function (k) { return por[k]; }).filter(function (c) { return c.primero === 'out' && !c.fuera && !(o.fuera && o.fuera(c.wa)); });
}

function contactoPlantillaOk_() {
  var c = CacheService.getScriptCache(), hit = c.get('tpl_contacto'); if (hit) return hit === '1';
  var W = waCfg_(), waba = PropertiesService.getScriptProperties().getProperty('WA_WABA_ID'), ok = false;
  try {
    var j = JSON.parse(uf_('https://graph.facebook.com/v21.0/' + waba + '/message_templates?name=' + CONTACTO_PLANTILLA_ + '&fields=name,status,language', { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + W.token } }).getContentText());
    ok = (j.data || []).some(function (t) { return t.name === CONTACTO_PLANTILLA_ && t.status === 'APPROVED'; });
  } catch (e) {}
  c.put('tpl_contacto', ok ? '1' : '0', ok ? 21600 : 600);
  return ok;
}
function contactoPlantillaCrear_() {
  var W = waCfg_(), waba = PropertiesService.getScriptProperties().getProperty('WA_WABA_ID');
  if (!W.token || !waba) return { ok: false, error: 'faltan WA_TOKEN o WA_WABA_ID' };
  CacheService.getScriptCache().remove('tpl_contacto');
  var body = { name: CONTACTO_PLANTILLA_, language: 'es', category: 'UTILITY', components: [
    { type: 'BODY', text: 'Hola {{1}}, soy Alma, la asistente virtual de Spacio AM. {{2}} me pidió contactarte por un tema pendiente. ¿Me respondes este mensaje para darte los detalles? Gracias.',
      example: { body_text: [['Lucía', 'Juan Ovalle']] } },
    { type: 'FOOTER', text: 'Spacio AM' } ] };
  var r = uf_('https://graph.facebook.com/v21.0/' + waba + '/message_templates', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + W.token }, payload: JSON.stringify(body) });
  return { ok: r.getResponseCode() < 300, http: r.getResponseCode(), respuesta: r.getContentText().slice(0, 300) };
}

/* ═══ MENSAJES PERSONALES (de parte del administrador, no de Spacio AM) ═════════════════════════════════════
   «Escríbele a Lucky…»: ALMA se presenta como la asistente de Juan (nunca Spacio AM). Si la persona no ha escrito en
   24 h, le llega la plantilla asistente_personal («Hola Lucky, soy Alma, la asistente de Juan. ¿Tienes un minuto?»)
   y, cuando contesta, el mensaje completo. Durante 7 días, lo que esa persona escriba no entra a ALMA como
   huésped: se le reenvía a quien lo pidió (WhatsApp + su chat con ALMA) y él decide qué responder. */
var PERSONAL_PLANTILLA_ = 'asistente_personal';

function personalEnviar_(adm, persona, numero, texto, objetivo, contexto, proyecto, o) {
  var espH = typeof envioEsperaRetener_ === 'function' ? envioEsperaRetener_('personalEnviar_', arguments) : null; if (espH) return espH;   // ventana para deshacer (envioespera.js)
  o = o || {};   // { forzarPlantilla }: sin esto, cada mensaje personal fallaba con «o is not defined»
  var malE = salidaSueltaMal_(texto); if (malE) return { ok: false, error: 'no se mandó: el texto ' + malE + '. Escríbelo de nuevo.' };   // salidahuesped.js
  texto = acortarEnTexto_(texto, 'whatsapp');   // los enlaces largos salen cortos, también lo guardado (enlaces.js)
  var wa = normTel_(numero); if (!wa) return { ok: false, error: 'número inválido' };
  var nombre = String(persona || '').trim(), primer = /^[+\d]/.test(nombre) || !nombre ? '' : nombre.split(' ')[0];
  var de = (adm && adm.nombre ? String(adm.nombre).split(' ')[0] : 'Juan');
  var prev = personalDe_(wa) || {};
  var proy = proyecto ? proyAsegurar_(adm, proyecto, objetivo) : (prev.proy || '');
  if (proyecto && prev.proy && prev.proy !== proy) prev.h = [];   // cambió de proyecto: la conversación empieza de nuevo
  personalRelay_(wa, { proy: proy, nombre: nombre || prev.nombre || '+' + wa, dest: (adm && (adm.tels || [])[0]) || CFG.WHATSAPP_JUAN || prev.dest || '', adm: (adm && adm.email) || prev.adm || '', de: de,
    objetivo: objetivo ? String(objetivo).slice(0, 1500) : (prev.objetivo || ''), ctx: contexto ? String(contexto).slice(0, 4000) : (prev.ctx || ''), h: prev.h || [], fin: objetivo ? false : !!prev.fin });
  if (o.laminas || proyecto || objetivo) laminasGuardar_(wa, o.laminas || []);   // las de este encargo; uno nuevo no hereda las de otro (encargos.js)
  var abierta = false; if (!o.forzarPlantilla) { try { abierta = waVentana_(wa); } catch (e) {} }   // forzarPlantilla: Meta ya dijo que pasaron las 24 h
  if (abierta) {
    var r = waEnviar_(wa, texto, { yaVentana: true });
    if (r && r.ok) { contactoRegistrar_(wa, nombre, texto); personalNotar_(wa, 'alma', texto); if (r.modo === 'texto') laminasSalir_(wa, 'inicio'); return { ok: true, modo: r.modo || 'texto' }; }
  }
  if (!personalPlantillaOk_()) return { ok: false, error: 'No ha escrito al número de ALMA en las últimas 24 h y la plantilla personal (' + PERSONAL_PLANTILLA_ + ') aún no está aprobada por Meta.' };
  var W = waCfg_();
  var rr = uf_('https://graph.facebook.com/v21.0/' + W.phoneId + '/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + W.token },
    payload: JSON.stringify({ messaging_product: 'whatsapp', to: wa, type: 'template', template: { name: PERSONAL_PLANTILLA_, language: { code: 'es' }, components: [
      { type: 'body', parameters: [{ type: 'text', text: primer || 'qué tal' }, { type: 'text', text: de }] }] } }) });
  if (rr.getResponseCode() >= 300) return { ok: false, error: 'Meta rechazó la plantilla: ' + rr.getContentText().slice(0, 200) };
  var p = PropertiesService.getScriptProperties(), pend = {}; try { pend = JSON.parse(p.getProperty('WA_PEND') || '{}'); } catch (e) {}
  (pend[fin8_(wa)] = pend[fin8_(wa)] || []).push({ texto: String(texto).slice(0, 3500), ts: Date.now(), nombre: nombre });
  p.setProperty('WA_PEND', JSON.stringify(pend));
  contactoRegistrar_(wa, nombre, '[plantilla personal: ¿tienes un minuto?] · pendiente: ' + texto);
  return { ok: true, modo: 'plantilla' };
}

function personalRelay_(wa, o) {
  var p = PropertiesService.getScriptProperties(), m = {}; try { m = JSON.parse(p.getProperty('WA_RELAY') || '{}'); } catch (e) {}
  m[fin8_(wa)] = Object.assign({ wa: wa, hasta: Date.now() + 7 * 86400000 }, o);
  Object.keys(m).forEach(function (k) { if (!(m[k].hasta > Date.now())) delete m[k]; });
  p.setProperty('WA_RELAY', JSON.stringify(m));
}
function personalDe_(wa) {
  var m = {}; try { m = JSON.parse(PropertiesService.getScriptProperties().getProperty('WA_RELAY') || '{}'); } catch (e) {}
  var r = m[fin8_(wa)]; return r && r.hasta > Date.now() ? r : null;
}
/* Para «dile a Lucky…» después: busca entre los contactos personales recientes por nombre. */
function personalPorNombre_(nombre) {
  var m = {}; try { m = JSON.parse(PropertiesService.getScriptProperties().getProperty('WA_RELAY') || '{}'); } catch (e) {}
  var L = Object.keys(m).map(function (k) { return m[k]; }).filter(function (r) { return r.hasta > Date.now(); });
  var hit = opMatch_(nombre, L.map(function (r) { return r.nombre; }));
  return hit ? L.filter(function (r) { return r.nombre === hit; })[0] : null;
}

/* Historial corto de la conversación personal (últimos 16 mensajes) dentro del mismo registro. */
function personalNotar_(wa, quien, texto) {
  var p = PropertiesService.getScriptProperties(), m = {}; try { m = JSON.parse(p.getProperty('WA_RELAY') || '{}'); } catch (e) {}
  var r = m[fin8_(wa)]; if (!r) return;
  r.h = (r.h || []).concat([{ q: quien, t: String(texto).slice(0, 700), ts: Date.now() }]).slice(-16);
  /* Todas las conversaciones personales comparten una propiedad (tope de 9 KB): si no cabe, se van las notas más viejas de esta. */
  while (r.h.length > 4 && Utilities.newBlob(JSON.stringify(m)).getBytes().length > 8500) r.h.shift();
  p.setProperty('WA_RELAY', JSON.stringify(m));
  if (r.proy) proyNotar_(r.proy, r.nombre, r.wa, quien === 'alma' ? 'alma' : 'persona', texto);
}
function personalAvisar_(rel, texto, resumen) {
  var adm = null; try { adm = rel.adm ? adminPorEmail_(rel.adm) : null; } catch (e) {}
  if (adm) { try { opGuardar_(adm, 'alma', 'whatsapp', texto, [{ tipo: 'mensaje', resumen: resumen }]); } catch (e) {} }
  if (rel.dest) {
    var r = waEnviar_(rel.dest, texto, { conversa: true }); if (!(r && r.ok)) console.error('aviso personal: ' + (r && r.error));
    /* Relevo de contacto: si lo responde citándolo, Alma sabe que es para esta persona (relevo.js). */
    else { try { relevoGuardar_(r.id, rel.dest, { wa: rel.wa, nombre: rel.nombre, pedido: relevoPedido_(rel), tipo: 'personal', texto: texto }); } catch (e) { console.error('relevoGuardar_: ' + e); } }
  }
}

/* La persona respondió (el mensaje guardado ya salió con waPendienteSoltar_).
   · Con objetivo («recopila su itinerario…»): ALMA conversa como la asistente de Juan hasta reunirlo todo, sin
     inventar ni decidir nada; si pregunta algo que solo Juan sabe, se lo pasa. Al terminar, le manda el resumen.
   · Sin objetivo (o ya cumplido): lo que escriba se le reenvía a Juan tal cual. */
function personalEntrante_(wa, nombre, texto, ts, media, msgId, rel) {
  try { hojaWA_().appendRow(celdaSegura_([ts, wa, nombre, 'in', celdaTexto_(String(texto).slice(0, 4000)), msgId, 'wa:' + wa, 'text', 'personal', (media || []).join(' ')])); } catch (e) {}
  personalNotar_(wa, 'ella', texto);
  var quien = rel.nombre || nombre || ('+' + wa), de = rel.de || 'Juan';
  if (esRespuestaAutomatica_(texto)) return;   // «Gracias por contactarnos · horarios de atención…»: no se le reenvía a Juan
  /* Datos de hecho («es el 1203»): se anotan solos y el aviso va al final del mensaje a Juan (datoshecho.js). */
  var dh = []; try { dh = datosHechoDeRespuesta_(wa, quien, texto, rel.adm ? adminPorEmail_(rel.adm) : null); } catch (e) {}
  var dhTxt = dh.length ? '\n\n' + dh.join('\n') : '';
  if (!rel.objetivo || rel.fin) { personalAvisar_(rel, quien + ' respondió:\n\n' + texto + '\n\n(Dime qué le contesto y se lo escribo.)' + dhTxt, 'Respuesta de ' + quien); return; }
  if (dhTxt) personalAvisar_(rel, dhTxt.trim(), 'Datos anotados · ' + quien);
  var r2 = personalDe_(wa) || rel, hist = (r2.h || []).map(function (x) { return (x.q === 'alma' ? 'ALMA' : quien) + ': ' + x.t; }).join('\n');
  var lam = laminasBloque_(wa);   // las imágenes de este encargo que puede enseñar (encargos.js)
  var sys = 'Eres Alma, la asistente personal de ' + de + '. Conversas por WhatsApp con ' + quien + ' para cumplir un encargo PERSONAL de ' + de + ' (no es tema de ningún negocio: nunca menciones Spacio AM ni hables de alquileres). ' +
    'Tono cálido, natural y breve, como una asistente de confianza; tutea si la otra persona tutea. Una o dos preguntas por mensaje, no un formulario. ' +
    'No inventes datos ni tomes decisiones por ' + de + ': si preguntan algo que no sabes o que debe decidir ' + de + ', di que se lo consultas y márcalo en para_juan. ' +
    'Cuando tengas todo lo que pide el objetivo (o la persona no puede/no quiere dar más), agradece, despídete en una línea y marca completo. ' +
    'Responde SOLO JSON: {"respuesta":"mensaje para ' + quien + ' (vacío si no hace falta responder)","para_juan":"pregunta o dato urgente para ' + de + ' (vacío si nada)","completo":true|false,"resumen":"si completo: resumen ordenado para ' + de + ' con todo lo reunido (fechas, horas, números, detalles), en viñetas «· »; si hay CONTEXTO de otras personas, intégralo y señala diferencias o datos que se contradicen"' + (lam ? ',"laminas":[números de las láminas que mandas ahora, o []]' : '') + '}';
  var estB = ''; try { estB = estiloHablaBloque_(contactoFicha_(wa)); } catch (e) {}   // la familia con su Estilo de habla (estilohabla.js)
  if (estB) sys += '\n\n' + estB + ' Así escribes «respuesta»; «para_juan» y «resumen» siguen en español para ' + de + '.';
  var usr = 'OBJETIVO DEL ENCARGO: ' + rel.objetivo + (r2.proy ? '\n\n' + proyContexto_(r2.proy, wa) + '\n(Usa el contexto del proyecto para no repetir lo que ya se sabe, completar lo que falta y contrastar.)' : r2.ctx ? '\n\nCONTEXTO (lo que ya se habló con otras personas sobre este tema; úsalo para no volver a preguntar lo que ya se sabe, para contrastar y para completar):\n' + r2.ctx : '') + lam + '\n\nCONVERSACIÓN HASTA AHORA:\n' + hist;
  var out = {};
  try { var raw = String(claude_(CFG.MODELO_REDACTOR, 900, sys, usr, 0.4) || ''); out = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); } catch (e) { out = {}; }
  if (!out || (out.respuesta == null && !out.completo)) { personalAvisar_(rel, quien + ' respondió:\n\n' + texto + '\n\n(No pude seguir la conversación sola; dime qué le contesto.)', 'Respuesta de ' + quien); return; }
  var malP = salidaSueltaMal_(out.respuesta, true);   // una explicación o un marcador no es un mensaje (salidahuesped.js)
  if (malP) { out.respuesta = ''; if (malP !== 'explica por qué no contesta' && !out.para_juan) out.para_juan = 'Mi respuesta no salió porque ' + malP + '. Su mensaje: ' + texto; }
  if (String(out.respuesta || '').trim()) {
    var w = waEnviar_(wa, String(out.respuesta).trim());
    if (w && w.ok) { contactoRegistrar_(wa, quien, out.respuesta); personalNotar_(wa, 'alma', out.respuesta); if (Array.isArray(out.laminas)) laminasSalir_(wa, out.laminas); }
  }
  if (String(out.para_juan || '').trim()) personalAvisar_(rel, quien + ' pregunta algo que debes decidir tú:\n\n' + String(out.para_juan).trim() + '\n\n(Dime qué le respondo.)', 'Consulta de ' + quien);
  if (out.completo) {
    var p = PropertiesService.getScriptProperties(), m = {}; try { m = JSON.parse(p.getProperty('WA_RELAY') || '{}'); } catch (e) {}
    if (m[fin8_(wa)]) { m[fin8_(wa)].fin = true; p.setProperty('WA_RELAY', JSON.stringify(m)); }
    if (r2.proy) {
      var cons = ''; try { cons = proyActualizarResumen_(r2.proy, de); } catch (e) {}
      personalAvisar_(rel, 'Listo, hablé con ' + quien + '. Proyecto «' + r2.proy + '» actualizado con todo lo que se sabe:\n\n' + String(cons || out.resumen || '(sin resumen)').trim(), 'Proyecto ' + r2.proy + ' · ' + quien);
    } else personalAvisar_(rel, 'Listo, hablé con ' + quien + '. Esto es lo que reuní:\n\n' + String(out.resumen || '(sin resumen)').trim(), 'Encargo personal cumplido · ' + quien);
  }
}

/* Robot: poner o cambiar el objetivo de una conversación personal ya iniciada. */
function personalObjetivo_(wa, objetivo) {
  var p = PropertiesService.getScriptProperties(), m = {}; try { m = JSON.parse(p.getProperty('WA_RELAY') || '{}'); } catch (e) {}
  var r = m[fin8_(wa)]; if (!r) return { ok: false, error: 'no hay conversación personal con ese número' };
  r.objetivo = String(objetivo || '').slice(0, 1500); r.fin = false; p.setProperty('WA_RELAY', JSON.stringify(m));
  return { ok: true, nombre: r.nombre, historial: (r.h || []).length };
}

function personalPlantillaOk_() {
  var c = CacheService.getScriptCache(), hit = c.get('tpl_personal'); if (hit) return hit === '1';
  var W = waCfg_(), waba = PropertiesService.getScriptProperties().getProperty('WA_WABA_ID'), ok = false;
  try {
    var j = JSON.parse(uf_('https://graph.facebook.com/v21.0/' + waba + '/message_templates?name=' + PERSONAL_PLANTILLA_ + '&fields=name,status', { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + W.token } }).getContentText());
    ok = (j.data || []).some(function (t) { return t.name === PERSONAL_PLANTILLA_ && t.status === 'APPROVED'; });
  } catch (e) {}
  c.put('tpl_personal', ok ? '1' : '0', ok ? 21600 : 600);
  return ok;
}
function personalPlantillaCrear_() {
  var W = waCfg_(), waba = PropertiesService.getScriptProperties().getProperty('WA_WABA_ID');
  if (!W.token || !waba) return { ok: false, error: 'faltan WA_TOKEN o WA_WABA_ID' };
  CacheService.getScriptCache().remove('tpl_personal');
  var body = { name: PERSONAL_PLANTILLA_, language: 'es', category: 'UTILITY', components: [
    { type: 'BODY', text: 'Hola {{1}}, soy Alma, la asistente de {{2}}. ¿Tienes un minuto? Tengo un mensaje de su parte para ti.', example: { body_text: [['Lucía', 'Juan']] } } ] };
  var r = uf_('https://graph.facebook.com/v21.0/' + waba + '/message_templates', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + W.token }, payload: JSON.stringify(body) });
  return { ok: r.getResponseCode() < 300, http: r.getResponseCode(), respuesta: r.getContentText().slice(0, 300) };
}

/* Texto de las conversaciones personales con otras personas (por nombre), para dar contexto a una nueva. */
function personalContextoDe_(nombres) {
  return [].concat(nombres || []).map(function (n) {
    var r = personalPorNombre_(String(n)); if (!r) return '';
    var h = (r.h || []).map(function (x) { return (x.q === 'alma' ? 'ALMA' : r.nombre) + ': ' + x.t; }).join('\n');
    return h ? '— Conversación con ' + r.nombre + ':\n' + h : '';
  }).filter(Boolean).join('\n\n').slice(0, 4000);
}

/* ═══ Robot: corregir avisos de primer contacto ═══════════════════════════════════════════════════════════
   contactoCancelar_(tel): borra el mensaje guardado para ese número y cierra sus encargos abiertos (se envió por error).
   contactoReenviar_(tel, nombre, texto, plantilla): vuelve a mandar el aviso ('personal' = «soy Alma, la asistente de
   Juan. ¿Tienes un minuto?», más cercano; 'contacto' = el de Spacio AM) y deja «texto» como el único mensaje que le
   llega al responder. La conversación sigue siendo de trabajo (encargo), no personal. */
function contactoCancelar_(tel) {
  var k = fin8_(tel); if (!k) return { ok: false, error: 'número' };
  var p = PropertiesService.getScriptProperties(), pend = {}; try { pend = JSON.parse(p.getProperty('WA_PEND') || '{}'); } catch (e) {}
  var habia = (pend[k] || []).length; delete pend[k]; p.setProperty('WA_PEND', JSON.stringify(pend));
  var cerrados = 0, sh = hojaEnc_(), n = sh.getLastRow();
  if (n >= 2) sh.getRange(2, 1, n - 1, ENC_CAB_.length).getValues().forEach(function (r, i) { if (fin8_(r[5]) === k && r[7] === 'abierto') { sh.getRange(i + 2, 8, 1, 3).setValues(celdaSegura_([['cancelado', 'Enviado por error: cancelado por el administrador.', new Date().toISOString()]])); cerrados++; } });
  return { ok: true, mensajes_borrados: habia, encargos_cerrados: cerrados };
}
function contactoReenviar_(tel, nombre, texto, plantilla) {
  texto = acortarEnTexto_(texto, 'whatsapp');   // lo guardado sale corto cuando responda (enlaces.js)
  var wa = normTel_(tel); if (!wa || !String(texto || '').trim()) return { ok: false, error: 'faltan número o texto' };
  var personal = plantilla === 'personal', tpl = personal ? PERSONAL_PLANTILLA_ : CONTACTO_PLANTILLA_;
  if (personal ? !personalPlantillaOk_() : !contactoPlantillaOk_()) return { ok: false, error: 'plantilla ' + tpl + ' no aprobada' };
  var W = waCfg_(), primer = String(nombre || '').split(' ')[0] || 'qué tal';
  var params = personal ? [primer, 'Juan'] : [primer, 'Juan Ovalle'];
  var rr = uf_('https://graph.facebook.com/v21.0/' + W.phoneId + '/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + W.token },
    payload: JSON.stringify({ messaging_product: 'whatsapp', to: wa, type: 'template', template: { name: tpl, language: { code: 'es' }, components: [
      { type: 'body', parameters: params.map(function (v) { return { type: 'text', text: String(v).slice(0, 60) }; }) }] } }) });
  if (rr.getResponseCode() >= 300) return { ok: false, error: 'Meta: ' + rr.getContentText().slice(0, 200) };
  var p = PropertiesService.getScriptProperties(), pend = {}; try { pend = JSON.parse(p.getProperty('WA_PEND') || '{}'); } catch (e) {}
  pend[fin8_(wa)] = [{ texto: String(texto).slice(0, 3500), ts: Date.now(), nombre: nombre || '' }];
  p.setProperty('WA_PEND', JSON.stringify(pend));
  contactoRegistrar_(wa, nombre, '[' + (personal ? 'plantilla: ¿tienes un minuto?' : 'plantilla de primer contacto') + '] · pendiente: ' + texto);
  return { ok: true, plantilla: tpl };
}

/* Respuestas automáticas de WhatsApp Business (bienvenida, horarios, «te respondemos pronto»): no son una respuesta
   real de la persona, así que no se le avisan al administrador ni hacen avanzar un encargo. */
function esRespuestaAutomatica_(texto) {
  var t = String(texto || '');
  return t.length < 600 && /horarios? de atenci[oó]n|gracias por (contactar|comunicar|escribir)|mensaje autom[aá]tico|respuesta autom[aá]tica|te (responderemos|contestaremos|atenderemos) (pronto|en breve|lo antes)|en breve te (respond|atend)|fuera de(l)? horario|thanks for (contacting|reaching out)|we.ll get back to you/i.test(t);
}
