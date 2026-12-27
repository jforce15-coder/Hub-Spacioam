/* ═══ LA DIRECCIÓN DEL EDIFICIO PARA EL HUÉSPED (Juan, 28-nov-2026) ═══════════════════════════════════════════════
   «El huésped estaba pidiendo la dirección… la tiene Alma disponible en la ficha del apartamento en Hola. Así que debería
   de poder compartir esa información sin ningún problema. No necesita el equipo.»
   Caso real (Ignacio 1205, 27-nov): «ya di muchas vueltas… no encuentro… si me pueden enviar la dirección exacta o qué
   poner en el mapa». El clasificador lo leyó como «afuera durante la estadía» (ROJO) y manejarRojo_ mandó la contención
   («Ya puse al equipo al tanto…») sin la dirección; al día siguiente, otra vez.

   Regla (diseño, no prosa): si un huésped con reserva confirmada pide la dirección, la ubicación o qué poner en el mapa,
   o dice que no encuentra el edificio, y la ficha de Hola (PropiedadesInfo: address, maps, waze) la tiene, Alma responde
   sola (VERDE) y el texto que sale SIEMPRE trae la dirección y los enlaces de Google Maps y Waze de la ficha
   (direccionAsegurar_). Si el redactor falla o escribe la contención, sale la respuesta fija con esos datos.
   Solo pasa al equipo, como antes, si la ficha no tiene dirección ni mapa, o si además hay otro problema urgente
   (no abre la puerta, portería, agua, luz, seguridad).
   Nunca salen códigos de acceso: la ficha de aquí no los trae.

   Además, direccionRevisar_ (robot dsBot · «direccion_revisar», solo lectura): los anuncios de Hospitable cuyo pin está a
   más de 200 m del resto del edificio, o cuya dirección no tiene número de calle o tiene otro número que la ficha, para que
   Juan los corrija en Airbnb. */

var DIR_PIDE_RX_ = new RegExp([
  'direcci[oó]n', 'ubicaci[oó]n', '\\bubicad[oa]', '\\baddress\\b', '\\blocation\\b',
  '\\b(mapa|maps|waze|gps)\\b', '\\bpin\\b.{0,25}\\b(mapa|map|app|ubicaci)',
  '(qu[eé]|que) (pongo|poner|busco|buscar|escribo|marco)\\b.{0,20}\\b(mapa|waze|maps|gps|uber|taxi)',
  'd[oó]nde (queda|est[aá]|es|se encuentra)\\b.{0,15}\\b(edificio|apartamento|apto|propiedad|lugar|entrada|alojamiento)',
  'no (lo |la |los |las )?(encuentro|encontramos|hallo|ubico|ubicamos)\\b', '\\bno (doy|damos) con\\b',
  '\\b(di|dimos|doy|damos|llevo|llevamos) (muchas |varias )?vueltas', '\\b(estoy|estamos|ando|andamos) perdid[oa]s?\\b',
  'where (is|are) (the|you|it)\\b', "\\b(can'?t|cannot|couldn'?t) find\\b", "\\b(i'?m|we'?re|we are|i am|got) lost\\b",
  'what (should i|do i|to) (put|type|enter)\\b.{0,20}\\b(map|maps|gps|waze|uber)'
].join('|'), 'i');
/* Otro problema urgente en el mismo turno: no se toca lo que decidió el clasificador (puerta, portería, servicios, seguridad).
   Y las distancias o lugares de afuera («la ubicación del súper más cercano»): esas las responde distancia.js. */
var DIR_OTRO_RX_ = /no (puedo|podemos|me deja|nos deja|logro|logramos) (entrar|abrir|ingresar|pasar)|no (me |nos )?(abre|abren|dejan (entrar|pasar))|cerradura|chapa|\bc[oó]digo\b|\bclave\b|\bpin de (la )?puerta|garita|porter[ií]a|guardi[aá]n|seguridad no|fuga|inund|sin (agua|luz|gas|energ)|incendi|humo|robo|robaron|asalt|polic[ií]a|ambulancia|emergencia|herid|locked out|can'?t (get in|open|enter)|no (water|power|electricity)|leak|\b(cerca|lejos) (de|del)\b|m[aá]s cercan|qu[eé] tan (lejos|cerca)|cu[aá]nto (tiempo|se tarda|me tardo)|how far|nearest|closest|near(by)?\b|recomi[eé]nd|restaurante|supermercado|farmacia|hospital|aeropuerto|airport/i;

