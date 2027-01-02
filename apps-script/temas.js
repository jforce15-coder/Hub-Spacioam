/* ═══ TEMAS: cada mensaje con el administrador va a su tema (issue #526; Juan, 14-nov-2026) ═════════════════════════
   Con el mismo administrador Alma lleva muchas cosas a la vez (un formulario, un huésped, un pendiente, un socio). El 13-nov
   el pedido de Narama 633 quedó enterrado bajo 31 mensajes de otros temas y los números que Juan mandó por WhatsApp, sin
   citar, se trataron como de otro tema. Ahora cada cosa es un TEMA con su id (hoja ALMA_TEMAS) y cada fila de
   ALMA_OPERATIVO y ALMA_WHATSAPP lleva su tema_id; la voz, la app y WhatsApp comparten el mismo tema.
   · Un solo nombre (#583 T2, Juan 16-nov-2026): el título es corto y legible («Cupos de Google»), sin «Juan pregunta…» ni un
     conector al final (temaNombreCorto_); el mismo en el anillo, el microproyecto y el chat. Al tocar un anillo o su
     notificación llega su id (orbitaTema_, orbita.js) y el tema queda fijo sin adivinar. Alma ELIGE siempre (Juan: «ejecuta,
     no esperes»); «el más reciente» nunca es un tema que espera el sí de un envío, salvo un acuse corto («sí», «mándalo»).
   · A qué tema va un mensaje (temaElegir_, el único lugar; Juan, 28-nov-2026: «en lugar de autoclasificar está
     constantemente preguntando si pertenece a un tema anterior… siempre que hablamos de algún apartamento se menciona en el
     mensaje»). Alma NUNCA pregunta «¿Esto es para A o para B?», en ningún canal: no existe la función que lo arma.
     1. La tarjeta de Pendientes, el anillo o el socio que lo abrió, una cita o el archivo que siguió a su instrucción → ese.
     2. Un código de reserva (HM…, HOST-…, el número de Booking con «reserva») → el apartamento de ESA reserva (hoja Reservas
        o la bandeja): su tema abierto o uno nuevo con ese apartamento («reserva», fijo).
     3. Nombra un tema (apartamento, persona, título) → ese; si nombra varios, el más reciente de ellos.
     4. Nombra un apartamento que ningún tema tiene → la respuesta a lo que Alma acaba de preguntar («Es Ignacio 1205») va a
        ese tema y le corrige el apartamento; un pedido abre su tema con ese apartamento («apto», fijo).
     5. Un número → el tema con ese número o el que espera un número; alguien que ningún tema conoce → su propio tema.
     6. Un acuse corto («sí», «mándalo», «ok») → el tema que espera ese sí.
     7. Jev con confianza (umbral JEV_UMBRAL_) → el que eligió. Si no, un PEDIDO sin apartamento es un tema nuevo (casi
        siempre es administrativo o de desarrollo), nunca «el más reciente»; una consulta pura no se pega a otro tema; lo
        demás (una respuesta corta) va al tema que espera respuesta o al activo más reciente.
     «Es un tema nuevo» (sin pregunta: Juan corrige a dónde fue su pedido anterior) abre un tema con ese pedido, sin el
     apartamento ni la etiqueta del tema donde había caído. Si el mensaje de Juan trae el apartamento (lo nombra o trae su
     código de reserva), el tema se corrige: su apartamento y su 📍, aunque el tema sea fijo (temaCerrarTurno_).
   · Lo que complementa una instrucción (#1102 T1; Juan, 27-nov-2026: «vamos a dar una instrucción y después la vamos a
     complementar con algún archivo»): solo material («[envió una foto: …]», «[reenviado] …», un documento, un sticker; la
     regla de ppSoloMaterial_) que llega hasta 10 min después de un turno con tema del mismo administrador va a ese tema
     («seguido», fijo), en cualquier canal. Ni «[envió …]» ni «[sticker]» cuentan como pedido (temaEsPedido_).
   · Alguien que ningún tema conoce (27-nov-2026): un pedido a una persona o a un número que no aparece en ningún tema
     abierto (título, apartamento, personas, último paso) abre su tema («Mensaje a <nombre>», temaAjeno_). Lo que el código
     decidió así (alguien nuevo, una reserva, un apartamento, «es un tema nuevo») es fijo: la etiqueta [[tema: …]] de Alma no
     lo cambia, y el 📍 sale de ahí.
   · En cada turno Alma ve los temas vivos (los más recientes, con su último paso) y el hilo del tema del mensaje: ya no
     depende de los últimos 24 turnos. Ella cierra su respuesta con [[tema: id]] (o «nuevo · título», o «id · listo:
     resultado»); el código la quita antes de que nadie la vea. Por cita o por tarjeta gana el código.
   · Un tema se cierra SOLO con su resultado (temaCerrar_ exige el texto del resultado): el encargo cumplido, el
     microproyecto unido, la tarjeta resuelta o el «listo: …» de Alma. Nunca porque terminó una llamada. Un tema sin
     movimiento en TEMA_VIVO_H_ deja de mostrarse y de contarse, pero sigue abierto: una cita o su nombre lo traen de vuelta.
   · Etiqueta: «📍 <tema corto>:» al inicio de cada WhatsApp de Alma al administrador que lleva tema, solo si tiene más de un
     tema vivo (temaEtiquetar_, desde waEnviar_). Nunca en la voz ni a huéspedes, socios o externos.
   · Socios (#522 T3; Juan, 8-dic-2026): lo que un socio pide y depende de Juan (no está claro, Alma no lo sabe o necesita
     autorización) es un tema con su apartamento y una tarjeta en el Centro de mando; Alma contesta sola lo informativo, le
     dice al socio que lo consulta y vuelve con la respuesta de Juan (socioresponde.js).
   · Encargos, microproyectos y tarjetas de Pendientes guardan su tema_id; los abiertos antes de esto se ligan una vez
     (TEMAS_V1, temasMigrar_). */

var TEMA_CAB_ = ['id', 'creado', 'actualizado', 'admin', 'titulo', 'tipo', 'apartamento', 'personas', 'estado', 'ultimo_paso', 'espera', 'origen', 'origen_id', 'resultado', 'cerrado', 'msgs', 'hilo'];
var TEMA_COLS_LEER_ = 16;        // sin «hilo» (lo largo): se lee solo el del tema del mensaje
var TEMA_VIVO_H_ = 72;           // con movimiento en las últimas 72 h: se muestra, se elige y cuenta para la etiqueta
var TEMA_ACTIVO_H_ = 6;          // en las últimas 6 h: activo (lo que no es un pedido y nadie reclama va al más reciente)
var TEMA_LISTA_ = 6, TEMA_JEV_MAX_ = 5, TEMA_HILO_ = 6, TEMA_MSGS_ = 12, TEMA_CORTO_MAX_ = 28;
var TEMA_RESPUESTA_H_ = 2, TEMA_RESPUESTA_PAL_ = 12;   // una respuesta a lo que Alma preguntó: hasta 2 h después y de 12 palabras o menos
var TEMA_POR_ = { tarjeta: 'por la tarjeta', socio: 'pedido del socio', cita: 'por cita', aclaracion: 'dijo que es un tema nuevo', nombre: 'por nombre', numero: 'esperaba un número', jev: 'por contexto', reciente: 'el más reciente', orbita: 'tocó su anillo', personal: 'pedido personal', desconocido: 'nadie de un tema', seguido: 'el archivo siguió a su instrucción',
  reserva: 'por su código de reserva', apto: 'nombra ese apartamento', respuesta: 'contesta lo que Alma preguntó', acuse: 'esperaba ese sí', nuevo: 'pedido nuevo' };
/* El código ya sabe el tema: la etiqueta de Alma no lo cambia. «aclaracion»: Juan dijo «es un tema nuevo»; «desconocido»
   (27-nov-2026): el pedido a alguien que ningún tema conoce; «seguido» (#1102): el archivo que llegó tras su instrucción;
   «reserva» y «apto» (28-nov-2026): el apartamento de su código de reserva o el que nombra. */
var TEMA_FIJOS_ = ['tarjeta', 'cita', 'socio', 'orbita', 'personal', 'aclaracion', 'desconocido', 'seguido', 'reserva', 'apto'];
var TEMA_SEGUIDO_S_ = 600;       // el material que llega hasta 10 min después de un turno con tema va a ese tema (temaSeguido_)
var TEMA_ACT_ = null;            // el tema de este turno { email, id | nuevo, por, … } (opAgente_); lo leen pendientes, encargos y microproyectos
var TEMA_PISTA_ = null;          // lo que quien llama ya sabe: { tema } (tarjeta, cita en WhatsApp)
var TEMA_RES_MEMO_ = {};         // la reserva de cada texto en esta ejecución (temaReservaEnTexto_ lee la hoja una vez)
var TEMA_MEMO_ = null;           // filas leídas en esta ejecución
var TEMA_TIBIO_ = false;         // la secretaria en paralelo ya las leyó mientras esperaba (vozparalelo.js): temaTurno_ las usa

/* ── La hoja ── */
/* Agrega columnas nuevas al final de una hoja que ya existe (encabezado y, si hace falta, la columna misma). */
function temaCabecera_(sh, cab) {
  try {
    if (sh.getMaxColumns() < cab.length) sh.insertColumnsAfter(sh.getMaxColumns(), cab.length - sh.getMaxColumns());
    if (sh.getLastColumn() < cab.length) sh.getRange(1, 1, 1, cab.length).setValues(celdaSegura_([cab]));
  } catch (e) { console.error('temaCabecera_: ' + e); }
  return sh;
}
var TEMA_HOJA_OK_ = false;
function temaHoja_() { var sh = hojaCrear_('ALMA_TEMAS', TEMA_CAB_); if (!TEMA_HOJA_OK_) { TEMA_HOJA_OK_ = true; temaCabecera_(sh, TEMA_CAB_); } return sh; }
function temaDe_(r, fila) {
  var o = { fila: fila };
  TEMA_CAB_.slice(0, TEMA_COLS_LEER_).forEach(function (k, j) { o[k] = r[j] == null ? '' : r[j]; });
  ['id', 'admin', 'titulo', 'tipo', 'apartamento', 'estado', 'ultimo_paso', 'espera', 'origen', 'origen_id', 'resultado', 'cerrado', 'msgs'].forEach(function (k) { o[k] = String(o[k]); });
  o.creado = Number(o.creado) || 0; o.actualizado = Number(o.actualizado) || o.creado;
  try { o.personas = JSON.parse(String(r[7] || '[]')) || []; } catch (e) { o.personas = []; }
  return o;
}
function temaFilas_() {
  if (TEMA_MEMO_) return TEMA_MEMO_;
  var sh = temaHoja_(), n = sh.getLastRow(); if (!(n >= 2)) return (TEMA_MEMO_ = []);
  var ini = Math.max(2, n - 199);   // los últimos 200: lo más viejo ya se cerró o dejó de estar vivo
  return (TEMA_MEMO_ = sh.getRange(ini, 1, n - ini + 1, TEMA_COLS_LEER_).getValues().map(function (r, i) { return temaDe_(r, ini + i); }));
}
function temaLeer_(id) { id = String(id || ''); return id ? temaFilas_().filter(function (t) { return t.id === id; })[0] || null : null; }
function temaHilo_(t) {
  if (!t) return [];
  if (!t.hilo) { try { t.hilo = t.fila ? JSON.parse(String(temaHoja_().getRange(t.fila, TEMA_CAB_.length).getValue() || '[]')) || [] : []; } catch (e) { t.hilo = []; } }
  return t.hilo;
}
function temaGuardar_(t) {
  var sh = temaHoja_(), v = [t.id, t.creado, t.actualizado, t.admin, celdaTexto_(t.titulo), t.tipo, celdaTexto_(t.apartamento), JSON.stringify((t.personas || []).slice(-6)),
    t.estado, celdaTexto_(String(t.ultimo_paso || '').slice(0, 300)), t.espera || '', t.origen || '', String(t.origen_id || ''), celdaTexto_(String(t.resultado || '').slice(0, 500)), t.cerrado || '',
    String(t.msgs || ''), JSON.stringify((t.hilo || []).slice(-TEMA_HILO_))];
  if (!t.fila) { sh.appendRow(celdaSegura_(v)); t.fila = sh.getLastRow(); if (TEMA_MEMO_) TEMA_MEMO_.push(t); return t; }
  sh.getRange(t.fila, 1, 1, t.hilo ? TEMA_CAB_.length : TEMA_COLS_LEER_).setValues(celdaSegura_([t.hilo ? v : v.slice(0, TEMA_COLS_LEER_)], true));
  return t;
}
/* ── Un nombre corto y legible (#583 T2) ──
   El 16-nov el anillo decía «Cupos Google» y el tema «Juan pregunta cómo estamos con» (las primeras palabras del pedido, en
   tercera persona): Alma preguntó «¿Esto es para Juan pregunta cómo estamos con o para Estoy probando el modo?». Ahora el
   nombre sale sin quién lo pide («Juan pregunta…», «El usuario solicita…»), sin cortesías («Alma, por favor…»), sin la
   pregunta de estado («cómo estamos con…») y sin un conector al final («…con», «…o», «…de»). Lo usan el tema, el
   microproyecto (microNombre_) y la corrida única TEMAS_V2. ORBITA_SOBRA_ y ORBITA_COLA_ son de orbita.js. */
