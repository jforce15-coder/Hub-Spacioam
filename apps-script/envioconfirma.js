/* ═══ UN ENVÍO A TERCEROS SALE SOLO CON EL SÍ DE ESTE TURNO (25-nov-2026) ═══════════════════════════════════════════════
   Lo que pasó (25-nov, 12:41:11 UTC, canal app): Juan tocó el tema «Mensaje a … pendiente de envío» y la app mandó
   «¿Qué pasó con «…»? Cuéntame qué se hizo y en qué estado quedó.». El agente llamó enviar_a_huesped con confirmado = true:
   el borrador era de otro turno y la única regla era «el sí llega en un mensaje NUEVO», así que salió a la huésped a las
   12:41:37 y Alma dijo «Listo, le llegó». Juan nunca dijo sí (y el texto ni siquiera era el que quería).
   Ahora la herramienta no le cree al modelo. El turno de Juan (sus palabras, sin la nota de la app ni las notas del Hub)
   tiene que ser una de estas:
     · un sí explícito y corto: «sí», «mándalo», «envíalo», «adelante», «Enviar», «sí, hazlo»… (envioEsSi_);
     · la orden de enviar (envío directo, enviodirecto.js, #633: «respóndele…», «mándale…», «escríbele a…», «dile a…») o
       un pedido igual de claro («necesito que le escribas a…», «mandarle a…»: envioEsOrden_);
     · un envío ya confirmado en la llamada (VOZ_ENVIO_PREFIJO_, voz.js) o aprobado en Pendientes (CONSULTA_APROBADA_).
   Una pregunta nunca confirma: si trae «¿» o «?», o pide estado («qué pasó», «cuéntame», «en qué quedó», «cómo va»,
   «le escribiste», «ya salió»), aunque nombre el borrador o diga «envío». Si no confirma, lo que iba a salir queda como
   borrador (con su reserva o su destinatario) y Alma pregunta «¿Lo envío?»; con el sí siguiente, sale ese mismo.
   Dónde manda (envioGuardiaAplica_): los turnos con las palabras de Juan, el chat del Hub y de la app, el Modo calle,
   WhatsApp, lo que la calle o la app dejaron en segundo plano y la llamada de ElevenLabs (abajo: enviar_confirmado y la
   secretaria en vivo leen lo último que Juan dijo en la transcripción). Lo que se pidió desde otra sesión (para-alma)
   sigue su camino.
   Herramientas: enviar_a_huesped, escribir_a_equipo y responder_correo con la regla completa; encargar_conversacion y
   enviar_correo (que no tienen borrador) se niegan ante una pregunta. Check con dobles: .github/envio-confirma.js. */

var ENVIO_TURNO_ = '';   // lo que Juan escribió o dijo en este turno, sin notas (opProcesar_ lo pone; vacío: AGENTE_TEXTO_ sin la nota de la app)
var ENVIO_SI_PALABRAS_ = 12;   // un sí es corto: «Sí, mándalo así como está» cabe; un párrafo no es un sí
var ENVIO_SI_RE_ = /^(?:s[ií]+|sip|ok|okay|va|vale|claro|perfecto|adelante|dale|de acuerdo|correcto|confirmo|confirmado|procede|hazlo|enviar|env[ií]alo|env[ií]ala|env[ií]aselo|env[ií]asela|m[aá]ndalo|m[aá]ndala|m[aá]ndaselo|m[aá]ndasela|m[aá]ndale|env[ií]ale|as[ií] est[aá] bien|as[ií] (?:m[aá]ndalo|env[ií]alo)|tal cual|est[aá] bien)(?![a-záéíóúñ])/i;
var ENVIO_SI_NO_RE_ = /(?:^|[^a-záéíóúñ])(?:no|todav[ií]a no|a[uú]n no|espera|esp[eé]rate|despu[eé]s|luego|mejor no|cambia|corrige|qu[ií]tale|agr[eé]gale|pero)(?![a-záéíóúñ])/i;
var ENVIO_PREGUNTA_RE_ = /[¿?]|(?:^|[^a-záéíóúñ])(?:qu[eé] pas[oó]|cu[eé]nta(?:me|nos)?|en qu[eé] (?:estado|qued[oó]|va|vamos|est[aá])|c[oó]mo (?:va|vas|vamos|qued[oó])|le (?:escribiste|mandaste|enviaste|respondiste|contestaste|dijiste|avisaste)|ya (?:le )?(?:escribiste|mandaste|enviaste|sali[oó]|se (?:envi[oó]|mand[oó]))|(?:se|lo|la) (?:envi[oó]|mand[oó]|enviaste|mandaste)|alguna noticia|qu[eé] se hizo|qu[eé] hiciste|estado de)(?![a-záéíóúñ])/i;
/* Un pedido de enviar tan claro como la orden, en subjuntivo o infinitivo («necesito que le escribas al huésped que…»). */
var ENVIO_PIDE_RE_ = /(?:^|[^a-záéíóúñ])(?:(?:que )?(?:le|les) (?:escribas|mandes|env[ií]es|digas|contestes|respondas|avises|pidas|preguntes|recuerdes|confirmes|agradezcas)|(?:escribirle|escribirles|mandarle|mandarles|enviarle|enviarles|decirle|decirles|avisarle|avisarles|contestarle|responderle|pedirle|preguntarle|recordarle|agradecerle))(?![a-záéíóúñ])/i;

