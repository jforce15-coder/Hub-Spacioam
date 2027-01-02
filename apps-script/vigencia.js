/* ═══ VIGENCIA: LA LISTA DE ALMA (issue #1036, rebanada 1) ═════════════════════════════════════════════════════
   Juan, 25-nov-2026: «Alma me acaba de decir que [un huésped] necesita una cancelación. Al principio sí quería
   cancelar por el parqueo, pero luego llegó, ingresó, se le resolvió y se hospedó. Si no, tenemos casos abiertos para
   siempre, casos sin sentido».
   Lo que pasó (25-nov): la decisión del equipo («horario del parqueo para una llegada tarde») y dos promesas («política de
   cancelación y reembolso», «revisar el cambio de fecha») siguieron vivas después de que el huésped llegó y se hospedó.
   · La promesa de la política quedó con tipo «dinero» (dice «reembolso»), que sobrevive a la salida y solo se cumple con
     un reembolso hecho; el huésped mismo contestó («ya revisé, no es reembolsable») y ninguna regla lo reconocía.
   · La decisión solo se cerraba si TODAS las promesas de su conversación se cerraban o la estadía terminaba hacía un día
     (rutinahora.js), y una decisión viva impide abrir otra en esa conversación (decisionCrear_).
   · La herramienta promesas_abiertas no decía la propiedad: la voz juntó a dos huéspedes con el mismo nombre.
   Vigencia (docs/GLOSARIO.md): antes de decirle algo a Juan, se comprueba que sigue teniendo sentido.
   · vigente_(elemento, datos) → { vigente, motivo, por, duda }: UNA sola función, sin internet. Reglas sin IA: la reserva se
     canceló, la estadía terminó, el caso era de la llegada (o de cancelar o cambiar la fecha) y el huésped ya llegó, la
     consulta era para una fecha que pasó, o un mensaje posterior lo responde (promEvidencia_). duda = pasó algo después en
     la conversación y las reglas no alcanzan: solo entonces la pasada de cada hora pregunta al modelo barato (vigIa_).
   · vigFiltrar_(fuente, lista, o): la usan TODOS los caminos que le dicen algo a Juan (hubPromesas_ y con ella las
     herramientas promesas_abiertas y ver_conversacion, la tarjeta y el tablero de la llamada; retFicha_ al empezar la voz;
     la entrega de vozAvisos_ y su respaldo por WhatsApp; Pendientes y Notificaciones; la bandeja; el resumen de promesas
     vencidas). Solo lee la caché (la reserva de preContexto_ y el veredicto de la pasada): nunca va a internet ni llama al
     modelo, así que no frena una llamada ni gasta cupo. Check: .github/vigencia.js.
   · vigenciaPasada_(o): cada hora, dentro de la rutina de cada hora (rutinaHora_, sin disparador nuevo), repasa decisiones
     abiertas, promesas abiertas o vencidas, temas por retomar y tarjetas «Necesita tu sí» que nombran una conversación.
     Lee el hilo de a lo mucho VIG_CONV_MAX_ conversaciones por pasada (las menos revisadas primero) y llama al modelo a lo
     mucho VIG_IA_MAX_ veces por pasada y VIG_IA_DIA_ al día.
   Cerrar es interno: nada sale al huésped ni al equipo. Lo cerrado guarda su motivo («Alma lo cerró: …»), queda en
   Notificaciones (una tarjeta «Para leer» por pasada) y se puede reabrir (vigReabrir_, robot vigencia_reabrir). Nada se
   borra: las filas cambian de estado y los temas por retomar quedan copiados en VIG_CERRADOS. */
var VIG_QUIEN_ = 'Alma (vigencia)';
var VIG_DESPUES_ = { factura: 1, dinero: 1, olvidado: 1 };   // decisiones y pendientes que siguen después de la salida
var VIG_CONV_MAX_ = 12;      // conversaciones con hilo leído por pasada
var VIG_IA_MAX_ = 8;         // preguntas al modelo por pasada
var VIG_IA_DIA_ = 120;       // y por día
var VIG_RES_MAX_ = 30;       // reservas leídas (preContexto_, 6 h en caché) de las conversaciones sin hilo en esta pasada
var VIG_CACHE_S_ = 21600;    // el veredicto de la pasada vale 6 h en la caché
var VIG_REABIERTO_DIAS_ = 7; // lo que Juan reabre no se vuelve a cerrar solo en 7 días
var VIG_CERRADOS_MAX_ = 25;
/* Lo que era para la llegada: pasada la llegada, ya no aplica (más amplio que PROM_LLEGADA_RX_: parqueo y hora de llegada). */
var VIG_LLEGADA_RX_ = /early|check-?in temprano|hora de (llegada|entrada)|llegada tarde|llegar[aá]n? tarde|cuando llegue|antes de (llegar|su llegada|tu llegada)|(guardar|dejar) (las )?maletas|equipaje|recibir (al|a la|el|la|lo)\b|aeropuerto|traslado|parqueo|estacionamiento|parking|ingreso a las|c[oó]mo llegar/i;
/* Cancelar o cambiar la reserva antes de llegar: si llegó y se hospedó, ya no aplica. Alargar la estadía no entra. */
var VIG_RESERVA_RX_ = /cancela(r|ci[oó]n)( de)? (la |su |tu |mi )?(reserva|reservaci[oó]n|estad[ií]a|noche)|pol[ií]tica de (cancel|reembols)|reembolsable|cambi(ar|o) (de |la |las )?fechas?|otro alojamiento|no eleg[ií] bien la fecha/i;
/* Lo que sigue importando aunque haya llegado: una queja o algo roto, alargar la estadía o una salida tarde. */
var VIG_SIGUE_RX_ = /sucio|\brot[oa]s?\b|no funciona|queja|da[ñn]o|falla|reclamo|salida|\blate\b|extender|noche adicional|quedarse m[aá]s|olvid/i;
var VIG_HOSPEDADO_RX_ = /checked.?in|in_house|hospedad/i;
var VIG_LINK_RX_ = /[?&]conv=([^\s&)"'\]>]+)/;

function vigDia_(ms) { return Utilities.formatDate(new Date(ms), CFG.TZ, 'yyyy-MM-dd'); }
function vigFecha_(iso) {
  var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return String(iso || '');
  return Number(m[3]) + '-' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][Number(m[2]) - 1];
}
function vigMs_(x) { if (typeof x === 'number') return x; var t = Date.parse(String(x || '')); return isNaN(t) ? Number(x) || 0 : t; }
/* La conversación que nombra un texto (los enlaces del Hub llevan ?conv=). */
function vigConvDe_(t) { var m = VIG_LINK_RX_.exec(String(t || '')); if (!m) return ''; try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } }
/* Solo las conversaciones de huéspedes se revisan (no el chat con Alma, una llamada sin número ni el equipo). */
function vigConvRevisable_(conv) { return !!conv && !/^(op|llamada|mail):/.test(conv); }

