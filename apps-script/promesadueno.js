/* ═══ TODA PROMESA AL HUÉSPED TIENE DUEÑO Y PLAZO; SI VENCE, SUBE A JUAN Y ALMA TOMA LA GESTIÓN (Juan, 12-dic-2026) ═══
   Lo que pasó: del 23 al 28-nov un huésped de un apartamento con piscina hizo 4 consultas (más personas por unas horas,
   una huésped que vuelve de madrugada, cómo reservar la piscina y, al llegar, la piscina cerrada). Alma le dijo unas 8
   veces «está con el equipo, te escribimos por aquí», una vez «en unos minutos». Nadie le escribió; terminó en una reseña
   de 1 estrella («pésima la información y no se cumplió lo que se ofrecía»). El 12-dic una consulta preguntó si se ve
   un paisaje desde el apartamento: «lo confirmo con el equipo y te escribimos»; 20 h después nadie había escrito.
   La causa (medida en el código y en la hoja): la promesa SÍ se creaba (promesaAsegurar_), pero
   · su plazo lo ponía el modelo (2 h, 24 h si decía «mañana») y no tenía dueño: «el equipo» no es nadie;
   · al vencer no le llegaba a nadie en particular: un resumen cada 6 h, de 7:00 a 21:00, con el número de vencidas
     («Hay 21 cosas…», 19 de ellas facturas y casos de octubre), sin el texto del huésped ni una respuesta para su sí;
   · la decisión del equipo es una por conversación: la segunda y la tercera pregunta del mismo huésped no avisaban a nadie;
   · Juan contestaba a propósito tarde lo que no quería autorizar (8 personas, entrar a la 1 am): el arreglo no es decir
     que sí a todo, es contestar rápido aunque sea con un no claro según las reglas de la casa.
   Lo que hace este archivo (docs/PIRAMIDE.md, escalón 1; Decisión 050 (docs/decisiones/050-promesas-con-dueno.md)):
   1. promDueno_ y promPlazoMin_: el dueño (quien está de turno o, si no hay nadie, Juan) y el plazo (30 min; 15 si el
      huésped llega hoy o es una consulta para hoy o mañana) los pone el código. Sin dueño, promesaRegistrar_ no la crea y
      promesaAsegurar_ quita la frase: Alma no puede decir «te escribimos» sin que exista la promesa.
   2. promesasEscalar_ (cada 2 min, desde promesasRevisar_): una conversación con una promesa vencida sube a Juan como
      urgencia (tarjeta «Necesita tu sí» de origen «promesa» = nivel 1 en La lista, la Jornada y la notificación) con lo que
      preguntó el huésped, lo que le prometimos, su dueño y una respuesta propuesta para su sí. Si falta un dato que Alma no
      tiene (la vista, una regla de la piscina), la tarjeta lo pide en una línea.
   3. Alma toma la gestión: si nadie responde en PROM_GESTION_MIN (30 min por defecto) o el huésped vuelve a preguntar,
      Alma le contesta sola con la ficha, la base de conocimiento (reglas de la casa y estado de amenidades) y su
      presupuesto (presupuestoalma.js, en 0 hasta que Juan diga el monto): un no amable cuando la regla ya lo dice, con una
      alternativa. Nunca vuelve a prometer: un texto que promete otra vez no sale (promdValidar_). Solo con Alma encendida
      en AUTO (leerControl_); PROM_GESTION = no la deja solo proponiendo.
   4. La respuesta de Juan en la tarjeta (promTarjetaRespondida_, desde pendResponder_): «Sí, mándalo» manda la propuesta;
      «Yo le escribo» la deja con él; cualquier otra cosa es el dato que faltaba: se guarda en la base de conocimiento de
      esa propiedad (la próxima vez Alma ya lo sabe) y la tarjeta queda con la respuesta nueva para su sí.
   Las promesas viejas (sin dueño) siguen con su resumen de siempre: no se suben de golpe 20 urgencias.
   Prueba: .github/promesas-dueno.js. */

