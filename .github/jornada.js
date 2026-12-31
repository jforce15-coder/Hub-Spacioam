/* La Jornada de Alma (apps-script/jornada.js, #1036; Juan, 25-nov-2026) con dobles: sin Google, internet ni IA. Revisa:
   1. la fase del día en la zona de cada administrador: Mañana · Hora pico (8 a 15 h de Guatemala) · Noche · Descanso
      (0 a 6 h de su zona); Juan en España a las 07:00, 16:00, 23:00 y 03:00, y alguien en Guatemala;
   2. el mood Urgencia solo con la lista fija de Juan (un huésped espera más de 15 min, una tarjeta de nivel 1, la llegada
      de hoy sin limpieza o sin código, un sistema caído, «esto es urgente»); lo demás no lo enciende; la limpieza de
      mañana sin código nunca; la que falta, sí (Juan, 5-dic-2026, #1329);
   3. la Conversación del día: ≤ 1 500 caracteres, con AHORA (mood · objetivo · ritmo · terminado), lo último de cada canal
      con «sin verificar», los temas de hoy y Con otros (nombre de pila, apartamento y estado; sin teléfonos ni correos);
      lo de otro día y lo de otro administrador no entra; quien no es el principal no ve lo personal ni los correos;
   4. la medición (jornada_medir): las interacciones por día, cuántas tenían otra antes dentro o fuera de los 60 min, el
      saludo genérico y cuántas arrancaron con la Conversación del día (la línea base: 0, porque antes no había marcas);
   6. lo lento de la Urgencia (tarjetas de nivel 1, la limpieza y el cupo) con copia, como la bandeja: en voz se usa la de
      respaldo (30 min) y la pasada la renueva; en voz el cupo sale solo de la caché (guardia 4-dic-2026, i_j_urg 8,3 s);
   5. los caminos: la voz, el chat, el Hub chico y Claudio la leen; Alma no abre retomando; «Tu agenda» cuenta hoy en la
      hora de Juan; la rutina de cada hora rehace el resumen (sin disparador nuevo); los robots existen; nada de esto va al
      prompt de la voz.
   node .github/jornada.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const H = 3600000, T = s => Date.parse(s);
const JUAN = { email: 'juan@prueba', nombre: 'Juan Prueba', principal: true, tels: ['50255550101'] }, ANA = { email: 'ana@prueba', nombre: 'Ana Prueba', principal: false, tels: ['50255550102'] };
/* formatDate de verdad para los patrones que usa (la zona importa: «hoy» es de cada quien). */
function formatDate(d, tz, pat) {
  const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'long' }).formatToParts(new Date(d)).forEach(x => { p[x.type] = x.value; });
  return String(pat).replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace(/\bH\b/, String(+p.hour)).replace(/\bmm\b/, p.minute).replace(/\bm\b/, String(+p.minute)).replace('EEEE', p.weekday).replace(/\bd\b/, String(+p.day)).replace('MMM', p.month);
}
function caja(o) {
  o = o || {};
  const props = Object.assign({}, o.props || {}), cache = {}, modelo = [];
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, Boolean, Infinity, Intl,
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(ctx._ahora); } static now() { return ctx._ahora; } static parse(s) { return Date.parse(s); } },
    _ahora: o.ahora || T('2026-11-25T15:00:00Z'),
    CFG: { TZ: 'America/Guatemala', MODELO_CLASIFICADOR: 'barato' },
    Utilities: { formatDate, base64Encode: b => Buffer.from(b).toString('base64'), computeDigest: (a, s) => Array.from(Buffer.from(String(s))), DigestAlgorithm: { MD5: 'md5' } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    calendarioZonaJuan_: () => 'Europe/Madrid', calendarioZona_: z => z, calendarioZonaNombre_: z => ({ 'Europe/Madrid': 'hora de España' })[z] || z,
    adminsOp_: () => [JUAN, ANA], adminPorEmail_: e => [JUAN, ANA].filter(a => a.email === e)[0] || null, chatPrincipal_: () => JUAN, esAdminPrincipal_: a => !!(a && a.principal),
    bandejaPersonas_: () => ({ personas: o.personas || [] }), pendFilas_: () => o.pends || [], pendVivo_: x => String(x.estado) === 'abierto', vigFiltrar_: (f, l) => l,
    CALLE_ORIGEN_URGENTE_: ['rojo', 'escalado', 'promesa'], cupoNivel_: () => ({ nivel: o.cupo || 'verde' }), cupoEsAgotado_: n => !!n && n.nivel === 'agotado', cupoFuncion_() {},
    opFilas_: email => (o.filas || []).filter(m => !email || m.usuario === email),
    temaFilas_: () => o.temas || [], temaNombre_: t => t.titulo, chatNorm_: s => String(s || '').toLowerCase(),
    claude_: (m, max, sys, usr) => { modelo.push(usr); return '· Hablaron de la limpieza del 1104 y quedó pedir la factura.'; },
    USO_REF_: '', hojaCrear_: () => ({ getLastRow: () => 1, getRange: () => ({ getDisplayValues: () => [] }), appendRow() {} })
  };
  vm.createContext(ctx); require('./privado-dobles')(ctx);   // la puerta de lo privado: aquí nada es privado (privado.js)
  const voz = leer('voz.js'), saca = n => { const i = voz.indexOf(n); if (i < 0) throw new Error('falta ' + n); return i; };
  /* Del contexto reciente (voz.js) se usan tal cual las líneas con «sin verificar» y el corte de 10 min. */
  vm.runInContext(voz.slice(saca('function ctxSaludoMin_('), saca('function contextoReciente_(')), ctx);
  vm.runInContext(leer('telefonobusca.js') + leer('jornada.js'), ctx);
  return { X: ctx, props, cache, modelo };
}
const fila = (ms, de, canal, texto, usuario, id) => ({ ts: new Date(ms).toISOString(), usuario: usuario || JUAN.email, nombre: 'Juan Prueba', de, canal, texto, acciones: [], id: id || 'op' + ms });