/* ── El elemento, igual para todas las fuentes: { fuente, id, conv, texto, creada (ms), viva, tipo, huesped, propiedad, x } ── */
function vigEl_(fuente, x) {
  if (!x) return null;
  if (fuente === 'promesa') return { fuente: fuente, id: String(x.id), conv: String(x.conv_id || ''), texto: String(x.que || ''), creada: vigMs_(x.creada), viva: promViva_(x), vencida: x.estado === 'vencida',
    tipo: x.tipo || promTipo_(x.que), huesped: x.huesped, propiedad: x.propiedad, promesa: String(x.texto || ''), x: x };
  if (fuente === 'decision') {
    var c = {}; try { c = JSON.parse(x.contexto || '{}') || {}; } catch (e) {}
    var t = String(x.motivo || '') + (c.texto ? ' · ' + String(c.texto).slice(0, 300) : '');
    return { fuente: fuente, id: String(x.id), conv: String(x.resId || ''), texto: t, creada: vigMs_(x.creado), viva: x.estado === 'abierta' || x.estado === 'elegida', tipo: promTipo_(t), huesped: c.huesped, propiedad: c.propiedad, x: x };
  }
  if (fuente === 'retomar') return { fuente: fuente, id: String(x.id), conv: vigConvDe_(x.texto + ' ' + (x.detalle || '')), texto: String(x.texto || ''), creada: vigMs_(x.ts), viva: true, tipo: promTipo_(x.texto), x: x };
  if (fuente === 'pendiente') {
    var tp = String(x.titulo || '') + ' · ' + String(x.resumen || '');
    return { fuente: fuente, id: String(x.id), conv: vigConvDe_(String(x.detalle || '') + ' ' + String(x.resumen || '')), texto: tp, creada: vigMs_(x.ts), viva: x.tipo === 'atencion' && String(x.estado) === 'abierto', tipo: promTipo_(tp), x: x };
  }
  return null;
}
/* ═══ «Ya se resolvió», dicho por Juan (9-dic-2026) ═══════════════════════════════════════════════════════════════════
   18:28 UTC: en una llamada Juan dijo «con lo de Maribel ya se resolvió»; después le llegaron avisos de Maribel en la app y por
   WhatsApp. Lo que un administrador da por resuelto (en una llamada o en el chat) cierra lo vivo que nombra a esa persona o
   ese lugar y nació antes: el nombre sale de la frase (con mayúscula), no de la IA. Queda VIG_RESUELTO_DIAS_ días.
   Decisión 026 (docs/decisiones/026-resuelto-dicho-por-juan.md) */
var VIG_RESUELTO_RX_ = /\bya\s+(?:se\s+|lo\s+|la\s+)?(?:resolvi[oó]|resolv[ií]|resolvimos|solucion[oó]|solucionamos|arregl[oó]|arregl[eé]|arreglamos|atend[ií]|atendimos|qued[oó]\s+(?:resuelt[oa]|list[oa]|arreglad[oa])|est[aá]\s+(?:resuelt[oa]|solucionad[oa]|arreglad[oa]))|\bya\s+no\s+(?:hace\s+falta|aplica|es\s+necesario)/i;
var VIG_RESUELTO_FUERA_ = { alma: 1, juan: 1, claudio: 1, este: 1, esta: 1, eso: 1, ese: 1, esa: 1, con: 1, lo: 1, la: 1, el: 1, ya: 1, de: 1, del: 1, y: 1, pero: 1, bueno: 1, oye: 1, mira: 1, perfecto: 1, listo: 1, gracias: 1, si: 1, no: 1, ok: 1, todo: 1, nada: 1, eh: 1, mmm: 1, ahora: 1, hoy: 1,
  /* Palabras que nombran a muchos casos a la vez: «lo de Airbnb ya se resolvió» no cierra todo lo de Airbnb. */
  airbnb: 1, booking: 1, hospitable: 1, whatsapp: 1, spacio: 1, google: 1, hub: 1, app: 1, epi: 1, recepcion: 1, limpieza: 1, equipo: 1, huesped: 1, huespedes: 1, factura: 1, facturas: 1 };
