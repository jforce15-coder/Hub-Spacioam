/* Prueba de los códigos de acceso de huéspedes (apps-script/codigoextension.js, codigoaviso.js y extractos de Código.js)
   con dobles: sin Google, sin Hospitable, sin WhatsApp de verdad y sin IA. Juan, 12-nov-2026:
   · Extensión (pedido 1): «cuando hay una extensión el código no se renueva»: entre 2 h y 1 h antes de que venza el código
     de la reserva original, Alma le pide UNA vez el código nuevo al administrador principal y al secundario; el que
     responde, su código le llega al huésped por su conversación; sin respuesta, un recordatorio 30 min antes; sin
     extensión, nada. Las dos formas: la misma reserva con la salida movida (Estrella, Ignacio 1206) y una reserva nueva
     del mismo huésped que empieza el día que termina la otra (Luis, Ignacio 904).
   · Código ya enviado (pedido 11): si el huésped lo pide y ya se le mandó uno vigente (el PIN de igloohome, 9 dígitos en
     su línea, o el que el equipo manda suelto con 🔒), se le reenvía ESE con «ya se había enviado en un mensaje anterior,
     pero con gusto te lo enviamos de nuevo», sin código de emergencia; el de emergencia solo si no hay uno vigente.
   node .github/codigos-acceso.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const HJ = (f) => ({ getLastRow: () => 1, getRange: () => ({ getValues: () => [f.v] }) });   // la hoja: la fila tal como está
const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const COD = leer('Código.js');
const sacar = (nombre) => { const m = new RegExp('\\n(?:function ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}|const ' + nombre + ' = [^\\n]*)').exec(COD); if (!m) throw new Error('no encontré ' + nombre + ' en Código.js'); return m[0]; };

const gt = (s) => Date.parse(s.replace(' ', 'T') + ':00-06:00');   // hora de Guatemala → ms
let AHORA = gt('2026-11-07 08:30');
const PIN = '111222333', PIN_B = '444555666', NUEVO = '987654321';   // códigos de mentira
const igloo = (nombre, prop, desde, hasta, pin) => '[Automated Message for your Self Check-In]\n\nHi ' + nombre + ',\n\nHere is your igloohome self check-in details at ' + prop +
  ' · Apartamento en zona 10 from ' + desde + ', 3PM, UTC-06:00 to ' + hasta + ', 11AM, UTC-06:00.\n\nPlace your palm over the lock keypad and enter below PIN to unlock:\n\nCasa ' + prop.split(' - ').slice(1).join(' ') + ':\n ' + pin + '🔓\n\nYour PIN is valid only from check-in to check-out time.\n\nThe igloohome Team';
const fmt = (d, tz, f) => { const g = new Date(new Date(d).getTime() - 6 * 3600e3), p = (n) => String(n).padStart(2, '0');
  if (f === 'yyyy-MM-dd') return g.getUTCFullYear() + '-' + p(g.getUTCMonth() + 1) + '-' + p(g.getUTCDate());
  if (f === 'yyyy-MM-dd HH:mm') return fmt(d, tz, 'yyyy-MM-dd') + ' ' + fmt(d, tz, 'HH:mm');
  if (f === 'HH:mm') return p(g.getUTCHours()) + ':' + p(g.getUTCMinutes());
  if (f === 'd') return String(g.getUTCDate()); if (f === 'M') return String(g.getUTCMonth() + 1); return g.toISOString(); };

/* Las plantillas de acceso, tal como están en Código.js. */
const PLANTILLA = {}; ['ACCESO_FORM_ES', 'ACCESO_FORM_EN', 'ACCESO_EDIFICIO_ES', 'ACCESO_EDIFICIO_EN'].forEach((k) => {
  PLANTILLA[k] = vm.runInNewContext((new RegExp('\\n    ' + k + ": ('[^\\n]*'|\"[^\\n]*\"),?\\n").exec(COD) || [])[1]); });