/* Las palabras de Juan en este turno: ENVIO_TURNO_ o, si no, AGENTE_TEXTO_; sin la nota de la app ni el aviso de la llamada.
   En una llamada (canal llamada) AGENTE_TEXTO_ es lo que pidió la voz, no lo que dijo Juan: ahí se lee la transcripción. */
function envioTurnoTexto_() {
  if (!ENVIO_TURNO_ && String(typeof AGENTE_CANAL_ === 'undefined' ? '' : AGENTE_CANAL_ || '') === 'llamada') return envioLlamadaTexto_();
  var t = String(ENVIO_TURNO_ || (typeof AGENTE_TEXTO_ === 'undefined' ? '' : AGENTE_TEXTO_) || '');
  return t.replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim();
}
function envioEsPregunta_(t) { return ENVIO_PREGUNTA_RE_.test(String(t || '')); }
/* ¿Es un sí explícito y corto? «Sí, mándalo», «Enviar», «Adelante». Con un «no», «espera» o «pero…», no. */
function envioEsSi_(t) {
  var s = String(t || '').replace(/^[\s¡!.,;:«»"'()\-–—]+/, '').trim(); if (!s || envioEsPregunta_(s)) return false;
  if (s.split(/\s+/).length > ENVIO_SI_PALABRAS_) return false;
  var cola = s.replace(ENVIO_SI_RE_, '');
  return ENVIO_SI_RE_.test(s) && !ENVIO_SI_NO_RE_.test(cola);
}
/* ¿Es la orden (o un pedido igual de claro) de enviar? Sin pregunta y sin «muéstramelo antes». */
function envioEsOrden_(t) {
  var s = String(t || '').trim(); if (!s || envioEsPregunta_(s)) return false;
  var orden = typeof envioDirectoOrden_ === 'function' && envioDirectoOrden_(s);
  var ver = typeof ENVIO_DIRECTO_VER_RE_ !== 'undefined' && ENVIO_DIRECTO_VER_RE_.test(s);
  return orden || (ENVIO_PIDE_RE_.test(s) && !ver);
}
/* ¿El turno confirma un envío? → { ok, por } (por: sí, orden, llamada, pendientes, o por qué no). Pura sobre el texto. */
function envioTurnoConfirma_(t) {
  var s = String(t || '').trim();
  var pref = typeof VOZ_ENVIO_PREFIJO_ === 'undefined' ? 'Envíaselo (Juan ya lo confirmó en la llamada): ' : VOZ_ENVIO_PREFIJO_;
  if (s.indexOf(pref) === 0) return { ok: true, por: 'confirmado en la llamada' };
  if (!s) return { ok: false, por: 'sin un mensaje de Juan en este turno' };
  /* Frase por frase: «¿Qué pasó con el mensaje? Mándalo ya» trae una orden; «¿Qué pasó…? Cuéntame…» no. */
  var frases = s.split(/\n+|(?:[?!.…]+)(?=\s|$)/).map(function (f) { return f.trim(); }).filter(Boolean);
  if (frases.some(function (f) { return /^(?:no|pero|espera|esp[eé]rate|todav[ií]a no|a[uú]n no|mejor no|cambia|c[aá]mbiale|corrige|qu[ií]tale|agr[eé]gale)(?![a-záéíóúñ])/i.test(f); })) return { ok: false, por: 'Juan pide esperar o cambiar algo' };
  var pregunta = false;
  for (var i = 0; i < frases.length; i++) {
    var f = frases[i], q = s.indexOf(f) >= 0 ? s.slice(s.indexOf(f), s.indexOf(f) + f.length + 1) : f;   // con su signo de cierre
    if (envioEsPregunta_(q) || envioEsPregunta_(f)) { pregunta = true; continue; }
    if (envioEsSi_(f)) return { ok: true, por: 'sí' };
    if (envioEsOrden_(f)) return { ok: true, por: 'orden de enviar' };
  }
  return { ok: false, por: pregunta ? 'el mensaje de Juan es una pregunta, no un sí' : 'el mensaje de Juan no es un sí ni una orden de enviar' };
}
/* ¿Manda la guardia en este turno? Las palabras de Juan: chat (hub, app), Modo calle, WhatsApp, la llamada y lo que la app dejó por detrás. */
function envioGuardiaAplica_() {
  var canal = String(typeof AGENTE_CANAL_ === 'undefined' ? '' : AGENTE_CANAL_ || '');
  if (canal === 'app' || canal === 'hub' || canal === 'calle' || canal === 'whatsapp' || canal === 'llamada') return true;
  return canal === 'segundo_plano' && typeof AGENTE_APP_ !== 'undefined' && !!AGENTE_APP_;
}
/* El freno de las herramientas que envían: '' = puede salir; si no, el porqué (para la nota a Alma). adm: quien habla. */
function envioFreno_(adm) {
  if (typeof CONSULTA_APROBADA_ !== 'undefined' && CONSULTA_APROBADA_) return '';   // aprobada en Pendientes: es su sí (agentes.js)
  if (!envioGuardiaAplica_()) return '';
  var c = envioTurnoConfirma_(envioTurnoTexto_());
  return c.ok ? '' : c.por;
}
/* Solo la pregunta (para lo que no tiene borrador: encargar_conversacion, enviar_correo). */
function envioFrenoPregunta_() {
  if (!envioGuardiaAplica_()) return '';
  return envioEsPregunta_(envioTurnoTexto_()) ? 'el mensaje de Juan es una pregunta, no un pedido de enviar' : '';
}
function envioFrenoNota_(por) {
  return 'Todavía NO salió (' + por + '): un envío sale solo con su sí a ESTE borrador o con su orden de enviar. Muéstrale a quién va y el texto, y pregúntale «¿Lo envío?». Nunca digas que salió.';
}

/* ═══ LA LLAMADA DE ELEVENLABS (25-nov-2026) ══════════════════════════════════════════════════════════════════════════
   En la llamada la voz decide qué pedir: enviar_confirmado (voz.js) y la secretaria reciben lo que el modelo de voz
   escribió, no lo que dijo Juan. Ahora el Hub lee la transcripción de esa misma llamada (GET de la conversación en
   ElevenLabs con ELEVENLABS_KEY: solo lectura, no gasta créditos; la misma que usa literal.js) y toma lo último que dijo
   Juan antes de la herramienta (envioLlamadaTurno_): sus frases seguidas justo antes de la llamada a la herramienta
   (la que trae este mismo pedido) o, si todavía no aparece, al final. A eso le aplica el mismo juez (envioTurnoConfirma_).
   · Si después de lo que dijo Juan la voz le preguntó algo («¿Lo envío?») y Juan no contestó, no hay sí.
   · Si no se puede leer la transcripción (sin llave, sin conversación, error), no hay sí: falla cerrado.
   · enviar_confirmado: sin sí no encola nada; deja el texto en su chat como borrador y le dice a la voz «no se envió:
     falta el sí de Juan; pregúntale». Con su sí, la siguiente llamada a la herramienta lo manda.
   · Secretaria en vivo (canal llamada): la lectura se hace solo si una herramienta que envía la pide (una vez por
     ejecución); sin sí, lo que iba a salir queda como borrador, igual que en el chat.
   Check: .github/envio-confirma.js (casos de la llamada). */
var ENVIO_LLAMADA_REINTENTO_MS_ = 1500;   // si la herramienta todavía no aparece en la transcripción, se lee otra vez
var ENVIO_LLAMADA_ = null;                // { clave, texto }: lo leído en esta ejecución (secretaria en vivo)

function envioLlamadaNorm_(t) {
  var s = String(t || '').toLowerCase(); try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
  return s.replace(/[^a-z0-9ñ]+/g, ' ').trim();
}
function envioLlamadaPedidoDe_(c) {
  var p = c && (c.params_as_json !== undefined ? c.params_as_json : c.params);
  if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return p; } }
  return p && p.pedido !== undefined ? String(p.pedido) : '';
}
/* Pura. transcript de ElevenLabs ([{ role, message, tool_calls }]) → { texto, anclado, por }: lo último que dijo Juan antes de
   la herramienta herr con este pedido. texto vacío = no hay palabras de Juan que puedan confirmar (por dice por qué). */
