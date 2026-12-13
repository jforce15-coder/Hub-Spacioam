/* ═══ TARJETA DE CADA TURNO (Juan, 24-nov-2026: «No estamos alcanzando la finalidad de tener una especie de Jarvis donde
   la pantalla o los bento boxes vayan mostrando información… Quiero mostrar información SIEMPRE, relevante a la
   conversación») ═══════════════════════════════════════════════════════════════════════════════════════════════════
   Por qué casi nunca salía: la tarjeta de la llamada (tarjeta.js) solo nacía cuando Alma llamaba a la secretaria Y la
   herramienta dejaba una candidata. En las llamadas reales del 19 al 23-nov, de 80 turnos de Juan solo 28 pasaron por la
   secretaria y solo 2 dejaron tarjeta (2,5 %): Alma contesta casi todo con lo que ya sabe (sin herramienta), el camino
   rápido y «a la mano» no dejan candidata, y la voz local (calleVoz) nunca la tuvo.
   Ahora, por pirámide y en código (sin otra llamada a la IA, sin tocar el prompt):
     1. Habla de una reserva, un huésped, un apartamento o un edificio → su tablero bento (tarjeta.js, el de siempre).
     2. Otro tema (dinero, agenda, vuelos, clima, pendientes, limpieza, mantenimiento, un lugar) → la tarjeta del tema con
        lo que Alma ya dijo (cifras grandes y la charla en burbujas) y su portada (el nombre del tema en grande sobre el
        degradado; nunca un GIF grande: Juan, 12-dic-2026, Decisión 055 (docs/decisiones/055-pantalla-editorial-llamada.md));
        la agenda y los pendientes, con sus datos.
     3. Charla sin dato → se queda lo que ya está en pantalla; si no hay nada, la tarjeta de reposo útil (Tu agenda,
        Necesita tu sí) con su portada y las sugerencias de temas que Alma le puede proponer.
   Siempre al menos 1 imagen (la foto real o la portada de la marca) y nunca un cuadro vacío; nunca
   teléfonos, correos ni códigos (tdTxt_). Solo administradores (la sesión del Hub); nunca huéspedes ni WhatsApp.
   De dónde llega cada turno (lo que Alma acaba de decir y lo último de Juan):
     · la app nueva lo pide en cada respuesta de Alma (acción vozTurno), con ElevenLabs y con la voz local;
     · la llamada web de la computadora (js/alma-voz.js), igual;
     · y el Hub lo arma solo con los subtítulos que la app ya publica para el Modo compañero (vivoPublicar), así el iPad
       lo ve aunque la app del teléfono sea de antes.
   Lo que arma la secretaria manda: si dejó tarjeta en los últimos TT_SECRE_MS_, esa se queda. Lo mismo dos veces no se
   vuelve a armar (tt_ult_). Lo que se arma va a la llamada (voztarjeta_) y al compañero (vivoTarjeta_).
   Robot voz_tarjetas: cuántos turnos tuvieron tarjeta y de qué tipo (tt_stats, 6 h). Check: .github/tarjeta-turno.js. */