var VIG_RESUELTO_DIAS_ = 3;
function vigNorm_(t) { var s = String(t || '').toLowerCase(); try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {} return s; }
/* Los nombres que una frase da por resueltos: las palabras con mayúscula (no al empezar la frase) antes de «ya se resolvió». */
function vigResueltoNombres_(texto) {
  var out = [];
  String(texto || '').split(/[.!?¿¡\n]+/).forEach(function (fr) {
    var m = VIG_RESUELTO_RX_.exec(fr); if (!m) return;
    var antes = fr.slice(0, m.index), ws = antes.match(/[A-Za-zÁÉÍÓÚÑÜáéíóúñü0-9]+/g) || [];
    ws.forEach(function (w, i) {
      var n = vigNorm_(w);
      if (VIG_RESUELTO_FUERA_[n] || n.length < 3) return;
      var trasDe = i > 0 && /^(de|del)$/i.test(ws[i - 1]) && i > 1 && /^(lo|el|la|caso|tema|asunto)$/i.test(ws[i - 2]);   // «lo de maribel» escrito en minúscula
      if (/^[A-ZÁÉÍÓÚÑ]/.test(w) && (i > 0 || /^\d/.test(w)) || /^\d{3,4}[a-z]?$/i.test(w) || trasDe) { if (out.indexOf(n) < 0) out.push(n); }
    });
  });
  return out;
}
function vigResueltosLeer_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('VIG_RESUELTOS') || '[]') || []; } catch (e) { return []; } }
/* Al colgar o al escribir un administrador: anota lo que dio por resuelto. → los nombres anotados. */
function vigResueltoAnotar_(texto, origen, ahora) {
  var ns = vigResueltoNombres_(texto); if (!ns.length) return [];
  ahora = ahora || Date.now();
  var l = vigResueltosLeer_().filter(function (x) { return ahora - Number(x.ts) < VIG_RESUELTO_DIAS_ * 86400000 && ns.indexOf(x.n) < 0; });
  ns.forEach(function (n) { l.push({ n: n, ts: ahora, origen: String(origen || '') }); });
  PropertiesService.getScriptProperties().setProperty('VIG_RESUELTOS', JSON.stringify(l.slice(-40)));
  return ns;
}
/* ¿Algo que nació en creada y dice texto ya lo dio Juan por resuelto? → el motivo o ''. gracia (ms): lo que nació poco después
   también cuenta (un aviso que sale de procesar esa misma llamada); lo de un huésped que escribe después, no. */
var VIG_RESUELTO_GRACIA_MS_ = 20 * 60000;
function vigResueltoDe_(texto, creada, ahora, lista, gracia) {
  ahora = ahora || Date.now(); creada = Number(creada) - (Number(gracia) || 0) || 0;
  var t = ' ' + vigNorm_(texto).replace(/[^a-z0-9ñ]+/g, ' ') + ' ';
  var h = (lista || vigResueltosLeer_()).filter(function (x) { return Number(x.ts) > creada && ahora - Number(x.ts) < VIG_RESUELTO_DIAS_ * 86400000 && t.indexOf(' ' + x.n + ' ') >= 0; })[0];
  return h ? 'Juan dijo ' + (h.origen === 'llamada' ? 'en la llamada' : 'en el chat') + ' que lo de ' + h.n.charAt(0).toUpperCase() + h.n.slice(1) + ' ya se resolvió' : '';
}
function vigElTexto_(el) { return [el.texto, el.huesped, el.propiedad, el.promesa].filter(Boolean).join(' '); }
function vigClave_(el) { return 'vig_' + el.fuente.slice(0, 2) + '_' + String(el.id).slice(0, 80); }

/* ── LA función: ¿sigue vigente? Sin internet: los datos llegan hechos. d: { res (promReserva_), hilo, ahora, veredicto
   (de la caché: { v, m }), reabierto } → { vigente, motivo, por, duda, estado, evidencia } ── */
