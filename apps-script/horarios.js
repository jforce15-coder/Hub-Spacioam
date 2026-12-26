/* ═══ PEDIDOS DE HORARIO: ALMA NO PROMETE LO QUE CHOCA (Juan, 5-dic-2026) ═══════════════════════════════════════════════
   Una consulta pidió «uso diurno» (llegar a mediodía y salir a las 20:00, sin pasar la noche) para el mismo día en que
   salía otro huésped. El filtro de consultas no miraba quién salía ese día: primero dijo «lo consulto con el equipo» y
   después «Perfecto, queda anotado: uso diurno hoy, de 12:00 a 20:00». El huésped lo tomó como confirmado.
   Regla (Juan): el check-in es a las 15:00; si ese día sale (o entra) otro huésped, no hay uso diurno, ni ingreso
   temprano, ni salida tarde que choque: solo se ofrece guardar maletas. Late checkout nunca se concede (#1120, early.js).
   Aquí en código, en una sola función por paso:
   · horarioPedido_(texto): ¿pide uso diurno, ingreso temprano, salida tarde o extender la estadía?
   · horarioChoque_(tipo, ctx): el calendario de la unidad (disponibilidad_, la misma de early check-in) dice si choca.
   · horarioTexto_: la respuesta fija. Si choca, lo permitido (maletas, ingreso a las 15:00, salida a las 11:00) y nada
     queda abierto. Si no choca (o no se pudo leer), solo «lo consulto con el equipo», sin «queda anotado», «perfecto» ni
     el horario pedido repetido; el pedido va a Pendientes como decisión del equipo («Necesita tu sí»).
   · horarioAtender_(ctx): la consulta (inquiryResponder_) responde con el texto fijo, sin pasar por el modelo.
   · horarioCuidar_(ctx, texto): red de seguridad para lo que escribe el modelo (respuestas a huéspedes con reserva y
     seguimientos de una consulta): quita las frases que suenan a confirmación del horario pedido y pone el texto fijo.
   · Excepción: el ingreso temprano de una reserva que llega HOY sin choque ya está aprobado y se confirma al momento
     (horarioEarlyHoy_, Decisión 073).
   Prueba: .github/horarios-alma.js. */

var HORARIO_TIPOS_ = [
  ['diurno', /uso diurno|day ?pass|day ?use|solo (de|por el|durante el) d[ií]a|por (unas|algunas|pocas) horas|sin (pasar la noche|pernoctar|dormir|quedarnos a dormir)|no (queremos|vamos a|necesitamos|pensamos) (pasar|quedarnos) (la )?noche|only (for )?the day|just for the day|for (a few|some) hours|without (staying|spending) the night|not (stay|staying|spend|spending) the night|no overnight/i],
  ['extension', /(extender|alargar|ampliar) (la |mi |nuestra |su )?(estad[ií]a|reserva)|(una|otra) noche (m[aá]s|extra|adicional)|quedar(me|nos|se)? (un d[ií]a|una noche|otra noche|otro d[ií]a) m[aá]s|extend (my|our|the) (stay|reservation|booking)|(one|an) (more|extra) night|another night/i],
  ['tarde', /late check-?\s?out|check-?\s?out (m[aá]s )?tarde|sal(ir|ida) (m[aá]s )?tarde|salir despu[eé]s de las (11|once)|entregar (el apartamento|las? llaves?) (m[aá]s )?tarde|later check-?\s?out|check ?out (later|late)|leave (a bit |a little )?later/i],
  ['temprano', /early check-?\s?in|check-?\s?in (m[aá]s )?(temprano|antes)|(llegar|entrar|ingresar|ingreso|acceso) (m[aá]s )?(antes|temprano)|antes de las (3|15|tres)\b|arrive (early|earlier|before)|check ?in (early|earlier)|(llegar|entrar|ingresar)( al apartamento)? (a|al|como a|tipo) medio ?d[ií]a/i]
];
/* «llegar a las 10» también es ingreso temprano (de las 6 a las 14, o «a la 1» / «a las 2» de la tarde). */
var HORARIO_LLEGAR_HORA_RX_ = /(?:llegar|entrar|ingresar|ingreso|arrive|check ?in)[^.?!\n]{0,25}?\b(?:a las|a la|tipo|como a las|at|around)\s+(\d{1,2})(?::\d{2})?/i;