function direccionPide_(texto, previos) {
  var t = String(texto || '');
  return DIR_PIDE_RX_.test(t) && !DIR_OTRO_RX_.test(t) && !direccionObjeto_(t, previos);
}

/* ── ¿Pregunta por una cosa y no por el edificio? (27-dic-2026) ──
   Preguntaron por la tarjeta de acceso y después «solo me indican dónde la puedo encontrar»: salió la dirección del edificio.
   «La», «lo», «ahí» o «dónde está» se refieren a lo último que nombró en sus mensajes seguidos, aunque Alma haya contestado en
   medio. Si eso es una cosa del apartamento, no es la dirección, salvo que también la pida con su nombre («¿y la dirección?»).
   Decisión 219 (docs/decisiones/219-lo-que-alma-dice-tiene-una-persona.md) */
var DIR_COSA_RX_ = /(?:^|[^\wáéíóúñ])(tarjetas?|llaves?|llavero|control(?:es)?(?: remoto)?|toallas?|s[aá]banas?|cobijas?|almohadas?|secador[a]?|plancha|cafetera|extintor|botiqu[ií]n|router|basurero|key ?cards?|access cards?|cards?|keys?|key ?fob|fob|remote|towels?|sheets|blankets?|pillows?|hair ?dryer|iron|trash|cart[aã]o|chaves?|toalhas?)(?![\wáéíóúñ])/i;
var DIR_NOMBRA_RX_ = /direcci[oó]n|ubicaci[oó]n|\baddress\b|\blocation\b|endere[cç]o|\b(mapa|maps|waze|gps)\b|vueltas|perdid[oa]s?\b|\blost\b|(no (lo |la )?(encuentr|encontr|hall|ubic)\w*|d[oó]nde|where|find)[^,.;!?\n]{0,30}(edificio|building|apartamento|apartment|torre)/i;
var DIR_SUELTO_RX_ = /(?:^|[^\wáéíóúñ])(d[oó]nde|(?:lo|la|los|las) (?:puedo|podemos|encuentro|encontramos|encontrar|hallo|busco|veo|ubico|dejaron|tienen)|encontrar(?:lo|la|los|las)|where|find (?:it|them)|onde)(?![\wáéíóúñ])/i;
/* «Ya tengo la llave»: esa no la busca. «No tengo la llave», sí. */
var DIR_TIENE_RX_ = /(?:^|[^\wáéíóúñ])(?:tengo|tenemos|recib[ií](?:mos)?|encontr[eé]|encontramos|agarr[eé]|me (?:dieron|entregaron)|nos (?:dieron|entregaron)|I have|we have|I(?:['’]ve)? got|we(?:['’]ve)? got|I found|we found|tenho|temos|peguei|achei)(?![\wáéíóúñ])/i;
var DIR_NOTIENE_RX_ = /(?:^|[^\wáéíóúñ])(?:no|not|n[aã]o|nunca|never|sin|a[uú]n no)(?![\wáéíóúñ])[^,.;!?\n]{0,20}(?:tengo|tenemos|recib|encontr|dieron|entregaron|have|got|found|tenho|temos|peguei|achei)|haven['’]t|don['’]t|didn['’]t/i;
/* «¿Dónde es?», «¿dónde queda?» sin nombrar la cosa: puede ser el edificio. */
var DIR_ESQUEDA_RX_ = /(?:^|[^\wáéíóúñ])(?:d[oó]nde (?:es|queda|quedan|quedamos)|onde (?:[eé]|fica)|where(?: is|['’]s) (?:the |this |your )?place)(?![\wáéíóúñ])/i;
function dirPartes_(t) { return String(t || '').split(/[\n.;,!?¿¡]+|(?:^|\s)(?:pero|but|mas)\s/i); }
function dirTiene_(p) { return DIR_TIENE_RX_.test(p) && !DIR_NOTIENE_RX_.test(p); }
/* La cosa que busca, sin contar la que ya tiene. */
function dirBusca_(t) { return dirPartes_(t).filter(function (p) { return !dirTiene_(p); }).map(dirCosa_).filter(Boolean)[0] || ''; }
function dirCosa_(t) { var m = DIR_COSA_RX_.exec(String(t || '')); return m ? m[1].toLowerCase() : ''; }
/* La pide con su nombre en una parte que no habla de la cosa ni de que ya llegó («ya estoy en la ubicación»). */
function dirNombrada_(t) {
  return String(t || '').split(/[\n.;,!?¿¡]+/).some(function (p) { return DIR_NOMBRA_RX_.test(p) && !DIR_COSA_RX_.test(p) && !/\b(ya|already)\b.{0,20}(estoy|estamos|llegu|llegamos|here|arrived)/i.test(p); });
}
/* La cosa por la que pregunta, o ''. Si además puede preguntar por el edificio, '': la regla de la dirección sigue como siempre y
   previosBloque_ pide contestar las dos. */
function direccionObjeto_(texto, previos) { return direccionAmbas_(texto) ? '' : direccionCosa_(texto, previos); }
function direccionAmbas_(texto) { return dirPartes_(texto).some(function (p) { return DIR_ESQUEDA_RX_.test(p) && !dirCosa_(p); }); }
/* previos: lo que escribió antes, del más viejo al más nuevo. */
function direccionCosa_(texto, previos) {
  if (dirNombrada_(texto)) return '';
  var c = dirBusca_(texto); if (c) return DIR_SUELTO_RX_.test(texto) || DIR_PIDE_RX_.test(texto) ? c : '';
  if (!DIR_SUELTO_RX_.test(texto) && !DIR_PIDE_RX_.test(texto) || dirPartes_(texto).some(dirTiene_)) return '';   // «ya la tengo, ¿dónde es?»
  for (var i = (previos || []).length - 1; i >= 0; i--) { if (dirNombrada_(previos[i])) return ''; c = dirBusca_(previos[i]); if (c) return c; if (dirPartes_(previos[i]).some(dirTiene_)) return ''; }
  return '';
}
/* Lo que el huésped escribió en las 2 h antes de este turno: turnoPendiente_ corta en nuestra última respuesta. */
var DIR_PREVIOS_MS_ = 2 * 3600000, DIR_PREVIOS_N_ = 5;
function huespedPrevios_(hilo, ctx) {
  var g = (hilo || []).filter(function (m) { return m.tipo === 'guest' && !m.llamada && s_(m.texto).trim(); }), ms = function (m) { return new Date(m.created).getTime(); };
  var fin = new Date(ctx && ctx.ultimoGuestAt).getTime(); if (isNaN(fin)) return [];
  var turno = String(ctx.texto || '').split('\n').map(function (x) { return x.trim(); });
  return g.filter(function (m) { return ms(m) < fin && fin - ms(m) <= DIR_PREVIOS_MS_ && !s_(m.texto).split('\n').every(function (x) { return turno.indexOf(x.trim()) >= 0; }); })
    .slice(-DIR_PREVIOS_N_).map(function (m) { return s_(m.texto).slice(0, 400); });
}
/* Para el clasificador y el redactor. */
function previosBloque_(ctx) {
  var p = (ctx && ctx.previos) || [], o = ctx ? direccionCosa_(ctx.texto, p) : '', dos = o && direccionAmbas_(ctx.texto);
  return (p.length ? '\n\nLO QUE EL HUÉSPED ESCRIBIÓ JUSTO ANTES (sus mensajes anteriores; «la», «lo», «eso» o «ahí» del turno actual se refieren a esto):\n' + p.map(function (x) { return '· ' + x; }).join('\n') : '') +
    (dos ? '\n\nPUEDE PREGUNTAR POR DOS COSAS: «' + o + '» y dónde queda el edificio. Contesta las dos: la dirección, si tus fuentes la traen y puedes darla, y lo que sepas de «' + o + '». Lo que no esté en tus fuentes, dilo y pásalo al equipo; no lo inventes.' :
     o ? '\n\nPREGUNTA POR UNA COSA: «' + o + '», no por el edificio. No mandes la dirección ni el mapa. Si tus fuentes no dicen dónde está, dilo y pásalo al equipo; no lo inventes.' : '');
}
/* ¿El borrador contesta con la dirección a quien preguntó por una cosa? Sin nombrarla, es otra respuesta. */
function direccionDesviada_(ctx, texto) {
  var o = direccionObjeto_(ctx && ctx.texto, ctx && ctx.previos); if (!o) return '';
  var t = String(texto || ''); return /maps\.|goo\.gl|waze\.com|(la|tu) direcci[oó]n (exacta )?es|the (exact )?address is/i.test(t) && !dirCosa_(t) ? o : '';
}

/* Un enlace de la ficha solo si es del sitio que dice ser; sin el parámetro de rastreo de «compartir» (g_st). */
function dirEnlace_(v, sitio) {
  var u = String(v || '').trim().split(/\s+/)[0];
  if (!/^https:\/\//i.test(u) || !sitio.test(u)) return '';
  return u.replace(/([?&])g_st=[^&]*(&|$)/, function (m, a, b) { return b ? a : ''; }).replace(/[?&]$/, '');
}
var DIR_MAPS_RX_ = /^https:\/\/(maps\.app\.goo\.gl\/|goo\.gl\/maps\/|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+\/)/i;
var DIR_WAZE_RX_ = /^https:\/\/(www\.)?waze\.com\//i;
/* Número de calle al estilo de Guatemala, en cifras: «8-28» → «828», «07-11» → «711». Hospitable a veces le quita el guion
   («16 Calle 818», «Ruta 5 747»): también cuenta, y se compara solo por las cifras. */
function dirNumero_(dir) {
  var t = String(dir || ''), m = t.match(/\b(\d{1,3})\s*-\s*(\d{1,3})\b/);
  if (m) return String(Number(m[1])) + m[2];
  m = t.match(/\b(calle|avenida|ave?\.?|ruta|v[ií]a)\s+(?:\d{1,2}\s*[a-z]?\s+)?(\d{3,4})\b/i);
  return m ? String(Number(m[2])) : '';
}

/* La dirección de la ficha de Hola: { direccion, maps, waze, unidad, piso, numero } o null si no trae dirección ni mapa. */
function direccionFicha_(propiedad, filas) {
  var fj = null; try { fj = fichaJson_(propiedad, filas); } catch (e) { console.error('direccionFicha_: ' + e); }
  var j = fj && fj.j; if (!j || typeof j !== 'object') return null;
  var dir = String(j.address || '').replace(/\s+/g, ' ').trim().replace(/[\s,.;]+$/, '');
  var maps = dirEnlace_(j.maps, DIR_MAPS_RX_), waze = dirEnlace_(j.waze, DIR_WAZE_RX_);
  if (!dir && !maps) return null;
  return { direccion: dir, maps: maps, waze: waze, unidad: String(j.unit || '').trim(), piso: String(j.floor || '').trim(), numero: dirNumero_(dir) };
}

/* El texto fijo con los datos de la ficha (sin markdown: en Airbnb se ve literal; cada enlace en su línea). */
function direccionTexto_(d, idioma) {
  var en = String(idioma || '').slice(0, 2).toLowerCase() === 'en', L = [];
  var apto = d.unidad ? (en ? ' Your apartment is ' + d.unidad + (d.piso ? ', on floor ' + d.piso : '') + '.' : ' Tu apartamento es el ' + d.unidad + (d.piso ? ', en el piso ' + d.piso : '') + '.') : '';
  if (d.direccion) L.push((en ? 'The exact address is ' : 'La dirección exacta es ') + d.direccion + '.' + apto);
  else if (apto) L.push(apto.trim());
  if (d.maps) L.push('Google Maps:\n' + d.maps);
  if (d.waze) L.push('Waze:\n' + d.waze);
  return L.join('\n\n');
}

/* ¿Este turno es «dame la dirección» y la ficha la tiene? → { direccion, maps, waze, …, texto, instruccion } o null. */
function direccionHuesped_(ctx) {
  if (!ctx || !ctx.reservaConfirmada || !ctx.propiedad || ctx.sinReserva) return null;
  if (ctx.hoy && ctx.checkout && ctx.hoy > ctx.checkout) return null;
  if (!direccionPide_(ctx.texto, ctx.previos)) return null;
  var d = direccionFicha_(ctx.propiedad); if (!d) return null;
  d.texto = direccionTexto_(d, ctx.idioma);
  d.instruccion = '\n· DIRECCIÓN (regla fija, direccion.js): el huésped pide la dirección o no encuentra el edificio. Dale la dirección exacta y los enlaces tal como vienen aquí, cada enlace en su propia línea; no la pases al equipo ni digas que alguien le escribirá. Si dice que el mapa de la plataforma lo lleva a otro lado, dile con calma que use estos enlaces. Responde también lo demás que pregunte.\n' + d.texto;
  return d;
}

/* El texto que sale siempre trae la dirección: si falta el enlace (o la dirección, sin enlace), se agrega; si el redactor
   escribió la contención o nada, sale el texto fijo. */
function direccionAsegurar_(texto, d, idioma) {
  if (!d) return texto;
  var t = String(texto || '').trim(), bloque = d.texto || direccionTexto_(d, idioma);
  var contencion = false; try { contencion = typeof esContencion_ === 'function' && esContencion_(t); } catch (e) {}
  if (!t || contencion || /equipo (al tanto|ya (lo tiene|est[aá] enterado))|pas[eé] (el caso|esto) al equipo|te (contactan|escriben) por (este chat|aqu[ií])/i.test(t)) return bloque;
  var clave = d.maps || d.direccion;
  if (clave && t.indexOf(clave) !== -1 && (!d.waze || t.indexOf(d.waze) !== -1)) return t;
  return t + '\n\n' + bloque;
}

/* Tras redactar: un borrador que no pasó el control de calidad, o en silencio, no deja al huésped sin la dirección. */
function direccionRespuesta_(ctx, red) {
  var d = ctx && ctx.direccion; if (!d) return red;
  red = red || {};
  if (!red.ok || red.silencio || !red.texto) return { texto: d.texto, ok: true, problema: 'dirección de la ficha (respuesta fija)' + (red.problema ? ' · el borrador tenía: ' + red.problema : '') };
  return Object.assign({}, red, { texto: direccionAsegurar_(red.texto, d, ctx.idioma) });
}

/* ── Revisión de anuncios (robot dsBot · «direccion_revisar»; solo lectura) ──
   Por edificio (el nombre sin el número de apartamento: «Z10 - Ignacio - 1205» → «z10 ignacio»), con los datos de
   Hospitable (pin y dirección del anuncio, distPropiedades_ de distancia.js) y la ficha de Hola:
     · sin_numero: la dirección del anuncio no tiene número de calle («16 Calle, Guatemala»)
     · otro_numero: el anuncio tiene otro número que la ficha (8-60 contra 8-28)
     · pin_lejos: el pin está a más de 200 m del punto del edificio (la mediana de los pines con número de calle)
   Y aparte, fichas_sin_direccion: los apartamentos cuya ficha de Hola no tiene dirección ni enlace del mapa (Alma no puede
   darla y el caso sigue pasando al equipo). */
var DIR_PIN_MAX_M_ = 200;
function dirEdificio_(nombre) {
  return tokProp_(nombre).filter(function (t) { return !/^\d{3,}[a-z]?$/.test(t); }).join(' ');
}
function dirMetros_(a, b) {
  var R = 6371000, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}
function dirMediana_(xs) { var s = xs.slice().sort(function (a, b) { return a - b; }), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
function direccionRevisar_(anuncios, filas) {
  anuncios = anuncios || distPropiedades_();
  filas = filas || leerTabla_(CFG.TAB_PROPIEDADES);
  var grupos = {};
  anuncios.forEach(function (p) { var k = dirEdificio_(p.n); if (k) (grupos[k] = grupos[k] || []).push(p); });
  var malas = [], sinFicha = [], edificios = 0;
  Object.keys(grupos).forEach(function (k) {
    var ps = grupos[k]; if (ps.length < 2) return;
    edificios++;
    var conNum = ps.filter(function (p) { return dirNumero_(p.dir); }), base = conNum.length ? conNum : ps;
    var centro = { lat: dirMediana_(base.map(function (p) { return p.lat; })), lng: dirMediana_(base.map(function (p) { return p.lng; })) };
    ps.forEach(function (p) {
      var f = direccionFicha_(p.n, filas), num = dirNumero_(p.dir), metros = dirMetros_(p, centro), motivos = [];
      if (!num) motivos.push('sin_numero');
      else if (f && f.numero && num !== f.numero) motivos.push('otro_numero');
      if (metros > DIR_PIN_MAX_M_) motivos.push('pin_lejos');
      if (!f) sinFicha.push(p.n);
      if (motivos.length) malas.push({ propiedad: p.n, edificio: k, motivos: motivos, metros_del_edificio: metros, direccion_anuncio: p.dir,
        pin: Math.round(p.lat * 1e6) / 1e6 + ',' + Math.round(p.lng * 1e6) / 1e6, direccion_ficha: f ? f.direccion : '' });
    });
  });
  return { ok: true, edificios: edificios, anuncios: anuncios.length, malas: malas, fichas_sin_direccion: sinFicha,
    como_corregir: 'En Airbnb (o la plataforma) de cada anuncio: Ubicación → escribe la dirección de la ficha de Hola y mueve el pin a la entrada del edificio.' };
}
