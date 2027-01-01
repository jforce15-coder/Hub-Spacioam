/* Reportes y Pruebas, partes aparte del Hub. Decisión 258 (docs/decisiones/258-reportes-y-pruebas-aparte.md).
   El mismo mecanismo del Kindle (traslado/aparte.js; Decisión 207). Nacen apagadas (todo junto, como siempre) y se encienden con su
   biblioteca creada. Para cada una revisa:
   1. la frontera (traslado/aparte/<parte>.json) es exactamente lo que usa el código; un archivo nuevo sin sitio no pasa; ningún
      archivo de la parte crea activadores ni usa ScriptApp, candado o sesión propios, ni mira una fecha con «instanceof» (cada
      proyecto de Apps Script tiene su propio Date); sus activadores viven en la puerta, con su nombre escrito;
   2. lo que se queda en el Hub (la puerta) no pasa de su tope;
   3. separado hace LO MISMO que junto: el Hub en una caja y la parte en otra (como en Google: cada proyecto con sus nombres y su
      propio Date), con los mismos dobles de Google, hojas y reloj; se comparan respuestas, Propiedades, caché, hojas, activadores,
      salidas a internet y avisos de error; la biblioteca nunca usa sus propias Propiedades, caché, candado, ScriptApp ni Session;
   4. el ajuste: apagada, el Hub sube tal cual; encender pide la biblioteca creada y sincronizada; las dos a la vez, con el Kindle
      encendido y Precios y la Oferta fuera, se reparten sin chocar; el estado de hoy es coherente (unir no crea nada en Google);
   5. el peso: cuánto baja el Hub al encender cada una. Si alguien las vuelve a engordar adentro o las deshace, esto falla.
   Datos, propiedades y fechas inventados; nada sale a la red.
   node .github/partes-aparte.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..'), TR = path.join(RAIZ, 'traslado');
const A = require(path.join(TR, 'aparte.js')), { archivos } = require(path.join(TR, 'empacar.js')), { compactarArchivos, bytes_ } = require(path.join(TR, 'compactar.js'));
let fallo = 0, cuenta = 0; const ok = (c, m) => { cuenta++; if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const lista = archivos(path.join(RAIZ, 'apps-script')), P = JSON.parse(fs.readFileSync(path.join(TR, 'proyectos.json'), 'utf8'));
const J = x => JSON.stringify(x), tira = f => { try { f(); return ''; } catch (e) { return e.message; } }, ID = p => p[0].toUpperCase().repeat(40);
const T0 = Date.parse('2026-12-01T15:30:00Z');   // 9:30 de Guatemala: ya pasó la hora de los reportes de la mañana
const SES = { email: 'admin@prueba.test' };

const PARTES = {
  reportes: {
    nombre: 'Reportes', simbolo: 'ReportesAparte', puerta: 'reportespuerta', activadores: ['reporteDia', 'reporteOperacion'], baja_kb: 90,
    archivos: ['reporte_llamadas', 'reporte_navegacion', 'reportedia', 'reportemes', 'reporteoperacion', 'reportes', 'reportevivo'],
    props: {},
    /* Lo que el Hub le pide a Reportes de verdad: «¿toca?» cada hora, los dos activadores, los robots, la pestaña y las cuentas. */
    recorrido: (c, paso, enHub) => {
      paso('¿toca el de la operación?', () => c.ropSiToca_(T0));
      paso('activador reporteOperacion', () => c.reporteOperacion());
      paso('¿toca el del día?', () => c.rddSiToca_(T0));
      paso('activador reporteDia', () => c.reporteDia());
      paso('ya no toca', () => [c.ropSiToca_(T0), c.rddSiToca_(T0)]);
      paso('robot operación, ver un día', () => c.ropRobot_({ dia: '2026-11-29', ver: true }));
      paso('robot operación, un mes', () => c.ropRobot_({ mes: '2026-11' }));
      paso('operación de una semana', () => c.ropArmarSemana_('2026-11-23', '2026-11-29'));
      paso('robot del día', () => c.rddRobot_({}));
      paso('robot del día, ver', () => c.rddRobot_({ dia: '2026-11-29', ver: true }));
      paso('robot reportes', () => c.reportesRobot_({}));
      paso('pestaña Reportes', () => c.reportesApi_(SES, 'lista', {}));
      paso('pestaña Reportes sin sesión', () => c.reportesApi_({ email: 'otro@prueba.test' }, 'lista', {}));
      paso('Reporte vivo', () => c.reporteVivoApi_(SES, {}));
      paso('reporte de llamadas', () => c.reporteLlamadas_(SES, {}));
      paso('reporte del mes', () => c.reporteMes_(c.adminsOp_()[0], { mes: 'noviembre' }));
      paso('recurrentes', () => c.repRecurrentesSiToca_(T0));
      paso('WhatsApp en espera', () => c.opWaEsperaViva_(60000));
      /* Una fecha armada en el Hub (así llegan las celdas de una hoja) tiene que seguir siendo fecha del otro lado. */
      paso('mes de una fecha del Hub', () => enHub('[rmesClaveMes_(new Date(Date.UTC(2026, 10, 1, 12))), rmesClaveMes_("2026-10"), rmesNombreMes_("2026-11"), rmesMasMeses_("2026-11", 2)]'));
      paso('vence nunca, con fecha del Hub', () => enHub('[repEsFija_(new Date(Date.UTC(9999, 0, 1))), repEsFija_(new Date(0)), repEsFija_("9999-12-31")]'));
      paso('cuentas del mes', () => [c.rmesUsd_(1234.5), c.rmesPct_(0.25), c.rmesMesPedido_('el reporte de octubre', '2026-11-30'), c.rmesClaveProp_('Narama 633')]);
      paso('cuentas de llamadas', () => [c.rllFin_('client disconnected'), c.rllErrorTipo_('timeout'), c.rllModo_({}, {})]);
      paso('subequipo de navegación', () => c.rnvSubequipo_('mejora_navegacion', ''));
    },
    hizo: (e, pa) => e.activadores.filter(x => /^\+reporte(Dia|Operacion)@/.test(x)).length >= 2 && J(pa.find(x => x[0] === 'mes de una fecha del Hub')[1]).includes('2026-11') &&
      /^\[true,false,true\]$/.test(pa.find(x => x[0] === 'vence nunca, con fecha del Hub')[1]) && Object.keys(e.hojas).length >= 2
  },
  pruebas: {
    nombre: 'Pruebas', simbolo: 'PruebasAparte', puerta: 'pruebaspuerta', activadores: ['pruebaAbHora', 'pruebasCerrar'], baja_kb: 100,
    archivos: ['pruebaab', 'pruebaguiada', 'pruebahistorial', 'pruebaelecciones', 'pruebas', 'pruebavisual'],
    props: {},
    /* El registro de pruebas (abre, anota, lee, cierra), la Prueba guiada, el historial, la prueba visual y la Prueba A/B. */
    recorrido: (c, paso, enHub) => {
      const adm = () => c.adminsOp_()[0];
      paso('registro: abrir', () => c.pruebasParaAlma_(adm(), { que: 'empezar', horas: 1 }));
      paso('registro: estado', () => c.pruebasInicio_(SES, { que: 'estado' }));
      paso('registro: anotar', () => c.pruebasInicio_(SES, { que: 'anotar', eventos: [{ que: 'app_abierta', t: T0 - 5000, ms: 120, det: 'inicio' }, { que: 'no existe', t: T0 }, { que: 'voz_conectando', t: T0 - 1000, ms: 80 }, { que: 'error', t: T0 - 500, det: 'sin red' }] }));
      paso('registro: ver', () => c.pruebasParaAlma_(adm(), { que: 'ver' }));
      paso('registro: otro no entra', () => [c.pruebasParaAlma_({ email: 'otro@prueba.test' }, { que: 'ver' }), c.pruebasInicio_({ email: 'otro@prueba.test' }, {})]);
      paso('activador pruebasCerrar (sigue abierta)', () => c.pruebasCerrar());
      paso('registro: parar', () => c.pruebasParaAlma_(adm(), { que: 'parar' }));
      paso('activador pruebasCerrar (cerrada)', () => c.pruebasCerrar());
      paso('lista de pruebas (robot)', () => c.pruebasListaRobot_());
      paso('pruebas para Juan', () => c.pruebasParaJuan_());
      paso('tarjetas de prueba', () => c.pruebaTarjetas_(adm()));
      paso('prueba guiada: empezar una que no existe', () => c.pruebaApi_(SES, 'empezar', { id: 'pr:mp-0' }));
      /* Una prueba de verdad, de punta a punta: el registro la anota (Hub), Pruebas valida su guion, Juan la empieza, responde y termina. */
      const guion = { titulo: 'Menú nuevo', en_app: true, pasos: [{ haces: 'Abre el menú de abajo', deberia: 'Debería abrirse en menos de un segundo' }, { haces: 'Ciérralo tocando afuera', deberia: 'Debería cerrarse y volver al inicio' }] };
      const alta = paso('una prueba nueva en el registro', () => c.regUpsert_({ nombre: 'Menú nuevo', proyecto: 'Alma', estado: 'por probar', que_falta: 'Probar el menú', guion: guion })) || {}, id = 'pr:' + (alta.id || (alta.proyecto || {}).id || '');
      paso('ya sale en la lista y en las tarjetas', () => [c.pruebasListaRobot_(), c.pruebaTarjetas_(adm()), c.pruebaVerRobot_({ id: id })]);
      const emp = paso('prueba guiada: empezar', () => c.pruebaApi_(SES, 'empezar', { id: id })) || {}, pid = emp.prueba_id || (emp.prueba || {}).id || '';
      paso('prueba guiada: paso 1 funcionó', () => c.pruebaApi_(SES, 'paso', { prueba_id: pid, i: 0, respuesta: 'funciono' }));
      paso('prueba guiada: paso 2 raro, dicho', () => c.pruebaApi_(SES, 'paso', { prueba_id: pid, i: 1, dicho: 'algo raro, tardó como diez segundos' }));
      paso('prueba guiada: terminar', () => c.pruebaApi_(SES, 'terminar', { prueba_id: pid }));
      paso('prueba guiada: detalle', () => c.pruebaApi_(SES, 'detalle', { id: id }));
      paso('robot: título de esa prueba', () => c.pruebaTituloRobot_({ id: id, titulo: 'Menú en cuatro' }));
      paso('prueba guiada: otro no entra', () => c.pruebaApi_({ email: 'otro@prueba.test' }, 'empezar', { id: 'x' }));
      paso('historial', () => c.pruebaHistorialApi_(SES, {}));
      paso('revisado', () => c.revisadoApi_(SES, 'lista', {}));
      paso('robot: ver', () => c.pruebaVerRobot_({ id: 'pr:mp-0' }));
      paso('robot: título', () => c.pruebaTituloRobot_({ id: 'pr:mp-0', titulo: 'Menú en cuatro' }));
      paso('robot: simular', () => c.pruebaSimularRobot_({}));
      paso('prueba visual: subir', () => c.pvSubirRobot_({ nombre: 'Banco de prueba', titulo: 'Banco de prueba', html: '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><main data-una-pantalla>hola</main></body></html>' }));
      paso('prueba visual: leer', () => c.pvLeerRobot_({ id: 'no-existe' }));
      paso('Prueba A/B: estado y disparador', () => c.pabRobot_({}));
      paso('Prueba A/B: parar sin correr', () => c.pabRobot_({ accion: 'parar' }));
      paso('activador pruebaAbHora (sin prueba)', () => c.pruebaAbHora());
      paso('guion y título', () => [c.pruebaGuion_(guion, {}),
        c.pruebaTituloDe_({ titulo: 'Menú nuevo' }, 'Un nombre largo de proyecto'), c.tituloEnCuatro_('Uno dos tres cuatro cinco seis'), c.tituloValidar_('Menú'), c.pruebaTipo_({ opciones: ['A', 'B'] }), c.pruebaEnlace_('pr:mp-0')]);
      paso('frases de la voz local', () => [c.pruebaFraseLocal_('Abre el menú'), c.pruebaFraseEsLocal_('Abre el menú'), c.pruebaSoloProbar_('Probar el menú')]);
      paso('nombres de lo que el Hub lee', () => enHub('[typeof pruebaApi_, typeof pabRobot_, typeof pruebasCerrar, typeof pruebaAbHora]'));
    },
    hizo: (e, pa) => e.activadores.some(x => /^\+pruebasCerrar@at:\d{13}$/.test(x)) && e.activadores.some(x => /^-pruebasCerrar/.test(x)) && /"anotados":3/.test(pa.find(x => x[0] === 'registro: anotar')[1]) && /^\{"ok":true/.test(pa.find(x => x[0] === 'prueba guiada: empezar')[1]) && /^\{"ok":true/.test(pa.find(x => x[0] === 'prueba guiada: terminar')[1]) &&
      /"disparador":false/.test(pa.find(x => x[0] === 'Prueba A/B: estado y disparador')[1]) && Object.keys(e.hojas).length >= 1
  }
};

/* ── Los dobles de Google. Una «caja» es un proyecto: sus nombres y su propio Date, como en Google. ── */
const sha = s => Array.from(crypto.createHash('sha256').update(typeof s === 'string' ? s : Buffer.from(s)).digest()).map(b => (b > 127 ? b - 256 : b));
function fecha(d, tz, f) {
  const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz || 'UTC', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' }).formatToParts(new Date(+d)).forEach(x => { p[x.type] = x.value; });
  return String(f).replace(/'([^']*)'|yyyy|MM|dd|d|HH|H|mm|ss|u|EEE/g, (k, t) => t !== undefined ? t : ({ yyyy: p.year, MM: p.month, dd: p.day, d: String(+p.day), HH: p.hour, H: String(+p.hour), mm: p.minute, ss: p.second, u: String(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1), EEE: p.weekday })[k]);
}
const esFecha = v => Object.prototype.toString.call(v) === '[object Date]';
/* Lo que no hace falta imitar (formatos, anchos, colores) se deja pasar y se anota: tiene que ser lo mismo en las dos cajas. */
const permisivo = (o, e, que) => new Proxy(o, { get: (t, k) => { if (k in t || typeof k === 'symbol' || k === 'then' || k === 'toJSON') return t[k]; return function () { e.sueltos[que + '.' + String(k)] = (e.sueltos[que + '.' + String(k)] || 0) + 1; return this; }; } });
/* Las hojas, en memoria. Una hora ISO se guarda como fecha (así la convierte Google) y se lee como un Date del Hub. */
function hojasDe(e, FechaHub) {
  const guardar = v => esFecha(v) ? { f: +v } : typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(v) ? { f: Date.parse(v) } : v;
  const leer = v => v === undefined || v === null ? '' : v && typeof v === 'object' && 'f' in v ? new FechaHub(v.f) : v;
  const hoja = n => {
    const t = e.hojas[n] = e.hojas[n] || [], ancho = () => t.reduce((m, f) => Math.max(m, f.length), 0);
    const rango = (r, c, nr, nc) => {
      if (typeof r !== 'number') throw new Error('doble de hojas: solo rangos por número (' + r + ')');
      nr = nr || 1; nc = nc || 1;
      const vals = () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => leer((t[r - 1 + i] || [])[c - 1 + j])));
      const poner = vs => vs.forEach((f, i) => { const fila = t[r - 1 + i] = t[r - 1 + i] || []; f.forEach((v, j) => { fila[c - 1 + j] = guardar(v); }); });
      return permisivo({ getValues: vals, getDisplayValues: () => vals().map(f => f.map(v => esFecha(v) ? v.toISOString() : String(v))), getValue: () => vals()[0][0], setValues(vs) { poner(vs); return this; }, setValue(v) { poner([[v]]); return this; },
        clearContent() { poner(Array.from({ length: nr }, () => Array.from({ length: nc }, () => ''))); return this; }, getRow: () => r, getColumn: () => c, getNumRows: () => nr, getNumColumns: () => nc }, e, 'rango');
    };
    return permisivo({ getName: () => n, getLastRow: () => t.length, getLastColumn: ancho, getMaxRows: () => Math.max(1000, t.length), getMaxColumns: () => Math.max(26, ancho()), getRange: rango,
      getDataRange: () => rango(1, 1, Math.max(1, t.length), Math.max(1, ancho())), appendRow(f) { t.push(f.map(guardar)); return this; }, deleteRow(i) { t.splice(i - 1, 1); return this; }, deleteRows(i, k) { t.splice(i - 1, k || 1); return this; },
      insertRowAfter(i) { t.splice(i, 0, []); return this; }, insertRowBefore(i) { t.splice(i - 1, 0, []); return this; }, getSheetId: () => 7, getParent: () => libro }, e, 'hoja');
  };
  const libro = permisivo({ getSheetByName: n => (n in e.hojas ? hoja(n) : null), insertSheet: n => hoja(n), getSheets: () => Object.keys(e.hojas).map(hoja), getId: () => 'libro-de-prueba', getUrl: () => 'https://prueba.test/libro', getName: () => 'Libro' }, e, 'libro');
  return permisivo({ openById: () => libro, getActiveSpreadsheet: () => libro, flush() {} }, e, 'SpreadsheetApp');
}
function google(e, propios, FechaHub) {
  const F = class extends Date { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } };
  const resp = (c, t) => ({ getResponseCode: () => c, getContentText: () => t, getHeaders: () => ({}), getAllHeaders: () => ({}), getBlob: () => ({ getBytes: () => [], getDataAsString: () => t }) });
  const traer = u => { e.red.push(String(u && u.url || u).split('?')[0]); return resp(503, '{}'); };
  const archivo = id => { if (!(id in e.drive)) throw new Error('sin ese archivo'); const a = e.drive[id]; return { getId: () => id, getName: () => a.nombre, getDescription: () => a.desc || '', setDescription(d) { a.desc = String(d); return this; }, setTrashed(s) { if (s) delete e.drive[id]; return this; },
    getBlob: () => ({ getDataAsString: () => a.texto, getBytes: () => Array.from(Buffer.from(a.texto)) }), setContent(t) { a.texto = String(t); return this; }, getLastUpdated: () => new (FechaHub || F)(T0), getUrl: () => 'https://prueba.test/' + id, getMimeType: () => a.tipo || 'text/plain', setSharing() { return this; }, getSize: () => a.texto.length }; };
  const lote = () => { const ids = Object.keys(e.drive); let i = 0; return { hasNext: () => i < ids.length, next: () => archivo(ids[i++]) }; };
  const carpeta = { getId: () => 'carpeta', getName: () => 'Carpeta', createFile: (n, t, tipo) => { const id = 'a' + (++e.uuid); e.drive[id] = { nombre: String(n && n.getName ? n.getName() : n), texto: String(t === undefined ? '' : t), tipo }; return archivo(id); },
    getFiles: lote, getFilesByName: lote, searchFiles: lote, getFoldersByName: () => ({ hasNext: () => true, next: () => carpeta }), createFolder: () => carpeta, getUrl: () => 'https://prueba.test/carpeta' };
  const c = Object.assign({ console: { log() {}, warn() {}, info() {}, error: m => e.fallas.push(String(m).split('\n')[0].slice(0, 200)) }, Date: F, Math: Object.assign(Object.create(Math), { random: () => 0.5 }),
    Utilities: { getUuid: () => { e.uuid++; return crypto.createHash('md5').update('u' + e.uuid).digest('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5'); }, computeDigest: (a, s) => sha(s), computeHmacSha256Signature: (a, b) => sha(a + b),
      DigestAlgorithm: { SHA_256: 's', MD5: 'm', SHA_1: 'u' }, Charset: { UTF_8: 'u' }, formatDate: (d, tz, f) => fecha(d, tz, f), sleep() {}, base64Encode: b => Buffer.from(b).toString('base64'), base64Decode: b => Array.from(Buffer.from(b, 'base64')),
      base64EncodeWebSafe: b => Buffer.from(b).toString('base64url'), base64DecodeWebSafe: b => Array.from(Buffer.from(b, 'base64url')), newBlob: (b, tipo, nombre) => ({ getBytes: () => Array.from(Buffer.from(b)), getDataAsString: () => String(b), getName: () => nombre || '', getContentType: () => tipo || '', setName() { return this; }, setContentType() { return this; } }) },
    UrlFetchApp: { fetch: traer, fetchAll: l => l.map(traer) }, CalendarApp: { getCalendarById: () => null, getCalendarsByName: () => [], getAllCalendars: () => [], getDefaultCalendar: () => null },
    ContentService: { MimeType: { JSON: 'json', JAVASCRIPT: 'js', TEXT: 'txt' }, createTextOutput: t => ({ t, setMimeType(m) { this.m = m; return this; } }) },
    DriveApp: { getFolderById: () => carpeta, getRootFolder: () => carpeta, createFolder: () => carpeta, getFileById: archivo, createFile: carpeta.createFile, getFoldersByName: carpeta.getFoldersByName, getFilesByName: lote, searchFiles: lote, Access: { ANYONE_WITH_LINK: 'a', PRIVATE: 'p' }, Permission: { VIEW: 'v', NONE: 'n' } },
    MimeType: { HTML: 'text/html', PLAIN_TEXT: 'text/plain', JPEG: 'image/jpeg', PNG: 'image/png', PDF: 'application/pdf' },
    GmailApp: { sendEmail() { e.correos++; }, search: () => [], getUserLabelByName: () => null }, MailApp: { sendEmail() { e.correos++; }, getRemainingDailyQuota: () => 100 } }, propios);
  c.SpreadsheetApp = hojasDe(e, FechaHub || F); c.FechaDeEstaCaja_ = F;
  return c;
}
/* Lo que Google le da a cada proyecto por separado: los del Hub guardan; los de la biblioteca están vacíos y, si se tocan, se anota. */
const propiosDe = e => {
  const disparo = (fn, como) => ({ getHandlerFunction: () => fn, getUniqueId: () => fn + '@' + como });
  const armar = fn => { const b = { timeBased: () => b, after(ms) { b.como = 'after:' + ms; return b; }, at(d) { b.como = 'at:' + (esFecha(d) ? +d : 'no-es-fecha'); return b; }, everyHours(n) { b.como = 'cada:' + n + 'h'; return b; }, everyMinutes(n) { b.como = 'cada:' + n + 'm'; return b; },
    atHour() { return b; }, nearMinute() { return b; }, everyDays() { return b; }, onWeekDay() { return b; }, inTimezone() { return b; }, create() { const t = disparo(fn, b.como || ''); e.vivos.push(t); e.activadores.push('+' + fn + '@' + (b.como || '')); return t; } }; return b; };
  return {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in e.props ? e.props[k] : null), setProperty(k, v) { e.props[k] = String(v); return this; }, setProperties(o) { Object.keys(o).forEach(k => { e.props[k] = String(o[k]); }); return this; }, deleteProperty(k) { delete e.props[k]; return this; }, getProperties: () => Object.assign({}, e.props), getKeys: () => Object.keys(e.props) }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in e.cache ? e.cache[k] : null), put: (k, v) => { e.cache[k] = String(v); }, putAll: o => { Object.keys(o).forEach(k => { e.cache[k] = String(o[k]); }); }, remove: k => { delete e.cache[k]; }, removeAll: ks => ks.forEach(k => { delete e.cache[k]; }), getAll: ks => { const s = {}; ks.forEach(k => { if (k in e.cache) s[k] = e.cache[k]; }); return s; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) },
    ScriptApp: { getOAuthToken: () => 'doble', getScriptId: () => 'hub-de-prueba', getService: () => ({ getUrl: () => 'https://prueba.test/exec' }), getProjectTriggers: () => e.vivos.slice(), newTrigger: armar,
      deleteTrigger: t => { e.vivos = e.vivos.filter(x => x !== t); e.activadores.push('-' + t.getHandlerFunction()); }, WeekDay: { MONDAY: 1, SATURDAY: 6, SUNDAY: 7 } },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'hub@prueba.test' }), getActiveUser: () => ({ getEmail: () => 'hub@prueba.test' }), getScriptTimeZone: () => 'America/Guatemala' }
  };
};
const PROPIAS_ = Object.keys(propiosDe({}));
const trampa = e => Object.fromEntries(PROPIAS_.map(s => [s, new Proxy({}, { get: (o, m) => { e.trampa.push(s + '.' + String(m)); return () => { throw new Error('la biblioteca usó su propio ' + s); }; } })]));
const cargar = (l, ctx) => { vm.createContext(ctx); l.filter(a => a.type === 'SERVER_JS').forEach(a => vm.runInContext(a.source, ctx, { filename: a.name + '.js' })); return ctx; };
/* Los mismos datos en los dos casos, puestos en el Hub: un administrador principal y nada de IA ni de internet. */
const DATOS_ = `adminsOp_ = function () { return [{ email: 'admin@prueba.test', nombre: 'Admin', principal: true, tels: ['50200000000'], alternos: [] }]; };
  llavesAdmin_ = function (s) { return s && s.email === 'admin@prueba.test' ? adminsOp_()[0] : null; };
  claude_ = function () { return ''; }; uf_ = function (u, o) { return UrlFetchApp.fetch(u, o); }; ufAll_ = function (l) { return UrlFetchApp.fetchAll(l); };
  cupoCanal_ = function () {}; cupoFuncion_ = function () {};`;
