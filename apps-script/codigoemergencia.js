/* ═══ CÓDIGO DE EMERGENCIA: UNA SOLA PUERTA ═══════════════════════════════════════════════════════════════════════════
   Este mensaje abre una casa. emergenciaEnviar_ es la ÚNICA función que se lo manda sola a un huésped (el de emergencia o,
   si ya tiene uno vigente que no dijo que falla, el suyo otra vez). Las dos rutas pasan por ella: verificarRojo_ («no puedo
   entrar») y verificarCodigo_ («no tengo mi código»). Todas las reglas viven aquí y se miran al momento de enviar; si una
   no se cumple, no sale nada y se avisa a una persona. Lo cuida .github/codigos-acceso.js (casos «174»).
   Decisión 174 (docs/decisiones/174-codigo-de-emergencia.md). */
var EMERG_ENTRA_ = '15:00', EMERG_SALE_ = '11:00';
var EMERG_ESTADOS_ = ['accepted', 'confirmed', 'checked_in'];   // comparados completos: «not_accepted» no es «accepted» y «checkpoint» está en revisión
var EMERG_YA_ENTRO_ = 'parece que el huésped ya entró', EMERG_RESUELTO_ = 'el huésped dice que ya se resolvió, pero no que entró';
function emergenciaMarca_(d) { return 'emerg_' + s_(d.resId); }   // una por reserva: cambiar las fechas no da otro código
function emergenciaMin_() { return Number(cfg_('EMERGENCIA_MIN')) || 0; }
/* Lo que falta (ms) para los 15 minutos, contados desde la contención. 5 s de holgura: la revisión se agenda antes de anotarla. */
function emergenciaFalta_(d) { return new Date(d.contencionAt).getTime() + emergenciaMin_() * 60000 - 5000 - ahora_().getTime(); }

