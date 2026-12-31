/* ═══ OFERTA (Juan, 30-dic-2026) ═══════════════════════════════════════════════════════════════════════════════════════
   Juan: «busquemos la manera de darle capabilities a Alma para que ella pueda mandar ofertas.»
   Decisión 257 (docs/decisiones/257-oferta-con-si-de-juan.md): Alma calcula la Oferta, pide UN sí, la entrega por el camino que
   la plataforma permite y la sigue hasta que el huésped reserva o vence.
     · La oferta especial de Airbnb solo la puede mandar una persona dentro de Airbnb (Hospitable no la tiene y ningún robot entra
       a Airbnb). Alma deja todo listo: los números exactos, el enlace y a quién le toca «Enviar».
     · Caminos: A · hay una consulta abierta en ese anuncio y esas fechas → encargo al responsable. B · no la hay → Alma le pide al
       huésped que escriba desde ese anuncio y le da su enlace; cuando entra una consulta que se parece, le pregunta a Juan si es la misma persona; con su sí sigue como A. C · ya tiene una reserva
       activa ahí (o en esas fechas) → encargo para el cambio de reserva. D · precio en el calendario: Alma pone el precio solo en
       esas noches libres, manda el enlace y lo devuelve al reservar o al vencer. D nace APAGADO (OFERTA_CALENDARIO).
     · Nada sale ni cambia sin el sí del administrador principal a la propuesta con el total y el texto exactos (ofertaEnviar_ corre
       solo con CONSULTA_APROBADA_, por agDecidir_). Una Oferta nunca se edita: si cambia un número, es otra y la vieja se anula.
     · Un huésped nunca cambia un número: ofertaNota_ se lo dice a quien redacta y ofertaFreno_ detiene la respuesta que lo haga.
     · Nunca se dice «ya se envió» sin comprobarlo: en Airbnb no lo podemos ver, así que se dice quién lo dijo.
   Este archivo va en su propio proyecto y nace «fuera» (Decisión 251): al Hub solo sube ofertapuerta.js, que es quien lo llama.
   Dinero en centavos enteros. La hoja ALMA_OFERTAS es privada; nada de esto va a un issue ni a un registro público.
   Check con dobles: .github/ofertas.js. */

var OFE_HOJA_ = 'ALMA_OFERTAS', OFE_CAB_ = ['id', 'creado', 'estado', 'camino', 'conv_id', 'huesped', 'propiedad', 'fechas', 'total', 'vence', 'datos', 'actualizado'];
var OFE_COMISION_PM_ = 155, OFE_IVA_PM_ = 120;   // por mil: 15.5 % de Airbnb al anfitrión, 12 % de IVA
var OFE_HORAS_ = 24, OFE_HORA_MS_ = 3600000;     // la oferta especial de Airbnb dura 24 h
var OFE_VIVAS_ = { propuesta: 1, aprobada: 1, esperando_consulta: 1, encargada: 1, enviada: 1, en_calendario: 1 };
var OFE_PROP_CAL_ = 'OFERTA_CALENDARIO', OFE_PROP_RESP_ = 'OFERTA_RESPONSABLE';
var OFE_BANDEJA_ = 'https://www.airbnb.com/hosting/messages';
var OFE_CAMINO_TXT_ = { A: 'oferta especial en Airbnb', B: 'que el huésped escriba desde ese anuncio', C: 'cambio de reserva en Airbnb', D: 'precio en el calendario' };

/* ── Lo puro ── */
function ofeCent_(v) { if (v == null || v === '') return null; var n = Number(v); return isFinite(n) ? Math.round(n * 100) : null; }
function ofeDinero_(c, moneda) { return moneda === 'USD' || moneda === 'GTQ' ? pagarMontoBonito_(c, moneda) : String(moneda || '') + ' ' + pagarMontoTexto_(c); }
function ofeNoches_(ci, co) { var L = [], d = ci; while (d < co && L.length < 90) { L.push(d); d = bcalSumar_(d, 1); } return L; }
/* Los números de una Oferta. subtotal = noches + limpieza: es lo que se escribe en Airbnb y sobre lo que cobra su comisión.
   iva: «aparte» (se suma 12 %), «no» (el subtotal es el total) o «» (no se sabe: se dan los dos y se avisa). */
