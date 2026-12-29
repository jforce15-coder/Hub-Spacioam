/* Repaso de Hospitable (apps-script/hosprecupera.js), con el código de verdad de la bandeja y de los cambios de reserva y con
   Hospitable, las hojas y los avisos de mentira. Datos inventados. Revisa que encuentre lo que no llegó por el aviso, que no lo
   repita, que no gaste de más y que nunca le escriba a un huésped ni ponga nada en ALMA_COLA.
   Uso: node .github/hosp-recupera.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
let fallos = 0; const ok = (b, q) => { console.log((b ? '✓ ' : '::error::✗ ') + q); if (!b) fallos++; };
const MIN = 60000, H = 60 * MIN, DIA = 24 * H, T0 = Date.parse('2026-06-10T15:00:00Z');
const U = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), iso = t => new Date(t).toISOString(), dia = n => iso(T0 + n * DIA).slice(0, 10);

function hojaFalsa(cab) {
  const f = [cab.slice()];
  const rango = (r, c, nr = 1, nc = 1) => ({
    getRow: () => r, getValue: () => (f[r - 1] || [])[c - 1] ?? '', getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (f[r - 1 + i] || [])[c - 1 + j] ?? '')),
    setValue(v) { (f[r - 1] = f[r - 1] || [])[c - 1] = v; return this; }, setValues(vs) { vs.forEach((fila, i) => fila.forEach((v, j) => { (f[r - 1 + i] = f[r - 1 + i] || [])[c - 1 + j] = v; })); return this; }, setNumberFormat() { return this; },
    createTextFinder: t => ({ matchEntireCell() { return this; }, findNext: () => { for (let i = 0; i < nr; i++) if (String((f[r - 1 + i] || [])[c - 1] ?? '') === t) return rango(r + i, c); return null; },
      replaceAllWith: v => { for (let i = 0; i < nr; i++) if (String((f[r - 1 + i] || [])[c - 1] ?? '') === t) f[r - 1 + i][c - 1] = v; } })
  });
  return { f, getName: () => cab.nombre || '', getLastRow: () => f.length, getLastColumn: () => cab.length, getMaxRows: () => 1000, appendRow(x) { f.push(x.slice()); }, deleteRow(i) { f.splice(i - 1, 1); }, getRange: rango, getDataRange: () => rango(1, 1, f.length, cab.length), setFrozenRows() {} };
}

function caja(o = {}) {
  const S = { ahora: T0, props: { INBOX_SYNC: '0' }, cache: {}, hojas: {}, reservas: [], consultas: [], hilos: {}, pedidas: [], escritos: [], push: [], cambiosPush: [], correos: [], salidas: 0, falla: {} };
  class Fecha extends Date { constructor(...a) { a.length ? super(...a) : super(S.ahora); } static now() { return S.ahora; } }
  const propiedades = Array.from({ length: o.propiedades || 3 }, (_, i) => ({ id: 'P' + i, name: 'Casa ' + i }));
  const hosp = (metodo, ruta, cuerpo) => {
    if (metodo !== 'get' || cuerpo) { S.escritos.push(metodo + ' ' + ruta); return { code: 200, json: {} }; }
    S.pedidas.push(ruta); if (S.alPedir) S.alPedir(ruta);
    const u = new URL('https://x.test' + ruta), q = u.searchParams, p = u.pathname, k = Object.keys(S.falla).find(x => ruta.indexOf(x) === 0); if (k) return { code: S.falla[k], json: null };
    if (p === '/properties') return { code: 200, json: { data: propiedades } };
    if (p === '/reservations' || p === '/inquiries') {
      let L = p === '/inquiries' ? S.consultas : S.reservas;
      if (q.get('conversation_id')) L = L.filter(x => x.conversation_id === q.get('conversation_id'));
      else {
        const ps = q.getAll('properties[]'); L = L.filter(x => ps.includes(x.properties[0].id));
        if (q.get('last_message_at')) L = L.filter(x => x.last_message_at && Date.parse(x.last_message_at) > Date.parse(q.get('last_message_at').replace(' ', 'T') + 'Z'));
        if (q.get('start_date')) L = L.filter(x => x.arrival_date >= q.get('start_date') && x.arrival_date <= q.get('end_date') && q.getAll('status[]').includes(x.reservation_status.current.category));
      }
      const n = Number(q.get('per_page')), pg = Number(q.get('page') || 1); return { code: 200, json: { data: JSON.parse(JSON.stringify(L.slice((pg - 1) * n, pg * n))), meta: { last_page: Math.max(1, Math.ceil(L.length / n)) } } };
    }
    let m = /^\/reservations\/([^/]+)\/messages$/.exec(p); if (m) return { code: 200, json: { data: S.hilos[m[1]] || [] } };
    m = /^\/reservations\/([^/]+)$/.exec(p); if (m) { const d = (S.vivas || {})[m[1]] || S.reservas.find(x => x.id === m[1]); return d ? { code: 200, json: { data: JSON.parse(JSON.stringify(d)) } } : { code: 404, json: null }; }
    m = /^\/inquiries\/([^/]+)$/.exec(p); if (m) { const d = S.consultas.find(x => x.id === m[1]); return d ? { code: 200, json: { data: Object.assign({}, d, { messages: S.hilos[m[1]] || [] }) } } : { code: 404, json: null }; }
    return { code: 404, json: null };
  };
  const hoja = (n, cab) => S.hojas[n] || (S.hojas[n] = hojaFalsa(Object.assign(cab.slice(), { nombre: n })));
  const g = { console: { log() {}, warn() {}, error: x => S.error = String(x) }, Date: Fecha, JSON, Math, String, Number, Object, Array, RegExp, isNaN, encodeURIComponent, decodeURIComponent, URL,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => S.props[k] ?? null, setProperty: (k, v) => { S.props[k] = String(v); }, deleteProperty: k => { delete S.props[k]; }, getProperties: () => S.props }) },
    CacheService: { getScriptCache: () => { const v = k => (S.cache[k] && S.cache[k].t > S.ahora ? S.cache[k].v : null); return { get: v, put: (k, x, s) => { S.cache[k] = { v: String(x), t: S.ahora + (s || 600) * 1000 }; }, getAll: ks => Object.fromEntries(ks.filter(k => v(k) !== null).map(k => [k, v(k)])), putAll: (m, s) => Object.keys(m).forEach(k => { S.cache[k] = { v: String(m[k]), t: S.ahora + s * 1000 }; }), remove: k => { delete S.cache[k]; }, removeAll: ks => ks.forEach(k => { delete S.cache[k]; }) }; } },
    Utilities: { formatDate: (d, z, f) => iso(d).slice(0, /HH/.test(f) ? 19 : 10).replace('T', ' '), sleep() {}, Charset: {}, DigestAlgorithm: {} }, LockService: {}, SpreadsheetApp: {}, ScriptApp: {}, Session: {}, UrlFetchApp: {} };
  vm.createContext(g);
  ['Código.js', 'bandejareserva.js', 'hosprecupera.js'].forEach(f => { try { vm.runInContext(leer(f), g, { filename: f }); } catch (e) { if (f !== 'hosprecupera.js') throw e; } });
  Object.assign(g, { uf_: (url, opt) => { const r = hosp(String(opt.method).toLowerCase(), url.slice(g.CFGX.length), opt.payload); S.salidas++; return { getResponseCode: () => r.code, getContentText: () => JSON.stringify(r.json), getHeaders: () => ({}) }; }, celdaTexto_: x => x, notificar_: (w, t, x) => { S.correos.push(t + ' | ' + x); }, chatPrincipal_: () => ({ email: 'jefe@ejemplo.test' }), candadoTomar_: () => (S.sinCandado ? null : () => {}), hojaCrear_: hoja, hojaInbox_: () => hoja('ALMA_INBOX', vm.runInContext('INBOX_CAB_', g)), hoja_: n => hoja(n, ['recibido', 'message_id', 'reservation_id']),
    ssAlma_: () => ({ getSheetByName: n => S.hojas[n] || null, getSheets: () => Object.values(S.hojas) }), buscarReserva_: () => null, leerTabla_: () => [], leerTablaHoja_: () => [], archivoBuscar_: () => [], waHilo_: () => [], mezclarEnvios_: (i, h) => h,
    cupoRespaldoMin_: () => 15, cupoAgotado_: () => !!S.agotado, celdaSegura_: x => x, amlsSucio_: c => { S.amano = (S.amano || []).concat(c); },
    pushNuevo_: (id, q, p, t) => { S.push.push({ id, q, p, t }); }, pushA_: (a, t, x) => { S.cambiosPush.push(t + ' | ' + x); return { ok: true }; } });
  g.CFGX = vm.runInContext('CFG.HOSPITABLE_API', g);
  /* La primera vuelta ya pasó, salvo en los casos que la prueban. */
  if (!o.primera) S.props.RECUP_CONV_AL_DIA = 'antes';
  S.g = g; S.cola = () => (S.hojas.ALMA_COLA ? S.hojas.ALMA_COLA.f.length - 1 : 0);
  S.fila = id => { const h = S.hojas.ALMA_INBOX, c = vm.runInContext('INBOX_CAB_', g), v = h && h.f.slice(1).find(x => x[0] === id); return v ? Object.fromEntries(c.map((k, i) => [k, v[i]])) : null; };
  S.pasa = (min = 15) => { S.ahora += min * MIN; g.VINC__ = null; vm.runInContext('VINC_.mapa = null', g); const n = S.pedidas.length, sal = S.salidas, r = g.hospRecuperar_ ? g.hospRecuperar_() : null; S.ultimas = S.pedidas.slice(n); S.exacto = !r || r.llamadas === S.salidas - sal; return r; };
  S.reserva = (n, x = {}) => { const r = Object.assign({ id: U(n), code: 'HMPRUEBA' + n, conversation_id: U(5000 + n), platform: 'airbnb', arrival_date: dia(5), departure_date: dia(8), guests: { total: 2 }, reservation_status: { current: { category: 'accepted' } }, properties: [propiedades[0]], guest: { first_name: 'Persona', last_name: 'Prueba' + n } }, x); S.reservas.push(r); return r; };
  S.msg = (id, x, t, quien = 'guest', auto) => { (S.hilos[id] = S.hilos[id] || []).push({ id: S.pedidas.length + t, sender_type: quien, body: x, created_at: iso(t), source: auto ? 'automated' : 'platform', sender: { first_name: 'Persona' } }); const d = S.reservas.concat(S.consultas).find(y => y.id === id); if (d) d.last_message_at = iso(t); };
  return S;
}
const estado = (r, c) => { r.reservation_status = { current: { category: c } }; };
const callado = S => S.cola() === 0 && S.escritos.length === 0;

