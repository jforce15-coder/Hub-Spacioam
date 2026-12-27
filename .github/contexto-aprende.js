/* Prueba de «el contexto que aprende» (apps-script/contextoaprende.js) con dobles: sin internet ni Google.
   Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md).
   Juan, 17-dic-2026, con la decisión de una promesa en la mano: «Con esta promesa no me estás dando contexto. Necesito
   saber: el huésped, ¿qué es lo que está pidiendo? ¿Qué le prometimos? ¿Tenemos alguna regla?… si es viable… cuál es la
   capacidad del espacio… que la próxima notificación de ese tipo ya sabemos que hay que agregarle». Revisa:
   1. el tipo de la promesa (huésped adicional, factura, confirmación);
   2. la decisión completa: lo que pidió (con su fragmento TAL CUAL), lo que prometimos, la regla citada, ¿es viable? con los
      números (hoy, serían, capacidad, cargo y cuánto sumaría) y la recomendada con su porqué usando esos números;
   3. nunca inventa: un fragmento o una regla que no están escritos no salen; lo que no se pudo leer se dice;
   4. escalón 1: decisionContexto_ y pendCrear_ se niegan con una decisión de promesa incompleta;
   5. «me falta X» (texto o voz) se reconoce; «la B» o un texto libre no;
   6. la lista por tipo: agregar, no repetir, quitar (lo de fábrica también) y volver a agregar;
   7. «me falta X» en una decisión abierta: X entra a la lista, se busca y la MISMA decisión vuelve completa; la siguiente
      de ese tipo ya lo trae;
   8. las decisiones que no son de promesas también se revisan contra su lista antes de entregarse.
   node .github/contexto-aprende.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const H = 3600000;
const diaGt = ms => new Date(ms - 6 * H).toISOString().slice(0, 10);
const diaMas = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const AHORA = Date.now(), HOY = diaGt(AHORA);
function hoja(cab) {
  const filas = [cab.slice()];
  return {
    filas, getLastRow: () => filas.length, getLastColumn: () => cab.length,
    appendRow: r => { filas.push(r.slice()); },
    getRange: (r, c, nr, nc) => ({
      getValues: () => { const out = []; for (let i = 0; i < (nr || 1); i++) { const row = filas[r - 1 + i] || []; out.push(Array.from({ length: nc || 1 }, (_, j) => row[c - 1 + j] === undefined ? '' : row[c - 1 + j])); } return out; },
      setValue: v => { filas[r - 1] = filas[r - 1] || []; filas[r - 1][c - 1] = v; },
      setValues: vs => { vs.forEach((row, i) => row.forEach((v, j) => { filas[r - 1 + i] = filas[r - 1 + i] || []; filas[r - 1 + i][c - 1 + j] = v; })); }
    })
  };
}
/* Lo que lee el modelo: la conversación (fragmento, personas más, regla) y las preguntas libres. */
function modeloDe(o) {
  return (sys, usr) => {
    if (/Lees una conversación/.test(sys)) return o.leer ? o.leer(usr) : {};
    if (/Contestas preguntas cortas/.test(sys)) return o.preguntas ? o.preguntas(usr) : {};
    return { mensaje: 'Gracias por tu paciencia. Te confirmo el detalle.', resuelve: 'todo', falta_dato: '', cortesia_usd: 0, cortesia_tipo: '', por_que: 'regla' };
  };
}
function caja(o) {
  o = o || {};
  const props = {}, hojas = {}, pend = [], avisos = [], modelo = [], hosp = [];
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, isNaN,
    CFG: { TZ: 'America/Guatemala', MODELO_CLASIFICADOR: 'c', MODELO_REDACTOR: 'r' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {}, tryLock: () => true }) },
    hojaCrear_: (n, cab) => (hojas[n] = hojas[n] || hoja(cab)),
    claude_: (m, n, sys, usr) => { modelo.push({ sys, usr }); const r = modeloDe(o)(sys, usr); return typeof r === 'string' ? r : JSON.stringify(r); },
    hosp_: (met, ruta) => { hosp.push(ruta); const h = o.hosp || {}; for (const k in h) if (ruta.indexOf(k) === 0) return h[k]; return { code: 404 }; },
    inboxUpsert_() {}, decisionCrear_() {},
    hiloConv_: id => ({ code: 200, hilo: (o.hilos || {})[id] || [] }),
    preContexto_: () => ({}), ssAlma_: () => ({ getSheetByName: () => null }), INBOX_CAB_: [],
    deTurno_: () => [{ nombre: 'Ana' }], chatPrincipal_: () => ({ nombre: 'Juan', principal: true, email: 'j@x' }),
    leerControl_: () => ({ toggle: 'ON', modo: 'AUTO' }), almaIdentidad_: () => 'Soy Alma.',
    infoPropiedad_: () => o.ficha || 'FICHA: piscina en el nivel 3.', conocimiento_: () => o.kb || '', s_: x => String(x), estilo_: () => '',
    pendFilas_: () => pend.map((x, i) => Object.assign(x, { fila: i + 2 })),
    pendCerrarCon_: (x, est, mot) => { x.estado = est; x.motivo = mot; },
    pendResolver_: (ses, id) => { const x = pend.find(p => p.id === id); if (x) x.estado = 'resuelto'; },
    hojaPend_: () => ({ getRange: (r) => ({ setValue: v => { const x = pend[r - 2]; if (x) x._escrito = v; } }) }), PEND_CAB_: ['id', 'tarjeta', 'detalle', 'contexto'], pcSucio_() {},
    decEnlace_: c => 'https://hub.example/c/' + c,
    avisoPoner_: (adm, tipo, d, id, op) => avisos.push({ tipo, d, id, op }),
    vozAvisoPoner_: (adm, t, id, op) => { avisos.push({ tipo: 'voz', t, id, op }); return { id }; },
    escalar_() {}, hubResponder_: () => ({ ok: true }), hubSetConocimiento_: () => ({ ok: true })
  };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx); require('./privado-dobles')(ctx);
  const MSJ = fs.readFileSync(path.join(DIR, 'mensajes.js'), 'utf8');
  ['mensajeLimpio_', 'decisionContexto_'].forEach(fn => vm.runInContext(new RegExp('\\nfunction ' + fn + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(MSJ)[0], ctx));
  for (const f of ['candado.js', 'avisotexto.js', 'horaalma.js', 'horapantalla.js', 'promesas.js', 'promesadueno.js', 'promesauna.js', 'presupuestoalma.js', 'amenidades.js', 'contextoaprende.js'])
    vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f });
  ctx.Utilities = { formatDate: (d, tz, f) => { const g = new Date(d.getTime() - 6 * H).toISOString(); return f === 'H' ? String(+g.slice(11, 13)) : f === 'HH:mm' ? g.slice(11, 16) : f === 'yyyy-MM' ? g.slice(0, 7) : g.slice(0, 10); } };
  ctx.candadoTomar_ = () => () => {};
  /* pendCrear_ de verdad no se puede correr sin Google: este doble hace lo que hace la pieza (decisionContexto_ y se niega). */
  ctx.pendCrear_ = (adm, c, op) => {
    const cx = c.contexto ? ctx.decisionContexto_(c.contexto) : null; if (c.contexto && !cx) return null;
    const x = Object.assign({ id: 'pd' + (pend.length + 1), estado: 'abierto', origen: op.origen, detalle: op.detalle }, c, { tarjeta: JSON.stringify(c.tarjeta), contexto: cx ? JSON.stringify(cx) : '' });
    pend.push(x); return x;
  };
  const fila = x => { const sh = hojas.ALMA_PROMESAS || ctx.hojaProm_(); sh.appendRow(ctx.PROM_CAB_.map(k => (x[k] === undefined ? '' : x[k]))); };
  return { ctx, props, pend, avisos, modelo, hosp, fila };
}