/* ── Lo que dice el huésped, frase por frase ── */
var EMERG_EDIF_ = '(?:edificio|condominio|torre|port[oó]n|porter[ií]a|lobby|garita|recepci[oó]n|parqueo|s[oó]tano|elevador|ascensor|pasillo|building|gate|reception|garage|parking|elevator|hallway|corridor|pr[eé]dio|portaria)';
var EMERG_EN_EDIF_RX_ = new RegExp('\\b(?:al?|la|el|en|por|del?|into|in|inside|to|at|the|no|na|do)\\s+(?:\\w+\\s+)?' + EMERG_EDIF_, 'i');
var EMERG_PUERTA_EDIF_RX_ = new RegExp('(?:puerta|port[oó]n|entrada|c[oó]digo|clave|door|entrance|code)\\s+(?:principal\\s+)?(?:del?|de la|for the|of the|to the|en la|en el)\\s+(?:\\w+\\s+)?' + EMERG_EDIF_ + '|\\b(?:building|lobby|gate|garage|parking)(?:\'s)?\\s+(?:door|code|entrance|gate)', 'i');
var EMERG_APTO_RX_ = /(apartamento|\bapto?\b|apartment|\bunit\b|cerradura|\block\b|keypad|teclado)/i;
var EMERG_PUERTA_RX_ = /(puerta|\bdoor\b|cerradura|\block\b|c[oó]digo|\bcode\b|clave|\bpin\b|candado|teclado|keypad|entrar|abr(e|ir|i[oó])\b|open|get in)/i;
var EMERG_OTRA_COSA_RX_ = /(wi-?fi|internet|\btv\b|televis|\baire\b|a\/c|\bac\b|agua|water|ducha|shower|calentador|heater|estufa|stove|horno|oven|nevera|refri|fridge|lavadora|secadora|washer|dryer|microondas|microwave|piscina|pool|jacuzzi|cafetera|\bgym\b|gimnasio|caja fuerte|\bsafe\b)/i;
var EMERG_AFUERA_RX_ = /(\b(no|not|n[aã]o|nadie|nobody|sin|never|unable|cannot|can not|\w+n't)\s+(?:[\wáéíóúãõ]+\s+){0,3}(entrar|ingresar|abrir|abre|abren|abri[oó]|puedo|podemos|pude|pudimos|logr\w*|consig\w*|consegu\w*|open|opened|get in|got in|get inside|let (?:us|me) in)\b|\bafuera\b|\boutside\b|locked out|\bstuck\b|trouble (getting|opening|with the (door|lock|code)))/i;
var EMERG_ENTRO_RX_ = /(\bya (entr[eéoó]|entramos|entraron|ingres[eé]|ingresamos|(estoy|estamos) (a)?dentro|abr[ei][oó]?|funcion[aoó])(?![a-záéíóú])|^(por fin |al fin )?(entramos|entr[eé]|adentro|dentro)( al? (apartamento|apto?))?( gracias)?$|\b(nos|me) (abri[oó]|abrieron|dej[oó] (entrar|pasar)|dejaron (entrar|pasar))(?![a-záéíóú])|\b(estoy|estamos) (ya )?(en|dentro del?) (el |la |nuestro )?(apartamento|apto?|unidad)\b|\bmade it in(side)?\b|\blet (us|me) in\b|\b(pude|pudimos|logr[eé]|logramos) (ya |por fin |al fin )?(entrar|ingresar|abrir)\b|\bgot (in|inside|it open)\b(?! (touch|front|contact|line|trouble|a|an|my|our)\b)|\bmanaged to (get in|open)\b|\b(we're|we are|i'm|i am) (now |already )?(in|inside)( now| already)?( the (apartment|apt|unit|room))?( thanks| thank you)?\s*$|\bit (finally )?(worked|opened)\b|\bj[aá] (entrei|entramos|abriu|estou dentro|estamos dentro)\b|\b(consegui|conseguimos) (entrar|abrir)\b)/i;
/* Ya lo resolvió, sin decir «entré»: «all good now», «we figured it out», «resuelto». EMERG_NOFALTA_ manda sobre todo lo demás de su frase. */
var EMERG_NOFALTA_RX_ = /(\b(ya no|no longer|n[aã]o)( (lo|la|me|nos|se))? (hace falta|es necesari[oa]|necesit\w+|precis\w+|need(ed)?)\b|\b(don't|do not) need .*(any ?more|the code)|\bno need (any ?more|to (open|send))\b)/i;
var EMERG_RESUELTO_RX_ = /(\bnevermind\b|\b(all|everything)(('s| is)( all)?)? (good|set|fine|ok|okay|sorted)\b|\bfigured it out\b|\b(resuelto|solucionado|solved|sorted|resolvido)\b|\b(lo|se) (resolvi(mos|[oó])|solucion(amos|[oó]))(?![a-záéíóú])|\btodo (bien|en orden)\b)/i;
var EMERG_NEGADO_RX_ = /(\b(no|not|n[aã]o|sin|nada|nothing|todav[ií]a|a[uú]n|yet|nobody|nadie|please|can|could|would|will|por favor|puede[ns]?|podr[ií]an?|equivocad[oa]|wrong|incorrect[oa]?)\b|n't\b)/i;   // «is it all good?», «could someone let us in» no son que ya entró
/* Entró a otra cosa: la app, el enlace o el formulario del registro. */
var EMERG_OTRO_LUGAR_RX_ = /\b(app|aplicaci[oó]n|p[aá]gina|web|sitio|site|website|link|enlace|chat|cuenta|account|formulario|registro|form|registration|check-?in|reserva(ci[oó]n)?|reservation|booking)\b/i;
/* No tiene el código, o la puerta se volvió a cerrar: sigue afuera. */
var EMERG_SIN_CODIGO_RX_ = /(\b(no|sin|not|falta|cu[aá]l (es|era)|need|necesit\w+|send|m[aá]nd\w+|env[ií]\w+|p[aá]s[ae]\w*)\b|n't\b|what('s| is)\b).*\b(c[oó]digo|code|clave|pin)\b/i;
/* Pasó la entrada de abajo, no la del apartamento. Y «ya llegué a la puerta» es estar afuera. */
var EMERG_ABAJO_RX_ = /\b(abajo|downstairs|planta baja|(puerta|entrada) principal|(main|front|first|street) (door|entrance)|primera puerta|de la calle)\b/i;
var EMERG_EN_PUERTA_RX_ = /(\b(llegu[eé]|llegamos|estoy|estamos|aqu[ií]|here|arrived|am|are)|'m|'re)(?![a-záéíóú]).*\b(en|a|at|outside|frente a|in front of)( la| the| my| our)? (puerta|door)\b/i;
var EMERG_CERRO_RX_ = /(\b(closed|locked|shut) (again|itself|on us)\b|\bse (nos |me )?(volvi[oó] a cerrar|cerr[oó])|\bcerr[oó] (otra vez|de nuevo))/i;
var EMERG_PREG_ = '\u0001';   // queda al final de la frase que es una pregunta: preguntar no es decir que ya entró
function emergenciaFrases_(t) {
  return String(t || '').replace(/[’‘`´]/g, "'").replace(/\bnever ?mind\b/gi, '. nevermind. ').replace(/\?/g, EMERG_PREG_ + '?').replace(/\bno (problem|worries|hay problema|te preocupes|se preocupen)\b/gi, ' ')
    .split(/[.,;:!?¡¿\n()]+|\b(?:pero|but|mas|aunque|although|though)\b/i).map(function (x) { return x.trim(); }).filter(Boolean);
}
/* ¿La frase dice que el código o la puerta fallan? «El wifi no funciona» no. */
function emergenciaFallaFrase_(x) { return COD_FALLA_RX_.test(x) && (EMERG_PUERTA_RX_.test(x) || !EMERG_OTRA_COSA_RX_.test(x)); }
/* 'sigue' (afuera), 'entro', 'resuelto' (sin decir que entró) o '' (no lo dice). Manda la última frase que hable de eso. */
function emergenciaDice_(texto) {
  var dice = '';
  emergenciaFrases_(texto).forEach(function (x) {
    var lugar = !EMERG_OTRO_LUGAR_RX_.test(x) && (!(EMERG_EN_EDIF_RX_.test(x) || EMERG_ABAJO_RX_.test(x)) || EMERG_APTO_RX_.test(x)) && x.slice(-1) !== EMERG_PREG_;
    if (EMERG_NOFALTA_RX_.test(x)) { if (lugar && dice !== 'entro') dice = 'resuelto'; }
    else if (emergenciaFallaFrase_(x) || EMERG_AFUERA_RX_.test(x) || EMERG_CERRO_RX_.test(x) || EMERG_EN_PUERTA_RX_.test(x)) dice = 'sigue';
    else if (EMERG_SIN_CODIGO_RX_.test(x) && !EMERG_OTRA_COSA_RX_.test(x) && !EMERG_EN_EDIF_RX_.test(x)) dice = 'sigue';
    else if (lugar && !EMERG_NEGADO_RX_.test(x)) dice = EMERG_ENTRO_RX_.test(x) ? 'entro' : EMERG_RESUELTO_RX_.test(x) && dice !== 'entro' ? 'resuelto' : dice;
  });
  return dice;
}
/* El código que tiene ya le falló: lo dijo al pedir ayuda o en cualquier mensaje desde que se le mandó. */
function emergenciaFalla_(d, hilo, desdeCodigo) {
  if (emergenciaFrases_(d.texto).some(emergenciaFallaFrase_)) return true;
  var desde = new Date(desdeCodigo).getTime() || 0, ini = new Date(d.contencionAt).getTime();
  return (hilo || []).some(function (m) {
    var t = new Date(m.created).getTime();
    return m.tipo === 'guest' && t > desde && emergenciaFrases_(m.texto).some(function (x) { return emergenciaFallaFrase_(x) && (t > ini || EMERG_PUERTA_RX_.test(x)); });
  });
}

/* ── Las reglas ── Cada una devuelve '' o el motivo por el que el código no sale. */
/* Alma encendida en general y en esta conversación, y en AUTO: las mismas condiciones con las que procesarTurno_ responde. */
function emergenciaAlmaNo_(d) {
  var c = leerControl_(), solo = String(c.soloReserva || '').toUpperCase();
  if (c.toggle !== 'ON') return 'Alma está apagada';
  if (c.modo !== 'AUTO') return 'Alma no está en automático';
  if (solo && solo !== String(d.resId).toUpperCase() && solo !== String(d.codigo).toUpperCase()) return 'Alma solo responde sola en la reserva de prueba';
  if (c.horario && !solo && !enVentana_(ahora_())) return 'Alma está fuera de su horario';
  if (autoConv_(d.resId).estado === 'off') return 'Alma está apagada en esta conversación';
  return '';
}
function emergenciaNo_(d, hilo) {
  var min = emergenciaMin_(); if (!(min > 0)) return 'el envío está apagado en Ajustes';
  if (!(emergenciaFalta_(d) <= 0)) return 'todavía no pasan ' + min + ' minutos';
  if (!d.resId || /^[a-z]+:/i.test(String(d.resId))) return 'esta conversación no tiene una reserva';
  var almaNo = emergenciaAlmaNo_(d); if (almaNo) return almaNo;
  if (equipoRespondioCodigo_(hilo, d)) return 'una persona ya le contestó';
  var ini = new Date(d.contencionAt).getTime();
  if (hitoResuelta_(d.resId) > ini) return 'la conversación se marcó como resuelta';
  var ahora = Utilities.formatDate(ahora_(), CFG.TZ, 'yyyy-MM-dd HH:mm'), sale = s_(d.checkout).slice(0, 10);
  if (!sale || ahora >= sale + ' ' + EMERG_SALE_) return 'su estadía ya terminó';
  var marca = s_(vGet_(emergenciaMarca_(d)));
  if (marca) return /^enviando/.test(marca) ? 'uno anterior se quedó a medio enviar y pudo haber salido' : 'ya se le envió uno en esta estadía';
  var suyos = (hilo || []).filter(function (m) { return m.tipo === 'guest' && new Date(m.created).getTime() > ini; }).map(function (m) { return s_(m.texto); });
  /* La puerta: en ROJO ya lo decidió el clasificador; al pedir el código se mira lo que escribió. */
  if (d.acceso !== true && d.acceso !== 'apartamento' && !d.codigoPendiente) return 'el problema no es la puerta del apartamento';
  var puerta = (d.codigoPendiente ? [s_(d.texto)] : []).concat(suyos).filter(function (t) { return EMERG_PUERTA_EDIF_RX_.test(t) || EMERG_APTO_RX_.test(t); }).pop() || '';
  if (EMERG_PUERTA_EDIF_RX_.test(puerta) && !EMERG_APTO_RX_.test(puerta)) return 'el problema es la puerta del edificio';
  var dice = emergenciaDice_(suyos.join('\n')); return dice === 'entro' ? EMERG_YA_ENTRO_ : dice === 'resuelto' ? EMERG_RESUELTO_ : '';
}
/* La hora de entrada se mira de última: si es lo ÚNICO que falta y llega hoy, `espera` dice cuándo volver (a las 15:00). */
function emergenciaTemprano_(d) {
  var ya = ahora_(), hoy = Utilities.formatDate(ya, CFG.TZ, 'yyyy-MM-dd'), hm = Utilities.formatDate(ya, CFG.TZ, 'HH:mm'), entra = s_(d.checkin).slice(0, 10);
  if (entra && hoy + ' ' + hm >= entra + ' ' + EMERG_ENTRA_) return null;
  var m = function (x) { return Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5)); };
  return { ok: false, motivo: 'todavía no es su hora de entrada', espera: entra === hoy ? new Date(ya.getTime() + (m(EMERG_ENTRA_) - m(hm)) * 60000).toISOString() : '' };
}
/* La fila tal como está AHORA en la hoja (la de la pasada es una copia vieja): si alguien contestó desde el Hub mientras
   esto corría, ya no está esperando y no se manda ni se escribe nada. Si la hoja no se deja leer, falla y se reintenta. */
function emergenciaSigue_(sh, f) {
  SpreadsheetApp.flush();
  var v = sh.getRange(f.fila, 1, 1, COLA_HEADERS.length).getValues()[0] || [];
  return /^esperando_(rojo|codigo)$/.test(v[C.estado]) && String(v[C.reservation_id]) === String(f.v[C.reservation_id]);
}
/* Una persona contestó desde el Hub (por la plataforma o por WhatsApp): cierra la espera ya, para que la vea la pasada en curso. */
function emergenciaAtendida_(resId, quien, cerrada) {
  if (emergenciaAutorSolo_(quien)) return;
  if (typeof chicoResuelto_ === 'function') { try { chicoResuelto_(String(resId)); } catch (e) { console.error('chicoResuelto_: ' + e); } }   // y el Aviso sin IA deja de insistir (agentechico.js). Decisión 172 (docs/decisiones/172-una-queja-avisa-sin-ia.md)
  try {
    var sh = hoja_(CFG.TAB_COLA), n = sh.getLastRow(), desde = Math.max(2, n - 499);
    if (n >= 2) sh.getRange(desde, 1, n - desde + 1, COLA_HEADERS.length).getValues().forEach(function (v, i) {
      if (String(v[C.reservation_id]) !== String(resId) || !/^esperando_(rojo|codigo)$/.test(v[C.estado])) return;
      cerrada = true; set_(sh, { fila: desde + i, v: v }, { estado: 'respondido', nota: 'respondido por el equipo desde el hub' });
    });
    SpreadsheetApp.flush();
    if (cerrada || codigoAvisoAbierto_(resId)) codigoAvisoMarcar_(resId, 'equipo');
  } catch (e) { console.error('emergenciaAtendida_: ' + e); }
}
/* Pide otra vez un código que abre la casa (el de Epi, no su PIN): '' o por qué no se le repite. */
function emergenciaRepetirNo_(d) {
  var sale = s_(d.checkout).slice(0, 10);
  if (!sale || Utilities.formatDate(ahora_(), CFG.TZ, 'yyyy-MM-dd HH:mm') >= sale + ' ' + EMERG_SALE_) return 'su estadía ya terminó';
  if (d.canal !== 'whatsapp' || !d.wa) return '';
  var res = emergenciaReserva_(d); return res.motivo || emergenciaCanalNo_(d, res.tels);
}
/* La reserva, otra vez y directo de Hospitable (guest,properties en ese orden: así nunca toma la lectura adelantada de
   jobhospitable.js): confirmada, misma propiedad y mismas fechas. Trae los teléfonos del titular. */
function emergenciaReserva_(d) {
  var r = hosp_('get', '/reservations/' + d.resId + '?include=guest,properties'), res = r.code === 200 && r.json && r.json.data;
  if (!res) return { motivo: 'no pude comprobar su reserva en Hospitable' };
  var estados = [res.status, ((res.reservation_status || {}).current || {}).category].map(function (x) { return s_(x).toLowerCase(); }).filter(Boolean);
  if (!estados.length || !estados.every(function (x) { return EMERG_ESTADOS_.indexOf(x) >= 0; })) return { motivo: 'su reserva ya no está confirmada' };
  var b = bandejaDatosReserva_(res), g = res.guest || {};
  if (!b.propiedad || b.propiedad.trim() !== s_(d.propiedad).trim()) return { motivo: 'su reserva cambió de propiedad' };
  if (b.checkin !== s_(d.checkin).slice(0, 10) || b.checkout !== s_(d.checkout).slice(0, 10)) return { motivo: 'su reserva cambió de fechas' };
  return { motivo: '', tels: [].concat(g.phone_numbers || [], g.phone || [], g.phone_number || []).map(function (x) { return String(x && typeof x === 'object' ? x.number || x.phone || '' : x).replace(/\D/g, ''); }) };
}
/* Por la plataforma de la reserva, o por WhatsApp solo si el número es el del titular. */
function emergenciaCanalNo_(d, tels) {
  if (d.canal !== 'whatsapp' || !d.wa) return '';
  var wa = String(d.wa).replace(/\D/g, '');
  var es = (tels || []).some(function (t) { return t.length >= 8 && wa.length >= 8 && (wa.slice(-t.length) === t || t.slice(-wa.length) === wa); });
  return es ? '' : 'escribe por WhatsApp desde un número que no es el del titular de la reserva';
}

/* ── LA PUERTA ── Devuelve { ok, tipo: 'reenvio'|'emergencia', msg, cual }, { ok: false, motivo, fallo, duda, espera } o
   { paro: true } si la fila dejó de esperar. */
function emergenciaEnviar_(d, hilo, sh, f) {
  var no = emergenciaNo_(d, hilo); if (no) return { ok: false, motivo: no };
  var res = emergenciaReserva_(d); if (res.motivo) return { ok: false, motivo: res.motivo };
  no = emergenciaCanalNo_(d, res.tels); if (no) return { ok: false, motivo: no };
  no = emergenciaTemprano_(d); if (no) return no;
  /* Lo último antes de mandar: ¿la fila sigue esperando? Sin reintentos (cola): uno podría mandarlo dos veces. Sin una
     respuesta clara (0, excepción o 5xx) pudo haber salido: `duda`. */
  var mandar = function (msg) { if (!emergenciaSigue_(sh, f)) return { paro: true }; var e; try { e = enviarCanal_(Object.assign({}, d, { cola: true }), msg) || {}; } catch (x) { console.error('emergenciaEnviar_: ' + x); e = { code: 0 }; } e.bien = e.code >= 200 && e.code < 300; e.duda = !e.bien && !e.bloqueado && !(e.code >= 400 && e.code < 500); return e; };
  var noSalio = function (e, que) { return e.code === 429 && !d.reintentoAt ? { ok: false, reintenta: true, motivo: 'Hospitable pidió esperar' } : { ok: false, fallo: true, duda: e.duda, msg: e.duda ? msg : '', motivo: e.duda ? que + ' pudo haber salido: no hubo respuesta clara al enviarlo' : que + ' no salió (' + e.code + ')' }; };
  var ult = codigoUltimoEnviado_(hilo), falla = !!ult && emergenciaFalla_(d, hilo, ult.created), msg, env, k = emergenciaMarca_(d);
  /* Un 429 puede llegar con el mensaje ya entregado: si está en el hilo, sí salió y no se manda otra vez. */
  if (d.reintentoAt && ult && new Date(ult.created).getTime() > new Date(d.reintentoAt).getTime() - 60000) {
    var ya = codigoEmergencia_(d.propiedad, d.checkin), casa = !!ya && ya.codigo === ult.codigo;
    if (casa) vSet_(k, 'enviado · ' + ahora_().toISOString());
    return { ok: true, tipo: casa ? 'emergencia' : 'reenvio', msg: casa ? mensajeEmergencia_(d.idioma, ult.codigo) : codigoReenvioTexto_(d.idioma, ult.codigo), cual: casa ? emergenciaCual_(ya) : 'el suyo' };
  }
  /* Su propio código, si sigue vigente y no dijo que falla (Juan, 12-nov-2026). No gasta la marca. */
  var vig = falla ? null : codigoVigenteEnHilo_(hilo, { checkout: d.checkout, propiedad: d.propiedad });
  if (vig) {
    if (d.reenvioAt) return { ok: false, motivo: 'ya se le reenvió su código' };
    msg = codigoReenvioTexto_(d.idioma, vig.codigo); env = mandar(msg); if (env.paro) return env;
    return env.bien ? { ok: true, tipo: 'reenvio', msg: msg, cual: vig.por_que } : noSalio(env, 'el mensaje con su código');
  }
  var ce = codigoEmergencia_(d.propiedad, d.checkin);
  if (!ce || !ce.codigo) return { ok: false, motivo: 'no encontré en Epi un código vigente para esta casa' };
  if (falla && ult.codigo === ce.codigo) return { ok: false, motivo: 'el de la casa es el mismo que dijo que no funciona' };
  /* La marca se guarda ANTES de mandar y se vuelve a leer: sin ella no hay envío (vSet_ calla si no consigue el candado). */
  var v = 'enviando · ' + ahora_().toISOString();
  try { vSet_(k, v); } catch (x) { console.error('emergenciaEnviar_ marca: ' + x); }
  if (vGet_(k) !== v) return { ok: false, motivo: 'no pude anotar el envío y sin eso podría salir dos veces' };
  msg = mensajeEmergencia_(d.idioma, ce.codigo); env = mandar(msg);
  /* Solo un rechazo claro (4xx) suelta la marca; en la duda se queda en «enviando» y no sale otro. */
  if (!env.duda) try { vSet_(k, env.bien ? 'enviado · ' + ahora_().toISOString() : ''); } catch (x) { console.error('emergenciaEnviar_ marca: ' + x); }
  if (env.paro) return env;
  if (!env.bien) return noSalio(env, 'el mensaje con el código');
  return { ok: true, tipo: 'emergencia', msg: msg, cual: emergenciaCual_(ce) };
}
/* Cómo se nombra en los avisos: nunca con el número. */
function emergenciaCual_(ce) { var o = String((ce && ce.origen) || ''); return /permanente/.test(o) ? 'el permanente' : /semana/.test(o) ? 'el de la semana' : 'el de la quincena'; }

/* ── Los pasos de la espera, iguales en las dos rutas ── */
/* Ya pasaron los 15 minutos y nadie contestó. true: hizo algo con la fila. false: toca la última revisión. */
function emergenciaPaso_(sh, f, d, hilo, ruta) {
  if (!d.emergenciaAt && !d.reenvioAt) return emergenciaResolver_(sh, f, d, hilo, ruta);
  /* Se le reenvió el suyo y dijo que falla: ahí sí toca el de emergencia. */
  if (d.reenvioAt && !d.emergenciaAt && !d.otraVez && emergenciaFalla_(d, hilo, d.reenvioAt)) { d.otraVez = true; return emergenciaResolver_(sh, f, d, hilo, ruta); }
  return false;
}
function emergenciaResolver_(sh, f, d, hilo, ruta) {
  var r = emergenciaEnviar_(d, hilo, sh, f), min = emergenciaMin_(), quien = '\nHuésped: ' + d.huesped + '\nCódigo de reserva: ' + d.codigo;
  if (r.ok) {
    var em = r.tipo === 'emergencia', ahora = ahora_().getTime();
    d[em ? 'emergenciaAt' : 'reenvioAt'] = new Date(ahora).toISOString();
    /* La última revisión sigue viva: a los 30 minutos avisa si ninguna persona contestó. */
    var fin = Math.max(ahora + min * 60000, new Date(d.contencionAt).getTime() + (Number(cfg_('ESPERA_ROJO_SEG')) || 0) * 1000);
    set_(sh, f, { proximo: new Date(fin).toISOString(), nota: ruta + (em ? ' · código de emergencia enviado' : ' · código ya enviado: reenviado'), datos: JSON.stringify(d) });
    if (em) emergenciaTarea_(d, r.cual);
    escalar_(em ? '🔑 ALMA · código de emergencia enviado · ' + d.propiedad : '🔑 ALMA · código reenviado · ' + d.propiedad,
      'Nadie respondió en ' + min + ' min y el huésped no podía entrar. ' + (em ? 'ALMA le envió ' + r.cual + '.' : 'Ya tenía un código vigente en su conversación (' + r.cual + '): ALMA se lo reenvió.') + quien +
      (em ? '\nRevisa que haya entrado y cambia el código de esta casa.' : '\nRevisa que haya entrado.'), { sinWa: true, conv: d.resId });
    log_(d, r.msg, em ? 'EMERGENCIA: código enviado al huésped (' + r.cual + ')' : 'ENVIADO al huésped · código ya enviado y vigente (' + r.cual + '): reenviado');
    return true;
  }
  /* Una persona contestó mientras esto corría: la fila ya es suya, no se toca ni se avisa. */
  if (r.paro || !emergenciaSigue_(sh, f)) { log_(d, '', ruta + ': una persona ya contestó · no se envió un código'); return true; }
  /* Lo único que falta es su hora de entrada: se avisa y la espera sigue viva; a las 15:00 se vuelve a comprobar todo. */
  if (r.espera) {
    set_(sh, f, { proximo: r.espera, nota: ruta + ' · ' + r.motivo + ' · persona avisada · lo reviso a las ' + EMERG_ENTRA_, datos: JSON.stringify(d) });
    codigoAvisoMarcar_(d.resId, 'aviso');
    escalar_('🔑🔴 ALMA · huésped sin poder entrar · ' + d.propiedad, 'Nadie respondió en ' + min + ' min. ALMA no le envió un código: ' + r.motivo + '. Hay que atenderlo ya. Si a las ' + EMERG_ENTRA_ + ' nadie le ha contestado, ALMA vuelve a revisar y le envía el código.' + quien, { conv: d.resId });
    log_(d, '', ruta + ': no se envió un código · ' + r.motivo + ' · persona avisada · vuelve a las ' + EMERG_ENTRA_);
    return true;
  }
  /* 429: un intento más en la vuelta siguiente, que vuelve a comprobar todo desde el principio. */
  if (r.reintenta) {
    d.reintentoAt = ahora_().toISOString(); d.otraVez = false;
    set_(sh, f, { proximo: new Date(ahora_().getTime() + 60000).toISOString(), nota: ruta + ' · Hospitable pidió esperar: lo intento otra vez', datos: JSON.stringify(d) });
    log_(d, '', ruta + ': no se envió un código · ' + r.motivo + ' · un intento más'); return true;
  }
  /* No salió: siempre lo sabe una persona. En el registro no va la palabra «emergencia»: el Hub la lee como «enviado». */
  var seguro = r.motivo === EMERG_YA_ENTRO_, entro = seguro || r.motivo === EMERG_RESUELTO_;   // «resuelto» sin decir que entró: también por WhatsApp
  set_(sh, f, { estado: 'escalado', nota: ruta + (r.duda ? ' · ' : ' · sin código: ') + r.motivo, datos: JSON.stringify(d) });
  escalar_(entro ? '🔑 ALMA · confirma que el huésped entró · ' + d.propiedad : r.duda ? '🔑🔴 ALMA · revisa si el código salió · ' + d.propiedad : r.fallo ? '🔑🔴 ALMA · el código no salió · ' + d.propiedad : '🔑🔴 ALMA · huésped sin poder entrar · ' + d.propiedad,
    'Nadie respondió en ' + min + ' min. ' + (r.duda ? 'Ojo: ' : 'ALMA no le envió un código: ') + r.motivo + '. ' + (entro ? 'Confírmalo con él.' : r.duda ? 'Mira la conversación: si no llegó, mándaselo tú; si llegó, revisa que haya entrado y cambia el código de esta casa.' : 'Hay que atenderlo ya.') + quien, { sinWa: seguro, conv: d.resId });
  /* Si pudo haber salido, el registro guarda el texto: así, si aparece en el hilo, se sabe que es de Alma y no de una persona (textosAlma_). */
  log_(d, r.msg || '', ruta + (r.duda ? ': ' : ': no se envió un código · ') + r.motivo + ' · persona avisada');
  return true;
}
/* La tarea para el equipo, en el Centro de mando del principal, como la de una extensión (extTarjeta_). push: false, no manda nada. */
function emergenciaTarea_(d, cual) {
  try {
    var jefe = chatPrincipal_(); if (!jefe || !jefe.email) return;
    var ctx = { pasaba: 'Un huésped de ' + d.propiedad + ' llevaba ' + emergenciaMin_() + ' min sin poder entrar y nadie contestó: ALMA le envió ' + cual + '.', problema: 'Ese código abre la casa también después de su salida (' + s_(d.checkout).slice(0, 10) + ').',
      necesito: 'Que se cambie en la cerradura y en Epi.', opciones: ['Ya lo cambié', 'Dejarlo así'], recomendada: { texto: 'Ya lo cambié', porque: 'nadie más debe poder entrar con el código que recibió' } };
    pendCrear_(jefe, { tipo: 'atencion', contexto: ctx, area: 'proposito', proyecto: 'Huéspedes', importancia: 3, titulo: 'Cambiar el código de esta casa · ' + d.propiedad,
      resumen: 'ALMA le envió a un huésped ' + cual + ' porque no podía entrar y nadie contestó. Cámbialo en la cerradura y en Epi.',
      acciones: [{ texto: 'Abrir su conversación', url: pushDestino_('', { conv: d.resId }).url }] }, { origen: 'emergencia', detalle: 'Reserva ' + d.codigo + ' · sale el ' + d.checkout, push: false });
  } catch (e) { console.error('emergenciaTarea_: ' + e); }
}
/* ¿Otra fila de esta reserva ya cuenta los 15 minutos? Entonces un mensaje nuevo no abre otra ni reinicia el reloj. */
function emergenciaEsperaAbierta_(sh, resId, fila) {
  try {
    var n = sh.getLastRow(), desde = Math.max(2, n - 499); if (n < 2) return false;
    return sh.getRange(desde, 1, n - desde + 1, COLA_HEADERS.length).getValues().some(function (v, i) {
      if (desde + i === fila || String(v[C.reservation_id]) !== String(resId)) return false;
      if (v[C.estado] === 'esperando_codigo') return true;
      if (v[C.estado] !== 'esperando_rojo') return false;
      try { return !!JSON.parse(v[C.datos] || '{}').acceso; } catch (e) { return false; }
    });
  } catch (e) { console.error('emergenciaEsperaAbierta_: ' + e); return false; }
}
/* ¿Lo mandó Alma sola o estaba programado? No es una persona contestando. «ALMA · pedido de Ana» sí: lo ordenó Ana. */
function emergenciaAutorSolo_(quien) { var q = String(quien || ''); return /·\s*programado$/i.test(q) || (/^\s*alma\b/i.test(q) && !/pedido de/i.test(q)); }
