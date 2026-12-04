/* ═══ LO PRIVADO: SOLO EL PRINCIPAL LO VE Y SOLO A ÉL SE LE AVISA ═════════════════════════════════════════════════
   Juan, 2-dic-2026: «Esas conversaciones privadas de relaciones no deben compartirse con otros usuarios a menos que el
   usuario principal lo solicite.» Una conversación es PRIVADA si cumple cualquiera de estas (privadoDe_, pura):
     · correo     un correo (mail:…): ya era solo del principal (bandeja);
     · esfera     su esfera no es Propósito (Relaciones, Finanzas, Health, Comunidad, Esencia): la que movió Juan a mano
                  (ALMA_AREAS conv:) o la del contacto personal (pers:, WA_RELAY), como bandejaEsferaDe_;
     · familia    es el WhatsApp de una persona con ficha «familia» en ALMA_CONTACTOS (la familia de Juan);
     · marca      el principal la marcó privada (ALMA_PERSONAS, campo «privado» = 1; la última fila manda).
   Lo de Propósito (huéspedes, equipo, propiedades) sigue igual: lo ve todo el equipo.
   La única excepción: el principal la comparte con alguien («comparte esta conversación con …»): ALMA_PERSONAS, campo
   «compartir» = correos separados por coma. Solo el principal pone o quita «privado» y «compartir» (bandeja op privado
   y op compartir); el robot solo puede volverla más privada (privado_marcar), nunca compartirla.

   UNA puerta para todo (docs/PIRAMIDE.md, escalón 1): ningún camino decide solo quién ve o recibe una conversación.
     privadoPuedeVer_(quien, conv)    ¿esta persona la puede ver? (listas, hilos, búsquedas, avisos de una persona)
     privadoDestinos_(conv, emails)   a quién le puede llegar un aviso (push, correo): el principal y los compartidos
     privadoWa_(conv, tel)            ¿este WhatsApp de aviso puede salir a este número? (solo el del principal)
   ALCANCE de cada administrador (Juan, 2-dic-2026: el otro administrador solo puede ver conversaciones con huéspedes): «todo» (de
   fábrica: todo menos lo privado) o «huespedes»: entonces SOLO ve y SOLO recibe avisos de conversaciones con huésped
   (privadoEsHuesped_, pura; lo dudoso o sin clasificar no lo es). Vive en la propiedad del script ADMIN_ALCANCE
   ({ correo: 'huespedes' }), nunca en el repo. Lo pone el principal (bandeja op «alcance») y el robot solo puede
   restringir (alcance_poner { email, alcance: 'huespedes' }).
   Los caminos que pasan por aquí están en PRIVADO_PUERTAS_ y .github/privado.js revisa que cada uno la use y que cada
   aviso al equipo lleve su conversación (o diga «sin conv» si no es de ninguna). Sin internet ni IA: solo hojas y caché. */

var PRIVADO_PUERTAS_ = [
  /* lo que se ve */
  'hubApiPrivado_', 'hubCola_', 'bandejaPersonas_', 'bandejaPuede_', 'listaFuentes_', 'jornadaPersonas_', 'decisionApi_',
  'cerConvHuespedes_', 'memoriaAprender_', 'agEjecutar_', 'hubPromesasDe_',
  /* lo que se avisa */
  'pushA_', 'pushNuevo_', 'avisarAdmins_', 'escalar_', 'notificar_', 'vozAvisoPoner_', 'decResponsables_', 'decisionAvisarChat_'
];
var PRIVADO_ESFERAS_ = ['relaciones', 'finanzas', 'health', 'comunidad', 'espiritualidad'];
var PRIVADO_M_ = null, PRIVADO_M_TS_ = 0, PRIVADO_M_SEG_ = 60;

