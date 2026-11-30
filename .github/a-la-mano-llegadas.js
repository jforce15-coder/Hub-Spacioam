/* Prueba de A la mano · llegadas y salidas (apps-script/amanollegadas.js; 24-nov-2026) con dobles: caché, propiedades y
   una hoja de reservas inventadas (nada real).
   Medido antes (robot voz_rapida_medir): «¿Quién llega hoy?» tardaba 9 a 15 s en la voz rápida porque leía la hoja, la
   bandeja y le preguntaba a Hospitable en cada pregunta.
   1. El paquete: llegadas y salidas de hoy y mañana con nombre de pila, propiedad, hora (si la hoja la trae), registro,
      pago, canal y estado; las canceladas (hoja, aviso de Hospitable o estado en vivo ya en caché) no cuentan.
   2. Armarlo no va a internet (ni Hospitable ni uf_) ni lee la bandeja.
   3. Se rehace cada 5 min (10 de noche), al cambiar el día y en la pasada siguiente a un aviso de una reserva.
   4. «¿Quién llega hoy?» / «¿Quién sale mañana?» salen del paquete sin leer la hoja, la bandeja ni Hospitable; con más de
      15 min o sin ese día, el camino de siempre.
   5. El modelo rápido y la secretaria lo reciben solo si el mensaje habla de llegadas o salidas; a_mano lo da al instante.
   6. Conectado: el aviso de Hospitable lo marca, procesarCola lo arma y el robot amano_llegadas no devuelve nombres.
   node .github/a-la-mano-llegadas.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, nombre) => { const i = src.indexOf('function ' + nombre + '('); if (i < 0) throw new Error('falta ' + nombre); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } } return src.slice(i, j + 1); };
const COD = leer('Código.js'), AG = leer('agente.js');

const HOY = '2026-11-24', MAN = '2026-11-25', AYER = '2026-11-23';
const RESERVAS = [
  { code: 'HMAAAA0001', guest_first_name: 'Ana María', guest_last_name: 'Prueba', property_name: 'Edificio A 101', checkin_date: HOY, checkout_date: '2026-11-27', status: 'accepted', status_form: 'completo', hora_llegada: '15:30', platform: 'airbnb', estado_pago: 'paid' },
  { code: 'BK00000002', guest_first_name: 'Luis', guest_last_name: 'Ejemplo', property_name: 'Edificio B 202', checkin_date: HOY, checkout_date: MAN, status: 'accepted', status_form: '', platform: 'booking.com' },
  { code: 'HMAAAA0003', guest_first_name: 'Marta', guest_last_name: 'Cancelada', property_name: 'Edificio C 303', checkin_date: HOY, checkout_date: MAN, status: 'cancelled' },
  { code: 'HMAAAA0004', guest_first_name: 'Pedro', guest_last_name: 'Sale', property_name: 'Edificio D 404', checkin_date: AYER, checkout_date: HOY, status: 'accepted', hora_salida: '11 am' },
  { code: 'HMAAAA0005', guest_first_name: 'Sofía', guest_last_name: 'Aviso', property_name: 'Edificio E 505', checkin_date: MAN, checkout_date: '2026-11-28', status: 'accepted' },
  { code: 'HMAAAA0006', guest_first_name: 'Tomás', guest_last_name: 'Vivo', property_name: 'Edificio F 606', checkin_date: MAN, checkout_date: '2026-11-29', status: 'accepted', reservation_uuid: 'uuid-vivo-6' },
  { code: 'HMAAAA0008', guest_first_name: 'Nora', guest_last_name: 'Columna', property_name: 'Edificio H 808', checkin_date: HOY, checkout_date: MAN, reservation_status: 'cancelled' },
  { code: 'HMAAAA0007', guest_first_name: 'Rita', guest_last_name: 'Lejos', property_name: 'Edificio G 707', checkin_date: '2026-12-10', checkout_date: '2026-12-12', status: 'accepted' }
];

function caja(o) {
  o = o || {};
  const cache = {}, props = Object.assign({}, o.props || {}), reloj = { ms: Date.parse(HOY + 'T' + (o.hora || '10:00') + ':00Z') }, cuenta = { hoja: 0, bandeja: 0, red: 0, vivos: 0, forms: 0 };
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, Boolean,
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(reloj.ms); } static now() { return reloj.ms; } static parse(s) { return Date.parse(s); } },
    CFG: { TZ: 'UTC', TAB_RESERVAS: 'Reservas' },
    Utilities: { formatDate: (d, tz, f) => { const x = new Date(d).toISOString(); return f === 'H' ? String(Number(x.slice(11, 13))) : f === 'H:mm' ? Number(x.slice(11, 13)) + ':' + x.slice(14, 16) : x.slice(0, 10); } },
    CacheService: { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), getAll: (ks) => { const r = {}; ks.forEach((k) => { if (k in cache) r[k] = cache[k]; }); return r; }, put: (k, v) => { cache[k] = String(v); }, remove: (k) => { delete cache[k]; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    sumarDias_: (f, n) => new Date(Date.parse(f + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10),
    s_: (v) => (v == null || typeof v === 'object' ? '' : String(v)), fecha_: (v) => String(v || '').slice(0, 10),
    leerTabla_: () => { cuenta.hoja++; return (o.reservas || RESERVAS).map((r) => Object.assign({}, r)); },
    hoja_: () => ({ getLastColumn: () => 3, getRange: () => ({ getValues: () => [['code', 'guest_first_name', 'hora_llegada']] }) }),
    hubInbox_: () => { cuenta.bandeja++; return []; },
    formsOk_: () => { cuenta.forms++; return ['BK00000099']; },
    agEstadosVivos_: () => { cuenta.vivos++; },
    agEstadoReserva_: (u, r) => { cuenta.vivos++; return { estado: /cancel/.test(r.status) ? 'cancelada' : 'confirmada' }; },
    hosp_: () => { cuenta.red++; throw new Error('sin internet en la prueba'); },
    uf_: () => { cuenta.red++; throw new Error('sin internet'); }, ufAll_: () => { cuenta.red++; throw new Error('sin internet'); },
    UrlFetchApp: { fetch: () => { cuenta.red++; throw new Error('sin internet'); } },
    tvCandidata_: () => {}, tdReservas_: () => null, instFechaTxt_: (f) => f,
    normTel_: (x) => String(x || '').replace(/\D/g, ''), adminsOp_: () => [JUAN], adminPorTel_: (t) => (String(t).endsWith('5555') ? JUAN : null), esAdminPrincipal_: (a) => !!(a && a.principal),
    epiSnapCache_: () => null, epiSnap_: () => null, rapidoPideHacer_: () => false, AGENTE_PERMITIDAS_: null, instEquipos_: () => null
  };
  ctx.ahora_ = () => new ctx.Date(); ctx.recHoy_ = () => new ctx.Date().toISOString().slice(0, 10);
  vm.createContext(ctx);
  vm.runInContext(sacar(COD, 'canalPlat_'), ctx);
  vm.runInContext('var estadoEs_ = ' + /const estadoEs_ = ([^\n]+);/.exec(COD)[1] + ';', ctx);
  vm.runInContext(sacar(AG, 'agEstadoHoja_'), ctx);
  vm.runInContext('var RUTA_HORA_VISIBLE_ = 19;', ctx);
  vm.runInContext(leer('amano.js'), ctx);
  vm.runInContext(leer('instantaneas.js'), ctx);
  vm.runInContext(leer('amanollegadas.js'), ctx);
  return { X: ctx, cache, props, reloj, cuenta };
}
const JUAN = { email: 'juan@ejemplo.com', nombre: 'Juan', principal: true, tels: ['50255555555'] };

/* 1 · El paquete */
{
  const { X, cuenta } = caja();
  X.CacheService.getScriptCache().put('agest_uuid-vivo-6', JSON.stringify({ estado: 'cancelada' }));   // lo que buscar_reservas ya vio en vivo
  X.amlsSucio_('HMAAAA0005', { estado: 'cancelled' });                                                 // un aviso de Hospitable
  const p = X.amlsArmar_(), h = p.dias[HOY], m = p.dias[MAN];
  ok(p.clave === 'llegadas_salidas' && p.de && p.hoy === HOY && Object.keys(p.dias).join() === HOY + ',' + MAN, '1 · el paquete trae hoy y mañana y de cuándo es');
  ok(h.llegadas.map((x) => x.nombre).join() === 'Ana,Luis', '1 · hoy llegan Ana y Luis (las canceladas en la hoja, en status o en reservation_status, no cuentan; nombre de pila)');
  const ana = h.llegadas[0], luis = h.llegadas[1];
  ok(ana.propiedad === 'Edificio A 101' && ana.hora === '3:30 p. m.' && ana.registro === 'completo' && ana.pago === 'pagado' && ana.canal === 'airbnb', '1 · Ana: propiedad, hora, registro, pago y canal');
  ok(luis.registro === 'pendiente' && luis.canal === 'booking' && luis.hora === '' && luis.pago === '', '1 · Luis: registro pendiente, canal de la hoja, sin hora ni pago inventados');
  ok(h.salidas.map((x) => x.nombre).join() === 'Pedro' && h.salidas[0].hora === '11 a. m.', '1 · hoy sale Pedro, con su hora de salida');
  ok(m.llegadas.length === 0, '1 · mañana: Sofía (cancelada por el aviso de Hospitable) y Tomás (cancelado en vivo, ya en la caché) no cuentan');
  ok(m.salidas.map((x) => x.nombre).join() === 'Luis', '1 · mañana sale Luis');
  ok(X.amlsCanal_({}, 'HMZZZZ9999') === 'airbnb' && X.amlsCanal_({}, 'XYZ123') === '', '1 · sin columna de canal: un código HM es Airbnb; si no, no se sabe (nunca «directa» por defecto)');
  ok(X.amlsHora_('15:00') === '3 p. m.' && X.amlsHora_('9:05 AM') === '9:05 a. m.' && X.amlsHora_('3') === '' && X.amlsHora_('mañana') === '', '1 · la hora se entiende o queda vacía');
  /* 2 · sin internet */
  ok(cuenta.red === 0 && cuenta.vivos === 0 && cuenta.bandeja === 0, '2 · armarlo no va a internet, no pregunta a Hospitable y no lee la bandeja');
  ok(cuenta.hoja === 1, '2 · lee la hoja de reservas una vez por pasada');
}