/* ── QUÉ DÍA Y A QUÉ HORA (Juan, 26-dic-2026: «revisa si no está pasando con los chats») ──
   · Un huésped avisó que llegaría un día después de su check-in y Alma le negó entrar temprano «porque ese día sale otro
     huésped»: miraba el día del check-in. Desde ese día el apartamento ya es suyo.
   · Una hora sin decir si era de la mañana o de la noche se leyó como ingreso temprano.
   · El hilo iba sin fechas («mañana» de ayer parecía de hoy) y HOY sin el día de la semana.
   Ante la duda la red de seguridad se queda puesta: soltarla de más promete un apartamento ocupado. */
var FECHAS_REGLA_ = 'FECHAS: en el HILO, «hoy» y «mañana» cuentan desde la fecha de ese mensaje. Si llega DESPUÉS del día de su CHECKIN, el apartamento ya es suyo: entra a la hora que quiera, sin early check-in ni maletas. Si una hora puede ser de la mañana o de la noche («llegamos a las 9») y cambia la respuesta, pregúntale cuál; no supongas ingreso temprano.';
/* '2026-12-25' → '2026-12-25 (viernes)' */
function diaSemana_(y) {
  var d = new Date(String(y || '').slice(0, 10) + 'T12:00:00Z');
  return isNaN(d) ? String(y || '') : y + ' (' + CALENDARIO_DIAS_[d.getUTCDay()] + ')';
}
/* La fecha local de un mensaje, dentro de su etiqueta del hilo: «[HUÉSPED · 2026-12-18 17:23]». */
function hiloFecha_(m) {
  var d = new Date((m && m.created) || NaN);
  return isNaN(d) ? '' : ' · ' + Utilities.formatDate(d, CFG.TZ, 'yyyy-MM-dd HH:mm');
}
function horarioHoy_(ctx) {
  if (ctx.hoy) return String(ctx.hoy);
  try { return Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd'); } catch (e) { return ''; }
}
/* ¿Pide entrar un día en que el apartamento ya es suyo? Solo si TODO lo que dice de llegar va pegado a «mañana» («entrar
   temprano el día de mañana») y nada dice «hoy». Cuenta desde que se escribió el primer mensaje del turno (ctx.turnoAt). */
var HORARIO_ENTRAR_ = '\\b(?:llegar\\w*|llegamos|llego|entr(?:ar\\w*|amos|o)|ingres(?:ar\\w*|o|amos)|check.?in|arriv\\w*|(?:get|be) there)\\b';
var HORARIO_ENTRAR_MANANA_RX_ = new RegExp(HORARIO_ENTRAR_ + '(?:\\s+(?:m[aá]s|temprano|antes|early|earlier|al apartamento|el|d[ií]a|de|hasta|only|until))*\\s+(?:pasado ma[nñ]ana|ma[nñ]ana|day after tomorrow|tomorrow)(?=\\s*(?:$|[.,;?!\\n]|(?:por|en) la |temprano|early|morning|a las? \\d|at \\d))', 'gi');
function horarioLlegaDespues_(ctx, delHilo) {
  var ci = String(ctx.checkin || '').slice(0, 10), t = String(ctx.texto || ''), d = new Date(ctx.turnoAt || NaN);
  if (!ci || isNaN(d) || ctx.consulta || /pr[oó]xim|siguiente|segunda|\bnext\b|another|upcoming|otra (?:reserva|fecha)|\b(?:el|del) (?:d[ií]a )?\d/i.test(t)) return false;
  var base = Utilities.formatDate(d, CFG.TZ, 'yyyy-MM-dd');
  if (base > ci) return base <= String(ctx.checkout || '').slice(0, 10);
  var dias = t.match(HORARIO_ENTRAR_MANANA_RX_) || [];
  if (delHilo || !dias.length || dias.length !== t.match(new RegExp(HORARIO_ENTRAR_, 'gi')).length || /\bhoy\b|\btoday\b|tonight|esta (?:noche|tarde|ma[nñ]ana)|this |\b(?:mis?|sus?|my|his|her|their)\b/i.test(t) || horarioPedido_(t.replace(HORARIO_ENTRAR_MANANA_RX_, ' '))) return false;
  return dias.every(function (x) { return new Date(Date.parse(base + 'T12:00:00Z') + (/pasado|after/i.test(x) ? 2 : 1) * 864e5).toISOString().slice(0, 10) > ci; });
}
/* La hora de llegada: 'si' es temprano · '' no («9 pm») · 'duda': no dice si es de la mañana o de la noche. */
function horarioHoraTemprana_(t, m) {
  var h = Number(m[1]), resto = t.slice(m.index + m[0].length), x = /^\s*(?:(?:a|y|to|or|o|-|–)\s*(?:las\s+)?(\d{1,2})(?::\d{2})?)?\s*(p\.?\s?m\b|(?:de|en|por) la (?:noche|tarde)|at night|tonight|esta noche|in the (?:evening|afternoon))?/i.exec(resto), h2 = Number(x[1] || h);
  if (!((h >= 6 && h <= 14) || h === 1 || h === 2)) return '';
  if (h > 5 && /^\s*(?:a\.?\s?m\b|(?:de|en|por) la ma[nñ]ana|in the morning)/i.test(resto)) return 'si';
  if ((x[2] || /esta noche|tonight/i.test(m[0])) && h2 >= h && h2 < 12 && h > 5) return '';
  if (h === 12 && /noche|night/i.test(x[2] || '')) return '';
  if (h > 11 || h < 6) return 'si';
  return /^[^.!\n]{0,80}\?|^[^.?!\n]{0,12}(?:a\.?\s?m\b|ma[nñ]ana|morning)/i.test(resto) || /podemos|puedo|podr[ií]a|posible|quisi|quer|can (?:we|i)|could|possible/i.test(t) ? 'si' : 'duda';
}

function horarioPedido_(texto) {
  var t = String(texto || ''); if (!t.trim()) return null;
  for (var i = 0; i < HORARIO_TIPOS_.length; i++) if (HORARIO_TIPOS_[i][1].test(t)) return { tipo: HORARIO_TIPOS_[i][0] };
  var rx = new RegExp(HORARIO_LLEGAR_HORA_RX_.source, 'gi'), m, r = '';
  while (r !== 'si' && (m = rx.exec(t))) r = horarioHoraTemprana_(t, m) || r;
  return r ? { tipo: 'temprano', duda: r === 'duda' } : null;
}

/* Lo que pidió el huésped en sus últimos mensajes (seguimiento: «sí, hoy por favor» después de pedir uso diurno). */
function horarioHiloGuest_(ctx) {
  ctx = ctx || {};
  if (ctx.hiloGuest) return [].concat(ctx.hiloGuest).slice(-3).join('\n');
  return String(ctx.hiloTexto || '').split('\n---\n').filter(function (l) { return /^\[HU[ÉE]SPED/.test(l); }).slice(-3).join('\n');
}

/* El calendario de la unidad, con la misma función de early check-in (disponibilidad_). Fecha del pedido: la llegada
   (uso diurno, ingreso temprano) o la salida (salida tarde, extensión). Devuelve { choca: true|false|null, motivo }. */
function horarioChoque_(tipo, ctx) {
  ctx = ctx || {};
  var ci = String(ctx.checkin || '').slice(0, 10), co = String(ctx.checkout || '').slice(0, 10), d = null;
  if (!ctx.propiedad || !ci || typeof disponibilidad_ !== 'function') return { choca: null, motivo: '' };
  try { d = disponibilidad_(String(ctx.propiedad), ci, tipo === 'diurno' ? ci : co, String(ctx.codigo || '')); } catch (e) { d = null; }
  if (!d) return { choca: null, motivo: '' };
  if (tipo === 'diurno') {
    if (d.salidaMismoDia) return { choca: true, motivo: 'salida' };
    if (d.nocheAnteriorOcupada) return { choca: true, motivo: 'noche' };
    if (d.llegadaMismoDia) return { choca: true, motivo: 'llegada' };
    return { choca: false, motivo: '' };
  }
  if (tipo === 'temprano') {
    if (d.salidaMismoDia) return { choca: true, motivo: 'salida' };
    if (d.nocheAnteriorOcupada) return { choca: true, motivo: 'noche' };
    return { choca: false, motivo: '' };
  }
  return d.llegadaMismoDia ? { choca: true, motivo: 'llegada' } : { choca: false, motivo: '' };
}

function horarioIdioma_(idioma, texto) {
  var t = String(texto || '');
  if (/\b(hola|buen[oa]s?|quisiera|queremos|podemos|llegar|salir|noche|gracias|por favor|hoy)\b/i.test(t)) return 'es';
  if (/\b(hi|hello|could|would|please|today|arrive|leave|night|thanks)\b/i.test(t)) return 'en';
  return /^(en|eng|ingl)/i.test(String(idioma || '')) ? 'en' : 'es';
}

/* La regla ya responde «no» (choca, o es late checkout): no se consulta a nadie. */
function horarioEsRegla_(tipo, choque) { return tipo === 'tarde' || !!(choque && choque.choca === true); }
/* Ingreso temprano de una reserva sin choque: la regla de #1120 (early.js) lo confirma sola la revisión de las 21:15 del día
   anterior. Tampoco se le pregunta a Juan; se anota para esa revisión. Una consulta (sin reserva) sigue yendo al equipo; la
   llegada de hoy sin choque ya está aprobada (horarioEarlyHoy_, Decisión 073). */
function horarioEarly21_(tipo, choque, ctx) {
  ctx = ctx || {};
  if (tipo !== 'temprano' || !choque || choque.choca !== false || ctx.consulta || /^inq:/.test(String(ctx.resId || ''))) return false;
  var hoy = horarioHoy_(ctx);
  return !!hoy && String(ctx.checkin || '').slice(0, 10) > hoy;
}
function horarioEarly21Texto_(idioma) {
  return idioma === 'en'
    ? 'An arrival before 15:00 cannot be confirmed yet: we check it the night before at 21:00, once we know the apartment stays free, and we write to you here.\n\nWhat is certain: check-in is at 15:00 and we are happy to store your luggage from 12:00.'
    : 'El ingreso antes de las 15:00 todavía no se puede confirmar: lo revisamos la noche anterior a las 21:00, cuando sabemos si el apartamento queda libre, y te escribimos por aquí mismo.\n\nLo seguro: el ingreso es a las 15:00 y con gusto guardamos tus maletas desde las 12:00.';
}
function horarioEarly21Anotar_(ctx) {
  if (typeof earlyRegistrar_ !== 'function') return;
  try { earlyRegistrar_({ seguimiento: 'early check-in', resId: ctx.resId, codigo: ctx.codigo, huesped: ctx.huesped, propiedad: ctx.propiedad, checkin: ctx.checkin, idioma: ctx.idioma, canal: ctx.canal, wa: ctx.wa }); } catch (e) { console.error('horarioEarly21Anotar_: ' + e); }
}

/* Llegada hoy sin choque: ya está aprobado (Juan, 16-dic-2026). Decisión 073 (docs/decisiones/073-early-checkin-del-dia.md).
   choque.choca === false para 'temprano' ya garantiza sin salida ese día y sin noche anterior ocupada. */
function horarioEarlyHoy_(tipo, choque, ctx) {
  if (tipo !== 'temprano' || !choque || choque.choca !== false || typeof earlyHoyLibre_ !== 'function') return false;
  return earlyHoyLibre_(ctx || {}, { salidaMismoDia: false, nocheAnteriorOcupada: false });
}
function horarioEarlyHoyTexto_(idioma) {
  return idioma === 'en'
    ? 'Good news! Today you can check in before 15:00: the apartment was free last night and we have it ready for you.\n\nJust message us here when you are on your way and we will coordinate your arrival.'
    : '¡Buenas noticias! Hoy sí puedes entrar antes de las 15:00: el apartamento quedó libre anoche y lo tenemos listo para ti.\n\nEscríbenos por aquí cuando vengas en camino y coordinamos tu ingreso.';
}
function horarioEarlyHoyAnotar_(ctx) {
  if (typeof earlyAprobarHoy_ !== 'function') return;
  try { earlyAprobarHoy_(ctx); } catch (e) { console.error('horarioEarlyHoyAnotar_: ' + e); }
}

/* Respuesta fija. Sin «queda anotado», «perfecto», «confirmado» ni el horario pedido: solo lo permitido o la consulta. */
function horarioTexto_(tipo, choque, idioma, seguimiento) {
  var en = idioma === 'en', mot = (choque && choque.motivo) || '';
  var porque = en
    ? ({ salida: 'Another guest checks out of the apartment that day', llegada: 'Another guest checks in that day', noche: 'The apartment is occupied the night before' }[mot] || 'The apartment has another booking that day')
    : ({ salida: 'Ese día sale otro huésped del apartamento', llegada: 'Ese día llega otro huésped al apartamento', noche: 'La noche anterior el apartamento está ocupado' }[mot] || 'Ese día el apartamento tiene otra reserva');
  if (tipo === 'tarde') return en
    ? (mot === 'llegada' ? porque + ', so check-out stays at 11:00.' : 'Check-out is at 11:00 and we do not offer late check-out.') + '\n\nWe are happy to keep your things in the apartment until 14:00 at no cost, as long as everything is packed and out of the way so cleaning can work.'
    : (mot === 'llegada' ? porque + ', así que la salida sigue a las 11:00.' : 'La salida es a las 11:00 y no damos late checkout.') + '\n\nCon gusto guardamos tus cosas en el apartamento hasta las 14:00, sin costo, si quedan empacadas y fuera del paso para que limpieza pueda trabajar.';
  if (choque && choque.choca === true) {
    if (tipo === 'extension') return en
      ? 'That night the apartment already has another booking, so we cannot extend the stay.\n\nWe are happy to keep your things until 14:00 at no cost.'
      : 'Esa noche el apartamento ya tiene otra reserva, así que no podemos extender la estadía.\n\nCon gusto guardamos tus cosas hasta las 14:00, sin costo.';
    if (tipo === 'diurno') return en
      ? porque + ', so this time we cannot offer day use.' + (mot === 'llegada' ? '' : '\n\nWhat we can do: check-in is at 15:00, and if you arrive earlier we are happy to store your luggage from 12:00 so you do not have to carry anything.')
      : porque + ', así que esta vez no podemos ofrecer uso diurno.' + (mot === 'llegada' ? '' : '\n\nLo que podemos hacer: el ingreso es a las 15:00 y, si llegas antes, con gusto guardamos tus maletas desde las 12:00 para que no cargues nada.');
    return en
      ? porque + ', so an arrival before 15:00 is not possible.\n\nWe are happy to store your luggage from 12:00 so you can explore the area without carrying anything, and your space will be ready at 15:00.'
      : porque + ', así que no es posible el ingreso antes de las 15:00.\n\nCon gusto guardamos tus maletas desde las 12:00 para que recorras la zona sin cargar nada, y tu espacio estará listo a las 15:00.';
  }
  var base = tipo === 'extension' ? (en ? 'check-out at 11:00' : 'salida a las 11:00') : (en ? 'check-in at 15:00' : 'ingreso a las 15:00');
  if (seguimiento) return en
    ? 'It is not confirmed yet: the team is reviewing it and we will write to you here as soon as we have the answer. Until then, the usual schedule stands: ' + base + '.'
    : 'Todavía no está confirmado: el equipo lo está revisando y te escribimos por aquí mismo en cuanto tengamos la respuesta. Mientras tanto, sigue el horario de siempre: ' + base + '.';
  return en
    ? 'That is not something I can confirm myself: I will check with the team and we will write to you here with the answer. Until then, the usual schedule stands: ' + base + '.'
    : 'Eso no lo puedo confirmar yo: se lo consulto al equipo y te escribimos por aquí mismo con la respuesta. Mientras tanto, sigue el horario de siempre: ' + base + '.';
}

function horarioDudaTexto_(idioma) { return idioma === 'en' ? 'Is that in the morning or at night? Check-in is from 15:00.' : '¿Esa hora es de la mañana o de la noche? El ingreso es desde las 15:00.'; }

/* Saludo del primer mensaje a una consulta (sin el automático de Hospitable, que ya saluda). */
function horarioSaludo_(idioma, huesped) {
  var nom = String(huesped || '').trim().split(/\s+/)[0] || '';
  return idioma === 'en' ? 'Hi' + (nom ? ' ' + nom : '') + ', thanks for reaching out.' : 'Hola' + (nom ? ', ' + nom : '') + '. Gracias por escribirnos.';
}

var HORARIO_NOMBRE_ = { diurno: 'uso diurno', temprano: 'ingreso antes de las 15:00', tarde: 'salida tarde', extension: 'extender la estadía' };
/* El motivo de la decisión del equipo (Pendientes · «Necesita tu sí»). */
function horarioMotivo_(tipo, choque, ctx) {
  var f = String((tipo === 'tarde' || tipo === 'extension') ? (ctx && ctx.checkout) || '' : (ctx && ctx.checkin) || '').slice(0, 10);
  return 'Pide ' + (HORARIO_NOMBRE_[tipo] || tipo) + (f ? ' el ' + f : '') + ' · ' +
    (choque && choque.choca === false ? 'el calendario no muestra salida ni llegada que choque' : 'no se pudo leer el calendario') + ' · Alma le dijo que lo consulta con el equipo: ¿se lo damos?';
}

/* La consulta (inquiryResponder_): si el mensaje pide un horario, la respuesta es fija y el calendario va primero.
   ctx: { resId, consulta, huesped, propiedad, checkin, checkout, codigo, idioma, texto, seguimiento }.
   Devuelve null (no pide horario) o { tipo, choque, texto, idioma, decision }. */
function horarioAtender_(ctx) {
  ctx = ctx || {};
  var p = horarioPedido_(ctx.texto); if (!p || (p.tipo === 'temprano' && horarioLlegaDespues_(ctx))) return null;
  var ch = horarioChoque_(p.tipo, ctx), idioma = horarioIdioma_(ctx.idioma, ctx.texto);
  if (p.duda) return { tipo: p.tipo, choque: ch, idioma: idioma, texto: horarioDudaTexto_(idioma), decision: null };
  var e21 = horarioEarly21_(p.tipo, ch, ctx), hoyOk = horarioEarlyHoy_(p.tipo, ch, ctx);
  if (hoyOk) { horarioEarlyHoyAnotar_(ctx); return { tipo: p.tipo, choque: ch, idioma: idioma, texto: horarioEarlyHoyTexto_(idioma), decision: null, aprobado: true }; }
  var out = { tipo: p.tipo, choque: ch, idioma: idioma, texto: e21 ? horarioEarly21Texto_(idioma) : horarioTexto_(p.tipo, ch, idioma, !!ctx.seguimiento), decision: null };
  if (e21) { horarioEarly21Anotar_(ctx); return out; }
  if (!horarioEsRegla_(p.tipo, ch) && typeof decisionCrear_ === 'function') {
    try { out.decision = decisionCrear_(ctx, 'horario', horarioMotivo_(p.tipo, ch, ctx)); } catch (e) { console.error('horarioAtender_ decisionCrear_: ' + e); }
  }
  return out;
}

/* ── Red de seguridad para el texto del modelo ── */
var HORARIO_CONFIRMA_RX_ = /queda(?:n|r[aá]n?)?\s+(?:anotad|confirmad|reservad|apartad|agendad|programad|registrad|list)|\b(?:confirmad[oa]s?|aprobad[oa]s?|agendad[oa]s?)\b|\bperfecto\b|\blisto\b|claro que s[ií]|\bs[ií],?\s+(?:puedes|pueden|podemos|es posible|se puede|claro)|\b(?:puedes|pueden)\s+(?:llegar|entrar|ingresar|quedarte|quedarse|salir|usar)|te esperamos|all set|\bconfirmed\b|\bapproved\b|\bnoted\b|\bperfect\b|of course|you (?:can|may) (?:arrive|check|stay|use|come|leave)|we(?:'| wi)ll (?:see|expect) you/i;
var HORARIO_NEGACION_RX_ = /\b(?:no|todav[ií]a no|a[uú]n no)\s+(?:est[aá]|queda|ha\s+(?:sido|quedado)|es|lo\s+(?:puedo|podemos))\s+(?:todav[ií]a\s+|a[uú]n\s+)?(?:confirmad\w*|aprobad\w*|confirmar)|\bno\s+(?:puedes|pueden|podemos|es posible)\b|\bnot\s+(?:yet\s+)?(?:confirmed|approved)|\b(?:cannot|can't|can not)\s+(?:be\s+)?(?:confirm\w*|offer)/gi;
var HORARIO_TEMA_RX_ = /uso diurno|day ?(?:pass|use)|early|late|check-?\s?in|check-?\s?out|ingres|\bentrar|entrada|\blleg\w*|\bsal(?:ir|ida|imos|gan?)\b|retir\w*|extend|extensi|alargar|noche (?:adicional|extra|m[aá]s)|extra night|horario|\barriv|\bleave\b|\bstay\b/i;
var HORARIO_REVISA_RX_ = /(?:consult|revis|confirm|verific)\w*\s+(?:con|al)\s+(?:el\s+)?equipo|el equipo\s+(?:lo\s+|te\s+)?(?:revisa|confirma|consulta|verifica|decide)|(?:te|le)\s+(?:escribimos|confirmamos|avisamos|respondemos)|lo\s+(?:consulto|reviso|confirmo|verifico)|check with (?:the|our) team|(?:the|our) team will|we(?:'| wi)ll (?:get back|confirm|let you know|write)/i;
var HORARIO_RANGO_RX_ = /\b(?:de|desde|from|between|entre)\s+(?:las\s+)?(\d{1,2})(?::\d{2})?\s*(?:a\.?\s?m\.?|p\.?\s?m\.?|am|pm|hrs?|h)?\s*(?:a|hasta|to|y|and|-|–)\s*(?:las\s+)?(\d{1,2})(?::\d{2})?\s*(a\.?\s?m\.?|p\.?\s?m\.?|am|pm)?/i;
var HORARIO_HORA_RX_ = /\b(\d{1,2})(?::(\d{2}))?\s*(a\.?\s?m\.?|p\.?\s?m\.?|am|pm|hrs?\b|h\b)|\b(\d{1,2}):(\d{2})\b/gi;
var HORARIO_ESTANDAR_ = { 11: 1, 12: 1, 14: 1, 15: 1 };   // salida, maletas desde, maletas hasta, ingreso

function horarioHoras_(s) {
  var out = [], m; HORARIO_HORA_RX_.lastIndex = 0;
  while ((m = HORARIO_HORA_RX_.exec(String(s || '')))) {
    var h = Number(m[1] || m[4]), min = Number(m[2] || m[5] || 0), suf = String(m[3] || '').toLowerCase();
    if (/^p/.test(suf) && h < 12) h += 12;
    out.push({ h: h, min: min });
  }
  return out;
}
/* ¿La frase suena a que el horario pedido quedó aceptado? (confirmación + tema, o un horario fuera de los de siempre). */
function horarioFraseConfirma_(fr) {
  var s = String(fr || '').replace(HORARIO_NEGACION_RX_, ' ');
  var raro = horarioHoras_(s).some(function (x) { return !(HORARIO_ESTANDAR_[x.h] && !x.min); });
  if (HORARIO_RANGO_RX_.test(s) && raro) return true;
  return HORARIO_CONFIRMA_RX_.test(s) && (HORARIO_TEMA_RX_.test(s) || raro);
}
function horarioFrases_(par) { return String(par || '').split(/(?<=[.!?])\s+/); }

/* ctx: { texto (lo que escribió el huésped en este turno), hiloTexto o hiloGuest, propiedad, checkin, checkout, codigo,
   idioma, resId, consulta, seguimiento }. Devuelve { texto, cambio, tipo, choque, quitadas }. */
function horarioCuidar_(ctx, texto) {
  ctx = ctx || {}; texto = String(texto || '');
  var enTurno = horarioPedido_(ctx.texto), p = enTurno || horarioPedido_(horarioHiloGuest_(ctx));
  /* La hora dudosa era de un mensaje anterior y ahora la aclara. */
  if (p && p.duda && !enTurno) p = /^\W*(?:(?:es|ser[ií]a|at) )?(?:a las )?(?:\d{1,2}(?::\d\d)?\s*)?(?:(?:de|en|por) la (?:noche|tarde)|p\.?\s?m\b|at night|in the evening)[\s.,!]*(?:gracias|thanks)?\W*$/i.test(ctx.texto) ? null : { tipo: p.tipo, duda: !/ma[nñ]ana|morning|\ba\.?\s?m\b/i.test(ctx.texto) };
  if (!p || !texto.trim() || (p.tipo === 'temprano' && horarioLlegaDespues_(ctx, !enTurno))) return { texto: texto, cambio: false };
  var ch = horarioChoque_(p.tipo, ctx), e21 = horarioEarly21_(p.tipo, ch, ctx), hoyOk = horarioEarlyHoy_(p.tipo, ch, ctx), regla = horarioEsRegla_(p.tipo, ch) || e21 || hoyOk, quitadas = [];
  var pars = texto.split(/\n\s*\n/).map(function (par) {
    var parTema = HORARIO_TEMA_RX_.test(par);
    return horarioFrases_(par).filter(function (fr) {
      var mala = horarioFraseConfirma_(fr) || (regla && HORARIO_REVISA_RX_.test(fr) && (HORARIO_TEMA_RX_.test(fr) || parTema || !!enTurno));
      if (mala) quitadas.push(fr);
      return !mala;
    }).join(' ').trim();
  }).filter(Boolean);
  if (!quitadas.length) return { texto: texto, cambio: false, tipo: p.tipo, choque: ch };
  var idioma = horarioIdioma_(ctx.idioma, ctx.texto), resto = pars.join('\n\n');
  /* Lo que queda ya dice que el equipo lo consulta: no se repite. Si es regla, el «no» fijo siempre va. */
  var fijo = hoyOk ? horarioEarlyHoyTexto_(idioma) : e21 ? horarioEarly21Texto_(idioma) : !regla && HORARIO_REVISA_RX_.test(resto) ? '' : horarioTexto_(p.tipo, ch, idioma, !enTurno);
  if (p.duda) return { texto: [resto, horarioDudaTexto_(idioma)].filter(Boolean).join('\n\n'), cambio: true, tipo: p.tipo, choque: ch, quitadas: quitadas };
  if (hoyOk) horarioEarlyHoyAnotar_(ctx);
  else if (e21) horarioEarly21Anotar_(ctx);
  if (!regla && typeof decisionCrear_ === 'function' && ctx.resId) { try { decisionCrear_(ctx, 'horario', horarioMotivo_(p.tipo, ch, ctx)); } catch (e) { console.error('horarioCuidar_ decisionCrear_: ' + e); } }
  return { texto: [resto, fijo].filter(Boolean).join('\n\n'), cambio: true, tipo: p.tipo, choque: ch, quitadas: quitadas };
}