var TT_SECRE_MS_ = 25000, TT_REPOSO_SEG_ = 180, TT_ULT_SEG_ = 900, TT_STATS_SEG_ = 21600, TT_MIN_PALABRAS_ = 3;
/* Los temas, del más concreto al más general. gif: el tema del catálogo GIF_TEMAS (gif.js); la tarjeta ya no lo usa (Decisión 055). */
var TT_TEMAS_ = [
  { k: 'agenda', eti: 'Tu agenda', gif: 'reposo', re: /\b(agenda|calendario|reuni[oó]n|cita|evento|junta|llamada con)\b/i },
  { k: 'pendientes', eti: 'Pendientes', gif: 'datos', re: /\b(pendientes?|centro de (?:mando|control)|necesita tu s[ií]|por aprobar|tareas?|promesas?)\b/i },
  { k: 'vuelo', eti: 'Vuelo', gif: 'buena_noticia', re: /\b(vuelos?|aeropuerto|aerol[ií]nea|despega|aterriza|embarque|avi[oó]n|escala)\b/i },
  { k: 'clima', eti: 'El clima', gif: 'reposo', re: /\b(clima|lluvia|llover|llueve|temperatura|grados|soleado|nublado|tormenta|calor|fr[ií]o)\b/i },
  { k: 'dinero', eti: 'Dinero', gif: 'cobro', re: /(US\$|\bQ\s?\d|€|\$\s?\d|\b(gastos?|pagos?|pagar|pagado|cobr\w+|factura\w*|reembolso\w*|dep[oó]sito\w*|ingresos?|presupuesto|libro|comisi[oó]n|precio|tarifa)\b)/i },
  { k: 'limpieza', eti: 'Limpieza', gif: 'limpieza', re: /\b(limpieza|limpiar|lavander[ií]a|s[aá]banas|toallas|ruta de hoy|camarera)\b/i },
  { k: 'mantenimiento', eti: 'Mantenimiento', gif: 'mantenimiento', re: /\b(reparar|reparaci[oó]n|fuga|aire acondicionado|plomer\w*|electricista|mantenimiento|se da[nñ]\w+|roto|t[eé]cnico)\b/i },
  { k: 'lugar', eti: 'El lugar', gif: 'apartamento', re: /\b(ruta|camino|direcci[oó]n|supermercado|restaurante|farmacia|ciudad|zona \d+|kil[oó]metros|minutos de)\b/i },
  { k: 'huesped', eti: 'Huéspedes', gif: 'huesped', re: /\b(hu[eé]sped(es)?|llega(n)? (hoy|mañana)|check-?in|check-?out|salida|entrada)\b/i }
];
/* Palabras que no son el nombre de un huésped aunque coincidan (y el nombre de quien habla, que se agrega en cada turno). */
var TT_NO_NOMBRE_ = /^(alma|claudio|juan|hola|todo|todos|casa|esta|este|para|pero|como|donde|cuando|hoy|ayer|manana|listo|vale|bueno|claro|gracias|recepcion|lunes|martes|miercoles|jueves|viernes|sabado|domingo)$/;
/* Edificios con nombre de palabra común: solo cuentan junto a su número. */
var TT_EDIF_CORTO_ = 4;