var TEMA_QUIEN_ = /^(juan|el usuario|la usuaria|el administrador|el admin|el due[nñ]o|[eé]l)\s+(me\s+|nos\s+)?(pregunta|pide|quiere|solicita|necesita|dice|consulta|comenta|avisa|propone|sugiere|reporta)(\s+(si|que|por|saber|sobre|a))?\s+/i;
var TEMA_ESTADO_RE_ = /^[¿¡\s]*(y\s+)?(c[oó]mo\s+(va|van|vamos|estamos|est[aá]|est[aá]n|sigue|siguen|qued[oó]|quedaron|anda|andamos|vas)|en\s+qu[eé]\s+(va|van|vamos|qued[oó]|est[aá]|quedamos)|qu[eé]\s+pas[oó]|qu[eé]\s+sabes|el\s+estado)(\s+(con|de|del|en))?(?=\s|$|[¿?¡!,.])\s*/i;
var TEMA_ARTICULO_ = /^(lo\s+del?|el|la|los|las|un|una|unos|unas|mi|mis)\s+/i;
var TEMA_CONECTOR_ = /^(de|del|la|las|el|los|a|al|en|y|o|con|para|por|que|un|una|su|sus|mi|mis|si|como|cómo)$/i;
function temaNombreCorto_(x, max, largo) {
  max = max || 6; largo = largo || 48;
  var t = String(x || '').replace(/^\s*\[[^\]]*\]\s*/, '').replace(/\[[^\]]*\]/g, ' ').replace(/[«»"“”*_#`]/g, '').replace(/\+?\d[\d\s().\-]{6,}\d/g, '').replace(/\s+/g, ' ').trim();
  t = t.replace(/(^|\s)(\S+)(\s+\2)+(?=\s|$)/gi, '$1$2');   // «o o» → «o»
  for (var k = 0; k < 5; k++) {
    var a = t;
    t = t.replace(TEMA_QUIEN_, '').replace(ORBITA_SOBRA_, '').replace(TEMA_ESTADO_RE_, '').replace(TEMA_ARTICULO_, '').trim();
    if (a === t) break;
  }
  t = t.split(/[?!\n]|\.(?:\s|$)|,\s|;\s/)[0].trim();
  var p = t.split(' ').filter(Boolean).slice(0, max).join(' ');
  if (p.length > largo) p = p.slice(0, largo).replace(/\s+\S*$/, '');
  for (var j = 0; j < 5; j++) {
    p = p.replace(/[.,;:!?¿¡\-–—·\s]+$/, '');
    if (ORBITA_COLA_.test(p)) p = p.replace(ORBITA_COLA_, '');
    else if (TEMA_CONECTOR_.test(p)) p = '';
    else break;
  }
  p = p.trim();
  return p ? p.charAt(0).toUpperCase() + p.slice(1) : '';
}
/* «Escríbele al socio de Narama 633 que…» → «Escríbele al socio de Narama 633» (2 a 6 palabras, sin cortar una a la mitad).
   Un mensaje o una llamada a una persona por su nombre: «Mensaje a <nombre>» / «Llamar a <nombre>» (27-nov-2026). */
function temaTitulo_(x) {
  var q = temaDestinatario_(x); if (q) return (q.llamada ? 'Llamar a ' : 'Mensaje a ') + q.nombre;
  return temaNombreCorto_(x, 6, 48) || 'Pedido';
}
/* ── A quién va el pedido (27-nov-2026) ──
   «Escríbele a <Nombre> al +34…: «…»», «Mándale un WhatsApp a <Nombre>», «Llama a <Nombre>» → { nombre, llamada }. Solo
   un nombre propio (con mayúscula) justo después del verbo y «a/al»; lo dictado entre «…» no cuenta (ahí van Alma, Juan o
   el nombre de la empresa). Los cargos («Recepción», «Don») se saltan; «la huésped», «al socio» no son un nombre: null. */
var TEMA_A_QUIEN_ = /(^|[^a-záéíóúñü])(escr[ií]b[ae]le|m[aá]nd[ae]le|env[ií][ae]le|d[ií]le|d[ií]gale|av[ií]s[ae]le|preg[uú]nt[ae]le|resp[oó]nd[ea]le|cont[eé]st[ae]le|ll[aá]m[ae]le|ll[aá]m[ae]|marc[ae]le)(\s+(un|una|el|este|ese|esta|esa)\s+(mensaje|whatsapp|wa|audio|correo|texto|nota|recado|aviso))?\s+(a|al)\s+([^\n]{1,80})/i;
var TEMA_CARGO_ = /^(recepcion|recepcionista|equipo|senor|senora|sr|sra|don|dona|doctor|doctora|dr|dra|licenciado|licenciada|lic|ingeniero|ingeniera|ing|profe|profesor|profesora)$/;
var TEMA_NO_NOMBRE_ = /^(juan|alma|claudio|maricarmen|jev|epi|hola|whatsapp|airbnb|booking|google|meta|spacio|todos|todas|ella|el|ellos|ellas|usted|ustedes)$/;
function temaDestinatario_(texto) {
  var t = String(texto || '').replace(/[«“"][^»”"]*[»”"]/g, ' '), m = TEMA_A_QUIEN_.exec(t); if (!m) return null;
  var w = m[7].split(/\s+/), out = [];
  for (var i = 0; i < w.length && out.length < 3; i++) {
    var x = w[i].replace(/[,.;:!?¡¿)(]+$/, ''), corta = x !== w[i], n = socioNorm_(x);
    if (!/^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+$/.test(x)) break;
    if (!out.length && TEMA_CARGO_.test(n)) { if (corta) break; continue; }
    if (TEMA_NO_NOMBRE_.test(n)) break;
    out.push(x); if (corta) break;
  }
  return out.length ? { nombre: out.join(' '), llamada: /^ll[aá]m|^marc/i.test(m[2]) } : null;
}
/* ¿Algún tema abierto conoce a esa persona o ese número? Busca en su título, apartamento, personas, último paso y otros
   nombres (temaAliasDe_). Si nadie la conoce, el pedido es de un tema nuevo. */
function temaConoce_(t, alias) {
  var txt = [t.titulo, t.apartamento, t.ultimo_paso].concat((t.personas || []).map(function (p) { return p.n; }), alias || []).join(' ');
  return { txt: ' ' + socioNorm_(txt) + ' ', dig: String(t.ultimo_paso || '').replace(/\D/g, '') + ' ' + String(t.titulo || '').replace(/\D/g, ''), tels: (t.personas || []).map(function (p) { return fin8_(p.t); }).filter(Boolean) };
}
function temaAjeno_(texto, abiertos) {
  var q = temaDestinatario_(texto), tels = []; try { tels = telsEnTexto_(texto); } catch (e) {}
  if (!q && !tels.length) return null;
  var alias = {}; try { alias = temaAliasDe_(abiertos) || {}; } catch (e) {}
  var cs = abiertos.map(function (t) { return temaConoce_(t, alias[t.id]); });
  var palabras = q ? socioNorm_(q.nombre).split(' ').filter(function (w) { return w.length >= 3; }) : [];
  var nombreConocido = palabras.some(function (w) { return cs.some(function (c) { return c.txt.indexOf(' ' + w + ' ') >= 0; }); });
  var telConocido = tels.some(function (x) { var k = fin8_(x); return cs.some(function (c) { return c.tels.indexOf(k) >= 0 || c.dig.indexOf(k) >= 0; }); });
  /* Un número nuevo de alguien que un tema ya conoce (por nombre) es de ese tema: no abre otro. */
  return { nombre: q ? q.nombre : '', nombreAjeno: !!(q && palabras.length && !nombreConocido), telAjeno: tels.length > 0 && !telConocido && !nombreConocido };
}
/* ¿Se entiende al leerlo? 2 palabras o más, sin un conector al final y sin «Juan pregunta…». */
function temaLegible_(n) {
  n = String(n || '').trim(); var w = n.split(/\s+/).filter(Boolean);
  if (w.length < 2 || /^(el )?pedido( para claudio| en curso)?$/i.test(n)) return false;
  return !TEMA_CONECTOR_.test(w[w.length - 1].replace(/[.,;:!?]+$/, '')) && !TEMA_QUIEN_.test(n + ' ');
}
function temaCrear_(adm, d) {
  d = d || {};
  var ahora = Date.now(), t = { id: 'tm' + ahora.toString(36) + Math.floor(Math.random() * 1e3), creado: ahora, actualizado: ahora, admin: String((adm && adm.email) || d.admin || ''),
    titulo: temaTitulo_(d.titulo), tipo: d.tipo || 'pedido', apartamento: String(d.apartamento || ''), personas: d.personas || [], estado: 'abierto',
    ultimo_paso: String(d.ultimo_paso || ''), espera: d.espera || '', origen: d.origen || 'chat', origen_id: String(d.origen_id || ''), resultado: '', cerrado: '', msgs: '', hilo: [], fila: 0 };
  return temaGuardar_(t);
}
/* Cerrar: solo con su resultado (Juan, 14-nov-2026). Sin resultado no cierra; un tema ya cerrado no se toca. */
function temaCerrar_(idOt, resultado) {
  var t = typeof idOt === 'object' ? idOt : temaLeer_(idOt); resultado = String(resultado || '').trim();
  if (!t) return { ok: false, error: 'no existe' };
  if (!resultado) return { ok: false, error: 'un tema se cierra solo con su resultado' };
  if (t.estado === 'cerrado') return { ok: true, ya: true };
  t.estado = 'cerrado'; t.resultado = resultado; t.cerrado = new Date().toISOString(); t.actualizado = Date.now(); t.espera = '';
  temaGuardar_(t);
  return { ok: true };
}
function temaVivo_(t, ahora) { return t.estado === 'abierto' && (ahora || Date.now()) - t.actualizado < TEMA_VIVO_H_ * 3600000; }
/* Los temas vivos del administrador, el más reciente primero. */
function temaAbiertos_(email, ahora) {
  ahora = ahora || Date.now();
  return temaFilas_().filter(function (t) { return temaVivo_(t, ahora) && (!email || t.admin === email); }).sort(function (a, b) { return b.actualizado - a.actualizado; });
}
/* El tema de este turno, si es de esta persona (para ligar lo que se crea en el turno: encargo, microproyecto, tarjeta). Si
   el turno abre un tema nuevo, se crea aquí (y el cierre del turno usa ese mismo). '' si el turno no tiene tema. */
function temaActualId_(adm) {
  var s = TEMA_ACT_; if (!s || (adm && adm.email && s.email !== adm.email)) return '';
  if (!s.id && s.nuevo) { var t = temaCrear_(adm || { email: s.email }, { titulo: s.titulo, apartamento: s.apartamento, tipo: s.tipo }); s.id = t.id; s.nuevo = false; s.por = s.por || 'nuevo'; }
  return s.id || '';
}
function temaPersonaSumar_(t, nombre, tel) {
  var k = fin8_(tel), n = String(nombre || '').trim().slice(0, 60); if (!k && !n) return;
  var ya = (t.personas || []).filter(function (p) { return (k && fin8_(p.t) === k) || (!k && p.n === n); })[0];
  if (ya) { if (n && !ya.n) ya.n = n; return; }
  (t.personas = t.personas || []).push({ n: n, t: k ? normTel_(tel) : '' });
}
function temaHiloSumar_(t, items) {
  var h = temaHilo_(t).slice();
  (items || []).forEach(function (x) { var s = String(x.t || '').replace(/\s+/g, ' ').trim(); if (s) h.push({ d: x.d, t: s.slice(0, 240), ts: Date.now() }); });
  t.hilo = h.slice(-TEMA_HILO_);
}

/* ── Nombres ── */
function temaApto_(a) { return String(a || '').replace(/^\s*z\s*\d+\s*-?\s*/i, '').replace(/\s*-\s*/g, ' ').replace(/\s+/g, ' ').trim(); }
/* Cómo se nombra un tema (en la lista de temas de Alma y para Jev): «Narama 633», «el socio de Narama 633», «el huésped de Monaco D4» o su título. */
function temaNombre_(t) {
  var a = temaApto_(t.apartamento);
  if (!a) return t.titulo || 'el pedido';
  return t.tipo === 'socio' ? 'el socio de ' + a : t.tipo === 'huesped' ? 'el huésped de ' + a : a;
}
/* La etiqueta corta (≤ 28): «Narama 633 · socio» o el título, sin cortar una palabra a la mitad. */
function temaCorto_(t) {
  var a = temaApto_(t.apartamento), suf = { socio: 'socio', huesped: 'huésped' }[t.tipo] || '';
  var s = a ? a + (suf ? ' · ' + suf : '') : String(t.titulo || 'Pedido');
  if (s.length > TEMA_CORTO_MAX_) s = s.slice(0, TEMA_CORTO_MAX_ + 1).replace(/\s+\S*$/, '').replace(/[\s·,.;:-]+$/, '') || s.slice(0, TEMA_CORTO_MAX_);
  return s;
}
/* El tema de la conversación para la barra de lo fijado del Chat con Alma (Juan, 23-nov-2026, «Chat recomendado»): su id,
   su nombre corto (temaCorto_) y la esfera del turno. Solo un tema abierto y con nombre: sin nombre («Pedido») o cerrado,
   null y la barra no se muestra. Va en la respuesta de opEnviar y de opHilo: sin otra llamada al servidor ni a la IA. */
function temaParaChat_(id, esfera) {
  var t = id ? temaLeer_(id) : null; if (!t || t.estado !== 'abierto') return null;
  var n = temaCorto_(t); if (!n || /^pedido$/i.test(n)) return null;
  return { id: t.id, nombre: n, esfera: String(esfera || '') };
}
/* Un apartamento que el texto nombra entre los conocidos (sin internet: lo que Mi y Epi ya dejaron en caché). */
function temaAptoEnTexto_(texto) {
  var nombres = [], c = CacheService.getScriptCache();
  try { (JSON.parse(c.get('socmi_setup') || '[]') || []).forEach(function (s) { if (s && s.propiedad) nombres.push(s.propiedad); }); } catch (e) {}
  try { ((epiSnapCache_() || {}).props || []).forEach(function (p) { var n = propNombre_(p); if (n) nombres.push(n); }); } catch (e) {}
  var h = []; try { h = socioPropsEnTexto_(texto, nombres); } catch (e) {}
  return h.length === 1 ? temaApto_(h[0]) : '';
}

/* ── La reserva que el texto trae (28-nov-2026) ──
   Juan mandó el nombre, el código de reserva y el código de ingreso de una huésped; Alma preguntó «¿Esto es para <tema> o
   para <tema>?», luego le puso «📍» de otro apartamento y al final Juan le dijo: «Hubieses podido identificarla con el código
   de reserva». Ahora el código lleva a su reserva (hoja Reservas, o la bandeja si la hoja no la tiene; sin internet) y de
   ahí a SU apartamento. Códigos: Airbnb (HM + 8), Hospitable (HOST-…), Vrbo (HA-…) y el número de Booking solo si dice
   «reserva», «booking» o «confirmación» antes (un número suelto es un teléfono). → { codigo, apartamento, plataforma } o null. */
var TEMA_RES_CODIGO_RE_ = /\b(HM[A-Z0-9]{8}|HOST-[A-Z0-9]{4,12}|HA-[A-Z0-9]{5,12})\b|\b(?:[Rr]eserva|RESERVA|[Bb]ooking|BOOKING|[Cc]onfirmaci[oó]n)\s*(?:#|n[uú]mero|no\.?|:)?\s*(\d{9,10})\b/g;
function temaCodigosReserva_(texto) {
  var out = [], re = new RegExp(TEMA_RES_CODIGO_RE_.source, 'g'), m;
  while ((m = re.exec(String(texto || '')))) { var c = String(m[1] || m[2] || '').toUpperCase(); if (c && out.indexOf(c) < 0) out.push(c); }
  return out.slice(0, 3);
}
function temaReservaEnTexto_(texto) {
  var cods = temaCodigosReserva_(texto); if (!cods.length) return null;
  var k = cods.join(' '); if (TEMA_RES_MEMO_.hasOwnProperty(k)) return TEMA_RES_MEMO_[k];
  var hit = null, inbox = null;
  /* Guardia 18-dic-2026 (prep.tema 2,7 s en una búsqueda simple): en la voz con plazo no se lee la bandeja de respaldo
     (hubInbox_ lee la hoja ALMA_INBOX entera); reservaFila_ sigue. Decisión 070 (docs/decisiones/070-reserva-del-corte-aprende.md) */
  try { if (typeof vcVoz_ === 'function' && vcVoz_()) inbox = []; } catch (e) {}
  for (var i = 0; i < cods.length && !hit; i++) {
    var f = null; try { f = typeof reservaFila_ === 'function' ? reservaFila_(cods[i]) : null; } catch (e) { console.error('temaReservaEnTexto_: ' + e); }
    var prop = f ? String(f.property_name || '') : '', plat = f ? String(f.platform || f.source || f.channel || '') : '';
    if (!prop) {
      try { if (inbox === null) inbox = typeof hubInbox_ === 'function' ? hubInbox_() : []; } catch (e) { inbox = []; }
      var ib = (inbox || []).filter(function (x) { return String(x.codigo || '').toUpperCase().replace(/\s+/g, '') === cods[i] && x.propiedad; })[0];
      if (ib) { prop = String(ib.propiedad); plat = plat || String(ib.canal || ''); }
    }
    if (prop) hit = { codigo: cods[i], apartamento: temaApto_(prop), plataforma: plat };
  }
  return (TEMA_RES_MEMO_[k] = hit);
}
/* El tema abierto con ese apartamento (el más reciente), o null. */
function temaConApto_(lista, apto) {
  var k = socioNorm_(temaApto_(apto)); if (!k) return null;
  return (lista || []).filter(function (t) { return socioNorm_(temaApto_(t.apartamento)) === k; }).sort(function (a, b) { return b.actualizado - a.actualizado; })[0] || null;
}
/* ¿El mensaje contesta lo que Alma acaba de preguntar? El tema más reciente espera una respuesta (o un número), se movió hace
   2 h o menos y el mensaje es corto y no empieza con una orden («Es Ignacio 1205», no «Revisa la limpieza de Narama 633»). */
function temaEsperaRespuesta_(vivos, ahora, texto) {
  var t = (vivos || [])[0]; if (!t || !(t.espera === 'respuesta' || t.espera === 'numero')) return null;
  if (!((ahora || Date.now()) - t.actualizado <= TEMA_RESPUESTA_H_ * 3600000)) return null;
  var n = socioNorm_(texto).split(' ').filter(Boolean).length;
  return n && n <= TEMA_RESPUESTA_PAL_ && !temaVerbo_(texto) ? t : null;
}

/* ── Señales sin IA ── */
/* El tema del mensaje que se citó: el que Alma mandó en ese tema o, si era un relevo, el tema con esa persona. */
function temaPorMsg_(msgId, email) {
  msgId = String(msgId || ''); if (!msgId) return '';
  var t = temaFilas_().filter(function (x) { return (!email || x.admin === email) && (' ' + x.msgs + ' ').indexOf(' ' + msgId + ' ') >= 0; }).pop();
  if (t) return t.id;
  var rel = null; try { rel = relevoCitado_(msgId); } catch (e) {}
  return rel && rel.wa ? temaPorTel_(rel.wa, email) : '';
}
/* El tema abierto (aunque ya no esté vivo) con esa persona, el más reciente. o.tipo: solo de ese tipo; o.vivos: solo vivos. */
function temaPorTel_(tel, email, o) {
  o = o || {}; var k = fin8_(tel); if (!k) return '';
  var l = temaFilas_().filter(function (t) { return t.estado === 'abierto' && (!email || t.admin === email) && (!o.tipo || t.tipo === o.tipo) && (!o.vivos || temaVivo_(t)) && (t.personas || []).some(function (p) { return fin8_(p.t) === k; }); })
    .sort(function (a, b) { return b.actualizado - a.actualizado; });
  return l.length ? l[0].id : '';
}
/* Los temas que el texto nombra: el apartamento (todas sus palabras, o su número de 3+ cifras), el nombre de una persona y
   (#583 T2) su nombre: el título, el del microproyecto o el que se ve en el anillo, con todas sus palabras, o lo citado
   entre «…» o comillas (eso pesa más). Gana el que coincide más (Rue 301 sobre Ignacio 301 si dice «Rue»). */
var TEMA_VACIAS_ = /^(con|los|las|del|una|uno|unos|unas|que|por|para|sus|mis|como|socio|socia|pedido|tema)$/;
/* «Huésped» o «la señora» no es el nombre de una persona: un tema que guardó a alguien así no se nombra con esa palabra
   (28-nov-2026: «envíale el mensaje de check-in a la huésped» nombraba a la vez tres temas con huéspedes). */
var TEMA_PERSONA_GENERICA_ = /^(huesped|huespedes|huespeda|cliente|clienta|senor|senora|senorita|joven|chica|chico|familia|amigo|amiga)$/;
function temaPalabras_(n) { return socioNorm_(n).split(' ').filter(function (w) { return w.length > 2 && !TEMA_VACIAS_.test(w); }); }
function temaCitas_(texto) {
  var out = [], re = /[«"“]([^»"”]{2,80})[»"”]/g, m;
  while ((m = re.exec(String(texto || '')))) { var q = socioNorm_(m[1]); if (q) out.push(q); }
  return out;
}
function temaNombrados_(texto, lista) {
  var tn = ' ' + socioNorm_(texto) + ' ', tiene = function (w) { return tn.indexOf(' ' + w + ' ') >= 0; }, citas = temaCitas_(texto), alias = {};
  try { alias = temaAliasDe_(lista) || {}; } catch (e) { alias = {}; }
  var pts = lista.map(function (t) {
    var p = 0, k = socioClaveProp_(t.apartamento), num = k.filter(function (w) { return /^\d{3,}$/.test(w); }), pal = k.filter(function (w) { return !/^\d+$/.test(w) && w.length > 2; });
    if (k.length && k.every(tiene)) p = 3;
    else if (num.length && num.every(tiene)) p = pal.length && !pal.some(tiene) ? 1 : 2;
    if (!p && (t.personas || []).some(function (x) { var w = socioNorm_(x.n).split(' ').filter(function (y) { return y.length > 3 && !/^(socio|socia|recepcion|contacto|equipo)$/.test(y); }); return w.length && !TEMA_PERSONA_GENERICA_.test(w[0]) && tiene(w[0]); })) p = 2;
    [t.titulo].concat(alias[t.id] || []).forEach(function (nom) {
      var n = socioNorm_(nom); if (!n || !temaLegible_(nom)) return;
      if (citas.some(function (q) { return q === n || (q.length >= 4 && (n.indexOf(q) >= 0 || q.indexOf(n) >= 0)); })) p = Math.max(p, 4);
      var w = temaPalabras_(nom); if (w.length >= 2 && w.every(tiene)) p = Math.max(p, 3);
    });
    return { t: t, p: p };
  }).filter(function (x) { return x.p; });
  var max = Math.max.apply(null, [0].concat(pts.map(function (x) { return x.p; })));
  return pts.filter(function (x) { return x.p === max; }).map(function (x) { return x.t; });
}
/* Los otros nombres de cada tema: el del microproyecto que lo lleva y el que se vio en su anillo (orbitaNombreGuardar_). */
var TEMA_ALIAS_K_ = 'tema_alias', TEMA_MICROS_ = null;
function temaAliasDe_(lista) {
  var ids = {}, out = {}; (lista || []).forEach(function (t) { ids[t.id] = 1; });
  try { var c = JSON.parse(CacheService.getScriptCache().get(TEMA_ALIAS_K_) || '{}') || {}; Object.keys(c).forEach(function (id) { if (ids[id]) out[id] = [].concat(c[id] || []); }); } catch (e) {}
  if (!TEMA_MICROS_ && typeof microFilas_ === 'function') {   // una lectura por turno (temaTurno_ la olvida)
    try { TEMA_MICROS_ = microFilas_().filter(function (m) { return m.tema_id && m.nombre; }).map(function (m) { return { tema: m.tema_id, nombre: m.nombre }; }); } catch (e) { TEMA_MICROS_ = []; }
  }
  (TEMA_MICROS_ || []).forEach(function (m) { if (ids[m.tema]) (out[m.tema] = out[m.tema] || []).push(m.nombre); });
  return out;
}
function temaAliasSumar_(id, nombre) {
  id = String(id || ''); nombre = String(nombre || '').trim(); if (!id || !temaLegible_(nombre)) return;
  try {
    var c = CacheService.getScriptCache(), m = JSON.parse(c.get(TEMA_ALIAS_K_) || '{}') || {};
    var l = (m[id] || []).filter(function (x) { return socioNorm_(x) !== socioNorm_(nombre); }); l.push(nombre); m[id] = l.slice(-3);
    var ks = Object.keys(m); if (ks.length > 40) ks.slice(0, ks.length - 40).forEach(function (k) { delete m[k]; });
    c.put(TEMA_ALIAS_K_, JSON.stringify(m), 21600);
  } catch (e) { console.error('temaAliasSumar_: ' + e); }
}
/* ¿Es un pedido (abre tema) o solo un saludo o acuse? */
/* #583 T2: una frase de prueba o charla («Estoy probando el modo») no abre tema: 5 palabras o más, o un verbo de acción. */
var TEMA_VERBO_ = /^(escrib|mand|envi|llam|agend|program|revis|busc|cambi|pon|quit|agreg|anad|crea|hac|haz|pid|pregunt|dile|dig|avis|recuerd|record|compr|pag|cancel|reserv|bloque|muev|mov|sub|baj|arregl|cotiz|confirm|respond|contest|cobr|factur|registr|anot|apunt|guard|borr|elimin|actualiz|prepar|redact|compart|verific|chequ|calcul|organiz|coordin|resuelv|soluc|abr|cierr|cerr|termin|activ|desactiv|apag|enciend|prend|notific|ayud)/;
function temaVerbo_(texto) {
  var w = socioNorm_(String(texto || '').replace(ORBITA_SOBRA_, '')).split(' ').filter(Boolean).slice(0, 3);
  return w.some(function (x) { return x.length > 2 && TEMA_VERBO_.test(x); });
}
/* «[envió una foto: …]» y «[sticker]» no son un pedido (#1102): «envi» es un verbo y la descripción de la foto suma palabras;
   lo que queda fuera de ellos (el pie de la foto) sí cuenta. */
var TEMA_MARCA_MEDIO_ = /\[envi[oó] (una|un) [^\]]*\]|\[sticker\]/gi;
function temaEsPedido_(texto) {
  var t = String(texto || '').replace(TEMA_MARCA_MEDIO_, ' ').trim(); if (!t || esAcuseCorto_(t)) return false;
  var n = socioNorm_(t).split(' ').filter(Boolean).length;
  return n >= 5 || (n >= 2 && temaVerbo_(t));
}
/* Una consulta pura: pregunta algo y no pide hacer nada («¿cómo va…?», «¿quién llega hoy?»). */
function temaEsConsulta_(texto) {
  var t = String(texto || '').trim(), n = socioNorm_(t);
  /* «Cuéntame / dime / léeme sobre las limpiezas de hoy» también es leer, no un pedido (guardia 24-nov-2026). */
  return !!t && (/\?/.test(t) || /^(como|que|cuando|cuanto|cuantos|cuantas|donde|quien|quienes|cual|cuales|hay|ya)\b/.test(n) || /^(alma )?(cuentame|dime|platicame|leeme|resumeme|explicame|dame (un )?(resumen|el resumen|el estado))\b/.test(n)) && !temaVerbo_(t);
}
/* Un acuse corto que sí contesta la pregunta de un envío: «sí», «mándalo», «por WhatsApp», «dale». */
function temaAcuse_(texto) {
  var t = String(texto || '').trim(); if (esAcuseCorto_(t)) return true;
  var n = socioNorm_(t); if (n.split(' ').length > 6) return false;
  return /^((si|no|ok) )?(si|mandal[oae]s?|envial[oae]s?|mandaselo|enviaselo|dale|hazlo|adelante|asi esta bien|esta bien|por (la )?plataforma|por whatsapp|por correo|por airbnb|por booking|el primero|el segundo|ese|esa|no lo mandes|no lo envies|espera)( |$)/.test(n);
}
/* ¿El tema espera el sí de un envío? Su último paso fue un borrador o la pregunta del canal («¿por la plataforma o por WhatsApp?»). */
function temaEsperaEnvio_(t) {
  return !!t && (t.espera === 'respuesta' || t.espera === 'numero') && /borrador|plataforma|whatsapp|por correo|(lo|se lo|te lo|la|se la) (mando|envio|mandamos|enviamos)|mandarlo|enviarlo|mandarselo|enviarselo|asi le (escribo|digo)/.test(socioNorm_(t.ultimo_paso));
}
/* Lo que Alma espera después de su respuesta: un número, una respuesta o nada. */
function temaEspera_(resp) {
  var t = socioNorm_(resp); if (String(resp || '').indexOf('?') < 0) return '';
  /* «¿Se lo mando por la plataforma o por WhatsApp?» no pide un número (#583): solo «su número», «su WhatsApp», «su celular». */
  return /\b(numero|telefono|celular|cel)\b/.test(t) || /\b(su|tu|el|un|otro) whatsapp\b/.test(t) ? 'numero' : 'respuesta';
}

/* ── Lo que complementa una instrucción (#1102 T1) ──
   ¿Es solo material? La regla de ppSoloMaterial_ (pedidopersonal.js) sobre el texto ya unido (los mensajes van separados por
   una línea en blanco): cada bloque es una foto, imagen, video, archivo o documento sin pie propio, un sticker o algo
   reenviado. Una nota de voz es la instrucción, también reenviada. La descripción de una foto puede tener líneas en blanco:
   su bloque llega hasta el «]» que cierra un párrafo. Lo que no se reconoce cuenta como instrucción (se elige como siempre). */
var TEMA_MATERIAL_RE_ = /(\[reenviado\]\s*)?(\[envi[oó] (una foto|una imagen|un video|un archivo)[\s\S]*?\](?=[ \t]*(\n[ \t]*\n|$))|\[envi[oó] un documento\][^\n]*|\[sticker\])|\[reenviado\](?![ \t]*\[(nota de voz|envi[oó] una nota de voz))[^\n]*(\n(?![ \t]*\n)[^\n]*)*/gi;
function temaSoloMaterial_(texto) {
  var t = String(texto || '').trim();
  return !!t && /^(\[reenviado\]|\[envi[oó] (una foto|una imagen|un video|un archivo|un documento)|\[sticker\])/i.test(t) && !t.replace(TEMA_MATERIAL_RE_, '').trim();
}
function temaSeguidoClave_(email) { return 'tema_turno_' + String(email || '').toLowerCase(); }
/* El tema del último turno con tema de esta persona (temaCerrarTurno_ lo anota), si fue hace 10 min o menos. */
function temaSeguido_(email) {
  var d = null; try { d = JSON.parse(CacheService.getScriptCache().get(temaSeguidoClave_(email)) || 'null'); } catch (e) {}
  if (!d || !d.id || !(Date.now() - Number(d.ts) <= TEMA_SEGUIDO_S_ * 1000)) return null;
  var t = temaLeer_(d.id); return t && t.admin === email ? t : null;
}

/* ── Jev elige entre los temas vivos (rapido.js, mismo cliente). TEMA_JEV = 0 lo apaga. ── */
function temaJev_(texto, lista) {
  if (String(PropertiesService.getScriptProperties().getProperty('TEMA_JEV') || '1') === '0') return { ok: false, error: 'apagado (TEMA_JEV = 0)' };
  var pedido = jevLimpiar_(texto); if (!pedido) return { ok: false, error: 'sin pedido' };
  var crit = {}; lista.forEach(function (t, i) { crit['t' + (i + 1)] = jevLimpiar_(temaNombre_(t) + ' · ' + (t.titulo || '') + (t.ultimo_paso ? ' · último paso: ' + t.ultimo_paso : '')).slice(0, 220); });
  crit.nuevo = 'Otro asunto distinto de todos los anteriores, o un saludo o charla';
  var q = { tema: { type: 'choice', instructions: 'A cuál de los temas abiertos con su asistente pertenece este mensaje del administrador', criteria: crit } };
  return jevPreguntar_({ pedido: pedido }, q, 'Temas · Jev', function (j) {
    var a = j && j.answers && j.answers.tema, ch = a && String(a.choice || '');
    var conf = Number(a && a.confidence != null ? a.confidence : a && a.probabilities && a.probabilities[ch]);
    if (!a || !crit.hasOwnProperty(ch) || !(conf >= 0 && conf <= 1)) return null;
    return { choice: ch === 'nuevo' ? 'nuevo' : lista[Number(ch.slice(1)) - 1].id, confianza: conf };
  });
}

/* ── «Es un tema nuevo» (28-nov-2026) ──
   Alma ya no pregunta a qué tema va un mensaje; si eligió mal, Juan la corrige: «es un tema nuevo», «nuevo», «es otro tema»,
   «no es de ninguno», «ni uno ni otro». Gana sobre un nombre: «no es Ignacio, es nuevo» es nuevo. El 27-nov «Es un tema
   nuevo» no se entendía (solo valía «nuevo» al inicio). */
var TEMA_NINGUNO_ = /^(no\s+)?(es\s+|son\s+|va\s+(en|a)\s+|para\s+)?(de\s+|en\s+)?(un\s+|una\s+)?(tema\s+|asunto\s+|cosa\s+|pedido\s+)?(nuev[oa]|otr[oa]|ningun[oa]?|aparte|distint[oa]|diferente)\b/;
var TEMA_NINGUNO_EN_ = /\bes (un |una )?(tema |asunto )?(nuev[oa]|aparte)\b|\b(tema|asunto|pedido) (nuevo|aparte|distinto|diferente|separado)\b|\bnuevo (tema|asunto)\b|\botr[oa] (tema|asunto|cosa)\b|\bningun[oa]? de (los|las) dos\b|\bni (uno|una) ni (otro|otra)\b|\bno es (de|para|del|en) ningun/;
var TEMA_NUEVO_APARTE_MIN_ = 30;   // el pedido que se corrige: el último de Juan, hace 30 min o menos
function temaEsNinguno_(texto) {
  var n = socioNorm_(texto); if (!n) return false;
  return TEMA_NINGUNO_.test(n) || (n.split(' ').length <= 10 && TEMA_NINGUNO_EN_.test(n));
}
/* El apartamento de un texto: el de su código de reserva o el que nombra. '' si ninguno. */
function temaAptoDeTexto_(texto) { var r = temaReservaEnTexto_(texto); return (r && r.apartamento) || temaAptoEnTexto_(texto); }
/* Juan dice que es un tema nuevo. Con su pedido en el mismo mensaje («Es otro tema: revisa la factura»), ese; si no, el pedido
   que acaba de mandar (su último mensaje en el tema donde cayó). Nunca hereda el apartamento ni la etiqueta de ese tema: el
   apartamento sale solo del texto del pedido. null si no es eso. */
function temaNuevoAparte_(email, texto, vivos, ahora) {
  if (!temaEsNinguno_(texto)) return null;
  /* Que diga «tema», «nuevo», «ninguno» o «aparte»: «otra cosa» u «otro favor» solo cambian de asunto. */
  var claro = function (x) { var n = socioNorm_(x); return n.split(' ').length <= 8 && /\b(tema|asunto|nuev[oa]|ningun[oa]?|aparte)\b/.test(n) && (TEMA_NINGUNO_EN_.test(n) || /^(no )?(es |son )?(un |una )?(nuev[oa]|ningun[oa]?|aparte)( tema| asunto)?$/.test(n)); };
  var partes = String(texto || '').split(/[:.;,\n—–]+/), resto = partes.slice(1).join(' ').trim();
  if (partes.length > 1 && claro(partes[0]) && temaEsPedido_(resto)) return { nuevo: true, por: 'aclaracion', titulo: temaTitulo_(resto), apartamento: temaAptoDeTexto_(resto) };
  /* Solo la corrección, sin otra cosa: «Es un tema nuevo», «nuevo», «es otro tema», «no es de ninguno». */
  if (!claro(texto)) return null;
  var seg = temaSeguido_(email), v0 = (vivos || [])[0];
  if (!seg && v0 && (ahora || Date.now()) - v0.actualizado <= TEMA_NUEVO_APARTE_MIN_ * 60000) seg = v0;
  var hilo = seg ? temaHilo_(seg) : [], suyos = hilo.filter(function (h) { return h.d === 'yo'; }), yo = suyos[suyos.length - 1];
  if (!yo || !String(yo.t || '').trim() || temaEsNinguno_(yo.t)) return null;
  var prev = String(yo.t), apto = temaAptoDeTexto_(prev), junto = prev + '\n\n(Aclaró: «' + String(texto).trim().slice(0, 200) + '».)';
  /* El tema nació con ese pedido (era nuevo, pero con otro apartamento): se queda, sin el apartamento que no dijo. */
  if (suyos.length === 1 && hilo[0] === yo && Math.abs((Number(yo.ts) || 0) - seg.creado) <= 5 * 60000) return { id: seg.id, por: 'aclaracion', apartamento: apto, limpiarApto: !apto, texto: junto, pedido: prev };
  return { nuevo: true, por: 'aclaracion', titulo: temaTitulo_(prev), apartamento: apto, texto: junto, pedido: prev, desde: seg.id, excluirApto: apto ? '' : temaApto_(seg.apartamento) };
}

/* ── A qué tema va un mensaje: el único lugar ── → { id | nuevo, por, lista, apartamento?, texto?, jev? }. Nunca pregunta. */
function temaElegir_(adm, texto, o) {
  /* tema_det: cuánto tarda cada parte (ms), para la próxima guardia (18-dic-2026, prep.tema 2,7 s). Solo números. */
  var td = {}, tq = Date.now(); try { if (typeof AG_MS_ !== 'undefined' && AG_MS_) AG_MS_.tema_det = td; } catch (e) {}
  o = o || {}; var email = adm.email, ahora = Date.now(), vivos = temaAbiertos_(email, ahora);
  td.filas = Date.now() - tq;
  var con = function (x) { return Object.assign({ lista: vivos }, x); };
  var fijo = o.tema ? temaLeer_(o.tema) : null; if (fijo && fijo.admin === email) return con({ id: fijo.id, por: o.por || 'tarjeta' });
  /* Lo personal (agenda, familia, una invitación) va a su propio tema, antes que cualquier tema de trabajo (pedidopersonal.js). */
  tq = Date.now(); var pp = typeof ppClasificar_ === 'function' ? ppClasificar_(texto) : null; td.pp = Date.now() - tq;
  if (pp && pp.personal) {
    var pers = vivos.filter(function (t) { return t.tipo === 'personal' && ahora - t.actualizado < 2 * 3600000; })[0];
    return pers ? con({ id: pers.id, por: 'personal' }) : con({ nuevo: true, por: 'personal', tipo: 'personal', titulo: temaTitulo_(texto) });
  }
  /* Un archivo o algo reenviado, sin instrucción propia, poco después de su instrucción: a ese tema, sin Jev (#1102 T1). */
  if (temaSoloMaterial_(texto)) { var seg = temaSeguido_(email); if (seg) return con({ id: seg.id, por: 'seguido' }); }
  var ap = temaNuevoAparte_(email, texto, vivos, ahora); if (ap) return con(ap);
  var abiertos = temaFilas_().filter(function (t) { return t.estado === 'abierto' && t.admin === email; });
  var reciente = function (l) { return l.slice().sort(function (a, b) { return b.actualizado - a.actualizado; })[0]; };
  var pedido = temaEsPedido_(texto);
  /* Un código de reserva: el apartamento de ESA reserva, su tema abierto o uno nuevo (28-nov-2026). */
  tq = Date.now(); var res = temaReservaEnTexto_(texto); td.res = Date.now() - tq;
  if (res && res.apartamento) {
    var mio = temaConApto_(abiertos, res.apartamento);
    return mio ? con({ id: mio.id, por: 'reserva', apartamento: res.apartamento, reserva: res }) : con({ nuevo: true, por: 'reserva', titulo: temaTitulo_(texto), apartamento: res.apartamento, reserva: res });
  }
  var nom = temaNombrados_(texto, abiertos);
  if (nom.length) return con({ id: reciente(nom).id, por: 'nombre' });
  /* Un apartamento que ningún tema tiene: la respuesta a lo que Alma acaba de preguntar («Es Ignacio 1205») corrige ese
     tema; un pedido abre el suyo con ese apartamento. */
  var aptoTx = temaAptoEnTexto_(texto);
  if (aptoTx) {
    var esp0 = temaEsperaRespuesta_(vivos, ahora, texto); if (esp0) return con({ id: esp0.id, por: 'respuesta', apartamento: aptoTx });
    if (pedido) return con({ nuevo: true, por: 'apto', titulo: temaTitulo_(texto), apartamento: aptoTx });
  }
  var tels = []; try { tels = telsEnTexto_(texto); } catch (e) {}
  /* Alguien que ningún tema abierto conoce (27-nov-2026): su propio tema, sin llamar a Jev. */
  var aj = pedido ? temaAjeno_(texto, abiertos) : null;
  var ajeno = function () { return con({ nuevo: true, por: 'desconocido', titulo: temaTitulo_(texto), apartamento: temaAptoEnTexto_(texto) }); };
  if (tels.length) {
    var porTel = tels.map(function (x) { return temaPorTel_(x, email); }).filter(Boolean)[0]; if (porTel) return con({ id: porTel, por: 'nombre' });
    if (aj && aj.nombreAjeno) return ajeno();   // el tema que espera un número espera el de otra persona
    var esp = vivos.filter(function (t) { return t.espera === 'numero'; })[0]; if (esp) return con({ id: esp.id, por: 'numero' });
  }
  if (aj && (aj.nombreAjeno || aj.telAjeno)) return ajeno();
  var activos = vivos.filter(function (t) { return ahora - t.actualizado < TEMA_ACTIVO_H_ * 3600000; });
  /* Lo que no es seguro nunca cae en un tema que espera el sí de un envío, salvo un acuse corto: el 16-nov «pásame con
     Claudio» se tomó como respuesta a «¿por la plataforma o por WhatsApp?». */
  var acuse = temaAcuse_(texto), apto = function (t) { return acuse || !temaEsperaEnvio_(t); };
  var nuevo = function () { return pedido ? con({ nuevo: true, por: 'nuevo', titulo: temaTitulo_(texto), apartamento: temaAptoEnTexto_(texto) }) : con({}); };
  if (!vivos.length) return nuevo();
  /* Un acuse corto («sí», «mándalo», «ok») va al tema que espera ese sí. */
  if (acuse) { var siEsp = vivos.filter(temaEsperaEnvio_)[0] || activos.filter(function (t) { return t.espera; })[0] || activos[0]; if (siEsp) return con({ id: siEsp.id, por: 'acuse' }); }
  /* En la voz con plazo, sin Jev (1-1,8 s por internet): sigue como cuando Jev duda (vozcontactos.js, guardia 26-nov-2026). */
  var j = !(vivos.length > 1 || pedido) ? { ok: false, error: 'un solo tema y no es un pedido' } : typeof vcTemaSinJev_ === 'function' && vcTemaSinJev_() ? { ok: false, error: 'voz: sin Jev' } : temaJev_(texto, vivos.slice(0, TEMA_JEV_MAX_));
  var conJev = function (r) { r.jev = j; return r; };
  if (j.ok && j.confianza >= JEV_UMBRAL_) return conJev(j.choice === 'nuevo' ? nuevo() : con({ id: j.choice, por: 'jev' }));
  /* Sin certeza, Alma elige sin preguntar (Juan, 28-nov-2026): un pedido sin apartamento es un tema nuevo, nunca el más
     reciente; una consulta pura no se pega a otro tema. */
  if (pedido || (temaEsConsulta_(texto) && !acuse)) return conJev(nuevo());
  var espR = temaEsperaRespuesta_(vivos, ahora, texto); if (espR && apto(espR)) return conJev(con({ id: espR.id, por: 'respuesta' }));
  var prim = j.ok ? vivos.filter(function (t) { return t.id === j.choice; })[0] : null;
  if (prim && apto(prim)) return conJev(con({ id: prim.id, por: 'jev' }));
  var rec = activos.filter(apto)[0];
  if (rec) return conJev(con({ id: rec.id, por: 'reciente' }));
  return conJev(nuevo());
}

/* ── El turno (opAgente_): elige, deja TEMA_ACT_ y arma el bloque para el prompt ── */
function temaTurno_(adm, texto, canal) {
  TEMA_ACT_ = null; if (!TEMA_TIBIO_) TEMA_MEMO_ = null; TEMA_TIBIO_ = false; TEMA_MICROS_ = null; TEMA_RES_MEMO_ = {};
  if (!adm || !adm.email) return null;
  var pista = TEMA_PISTA_ || {}; TEMA_PISTA_ = null;
  var sel = temaElegir_(adm, texto, pista);
  sel.email = adm.email; sel.canal = canal;
  TEMA_ACT_ = sel;
  return sel;
}
/* Lo que Alma ve en el turno: solo si hay temas vivos (con la hoja vacía no suma nada al prompt). */
function temaBloque_(adm, sel) {
  var l = (sel && sel.lista) || []; if (!l.length) return '';
  var t = sel.id ? temaLeer_(sel.id) : null, quien = String(adm.nombre || 'Juan').split(' ')[0].toUpperCase();
  var out = '\n\nTEMAS ABIERTOS (cada mensaje va a uno; termina con [[tema: <id>]], [[tema: nuevo · <título corto>]] si es otro asunto o [[tema: <id> · listo: <resultado>]] solo cuando ya tiene su resultado, nunca porque terminó una llamada; nadie lo ve):';
  l.slice(0, TEMA_LISTA_).forEach(function (x) {
    var tel = x.tipo === 'socio' ? (x.personas || []).filter(function (p) { return p.t; })[0] : null;
    out += '\n· [' + x.id + '] ' + temaNombre_(x) + (x.apartamento && x.titulo && x.titulo.indexOf(temaApto_(x.apartamento)) < 0 ? ' · ' + x.titulo : '') + (tel ? ' (+' + tel.t + ')' : '') + (x.ultimo_paso ? ' — último: ' + String(x.ultimo_paso).slice(0, 140) : '') + (x.espera === 'numero' ? ' (espera un número)' : '');
  });
  out += '\nESTE MENSAJE: ' + (t ? '[' + t.id + '] ' + temaNombre_(t) + ' (' + (TEMA_POR_[sel.por] || sel.por) + ')' : 'tema nuevo') + '.';
  var h = t ? temaHilo_(t) : [];
  if (h.length) out += ' HILO DE ESE TEMA:\n' + h.map(function (x) { return (x.d === 'yo' ? quien : x.d === 'socio' ? 'SOCIO' : 'ALMA') + ': ' + x.t; }).join('\n');
  return out;
}
/* [[tema: tm1]] · [[tema: nuevo · Título]] · [[tema: tm1 · listo: el resultado]] fuera del texto. */
function temaSacarEtiqueta_(texto) {
  var tag = null;
  var limpio = String(texto || '').replace(/\[\[\s*tema\s*:?\s*([^\]]*?)\s*\]\]/gi, function (_, a) {
    var p = String(a).split(/\s*·\s*|\s+\|\s+/), id = String(p[0] || '').trim(), resto = p.slice(1).join(' · ').trim(), lm = /^(?:listo|cerrar|cerrado)\s*:\s*([\s\S]+)$/i.exec(resto);
    tag = /^nuevo$/i.test(id) ? { nuevo: true, titulo: resto } : { id: id, listo: lm ? lm[1].trim() : '' };
    return '';
  }).replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  return { texto: limpio, tag: tag };
}
/* Al cerrar el turno (chatTurnoCerrar_): el tema final, su último paso, su hilo, a quién se le escribió y, con «listo», el
   cierre. Devuelve el tema_id para las filas del turno ('' si no hay tema). */
function temaCerrarTurno_(adm, texto, resp, ag) {
  var sel = TEMA_ACT_; if (!adm || !sel || sel.email !== adm.email) return '';
  if (telbTurnoSuyo_(adm, resp, ag && ag.hechas)) return sel.id || '';   // lo de su iPhone queda en su chat: ni el hilo ni el título de un tema. Decisión 260 (docs/decisiones/260-alma-busca-en-tu-telefono.md)
  var tag = (ag && ag.tema) || null, fijo = TEMA_FIJOS_.indexOf(sel.por) >= 0, t = null, selId = sel.id || '', creado = false;
  /* Tras «es un tema nuevo» el pedido es el mensaje que lo precedió (con la aclaración), no solo «es un tema nuevo». */
  var yoTexto = sel.por === 'aclaracion' && sel.texto ? sel.texto : texto;
  /* Alma lo corrige con su etiqueta: otro tema. Un pedido que no nombra apartamento no va a un tema de apartamento (Juan,
     28-nov-2026: «siempre que hablamos de algún apartamento se menciona en el mensaje»). */
  if (tag && tag.id && !fijo) { var tg = temaLeer_(tag.id); if (tg && tg.admin === adm.email && !(sel.por === 'nuevo' && temaApto_(tg.apartamento))) t = tg; }
  if (!t && tag && tag.nuevo && !fijo) {
    if (sel.id && sel.por === 'nuevo') { t = temaLeer_(sel.id); if (t && tag.titulo) t.titulo = temaTitulo_(tag.titulo); }   // ya se creó en el turno (un encargo, un microproyecto)
    else t = temaCrear_(adm, { titulo: tag.titulo || texto, apartamento: temaAptoEnTexto_(tag.titulo + ' ' + texto) });
  }
  if (!t && sel.id) t = temaLeer_(sel.id);
  /* Un tema nuevo nace si hizo algo, si espera algo de Juan o si Alma lo marcó nuevo; una consulta suelta no abre tema. */
  var hizo = ((ag && ag.hechas) || []).some(function (h) { return h && !h.error && h.tipo !== 'consulta'; });
  /* Un tema nuevo que el código ya decidió (Juan dijo «nuevo», o nadie conoce a esa persona) nace siempre, con su título. */
  var decidido = fijo && sel.por !== 'personal';
  if (!t && sel.nuevo && (hizo || decidido || temaEspera_(resp) || (tag && tag.nuevo) || sel.tipo === 'personal')) { t = temaCrear_(adm, { titulo: (decidido ? sel.titulo : '') || (tag && tag.titulo) || sel.titulo || texto, apartamento: sel.apartamento, tipo: sel.tipo }); creado = true; }
  if (!t) return '';
  var propio = creado || (!!selId && t.id === selId);   // el tema que eligió el código (no el que Alma marcó con su etiqueta)
  sel.id = t.id; sel.nuevo = false;   // lo que el cierre del turno crea después (un pedido a Desarrollo) va a este mismo tema
  /* Un mensaje nuevo en un tema cerrado lo reabre, salvo el tema de un socio que este mismo turno cerró al contestarle con la
     respuesta de Juan (socioresponde.js). Decisión 017 (docs/decisiones/017-socios-siempre-respuesta.md). */
  var socioListo = typeof socioCerradoEnTurno_ === 'function' && socioCerradoEnTurno_(t.id);
  if (t.estado !== 'abierto' && !socioListo) { t.estado = 'abierto'; t.resultado = ''; t.cerrado = ''; }
  /* «Es un tema nuevo»: el pedido sale del tema donde había caído (su hilo y su espera), sin llevarse su apartamento. */
  if (sel.desde && sel.desde !== t.id) temaQuitarPedido_(sel.desde, sel.pedido);
  var excl = temaAptoCorregir_(t, sel, propio, texto);
  temaHiloSumar_(t, [{ d: 'yo', t: yoTexto }, { d: 'alma', t: resp }]);
  ((ag && ag.hechas) || []).forEach(function (h) { if (h && h.tel && !h.error) temaPersonaSumar_(t, h.nombre, h.tel); if (h && h.propiedad && !t.apartamento && temaApto_(h.propiedad) !== excl) t.apartamento = temaApto_(h.propiedad); });
  /* «alma»: Juan ya respondió al socio y falta escribirle; un turno que no pregunta nada no borra esa deuda (socioresponde.js). */
  var debeSocio = t.tipo === 'socio' && t.espera === 'alma' && t.estado === 'abierto';
  t.ultimo_paso = String(resp || '').replace(/\s+/g, ' ').trim().slice(0, 200); t.espera = temaEspera_(resp) || (debeSocio ? 'alma' : ''); t.actualizado = Date.now();
  if (tag && tag.listo && (!tag.id || tag.id === t.id)) temaCerrar_(t, tag.listo); else temaGuardar_(t);
  try { CacheService.getScriptCache().put(temaSeguidoClave_(adm.email), JSON.stringify({ id: t.id, ts: Date.now() }), TEMA_SEGUIDO_S_); } catch (e) {}   // el archivo que llegue después va aquí (temaSeguido_)
  return t.id;
}

/* El apartamento del tema (28-nov-2026): el de su código de reserva, el que Juan nombra o el que contesta («Es Ignacio 1205»)
   lo corrige, con su 📍 y su título, aunque el tema sea fijo. Un mensaje largo que solo menciona otro apartamento no cambia el
   de un tema que ya tiene uno. Con «es un tema nuevo» el apartamento que no dijo se va. Devuelve el apartamento que ya no
   puede volver por las herramientas del turno ('' si ninguno). */
function temaAptoCorregir_(t, sel, propio, texto) {
  var ya = temaApto_(t.apartamento), nuevo = propio && sel.apartamento && /^(reserva|apto|respuesta|aclaracion)$/.test(sel.por) ? temaApto_(sel.apartamento) : '';
  var excl = sel.excluirApto || '';
  if (!nuevo) { var enTx = temaAptoDeTexto_(texto); if (enTx && (!ya || socioNorm_(texto).split(' ').length <= TEMA_RESPUESTA_PAL_)) nuevo = temaApto_(enTx); }
  if (!nuevo && propio && sel.limpiarApto && ya) {
    t.apartamento = ''; excl = ya;
    if (socioNorm_(t.titulo).indexOf(socioNorm_(ya)) >= 0) t.titulo = temaTitulo_(sel.pedido || t.titulo);
    return excl;
  }
  if (!nuevo || socioNorm_(nuevo) === socioNorm_(ya)) return excl;
  if (ya && String(t.titulo || '').indexOf(ya) >= 0) t.titulo = String(t.titulo).replace(ya, nuevo);
  t.apartamento = nuevo;
  return ya || excl;
}
/* Saca del tema donde había caído el pedido que Juan dijo que es de un tema nuevo: su mensaje y la respuesta de Alma, y lo
   que esperaba (un «sí» que no es suyo). */
function temaQuitarPedido_(id, pedido) {
  var t = temaLeer_(id); if (!t || !pedido) return;
  var h = temaHilo_(t).slice(), i = -1;
  for (var k = h.length - 1; k >= 0; k--) if (h[k].d === 'yo' && h[k].t === pedido) { i = k; break; }
  if (i < 0) return;
  h.splice(i, h[i + 1] && h[i + 1].d === 'alma' ? 2 : 1);
  var alma = h.filter(function (x) { return x.d === 'alma'; }).pop();
  t.hilo = h; t.ultimo_paso = alma ? String(alma.t).slice(0, 200) : ''; t.espera = '';
  temaGuardar_(t);
}

/* Lo que terminó en segundo plano (#583 T2.4). El 16-nov el «sí, envíalo» se terminó por detrás (opProcesar_ con seguira,
   y vozSeguirPronto en retomar.js) y el tema nunca supo que ya había salido: siguió esperando «respuesta», el siguiente
   mensaje («pásame con Claudio») cayó ahí y el agente lo tomó como el sí. Ahora el resultado queda en el hilo («Ya salió: …»)
   y, si algo salió, la espera se limpia. Devuelve el tema_id ('' si no hay). */
function temaSumarResultado_(adm, id, r) {
  var t = id ? temaLeer_(id) : null; if (!t || !adm || t.admin !== adm.email) return '';
  r = r || {};
  var hechas = r.hechas || [], bien = hechas.filter(function (h) { return h && !h.error && h.tipo !== 'consulta'; }), malas = hechas.filter(function (h) { return h && h.error; });
  var res = telbTurnoSuyo_(adm, r.respuesta, hechas) ? '' : String(r.respuesta || '').replace(/\s+/g, ' ').trim(), corto = function (h) { return String(h.resumen || h.tipo || '').replace(/\s+/g, ' ').slice(0, 90); };
  var paso = r.fallo ? 'No se pudo terminar en segundo plano (' + String(r.fallo).slice(0, 100) + ')'
    : (bien.length ? 'Ya salió: ' + bien.slice(0, 3).map(corto).join(' · ') : 'Terminado en segundo plano') + (malas.length ? ' · no salió: ' + malas.slice(0, 2).map(corto).join(' · ') : '');
  var linea = paso + (res && !r.fallo ? ' — ' + res : '');
  temaHiloSumar_(t, [{ d: 'alma', t: linea }]);
  bien.forEach(function (h) { if (h.tel) temaPersonaSumar_(t, h.nombre, h.tel); if (h.propiedad && !t.apartamento) t.apartamento = temaApto_(h.propiedad); });
  t.ultimo_paso = linea.slice(0, 200); t.espera = bien.length || r.fallo ? '' : temaEspera_(res); t.actualizado = Date.now();
  if (t.estado !== 'abierto') { t.estado = 'abierto'; t.resultado = ''; t.cerrado = ''; }
  temaGuardar_(t);
  return t.id;
}

/* ── WhatsApp ── */
/* «📍 Narama 633 · socio: …» solo al administrador y solo si tiene más de un tema vivo (contando este). */
function temaEtiquetar_(wa, texto, id) {
  if (!id || /^📍/.test(String(texto || ''))) return texto;
  var adm = null; try { adm = adminPorTel_(wa); } catch (e) {}
  if (!adm) return texto;   // nunca a huéspedes, socios ni externos
  var t = temaLeer_(id); if (!t) return texto;
  var otros = temaAbiertos_(adm.email).filter(function (x) { return x.id !== t.id; }).length;
  return otros >= 1 ? '📍 ' + temaCorto_(t) + ': ' + texto : texto;
}
/* El id de Meta de lo que Alma mandó en ese tema: si Juan lo cita, el mensaje va a ese tema. */
function temaMsg_(id, msgId) {
  var t = temaLeer_(id); msgId = String(msgId || ''); if (!t || !msgId) return;
  var l = String(t.msgs || '').split(' ').filter(Boolean).concat([msgId]);
  t.msgs = l.slice(-TEMA_MSGS_).join(' ');
  try { temaHoja_().getRange(t.fila, TEMA_CAB_.indexOf('msgs') + 1).setValue(t.msgs); } catch (e) { console.error('temaMsg_: ' + e); }
}
/* El tema en las filas de ALMA_WHATSAPP (columna tema_id). filas: números de fila, o { wa } para el último mensaje entrante de ese número. */
function temaMarcarWA_(filas, id) {
  if (!id) return 0;
  var sh = hojaWA_(), col = WA_CAB_.indexOf('tema_id') + 1, n = 0;
  if (filas && filas.wa) {
    var last = sh.getLastRow(), desde = Math.max(2, last - 199), v = last >= 2 ? sh.getRange(desde, 1, last - desde + 1, WA_CAB_.length).getValues() : [], k = fin8_(filas.wa);
    for (var i = v.length - 1; i >= 0; i--) if (fin8_(v[i][1]) === k && v[i][3] === 'in') { if (!String(v[i][col - 1] || '')) { sh.getRange(desde + i, col).setValue(id); n++; } break; }
    return n;
  }
  (filas || []).forEach(function (f) { try { sh.getRange(f, col).setValue(id); n++; } catch (e) {} });
  return n;
}

/* ── Socios (#522 T3): la pregunta a Juan de parte de un socio vive en socioresponde.js (socioConsultaJuan_, Decisión 017) ── */
/* Juan responde una tarjeta que tiene tema: qué hacer con su respuesta (con un socio, escribirle y cerrar al resolverse). */
function temaNotaTarjeta_(id) {
  var t = temaLeer_(id); if (!t || t.tipo !== 'socio') return '';
  var p = (t.personas || []).filter(function (x) { return x.t; })[0], a = temaApto_(t.apartamento);
  return '\nEs el pedido de un socio (tema ' + t.id + (a ? ', socio de ' + a : '') + (p ? ', +' + p.t : '') + '). El socio espera: con lo que dice Juan, vuelve con el socio y respóndele con escribir_a_equipo' +
    (a ? ' (persona «socio de ' + a + '»' + (p ? ', numero +' + p.t : '') + ')' : '') + ' y, cuando quede resuelto, cierra con [[tema: ' + t.id + ' · listo: <resultado>]].';
}
/* Juan tocó «Ya está» en la tarjeta: cierra el tema que nació de ella (o el del socio), con ese resultado. */
function temaTarjetaResuelta_(x) {
  var id = String((x && x.tema_id) || ''); if (!id) return;
  var t = temaLeer_(id); if (!t) return;
  if ((t.origen === 'pendiente' && String(t.origen_id) === String(x.id)) || t.tipo === 'socio') temaCerrar_(t, 'Juan lo dio por resuelto en el Centro de mando: ' + String(x.titulo || '').slice(0, 120));
}

/* ── Una sola vez (TEMAS_V1): los encargos, microproyectos y tarjetas abiertos de antes se ligan a un tema ── */
var TEMAS_V1_TOPE_ = 40;
function temasMigrar_() {
  var P = PropertiesService.getScriptProperties(); if (P.getProperty('TEMAS_V1')) return { hecho: true, ligados: 0 };
  var n = 0, ahora = Date.now(), tope = function () { return n >= TEMAS_V1_TOPE_; };
  var porMail = function (email) { return adminPorEmail_(email) || { email: email }; };
  /* Encargos abiertos (14 días, como «lo que pediste y sigue abierto»). */
  var shE = hojaEnc_(), nE = shE.getLastRow(), cE = ENC_CAB_.indexOf('tema_id');
  if (nE >= 2) shE.getRange(2, 1, nE - 1, ENC_CAB_.length).getValues().forEach(function (r, i) {
    if (tope() || String(r[7]) !== 'abierto' || String(r[cE] || '') || ahora - new Date(r[1]).getTime() > 14 * 86400000) return;
    var t = temaCrear_(porMail(String(r[2])), { tipo: 'encargo', titulo: 'Encargo · ' + String(r[4] || ''), personas: [{ n: String(r[4] || ''), t: normTel_(r[5]) }], origen: 'encargo', origen_id: String(r[0]), ultimo_paso: String(r[6] || '').slice(0, 200) });
    shE.getRange(i + 2, cE + 1).setValue(t.id); n++;
  });
  /* Microproyectos sin terminar. */
  microFilas_().forEach(function (m) {
    if (tope() || m.tema_id || [MICRO_ESTADOS_.unido, MICRO_ESTADOS_.cerrado].indexOf(m.estado) >= 0) return;
    var t = temaCrear_(porMail(m.quien), { tipo: 'micro', titulo: m.nombre, origen: 'micro', origen_id: m.id, ultimo_paso: m.estado });
    microHoja_().getRange(m.fila, MICRO_CAB_.indexOf('tema_id') + 1).setValue(t.id); n++;
  });
  /* Tarjetas de Pendientes que esperan a Juan. */
  pendFilas_().forEach(function (x) {
    if (tope() || x.tema_id || x.tipo !== 'atencion' || !pendVivo_(x, ahora)) return;
    var t = temaCrear_(porMail(String(x.email)), { tipo: 'pendiente', titulo: x.titulo, origen: 'pendiente', origen_id: String(x.id), ultimo_paso: String(x.resumen || '').slice(0, 200) });
    hojaPend_().getRange(x.fila, PEND_CAB_.indexOf('tema_id') + 1).setValue(t.id); n++;
  });
  if (!tope()) P.setProperty('TEMAS_V1', new Date().toISOString() + ' · ' + n + ' ligados en la última pasada');
  return { hecho: !tope(), ligados: n };
}

/* ── Una sola vez (TEMAS_V2, #583 T2): los nombres viejos se limpian con la misma función ──
   «Juan pregunta cómo estamos con» → «Cupos de Google». Un microproyecto toma su nombre limpio o, si no se lee, el de lo
   que pidió Juan; su tema toma ese mismo nombre (un solo nombre para el anillo, el microproyecto y el chat). Un tema suelto
   toma su título limpio o, si no se lee, el de su primer mensaje. Solo escribe lo que cambia; se repite hasta terminar. */
var TEMAS_V2_TOPE_ = 60;
function temasRenombrar_() {
  var P = PropertiesService.getScriptProperties(); if (P.getProperty('TEMAS_V2')) return { hecho: true, temas: 0, micros: 0 };
  var n = 0, nT = 0, nM = 0, tope = function () { return n >= TEMAS_V2_TOPE_; };
  var mejor = function (fn, fuentes) { for (var i = 0; i < fuentes.length; i++) { var x = fn(fuentes[i]); if (temaLegible_(x)) return x; } return ''; };
  var porTema = {};
  microFilas_().forEach(function (m) {
    var pidio = String(((m.ajustes || []).filter(function (a) { return a.de !== 'claude'; })[0] || {}).texto || '');
    var nuevo = mejor(microNombre_, [m.nombre, pidio]) || m.nombre;
    if (nuevo !== m.nombre && !tope()) { microHoja_().getRange(m.fila, MICRO_CAB_.indexOf('nombre') + 1).setValue(celdaSegura_(nuevo)); m.nombre = nuevo; n++; nM++; }
    if (m.tema_id) porTema[m.tema_id] = { nombre: m.nombre, pidio: pidio };
  });
  TEMA_MEMO_ = null;
  temaFilas_().forEach(function (t) {
    if (tope() || t.tipo === 'socio') return;
    var mi = porTema[t.id], primero = mi ? '' : String((temaHilo_(t).filter(function (h) { return h.d === 'yo'; })[0] || {}).t || '');
    var nuevo = mi && (t.tipo === 'micro' || t.origen === 'micro' || !temaLegible_(t.titulo)) && temaLegible_(mi.nombre) ? mi.nombre
      : mejor(temaTitulo_, [t.titulo].concat(mi ? [mi.nombre, mi.pidio] : [primero])) || t.titulo;
    if (nuevo === t.titulo) return;
    temaHoja_().getRange(t.fila, TEMA_CAB_.indexOf('titulo') + 1).setValue(celdaTexto_(nuevo)); t.titulo = nuevo; n++; nT++;
  });
  if (!tope()) P.setProperty('TEMAS_V2', new Date().toISOString() + ' · ' + nT + ' temas y ' + nM + ' microproyectos renombrados en la última pasada');
  return { hecho: !tope(), temas: nT, micros: nM };
}

/* ── Robot: ver los temas y separar un hilo que cayó en el tema equivocado (27-nov-2026) ──
   temas_ver { n?, id? }: los últimos temas del principal (con id, su hilo). Solo lectura.
   tema_separar { de, titulo, desde, hasta?, buscar?: [palabras], sin_tema?, aplicar? }: lo de ese tema entre desde y hasta
   (o que nombra una de las palabras) pasa a un tema nuevo con ese título: su hilo, sus personas, sus mensajes de Meta (los
   que Alma mandó en la ventana, aunque su fila no lleve tema) y el tema_id de sus filas en ALMA_OPERATIVO y ALMA_WHATSAPP.
   Con «sin_tema: true» también las filas del principal sin tema en la ventana (el pedido y la pregunta «¿A o B?» no
   llevan tema). Sin «aplicar: true» solo dice qué movería. Nada sale a nadie. */
function temaTsMs_(v) { var n = v instanceof Date ? v.getTime() : typeof v === 'number' ? v : Date.parse(String(v || '')); return isNaN(n) ? 0 : n; }
function temasVerRobot_(b) {
  var jefe = chatPrincipal_(); if (!jefe) return { ok: false, error: 'sin principal' };
  TEMA_MEMO_ = null;
  var l = temaFilas_().filter(function (t) { return t.admin === jefe.email; }).sort(function (a, z) { return z.actualizado - a.actualizado; });
  var ver = function (t, hilo) {
    var o = { id: t.id, titulo: t.titulo, apartamento: t.apartamento, tipo: t.tipo, estado: t.estado, actualizado: new Date(t.actualizado).toISOString(), ultimo_paso: String(t.ultimo_paso || '').slice(0, 200), espera: t.espera,
      personas: (t.personas || []).map(function (p) { return { n: p.n, t: p.t ? '…' + String(p.t).slice(-4) : '' }; }), msgs: String(t.msgs || '').split(' ').filter(Boolean).length };
    if (hilo) o.hilo = temaHilo_(t).map(function (x) { return { d: x.d, ts: x.ts ? new Date(x.ts).toISOString() : '', t: String(x.t || '').slice(0, 240) }; });
    return o;
  };
  if (b && b.id) { var t = temaLeer_(b.id); return t && t.admin === jefe.email ? { ok: true, tema: ver(t, true) } : { ok: false, error: 'no existe' }; }
  return { ok: true, temas: l.slice(0, Math.min(40, Number(b && b.n) || 10)).map(function (t) { return ver(t, false); }) };
}
function temaSepararRobot_(b) {
  b = b || {};
  var jefe = chatPrincipal_(); if (!jefe) return { ok: false, error: 'sin principal' };
  TEMA_MEMO_ = null;
  var t = temaLeer_(b.de); if (!t || t.admin !== jefe.email) return { ok: false, error: 'el tema «de» no existe' };
  var titulo = String(b.titulo || '').trim(); if (!temaLegible_(titulo)) return { ok: false, error: 'falta un título legible (2 palabras o más)' };
  var d0 = temaTsMs_(b.desde), d1 = b.hasta ? temaTsMs_(b.hasta) : Date.now();
  if (!d0 || !(d1 > d0) || d1 - d0 > 24 * 3600000 || Date.now() - d0 > 7 * 86400000) return { ok: false, error: 'desde/hasta: una ventana de hasta 24 h dentro de los últimos 7 días' };
  var pal = [].concat(b.buscar || []).map(socioNorm_).filter(function (w) { return w.length >= 3; });
  var es = function (ms, txt) { return (ms >= d0 && ms <= d1) || (pal.length && pal.some(function (w) { return (' ' + socioNorm_(txt) + ' ').indexOf(' ' + w + ' ') >= 0; })); };
  var hilo = temaHilo_(t), hMover = hilo.filter(function (x) { return es(Number(x.ts) || 0, x.t); }), hQueda = hilo.filter(function (x) { return hMover.indexOf(x) < 0; });
  var pMover = (t.personas || []).filter(function (p) { return pal.length && pal.some(function (w) { return (' ' + socioNorm_(p.n) + ' ').indexOf(' ' + w + ' ') >= 0; }); });
  var msgsT = String(t.msgs || '').split(' ').filter(Boolean), tels = [];
  try { tels = ((adminPorEmail_(t.admin) || {}).tels || []).map(fin8_).filter(Boolean); } catch (e) {}
  var filas = function (sh, cab, colTexto, suya) {
    var n = sh.getLastRow(); if (n < 2) return [];
    var desde = Math.max(2, n - 399), cT = cab.indexOf('tema_id'), cM = cab.indexOf('msg_id'), out = [];
    var v = sh.getRange(desde, 1, n - desde + 1, cab.length).getValues();
    /* Lo de su iPhone se mueve con su tema, pero su texto no sale en el plan. Decisión 260 (docs/decisiones/260-alma-busca-en-tu-telefono.md) */
    var ver = cab === OP_CAB_ ? telbSinHallado_(v.map(function (r, i) { return { i: i, usuario: r[1], de: r[3], acciones: r[6] }; })).reduce(function (o, x) { o[x.i] = 1; return o; }, {}) : null;
    v.forEach(function (r, i) {
      var ms = temaTsMs_(r[0]), en = ms >= d0 && ms <= d1, tm = String(r[cT] || ''), msg = cM >= 0 ? String(r[cM] || '') : '';
      var va = (tm === t.id && es(ms, r[colTexto])) || (en && !tm && ((msg && msgsT.indexOf(msg) >= 0) || (b.sin_tema && suya(r))));
      if (va) out.push({ fila: desde + i, msg: msg, texto: ver && !ver[i] ? '(de su iPhone)' : String(r[colTexto] || '').replace(/\s+/g, ' ').slice(0, 80) });
    });
    return out;
  };
  var shO = hojaOp_(), shW = hojaWA_();
  var fO = filas(shO, OP_CAB_, OP_CAB_.indexOf('texto'), function (r) { return String(r[OP_CAB_.indexOf('usuario')]) === t.admin; });
  var fW = filas(shW, WA_CAB_, WA_CAB_.indexOf('texto'), function (r) { return tels.indexOf(fin8_(r[WA_CAB_.indexOf('wa')])) >= 0; });
  var mMover = fW.map(function (x) { return x.msg; }).filter(function (m) { return m && msgsT.indexOf(m) >= 0; });
  var plan = { de: { id: t.id, titulo: t.titulo }, titulo: titulo, hilo: hMover.map(function (x) { return x.d + ': ' + String(x.t).slice(0, 80); }), personas: pMover.map(function (p) { return p.n; }), operativo: fO.map(function (x) { return x.texto; }), whatsapp: fW.map(function (x) { return x.texto; }), msgs: mMover.length };
  if (!b.aplicar) return { ok: true, aplicado: false, plan: plan };
  if (!hMover.length && !fO.length && !fW.length) return { ok: false, error: 'nada que mover', plan: plan };
  var ultAlma = function (h) { var a = h.filter(function (x) { return x.d === 'alma'; }).pop(); return a ? String(a.t) : ''; };
  var nt = temaCrear_(jefe, { titulo: titulo, apartamento: temaAptoEnTexto_(titulo), personas: pMover, origen: 'separado', origen_id: t.id, ultimo_paso: ultAlma(hMover).slice(0, 200) });
  nt.hilo = hMover; nt.msgs = mMover.join(' '); nt.actualizado = Math.max.apply(null, [nt.creado].concat(hMover.map(function (x) { return Number(x.ts) || 0; })));
  temaGuardar_(nt);
  t.hilo = hQueda; t.personas = (t.personas || []).filter(function (p) { return pMover.indexOf(p) < 0; }); t.msgs = msgsT.filter(function (m) { return mMover.indexOf(m) < 0; }).join(' ');
  /* Lo que queda ya no espera nada: una espera vieja atraería un «sí» que no es suyo. */
  t.ultimo_paso = ultAlma(hQueda).replace(/\s+/g, ' ').slice(0, 200); t.espera = '';
  temaGuardar_(t);
  fO.forEach(function (x) { shO.getRange(x.fila, OP_CAB_.indexOf('tema_id') + 1).setValue(nt.id); });
  fW.forEach(function (x) { shW.getRange(x.fila, WA_CAB_.indexOf('tema_id') + 1).setValue(nt.id); });
  return { ok: true, aplicado: true, nuevo: { id: nt.id, titulo: nt.titulo }, plan: plan };
}

/* ── Robot: temas_salud { dias? } (#1102 T1): ¿cuánto de lo que habla el principal queda sin tema? Solo lectura y solo
   números, sin textos ni teléfonos. Por canal: sus filas de ALMA_OPERATIVO en los últimos días (1 a 7) con tema y sin tema
   (sin_tema_suyas: lo que él escribió). material: sus turnos de solo material (temaSoloMaterial_), cuántos fueron a un tema
   nuevo (el tema nació con ese turno), cuántos al tema de su turno anterior (hasta 10 min antes) y cuántos sin tema. */
function temasSaludRobot_(b) {
  var jefe = chatPrincipal_(); if (!jefe) return { ok: false, error: 'sin principal' };
  var dias = Math.max(1, Math.min(7, Math.floor(Number(b && b.dias) || 7))), desde = Date.now() - dias * 86400000;
  var sh = hojaOp_(), n = sh.getLastRow(), cU = OP_CAB_.indexOf('usuario'), cD = OP_CAB_.indexOf('de'), cC = OP_CAB_.indexOf('canal'), cX = OP_CAB_.indexOf('texto'), cT = OP_CAB_.indexOf('tema_id');
  var filas = [], fin = n;
  /* De la cola hacia atrás, de 500 en 500, hasta pasar la ventana (tope: 6000 filas). */
  while (fin >= 2 && n - fin < 6000) {
    var ini = Math.max(2, fin - 499), v = sh.getRange(ini, 1, fin - ini + 1, OP_CAB_.length).getValues(), viejo = false;
    for (var i = v.length - 1; i >= 0; i--) {
      var ms = temaTsMs_(v[i][0]); if (ms && ms < desde) { viejo = true; break; }
      if (String(v[i][cU]) === jefe.email) filas.push({ ms: ms, de: String(v[i][cD]), canal: String(v[i][cC] || 'sin canal'), texto: String(v[i][cX] || ''), tema: String(v[i][cT] || '') });
    }
    if (viejo) break;
    fin = ini - 1;
  }
  filas.reverse();
  TEMA_MEMO_ = null;
  var creado = {}; temaFilas_().forEach(function (t) { creado[t.id] = t.creado; });
  var canales = {}, mat = { turnos: 0, tema_nuevo: 0, mismo_tema_anterior: 0, otro_tema_anterior: 0, sin_tema: 0 }, visto = {}, previo = null;
  filas.forEach(function (f) {
    var c = canales[f.canal] = canales[f.canal] || { filas: 0, con_tema: 0, sin_tema: 0, sin_tema_suyas: 0 };
    c.filas++; if (f.tema) c.con_tema++; else { c.sin_tema++; if (f.de === 'yo') c.sin_tema_suyas++; }
    if (f.de === 'yo') {
      if (temaSoloMaterial_(f.texto)) {
        mat.turnos++;
        if (!f.tema) mat.sin_tema++;
        /* Nuevo: su tema nació con este turno (hasta 1 min antes y 10 después) y no tenía filas antes en la ventana. */
        else if (!visto[f.tema] && creado[f.tema] && creado[f.tema] >= f.ms - 60000 && creado[f.tema] <= f.ms + TEMA_SEGUIDO_S_ * 1000) mat.tema_nuevo++;
        if (f.tema && previo && previo.tema && f.ms - previo.ms <= TEMA_SEGUIDO_S_ * 1000) { if (previo.tema === f.tema) mat.mismo_tema_anterior++; else mat.otro_tema_anterior++; }
      }
      previo = f;
    }
    if (f.tema) visto[f.tema] = 1;
  });
  return { ok: true, dias: dias, desde: new Date(desde).toISOString(), filas: filas.length, por_canal: canales, material: mat };
}
