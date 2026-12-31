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
var ENVIO_SI_RE_ = /^(?:s[ií]+|sip|ok|okay|okey|va|vale|claro|perfecto|adelante|dale|de acuerdo|correcto|exacto|exactamente|afirmativo|as[ií] es|eso es|[aá]ndale|[oó]rale|por supuesto|confirmo|confirmado|procede|hazlo|enviar|env[ií]alo|env[ií]ala|env[ií]aselo|env[ií]asela|m[aá]ndalo|m[aá]ndala|m[aá]ndaselo|m[aá]ndasela|m[aá]ndale|env[ií]ale|as[ií] est[aá] bien|as[ií] (?:m[aá]ndalo|env[ií]alo)|tal cual|est[aá] bien)(?![a-záéíóúñ])/i;
var ENVIO_SI_NO_RE_ = /(?:^|[^a-záéíóúñ])(?:no|todav[ií]a no|a[uú]n no|espera|esp[eé]rate|despu[eé]s|luego|mejor no|cambia|corrige|qu[ií]tale|agr[eé]gale|pero)(?![a-záéíóúñ])/i;
var ENVIO_PREGUNTA_RE_ = /[¿?]|(?:^|[^a-záéíóúñ])(?:qu[eé] pas[oó]|cu[eé]nta(?:me|nos)?|en qu[eé] (?:estado|qued[oó]|va|vamos|est[aá])|c[oó]mo (?:va|vas|vamos|qued[oó])|le (?:escribiste|mandaste|enviaste|respondiste|contestaste|dijiste|avisaste)|ya (?:le )?(?:escribiste|mandaste|enviaste|sali[oó]|se (?:envi[oó]|mand[oó]))|(?:se|lo|la) (?:envi[oó]|mand[oó]|enviaste|mandaste)|alguna noticia|qu[eé] se hizo|qu[eé] hiciste|estado de)(?![a-záéíóúñ])/i;
/* Un pedido de enviar tan claro como la orden, en subjuntivo o infinitivo («necesito que le escribas al huésped que…»). */
var ENVIO_PIDE_RE_ = /(?:^|[^a-záéíóúñ])(?:(?:que )?(?:le|les) (?:escribas|mandes|env[ií]es|digas|contestes|respondas|avises|pidas|preguntes|recuerdes|confirmes|agradezcas|encargues)|enc[aá]rga(?:le|les)|(?:escribirle|escribirles|mandarle|mandarles|enviarle|enviarles|decirle|decirles|avisarle|avisarles|contestarle|responderle|pedirle|preguntarle|recordarle|agradecerle|encargarle|encargarles|explicarle|explicarles|comentarle|comentarles|informarle|informarles|notificarle|hacerle saber|pedirle disculpas)|(?:que )?(?:le|les) (?:expliques|comentes|informes|notifiques|hagas saber))(?![a-záéíóúñ])/i;
var ENVIO_POR_TEXTO_ = 'Juan pide el texto, no el envío';
var ENVIO_POR_NADA_ = 'el mensaje de Juan no es un sí ni una orden de enviar';   // las reglas no deciden: ahí opina el modelo (entregable.js)   // el entregable es la redacción (entregable.js)

/* Las palabras de Juan en este turno: ENVIO_TURNO_ o, si no, AGENTE_TEXTO_; sin la nota de la app ni el aviso de la llamada.
   En una llamada (canal llamada) AGENTE_TEXTO_ es lo que pidió la voz, no lo que dijo Juan: ahí se lee la transcripción. */
function envioTurnoTexto_() {
  if (ENVIO_FONDO_) return String(ENVIO_TURNO_ || '').replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim();   // segundo plano de la voz: solo lo guardado al encolar
  if (!ENVIO_TURNO_ && String(typeof AGENTE_CANAL_ === 'undefined' ? '' : AGENTE_CANAL_ || '') === 'llamada') return envioLlamadaTexto_();
  var t = String(ENVIO_TURNO_ || (typeof AGENTE_TEXTO_ === 'undefined' ? '' : AGENTE_TEXTO_) || '');
  t = t.replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim();
  return ENVIO_ORDEN_ANTES_ && t ? ENVIO_ORDEN_ANTES_ + '\n' + t : t;   // su orden de hace un momento + lo que contestó a «¿Qué le digo?» (abajo)
}

/* ═══ LA ORDEN SIGUE VIVA PARA «¿QUÉ LE DIGO?» (Juan, 2-dic-2026) ═══════════════════════════════════════════════════════
   «Cuando le hago el primer prompt ya le estoy dando un sí explícito ya que le estoy pidiendo "envía un mensaje": no debería
   de pedirme validación o enseñarme el borrador.» Lo que pasó (2-dic, 14:28-14:36 UTC, Modo calle en conferencia): Juan
   dijo «necesito que le respondas al huésped del 1808 … que el agua caliente» (la orden, sin el texto completo); Alma
   preguntó «¿Qué le digo del agua caliente?»; Juan dio el texto y Alma igual le mostró un borrador y preguntó «¿Lo envío?».
   Ahora, si el mensaje anterior de Alma (de hace ENVIO_ORDEN_ANTES_MIN_ como mucho) le pidió el texto («¿Qué le digo…?»,
   «¿Qué le escribo…?», «¿Qué quieres que le diga?») y lo que Juan dijo justo antes era la orden de enviar, su respuesta
   (sin pregunta, sin «no» ni «espera») completa esa orden: envioTurnoTexto_ lee las dos juntas, así el freno, el envío
   directo (enviodirecto.js) y lo que pasa a segundo plano (envioPalabrasTurno_) ven la orden. opProcesar_ la pone. */
var JUAN_TURNO_ = null;   // lo que Juan escribió en este turno: { texto, canal, nota, alma }. Lo pone solo opProcesar_; sin él no hay sí para una Oferta (oferta.js)
var ENVIO_ORDEN_ANTES_ = '';          // la orden de Juan de hace un momento, si este mensaje contesta «¿Qué le digo?» (opProcesar_)
var ENVIO_ORDEN_ANTES_MIN_ = 10;
var ENVIO_PIDE_TEXTO_RE_ = /¿\s*(?:y\s+)?(?:qu[eé]\s+(?:le|les)\s+(?:digo|escribo|respondo|contesto|mando|env[ií]o|pongo|decimos|escribimos|respondemos|contestamos)|qu[eé]\s+(?:quieres|necesitas|deseas)\s+que\s+(?:le|les)\s+(?:diga|escriba|responda|conteste|mande|env[ií]e|ponga)|qu[eé]\s+(?:texto|mensaje)\s+(?:le|les)\s+(?:mando|env[ií]o|escribo|pongo))\b[^?]*\?/i;
/* Pura. filas: el chat de quien habla (de más viejo a más nuevo, sin el mensaje de ahora); texto: lo que dice ahora.
   → la orden de antes (sus palabras, sin notas) o ''. */
