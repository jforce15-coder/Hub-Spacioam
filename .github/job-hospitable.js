/* Prueba con dobles del trabajo en la nube de la bandeja (Servidor A, rebanada 1): trabajos/hospitable-bandeja/index.mjs y
   apps-script/jobhospitable.js, sin Google ni Hospitable. Revisa:
   1. el trabajo elige las MISMAS conversaciones que el respaldo del Hub (sincronizarInbox_ + respaldoPorLeer_), pasada
      tras pasada (activas siempre, quietas cada 60 min, las 15 más recientes, la cola y el log);
   2. pide en Hospitable las mismas rutas que el Hub (letra por letra en Código.js);
   3. con la bandera apagada no llama a Hospitable; prendida, escribe con UN solo batchUpdate y nunca en ALMA_INBOX;
   4. en el Hub: sin la bandera todo sigue igual; con la bandera y una corrida nueva, la pasada relee las del trabajo y
      hosp_ contesta con sus respuestas sin ir a internet (solo durante la pasada); si el trabajo no corre en 30 min, el
      Hub vuelve a sondear solo.
   node .github/job-hospitable.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const JOBF = path.join(DIR, '..', 'trabajos', 'hospitable-bandeja', 'index.mjs');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'), JH = fs.readFileSync(path.join(DIR, 'jobhospitable.js'), 'utf8'), CUPO = fs.readFileSync(path.join(DIR, 'cupo.js'), 'utf8');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };
const INBOX_CAB = JSON.parse(/const INBOX_CAB_ = (\[[^\]]*\]);/.exec(COD)[1].replace(/'/g, '"'));
const H = 3600000, MIN = 60000, T0 = Date.parse('2026-11-26T15:00:00Z');

function hoja(cab, filas0) {
  const filas = [cab.slice()].concat(filas0 || []);
  return {
    filas, getLastRow: () => { let n = filas.length; while (n > 1 && (filas[n - 1] || []).every(x => x === '' || x == null)) n--; return n; }, getLastColumn: () => cab.length,
    appendRow: r => { const n = filas.length; let k = n; while (k > 1 && (filas[k - 1] || []).every(x => x === '' || x == null)) k--; filas.splice(k, 0, r.slice()); },
    getRange: (r, c, nr, nc) => ({
      getValues: () => { const out = []; for (let i = 0; i < (nr || 1); i++) { const row = filas[r - 1 + i] || []; out.push(Array.from({ length: nc || 1 }, (_, j) => row[c - 1 + j] === undefined ? '' : row[c - 1 + j])); } return out; },
      setValue: v => { filas[r - 1] = filas[r - 1] || []; filas[r - 1][c - 1] = v; },
      setValues: vs => vs.forEach((row, i) => { filas[r - 1 + i] = filas[r - 1 + i] || []; row.forEach((v, j) => { filas[r - 1 + i][c - 1 + j] = v; }); })
    })
  };
}
/* Una bandeja de mentira: 3 activas (minutos), 17 quietas (horas), 2 viejas (> 48 h), una de WhatsApp, una consulta. */
function filasBandeja(ahora) {
  const fila = (id, t) => { const r = INBOX_CAB.map(() => ''); r[0] = id; r[10] = new Date(t).toISOString(); return r; };
  const out = [];
  for (let i = 0; i < 3; i++) out.push(fila('0000000' + i + '-aaaa-4aaa-8aaa-00000000000' + i, ahora - (10 + i) * MIN));
  for (let i = 0; i < 17; i++) out.push(fila('1111111' + (i % 10) + '-bbbb-4bbb-8bbb-0000000000' + String(i).padStart(2, '0'), ahora - (5 + i) * H));
  out.push(fila('wa:50255550101', ahora - 30 * MIN), fila('inq:2222aaaa-cccc-4ccc-8ccc-000000000001', ahora - 40 * MIN));
  out.push(fila('3333aaaa-dddd-4ddd-8ddd-000000000001', ahora - 60 * H), fila('3333aaaa-dddd-4ddd-8ddd-000000000002', ahora - 70 * H));
  return out;
}
const COLA_IDS = ['4444aaaa-eeee-4eee-8eee-000000000001', '', '0000000' + 0 + '-aaaa-4aaa-8aaa-000000000000'];