var PROMD_GESTION_MIN_ = 30;         // minutos después de subir a Juan en que Alma contesta sola (PROM_GESTION_MIN; 0 = nunca)
var PROMD_MAX_CONV_ = 4;             // conversaciones por pasada (cada una lee su hilo y llama una vez al modelo)
var PROMD_QUIEN_ = 'Alma (gestión)';
var PROMD_SI_ = 'Sí, mándalo', PROMD_YO_ = 'Yo le escribo';
/* Volver a prometer: lo único que la gestión nunca puede decir. «Te confirmo que…» (voz de la marca) no es prometer. */
var PROMD_REPROMETE_RX_ = /(lo|la|los|las) (confirmo|reviso|consulto|verifico|comparto|paso) con|\bte (escribimos|escriben|escribiremos|contactamos|contactaremos|contactan|avisamos|avisaremos|avisan|confirmamos|confirmaremos|confirman|llamamos|respondemos|responden)\b|\bte (lo |la )?(confirmo|aviso|escribo|cuento) (en cuanto|apenas|cuando|luego|despu[eé]s|m[aá]s tarde|ma[ñn]ana|pronto)|\b(el|nuestro) equipo (te|le|se) (escrib|contact|confirm|avis|respond|comunic|pon)|(en cuanto|apenas) (tenga|tengamos|sepa|sepamos|el equipo)|queda anotado|lo dejo anotado|lo anoto|est(á|a|amos) (con el equipo|revisando|en revisi[oó]n)|we('ll| will) (get back|contact|confirm|let you know|write|reach)|let you know|get back to you/i;

function promdHora_(ms) { return horaPantalla_(ms, CFG.TZ); }   // en 12 horas, como toda hora a la vista (horapantalla.js)
/* El nombre del huésped, uno solo (Juan, 17-dic-2026: la ventanita y la tarjeta mostraban dos nombres distintos para la
   misma persona): el de la reserva (preContexto_); si no hay, el de la promesa. Decisión 091 (docs/decisiones/091-la-decision-con-su-recomendada.md) */
function promdNombre_(conv, f0) { var pre = {}; try { pre = preContexto_(conv) || {}; } catch (e) {} return String(pre.huesped || f0.huesped || 'Huésped'); }

/* ── 1. Dueño y plazo: promDueno_, promPlazoMin_ y promReservaRapida_ viven en promesas.js, junto a promesaRegistrar_. ── */
/* La marca de una promesa que ya subió: { pd: id de la tarjeta, ts, gestion: '' | 'enviada' | 'no: motivo' }. */
function promdEsc_(f) { try { var o = JSON.parse(String(f && f.escalada || '') || 'null'); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
function promdEscGuardar_(sh, f, o) { f.escalada = JSON.stringify(o); sh.getRange(f.fila, PROM_CAB_.indexOf('escalada') + 1).setValue(f.escalada); }

/* ── 2 y 3. Subir a Juan y, si nadie responde, que Alma la resuelva ── */
function promdGestionMin_() { return PropertiesService.getScriptProperties().getProperty('PROM_GESTION') === 'no' ? 0 : promdNum_('PROM_GESTION_MIN', PROMD_GESTION_MIN_); }
/* ¿Alma puede mandar sola? Encendida y en AUTO (como sus respuestas de siempre); en BORRADOR o SOMBRA solo propone. */
function promdPuedeEnviar_() {
  if (promdGestionMin_() <= 0) return false;
  try { var k = leerControl_(); return k.toggle === 'ON' && k.modo === 'AUTO'; } catch (e) { return false; }
}
/* o: { ahora, forzar (sin la espera de 2 min), max }. Devuelve lo que hizo (sin textos ni nombres). */
function promesasEscalar_(o) {
  o = o || {}; var ahora = o.ahora || Date.now();
  if (!o.forzar) { var cc = CacheService.getScriptCache(); if (cc.get('prom_esc')) return null; cc.put('prom_esc', '1', 110); }
  var d = promFilas_(), out = { subidas: 0, gestionadas: 0, cerradas: 0, tarjetas_cerradas: 0, sin_hilo: 0 };
  try { out.tarjetas_cerradas = promdCerrarTarjetas_(d.filas, ahora); } catch (e) { console.error('promdCerrarTarjetas_: ' + e); }
  var porConv = {};
  d.filas.forEach(function (f) { if (promViva_(f) && f.dueno) (porConv[f.conv_id] = porConv[f.conv_id] || []).push(f); });
  var act = {}; try { act = promActividad_(); } catch (e) {}
  var gMin = promdGestionMin_();
  var convs = Object.keys(porConv).filter(function (c) {
    var l = porConv[c], esc = l.map(promdEsc_).filter(Boolean);
    if (l.some(function (f) { return !promdEsc_(f) && promTs_(f.vence) <= ahora; })) return true;                 // vencida sin subir
    if (!esc.length || esc.some(function (e) { return e.gestion; }) || gMin <= 0) return false;                  // ya se gestionó (o no se gestiona)
    var t = Math.min.apply(null, esc.map(function (e) { return Number(e.ts) || ahora; }));
    return ahora - t >= gMin * 60000 || (act[c] || 0) > t + 60000;                                               // pasó el tiempo, o volvió a escribir
  }).sort(function (a, b) {
    return Math.min.apply(null, porConv[a].map(function (f) { return promTs_(f.vence); })) - Math.min.apply(null, porConv[b].map(function (f) { return promTs_(f.vence); }));
  });
  convs.slice(0, o.max || PROMD_MAX_CONV_).forEach(function (conv) {
    try { promdConversacion_(conv, porConv[conv], d, ahora, out); } catch (e) { console.error('promdConversacion_ ' + conv + ': ' + e); }
  });
  if (out.subidas || out.gestionadas || out.cerradas) console.log('promesasEscalar_: ' + JSON.stringify(out));
  return out;
}
function promdConversacion_(conv, lista, d, ahora, out) {
  var hc = null; try { hc = hiloConv_(conv); } catch (e) {}
  var hilo = hc && hc.code === 200 ? (hc.hilo || []) : null;
  if (!hilo) { out.sin_hilo++; return; }   // sin la conversación no se decide nada: la próxima pasada
  var res = promReserva_(conv, ahora), venc = [];
  lista.forEach(function (f) {
    var r = promEvaluar_(f, d.filas, hilo, res, ahora);
    if (r.estado !== 'abierta' && r.estado !== 'vencida') { promCerrar_(d.sh, f, r.estado, r.motivo, r.evidencia || ''); out.cerradas++; return; }
    if (r.estado !== f.estado) promCerrar_(d.sh, f, r.estado, r.motivo, '');
    if (f.estado === 'vencida') venc.push(f);
  });
  promInboxSync_(conv, d.filas);
  if (!venc.length) return;
  var nuevas = venc.filter(function (f) { return !promdEsc_(f); });
  var pres = typeof presDisponible_ === 'function' ? presDisponible_(conv, ahora) : { disponible: 0 };
  var prop = promdPropuesta_(conv, venc, hilo, res, pres);
  if (nuevas.length) { if (promdSubir_(conv, venc, prop, d, hilo, ahora)) out.subidas++; return; }
  if (promdGestionar_(conv, venc, prop, d, ahora, pres)) out.gestionadas++;
}

/* Las políticas base de la casa: las lee la respuesta propuesta y la regla citada de cada decisión (contextoaprende.js). */
var PROMD_POLITICAS_ = 'check-in desde las 15:00 y salida a las 11:00; la capacidad máxima del apartamento no se pasa, ni por unas horas; visitas y terceros solo de 06:00 a 18:00 y con autorización previa; silencio de 22:00 a 08:00; no fiestas.';
/* La respuesta que Alma daría AHORA, solo con la ficha, la base (reglas y amenidades) y su presupuesto.
   → { ok, mensaje, falta, resuelve, cortesia_usd, cortesia_tipo, por_que, motivo } */
function promdPropuesta_(conv, venc, hilo, res, pres) {
  var f0 = venc[venc.length - 1], prop = f0.propiedad || '';
  var ficha = '', kb = '';
  try { ficha = /^(wa|llamada):/.test(conv) && !prop ? '' : infoPropiedad_(prop, ''); } catch (e) {}
  try { kb = conocimiento_(prop); } catch (e) {}
  /* Sin reserva confirmada, solo lo público (el mismo recorte de la cola). Decisión 220 (docs/decisiones/220-refuerzos-de-privacidad.md) */
  var conf = promdConfirmada_(conv, res), privados = [];
  if (!conf) { privados = tokensPrivados_(prop, ficha, ''); kb = conocimientoPublico_(kb, prop, privados); if (ficha) ficha = fichaSinConfirmar_(prop, ficha); }
  var hiloTxt = (hilo || []).slice(-16).map(function (m) { return '[' + (m.tipo === 'guest' ? 'HUÉSPED' : m.auto ? 'SPACIO AM · automático' : 'SPACIO AM') + '] ' + String(m.texto || '').slice(0, 600); }).join('\n');
  var ofN = ofertaAviso_(conv), disp = ofN ? 0 : Math.max(0, Number(pres && pres.disponible) || 0);   // con una Oferta viva, ni cortesía ni otro precio (ofertapuerta.js)
  var sys = almaIdentidad_() + ' Spacio AM: apartamentos de estadía corta en Guatemala. Le dijimos a este huésped que el equipo le escribía y nadie lo hizo. ' +
    'Ahora contestas TÚ todas sus preguntas pendientes, en un solo mensaje, usando SOLO la FICHA, la BASE DE CONOCIMIENTO (reglas de la casa y estado de las amenidades del edificio) y estas políticas base: ' +
    PROMD_POLITICAS_ + '\n' +
    'Reglas:\n· Contestar rápido es lo importante, aunque sea un no. Si la regla ya responde, dilo claro y con amabilidad: un no en una frase, la regla en otra y una alternativa concreta (p. ej. recibir a las visitas antes de las 18:00).\n' +
    '· Nunca apruebes lo que la regla no permite ni inventes una excepción. Nunca inventes datos, horarios, montos ni números que no estén escritos en las fuentes.\n' +
    '· PROHIBIDO volver a prometer: nada de «lo confirmo», «te escribimos», «el equipo te contacta», «queda anotado», «en cuanto sepamos». Si un dato de verdad no está en las fuentes, di con honestidad lo que sí sabes y que ese detalle no lo tienes confirmado, sin prometer nada; y escribe en falta_dato la pregunta para Juan, en una línea.\n' +
    '· Si una amenidad está cerrada en sus fechas, díselo sin rodeos (y desde cuándo hasta cuándo, si está escrito).\n' +
    (disp > 0 ? '· Puedes ofrecer, solo si fue un error nuestro (algo que se ofrecía y no estuvo, una respuesta que nunca llegó), una cortesía de hasta ' + disp + ' US$ (descuento, reembolso parcial o cortesía). Si la ofreces, pon el monto en cortesia_usd y di en el mensaje que el equipo la aplica. Nunca más de eso.\n'
      : '· No ofrezcas dinero, descuentos, reembolsos ni compensaciones.\n') +
    '· Voz de Spacio AM: cálida, humana, «tú», gratitud antes que disculpa («gracias por tu paciencia»), sin markdown ni firma, corto, en el idioma del huésped.\n' +
    'Devuelve SOLO JSON: {"mensaje":"…","resuelve":"todo|parte|nada","falta_dato":"pregunta para Juan o vacío","cortesia_usd":0,"cortesia_tipo":"descuento|reembolso_parcial|cortesia|","por_que":"una frase"}' + (typeof estilo_ === 'function' ? estilo_() : '') + ofN;
  var usr = 'HUÉSPED: ' + (f0.huesped || 'Huésped') + '\nPROPIEDAD: ' + (prop ? conf ? prop : propiedadPublica_(prop) : '-') + '\nFECHAS DE LA RESERVA (valen estas aunque la conversación diga otras): ' + (res && res.checkin || '?') + ' → ' + (res && res.checkout || '?') + (res && res.tipo === 'consulta' ? ' (consulta, todavía sin reserva)' : '') +
    '\nLO QUE LE PROMETIMOS: ' + venc.map(function (f) { return f.que; }).join(' · ') + '\n\nFICHA:\n' + String(ficha).slice(0, 4000) + '\n\nBASE DE CONOCIMIENTO:\n' + String(kb).slice(0, 5000) + '\n\nCONVERSACIÓN:\n' + hiloTxt;
  USO_REF_ = s_(conv);
  var base = hiloTxt + '\n' + ficha + '\n' + kb, memo = promdMemo_(CFG.MODELO_REDACTOR, sys, usr);
  var raw = memo.raw;   // la misma pregunta exacta ya se le hizo: la misma respuesta, sin pagarla otra vez (y con sus fuentes para el revisor)
  if (!raw) try { raw = String(claude_(CFG.MODELO_REDACTOR, 900, sys, usr, 0.2) || ''); } catch (e) { return { ok: false, motivo: 'el modelo no respondió' }; }
  var v = promdValidar_(raw, base, disp, res);
  if (raw && !memo.raw) memo.guardar(raw, v.ok ? PROMD_MEMO_OK_S_ : PROMD_MEMO_NO_S_);
  /* Las fuentes que tuvo quien escribió, para el revisor de promdGestionar_; no van a la tarjeta. Decisión 190 (docs/decisiones/190-respuestas-revisadas-fuera-de-la-cola.md) */
  v.fuentes = { conv: conv, hilo: hiloTxt + '\n[LO QUE LE PROMETIMOS, resumido de la conversación] ' + venc.map(function (f) { return f.que; }).join(' · '), propiedad: prop, ficha: String(ficha).slice(0, 4000), kb: String(kb).slice(0, 5000), checkin: res && res.checkin || '', checkout: res && res.checkout || '', consulta: !conf, privados: privados,
    avisos: 'POLÍTICAS BASE DE LA CASA: ' + PROMD_POLITICAS_ + (v.cortesia_usd ? '\nCORTESÍA: hasta ' + disp + ' US$ del presupuesto de Alma; el equipo la aplica.' : '') };
  return v;
}
/* Antes de que la gestión mande sola: el revisor de la cola con las mismas fuentes (revisarFuera_, Código.js). → el red de revisado_. */
function promdRevisar_(prop) {
  var f = prop.fuentes || {};
  return revisarFuera_({ texto: prop.mensaje, hilo: f.hilo, ficha: f.ficha, conocimiento: f.kb, avisos: f.avisos, checkin: f.checkin, checkout: f.checkout, confirmada: !f.consulta, privados: f.privados, propiedad: f.propiedad, resId: f.conv });
}
/* ¿La conversación es de una reserva confirmada? Sin conversación de reserva o sin estado, no. */
function promdConfirmada_(conv, res) {
  if (/^(wa|ig|fb|llamada|mail):/.test(String(conv)) || res && res.tipo === 'consulta') return false;
  return reservaConfirmadaYa_(conv, res && res.status);
}
/* La misma pregunta, la misma respuesta (Mejora continua, 23-dic-2026). promesasEscalar_ corre cada 2 min y, mientras una
   conversación no cambia de estado (p. ej. su tarjeta no se pudo crear porque el contexto venía incompleto), le volvía a
   pedir al modelo la misma propuesta con el mismo texto exacto: en la semana del 16 al 23-dic, 50 de 141 llamadas eran
   repetidas (una misma conversación, 11 veces en 27 minutos). Ahora la respuesta se guarda con la huella del pedido
   completo (modelo + instrucciones + mensaje): si algo cambia (un mensaje nuevo, la ficha, la base, el presupuesto, las
   fechas), la huella cambia y se pregunta de nuevo. La que salió bien se guarda 6 h; la que no pasó la revisión, 20 min,
   para volver a intentarla pronto. Lo que se valida (promdValidar_) corre igual cada vez. Sin CacheService o sin
   Utilities (las pruebas), pregunta siempre, como antes. */
var PROMD_MEMO_OK_S_ = 21600, PROMD_MEMO_NO_S_ = 1200;
function promdMemo_(modelo, sys, usr) {
  var nada = { raw: '', guardar: function () {} };
  try {
    var c = CacheService.getScriptCache(), clave = 'promd:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(modelo) + '\n' + sys + '\n' + usr, Utilities.Charset.UTF_8));
    return { raw: String(c.get(clave) || ''), guardar: function (raw, s) { try { if (raw.length < 90000) c.put(clave, raw, s); } catch (e) {} } };
  } catch (e) { return nada; }
}
/* Del texto del modelo a una respuesta segura. Separada para probarla sin Apps Script. reserva (opcional): { checkin,
   checkout } en 'yyyy-MM-dd'; con ella, sus días cuentan como fuente y un rango de fechas de la reserva distinto no sale. */
function promdValidar_(raw, base, disponible, reserva) {
  var m = String(raw || '').match(/\{[\s\S]*\}/); if (!m) return { ok: false, motivo: 'sin JSON' };
  var j = null; try { j = JSON.parse(m[0]); } catch (e) { return { ok: false, motivo: 'JSON inválido' }; }
  var t = String(j.mensaje || '').trim(), falta = String(j.falta_dato || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  var cort = Math.max(0, Number(j.cortesia_usd) || 0), out = { ok: false, mensaje: '', falta: falta, resuelve: String(j.resuelve || ''), cortesia_usd: cort, cortesia_tipo: String(j.cortesia_tipo || ''), por_que: String(j.por_que || '').slice(0, 200) };
  if (t.length < 15 || out.resuelve === 'nada') { out.motivo = 'no hay nada que contestar sin el equipo'; return out; }
  if (PROMD_REPROMETE_RX_.test(t)) { out.motivo = 'volvía a prometer'; return out; }
  /* Ningún número de dos cifras o más que no esté en la conversación, la ficha o la base (montos, horas, códigos); la cortesía aparte. */
  var ci = /^\d{4}-\d{2}-\d{2}$/.test(String(reserva && reserva.checkin || '')) ? reserva.checkin : '', co = /^\d{4}-\d{2}-\d{2}$/.test(String(reserva && reserva.checkout || '')) ? reserva.checkout : '';
  if (ci && co && promdFechasMal_(t, ci, co)) { out.motivo = 'fechas que no son las de la reserva'; return out; }
  if (ci || co) base = String(base || '') + '\n' + [ci, co, ci.slice(8), co.slice(8), String(Number(ci.slice(8))), String(Number(co.slice(8)))].join(' ');
  var nums = t.match(/\d[\d.,:]*\d/g) || [];
  if (nums.some(function (n) { return String(base || '').indexOf(n) < 0 && !(cort && Number(n.replace(',', '.')) === cort); })) { out.motivo = 'traía un número que no está en las fuentes'; return out; }
  if (cort > Math.max(0, Number(disponible) || 0)) { out.motivo = 'ofrecía más dinero del presupuesto'; return out; }
  if (t.length > 900) { out.motivo = 'muy largo para el chat'; return out; }   // y la tarjeta guarda el texto entero (tope de 1500 del JSON)
  out.ok = true; out.mensaje = t;
  return out;
}

/* ¿El mensaje dice un rango de fechas de la reserva («tu reserva es del 12 al 15», «your stay from the 12th to the 15th»)
   que no es el de checkin → checkout? 13-dic-2026: la conversación traía «del 12 al 15» (corrido un día por la zona de la
   hoja, inboxDia_) y como el número estaba en la conversación, la revisión de números lo dejó salir dos veces. Solo mira
   las frases que hablan de la reserva o la estadía: el cierre de una amenidad («cerrada del 10 al 20») no cuenta. */
var PROMD_RESERVA_RX_ = /reserva|estad[ií]a|estancia|hospedaje|tus fechas|booking|reservation|\bstay|your dates/i;
var PROMD_RANGO_RX_ = /(\d{1,2})(?:st|nd|rd|th)?(?:\s+(?:de |of )?([a-záéíóúñ]+))?(?:\s+(?:al|a|hasta el|y el|to the|to|until the|until|through the|through|and the)\s+|\s*[-–]\s*)(?:el\s+)?(\d{1,2})(?:st|nd|rd|th)?(?:\s+(?:de |of )?([a-záéíóúñ]+))?/gi;
var PROMD_MESES_ = { ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, jun: 6, jul: 7, ago: 8, aug: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12, dec: 12 };
function promdFechasMal_(t, ci, co) {
  var mes = function (w) { w = String(w || '').toLowerCase(); return w.length >= 3 ? PROMD_MESES_[w.slice(0, 3)] || 0 : 0; };
  var d1 = Number(ci.slice(8)), m1 = Number(ci.slice(5, 7)), d2 = Number(co.slice(8)), m2 = Number(co.slice(5, 7));
  return String(t || '').split(/[!?\n]+|\.\s+/).some(function (fr) {
    if (!PROMD_RESERVA_RX_.test(fr)) return false;
    var r, mal = false; PROMD_RANGO_RX_.lastIndex = 0;
    while (!mal && (r = PROMD_RANGO_RX_.exec(fr))) {
      var antes = fr.charAt(r.index - 1), despues = fr.charAt(r.index + r[0].length);
      if (/[\d:.,]/.test(antes) || /^[\d:]/.test(despues) || /^[:.]\d/.test(fr.slice(r.index + r[0].length))) continue;   // horas (06:00 a 18:00), montos
      var a = Number(r[1]), b = Number(r[3]), ma = mes(r[2]), mb = mes(r[4]);
      if ((r[2] && !ma) || a < 1 || a > 31 || b < 1 || b > 31) continue;   // «4 personas a 6»: no es un rango de fechas
      if (!ma && mb && a <= b) ma = mb;
      mal = a !== d1 || b !== d2 || (ma && ma !== m1) || (mb && mb !== m2);
    }
    return mal;
  });
}

/* La tarjeta para Juan: nivel 1, con lo que preguntó, lo que prometimos, su dueño y la respuesta para su sí. */
function promdSubir_(conv, venc, prop, d, hilo, ahora) {
  var adm = chatPrincipal_(); if (!adm) return false;
  var f0 = venc[venc.length - 1], huesped = promdNombre_(conv, f0), propiedad = f0.propiedad || '';
  var preg = (hilo || []).filter(function (m) { return m.tipo === 'guest' && String(m.texto || '').trim(); }).slice(-2).map(function (m) { return String(m.texto).replace(/\s+/g, ' ').trim(); }).join(' / ').slice(0, 400);
  var min = Math.max(1, Math.round((ahora - promTs_(f0.creada)) / 60000)), gMin = promdGestionMin_(), auto = prop.ok && promdPuedeEnviar_();
  var linea = auto ? 'Si nadie le responde antes de las ' + promdHora_(ahora + gMin * 60000) + ', Alma le manda esta respuesta.' : prop.ok ? 'Alma no la manda sola: espera tu sí.' : 'Alma no puede contestarle sola: falta tu respuesta.';
  var detalle = 'El huésped dijo: «' + (preg || '(sin texto)') + '»\nLe prometimos: ' + venc.map(function (f) { return f.que; }).join(' · ') + '\nDueño: ' + (f0.dueno || '—') +
    (prop.ok ? '\n\nRespuesta propuesta (sale con tu sí):\n«' + prop.mensaje + '»' + (prop.cortesia_usd ? '\nIncluye una cortesía de ' + prop.cortesia_usd + ' US$ (nada se mueve hasta que el equipo la aplique).' : '') : '') +
    (prop.falta ? '\n\nFalta un dato: ' + prop.falta + ' Contéstalo en una línea y lo guardo en la ficha de ' + (propiedad || 'la propiedad') + '.' : '');
  var tarjeta = { tipo: 'pregunta', esfera: '', subcategoria: 'Huéspedes', opciones: prop.ok ? [PROMD_SI_, PROMD_YO_] : [PROMD_YO_, 'Ya está'],
    envio: { conv: conv, ids: venc.map(function (f) { return f.id; }), propiedad: propiedad, huesped: huesped, propuesta: prop.ok ? prop.mensaje : '', falta: prop.falta || '', cortesia: prop.cortesia_usd || 0, cortesia_tipo: prop.cortesia_tipo || '' } };
  /* Ya hay una tarjeta abierta de esta conversación (otra pregunta del mismo huésped): se pone al día, no se abre otra. */
  var previa = null;
  venc.forEach(function (f) { var es = promdEsc_(f); if (es && es.pd && !previa) previa = pendFilas_().filter(function (r) { return String(r.id) === String(es.pd) && String(r.estado) === 'abierto'; })[0] || null; });
  if (previa) {
    promdTarjetaCambiar_(previa, tarjeta.envio, detalle);
    venc.forEach(function (f) { if (!promdEsc_(f)) promdEscGuardar_(d.sh, f, { pd: previa.id, ts: ahora, gestion: '' }); });
    var ctxPrevia = null; try { ctxPrevia = previa.contexto ? JSON.parse(String(previa.contexto)) : null; } catch (e) {}   // la notificación abre la decisión ya al día
    try { avisoPoner_(adm, 'promesa_sube', { huesped: huesped, propiedad: propiedad, pregunta: preg, que: venc.map(function (f) { return f.que; }).join(' · '), propuesta: prop.ok }, previa.id + ':' + venc.length, Object.assign({ nivel: 1, conv: conv, origen: 'promesa' }, ctxPrevia ? { contexto: ctxPrevia } : {})); } catch (e) {}
    return true;
  }
  /* con lo que pidió, lo que prometimos, la regla y lo que siempre debe traer (contextoaprende.js). Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md) */
  var contexto = promContextoCompleto_(promdContexto_(huesped, propiedad, preg, venc, min, prop, linea, tarjeta.opciones), { f: { que: venc.map(function (f) { return f.que; }).join(' · '), texto: f0.texto, tipo: f0.tipo, propiedad: propiedad }, conv: conv, propiedad: propiedad, ahora: ahora, hilo: hilo || [] });
  var fila = pendCrear_(adm, { tipo: 'atencion', area: 'proposito', proyecto: 'Spacio AM', titulo: 'Promesa vencida · ' + (propiedad || huesped),
    resumen: 'Le dijimos a ' + huesped + ' que le escribíamos y nadie lo hizo (hace ' + min + ' min). ' + linea, importancia: 1, tarjeta: tarjeta, contexto: contexto,
    acciones: [{ texto: 'Abrir la conversación', url: decEnlace_(conv) }] }, { origen: 'promesa', detalle: detalle, push: false });
  if (!fila) return false;
  try { avisoPoner_(adm, 'promesa_sube', { huesped: huesped, propiedad: propiedad, pregunta: preg, que: venc.map(function (f) { return f.que; }).join(' · '), propuesta: prop.ok }, fila.id, { nivel: 1, conv: conv, origen: 'promesa', contexto: contexto }); } catch (e) { console.error('promdSubir_ aviso: ' + e); }
  venc.forEach(function (f) { if (!promdEsc_(f)) promdEscGuardar_(d.sh, f, { pd: fila.id, ts: ahora, gestion: '' }); });
  return true;
}

/* Qué pasó · el problema · qué necesito · las opciones de la tarjeta · la recomendada con su porqué (decisionContexto_,
   mensajes.js): lo mismo en la tarjeta del Centro de mando y en el mensaje. Decisión 091 (docs/decisiones/091-la-decision-con-su-recomendada.md) */
function promdContexto_(huesped, propiedad, preg, venc, min, prop, linea, opciones) {
  var seg = promdCtxSegun_({ propuesta: prop.ok ? prop.mensaje : '', falta: prop.falta || '' });
  return { pasaba: huesped + (propiedad ? ' (' + propiedad + ')' : '') + ' preguntó: «' + (preg || 'sin texto') + '». Le prometimos: ' + venc.map(function (f) { return f.que; }).join(' · ') + '.',
    problema: 'Nadie del equipo le ha escrito (hace ' + min + ' min) y sigue esperando lo que le prometimos.',
    necesito: seg.necesito, opciones: opciones, recomendada: seg.recomendada, si: seg.si, no: linea };
}
/* Lo que la decisión pide y recomienda según cómo quedó la tarjeta: con texto listo, solo falta un dato, o nada que mandar.
   Una sola pieza para promdContexto_ (al crearla) y promdTarjetaCambiar_ (al cambiarla): antes la tarjeta pasaba a
   «Sí, mándalo» y su contexto seguía recomendando «Yo le escribo» (proyecto «Tocar una notificación lleva a su decisión»). */
function promdCtxSegun_(e) {
  e = e || {};
  if (e.propuesta) return { necesito: 'Que apruebes la respuesta que preparó Alma o que le escribas tú.', si: 'Alma le manda la respuesta propuesta ahora.',
    recomendada: { texto: PROMD_SI_, porque: 'La respuesta ya está lista y cumple lo que le prometimos: así deja de esperar.' } };
  if (e.solo_dato) return { problema: 'Alma ya le contestó lo que sabía, pero falta un dato: ' + (e.falta || 'el que pidió') + '.', necesito: 'Que me digas ese dato en una línea (lo guardo en la ficha) o que le escribas tú.', si: '',
    recomendada: { texto: PROMD_YO_, porque: 'Alma no sabe ese dato: escríbelo aquí o contéstale tú, así no se queda esperando.' } };
  return { necesito: 'Que alguien le escriba, o me digas que ya está resuelto.', si: '',
    recomendada: { texto: PROMD_YO_, porque: 'Alma no tiene una respuesta segura para esto' + (e.falta ? ' (falta un dato: ' + e.falta + ')' : '') + ': hace falta que alguien del equipo le conteste.' } };
}

/* Nadie respondió: Alma contesta sola con las reglas (si puede y está en AUTO). Se intenta una sola vez por conversación. */
function promdGestionar_(conv, venc, prop, d, ahora, pres) {
  var esc = promdEsc_(venc.filter(promdEsc_)[0]) || {}, marcar = function (g) { venc.forEach(function (f) { var e = promdEsc_(f) || { pd: esc.pd, ts: ahora }; e.gestion = g; promdEscGuardar_(d.sh, f, e); }); };
  if (!promdPuedeEnviar_()) { marcar('no: Alma no está en AUTO o la gestión está apagada'); return false; }
  if (!prop.ok) { marcar('no: ' + (prop.motivo || 'sin respuesta segura')); return false; }
  /* Sin el sí del revisor no sale sola: queda la tarjeta, y con el sí de Juan sale igual (él la leyó). Decisión 190 (docs/decisiones/190-respuestas-revisadas-fuera-de-la-cola.md) */
  var rv = promdRevisar_(prop);
  if (!rv.ok) {
    var motivo = rv.sinRevision ? SIN_REVISION_ : borradorFuera_(rv.problema, false);
    marcar('no: la revisión no la aprobó (' + String(motivo).slice(0, 80) + ')');
    try { var xr = pendFilas_().filter(function (r) { return String(r.id) === String(esc.pd) && String(r.estado) === 'abierto'; })[0];
      if (xr) promdTarjetaCambiar_(xr, {}, String(xr.detalle || '') + '\n\nAlma no la mandó sola: la revisión no la aprobó (' + motivo + '). Sale solo si tú dices «' + PROMD_SI_ + '».'); } catch (e) {}
    return false;
  }
  var uso = null;
  if (prop.cortesia_usd > 0) {
    uso = typeof presUsar_ === 'function' ? presUsar_(conv, prop.cortesia_usd, prop.cortesia_tipo, 'gestión de una promesa vencida', { propiedad: venc[0].propiedad, ahora: ahora }) : { ok: false };
    if (!uso.ok) { marcar('no: la cortesía no cabe en el presupuesto'); return false; }
  }
  var env = null; try { env = hubResponder_(conv, prop.mensaje, PROMD_QUIEN_); } catch (e) { env = { ok: false, error: String(e && e.message || e) }; }
  if (!env || !env.ok) { if (uso && uso.id && typeof presAnular_ === 'function') presAnular_(uso.id, 'el mensaje no salió'); marcar('no: no salió (' + String(env && env.error || '').slice(0, 80) + ')'); return false; }
  marcar('enviada');
  /* hubResponder_ las cumplió «por el equipo»: queda dicho que fue Alma y con qué respuesta. */
  try { var d2 = promFilas_(); venc.forEach(function (f) { var g = d2.filas.filter(function (x) { return x.id === f.id; })[0]; if (g) promCerrar_(d2.sh, g, 'cumplida', 'Alma respondió con las reglas de la casa (nadie del equipo respondió)', promSinNumeros_(prop.mensaje), PROMD_QUIEN_); }); } catch (e) {}
  /* La tarjeta: si faltaba un dato, sigue abierta solo para pedirlo; si no, se cierra con su motivo. */
  try {
    var x = pendFilas_().filter(function (r) { return String(r.id) === String(esc.pd); })[0];
    if (x && String(x.estado) === 'abierto') {
      if (prop.falta) promdTarjetaCambiar_(x, { propuesta: '', falta: prop.falta, solo_dato: true, dato_ts: Date.now() }, 'Alma ya le contestó lo que sabía:\n«' + prop.mensaje + '»\n\nFalta un dato: ' + prop.falta + ' Contéstalo en una línea y lo guardo en la ficha.');
      else pendCerrarCon_(x, 'resuelto', 'Alma le respondió con las reglas de la casa');
    }
  } catch (e) { console.error('promdGestionar_ tarjeta: ' + e); }
  try { var adm = chatPrincipal_(); if (adm) vozAvisoPoner_(adm, 'Nadie le había respondido a ' + (venc[0].huesped || 'un huésped') + (venc[0].propiedad ? ' de ' + venc[0].propiedad : '') + ' y le contesté yo con las reglas de la casa.', '', { nivel: 3, conv: conv, origen: 'promesa' }); } catch (e) {}
  return true;
}

/* Una tarjeta de promesa sigue abierta solo si una promesa viva la sostiene: por sus ids o porque la promesa apunta a ella.
   Antes se quedaban para siempre las que solo piden un dato y las que no se podían leer: Juan vio 31 promesas vencidas de
   casos ya terminados (22-dic-2026). La que solo pide un dato se queda PROMD_DATO_H_ horas y se cierra. */
var PROMD_DATO_H_ = 48;
function promdCerrarTarjetas_(filasProm, ahora) {
  var vivas = {}, apuntadas = {}; ahora = ahora || Date.now();
  (filasProm || []).forEach(function (f) { if (!promViva_(f)) return; vivas[f.id] = 1; var es = promdEsc_(f); if (es && es.pd) apuntadas[es.pd] = 1; });
  var n = 0;
  pendFilas_().forEach(function (x) {
    if (String(x.estado) !== 'abierto' || String(x.origen) !== 'promesa') return;
    var e = promdEnvioDe_(x);
    if (e && !(e.ids || []).length) return;                                  // no nació de una promesa de la hoja
    if (apuntadas[x.id] || (e && e.ids.some(function (id) { return vivas[id]; }))) return;
    if (e && e.solo_dato && ahora - Number(e.dato_ts || x.ts) < PROMD_DATO_H_ * 3600000) return;
    pendCerrarCon_(x, 'resuelto', 'la promesa ya se cumplió o ya no aplica'); n++;
  });
  return n;
}
function promdEnvioDe_(x) { try { var tj = typeof x.tarjeta === 'string' ? JSON.parse(x.tarjeta || 'null') : x.tarjeta; return tj && tj.envio ? tj.envio : null; } catch (e) { return null; } }
function promdTarjetaCambiar_(x, cambios, detalle) {
  var tj = {}; try { tj = JSON.parse(String(x.tarjeta || '{}')) || {}; } catch (e) {}
  tj.envio = Object.assign({}, tj.envio || {}, cambios);
  tj.opciones = tj.envio.propuesta ? [PROMD_SI_, PROMD_YO_] : [PROMD_YO_, 'Ya está'];
  var sh = hojaPend_();
  x.tarjeta = JSON.stringify(tj);   // entera: cortada no se puede leer y la tarjeta se quedaba abierta (22-dic-2026)
  sh.getRange(x.fila, PEND_CAB_.indexOf('tarjeta') + 1).setValue(x.tarjeta);
  /* El contexto de la decisión (lo que muestran la tarjeta y la ventanita al tocar la notificación) cambia con ella: mismas
     opciones y una recomendada que está entre ellas. Si no queda completo (decisionContexto_), se queda el de antes.
     Decisión 091 (docs/decisiones/091-la-decision-con-su-recomendada.md) */
  if (x.contexto) {
    var c0 = {}; try { c0 = JSON.parse(String(x.contexto)) || {}; } catch (e) {}
    var seg = promdCtxSegun_(tj.envio), c1 = Object.assign({}, c0, seg, { opciones: tj.opciones.slice() });
    if (tj.envio.propuesta) c1.no = 'Alma no la manda sola: espera tu sí.';
    if (!tj.envio.solo_dato && /^Alma ya le contestó/.test(String(c0.problema || ''))) c1.problema = 'Ya está el dato que faltaba: falta mandarle la respuesta.';
    var n = c0.pasaba ? decisionContexto_(c1) : null;
    if (n) { x.contexto = JSON.stringify(n); sh.getRange(x.fila, PEND_CAB_.indexOf('contexto') + 1).setValue(celdaSegura_(x.contexto)); }
    else console.error('promdTarjetaCambiar_: el contexto no quedó completo; sigue el de antes · ' + x.id);
  }
  if (detalle) { x.detalle = String(detalle).slice(0, 4000); sh.getRange(x.fila, PEND_CAB_.indexOf('detalle') + 1).setValue(celdaSegura_(x.detalle)); }
  try { pcSucio_(); } catch (e) {}
}

/* ── 4. La respuesta de Juan en la tarjeta (pendResponder_). También la usan los avisos de amenidades (amenidades.js).
   Devuelve null si la tarjeta no es de este tipo (sigue el camino de siempre). ── */
function promTarjetaRespondida_(ses, adm, x, texto) {
  var e = promdEnvioDe_(x); if (!e || !e.conv) return null;
  /* La decisión de UNA promesa vieja (promesauna.js): A · B · C; lo demás sigue aquí como siempre. Decisión 094 (docs/decisiones/094-una-promesa-por-mensaje.md) */
  if (e.una && typeof promUnaRespondida_ === 'function') { var ru = promUnaRespondida_(ses, adm, x, texto); if (ru) return ru; }
  var otra = function () { if (!e.una || typeof promUnaSiguiente_ !== 'function') return ''; try { var s = promUnaSiguiente_({}); return s.ok ? ' Te llega la siguiente promesa.' : ''; } catch (er) { return ''; } };
  var t = String(texto || '').trim(), norm = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  var quien = String(adm && adm.nombre || 'Juan').split(/\s+/)[0] + ' (sí en el Centro de mando)';
  /* Un sí o un no son cortos: «Sí se ve el volcán desde la sala» o «No hay cuna» son el dato que faltaba, no el botón. */
  var corto = norm.replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^((si|sip|dale|ok|okay|claro|adelante|de acuerdo|correcto|perfecto)( (si|mandalo|mandaselo|envialo|dale|claro|por favor|adelante))?|mandalo|mandaselo|envialo|envia)$/.test(corto)) {
    if (!e.propuesta) return { ok: true, a: 'alma', respuesta: 'Todavía no hay una respuesta para mandar: dime el dato que falta (' + (e.falta || 'lo que quieras decirle') + ') o escríbele tú.' };
    var uso = null;
    if (Number(e.cortesia) > 0 && typeof presUsar_ === 'function') { uso = presUsar_(e.conv, Number(e.cortesia), e.cortesia_tipo, 'aprobada por Juan en el Centro de mando', { propiedad: e.propiedad, aprobada: true }); }
    var env = hubResponder_(e.conv, e.propuesta, quien);
    if (!env || !env.ok) { if (uso && uso.id && typeof presAnular_ === 'function') presAnular_(uso.id, 'el mensaje no salió'); return { ok: false, error: 'No salió: ' + (env && env.error || 'error') }; }
    try { pendResolver_(ses, x.id); } catch (er) {}
    return { ok: true, a: 'alma', respuesta: 'Listo: le escribí a ' + (e.huesped || 'el huésped') + '.' + otra() };
  }
  if (/^(yo le escribo|ya le escribi)/.test(corto) || /^(no|no gracias|no lo mandes|ya esta|ya)$/.test(corto)) {
    try { pendResolver_(ses, x.id); } catch (er) {}
    try { var d = promFilas_(); d.filas.forEach(function (f) { if ((e.ids || []).indexOf(f.id) < 0) return; var es = promdEsc_(f) || {}; es.gestion = 'no: ' + (/^ya/.test(norm) ? 'Juan dice que ya está' : 'Juan le escribe'); promdEscGuardar_(d.sh, f, es); }); } catch (er) {}
    return { ok: true, a: 'alma', respuesta: (/^ya/.test(norm) ? 'Listo, lo doy por hecho.' : 'Listo. No le escribo: queda contigo.') + otra() };
  }
  /* Cualquier otra cosa: el dato que faltaba o cómo quiere que le responda. */
  var r = promdConDato_(e, t);
  if (!r.ok) return { ok: true, a: 'alma', respuesta: 'No logré armar una respuesta segura con eso (' + r.motivo + '). Escríbele tú desde la conversación: ' + decEnlace_(e.conv) };
  var guardado = '';
  if (r.dato_general && e.falta && e.propiedad && typeof hubSetConocimiento_ === 'function') {
    try { var g = hubSetConocimiento_(null, 'Dato confirmado por ' + String(adm && adm.nombre || 'Juan').split(/\s+/)[0] + ' · ' + String(e.falta).slice(0, 90), r.dato || t, e.propiedad, true, { por: adm && adm.nombre, origen: 'promesa', resumen: e.falta }); if (g && g.ok) guardado = 'Guardé el dato en la ficha de ' + e.propiedad + '. '; } catch (er) { console.error('promTarjetaRespondida_ ficha: ' + er); }
  }
  promdTarjetaCambiar_(x, { propuesta: r.mensaje, falta: '', solo_dato: false }, 'Respuesta propuesta (sale con tu sí):\n«' + r.mensaje + '»');
  if (e.una && typeof promUnaConPropuesta_ === 'function') { try { promUnaConPropuesta_(x, e.huesped); } catch (er) {} }
  return { ok: true, a: 'alma', respuesta: guardado + 'Así le quedaría: «' + r.mensaje + '». ¿Se lo mando?' };
}
/* La respuesta con lo que dijo Juan. → { ok, mensaje, dato_general, dato, motivo } */
function promdConDato_(e, dicho) {
  var sys = almaIdentidad_() + ' Juan (el dueño) respondió lo que faltaba para contestarle a un huésped. Escribe el mensaje para el huésped con lo que dijo Juan, ' +
    'en el idioma del huésped, con la voz de Spacio AM (cálida, «tú», sin markdown ni firma), corto. Sin volver a prometer nada. Si Juan dio un dato general de la propiedad que sirve para otros huéspedes ' +
    '(una vista, una regla, un horario), dato_general = true y dato = ese dato en una frase neutra (sin nombres de huéspedes). Si es solo para este caso, dato_general = false.\n' +
    'Devuelve SOLO JSON: {"mensaje":"…","resuelve":"todo","dato_general":true|false,"dato":"…"}';
  var usr = 'PROPIEDAD: ' + (e.propiedad || '-') + '\nLO QUE FALTABA: ' + (e.falta || '-') + '\nLO QUE IBA A DECIRLE ALMA: ' + (e.propuesta || '-') + '\nLO QUE DIJO JUAN: ' + dicho;
  var raw = ''; try { raw = String(claude_(CFG.MODELO_REDACTOR, 600, sys, usr, 0.2) || ''); } catch (er) { return { ok: false, motivo: 'el modelo no respondió' }; }
  var v = promdValidar_(raw, dicho + '\n' + (e.propuesta || ''), 0); if (!v.ok) return v;
  var j = {}; try { j = JSON.parse(String(raw).match(/\{[\s\S]*\}/)[0]); } catch (er) {}
  return { ok: true, mensaje: v.mensaje, dato_general: j.dato_general === true, dato: String(j.dato || '').slice(0, 300) };
}

/* ¿La conversación ya tiene una promesa vencida que subió a Juan? Entonces Alma no repite «te escribimos» (promesaAsegurar_). */
function promdYaSubida_(convId) {
  try { return promFilas_().filas.some(function (f) { return f.conv_id === String(convId) && promViva_(f) && !!promdEsc_(f); }); } catch (e) { return false; }
}

/* ── Robot: { action: 'promesas_ver', conv?, todas? } → conteo por estado y tipo; con conv, sus filas (sin textos del huésped). ── */
function promesasVer_(b) {
  b = b || {}; var d = promFilas_(), ahora = Date.now(), vivas = d.filas.filter(promViva_);
  var cuenta = function (l) { var n = {}; l.forEach(function (f) { var k = f.estado + ' · ' + promEtiqueta_(f) + (f.dueno ? ' · con dueño' : ' · sin dueño'); n[k] = (n[k] || 0) + 1; }); return n; };
  var out = { ok: true, vivas: vivas.length, vencidas_sin_respuesta: vivas.filter(function (f) { return f.estado === 'vencida' || promTs_(f.vence) < ahora; }).length, por_estado_y_tipo: cuenta(vivas) };
  if (b.conv) out.filas = d.filas.filter(function (f) { return f.conv_id === String(b.conv); }).map(function (f) { return { id: f.id, creada: f.creada, vence: f.vence, estado: f.estado, tipo: promEtiqueta_(f), que: String(f.que).slice(0, 160), dueno: f.dueno, escalada: promdEsc_(f), cerrada_por: f.cerrada_por, motivo: f.motivo }; });
  if (b.todas) out.vencidas = vivas.filter(function (f) { return f.estado === 'vencida' || promTs_(f.vence) < ahora; }).map(function (f) { return { id: f.id, creada: f.creada, conv: f.conv_id, propiedad: f.propiedad, tipo: promEtiqueta_(f), que: String(f.que).slice(0, 160), dueno: f.dueno }; });
  return out;
}