function envioOrdenAntes_(filas, texto, ahora) {
  var t = String(texto || '').replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim();
  if (ENVIO_GUARDADO_) return '';
  if (!t || envioEsNota_(t) || envioEsPregunta_(t) || envioTurnoConfirma_(t).por === 'Juan pide esperar o cambiar algo') return '';
  var l = filas || [];
  if (typeof SEGUIR_TURNO_ !== 'undefined' && SEGUIR_TURNO_) l = l.filter(function (m) { return SEGUIR_TURNO_.tema && m.tema === SEGUIR_TURNO_.tema; });   // desde «Seguir», solo la orden de esa solicitud (Decisión 147)
  var i = l.length - 1; if (i < 1) return '';
  var a = l[i], j = l[i - 1];
  if (!a || a.de !== 'alma' || !j || j.de !== 'yo') return '';
  var ts = new Date(a.ts).getTime(); if (!(ts > 0) || (ahora || Date.now()) - ts > ENVIO_ORDEN_ANTES_MIN_ * 60000) return '';
  if (!ENVIO_PIDE_TEXTO_RE_.test(String(a.texto || '').replace(/\[\[[^\]]*\]\]/g, ''))) return '';
  var o = String(j.texto || '').replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim();
  if (envioArmadaReciente_(o)) return '';   // tocó una opción que escribió el modelo: no es su orden de enviar, tampoco un turno después
  return !envioEsNota_(o) && envioTurnoConfirma_(o).por === 'orden de enviar' ? o : '';
}

/* ═══ LA ORDEN NO SE CONVIERTE EN BORRADOR EN EL TEXTO (Juan, 2-dic-2026) ═══════════════════════════════════════════════
   El 2-dic a las 14:29 UTC Juan dijo «Mira, dile que el calentador está debajo del lavamanos…» (la orden, con el texto) y
   el modelo escribió el borrador en su respuesta y preguntó «¿Lo envío?» sin llamar enviar_a_huesped (voz_traza: solo
   buscar_reservas). Así el borrador no quedaba guardado, el «sí» siguiente no tenía qué mandar y el pedido terminó en
   segundo plano. Ahora, si Juan dio la orden (envioDirecto_) y la respuesta pregunta «¿Lo envío?» sin que este turno haya
   llamado una herramienta que envía, el bucle (opAgenteBucle_) le da UNA vuelta más con ENVIO_ORDEN_NOTA_: que llame la
   herramienta sin borrador (la herramienta decide: sale, o queda el borrador si adivinó a quién). */