function vigente_(el, d) {
  d = d || {};
  if (!el || !el.viva) return { vigente: true, motivo: '', por: 'cerrado' };   // lo ya cerrado no se toca
  if (d.reabierto) return { vigente: true, motivo: 'Juan lo reabrió', por: 'reabierto' };
  if (d.veredicto && d.veredicto.v === false && d.veredicto.m) return { vigente: false, motivo: d.veredicto.m, por: 'modelo' };
  var ahora = d.ahora || Date.now(), res = d.res || {}, hoy = res.hoy || vigDia_(ahora), dia = el.creada ? vigDia_(el.creada) : '';
  /* Para las promesas solo la factura sobrevive a la salida; una decisión o un pendiente de dinero o de un objeto olvidado sigue
     después de la salida (VIG_DESPUES_). Decisión 024 (docs/decisiones/024-promesas-solo-factura-despues.md) */
  var despues = el.fuente === 'promesa' ? !!PROM_DESPUES_[el.tipo] : !!VIG_DESPUES_[el.tipo], cancelada = PROM_CANCELADA_RX_.test(res.status || ''), no = function (m, por) { return { vigente: false, motivo: m, por: por || 'reglas' }; };
  var dicho = vigResueltoDe_(vigElTexto_(el), el.creada, ahora, d.resueltos); if (dicho) return no(dicho, 'juan');   // Decisión 026
  if (el.fuente === 'promesa' && promEsInterna_(el.x)) return no('conversación interna del equipo, no es un huésped');
  if (el.fuente === 'promesa') { var sinE = promSinEstadiaVieja_(el.tipo, el.creada, el.conv, ahora) || promConsultaVieja_(el.tipo, el.creada, res, ahora); if (sinE) return no(sinE); }
  if (vigConvRevisable_(el.conv) && (res.status || res.checkin)) {
    if (cancelada && !despues) return no(res.tipo === 'consulta' ? 'la consulta no se convirtió en reserva' : 'la reserva se canceló');
    if (!despues && res.checkout && hoy > res.checkout) return no('la estadía terminó el ' + vigFecha_(res.checkout));
    if (res.tipo === 'consulta' && res.checkin && hoy > res.checkin && !despues) return no('la consulta era para el ' + vigFecha_(res.checkin) + ' y esa fecha ya pasó');
    /* El caso nació antes de llegar (hasta el día del check-in) y el huésped ya llegó. */
    var llego = !cancelada && res.tipo !== 'consulta' && !!res.checkin && (hoy > res.checkin || VIG_HOSPEDADO_RX_.test(res.status || ''));
    var antes = !!res.checkin && !!dia && dia <= res.checkin;
    if (llego && antes && !VIG_SIGUE_RX_.test(el.texto) && VIG_RESERVA_RX_.test(el.texto)) return no('el huésped llegó y se hospedó (check-in del ' + vigFecha_(res.checkin) + '): ya no hace falta cancelar ni cambiar la fecha');
    if (llego && antes && !VIG_SIGUE_RX_.test(el.texto) && VIG_LLEGADA_RX_.test(el.texto) && el.tipo !== 'acceso') return no('el huésped ya llegó (check-in del ' + vigFecha_(res.checkin) + ') y era para su llegada');
  }
  /* Un mensaje posterior lo responde: la misma evidencia que cierra las promesas (promesas.js). */
  var hilo = d.hilo || null;
  if (hilo && hilo.length) {
    var f = el.fuente === 'promesa' ? el.x : { creada: new Date(el.creada).toISOString(), texto: '', tipo: el.tipo, que: el.texto };
    var ev = null; try { ev = promEvidencia_(f, hilo, res.checkin ? res : null); } catch (e) {}
    if (ev) return { vigente: false, motivo: ev.motivo, por: 'reglas', estado: ev.estado, evidencia: ev.evidencia };
  }
  /* Duda: después del caso pasó algo (un mensaje del huésped o nuestro, no automático) y las reglas no lo deciden. */
  var nuevos = (hilo || []).filter(function (m) { return vigMs_(m.created) > el.creada && !m.auto && String(m.texto || '').trim(); });
  return { vigente: true, motivo: '', por: 'reglas', duda: nuevos.length > 0, ultimo: nuevos.length ? vigMs_(nuevos[nuevos.length - 1].created) : 0 };
}

/* ── El modelo barato, solo con duda y con tope. → { v, m } o null (sin respuesta: sigue vigente). ── */
var VIG_IA_SYS_ = JSON.stringify({
  rol: 'Revisor de casos pendientes de Spacio AM (apartamentos de estadía corta en Guatemala).',
  tarea: 'Decide si un caso pendiente con un huésped SIGUE VIGENTE: si todavía alguien del equipo tiene que hacer o responder algo.',
  contexto: 'Recibes el caso (lo que quedó pendiente y cuándo), el estado de la reserva con la fecha de hoy y los mensajes de la conversación.',
  pasos: ['Lee qué quedó pendiente.', 'Busca en los mensajes POSTERIORES si ya se resolvió: alguien del equipo o Alma ya lo respondió o lo hizo, el huésped dijo que ya no hace falta o lo resolvió él, o lo que preguntaba ya pasó (llegó, se hospedó, se fue).', 'Con cualquier duda, sigue vigente.'],
  restricciones: ['Volver a prometer («lo confirmo», «te escribimos») no lo resuelve.', 'Dinero por devolver, una factura o un objeto olvidado siguen vigentes hasta que se hagan.', 'Usa solo lo que dicen los mensajes; no inventes.'],
  formato_de_respuesta: 'Solo JSON: {"vigente":true|false,"motivo":"una frase corta en español simple, sin nombres ni números, p. ej. «el huésped llegó y se hospedó»"}'
});
function vigIaPuede_() {
  var P = PropertiesService.getScriptProperties(), hoy = vigDia_(Date.now()), c = {};
  try { c = JSON.parse(P.getProperty('VIG_IA_DIA') || '{}') || {}; } catch (e) {}
  if (c.d !== hoy) c = { d: hoy, n: 0 };
  if (c.n >= VIG_IA_DIA_) return false;
  c.n++; P.setProperty('VIG_IA_DIA', JSON.stringify(c)); return true;
}
/* Lo que lee el modelo sobre un caso: el caso, la reserva con la fecha de hoy y los mensajes de antes y de después. */
function vigIaEntrada_(el, res, hilo) {
  var linea = function (m) { return '[' + horaParaAlma_(m.created) + ' · ' + (m.tipo === 'guest' ? 'HUÉSPED' : m.auto ? 'AUTOMÁTICO' : 'SPACIO AM') + '] ' + String(m.texto || '').replace(/\s+/g, ' ').slice(0, 400); };
  var antes = hilo.filter(function (m) { return vigMs_(m.created) <= el.creada; }).slice(-4), luego = hilo.filter(function (m) { return vigMs_(m.created) > el.creada; }).slice(-16);
  var usr = 'CASO (' + (el.fuente === 'promesa' ? 'promesa al huésped' : el.fuente === 'decision' ? 'decisión del equipo' : 'pendiente') + ', desde ' + horaParaAlma_(el.creada) + '): ' + String(el.texto).slice(0, 500) +
    '\nRESERVA: ' + (res.status || '¿?') + ' · check-in ' + (res.checkin || '¿?') + ' · salida ' + (res.checkout || '¿?') + ' · hoy ' + (res.hoy || vigDia_(Date.now())) +
    '\n\nANTES DEL CASO:\n' + antes.map(linea).join('\n') + '\n\nDESPUÉS DEL CASO:\n' + luego.map(linea).join('\n');
  return usr;
}
/* Misma entrada, misma respuesta (Mejora continua, 30-dic-2026). El veredicto vive 6 h en la caché (el máximo de CacheService) y,
   al vencer, la pasada volvía a preguntar por el mismo caso con exactamente el mismo texto: en la semana del 23 al 30-dic, la mitad
   de las preguntas repetía una que ya se había hecho ese mismo día (el mismo caso, unas 4 veces al día, cada ~7 h). Ahora se guarda
   la huella de lo que leyó el modelo cuando dijo «sigue vigente»; si la entrada es idéntica (mismo caso, misma reserva, mismo día
   y mismos mensajes), vale esa respuesta y no se pregunta otra vez. Con cualquier cambio (un mensaje nuevo, otro estado de la
   reserva o un día nuevo) la huella cambia y se pregunta como siempre. Lo que dijo «ya no aplica» se cierra: no necesita huella. */
