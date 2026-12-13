/* Prueba de la tarjeta de cada turno (apps-script/tarjetaturno.js; Juan, 24-nov-2026: «mostrar información SIEMPRE») con
   dobles: sin Google, Hospitable ni ElevenLabs.
   1. Cada turno de Alma tiene tarjeta: reserva (el nombre del huésped), apartamento («el 1104»), edificio («Brunelo»),
      el tema (dinero, agenda, pendientes, clima…) y, en charla sin dato, el reposo útil (o se queda lo que ya estaba).
   2. Siempre 1 imagen (foto real o la portada de la marca; nunca un GIF grande) y ningún cuadro vacío.
   3. Nunca teléfonos, correos ni códigos de acceso en la tarjeta.
   4. Lo de la secretaria manda (25 s); lo mismo dos veces no se vuelve a armar; el panel de Claudio no se tapa.
   5. Solo un administrador, y en su llamada.
   6. Modo compañero: con lo que la app ya publica (vivoPublicar) el iPad ve el tablero del turno; sin tablero, el reposo.
   7. Las páginas: la app de la roca y la llamada web piden vozTurno; el iPad muestra solo la llamada del iPhone.
   node .github/tarjeta-turno.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const HOY = '2026-11-24';
/* Utilities.formatDate de mentira, con la zona de verdad (Tu día usa la hora, el día de la semana y el desfase). */
function fecha(d, tz, f, def) {
  const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz || 'America/Guatemala', year: 'numeric', month: '2-digit', day: '2-digit', hour: 'numeric', minute: '2-digit', hourCycle: 'h23', weekday: 'short', timeZoneName: 'longOffset' })
    .formatToParts(new Date(d)).forEach((x) => { p[x.type] = x.value; });
  const off = (/GMT([+-]\d{2}):?(\d{2})?/.exec(p.timeZoneName || '') || [, '+00', '00']);
  const m = { 'yyyy-MM-dd': p.year + '-' + p.month + '-' + p.day, 'H:mm': Number(p.hour) + ':' + p.minute, u: String(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1), d: String(Number(p.day)), Z: off[1] + (off[2] || '00') };
  return f in m ? m[f] : def;
}
function caja() {
  const cache = {}, props = {}, reloj = { ms: Date.parse(HOY + 'T16:00:00Z') };
  const JUAN = { email: 'juan@spacioam.com', nombre: 'Juan Ovalle', tels: ['50255550101'], principal: true }, ANA = { email: 'ana@spacioam.com', nombre: 'Ana', tels: ['50255550202'] };
  const gif = (n) => 'https://media1.giphy.com/media/gif' + n + '/giphy.gif';
  props.GIF_TEMAS = JSON.stringify({ _estilo: 'cine', reposo: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ url: gif('r' + n), alt: 'reposo' })), cobro: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ url: gif('c' + n), alt: 'dinero' })),
    datos: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ url: gif('d' + n), alt: 'datos' })) });
  cache.calp_catalogo = JSON.stringify([
    { id: 'p1', nombre: 'Z10 - Brunelo - 1203', foto: 'https://img.example.com/brunelo1203.jpg', lat: 14.6, lng: -90.5 },
    { id: 'p2', nombre: 'Z10 - Brunelo - 1204', foto: 'https://img.example.com/brunelo1204.jpg' },
    { id: 'p3', nombre: 'Z14 - Ignacio - 1104', foto: 'https://img.example.com/ignacio1104.jpg' },
    { id: 'p4', nombre: 'Z13 - Namericas - 8F', foto: '' }
  ]);
  cache['calp_base_' + HOY] = JSON.stringify({ estadias: [
    { propiedad: 'Z14 - Ignacio - 1104', checkin: '2026-11-25', checkout: '2026-11-28', huesped: 'Marcela Rivas', canal: 'Airbnb', tipo: 'reserva', codigo: 'HMABCD1234' },
    { propiedad: 'Z10 - Brunelo - 1203', checkin: HOY, checkout: '2026-11-26', huesped: 'Carlos Pérez', canal: 'Booking', tipo: 'reserva', codigo: 'HMCARL0001' },
    { propiedad: 'Z10 - Brunelo - 1204', checkin: '2026-11-20', checkout: HOY, huesped: 'Julio Ríos', canal: 'Airbnb', tipo: 'reserva', codigo: 'HMJULI0002' }
  ] });
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, isFinite, Buffer, parseInt,
    Date: class extends Date { constructor(...a) { if (!a.length) super(reloj.ms); else super(...a); } static now() { return reloj.ms; } },
    CFG: { TZ: 'America/Guatemala' },
    Utilities: { base64EncodeWebSafe: (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'), computeDigest: (a, s) => Array.from(require('crypto').createHash('md5').update(String(s)).digest()), DigestAlgorithm: { MD5: 'md5' },
      formatDate: (d, tz, f) => fecha(d, tz, f, HOY) },
    CacheService: { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: (k) => { delete cache[k]; },
      getAll: (ks) => { const r = {}; ks.forEach((k) => { if (k in cache) r[k] = cache[k]; }); return r; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    s_: (v) => (v == null || typeof v === 'object') ? '' : String(v),
    norm_: (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(),
    fin8_: (t) => String(t || '').replace(/\D/g, '').slice(-8),
    vozWebAdmin_: (ses) => (ses && ses.email === JUAN.email ? JUAN : ses && ses.email === ANA.email ? ANA : null),
    vozWebTel_: (c) => (c === 'conv-1' ? '50255550101' : c === 'conv-ana' ? '50255550202' : ''),
    adminPorTel_: (t) => (String(t).slice(-8) === '55550101' ? JUAN : String(t).slice(-8) === '55550202' ? ANA : null),
    esAdminPrincipal_: (a) => !!(a && a.principal),
    leerTabla_: () => [], hubInbox_: () => [], hubPromesas_: () => ({ promesas: [] }),
    vidaAgenda_: () => ({ eventos: [{ t: 'Reunión con el banco (tel 5555-0101)', dia: 'hoy', h: '17:00', fin: HOY + 'T23:30:00Z' }, { t: 'Vuelo a Madrid', dia: 'mañana', h: '9:10', fin: '2026-11-25T18:00:00Z' }] }),
    pendientesTodo_: () => ({ ok: true, atencion: [{ titulo: 'Aprobar reembolso de Cristian', area: 'finanzas' }, { titulo: 'Elegir diseño del bento', area: 'proposito' }] }),
    uf_: () => { throw new Error('sin red en la prueba'); },
    AGENTE_CANAL_: 'llamada'
  };
  vm.createContext(ctx);
  ['horapantalla.js', 'calprops.js', 'tarjeta.js', 'proyectoruta.js', 'tablero.js', 'snapshot.js', 'gif.js', 'vivo.js', 'programados.js', 'guia.js', 'lugares.js', 'tudia.js', 'tarjetaturno.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx));
  return { X: ctx, cache, reloj, JUAN, ANA };
}
const J = { email: 'juan@spacioam.com' }, A = { email: 'ana@spacioam.com' };
const imagen = (t) => (t.cuadros || []).some((c) => c.tipo === 'foto' && (/^https:\/\//.test(c.fondo || '') || c.iniciales));
const vacio = (t) => (t.cuadros || []).some((c) => !c || !c.tipo || (c.tipo === 'lista' && !(c.items || []).length) || (c.tipo === 'cifras' && !(c.items || []).length) || (c.tipo === 'linea' && !(c.items || []).length));
const limpio = (t) => { const s = JSON.stringify(t); return !/\b\d{4}[-\s]?\d{4}\b/.test(s) && !/@[a-z0-9-]+\.[a-z]/i.test(s) && !/(c[oó]digo|clave|wifi)\W+\d{3,}/i.test(s); };

/* 1 · cada turno tiene tarjeta, por pirámide */
{ const { X, reloj } = caja();
  const casos = [
    ['Marcela llega mañana al 1104 y pide entrar a las 10 a.m. ¿Le digo que sí?', 'reserva', 'reserva'],
    ['Juan Ovalle, el 1104 de Ignacio queda libre esta noche y el viernes vuelve a ocuparse.', 'reserva', 'apartamento'],
    ['En Brunelo hoy sale una persona y llega otra; los dos apartamentos están listos.', 'edificio', 'edificio'],
    ['Este mes los gastos van en US$ 1,250 y faltan 2 pagos por aprobar: la luz y el internet.', 'datos', 'tema'],
    ['Hoy a las 17:00 tienes la reunión con el banco y mañana el vuelo a Madrid.', 'datos', 'tema'],
    ['Tienes 2 pendientes que necesitan tu sí: el reembolso y el diseño.', 'datos', 'tema']
  ];
  casos.forEach(([alma, tipo, por], i) => {
    reloj.ms += 60000;
    const r = X.vozTurnoApi_(J, { conv_id: 'conv-1', alma, yo: 'cuéntame' });
    const t = r.tarjeta;
    ok(r.ok && t && t.tipo === (i === 1 ? 'apartamento' : tipo) && (r.por === por || (i === 1 && r.por === 'apartamento')), '1 · «' + alma.slice(0, 38) + '…» → ' + (t ? t.tipo + ' por ' + r.por : 'nada'));
    ok(t && imagen(t), '2 · con imagen: ' + (t ? t.tipo : '-'));
    ok(t && !vacio(t), '2 · sin cuadros vacíos: ' + (t ? t.tipo : '-'));
    ok(t && limpio(t), '3 · sin teléfonos, correos ni códigos: ' + (t ? t.tipo : '-'));
  });
  reloj.ms += 60000;
  let r = X.vozTurnoApi_(J, { conv_id: 'conv-1', alma: 'Claro que sí, con mucho gusto Juan.', yo: 'gracias' });
  ok(r.tarjeta && r.por === 'se_queda' && r.tarjeta.clase === 'pendientes' && r.nueva === false, '1 · charla sin dato: se queda lo que ya estaba en pantalla');
  const t2 = caja();
  r = t2.X.vozTurnoApi_(J, { conv_id: 'conv-1', alma: 'Hola Juan, aquí estoy, dime qué necesitas.' });
  ok(r.tarjeta && r.tarjeta.clase === 'reposo' && r.por === 'reposo', '1 · charla sin dato y nada en pantalla: el reposo útil');
  const rep = r.tarjeta, ks = rep.cuadros.map((c) => c.id);
  ok(imagen(rep) && ks.indexOf('agenda') >= 0 && ks.indexOf('si') >= 0 && ks.indexOf('hoy') >= 0, '1 · el reposo trae Tu agenda, Necesita tu sí, hoy en Spacio AM y su imagen');
  ok(rep.cuadros.filter((c) => /necesita tu s/i.test(c.k || '')).length === 1, '1 · «Necesita tu sí» sale UNA sola vez en el reposo (Tu día, 27-nov-2026)');
  ok(rep.dia && rep.dia.ok && rep.dia.principal && rep.dia.si && rep.dia.si.n === 2 && rep.dia.hoy && rep.dia.hoy.llegan.length === 1, '1 · el reposo del principal trae el día armado (dia) para la pantalla de Tu día');
  ok(!/giphy/.test(rep.cuadros[0].fondo || ''), '2 · el reposo no cae al catálogo de temas: sin GIF revisado de la emoción, la foto o el degradado (nunca un GIF de temporada)');
  ok(limpio(rep) && !/5555/.test(JSON.stringify(rep)), '3 · el reposo tampoco lleva teléfonos (la agenda los tapa)');
  const din = X.ttTarjetaTema_(t2.JUAN, X.TT_TEMAS_.filter((x) => x.k === 'dinero')[0], 'Van US$ 1,250 en gastos y 3 noches cobradas al 15 %.', '');
  const cif = din.cuadros.filter((c) => c.tipo === 'cifras')[0];
  ok(cif && cif.items.length >= 3 && cif.items.some((x) => /1,250/.test(x.v)), '1 · el tema dinero pone las cifras grandes que Alma dijo');
  ok(din.cuadros[0].tipo === 'foto' && !/giphy/.test(din.cuadros[0].fondo || '') && din.cuadros[0].portada === 'Dinero', '2 · el tema lleva su portada, nunca un GIF grande (Decisión 055)');
  const din2 = X.ttTarjetaTema_(t2.JUAN, X.TT_TEMAS_.filter((x) => x.k === 'dinero')[0], 'Van US$ 1,250 en gastos este mes. Faltan dos pagos por aprobar hoy.', '¿cuánto gastamos este mes?');
  const bu = din2.cuadros.filter((c) => c.tipo === 'burbujas')[0];
  ok(bu && bu.items.some((x) => x.de === 'yo') && bu.items.some((x) => x.de === 'alma'), '2 · la charla del tema va en burbujas: lo de Juan y lo de Alma (Decisión 055)');
  ok(!din2.cuadros.some((c) => /^(Lo que te dije|Me pediste)$/.test(c.k || '')), '2 · ya no salen «Lo que te dije» ni «Me pediste» en lista');
  const sg = rep.cuadros.filter((c) => c.tipo === 'sugerencias')[0];
  ok(sg && sg.items.length >= 2 && sg.items.length <= 4 && sg.items.every((x) => x.t && x.decir), '1 · sin tema claro, el reposo trae de 2 a 4 Sugerencias de Alma, cada una con su frase');
  ok(sg && sg.items[0].icono === 'si' && !/5555|@/.test(JSON.stringify(sg)), '3 · la primera es lo que espera tu sí, y ninguna lleva teléfonos ni correos');
  const sgNada = X.ttSugerencias_(null);
  ok(sgNada.items.length === 2 && sgNada.items[0].icono === 'claudio', '1 · sin datos del día, las sugerencias de relleno (Claudio y el clima)');
}
/* 2 · sin GIF en el catálogo: el degradado de la marca, nunca vacío */
{ const { X } = caja(); X.PropertiesService.getScriptProperties().setProperty('GIF_TEMAS', '{}');
  const t = X.vozTurnoApi_(J, { conv_id: 'conv-1', alma: 'Mañana va a llover toda la tarde y hará frío, unos 14 grados.' }).tarjeta;
  ok(t && t.cuadros[0].tipo === 'foto' && !t.cuadros[0].fondo && t.cuadros[0].iniciales === 'AM', '2 · sin GIF: el degradado de la marca con sus iniciales');
}
/* 4 · la secretaria manda, lo mismo no se repite, Claudio no se tapa */
{ const { X, cache, reloj } = caja();
  X.TV_CANDIDATA_ = { tipo: 'apartamento', hacer: () => X.tvApartamento_('Z10 - Brunelo - 1204', null, null) };
  cache['vozpant_conv-1'] = '1'; cache['voztvest_conv-1'] = '1';
  const sec = X.tvCerrar_('conv-1', true, false);
  ok(sec && sec.visible, '4 · la secretaria arma su tarjeta (tvCerrar_)');
  reloj.ms += 5000;
  let r = X.vozTurnoApi_(J, { conv_id: 'conv-1', alma: 'Este mes los gastos van en US$ 1,250 y faltan 2 pagos.' });
  ok(r.por === 'secretaria' && r.tarjeta.tipo === 'apartamento', '4 · lo de la secretaria se queda (25 s)');
  reloj.ms += 30000;
  r = X.vozTurnoApi_(J, { conv_id: 'conv-1', alma: 'Este mes los gastos van en US$ 1,250 y faltan 2 pagos.' });
  ok(r.nueva && r.tarjeta.tipo === 'datos', '4 · pasado el rato, el turno nuevo cambia la tarjeta');
  const id = r.tarjeta.id;
  r = X.vozTurnoApi_(J, { conv_id: 'conv-1', alma: 'Este mes los gastos van en US$ 1,250 y faltan 2 pagos.' });
  ok(!r.nueva && r.tarjeta.id === id, '4 · el mismo turno dos veces (la app y el compañero): la misma tarjeta');
  cache['vivo_tv_' + X.vivoClave_(J.email)] = JSON.stringify({ conv: 'conv-1', ts: reloj.ms, t: { tipo: 'claudio', vista: 'lista', id: 'p1' } });
  r = X.vozTurnoApi_(J, { conv_id: 'conv-1', alma: 'Marcela llega mañana al 1104 y pide entrar temprano.' });
  ok(r.ok && r.tarjeta === null, '4 · con Claudio, su panel no se tapa');
}
/* 5 · solo un administrador, en su llamada */
{ const { X } = caja();
  ok(X.vozTurnoApi_(null, { alma: 'hola hola hola' }).error === 'session', '5 · sin sesión, nada');
  ok(X.vozTurnoApi_(A, { conv_id: 'conv-1', alma: 'Marcela llega mañana al 1104.' }).error === 'Esa llamada no es tuya.', '5 · otro administrador no pide la tarjeta de la llamada de Juan');
}
/* 6 · Modo compañero: lo publicado por la app (de antes) basta */
{ const { X, reloj } = caja();
  X.vivoInicio_({ email: J.email }, 'conv-1');
  let r = X.vivoLeerApi_(J, { tipos: ['reserva', 'datos', 'apartamento', 'edificio'] });
  ok(r.en_llamada && r.tarjeta && r.tarjeta.clase === 'reposo', '6 · el iPad, en la llamada y sin tablero todavía: el reposo, no un cuadro vacío');
  reloj.ms += 1500;
  X.vivoPublicarApi_(J, { conv_id: 'conv-1', estado: 'hablando', dispositivo: 'iPhone', subs: [{ de: 'yo', t: '¿Quién llega mañana?' }, { de: 'alma', t: 'Mañana llega Marcela al 1104 de Ignacio, tres noches.' }] });
  reloj.ms += 1500;
  r = X.vivoLeerApi_(J, { tipos: ['reserva', 'datos'] });
  ok(r.tarjeta && r.tarjeta.tipo === 'reserva' && /Marcela/.test(r.tarjeta.titulo), '6 · con los subtítulos de la app, el iPad ve la reserva del turno (≤ un ciclo de lectura)');
  reloj.ms += 1500;
  X.vivoPublicarApi_(J, { conv_id: 'conv-1', subs: [{ de: 'alma', t: 'Van US$ 1,250 en gastos este mes y faltan 2 pagos.' }] });
  r = X.vivoLeerApi_(J, {});
  ok(r.tarjeta && r.tarjeta.tipo === 'datos', '6 · y cambia con cada turno');
}
/* 7 · las páginas */
{ const ini = fs.readFileSync(path.join(RAIZ, 'alma', 'inicio.html'), 'utf8'), voz = fs.readFileSync(path.join(RAIZ, 'js', 'alma-voz.js'), 'utf8'), cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
  ok(/case 'vozTurno'/.test(cod) && /case 'voz_tarjetas'/.test(cod), '7 · el Hub tiene la acción vozTurno y el robot voz_tarjetas');
  ok(/hubPost\("vozTurno"/.test(voz), '7 · la llamada web de la computadora pide la tarjeta de cada turno');
  ok(/C\.auto/.test(ini) && /CADA_SOLO_TEL/.test(ini), '7 · el iPad muestra solo la llamada del iPhone (sin encender el Modo compañero) y pregunta más seguido con el iPhone activo');
  ok(/e\.tipo === "tarjeta"/.test(ini), '7 · el iPad pinta la tarjeta que llega por la red de cerca');
}
process.exit(fallo);
