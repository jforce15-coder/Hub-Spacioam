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
   WhatsApp y lo que la calle o la app dejaron en segundo plano. La llamada de ElevenLabs tiene su propia herramienta
   (enviar_confirmado, voz.js) y lo que se pidió desde otra sesión (para-alma) sigue su camino.
   Herramientas: enviar_a_huesped, escribir_a_equipo y responder_correo con la regla completa; encargar_conversacion y
   enviar_correo (que no tienen borrador) se niegan ante una pregunta. Check con dobles: .github/envio-confirma.js. */

var ENVIO_TURNO_ = '';   // lo que Juan escribió o dijo en este turno, sin notas (opProcesar_ lo pone; vacío: AGENTE_TEXTO_ sin la nota de la app)
var ENVIO_SI_PALABRAS_ = 12;   // un sí es corto: «Sí, mándalo así como está» cabe; un párrafo no es un sí
var ENVIO_SI_RE_ = /^(?:s[ií]+|sip|ok|okay|va|vale|claro|perfecto|adelante|dale|de acuerdo|correcto|confirmo|confirmado|procede|hazlo|enviar|env[ií]alo|env[ií]ala|env[ií]aselo|env[ií]asela|m[aá]ndalo|m[aá]ndala|m[aá]ndaselo|m[aá]ndasela|m[aá]ndale|env[ií]ale|as[ií] est[aá] bien|as[ií] (?:m[aá]ndalo|env[ií]alo)|tal cual|est[aá] bien)(?![a-záéíóúñ])/i;
var ENVIO_SI_NO_RE_ = /(?:^|[^a-záéíóúñ])(?:no|todav[ií]a no|a[uú]n no|espera|esp[eé]rate|despu[eé]s|luego|mejor no|cambia|corrige|qu[ií]tale|agr[eé]gale|pero)(?![a-záéíóúñ])/i;
var ENVIO_PREGUNTA_RE_ = /[¿?]|(?:^|[^a-záéíóúñ])(?:qu[eé] pas[oó]|cu[eé]nta(?:me|nos)?|en qu[eé] (?:estado|qued[oó]|va|vamos|est[aá])|c[oó]mo (?:va|vas|vamos|qued[oó])|le (?:escribiste|mandaste|enviaste|respondiste|contestaste|dijiste|avisaste)|ya (?:le )?(?:escribiste|mandaste|enviaste|sali[oó]|se (?:envi[oó]|mand[oó]))|(?:se|lo|la) (?:envi[oó]|mand[oó]|enviaste|mandaste)|alguna noticia|qu[eé] se hizo|qu[eé] hiciste|estado de)(?![a-záéíóúñ])/i;
/* Un pedido de enviar tan claro como la orden, en subjuntivo o infinitivo («necesito que le escribas al huésped que…»). */
var ENVIO_PIDE_RE_ = /(?:^|[^a-záéíóúñ])(?:(?:que )?(?:le|les) (?:escribas|mandes|env[ií]es|digas|contestes|respondas|avises|pidas|preguntes|recuerdes|confirmes|agradezcas)|(?:escribirle|escribirles|mandarle|mandarles|enviarle|enviarles|decirle|decirles|avisarle|avisarles|contestarle|responderle|pedirle|preguntarle|recordarle|agradecerle))(?![a-záéíóúñ])/i;

/* Las palabras de Juan en este turno: ENVIO_TURNO_ o, si no, AGENTE_TEXTO_; sin la nota de la app ni el aviso de la llamada. */
function envioTurnoTexto_() {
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
/* ¿Manda la guardia en este turno? Las palabras de Juan: chat (hub, app), Modo calle, WhatsApp y lo que la app dejó por detrás. */
function envioGuardiaAplica_() {
  var canal = String(typeof AGENTE_CANAL_ === 'undefined' ? '' : AGENTE_CANAL_ || '');
  if (canal === 'app' || canal === 'hub' || canal === 'calle' || canal === 'whatsapp') return true;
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