/* ── Lo que hace falta para decidir, leído una vez por ejecución (y como mucho cada minuto en una ejecución larga). ── */
function privadoMapas_() {
  if (PRIVADO_M_ && Date.now() - PRIVADO_M_TS_ < PRIVADO_M_SEG_ * 1000) return PRIVADO_M_;
  var m = { esferas: { conv: {}, pers: {} }, familia: {}, fichas: {}, marcas: {}, principal: { emails: [], tels: [] }, admins: [], alcance: {}, equipo: {}, inbox: null };
  try { var e = bandejaEsferaMapas_(); m.esferas = { conv: e.conv || {}, pers: e.pers || {} }; } catch (x) { console.error('privado esferas: ' + x); }
  try { contactosTodos_().forEach(function (c) { var k = fin8_(c.tel); if (!k) return; m.fichas[k] = String(c.tipo || 'otro'); if (String(c.tipo) === 'familia') m.familia[k] = 1; }); } catch (x) { console.error('privado familia: ' + x); }
  try { m.alcance = privadoAlcances_(); } catch (x) { console.error('privado alcance: ' + x); }
  try { m.marcas = personasMarcas_(); } catch (x) { console.error('privado marcas: ' + x); }
  m.marcasTel = privadoMarcasTel_(m.marcas);
  try {
    adminsOp_().forEach(function (a) {
      var ems = [a.email].concat(a.alternos || []).map(function (e) { return String(e || '').toLowerCase(); }).filter(Boolean);
      var al = a.principal ? 'todo' : ems.map(function (e) { return m.alcance[e]; }).filter(Boolean)[0] || 'todo';
      m.admins.push({ email: String(a.email || '').toLowerCase(), emails: ems, tels: (a.tels || []).map(fin8_).filter(Boolean), principal: !!a.principal, alcance: al });
      (a.tels || []).forEach(function (t) { var k = fin8_(t); if (k) m.equipo[k] = 1; });   // un administrador no es un huésped
    });
    try { (typeof waCfg_ === 'function' ? waCfg_().equipo : []).forEach(function (t) { var k = fin8_(t); if (k) m.equipo[k] = 1; }); } catch (x) {}
    adminsOp_().filter(function (a) { return a.principal; }).forEach(function (a) {
      [a.email].concat(a.alternos || []).forEach(function (em) { em = String(em || '').toLowerCase(); if (em && m.principal.emails.indexOf(em) < 0) m.principal.emails.push(em); });
      (a.tels || []).forEach(function (t) { var k = fin8_(t); if (k) m.principal.tels.push(k); });
    });
    if (CFG.WHATSAPP_JUAN && fin8_(CFG.WHATSAPP_JUAN)) m.principal.tels.push(fin8_(CFG.WHATSAPP_JUAN));
  } catch (x) { console.error('privado principal: ' + x); }
  PRIVADO_M_ = m; PRIVADO_M_TS_ = Date.now();
  return m;
}
/* Las marcas por número (últimos 8): la más nueva de cada campo entre todas las conversaciones de ese número. Pura. */
function privadoMarcasTel_(marcas) {
  var out = {};
  Object.keys(marcas || {}).forEach(function (k) {
    if (!/^wa:/.test(k)) return; var t = fin8_(k.slice(3)); if (!t) return; var o = out[t] || (out[t] = {});
    ['privado', 'compartir'].forEach(function (c) { var x = marcas[k][c]; if (x && (!o[c] || x.ts > o[c].ts)) o[c] = x; });
  });
  return out;
}
/* Después de marcar: la próxima pregunta relee. */
function privadoOlvidar_() { PRIVADO_M_ = null; }

/* ── ¿Es privada? Pura: m = privadoMapas_(). fila (opcional): la de ALMA_INBOX, con su contacto_tipo. ──
   Devuelve { privado, razon: 'correo'|'esfera'|'familia'|'marca'|'', compartir: [correos] }. */
function privadoDe_(m, conv, fila) {
  var id = String(conv || '').trim(), out = { privado: false, razon: '', compartir: [] };
  if (!id || /^op:/.test(id)) return out;   // el chat de cada uno con Alma ya es solo suyo (chat.js)
  m = m || {}; var marcas = m.marcas || {}, mk = marcas[id] || {};
  var tel = /^wa:/.test(id) ? fin8_(id.slice(3)) : fila && fila.wa ? fin8_(fila.wa) : '';
  /* La marca de cualquier conversación del mismo número vale para todas (la misma persona por otra red o reserva). */
  var porTel = tel ? ((m.marcasTel || privadoMarcasTel_(marcas))[tel] || {}) : {};
  var marcaTel = function (campo) { var a = mk[campo] || null, b = porTel[campo] || null; return !a ? b : !b ? a : (b.ts > a.ts ? b : a); };
  var mp = marcaTel('privado'), mc = marcaTel('compartir');
  if (mc && mc.valor) out.compartir = String(mc.valor).toLowerCase().split(/[\s,;]+/).filter(function (x) { return /@/.test(x); });
  var esf = (m.esferas || {}).conv || {}, pers = (m.esferas || {}).pers || {};
  var esfera = esf[id] || (tel && pers[tel]) || '';
  if (/^mail:/.test(id)) out.razon = 'correo';
  else if (mp && /^(1|si|sí|true)$/i.test(mp.valor)) out.razon = 'marca';
  else if (PRIVADO_ESFERAS_.indexOf(esfera) >= 0) out.razon = 'esfera';
  else if ((tel && (m.familia || {})[tel]) || (fila && String(fila.contacto_tipo) === 'familia')) out.razon = 'familia';
  out.privado = !!out.razon;
  if (!out.privado) out.compartir = [];
  return out;
}
function privadoEs_(conv, fila) { return privadoDe_(privadoMapas_(), conv, fila).privado; }