/* 3 · Cuándo se rehace */
{
  const { X, cache, reloj, cuenta } = caja();
  ok(X.amlsSiToca_() && cuenta.hoja === 1, '3 · sin paquete: se arma');
  delete cache.amls_t; ok(X.amlsSiToca_() === null && cuenta.hoja === 1, '3 · al día: no se rehace');
  reloj.ms += 6 * 60000; delete cache.amls_t; ok(X.amlsSiToca_() && cuenta.hoja === 2, '3 · a los 5 min de día: se rehace');
  delete cache.amls_t; X.amlsSucio_('HMAAAA0001', { estado: 'accepted' }); ok(X.amlsSiToca_() && cuenta.hoja === 3 && !cache.amls_sucio, '3 · un aviso de una reserva: se rehace en la próxima pasada');
  ok(X.amlsSiToca_() === null, '3 · una pasada por minuto como mucho');
}
{
  const { X, cache, reloj, cuenta } = caja({ hora: '02:00' });
  X.amlsSiToca_(); reloj.ms += 6 * 60000; delete cache.amls_t;
  ok(X.amlsSiToca_() === null && cuenta.hoja === 1, '3 · de noche cada 10 min (a los 6 min todavía no)');
  reloj.ms += 5 * 60000; delete cache.amls_t; ok(X.amlsSiToca_() && cuenta.hoja === 2, '3 · de noche, a los 11 min sí');
}
{
  const { X, cache, reloj, cuenta } = caja({ hora: '23:58' });
  X.amlsSiToca_(); reloj.ms += 3 * 60000; delete cache.amls_t;
  ok(X.amlsSiToca_() && cuenta.hoja === 2, '3 · al cambiar el día se rehace aunque no hayan pasado los minutos');
}
{
  const { X, cuenta } = caja({ props: { AMLS_ON: '0' } });
  ok(X.amlsSiToca_() === null && cuenta.hoja === 0 && X.amlsDia_(HOY) === null, '3 · AMLS_ON = 0 lo apaga');
}