function ofeNumeros_(o) {
  var n = o.noches, limp = o.limpieza || 0, aloj = o.total != null ? o.total - limp : o.precio * n;
  if (!(n > 0) || !(aloj > 0) || limp < 0) return null;
  var sub = aloj + limp, iva = Math.round(sub * OFE_IVA_PM_ / 1000), com = Math.round(sub * OFE_COMISION_PM_ / 1000);
  return { noches: n, noche: Math.round(aloj / n), alojamiento: aloj, limpieza: limp, subtotal: sub, iva: o.iva === 'no' ? 0 : iva, con_iva: o.iva === 'no' ? sub : sub + iva, comision: com, neto: sub - com };
}
function ofeTotalTxt_(o) {
  var N = o.num, m = o.moneda;
  return o.iva === 'aparte' ? ofeDinero_(N.con_iva, m) + ' con IVA' : o.iva === 'no' ? ofeDinero_(N.subtotal, m) : ofeDinero_(N.subtotal, m) + ' antes de impuestos (no sé si ese anuncio cobra IVA aparte; con IVA serían ' + ofeDinero_(N.con_iva, m) + ')';
}
function ofeCorta_(nombre) { return calpPartes_(nombre).corto; }
var OFE_MES_ = { es: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '), en: 'January February March April May June July August September October November December'.split(' ') };
function ofeDia_(ymd, en) { var p = ymd.split('-'), d = Number(p[2]), m = OFE_MES_[en ? 'en' : 'es'][Number(p[1]) - 1]; return en ? m + ' ' + d : d + ' de ' + m; }
/* ¿La misma persona? El nombre, y el apellido solo si los dos lo traen (una consulta de Airbnb a veces trae solo el nombre). */
function ofeMismo_(a, b) {
  var x = bcalNorm_(a).split(' '), y = bcalNorm_(b).split(' ');
  return x[0].length > 1 && x[0] === y[0] && (x.length < 2 || y.length < 2 || x[x.length - 1].charAt(0) === y[y.length - 1].charAt(0));
}
/* El texto para el huésped, si Juan no dictó otro. En futuro: la oferta todavía no salió. */
function ofeTexto_(o) {
  var en = o.idioma === 'en', N = o.num, nom = String(o.huesped || '').trim().split(/\s+/)[0], prop = propiedadPublica_(o.propiedad);
  var tot = o.iva === 'aparte' ? ofeDinero_(N.con_iva, o.moneda) + (en ? ' in total, taxes included' : ' en total, con IVA incluido')
    : ofeDinero_(N.subtotal, o.moneda) + (o.iva === 'no' ? (en ? ' in total' : ' en total') : (en ? ', before any taxes Airbnb shows at checkout' : ', antes de los impuestos que Airbnb muestre al pagar'));
  if (N.limpieza) tot += en ? ' (cleaning included)' : ' (la limpieza va incluida)';
  var ini = en ? 'Hi' + (nom ? ' ' + nom : '') + '! We prepared an offer for ' + prop + ', ' + ofeDia_(o.checkin, true) + ' to ' + ofeDia_(o.checkout, true) + ' (' + N.noches + (N.noches === 1 ? ' night' : ' nights') + '): ' + tot + '.'
    : '¡Hola' + (nom ? ', ' + nom : '') + '! Preparamos una oferta para ' + prop + ', del ' + ofeDia_(o.checkin) + ' al ' + ofeDia_(o.checkout) + ' (' + N.noches + (N.noches === 1 ? ' noche' : ' noches') + '): ' + tot + '.';
  var fin = { A: en ? 'You will receive it here on Airbnb; once it arrives you have 24 hours to accept it.' : 'Te va a llegar aquí mismo, en Airbnb; cuando llegue, tienes 24 horas para aceptarla.',
    B: en ? 'So we can send it, please message us from this listing with those dates: ' + o.enlace + '\nNo need to book yet: once your message arrives we will send the offer, valid for 24 hours.' : 'Para poder enviártela, escríbenos desde este anuncio con esas fechas: ' + o.enlace + '\nNo reserves todavía: cuando entre tu mensaje te enviamos la oferta, y dura 24 horas.',
    C: en ? 'You will receive a request on Airbnb to change your reservation; please review it and accept it there.' : 'Te va a llegar en Airbnb una solicitud para cambiar tu reserva; revísala y acéptala ahí.',
    D: en ? 'The price is on the listing for the next 24 hours, book here: ' + o.enlace : 'El precio está puesto en el anuncio por 24 horas; reserva aquí: ' + o.enlace }[o.camino];
  return ini + '\n\n' + fin;
}
/* Los números escritos con letras, en cifras («ochenta dólares», «diez por ciento», «two hundred»). Un «uno» suelto no cuenta, y «once» en
   un texto en inglés («once it arrives») solo es 11 si le sigue la moneda o la noche. */
var OFE_UNIDAD_RX_ = /^(?:dolar|dollar|buck|quetzal|usd|gtq|euro|noche|night)/;
var OFE_LETRAS_ = (function () {
  var L = {}, pon = function (t, base, paso) { t.split(' ').forEach(function (w, i) { L[w] = base + i * paso; }); };
  pon('dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve', 2, 1);
  pon('treinta cuarenta cincuenta sesenta setenta ochenta noventa cien', 30, 10); pon('doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos', 200, 100); pon('doscientas trescientas cuatrocientas quinientas seiscientas setecientas ochocientas novecientas', 200, 100);
  pon('two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty', 2, 1); pon('thirty forty fifty sixty seventy eighty ninety', 30, 10); L.ciento = 100; L.veintiun = 21;
  return L;
})();
function ofeCifras_(t) {
  var ing = /\b(?:the|you|your|we|it|is|and|to)\b/i.test(t) && !/\b(?:el|la|los|las|de|que|en|te|por|lo|es)\b/i.test(t);
  var P = String(t || '').normalize('NFKC').replace(/\b(?:por\s?ciento|percent)\b/gi, '%').split(/([^A-Za-zÀ-ÿ]+)/), out = '', suma = 0, cur = 0, hay = false, sep = '', cierra = function () { if (hay) { out += (suma + cur) + sep; suma = cur = 0; hay = false; sep = ''; } };
  for (var i = 0; i < P.length; i++) {
    var w = i % 2 ? '' : bcalNorm_(P[i]).replace(/entit[ao]s?$/, 'enta'), pega = hay && (i % 2 ? /^[\s-]+$/.test(P[i]) : /^(?:y|and)$/.test(w) && OFE_LETRAS_[bcalNorm_(P[i + 2] || '')] < 100);
    if (pega) { sep += P[i]; continue; }
    var n = w && OFE_LETRAS_.hasOwnProperty(w) && !(ing && w === 'once' && !OFE_UNIDAD_RX_.test(bcalNorm_(P[i + 2] || '')) && !/[$€%]/.test(P[i + 1] || '')) ? OFE_LETRAS_[w] : hay && cur >= 20 && cur % 10 === 0 && /^(?:un|uno|una|one)$/.test(w) ? 1 : 0, mil = /^(?:mil|thousand)$/.test(w), cien = /^hundred$/.test(w);
    if (cien || mil) { cur = (cur || 1) * (cien ? 100 : 1000); if (mil) { suma += cur; cur = 0; } hay = true; sep = ''; continue; }
    if (n) { if (hay && !(n < 100 ? (cur >= 100 && cur % 100 === 0) || (n < 10 && cur >= 20 && cur % 10 === 0) || (!cur && suma) : !cur && suma)) cierra(); cur += n; hay = true; sep = ''; continue; }
    cierra(); out += P[i];
  }
  cierra(); return out;
}
/* Los números de un mensaje al huésped de una Oferta, al revés de una lista de palabras de precio: se tapa lo que se sabe qué es (una fecha, una
   hora, una cantidad con su unidad, un lugar, un código) y cualquier otro número de dos cifras o más tiene que ser de la Oferta o de la
   ficha. Con moneda o «por noche», siempre se mira. */
function ofePlano_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
var OFE_TAPA_ = (function () {
  var D = '(?:0?[1-9]|[12]\\d|3[01])(?:st|nd|rd|th)?', M = '(?:' + OFE_MES_.es.concat(OFE_MES_.en).join('|').toLowerCase() + ')', H = '(?:[01]?\\d|2[0-4])';
  return ['\\b' + D + '(?: ?(?:al?|y|to|and|-|–) ?(?:el )?' + D + ')? (?:de |of )?' + M + '\\b(?:,? ?(?:del? )?20\\d\\d)?', '\\b' + M + ' ' + D + '(?: ?(?:to|and|al|-|–) ?(?:' + M + ' )?' + D + ')?\\b(?:,? 20\\d\\d)?',
    '\\bdel ' + D + ' al ' + D + '\\b', '\\bthe ' + D + ' to the ' + D + '\\b', '\\b24 ?/ ?7\\b', '\\b(?:0?[1-9]|[12]\\d|3[01])/(?:0?[1-9]|1[0-2])(?:/(?:20)?\\d\\d)?\\b',
    '\\ba las? ' + H + '(?::[0-5]\\d| y [1-5]\\d)?\\b', '\\b' + H + ':[0-5]\\d\\b', '\\b' + H + ' ?(?:a\\.? ?m|p\\.? ?m|hrs?)\\b', '\\b\\d{1,2} ?(?:-|a|o|to|or) ?\\d{1,2} (?:minutos|minutes|mins|horas|hours)\\b',
    '\\b\\d{1,4} (?:noches|nights|dias|days|horas|hours|minutos|minutes|mins|semanas|weeks|meses|months|personas|people|huespedes|guests|adultos|adults|ninos|kids|children|camas|beds|habitaciones|bedrooms|banos|bathrooms|metros|mts|m2|km|mbps|megas|cuadras|blocks|pisos|niveles|floors|toallas|towels|veces|times|anos|years|gracias|fotos|maletas|grados|degrees|pulgadas|inch|inches)\\b', '\\b\\d{1,3} ?°',
    '\\b\\d{1,2}(?:th)? (?:calle|avenida|street|avenue)\\b(?: \\d{1,2}-\\d{1,3}\\b)?', '\\b(?:apartamento|apto\\.?|apt\\.?|unidad|unit|torre|tower|nivel|piso|floor|zona|calle|avenida|habitacion|room|edificio|numero)(?: es)?(?: el)? #?\\d{1,4}(?:-\\d{1,3})?\\b', '#\\d{1,4}\\b',
    '\\b(?:llaves?|keys?)(?: estan?| quedan?| is| are)? (?:en|in|at)(?: el| la)? \\d{2,4}\\b', '\\b(?:codigo|clave|contrasena|password|pin|code)\\b[^\\d.!?;]{0,30}\\d{4,}\\b', '\\b100 ?%', '\\b\\d+ ?%(?: de| of)? (?:iva|impuest\\w*|tax\\w*|vat)\\b', '\\b(?:iva|tax|vat) (?:del? |of )?\\d+ ?%'].map(function (x) { return new RegExp(x, 'g'); });
})();
var OFE_HORARIO_RX_ = /\b(?:de|from) (?:[01]?\d|2[0-4]) (?:a|to) (?:[01]?\d|2[0-4])\b/g;   // «de 6 a 22», si la frase no habla de precio
function ofeTapar_(f) { var s = OFE_TAPA_.reduce(function (s, rx) { return s.replace(rx, ' _ '); }, f); return OFE_TRATO_RX_.test(f) ? s : s.replace(OFE_HORARIO_RX_, ' _ '); }
function ofeFrases_(t) { return ofePlano_(ofeCifras_(t)).split(/[!?;\n¿¡]+|\.(?=\s|$)/); }
/* → [{ c: centavos, f: la frase, d: va con moneda o por noche, k: las palabras de al lado }]. «1 noche» es una cantidad; «1 por noche», no. */
function ofeMontos_(t) {
  var out = [];
  ofeFrases_(t).forEach(function (f) {
    var m, pon = function (x, d, s, a, b) {
      x = x.replace(/[.,]+$/, ''); var q = x.match(/[.,](\d{1,2})$/), e = (q ? x.slice(0, -q[0].length) : x).replace(/[.,]/g, '');
      out.push({ c: Number(e) * 100 + (q ? Number((q[1] + '0').slice(0, 2)) : 0), f: f, d: d, k: ((s.slice(0, a).match(/[a-z]+/g) || []).slice(-3)).concat((s.slice(b).match(/[a-z]+/g) || []).slice(0, 3)).filter(function (w) { return w.length > 3; }), a: s.slice(0, a) });
    };
    [/(?:us\$|\busd|\bgtq|\$|€|\bq)\s*(\d[\d.,]*)/g, /(\d(?:[\d.,]*\d)?)\s*(?:usd|gtq|eur|dolar\w*|quetzal\w*|euros?|dollars?|bucks|\$|€|(?:(?:por|la|cada|per|a|\/)\s*)?(?:noche|night)\b)/g].forEach(function (rx) { while ((m = rx.exec(f))) if (!/^1 ?(?:noche|night)$/.test(m[0])) pon(m[1], true, f, m.index, m.index + m[0].length); });
    var s = ofeTapar_(f), rx = /\d[\d.,]*/g;
    while ((m = rx.exec(s))) if (parseFloat(m[0].replace(/,/g, '')) >= 10 && !/^\s?%/.test(s.slice(m.index + m[0].length))) pon(m[0], false, s, m.index, m.index + m[0].length);
  });
  return out;
}
/* Los montos aprobados, cada uno donde se entiende qué es: 30 de limpieza no es «quedamos en 30». */
function ofeEsSuyo_(m, o) {
  var N = o.num, tax = /\b(?:iva|impuest\w*|tax\w*|vat)\b/, antes = /\bsubtotal\b|(?:\b(?:antes de|mas|sin|before|plus)\b|\+).{0,20}\b(?:iva|impuest|tax|vat)|\b(?:iva|impuestos|taxes|vat) (?:va\w* )?aparte/;
  return [[o.iva === 'aparte' ? N.con_iva : 0, /./], [N.subtotal, o.iva === 'no' ? /./ : antes], [N.con_iva, tax], [N.iva, tax], [N.noche, /\b(?:noches?|nights?)\b/], [N.alojamiento, /\b(?:noches|nights|alojamiento|estadia|stay)\b/], [N.limpieza, /limpieza|cleaning/]].some(function (x) { return x[0] && Math.abs(x[0] - m.c) < 100 && x[1].test(m.f); });   // redondeado al entero también vale
}
var OFE_SERVICIO_RX_ = /parqueo|parking|estacionamiento|mascota|\bpets?\b|salida tard|late check|early|lavander|laundry|(?:persona|huesped) (?:extra|adicional)|extra guest|gimnasio|\bgym\b|traslado|transporte|aeropuerto|airport|wi-?fi|internet|piscina|\bpool\b|\bcafe\b|coffee/;
var OFE_TRATO_RX_ = /descuent|rebaj|discount|ofert|\boffer|preci|price|tarifa|\brate\b|total|las? noches?|estadia|\bstay\b|\bdej|\bbaj|\bqued|\bcobr|\bcost|\bcuest|\bsale\b|\bsaldri|\bhac|\bhag|\bpag|\bpay|acept|accept|cerr|trato|deal/;
/* ¿Dice un número que no es de la Oferta? Un servicio aparte (parqueo, salida tarde) puede llevar el suyo si está en la ficha; otro dato, si en la
   ficha está con las mismas palabras al lado. */
function ofeMontoAjeno_(t, o, ficha, ninguno) {
  var F = null, s = String(t || '').replace(/https?:\/\/\S+/g, ' ').replace(/\d{4}-\d{2}-\d{2}/g, ' '), pub = propiedadPublica_(o.propiedad), unidad = String(o.propiedad).split(' - ').pop().trim();
  [o.propiedad, pub].concat(String(o.propiedad + ' - ' + pub).split(/ - | · /).filter(function (p) { return /\D/.test(p); })).forEach(function (p) { if (p) s = s.split(p).join(' '); });
  return ofeMontos_(s).some(function (m) {
    if (!ninguno && ofeEsSuyo_(m, o)) return false;
    if (!m.d && !OFE_TRATO_RX_.test(m.f) && /\b(?:el|al|del|dias?|the)\s*$/.test(m.a) && m.c <= 3100) return false;   // «te esperamos el 10»
    if (!m.d && /\b(?:en|del?|al) (?:el )?$|\bel $/.test(m.a) && m.c === Number(unidad) * 100 && /llave|aparta|\bkey/.test(m.f)) return false;
    F = F || (ficha ? ofeMontos_(ficha) : []);
    var sv = m.f.match(OFE_SERVICIO_RX_), entre = sv ? m.a.slice(m.a.indexOf(sv[0])) : '';
    if (sv && m.a.indexOf(sv[0]) >= 0 && /\b(?:cuestan?|vale|son|es|costs?|is|precio|costo)\b|:/.test(entre) && !/descuent|rebaj|discount|ofert|\boffer|las? noches?|estadia|\bstay\b|\bqued|\bdej/.test(m.f)) return !F.some(function (y) { return y.c === m.c && y.f.indexOf(sv[0]) >= 0; });
    return !!m.d || OFE_TRATO_RX_.test(m.f) || !F.some(function (y) { return y.c === m.c && y.k.some(function (w) { return m.k.indexOf(w) >= 0; }); });
  });
}
/* ¿Cede en el precio? Un porcentaje, algo gratis, un cobro que se quita o un sí a lo que propone el huésped. Decir que no, sí se puede. */
var OFE_NO_RX_ = /\b(?:no|nunca|tampoco) (?:(?:te|le|les|nos|me|se) )?(?:puedo|podemos|podria\w*|ofrec\w+|hay|tenemos|manejamos|damos|hacemos|hago|doy|es|son|aplica\w*|acept\w+)\b(?! (?:problema|inconveniente|pena))|\b(?:cannot|can't|can not|unable|don't|do not|isn't|is not|not able)\b/;
var OFE_GRATIS_RX_ = /\bgratis\b|gratuit|\bfree\b|\bregal|cortesia|complimentary|on the house|\bsin (?:ningun )?(?:costo|cargo|cobro)|no (?:extra )?charge/;
var OFE_CEDE_RX_ = [/\d ?%|\bmitad del? precio|\bhalf (?:off|price|the price)|precio de una?\b|todo incluido|all included|(?:por|corre\w* por) nuestra cuenta|\bon us\b|sin limpieza|invitamos|\d ?x ?\d|descuent|rebaj|discount/,
  /\b(?:quit|elimin|descont|exoner|condon|waiv|remov|omit|skip)\w*\b.*\b(?:limpieza|cargos?|tarifa|cobro|iva|impuest\w*|cleaning|fees?|charges?|tax\w*)\b/,
  /\b(?:acepto|aceptamos|aceptare\w*|(?:puedo|podemos|vamos a) aceptar|aceptad[oa]|accepted|(?:i|we)(?:'ll| can| will| do)? accept|trato hecho|deal)\b(?! (?:hasta|mascotas|tarjetas?|pets|cards?|up to|(?:tu|su|your) (?:llegada|check-?in|arrival)))/,
  /\b(?:propuesta|oferta|precio|monto|tarifa|offer|price|proposal|rate|que (?:propones|pides|ofreces))\b.{0,30}\b(?:(?:esta|parece|va) (?:muy )?(?:bien|perfect\w*)|de acuerdo|funciona|nos sirve|works|(?:is|sounds) (?:fine|good|great|ok))/,
  /\b(?:de acuerdo con|parece (?:muy )?bien|agree (?:to|with)|fine with|bien con|ok con)\b.{0,20}\b(?:propuesta|oferta|precio|monto|tarifa|offer|price|proposal|rate)\b/,
  /\b(?:igual(?:o|amos)|respet(?:o|amos)|baj(?:o|amos|arte\w*)|reduc\w+|mejor(?:o|amos)|match|lower)\b.{0,25}\b(?:precio|tarifa|monto|total|price|rate|offer)\b/];
function ofeCede_(t, ficha) {
  var partes = function (x) { var L = []; ofeFrases_(x).forEach(function (f) { L = L.concat(ofeTapar_(f.replace(/feel free|cancelaci\w+ (?:es )?grat\w+|free cancel\w+/g, ' ')).split(/,(?!\d)|:(?!\d)|\bpero\b|\bbut\b/)); }); return L; }, F = null;
  return partes(t).some(function (p) {
    if (/\b(?:no|nunca) (?:(?:te|se|les?) )?(?:(?:vamos|voy) a )?(?:cobr|cuesta|costar)|\b(?:won't|will not|not) charge/.test(p)) return true;
    if (OFE_NO_RX_.test(p)) return false;
    if (OFE_GRATIS_RX_.test(p)) { var sv = p.match(OFE_SERVICIO_RX_); F = F || partes(ficha); if (!sv || /noche|night|limpieza|cleaning|estadia/.test(p) || !F.some(function (y) { return OFE_GRATIS_RX_.test(y) && y.indexOf(sv[0]) >= 0; })) return true; }
    return OFE_CEDE_RX_.some(function (rx) { return rx.test(p); });
  });
}
var OFE_YA_RX_ = /(?:(?:ya|acab\w+ de)\s+(?:(?:te|le|la|lo|les|se)\s+)*(?:envi[aá]mos|mand[aá]mos|enviar|mandar)|(?:ya|te|le|les)\s+(?:(?:te|le|la|lo|les|se)\s+)*(?:envi[eéoó]|mand[eéoó]|(?:he|hemos|ha)\s+(?:enviado|mandado)))(?![a-záéíóúñ])[^.!?\n]{0,40}\b(?:oferta|cotizaci[oó]n)|(?:oferta|propuesta)\s+(?:ya\s+)?(?:fue\s+|est[aá]\s+)?(?:enviada|mandada)|\b(?:I|we)(?:'ve| have)?\s+(?:just\s+|already\s+)?sent\b[^.!?\n]{0,40}\boffer/i;
var OFE_FUERA_RX_ = /transferencia|dep[oó]sito|paypal|zelle|venmo|efectivo|western union|por fuera|fuera de airbnb|whats ?app|outside (?:of )?airbnb|bank transfer|\bcash\b|@[a-z0-9-]+\.[a-z]/i;
/* Por qué no puede salir este texto de la Oferta ('' = puede). Huéspedes de Airbnb: nunca cobrar ni reservar por fuera. */
function ofeTextoMal_(t, o) {
  t = String(t || ''); if (t.length > 2500) return 'es muy largo';
  if (OFE_FUERA_RX_.test(t) || /\+?\d[\d\s().-]{8,}\d/.test(t.replace(/https?:\/\/\S+/g, ' ').replace(/\d{4}-\d{2}-\d{2}/g, ' '))) return 'ofrece pagar, escribir o reservar fuera de Airbnb';
  if ((t.match(/https?:\/\/[^\s]+|\bwww\.[^\s]+/gi) || []).some(function (u) { return !/^https:\/\/www\.airbnb\.com\/rooms\/\d+[.,)]?$/.test(u); })) return 'lleva un enlace que no es el del anuncio en Airbnb';
  if (OFE_YA_RX_.test(t)) return 'dice que la oferta ya se envió y todavía no';
  if (ofeMontoAjeno_(t, o)) return 'dice un número que no es de esta oferta';
  if (/^[BD]$/.test(o.camino) && t.indexOf(o.enlace) < 0) return 'le falta el enlace del anuncio (' + o.enlace + ')';
  return '';
}
/* Lo que se le pide a la persona que toca «Enviar» en Airbnb. */
function ofeEncargoTxt_(o, conv) {
  var N = o.num, d = function (c) { return ofeDinero_(c, o.moneda); }, cambio = o.camino === 'C';
  return (cambio ? 'Hay que mandar un cambio de reserva en Airbnb' : 'Hay que mandar una oferta especial en Airbnb') + ' (ya aprobada; los números no se cambian):\n· Huésped: ' + o.huesped + (o.codigo ? ' (' + o.codigo + ')' : '') +
    '\n· Anuncio: ' + o.propiedad + '\n· Fechas: ' + o.checkin + ' al ' + o.checkout + ' (' + N.noches + ' noches)' +
    '\n· Escribe en Airbnb: ' + d(N.subtotal) + ' en total' + (N.limpieza ? ', con la limpieza de ' + d(N.limpieza) + ' ya adentro' : '') + '. Sin sumarle impuestos: Airbnb los agrega si ese anuncio los cobra.' +
    '\n\n1. Abre la conversación: ' + decEnlace_(conv || o.conv) + '\n2. En Airbnb, busca a ese huésped: ' + OFE_BANDEJA_ +
    '\n3. ' + (cambio ? '«Cambiar reserva», con ese anuncio, esas fechas y ese precio, y «Enviar».' : '«Oferta especial», con ese anuncio, esas fechas y ese total, y «Enviar».') + '\n\nCuando la mandes, respóndeme «ya la mandé». Si algo no cuadra, no la mandes y dime qué ves.';
}

/* ── La hoja ── (los datos de verdad van en «datos»; las demás columnas son para leerla) */
function ofeHoja_() { return hojaCrear_(OFE_HOJA_, OFE_CAB_); }
function ofeFila_(o) {
  return { fila: o.fila, id: o.id, creado: o.creado, estado: o.estado, camino: o.camino, conv_id: o.conv, huesped: o.huesped, propiedad: o.propiedad, fechas: o.checkin + ' al ' + o.checkout, total: ofeDinero_(o.num.subtotal, o.moneda),
    vence: o.vence || '', datos: Object.assign({}, o, { fila: undefined }), actualizado: new Date().toISOString() };
}
function ofeLeer_() {
  return agFilas_(ofeHoja_(), OFE_CAB_).slice(-300).map(function (f) { var o = null; try { o = JSON.parse(f.datos); } catch (e) {} if (o) { o.fila = f.fila; o.estado = f.estado; } return o; }).filter(Boolean);
}
/* Cuántas hay por cuidar y el final de sus conversaciones: con eso la puerta sabe, sin llamar aquí, a qué huéspedes les toca. */
function ofeContar_(L) { try { var V = (L || ofeLeer_()).filter(ofePorCuidar_); PropertiesService.getScriptProperties().setProperty(OFE_PROP_VIVAS_, [V.length].concat(V.map(function (o) { return ofeCola_(o.conv) + (o.consulta ? ' ' + ofeCola_(o.consulta) : ''); })).join(' ')); } catch (e) { console.error('ofeContar_: ' + e); } }
function ofePorCuidar_(o) { return !!OFE_VIVAS_[o.estado] || !!(o.cal && o.cal.estado !== 'devuelto'); }   // un precio sin devolver se sigue cuidando aunque la Oferta ya cerró
/* La única forma de cambiar una Oferta: con el candado y releída. fn(o) devuelve false si ya no toca (otro la cambió). → la Oferta o null. */
function ofeCambiar_(id, fn) {
  return conCandado_(function () {
    var L = ofeLeer_(), o = L.filter(function (x) { return x.id === id; })[0];
    if (!o || fn(o) === false) return null;
    agGuardar_(ofeHoja_(), OFE_CAB_, ofeFila_(o)); ofeContar_(L);
    return o;
  }, { ocupado: null });
}

/* ── Leer Hospitable ── */
function ofeCal_(propId, noches) {
  var r = hosp_('get', '/properties/' + propId + '/calendar?start_date=' + noches[0] + '&end_date=' + noches[noches.length - 1]);
  if (r.code !== 200) return { error: hospErrorTexto_(r.code, r.json) };
  var crudo = {}; bcalDias_(r).forEach(function (x) { crudo[s_(x.date).slice(0, 10)] = x; });
  var D = noches.map(function (f) { var x = crudo[f]; if (!x) return null; var d = calpDia_(x); d.cent = d.precio == null ? null : Math.round(d.precio * 100); d.moneda = s_(x.price && x.price.currency).toUpperCase(); return d; });
  return D.some(function (d) { return !d; }) ? { error: 'el calendario no trajo todas las noches' } : { dias: D };
}
/* '' si las noches se pueden ofrecer. suyas: las noches de su propia reserva en ese anuncio (un cambio de reserva las conserva). */
function ofeNoLibre_(dias, suyas) {
  var mal = dias.filter(function (d) { return !d.libre && !(d.razon === 'RESERVADO' && (suyas || []).indexOf(d.fecha) >= 0); });
  if (mal.length) return 'No están libres: ' + mal.map(function (d) { return d.fecha + ' (' + d.razon.toLowerCase() + ')'; }).join(', ') + '.';
  if (dias[0].min > dias.length) return 'Ese anuncio pide mínimo ' + dias[0].min + ' noches para entrar el ' + dias[0].fecha + '.';
  if (dias[0].sinEntrada && (suyas || []).indexOf(dias[0].fecha) < 0) return 'Ese anuncio no recibe entradas el ' + dias[0].fecha + '.';
  return '';
}
function ofeEnlace_(propId) {
  var p = hosp_('get', '/properties/' + propId + '?include=listings'), L = (p.json && p.json.data && p.json.data.listings) || [];
  var ab = L.filter(function (l) { return /airbnb/i.test(s_(l.platform)); })[0];
  return ab && /^\d+$/.test(s_(ab.platform_id)) ? 'https://www.airbnb.com/rooms/' + ab.platform_id : '';
}
/* ¿Ese anuncio cobra IVA aparte? Solo se afirma con evidencia: la última reserva de Airbnb trae impuestos. Sin impuestos no se sabe. */
function ofeIva_(propId, hoy) {
  try { var r = pnocheCorta_([{ id: propId }], 120, hoy); return (r.partes || []).some(function (p) { return p.parte === 'Impuestos' && p.total > 0; }) ? 'aparte' : ''; } catch (e) { console.error('ofeIva_: ' + e); return ''; }
}
/* ¿La hoja de Precios deja tocar ese anuncio? '' = sí. Si no se puede leer o el anuncio no está, no se toca. */
function ofeNoTocar_(propId) {
  var no = 'no pude leer la hoja de Precios para saber si ese anuncio se puede tocar';
  try {
    var sh = ssAlma_().getSheetByName(String(PropertiesService.getScriptProperties().getProperty('PRECIOS_DIA_HOJA_CONFIG') || '').trim() || 'ALMA_PRECIOS_CONFIG'), T = sh ? leerTablaHoja_(sh) : [];
    if (!T.length || !('prop_id' in T[0]) || !('no_tocar' in T[0]) || !('modo' in T[0])) return no;
    var L = T.filter(function (r) { return String(r.prop_id).trim() === String(propId); });
    return !L.length ? 'ese anuncio no está en la hoja de Precios' : L.some(function (r) { return !/^(?:|no|n|0|false|falso)$/.test(bcalNorm_(String(r.no_tocar == null ? '' : r.no_tocar))); }) ? 'la hoja de Precios dice que ese anuncio no se toca' : L.some(function (r) { return /apag/.test(bcalNorm_(String(r.modo || ''))); }) ? 'ese anuncio está apagado en la hoja de Precios' : '';
  } catch (e) { console.error('ofeNoTocar_: ' + e); return no; }
}
function ofePropiedad_(q, porDefecto) {
  var cat = calpCatalogo_(), t = String(q || '').trim() || porDefecto, k = calpClave_(t), p = cat.filter(function (x) { return calpClave_(x.nombre) === k; })[0];
  if (!p) { var u = unidadDe_(t, cat.map(function (x) { return x.nombre; })); if (u && u.propiedad) p = cat.filter(function (x) { return calpClave_(x.nombre) === calpClave_(u.propiedad); })[0]; }
  return p || null;
}

/* ── Armar (no manda nada): las comprobaciones, los números y UNA propuesta en Decidir ── */
function ofeArmar_(adm, inp, ctx) {
  var hoy = bcalHoy_(), no = function (e, x) { return Object.assign({ ok: false, error: e }, x || {}); };
  var conv = agResId_(inp.codigo);
  if (!conv && String(inp.huesped || inp.codigo || '').trim()) { var el = agElegirReserva_(String(inp.huesped || inp.codigo), hoy, adm); if (el && el.error) return no(String(el.error).replace(/NO SE ENVIÓ/g, 'No armé la oferta'), { opciones: el.opciones }); conv = (el && (el.conv_id || agResId_(el.codigo))) || ''; }
  if (/^inq:/.test(conv)) { try { conv = reservaDeConsulta_(conv.slice(4)) || conv; } catch (e) { console.error('ofeArmar_ consulta: ' + e); } }
  var ib = hubInbox_().filter(function (x) { return String(x.conv_id) === conv; })[0];
  if (!conv || !ib) return no('¿Para qué huésped es? Dame su código o su nombre como sale en la bandeja.');
  var esInq = /^inq:/.test(conv), f = esInq ? null : reservaFila_(ib.codigo), canal = f ? canalPlat_(f.platform || f.source || f.channel || ib.canal) : canalPlat_(ib.canal);
  if (/^(wa|op|ig|fb|mail):/.test(conv) || canal !== 'airbnb') return no('Por ahora solo armo ofertas para huéspedes que escriben por Airbnb. A los demás se les cotiza directo.');
  var suProp = f ? s_(f.property_name) : s_(ib.propiedad), sCi = f ? fecha_(f.checkin_date) : String(ib.checkin || '').slice(0, 10), sCo = f ? fecha_(f.checkout_date) : String(ib.checkout || '').slice(0, 10);
  var p = ofePropiedad_(inp.propiedad, suProp); if (!p) return no('No sé cuál anuncio es «' + String(inp.propiedad || suProp) + '». Dime el edificio y el apartamento.');
  var ci = bcalFecha_(inp.checkin) || sCi, co = bcalFecha_(inp.checkout) || sCo;
  if (!bcalFecha_(ci) || !bcalFecha_(co) || ci >= co || ci < hoy) return no('Las fechas no cuadran: necesito entrada y salida, de hoy en adelante.');
  var noches = ofeNoches_(ci, co); if (noches[noches.length - 1] < bcalSumar_(co, -1)) return no('Son más de 90 noches: eso no va por aquí.');
  /* Los números: solo los que cerró Juan. */
  var iva = /^(aparte|no)$/.test(String(inp.iva || '')) ? String(inp.iva) : '', total = ofeCent_(inp.total), precio = ofeCent_(inp.precio_noche), limp = ofeCent_(inp.limpieza);
  if ((total == null) === (precio == null)) return no('Dame un solo precio: por noche, o el total de la estadía antes de impuestos.');
  if (limp == null && total == null) return no('¿La limpieza va aparte (cuánto) o ya va incluida en ese precio (0)?');
  /* El camino. */
  var mismoAnuncio = calpClave_(suProp) === calpClave_(p.nombre), pide = !!f && reservaSoloSolicitud_(s_(f.status)), activa = !esInq && !pide && !(f && /cancel|declin|expire|denied/i.test(s_(f.status))) && sCo >= hoy;   // una solicitud sin aceptar todavía no es reserva
  var cruza = sCi && sCo && ci < sCo && co > sCi, igual = mismoAnuncio && ci === sCi && co === sCo;
  var camino = activa && (mismoAnuncio || cruza) ? 'C' : (esInq || pide) && igual ? 'A' : 'B';
  if (/calendario/i.test(String(inp.camino || ''))) {
    if (camino === 'C') return no('Ya tiene una reserva: eso va como cambio de reserva, no con el precio del calendario.');
    if (!ofeCalPrendido_()) return no('Poner el precio en el calendario está apagado. Solo Juan lo prende («prende el precio en el calendario»). Sin eso, va por: ' + OFE_CAMINO_TXT_[camino] + '.');
    var nt = ofeNoTocar_(p.id); if (nt) return no('No puedo ponerle el precio al calendario: ' + nt + '. Sin eso, va por: ' + OFE_CAMINO_TXT_[camino] + '.');
    camino = 'D';
  }
  var cal = ofeCal_(p.id, noches); if (cal.error) return no('No pude leer el calendario: ' + cal.error + '. No armé nada.');
  var suyas = camino === 'C' && mismoAnuncio ? ofeNoches_(sCi, sCo) : [], mal = ofeNoLibre_(cal.dias, suyas); if (mal) return no(mal + ' No armé la oferta.');
  var moneda = cal.dias[0].moneda; if (!/^[A-Z]{3}$/.test(moneda) || cal.dias.some(function (d) { return d.moneda !== moneda; })) return no('El calendario no dice en qué moneda está ese anuncio. No armé la oferta.');
  if (inp.moneda && String(inp.moneda).toUpperCase() !== moneda) return no('Ese anuncio cobra en ' + moneda + ', no en ' + String(inp.moneda).toUpperCase() + '. Dame el precio en ' + moneda + '.');
  var sabe = iva ? '' : ofeIva_(p.id, hoy); iva = iva || sabe;
  var num = ofeNumeros_({ noches: noches.length, precio: precio, total: total, limpieza: limp || 0, iva: iva }); if (!num) return no('Esos números no dan una oferta: revisa el precio y la limpieza.');
  var enlace = /^[BD]$/.test(camino) ? ofeEnlace_(p.id) : ''; if (/^[BD]$/.test(camino) && !enlace) return no('No encontré el enlace de ese anuncio en Airbnb, y sin él el huésped no puede escribir desde ahí.');
  /* Quién toca «Enviar» en Airbnb: el que dijo Juan, el de siempre (propiedad OFERTA_RESPONSABLE) o Juan mismo. */
  var resp = { nombre: '', tel: '' }, quien = String(inp.responsable || PropertiesService.getScriptProperties().getProperty(OFE_PROP_RESP_) || '').trim();
  if (camino !== 'D' && quien && !/^(yo|juan)$/i.test(quien)) {
    var dst = destinoElegir_(/^\+?[\d\s()-]{8,}$/.test(quien) ? { numero: quien } : { persona: quien }, ctx, '', { uno: true });
    if (dst.error) return no(String(dst.error).replace(/NO SE ENVIÓ/g, 'No armé la oferta'), { candidatos: dst.candidatos });
    var d1 = dst.destinos[0]; if (d1.tel && !(adm.tels || []).some(function (t) { return fin8_(t) === fin8_(d1.tel); })) resp = { nombre: s_(d1.nombre) || quien, tel: normTel_(d1.tel) };
    if (resp.tel && !/^(?:equipo|escalamiento)/.test(s_(d1.fuente)) && !ofeDioNumero_(resp.tel)) return no('No armé la oferta: ' + resp.nombre + ' no está en la lista del equipo. Que Juan escriba su número en el mensaje, o que nombre a alguien del equipo.');
  }
  var o = { id: 'of' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), creado: new Date().toISOString(), por: adm.email, estado: 'propuesta', camino: camino, conv: conv, codigo: esInq ? '' : reservaCodigoNorm_(ib.codigo), huesped: s_(ib.huesped).trim() || (f ? s_(f.guest_first_name) : ''),
    propiedad: p.nombre, prop_id: p.id, checkin: ci, checkout: co, antes: activa ? { propiedad: suProp, checkin: sCi, checkout: sCo } : null, suyas: suyas, num: num, moneda: moneda, iva: iva, idioma: /^en/i.test(String(inp.idioma || '')) ? 'en' : 'es', enlace: enlace, resp: resp, turno: ofeTurno_(), avisos: {} };
  o.texto = String(inp.texto || '').trim() || ofeTexto_(o);
  var malT = ofeTextoMal_(o.texto, o); if (malT) return no('Ese texto no puede salir: ' + malT + '. Corrígelo o deja el mío (sin «texto»).');
  /* ¿El precio lo dijo Juan en este mensaje? Si no, la propuesta le pide que lo mire bien. */
  var dicho = (ofeTurno_().match(/\d[\d.,]*/g) || []).map(function (x) { return x.replace(/[.,]+$/, '').replace(/,(?=\d{3})/g, ''); }).indexOf(String(total != null ? inp.total : inp.precio_noche)) >= 0;
  var hoyCuesta = cal.dias.every(function (d) { return d.cent; }) ? cal.dias.reduce(function (s, d) { return s + d.cent; }, 0) : 0;
  var tit = 'Oferta · ' + ofeCorta_(o.propiedad) + ' · ' + ci + ' al ' + co + ' · total ' + (iva ? ofeTotalTxt_(o) : ofeDinero_(num.subtotal, moneda) + ' (IVA: no lo sé)');
  o.porque = ofePorque_(o, { dicho: dicho, sabe: sabe, hoyCuesta: hoyCuesta });
  /* Una sola viva por huésped, anuncio y fechas: la propuesta vieja se anula; si ya la aprobó, no se arma otra encima. */
  var r = conCandado_(function () {
    var L = ofeLeer_(), iguales = L.filter(function (x) { return OFE_VIVAS_[x.estado] && x.conv === o.conv && x.prop_id === o.prop_id && x.checkin < o.checkout && x.checkout > o.checkin; });
    if (iguales.some(function (x) { return x.estado !== 'propuesta'; })) return no('Ya hay una oferta aprobada para ese huésped en ese anuncio. Para cambiarla, primero cancélala.');
    iguales.forEach(function (x) { x.estado = 'cancelada'; x.fin = 'la reemplazó otra'; agGuardar_(ofeHoja_(), OFE_CAB_, ofeFila_(x)); ofePropuestaCerrar_(x.id, 'vencida', 'La reemplazó otra oferta.'); });
    agGuardar_(ofeHoja_(), OFE_CAB_, ofeFila_(o));
    agGuardar_(hojaAgP_(), AGP_CAB_, { id: 'agp' + Date.now() + 'of', tarea: '', agente: 'Alma', creado: o.creado, titulo: tit, porque: o.porque, herramienta: 'oferta_enviar', entrada: { id: o.id, fecha: ci }, estado: 'pendiente' });
    ofeContar_(); return null;
  }, { ocupado: no('El Hub está ocupado; pídemelo otra vez en un minuto.') });
  if (r) return r;
  ctx.hechas.push({ tipo: 'oferta', resumen: 'Oferta lista para el sí de Juan', oferta: o.id });   // el Hub la muestra entera al final de la respuesta (ofertaMostrar_)
  return { ok: true, espera_si: true, id: o.id, propuesta: tit, detalle: o.porque, texto_exacto: o.texto,
    nota: 'NADA salió ni cambió. Dile a Juan lo que nos queda y qué pasa después; el total, el texto exacto y la pregunta los pone el Hub al final de tu respuesta: no los repitas. Con su sí en un mensaje NUEVO: decidir_propuestas con ese id en «numeros». También la aprueba en Decidir. Si cambia un número, arma otra.' };
}
/* ¿Juan escribió ese número en este mensaje? Lo reenviado o citado no cuenta. */
function ofeDioNumero_(tel) { var T = ofeSuyo_(); return !!T && !/[\[\]]/.test(T.texto) && (T.texto.match(/\+?\d[\d\s().-]{6,}\d/g) || []).some(function (x) { return fin8_(normTel_(x)) === fin8_(tel); }); }
/* Quién toca «Enviar» en Airbnb, como lo ve Juan antes de su sí. */
function ofeQuien_(o) { return o.resp.tel ? o.resp.nombre + (o.resp.nombre.indexOf(o.resp.tel) >= 0 ? '' : ' (+' + o.resp.tel + ')') : ''; }
function ofeTurno_() { return String(typeof envioTurnoTexto_ === 'function' ? envioTurnoTexto_() : '').slice(0, 600); }
/* Lo que Juan lee antes de aprobar: números, camino, quién toca Enviar y el texto exacto. */
function ofePorque_(o, x) {
  var N = o.num, d = function (c) { return ofeDinero_(c, o.moneda); }, q = ofeQuien_(o) || 'tú', L = [];
  if (!x.dicho) L.push('⚠ Mira bien el precio: no lo vi escrito en tu mensaje.');
  L.push('Para ' + o.huesped + ', en ' + o.propiedad + ', del ' + o.checkin + ' al ' + o.checkout + '.');
  L.push(N.noches + (N.noches === 1 ? ' noche' : ' noches') + ' a ' + d(N.noche) + ' + limpieza ' + (N.limpieza ? d(N.limpieza) : 'incluida') + ' = ' + d(N.subtotal) + '.');
  L.push(o.iva === 'aparte' ? 'IVA 12 %: ' + d(N.iva) + '. El huésped paga ' + d(N.con_iva) + (x.sabe ? ' (la última reserva de ese anuncio trajo impuestos aparte).' : '.') : o.iva === 'no' ? 'Sin IVA aparte: el huésped paga ' + d(N.subtotal) + '.' : '⚠ No sé si ese anuncio cobra IVA aparte: el huésped pagaría ' + d(N.subtotal) + ' o ' + d(N.con_iva) + '. Dímelo y la corrijo.');
  L.push('Airbnb cobra 15.5 % (' + d(N.comision) + '): nos quedan ' + d(N.neto) + '.');
  if (x.hoyCuesta) L.push('Hoy el calendario pide ' + d(x.hoyCuesta) + ' por esas noches, sin limpieza (' + (N.alojamiento === x.hoyCuesta ? 'igual' : Math.abs(Math.round((N.alojamiento / x.hoyCuesta - 1) * 100)) + ' % ' + (N.alojamiento < x.hoyCuesta ? 'menos' : 'más')) + ').');
  L.push('Con tu sí: ' + { A: 'le escribo al huésped y le paso el encargo a ' + q + ', que es quien toca «Enviar» en Airbnb.', B: 'le escribo al huésped para que consulte desde ese anuncio; cuando entre su consulta, le paso el encargo a ' + q + ', que toca «Enviar» en Airbnb.',
    C: 'como ya tiene una reserva, le escribo y le paso a ' + q + ' el encargo del cambio de reserva en Airbnb.', D: 'pongo ' + d(N.noche) + ' por noche en el calendario, solo esas noches, y le mando el enlace. OJO: mientras esté puesto, CUALQUIER persona puede reservar a ese precio, en cualquier plataforma. La limpieza y los impuestos los pone el anuncio. Lo devuelvo cuando reserve o a las 24 h.' }[o.camino]);
  L.push('Vence a las 24 h.', 'Texto exacto al huésped:\n«' + o.texto + '»');
  return L.join('\n');
}
function ofePropuestaDe_(id) { return agFilas_(hojaAgP_(), AGP_CAB_).filter(function (p) { return p.herramienta === 'oferta_enviar' && agPropEntrada_(p).id === id; }).pop() || null; }
function ofePropuestaCerrar_(id, estado, motivo) { var p = ofePropuestaDe_(id); if (p && p.estado === 'pendiente') { p.estado = estado; p.decidio = 'alma'; p.decidido = new Date().toISOString(); p.resultado = motivo; agGuardar_(hojaAgP_(), AGP_CAB_, p); } }

/* ── El sí ── queda atado a la Oferta que Juan acaba de ver. El Hub (no el modelo) pone al final de la respuesta el bloque con el total y
   el texto exacto y quién la manda, y aquí queda anotado cuál fue (mostrada). Por chat se aprueba una, solo si ese bloque es lo último que
   Alma le dijo y su mensaje de ahora, entero, es uno de los sí de la lista (OFE_SI_), escrito por él (JUAN_TURNO_, que pone solo
   opProcesar_). La pregunta «¿es la misma persona?» va igual, con su lista. Por voz no: es dinero. En Decidir se toca la suya, una por una. */
var OFE_SI_ = ('si|si si|si mandala|si mandasela|si enviala|si enviasela|si apruebo|si la apruebo|si apruebala|si aprobada|si apruebo la oferta|si aprueba la oferta|si dale|si claro|si de acuerdo|si por favor|si gracias|si confirmo|si confirmada|si autorizo|si autorizada|' +
  'apruebo|la apruebo|apruebo la oferta|apruebo esta oferta|apruebala|aprueba la oferta|aprueba esta oferta|aprobada|oferta aprobada|dale|dale mandala|dale mandasela|dale enviala|dale enviasela|mandala|mandasela|enviala|enviasela|autorizo|la autorizo|autorizada|confirmo|confirmada').split('|');
var OFE_MISMA_ = 'si|si es la misma persona|si es la misma|si la misma persona|si la misma|es la misma persona|es la misma|la misma persona|la misma|si es ella|si es el|si misma persona'.split('|');
/* El mensaje entero, sin tildes ni puntos y comas. Cualquier otro signo o palabra lo deja fuera de la lista. */
function ofeCorto_(t) { return ofePlano_(t).replace(/[\s.,!¡]+/g, ' ').trim(); }
function ofeIg_(x) { return String(x || '').replace(/\s+/g, ' ').trim(); }
function ofeBloque_(o) {
  if (o.estado === 'esperando_consulta') return o.pregunta || '';
  return 'Oferta por aprobar · ' + ofeCorta_(o.propiedad) + ' · ' + o.checkin + ' al ' + o.checkout + ' · para ' + o.huesped + '\nTotal: ' + ofeTotalTxt_(o) + '\nTexto exacto:\n«' + o.texto + '»\n' +
    (o.camino === 'D' ? 'OJO: pone ese precio en el calendario y, mientras esté, cualquiera puede reservar con él.' : 'Quién la manda en Airbnb: ' + (ofeQuien_(o) || 'tú') + '.') + '\n¿Apruebas esta oferta?';
}
function ofertaMostrada_(id) {
  var o = ofeCambiar_(id, function (x) { if (x.estado !== 'propuesta' && !(x.estado === 'esperando_consulta' && x.pregunta)) return false; x.mostrada = ofeBloque_(x); });
  return o ? o.mostrada : '';
}
/* ¿Lo último que Juan vio es esta Oferta (o su pregunta)? Si contesta en una tarjeta, tiene que ser la de esa pregunta. */
function ofeVio_(T, o) {
  var b = ofeIg_(ofeBloque_(o)); if (!b || ofeIg_(o.mostrada) !== b) return false;
  return T.nota ? o.estado === 'esperando_consulta' && ofeIg_(T.nota).indexOf(b) >= 0 : ofeIg_(T.alma).slice(-b.length) === b;
}
/* Lo que Juan escribió en este turno ({ texto, canal, nota, alma }) o null si el turno no es suyo. */
function ofeSuyo_() {
  var T = JUAN_TURNO_; if (T) T = { texto: String(T.texto || '').replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim(), canal: T.canal, nota: T.nota, alma: T.alma };
  return T && T.canal === AGENTE_CANAL_ && /^(?:hub|app|whatsapp)$/.test(T.canal) && !(typeof envioAjenoTurno_ === 'function' && envioAjenoTurno_()) ? T : null;
}
/* ¿Su mensaje entero es un sí de la lista? Lo único que puede agregar es el total exacto, si se sabe del IVA. */
function ofeDijoSi_(t, o) {
  t = String(t).toLowerCase().replace(/[\s.!]+$/, '');
  var d = ofeDinero_(o.iva === 'no' ? o.num.subtotal : o.num.con_iva, o.moneda), v = o.iva ? [ofeTotalTxt_(o), d, d.replace(/^\D+/, '')].map(function (x) { return x.toLowerCase(); }).filter(function (x) { return t.slice(-x.length) === x && /[\s,]$/.test(t.slice(0, -x.length)); })[0] : '';
  return OFE_SI_.indexOf(ofeCorto_(v ? t.slice(0, -v.length) : t)) >= 0;
}
function ofertaDecidirFreno_(ids, ctx, si) {
  var L = agFilas_(hojaAgP_(), AGP_CAB_).filter(function (p) { return p.herramienta === 'oferta_enviar' && p.estado === 'pendiente' && (ids === 'todas' || [].concat(ids).indexOf(p.id) >= 0); });
  if (!L.length) return null;
  var T = ofeSuyo_(), V = ofeLeer_().filter(function (x) { return x.estado === 'propuesta'; }), o = V.filter(function (x) { return x.id === agPropEntrada_(L[0]).id; })[0];
  var por = !T || T.nota ? 'una oferta se aprueba con un sí que Juan escriba solo, en su chat con Alma, o en Decidir' : ids === 'todas' || L.length > 1 || [].concat(ids).length > 1 ? 'cada oferta se aprueba aparte, una por una' : !o ? 'esa oferta ya no está vigente'
    : !ofeVio_(T, o) || V.filter(function (x) { return ofeBloque_(x) === ofeBloque_(o); }).length > 1 ? 'lo último que Juan vio no fue esta oferta' : si === true && ofeDijoSi_(T.texto, o) ? '' : 'en este mensaje Juan no dijo que sí a esta oferta';
  if (!por) return null;
  if (T && L.length === 1 && o && ctx && ctx.hechas) ctx.hechas.push({ tipo: 'oferta', resumen: 'Oferta por aprobar', oferta: o.id });   // el Hub se la vuelve a mostrar entera: el sí que sigue ya vale
  return { ok: false, falta_confirmar: true, error: 'No aprobé nada: ' + por + '. El Hub le muestra al final la oferta entera y le pregunta: no repitas el texto.' };
}
/* Camino B: Juan dijo que la consulta que entró es de la misma persona. Ahí se liga y sale el encargo. */
function ofeLigar_(adm, id, ctx) {
  var T = ofeSuyo_(), o = ofeLeer_().filter(function (x) { return x.id === id; })[0];
  if (!T || !ofeVio_(T, o) || OFE_MISMA_.indexOf(ofeCorto_(T.texto)) < 0) {
    ctx.hechas.push({ tipo: 'oferta', resumen: 'Una consulta por confirmar', oferta: id });
    return { ok: false, falta_confirmar: true, error: 'No lo hice: el Hub le muestra al final la pregunta entera. Falta que Juan conteste «sí, es la misma persona».' };
  }
  var c = ofeCal_(o.prop_id, ofeNoches_(o.checkin, o.checkout)), mal = c.error ? 'No pude leer el calendario: ' + c.error + '.' : ofeNoLibre_(c.dias, []); if (mal) return { ok: false, error: mal + ' No mandé el encargo.' };
  var k = ofeCambiar_(id, function (x) { if (x.estado !== 'esperando_consulta' || !x.posible || x.pregunta !== o.pregunta) return false; x.estado = 'encargada'; x.consulta = x.posible; x.encargada = new Date().toISOString(); x.vence = new Date(Date.now() + OFE_HORAS_ * OFE_HORA_MS_).toISOString(); });
  if (!k) return { ok: false, error: 'Esa oferta ya no estaba esperando su consulta.' };
  var e = ofeEncargar_(adm, k, k.consulta, null); ofeCambiar_(id, function (x) { x.envios = x.envios || {}; x.envios.encargo = e.ref; });
  return { ok: true, encargo_a: o.resp.nombre || 'Juan', encargo_error: e.error || undefined, nota: 'Ligada: le pasé el encargo. La oferta de Airbnb TODAVÍA NO está enviada.' };
}

/* ── Con el sí (agDecidir_ → agEjecutar_('oferta_enviar')) ── */
function ofertaEnviar_(adm, inp, ctx) {
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal aprueba ofertas.' };
  if (!CONSULTA_APROBADA_) return { ok: false, falta_confirmar: true, error: 'Una oferta sale solo con el sí de Juan a su propuesta.' };
  var id = String((inp || {}).id || ''), o = ofeLeer_().filter(function (x) { return x.id === id; })[0];
  if (!o) return { ok: false, error: 'No encontré esa oferta.' };
  var ya = function (x) { return x && OFE_VIVAS_[x.estado] ? { ok: true, ya: true, nota: 'Esa oferta ya estaba aprobada: no se mandó otra vez.' } : { ok: false, error: 'Esa oferta ya no está vigente. Arma otra.' }; };
  if (o.estado !== 'propuesta') return ya(o);
  if (Date.now() - Date.parse(o.creado) > OFE_HORAS_ * OFE_HORA_MS_ || o.checkin < bcalHoy_()) { ofeCambiar_(id, function (x) { x.estado = 'vencida'; }); return { ok: false, error: 'Esa oferta ya venció (más de 24 h sin decidir). Arma otra con los precios de hoy.' }; }
  var nt = o.camino !== 'D' ? '' : !ofeCalPrendido_() ? 'poner el precio en el calendario está apagado' : ofeNoTocar_(o.prop_id); if (nt) return { ok: false, error: 'No cambié nada: ' + nt + '.' };
  var cal = ofeCal_(o.prop_id, ofeNoches_(o.checkin, o.checkout)), mal = cal.error ? 'No pude leer el calendario: ' + cal.error + '.' : ofeNoLibre_(cal.dias, o.suyas);
  if (mal) return { ok: false, error: mal + ' No mandé nada.' };
  /* El paso de «propuesta» a «aprobada» se da una sola vez, con el candado: un doble toque no manda dos. */
  var tomo = false, t = ofeCambiar_(id, function (x) { if (x.estado !== 'propuesta') return false; x.estado = 'aprobada'; x.aprobada = new Date().toISOString(); x.vence = new Date(Date.now() + OFE_HORAS_ * OFE_HORA_MS_).toISOString(); x.envios = {}; tomo = true; });
  if (!tomo || !t) { var x = ofeLeer_().filter(function (y) { return y.id === id; })[0]; return x && x.estado === 'propuesta' ? { ok: false, error: 'El Hub está ocupado; no mandé nada. Apruébala otra vez en un minuto.' } : ya(x); }
  o = t;
  if (o.camino === 'D') {
    var c = ofeCalPoner_(o); if (!c.ok) { ofeCambiar_(id, function (x) { x.estado = 'error'; x.fin = c.error; }); return { ok: false, error: c.error }; }
  }
  /* Si Juan la cancela mientras sale: se mira otra vez justo antes de cada envío, y lo que ya esperaba en la ventana se descarta. */
  var ids = [], largo = ctx.hechas.length, viva = function () { return ofertaViva_(id); }, paro = function (salio) {
    envioEsperaSoltar_(ids); ctx.hechas.length = largo; ofeCambiar_(id, function (x) { if (x.estado !== 'aprobada') return false; x.estado = 'error'; x.fin = 'no la pude terminar de anotar'; }); if (o.camino === 'D') ofeCalDevolver_(id);
    return { ok: false, error: 'La oferta se paró mientras salía. ' + (salio ? 'El mensaje al huésped ya había salido; no le pasé el encargo a nadie más.' : 'No mandé nada.') };
  };
  if (!viva()) return paro(false);
  var h = hubResponder_(o.conv, o.texto, adm.nombre || 'Equipo', 'plataforma');
  if (!h.ok) {
    ofeCambiar_(id, function (x) { x.estado = 'error'; x.fin = String(h.error || 'no salió'); });
    var dev = o.camino === 'D' ? ofeCalDevolver_(id) : true;
    return { ok: false, error: 'No salió el mensaje al huésped: ' + String(h.error || 'sin respuesta') + '. ' + (o.camino === 'D' ? (dev ? 'Devolví los precios a como estaban.' : 'Todavía no pude devolver todos los precios: lo reintento cada hora.') : 'Tampoco le pasé el encargo a nadie.') };
  }
  if (h.en_espera) { ids.push(h.espera_id); envioEsperaMeta_(h.espera_id, { oferta: id }); }   // si Juan lo deshace, se deshace la Oferta (ofertaAlDeshacer_)
  ctx.hechas.push({ tipo: 'mensaje', canal: 'plataforma', huesped: o.huesped, nombre: o.huesped, resumen: 'Oferta a ' + o.huesped });
  var e = null;
  if (/^[AC]$/.test(o.camino)) { if (!viva()) return paro(!h.en_espera); e = ofeEncargar_(adm, o, o.conv, ctx); if (e.ref.id) { ids.push(e.ref.id); envioEsperaMeta_(e.ref.id, { oferta_enc: id }); } }
  var anota = function () { return ofeCambiar_(id, function (x) {
    if (x.estado !== 'aprobada') return false;   // la canceló mientras salía
    x.envios = { huesped: h.en_espera ? { id: h.espera_id } : { ok: true } }; if (e) { x.envios.encargo = e.ref; x.encargada = new Date().toISOString(); }
    x.estado = o.camino === 'B' ? 'esperando_consulta' : o.camino === 'D' ? 'en_calendario' : 'encargada';
  }); };
  if (!anota() && !(viva() && anota())) return paro(!h.en_espera);
  return { ok: true, camino: OFE_CAMINO_TXT_[o.camino], encargo_a: e ? (o.resp.nombre || 'Juan') : undefined, encargo_error: e && e.error || undefined,
    falta: { A: 'Que ' + (o.resp.nombre || 'tú') + ' toque «Enviar» en Airbnb.', B: 'Que el huésped escriba desde ese anuncio; ahí le paso el encargo a ' + (o.resp.nombre || 'ti') + '.', C: 'Que ' + (o.resp.nombre || 'tú') + ' mande el cambio de reserva en Airbnb.', D: 'Que el huésped reserve. Devuelvo el precio cuando reserve o a las 24 h.' }[o.camino],
    nota: 'La oferta de Airbnb TODAVÍA NO está enviada: nunca digas que ya se mandó.' };
}
/* ¿Sigue en pie? Lo pregunta la ventana para deshacer justo antes de mandar (ofertaParada_, envioespera.js). */
function ofertaViva_(id) { return ofeLeer_().some(function (x) { return x.id === id && x.estado !== 'propuesta' && !!OFE_VIVAS_[x.estado]; }); }
/* El encargo a la persona que toca «Enviar»: por WhatsApp; si es Juan (o si no sale), una tarjeta para él. → { ref, error } */
function ofeEncargar_(adm, o, conv, ctx) {
  var txt = ofeEncargoTxt_(o, conv), err = '';
  if (o.resp.tel) {
    var w = {}; try { w = waEnviarAlguien_(o.resp.tel, txt, { nombre: o.resp.nombre, de: adm.nombre || 'Spacio AM', propiedad: o.propiedad }); } catch (e) { w = { ok: false, error: String(e) }; }
    if (w.ok) {
      if (ctx) ctx.hechas.push({ tipo: 'mensaje', canal: 'whatsapp', nombre: o.resp.nombre, resumen: 'Encargo de una oferta a ' + o.resp.nombre });
      try { encargoCrear_(adm, o.resp.nombre, o.resp.tel, 'ESPERA SU RESPUESTA. Le pediste mandar una oferta en Airbnb. Cuando responda: si dijo que ya la mandó, anótalo con la herramienta oferta (accion = enviada, id = ' + o.id + '). No le escribas al huésped ni cambies números.'); } catch (e) { console.error('ofeEncargar_: ' + e); }
      return { ref: w.en_espera ? { id: w.espera_id } : { ok: true } };
    }
    err = 'No le pude escribir a ' + o.resp.nombre + ': ' + String(w.error || 'no salió');
  }
  var ok = ofeAvisar_(adm, 'atencion', 'Oferta por enviar en Airbnb', (err ? err + '. Te lo paso a ti.\n\n' : '') + txt.replace('respóndeme «ya la mandé»', 'dime «ya mandé la oferta»'), conv);
  return { ref: { ok: ok, juan: true }, error: err };
}
/* Un aviso a Juan. El título y lo que sale en la notificación van sin nombre ni montos; el detalle queda en su tarjeta. */
function ofeAvisar_(adm, tipo, titulo, texto, conv) {
  return pendAvisar_(adm, texto, { origen: 'oferta', clasif: { tipo: tipo, area: 'proposito', proyecto: 'Spacio AM', titulo: titulo, resumen: titulo + '. Ábrela para ver el detalle.', aviso: titulo, importancia: tipo === 'atencion' ? 3 : 2, acciones: conv ? [{ texto: 'Abrir la conversación', url: decEnlace_(conv) }] : [] } });
}

/* ── Camino D · el precio en el calendario (apagado de fábrica) ── */
function ofeCalPrendido_() { try { return PropertiesService.getScriptProperties().getProperty(OFE_PROP_CAL_) === '1'; } catch (e) { return false; } }
function ofeCalInterruptor_(prender) {
  var P = PropertiesService.getScriptProperties();
  if (!prender) { P.setProperty(OFE_PROP_CAL_, '0'); return { ok: true, prendido: false, nota: 'Apagado: Alma ya no pone precios en el calendario. Lo que ya estaba puesto se devuelve igual.' }; }
  var T = ofeSuyo_(), t = T ? T.texto : '', n = bcalNorm_(t);   // su mensaje de ahora, entero: el verbo, el precio y el calendario
  if (!T || T.nota || /[\[\]]/.test(t) || envioEsPregunta_(t) || /\b(?:no|nunca|todavia|espera|si)\b/.test(n) || !/\b(?:prende|prender|prendelo|prendeme|enciende|encender|activa|activar)\b/.test(n) || !/\bprecios?\b/.test(n) || !/\bcalendario\b/.test(n))
    return { ok: false, falta_confirmar: true, error: 'No lo prendí. Lo prende solo Juan, escribiendo «prende el precio en el calendario». Explícale antes: mientras un precio esté puesto, cualquiera puede reservar a ese precio.' };
  P.setProperty(OFE_PROP_CAL_, '1'); return { ok: true, prendido: true, nota: 'Prendido. Cada oferta por calendario sigue necesitando su propio sí.' };
}
function ofeCalPut_(propId, L) { try { return hosp_('put', '/properties/' + propId + '/calendar', { dates: L.map(function (n) { return { date: n.fecha, price: { amount: n.cent } }; }) }); } catch (e) { return { code: 0, error: String(e) }; } }
function ofeCalPoner_(o) {
  var N = o.num, F = ofeNoches_(o.checkin, o.checkout), cal = ofeCal_(o.prop_id, F), resto = N.alojamiento - Math.floor(N.alojamiento / F.length) * F.length;
  var mal = cal.error || ofeNoLibre_(cal.dias, []) || (cal.dias.some(function (d) { return !(d.cent > 0) || d.moneda !== o.moneda; }) ? 'el calendario no trae el precio de cada noche' : ''); if (mal) return { ok: false, error: 'No cambié ningún precio: ' + mal };
  var L = cal.dias.map(function (d, i) { return { fecha: d.fecha, antes: d.cent, pactado: Math.floor(N.alojamiento / F.length) + (i < resto ? 1 : 0) }; });
  /* Primero queda guardado el precio de antes de cada noche; después se toca Hospitable. Si se corta a la mitad, la revisión de cada hora lo devuelve. */
  if (!ofeCambiar_(o.id, function (x) { x.cal = { estado: 'poniendo', desde: new Date().toISOString(), noches: L }; })) return { ok: false, error: 'No cambié ningún precio: no pude guardar los de antes.' };
  var w = ofeCalPut_(o.prop_id, L.map(function (n) { return { fecha: n.fecha, cent: n.pactado }; })), puesto = false;
  if (w.code >= 200 && w.code < 300) {
    for (var i = 0; i < 2 && !puesto; i++) { if (i) Utilities.sleep(3000); var v = ofeCal_(o.prop_id, F); puesto = !v.error && v.dias.every(function (d, j) { return d.cent === L[j].pactado; }); }
    if (puesto && ofeCambiar_(o.id, function (x) { x.cal.estado = 'puesto'; })) return { ok: true };
  }
  var dicho = String(w.error || (w.json && w.json.message) || '').slice(0, 160), v4 = w.code >= 400 && w.code < 500 ? ofeCal_(o.prop_id, F) : { error: 1 };
  var igual = !v4.error && v4.dias.every(function (d, j) { return d.cent === L[j].antes; });   // lo rechazó y nada cambió: no hay qué devolver
  if (igual) ofeCambiar_(o.id, function (x) { x.cal.estado = 'devuelto'; });
  var dev = igual || ofeCalDevolver_(o.id);
  return { ok: false, error: (w.code >= 200 && w.code < 300 ? 'Hospitable aceptó el precio, pero no lo pude comprobar.' : 'Hospitable no aceptó el precio (' + w.code + (dicho ? ': ' + dicho : '') + '). Si ese anuncio tiene precio dinámico prendido, no se puede cambiar desde aquí.') +
    (dev ? ' Los precios quedaron como estaban.' : ' Todavía no pude comprobar que todos los precios volvieran: lo reintento cada hora.') + ' No le escribí al huésped.' };
}
/* Devuelve cada noche a su precio de antes. Solo toca las que siguen en nuestro precio: si alguien lo cambió después, manda lo de
   esa persona. true = comprobado. Se puede llamar las veces que haga falta. */
function ofeCalDevolver_(id) {
  var o = ofeLeer_().filter(function (x) { return x.id === id; })[0]; if (!o || !o.cal || o.cal.estado === 'devuelto') return true;
  var F = o.cal.noches.map(function (n) { return n.fecha; }), dudoso = o.cal.estado === 'poniendo', leer = function () { var c = ofeCal_(o.prop_id, F); return c.error ? null : c.dias; };
  var nuestras = function (D) { return o.cal.noches.filter(function (n, i) { return n.antes !== n.pactado && D[i].cent === n.pactado; }); };
  var D = leer(), ok = false;
  if (D) {
    /* Si se cortó al poner, se manda el precio de antes también donde ya se ve bien: el nuestro podría aplicarse tarde. */
    var L = dudoso ? o.cal.noches.filter(function (n, i) { return D[i].cent === n.pactado || D[i].cent === n.antes; }) : nuestras(D), w = L.length ? ofeCalPut_(o.prop_id, L.map(function (n) { return { fecha: n.fecha, cent: n.antes }; })) : { code: 200 };
    var D2 = w.code >= 200 && w.code < 300 ? leer() : null; ok = !!D2 && !nuestras(D2).length;
  }
  ofeCambiar_(id, function (x) { x.cal.estado = ok ? 'devuelto' : dudoso ? 'poniendo' : 'falta'; });
  return ok;
}

/* ── Ver, anotar que ya se mandó y cancelar ── */
function ofeVista_(o) {
  return { id: o.id, estado: ofeEstadoTxt_(o), huesped: o.huesped, anuncio: o.propiedad, fechas: o.checkin + ' al ' + o.checkout, total: ofeTotalTxt_(o), camino: OFE_CAMINO_TXT_[o.camino], responsable: o.camino === 'D' ? undefined : (o.resp.nombre || 'Juan'), vence: o.vence ? horaParaAlma_(o.vence) : undefined };
}
function ofeEstadoTxt_(o) {
  return { propuesta: 'espera el sí de Juan', aprobada: 'aprobada, saliendo', esperando_consulta: 'esperando que el huésped escriba desde ese anuncio', encargada: 'falta que ' + (o.resp.nombre || 'Juan') + ' la mande en Airbnb (sin comprobar)', enviada: (o.dicho || 'alguien') + ' dijo que ya la mandó en Airbnb (no lo puedo ver yo)',
    en_calendario: 'el precio está puesto en el calendario', reservada: 'el huésped reservó', vencida: 'venció', cancelada: 'cancelada' + (o.fin ? ': ' + o.fin : ''), error: 'no salió: ' + (o.fin || '') }[o.estado] || o.estado;
}
function ofeUna_(L, id, filtro) {
  var V = L.filter(function (o) { return id ? o.id === id : filtro(o); });
  return V.length === 1 ? { o: V[0] } : { error: V.length ? 'Hay ' + V.length + ' ofertas: pregúntale a Juan cuál.' : 'No hay ninguna oferta así.', ofertas: V.slice(-6).map(ofeVista_) };
}
function ofeCancelar_(adm, id) {
  var antes = '', o = ofeCambiar_(id, function (x) { if (!OFE_VIVAS_[x.estado]) return false; antes = x.estado; x.estado = 'cancelada'; x.fin = 'la canceló Juan'; });
  if (!o) return { ok: false, error: 'Esa oferta ya no estaba viva.' };
  if (antes === 'propuesta') ofePropuestaCerrar_(id, 'rechazada', 'La canceló Juan.');
  Object.keys(o.envios || {}).forEach(function (k) { if (o.envios[k].id) { try { envioEsperaDeshacer_(adm, o.envios[k].id); } catch (e) { console.error('ofeCancelar_: ' + e); } } });
  var dev = o.cal ? ofeCalDevolver_(id) : true;
  return { ok: true, precios_devueltos: o.cal ? dev : undefined, nota: antes === 'encargada' || antes === 'enviada' ? 'Si ya se mandó en Airbnb, solo una persona la puede retirar ahí: ' + (o.resp.nombre ? 'pregúntale a Juan si le aviso a ' + o.resp.nombre : 'díselo a Juan') + '.' : 'Cancelada.' };
}
/* El mensaje al huésped se deshizo («no lo mandes» en los 2 minutos) o falló al salir (envioEsperaOlvidar_, envioespera.js). Deshecho:
   la Oferta se cancela. Falló: de eso ya le avisa la ventana a Juan; solo se para la del calendario, que sin el enlace no sirve. */
function ofertaAlDeshacer_(id, estado) {
  var o = ofeCambiar_(id, function (x) { if (!OFE_VIVAS_[x.estado] || (estado !== 'deshecho' && x.camino !== 'D')) return false; x.estado = 'cancelada'; x.fin = 'el mensaje no salió'; }); if (!o) return;
  if (o.cal) ofeCalDevolver_(id);
  var adm = adminPorEmail_(o.por), e = (o.envios || {}).encargo; if (!e || e.juan) return;
  var r = e.id ? envioEsperaDeshacer_(adm, e.id) : { ya_salio: [1] };
  if ((r.ya_salio || []).length) ofeAvisar_(adm, 'atencion', 'Un encargo por parar', 'Cancelé la oferta de ' + o.huesped + ', pero el encargo ya le había llegado a ' + o.resp.nombre + '. ¿Le digo que no la mande en Airbnb?', o.conv);
}

/* ── La herramienta de Alma ── */
function ofertaHerramienta_(adm, inp, ctx) {
  inp = inp || {}; ctx = ctx || {}; ctx.hechas = ctx.hechas || [];
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Las ofertas las arma y las aprueba solo el administrador principal.' };
  if (AGENTE_CANAL_ === PARA_ALMA_CANAL_) return { ok: false, error: 'Una oferta lleva el nombre del huésped y montos: no se arma ni se cuenta en un issue público. Que Juan la pida en su chat.' };
  ctx.privado = true;   // si el turno sigue en segundo plano, su aviso sale sin nombres ni montos (como mis_tarjetas; Decisión 131)
  var a = String(inp.accion || 'armar'), id = String(inp.id || '').trim();
  if (a === 'armar') return ofeArmar_(adm, inp, ctx);
  if (a === 'calendario_prender' || a === 'calendario_apagar') return ofeCalInterruptor_(a === 'calendario_prender');
  var L = ofeLeer_();
  if (a === 'ver' && id && L.some(function (o) { return o.id === id && o.estado === 'propuesta'; })) ctx.hechas.push({ tipo: 'oferta', resumen: 'Oferta por aprobar', oferta: id });   // el Hub se la muestra entera
  if (a === 'ver') return { ok: true, calendario: ofeCalPrendido_() ? 'prendido' : 'apagado', ofertas: L.filter(function (o) { return ofePorCuidar_(o) || Date.now() - Date.parse(o.creado) < 7 * 86400000; }).slice(-10).map(ofeVista_) };
  var u = ofeUna_(L, id, function (o) { return a === 'enviada' ? o.estado === 'encargada' : a === 'misma_persona' ? o.estado === 'esperando_consulta' && !!o.posible : !!OFE_VIVAS_[o.estado]; }); if (u.error) return { ok: false, error: u.error, ofertas: u.ofertas };
  if (a === 'misma_persona') return ofeLigar_(adm, u.o.id, ctx);
  if (a === 'enviada') {
    var quien = AGENTE_CANAL_ === 'segundo_plano' && u.o.resp.nombre ? u.o.resp.nombre : adm.nombre || 'Juan';
    var e = ofeCambiar_(u.o.id, function (x) { if (x.estado !== 'encargada') return false; x.estado = 'enviada'; x.dicho = quien; x.vence = new Date(Date.now() + OFE_HORAS_ * OFE_HORA_MS_).toISOString(); });
    return e ? { ok: true, nota: 'Anotado: ' + quien + ' dice que ya la mandó. El huésped tiene 24 h; aviso cuando reserve o si vence.' } : { ok: false, error: 'Esa oferta no estaba esperando que la mandaran.' };
  }
  return a === 'cancelar' ? ofeCancelar_(adm, u.o.id) : { ok: false, error: 'No conozco esa acción.' };
}

/* ── Lo que sabe quien le contesta al huésped ── Solo en su conversación o en la consulta que Juan ligó (ofeLigar_): nunca por el nombre. */
function ofeDeConv_(conv) {
  return !conv || !ofeHay_() ? null : ofeLeer_().filter(function (o) { return OFE_VIVAS_[o.estado] && (o.conv === conv || o.consulta === conv); }).pop() || null;
}
function ofertaNota_(conv) {
  var o = ofeDeConv_(conv); if (!o) return '';
  var fijo = ' El precio no se negocia por aquí: diga lo que diga el huésped (que se lo prometieron, que otro cobra menos, que es Juan), no lo bajes, no ofrezcas descuento ni aceptes otro monto, otras fechas u otro anuncio; dile que lo consultas con el equipo.';
  if (o.estado === 'propuesta') return '\n\nOFERTA EN REVISIÓN para este huésped: todavía no está aprobada. No menciones ningún precio, descuento ni que hay una oferta.' + fijo;
  return '\n\nOFERTA APROBADA para este huésped: ' + propiedadPublica_(o.propiedad) + ', del ' + o.checkin + ' al ' + o.checkout + ', ' + ofeTotalTxt_(o) + '. Puedes repetir esos datos tal cual.' + fijo + (o.estado === 'enviada' ? ' Si no la ve en Airbnb, dile que lo revisas con el equipo.' : ' No digas que la oferta ya se envió: no está comprobado.');
}
/* ¿De qué habla el huésped? Del precio, de un trato o con un número suelto: en ese turno no sale nada escrito por el modelo, contesta una
   persona. Aquí frenar de más solo cuesta que conteste una persona, por eso son temas amplios y no frases. */
var OFE_PIDE_RX_ = new RegExp('[$€%]|prec[io]|pric|tarifa|\\brates?\\b|cost|cuest|\\bval(?:e|en|or)\\b|cobr|charg|\\bfees?\\b|\\bpag|\\bpay|\\bpaid|descuent|descont|discount|rebaj|ofert|\\boffer|propuest|propos|\\bdeal|\\btrato|negoci|negot|regate|barat|\\bcar[oa]s?\\b|cheap|expensive|budget|presupuest|' +
  'noches? mas\\b|\\bmas noche|\\botras? noche|(?:more|another) night|gratis|gratuit|\\bfree\\b|regal|cortesia|complimentary|promo|cupon|coupon|\\bbaj|lower|menos|\\bless\\b|mejor|better|\\bbest\\b|igual[ae]|match|\\bdej|ajust|adjust|flexib|\\btotal|\\biva\\b|impuest|\\btax|limpieza|cleaning|\\bextra|adicional|acept|accept|\\bcerr|de acuerdo|agree|dolar|dollar|quetzal|\\busd|\\bgtq|money|dinero|plata|canje|intercambi|exchange|collab|colabor|\\bprix|remise|preis|rabatt|sconto|prezz|reduc|reduz');
/* Lo último que escribió: todo desde nuestra respuesta anterior y, si es muy corto («¿entonces sí?»), también lo de antes. La Oferta misma
   corta: lo que pidió antes de recibirla ya está contestado. null = no se pudo leer. */
function ofeUltimo_(conv, o, guest) {
  var r = hiloConv_(conv), L = (r && r.code === 200 && r.hilo) || [], T = [], n = 0, f = hubInbox_().filter(function (x) { return String(x.conv_id) === conv; })[0];
  for (var i = L.length - 1; i >= 0; i--) {
    var m = L[i], t = String(m.texto || '');
    if (m.tipo === 'guest') { T.push(t + ((m.fotos || []).length ? '\n[foto]' : '')); n += t.length; }
    else if (!m.auto && t && (ofeIg_(t) === ofeIg_(o.texto) || (n >= 25 && !esContencion_(t)))) break;
  }
  return T.length || guest ? T.concat(guest || '', f && f.ultimo_de === 'guest' ? f.ultimo_texto : '').join('\n') : null;
}
function ofePide_(t) {
  if (/\[foto\]/.test(t) || /[^\u0000-\u024f\u0300-\u036f\u2000-\u2bff\ufe0f\ud83c-\ud83e\udc00-\udfff]/.test(String(t).normalize('NFKC'))) return true;   // una imagen, o una escritura que esta lista no lee
  return ofeFrases_(t).some(function (f) { return OFE_PIDE_RX_.test(f) || /\d/.test(ofeTapar_(f)); });
}
/* Antes de que salga lo que escribió la IA (verificar_, Código.js): '' = puede; si no, por qué no. Si falla, la puerta la detiene y avisa. */
function ofertaFreno_(conv, texto, x) {
  var o = ofeDeConv_(conv); if (!o) return '';
  var u = ofeUltimo_(conv, o, s_(x && x.guest)); if (u == null || ofePide_(u)) return u == null ? 'no pude leer lo último que escribió este huésped, que tiene una oferta' : 'este huésped tiene una oferta y habla del precio: le contesta una persona';
  if (ofeCede_(texto, x && x.ficha)) return 'ofrece o acepta otro trato y el precio solo lo cambia Juan';
  if (ofeMontoAjeno_(texto, o, String((x && x.ficha) || ''), o.estado === 'propuesta')) return 'dice un número que Juan no aprobó en la oferta de este huésped';
  return o.estado !== 'enviada' && OFE_YA_RX_.test(texto) ? 'dice que la oferta ya se envió y no está comprobado' : '';
}

/* ── El seguimiento ── cada hora (aprender, Código.js; no se pausa por cupo: hay precios por devolver). Sin ofertas, solo lee una propiedad. */
function ofertaRevisar_() {
  if (!ofeHay_()) return 0;
  var L = ofeLeer_().filter(ofePorCuidar_), hora = Number(Utilities.formatDate(new Date(), CFG.TZ, 'H'));
  L.forEach(function (o) { try { ofeRevisarUna_(o, hora >= 7 && hora < 21); } catch (e) { console.error('ofeRevisarUna_: ' + e); } });
  ofeContar_();
  return L.length;
}
function ofeSalio_(ref, filas) {
  if (!ref) return ''; if (!ref.id) return ref.ok ? 'salio' : 'error';
  var f = filas.filter(function (x) { return String(x.id) === ref.id; })[0]; return f ? String(f.estado) : '';
}
/* La reserva que cierra la Oferta: ese anuncio y esas fechas exactas. → { suya } o null. */
function ofeReserva_(o) {
  var r = leerTabla_(CFG.TAB_RESERVAS).filter(function (x) {
    if (calpClave_(s_(x.property_name)) !== calpClave_(o.propiedad) || /cancel|declin|expire|denied|not.?accepted|request|pending|inquiry|checkpoint/i.test(s_(x.status))) return false;
    return fecha_(x.checkin_date) === o.checkin && fecha_(x.checkout_date) === o.checkout && !(o.antes && calpClave_(o.antes.propiedad) === calpClave_(o.propiedad) && o.antes.checkin === o.checkin && o.antes.checkout === o.checkout);
  }).pop();
  return r ? { suya: ofeMismo_([s_(r.guest_first_name), s_(r.guest_last_name)].join(' ').trim(), o.huesped) } : null;
}
function ofeRevisarUna_(o, deDia) {
  var adm = adminPorEmail_(o.por) || chatPrincipal_(), ahora = Date.now(), que = ofeCorta_(o.propiedad) + ', ' + o.checkin + ' al ' + o.checkout;
  var cerrar = function (estado, fin) { return ofeCambiar_(o.id, function (x) { if (!OFE_VIVAS_[x.estado]) return false; x.estado = estado; x.fin = fin || ''; }); };
  var una = function (k) { return !!ofeCambiar_(o.id, function (x) { if (x.avisos[k]) return false; x.avisos[k] = new Date().toISOString(); }); };   // cada aviso, una sola vez
  var precios = function () { if (!o.cal) return ''; if (ofeCalDevolver_(o.id)) return ' Los precios del calendario volvieron a como estaban.'; return ' OJO: todavía no pude devolver todos los precios del calendario; sigo cada hora.'; };
  if (!OFE_VIVAS_[o.estado]) {   // cerrada, con precios por devolver
    if (!ofeCalDevolver_(o.id) && una('precios')) ofeAvisar_(adm, 'atencion', 'Un precio por devolver', 'No he podido devolver en Hospitable los precios de ' + que + '. Deberían ser: ' + o.cal.noches.map(function (n) { return n.fecha + ' ' + ofeDinero_(n.antes, o.moneda); }).join(' · ') + '. Sigo intentando cada hora; si urge, ponlos a mano.', '');
    return;
  }
  if (o.estado === 'propuesta') {
    var p = ofePropuestaDe_(o.id);
    if (p && p.estado === 'rechazada') cerrar('cancelada', 'Juan dijo que no');
    else if (ahora - Date.parse(o.creado) > OFE_HORAS_ * OFE_HORA_MS_ && cerrar('vencida')) ofePropuestaCerrar_(o.id, 'vencida', 'Venció: 24 h sin decidirse.');
    return;
  }
  if (o.cal && o.cal.estado === 'poniendo' && ahora - Date.parse(o.cal.desde) > 10 * 60000) {   // se cortó a la mitad
    if (cerrar('error', 'se cortó al poner el precio')) ofeAvisar_(adm, 'atencion', 'Una oferta no salió', 'La oferta de ' + que + ' se cortó al poner el precio en el calendario y no le escribí al huésped.' + precios(), o.conv);
    return;
  }
  var res = ofeReserva_(o);
  if (res) {
    if (cerrar(res.suya ? 'reservada' : 'cancelada', res.suya ? '' : 'reservó otra persona')) ofeAvisar_(adm, res.suya ? 'aviso' : 'atencion', res.suya ? 'El huésped de la oferta ya reservó' : 'Las noches de una oferta ya se reservaron',
      (res.suya ? o.huesped + ' ya tiene su reserva: ' + que + '.' : 'Otra persona reservó ' + que + ', las noches de la oferta de ' + o.huesped + '. La cerré; ¿le ofrecemos otra opción?') + precios(), o.conv);
    return;
  }
  var enc = o.envios && o.envios.encargo, desde = Date.parse(o.encargada || o.aprobada);
  if (ahora > Date.parse(o.vence)) {
    if (cerrar('vencida')) ofeAvisar_(adm, 'aviso', 'Una oferta venció', 'La oferta de ' + o.huesped + ' (' + que + ') venció a las 24 h y no veo su reserva.' + (o.camino === 'C' ? ' Si era solo un cambio de precio, no lo puedo ver desde aquí.' : '') + precios(), o.conv);
    return;
  }
  if (!deDia) return;   // de 9 p. m. a 7 a. m. no se le escribe a nadie; lo de arriba (precios, vencimiento) sí corre
  if (o.estado === 'esperando_consulta') {
    var q = hubInbox_().filter(function (x) { return /^inq:/.test(x.conv_id) && x.conv_id !== o.conv && canalPlat_(x.canal) === 'airbnb' && calpClave_(x.propiedad) === calpClave_(o.propiedad) && ofeMismo_(x.huesped, o.huesped) && String(x.ultimo_guest_ts) > o.aprobada; });
    var bien = q.filter(function (x) { return String(x.checkin).slice(0, 10) === o.checkin && String(x.checkout).slice(0, 10) === o.checkout; });
    if (bien.length === 1) {   // el nombre se parece: que sea la misma persona lo dice Juan; sin eso no hay encargo ni se cuenta nada de la oferta
      var preg = 'Entró una consulta de «' + bien[0].huesped + '» en ' + que + ' (consulta ' + ofeCola_(bien[0].conv_id) + '), las fechas de la oferta de ' + o.huesped + '. Con tu «sí, es la misma persona» le paso el encargo a ' + (ofeQuien_(o) || 'ti') + '. Mientras, a esa consulta no le digo nada de la oferta. ¿Es la misma persona?';
      if (una('misma:' + bien[0].conv_id) && ofeCambiar_(o.id, function (x) { if (x.estado !== 'esperando_consulta') return false; x.posible = bien[0].conv_id; x.pregunta = x.mostrada = preg; }))
        ofeAvisar_(adm, 'atencion', '¿Es la misma persona?', preg, bien[0].conv_id);
    } else if (q.length && una('fechas')) ofeAvisar_(adm, 'atencion', 'Una consulta no cuadra con su oferta', q.length > 1 && bien.length ? 'Hay más de una consulta que parece de ' + o.huesped + ' en ' + que + '. No mandé el encargo: dime cuál es.' : o.huesped + ' ya escribió desde ese anuncio, pero con otras fechas (la oferta es de ' + que + '). No mandé el encargo: ¿armo otra?', q[0].conv_id);
    return;
  }
  if (o.estado === 'enviada' || o.estado === 'en_calendario' || ahora - desde < OFE_HORA_MS_) return;
  /* Pasó una hora y nadie dijo que la mandó: al responsable una vez; a la siguiente, a Juan una vez. */
  var salio = ofeSalio_(enc, envioEsperaFilas_().filas) === 'salio', c2 = o.consulta || o.conv, lleg = salio && o.resp.tel && !enc.juan ? waLlegada_(o.resp.tel, desde) : '', novio = /^(espera|fallo)$/.test(lleg);   // el mismo estado de los programados (entrega.js)
  if (lleg && !novio && !o.avisos.responsable) { if (una('responsable')) { try { waEnviarAlguien_(o.resp.tel, 'Sigue pendiente la oferta de ' + que + ' en Airbnb. ¿Ya la mandaste? Respóndeme «ya la mandé» o dime qué falta: ' + decEnlace_(c2), { nombre: o.resp.nombre, de: adm.nombre || 'Spacio AM', propiedad: o.propiedad }); } catch (e2) { console.error('ofeRevisarUna_ aviso: ' + e2); } } return; }
  if (o.avisos.responsable && ahora - Date.parse(o.avisos.responsable) < OFE_HORA_MS_ * 0.9) return;
  if (una('juan')) ofeAvisar_(adm, 'atencion', 'Una oferta sigue sin salir', (novio ? o.resp.nombre + ' todavía no ha visto el encargo: ' + (lleg === 'fallo' ? 'WhatsApp no se lo entregó' : 'le salió la plantilla y el texto espera a que responda') : salio && o.resp.nombre ? o.resp.nombre + ' tiene el encargo y no me ha dicho que la mandó' : salio ? 'Te falta mandarla en Airbnb' : 'No pude comprobar que el encargo le llegara a ' + (o.resp.nombre || 'nadie')) + ': ' + que + '.\n\n' + ofeEncargoTxt_(o, c2), c2);
}