/* El caso de Juan, con datos inventados: una reserva de 2 personas en un apartamento de 4, quiere agregar a una más. */
const CONV = '0a1b2c3d-0000-4000-8000-00000000abcd', CI = diaMas(HOY, -2), CO = diaMas(HOY, 3);
const HILO = [{ tipo: 'guest', texto: 'Hola, ¿podemos agregar a una persona más a la reserva? Seríamos tres. ¿Hay cargo adicional?' }, { tipo: 'host', texto: 'Lo confirmo con el equipo y te aviso si hay cargo adicional.' }];
const HOSP = {
  ['/reservations/' + CONV]: { code: 200, json: { data: { guests: { total: 2 }, arrival_date: CI, departure_date: CO, platform: 'airbnb', properties: [{ id: 'prop-1', capacity: { max: 4 } }] } } },
  '/properties/prop-1/pricing': { code: 200, json: { data: { currency: 'USD', maximum_occupancy: { default: 4, overrides: { airbnb: null } }, guests_included: { default: 2, overrides: {} },
    extra_guest_fee: { default: { type: 'fixed', value: { amount: 1500 }, calculation_method: 'per-guest-per-night' }, overrides: { airbnb: null } } } } }
};
const LEER_BIEN = () => ({ pidio: 'Quiere agregar a una persona más (serían tres) y saber si hay cargo.', fragmento: '¿podemos agregar a una persona más a la reserva?', personas_mas: 1,
  regla: { cita: 'la capacidad máxima del apartamento no se pasa, ni por unas horas', fuente: 'politicas' }, respuestas: {} });