/* 4 · La respuesta instantánea */
{
  const { X, cache, reloj, cuenta } = caja();
  X.amlsSiToca_(); const antes = Object.assign({}, cuenta);
  const r1 = X.instResponder_(JUAN, '¿Quién llega hoy?', 'calle'), r2 = X.instResponder_(JUAN, '¿Quién sale mañana?', 'calle');
  ok(r1 && r1.tipo === 'operacion' && /Hoy llegan 2: Ana \(Edificio A 101, 3:30 p\. m\.\) y Luis \(Edificio B 202\)\./.test(r1.texto), '4 · «¿Quién llega hoy?» del paquete, con propiedad y hora');
  ok(/Falta el registro de Luis\./.test(r1.texto), '4 · y a quién le falta el registro');
  ok(r2 && /Mañana sale 1: Luis \(Edificio B 202\)\./.test(r2.texto), '4 · «¿Quién sale mañana?» del paquete');
  ok(cuenta.hoja === antes.hoja && cuenta.bandeja === antes.bandeja && cuenta.vivos === antes.vivos && cuenta.red === 0 && cuenta.forms === antes.forms, '4 · sin leer la hoja, la bandeja, los registros ni Hospitable');
  const t0 = process.hrtime.bigint(); for (let i = 0; i < 50; i++) X.instResponder_(JUAN, '¿Quién llega hoy?', 'calle');
  ok(Number(process.hrtime.bigint() - t0) / 1e6 / 50 < 50, '4 · cada respuesta, en milisegundos (sin hojas)');
  const r3 = X.instResponder_(JUAN, '¿Quién llega pasado mañana?', 'calle');
  ok(r3 && cuenta.hoja > antes.hoja, '4 · un día que el paquete no trae (pasado mañana): lee la hoja como siempre');
  reloj.ms += 16 * 60000; const h0 = cuenta.hoja; X.instResponder_(JUAN, '¿Quién llega hoy?', 'calle');
  ok(cuenta.hoja === h0 + 1, '4 · con más de 15 min el paquete no se usa: el camino de siempre');
  ok(X.amlsDia_(HOY) === null && X.amlsBloque_('¿quién llega hoy?') === '', '4 · viejo: ni la respuesta ni el bloque lo usan');
}