/* 1 · Una reserva y una consulta que el Hub no conoce. */
{ const S = caja(), r = S.reserva(1); S.msg(r.id, 'Hola, ¿hay parqueo?', T0 - 20 * MIN);
  S.consultas.push({ id: U(900), conversation_id: U(900), platform: 'airbnb', arrival_date: dia(20), departure_date: dia(22), properties: [{ id: 'P1', name: 'Casa 1' }], guest: { first_name: 'Otra', last_name: 'Persona' } }); S.msg(U(900), '¿Está libre?', T0 - 30 * MIN);
  const x = S.pasa(), f = S.fila(r.id), q = S.fila('inq:' + U(900));
  ok(f && f.ultimo_texto === 'Hola, ¿hay parqueo?' && f.codigo === 'HMPRUEBA1' && f.propiedad === 'Casa 0' && f.ultimo_de === 'guest', '1 · la reserva que el Hub no conocía entra a la bandeja con su mensaje, código y propiedad');
  ok(q && q.ultimo_texto === '¿Está libre?' && q.propiedad === 'Casa 1' && q.tipo === 'consulta', '1 · la consulta que no conocía también');
  ok(S.push.length === 2 && x.conversaciones.nuevas === 2, '1 · el equipo recibe el aviso de mensaje nuevo de siempre, uno por conversación');
  ok(callado(S), '1 · nada sale a un huésped ni entra a la cola de Alma');
  const y = S.pasa(), z = S.pasa(); ok(S.push.length === 2 && y.conversaciones.releidas === 0 && z.conversaciones.releidas === 0, '1 · en las pasadas siguientes no se repite');
  S.msg(r.id, '¿Me leen?', S.ahora - 6 * MIN); S.pasa(); ok(S.fila(r.id).ultimo_texto === '¿Me leen?' && S.push.length === 3, '1 · otro mensaje que falta en una conversación conocida: entra y avisa una vez'); }