/* 1 · La fase del día */
{ const { X } = caja();
  const f = s => { X._ahora = T(s); return X.jornadaFase_(JUAN).fase; }, g = s => { X._ahora = T(s); return X.jornadaFase_(ANA).fase; };
  ok(f('2026-11-25T06:00:00Z') === 'manana' && f('2026-11-25T15:00:00Z') === 'pico' && f('2026-11-25T22:00:00Z') === 'noche' && f('2026-11-25T02:00:00Z') === 'descanso', '1 · Juan (España): 07:00 mañana · 16:00 hora pico · 23:00 noche · 03:00 descanso');
  ok(f('2026-11-25T05:30:00Z') === 'manana' && f('2026-11-25T13:59:00Z') === 'manana' && f('2026-11-25T20:59:00Z') === 'pico' && f('2026-11-25T21:01:00Z') === 'noche', '1 · la hora pico es 8 a 15 de Guatemala (15 a 22 en España)');
  ok(g('2026-11-25T13:00:00Z') === 'manana' && g('2026-11-25T16:00:00Z') === 'pico' && g('2026-11-25T23:00:00Z') === 'noche' && g('2026-11-25T08:00:00Z') === 'descanso', '1 · alguien en Guatemala: 07:00 mañana · 10:00 hora pico · 17:00 noche · 02:00 descanso');
  X._ahora = T('2026-11-25T15:05:00Z');
  ok(X.jornadaHoy_(JUAN, '2026-11-25 (miércoles 25 nov 09:05, hora de Guatemala') === '2026-11-25 (miércoles 25 nov 09:05, hora de Guatemala; 16:05 en España', '1 · la línea HOY del chat dice la hora de España y la de Guatemala');
  ok(X.jornadaZona_(ANA) === 'America/Guatemala' && X.jornadaZonaFijar_(ANA.email, 'Europe/Madrid').ok && X.jornadaZona_(ANA) === 'Europe/Madrid', '1 · cada administrador con su zona (robot jornada_zona; el correo no va en el código)');
}