/* quien: un administrador ({email, principal}), una sesión ({email}), un correo o { principal: true } (Alma armando lo
   del principal). Sin nadie conocido: no es el principal. */
function privadoQuien_(quien) {
  if (!quien) return { principal: false, email: '', alcance: 'todo' };
  if (typeof quien === 'string') quien = { email: quien };
  var em = String(quien.email || quien.correo || (quien.adm && quien.adm.email) || '').trim().toLowerCase();
  var tel = fin8_(quien.telefono || quien.tel || quien.wa || '');
  var ppal = quien.principal === true || (quien.adm && quien.adm.principal === true);
  var m = privadoMapas_();
  var a = (m.admins || []).filter(function (x) { return (em && x.emails.indexOf(em) >= 0) || (!em && tel && x.tels.indexOf(tel) >= 0); })[0] || null;
  if (!em && a) em = a.email;
  if (!ppal && em) ppal = m.principal.emails.indexOf(em) >= 0;
  var al = ppal ? 'todo' : (a && a.alcance) || (em && m.alcance[em]) || 'todo';
  return { principal: !!ppal, email: em, alcance: al };
}
/* ── ¿Es una conversación con un huésped? Pura (m = privadoMapas_(); fila: la de ALMA_INBOX si se tiene). Sí: una
   reserva o consulta de Hospitable (su id, inq:…), o un WhatsApp, Instagram o Messenger ligado a una reserva (código o
   llegada en su fila) o que entró como posible reserva (modo asesor de ventas). No: lo privado, la familia, el equipo y
   los administradores, cualquiera con ficha de contacto (proveedor, técnico, socio, recepción…), los correos, el chat
   con Alma, la coordinación interna, las recepciones y todo lo dudoso o sin fila. ── */
var PRIVADO_UUID_RX_ = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function privadoEsHuesped_(m, conv, fila) {
  var id = String(conv || '').trim(); if (!id || /^(op|mail):/.test(id)) return false;
  m = m || {};
  if (privadoDe_(m, id, fila).privado) return false;
  var f = fila || (m.inbox ? m.inbox[id] : null) || null;
  var tel = /^wa:/.test(id) ? fin8_(id.slice(3)) : f && f.wa ? fin8_(f.wa) : '';
  if (tel && ((m.familia || {})[tel] || (m.equipo || {})[tel] || (m.fichas || {})[tel])) return false;
  if (f && f.contacto_tipo) return false;
  if (/^inq:/.test(id) || PRIVADO_UUID_RX_.test(id)) return true;   // una reserva o consulta de Hospitable
  if (!f || !/^(wa|ig|fb):/.test(id)) return false;
  if (f.codigo || f.checkin) return true;   // ligada a una reserva
  return /^(reserva|huesped)$/.test(String(f.tipo || ''));   // entró como posible reserva (WhatsApp · Posible reserva)
}
/* Las filas de la bandeja (para saber de qué es un WhatsApp sin fila a la mano), leídas solo si hace falta. */
function privadoInbox_(m) {
  if (m.inbox) return m.inbox;
  m.inbox = {}; try { hubInbox_().forEach(function (o) { m.inbox[String(o.conv_id)] = o; }); } catch (x) { console.error('privado inbox: ' + x); }
  return m.inbox;
}
/* ── LA PUERTA: ¿quien puede ver esta conversación? ── */
function privadoPuedeVer_(quien, conv, fila) {
  var q = privadoQuien_(quien); if (q.principal) return true;
  var m = privadoMapas_(), d = privadoDe_(m, conv, fila);
  if (q.email && d.compartir.indexOf(q.email) >= 0) return true;   // el principal se la compartió
  if (d.privado) return false;
  if (q.alcance === 'huespedes') { if (!fila && /^(wa|ig|fb):/.test(String(conv || ''))) privadoInbox_(m); return privadoEsHuesped_(m, conv, fila); }
  return true;
}
/* ¿Todos los administradores pueden ver esta conversación? (entonces un aviso «a todos» puede salir como siempre) */
function privadoAbierto_(conv) {
  var m = privadoMapas_();
  if (conv && privadoDe_(m, conv).privado) return false;
  return (m.admins || []).every(function (a) { return a.principal || a.alcance !== 'huespedes' || (!!conv && privadoPuedeVer_(a, conv)); });
}
/* Una lista: se queda lo que quien puede ver. convDe(x) → la conversación de cada elemento ('' = no es de ninguna). */
function privadoFiltrar_(quien, lista, convDe) {
  if (privadoQuien_(quien).principal) return lista || [];
  return (lista || []).filter(function (x) { var c = convDe(x); return !c || privadoPuedeVer_(quien, c, x); });
}
/* ── A quién le llega un aviso de esta conversación. emails: la lista pensada (null = todos los dispositivos).
   No privada: la misma. Privada: el principal y los compartidos (nunca «todos»). ── */