function conPromesa(o) {
  o = o || {};
  const k = caja(Object.assign({ hosp: HOSP, hilos: { [CONV]: HILO }, leer: LEER_BIEN }, o));
  k.fila({ id: 'p1', creada: new Date(AHORA - 10 * 24 * H).toISOString(), conv_id: CONV, huesped: '{nombre}', propiedad: 'Z1 - Prueba - 101', canal: 'plataforma',
    que: o.que || 'Confirmar con el equipo sobre el cambio de huéspedes y avisar si hay cargo adicional', vence: new Date(AHORA - 9 * 24 * H).toISOString(), estado: 'vencida', revisada: new Date(AHORA - H).toISOString(), tipo: 'confirmacion', dueno: '' });
  k.ctx.PROM_INBOX_FECHAS_ = { [CONV]: { checkin: CI, checkout: CO, tipo: '' } };
  return k;
}

/* ── 1. El tipo ── */
{
  const { ctx } = caja();
  ok(ctx.ctxTipoPromesa_({ que: 'Confirmar con el equipo sobre el cambio de huéspedes y avisar si hay cargo adicional' }) === 'promesa·huesped_adicional', '1. «cambio de huéspedes… cargo adicional» es huésped adicional');
  ok(ctx.ctxTipoPromesa_({ que: 'Enviar la factura de la estadía', tipo: 'factura' }) === 'promesa·factura' && ctx.ctxTipoPromesa_({ que: 'Confirmar si hay cuna' }) === 'promesa·confirmacion', '1. factura y confirmación');
}
/* ── 2. La decisión completa ── */
{
  const k = conPromesa();
  const r = k.ctx.promUnaSiguiente_({ ahora: AHORA, forzar: true });
  const cx = r.ok && JSON.parse(k.pend[0].contexto);
  ok(r.ok && cx.tipo === 'promesa·huesped_adicional', '2. la decisión sale, con su tipo');
  ok(/agregar a una persona más/.test(cx.pidio.resumen) && cx.pidio.fragmento === '¿podemos agregar a una persona más a la reserva?', '2. lo que pidió, en fácil, y el fragmento exacto de su mensaje');
  ok(cx.prometimos === 'Confirmar con el equipo sobre el cambio de huéspedes y avisar si hay cargo adicional', '2. lo que le prometimos, con sus palabras');
  ok(/capacidad máxima del apartamento no se pasa/.test(cx.regla.texto) && cx.regla.fuente === 'las políticas de la casa', '2. la regla citada, con su fuente');
  const dato = e => (cx.viable.datos.find(d => d.e === e) || {}).v;
  ok(dato('Hoy son') === '2' && dato('Serían') === '3' && dato('Capacidad') === '4' && /\$15 por persona por noche \(desde la persona 3\)/.test(dato('Cargo por persona extra')) && dato('Noches que quedan') === '3' && dato('Sumaría') === '$45',
    '2. ¿es viable?: hoy 2, serían 3, capacidad 4, $15 por persona por noche desde la 3, 3 noches, sumaría $45');
  ok(/^Sí cabe: serían 3 de 4 y sumaría \$45 por 3 noches\.$/.test(cx.viable.conclusion), '2. la conclusión en una línea: «' + cx.viable.conclusion + '»');
  ok(cx.recomendada.texto === 'Que Alma le prepare la respuesta' && /Cabe \(3 de 4\)/.test(cx.recomendada.porque), '2. la recomendada usa los números: ' + cx.recomendada.porque);
  ok(cx.trae.map(t => t.clave).join(',') === 'personas_hoy,personas_serian,capacidad,cargo_extra,regla' && cx.trae.every(t => t.ok) && cx.revisado.faltan.length === 0, '2. revisada contra su lista (las 5 de fábrica, todas encontradas)');
  ok(k.hosp.some(x => /\/pricing$/.test(x)), '2. el cargo y la capacidad salen de los precios de la propiedad en Hospitable');
  const m = k.avisos.find(a => a.tipo === 'voz' && a.op && a.op.tipo === 'promesa_vencida');
  ok(m && m.op.contexto && m.op.contexto.pidio, '2. el mensaje lleva la misma decisión completa');
  /* C · «Ver la conversación» (Juan, 17-dic-2026): el mensaje del huésped y lo que le contestamos, tal cual del hilo */
  const cv = cx.pidio.conversacion || [];
  ok(cv.length === 2 && cv[0].de === 'huesped' && cv[0].texto === HILO[0].texto && cv[1].de === 'nosotros' && cv[1].texto === HILO[1].texto, '2. «Ver la conversación» trae el mensaje del huésped y nuestra respuesta, copiados tal cual del hilo');
}
{
  const NAV = fs.readFileSync(path.join(__dirname, '..', 'js', 'sa-nav.js'), 'utf8');
  ok(/var PV_FORMA = "C";/.test(NAV) && /function pvChat\(/.test(NAV) && /pvChat\(dv, cx\.pidio\.conv/.test(NAV), '2. la tarjeta se presenta en la forma C que eligió Juan: el resumen y «Ver la conversación» como chat');
  const chat = (NAV.match(/function pvChat\([\s\S]*?\n  \}/) || [''])[0];
  ok(chat && !/plano\(/.test(chat), '2. pvChat no usa plano (vive dentro de pvContexto): los mensajes llegan ya limpios en cx.pidio.conv');
}
{ /* no cabe: la recomendada lo dice con los números */
  const h = JSON.parse(JSON.stringify(HOSP)); h['/reservations/' + CONV].json.data.guests.total = 4;
  const k = conPromesa({ hosp: h }); k.ctx.promUnaSiguiente_({ ahora: AHORA, forzar: true });
  const cx = JSON.parse(k.pend[0].contexto);
  ok(/^No cabe: serían 5 y el máximo es 4\.$/.test(cx.viable.conclusion) && /Serían 5 y el máximo es 4/.test(cx.recomendada.porque), '2. no cabe: «' + cx.viable.conclusion + '»');
}
/* ── 3. Nunca inventa ── */
{
  const k = conPromesa({ hosp: {}, leer: () => ({ pidio: 'Quiere una persona más.', fragmento: 'quiero traer a mi primo Pedro', personas_mas: 1, regla: { cita: 'Se cobran 50 dólares por persona extra', fuente: 'base' } }) });
  k.ctx.promUnaSiguiente_({ ahora: AHORA, forzar: true });
  const cx = JSON.parse(k.pend[0].contexto);
  ok(cx.pidio.fragmento === '' && !(cx.pidio.conversacion || []).length, '3. un fragmento que el huésped no escribió no sale (ni su conversación)');
  ok(cx.regla.texto === 'No hay regla escrita para esto.', '3. una regla que no está en la ficha, la base ni las políticas: «no hay regla escrita»');
  ok(/No lo pude leer/.test(cx.trae.find(t => t.clave === 'capacidad').valor) && cx.revisado.faltan.indexOf('Capacidad del apartamento') >= 0 && /No lo puedo saber todavía/.test(cx.viable.conclusion), '3. sin Hospitable, la capacidad dice «No lo pude leer» y la conclusión lo dice');
  ok(cx.recomendada.texto !== 'Que Alma le prepare la respuesta' || !/Cabe/.test(cx.recomendada.porque), '3. sin datos, la recomendada no usa números inventados');
  const s = conPromesa({ hilos: {}, leer: () => { throw new Error('no debía leer sin mensajes del huésped'); } });
  s.ctx.hiloConv_ = () => ({ code: 500 });
  s.ctx.promUnaSiguiente_({ ahora: AHORA, forzar: true });
  ok(/No pude leer la conversación/.test(JSON.parse(s.pend[0].contexto).pidio.resumen), '3. sin la conversación, lo que pidió dice que no la pudo leer');
}
/* ── 4. Escalón 1 ── */
{
  const { ctx } = caja();
  const base = { pasaba: 'a', problema: 'b', necesito: 'c', opciones: ['X', 'Y'], recomendada: { texto: 'X', porque: 'p' } };
  ok(ctx.decisionContexto_(base) && !ctx.decisionContexto_(Object.assign({ tipo: 'promesa·otra' }, base)), '4. decisionContexto_ se niega con una decisión de promesa sin lo que pidió, lo prometido, la regla y su revisión');
  ok(!!ctx.decisionContexto_(Object.assign({ tipo: 'promesa·otra', pidio: { resumen: 'r' }, prometimos: 'q', regla: { texto: 'No hay regla escrita para esto.' }, revisado: { tipo: 'promesa·otra', faltan: [] } }, base)), '4. con las cuatro piezas, sale');
  const pen = fs.readFileSync(path.join(DIR, 'pendientes.js'), 'utf8');
  ok(/o\.origen === 'promesa' && c\.tipo === 'atencion' && !\/\^promesa\/\.test\(ctx\.tipo/.test(pen), '4. pendCrear_ se niega con una decisión de origen «promesa» que no pasó por promContextoCompleto_');
  ok(/contextoAntesDeEntregar_\(ctx/.test(pen) && /contextoPideFalta_\(texto\)/.test(pen), '4. pendCrear_ revisa la lista antes de entregar y pendResponder_ reconoce «me falta»');
  const pu = fs.readFileSync(path.join(DIR, 'promesauna.js'), 'utf8'), pd = fs.readFileSync(path.join(DIR, 'promesadueno.js'), 'utf8');
  ok(/promContextoCompleto_\(promUnaContexto_/.test(pu) && /promContextoCompleto_\(promdContexto_/.test(pd), '4. las dos subidas de promesas (una por mensaje y con dueño) pasan por la pieza única');
}
/* ── 5. «Me falta X» ── */
{
  const { ctx } = caja();
  const a = ctx.contextoPideFalta_('No puedo decidir, me falta cuántas personas son y la capacidad del apartamento');
  ok(a && a.falta.length === 2 && /personas son/.test(a.falta[0]) && /capacidad/.test(a.falta[1]), '5. «me falta cuántas personas son y la capacidad» → 2 cosas');
  const v = ctx.contextoPideFalta_('Esta notificación no la puedo responder porque me falta el contexto de si ya pagó el depósito · Nota de voz: https://drive.example/x');
  ok(v && v.falta.length === 1 && v.falta[0] === 'si ya pagó el depósito', '5. por voz (con el enlace del audio): «' + (v && v.falta[0]) + '»');
  ok(ctx.contextoPideFalta_('Necesito saber la regla de la casa').falta[0] === 'la regla de la casa', '5. «necesito saber…»');
  ok(!ctx.contextoPideFalta_('la B') && !ctx.contextoPideFalta_('Que Alma le prepare la respuesta') && !ctx.contextoPideFalta_('Dile que el NIT falta en la factura'), '5. una opción o un texto para el huésped no es pedir contexto');
  const q = ctx.contextoPideFalta_('Ya no me traigas: Noches que quedan');
  ok(q && q.quitar[0] === 'Noches que quedan', '5. «ya no me traigas X» es quitar');
}
/* ── 6. La lista por tipo ── */
{
  const { ctx, props } = caja(), T = 'promesa·huesped_adicional';
  ok(ctx.contextoTraerLista_(T).map(x => x.clave).join(',') === 'personas_hoy,personas_serian,capacidad,cargo_extra,regla', '6. huésped adicional arranca con hoy, serían, capacidad, cargo y regla');
  const r1 = ctx.contextoTraerAgregar_(T, 'si ya pagó el depósito', 'juan'), r2 = ctx.contextoTraerAgregar_(T, 'Si ya pagó el depósito', 'juan'), r3 = ctx.contextoTraerAgregar_(T, 'la capacidad', 'juan');
  ok(r1.ok && r1.nuevo && /^libre:/.test(r1.clave) && !r2.nuevo && r3.clave === 'capacidad' && !r3.nuevo && ctx.contextoTraerLista_(T).length === 6, '6. agrega lo nuevo una vez; lo que ya sabe buscar no se repite');
  ok(ctx.contextoTraerQuitar_(T, 'Capacidad del apartamento').ok && !ctx.contextoTraerLista_(T).some(x => x.clave === 'capacidad') && /menos/.test(props.CTX_TRAER), '6. se puede quitar lo de fábrica');
  ok(ctx.contextoTraerAgregar_(T, 'capacidad', 'juan').ok && ctx.contextoTraerLista_(T).some(x => x.clave === 'capacidad'), '6. y vuelve si Juan lo pide otra vez');
  ok(ctx.contextoTraerLista_('promesa·factura').length === 0, '6. cada tipo tiene su lista');
  ok(ctx.contextoTraerRobot_({}).tipos[T].lista.length === 6, '6. el robot (contexto_traer) la muestra');
}
/* ── 7. «Me falta X» en una decisión abierta: entra a la lista, se busca y la misma decisión vuelve ── */
{
  const k = conPromesa({ leer: (usr) => Object.assign(LEER_BIEN(), { respuestas: /pagó el depósito/.test(usr) ? { [Object.keys(JSON.parse(usr.match(/PREGUNTAS: (.*)/)[1]).reduce((o, p) => (o[p.clave] = 1, o), {}))[0]]: 'Sí, pagó el depósito el 5 dic.' } : {} }) });
  k.ctx.promUnaSiguiente_({ ahora: AHORA, forzar: true });
  const x = k.pend[0], pide = k.ctx.contextoPideFalta_('No puedo decidir, me falta si ya pagó el depósito');
  const r = k.ctx.contextoFaltaRecibida_({}, { nombre: 'Juan', email: 'j@x' }, x, pide);
  const cx = JSON.parse(x.contexto), item = cx.trae.find(t => t.de === 'juan');
  ok(r.ok && /desde hoy toda decisión de «promesa · huésped adicional» trae «Si ya pagó el depósito»/.test(r.respuesta) && x.estado === 'abierto', '7. responde qué anotó y la decisión sigue abierta: «' + r.respuesta + '»');
  ok(item && item.ok && item.valor === 'Sí, pagó el depósito el 5 dic.', '7. lo buscó y la decisión lo trae');
  const re = k.avisos.find(a => a.tipo === 'voz' && /misma decisión/.test(a.t));
  ok(re && re.op.contexto && re.op.contexto.trae.some(t => t.de === 'juan') && String(re.id).indexOf(x.id + ':ctx') === 0, '7. la MISMA decisión vuelve completa en un mensaje');
  /* la siguiente de ese tipo ya lo trae */
  k.pend[0].estado = 'resuelto';
  k.fila({ id: 'p2', creada: new Date(AHORA - 5 * 24 * H).toISOString(), conv_id: CONV, huesped: '{nombre}', propiedad: 'Z1 - Prueba - 101', que: 'Avisar si puede venir un huésped adicional', vence: new Date(AHORA - 4 * 24 * H).toISOString(), estado: 'vencida', revisada: new Date(AHORA - H).toISOString(), tipo: 'confirmacion', dueno: '' });
  k.ctx.promCerrar_(k.ctx.promFilas_().sh, k.ctx.promFilas_().filas.find(f => f.id === 'p1'), 'cumplida', 'prueba', '');
  const r2 = k.ctx.promUnaSiguiente_({ ahora: AHORA, forzar: true }), cx2 = r2.ok && JSON.parse(k.pend[1].contexto);
  ok(r2.ok && cx2.trae.some(t => t.de === 'juan' && /depósito/.test(t.texto)), '7. la siguiente decisión de ese tipo ya trae «Si ya pagó el depósito»');
  const rq = k.ctx.contextoFaltaRecibida_({}, { nombre: 'Juan' }, k.pend[1], k.ctx.contextoPideFalta_('Ya no me traigas: Si ya pagó el depósito'));
  ok(rq.ok && /ya no traigo «Si ya pagó el depósito»/.test(rq.respuesta) && !k.ctx.contextoTraerLista_('promesa·huesped_adicional').some(t => /depósito/.test(t.texto)), '7. Juan la quita desde la tarjeta («Ya no me traigas: …»)');
}
/* ── 8. Las demás decisiones también se revisan contra su lista ── */
{
  const k = caja({ preguntas: () => ({}) });
  const base = { pasaba: 'El proveedor mandó la cotización.', problema: 'Vence mañana.', necesito: 'Que elijas.', opciones: ['Aceptar', 'Esperar'], recomendada: { texto: 'Aceptar', porque: 'Es la más barata.' } };
  ok(k.ctx.contextoAntesDeEntregar_(base, { origen: 'segundo_plano' }).tipo === 'decision·segundo_plano' && k.modelo.length === 0, '8. sin lista, no llama al modelo (y queda su tipo)');
  k.ctx.contextoTraerAgregar_('decision·segundo_plano', 'cuánto cuesta', 'juan');
  const k2 = caja({ preguntas: (usr) => ({ [JSON.parse(usr.match(/PREGUNTAS: (.*)/)[1])[0].clave]: '$120' }) }); Object.assign(k2.props, k.props);
  const c2 = k2.ctx.contextoAntesDeEntregar_(base, { origen: 'segundo_plano', resumen: 'Cotización de $120' });
  ok(c2.trae.length === 1 && c2.trae[0].valor === '$120' && c2.revisado.tipo === 'decision·segundo_plano', '8. con lista, lo busca en lo que trae la decisión antes de entregarla');
}
if (fallo) { console.log('::error::el contexto que aprende: hay fallas'); process.exit(1); }
console.log('OK el contexto que aprende');