/* 2 · Urgencia: solo la lista fija */
{ const base = { personas: [{ nombre: 'Marcela Prueba', carpeta: 'huesped', carril: 'toca', estado: 'nuevo', minutos: 10, prioridad: 2, razon: 'Sin respuesta', convs: [{ conv_id: 'res-1', propiedad: 'Edificio 1104' }], reserva: { propiedad: 'Edificio 1104', checkin: '2026-11-28' } }] };
  const u = o => { const c = caja(o); return c.X.jornadaUrgencias_(JUAN).map(x => x.por); };
  ok(u(base).length === 0, '2 · un huésped que espera 10 min no es urgencia');
  const b20 = JSON.parse(JSON.stringify(base)); b20.personas[0].minutos = 20;
  ok(u(b20).join() === 'espera', '2 · más de 15 min esperando sí');
  const b7h = JSON.parse(JSON.stringify(base)); b7h.personas[0].minutos = 7 * 60;
  ok(u(b7h).length === 0, '2 · una espera de más de 6 h ya no enciende Urgencia (Juan, 25-nov: A); sigue en La lista');
  ok(u({ pends: [{ id: 'p1', email: JUAN.email, tipo: 'atencion', estado: 'abierto', origen: 'escalado', titulo: 'Escalado', ts: Date.now() }] }).join() === 'nivel1', '2 · una tarjeta escalada (nivel 1) sí');
  ok(u({ pends: [{ id: 'p2', email: JUAN.email, tipo: 'atencion', estado: 'abierto', origen: 'segundo_plano', titulo: 'Normal', importancia: 3, ts: Date.now() }] }).length === 0, '2 · una tarjeta normal (aunque sea importante) no');
  ok(u({ pends: [{ id: 'p3', email: ANA.email, tipo: 'atencion', estado: 'abierto', origen: 'escalado', titulo: 'De Ana', ts: Date.now() }] }).length === 0, '2 · la de otro administrador no');
  const hoy = JSON.parse(JSON.stringify(base)); hoy.personas[0].reserva.checkin = '2026-11-25'; hoy.personas[0].razon = 'Falta el código de acceso';
  ok(u(hoy).join() === 'llegada', '2 · una llegada de hoy sin código (o sin limpieza) sí');
  ok(u({ cupo: 'agotado' }).join() === 'sistema', '2 · un sistema caído (el cupo de Google) sí');
  /* La limpieza de mañana sin código nunca es Urgencia; la que falta, sí (Juan, 5-dic-2026, #1329). Hoy es 25-nov en Guatemala. */
  const rs = (t, det, ts) => ({ id: 'rs' + t.length, email: JUAN.email, tipo: 'atencion', estado: 'abierto', origen: 'red_salidas', titulo: t, resumen: 'Z1 - Prueba - 101 (sin persona). Confírmalas en Programación de Epi.', detalle: det, ts: ts || T('2026-11-25T14:00:00Z') });
  ok(u({ pends: [rs('Mañana: 1 salida sin limpieza confirmada', 'Salidas del 2026-11-26: 4')] }).join() === 'limpieza', '2 · la limpieza que falta mañana (Red de salidas de las 19:00) sí es urgencia (Juan: «La limpieza, sí»)');
  ok(u({ pends: [rs('Mañana: falta el código de la limpieza', '')] }).length === 0, '2 · el código de la limpieza de mañana sin cargar no es urgencia; sin fecha, «Mañana» en el título basta');
  ok(u({ pends: [rs('Hoy: falta el código de la limpieza', 'Limpieza del 2026-11-25')] }).join() === 'limpieza', '2 · el de hoy sigue como antes');
  ok(u({ pends: [rs('Hoy: 1 salida sin limpieza confirmada', 'Salidas del 2026-11-25: 4')] }).join() === 'limpieza', '2 · la limpieza de hoy sí');
  ok(u({ pends: [rs('Mañana: 1 salida sin limpieza confirmada', '', T('2026-11-25T01:10:00Z'))] }).join() === 'limpieza', '2 · la de «mañana» que se creó ayer a las 19:00 ya es de hoy: sí');
  ok(u({ pends: [{ id: 'p4', email: JUAN.email, tipo: 'atencion', estado: 'abierto', origen: 'escalado', titulo: 'Limpieza sin código del 2026-11-26 en el 1104', ts: Date.now() }] }).length === 0, '2 · tampoco una tarjeta escalada de una limpieza sin código de mañana');
  ok(u({ pends: [{ id: 'p5', email: JUAN.email, tipo: 'atencion', estado: 'abierto', origen: 'escalado', titulo: 'El huésped del 2026-11-26 no tiene su código', ts: Date.now() }] }).join() === 'nivel1', '2 · lo escalado que no es una limpieza sigue igual');
  const c = caja(); ok(c.X.jornadaOir_(JUAN, 'oye, esto es urgente: el 703 no tiene agua') && c.X.jornadaUrgencias_(JUAN).map(x => x.por).join() === 'juan' && !c.X.jornadaOir_(JUAN, 'no es tan urgente, luego'), '2 · «esto es urgente» sí (y «no es tan urgente» no)');
  const a = c.X.jornadaAhora_(JUAN);
  ok(a.mood === 'urgencia' && /^AHORA: Urgencia \(en hora pico\) · objetivo: resolverla: lo que dijiste/.test(c.X.jornadaAhoraLinea_(a)) && /ritmo: .* · terminado: /.test(c.X.jornadaAhoraLinea_(a)), '2 · Urgencia le gana a la fase en AHORA (mood · objetivo · ritmo · terminado)');
}