/* 2 · Edad, espera y quién habló de último. */
{ const S = caja(), v = S.reserva(1), a = S.reserva(2), n = S.reserva(3), e = S.reserva(4), s = S.reserva(5); estado(s, 'request');
  S.msg(v.id, 'Hace tres días', T0 - 72 * H); S.msg(a.id, 'Hace diez horas', T0 - 10 * H); S.msg(n.id, 'Recién', T0 + 12 * MIN); S.msg(e.id, 'Pregunta', T0 - 2 * H); S.msg(e.id, 'Respuesta del equipo', T0 - H, 'host'); S.msg(s.id, 'Quiero reservar', T0 - H);
  S.pasa(); ok(!S.fila(v.id), '2 · un mensaje de más de 48 h no se toca');
  ok(S.fila(a.id) && !S.push.some(p => p.id === a.id), '2 · uno de más de 6 h entra a la bandeja sin aviso');
  ok(!S.fila(n.id), '2 · los de los últimos 5 min se le dejan al aviso de Hospitable');
  ok(S.fila(e.id).ultimo_de === 'host' && !S.push.some(p => p.id === e.id), '2 · si el equipo ya contestó, sin aviso');
  ok(!!S.fila(s.id) && callado(S), '2 · quien solo mandó una solicitud se ve en la bandeja y Alma no le escribe'); }