function privadoDestinos_(conv, emails) {
  if (!conv && emails && emails.length) return emails;   // un aviso sin conversación a alguien en concreto (su cupo, su pedido)
  if (privadoAbierto_(conv)) return emails;
  var m = privadoMapas_(), d = conv ? privadoDe_(m, conv) : { compartir: [] };
  var ve = function (e) { return privadoPuedeVer_({ email: e }, conv); };
  if (!emails || !emails.length) {
    var l = (m.admins || []).filter(function (a) { return a.principal || (!!conv && ve(a.email)) || (!conv && a.alcance !== 'huespedes'); }).map(function (a) { return a.email; });
    d.compartir.forEach(function (e) { if (l.indexOf(e) < 0) l.push(e); });
    return l.length ? l : m.principal.emails.slice(0, 1);
  }
  return emails.map(function (e) { return String(e || '').toLowerCase(); }).filter(function (e) { return ve(e); });
}
/* ¿Puede salir un WhatsApp de aviso de esta conversación a este número? Privada: solo al del principal. */
function privadoWa_(conv, tel) {
  var q = privadoQuien_({ tel: tel });   // un administrador con alcance «huespedes» solo recibe lo de huéspedes
  if (q.email && !q.principal && q.alcance === 'huespedes' && (!conv || !privadoPuedeVer_(q, conv))) return false;
  if (!conv || !privadoEs_(conv)) return true;
  var k = fin8_(tel); return !!k && privadoMapas_().principal.tels.indexOf(k) >= 0;
}
/* El correo de un aviso de una conversación privada va al principal, no al buzón de alertas. */
function privadoCorreo_(conv, email) {
  if (!conv || !privadoEs_(conv)) return email;
  return privadoMapas_().principal.emails[0] || '';
}

/* ── La puerta del Hub (hubApi_): toda acción que nombra una conversación pasa por aquí antes de hacer nada. ── */
function privadoConvsDe_(body) {
  var b = body || {}, out = [];
  ['resId', 'conv', 'conv_id', 'con', 'key'].forEach(function (k) { if (b[k] != null && b[k] !== '') out.push(String(b[k])); });
  if (Array.isArray(b.convs)) b.convs.forEach(function (c) { if (c) out.push(String(c)); });
  /* Solo lo que tiene forma de conversación de la bandeja: los ids de las llamadas de ElevenLabs (conv_…) no lo son. */
  return out.filter(function (c) { return !/^op:/.test(c) && (/^(wa|ig|fb|inq|mail):/.test(c) || PRIVADO_UUID_RX_.test(c)); });
}
function hubApiPrivado_(ses, body) {
  var convs = privadoConvsDe_(body); if (!convs.length) return null;
  return convs.every(function (c) { return privadoPuedeVer_(ses, c); }) ? null : { ok: false, error: 'privado', mensaje: 'Esta conversación es privada.' };
}