/* 5 · Modelo rápido, secretaria y a_mano */
{
  const { X } = caja();
  X.amlsSiToca_();
  const b = X.amlsBloque_('¿Y los que llegan hoy ya mandaron el registro?');
  ok(/Llegadas y salidas \(dato de las/.test(b) && /Ana \(Ana María Prueba\) · Edificio A 101 · 3:30 p\. m\. · registro completo · pagado · airbnb/.test(b), '5 · el bloque trae cada llegada con su hora, registro, pago y canal');
  ok(X.amlsBloque_('¿Cómo va la limpieza?') === '', '5 · si el mensaje no habla de llegadas o salidas, no entra');
  ok(/Llegadas y salidas/.test(X.amanoBloque_(JUAN, 'quién sale hoy y a qué hora')), '5 · amanoBloque_ (modelo rápido y secretaria con IA) lo incluye');
  const v = X.amanoVoz_({ caller_id: '50255555555', tema: 'reserva', que: '¿Quién llega mañana?' });
  ok(v.encontrado && /^Mañana llegan 2: Sofía \(Edificio E 505\) y Tomás \(Edificio F 606\)\./.test(v.resumen) && /dato de las/.test(v.de), '5 · a_mano: «¿Quién llega mañana?» al instante, del paquete');
  const v2 = X.amanoVoz_({ caller_id: '50211110000', tema: 'llegadas', que: 'hoy' });
  ok(!v2.encontrado, '5 · a_mano sigue siendo solo para administradores');
}

/* 7 · Disponibilidad (compuerta de la voz híbrida, 30-nov-2026: «¿hay disponibilidad para la noche de hoy?» pasaba a la
   secretaria; el agente daba los libres). Del mismo paquete, sin internet. */
{
  const { X, cuenta } = caja();
  X.CacheService.getScriptCache().put('calp_catalogo', JSON.stringify([{ nombre: 'Edificio A 101' }, { nombre: 'Z9 - Edificio Z - 909' }]));   // el catálogo, solo si ya está en la caché
  const red = cuenta.red, p = X.amlsArmar_(), hoy = p.libres.dias[HOY], man = p.libres.dias[MAN];
  ok(p.libres.total === 9 && cuenta.red === red, '7 · las propiedades: el catálogo en la caché y las de la hoja, sin ir a internet (' + p.libres.total + ')');
  ok(hoy.indexOf('Edificio A 101') < 0 && hoy.indexOf('Edificio B 202') < 0 && ['Edificio C 303', 'Edificio D 404', 'Edificio E 505', 'Edificio H 808', 'Z9 - Edificio Z - 909'].every(n => hoy.indexOf(n) >= 0), '7 · libres hoy: sin las ocupadas esta noche; la que sale hoy y las canceladas sí');
  ok(man.indexOf('Edificio A 101') < 0 && man.indexOf('Edificio E 505') < 0 && man.indexOf('Edificio B 202') >= 0, '7 · libres mañana: la que sale mañana queda libre; la que llega mañana no');
  X.amanoGuardar_(p);
  const b = X.amlsBloque_('¿Disponibilidad en el edificio Z, en cualquier apartamento, para la noche de hoy?');
  ok(/Libres la noche de hoy \(\d+ de 9\): [^.]*Edificio Z 909/.test(b) && /Libres la noche de mañana/.test(b) && /bloqueos/.test(b), '7 · el bloque del modelo rápido trae los libres de hoy y mañana (nombre corto) y dice que los bloqueos no se ven');
  ok(!/Libres/.test(X.amlsBloque_('¿Quién llega hoy?')) && X.amlsBloque_('¿Cómo va la limpieza?') === '', '7 · solo si pregunta por lo libre');
  ok(/"libres":\d+/.test(JSON.stringify(X.amlsRobot_({}))) && !/Edificio/.test(JSON.stringify(X.amlsRobot_({}))), '7 · el robot amano_llegadas da cuántas libres, sin nombres');
}

/* 6 · Conectado */
ok(/amlsSucio_\(d\.code \|\| d\.platform_id, nuevo\)/.test(sacar(COD, 'reservaCambio_')), '6 · el aviso de Hospitable de una reserva (reservaCambio_) marca el paquete');
ok(/cupoFuncion_\('amlsSiToca_'\); try \{ amlsSiToca_\(\);/.test(sacar(COD, 'procesarCola')), '6 · procesarCola lo arma (con su nombre en «Uso»)');
ok(/case 'amano_llegadas': return json_\(amlsRobot_\(body\)\)/.test(COD), '6 · el robot amano_llegadas en el Hub');
ok(/amlsDia_\(f\)/.test(sacar(leer('instantaneas.js'), 'instOperacion_')), '6 · la respuesta instantánea (voz rápida, secretaria y chat) lee el paquete primero');
ok(/amlsDia_\(hoy, true\)/.test(sacar(leer('amano.js'), 'amanoLimpieza_')), '6 · la limpieza de A la mano toma las llegadas y salidas del paquete');
{
  const { X } = caja(); X.amlsSiToca_();
  const r = JSON.stringify(X.amlsRobot_({ rehacer: true }));
  ok(/"llegadas":2/.test(r) && !/Ana|Luis|Pedro|HMAAAA|Edificio/.test(r), '6 · el robot da números y columnas, sin nombres, códigos ni propiedades');
}
{
  const a = leer('amanollegadas.js').replace(/\/\*[\s\S]*?\*\//g, '');
  ok(!/\b(uf_|ufAll_|UrlFetchApp|hosp_|agEstadosVivos_|hubInbox_)\s*\(/.test(a), '6 · amanollegadas.js no llama a internet ni a la bandeja');
}

process.exit(fallo);