/* 3 · La Conversación del día */
{ const ahora = T('2026-11-25T15:05:00Z');   // 16:05 en España
  const filas = [
    fila(T('2026-11-24T20:00:00Z'), 'yo', 'whatsapp', 'Esto es de ayer'),
    fila(T('2026-11-25T09:12:00Z'), 'yo', 'whatsapp', 'Escríbele a la huésped Jimena que su llegada es a las 3'),
    fila(T('2026-11-25T09:13:00Z'), 'alma', 'whatsapp', 'Le escribí a Marcela del 1104.'),
    fila(T('2026-11-25T12:40:00Z'), 'yo', 'calle', 'Revisa la limpieza del 1104'),
    fila(T('2026-11-25T12:41:00Z'), 'yo', 'hub', 'Lo de Ana no debe salir', ANA.email)
  ];
  const personas = [
    { nombre: 'Marcela Prueba', carpeta: 'huesped', carril: 'toca', estado: 'nuevo', minutos: 5, prioridad: 2, razon: 'Espera tu decisión', convs: [{ conv_id: 'res-1', propiedad: 'Edificio 1104' }], reserva: { propiedad: 'Edificio 1104', checkin: '2026-11-28' } },
    { nombre: '+502 5555 0199', carpeta: 'socio', carril: 'espera', estado: 'esperando', minutos: 0, prioridad: 4, convs: [{ conv_id: 'wa:50255550199' }] },
    { nombre: 'Mamá Prueba', carpeta: 'otro', carril: 'toca', estado: 'nuevo', minutos: 3, prioridad: 2, personal: true, convs: [{ conv_id: 'wa:50255550198' }] },
    { nombre: 'Proveedor Prueba', carpeta: 'proveedor', carril: 'alma', estado: 'esperando', minutos: 0, prioridad: 4, canales: ['correo'], convs: [{ conv_id: 'mail:x@prueba.test' }] }
  ];
  const c = caja({ ahora, filas, personas, temas: [{ admin: JUAN.email, estado: 'abierto', titulo: 'La limpieza del 1104', creado: T('2026-11-25T12:40:00Z'), actualizado: T('2026-11-25T12:40:00Z') }, { admin: JUAN.email, estado: 'abierto', titulo: 'Tema viejo', creado: T('2026-11-20T10:00:00Z'), actualizado: T('2026-11-20T10:00:00Z') }],
    props: {} });
  c.props['JOR_DIA_' + c.X.jornadaClave_(JUAN)] = JSON.stringify({ dia: '2026-11-25', t: T('2026-11-25T12:40:00Z'), h: T('2026-11-25T13:00:00Z'), hora: '14:00', r: '· Hablaron de la limpieza del 1104.' });
  const fi = c.X.jornadaFicha_(JUAN, {}), t = fi.texto;
  ok(t.length <= 1502 && /^\n\nCONVERSACIÓN DEL DÍA/.test(t), '3 · la ficha del día cabe en 1 500 caracteres (' + t.length + ')');
  ok(/AHORA: Hora pico · objetivo: .* · ritmo: .* · terminado: /.test(t) && /HORA: 16:05 en España \(su zona\) · 09:05 en Guatemala/.test(t), '3 · AHORA y la hora de Juan y la de Guatemala');
  ok(/RESUMEN DE HOY \(de las 14:00, sin verificar\)/.test(t) && /· Modo calle 13:40 · Juan \(sin verificar\): Revisa la limpieza/.test(t) && /· WhatsApp 10:13 · Alma: Le escribí/.test(t), '3 · el resumen vivo y lo último de cada canal, con su hora y «sin verificar»');
  ok(!/Esto es de ayer/.test(t) && !/Lo de Ana/.test(t), '3 · ni lo de ayer ni lo de otro administrador');
  ok(/TEMAS DE HOY: La limpieza del 1104\./.test(t) && !/Tema viejo/.test(t), '3 · los temas de hoy');
  ok(/CON OTROS .*Marcela \(Edificio 1104\) · espera tu sí, espera tu decisión/.test(t) && /Contacto · esperando su respuesta/.test(t) && !/5555|@|Prueba\b/.test(t.split('CON OTROS')[1] || ''), '3 · Con otros: nombre de pila, apartamento y estado; un número no es un nombre (nada de teléfonos ni correos)');
  ok(fi.partes.dia && fi.partes.otros && !fi.partes.reciente, '3 · marca lo que trae (para medir)');
  const fa = c.X.jornadaFicha_(ANA, {}).texto;
  ok(!/Mamá|Proveedor/.test(fa) && /Mamá/.test(t), '3 · quien no es el principal no ve lo personal ni los correos en Con otros');
  const ch = c.X.jornadaFicha_(JUAN, { chat: 'calle' }).texto;
  ok(!/Modo calle 13:40/.test(ch) && !/\nHORA:/.test(ch) && !/CONVERSACIÓN DEL DÍA/.test(ch), '3 · en el chat no repite su propio canal ni la hora (ya van en el turno)');
  const r = caja({ ahora: T('2026-11-25T12:45:00Z'), filas }).X.jornadaFicha_(JUAN, {});
  ok(r.partes.reciente && /CONTEXTO RECIENTE \(hace 5 min; ESTÁ VOLVIENDO A HABLAR: no te presentes otra vez/.test(r.texto), '3 · si vuelve a hablar enseguida, sus últimas líneas y no se presenta otra vez');
  const rs = caja({ ahora, filas }); rs.X.jornadaResumir_(JUAN); rs.X.jornadaResumir_(JUAN);
  ok(rs.modelo.length === 1 && /Juan \(sin verificar\): Revisa la limpieza/.test(rs.modelo[0]), '3 · el resumen vivo: el modelo barato una vez (no otra vez dentro de la hora)');
}

/* 4 · La medición */
{ const ahora = T('2026-11-25T22:00:00Z');
  const filas = [
    fila(T('2026-11-24T09:00:00Z'), 'yo', 'whatsapp', 'hola'), fila(T('2026-11-24T09:01:00Z'), 'alma', 'whatsapp', '¡Hola, Juan! ¿Qué hacemos?'),
    fila(T('2026-11-24T09:30:00Z'), 'yo', 'calle', 'revisa'), fila(T('2026-11-24T09:31:00Z'), 'alma', 'calle', 'Copiado.'),
    fila(T('2026-11-24T13:00:00Z'), 'yo', 'llamada', 'hola alma', '', 'oplabc_1'), fila(T('2026-11-24T13:00:05Z'), 'alma', 'llamada', 'Aquí estoy. ¿Qué hacemos?', '', 'oplabc_2'), fila(T('2026-11-24T13:02:00Z'), 'alma', 'llamada', '📞 Llamada', '', 'oplabc_0'),
    fila(T('2026-11-25T08:00:00Z'), 'yo', 'app', 'buenos días')
  ];
  const c = caja({ ahora, filas }); const d = c.X.jornadaMedir_(JUAN, 1);
  const ayer = d.filter(r => r.dia === '2026-11-24')[0];
  ok(ayer && ayer.interacciones === 3 && ayer.canales.llamada === 1 && ayer.con_otra_antes === 2 && ayer.dentro_60 === 1 && ayer.mas_60_mismo_dia === 1, '4 · por día: 3 interacciones (una llamada cuenta una), 2 con otra antes: 1 dentro de 60 min y 1 más tarde');
  ok(ayer.saludo_generico === 2, '4 · cuenta los saludos genéricos («¿Qué hacemos?»)');
  ok(ayer.con_conversacion_del_dia === 0, '4 · la línea base: sin marcas, 0 con la Conversación del día');
  const fi = c.X.jornadaFicha_(JUAN, {}); c.X.jornadaMarcar_(JUAN, 'llamada', fi);
  const hoy = c.X.jornadaMedir_(JUAN, 1).filter(r => r.dia === '2026-11-25')[0];
  ok(hoy.marcas === 1 && hoy.con_conversacion_del_dia === (fi.partes.dia ? 1 : 0), '4 · cada inicio deja su marca y se cuenta');
  ok(!c.X.jornadaEmpieza_([fila(ahora - 5 * 60000, 'yo', 'whatsapp', 'x')], 'whatsapp') && c.X.jornadaEmpieza_([fila(ahora - 15 * 60000, 'yo', 'whatsapp', 'x')], 'whatsapp'), '4 · en el chat, solo el primer mensaje tras 10 min es otra interacción');
}

/* 5 · Los caminos */
{ const cuerpo = (archivo, fn) => { const s = leer(archivo), i = s.indexOf('function ' + fn + '('); if (i < 0) return ''; const j = s.indexOf('\nfunction ', i + 10); return s.slice(i, j < 0 ? undefined : j); };
  ok(/jornadaFicha_\(admI/.test(cuerpo('voz.js', 'vozInicio_')) && /jornadaMarcar_\(admI/.test(cuerpo('voz.js', 'vozInicio_')) && !/cr\.saludo\(/.test(cuerpo('voz.js', 'vozInicio_')), '5 · la llamada (teléfono y app) recibe la Conversación del día y no abre retomando');
  ok(!/retoma\.saludo|retoma && retoma\.fresco/.test(cuerpo('voz.js', 'vozWebInicio_')), '5 · el saludo de la app no ofrece retomar (cambia #607 y contextoReciente_)');
  ok(/jornadaTurno_\(/.test(cuerpo('agente.js', 'opAgente_')) && /jornadaHoy_\(/.test(cuerpo('agente.js', 'opAgente_')), '5 · el chat, WhatsApp, el Modo calle y la secretaria la reciben en el turno, con la hora de Juan');
  ok(/jornadaFicha_\(/.test(cuerpo('vozchico.js', 'vozChicoPaquete_')) && /sinHora: true/.test(cuerpo('vozchico.js', 'vozChicoPaquete_')), '5 · el Hub chico la lleva en su paquete (sin la hora, para no empujar cada minuto)');
  ok(/jornadaFicha_\(/.test(cuerpo('claudio.js', 'claudioFicha_')), '5 · Claudio la recibe');
  ok(/calendarioZonaJuan_\(\)/.test(cuerpo('vidahoy.js', 'vidaAgenda_')), '5 · «Tu agenda» cuenta hoy en la hora de Juan (no en la de Guatemala)');
  ok(/jornadaRutina_\(/.test(cuerpo('rutinahora.js', 'rutinaHora_')), '5 · la rutina de cada hora rehace el resumen (sin disparador nuevo)');
  const cod = leer('Código.js');
  ok(['jornada_estado', 'jornada_medir', 'jornada_zona', 'dia_ver', 'lista_ver'].every(a => cod.indexOf("case '" + a + "':") >= 0), '5 · los robots jornada_estado, jornada_medir, jornada_zona, dia_ver y lista_ver');
  const pb = fs.readFileSync(path.join(DIR, '..', 'playbooks', 'alma.json'), 'utf8');
  ok(!/AHORA:|Hora pico|CONVERSACIÓN DEL DÍA/.test(pb), '5 · nada de la Jornada en el prompt de la voz: va en la ficha');
  ok(!/uf_\(|UrlFetchApp|hiloConv_/.test(leer('jornada.js')), '5 · la Jornada no va a internet al empezar');
}
/* 6 · Lo lento de la Urgencia con copia (guardia 4-dic-2026, pedido pc1796420822432: i_j_urg tardaba 8,3 s) */
{ const pends = [{ id: 'p1', email: JUAN.email, tipo: 'atencion', estado: 'abierto', origen: 'escalado', titulo: 'Escalado', ts: T('2026-11-25T14:00:00Z') }];
  const c = caja({ pends }); let lecturas = 0, cupos = 0;
  c.X.pendFilas_ = () => { lecturas++; return pends; }; c.X.cupoNivel_ = () => { cupos++; return { nivel: 'verde' }; };
  const u = () => c.X.jornadaUrgencias_(JUAN).map(x => x.por).join();
  ok(u() === 'nivel1' && lecturas === 1 && cupos === 1 && c.cache[c.X.jornadaUrgClave_(JUAN)] && c.cache[c.X.jornadaUrgClave_(JUAN) + '_r'], '6 · leer las tarjetas deja la copia de 2 min y la de respaldo');
  ok(u() === 'nivel1' && lecturas === 1 && cupos === 1, '6 · con la copia de 2 min no se leen otra vez');
  delete c.cache[c.X.jornadaUrgClave_(JUAN)];
  ok(u() === 'nivel1' && lecturas === 2, '6 · fuera de la voz, sin la copia fresca se leen como siempre');
  delete c.cache[c.X.jornadaUrgClave_(JUAN)]; vm.runInContext('JORNADA_RAPIDA_ = true; JORNADA_RESPALDO_USO_ = false', c.X);
  ok(u() === 'nivel1' && lecturas === 2 && cupos === 2 && c.X.JORNADA_RESPALDO_USO_ && /\[/.test(c.cache.jor_urg_pide || ''), '6 · en voz: la copia de respaldo, sin leer la hoja ni el cupo, y pide renovarla');
  vm.runInContext('JORNADA_RAPIDA_ = false', c.X);
  ok(c.X.jornadaUrgRefrescar_(c.X.CacheService.getScriptCache()) === 1 && lecturas === 3 && !c.cache.jor_urg_pide && c.cache[c.X.jornadaUrgClave_(JUAN)], '6 · la pasada la renueva');
  ok(c.X.jornadaUrgRefrescar_(c.X.CacheService.getScriptCache()) === 0 && lecturas === 3, '6 · sin que la voz la haya usado, la pasada no lee nada');
  const r0 = JSON.parse(c.cache[c.X.jornadaUrgClave_(JUAN) + '_r']); r0.t -= 40 * 60000; c.cache[c.X.jornadaUrgClave_(JUAN) + '_r'] = JSON.stringify(r0); delete c.cache[c.X.jornadaUrgClave_(JUAN)];
  vm.runInContext('JORNADA_RAPIDA_ = true', c.X);
  ok(u() === '' && lecturas === 3 && cupos === 3 && c.X.JORNADA_SIN_COPIA_ && /\[/.test(c.cache.jor_urg_pide || ''), '6 · en voz, una copia de más de 30 min ya no vale: no se lee en vivo, sale vacía y pide renovarla (guardia 7-dic-2026, parte 2)');
  vm.runInContext('JORNADA_RAPIDA_ = false', c.X);
  const d = caja({ cupo: 'agotado' }); vm.runInContext('JORNADA_RAPIDA_ = true', d.X);
  ok(d.X.jornadaUrgencias_(JUAN).length === 0, '6 · en voz, sin el cupo en la caché, no se calcula ni enciende Urgencia');
  delete d.cache[d.X.jornadaUrgClave_(JUAN)]; delete d.cache[d.X.jornadaUrgClave_(JUAN) + '_r']; d.cache.cupo_nivel = JSON.stringify({ nivel: 'agotado' });
  ok(d.X.jornadaUrgencias_(JUAN).map(x => x.por).join() === 'sistema', '6 · en voz, el cupo agotado de la caché sí');
  ok(/jornadaUrgRefrescar_\(c\)/.test(leer('jornada.js')), '6 · la pasada de la bandeja también renueva la Urgencia');
}
/* 7 · La bandeja en voz nunca se lee en vivo; la pasada la renueva antes de que venza (guardia 7-dic-2026, parte 2) */
{ const c = caja({ personas: [] }); let lecturas = 0; c.X.bandejaPersonas_ = () => { lecturas++; return { personas: [] }; };
  vm.runInContext('JORNADA_RAPIDA_ = true; JORNADA_SIN_COPIA_ = false', c.X);
  const b = c.X.jornadaBandeja_();
  ok(lecturas === 0 && b.personas.length === 0 && c.cache.jor_bandeja_pide && c.X.JORNADA_SIN_COPIA_ && !c.cache.jor_bandeja, '7 · en voz sin copia: no lee la bandeja, sale vacía y la pide (i_j_sin)');
  vm.runInContext('JORNADA_RAPIDA_ = false', c.X);
  c.X.jornadaBandejaRefrescar_();
  ok(lecturas === 1 && !c.cache.jor_bandeja_pide && c.cache.jor_bandeja_r, '7 · la pasada la lee con lo pedido');
  delete c.cache.jor_bandeja; c.cache.vc_app_abierta = '1';
  const viejaR = (min) => { const r = JSON.parse(c.cache.jor_bandeja_r); r.t = c.X._ahora - min * 60000; c.cache.jor_bandeja_r = JSON.stringify(r); };
  viejaR(5); c.X.jornadaBandejaRefrescar_();
  ok(lecturas === 1, '7 · con la app abierta y respaldo de 5 min, sin pide: no la lee');
  viejaR(25); c.X.jornadaBandejaRefrescar_();
  ok(lecturas === 2, '7 · con la app abierta y respaldo de 25 min: la renueva antes de que venza');
  delete c.cache.jor_bandeja; delete c.cache.vc_app_abierta; viejaR(25); c.X.jornadaBandejaRefrescar_();
  ok(lecturas === 2, '7 · con la app cerrada y sin pide: no la lee');
  const jf = c.X.jornadaFicha_; ok(typeof jf === 'function' && /P\.j_sin = 1/.test(leer('jornada.js')), '7 · la ficha marca i_j_sin');
}
process.exit(fallo);