/* ── Marcar (solo el principal): bandeja op «privado» { conv, valor } y op «compartir» { conv, con, quitar }. ── */
function privadoMarcarApi_(q, b, op) {
  if (!q || !q.principal) return { ok: false, error: 'Solo el administrador principal.' };
  var conv = String(b.conv || (Array.isArray(b.convs) ? b.convs[0] : '') || ''); if (!conv || /^op:/.test(conv)) return { ok: false, error: 'No encuentro esa conversación.' };
  if (op === 'privado') { personasMarcar_([conv], 'privado', b.valor === false || b.valor === 0 || b.valor === '0' ? '0' : '1', q.nombre); privadoOlvidar_(); return { ok: true, privado: privadoEs_(conv) }; }
  var d = privadoDe_(privadoMapas_(), conv), l = d.compartir.slice(), em = String(b.con || '').trim().toLowerCase();
  if (!/@/.test(em)) return { ok: false, error: 'Dime con quién (su correo).' };
  l = l.filter(function (x) { return x !== em; }); if (!b.quitar) l.push(em);
  personasMarcar_([conv], 'compartir', l.join(','), q.nombre); privadoOlvidar_();
  return { ok: true, compartir: l };
}
/* ── El alcance: propiedad ADMIN_ALCANCE { correo: 'huespedes' } (sin la clave = «todo»). ── */
var PRIVADO_ALCANCES_ = ['todo', 'huespedes'];
function privadoAlcances_() { var t = {}; try { t = JSON.parse(PropertiesService.getScriptProperties().getProperty('ADMIN_ALCANCE') || '{}') || {}; } catch (e) {} return t; }
function privadoAlcanceGuardar_(email, alcance) {
  email = String(email || '').trim().toLowerCase(); if (!/@/.test(email) || PRIVADO_ALCANCES_.indexOf(alcance) < 0) return { ok: false, error: 'email y alcance (todo | huespedes)' };
  var t = privadoAlcances_(); if (alcance === 'todo') delete t[email]; else t[email] = alcance;
  PropertiesService.getScriptProperties().setProperty('ADMIN_ALCANCE', JSON.stringify(t)); privadoOlvidar_();
  try { CacheService.getScriptCache().removeAll(['jor_bandeja', 'jor_bandeja_r']); } catch (e) {}   // y la de respaldo de la voz (jornada.js)
  return { ok: true, alcance: alcance };
}
/* Bandeja op «alcance» { email, alcance }: solo el principal, y nunca a sí mismo. */
function privadoAlcanceApi_(q, b) {
  if (!q || !q.principal) return { ok: false, error: 'Solo el administrador principal.' };
  if (privadoQuien_(String(b.email || '')).principal) return { ok: false, error: 'El principal siempre ve todo.' };
  return privadoAlcanceGuardar_(b.email, String(b.alcance || ''));
}
/* Robot alcance_poner { email, alcance: 'huespedes' } (solo restringe; volver a «todo» es del principal) y alcance_ver. */
function privadoAlcanceRobot_(b, poner) {
  b = b || {};
  if (poner) {
    if (String(b.alcance) !== 'huespedes') return { ok: false, error: 'el robot solo puede poner «huespedes»; «todo» lo pone el principal' };
    if (!(privadoMapas_().admins || []).some(function (a) { return a.emails.indexOf(String(b.email || '').trim().toLowerCase()) >= 0 && !a.principal; })) return { ok: false, error: 'no es un administrador (o es el principal)' };
    var r = privadoAlcanceGuardar_(b.email, 'huespedes'); if (!r.ok) return r;
  }
  privadoOlvidar_();
  var mask = function (e) { var p = String(e).split('@'); return p[0].slice(0, 2) + '…@' + (p[1] || ''); };
  return { ok: true, admins: (privadoMapas_().admins || []).map(function (a) { return { quien: mask(a.email), principal: a.principal, alcance: a.alcance }; }) };
}
/* Alma la clasificó como vida personal o familiar de Juan (routerWA_): queda privada sola, una vez. Nunca la comparte. */
function privadoMarcarAuto_(conv, por) {
  conv = String(conv || ''); if (!conv || /^op:/.test(conv) || privadoEs_(conv)) return false;
  personasMarcar_([conv], 'privado', '1', String(por || 'Alma').slice(0, 80)); privadoOlvidar_();
  return true;
}
/* Robot privado_ver { conv | tel } (solo lectura, sin nombres) y privado_marcar { conv } (solo la vuelve privada). */
function privadoRobot_(b, marcar) {
  b = b || {};
  var conv = String(b.conv || '') || (b.tel ? 'wa:' + normTel_(b.tel) : '');
  if (!conv) return { ok: false, error: 'conv o tel' };
  if (marcar) { personasMarcar_([conv], 'privado', '1', 'robot'); privadoOlvidar_(); }
  var d = privadoDe_(privadoMapas_(), conv);
  return { ok: true, conv: conv.replace(/(\d{4})(?=\d{4})/g, '…'), privado: d.privado, razon: d.razon, compartida_con: d.compartir.length };
}
