/* ═══ LO DE HOY EN EL TELÉFONO (Juan, 22-dic-2026) ═══════════════════════════════════════════════════════════
   Alma con su propio cerebro en el iPhone y el iPad contesta sin internet con lo que el teléfono ya tiene guardado. Esto es
   lo que se guarda: UNA respuesta chica y ya resumida, que la app cifra (contrato: docs/specs/hojita-sin-internet.md).
   Acción «hojita» con la sesión del que pide:
     { hash?, solo? }   → { ok, hash, hecho_a, borrar_h, partes: { agenda, casas, reservas, … } } o { ok, sin_cambios, hash, hecho_a }
     { que: 'accesos' } → otra respuesta, nunca dentro de esta: hojitaaccesos.js
   · Sin internet y sin IA: sale de las hojas y la caché que el Hub ya tiene.
   · Lista PERMITIDA de campos (HOJITA_PARTES_): lo que no está escrito ahí no sale, aunque la fuente lo traiga.
   · Conversaciones: NADA de lo que escribió un huésped. Va un tema de lista cerrada, el estado, la fecha y, si está, la frase
     que la pasada de cada hora (momentos.js, HOJITA_RESUMEN) guardó sin números ni claves; hojitaResumenOk_ la rechaza entera
     si trae algo raro. El texto de trabajo (proyectos, decisiones, pedidos, notas, agenda) pasa por hojitaLimpio_.
   · Cada parte lleva su hora y su error: si una falla, las demás salen, la app conserva la suya y vuelve a pedir solo esa (solo).
   · Solo el administrador principal con sesión. De fábrica, apagada: HOJITA_SIN_INTERNET = 1 en Ajustes › Voz y modos la enciende.
   · En la caché del Hub solo queda la huella (hash) 10 minutos, nunca el texto.
   Decisión 173 (docs/decisiones/173-lo-de-hoy-en-el-telefono.md) · Prueba: .github/hojita.js */
var HOJITA_V_ = 1;
var HOJITA_TOPE_ = 60000;        // bytes de toda la respuesta; los topes de cada parte suman menos
var HOJITA_CACHE_S_ = 600;       // la huella: con la misma, «sin cambios» sin leer ninguna hoja
var HOJITA_POR_HORA_ = 12;       // cuántas veces por hora se arma; un «sin cambios» de la caché no cuenta
var HOJITA_BORRAR_H_ = 72;       // sin refrescarse en este tiempo, la app borra la copia
var HOJITA_SEMANA_ = 7, HOJITA_SALIDAS_ = 2, HOJITA_CONV_DIAS_ = 7, HOJITA_TERMINADO_DIAS_ = 7;
/* n: cuántas cosas · b: bytes · vale_h: hasta cuándo la app la dice como de hoy (después, «esto es de ayer a las 5»).
   Tipos: tNN texto libre limpio de NN letras · casa · pila (nombre de pila) · tema (de
   HOJITA_TEMAS_) · resumen (hojitaResumenOk_) · dia · ts · num · si · clave · canal · opciones. */
var HOJITA_PARTES_ = {
  agenda: { n: 40, b: 6000, vale_h: 24, campos: { titulo: 't80', inicio: 'ts', fin: 'ts', todo_dia: 'si', lugar: 't120' } },
  casas: { n: 120, b: 5000, vale_h: 168, campos: { casa: 'casa', zona: 'casa' } },
  reservas: { n: 120, b: 13000, vale_h: 24, campos: { casa: 'casa', huesped: 'pila', llegada: 'dia', salida: 'dia', personas: 'num', canal: 'canal' } },
  salidas: { n: 60, b: 4000, vale_h: 24, campos: { casa: 'casa', huesped: 'pila', llegada: 'dia', salida: 'dia', personas: 'num', canal: 'canal' } },
  conversaciones: { n: 40, b: 11500, vale_h: 12, campos: { nombre: 'pila', tipo: 'clave', casa: 'casa', canal: 'canal', tema: 'tema', necesita: 'si', estado: 'clave', fecha: 'ts', resumen: 'resumen' } },
  proyectos: { n: 40, b: 8000, vale_h: 24, campos: { nombre: 't90', ruta: 't60', estado: 't30', falta: 't160', espera: 't20', fecha: 'ts' } },
  terminados: { n: 10, b: 1500, vale_h: 24, campos: { nombre: 't90', ruta: 't60', estado: 't30', fecha: 'ts' } },
  decisiones: { n: 15, b: 3500, vale_h: 12, campos: { proyecto: 't90', pregunta: 't200', opciones: 'opciones', recomendada: 't80', fecha: 'ts' } },
  pedidos: { n: 10, b: 2500, vale_h: 24, campos: { pedido: 't90', estado: 't30', resultado: 't160', fecha: 'ts' } },
  notas: { n: 20, b: 2500, vale_h: 72, campos: { titulo: 't80', tema: 't40', estado: 'clave' } }
};
var HOJITA_CANALES_ = ['airbnb', 'booking', 'vrbo', 'expedia', 'directa', 'whatsapp', 'instagram', 'messenger'];