var VIG_HUELLAS_ = 'VIG_IA_HUELLAS';
function vigHuella_(t) {
  t = String(t || ''); var a = 0x811c9dc5, b = 0x01000193 ^ t.length;
  for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b ^ c, 2246822519) >>> 0; }
  return a.toString(36) + '.' + b.toString(36) + '.' + t.length.toString(36);
}
function vigHuellasLeer_(P) { try { return JSON.parse(P.getProperty(VIG_HUELLAS_) || '{}') || {}; } catch (e) { return {}; } }
/* Solo las de casos que siguen vivos, y que quepa en una propiedad (9 KB). */
function vigHuellasGuardar_(P, h, vivos) {
  var o = {}; Object.keys(h).forEach(function (k) { if (vivos[k]) o[k] = h[k]; });
  var ks = Object.keys(o), s = JSON.stringify(o);
  while (s.length > 8500 && ks.length) { delete o[ks.shift()]; s = JSON.stringify(o); }
  P.setProperty(VIG_HUELLAS_, s);
}
function vigIa_(el, res, hilo, usr) {
  usr = usr || vigIaEntrada_(el, res, hilo);
  USO_REF_ = String(el.conv || '');
  var raw = String(claude_(CFG.MODELO_CLASIFICADOR, 160, VIG_IA_SYS_, usr, 0, undefined, undefined, 'clasificar') || '');
  var m = raw.match(/\{[\s\S]*\}/); if (!m) return null;
  var j = null; try { j = JSON.parse(m[0]); } catch (e) { return null; }
  if (!j || j.vigente !== false) return { v: true, m: '' };
  var mot = String(j.motivo || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  return mot ? { v: false, m: mot } : { v: true, m: '' };
}

/* ── Cerrar (interno, con su motivo) y reabrir ── */
function vigMotivo_(m) { return 'Alma lo cerró: ' + String(m || '').replace(/^Alma lo cerró:\s*/i, ''); }
function vigCerrar_(el, v, o) {
  o = o || {}; var mot = vigMotivo_(v.motivo);
  if (el.fuente === 'promesa') {
    var sh = o.sh || hojaProm_();
    promCerrar_(sh, el.x, v.estado === 'cumplida' ? 'cumplida' : PROM_NO_APLICA_, mot, v.evidencia || '', VIG_QUIEN_);
    try { promInboxSync_(el.conv, o.filas || [el.x]); } catch (e) {}
  } else if (el.fuente === 'decision') {
    decisionCerrar_(el.conv, VIG_QUIEN_ + ' · ' + String(v.motivo || '').slice(0, 60));
    el.x.estado = 'enviada';
  } else if (el.fuente === 'pendiente') {
    pendCerrarCon_(el.x, 'resuelto', mot);
  } else if (el.fuente === 'retomar') {
    var adm = o.adm || chatPrincipal_(); if (adm) retResolver_(adm, [el.id]);
  }
  vigAnotar_(el, mot);
  try { pcSucio_(); } catch (e) {}
}
/* Lo cerrado, para la tarjeta de la pasada y para reabrir (los temas por retomar salen de su lista: aquí queda la copia). */
function vigAnotar_(el, mot) {
  var P = PropertiesService.getScriptProperties(), l = [];
  try { l = JSON.parse(P.getProperty('VIG_CERRADOS') || '[]') || []; } catch (e) {}
  l.push({ ts: Date.now(), fuente: el.fuente, id: el.id, conv: el.conv, huesped: String(el.huesped || '').slice(0, 40), propiedad: String(el.propiedad || '').slice(0, 40), texto: String(el.texto || '').slice(0, 160), motivo: mot, avisado: 0,
    copia: el.fuente === 'retomar' ? { id: el.x.id, ts: el.x.ts, texto: el.x.texto, tema: el.x.tema, imp: el.x.imp, veces: 0, ult: 0, origen: el.x.origen, ref: el.x.ref } : undefined });
  vigGuardarLista_(P, 'VIG_CERRADOS', l.slice(-VIG_CERRADOS_MAX_));
}
/* Una propiedad del script guarda hasta 9 KB: se sueltan las más viejas hasta que quepa. */
function vigGuardarLista_(P, k, l) {
  var s = JSON.stringify(l); while (s.length > 8500 && l.length) { l.shift(); s = JSON.stringify(l); }
  P.setProperty(k, s);
}
function vigReabiertos_() {
  var r = {}; try { r = JSON.parse(PropertiesService.getScriptProperties().getProperty('VIG_REABIERTOS') || '{}') || {}; } catch (e) {}
  var corte = Date.now() - VIG_REABIERTO_DIAS_ * 86400000; Object.keys(r).forEach(function (k) { if (r[k] < corte) delete r[k]; });
  return r;
}
/* Reabre lo que Alma cerró (o cualquier promesa, decisión o tarjeta): vuelve a su estado vivo y no se cierra sola en 7 días. */
function vigReabrir_(fuente, id) {
  fuente = String(fuente || ''); id = String(id || ''); if (!fuente || !id) return { ok: false, error: 'fuente e id' };
  var hecho = false;
  if (fuente === 'promesa') {
    var d = promFilas_(), f = d.filas.filter(function (x) { return x.id === id; })[0];
    if (f) { promCerrar_(d.sh, f, promTs_(f.vence) && promTs_(f.vence) < Date.now() ? 'vencida' : 'abierta', 'reabierta', '', ''); d.sh.getRange(f.fila, PROM_CAB_.indexOf('cerrada_por') + 1, 1, 2).setValues([['', '']]); promInboxSync_(f.conv_id, d.filas); hecho = true; }
  } else if (fuente === 'decision') {
    var dd = decFilas_(), g = dd.filas.filter(function (x) { return x.id === id; })[0];
    if (g) { decGuardar_(dd.sh, g, { estado: 'abierta', quien: '', opcion: '', cuando: '', enviado_por: '', enviado_ts: '' }); hecho = true; }
  } else if (fuente === 'pendiente') {
    var p = pendFilas_().filter(function (x) { return String(x.id) === id; })[0];
    if (p) { var shp = hojaPend_(); shp.getRange(p.fila, PEND_CAB_.indexOf('estado') + 1).setValue('abierto'); shp.getRange(p.fila, PEND_CAB_.indexOf('motivo') + 1).setValue('reabierta'); hecho = true; }
  } else if (fuente === 'retomar') {
    var c = (vigCerradosLeer_().filter(function (x) { return x.fuente === 'retomar' && x.id === id && x.copia; }).pop() || {}).copia, adm = chatPrincipal_();
    if (c && adm) { retCambiar_(adm, function (l) { if (!l.some(function (y) { return y.id === c.id; })) l.push(c); }); hecho = true; }
  }
  if (!hecho) return { ok: false, error: 'no lo encontré' };
  var P = PropertiesService.getScriptProperties(), r = vigReabiertos_(); r[fuente.slice(0, 2) + '_' + id] = Date.now(); P.setProperty('VIG_REABIERTOS', JSON.stringify(r));
  try { pcSucio_(); } catch (e) {}
  return { ok: true };
}
function vigCerradosLeer_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('VIG_CERRADOS') || '[]') || []; } catch (e) { return []; } }