function ttCache_() { return CacheService.getScriptCache(); }
function ttJson_(k) { try { return JSON.parse(ttCache_().get(k) || 'null'); } catch (e) { return null; } }
function ttPalabras_(t) { return String(t || '').split(/\s+/).filter(Boolean).length; }
function ttLimpio_(t) { return ' ' + norm_(t).replace(/[^a-z0-9]+/g, ' ').trim() + ' '; }
function ttHash_(s) { var h = 5381; s = String(s || ''); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

/* ── 1. De qué cosa concreta se habla ── */
/* El catálogo de propiedades guardado (calp_catalogo, 6 h): nunca se pide aquí. */
function ttCatalogo_() { var c = ttJson_('calp_catalogo'); return Array.isArray(c) ? c : []; }
/* Una propiedad («1104», «Brunelo 1203», «el 8F») o un edificio completo («Brunelo»). → { tipo, nombre | e } o null. */
function ttPropiedad_(texto, cat) {
  var q = ttLimpio_(texto), nombres = cat.map(function (x) { return tvTxt_(x && x.nombre); }).filter(Boolean);
  if (q.length < 3 || !nombres.length) return null;
  var porUnidad = {};
  nombres.forEach(function (n) { var u = norm_(calpPartes_(n).unidad).replace(/[^a-z0-9]+/g, ''); if (u) (porUnidad[u] = porUnidad[u] || []).push(n); });
  var hits = [];
  nombres.forEach(function (n) {
    var p = calpPartes_(n), u = norm_(p.unidad).replace(/[^a-z0-9]+/g, ''), ed = ttLimpio_(p.edificio).trim();
    if (!u || !(u.length >= 3 || /[a-z]/.test(u)) || q.indexOf(' ' + u + ' ') < 0) return;
    var conEd = ed && q.indexOf(' ' + ed + ' ') >= 0;
    if (conEd) hits.push({ n: n, s: 2 }); else if (porUnidad[u].length === 1) hits.push({ n: n, s: 1 });
  });
  if (hits.length) {
    var mejor = Math.max.apply(null, hits.map(function (h) { return h.s; })), top = hits.filter(function (h) { return h.s === mejor; });
    if (top.length === 1) return { tipo: 'apartamento', nombre: top[0].n };
  }
  /* El edificio completo: su nombre (de 4 letras o más) sin número. */
  var eds = {};
  nombres.forEach(function (n) { var ed = ttLimpio_(calpPartes_(n).edificio).trim(); if (ed.length >= TT_EDIF_CORTO_ && !/\d/.test(ed) && q.indexOf(' ' + ed + ' ') >= 0) eds[ed] = 1; });
  var ks = Object.keys(eds);
  if (ks.length === 1) { var e = tvEdificioDe_(ks[0], [], nombres); if (e) return { tipo: 'edificio', e: e }; }
  return null;
}
/* Las estadías que ya juntó el calendario de propiedades (caché de 5 min): sin leer la hoja en cada turno. */
function ttEstadias_() { var b = ttJson_('calp_base_' + tvHoy_()); return b && Array.isArray(b.estadias) ? b.estadias : []; }
/* Un huésped por su nombre («Marcela», «Cristian Col»): la estadía de hoy en adelante; con la propiedad, la de ahí. */
function ttHuesped_(texto, est, prop, yo) {
  var q = ttLimpio_(texto), hoy = tvHoy_(), quien = norm_(String(yo || '').split(' ')[0]);
  var l = (est || []).filter(function (e) {
    if (!e || e.tipo === 'consulta' || !e.huesped || String(e.checkout || '') < hoy) return false;
    var pila = norm_(String(e.huesped).split(/\s+/)[0]).replace(/[^a-z]/g, '');
    return pila.length >= 4 && pila !== quien && !TT_NO_NOMBRE_.test(pila) && q.indexOf(' ' + pila + ' ') >= 0;
  });
  if (prop && l.length > 1) { var k = calpClave_(prop); var en = l.filter(function (e) { return calpClave_(e.propiedad) === k; }); if (en.length) l = en; }
  if (l.length > 1) {   // el mismo nombre en dos estadías: el apellido decide
    var ape = l.filter(function (e) { var a = norm_(String(e.huesped).split(/\s+/)[1] || '').replace(/[^a-z]/g, ''); return a.length >= 3 && q.indexOf(' ' + a + ' ') >= 0; });
    if (ape.length === 1) l = ape;
  }
  return l.length === 1 ? l[0] : null;
}

/* ── 2. El tema del turno ── */
function ttTema_(texto) {
  var mejor = null, n0 = 0;
  TT_TEMAS_.forEach(function (t) {
    var re = new RegExp(t.re.source, 'gi'), n = (String(texto || '').match(re) || []).length;
    if (n > n0) { n0 = n; mejor = t; }
  });
  return mejor;
}
/* La imagen del tablero: la portada (el nombre del tema en grande sobre el degradado de la marca). Nunca un GIF grande
   (Juan, 12-dic-2026: «evitar GIFs grandes irrelevantes»). Decisión 055 (docs/decisiones/055-pantalla-editorial-llamada.md). */
function ttImagen_(tema, semilla, chip) {
  return { id: 'imagen', tipo: 'foto', tam: 'alto', prioridad: 1, fondo: '', alt: '', iniciales: 'AM', chip: '', portada: chip || '', tono: 'info', gif: 0 };
}
/* Las cifras que Alma dijo: dinero, horas, noches, personas, porcentajes. Máximo 4, sin códigos ni teléfonos. */
function ttCifras_(texto) {
  var t = tvTapar_(tvSinTel_(String(texto || ''))), out = [], vistos = {};
  var mete = function (k, v, d) { v = String(v).trim(); if (!v || vistos[v] || out.length >= 4) return; vistos[v] = 1; out.push({ k: k, v: v, d: d || '' }); };
  var m, re;
  re = /(US\$|\$|Q|€)\s?(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?)/g; while ((m = re.exec(t))) mete('Monto', m[1] + ' ' + m[2]);
  re = /(\d{1,3}(?:[.,]\d{3})*)\s?(d[oó]lares|quetzales|euros)/gi; while ((m = re.exec(t))) mete('Monto', m[1] + ' ' + m[2].toLowerCase());
  re = /\b(\d{1,2}(?::\d{2})?)\s?(a\.?\s?m\.?|p\.?\s?m\.?|de la mañana|de la tarde|de la noche)/gi; while ((m = re.exec(t))) mete('Hora', m[1] + ' ' + m[2].replace(/\s+/g, ' '));
  re = /\b(\d{1,2}:\d{2})\b/g; while ((m = re.exec(t))) mete('Hora', m[1]);
  re = /\b(\d{1,3})\s?%/g; while ((m = re.exec(t))) mete('Porcentaje', m[1] + ' %');
  re = /\b(\d{1,3})\s(noches?|huésped(?:es)?|personas?|días?|reservas?|apartamentos?|tareas?|pendientes?|grados)\b/gi; while ((m = re.exec(t))) mete(m[2].charAt(0).toUpperCase() + m[2].slice(1).toLowerCase(), m[1]);
  return out;
}
/* Lo que Alma dijo, en renglones cortos (sin saludos ni preguntas de cortesía). Máximo 4. */
function ttRenglones_(texto) {
  return String(texto || '').replace(/\*\*|__|`/g, '').split(/\n+|(?<=[.!?])\s+|\s+•\s+|^\s*[-•]\s+/m)
    .map(function (s) { return tdTxt_(s.replace(/^[-•\d.)\s]+/, ''), 90); })
    .filter(function (s) { return ttPalabras_(s) >= 3 && !/^(listo|vale|claro|perfecto|entendido|de acuerdo|dime|¿algo más|¿quieres|¿te|¿en qué)/i.test(s); })
    .slice(0, 4);
}
/* La charla en burbujas: lo último de Juan (a la derecha) y lo que dijo Alma (a la izquierda). Decisión 055. */
function ttBurbujas_(alma, yo) {
  var items = [], lo = tdTxt_(yo, 160);
  if (lo && ttPalabras_(lo) >= 3) items.push({ de: 'yo', quien: 'Tú', texto: lo });
  ttRenglones_(alma).slice(0, 3).forEach(function (r) { items.push({ de: 'alma', quien: 'Alma', texto: r }); });
  return items.length ? { id: 'charla', tipo: 'burbujas', tam: 'ancho', prioridad: 2.5, k: 'La charla', items: items } : null;
}
/* Las Sugerencias de Alma (sin tema claro, en el reposo): hasta 4 tarjetas «¿Hablamos de…?» con datos que ya hay (sin IA).
   Al tocar una, el inicio le dice «decir» a Alma en la llamada. Nunca nombres de huéspedes, teléfonos ni montos. Decisión 055. */
function ttSugerencias_(d) {
  var items = [], usados = {};
  var mete = function (x) { if (items.length >= 4 || usados[x.icono]) return; usados[x.icono] = 1; items.push(x); };
  if (d && d.si && d.si.n > 0) mete({ t: 'Lo que espera tu sí', d: d.si.n + (d.si.n === 1 ? ' cosa' : ' cosas'), decir: '¿Qué está esperando mi sí?', icono: 'si' });
  var sig = d && d.proximas && d.proximas[0];
  if (sig && sig.t) mete({ t: tdTxt_(sig.t, 40), d: sig.h || 'Lo siguiente', decir: 'Ayúdame a prepararme para ' + tdTxt_(sig.t, 60), icono: 'agenda' });
  var ll = (d && d.hoy && d.hoy.llegan) || [], sa = (d && d.hoy && d.hoy.salen) || [];
  if (ll.length) mete({ t: 'Las llegadas de hoy', d: ll.length + (ll.length === 1 ? ' llega' : ' llegan'), decir: 'Cuéntame de las llegadas de hoy', icono: 'llegan' });
  if (sa.length) mete({ t: 'Las salidas de hoy', d: sa.length + (sa.length === 1 ? ' sale' : ' salen'), decir: '¿Cómo van las salidas de hoy?', icono: 'salen' });
  [{ t: 'Cómo va Claudio', d: 'Tus pedidos', decir: '¿En qué está Claudio?', icono: 'claudio' },
    { t: 'El clima de hoy', d: 'Valencia y Guatemala', decir: '¿Cómo está el clima hoy?', icono: 'clima' }]
    .forEach(function (x) { if (items.length < 2) mete(x); });
  return { id: 'sugerencias', tipo: 'sugerencias', tam: 'ancho', prioridad: 1.5, k: '¿Hablamos de…?', items: items };
}
/* La agenda (Calendario de Juan, vidahoy.js; solo el principal): lo que queda de hoy y lo de mañana. */
function ttAgenda_(adm) {
  if (!tvPrincipal_(adm) || typeof vidaAgenda_ !== 'function') return null;
  var a = null; try { a = vidaAgenda_(); } catch (e) { return null; }
  var ahora = Date.now(), ev = ((a && a.eventos) || []).filter(function (e) { var f = Date.parse(e.fin || ''); return !f || f > ahora; });
  return ev.map(function (e) { return { h: (e.dia === 'mañana' ? 'Mañana ' : '') + (e.h || 'Todo el día'), t: tdTxt_(e.t, 60), d: '' }; });
}
/* Lo que espera su sí (Pendientes; solo el principal), guardado TT_REPOSO_SEG_ por persona para no leer en cada turno. */
function ttPendientes_(adm) {
  if (!tvPrincipal_(adm) || typeof pendientesTodo_ !== 'function') return null;
  var k = 'tt_pend_' + vivoClave_(adm.email), p = ttJson_(k);
  if (p) return p;
  try { p = pendientesTodo_({ email: adm.email }); } catch (e) { return null; }
  if (!p || !p.ok) return null;
  p = { ok: true, n: (p.atencion || []).length, atencion: (p.atencion || []).slice(0, 12).map(function (x) { return { titulo: tdTxt_(x.titulo || x.resumen, 80), area: x.area || '', id: String(x.id || '') }; }) };
  try { ttCache_().put(k, JSON.stringify(p), TT_REPOSO_SEG_); } catch (e) {}
  return p;
}
/* La tarjeta del tema, con lo que Alma ya dijo. */
function ttTarjetaTema_(adm, tema, alma, yo) {
  var semilla = tema.k + '|' + alma, cuadros = [ttImagen_(tema.gif, semilla, tema.eti)], titulo = tema.eti;
  if (tema.k === 'agenda') {
    var ag = ttAgenda_(adm);
    if (ag) { cuadros.push(ag.length ? tdLinea_('agenda', 'Lo que viene', ag, 2) : tdNumero_('libre', 'Tu agenda', 'Libre', 'hoy y mañana', 'libre', 2)); titulo = ag.length ? ag.length + (ag.length === 1 ? ' evento' : ' eventos') + ' en tu agenda' : 'Agenda libre'; }
  }
  if (tema.k === 'pendientes') {
    var p = ttPendientes_(adm);
    if (p) {
      var tp = tdPendientes_(p);
      if (tp) { tp.cuadros.unshift(cuadros[0]); tp.clave = 'tema:pendientes:' + tdHash_(p.atencion.map(function (x) { return x.titulo; })); tp.eti = 'Alma te muestra'; return tp; }
    }
  }
  var cif = ttCifras_(alma);
  if (cif.length >= 2) cuadros.push({ id: 'cifras', tipo: 'cifras', tam: 'ancho', prioridad: 2, items: cif });
  else if (cif.length === 1) cuadros.push(tdNumero_('cifra', cif[0].k, cif[0].v, cif[0].d, '', 2));
  var ren = ttRenglones_(alma);
  var bu = ttBurbujas_(alma, yo);
  if (bu) cuadros.push(bu);
  var t = tdTablero_('tema_' + tema.k, { titulo: titulo, etiqueta: tema.eti, cuadros: cuadros, sub: ren[0] || '', resumen: 'lo de ' + tema.eti.toLowerCase(),
    datos: cif.map(function (c) { return c.k + ': ' + c.v; }), detalle: ren });
  if (t) { t.clave = 'tema:' + tema.k + ':' + tdHash_({ c: cif, r: ren }); t.eti = 'Alma te muestra'; }
  return t;
}
/* La tarjeta de reposo útil (charla sin dato y nada en pantalla): Tu día de un vistazo (tudia.js, Juan 27-nov-2026). Lleva
   el día armado en t.dia (lo pinta js/alma-tudia.js en el teléfono) y, para el iPad y la app de antes, los cuadros de
   siempre: la imagen (la foto de lo siguiente o su portada; nunca un GIF grande, Decisión 055), Tu agenda, Necesita tu sí UNA vez (tdTablero_ no deja repetir un título) y Hoy. */
function ttImagenDia_(sig) {
  if (sig && sig.foto) return { id: 'imagen', tipo: 'foto', tam: 'alto', prioridad: 1, fondo: sig.foto, alt: sig.t || '', iniciales: 'AM', chip: sig.etiqueta || 'Lo siguiente', tono: 'info', gif: 0 };
  return { id: 'imagen', tipo: 'foto', tam: 'alto', prioridad: 1, fondo: '', alt: '', iniciales: 'AM', chip: '', portada: sig ? (sig.etiqueta || 'Lo siguiente') : 'Contigo', tono: 'info', gif: 0, emocion: sig ? sig.emocion : 'tranquilidad' };
}
function ttReposo_(adm) {
  var k = 'tt_reposo_' + vivoClave_(adm.email), t = ttJson_(k);
  if (t) return t;
  var d = null; try { d = typeof tuDia_ === 'function' ? tuDia_(adm) : null; } catch (e) { console.error('tuDia_: ' + (e.stack || e)); }
  var sig = d && d.proximas && d.proximas[0], cuadros = [ttImagenDia_(sig)];
  if (d && d.agenda) {
    var ag = (d.proximas || []).map(function (e) { return { h: e.h, t: e.t, d: e.lugar || '' }; }).concat((d.resto || []).map(function (e) { return { h: e.h, t: e.t, d: '' }; }));
    cuadros.push(ag.length ? tdLinea_('agenda', 'Tu agenda', ag, 2) : tdNumero_('agenda', 'Tu agenda', 'Libre', 'hoy y mañana', 'libre', 2));
  }
  if (d && d.si) cuadros.push(tdNumero_('si', 'Necesita tu sí', d.si.n, d.si.n ? (d.si.items[0] || {}).t || 'en el Centro de mando' : 'todo al día', d.si.n ? 'aviso' : 'libre', 2));
  /* Hoy en Spacio AM (todos los administradores): llegadas y salidas de hoy, de la caché del calendario. */
  if (d && d.hoy) cuadros.push({ id: 'hoy', tipo: 'cifras', tam: 'ancho', prioridad: 4, items: [{ k: 'Llegan hoy', v: String(d.hoy.llegan.length), d: '' }, { k: 'Salen hoy', v: String(d.hoy.salen.length), d: '' }] });
  cuadros.push(ttSugerencias_(d));   // siempre: sin tema claro, Alma le propone de qué hablar (Decisión 055)
  t = tdTablero_('reposo', { titulo: 'Aquí estoy', etiqueta: 'Contigo', cuadros: cuadros, resumen: 'tu día', sub: 'Tu día de un vistazo' });
  if (!t) return null;
  if (d && d.principal) t.dia = d;   // el teléfono pinta Tu día con esto (js/alma-tudia.js); el iPad sigue con los cuadros
  t.clave = 'reposo'; t.eti = 'Alma contigo'; t.id = 'tr' + ttHash_(JSON.stringify(cuadros) + (d ? JSON.stringify(d.proximas) : ''));
  try { ttCache_().put(k, JSON.stringify(t), TT_REPOSO_SEG_); } catch (e) {}
  return t;
}

/* La pirámide: { t, por } con la tarjeta del turno, o null si es charla sin dato. */
function ttArmar_(adm, alma, yo) {
  var texto = String(alma || '') + '\n' + String(yo || ''), prop = null, t = null;
  TV_SIN_PEDIR_ = true;   // sin IA ni Hospitable: solo lo guardado
  try {
    var cat = ttCatalogo_(); prop = ttPropiedad_(texto, cat);
    var h = ttHuesped_(texto, ttEstadias_(), prop && prop.nombre, adm && adm.nombre);
    if (h && h.codigo) t = tvReserva_({}, { codigo: h.codigo, huesped: h.huesped, propiedad: h.propiedad, entrada: h.checkin, salida: h.checkout, estado: h.tipo === 'solicitud' ? 'solicitud' : 'confirmada' }, []);
    if (t) return { t: t, por: 'reserva' };
    if (prop && prop.tipo === 'edificio') { t = tvEdificio_(prop.e); if (t) return { t: t, por: 'edificio' }; }
    if (prop && prop.nombre) { t = tvApartamento_(prop.nombre, null, null); if (t) return { t: t, por: 'apartamento' }; }
    if (h && h.propiedad) { t = tvApartamento_(h.propiedad, null, null); if (t) return { t: t, por: 'apartamento' }; }
    var tema = ttTema_(texto);
    if (tema) { t = ttTarjetaTema_(adm, tema, alma, yo); if (t) return { t: t, por: 'tema' }; }
  } finally { TV_SIN_PEDIR_ = false; }
  return null;
}

function ttContar_(por) {
  try {
    var c = ttCache_(), s = ttJson_('tt_stats') || { desde: new Date().toISOString(), turnos: 0 };
    s.turnos = (s.turnos || 0) + 1; s[por] = (s[por] || 0) + 1;
    c.put('tt_stats', JSON.stringify(s), TT_STATS_SEG_);
  } catch (e) {}
}
/* La llamada viva de este administrador (vivo.js), si no llegó el conv_id. */
function ttConvViva_(adm) { var e = ttJson_('vivo_est_' + vivoClave_(adm.email)); return e && vivoViva_(e, Date.now()) ? String(e.conv || '') : ''; }

/* El turno: alma (lo que Alma acaba de decir), yo (lo último de Juan). → { t (la tarjeta que debe verse), nueva, por } o null. */
function ttTurno_(adm, conv, alma, yo, o) {
  o = o || {};
  if (!adm || !adm.email) return null;
  alma = String(alma || '').trim(); yo = String(yo || '').trim();
  var c = ttCache_(), h = vivoClave_(adm.email);
  conv = String(conv || '').trim() || ttConvViva_(adm);
  /* Con Claudio se ve su panel (claudiopanel.js): la tarjeta del turno no lo tapa. */
  var tv = ttJson_('vivo_tv_' + h);
  if (tv && tv.t && tv.t.tipo === 'claudio' && (!conv || tv.conv === conv)) return null;
  var actual = conv ? ttJson_('voztv_actual_' + conv) : null;
  var enPantalla = conv ? ttJson_('voztarjeta_' + conv) : null;
  if (!enPantalla && tv && tv.t && (!conv || tv.conv === conv)) enPantalla = tv.t;
  /* Lo de la secretaria manda: si dejó tarjeta hace poco, esa se queda. */
  if (actual && actual.por !== 'turno' && actual.ts && Date.now() - Number(actual.ts) < TT_SECRE_MS_ && enPantalla) { ttContar_('secretaria'); return { t: enPantalla, nueva: false, por: 'secretaria' }; }
  /* Lo mismo dos veces (la app y los subtítulos del compañero traen el mismo turno): la misma respuesta. */
  var firma = ttHash_(conv + '|' + alma), ult = ttJson_('tt_ult_' + h);
  if (ult && ult.f === firma) return enPantalla ? { t: enPantalla, nueva: false, por: 'igual' } : null;
  var r = ttPalabras_(alma) >= TT_MIN_PALABRAS_ ? ttArmar_(adm, alma, yo) : null;
  try { c.put('tt_ult_' + h, JSON.stringify({ f: firma }), TT_ULT_SEG_); } catch (e) {}
  if (!r) {   // charla sin dato: se queda lo que hay; sin nada, el reposo
    if (enPantalla) { ttContar_('se_queda'); return { t: enPantalla, nueva: false, por: 'se_queda' }; }
    var rp = ttReposo_(adm); if (!rp) return null;
    r = { t: rp, por: 'reposo' };
  }
  var t = r.t;
  if (enPantalla && enPantalla.clave === t.clave) { ttContar_('igual'); return { t: enPantalla, nueva: false, por: r.por }; }
  t.id = t.id && r.por === 'reposo' ? t.id : 'tt' + Date.now();
  delete t.tel; delete t.wa;   // desde la tarjeta del turno no se llama ni se escribe
  ttContar_(r.por);
  if (conv) {
    c.put('voztarjeta_' + conv, JSON.stringify(t), TV_SEG_);
    c.put('voztv_actual_' + conv, JSON.stringify({ clave: t.clave, id: t.id, ts: Date.now(), por: 'turno' }), TV_LLAMADA_SEG_);
    try { vivoTarjeta_(conv, t); } catch (e) { console.error('ttTurno_ vivo: ' + e); }
  }
  return { t: t, nueva: true, por: r.por };
}

/* Acción vozTurno { conv_id, alma, yo }: la app (y la llamada web) en cada respuesta de Alma. Solo un administrador y,
   con conv_id, solo en su llamada. */
function vozTurnoApi_(ses, b) {
  b = b || {};
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'session' };
  var conv = String(b.conv_id || '').trim();
  if (conv && !tvDeLaLlamada_(adm, conv)) return { ok: false, error: 'Esa llamada no es tuya.' };
  var r = null; try { r = ttTurno_(adm, conv, String(b.alma || '').slice(0, 2000), String(b.yo || '').slice(0, 600)); } catch (e) { console.error('vozTurno: ' + (e.stack || e)); }
  try { if (typeof vozHibridaTarjeta_ === 'function') vozHibridaTarjeta_(b, conv, !!(r && r.t)); } catch (e) {}   // turnos con tarjeta, por modelo (vozhibrida.js)
  return { ok: true, tarjeta: r ? r.t : null, nueva: !!(r && r.nueva), por: r ? r.por : '' };
}
/* Desde los subtítulos del Modo compañero (vivoPublicar): lo nuevo de Alma en este envío y lo último de Juan. */
function ttDesdeVivo_(adm, conv, nuevos) {
  var alma = (nuevos || []).filter(function (x) { return x.de === 'alma'; }).map(function (x) { return x.t; }).join(' ');
  if (ttPalabras_(alma) < TT_MIN_PALABRAS_) return null;
  var yo = (nuevos || []).filter(function (x) { return x.de === 'yo'; }).map(function (x) { return x.t; }).pop() || '';
  if (!yo) { var s = ttJson_('vivo_sub_' + vivoClave_(adm.email)); yo = s && s.l ? ((s.l.filter(function (x) { return x.de === 'yo'; }).pop() || {}).t || '') : ''; }
  return ttTurno_(adm, conv, alma, yo, { vivo: true });
}
/* Robot voz_tarjetas: cuántos turnos tuvieron tarjeta y por qué (6 h). */
function ttStats_() { return { ok: true, stats: ttJson_('tt_stats') || {} }; }