/* 2b · Avisa solo si el mensaje del huésped es más nuevo que lo que la fila tenía antes de releer. */
{ const S = caja(), r = S.reserva(1); S.msg(r.id, 'Gracias', T0 - 3 * H); S.pasa(); const n = S.push.length; S.msg(r.id, 'Tu reserva está confirmada', T0 - H, 'host', true);
  const x = S.pasa(); ok(n === 1 && x.conversaciones.releidas === 1 && S.push.length === 1, '2b · un automático que la bandeja no anotó: se relee y no avisa otra vez el mensaje viejo');
  S.msg(r.id, 'Otra pregunta', S.ahora - 6 * MIN); S.msg(r.id, 'Recordatorio', S.ahora - 5.5 * MIN, 'host', true); S.pasa(); ok(S.push.length === 2 && S.push[1].t === 'Otra pregunta', '2b · un mensaje nuevo del huésped, con un automático encima: avisa una vez'); }
{ const S = caja(), r = S.reserva(1); S.msg(r.id, '¿Hay parqueo?', T0 - H);
  let ya = false; S.alPedir = u => { if (!ya && u.indexOf('/inquiries') === 0) { ya = true; S.g.inboxUpsert_(r.id, { huesped: 'Persona', ultimo_texto: '¿Hay parqueo?', ultimo_de: 'guest', ultimo_ts: iso(T0 - H), ultimo_guest_ts: iso(T0 - H) }); } };
  S.pasa(); ok(S.push.length === 0 && S.hojas.ALMA_INBOX.f.length === 2, '2b · si el aviso de Hospitable llegó mientras corría la pasada, no avisa dos veces'); }