/* ── En cada camino que le dice algo a Juan: solo caché, nunca internet ni modelo. Devuelve la lista SIN lo que acaba de
   cerrar (lo que no es de esa fuente o ya estaba cerrado pasa igual). o: { sh, filas, adm, rets, pends, seco } ── */
function vigFiltrar_(fuente, lista, o) {
  o = o || {}; lista = lista || [];
  if (fuente === 'aviso') return vigAvisos_(lista, o);
  var resueltos = vigResueltosLeer_(), ahora0 = Date.now();
  var els = lista.map(function (x) { return vigEl_(fuente, x); }), vivos = els.filter(function (e) { return e && e.viva && (vigConvRevisable_(e.conv) || !!vigResueltoDe_(vigElTexto_(e), e.creada, ahora0, resueltos)); });
  if (!vivos.length) return lista;
  var cache = CacheService.getScriptCache(), claves = [];
  vivos.forEach(function (e) { claves.push(vigClave_(e)); claves.push('pre2_' + e.conv); });
  var c = {}; try { c = cache.getAll(claves) || {}; } catch (e) {}
  var reab = vigReabiertos_(), ahora = Date.now(), hoy = vigDia_(ahora), fuera = {};
  vivos.forEach(function (e) {
    var pre = null, ver = null; try { pre = c['pre2_' + e.conv] ? JSON.parse(c['pre2_' + e.conv]) : null; } catch (x) {} try { ver = c[vigClave_(e)] ? JSON.parse(c[vigClave_(e)]) : null; } catch (x) {}
    var res = pre ? { hoy: hoy, checkin: String(pre.checkin || '').slice(0, 10), checkout: String(pre.checkout || '').slice(0, 10), status: String(pre.status || ''), tipo: pre.tipo || (/^inq:/.test(e.conv) ? 'consulta' : '') } : {};
    var v = vigente_(e, { res: res, ahora: ahora, veredicto: ver, reabierto: !!reab[e.fuente.slice(0, 2) + '_' + e.id], resueltos: resueltos });
    if (v.vigente) return;
    fuera[e.id] = 1;
    if (!o.seco) { try { vigCerrar_(e, v, o); } catch (x) { console.error('vigFiltrar_ ' + fuente + ' ' + e.id + ': ' + x); } }
  });
  return lista.filter(function (x, i) { return !(els[i] && fuera[els[i].id]); });
}
/* Avisos de la app (VOZ_AVISOS): no se cierran (ya salieron de la cola y quedan en Notificaciones); solo no se dicen si
   su tarjeta de Pendientes ya se cerró, su tema por retomar ya no está o el caso del huésped ya se resolvió. */