/* ── Las conversaciones: tema de lista cerrada y frase de la pasada ── */
/* Lo único que sale es la etiqueta de la izquierda, nunca lo que coincidió. El primero que coincide gana. */
var HOJITA_TEMAS_ = [
  ['Wifi o internet', /wi ?-?fi|internet|router|\bred\b/], ['Entrar al apartamento', /codigo|\bclaves?\b|puerta|cerradura|\bllaves?\b|\bentrar|acceso|\babr[ei]|\b(?:door|code|key|lock|access)\b/],
  ['Algo no funciona', /no (?:funciona|sirve|enciende|sale|hay)|\brot[oa]|fuga|averi|dan(?:o|ad)|reparar|mantenimiento|\bbroken|not working|leak/], ['Limpieza o ropa de cama', /limpi|toalla|sabana|basura|suci|\btowel|\bclean/],
  ['Cancelación o reembolso', /cancel|reembols|devoluci|refund/], ['Cambio de fechas', /cambi\w* (?:de |la |las )?(?:fecha|reserva)|extender|extension|mas noches|noche(?:s)? extra|extend/],
  ['Pago o factura', /factura|\bpag[oa]|cobr|recibo|deposito|invoice|payment/], ['Estacionamiento', /parque[oa]|estacion|garaje|garage|parking/],
  ['Llegada o salida', /check|llega|salida|\bsalir|temprano|\btarde|\bhora|equipaje|maleta|arriv|luggage|\blate\b|\bearly\b/], ['Ruido o queja', /ruido|queja|molest|vecin|noise|complain/],
  ['Reseña', /resena|review|calificac/], ['Precio o disponibilidad', /precio|descuento|disponib|cuanto|tarifa|price|availab|discount/],
  ['Ubicación o recomendaciones', /ubicaci|direccion|donde|restaurante|recomend|\btaxi|\buber|address|location|where/], ['Agradece', /gracias|agradec|thank/]
];
function hojitaPlano_(t) { return String(t == null ? '' : t).normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF\uFE0F]/g, ''); }
function hojitaTema_(t) { var p = hojitaPlano_(t); for (var i = 0; i < HOJITA_TEMAS_.length; i++) if (HOJITA_TEMAS_[i][1].test(p)) return HOJITA_TEMAS_[i][0]; return 'Otro tema'; }
var HOJITA_NUM_ = '(?:cero|una?|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieci\\w+|veinti?\\w*|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien(?:to)?|\\w*cientos|mil|zero|one|two|three|four|five|six|seven|eight|nine|ten|\\w+teen|\\w+ty|hundred|thousand)';
var HOJITA_NUMS_RX_ = new RegExp('\\b' + HOJITA_NUM_ + '(?:\\s*(?:[,.\\-]|\\by\\b|\\band\\b)?\\s*)' + HOJITA_NUM_ + '\\b');
/* La frase de la pasada, o '' si trae cualquier cosa que no debería: se rechaza ENTERA, nunca se tacha un pedazo. Pura. */
function hojitaResumenOk_(t) {
  var s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(), p = hojitaPlano_(s);
  if (s.length < 8 || s.length > 120) return '';
  if (/[\p{Nd}\p{Nl}\p{No}\u20E3\u{1F51F}\u{1F522}]/u.test(s) || /\d/.test(p) || HOJITA_NUMS_RX_.test(p)) return '';
  if (/[@#*_\\/<>{}\[\]"«»“”|=:]|\bwww\b|https?|\.\w{2,}/.test(p)) return '';
  if (/clave|codig|\bcodes?\b|\bcod\b|\bpsw|\bpw\b|\bpass|passw|contrasen|\bpin\b|\bred\b|\bredes\b|wi ?-?fi|\bwlan|\bssid|router|internet|network|\bpalabra|\bsecret|\bentran? con\b|\bentrar con\b|\babr(?:en?|ir) con\b|cerradura|candado|\bllave|\bkey|token/.test(p)) return '';
  /* Una mayúscula después de la primera palabra es un nombre propio: el de una persona, una red o una clave. */
  if (/[\p{L}]\p{Lu}/u.test(s) || s.split(' ').slice(1).some(function (w) { return /^\P{L}*\p{Lu}/u.test(w); })) return '';
  return s;
}
/* ¿La frase repite 3 palabras seguidas de lo que escribió la persona? «gato azul verde» puede ser una clave sin que nada lo
   diga. No cuenta si las 3 son de esta lista: «la hora de llegada» se dice igual sin copiar a nadie. Pura. */
var HOJITA_COMUNES_ = ' a al ante con de del desde el en es esta este hasta hay la las le les lo los mas me mi no o para pero por que se si sin su sus te tiene un una y ya ' +
  'antes despues hoy manana noche noches dia dias semana hora horas fecha fechas tarde temprano llegada llegar salida salir check in out reserva estancia estadia cambio cambiar ' +
  'apartamento casa persona personas gracias puede quiere necesita pide pregunta the of to for and is at i you my we it on ';
function hojitaCopia_(frase, textos) {
  var pal = function (t) { return hojitaPlano_(t).match(/[\p{L}\p{N}]+/gu) || []; }, f = pal(frase), dichos = (textos || []).map(function (t) { return ' ' + pal(t).join(' ') + ' '; });
  for (var i = 0; i + 3 <= f.length; i++) {
    var tres = f.slice(i, i + 3);
    if (tres.every(function (w) { return HOJITA_COMUNES_.indexOf(' ' + w + ' ') >= 0; })) continue;
    if (dichos.some(function (d) { return d.indexOf(' ' + tres.join(' ') + ' ') >= 0; })) return true;
  }
  return false;
}

/* ── El filtro del texto de trabajo (proyectos, decisiones, pedidos, notas y agenda) ── */
var HOJITA_QUITADO_ = '[quitado]';
var HOJITA_AVISO_ = 'Habla de un código o una clave: se ve con internet.';
/* Frases de trabajo de todos los días: aquí «código» es el del programa. Lista corta y fija; solo
   valen si la frase termina ahí o sigue con una palabra normal, nunca si después viene un valor. */
var HOJITA_NORMALES_RX_ = /\b(?:(?:revis(?:ar|ion de|e|o)|escribir|limpiar|subir|arreglar|probar|unir) (?:el )?codigo(?: (?:del hub|de la app|fuente|muerto|repetido))?|(?:el )?codigo (?:del hub|de la app|fuente|muerto|repetido|abierto)|claude code|palabras? claves?|puntos? claves?)(?=\s*(?:$|[.,;!?)]|(?:y|antes|para que|cuando|sin|que)\b))/g;
/* Una frase que nombra un secreto sale entera, y la que sigue también: «la clave es gatoazul» no tiene números que tachar. */
var HOJITA_SECRETO_RX_ = /codigo|\bcodes?\b|\bcod\b|\bpsw\w*|\bclaves?\b|contrasen|\bcontra\s*(?:es|:)|passw|passcode|\bpass\b|\bpin\b|wi ?-?fi\b|\bssid\b|nombre de (?:la )?red|\b(?:red|internet)\s*(?:es\b|son\b|:|=|se llama)|\b(?:abre|entra)n? con\b|cerradura|candado|lockbox|keybox|caja (?:de llaves|fuerte)|combinacion|\btoken|credencial|llave (?:digital|de acceso|quitada)|api ?key/;
/* Estas palabras son normales; con 3 números o más al lado, no. */
var HOJITA_ENTRAR_RX_ = /puerta|porton|garita|acceso|\bentra|ingres|\babr[eai]|\bmarc[aoe]|teclea|digita|presion|alarma|\bdoor|\bgate\b|\bkey|keypad|unlock|\block\b|access|\benter|\bdial|\bpress|tarjeta|\bcard\b|\bvisa\b|mastercard|\bcvv|\bdpi\b|pasaporte|passport|cedula|\bnit\b|cuenta/;
var HOJITA_TRES_RX_ = /\d(?:[\s.\-]?\d){2,}/;
var HOJITA_CIFRA_ = '(?:cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|zero|one|two|three|four|five|six|seven|eight|nine)';
var HOJITA_CIFRAS_RX_ = new RegExp('\\b' + HOJITA_CIFRA_ + '(?:[\\s,.\\-]+' + HOJITA_CIFRA_ + '){2,}\\b', 'gi');

/* Los bytes en UTF-8, sin fallar con un emoji partido. */
function hojitaBytes_(s) {
  s = String(s); var n = 0;
  for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); n += c < 128 ? 1 : c < 2048 ? 2 : c >= 0xD800 && c <= 0xDFFF ? 2 : 3; }
  return n;
}
function hojitaCorto_(t, n) {
  if (t.length > n) { t = t.slice(0, n - 1); var c = t.charCodeAt(t.length - 1); if (c >= 0xD800 && c <= 0xDBFF) t = t.slice(0, -1); t = t.trim() + '…'; }
  return t;
}
/* ¿Existe ese día? «4821-12-99» tiene forma de fecha y no lo es. */
function hojitaFechaReal_(a, m, d) { a = +a; m = +m; d = +d; var x = new Date(Date.UTC(a, m - 1, d)); return a >= 2020 && a <= 2039 && x.getUTCMonth() === m - 1 && x.getUTCDate() === d; }
/* Texto de trabajo → sin códigos, claves, teléfonos, correos, enlaces, documentos, tarjetas ni montos. Pura. */
function hojitaLimpio_(t, n) {
  var s = String(t == null ? '' : t).normalize('NFKC').replace(/[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF\uFE0F\u20E3]/g, '').replace(/[\uE000-\uF8FF]/g, '')
    .replace(/\p{Nd}/gu, function (c) { if (/\d/.test(c)) return c; var z = c.codePointAt(0); while (/\p{Nd}/u.test(String.fromCodePoint(z - 1)) && c.codePointAt(0) - z < 9) z--; return String(c.codePointAt(0) - z); })
    .replace(/\s+/g, ' ').trim().slice(0, 4000);
  if (!s) return '';
  s = secretosTexto_(s)
    .replace(/\S+@\S+/g, HOJITA_QUITADO_).replace(/\S+\s*(?:\(at\)|\[at\]|\barroba\b)\s*\S+/gi, HOJITA_QUITADO_)
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, HOJITA_QUITADO_).replace(/\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|app|io|me|gt|es|ly|co|test)\b(?:\/\S*)?/gi, HOJITA_QUITADO_)
    .replace(/\b(?:HM[A-Z0-9]{6,10}|HOST-\w+)\b/g, HOJITA_QUITADO_)
    .replace(/(?:US\$|\$|€|£|\b(?:GTQ|USD|EUR|Q))\s?\d[\d.,]*/gi, HOJITA_QUITADO_).replace(/\d[\d.,]*\s?(?:€|\$|(?:quetzal|d[oó]lar|euro)(?:es)?s?\b|(?:usd|gtq|eur)\b)/gi, HOJITA_QUITADO_);
  /* Se apartan las fechas de verdad, las horas y el número de un PR, un issue o una Decisión: no son un código. */
  var fijos = [], aparta = function (m) { fijos.push(m); return '\uE000' + String.fromCharCode(0xE100 + fijos.length - 1); };
  s = s.replace(/\b(\d{4})-(\d\d)-(\d\d)\b/g, function (m, a, b, c) { return hojitaFechaReal_(a, b, c) ? aparta(m) : m; })
    .replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g, function (m, a, b, c) { return hojitaFechaReal_(c, b, a) ? aparta(m) : m; })
    .replace(/\b(?:[01]?\d|2[0-3]):[0-5]\d\b/g, aparta)
    .replace(/\b(?:PR|issue|Decisi[oó]n)\s?#?\d{1,5}\b(?![\s.\-]?\d)/gi, aparta);
  s = s.replace(/\+?\(?\d(?:[\s().\-\u2010-\u2015\/_]{0,3}\d){6,}/g, HOJITA_QUITADO_)
    .replace(/\d{4,}/g, function (m) { return /^20[23]\d$/.test(m) ? m : HOJITA_QUITADO_; })   // un «usa 4821» sin decir de qué es también sale
    .replace(/\d+(?:[\s.\-\u2010-\u2015]\d+)+/g, function (m) { return m.replace(/\D/g, '').length >= 3 ? HOJITA_QUITADO_ : m; })   // «48 21», «4 8 2 1», «4-8-2»
    .replace(/(\b(?:es|son)\s*|[:=]\s*)\d{3,}/gi, function (m, a) { return a + HOJITA_QUITADO_; })
    .replace(/[#*]\s?\d{3,}[#*]?|\d{3,}\s?[#*]/g, HOJITA_QUITADO_).replace(HOJITA_CIFRAS_RX_, HOJITA_QUITADO_)
    .replace(/[\p{L}\d!@$%&*_]{8,}/gu, function (m) { return /\d/.test(m) && /\p{L}/u.test(m) ? HOJITA_QUITADO_ : m; });
  var tras = false, hubo = false, out = [];
  s.replace(/([.!?;])\s+/g, '$1\n').split('\n').forEach(function (f) {
    var p = hojitaPlano_(f).replace(HOJITA_NORMALES_RX_, ' '), malo = HOJITA_SECRETO_RX_.test(p) || (HOJITA_ENTRAR_RX_.test(p) && HOJITA_TRES_RX_.test(p));
    var fuera = malo || tras; tras = malo;   // la frase que sigue («¿La clave? gato azul de la casa.») también sale, del largo que sea
    if (fuera) { if (!hubo) out.push(HOJITA_AVISO_); hubo = true; return; }
    /* «Usa a4b7», «entra x9k2»: mezcla corta de letras y números tras una palabra de entrar. */
    if (/\b(?:us[ae]r?|entra\w*|llaves?|use|key)\b/.test(p)) f = f.replace(/[\p{L}\d]{3,7}/gu, function (m) { return /\d/.test(m) && (/\p{L}/u.test(m) || m.length >= 3) ? HOJITA_QUITADO_ : m; });
    out.push(f);
  });
  if (hubo) out = out.map(function (f) { return f.replace(/\d(?:[\s.\-]?\d){2,}/g, HOJITA_QUITADO_); });
  s = out.join(' ').replace(/\uE000([\uE100-\uF8FF])/g, function (m, c) { return fijos[c.charCodeAt(0) - 0xE100] || ''; }).replace(/[\uE000-\uF8FF]/g, '');
  s = s.replace(/(?:\[quitado\][\s,]*){2,}/g, HOJITA_QUITADO_ + ' ').replace(/\s+/g, ' ').trim();
  return regPersonal_(s) ? '' : hojitaCorto_(s, n || 200);
}
/* El nombre de una casa del catálogo («Z10 - Torre Ejemplo - 101»): su número es de la unidad. Si alguien escribió ahí cómo se
   entra («Casa Ejemplo - puerta 000»), va el nombre sin esa parte. */
function hojitaCasa_(v) {
  var s = String(v == null ? '' : v).normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!s || s.length > 120) return '';
  s = s.split(/\s+-\s+/).map(function (p) {
    var q = p.split('').map(function (c) { return c.normalize('NFD').charAt(0).toLowerCase(); }).join('');   // mismo largo que p
    var a = q.search(HOJITA_SECRETO_RX_), b = HOJITA_TRES_RX_.test(q) ? q.search(HOJITA_ENTRAR_RX_) : -1, i = Math.min(a < 0 ? 999 : a, b < 0 ? 999 : b);
    return i === 999 ? p : p.slice(0, i).replace(/[\s,(:·\d]+$/, '');
  }).filter(Boolean).join(' - ');
  return !s || s.length > 80 || /@|https?:|\d{5,}/.test(s) || regPersonal_(s) ? '' : s;
}
/* Solo el primer nombre y solo letras: un teléfono o un correo puesto como nombre queda «Sin nombre». */
function hojitaPila_(v) {
  var p = String(v == null ? '' : v).trim().split(/\s+/)[0] || '';
  return /^[\p{L}][\p{L}'’.\-]{0,29}$/u.test(p) ? p : 'Sin nombre';
}
/* Un valor según su tipo; undefined = no sale. Aquí se decide qué forma puede tener lo que llega al teléfono. */
function hojitaValor_(tipo, v) {
  if (v === undefined || v === null || v === '') return undefined;
  if (/^t\d+$/.test(tipo)) return hojitaLimpio_(v, Number(tipo.slice(1))) || undefined;
  if (tipo === 'casa') return hojitaCasa_(v) || undefined;
  if (tipo === 'tema') return HOJITA_TEMAS_.some(function (x) { return x[0] === v; }) ? v : 'Otro tema';
  if (tipo === 'resumen') return hojitaResumenOk_(v) || undefined;
  if (tipo === 'pila') return hojitaPila_(v);
  if (tipo === 'dia') return /^\d{4}-\d\d-\d\d$/.test(String(v)) ? String(v) : undefined;
  if (tipo === 'ts') { var d = v instanceof Date ? v.getTime() : typeof v === 'number' ? v : Date.parse(String(v)); return d > 0 ? new Date(d).toISOString() : undefined; }
  if (tipo === 'num') { var x = Math.floor(Number(v)); return x > 0 && x <= 50 ? x : undefined; }
  if (tipo === 'si') return v === true ? true : undefined;
  if (tipo === 'clave') return /^[a-z_]{1,20}$/.test(String(v)) ? String(v) : undefined;
  if (tipo === 'canal') return HOJITA_CANALES_.indexOf(String(v)) >= 0 ? String(v) : undefined;
  if (tipo === 'opciones') { var l = (Array.isArray(v) ? v : []).slice(0, 5).map(function (o) { return hojitaLimpio_(o, 80); }).filter(Boolean); return l.length ? l : undefined; }
  return undefined;
}
/* La única puerta de salida: de cada cosa, solo los campos permitidos; y hasta el tope de su parte. Pura. */
function hojitaParte_(k, lista) {
  var P = HOJITA_PARTES_[k], items = [], b = 0;
  for (var i = 0; i < lista.length && items.length < P.n; i++) {
    var o = {}; Object.keys(P.campos).forEach(function (c) { var v = hojitaValor_(P.campos[c], lista[i][c]); if (v !== undefined) o[c] = v; });
    if (!Object.keys(o).length) continue;
    var t = hojitaBytes_(JSON.stringify(o)) + 1; if (b + t > P.b) break;
    b += t; items.push(o);
  }
  return { items: items, total: lista.length };
}

/* ── De dónde sale cada parte ── x: { adm, hoy, reservas(), bandeja(), registro() } */
var HOJITA_FUENTES_ = {
  /* Hoy y mañana (diaAgenda_, tudia.js: el calendario ya leído, 5 min en la caché). */
  agenda: function () {
    var a = diaEventos_(); if (!a || !a.eventos) throw new Error('sin calendario');
    return a.eventos.map(function (e) { return { titulo: e.t, inicio: e.ini, fin: e.fin, todo_dia: !!e.todo, lugar: e.lugar }; });
  },
  casas: function () {
    var l = unidadNombres_().filter(function (n) { return String(n).indexOf('__') < 0; }); if (!l.length) throw new Error('sin casas');
    return l.sort().map(function (n) { return { casa: n, zona: calpPartes_(n).zona }; });
  },
  /* De hoy a 7 días: quien está hospedado, llega o sale. */
  reservas: function (x) {
    var fin = sumarDias_(x.hoy, HOJITA_SEMANA_ - 1);
    return x.reservas().filter(function (r) { return r.llegada <= fin && r.salida >= x.hoy; }).sort(function (a, b) { return a.llegada < b.llegada ? -1 : a.llegada > b.llegada ? 1 : 0; });
  },
  /* Ayer y antier; las de hoy ya van en reservas. */
  salidas: function (x) {
    var ini = sumarDias_(x.hoy, -HOJITA_SALIDAS_);
    return x.reservas().filter(function (r) { return r.salida >= ini && r.salida < x.hoy; }).sort(function (a, b) { return a.salida < b.salida ? 1 : a.salida > b.salida ? -1 : 0; });
  },
  conversaciones: function (x) { return hojitaConversaciones_(Date.now(), x.bandeja()); },
  proyectos: function (x) {
    return x.registro().filter(function (p) { return !hojitaTerminado_(p); }).map(function (p) { return { nombre: p.nombre, ruta: p.ruta && p.ruta.texto, estado: p.estado, falta: p.que_falta, espera: p.quien_espera, fecha: p.actualizado }; });
  },
  terminados: function (x) {
    var corte = Date.now() - HOJITA_TERMINADO_DIAS_ * 86400000;
    return x.registro().filter(function (p) { return hojitaTerminado_(p) && p.actualizado >= corte; }).sort(function (a, b) { return b.actualizado - a.actualizado; })
      .map(function (p) { return { nombre: p.nombre, ruta: p.ruta && p.ruta.texto, estado: p.estado, fecha: p.actualizado }; });
  },
  decisiones: function (x) {
    var out = [];
    x.registro().filter(regEsperaJuan_).forEach(function (p) {
      var a = regAccionDe_(p), base = { proyecto: p.nombre, fecha: p.actualizado };
      if (a.preguntas.length) a.preguntas.forEach(function (q) { out.push(Object.assign({ pregunta: q.p, opciones: q.o, recomendada: q.recomendada }, base)); });
      else out.push(Object.assign({ pregunta: p.que_falta || 'Revisarlo' }, base));
    });
    return out;
  },
  /* Lo que Juan le pidió a Claudio desde la app, lo último primero; el resultado es lo último que contestó Claudio. */
  pedidos: function (x) {
    return x.registro().filter(function (p) { return p.origen === REG_ORIGEN_APP_; }).sort(function (a, b) { return b.actualizado - a.actualizado; })
      .map(function (p) { return { pedido: p.nombre, estado: p.estado, resultado: p.ultimo && p.ultimo.de === 'claude' ? p.ultimo.texto : '', fecha: p.actualizado }; });
  },
  /* Una nota no tiene título: va su primera frase. */
  notas: function (x) {
    return notasMias_(String(x.adm.email).toLowerCase()).filter(function (n) { return n.estado !== 'quitada'; }).sort(function (a, b) { return b.creada - a.creada; })
      .map(function (n) { return { titulo: String(n.texto || '').split(/[.\n]/)[0], tema: n.tema, estado: n.estado }; });
  }
};
function hojitaTerminado_(p) { return !regAbierto_(p) || p.tipo === 'hecho'; }
/* Las reservas confirmadas, una vez para las dos partes. La hoja puede ir atrasada: se cruza por código con la bandeja, que
   Hospitable actualiza con cada aviso. Si no dicen lo mismo, manda la más reciente (la fila de la hoja solo gana si trae su
   hora y es más nueva). Con que una fuente diga cancelada, no sale. Lo que está solo en la bandeja necesita un «aceptada». */
var HOJITA_COL_HORA_ = ['updated_at', 'last_updated', 'modified_at', 'actualizado', 'sincronizado'];
function hojitaReservas_(bandeja) {
  var avisos = {}; try { avisos = JSON.parse(CacheService.getScriptCache().get('amls_est') || '{}') || {}; } catch (e) {}
  var filas = leerTabla_(CFG.TAB_RESERVAS); if (!filas.length) throw new Error('sin reservas');
  vincCargar_();
  var ms = function (v) { return (v instanceof Date ? v.getTime() : Date.parse(v || '')) || 0; };
  var foto = function (id) { try { return JSON.parse(VINC_.mapa['rsnap_' + id] || '{}') || {}; } catch (e) { return {}; } };   // lo último que avisó Hospitable de esa reserva
  var fuera = function (e) { return AMLS_FUERA_RE_.test(e) || /solicitud|pendiente|consulta|revisi|request|pending|inquiry|checkpoint/i.test(e); };
  var porCod = {}, out = [], vistos = {};
  bandeja.forEach(function (o) {
    var c = s_(o.codigo).toUpperCase(); if (!c || !BANDEJA_UUID_.test(o.conv_id)) return;
    if (!porCod[c] || ms(o.actualizado) > ms(porCod[c].actualizado)) porCod[c] = o;
  });
  filas.forEach(function (r) {
    var cod = s_(r.code).toUpperCase(); if (!cod) return; vistos[cod] = 1;
    var o = porCod[cod] || {}, f = foto(o.conv_id || s_(r.reservation_uuid)), hoja = String(agEstadoHoja_({ status: s_(r.status) || s_(r.reservation_status) }));
    if ([hoja, String(avisos[cod] || ''), String(f.estado || '')].some(fuera)) return;
    var nueva = ms(amlsCol_(r, HOJITA_COL_HORA_)) > ms(o.actualizado), de = function (b, h) { return nueva ? h || b : b || h; };
    out.push({ casa: de(s_(o.propiedad), s_(r.property_name)), huesped: s_(r.guest_first_name) || s_(o.huesped), llegada: de(s_(o.checkin), fecha_(r.checkin_date)), salida: de(s_(o.checkout), fecha_(r.checkout_date)),
      personas: de(f.huespedes, r.guest_count), canal: amlsCanal_(r, cod) });
  });
  Object.keys(porCod).forEach(function (cod) {
    if (vistos[cod]) return;
    var o = porCod[cod], f = foto(o.conv_id), est = String(avisos[cod] || estadoEs_(String(f.estado || '')));
    if (!/^(confirmada|confirmed)$/.test(est) || fuera(String(f.estado || ''))) return;
    out.push({ casa: o.propiedad, huesped: o.huesped, llegada: o.checkin, salida: o.checkout, personas: f.huespedes, canal: bandejaCanalFila_(o) });
  });
  return out.filter(function (r) { return r.llegada && r.salida; });
}
/* La bandeja como la ve alguien que no es el principal: así lo privado (la familia, los correos) no llega al teléfono.
   Nada de lo que escribió el huésped: su texto solo elige una etiqueta de HOJITA_TEMAS_. La frase, solo si es de esta misma
   fecha (la conversación no siguió después). */
function hojitaConversaciones_(ahora, bandeja) {
  var ps = bandejaPersonas_({ principal: false, nombre: '', filas: bandeja }).personas || []; if (!ps.length) throw new Error('sin bandeja');   // nunca está vacía de verdad: no se pudo leer
  var corte = ahora - HOJITA_CONV_DIAS_ * 86400000, casas = {}, guardado = momResumenOn_() ? momFilasLeer_() : {};   // apagado, tampoco salen las frases ya guardadas
  unidadNombres_().forEach(function (n) { casas[n] = 1; });
  return ps.filter(function (p) { return Date.parse(p.ultimo_ts || '') >= corte; }).slice(0, HOJITA_PARTES_.conversaciones.n + 20).map(function (p) {
    var cc = p.convs.filter(function (c) { return casas[c.propiedad]; })[0], m = p.momento || {}, g = guardado[p.id];
    return { nombre: p.nombre, tipo: p.carpeta, casa: cc && cc.propiedad, canal: p.ultimo_canal, tema: hojitaTema_(m.ia ? m.n : p.texto), necesita: m.necesita === true, estado: p.estado, fecha: p.ultimo_ts,
      resumen: g && g.resumen && momFirmaTs_(g.firma) === String(p.ultimo_ts || '') ? g.resumen : '' };
  });
}

function hojitaHuella_(t) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8)).slice(0, 24); }
/* Las partes (todas, o solo las de «solo»). Un error se anota con el nombre de la parte y nada más: su mensaje podría traer
   un dato. También cuánto tardó cada una, sin contenido. */
function hojitaArmar_(adm, solo) {
  var una = function (fn) { var v = null, mal = null; return function () { if (mal) throw mal; if (!v) { try { v = fn(); } catch (e) { mal = e; throw e; } } return v; }; };
  var x = { adm: adm, hoy: recHoy_(), bandeja: una(hubInbox_), registro: una(function () { return regLista_({ email: adm.email, abiertos: false }); }) };
  x.reservas = una(function () { return hojitaReservas_(x.bandeja()); });
  var ks = Object.keys(HOJITA_PARTES_).filter(function (k) { return !solo.length || solo.indexOf(k) >= 0; }), partes = {}, limpio = !solo.length, dentro = {}, tardo = {};
  ks.forEach(function (k) {
    var p, t0 = Date.now(); try { p = hojitaParte_(k, HOJITA_FUENTES_[k](x)); dentro[k] = p.items; } catch (e) { console.error('hojita: no se pudo leer ' + k); p = { error: 'No se pudo leer esta parte.' }; limpio = false; }
    tardo[k] = Date.now() - t0; p.hecho_a = new Date().toISOString(); p.vale_h = HOJITA_PARTES_[k].vale_h; partes[k] = p;
  });
  console.log('hojita ms: ' + JSON.stringify(tardo));
  /* Sin huella si falta o falló una parte: la app vuelve a pedir en lugar de oír «sin cambios». */
  return { ok: true, v: HOJITA_V_, hash: limpio ? hojitaHuella_(HOJITA_V_ + '|' + x.hoy + '|' + JSON.stringify(dentro)) : '', hecho_a: new Date().toISOString(), hoy: x.hoy, zona_reservas: CFG.TZ, zona: calendarioZonaJuan_(), borrar_h: HOJITA_BORRAR_H_, partes: partes };
}
function hojitaEncendida_(nombre) { return PropertiesService.getScriptProperties().getProperty(nombre) === '1'; }
/* El cupo por hora de cada persona, con candado: '' si cabe; si no, 'tope' o 'reintenta' (el candado estaba ocupado o no se pudo contar). */
function hojitaCupo_(nombre, adm, max) {
  var soltar = candadoTomar_(5000, { usuario: true }); if (!soltar) return 'reintenta';
  try {
    var c = CacheService.getScriptCache(), k = nombre + '_' + Math.floor(Date.now() / 3600000) + '_' + hojitaHuella_(String(adm.email).toLowerCase()), n = Number(c.get(k) || 0);
    if (n >= max) return 'tope';
    c.put(k, String(n + 1), 3700); return '';
  } catch (e) { return 'reintenta'; } finally { soltar(); }
}
function hojitaCupoNo_(error) { return error === 'tope' ? { ok: false, error: 'tope', espera_min: 60 - Math.floor(Date.now() / 60000) % 60 } : { ok: false, error: 'reintenta' }; }

/* ── La puerta (acción «hojita» del Hub) ── */
function hojitaApi_(ses, b) {
  b = b || {};
  if (b.que === 'accesos') return hojitaAccesosApi_(ses, b);
  if (!ses || !ses.email) return { ok: false, error: 'session' };   // nunca con la llave vieja del Hub
  if (!hojitaEncendida_('HOJITA_SIN_INTERNET')) return { ok: false, apagado: true, error: 'Lo de hoy en el teléfono está apagado.' };
  var adm = llavesAdmin_(ses); if (!adm) return { ok: false, error: 'rol' };
  var c = CacheService.getScriptCache(), k = 'hojita_' + hojitaHuella_(String(adm.email).toLowerCase()), pide = String(b.hash || ''), g = null;
  var solo = (Array.isArray(b.solo) ? b.solo : []).filter(function (x) { return Object.prototype.hasOwnProperty.call(HOJITA_PARTES_, x); }); if (solo.length) pide = '';
  try { g = JSON.parse(c.get(k) || 'null'); } catch (e) {}
  if (pide && g && g.h === pide) return { ok: true, sin_cambios: true, hash: pide, hecho_a: g.t };
  var no = hojitaCupo_('hojcupo', adm, HOJITA_POR_HORA_); if (no) return hojitaCupoNo_(no);
  var r = hojitaArmar_(adm, solo);
  if (r.hash) { try { c.put(k, JSON.stringify({ h: r.hash, t: r.hecho_a }), HOJITA_CACHE_S_); } catch (e) {} }
  if (pide && r.hash === pide) return { ok: true, sin_cambios: true, hash: pide, hecho_a: r.hecho_a };
  return r;
}