/* 2c · La primera vez: todo a la bandeja, sin avisos, y un solo resumen. */
{ const S = caja({ primera: true }); for (let i = 0; i < 20; i++) { const r = S.reserva(i + 1); S.msg(r.id, 'Hola ' + i, T0 - (i + 1) * MIN); if (i % 2) S.msg(r.id, 'Respuesta', T0 - (i + 1) * MIN + 20000, 'host'); }
  S.pasa(); ok(!S.push.length && !S.cambiosPush.length && !S.props.RECUP_CONV_AL_DIA, '2c · la primera pasada entra sin avisos'); S.pasa(); S.pasa(); S.pasa();
  ok(S.hojas.ALMA_INBOX.f.length === 21 && !S.push.length && S.cambiosPush.length === 1 && /20 conversaciones/.test(S.cambiosPush[0]) && /en 10 lo último/.test(S.cambiosPush[0]), '2c · al terminar, un solo resumen (' + S.cambiosPush.join() + ')');
  const r = S.reserva(90); S.msg(r.id, 'Nuevo', S.ahora - 6 * MIN); S.pasa(); ok(S.push.length === 1 && S.cambiosPush.length === 1, '2c · después, los avisos de siempre'); ok(callado(S), '2c · nada sale a un huésped'); }
{ const S = caja({ primera: true }); S.pasa(); ok(!!S.props.RECUP_CONV_AL_DIA && !S.cambiosPush.length, '2c · si no faltaba nada, sin resumen'); }
{ const S = caja({ primera: true }), r = S.reserva(1); S.msg(r.id, 'Hola', T0 - H); S.falla = { '/inquiries': 500 }; for (let i = 0; i < 95; i++) S.pasa(); ok(!S.correos.length, '2c · la primera vuelta sin terminar, menos de un día: sin aviso');
  for (let i = 0; i < 20; i++) S.pasa(); ok(S.correos.length === 1 && /las conversaciones/.test(S.correos[0]) && !/cambios de reserva\./.test(S.correos[0]), '2c · más de un día: un aviso al principal que dice qué falta'); for (let i = 0; i < 96; i++) S.pasa(); ok(S.correos.length === 2, '2c · uno por día'); }
{ const S = caja(); S.reserva(1); S.sinCandado = true; for (let i = 0; i < 110; i++) S.pasa(); ok(S.correos.length === 1 && /los cambios de reserva/.test(S.correos[0]), '2c · los cambios de reserva sin ponerse al día en un día: también avisa'); }

/* 3 · Una consulta que ya es reserva: una sola fila. */
{ const S = caja(), r = S.reserva(1); S.g.inboxUpsert_('inq:' + r.conversation_id, { huesped: 'Persona', ultimo_texto: 'Antes', ultimo_de: 'guest', ultimo_ts: iso(T0 - 5 * H), ultimo_guest_ts: iso(T0 - 5 * H) });
  S.msg(r.id, 'Ya reservé', T0 - H); S.consultas.push({ id: r.conversation_id, conversation_id: r.conversation_id, last_message_at: iso(T0 - H), properties: [{ id: 'P0', name: 'Casa 0' }] });
  S.pasa(); ok(S.hojas.ALMA_INBOX.f.length === 2 && S.fila(r.id) && S.fila(r.id).ultimo_texto === 'Ya reservé', '3 · la consulta que se volvió reserva queda en una sola fila, con el mensaje nuevo'); }

/* 4 · Cambios de reserva. */
{ const S = caja(), L = Array.from({ length: 150 }, (_, i) => S.reserva(i + 1)); const p1 = S.pasa(60);
  ok(p1.cambios.primera && p1.cambios.anotadas === 150 && S.cambiosPush.length === 0 && !S.hojas.ALMA_HITOS, '4 · la primera vez solo se pone al día: 150 reservas anotadas, sin avisos');
  L[0].arrival_date = dia(6); L[0].departure_date = dia(9); estado(L[1], 'cancelled'); L[2].guests = { total: 4 }; const nueva = S.reserva(200);
  const p2 = S.pasa(60), hitos = S.hojas.ALMA_HITOS.f.slice(1).map(f => f[4]).join(' | ');
  ok(p2.cambios.cambios === 3 && /Cambio de fechas/.test(hitos) && /cancelada/.test(hitos) && /Cambio de huéspedes: 2 → 4/.test(hitos), '4 · fechas, cancelación y huéspedes quedan como cuando llega el aviso');
  ok(S.cambiosPush.length === 2, '4 · el equipo recibe los dos avisos de siempre (fechas y cancelación)');
  ok((S.amano || []).includes('HMPRUEBA200') && S.g.vGet_('rsnap_' + nueva.id), '4 · una reserva nueva se anota y A la mano se rehace');
  const p3 = S.pasa(60); ok(p3.cambios.cambios === 0 && S.hojas.ALMA_HITOS.f.length === 4, '4 · en la siguiente no se repite'); ok(callado(S), '4 · nada sale a un huésped');
  L[3].arrival_date = dia(7); S.vivas = { [L[3].id]: Object.assign({}, L[3], { arrival_date: dia(5) }) }; S.pasa(60);
  ok(S.hojas.ALMA_HITOS.f.length === 4, '4 · si entre la lista y la consulta cambió, manda lo último');
  S.vivas = null; L.slice(10, 40).forEach(x => estado(x, 'cancelled')); L[3].arrival_date = dia(5); const n = S.pasa(60).cambios.cambios; let tot = n; for (let i = 0; i < 4; i++) { const c = S.pasa(15).cambios; tot += c ? c.cambios : 0; }
  ok(n === 8 && tot === 30, '4 · muchos cambios juntos: 8 por pasada hasta terminar (' + tot + ')'); }
{ const S = caja(), r = S.reserva(1); S.g.inboxUpsert_(r.id, { codigo: r.code, checkin: dia(4), checkout: dia(8), propiedad: 'Casa 0' }); S.pasa(60);
  ok(S.cambiosPush.length === 0 && S.fila(r.id).checkin === dia(5), '4 · la primera vez, la fila con fechas viejas se corrige sin aviso');
  const S2 = caja(); S2.reserva(1); S2.sinCandado = true; const x = S2.pasa(60); ok(x.cambios.espera && !S2.props.RECUP_AL_DIA, '4 · sin candado no se da por hecho'); S2.sinCandado = false; S2.pasa(60); ok(!!S2.props.RECUP_AL_DIA, '4 · y la siguiente pasada lo termina'); }