function vigAvisos_(lista, o) {
  if (!lista.length) return lista;
  var pends = o.pends || [], rets = o.rets || [], decs = null, resueltos = vigResueltosLeer_(), ahora = o.ahora || Date.now();   // o.ahora: para las pruebas (si no, el caso vence a los VIG_RESUELTO_DIAS_ días)
  return lista.filter(function (a) {
    if (!a) return false;
    if (a.tipo === 'tarjetas_pago' && typeof tarjAvisoPagado_ === 'function') { try { if (tarjAvisoPagado_(a.id)) return false; } catch (e) { console.error('tarjAvisoPagado_: ' + e); } }   // ya marcó «Pagado» en la tarjeta del chat
    if (resueltos.length && vigResueltoDe_(String(a.texto || '') + ' ' + String(a.titulo || '') + ' ' + [].concat(a.datos || []).join(' '), a.ts, ahora, resueltos, /^(segundo_plano|llamada|chat)$/.test(String(a.origen || '')) || !a.conv ? VIG_RESUELTO_GRACIA_MS_ : 0)) return false;   // Juan ya lo dio por resuelto (Decisión 026)
    var pd = callePendDeAviso_(pends, a.id);
    if (pd && pd.tipo === 'atencion' && String(pd.estado) !== 'abierto') return false;
    if (/^rt/.test(String(a.id)) && !rets.some(function (r) { return String(r.id) === String(a.id); })) return false;
    if (a.conv && vigConvRevisable_(a.conv)) {
      if (decs === null) { try { decs = decFilas_().filas; } catch (e) { decs = []; } }
      var mias = decs.filter(function (f) { return f.resId === a.conv; });
      if (mias.length && !mias.some(function (f) { return f.estado === 'abierta' || f.estado === 'elegida'; })) return false;
    }
    return true;
  });
}

/* ── La pasada de cada hora (rutinaHora_) y el robot vigencia_revisar. o: { seco, ia (por defecto sí), max, ahora, hasta,
   todos (devolver también lo vigente) } → { revisados, cerrados, ia, conversaciones, lista } ── */