function caja(o) {
  const marcas = (o && o.marcas) || {};
  o = o || {};
  const cache = {}, vence = {}, props = {}, wa = [], guest = [], avisos = [], estados = [], logs = [], tareas = [], pedidas = [], esperas = [];
  let nId = 0;
  const X = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, Boolean, encodeURIComponent, decodeURIComponent,
    Date: class extends Date { constructor(...a) { if (!a.length) super(AHORA); else super(...a); } static now() { return AHORA; } },
    CFG: { TZ: 'America/Guatemala', TAB_RESERVAS: 'Reservas', HUB_URL: 'https://hub.example', WHATSAPP_NOCTURNO: '+50255550001', WHATSAPP_RESPALDO: o.sinSecundario ? '' : '+50255550002' },
    Utilities: { formatDate: fmt, sleep() {} },
    CacheService: { getScriptCache: () => ({ get: (k) => (k in cache && !(vence[k] <= AHORA) ? cache[k] : null), put: (k, v, seg) => { cache[k] = String(v); vence[k] = AHORA + (seg || 600) * 1000; }, remove: (k) => { delete cache[k]; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    s_: (v) => (v === null || v === undefined || typeof v === 'object') ? '' : String(v),
    fin8_: (t) => String(t || '').replace(/\D/g, '').slice(-8), normTel_: (t) => String(t || '').replace(/\D/g, ''),
    fecha_: (v) => String(v || '').slice(0, 10), ahora_: () => new Date(AHORA),
    sumarDias_: (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
    leerTabla_: () => o.reservas || [], agResId_: (c) => 'uuid-' + c, idiomaDe_: (t) => (/\b(the|hi|please|can|i|my|would)\b/i.test(t) ? 'en' : 'es'),
    hiloConv_: (id) => ({ code: 200, hilo: (o.hilos || {})[id] || [] }),
    adminPorTel_: (t) => ({ '55550001': { nombre: 'Juan Ovalle' }, '55550002': { nombre: 'Gabriel' } })[String(t).replace(/\D/g, '').slice(-8)] || null,
    waEnviar_: (to, texto) => { const id = 'wamid.' + (++nId); wa.push({ to: String(to).replace(/\D/g, ''), texto, id }); return { ok: true, id }; },
    enviarCanal_: (d, texto) => { if (o.alEnviar) o.alEnviar(marcas); if (o.revienta) throw new Error('red caída'); guest.push({ resId: d.resId, texto, cola: d.cola }); return { code: 'falla' in o ? (o.falla === true ? 500 : o.falla) : 201, error: o.falla ? 'Hospitable 500' : '' }; },
    pushA_() {}, log_: (d, t, a) => logs.push(a), set_: (sh, f, c) => { estados.push(c); Object.assign(f.est = f.est || {}, c); },
    avisarAdmins_: (asunto, texto) => avisos.push({ asunto, texto }), escalar_: (asunto, texto, q) => avisos.push({ asunto, texto, sinWa: !!(q && q.sinWa) }),
    cfg_: (k) => Object.assign({ EMERGENCIA_MIN: 15, ESPERA_ROJO_SEG: 600, MIN_EQUIPO_ACTIVO: 30, CODIGO_REVISION_MIN: 6 }, o.cfg)[k] || 0,
    /* La reserva como la da Hospitable al momento de enviar; o.reserva cambia lo que contesta. */
    hosp_: (m, ruta) => { pedidas.push(m + ' ' + ruta); if (o.alPedir) o.alPedir(); return o.hosp || { code: 200, json: { data: Object.assign({ code: 'HM5TWHD8KK', reservation_status: { current: { category: 'accepted' } }, check_in: '2026-10-31T15:00:00-06:00', check_out: '2026-11-08T11:00:00-06:00',
      properties: [{ name: 'Z10 - Ignacio - 1206' }], guest: { first_name: 'Estrella', phone_numbers: ['+502 5555 0100'] } }, o.reserva) } }; },
    leerControl_: () => Object.assign({ toggle: 'ON', modo: 'AUTO', horario: false, soloReserva: '' }, o.control), autoConv_: () => (o.apagada ? { estado: 'off' } : {}), enVentana_: () => !o.fueraDeHora,
    hitoResuelta_: () => o.resuelta || 0, canalPlat_: (x) => x, pushDestino_: () => ({ url: 'https://hub.example/c' }), pendCrear_: (a, c, q) => { tareas.push(Object.assign({}, c, q)); return { id: 'pd1' }; },
    COLA_HEADERS: ['estado', 'datos'], hubInbox_: () => o.bandeja || [], prompt_: (k) => PLANTILLA[k] || '',
    codigoEmergencia_: () => (o.sinEmergencia ? null : { codigo: '5050', origen: o.origen || 'quincena 2026-11-01 al 2026-11-14' }), mensajeEmergencia_: (i, c) => 'Código temporal de acceso: ' + c,
    codigoEquipo_: () => (o.epi ? { codigo: o.epi, tipo: 'quincena' } : null),
    vGet_: (k) => marcas[k] || null, vSet_: (k, v) => { if (!o.sinCandado) marcas[k] = v; },   // sin candado calla, como el de verdad
    SpreadsheetApp: { flush() {} },
    chicoPrometio_: (conv, desde) => esperas.push({ conv, desde }),
    reintentar_() { throw new Error('no debía reintentar'); }
  };
  vm.createContext(X);
  ['salidahuesped.js', 'horaalma.js', 'codigoaviso.js', 'codigoextension.js', 'codigoemergencia.js', 'bandejareserva.js', 'pinfalta.js'].forEach((f) => vm.runInContext(leer(f), X, { filename: f }));
  vm.runInContext(['RX_PIDE_CODIGO_', 'codigoEnviadoEnHilo_', 'codigoPendiente_', 'aplicaEmergencia_', 'verificarRojo_', 'verificarCodigo_', 'manejarCodigo_', 'manejarRojo_', 'contencionAcceso_', 'variantes_', 'contencionPool_', 'esContencion_', 'compacto_', 'reservaEstadoOk_', 'procesarTurno_', 'codigosEnHilo_', 'textoCodigos_'].map(sacar).join('\n'), X, { filename: 'Código.js (extracto)' });
  X.PropertiesService.getScriptProperties().getProperty = (k) => (k in props ? props[k] : null);
  vm.runInContext('CONTENCION_BANCO_ = { ES: ["Ya avisé al equipo y te escriben por aquí."] };', X);
  return { X, wa, guest, avisos, estados, logs, props, cache, marcas, tareas, pedidas, esperas };
}

/* ═════════ Pedido 11 · código ya enviado ═════════ */
const ESTRELLA = { resId: 'uuid-HM5TWHD8KK', codigo: 'HM5TWHD8KK', huesped: 'Estrella Hernandez', propiedad: 'Z10 - Ignacio - 1206', checkin: '2026-10-31', checkout: '2026-11-08', idioma: 'es', modo: 'AUTO', reservaConfirmada: true, canal: 'hospitable' };
const PIN_E = igloo('Estrella Hernandez', 'Z10 - Ignacio - 1206', '31 Oct 2026', '08 Nov 2026', PIN);
const hiloCon = (texto) => [{ tipo: 'host', auto: true, texto, created: '2026-10-31T20:04:40Z', fuente: 'platform' }];
const ctxPide = (texto, extra) => Object.assign({}, ESTRELLA, { texto, hoy: '2026-11-07' }, extra || {});
{ AHORA = gt('2026-11-07 17:44');
  const { X } = caja();
  const v = X.pinVigencia_(hiloCon(PIN_E));
  ok(v && v.codigo === PIN && v.hastaMs === gt('2026-11-08 11:00') && v.desdeMs === gt('2026-10-31 15:00'), '11 · lee del mensaje de igloohome el PIN (9 dígitos en su línea, no el «1206» del apartamento) y su hora de fin: ' + JSON.stringify(v));
  ok(X.codigoEnviadoEnHilo_(hiloCon(PIN_E), ESTRELLA), '11 · el PIN de igloohome cuenta como código ya enviado (antes no: salía el de emergencia)');
  const c = X.codigosEnHilo_(hiloCon(PIN_E));
  ok(c.apto.length === 1 && c.apto[0].codigo === PIN && /igloohome, vale hasta 08 Nov 2026, 11AM/.test(X.textoCodigos_(c)), '11 · el redactor ve el PIN en «CÓDIGOS YA ENVIADOS»: ' + X.textoCodigos_(c));
}
/* Pide el código y ya tiene uno vigente: se reenvía ESE, con la frase, sin alerta ni emergencia. */
{ AHORA = gt('2026-11-07 17:44');
  const { X, guest, avisos, estados, logs } = caja();
  const hilo = hiloCon(PIN_E), ctx = ctxPide('Hola, me pueden enviar el código de la puerta? no lo encuentro');
  const vig = X.codigoReenvioAplica_(ctx, hilo);
  ok(vig && vig.codigo === PIN, '11 · pide el código y el PIN sigue vigente: se reenvía ese');
  X.codigoReenviar_({}, { fila: 2 }, [], ctx, vig);
  ok(guest.length === 1 && /ya se había enviado en un mensaje anterior, pero con gusto te lo enviamos de nuevo: 111222333/.test(guest[0].texto), '11 · el mensaje dice la frase de Juan y lleva el mismo código: ' + (guest[0] || {}).texto);
  ok(avisos.length === 0 && !logs.some((l) => /EMERGENCIA/.test(l)) && estados.some((e) => e.estado === 'respondido'), '11 · sin alerta a los administradores y sin código de emergencia');
  ok(!X.codigoPendiente_(Object.assign({}, ctx, { texto: 'estamos en la puerta, cuál es el código?' }), hilo), '11 · con el PIN vigente, «estamos en la puerta» ya no abre la revisión que termina en emergencia');
  const en = X.codigoReenvioTexto_('en', PIN);
  ok(/already sent in a previous message, but we are happy to send it again: 111222333/.test(en), '11 · en inglés también');
}
/* El que el equipo mandó suelto («Please try this one ⏎ 444555666🔒») también cuenta, y es el último. */
{ AHORA = gt('2026-11-07 18:10');
  const { X } = caja();
  const hilo = hiloCon(PIN_E).concat([{ tipo: 'host', auto: false, texto: 'Please try this one\r\n\r\n' + PIN_B + '🔒', created: '2026-11-07T23:58:16Z', fuente: 'hospitable' }]);
  const vig = X.codigoReenvioAplica_(ctxPide('Me puedes pasar otra vez el código?'), hilo);
  ok(vig && vig.codigo === PIN_B, '11 · el código que el equipo mandó solo en su línea con 🔒 cuenta y es el que se reenvía');
}
/* El PIN ya venció (Estrella, 7-nov: «to 07 Nov 2026, 11AM»): nada de reenviarlo; sigue la revisión que avisa y, si nadie
   responde, el de emergencia. */
{ AHORA = gt('2026-11-07 17:44');
  const { X } = caja();
  const hilo = hiloCon(igloo('Estrella Hernandez', 'Z10 - Ignacio - 1206', '31 Oct 2026', '07 Nov 2026', PIN));
  ok(!X.codigoReenvioAplica_(ctxPide('Me pueden enviar el código?'), hilo), '11 · PIN vencido: no se reenvía');
  ok(X.codigoPendiente_(ctxPide('estoy afuera, cuál es el código?'), hilo), '11 · PIN vencido: sigue la revisión del código pendiente (alerta y, sin respuesta, emergencia)');
  const sin = X.codigoReenvioAplica_(ctxPide('Me pueden enviar el código?'), []);
  ok(!sin && X.codigoPendiente_(ctxPide('ya estoy aquí, cuál es el código?'), []), '11 · sin ningún código en la conversación: revisión y emergencia como antes');
}
/* Un código de emergencia (de Epi) que ya cambió de quincena no está vigente; el de Epi de hoy sí. */
{ AHORA = gt('2026-11-07 17:44');
  const hilo = [{ tipo: 'host', auto: false, texto: 'Código temporal de acceso: 7070', created: '2026-11-03T20:00:00Z' }];
  ok(!caja({ epi: '8080' }).X.codigoVigenteEnHilo_(hilo, ESTRELLA), '11 · un código de Epi de otra quincena ya no vale');
  ok(caja({ epi: '7070' }).X.codigoVigenteEnHilo_(hilo, ESTRELLA), '11 · el de Epi de esta quincena sí');
}
/* ROJO sin respuesta del equipo (verificarRojo_): con un código vigente se reenvía ese; si dice que no funciona, o no hay
   ninguno vigente, sale el de emergencia. */
{ AHORA = gt('2026-11-07 18:00');
  const fila = (texto) => ({ fila: 9, v: ['esperando_rojo', JSON.stringify(Object.assign({}, ESTRELLA, { texto, acceso: true, contencionAt: '2026-11-07T23:45:00Z', razon: 'no puede entrar' }))] });
  const corre = (o, texto) => { const k = caja(o); Object.assign(k.X, { C: { estado: 0, datos: 1 } }); const f = fila(texto); k.X.verificarRojo_(HJ(f), f); return k; };
  let k = corre({ hilos: { 'uuid-HM5TWHD8KK': hiloCon(PIN_E) } }, 'Ya llegamos, no podemos entrar, cuál es el código?');
  ok(k.guest.length === 1 && /con gusto te lo enviamos de nuevo: 111222333/.test(k.guest[0].texto) && !k.logs.some((l) => /EMERGENCIA/.test(l)), '11 · ROJO sin respuesta y con PIN vigente: reenvía el PIN, sin código de emergencia');
  k = corre({ hilos: { 'uuid-HM5TWHD8KK': hiloCon(PIN_E) } }, 'El código no funciona, sigue marcando en rojo');
  ok(k.guest.length === 1 && /5050/.test(k.guest[0].texto) && k.logs.some((l) => /EMERGENCIA/.test(l)), '11 · si dice que el código no funciona, sale el de emergencia (repetir el mismo no ayuda)');
  k = corre({ hilos: {} }, 'Ya llegamos, no podemos entrar');
  ok(k.guest.length === 1 && /5050/.test(k.guest[0].texto), '11 · sin ningún código vigente: sale el de emergencia, como antes');
}

/* ═════════ Pedido 1 · extensión ═════════ */
const R = (code, nombre, ape, prop, ci, co) => ({ code, guest_first_name: nombre, guest_last_name: ape, property_name: prop, checkin_date: ci, checkout_date: co, reservation_status: 'accepted' });
const PIN_ORIG = igloo('Estrella Hernandez', 'Z10 - Ignacio - 1206', '31 Oct 2026', '07 Nov 2026', PIN);
const forma1 = (extra) => ({ reservas: [R('HM5TWHD8KK', 'Estrella', 'Hernandez', 'Z10 - Ignacio - 1206', '2026-10-31', '2026-11-08'), R('HMOTRA0001', 'Ana', 'López', 'Z10 - Ignacio - 1206', '2026-11-08', '2026-11-10')],
  hilos: { 'uuid-HM5TWHD8KK': hiloCon(PIN_ORIG).concat(extra || []) } });
const pasada = (k, cuando) => { AHORA = gt(cuando); delete k.cache.ext_rev; k.X.extensionRevisar_(); };
const pedidos = (k) => k.wa.filter((w) => /Código para una extensión/.test(w.texto) && !/Recordatorio/.test(w.texto));
{ const k = caja(forma1());
  pasada(k, '2026-11-07 08:30');
  ok(k.wa.length === 0, '1 · 2 h 30 min antes de que venza el código: todavía nada');
  pasada(k, '2026-11-07 09:05');
  const p = pedidos(k);
  ok(p.length === 2 && p.map((w) => w.to).sort().join() === '50255550001,50255550002', '1 · entre 2 h y 1 h antes: una solicitud al principal y otra al secundario');
  ok(/Estrella Hernandez/.test(p[0].texto) && /Z10 - Ignacio - 1206/.test(p[0].texto) && /HM5TWHD8KK/.test(p[0].texto) && /vence hoy a las 11:00 \(fin de su reserva original\)/.test(p[0].texto) && /hasta el 8 nov a las 11:00/.test(p[0].texto) && /código nuevo/.test(p[0].texto),
    '1 · dice huésped, propiedad, reserva, a qué hora vence el código actual y hasta cuándo se queda: ' + p[0].texto.replace(/\n/g, ' | '));
  pasada(k, '2026-11-07 09:30'); pasada(k, '2026-11-07 09:55');
  ok(pedidos(k).length === 2, '1 · una sola vez (las pasadas siguientes no repiten)');
  /* El secundario responde citando la solicitud. */
  const r1 = k.X.extensionWaEntrante_({ type: 'text', text: { body: NUEVO }, context: { id: p[1].id } }, p[1].to);
  ok(r1 && k.guest.length === 1 && k.guest[0].resId === 'uuid-HM5TWHD8KK' && k.guest[0].texto.indexOf(NUEVO) >= 0 && /extendiste tu estadía/.test(k.guest[0].texto) && /8 nov a las 11:00/.test(k.guest[0].texto), '1 · su respuesta le llega al huésped por su conversación: ' + (k.guest[0] || {}).texto);
  ok(k.wa.some((w) => w.to === p[1].to && /^Listo, le mandé el código nuevo a Estrella Hernandez/.test(w.texto)) && k.wa.some((w) => w.to !== p[1].to && /ya mandó el código nuevo de Estrella/.test(w.texto)), '1 · le confirma a quien respondió y le avisa al otro');
  ok(k.props.EXT_CODIGOS.indexOf(NUEVO) < 0, '1 · el estado no guarda el código');
  const r2 = k.X.extensionWaEntrante_({ type: 'text', text: { body: '555666777' }, context: { id: p[0].id } }, p[0].to);
  ok(r2 && k.guest.length === 1 && k.wa.some((w) => /Ese código ya se lo mandó Gabriel/.test(w.texto)), '1 · un solo envío: si el otro también responde, no sale otro');
  pasada(k, '2026-11-07 10:35');
  ok(!k.wa.some((w) => /Recordatorio/.test(w.texto)), '1 · ya resuelto: sin recordatorio');
}
{ const k = caja(forma1());
  pasada(k, '2026-11-07 09:10'); pasada(k, '2026-11-07 10:20');
  ok(!k.wa.some((w) => /Recordatorio/.test(w.texto)), '1 · sin respuesta, a 40 min del vencimiento todavía no hay recordatorio');
  pasada(k, '2026-11-07 10:31');
  const rec = k.wa.filter((w) => /Recordatorio/.test(w.texto));
  ok(rec.length === 2 && /vence en 30 min/.test(rec[0].texto), '1 · a 30 min del vencimiento, un recordatorio a cada uno');
  pasada(k, '2026-11-07 10:45'); pasada(k, '2026-11-07 10:55');
  ok(k.wa.filter((w) => /Recordatorio/.test(w.texto)).length === 2, '1 · el recordatorio sale una sola vez');
  /* Sin citar, con solo el código y una sola solicitud abierta: es la respuesta. Un teléfono de 8 dígitos no. */
  ok(!k.X.extensionWaEntrante_({ type: 'text', text: { body: '55550303' } }, '50255550001') && k.guest.length === 0, '1 · un número de 8 dígitos sin citar no se toma como código (parece un teléfono)');
  ok(!k.X.extensionWaEntrante_({ type: 'text', text: { body: 'llámale a Gabriel' } }, '50255550001'), '1 · un texto cualquiera sigue su camino normal (Alma)');
  ok(!k.X.extensionWaEntrante_({ type: 'text', text: { body: NUEVO } }, '50255559999'), '1 · alguien que no es administrador no puede mandar el código');
  ok(k.X.extensionWaEntrante_({ type: 'text', text: { body: NUEVO + '🔒' } }, '50255550001') && k.guest.length === 1 && k.guest[0].texto.indexOf(NUEVO) >= 0, '1 · sin citar, con solo el código y una solicitud abierta: va al huésped');
}
{ /* El equipo ya le mandó un código a mano después del PIN: no se pide nada. */
  const k = caja(forma1([{ tipo: 'host', auto: false, texto: 'Te comparto tu nuevo código: ' + PIN_B + '#', created: '2026-11-06T20:00:00Z' }]));
  pasada(k, '2026-11-07 09:05');
  ok(k.wa.length === 0, '1 · si el equipo ya le mandó otro código en la conversación, no se pide nada');
}
{ /* Sin extensión: el PIN vale hasta su salida. */
  const k = caja({ reservas: [R('HMSINEXT01', 'Pedro', 'Ruiz', 'Z10 - Ignacio - 1206', '2026-11-03', '2026-11-07')], hilos: { 'uuid-HMSINEXT01': hiloCon(igloo('Pedro Ruiz', 'Z10 - Ignacio - 1206', '03 Nov 2026', '07 Nov 2026', PIN)) } });
  pasada(k, '2026-11-07 09:05'); pasada(k, '2026-11-07 10:31');
  ok(k.wa.length === 0, '1 · sin extensión (el código vence con su salida): nada');
  const k2 = caja({ reservas: [R('HMLARGA001', 'Pedro', 'Ruiz', 'Z10 - Ignacio - 1206', '2026-11-03', '2026-11-12')], hilos: { 'uuid-HMLARGA001': hiloCon(igloo('Pedro Ruiz', 'Z10 - Ignacio - 1206', '03 Nov 2026', '12 Nov 2026', PIN)) } });
  pasada(k2, '2026-11-07 09:05');
  ok(k2.wa.length === 0, '1 · estadía larga con el PIN hasta su salida: nada');
}
{ /* Forma 2: reserva nueva del mismo huésped que empieza el día que termina la otra (Luis, Ignacio 904). */
  const reservas = [R('HMLUISA001', 'Luis', 'Ramírez', 'Z10 - Ignacio - 904', '2026-10-20', '2026-10-27'), R('HMLUISB002', 'Luis', 'Ramírez', 'Z10 - Ignacio - 904', '2026-10-27', '2026-10-29')];
  const pinA = igloo('Luis R', 'Z10 - Ignacio - 904', '20 Oct 2026', '27 Oct 2026', PIN), pinB = igloo('Luis R', 'Z10 - Ignacio - 904', '27 Oct 2026', '29 Oct 2026', PIN_B);
  const k = caja({ reservas, hilos: { 'uuid-HMLUISA001': [{ tipo: 'guest', texto: 'Hello! I am staying in this apartment and would like to extend my stay', created: '2026-10-26T01:14:45Z' }].concat(hiloCon(pinA)), 'uuid-HMLUISB002': hiloCon(pinB) } });
  pasada(k, '2026-10-27 09:05');
  const p = pedidos(k);
  ok(p.length === 2 && /HMLUISA001 \(sigue con HMLUISB002\)/.test(p[0].texto) && /hasta el 29 oct a las 11:00/.test(p[0].texto), '1 · reserva nueva que sigue: el PIN de la nueva vale desde las 3 PM y el de la primera vence a las 11:00 → se pide el código');
  k.X.extensionWaEntrante_({ type: 'text', text: { body: NUEVO }, context: { id: p[0].id } }, p[0].to);
  ok(k.guest.length === 1 && k.guest[0].resId === 'uuid-HMLUISB002' && /^Hi Luis! Since you extended your stay/.test(k.guest[0].texto), '1 · el código va a la conversación de la reserva que sigue, en su idioma');
  const k2 = caja({ reservas, hilos: { 'uuid-HMLUISA001': hiloCon(pinA), 'uuid-HMLUISB002': hiloCon(pinB.replace('27 Oct 2026, 3PM', '27 Oct 2026, 11AM')) } });
  pasada(k2, '2026-10-27 09:05');
  ok(k2.wa.length === 0, '1 · si el PIN de la nueva ya vale desde las 11:00, no hay hueco: nada');
}
{ /* Sin secundario: solo al principal. */
  const k = caja(Object.assign(forma1(), { sinSecundario: true }));
  pasada(k, '2026-11-07 09:05');
  ok(pedidos(k).length === 1 && pedidos(k)[0].to === '50255550001', '1 · si no hay secundario definido, solo al principal');
}
{ /* Si Hospitable falla al mandarle el código, el administrador lo sabe y la solicitud sigue abierta. */
  const k = caja(Object.assign(forma1(), { falla: true }));
  pasada(k, '2026-11-07 09:05');
  const p = pedidos(k);
  k.X.extensionWaEntrante_({ type: 'text', text: { body: NUEVO }, context: { id: p[0].id } }, p[0].to);
  ok(k.wa.some((w) => /^No le salió el código a Estrella/.test(w.texto)) && /"estado":"pedido"/.test(k.props.EXT_CODIGOS), '1 · si no sale, se lo dice con el enlace al Hub y la solicitud sigue abierta');
}

/* ═════════ Código de emergencia (Decisión 174): una sola puerta, por las dos rutas ═════════ */
const NOCHE = '2026-11-03 22:00', RID = 'uuid-HM5TWHD8KK';
const min = (n) => new Date(gt(NOCHE) + n * 60000).toISOString();   // minutos desde que empezó la espera de la prueba (NOCHE - 15)
const H = (tipo, texto, haceMin, x) => Object.assign({ tipo, texto, created: new Date(AHORA - haceMin * 60000).toISOString() }, x || {});
const MENSAJES = 'mensajeLimpio_ = (x, n) => String(x || "").trim().slice(0, n);' + /\nfunction decisionContexto_\([\s\S]*?\n\}/.exec(leer('mensajes.js'))[0];   // la tarjeta sin contexto completo no se crea
const RUTAS = { ROJO: { fn: 'verificarRojo_', estado: 'esperando_rojo', datos: { texto: 'No puedo entrar al apartamento', acceso: true, razon: 'no puede entrar' } },
  'CÓDIGO': { fn: 'verificarCodigo_', estado: 'esperando_codigo', datos: { texto: 'estoy en la puerta, cuál es el código?', codigoPendiente: true, avisoAt: '2026-11-04T03:51:00Z' } } };
/* Corre la ruta de verdad a los `min` minutos de espera. h: el hilo, con lo que hace cuántos minutos pasó. */
function corre(ruta, o, extra, cuando) {
  o = o || {}; AHORA = gt(cuando || NOCHE); const R0 = RUTAS[ruta], h = typeof o.h === 'function' ? o.h() : o.h || [];
  const k = caja(Object.assign({}, o, { hilos: { [RID]: h } })); k.X.C = { estado: 0, datos: 1 }; k.X.chatPrincipal_ = () => ({ email: 'principal@example.com' });
  k.f = { fila: 9, v: [R0.estado, JSON.stringify(Object.assign({}, ESTRELLA, R0.datos, { contencionAt: new Date(AHORA - 15 * 60000).toISOString() }, extra || {}))] };
  vm.runInContext(MENSAJES, k.X); k.X[R0.fn](HJ(k.f), k.f); return k;
}
const salio = (k) => k.guest.length === 1 && /5050/.test(k.guest[0].texto), nada = (k) => k.guest.length === 0;
const avisa = (k, rx) => k.avisos.length === 1 && rx.test(k.avisos[0].texto);
const limpio = (k) => !k.avisos.concat(k.tareas).some((a) => /5050|111222333/.test(JSON.stringify(a))) && (salio(k) || !k.logs.some((l) => /emergencia/i.test(l)));   // el Hub lee «emergencia» en el registro como «enviado»
Object.keys(RUTAS).forEach((ruta) => {
  const T = '174 · ' + ruta + ' · '; let k;
  const no = (que, o, rx, extra, cuando) => { const q = corre(ruta, o, extra, cuando); ok(nada(q) && avisa(q, rx) && limpio(q) && q.estados.some((e) => e.estado === 'escalado'), T + 'no sale y avisa: ' + que + (nada(q) && avisa(q, rx) ? '' : ' → ' + JSON.stringify([q.guest, q.avisos]))); return q; };
  const si = (que, o, extra, cuando) => { const q = corre(ruta, o, extra, cuando); ok(salio(q) && limpio(q), T + 'sale: ' + que + (salio(q) ? '' : ' → ' + JSON.stringify([q.guest, q.avisos]))); return q; };

  k = si('15 min sin respuesta, reserva confirmada, en su estadía');
  ok(k.avisos.length === 1 && /código de emergencia enviado/.test(k.avisos[0].asunto) && /el de la quincena/.test(k.avisos[0].texto) && /cambia el código/.test(k.avisos[0].texto), T + 'avisa al equipo para cambiarlo, sin el número');
  ok(/el permanente/.test(corre(ruta, { origen: 'código permanente' }).avisos[0].texto), T + 'el aviso dice «el permanente» cuando lo es');
  ok(k.tareas.length === 1 && /^Cambiar el código de esta casa/.test(k.tareas[0].titulo) && k.tareas[0].push === false && !!k.X.decisionContexto_(k.tareas[0].contexto), T + 'crea la tarea «Cambiar el código de esta casa» sin mandar nada');
  ok(k.pedidas.length === 1 && /^get \/reservations\/uuid-HM5TWHD8KK\?/.test(k.pedidas[0]), T + 'vuelve a pedir la reserva a Hospitable antes de enviar');

  /* Tiempo, estadía y una sola vez */
  k = corre(ruta, {}, { contencionAt: new Date(gt(NOCHE) - 14 * 60000).toISOString() }); ok(nada(k), T + 'a los 14 min todavía no');
  k = corre(ruta, {}, {}, '2026-10-31 09:00');
  ok(nada(k) && limpio(k) && avisa(k, /hora de entrada.*15:00/) && !k.avisos[0].sinWa && !k.estados.some((e) => e.estado) && Date.parse(k.f.est.proximo) === gt('2026-10-31 15:00'), T + 'llegó a las 9:00: avisa y la espera sigue viva hasta las 15:00');
  no('su llegada es mañana', { reserva: { check_in: '2026-11-04T15:00:00-06:00' } }, /hora de entrada/, { checkin: '2026-11-04' });
  no('llegó a las 9:00 y su reserva está cancelada: no es lo único que falta', { reserva: { status: 'cancelled' } }, /ya no está confirmada/, {}, '2026-10-31 09:00');
  si('a las 15:00 de su llegada', {}, {}, '2026-10-31 15:00');
  si('a las 10:59 de su salida', {}, {}, '2026-11-08 10:59');
  no('a las 11:00 de su salida', {}, /ya terminó/, {}, '2026-11-08 11:00');
  no('sin fecha de salida', {}, /ya terminó/, { checkout: '' });
  const marcas = {}; corre(ruta, { marcas }); no('ya salió uno en esta estadía', { marcas }, /ya se le envió uno/, {}, '2026-11-04 22:00');
  no('uno se quedó a medio enviar', { marcas: { ['emerg_' + RID]: 'enviando · x' } }, /a medio enviar/);

  /* La reserva, otra vez */
  const est = (c) => ({ reserva: { reservation_status: { current: { category: c } } } });
  ['not_accepted', 'not accepted', 'cancelled', 'request', 'checkpoint', ''].forEach((c) => no('estado «' + c + '»', est(c), /ya no está confirmada/));
  no('status viejo y categoría cancelada', { reserva: { status: 'accepted', reservation_status: { current: { category: 'cancelled' } } } }, /ya no está confirmada/);
  no('cambió de propiedad', { reserva: { properties: [{ name: 'Z10 - Ignacio - 904' }] } }, /cambió de propiedad/);
  no('cambió de fechas', { reserva: { check_out: '2026-11-05T11:00:00-06:00' } }, /cambió de fechas/);
  no('cambió la llegada', { reserva: { check_in: '2026-11-01T15:00:00-06:00' } }, /cambió de fechas/);
  no('Hospitable no responde', { hosp: { code: 0, json: null } }, /no pude comprobar/);

  /* Alma encendida y en AUTO */
  no('Alma apagada', { control: { toggle: 'OFF' } }, /Alma está apagada/);
  no('Alma en BORRADOR', { control: { modo: 'BORRADOR' } }, /no está en automático/);
  no('Alma apagada en esta conversación', { apagada: true }, /apagada en esta conversación/);
  no('solo la reserva de prueba', { control: { soloReserva: 'HMOTRA0001' } }, /reserva de prueba/);
  no('fuera de su horario', { control: { horario: true }, fueraDeHora: true }, /fuera de su horario/);
  no('la conversación se marcó como resuelta', { resuelta: gt(NOCHE) - 60000 }, /resuelta/);

  /* ¿Ya entró? */
  ['Ya entramos, gracias', 'Listo, ya pude abrir', 'We are in, thanks!', 'We’re in', 'It worked', 'Já consegui entrar', 'Ya entramos, todo bien, muy bonito edificio', 'Ya entramos pero no funciona el wifi', 'We got in, thanks for the help',
    'El guardia nos abrió', 'never mind we got in', 'Ya estamos en el apartamento', 'entramos!', 'someone let us in', 'We made it in', 'Alguien nos dejó entrar', 'Ya entramos', 'We’re in, no longer need the code'].forEach((t) => {
    k = no('dice que ya entró: ' + t, { h: () => [H('guest', t, 5)] }, /ya entró/); ok(k.avisos[0].sinWa && /confirma/i.test(k.avisos[0].asunto), T + 'y le pide a una persona confirmarlo'); });
  ['All good now, thanks', 'never mind, we figured it out', 'Never mind!', 'ya no hace falta', 'listo, resuelto', 'ya no necesito el código', 'todo bien, gracias'].forEach((t) => {
    k = no('dice que se resolvió, sin decir que entró: ' + t, { h: () => [H('guest', t, 5)] }, /ya se resolvió/); ok(!k.avisos[0].sinWa && /confirma/i.test(k.avisos[0].asunto), T + 'y el aviso va también por WhatsApp'); });
  k = corre(ruta, { h: () => [H('guest', 'Ya entramos', 8), H('guest', 'todo bien, gracias', 5)] }); ok(nada(k) && k.avisos[0].sinWa, T + 'dijo que entró y luego «todo bien»: sin WhatsApp');
  ["I'm in front of the door, please help", "I'm having trouble getting in", 'We are in the hallway', 'ya logré llegar al piso, ayuda', 'Ya entramos al edificio pero la puerta no abre', 'Todavía no pude entrar', "I still can’t get in", 'Hola?? sigo afuera', 'ya entré al lobby', 'I got in touch with security', 'we are in the building',
    'ya entré a la app y no me sale el código', 'ya entré a la app', 'it opened but closed again', 'abrió pero se volvió a cerrar', "All good, but the door won't open", 'ya estamos en el apartamento pero no abre', 'Listo, ya llené el registro', 'listo', 'can someone let us in?', 'nobody let us in', 'el guardia nos abrió el portón', 'still not resolved', 'no está resuelto', 'todavía no nos abrieron', 'ya estamos en el apartamento, cuál es el código?', 'never mind the form, we are still outside', 'is everything ok with my reservation?', 'is everything ok?', 'todo bien con mi reserva', 'todo bien con mi reserva?', 'todo listo, ya llegué a la puerta', 'todo bien, ya estamos en la puerta', 'estoy en el apartamento equivocado', 'nos abrieron abajo', 'they let us in downstairs'].forEach((t) =>
    si('sigue afuera: ' + t, { h: () => [H('guest', t, 5)] }));
  si('manda lo último que dijo', { h: () => [H('guest', 'ya pude abrir', 8), H('guest', 'mentira, no abre', 5)] });

  /* La puerta del edificio la ve una persona */
  if (ruta === 'CÓDIGO') { no('pide el código de la puerta del edificio', {}, /puerta del edificio/, { texto: 'cuál es el código de la puerta del edificio?' });
    si('está en el edificio y le falta el del apartamento', {}, { texto: 'Ya estamos en el edificio, cuál es el código de la puerta?' }); }
  else no('después aclara que es la del edificio', { h: () => [H('guest', 'es la puerta del edificio la que no abre', 5)] }, /puerta del edificio/);

  /* Atendido = una persona */
  const cierra = (que, m, x) => { const q = corre(ruta, Object.assign({ h: () => [m()] }, x)); ok(nada(q) && !q.avisos.length && q.estados.some((e) => e.estado === 'escalado'), T + 'una persona ya contestó, se cierra: ' + que); };
  cierra('desde la plataforma', () => H('host', 'Voy para allá', 5, { fuente: 'platform' }));
  cierra('por WhatsApp', () => H('host', 'Voy para allá', 5, { canal: 'whatsapp', nombre: 'Gabriel' }));
  cierra('se lo pidió a Alma', () => H('host', 'Voy para allá', 5, { canal: 'whatsapp', nombre: 'ALMA · pedido de Ana' }));
  si('un automático de la plataforma no cuenta', { h: () => [H('host', 'How was your first night?', 5, { auto: true, fuente: 'platform' })] });
  si('Alma por la plataforma no cuenta', { h: () => [H('host', 'Seguimos en eso', 5, { fuente: 'public_api' })] });
  si('Alma por WhatsApp no cuenta, tampoco en la bandeja', { h: () => [H('host', 'Seguimos en eso', 5, { canal: 'whatsapp', alma: true })], bandeja: [{ conv_id: RID, ultimo_de: 'host', ultimo_texto: 'Seguimos en eso', ultimo_host_ts: min(-5) }] });
  si('una rutina de Alma no cuenta', { h: () => [H('host', 'Tu salida es mañana', 5, { canal: 'whatsapp', nombre: 'Alma (rutina de cada hora)' })] });

  /* Por dónde sale */
  const W = { canal: 'whatsapp', wa: '50255550100' };
  si('por WhatsApp al número del titular', {}, W);
  no('por WhatsApp desde otro número', {}, /no es el del titular/, { canal: 'whatsapp', wa: '50255550199' });
  no('por WhatsApp y la reserva no trae teléfono', { reserva: { guest: {} } }, /no es el del titular/, W);

  /* La marca */
  let vio = ''; corre(ruta, { alEnviar: (m) => { vio = m['emerg_' + RID] || ''; } }); ok(/^enviando/.test(vio), T + 'la marca «enviando» está puesta antes de mandar');
  no('no se pudo guardar la marca', { sinCandado: true }, /no pude anotar/);
  [{ falla: 422 }, { falla: 404 }].forEach((x) => { const m = {}, q = corre(ruta, Object.assign({ marcas: m }, x));
    ok(q.avisos.length === 1 && /no salió/.test(q.avisos[0].asunto) && !m['emerg_' + RID] && !q.tareas.length && !/emergenciaAt/.test(q.f.est.datos) && !q.logs.some((l) => /emergencia/i.test(l)), T + 'si el envío falla, suelta la marca, avisa que no salió y no cuenta como enviado'); });
  [{ falla: 0 }, { revienta: true }, { falla: 500 }, { falla: 504 }].forEach((x) => { const m = {}, q = corre(ruta, Object.assign({ marcas: m }, x));
    ok(q.avisos.length === 1 && /pudo haber salido/.test(q.avisos[0].texto) && !/no le envió/.test(q.avisos[0].texto) && /^enviando/.test(m['emerg_' + RID]) && !/emergenciaAt/.test(q.f.est.datos), T + 'sin respuesta clara (' + JSON.stringify(x) + '): la marca se queda en «enviando» y avisa que pudo haber salido');
    no('y después no sale otro', { marcas: m }, /pudo haber salido/); });
  ok(corre(ruta).guest[0].cola === true, T + 'el envío va sin reintentos: uno podría mandarlo dos veces');
  no('no hay código en Epi', { sinEmergencia: true }, /no encontré en Epi/);

  /* A los 30 min: sigue viva */
  k = corre(ruta); ok(Math.abs(Date.parse(k.f.est.proximo) - gt(NOCHE) - 15 * 60000) < 1000 && !k.estados.some((e) => e.estado), T + 'tras enviar queda una revisión a los 30 min');
  const otra = (h) => { AHORA = gt(NOCHE) + 15 * 60000; const q = caja({ hilos: { [RID]: h }, marcas: k.marcas }); q.X.C = { estado: 0, datos: 1 }; const f = { fila: 9, v: [RUTAS[ruta].estado, k.f.est.datos] }; q.X[RUTAS[ruta].fn](HJ(f), f); return q; };
  AHORA = gt(NOCHE) + 15 * 60000;
  let q = otra([H('host', 'Código temporal de acceso: 5050', 15, { fuente: 'public_api' })]);
  ok(nada(q) && avisa(q, /confirma que pudo entrar|Confirma que pudo entrar/), T + 'a los 30 min nadie contestó: avisa (el mensaje de Alma no cuenta como atendido)');
  q = otra([H('host', 'Ya voy', 3, { fuente: 'platform' })]); ok(nada(q) && !q.avisos.length, T + 'a los 30 min ya contestó una persona: se cierra');
});

/* Su propio código vigente: solo llega a la puerta por la ruta ROJO (si ya hay uno, la del código se cierra). */
{ const pin = () => ({ tipo: 'host', auto: true, texto: PIN_E, created: '2026-10-31T20:04:40Z', fuente: 'platform' }), PINRX = /con gusto te lo enviamos de nuevo: 111222333/;
  let k = corre('ROJO', { h: () => [pin()] });
  ok(k.guest.length === 1 && PINRX.test(k.guest[0].texto) && !Object.keys(k.marcas).length && !k.tareas.length && limpio(k), '174 · ya tiene uno vigente: se le reenvía ese y no gasta la marca');
  [['su estadía terminó', {}, '2026-11-08 11:00'], ['la reserva se canceló', { reserva: { status: 'cancelled' } }], ['ya salió uno de emergencia', { marcas: { ['emerg_' + RID]: 'enviado' } }], ['Alma apagada', { control: { toggle: 'OFF' } }]].forEach(([q, o, c]) => {
    k = corre('ROJO', Object.assign({ h: () => [pin()] }, o), {}, c); ok(nada(k) && k.avisos.length === 1, '174 · las reglas van antes del reenvío: ' + q); });
  ['el código no funciona', 'the code didn’t work', 'marca rojo'].forEach((t) => ok(salio(corre('ROJO', { h: () => [pin(), H('guest', t, 5)] })), '174 · lo dijo después de la contención, no se reenvía el que falla: ' + t));
  ok(salio(corre('ROJO', { h: () => [pin(), H('guest', 'el código no abre', 40)] })), '174 · lo dijo antes: tampoco se reenvía');
  k = corre('ROJO', { h: () => [pin(), H('guest', 'el wifi no funciona', 40)] }); ok(PINRX.test(k.guest[0].texto), '174 · «el wifi no funciona» no es el código: se reenvía el suyo');
  k = corre('ROJO', { epi: '5050', h: () => [H('host', 'Código temporal de acceso: 5050', 60, { fuente: 'platform' }), H('guest', 'ese código no funciona', 5)] });
  ok(nada(k) && avisa(k, /el mismo que dijo que no funciona/), '174 · si el de la casa es el que falla, no se manda otra vez');
  /* Tras reenviarle el suyo dice que falla: a los 30 min sale el de emergencia. */
  k = corre('ROJO', { h: () => [pin()] }); AHORA = gt(NOCHE) + 15 * 60000;
  const q = caja({ hilos: { [RID]: [pin(), H('host', 'Tu código de acceso ya se había enviado: ' + PIN, 15, { fuente: 'public_api' }), H('guest', 'no funciona', 5)] } }); q.X.C = { estado: 0, datos: 1 };
  const f2 = { fila: 9, v: ['esperando_rojo', k.f.est.datos] }; q.X.verificarRojo_(HJ(f2), f2); ok(salio(q), '174 · tras el reenvío dice que falla: sale el de emergencia');
}
/* A los 6 min (código) y a los 10 (ROJO) solo se avisa. */
{ let k = corre('CÓDIGO', {}, { avisoAt: undefined, contencionAt: new Date(gt(NOCHE) - 6 * 60000).toISOString() });
  ok(nada(k) && k.avisos.length === 1 && /sigue sin su código/.test(k.avisos[0].texto) && !k.estados.some((e) => e.estado) && Date.parse(k.f.est.proximo) === gt(NOCHE) + 9 * 60000, '174 · CÓDIGO · a los 6 min solo avisa al equipo y vuelve a los 15');
  k = corre('ROJO', {}, { contencionAt: new Date(gt(NOCHE) - 10 * 60000).toISOString() });
  ok(nada(k) && k.avisos.length === 1 && /SIN ATENDER/.test(k.avisos[0].asunto) && Date.parse(k.f.est.proximo) === gt(NOCHE) + 5 * 60000, '174 · ROJO · a los 10 min avisa al respaldo y vuelve a los 15');
  k = corre('ROJO', { cfg: { EMERGENCIA_MIN: 0 } }); ok(nada(k) && k.avisos.length === 1, '174 · con el envío apagado en Ajustes no sale');
}
{ const X = caja({}).X, ap = (x) => X.aplicaEmergencia_(Object.assign({}, ESTRELLA, { hoy: '2026-11-03', acceso: 'apartamento' }, x));
  ok(ap({}) && !ap({ acceso: 'edificio' }) && !ap({ acceso: true }) && !ap({ reservaConfirmada: false }) && !ap({ hoy: '2026-10-30' }), '174 · solo la puerta del apartamento, reserva confirmada y en sus fechas');
  ok(X.reservaEstadoOk_('accepted') && X.reservaEstadoOk_('Confirmed') && !X.reservaEstadoOk_('not_accepted') && !X.reservaEstadoOk_('not accepted') && !X.reservaEstadoOk_('') && !X.reservaEstadoOk_('checkpoint') && /reservaConfirmada: reservaEstadoOk_\(estado\)/.test(COD) && !/some\(x => estado\.indexOf\(x\)/.test(COD), '174 · «not_accepted» no cuenta como confirmada en ninguna parte del turno');
  const env = (k, c) => PLANTILLA[k].replace('{{CODIGO_RESERVA}}', c);
  ok(Object.keys(PLANTILLA).every((k) => X.esContencion_(env(k, 'HM5TWHD8KK'))) && !X.esContencion_('Gracias por avisarnos.') && !X.esContencion_(env('ACCESO_FORM_ES', 'HM5TWHD8KK') + ' Ya va Gabriel con la llave.'), '174 · la contención de acceso se reconoce con el código de la reserva puesto; lo que agrega una persona, no');
  ok(X.emergenciaAutorSolo_('ALMA · early check-in') && X.emergenciaAutorSolo_('Alma (gestión)') && X.emergenciaAutorSolo_('Ana · programado') && !X.emergenciaAutorSolo_('ALMA · pedido de Ana') && !X.emergenciaAutorSolo_('Gabriel'), '174 · quién es Alma sola y quién una persona');
}

/* Completa: procesarTurno_ con acceso «apartamento» hasta el envío, sobre una hoja de mentira y con dos mensajes. */
function mesa(inicio, op) { const CAB = vm.runInNewContext('[' + /const COLA_HEADERS = \[([\s\S]*?)\];/.exec(COD)[1] + ']'), hoja = [CAB.slice()];
  const sh = { getLastRow: () => hoja.length, getRange: (r, c, n, m) => ({ getValues: () => hoja.slice(r - 1, r - 1 + (n || 1)).map((v) => v.slice(c - 1, c - 1 + (m || 1))), setValue: (v) => { hoja[r - 1][c - 1] = v; } }) };
  const hilo = [], k = caja(Object.assign(op || {}, { hilos: { [RID]: hilo } })), X = k.X; k.op = op || {}; X.C = {}; CAB.forEach((h, i) => { X.C[h] = i; }); X.COLA_HEADERS = CAB;
  const envia = X.enviarCanal_; X.enviarCanal_ = (d, texto) => { const fa = k.op && k.op.falla; if (!(fa >= 400 && fa !== 429)) hilo.push({ tipo: 'host', texto, created: new Date(AHORA).toISOString(), fuente: 'public_api' }); return envia(d, texto); };
  X.set_ = (s, f, c) => Object.keys(c).forEach((q) => { f.v[X.C[q]] = c[q]; s.getRange(f.fila, X.C[q] + 1).setValue(c[q]); });
  const rojos = []; ['pasoIni_', 'paso_', 'observar_', 'espaciadoAplica_', 'redesDelicado_', 'direccionHuesped_', 'despedida_', 'reporteDanoEpi_', 'registroDichoAplica_', 'holaAccesoAplica_'].forEach((n) => { X[n] = () => null; });
  Object.assign(X, { USO_REF_: '', USO_DET_: '', PASO_NIVEL_: {}, SpreadsheetApp: { flush() {} }, avisarRojo_: (c, a, t, sinWa) => rojos.push({ a, sinWa: !!sinWa }), pausarProgramados_: () => '', contencion_: () => 'Ya avisé al equipo y te escriben por aquí.',
    clasificar_: (c) => ({ nivel: 'ROJO', razon: 'no puede entrar', acceso: c.puertaDe || 'apartamento' }),
    contexto_: (id, h, modo) => Object.assign({}, ESTRELLA, { modo, hoy: fmt(AHORA, '', 'yyyy-MM-dd'), equipoActivo: X.equipoActivo_(h, ESTRELLA.codigo), formStatus: 'pendiente', fotos: [], texto: h.filter((m) => m.tipo === 'guest').pop().texto, contencionReciente: h.some((m) => m.tipo !== 'guest' && X.esContencion_(m.texto) && AHORA - Date.parse(m.created) < 6 * 3600000) }) });
  const llega = (texto) => { hilo.push({ tipo: 'guest', texto, created: new Date(AHORA).toISOString() }); const v = CAB.map(() => ''); v[X.C.recibido] = new Date(AHORA).toISOString(); v[X.C.reservation_id] = RID; v[X.C.huesped] = 'Estrella'; v[X.C.estado] = 'pendiente'; hoja.push(v);
    const f = { fila: hoja.length, v: v.slice() }; X.procesarTurno_(sh, [f], { toggle: 'ON', modo: 'AUTO' }, new Date(AHORA)); };
  const pasa = () => hoja.forEach((v, i) => { const e = v[X.C.estado], fn = { esperando_rojo: 'verificarRojo_', esperando_codigo: 'verificarCodigo_' }[e]; if (i && fn && Date.parse(v[X.C.proximo]) <= AHORA) X[fn](sh, { fila: i + 1, v: v.slice() });
    else if (i && e === 'pendiente' && Date.parse(v[X.C.proximo]) <= AHORA) X.procesarTurno_(sh, [{ fila: i + 1, v: v.slice() }], { toggle: 'ON', modo: 'AUTO' }, new Date(AHORA)); });
  /* El Hub de verdad (hubResponder_ y hubResponderWa_): solo la red y el registro son de mentira. */
  /* solicitudFrena_ lee la reserva y aquí esa lectura dispara otro envío (alPedir): su prueba es sin-revision.js. */
  Object.assign(X, { solicitudFrena_: () => false, FINALES: vm.runInNewContext(/\nconst FINALES = ([^;]*);/.exec(COD)[1]), hoja_: () => sh, adjLeer_: () => ({ ok: true, items: [] }), hospEnviarMensaje_: (id, texto) => { hilo.push({ tipo: 'host', texto, created: new Date(AHORA).toISOString(), fuente: 'public_api' }); return { ok: true }; },
    waResponder_: (n, texto, id, autor) => { hilo.push({ tipo: 'host', canal: 'whatsapp', nombre: autor, texto, created: new Date(AHORA).toISOString() }); return { ok: true }; }, hubDespuesEncolar_() {}, promesasCumplir_() {}, decisionAlResponder_() {}, preContexto_: () => ({}), waHilo_: () => [], telsReserva_: () => [] });
  /* El registro (ALMA_LOG) es de mentira; quien lo lee (textosAlma_) y quien decide si el huésped espera (turnoPendiente_), los de verdad. */
  const reg = [], anota = X.log_; X.log_ = (d, t, ac) => { reg.push({ codigo: d.codigo || '', respuesta: String(t || ''), accion: ac || '' }); return anota(d, t, ac); };
  X.CFG.TAB_LOG = 'ALMA_LOG'; X.leerTabla_ = (h) => (h === 'ALMA_LOG' ? reg : []); X.hubDespuesEncolar_ = (id, t, q) => X.log_(ESTRELLA, t, 'ENVIADO por el equipo desde el hub · ' + q);
  vm.runInContext(['hubResponder_', 'hubResponderWa_', 'equipoActivo_', 'textosAlma_', 'turnoPendiente_', 'autoResuelve_'].map(sacar).join('\n'), X);
  const T0 = gt(inicio), a = (m) => { AHORA = T0 + m * 60000; pasa(); }, est = () => hoja.slice(1).map((v) => v[X.C.estado]); AHORA = T0;
  return { k, X, hilo, rojos, llega, pasa, a, est, nota: (n) => hoja[n][X.C.nota], op: k.op };
}
{ const { k, rojos, llega, a, est } = mesa('2026-11-03 21:00');
  llega('No puedo abrir la puerta del apartamento');
  ok(k.guest.length === 1 && /registro de llegada/.test(k.guest[0].texto) && est()[0] === 'esperando_rojo', '174 · completa · minuto 0: pide el registro, avisa al equipo y empieza la espera');
  a(4); llega('Hola? sigo afuera');
  ok(k.guest.length === 1 && est().join() === 'esperando_rojo,escalado' && rojos[1].sinWa, '174 · completa · minuto 4: otro mensaje no repite la contención ni abre otra espera');
  a(10); a(14.8); ok(k.guest.length === 1 && k.avisos.length === 1 && /SIN ATENDER/.test(k.avisos[0].asunto), '174 · completa · minuto 10: avisa al respaldo; el código todavía no');
  a(15); ok(k.guest.length === 2 && /5050/.test(k.guest[1].texto), '174 · completa · minuto 15 del primer mensaje: sale el código, el reloj no se reinició');
  a(20); llega('gracias, voy a probar'); a(29); ok(k.guest.length === 2, '174 · completa · no sale otro');
  a(30); ok(k.guest.length === 2 && k.avisos.some((x) => /confirma que pudo entrar/.test(x.texto)), '174 · completa · minuto 30: nadie contestó, avisa');
  a(36); ok(k.guest.length === 2, '174 · completa · el mensaje de después abre su espera, pero no gasta otro código');
}
/* Seguridad, ronda 2 · 1: pide su código a las 14:31 de su llegada. */
{ const espera = (op) => { const m = mesa('2026-10-31 14:31', op); m.llega('estoy en la puerta, cuál es el código?'); m.a(6); m.a(15); return m; }, cod = (m) => m.k.guest.filter((g) => /5050/.test(g.texto)).length;
  let m = espera({}); ok(!cod(m) && m.est().join() === 'esperando_codigo' && m.k.avisos.some((x) => /hora de entrada/.test(x.texto)), '174 · 14:31 · a las 14:46 avisa que todavía no es su hora y la espera sigue');
  m.a(20); m.llega('hola? sigo sin código'); ok(m.est().join() === 'esperando_codigo,escalado', '174 · 14:31 · otro mensaje mientras espera no abre otra');
  m.a(28.9); ok(!cod(m), '174 · 14:31 · a las 14:59 todavía no'); m.a(29); ok(cod(m) === 1, '174 · 14:31 · a las 15:00 sale solo');
  m.a(39); m.llega('sigo sin código'); m.a(44); m.a(60); m.a(80); ok(cod(m) === 1 && m.k.avisos.some((x) => /confirma que pudo entrar/i.test(x.texto)), '174 · 14:31 · a las 15:10 escribe otra vez: no sale otro, pero una persona se entera');
  /* A las 15:00 algo falla y a las 15:10 vuelve a escribir: empieza otra espera aunque la marca «aviso» siga puesta. */
  const hosp = { code: 0, json: null };
  [['Hospitable no responde', (o) => { o.hosp = hosp; }, (o) => { delete o.hosp; }, 1], ['el envío se rechaza', (o) => { o.falla = 422; }, (o) => { delete o.falla; }, 1], ['el envío no contesta', (o) => { o.falla = 0; }, (o) => { delete o.falla; }, 0],
    ['un falso «ya entró»', (o, x) => { x.hilo.push(H('guest', 'ya pude abrir', 0)); }, () => {}, 1]].forEach(([q, pon, quita, sale]) => {
    m = espera({}); AHORA = gt('2026-10-31 14:58'); pon(m.op, m); m.a(29); quita(m.op); const antes = cod(m), av = m.k.avisos.length;
    ok(m.est()[0] === 'escalado', '174 · 15:00 · ' + q + ': se cierra y avisa');
    m.a(39); m.llega('sigo sin código, cuál es?'); ok(m.est()[1] === 'esperando_codigo' && m.k.avisos.length > av, '174 · 15:10 · ' + q + ': su mensaje abre otra espera y avisa');
    const dos = m.k.avisos.length; m.a(45); ok(m.est()[1] === 'esperando_codigo' && m.k.avisos.length === dos, '174 · 15:16 · ' + q + ': la marca de aviso no la cierra ni repite el aviso');
    m.a(54); ok(cod(m) - antes === sale && m.k.avisos.length > dos, '174 · 15:25 · ' + q + (sale ? ': sale el código' : ': no sale otro (pudo haber salido) y avisa')); });
  m = espera({}); m.a(16); m.hilo.push(H('host', 'Voy para allá', 0, { fuente: 'platform' })); m.a(29); m.a(39); m.llega('sigo sin código'); ok(!cod(m) && m.est().join() === 'escalado,pendiente', '174 · 14:31 · una persona contestó hace 23 min: su mensaje espera a que termine esa ventana');
  m.a(47); ok(m.est()[1] === 'esperando_codigo', '174 · 14:31 · al terminar la ventana abre otra espera'); m.a(53); m.a(62); ok(cod(m) === 1, '174 · 14:31 · y 15 min después sale el código');
  /* Llega a las 9:00: por ROJO, con otro mensaje a media mañana cuando la contención ya no es reciente. */
  m = mesa('2026-10-31 09:00'); m.llega('No puedo abrir la puerta del apartamento'); m.a(10); m.a(15); ok(m.est().join() === 'esperando_rojo' && !cod(m), '174 · 9:00 · avisa y espera');
  const ctx0 = m.X.contexto_; m.X.contexto_ = (...z) => Object.assign(ctx0(...z), { contencionReciente: false }); m.a(120); m.llega('sigo afuera'); m.a(135); ok(!cod(m), '174 · 11:15 · otro ROJO no adelanta el código');
  m.a(359); ok(!cod(m), '174 · 14:59 · todavía no'); m.a(360); m.a(361); m.a(376); ok(cod(m) === 1 && !m.k.avisos.some((x) => /ya se le envió uno/.test(x.texto)), '174 · 15:00 · sale uno solo, y una sola espera lo cuenta');
}
/* Seguridad, ronda 2 · 2: alguien contesta desde el Hub mientras la cola corre con su copia vieja. Corre hubResponder_ de verdad. */
{ const RT = { ROJO: 'No puedo abrir la puerta del apartamento', 'CÓDIGO': 'estoy en la puerta, cuál es el código?' }, cod = (m) => m.k.guest.filter((g) => /5050/.test(g.texto)).length;
  Object.keys(RT).forEach((r0) => {
    [['por la plataforma', (m) => m.X.hubResponder_(RID, 'Voy para allá', 'Gabriel', 'plataforma')], ['por WhatsApp', (m) => m.X.hubResponderWa_(RID, 'Voy para allá', 'Gabriel', '50255550100')]].forEach(([por, manda]) => {
      const m = mesa('2026-11-03 21:00', {}); m.llega(RT[r0]); m.a(6); m.a(10); const av = m.k.avisos.length;
      m.op.alPedir = () => { m.op.alPedir = null; const r = manda(m); if (!r.ok) throw new Error(r.error); }; m.a(15);
      ok(!m.op.alPedir && !cod(m) && m.est().join() === 'respondido' && m.k.avisos.length === av && !Object.keys(m.k.marcas).some((x) => m.k.marcas[x]), '174 · ' + r0 + ' · una persona contesta ' + por + ' mientras se comprueba la reserva: no sale, no pisa el estado y no gasta la marca');
    });
    /* Contesta una persona en el minuto p y el huésped sigue afuera en el g: la respuesta cierra ESA espera, no la siguiente. */
    [['por la plataforma', (m) => m.X.hubResponder_(RID, 'Voy para allá', 'Gabriel', 'plataforma')], ['por WhatsApp', (m) => m.X.hubResponderWa_(RID, 'Voy para allá', 'Gabriel', '50255550100')]].forEach(([por, manda]) => ['CÓDIGO', 'ROJO'].forEach((r1) => [[4, 34, 34], [4, 50, 50], [10, 50, 50], [4, 20, 35]].forEach(([p, g, fin]) => { const abre = fin === 35 && por === 'por la plataforma' ? 32 : fin;   // por la plataforma lo sabe la marca (28 min); por WhatsApp, equipoActivo_ (30 y uno más)
      const m = mesa('2026-11-03 21:00', {}), corre = (a, b) => { for (let i = a; i <= b; i++) m.a(i); }, n = '174 · ' + r0 + ' → ' + r1 + ' · ' + por + ' · ' + p + ' → ' + g; m.llega(RT[r0]); corre(1, p); manda(m); corre(p + 1, g); const av = m.k.avisos.length + m.rojos.length;
      m.llega(r1 === 'ROJO' ? 'sigo afuera, no abre la puerta' : 'sigo afuera, cuál es el código?'); corre(g + 1, abre); const f = m.est()[1];
      ok(m.est()[0] === 'respondido' && f === (r1 === 'ROJO' ? 'esperando_rojo' : 'esperando_codigo') && m.k.avisos.length + m.rojos.length > av && !cod(m), n + ': al ' + abre + ' abre otra espera y avisa' + (f ? '' : JSON.stringify(m.est())));
      corre(abre + 1, abre + 14); const antes = cod(m); corre(abre + 15, abre + 16); ok(!antes && cod(m) === 1, n + ': 15 min después sale el código'); })));
    /* Insiste mientras la persona del Hub le contesta: con el registro de verdad, equipoActivo_ lo toma como de Alma y el código salía a los 21. */
    [['ROJO', false], ['ROJO', true], ['CÓDIGO', false]].forEach(([r1, sinCont]) => { const m = mesa('2026-11-03 21:00', {}), corre = (a, b) => { for (let i = a; i <= b; i++) m.a(i); }, n = '174 · ' + r0 + ' → ' + r1 + (sinCont ? ' sin contención reciente' : '') + ' · contesta el 4, insiste el 6'; m.llega(RT[r0]); corre(1, 4); m.X.hubResponder_(RID, 'Voy para allá', 'Gabriel', 'plataforma'); corre(5, 5); AHORA += 60000;
      if (sinCont) { const c0 = m.X.contexto_; m.X.contexto_ = (...z) => Object.assign(c0(...z), { contencionReciente: false }); }
      const av = m.rojos.length, g = m.k.guest.length; m.llega(r1 === 'ROJO' ? 'sigo afuera, no abre la puerta' : 'sigo afuera, cuál es el código?');
      ok(m.est()[1] === 'pendiente' && m.k.guest.length === g && (r1 !== 'ROJO' || (m.rojos.length === av + 1 && m.rojos[av].sinWa === !sinCont)), n + ': avisa al equipo y su espera no empieza todavía');
      corre(7, 31); ok(!cod(m), n + ': a los 21 no sale'); corre(32, 46); const antes = cod(m); corre(47, 50); ok(!antes && cod(m) === 1, n + ': sale 15 min después de terminar la ventana de esa persona'); });
    { const m = mesa('2026-11-03 21:00', { epi: '5050' }); m.llega(RT[r0]); for (let i = 1; i <= 15; i++) m.a(i); const uno = cod(m), av = m.rojos.length; AHORA += 120000; m.llega('el código no abre');
      ok(uno === 1 && !m.X.equipoActivo_(m.hilo, ESTRELLA.codigo) && m.est()[1] !== 'pendiente' && m.rojos.length === av + 1, '174 · ' + r0 + ' · el código que mandó Alma no es una persona: «el código no abre» se atiende en el momento'); }
    /* El mensaje de la persona todavía no está en el hilo: la marca lo sabe y el turno espera, no se pierde. */
    { const m = mesa('2026-11-03 21:00', {}); m.llega(RT['CÓDIGO']); m.a(4); m.X.hubResponder_(RID, 'Voy', 'Gabriel', 'plataforma'); m.hilo.pop(); m.a(10); m.llega('cuál es el código?'); const e = m.est()[1]; m.a(32); ok(e === 'pendiente' && m.est()[1] === 'esperando_codigo', '174 · la marca del equipo vale 28 min y el mensaje del huésped se revisa al terminar'); }
    /* 429: un intento más, comprobando todo otra vez. */
    { const va = (pon) => { const m = mesa('2026-11-03 21:00', {}); m.llega(RT[r0]); m.a(6); m.a(10); m.op.falla = 429; const av = m.k.avisos.length; m.a(15); const uno = cod(m) === 1 && m.k.avisos.length === av && /^esperando/.test(m.est()[0]) && !m.k.marcas['emerg_' + RID]; pon(m); const n = cod(m), b = m.k.avisos.length; m.a(16); return { m, uno, mas: cod(m) - n, av: m.k.avisos.slice(b) }; };
      const quita = (m) => m.hilo.splice(m.hilo.findIndex((x) => /5050/.test(x.texto)), 1), T4 = '174 · ' + r0 + ' · 429 · ';
      let v = va((m) => { quita(m); delete m.op.falla; }); ok(v.uno && v.mas === 1 && /enviado/.test(v.av[0].asunto), T4 + 'lo intenta otra vez al minuto siguiente y sale');
      v = va(quita); ok(v.mas === 1 && /no salió/.test(v.av[0].asunto) && !v.m.k.marcas['emerg_' + RID], T4 + 'si vuelve a pasar, avisa que no salió'); v.m.a(17); v.m.a(20); ok(cod(v.m) === 2, T4 + 'y no hay un tercer intento');
      v = va((m) => { quita(m); delete m.op.falla; m.op.reserva = { status: 'cancelled' }; }); ok(v.mas === 0 && /ya no está confirmada/.test(v.av[0].texto), T4 + 'vuelve a comprobar la reserva');
      v = va((m) => { delete m.op.falla; m.op.epi = '5050'; }); ok(v.mas === 0 && /enviado/.test(v.av[0].asunto) && /^enviado/.test(v.m.k.marcas['emerg_' + RID]), T4 + 'si ya está en la conversación, sí salió: no lo repite'); }
    let m = mesa('2026-11-03 21:00', {}); m.llega(RT[r0]); m.a(6); m.a(10); const lee = m.X.hiloConv_; m.X.hiloConv_ = (id) => { const r = { code: 0, hilo: [] }; m.X.hiloConv_ = lee; m.X.hubResponder_(RID, 'Voy', 'Gabriel', 'plataforma'); return r; };
    m.a(15); ok(!cod(m) && m.est().join() === 'respondido', '174 · ' + r0 + ' · contesta mientras se lee el hilo: tampoco pisa el estado');
    m = mesa('2026-11-03 21:00', {}); m.llega(RT[r0]); m.a(6); m.a(10); m.op.alPedir = () => { m.X.hubResponder_(RID, 'Seguimos en eso', 'Alma (rutina de cada hora)', 'plataforma'); }; m.a(15);
    ok(cod(m) === 1, '174 · ' + r0 + ' · lo que Alma manda sola desde el Hub no cierra la espera'); }); }
/* Seguridad, ronda 2 · 4: el código de la casa pedido otra vez. */
{ const pide = (texto, x, cuando, o) => { AHORA = gt(cuando); const k = caja(Object.assign({ epi: '5050' }, o)), h = [H('host', texto, 600, { fuente: 'public_api' })], ctx = ctxPide('me pueden enviar el código otra vez?', Object.assign({ hoy: cuando.slice(0, 10) }, x)), v = k.X.codigoReenvioAplica_(ctx, h); if (v) k.X.codigoReenviar_({}, { fila: 2 }, [], ctx, v); return Object.assign(k, { v }); };
  const TEMP = 'Código temporal de acceso: 5050', no = (k, rx) => k.v && nada(k) && avisa(k, rx) && !/5050/.test(k.avisos[0].texto) && !k.logs.some((l) => /emergencia|^ENVIADO/i.test(l)) && k.estados.some((e) => e.estado === 'escalado'), si = (k) => k.guest.length === 1 && /5050/.test(k.guest[0].texto);
  ok(si(pide(TEMP, {}, '2026-11-08 10:59')) && no(pide(TEMP, {}, '2026-11-08 11:00'), /ya terminó/), '174 · otra vez el de la casa: hasta las 10:59 de su salida; a las 11:00 avisa');
  ok(si(pide(TEMP, { canal: 'whatsapp', wa: '50255550100' }, '2026-11-07 10:00')) && no(pide(TEMP, { canal: 'whatsapp', wa: '50255550199' }, '2026-11-07 10:00'), /no es el del titular/), '174 · otra vez el de la casa por WhatsApp: solo al titular');
  ok(no(pide('Tu código es 5050', {}, '2026-11-08 11:00'), /ya terminó/), '174 · el de la casa mandado a mano por el equipo: la misma regla');
  AHORA = gt('2026-11-07 17:44'); const k = caja({}), c = ctxPide('me pasas el código otra vez?', { canal: 'whatsapp', wa: '50255550199' }), v = k.X.codigoReenvioAplica_(c, hiloCon(PIN_E)); k.X.codigoReenviar_({}, { fila: 2 }, [], c, v); ok(k.guest.length === 1 && k.guest[0].texto.indexOf(PIN) > 0 && !k.pedidas.length, '174 · su PIN de igloohome se repite igual que antes');
}
{ /* La contención fue por otra cosa: al decir que no puede entrar, la espera del código sí empieza. */
  AHORA = gt(NOCHE); const k = caja({}), f = { fila: 3, v: [] }, sh = { getLastRow: () => 1 }; Object.assign(k.X, { C: { estado: 0, datos: 1, reservation_id: 2 }, avisarRojo_() {}, pausarProgramados_: () => '', contencion_: () => 'x' });
  const ctx = (x) => Object.assign({}, ESTRELLA, { hoy: '2026-11-03', acceso: 'apartamento', texto: 'No puedo entrar', contencionReciente: true, formStatus: 'completo' }, x);
  k.X.manejarRojo_(sh, f, [], ctx()); ok(f.est.estado === 'esperando_rojo' && Date.parse(f.est.proximo) === gt(NOCHE) + 15 * 60000 && nada(k), '174 · contención reciente sin espera abierta: no se repite el mensaje y empiezan los 15 min');
  const g = { fila: 4, v: [] }; k.X.manejarRojo_(sh, g, [], ctx({ acceso: 'edificio' })); ok(g.est.estado === 'escalado', '174 · la puerta del edificio no abre esa espera');
}

/* La puerta es una: ninguna otra función manda un código sola. */
{ const quien = (rx) => { const out = []; fs.readdirSync(DIR).filter((f) => /\.js$/.test(f)).forEach((f) => { let fn = ''; leer(f).split('\n').forEach((l) => { const m = /^(?:async )?function (\w+)\(/.exec(l); if (m) fn = m[1];
    if (rx.test(l.replace(/^(?:async )?function \w+\(/, '').replace(/\/\*.*?\*\/|\/\/ .*$/g, '')) && !/^\s*(\*|\/\*)/.test(l)) out.push(f + ':' + fn); }); }); return [...new Set(out)].sort().join(); };
  const uno = (rx, debe, m) => { const v = quien(rx); ok(v === debe, '174 · ' + m + (v === debe ? '' : ' → se usa en ' + v + '. Un código solo sale por emergenciaEnviar_ (apps-script/codigoemergencia.js, Decisión 174).')); };
  uno(/\bmensajeEmergencia_\b/, 'codigoemergencia.js:emergenciaEnviar_', 'el mensaje de emergencia solo lo arma la puerta');
  uno(/\bcodigoEmergencia_\b(?!:)/, 'codigoemergencia.js:emergenciaEnviar_', 'solo la puerta busca el código de emergencia');
  uno(/['"`]EMERGENCIA_(ES|EN|['"`])/, 'Código.js:mensajeEmergencia_', 'nadie más lee la plantilla de emergencia');
  uno(/\bcodigoReenvioTexto_\b/, 'codigoaviso.js:codigoReenviar_,codigoemergencia.js:emergenciaEnviar_', 'el reenvío sale por la puerta o cuando el huésped pide su código');
  uno(/\bcodigoReenviar_\b/, 'Código.js:procesarTurno_', 'la respuesta directa solo se usa en el turno del huésped');
  uno(/\bemergenciaEnviar_\b(?!:| marca:| es la)/, 'codigoemergencia.js:emergenciaResolver_', 'a la puerta se llega por un solo camino');
  ok(!/enviarCanal_|hosp_\(|waEnviar_|waResponder_/.test(sacar('verificarRojo_') + sacar('verificarCodigo_')), '174 · las dos rutas no mandan nada por su cuenta');
  ok(/ctx\.acceso = cls\.acceso \|\| false;/.test(COD) && !/ctx\.acceso = !!/.test(COD), '174 · el turno guarda qué puerta es (un sí/no apagaba el código de emergencia)');
}

/* El correo del aviso: cada asunto de este tema, con su tipo. */
{ const X = {}; vm.createContext(X); vm.runInContext(sacar('tipoCorreo_'), X); const TIPOS = vm.runInNewContext('(' + /\nconst TIPOS_CORREO_ = (\{[\s\S]*?\n\});/.exec(COD)[1] + ')');
  const debe = { 'un huésped llega hoy sin su PIN': 'urgente', 'huésped sin poder entrar': 'urgente', 'el huésped sigue sin su código': 'urgente', 'el código no salió': 'urgente', 'revisa si el código salió': 'urgente', 'pide el código otra vez': 'urgente', 'no pude reenviar el código': 'urgente', 'sin atender': 'sin_atender', 'código de emergencia enviado': 'codigo', 'código reenviado': 'aviso', 'confirma que el huésped entró': 'aviso', 'el huésped no tiene su código': 'aviso' };
  Object.keys(debe).forEach((a) => ok(X.tipoCorreo_('🔑 ALMA · ' + a + ' · Z10') === debe[a] && !!TIPOS[debe[a]], '174 · correo «' + a + '» → ' + debe[a]));
  const hay = new Set(); [leer('codigoemergencia.js'), leer('codigoaviso.js'), sacar('manejarCodigo_'), sacar('verificarCodigo_')].forEach((t) => (t.match(/'🔑(?:🔴)? ALMA · [^']+? · '/g) || []).forEach((s) => hay.add(s.replace(/^'🔑(?:🔴)? ALMA · | · '$/g, ''))));
  const falta = [...hay].filter((a) => !debe[a]); ok(hay.size >= 10 && !falta.length, '174 · todo asunto del código tiene su tipo de correo probado' + (falta.length ? ' → falta: ' + falta.join(' · ') : '')); }

/* ═════════ 219 · llega hoy y no tiene su PIN (pinfalta.js). Reservas inventadas. ═════════ */
{ const hoy = '2026-11-07', PF = 'Z10 - Prueba - 101', res = (x) => Object.assign(R('HMPRUEBA01', 'Ana', 'Prueba', PF, hoy, '2026-11-09'), x), RID = 'uuid-HMPRUEBA01';
  const con = (o, ficha) => { o = Object.assign({ reservas: [res()], hilos: {}, reserva: { check_in: hoy + 'T15:00:00-06:00' } }, o); const k = caja(o); k.o = o; k.criticos = []; const av = k.X.avisarAdmins_; k.X.avisarAdmins_ = (a, t, c, conv) => { k.criticos.push([c, conv]); av(a, t); }; k.X.fichaJson_ = () => ({ j: ficha === undefined ? { lock: 'smart', smartBrand: 'Igloohome' } : ficha }); return k; };
  const pin = (k, h) => { AHORA = gt(hoy + ' ' + h); delete k.cache.pinf_rev; k.X.pinFaltaRevisar_(); };
  let k = con(); pin(k, '07:30'); ok(!k.avisos.length && !k.props.PIN_FALTA, '219 · antes de las 8:00 no mira');
  pin(k, '16:00'); ok(!k.avisos.length, '219 · recién vista sin PIN: espera 20 min (el automático tarda)');
  pin(k, '16:21'); ok(k.avisos.length === 1 && /un huésped llega hoy sin su PIN/.test(k.avisos[0].asunto) && /HMPRUEBA01/.test(k.avisos[0].texto) && k.criticos[0][0] === true && k.criticos[0][1] === RID, '219 · sigue sin PIN: avisa al equipo ya, por la vía de siempre y con su conversación');
  pin(k, '16:40'); ok(k.avisos.length === 1, '219 · no repite'); pin(k, '17:10'); pin(k, '18:30'); pin(k, '20:00'); ok(k.avisos.length === 2 && /recordatorio/.test(k.avisos[1].asunto), '219 · un recordatorio a los 45 min y ninguno más');
  ok(!k.guest.length && !k.avisos.some((a) => /\d{4,10}#?(?!\d)/.test(a.texto.replace('HMPRUEBA01', ''))), '219 · al huésped no le sale nada y el aviso no lleva ningún código');
  k = con(); pin(k, '16:00'); k.o.hilos[RID] = hiloCon(igloo('Ana Prueba', PF, '07 Nov 2026', '09 Nov 2026', PIN)); pin(k, '16:21'); ok(!k.avisos.length, '219 · si el PIN llegó en esos 20 min, nada');
  k = con({ hilos: { [RID]: [{ tipo: 'host', auto: false, texto: 'Tu código es 445566', created: '2026-11-07T20:00:00Z' }] } }); pin(k, '16:00'); pin(k, '16:30'); ok(!k.avisos.length, '219 · un código que mandó el equipo a mano también cuenta');
  k = con({}, { lock: 'key' }); pin(k, '16:00'); pin(k, '16:30'); ok(!k.avisos.length, '219 · un apartamento con llave no espera un PIN');
  k = con({}, { lock: 'smart', smartBrand: 'Nuki' }); pin(k, '16:00'); pin(k, '16:30'); ok(!k.avisos.length, '219 · ni uno con otra cerradura');
  k = con({}, null); pin(k, '16:00'); pin(k, '16:30'); ok(k.avisos.length === 1, '219 · sin ficha no se sabe: avisa');
  k = con({ reservas: [res({ reservation_status: 'cancelled' }), res({ code: 'HMPRUEBA02', checkin_date: '2026-11-08' })] }); pin(k, '16:00'); pin(k, '16:30'); ok(!k.avisos.length, '219 · ni una cancelada ni la que llega mañana');
  k = con({ reserva: { reservation_status: { current: { category: 'cancelled' } }, check_in: hoy } }); pin(k, '16:00'); pin(k, '16:30'); ok(!k.avisos.length, '219 · la hoja la da por buena, pero Hospitable dice que se canceló: nada');
  k = con(); k.X.hiloConv_ = () => ({ code: 500 }); pin(k, '16:00'); ['16:21', '16:26', '16:31', '16:36', '16:41'].forEach((h) => pin(k, h)); ok(!k.avisos.length, '219 · si Hospitable falla un momento, espera'); pin(k, '16:46'); ok(k.avisos.length === 1 && /no pude leer su conversación/.test(k.avisos[0].texto), '219 · si no se pudo leer en media hora, lo dice');
  { k = con(); pin(k, '16:00'); const P = k.X.PropertiesService.getScriptProperties, orden = []; let roto = 1; k.X.PropertiesService.getScriptProperties = () => Object.assign({}, P(), { setProperty: (a, v) => { if (roto) throw new Error('lleno'); if (a === 'PIN_FALTA') orden.push('guarda ' + JSON.parse(v).HMPRUEBA01.n); P().setProperty(a, v); } });
    ['16:21', '16:26', '16:31', '16:36', '16:41'].forEach((h) => { try { pin(k, h); } catch (e) {} }); ok(!k.avisos.length, '219 · si no puede guardar la marca, no avisa (antes: un aviso cada 5 min sin tope): ' + k.avisos.length);
    roto = 0; const av = k.X.avisarAdmins_; k.X.avisarAdmins_ = (...a) => { orden.push('avisa'); av(...a); }; pin(k, '16:46'); ok(k.avisos.length === 1 && orden[0] === 'guarda 1' && orden[1] === 'avisa', '219 · cuando ya puede, guarda primero y avisa una vez: ' + orden.join(', ')); }
  { const corta = (veces, horas) => { k = con(); pin(k, '16:00'); const av = k.X.avisarAdmins_; let n = 0; k.X.avisarAdmins_ = (...a) => { if (n++ < veces) throw new Error('se cortó'); av(...a); }; horas.forEach((h) => pin(k, h)); return { n, avisos: k.avisos }; };
    let c = corta(1, ['16:21', '16:26']); ok(c.avisos.length === 1 && !/recordatorio/.test(c.avisos[0].asunto), '219 · si se corta entre guardar y avisar, lo reintenta a los 5 min y no a los 45: ' + c.avisos.length);
    c = corta(1, ['16:21', '16:26', '16:31', '16:40', '17:12', '17:17', '18:30', '20:00']); ok(c.n === 3 && c.avisos.length === 2 && /recordatorio/.test(c.avisos[1].asunto), '219 · y sigue habiendo tope: el reintento, un recordatorio y nada más: ' + c.n);
    c = corta(99, ['16:21', '16:26', '16:31', '16:36', '16:41', '16:46', '17:12', '17:17', '17:22', '18:30']); ok(c.n === 3, '219 · si se corta siempre, tampoco pasa de 3 intentos: ' + c.n); }
  k = con(); k.X.codigoAvisoMarcar_(RID, 'revision', 7200); pin(k, '16:00'); pin(k, '16:30'); ok(!k.avisos.length, '219 · si el huésped ya lo pidió, avisa esa revisión y no se duplica'); }

/* ═════════ Conexiones ═════════ */
ok(/try \{ pinFaltaRevisar_\(\); \}/.test(COD) && COD.indexOf('pinFaltaRevisar_();') < COD.indexOf("if (cupoPermite_('fondo'))"), 'procesarCola revisa los PIN que faltan fuera de lo que se pausa por cupo');
ok(/try \{ extensionRevisar_\(\); \}/.test(COD) && COD.indexOf('extensionRevisar_();') < COD.indexOf("if (cupoPermite_('fondo'))"), 'procesarCola revisa las extensiones fuera de lo que se pausa por cupo');
ok(COD.indexOf('extensionWaEntrante_(m, wa)') > 0 && COD.indexOf('extensionWaEntrante_(m, wa)') < COD.indexOf('decisionWaEntrante_(m, wa,'), 'el webhook de WhatsApp atiende el código de una extensión antes que los casos');
ok(COD.indexOf('codigoReenvioAplica_(ctx, hilo)') > 0 && COD.indexOf('codigoReenvioAplica_(ctx, hilo)') < COD.indexOf('if (codigoPendiente_(ctx, hilo))'), 'procesar revisa el código ya enviado antes de abrir la revisión del código pendiente');
ok(/primero dile que ya se le había enviado en un mensaje anterior, pero que con gusto se lo envías de nuevo/.test(fs.readFileSync(path.join(DIR, '..', 'playbooks', 'huespedes.json'), 'utf8')), 'la regla de códigos del redactor dice la frase de Juan');
process.exit(fallo);