/* 5 · Gasto. */
{ const S = caja({ propiedades: 60 }); for (let i = 0; i < 250; i++) S.reserva(i + 1); S.pasa(60); let n0 = S.pedidas.length, porMin = 0; for (let i = 0; i < 96; i++) { S.pasa(15); porMin = Math.max(porMin, S.ultimas.length); }
  const d = S.pedidas.length - n0; console.log('  gasto de un día tranquilo, 60 propiedades y 250 reservas: ' + d + ' llamadas; la pasada más cargada, ' + porMin);
  ok(d <= 700 && porMin <= 12, '5 · un día sin nada que recuperar gasta poco');
  const S1 = caja({ propiedades: 60 }); for (let i = 0; i < 40; i++) { const r = S1.reserva(i + 1); S1.msg(r.id, 'Hola ' + i, T0 - (i + 1) * MIN); } let tope = 0; for (let i = 0; i < 6; i++) { S1.pasa(15); tope = Math.max(tope, S1.ultimas.length); }
  console.log('  con 40 conversaciones perdidas: la pasada más cargada, ' + tope); ok(tope <= 30 && S1.exacto && S1.hojas.ALMA_INBOX.f.length === 41, '5 · 40 conversaciones perdidas entran todas en seis pasadas, sin pasar del tope');
  const S2 = caja(); S2.reserva(1); S2.falla = { '/reservations': 429 }; S2.pasa(); const n = S2.pedidas.length; ok(S2.pedidas.filter(x => x[1] === 'r').length === 1, '5 · con un 429 la pasada se corta en la primera'); S2.pasa(15); ok(S2.pedidas.length === n, '5 · y espera 30 min'); S2.falla = {}; S2.pasa(20); ok(S2.pedidas.length > n, '5 · después sigue');
  { const S = caja({ propiedades: 400 }); for (let i = 0; i < 40; i++) { const r = S.reserva(i + 1); S.msg(r.id, 'Hola ' + i, T0 - (i + 1) * MIN); } let mx = 0, ex = true; for (let i = 0; i < 8; i++) { S.pasa(15); mx = Math.max(mx, S.ultimas.length); ex = ex && S.exacto; } ok(mx <= 30 && ex, '5 · con 400 propiedades nunca pasa de 30, y lo contado es lo que salió (' + mx + ')'); }
  { const S = caja(), r = S.reserva(1); S.msg(r.id, 'Hola', T0 - H); S.falla = { ['/reservations/' + r.id + '/messages']: 429 }; S.pasa(); const veces = S.pedidas.filter(x => /messages$/.test(x)).length; ok(veces >= 1 && S.exacto && !!S.props.RECUP_HASTA && !S.fila(r.id), '5 · un 429 al leer un hilo: cada reintento cuenta y la pasada para');
    S.falla = {}; S.pasa(31); ok(!!S.fila(r.id) && S.push.length === 1, '5 · y esa conversación entra en la siguiente, sin esperar tres horas'); }
  [429, 0].forEach(q => { const S = caja(), r = S.reserva(1); S.msg(r.id, 'Hola', T0 - H); const ficha = '/reservations/' + r.id + '?';
    if (q) S.falla = { [ficha]: 429 }; else S.alPedir = u => { if (/messages$/.test(u)) S.g.HOSP_TOPE_.n = 30; };
    S.pasa(); const uno = S.push.length; S.falla = {}; S.alPedir = null; S.pasa(31); S.pasa(); ok(uno === 1 && S.push.length === 1 && S.push[0].t === 'Hola' && S.fila(r.id).ultimo_texto === 'Hola', '5 · ' + (q ? '429 en la ficha después de leer el hilo' : 'el tope justo después de leer el hilo') + ': avisa una vez'); });
  [429, 500].forEach(q => { const S = caja(), r = S.reserva(1); S.msg(r.id, 'Hola', T0 - H); S.pasa(); S.msg(r.id, '¿Hay parqueo?', S.ahora + MIN); S.falla = { ['/reservations/' + r.id + '/messages']: q };
    S.pasa(); const antes = S.push.length, vieja = S.fila(r.id).ultimo_texto; S.falla = {}; if (q === 429) S.pasa(15); S.pasa(15); const uno = S.push.length; S.pasa(); S.pasa();
    ok(antes === 1 && vieja === 'Hola' && uno === 2 && S.push.length === 2 && S.push[1].t === '¿Hay parqueo?' && S.fila(r.id).ultimo_texto === '¿Hay parqueo?', '5 · conversación conocida, copia vieja y ' + q + ' en el hilo: avisa una vez a los ' + (q === 429 ? 30 : 15) + ' min'); });
  { const S = caja({ primera: true }), r = S.reserva(1); S.msg(r.id, 'Hola', T0 - H); S.falla = { ['/reservations/' + r.id + '?']: 429 }; S.pasa(); S.falla = {}; S.pasa(31); ok(!S.push.length && S.cambiosPush.length === 1 && /1 conversación que faltaba; en 1 /.test(S.cambiosPush[0]), '5 · 429 en la ficha la primera vez: cuenta en el resumen'); }
  { const S = caja(), r = S.reserva(1); S.msg(r.id, 'Hola', T0 - H); S.sinCandado = true; S.pasa(); S.sinCandado = false; S.pasa(); ok(S.push.length === 1 && !!S.fila(r.id), '5 · sin candado para la bandeja: entra y avisa en la siguiente'); }
  { const S = caja(), r = S.reserva(1); S.pasa(); S.g.hosp_('get', '/reservations/' + r.id); ok(S.g.HOSP_TOPE_ === null, '5 · fuera del repaso no hay tope'); }
  const S3 = caja(); S3.agotado = true; S3.pasa(); ok(S3.pedidas.length === 0, '5 · con el cupo de Google agotado no pide nada');
  const S4 = caja(); S4.pasa(); const m = S4.pedidas.length; S4.pasa(3); ok(S4.pedidas.length === m, '5 · entre pasadas no pide nada');
  const S5 = caja(), r5 = S5.reserva(1); S5.msg(r5.id, 'Hola', T0 - H); S5.falla = { '/inquiries': 500 }; S5.pasa(); ok(!!S5.fila(r5.id), '5 · si las consultas fallan, las reservas igual entran'); }

{ const C = leer('Código.js'), R = (() => { try { return leer('hosprecupera.js').replace(/\/\*[\s\S]*?\*\//g, ''); } catch (e) { return ''; } })();
  ok(/cupoFuncion_\('hospRecuperar_'\); try \{ hospRecuperar_\(\)/.test(C), '6 · corre en procesarCola con su nombre');
  ok(R && !/ALMA_COLA|TAB_COLA|hosp_\('(post|patch|put|delete)|enviar\w*\(|programarPronto_/i.test(R), '6 · el archivo no escribe en la cola ni manda mensajes'); }
if (fallos) { console.log('::error::Repaso de Hospitable: ' + fallos + ' fallo(s). Mira apps-script/hosprecupera.js.'); process.exit(1); }
console.log('Repaso de Hospitable: bien.');