function vigenciaPasada_(o) {
  o = o || {}; var ahora = o.ahora || Date.now(), hasta = o.hasta || ahora + 45000, out = { revisados: 0, cerrados: 0, ia: 0, repetidas: 0, conversaciones: 0, lista: [] };
  try { cupoFuncion_('Vigencia'); } catch (e) {}
  var leer = typeof cupoPermite_ !== 'function' || cupoPermite_('fondo');
  var dP = promFilas_(), dD = decFilas_(), pends = pendFilas_(), jefe = chatPrincipal_(), rets = jefe ? retLeer_(jefe) : [];
  var els = [];
  dP.filas.forEach(function (x) { els.push(vigEl_('promesa', x)); });
  dD.filas.forEach(function (x) { els.push(vigEl_('decision', x)); });
  pends.forEach(function (x) { els.push(vigEl_('pendiente', x)); });
  rets.forEach(function (x) { els.push(vigEl_('retomar', x)); });
  els = els.filter(function (e) { return e && e.viva && vigConvRevisable_(e.conv) && (!o.conv || e.conv === String(o.conv)); });   // o.conv: solo esa conversación (diagnóstico del robot)
  out.revisados = els.length;
  var porConv = {}; els.forEach(function (e) { (porConv[e.conv] = porConv[e.conv] || []).push(e); });
  /* Las menos revisadas primero: así, con el tope, todas pasan en unas horas. */
  var P = PropertiesService.getScriptProperties(), rev = {}; try { rev = JSON.parse(P.getProperty('VIG_REV') || '{}') || {}; } catch (e) {}
  var convs = Object.keys(porConv).sort(function (a, b) { return (rev[a] || 0) - (rev[b] || 0); });
  var reab = vigReabiertos_(), cache = CacheService.getScriptCache(), iaN = 0, conHilo = 0, conRes = 0, huellas = vigHuellasLeer_(P), vivosK = {};
  els.forEach(function (e) { vivosK[vigClave_(e)] = 1; });
  /* Cupo: si la bandeja dice que la conversación no se movió desde la última revisión, vale la copia guardada del hilo
     (hiloGuardado_, sin internet), como en el repaso de promesas (promHilo_). */
  var act = convs.length && typeof ssAlma_ === 'function' ? promActividad_() : {};
  convs.forEach(function (conv) {
    var quieto = !!rev[conv] && (act[conv] || 0) > 0 && act[conv] < rev[conv] - PROM_MARGEN_MS_;
    var fresco = leer && !quieto && conHilo < (o.max || VIG_CONV_MAX_) && Date.now() < hasta;
    var res = {}, hilo = null;
    /* La reserva decide las reglas más útiles (cancelada, terminó, ya llegó): también se lee, con tope, sin el hilo. */
    try { res = vigResCache_(conv, ahora); if (!res.checkin && leer && (fresco || quieto || conRes++ < VIG_RES_MAX_) && Date.now() < hasta) res = promReserva_(conv, ahora); } catch (e) { res = {}; }   // preContexto_ guarda 6 h
    if (fresco) { conHilo++; rev[conv] = Date.now(); try { var h = hiloConv_(conv); hilo = h && h.code === 200 ? (h.hilo || []) : null; } catch (e) { hilo = null; } }
    else if (quieto && typeof hiloGuardado_ === 'function') { try { var g = hiloGuardado_(conv); hilo = g && g.code === 200 ? (g.hilo || []) : null; } catch (e) { hilo = null; } }
    porConv[conv].forEach(function (e) {
      var ver = null; try { var cv = cache.get(vigClave_(e)); ver = cv ? JSON.parse(cv) : null; } catch (x) {}
      var v = vigente_(e, { res: res, hilo: hilo, ahora: ahora, veredicto: ver, reabierto: !!reab[e.fuente.slice(0, 2) + '_' + e.id] });
      /* Con duda: el modelo, si hay algo nuevo desde su último veredicto y queda tope. */
      if (v.vigente && v.duda && hilo && o.ia !== false && iaN < VIG_IA_MAX_ && Date.now() < hasta && !(ver && ver.v && ver.u >= v.ultimo)) {
        var r = null, ent = vigIaEntrada_(e, res, hilo), hu = vigHuella_(ent), kh = vigClave_(e);
        if (huellas[kh] === hu) { r = { v: true, m: '' }; out.repetidas++; }   // la misma entrada ya dijo «sigue vigente»: no se pregunta otra vez
        else if (vigIaPuede_()) { iaN++; try { r = vigIa_(e, res, hilo, ent); } catch (x) { console.error('vigIa_: ' + x); } if (r && r.v && !o.seco) huellas[kh] = hu; }
        if (r) {
          if (!o.seco) { try { cache.put(vigClave_(e), JSON.stringify({ v: r.v, m: r.m, u: v.ultimo }), VIG_CACHE_S_); } catch (x) {} }   // en seco no deja veredicto: nada se cierra después por él
          if (!r.v) v = { vigente: false, motivo: r.m, por: 'modelo' };
        }
      }
      if (o.todos || !v.vigente) out.lista.push({ fuente: e.fuente, id: e.id, conv: e.conv, reserva: res.checkin ? res.checkin + '→' + res.checkout + ' ' + res.status : '', hilo: hilo ? hilo.length : -1, huesped: e.huesped || '', propiedad: e.propiedad || '', texto: String(e.texto).slice(0, 160), estado: e.x.estado, vigente: v.vigente, motivo: v.motivo, por: v.por, duda: !!v.duda });
      if (v.vigente) return;
      out.cerrados++;
      if (!o.seco) { try { vigCerrar_(e, v, { sh: dP.sh, filas: dP.filas, adm: jefe }); } catch (x) { console.error('vigCerrar_ ' + e.id + ': ' + x); } }
    });
  });
  out.ia = iaN; out.conversaciones = conHilo;
  if (!o.seco) {
    var vivas = {}; convs.filter(function (c) { return rev[c]; }).sort(function (a, b) { return rev[b] - rev[a]; }).slice(0, 110).forEach(function (c) { vivas[c] = rev[c]; });
    P.setProperty('VIG_REV', JSON.stringify(vivas));   // solo las que siguen vivas, y que quepa en una propiedad
    try { vigHuellasGuardar_(P, huellas, vivosK); } catch (e) { console.error('vigHuellasGuardar_: ' + e); }
    try { vigResumen_(jefe); } catch (e) { console.error('vigResumen_: ' + e); }
  }
  console.log('vigenciaPasada_: ' + JSON.stringify({ revisados: out.revisados, cerrados: out.cerrados, ia: out.ia, repetidas: out.repetidas, conversaciones: out.conversaciones, seco: !!o.seco }));
  return out;
}
/* La reserva desde la caché de preContexto_ (sin internet), para las conversaciones que no tocan en esta pasada. */
function vigResCache_(conv, ahora) {
  var pre = null; try { var c = CacheService.getScriptCache().get('pre2_' + conv); pre = c ? JSON.parse(c) : null; } catch (e) {}
  if (!pre) return {};
  return { hoy: vigDia_(ahora), checkin: String(pre.checkin || '').slice(0, 10), checkout: String(pre.checkout || '').slice(0, 10), status: String(pre.status || ''), tipo: pre.tipo || (/^inq:/.test(conv) ? 'consulta' : '') };
}
/* Una tarjeta «Para leer» (Notificaciones, sin sonido) con lo que se cerró desde la última, cada uno con su motivo. */
function vigResumen_(jefe) {
  if (!jefe) return false;
  var P = PropertiesService.getScriptProperties(), l = vigCerradosLeer_(), nuevos = l.filter(function (x) { return !x.avisado; });
  if (!nuevos.length) return false;
  l.forEach(function (x) { x.avisado = x.avisado || Date.now(); }); vigGuardarLista_(P, 'VIG_CERRADOS', l);
  var nom = { promesa: 'Promesa', decision: 'Decisión', pendiente: 'Tarjeta', retomar: 'Tema por retomar' };
  var titulo = nuevos.length === 1 ? 'Cerré 1 caso que ya no estaba vigente' : 'Cerré ' + nuevos.length + ' casos que ya no estaban vigentes';
  var lineas = nuevos.slice(0, 10).map(function (x) {
    return '· ' + nom[x.fuente] + (x.huesped ? ' de ' + x.huesped : '') + (x.propiedad ? ' (' + x.propiedad + ')' : '') + ': ' + String(x.texto).slice(0, 90) + ' — ' + x.motivo + (x.conv ? '\n  ' + decEnlace_(x.conv) : '');
  });
  if (nuevos.length > 10) lineas.push('· …y ' + (nuevos.length - 10) + ' más');
  var texto = titulo + '. Nada se le escribió a nadie; si alguno sigue pendiente, se puede reabrir.\n' + lineas.join('\n');
  return pendAvisar_(jefe, texto, { origen: 'vigencia', push: false, clasif: { tipo: 'aviso', area: 'proposito', proyecto: 'Spacio AM', titulo: titulo,
    resumen: titulo + '.', aviso: titulo + '.', importancia: 1, tarjeta: null, acciones: [] } });
}