var ENVIO_HERRAMIENTAS_ = ['enviar_a_huesped', 'escribir_a_equipo', 'responder_correo', 'enviar_correo', 'encargar_conversacion', 'mensaje_personal', 'enviar_archivo'];
var ENVIO_ORDEN_NOTA_ = '(Hub: Juan ya dio la orden de enviar en su mensaje: eso es su sí. No muestres un borrador ni preguntes «¿Lo envío?». Llama ahora la herramienta que envía (enviar_a_huesped o escribir_a_equipo) con el texto, sin borrador, y di solo el resultado. Si de verdad no sabes a quién va, pregunta solo eso.)';
/* Pura sobre lo que ya pasó en el turno: msgs del bucle (los tool_use de este turno) y la respuesta final. */
function envioOrdenSinEnviar_(adm, final, msgs) {
  if (!ENVIO_LO_ENVIO_RE_.test(String(final || ''))) return false;
  if (!(typeof envioDirecto_ === 'function' && envioDirecto_(adm))) return false;
  return !(msgs || []).some(function (m) {
    return m && m.role === 'assistant' && Array.isArray(m.content) && m.content.some(function (b) { return b && b.type === 'tool_use' && ENVIO_HERRAMIENTAS_.indexOf(String(b.name || '')) >= 0; });
  });
}
function envioEsPregunta_(t) { return ENVIO_PREGUNTA_RE_.test(String(t || '')); }
/* ¿Es un sí explícito y corto? «Sí, mándalo», «Enviar», «Adelante». Con un «no», «espera» o «pero…», no. */
function envioEsSi_(t) {
  var s = String(t || '').replace(/^[\s¡!.,;:«»"'()\-–—]+/, '').trim(); if (!s || envioEsPregunta_(s)) return false;
  if (s.split(/\s+/).length > ENVIO_SI_PALABRAS_) return false;
  var cola = s.replace(ENVIO_SI_RE_, '');
  if (typeof ENVIO_SIN_BORRADOR_RE_ !== 'undefined') cola = cola.replace(ENVIO_SIN_BORRADOR_RE_, ' ');   // «Envíalo, no necesito borrador» es su sí (6-dic-2026)
  return ENVIO_SI_RE_.test(s) && !ENVIO_SI_NO_RE_.test(cola);
}
/* ¿Es la orden (o un pedido igual de claro) de enviar? Sin pregunta y sin «muéstramelo antes». */
function envioEsOrden_(t) {
  var s = String(t || '').trim(); if (!s || envioEsPregunta_(s)) return false;
  var orden = typeof envioDirectoOrden_ === 'function' && envioDirectoOrden_(s);
  var ver = typeof envioPideVer_ === 'function' && envioPideVer_(s);   // «sin borrador» no es pedirlo (enviodirecto.js)
  return orden || (ENVIO_PIDE_RE_.test(s) && !ver);
}
/* ═══ LA ORDEN AL FINAL DEL TURNO (Juan, 6-dic-2026) ═════════════════════════════════════════════════════════════════
   6-dic, en una llamada: Juan dijo de corrido, sin puntos, «…no quiero ni revisar el borrador ya te dije lo que tenemos
   que enviarle mándalo tú» y el envío quedó como borrador («no es un sí ni una orden de enviar»): ENVIO_SI_RE_ solo mira
   el principio de cada frase, y la palabra «borrador» (ENVIO_DIRECTO_VER_RE_) tapaba el «enviarle». Ahora, si la última
   frase del turno TERMINA en la orden («mándalo», «envíaselo»… con «tú», «ya», «ahora», «por favor» detrás), es su orden.
   No cuenta si es pregunta, si justo antes dice «no», «todavía» o «aún», si la frase la condiciona («si te parece…»,
   «cuando llegue…», «en cuanto…»), ni si algo viene después («mándalo tú pero espera»); las reglas de alto (no, pero,
   espera al principio de una frase) siguen igual. Ante la duda queda el borrador. */
var ENVIO_ORDEN_COLA_RE_ = /(^|[^a-záéíóúñ])(?:m[aá]nda|env[ií]a)(?:lo|la|los|las|selo|sela|selos|selas)((?:[\s,]+(?:t[uú]|ya|ahora|ahorita|ya mismo|de una vez|por favor|porfa|as[ií]|tal cual))*)[\s.!…]*$/i;
var ENVIO_ORDEN_COLA_NO_RE_ = /(?:^|[^a-záéíóúñ])(?:no|todav[ií]a|a[uú]n|nunca|jam[aá]s)[\s,]*$/i;
var ENVIO_ORDEN_COLA_SI_RE_ = /(?:^|[^a-záéíóúñ])(?:si|cuando|en cuanto|apenas|hasta que|antes de|despu[eé]s de|luego de)(?![a-záéíóúñ])/i;
function envioOrdenAlFinal_(f) {
  var s = String(f || '').trim(), m = ENVIO_ORDEN_COLA_RE_.exec(s);
  if (!m || envioEsPregunta_(s)) return false;
  var antes = s.slice(0, m.index + m[1].length);
  return !ENVIO_ORDEN_COLA_NO_RE_.test(antes) && !ENVIO_ORDEN_COLA_SI_RE_.test(antes);
}
/* ═══ LA MULETILLA ANTES DEL SÍ (Juan, 4-dic-2026, #979) ═══════════════════════════════════════════════════════════════
   5-dic 01:11 UTC, en una llamada: Juan dijo «Bueno, envíalo, envíalo, envíalo.» y el envío quedó como borrador («no es un
   sí ni una orden de enviar»): ENVIO_SI_RE_ empieza en la primera palabra y «Bueno» la tapaba. Ahora, antes de juzgar cada
   frase, se le quitan las muletillas cortas del principio («bueno», «pues», «este,», «eh», «ah», «mmm», «entonces», «ya»,
   «a ver», «okey»). Si no queda nada, la frase se juzga entera. «Bueno, no» sigue siendo un no. */
var ENVIO_MULETILLA_RE_ = /^(?:(?:bueno|pues|eh+|ah+|mm+|entonces|ya|a ver|okey|oye|mira|este(?=\s*,))(?![a-záéíóúñ])[\s,.;:¡!…]*)+/i;
function envioSinMuletilla_(f) {
  var s = String(f || '').trim(), q = s.replace(ENVIO_MULETILLA_RE_, '').trim();
  return q || s;
}
/* ¿El turno confirma un envío? → { ok, por } (por: sí, orden, llamada, pendientes, o por qué no). Pura sobre el texto. */
function envioTurnoConfirma_(t) {
  var s = String(t || '').trim();
  var pref = typeof VOZ_ENVIO_PREFIJO_ === 'undefined' ? 'Envíaselo (Juan ya lo confirmó en la llamada): ' : VOZ_ENVIO_PREFIJO_;
  if (s.indexOf(pref) === 0) return { ok: true, por: 'confirmado en la llamada' };
  if (!s) return { ok: false, por: 'sin un mensaje de Juan en este turno' };
  /* Frase por frase: «¿Qué pasó con el mensaje? Mándalo ya» trae una orden; «¿Qué pasó…? Cuéntame…» no. */
  var frases = s.split(/\n+|(?:[?!.…]+)(?=\s|$)/).map(function (f) { return f.trim(); }).filter(Boolean);
  var limpias = frases.map(envioSinMuletilla_);   // «Bueno, envíalo» → «envíalo» (arriba)
  if (limpias.some(function (f) { return /^(?:no|pero|espera|esp[eé]rate|todav[ií]a no|a[uú]n no|mejor no|cambia|c[aá]mbiale|corrige|qu[ií]tale|agr[eé]gale)(?![a-záéíóúñ])/i.test(f); })) return { ok: false, por: 'Juan pide esperar o cambiar algo' };
  /* Pide el texto para verlo antes («prepárame un borrador», «muéstramelo»): el entregable es la redacción (entregable.js). */
  if (typeof envioPideVer_ === 'function' && envioPideVer_(s) && !frases.some(function (f) { return envioEsPregunta_(f); })) return { ok: false, por: ENVIO_POR_TEXTO_ };
  var pregunta = false;
  for (var i = 0; i < frases.length; i++) {
    var f = frases[i], q = s.indexOf(f) >= 0 ? s.slice(s.indexOf(f), s.indexOf(f) + f.length + 1) : f;   // con su signo de cierre
    if (envioEsPregunta_(q) || envioEsPregunta_(f)) { pregunta = true; continue; }
    if (envioEsSi_(limpias[i])) return { ok: true, por: 'sí' };
    if (envioEsOrden_(limpias[i])) return { ok: true, por: 'orden de enviar' };
  }
  var ult = frases.length - 1;   // la orden al final del turno (arriba): la última frase, sin pregunta
  if (ult >= 0 && !envioEsPregunta_(s.slice(s.lastIndexOf(frases[ult]))) && envioOrdenAlFinal_(limpias[ult])) return { ok: true, por: 'orden de enviar' };
  return { ok: false, por: pregunta ? 'el mensaje de Juan es una pregunta, no un sí' : ENVIO_POR_NADA_ };
}
/* ¿Manda la guardia en este turno? Las palabras de Juan: chat (hub, app), Modo calle, WhatsApp, la llamada y lo que la app dejó por detrás. */
function envioGuardiaAplica_() {
  if (ENVIO_FONDO_) return true;   // lo que la voz dejó en segundo plano (abajo)
  var canal = String(typeof AGENTE_CANAL_ === 'undefined' ? '' : AGENTE_CANAL_ || '');
  if (canal === 'app' || canal === 'hub' || canal === 'calle' || canal === 'whatsapp' || canal === 'llamada') return true;
  return canal === 'segundo_plano' && typeof AGENTE_APP_ !== 'undefined' && !!AGENTE_APP_;
}
/* Lo que viene de «Implementar» en Notas no es una orden de Juan en este turno: la nota pudo ser vieja o copiada de otra
   persona y traer «escríbele a…» o «mándalo». Nunca envía: queda el borrador y Alma pregunta «¿Lo envío?». Se reconoce por
   la frase del pedido (notasPedido_, notasalma.js), también con algo delante: en segundo plano, en la cola sin IA y en la
   entrega de un cambio (escalar.js). envioNotaFreno_ corre en agEjecutar_, antes de cualquier herramienta: las que ya tienen
   su freno dejan el borrador; las demás que le escriben a alguien, o lo que pide su sí, vuelven con la pregunta.
   Decisión 148 (docs/decisiones/148-notas.md) */
var ENVIO_NOTA_RE_ = /Implementa est(?:a idea|as ideas) de mis notas\b/;
var ENVIO_POR_NOTA_ = 'el pedido viene de una nota guardada, no de una orden de Juan en este momento';
function envioEsNota_(t) { return ENVIO_NOTA_RE_.test(String(t || '')); }
/* ¿Este turno viene de una nota? Lo que dijo Juan (ENVIO_TURNO_) manda; sin eso, o en segundo plano, el texto del turno. */
function envioEsNotaTurno_() {
  if (envioEsNota_(ENVIO_TURNO_)) return true;
  return (!ENVIO_TURNO_ || ENVIO_FONDO_) && envioEsNota_(typeof AGENTE_TEXTO_ === 'undefined' ? '' : AGENTE_TEXTO_);
}
/* La opción que escribió un modelo (decisionpieza.js) dice qué hacer, pero no es el sí de Juan a un envío, un pago ni un borrado:
   «Aceptar y avisarle al huésped» no son sus palabras. pendResponder_ prende la marca en ese turno; la frase viaja con el pedido
   a lo que se termina por detrás (otra ejecución, sin la marca). Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md) */
/* La opción armada que tocó, recordada media hora: en el chat queda como un mensaje suyo, sin la marca, y «¿Qué le digo?» la
   leería como su orden de enviar (envioOrdenAntes_). Si la memoria corta falla, cuenta como armada: queda el borrador.
   Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md) */
function envioArmadaClave_(t) { return String(t || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 300); }
function envioArmadaRecordar_(t) {
  try { var c = CacheService.getScriptCache(), l = JSON.parse(c.get('envio_armadas') || '[]'); l.push(envioArmadaClave_(t)); c.put('envio_armadas', JSON.stringify(l.slice(-20)), 1800); } catch (e) { console.error('envioArmadaRecordar_: ' + e); }
}
function envioArmadaReciente_(t) {
  if (typeof CacheService === 'undefined') return false;   // las pruebas puras
  try { return JSON.parse(CacheService.getScriptCache().get('envio_armadas') || '[]').indexOf(envioArmadaClave_(t)) >= 0; } catch (e) { return true; }
}
/* La marca es para el código: nunca se le muestra a Juan ni vuelve a entrar por el texto de una tarjeta. */
function envioSinMarca_(t) { return String(t || '').split(ENVIO_ARMADA_FRASE_).join('').replace(/\[Pedido guardado sin internet: no es un sí de este momento\.\](?: \([^)]*\)\n\n)?/g, '').trim(); }   // con la nota de pedidoNota_
/* Pedido guardado sin internet (la cola de la app, pedidounavez.js): lo dijo hace rato, sin ver qué había pendiente. Un «sí,
   mándalo» de esos confirmaría el borrador que haya AHORA, y una orden saldría sin que él vea el texto. Por eso no le manda nada
   a nadie, no confirma y no elige: queda el borrador y él lo confirma en vivo. Como en el turno tardío, la lista es la de lo que
   SÍ corre (guardadoCorre_): una herramienta nueva queda frenada de fábrica. La marca la prende pedidoUnaVez_ y la apaga en su
   finally; la frase viaja con el pedido a lo que sigue por detrás, que es otra ejecución. Decisión 175 (docs/decisiones/175-pedido-guardado-una-sola-vez.md) */
var ENVIO_GUARDADO_ = false, ENVIO_GUARDADO_FRENOS_ = 0, ENVIO_GUARDADO_FRASE_ = '[Pedido guardado sin internet: no es un sí de este momento.]';
var ENVIO_POR_GUARDADO_ = 'lo pidió sin internet y se mandó después: falta que vea el texto y diga que sí ahora';
function envioGuardadoTurno_() {
  return ENVIO_GUARDADO_ || [ENVIO_TURNO_, typeof AGENTE_TEXTO_ === 'undefined' ? '' : AGENTE_TEXTO_].some(function (t) { return String(t || '').indexOf(ENVIO_GUARDADO_FRASE_) >= 0; });
}
/* Lo que actúa sin pasar por agEjecutar_ (al cerrar el turno: unir, pedirle a Desarrollo): '' o el porqué, y queda contado para
   que la app sepa que falta su sí. unirCambio_ y paraClaudeCrear_ la miran por si algo nuevo llega por otro camino. */
function envioGuardadoFrena_() {
  if (!envioGuardadoTurno_()) return '';
  ENVIO_GUARDADO_FRENOS_++;
  return ENVIO_POR_GUARDADO_;
}
/* Pura. ¿Corre con un pedido guardado? Lo que solo mira, lo que deja borrador (con su freno) y lo que queda para él mismo. */
function guardadoCorre_(nombre, inp) {
  inp = inp || {};
  if (ENVIO_NOTA_CON_FRENO_[nombre] || ENVIO_TARDE_CORRE_[nombre] || herrSoloLee_(nombre, inp)) return true;
  if (inp.confirmado || inp.aplicar) return false;
  if (nombre === 'crear_tarea') return !String(inp.quien || '').trim();          // a otra persona le llegaría
  if (nombre === 'crear_evento') return !String(inp.invitar || '').trim();       // una invitación es un correo a un tercero
  return nombre === 'guardar_nota' || nombre === 'temporizador' || nombre === 'recordar_en_propiedad' || nombre === 'calcular_distancia';
}
var ENVIO_ARMADA_TURNO_ = false, ENVIO_ARMADA_FRASE_ = '[Opción armada por un modelo: no son las palabras de Juan.]';
var ENVIO_POR_ARMADA_ = 'opción armada, no es su sí';
function envioArmadaTurno_() {
  return ENVIO_ARMADA_TURNO_ || [ENVIO_TURNO_, typeof AGENTE_TEXTO_ === 'undefined' ? '' : AGENTE_TEXTO_].some(function (t) { return String(t || '').indexOf(ENVIO_ARMADA_FRASE_) >= 0; });
}
/* Turno tardío: un pedido que esperó horas a que volviera la IA (iaColaRetomar, ia.js). El sí de Juan era para ese momento: se
   mira y se cuenta, pero nada que escriba, pague, dé un acceso, una o borre corre sin preguntarle otra vez. Al revés que las
   notas, aquí la lista es la de lo que SÍ corre (herrSoloLee_): una herramienta nueva queda frenada de fábrica. La marca la
   prende envioFondoPoner_ y la apaga envioFondoCerrar_. La misma marca, con otro motivo, para un trabajo al que le entró un
   dato después de su orden (complEntra_, complementos.js). Decisión 176 (docs/decisiones/176-las-conversaciones-se-hablan.md)
   ENVIO_TARDE_ es el motivo; '' = apagada. */
var ENVIO_POR_COMPL_ = 'agregaste algo a este pedido después de tu orden';
var ENVIO_POR_DIJO_ = 'me escribiste algo más mientras este pedido esperaba a que volviera la IA';   // Decisión 183 (docs/decisiones/183-retoma-donde-quedo.md)
var ENVIO_POR_ERROR_ = 'un envío de este pedido dio error y pudo haber salido';
/* Pura. ¿Una herramienta que le escribe a alguien terminó en error en este turno? No se sabe si salió. */
function envioConError_(msgs) {
  var manda = {};
  return (msgs || []).some(function (m) {
    return (m && Array.isArray(m.content) ? m.content : []).some(function (b) {
      if (b && b.type === 'tool_use' && (ENVIO_HERRAMIENTAS_.indexOf(b.name) >= 0 || ENVIO_NOTA_ESCRIBEN_[b.name] || (b.name === 'crear_evento' && String((b.input || {}).invitar || '').trim()))) manda[b.id] = 1;
      return !!b && b.type === 'tool_result' && (!!b.is_error || /"ok":false/.test(String(b.content))) && !!manda[b.tool_use_id];
    });
  });
}
var ENVIO_TARDE_ = '', ENVIO_POR_TARDE_ = 'el pedido esperó horas a que volviera la IA y su sí era para ese momento';
var HERR_LEE_ = ['buscar_reservas', 'cancelaciones', 'historial_reserva', 'programados_reserva', 'ver_conversacion', 'buscar_en_conversaciones', 'buscar_reuniones', 'ver_vuelos',
  'ver_agenda', 'buscar_todo', 'buscar_en_mi_chat', 'buscar_contacto', 'ver_imagenes', 'ruta_del_dia', 'tareas_abiertas', 'ver_propiedad', 'pagos_epi', 'precio_por_noche',
  'consultas_tema', 'reporte_operacion', 'reporte_mes', 'anillo', 'promesas_abiertas', 'grow_proyectos', 'grow_fotos_visita', 'memoria_propiedad', 'mensajes_programados',
  'proyectos_personales', 'ver_conversacion_personal', 'suena', 'leer_playbook', 'buscar_en_cerebro', 'estado_equipos', 'propuestas_agentes', 'leer_correo', 'resumen_correos',
  'vigilancias', 'cupo_google', 'revision_permisos', 'gasto_alma', 'consejo', 'indice', 'pedidos_en_orbita'];
/* Pura. ¿Esta herramienta, con esta entrada, solo mira? Las que leen o escriben según lo que se les pida, por su entrada. */
function herrSoloLee_(nombre, inp) {
  inp = inp || {};
  if (inp.confirmado || inp.aplicar) return false;
  if (nombre === 'ver_resenas') return !inp.responder;
  if (nombre === 'ficha_socio') return !inp.accion || inp.accion === 'ver';
  if (nombre === 'ver_proyecto') return !inp.actualizar;
  if (nombre === 'grow_cuentas') return !inp.guardar;
  return HERR_LEE_.indexOf(nombre) >= 0;
}
var ENVIO_TARDE_CORRE_ = { explicar_en_pagina: 1 };   // la página o el reporte es para Juan (los reportes recurrentes también esperan en la cola)
/* El freno del turno que no trae las palabras de Juan: tardío, una opción armada o una nota. '' si son sus palabras. */
function envioAjenoTurno_() { return ENVIO_TARDE_ || (envioArmadaTurno_() ? ENVIO_POR_ARMADA_ : envioEsNotaTurno_() ? ENVIO_POR_NOTA_ : ''); }
var ENVIO_NOTA_CON_FRENO_ = { enviar_a_huesped: 1, escribir_a_equipo: 1, responder_correo: 1, enviar_correo: 1, encargar_conversacion: 1 };   // su freno guarda el borrador (envioFreno_, envioFrenoPregunta_)
var ENVIO_NOTA_ESCRIBEN_ = { mensaje_personal: 1, programar_mensaje: 1, avisar_aterrizaje: 1, cerrar_encargo: 1, grow_agendar_visita: 1, dar_acceso_mi_ayudante: 1, decidir_propuestas: 1, unir_cambio: 1, agendar_en_epi: 1, oferta_enviar: 1 };   // una herramienta nueva que le escriba a alguien va aquí
var ENVIO_NOTA_MENSAJE_ = { mensaje_personal: 1, programar_mensaje: 1, avisar_aterrizaje: 1 };
function envioNotaFreno_(nombre, inp) {
  if (envioGuardadoTurno_() && !guardadoCorre_(nombre, inp)) {   // antes que la aprobación; lo que corre sigue por los frenos de abajo. Decisión 175 (docs/decisiones/175-pedido-guardado-una-sola-vez.md)
    ENVIO_GUARDADO_FRENOS_++;
    return { ok: false, falta_confirmar: true, error: 'Todavía NO se hizo (' + ENVIO_POR_GUARDADO_ + '). Dile a Juan qué harías, a quién y con qué texto, y pregúntale si lo haces. Nunca digas que ya salió.' };
  }
  if (typeof CONSULTA_APROBADA_ !== 'undefined' && CONSULTA_APROBADA_ && !ENVIO_TARDE_) return null;
  if (nombre === 'agendar_en_epi' && !ENVIO_TARDE_ && !(inp && inp.tecnico)) return null;   // solo con persona puede cambiar una ruta y avisar por correo (epiajustes.js)
  if (ENVIO_TARDE_ ? ENVIO_NOTA_CON_FRENO_[nombre] || ENVIO_TARDE_CORRE_[nombre] || herrSoloLee_(nombre, inp) : ENVIO_NOTA_CON_FRENO_[nombre] || !(ENVIO_NOTA_ESCRIBEN_[nombre] || (inp && (inp.confirmado || inp.aplicar)))) return null;
  var por = envioAjenoTurno_(); if (!por) return null;
  if (ENVIO_NOTA_MENSAJE_[nombre] && (ENVIO_FONDO_ || ENVIO_TARDE_)) ENVIO_FONDO_FRENOS_.push(por);   // por detrás, «¿Lo envío?» lo pone el código (envioFondoCerrar_)
  return { ok: false, falta_confirmar: true, error: 'Todavía NO se hizo (' + por + '). Dile a Juan qué harías, a quién y con qué texto, y pregúntale si lo haces. Nunca digas que ya salió.' };
}
/* El freno de las herramientas que envían: '' = puede salir; si no, el porqué (para la nota a Alma). adm: quien habla. */
function envioFreno_(adm, pregunta) {
  if (typeof VOZID_SIN_ACTUAR_ !== 'undefined' && VOZID_SIN_ACTUAR_) return VOZID_SIN_ACTUAR_;   // Voice ID frenó: queda el borrador (vozid.js). Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md)
  if (ENVIO_TARDE_) { ENVIO_FONDO_FRENOS_.push(ENVIO_TARDE_); return ENVIO_TARDE_; }
  if (envioGuardadoTurno_()) { ENVIO_GUARDADO_FRENOS_++; if (ENVIO_FONDO_) ENVIO_FONDO_FRENOS_.push(ENVIO_POR_GUARDADO_); return ENVIO_POR_GUARDADO_; }   // Decisión 175 (docs/decisiones/175-pedido-guardado-una-sola-vez.md)
  if (envioArmadaTurno_()) { if (ENVIO_FONDO_) ENVIO_FONDO_FRENOS_.push(ENVIO_POR_ARMADA_); return ENVIO_POR_ARMADA_; }   // antes que todo: la escribió un modelo. Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md)
  if (typeof CONSULTA_APROBADA_ !== 'undefined' && CONSULTA_APROBADA_) return '';   // aprobada en Pendientes: es su sí (agentes.js)
  var aj = typeof borradorSiAjeno_ === 'function' ? borradorSiAjeno_(adm, envioTurnoTexto_(), pregunta) : ''; if (aj) return aj;   // un «sí» desde «Seguir» no vale para otra solicitud (pasosresumen.js, Decisión 147)
  if (envioEsNotaTurno_()) { if (ENVIO_FONDO_) ENVIO_FONDO_FRENOS_.push(ENVIO_POR_NOTA_); return ENVIO_POR_NOTA_; }
  if (!envioGuardiaAplica_()) return '';
  var t = envioTurnoTexto_(), c = typeof envioJuzgar_ === 'function' ? envioJuzgar_(t, '', envioConversacionTurno_(t)) : envioTurnoConfirma_(t);   // el modelo razona; las reglas, solo de red (entregable.js)
  if (!c.ok && ENVIO_FONDO_) ENVIO_FONDO_FRENOS_.push(c.por);
  return c.ok ? '' : c.por;
}
/* Solo la pregunta (para lo que no tiene borrador: encargar_conversacion, enviar_correo). En segundo plano de la voz Juan
   no está para ver lo que sale: ahí también piden su sí o su orden (el juez completo). */
function envioFrenoPregunta_() {
  if (ENVIO_FONDO_ || ENVIO_TARDE_ || envioGuardadoTurno_()) return envioFreno_(null);
  if (envioArmadaTurno_()) return ENVIO_POR_ARMADA_;
  var aj = typeof borradorSiAjeno_ === 'function' ? borradorSiAjeno_(null, envioTurnoTexto_(), true) : ''; if (aj) return aj;   // Decisión 147
  if (envioEsNotaTurno_()) return ENVIO_POR_NOTA_;
  if (!envioGuardiaAplica_()) return '';
  return envioEsPregunta_(envioTurnoTexto_()) ? 'el mensaje de Juan es una pregunta, no un pedido de enviar' : '';
}
function envioFrenoNota_(por) {
  if (por === ENVIO_POR_TEXTO_) return 'NO SALIÓ: Juan pidió el texto, no el envío. Muéstrale a quién va y el texto; sale cuando él diga que sí (con cualquier palabra).';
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
/* Solo las preguntas de cierre fijas («¿Necesitas algo más?», «¿Hay algo más en lo que te pueda apoyar?»); una pregunta que
   nombra el envío («¿Se lo mando así o le agrego algo más?») sigue frenando (revisión de seguridad, 29-nov). */
var ENVIO_PREGUNTA_NEUTRA_RE_ = /¿\s*(?:(?:y\s+)?(?:necesitas|necesitás|hay|quieres|deseas|tienes)\s+)?(?:algo\s+m[aá]s|alguna\s+otra\s+cosa|otra\s+cosa)(?:\s+en\s+(?:lo\s+)?(?:que|qu[eé])\s+te\s+(?:pueda|puedo)\s+(?:apoyar|ayudar))?\s*\?/gi;
var ENVIO_LLAMADA_PLAZO_REINTENTO_MS_ = 9000;   // pasado esto, no se reintenta: la herramienta de voz corta a los 20 s (504, 9-dic-2026 #1140)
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
  /* «...» es el silencio de Juan en la transcripción (ElevenLabs), no sus palabras. */
  /* «(No me respondiste a lo último…)» entre paréntesis es una nota de la app, no Juan (6-dic-2026): no corta su orden. */
  var nota = function (m) { return m && m.role === 'user' && /^\s*\([\s\S]*\)\s*$/.test(String(m.message || '')); };
  var esJuan = function (m) { return m && m.role === 'user' && !/^[\s.…]*$/.test(String(m.message || '')) && !nota(m); };
  var pn = envioLlamadaNorm_(pedido), fin = -1;
  for (var i = tr.length - 1; i >= 0 && fin < 0; i--) {
    var m = tr[i]; if (!m || m.role !== 'agent') continue;
    if ((m.tool_calls || []).some(function (c) { return c && String(c.tool_name || '') === herr && (!pn || envioLlamadaNorm_(envioLlamadaPedidoDe_(c)) === pn); })) fin = i;
  }
  var anclado = fin >= 0; if (!anclado) fin = tr.length;
  var j = fin - 1, pregunta = false;
  /* «¿Necesitas algo más?» no pregunta por el envío (29-nov: Alma lo dijo antes de llamar la herramienta y frenó el sí). */
  for (; j >= 0 && !esJuan(tr[j]); j--) if (tr[j] && tr[j].role === 'agent' && /[¿?]/.test(String(tr[j].message || '').replace(ENVIO_PREGUNTA_NEUTRA_RE_, ''))) pregunta = true;
  if (j < 0) return { texto: '', anclado: anclado, por: 'no encontré lo que dijo Juan en la llamada' };
  var partes = [];
  for (; j >= 0; j--) { if (esJuan(tr[j])) partes.unshift(String(tr[j].message).trim()); else if (String((tr[j] && tr[j].message) || '').trim() && !nota(tr[j])) break; }
  /* conversacion: lo que lee el modelo (entregable.js), Juan y Alma hasta la herramienta, sin notas ni silencios. */
  var conv = envioLlamadaConversacion_(tr.slice(0, fin), esJuan), juan = partes.join('\n');
  /* La orden sigue viva (Juan, 6-dic-2026, entregable.js): si Juan dio la ORDEN de enviar y la voz igual preguntó «¿Lo
     envío?», no tiene que darla dos veces. Esto es la red sin modelo: un «sí» suelto no sigue vivo, solo la orden. El
     modelo lee la conversación entera (juan, conversacion) y razona él. Decisión 012 (docs/decisiones/012-entregable-envio-o-redaccion.md). */
  if (pregunta && envioTurnoConfirma_(juan).por !== 'orden de enviar') return { texto: '', anclado: anclado, por: 'Alma le preguntó algo después y Juan todavía no contestó', juan: juan, conversacion: conv, tras_pregunta: true };
  return { texto: juan, anclado: anclado, por: '', tras_pregunta: pregunta, juan: juan, conversacion: conv };
}
/* Pura. Lo que se dijo en la llamada, «Juan: …» y «Alma: …», de lo último hacia atrás hasta ~2500 letras. Sin notas de la
   app ni silencios: el modelo razona sobre la conversación, no sobre la última frase. */
function envioLlamadaConversacion_(tr, esJuan) {
  var l = [], n = 0;
  for (var i = (tr || []).length - 1; i >= 0 && n < 2500; i--) {
    var m = tr[i], msg = String((m && m.message) || '').trim(); if (!msg) continue;
    var linea = esJuan(m) ? 'Juan: ' + msg : m.role === 'agent' ? 'Alma: ' + msg : ''; if (!linea) continue;
    l.unshift(linea); n += linea.length;
  }
  return l.join('\n');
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
  var j = envioJuzgarTr_(tr, herr, pedido);
  if (!j.anclado && reintentar && !(typeof VOZ_T0_ !== 'undefined' && VOZ_T0_ && Date.now() - VOZ_T0_ > ENVIO_LLAMADA_PLAZO_REINTENTO_MS_)) {
    try { Utilities.sleep(ENVIO_LLAMADA_REINTENTO_MS_); } catch (e) {}
    var tr2 = envioLlamadaLeer_(conv); if (tr2) j = envioJuzgarTr_(tr2, herr, pedido);
  }
  return j;
}
/* Pura: el juez sobre una transcripción ya leída (también la guardia del «me encargo», guardia.js). */
function envioJuzgarTr_(tr, herr, pedido) {
  var t = envioLlamadaTurno_(tr, herr, pedido);
  if (!t.juan) return { ok: false, por: t.por, texto: '', anclado: t.anclado };
  /* El modelo razona sobre la conversación (entregable.js); sin modelo, la red: las reglas sobre lo último que dijo Juan. */
  var c = typeof envioJuzgar_ === 'function' ? envioJuzgar_(t.texto, pedido, t.conversacion) : envioTurnoConfirma_(t.texto);
  if (c.fuente !== 'modelo' && !t.texto) return { ok: false, por: t.por, texto: '', anclado: t.anclado, fuente: 'reglas' };
  return { ok: !!c.ok, por: c.por, texto: t.juan, anclado: t.anclado, fuente: c.fuente || 'reglas' };
}
/* Pura. La orden de enviar más reciente de Juan en la llamada (hasta donde llega tr), si nada de lo que dijo después la
   frena (no, espera, una pregunta de estado, pedir el texto). Para el «me encargo» al colgar (guardia.js): su «Vale» o su
   silencio después de la orden no la borran (6-dic-2026). → sus palabras o ''. */
function envioLlamadaOrdenViva_(tr) {
  var bloques = [], cur = [];
  (tr || []).forEach(function (m) {
    var msg = String((m && m.message) || '').trim();
    if (m && m.role === 'user' && msg && !/^[.…]+$/.test(msg) && !/^\([\s\S]*\)$/.test(msg)) cur.push(msg);
    else if (msg && m && m.role === 'agent' && cur.length) { bloques.push(cur.join('\n')); cur = []; }
  });
  if (cur.length) bloques.push(cur.join('\n'));
  for (var i = bloques.length - 1; i >= 0; i--) {
    var c = envioTurnoConfirma_(bloques[i]);
    if (c.por === 'orden de enviar') return bloques[i];
    if (!c.ok && c.por !== ENVIO_POR_NADA_) return '';   // después dijo que no, preguntó o pidió el texto
  }
  return '';
}
/* Secretaria en vivo (canal llamada): lo que dijo Juan antes de esta secretaria. Claudio local ya trae su dictado. */
function envioLlamadaTexto_() {
  var L = typeof LITERAL_LLAMADA_ === 'undefined' ? null : LITERAL_LLAMADA_; if (!L) return '';
  var pedido = (typeof AGENTE_PEDIDO_ !== 'undefined' && AGENTE_PEDIDO_) || (typeof AGENTE_TEXTO_ === 'undefined' ? '' : AGENTE_TEXTO_) || '';
  return envioLlamadaPalabras_(L.conv, pedido);
}
/* Lo que dijo Juan antes de la secretaria con este pedido (el dictado de Claudio local, o la transcripción, leída una vez
   por ejecución). '' = no se pudo saber: no confirma (falla cerrado). */
function envioLlamadaPalabras_(conv, pedido) {
  var L = typeof LITERAL_LLAMADA_ === 'undefined' ? null : LITERAL_LLAMADA_;
  conv = String(conv || '').trim();
  if (L && L.dictado && (!conv || L.conv === conv)) return String(L.texto || '').trim();
  var clave = conv + '|' + (L && L.conv === conv ? L.hasta : '') + '|' + envioLlamadaNorm_(pedido).slice(0, 80);
  if (!ENVIO_LLAMADA_ || ENVIO_LLAMADA_.clave !== clave) {
    var tr = envioLlamadaLeer_(conv);
    var lt = tr ? envioLlamadaTurno_(tr, 'secretaria', pedido) : null;
    ENVIO_LLAMADA_ = { clave: clave, texto: lt ? lt.texto : '', juan: lt ? lt.juan || '' : '', conversacion: lt ? lt.conversacion || '' : '' };
  }
  return ENVIO_LLAMADA_.texto;
}
/* Robot: { conv, pedido, herr? } → lo que diría la guardia en esa llamada, sin encolar ni enviar nada. Sin el texto de Juan
   (solo cuántas letras tiene), para que la respuesta no lleve datos de nadie. */
function envioLlamadaPrueba_(b) {
  var j = envioLlamadaJuzgar_(String((b && b.conv) || ''), String((b && b.herr) || 'enviar_confirmado'), String((b && b.pedido) || ''), false);
  return { ok: true, confirma: j.ok, por: j.por, fuente: j.fuente || 'reglas', anclado: !!j.anclado, letras_de_juan: String(j.texto || '').length, envio: 'ninguno (solo prueba)' };
}

/* ═══ LO QUE LA VOZ DEJA EN SEGUNDO PLANO (25-nov-2026) ════════════════════════════════════════════════════════════════
   Dos caminos de la voz terminan después, en otra ejecución, sin Juan delante: la secretaria con modo segundo_plano (y la
   que se cayó y pasó sola a segundo plano: vozSecEncolar_ → vozSecProcesar_, voz.js) y el turno que no alcanzó el plazo
   (vozSeguirGuardar_ → vozSeguirPronto, retomar.js). Ahí AGENTE_TEXTO_ es lo que escribió la voz, no lo que dijo Juan.
   · Al encolar se guardan las palabras de Juan de ESE turno, sin notas (envioPalabrasTurno_: el chat, la calle o la app
     con ENVIO_TURNO_; la llamada con su transcripción, envioLlamadaPalabras_). Sin palabras que leer: vacío.
   · Al ejecutar, envioFondoPoner_ fija ENVIO_TURNO_ con ellas y prende la guardia (ENVIO_FONDO_): las herramientas que
     envían aplican el mismo juez. Vacío o una pregunta = no hay sí (falla cerrado). Varios pedidos juntos salen solo si
     TODOS traen su sí: el sí de uno no vale para el otro. Un envío ya confirmado (enviar_confirmado) va en su propio grupo.
   · En segundo plano encargar_conversacion y enviar_correo también piden el sí o la orden (envioFrenoPregunta_).
   · Si algo se quedó como borrador, envioFondoCerrar_ deja «¿Lo envío?» en su chat y en su aviso (r.sin_si → la tarjeta de
     spSalida_ pide su atención). Nada sale. Con su sí siguiente, sale ese mismo borrador (como en el chat).
   MODO CONFERENCIA: en la llamada puede hablar otra persona (Juan en una reunión con la app escuchando). La transcripción
   de ElevenLabs no dice quién habla (solo role user/agent; revisado el 25-nov en una conversación real en conferencia):
   un «sí, mándalo» de otra persona justo antes contaría como el de Juan. Si algún día marca al hablante, aquí se toma solo
   a Juan. El riesgo queda descrito en el PR. Check: .github/envio-confirma.js (casos de segundo plano). */
var ENVIO_FONDO_ = false;        // segundo plano de la voz: ENVIO_TURNO_ son las palabras guardadas al encolar (vacío = no hay sí)
var ENVIO_FONDO_FRENOS_ = [];    // por qué se quedó como borrador lo de esta ejecución
var ENVIO_JUAN_MAX_ = 1500;      // lo último que dijo (lo que pide) cabe; un dictado más largo se recorta por el principio
var ENVIO_LO_ENVIO_RE_ = /¿\s*(?:te |se |le )?(?:lo|la|los|las) (?:env[ií]o|mando)\b/i;

function envioJuanCorto_(t) {
  t = String(t == null ? '' : t).replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim();
  return t.length > ENVIO_JUAN_MAX_ ? t.slice(-ENVIO_JUAN_MAX_) : t;
}
/* Al encolar desde un turno con Juan delante (chat, calle, app, llamada): sus palabras de este turno. */
function envioPalabrasTurno_() { try { var t = envioTurnoTexto_(); if (envioGuardadoTurno_()) return ENVIO_GUARDADO_FRASE_ + ' ' + envioJuanCorto_(t.split(ENVIO_GUARDADO_FRASE_).join('')); return envioArmadaTurno_() ? ENVIO_ARMADA_FRASE_ + ' ' + envioJuanCorto_(t.replace(ENVIO_ARMADA_FRASE_, '')) : envioEsNotaTurno_() ? '' : envioJuanCorto_(t); } catch (e) { console.error('envioPalabrasTurno_: ' + e); return ''; } }
/* Al encolar desde la llamada (secretaria con modo segundo_plano): lo que dijo antes de esta secretaria. */
function envioPalabrasLlamada_(conv, pedido) { try { return envioJuanCorto_(envioLlamadaPalabras_(conv, pedido)); } catch (e) { console.error('envioPalabrasLlamada_: ' + e); return ''; } }
/* Al ejecutar: palabras (una por pedido del grupo) → ENVIO_TURNO_ y la guardia prendida. tarde: el turno tardío (arriba). */
function envioFondoPoner_(palabras, tarde) {
  ENVIO_TARDE_ = tarde ? ENVIO_POR_TARDE_ : '';
  var l = (palabras || []).map(function (t) { return String(t == null ? '' : t).trim(); });
  var no = l.filter(function (t) { return !(typeof envioJuzgar_ === 'function' ? envioJuzgar_(t, '', t ? 'Juan: ' + t : '') : envioTurnoConfirma_(t)).ok; });
  ENVIO_FONDO_ = true; ENVIO_FONDO_FRENOS_ = [];
  if (typeof VOZID_FONDO_VOZ_ !== 'undefined') VOZID_FONDO_VOZ_ = false;   // lo prende solo quien viene de la llamada (vozid.js). Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md)
  ENVIO_TURNO_ = l.length && !no.length ? l.join('\n') : (no[0] || '');
  return true;
}
/* Al terminar (también si se cayó): apaga la guardia y, si algo quedó como borrador, «¿Lo envío?» en el chat y el aviso. */
function envioFondoCerrar_(r) {
  var f = ENVIO_FONDO_FRENOS_ || []; ENVIO_TARDE_ = ''; ENVIO_FONDO_ = false; ENVIO_TURNO_ = ''; ENVIO_FONDO_FRENOS_ = [];
  if (typeof VOZID_FONDO_VOZ_ !== 'undefined') VOZID_FONDO_VOZ_ = false;
  if (!f.length || !r) return r;
  r.sin_si = f[0];
  var cola = 'Todavía no salió nada: faltó tu sí (' + f[0] + '). ¿Lo envío?';
  var pon = function (t) { t = String(t || '').trim(); return ENVIO_LO_ENVIO_RE_.test(t) ? t : (t ? t + '\n\n' : '') + cola; };
  r.respuesta = pon(r.respuesta);
  if (typeof SP_SALIDA_ !== 'undefined' && SP_SALIDA_ && SP_SALIDA_.texto) SP_SALIDA_.texto = pon(SP_SALIDA_.texto);
  return r;
}
/* Robot envio_fondo_prueba: { conv, pedido } → lo que la guardia de segundo plano haría con las palabras de esa llamada (la
   secretaria con modo segundo_plano) y lo que la guardia del «me encargo» haría al colgar, sin encolar ni enviar nada; o
   { palabras: [...] } → el juez sobre esos textos (inventados, de prueba). Sin el texto de Juan: solo cuántas letras. */
function envioFondoPrueba_(b) {
  b = b || {}; var out = { ok: true, envio: 'ninguno (solo prueba)' };
  var prende = function (l) {
    envioFondoPoner_(l);
    var f = envioFreno_(null), fp = envioFrenoPregunta_(), r = envioFondoCerrar_({ respuesta: 'Listo, te dejé el borrador.' });
    return { sale: !f, por: f || 'sí', encargo_o_correo_sale: !fp, chat_pregunta: ENVIO_LO_ENVIO_RE_.test(r.respuesta) };
  };
  if (Array.isArray(b.palabras)) { out.palabras = prende(b.palabras.map(String).slice(0, 5)); return out; }
  var conv = String(b.conv || ''), pedido = String(b.pedido || '');
  var tr = envioLlamadaLeer_(conv);
  out.leida = !!tr;
  var juan = tr ? envioJuanCorto_(envioLlamadaTurno_(tr, 'secretaria', pedido).texto) : '';
  out.secretaria = Object.assign({ letras_de_juan: juan.length, anclado: tr ? envioLlamadaTurno_(tr, 'secretaria', pedido).anclado : false }, prende([juan]));
  if (tr && typeof guardiaSinPedir_ === 'function') {
    var g = guardiaSinPedir_(tr);
    out.me_encargo = g ? Object.assign({ compromisos: g.dichos.length }, (function () { var j = guardiaJuez_(tr, g); return { letras_de_juan: j.juan.length, juez: j.ok ? 'sí' : j.por }; })()) : { compromisos: 0 };
  }
  return out;
}
