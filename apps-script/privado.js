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
  var m = { esferas: { conv: {}, pers: {} }, familia: {}, marcas: {}, principal: { emails: [], tels: [] } };
  try { var e = bandejaEsferaMapas_(); m.esferas = { conv: e.conv || {}, pers: e.pers || {} }; } catch (x) { console.error('privado esferas: ' + x); }
  try { contactosTodos_().forEach(function (c) { if (String(c.tipo) === 'familia') { var k = fin8_(c.tel); if (k) m.familia[k] = 1; } }); } catch (x) { console.error('privado familia: ' + x); }
  try { m.marcas = personasMarcas_(); } catch (x) { console.error('privado marcas: ' + x); }
  m.marcasTel = privadoMarcasTel_(m.marcas);
  try {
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
  if (!quien) return { principal: false, email: '' };
  if (typeof quien === 'string') quien = { email: quien };
  var em = String(quien.email || quien.correo || (quien.adm && quien.adm.email) || '').trim().toLowerCase();
  var ppal = quien.principal === true || (quien.adm && quien.adm.principal === true);
  if (!ppal && em) { var m = privadoMapas_(); ppal = m.principal.emails.indexOf(em) >= 0; }
  return { principal: !!ppal, email: em };
}
/* ── LA PUERTA: ¿quien puede ver esta conversación? ── */
function privadoPuedeVer_(quien, conv, fila) {
  var q = privadoQuien_(quien); if (q.principal) return true;
  var d = privadoDe_(privadoMapas_(), conv, fila);
  return !d.privado || (!!q.email && d.compartir.indexOf(q.email) >= 0);
}
/* Una lista: se queda lo que quien puede ver. convDe(x) → la conversación de cada elemento ('' = no es de ninguna). */
function privadoFiltrar_(quien, lista, convDe) {
  if (privadoQuien_(quien).principal) return lista || [];
  return (lista || []).filter(function (x) { var c = convDe(x); return !c || privadoPuedeVer_(quien, c, x); });
}
/* ── A quién le llega un aviso de esta conversación. emails: la lista pensada (null = todos los dispositivos).
   No privada: la misma. Privada: el principal y los compartidos (nunca «todos»). ── */
function privadoDestinos_(conv, emails) {
  if (!conv) return emails;
  var m = privadoMapas_(), d = privadoDe_(m, conv); if (!d.privado) return emails;
  var ok = m.principal.emails.concat(d.compartir);
  if (!emails || !emails.length) return m.principal.emails.slice(0, 1).concat(d.compartir);
  return emails.map(function (e) { return String(e || '').toLowerCase(); }).filter(function (e) { return ok.indexOf(e) >= 0; });
}
/* ¿Puede salir un WhatsApp de aviso de esta conversación a este número? Privada: solo al del principal. */
function privadoWa_(conv, tel) {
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
  return out.filter(function (c) { return !/^op:/.test(c); });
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