function envioLlamadaTurno_(tr, herr, pedido) {
  tr = tr || [];
  var esJuan = function (m) { return m && m.role === 'user' && String(m.message || '').trim(); };
  var pn = envioLlamadaNorm_(pedido), fin = -1;
  for (var i = tr.length - 1; i >= 0 && fin < 0; i--) {
    var m = tr[i]; if (!m || m.role !== 'agent') continue;
    if ((m.tool_calls || []).some(function (c) { return c && String(c.tool_name || '') === herr && (!pn || envioLlamadaNorm_(envioLlamadaPedidoDe_(c)) === pn); })) fin = i;
  }
  var anclado = fin >= 0; if (!anclado) fin = tr.length;
  var j = fin - 1, pregunta = false;
  for (; j >= 0 && !esJuan(tr[j]); j--) if (tr[j] && tr[j].role === 'agent' && /[¿?]/.test(String(tr[j].message || ''))) pregunta = true;
  if (j < 0) return { texto: '', anclado: anclado, por: 'no encontré lo que dijo Juan en la llamada' };
  if (pregunta) return { texto: '', anclado: anclado, por: 'Alma le preguntó algo después y Juan todavía no contestó' };
  var partes = [];
  for (; j >= 0; j--) { if (esJuan(tr[j])) partes.unshift(String(tr[j].message).trim()); else if (String((tr[j] && tr[j].message) || '').trim()) break; }
  return { texto: partes.join('\n'), anclado: anclado, por: '' };
}
/* La transcripción de una conversación de ElevenLabs, o null si no se puede leer. */
function envioLlamadaLeer_(conv) {
  conv = String(conv || '').trim(); if (!/^conv_/.test(conv) || /^conv_local_/.test(conv)) return null;
  try {
    var key = PropertiesService.getScriptProperties().getProperty('ELEVENLABS_KEY'); if (!key) return null;
    var r = uf_('https://api.elevenlabs.io/v1/convai/conversations/' + encodeURIComponent(conv), { headers: { 'xi-api-key': key }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return null;
    var d = JSON.parse(r.getContentText() || '{}');
    return Array.isArray(d.transcript) ? d.transcript : null;
  } catch (e) { console.error('envioLlamadaLeer_: ' + e); return null; }
}
/* ¿Juan dijo sí (o dio la orden) en la llamada para este pedido? → { ok, por, texto, anclado }. reintentar: una segunda
   lectura si la herramienta todavía no aparece en la transcripción (enviar_confirmado es async: la llamada no espera). */
function envioLlamadaJuzgar_(conv, herr, pedido, reintentar) {
  var tr = envioLlamadaLeer_(conv);
  if (!tr) return { ok: false, por: 'no pude leer lo que dijo Juan en la llamada', texto: '', anclado: false };
  var t = envioLlamadaTurno_(tr, herr, pedido);
  if (!t.anclado && reintentar) {
    try { Utilities.sleep(ENVIO_LLAMADA_REINTENTO_MS_); } catch (e) {}
    var tr2 = envioLlamadaLeer_(conv); if (tr2) t = envioLlamadaTurno_(tr2, herr, pedido);
  }
  if (!t.texto) return { ok: false, por: t.por, texto: '', anclado: t.anclado };
  var c = envioTurnoConfirma_(t.texto);
  return { ok: c.ok, por: c.por, texto: t.texto, anclado: t.anclado };
}
/* Secretaria en vivo (canal llamada): lo que dijo Juan antes de esta secretaria. Claudio local ya trae su dictado. */
function envioLlamadaTexto_() {
  var L = typeof LITERAL_LLAMADA_ === 'undefined' ? null : LITERAL_LLAMADA_; if (!L) return '';
  if (L.dictado) return String(L.texto || '').trim();
  var pedido = (typeof AGENTE_PEDIDO_ !== 'undefined' && AGENTE_PEDIDO_) || (typeof AGENTE_TEXTO_ === 'undefined' ? '' : AGENTE_TEXTO_) || '';
  var clave = L.conv + '|' + L.hasta;
  if (!ENVIO_LLAMADA_ || ENVIO_LLAMADA_.clave !== clave) {
    var tr = envioLlamadaLeer_(L.conv);
    ENVIO_LLAMADA_ = { clave: clave, texto: tr ? envioLlamadaTurno_(tr, 'secretaria', pedido).texto : '' };
  }
  return ENVIO_LLAMADA_.texto;
}
/* Robot: { conv, pedido, herr? } → lo que diría la guardia en esa llamada, sin encolar ni enviar nada. Sin el texto de Juan
   (solo cuántas letras tiene), para que la respuesta no lleve datos de nadie. */
function envioLlamadaPrueba_(b) {
  var j = envioLlamadaJuzgar_(String((b && b.conv) || ''), String((b && b.herr) || 'enviar_confirmado'), String((b && b.pedido) || ''), false);
  return { ok: true, confirma: j.ok, por: j.por, anclado: !!j.anclado, letras_de_juan: String(j.texto || '').length, envio: 'ninguno (solo prueba)' };
}