(async () => {
  const J = await import(require('url').pathToFileURL(path.resolve(JOBF)).href);

  /* ── 1 ── la misma elección que el Hub, pasada tras pasada (cada 15 min, 2 h). */
  {
    const props = {}, cache = {}; let ahora = T0;
    const DateF = function (...a) { return a.length ? new Date(...a) : new Date(ahora); }; DateF.now = () => ahora; DateF.parse = Date.parse; DateF.prototype = Date.prototype;
    const inbox = hoja(INBOX_CAB, filasBandeja(T0)), cola = hoja(['recibido', 'reservation_id'], COLA_IDS.map(id => ['x', id])), logS = hoja(['fecha', 'reservation_id'], []);
    let hub = null;
    const x = vm.createContext({ console: { log() {}, error() {} }, JSON, Date: DateF, Math, String, Number, Object, Array, isNaN,
      CFG: { TAB_COLA: 'ALMA_COLA', TAB_LOG: 'ALMA_LOG' }, INBOX_CAB_: INBOX_CAB, CUPO_RESPALDO_ACTIVA_H_: 2,
      s_: v => (v == null || typeof v === 'object' ? '' : String(v)), hojaInbox_: () => inbox, hoja_: t => (t === 'ALMA_COLA' ? cola : logS),
      cupoIntervalo_: n => ({ CUPO_RESPALDO_MIN: 15, CUPO_RESPALDO_QUIETA_MIN: 60 })[n], cupoRespaldoMin_: () => 15,
      PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
      CacheService: { getScriptCache: () => ({ getAll: ks => { const r = {}; ks.forEach(k => { if (k in cache) r[k] = cache[k]; }); return r; }, putAll: m => Object.assign(cache, m) }) },
      repararConsultas() {}, repararHilosConsultas() {} });
    vm.runInContext(['sincronizarInbox_', 'sincronizarInboxLeer_', 'respaldoPorLeer_'].map(f => sacar(COD, f)).join('\n') + '\nfunction sincronizarInboxReleer_(l) { __hub(l); }', x);
    x.__hub = l => { hub = l.slice(); };
    let marcas = {}, iguales = 0, pasadas = 0;
    for (let m = 0; m <= 120; m += 15) {
      ahora = T0 + m * MIN; hub = null; x.sincronizarInbox_();
      const r = J.elegir({ inbox: inbox.filas.slice(1), cola: COLA_IDS, log: [], zona: 'America/Guatemala', marcas, ahora, quietaMin: 60 });
      marcas = r.marcas; pasadas++;
      if (hub && JSON.stringify(hub) === JSON.stringify(r.leer)) iguales++; else console.log('  hub ' + JSON.stringify(hub) + '\n  job ' + JSON.stringify(r.leer));
    }
    ok(iguales === pasadas, '1 · el trabajo elige las mismas conversaciones que el Hub en cada pasada (' + iguales + ' de ' + pasadas + ')');
    const fecha = J.msDe(46352.375, 'America/Guatemala');   // 2026-11-26 09:00 en Guatemala = 15:00 UTC
    ok(fecha === T0, '1 · una fecha de la hoja (número de serie) se lee en la zona de la hoja (' + new Date(fecha).toISOString() + ')');
  }

  /* ── 2 ── las mismas rutas que el Hub. */
  {
    const en = (s, re) => re.test(s.replace(/\s+/g, ' '));
    ok(en(sacar(COD, 'hiloConv_'), /hosp_\('get', '\/reservations\/' \+ uid \+ '\/messages'\)/) && J.rutaMensajes('X') === '/reservations/X/messages', '2 · mensajes de una reserva');
    ok(en(sacar(COD, 'preContexto_'), /'\/reservations\/' \+ resId \+ '\?include=properties,property,guest'/) && J.rutaReserva('X') === '/reservations/X?include=properties,property,guest', '2 · la ficha de la reserva');
    ok(en(sacar(COD, 'reservaDeConsulta_'), /'\/reservations\?conversation_id=' \+ encodeURIComponent\(cid\) \+ '&per_page=5'/) && J.rutaBuscarReserva('a b') === '/reservations?conversation_id=a%20b&per_page=5', '2 · si la consulta ya es reserva');
    ok(en(sacar(COD, 'hiloConv_'), /'\/inquiries\/' \+ uid \+ '\?include=messages'/) && J.rutaConsultaMensajes('U') === '/inquiries/U?include=messages', '2 · mensajes de una consulta');
    ok(en(sacar(COD, 'inquiryDatos_'), /'\/inquiries\/' \+ uuid \+ '\?include=properties,listings,guest'/) && J.rutaConsulta('U') === '/inquiries/U?include=properties,listings,guest', '2 · la ficha de una consulta');
    const pedidas = []; const get = async r => { pedidas.push(r); return { code: 200, json: { data: r.indexOf('conversation_id') > 0 ? [{ id: 'RES-1' }] : [] } }; };
    await J.leerConversacion('inq:U1', { vinc: {}, detalle: () => true, get });
    ok(JSON.stringify(pedidas) === JSON.stringify(['/reservations?conversation_id=U1&per_page=5', '/reservations/RES-1/messages', '/reservations/RES-1?include=properties,property,guest']), '2 · consulta que ya es reserva: busca, y lee la reserva (' + pedidas.join(' · ') + ')');
    pedidas.length = 0; await J.leerConversacion('inq:U2', { vinc: { inqres_U2: 'RES-2' }, detalle: () => false, get });
    ok(JSON.stringify(pedidas) === JSON.stringify(['/reservations/RES-2/messages']), '2 · consulta ya ligada (ALMA_VINCULOS): solo los mensajes de la reserva');
    pedidas.length = 0; await J.leerConversacion('wa:50255550101', { vinc: {}, detalle: () => true, get });
    ok(pedidas.length === 0, '2 · WhatsApp, llamadas, redes y correo nunca van a Hospitable');
    const t = 'x'.repeat(J.TROZO * 2 + 7), p = J.trozos(t);
    ok(p.length === J.PARTES && p.join('') === t && J.trozos('y'.repeat(J.TROZO * J.PARTES + 1)) === null, '2 · el JSON va en trozos que cabe en las celdas y vuelve igual');
  }

  /* ── 3 ── la corrida: bandera apagada y prendida. */
  async function corrida(activo, extra) {
    const escrituras = [], lecturas = [], llamadas = [];
    const inbox = filasBandeja(T0).map(r => r.slice(0, 11));
    const jobsFilas = [J.JOBS_CAB.slice(), ['hospitable_bandeja', activo, '', '', '', '', '', (extra && extra.estado) || '', String((extra && extra.filas) || ''), '', '']];
    const tabla = { 'ALMA_JOBS': jobsFilas, 'ALMA_INBOX': inbox, 'ALMA_COLA!1:1': [['recibido', 'reservation_id']], 'ALMA_LOG!1:1': [['fecha', 'x', 'reservation_id']], 'ALMA_VINCULOS': [['inqres_x', 'y']],
      'ALMA_COLA!B': COLA_IDS.map(v => [v]), 'ALMA_LOG!C': [] };
    const hojas = {
      meta: async () => ({ properties: { timeZone: 'America/Guatemala' }, sheets: ['ALMA_JOBS', 'ALMA_JOB_HOSP', 'ALMA_INBOX', 'ALMA_COLA', 'ALMA_LOG', 'ALMA_VINCULOS'].map(t => ({ properties: { title: t, gridProperties: { rowCount: 1000 } } })) }),
      leer: async rangos => { lecturas.push(...rangos); return rangos.map(r => { const k = Object.keys(tabla).find(k => r.indexOf(k) === 0); return k ? tabla[k] : []; }); },
      escribir: async data => { escrituras.push(data); }
    };
    const hospitable = async ruta => { llamadas.push(ruta); return ruta.indexOf('11111110') >= 0 ? { code: 429, texto: '' } : { code: 200, json: { data: [] }, texto: '{"data":[]}' }; };
    const r = await J.correr({ hojas, hospitable, ahora: T0, log() {} });
    return { r, escrituras, lecturas, llamadas };
  }
  {
    const a = await corrida('0');
    ok(a.llamadas.length === 0 && a.escrituras.length === 1 && a.escrituras[0].length === 1 && /^ALMA_JOBS!C2:K2$/.test(a.escrituras[0][0].range) && /en espera/.test(a.escrituras[0][0].values[0][2]),
      '3 · bandera apagada: ni una llamada a Hospitable; solo anota «en espera» en ALMA_JOBS');
    const b = await corrida('1', { filas: 40 });
    const todas = [].concat(...b.escrituras), rangos = todas.map(d => d.range);
    ok(b.escrituras.length === 1, '3 · bandera prendida: UN solo batchUpdate (' + b.escrituras.length + ')');
    ok(!rangos.some(r => /INBOX/.test(r)) && rangos.some(r => /^ALMA_JOB_HOSP!A2:W41$/.test(r)) && rangos.some(r => /^ALMA_JOBS!C2:K2$/.test(r)), '3 · escribe solo ALMA_JOB_HOSP y ALMA_JOBS, nunca ALMA_INBOX (' + rangos.join(', ') + ')');
    const datos = todas.find(d => /JOB_HOSP/.test(d.range)).values, llenas = datos.filter(f => f[0]);
    ok(datos.length === 40 && llenas.length > 0 && llenas.every(f => f[1] === '200' && f.length === 23), '3 · guarda solo las respuestas 200 y borra lo que quedó de la corrida anterior (' + llenas.length + ' guardadas, ' + datos.length + ' filas)');
    ok(!llenas.some(f => /11111110/.test(f[0])) && /429/.test(todas.find(d => /JOBS!/.test(d.range)).values[0][3]), '3 · lo que Hospitable no contestó (429) no se guarda: el Hub lo pide él mismo');
    const est = todas.find(d => /JOBS!/.test(d.range)).values[0];
    ok(est[0] === new Date(T0).toISOString() && est[1] === '1' && JSON.parse(est[4]).length === b.r.leer.length && JSON.parse(est[5]).isync, '3 · la corrida, las conversaciones y las marcas quedan en ALMA_JOBS');
    ok(b.lecturas.length <= 7, '3 · lee la hoja en dos lecturas en lote (' + b.lecturas.length + ' rangos)');
  }

  /* ── 4 ── el Hub. */
  function hub(o) {
    o = o || {};
    const props = Object.assign({}, o.props || {}); let ahora = o.ahora || T0;
    const DateF = function (...a) { return a.length ? new Date(...a) : new Date(ahora); }; DateF.now = () => ahora; DateF.parse = Date.parse; DateF.prototype = Date.prototype;
    const tabs = {}, red = [], leidas = [];
    const x = vm.createContext({ console: { log() {}, error() {} }, JSON, Date: DateF, Math, String, Number, Object, Array, isNaN,
      CFG: { SHEET_ALMA_ID: 'hoja', TAB_COLA: 'ALMA_COLA', TAB_LOG: 'ALMA_LOG' },
      PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
      hojaCrear_: (n, cab) => tabs[n] || (tabs[n] = hoja(cab, [])),
      uf_: u => { red.push(u); return { getResponseCode: () => 200, getContentText: () => '{"data":[{"id":"de-internet"}]}', getHeaders: () => ({}) }; },
      cupoIntervalo_: () => 15, cupoRespaldoMin_: () => 15, repararConsultas() {}, repararHilosConsultas() {},
      ScriptApp: { getOAuthToken: () => 'tok' },
      hiloConv_: id => { leidas.push(id); return { code: 0 }; } });
    vm.runInContext(JH + '\n' + ['sincronizarInbox_', 'sincronizarInboxLeer_', 'hosp_'].map(f => sacar(COD, f)).join('\n') +
      '\nfunction sincronizarInboxReleer_(l) { l.forEach(function (id) { hiloConv_(id); }); if (l.length) __pre.push(hosp_("get", "/reservations/" + l[0] + "/messages")); }' +
      '\nfunction hojaInbox_() { return { getLastRow: () => 1 }; } function hoja_() { return { getLastRow: () => 1 }; } function respaldoPorLeer_(t) { __normal.push(1); return t; } function s_(v) { return v == null ? "" : String(v); }', x);
    x.__pre = []; x.__normal = [];
    const corrida = (t, ids, rutas) => {
      const jobs = x.hojaCrear_('ALMA_JOBS', x.JOBS_CAB_); x.jobHospFila_(jobs);
      jobs.filas[1][2] = new Date(t).toISOString(); jobs.filas[1][3] = '1'; jobs.filas[1][6] = JSON.stringify(ids);
      const hs = x.hojaCrear_('ALMA_JOB_HOSP', x.JOBH_CAB_); hs.filas.length = 1;
      Object.keys(rutas).forEach(r => hs.filas.push([r, '200', new Date(t).toISOString(), JSON.stringify(rutas[r]).slice(0, 5), JSON.stringify(rutas[r]).slice(5)]));
    };
    return { x, props, tabs, red, leidas, corrida, mover: m => { ahora += m; }, hora: () => ahora };
  }
  {
    const h = hub();
    h.x.sincronizarInbox_();
    ok(h.x.__normal.length === 1 && h.tabs.ALMA_JOBS.filas[1][1] === '0' && h.props.JOB_HOSP_ESPEJO === '0', '4 · sin la bandera: el respaldo de siempre y la hoja dice activo = 0');
    const escrito = h.tabs.ALMA_JOBS.filas[1].slice(); h.mover(MIN); h.x.sincronizarInbox_();
    ok(JSON.stringify(h.tabs.ALMA_JOBS.filas[1]) === JSON.stringify(escrito), '4 · la bandera se copia a la hoja solo cuando cambia');
  }
  {
    const h = hub({ props: { JOB_HOSPITABLE_ON: '1' } });
    h.x.sincronizarInbox_();
    ok(h.x.__normal.length === 1 && h.tabs.ALMA_JOBS.filas[1][1] === '1', '4 · bandera prendida pero el trabajo aún no corre: el Hub sigue sondeando');
    h.mover(3 * MIN); h.corrida(h.hora() - MIN, ['RES-A', 'wa:50255550101'], { '/reservations/RES-A/messages': { data: [{ body: 'hola' }] } });
    h.props.INBOX_SYNC = String(h.hora());   // aunque el respaldo de siempre no toque, la corrida nueva se aplica
    h.x.sincronizarInbox_();
    const r = h.x.__pre[0] || {};
    ok(JSON.stringify(h.leidas) === JSON.stringify(['RES-A', 'wa:50255550101']) && h.x.__normal.length === 1, '4 · corrida nueva: relee las conversaciones del trabajo, sin elegir otras (' + h.leidas.join(', ') + ')');
    ok(r.code === 200 && r.json.data[0].body === 'hola' && h.red.length === 0, '4 · hosp_ contesta con lo que trajo el trabajo, sin ir a internet');
    ok(h.x.hosp_('get', '/reservations/RES-A/messages').json.data[0].id === 'de-internet' && h.red.length === 1, '4 · fuera de la pasada del respaldo, hosp_ va a internet como siempre (la voz y la cola leen fresco)');
    const ult = JSON.parse(h.props.JOB_HOSP_ULTIMA || '{}');
    ok(ult.usadas === 1 && ult.conversaciones === 2 && h.props.JOB_HOSP_APLICADA, '4 · la pasada anota qué aplicó (para job_estado)');
    const antes = h.leidas.length; h.mover(3 * MIN); h.x.sincronizarInbox_();
    ok(h.leidas.length === antes && h.x.__normal.length === 1, '4 · la misma corrida no se aplica dos veces y el Hub no sondea');
    h.mover(31 * MIN); h.x.sincronizarInbox_();
    ok(h.x.__normal.length === 2, '4 · si el trabajo no corre en 30 min, el Hub vuelve a sondear solo');
    const e = h.x.jobEstado_();
    ok(e.ok && e.bandera && e.trabajo.conversaciones === 2 && e.hub.sondea_el_hub === true && !/50255550101/.test(JSON.stringify(e)), '4 · job_estado: bandera, última corrida y quién sondea, sin datos de personas');
  }
  {
    const h = hub(); h.x.jobPrender_(true);
    const on = h.props.JOB_HOSPITABLE_ON === '1' && h.tabs.ALMA_JOBS.filas[1][1] === '1';
    h.x.jobPrender_(false);
    ok(on && h.props.JOB_HOSPITABLE_ON === '0' && h.tabs.ALMA_JOBS.filas[1][1] === '0', '4 · job_prender prende y apaga la bandera y la copia a la hoja al momento');
  }
  {
    const h = hub(); const r = h.x.jobCompartir_('juan@ejemplo.test');
    ok(!r.ok && h.red.length === 0, '4 · job_compartir solo comparte con la cuenta de servicio hub-trabajos, nunca con una persona');
    const r2 = h.x.jobCompartir_('hub-trabajos@spacioam-hub-01.iam.gserviceaccount.com');
    ok(r2.ok && /sendNotificationEmail=false/.test(h.red[0]), '4 · y sin correo de aviso');
  }
  process.exit(fallo);
})().catch(e => { console.log('::error::' + (e.stack || e)); process.exit(1); });