function caja(junto, hub, parte, def) {
  const e = { uuid: 0, correos: 0, red: [], fallas: [], trampa: [], sueltos: {}, cache: {}, hojas: {}, drive: {}, vivos: [], activadores: [], props: Object.assign({}, def.props) };
  const c = google(e, propiosDe(e));
  if (parte) { const k = cargar(parte, google(e, trampa(e), c.FechaDeEstaCaja_)); c[def.simbolo] = { conectar: h => k.conectar(h) }; }   // «conectar» no termina en «_»: es lo único que Google deja ver de la biblioteca
  cargar(parte ? hub : junto, c); vm.runInContext(DATOS_, c);
  c.e = e; return c;
}
function recorrer(c, def) {
  const pasos = [], paso = (n, f) => { let v; try { v = f(); } catch (x) { v = { tiro: String(x && x.message || x) }; } let t; try { t = JSON.stringify(v === undefined ? null : v); } catch (x) { t = 'no se pudo escribir: ' + x.message; } pasos.push([n, t === undefined ? 'null' : t]); return v; };
  def.recorrido(c, paso, src => vm.runInContext(src, c));
  return pasos;
}

for (const p of Object.keys(PARTES)) {
  const def = PARTES[p], cfg = A.config(p), N = def.nombre, delParte = lista.filter(x => cfg.archivos.includes(x.name)), puerta = (lista.find(x => x.name === def.puerta) || { source: '' }).source;

  /* 1 · La frontera. */
  const r = A.separar(lista, p, { id: ID(p) });
  r.errores.forEach(e => ok(false, N + ' · 1 · ' + e));
  ok(!r.errores.length, N + ' · 1 · la frontera está al día: usa ' + r.del_hub.length + ' cosas del Hub y el Hub usa ' + r.al_hub.length + ' suyas');
  ok(J(cfg.archivos) === J(def.archivos) && J(Object.keys(cfg.se_quedan)) === J([def.puerta]) && cfg.simbolo === def.simbolo && cfg.id === p, N + ' · 1 · van aparte sus ' + def.archivos.length + ' archivos; en el Hub se queda solo la puerta');
  const chico = (parte, hub, c) => A.separar([{ name: def.archivos[0], type: 'SERVER_JS', source: parte }, { name: 'hub', type: 'SERVER_JS', source: hub }, { name: 'appsscript', type: 'JSON', source: '{}' }].concat(c && c.mas || []), p,
    { cfg: Object.assign({ id: p, nombre: N, simbolo: def.simbolo, prefijo: cfg.prefijo, archivos: [def.archivos[0]], se_quedan: {}, del_hub: [], al_hub: [], servicios: [] }, c && c.cfg) }).errores.join('|');
  ok(chico('function a_() { return 1; }', 'var X = 1;') === '' && /nuevo\.js es nuevo/.test(chico('', '', { mas: [{ name: def.archivos[0] + 'nuevo', type: 'SERVER_JS', source: '' }] })), N + ' · 1 · un archivo nuevo de ' + N + ' sin sitio no pasa');
  ok(/la frontera creció \(del_hub\): x_/.test(chico('function a_() { return x_(); }', 'function x_() {}')) && /cambia «X»/.test(chico('function a_() { X = 2; }', 'var X = 1;', { cfg: { del_hub: ['X'] } })) &&
    /al cargar el archivo/.test(chico('var Y = X + 1;', 'var X = 1;', { cfg: { del_hub: ['X'] } })), N + ' · 1 · usar algo más del Hub, cambiarle un valor o usarlo al cargar no pasa');
  const propio = delParte.filter(x => /newTrigger\(|\bScriptApp\b|\bLockService\b|\bSession\b|\binstanceof\b/.test(x.source)).map(x => x.name);
  ok(delParte.length === def.archivos.length && !propio.length && r.servicios.every(s => ['CacheService.getScriptCache', 'PropertiesService.getScriptProperties'].includes(s)),
    N + ' · 1 · ningún archivo de ' + N + ' crea activadores, usa ScriptApp, candado o sesión propios, ni mira una fecha con «instanceof»' + (propio.length ? ': ' + propio.join(', ') + '. El activador va en ' + def.puerta + '.js; una fecha se mira con Object.prototype.toString.call(v) === \'[object Date]\'' : ''));
  ok(def.activadores.every(f => new RegExp('^function ' + f + '\\(\\)', 'm').test(puerta) && puerta.includes("newTrigger('" + f + "')") && !delParte.some(x => new RegExp('^function ' + f + '\\(', 'm').test(x.source))),
    N + ' · 1 · sus activadores (' + def.activadores.join(', ') + ') viven en el Hub, en ' + def.puerta + '.js, con su nombre escrito');

  /* 2 · Lo que se queda no crece. */
  Object.entries(cfg.se_quedan).forEach(([n, q]) => { const kb = fs.statSync(path.join(RAIZ, 'apps-script', n + '.js')).size / 1000;
    ok(kb <= q.tope_kb, N + ' · 2 · ' + n + '.js se queda en el Hub con ' + kb.toFixed(1) + ' KB (tope ' + q.tope_kb + ')' + (kb > q.tope_kb ? ': lo nuevo va en un archivo de «archivos» (traslado/aparte/' + p + '.json); el tope no se sube' : '')); });

  /* 3 · Separado hace lo mismo que junto. */
  const a = caja(lista, null, null, def), b = caja(null, r.hub, r.parte, def);
  const pa = recorrer(a, def), pb = recorrer(b, def), dif = pa.filter((x, i) => x[1] !== pb[i][1]).map(x => x[0]);
  if (process.env.DETALLE) pa.forEach((x, i) => console.log('  ' + (x[1] === pb[i][1] ? '=' : '≠') + ' ' + x[0] + ': ' + x[1].slice(0, 220) + (x[1] === pb[i][1] ? '' : '\n      ' + pb[i][1].slice(0, 220))));
  const tiros = pa.filter(x => /^\{"tiro":/.test(x[1])).map(x => x[0] + ' (' + x[1].slice(9, 90) + ')');
  ok(!dif.length, N + ' · 3 · separado responde igual que junto en ' + pa.length + ' pedidos' + (dif.length ? ': cambia ' + dif.join(', ') : ''));
  ok(!tiros.length, N + ' · 3 · ningún pedido del recorrido tira' + (tiros.length ? ': ' + tiros.join(' · ') : ''));
  ok(def.hizo(a.e, pa), N + ' · 3 · y de verdad trabajó: programó y quitó sus activadores, escribió en sus hojas y leyó fechas');
  ok(J(a.e.props) === J(b.e.props) && J(a.e.cache) === J(b.e.cache), N + ' · 3 · las Propiedades y la caché quedan iguales, y en el Hub');
  ok(J(a.e.hojas) === J(b.e.hojas) && J(a.e.drive) === J(b.e.drive) && a.e.correos === b.e.correos, N + ' · 3 · las hojas, los archivos y los correos quedan iguales');
  ok(J(a.e.activadores) === J(b.e.activadores) && !a.e.activadores.some(x => /no-es-fecha/.test(x)), N + ' · 3 · los mismos activadores, puestos y quitados en el Hub: ' + (a.e.activadores.join(' ') || 'ninguno'));
  ok(J(a.e.red) === J(b.e.red) && J(a.e.fallas) === J(b.e.fallas) && J(a.e.sueltos) === J(b.e.sueltos), N + ' · 3 · mismas salidas a internet, mismos avisos de error y mismo uso de las hojas');
  ok(!b.e.trampa.length, N + ' · 3 · la biblioteca nunca usa sus propias Propiedades, caché, candado, ScriptApp ni Session' + (b.e.trampa.length ? ': ' + [...new Set(b.e.trampa)].join(', ') : ''));
  ok(r.al_hub.filter(n => new RegExp('^function ' + n + '\\(', 'm').test(delParte.map(x => x.source).join('\n'))).every(n => typeof b[n] === 'function'), N + ' · 3 · en el Hub separado sus funciones siguen siendo funciones (typeof)');

  /* 4 · El ajuste. */
  const con = (enc, k) => { const q = JSON.parse(J(P)); q.hub.aparte = { [p]: enc }; Object.assign(q[p], k); return q; }, listo = { biblioteca_id: ID(p), sincronizar: true };
  ok(/biblioteca_id/.test(tira(() => A.repartir('hub', lista, con(true, { biblioteca_id: '' })))) && /sincronizar/.test(tira(() => A.repartir('hub', lista, con(true, Object.assign({}, listo, { sincronizar: false }))))), N + ' · 4 · encender sin la biblioteca creada y sincronizada no publica');
  ok(A.repartir('hub', lista, con(false)) === lista, N + ' · 4 · apagada, el Hub sube tal cual, con ' + N + ' adentro');
  const enc = A.repartir('hub', lista, con(true, listo)), libs = JSON.parse(enc.find(x => x.name === 'appsscript').source).dependencies.libraries;
  ok(!enc.some(x => cfg.archivos.includes(x.name)) && enc.some(x => x.name === def.puerta) && libs.length === 1 && libs[0].userSymbol === def.simbolo && libs[0].libraryId === ID(p), N + ' · 4 · encendida, el Hub sube sin sus archivos, con la puerta y con su biblioteca en el manifiesto');
  ok(A.marca(con(false).hub, P) === '' && /^-p[0-9a-f]{12}$/.test(A.marca(con(true).hub, P)) && A.soloMain('hub', con(true, listo)) && A.soloMain(p, con(true, listo)) && !A.soloMain(p, con(false)), N + ' · 4 · encender cambia la huella (se publica solo) y encendida sale solo de main');
  const orden = Object.keys(P).filter(k => k[0] !== '_'), hoy = P.hub.aparte[p], pr = P[p] || {};
  ok(orden.indexOf(p) >= 0 && orden.indexOf(p) < orden.indexOf('hub') && pr.parte === p && pr.biblioteca === true && pr.acortar === true, N + ' · 4 · su proyecto está en traslado/proyectos.json, como biblioteca, antes que el Hub');
  ok(hoy === false ? pr.sincronizar === false : hoy === true && /^[\w-]{30,}$/.test(String(pr.biblioteca_id || '')) && pr.sincronizar === true,
    N + ' · 4 · el estado de hoy es coherente: ' + (hoy === false ? 'apagada y sin sincronizar (unir no crea nada en Google)' : hoy === true ? 'encendida, con su biblioteca' : '«' + hoy + '» no vale: es false (todo junto) o true (con biblioteca_id y sincronizar)'));

  /* 5 · El peso: los archivos que cambian entre junto y separado, compactados como se publican. */
  const mapa = l => Object.fromEntries(l.map(x => [x.name, x.source])), mj = mapa(lista), mh = mapa(r.hub), solo = (m, o) => Object.keys(m).filter(k => m[k] !== o[k]).map(k => ({ name: k, type: k === 'appsscript' ? 'JSON' : 'SERVER_JS', source: m[k] }));
  const pesa = l => bytes_(compactarArchivos(l, { acortar: true }).archivos), baja = pesa(solo(mj, mh)) - pesa(solo(mh, mj));
  def.baja = baja;
  ok(baja >= def.baja_kb * 1000, N + ' · 5 · encendida, el Hub baja unos ' + Math.round(baja / 1000) + ' KB (tiene que bajar ' + def.baja_kb + ' o más)');
}

/* 4 (todas a la vez) · Con el Kindle encendido y Precios y la Oferta fuera, como hoy, más Reportes y Pruebas encendidas. */
{ const q = JSON.parse(J(P)), man = l => JSON.parse(l.find(x => x.name === 'appsscript').source);
  Object.keys(PARTES).forEach(p => { q.hub.aparte[p] = true; Object.assign(q[p], { biblioteca_id: ID(p), sincronizar: true }); });
  let todo = null; const err = tira(() => { todo = A.repartir('hub', lista, q); });
  const quitados = Object.keys(q.hub.aparte).filter(p => q.hub.aparte[p] !== false).reduce((l, p) => l.concat(A.config(p).archivos), []);
  ok(!err && todo && !todo.some(x => quitados.includes(x.name)) && J(man(todo).dependencies.libraries.map(x => x.userSymbol).sort()) === J(A.encendidas(q.hub).map(p => A.config(p).simbolo).sort()),
    'Las dos · 4 · con todas las partes a la vez (' + Object.keys(q.hub.aparte).map(p => p + ': ' + q.hub.aparte[p]).join(', ') + ') el Hub se reparte sin chocar' + (err ? ': ' + err.slice(0, 300) : ''));
  const total = Object.values(PARTES).reduce((s, d) => s + (d.baja || 0), 0);
  ok(total >= 200000, 'Las dos · 5 · encendidas, el Hub baja unos ' + Math.round(total / 1000) + ' KB: más de los 150 KB de margen que pide el aviso de tamaño (.github/tamano-apps-script.js)'); }

console.log(fallo ? '\nPartes aparte: algo falló.' : '\nPartes aparte: ' + cuenta + ' comprobaciones, todas bien.');
process.exit(fallo);
