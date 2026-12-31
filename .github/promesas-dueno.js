/* Prueba de «toda promesa al huésped tiene dueño y plazo» (apps-script/promesas.js, promesadueno.js, presupuestoalma.js y
   amenidades.js) con dobles: sin internet ni Google. Decisión 050.
   Juan, 12-dic-2026: Alma le dijo a un huésped unas 8 veces «te escribimos» y nadie le escribió (reseña de 1 estrella); una
   consulta esperó 20 h. La promesa se creaba, pero su plazo lo ponía el modelo, no tenía dueño y al vencer solo contaba en
   un resumen cada 6 h. Revisa:
   1. plazo de 30 min; 15 si llega hoy o es una consulta para mañana (lo pone el código, no el modelo);
   2. sin dueño no hay promesa y la frase «te escribimos» no sale;
   3. una promesa vencida sube a Juan UNA vez, como urgencia (origen «promesa»), con lo que preguntó y la respuesta propuesta;
      las viejas sin dueño no suben;
   4. la gestión de Alma: solo en AUTO, después del tiempo o si el huésped vuelve a escribir; nunca vuelve a prometer, ni
      inventa números ni pasa el presupuesto;
   5. presupuesto: en 0 no hay dinero; cada uso se anota, tiene tope y se anula si el mensaje no sale;
   6. amenidades: el edificio de cada propiedad, cierres con reapertura, el bloque que lee Alma y el aviso antes de llegar;
   7. la respuesta de Juan en la tarjeta: «Sí, mándalo» manda, «Yo le escribo» la deja con él, un dato va a la ficha;
   8. una promesa por mensaje (promesauna.js, Juan 17-dic-2026; Decisión 094): de 16 vencidas viejas le llega UNA, la más
      urgente, con A · B · C; nunca «Hay 16…»; al resolverla llega la siguiente; B no le escribe al huésped sin su sí.
   node .github/promesas-dueno.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function hoja(cab) {
  const filas = [cab.slice()];
  return {
    filas,
    getLastRow: () => filas.length, getLastColumn: () => Math.max.apply(null, filas.map(r => r.length)),
    appendRow: r => { filas.push(r.slice()); },
    getRange: (r, c, nr, nc) => ({
      getValues: () => { const out = []; for (let i = 0; i < (nr || 1); i++) { const row = filas[r - 1 + i] || []; out.push(Array.from({ length: nc || 1 }, (_, j) => row[c - 1 + j] === undefined ? '' : row[c - 1 + j])); } return out; },
      setValue: v => { filas[r - 1] = filas[r - 1] || []; filas[r - 1][c - 1] = v; },
      setValues: vs => { vs.forEach((row, i) => row.forEach((v, j) => { filas[r - 1 + i] = filas[r - 1 + i] || []; filas[r - 1 + i][c - 1 + j] = v; })); }
    })
  };
}
const H = 3600000, M = 60000;
const iso = ms => new Date(ms).toISOString();
const diaGt = ms => new Date(ms - 6 * H).toISOString().slice(0, 10);
const diaMas = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);

function caja(o) {
  o = o || {};
  const props = Object.assign({}, o.props || {}), hojas = {}, pend = [], avisos = [], enviados = [], kb = [], modelo = [];
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, isNaN, Utilities: undefined,
    CFG: { TZ: 'America/Guatemala', MODELO_CLASIFICADOR: 'c', MODELO_REDACTOR: 'r' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {}, tryLock: () => true }) },
    hojaCrear_: (n, cab) => (hojas[n] = hojas[n] || hoja(cab)),
    claude_: (m, n, sys, usr) => { modelo.push({ sys, usr }); const r = o.modelo ? o.modelo(sys, usr) : ''; if (r instanceof Error) throw r; return typeof r === 'string' ? r : JSON.stringify(r); },
    reservaConfirmadaYa_: () => true, tokensPrivados_: () => [], conocimientoPublico_: k => k, fichaSinConfirmar_: (p, f) => f, propiedadPublica_: p => p,   // la reserva está confirmada: lo demás, en .github/refuerzos-privacidad.js (Decisión 220)
    ofertaAviso_: () => o.oferta || '',   // su Oferta, si tiene (ofertapuerta.js)
    revisarFuera_: () => ({ ok: true }),   // el revisor aprueba: lo que pasa cuando no, lo prueba .github/fuera-revisado.js (Decisión 190)
    inboxUpsert_() {}, decisionCrear_() {},
    hiloConv_: id => ({ code: 200, hilo: (o.hilos || {})[id] || [] }),
    preContexto_: id => (o.reservas || {})[id] || {},
    ssAlma_: () => ({ getSheetByName: () => null }), INBOX_CAB_: [],
    deTurno_: () => (o.turno || []),
    chatPrincipal_: () => (o.sinJuan ? null : { nombre: 'Juan', principal: true }),
    leerControl_: () => (o.control || { toggle: 'ON', modo: 'AUTO' }),
    almaIdentidad_: () => 'Soy Alma.',
    infoPropiedad_: () => 'FICHA: capacidad máxima 4 personas. Piscina en el nivel 3.',
    conocimiento_: () => o.kb || '', s_: x => String(x), estilo_: () => '',
    pendFilas_: () => pend.map((x, i) => Object.assign(x, { fila: i + 2 })),
    pendCrear_: (adm, c, op) => { const x = Object.assign({ id: 'pd' + (pend.length + 1), estado: 'abierto', origen: op.origen, detalle: op.detalle }, c, { tarjeta: JSON.stringify(c.tarjeta), contexto: c.contexto ? JSON.stringify(c.contexto) : '' }); pend.push(x); return x; },   // como la hoja: el contexto es texto
    pendCerrarCon_: (x, est, mot) => { x.estado = est; x.motivo = mot; },
    pendResolver_: (ses, id) => { const x = pend.find(p => p.id === id); if (x) x.estado = 'resuelto'; },
    pendAvisar_: (adm, t, c) => avisos.push({ tipo: 'presupuesto', t }),
    hojaPend_: () => ({ getRange: () => ({ setValue() {} }) }), PEND_CAB_: ['id', 'tarjeta', 'detalle', 'contexto'], pcSucio_() {},
    decEnlace_: c => 'https://hub.example/c/' + c,
    avisoPoner_: (adm, tipo, d, id, op) => avisos.push({ tipo, d, id, op }),
    vozAvisoPoner_: (adm, t, x, op) => avisos.push({ tipo: 'voz', t, op }),
    escalar_() {},
    hubResponder_: (conv, texto, quien) => { if (o.envioFalla) return { ok: false, error: 'HTTP 500' }; enviados.push({ conv, texto, quien }); return { ok: true }; },
    hubSetConocimiento_: (a, titulo, dato, prop) => { kb.push({ titulo, dato, prop }); return { ok: true }; }
  };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx); require('./privado-dobles')(ctx);
  /* La pieza única de la decisión (mensajes.js): qué pasó · el problema · qué necesito · opciones · la recomendada. */
  const MSJ = fs.readFileSync(path.join(DIR, 'mensajes.js'), 'utf8');
  ['mensajeLimpio_', 'decisionContexto_'].forEach(fn => vm.runInContext(new RegExp('\\nfunction ' + fn + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(MSJ)[0], ctx));
  for (const f of ['candado.js', 'avisotexto.js', 'horaalma.js', 'horapantalla.js', 'promesas.js', 'promesadueno.js', 'promesauna.js', 'presupuestoalma.js', 'amenidades.js', 'contextoaprende.js'])
    vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f });
  /* Fechas en hora de Guatemala (UTC-6), sin Apps Script. */
  ctx.Utilities = { formatDate: (d, tz, f) => { const g = new Date(d.getTime() - 6 * H).toISOString(); return f === 'HH:mm' ? g.slice(11, 16) : f === 'yyyy-MM' ? g.slice(0, 7) : g.slice(0, 10); } };
  ctx.candadoTomar_ = () => () => {};
  const prom = () => hojas.ALMA_PROMESAS || ctx.hojaProm_();
  const fila = x => { const sh = prom(); sh.appendRow(ctx.PROM_CAB_.map(k => (x[k] === undefined ? '' : x[k]))); };
  const filasProm = () => ctx.promFilas_().filas;
  return { ctx, props, hojas, pend, avisos, enviados, kb, modelo, fila, filasProm };
}
const RESP = (m, x) => Object.assign({ mensaje: m, resuelve: 'todo', falta_dato: '', cortesia_usd: 0, cortesia_tipo: '', por_que: 'regla' }, x || {});

/* ── 1. Plazo ── */
{
  const { ctx, props } = caja();
  const ahora = Date.parse('2026-12-12T18:00:00Z'), hoy = diaGt(ahora);
  ok(ctx.promPlazoMin_({ hoy, checkin: diaMas(hoy, 5) }, ahora) === 30, '1. plazo normal: 30 min');
  ok(ctx.promPlazoMin_({ hoy, checkin: hoy }, ahora) === 15, '1. llega hoy: 15 min');
  ok(ctx.promPlazoMin_({ hoy, checkin: diaMas(hoy, 1), tipo: 'consulta' }, ahora) === 15, '1. consulta para mañana: 15 min');
  ok(ctx.promPlazoMin_({ hoy, checkin: diaMas(hoy, 1) }, ahora) === 30, '1. reserva que llega mañana: 30 min');
  ok(ctx.promReservaRapida_('inq:abc', { checkin: diaMas(hoy, 1) }, ahora).tipo === 'consulta', '1. una conversación inq: es una consulta');
  props.PROM_PLAZO_MIN = '45';
  ok(ctx.promPlazoMin_({ hoy, checkin: diaMas(hoy, 5) }, ahora) === 45, '1. el plazo se cambia en Propiedades del script (PROM_PLAZO_MIN)');
}
/* ── 1 y 2. Registrar: dueño, plazo del código; sin dueño no hay promesa y la frase sale ── */
{
  const det = { promesa: true, que: 'Confirmar si se ve el paisaje desde el apartamento', canal: 'plataforma', horas: 24 };
  const a = caja({ modelo: () => det, turno: [{ nombre: 'Ana' }] });
  const t = 'Gracias por tu interés. Lo confirmo con el equipo y te escribimos por aquí.';
  const r = a.ctx.promesaAsegurar_({ resId: 'inq:q-1', huesped: '{nombre}', propiedad: 'Z10 - Prueba - 101', checkin: diaGt(Date.now() + 24 * H) }, t);
  const f = a.filasProm()[0];
  ok(r.ok && r.texto === t && f && f.dueno === 'Ana', '2. la promesa queda con dueño (quien está de turno) y el texto sale igual');
  const min = Math.round((Date.parse(f.vence) - Date.parse(f.creada)) / M);
  ok(min === 15, '1. el plazo lo pone el código (consulta para mañana: 15 min), aunque el modelo dijera 24 h · ' + min);
  const b = caja({ modelo: () => det });
  ok(b.ctx.promesaAsegurar_({ resId: 'res-2', huesped: '{nombre}' }, t).ok && b.filasProm()[0].dueno === 'Juan', '2. sin nadie de turno, el dueño es Juan');
  const c = caja({ modelo: () => det, sinJuan: true });
  const rc = c.ctx.promesaAsegurar_({ resId: 'res-3', huesped: '{nombre}' }, t);
  ok(!rc.ok && rc.quitada && !/te escribimos/i.test(rc.texto) && /Gracias por tu interés/.test(rc.texto) && !c.filasProm().length,
    '2. sin dueño posible no hay promesa y «te escribimos» no sale (el resto sí)');
}
/* ── 3. Subir a Juan: una vez, urgencia, con lo que preguntó y la propuesta; las viejas sin dueño no suben ── */
const AHORA = Date.now(), HOY = diaGt(AHORA);   // hoy de verdad: las amenidades anotan con la fecha del día
function conVencida(o) {
  o = o || {};
  const k = caja(Object.assign({
    reservas: { 'res-9': { checkin: HOY, checkout: diaMas(HOY, 2) } },
    hilos: { 'res-9': [{ tipo: 'guest', texto: '¿Podemos ser 8 personas unas horas?', ts: iso(AHORA - 60 * M) }, { tipo: 'host', texto: 'Lo consulto con el equipo y te escribimos.', ts: iso(AHORA - 59 * M) }] },
    modelo: () => RESP('Gracias por tu paciencia. La capacidad máxima es de 4 personas, también por unas horas; si quieres, recíbelos en el lobby.'),
    kb: 'Reglas: capacidad máxima 4 personas.'
  }, o));
  k.fila({ id: 'p1', creada: iso(AHORA - 59 * M), conv_id: 'res-9', huesped: '{nombre}', propiedad: 'Z10 - Prueba - 101', canal: 'plataforma', que: 'Confirmar si pueden ser 8 personas',
    vence: iso(AHORA - 29 * M), estado: 'abierta', tipo: 'informacion', dueno: 'Ana' });
  k.fila({ id: 'p0', creada: iso(AHORA - 40 * 24 * H), conv_id: 'res-viejo', huesped: '{nombre}', propiedad: 'Z10 - Prueba - 102', canal: 'plataforma', que: 'Mandar la factura',
    vence: iso(AHORA - 39 * 24 * H), estado: 'vencida', tipo: 'factura', dueno: '' });
  return k;
}
{
  const k = conVencida();
  const r = k.ctx.promesasEscalar_({ ahora: AHORA, forzar: true });
  const t = k.pend[0], tj = t && JSON.parse(t.tarjeta);
  ok(r.subidas === 1 && k.pend.length === 1 && t.origen === 'promesa' && t.importancia === 1, '3. la promesa vencida sube a Juan como urgencia (origen «promesa», nivel 1)');
  ok(/8 personas/.test(t.detalle) && /Dueño: Ana/.test(t.detalle) && /capacidad máxima es de 4/.test(t.detalle) && tj.opciones[0] === 'Sí, mándalo' && tj.envio.conv === 'res-9',
    '3. la tarjeta trae lo que preguntó, lo que prometimos, su dueño y la respuesta para su sí');
  ok(k.avisos.some(a => a.tipo === 'voz' && a.op.tipo === 'promesa_sube' && a.op.nivel === 1 && /nadie lo ha hecho/.test(a.t)), '3. y una notificación de nivel 1 («Un huésped espera»)');
  ok(!k.pend.some(p => /102/.test(p.titulo)), '3. la vieja sin dueño no sube (sigue con su resumen de siempre)');
  ok(!k.enviados.length, '3. al subir, Alma todavía no le escribe al huésped');
  const r2 = k.ctx.promesasEscalar_({ ahora: AHORA + 2 * M, forzar: true });
  ok(r2.subidas === 0 && k.pend.length === 1, '3. no se vuelve a subir en la pasada siguiente');
  ok(k.ctx.promdYaSubida_('res-9'), '3. ya subió: Alma no repite «te escribimos» en esa conversación');
  const sr = k.ctx.promesaAsegurar_({ resId: 'res-9' }, 'Claro, el check-in es a las 15:00. Lo consulto con el equipo y te escribimos.');
  ok(sr.sin_repetir && !/te escribimos/.test(sr.texto) && /15:00/.test(sr.texto), '3. un mensaje nuevo sale sin volver a prometer');
}
/* ── 4. La gestión de Alma ── */
{
  const k = conVencida();
  k.ctx.promesasEscalar_({ ahora: AHORA, forzar: true });
  k.ctx.promesasEscalar_({ ahora: AHORA + 10 * M, forzar: true });
  ok(!k.enviados.length, '4. antes de los 30 min y sin mensaje nuevo, Alma espera a Juan');
  const r = k.ctx.promesasEscalar_({ ahora: AHORA + 31 * M, forzar: true });
  ok(r.gestionadas === 1 && k.enviados.length === 1 && k.enviados[0].quien === 'Alma (gestión)' && /capacidad máxima/.test(k.enviados[0].texto), '4. pasados 30 min sin respuesta, Alma contesta sola con la regla');
  ok(k.pend[0].estado === 'resuelto', '4. la tarjeta se cierra sola');
  const f = k.filasProm().find(x => x.id === 'p1');
  ok(f.estado === 'cumplida' && /Alma respondió/.test(f.motivo), '4. la promesa queda cumplida por Alma (con su motivo)');
  k.ctx.promesasEscalar_({ ahora: AHORA + 70 * M, forzar: true });
  ok(k.enviados.length === 1, '4. una sola vez');
  const b = conVencida({ control: { toggle: 'ON', modo: 'BORRADOR' } });
  b.ctx.promesasEscalar_({ ahora: AHORA, forzar: true }); b.ctx.promesasEscalar_({ ahora: AHORA + 31 * M, forzar: true });
  ok(!b.enviados.length && b.pend[0].estado === 'abierto', '4. en BORRADOR Alma no manda: la tarjeta sigue para el sí de Juan');
  const c = conVencida();
  c.ctx.promesasEscalar_({ ahora: AHORA, forzar: true });
  c.ctx.promActividad_ = () => ({ 'res-9': AHORA + 5 * M });
  c.ctx.promesasEscalar_({ ahora: AHORA + 6 * M, forzar: true });
  ok(c.enviados.length === 1, '4. si el huésped vuelve a escribir, Alma contesta sin esperar los 30 min');
  const d = conVencida({ modelo: () => RESP('Gracias por tu paciencia. Lo confirmo con el equipo y te escribimos en cuanto sepamos.') });
  d.ctx.promesasEscalar_({ ahora: AHORA, forzar: true }); d.ctx.promesasEscalar_({ ahora: AHORA + 31 * M, forzar: true });
  ok(!d.enviados.length && JSON.parse(d.pend[0].tarjeta).opciones[0] === 'Yo le escribo', '4. una respuesta que vuelve a prometer no sale (ni se ofrece para el sí)');
  const e = conVencida({ envioFalla: true });
  e.ctx.promesasEscalar_({ ahora: AHORA, forzar: true }); e.ctx.promesasEscalar_({ ahora: AHORA + 31 * M, forzar: true });
  ok(e.filasProm().find(x => x.id === 'p1').estado === 'vencida' && e.pend[0].estado === 'abierto', '4. si el mensaje no sale, la promesa y la tarjeta siguen');
  const V = conVencida().ctx.promdValidar_;
  ok(!V(JSON.stringify(RESP('El estacionamiento cuesta 25 dólares la noche.')), 'capacidad 4', 0).ok, '4. un número que no está en las fuentes no sale');
  ok(V(JSON.stringify(RESP('La capacidad máxima es de 4 personas, gracias por entender.')), 'capacidad 4', 0).ok, '4. con los datos de la ficha sí sale');
  ok(!V(JSON.stringify(RESP('Te damos una cortesía de 20 US$ por la espera.', { cortesia_usd: 20 })), '', 10).ok, '4. una cortesía mayor al presupuesto no sale');
  ok(V(JSON.stringify(RESP('Te damos una cortesía de 10 US$ por la espera.', { cortesia_usd: 10 })), '', 10).ok, '4. dentro del presupuesto sí');
  ok(!V(JSON.stringify(RESP('We will get back to you soon with the details.')), '', 0).ok, '4. en inglés tampoco vuelve a prometer');
  /* 13-dic-2026: reserva del 13 al 16; la conversación traía «del 12 al 15» y Alma lo repitió dos veces. */
  const RES = { checkin: '2026-12-13', checkout: '2026-12-16' }, HILO = '[SPACIO AM] Tu reserva actual es del 12 al 15 de diciembre.';
  const malo = V(JSON.stringify(RESP('Gracias por tu paciencia. Tu reserva actual es del 12 al 15 de diciembre y el check-in es desde las 15:00.')), HILO + ' 15:00', 0, RES);
  ok(!malo.ok && malo.motivo === 'fechas que no son las de la reserva', '4. «del 12 al 15» con una reserva del 13 al 16 no sale (aunque esté en la conversación) · ' + malo.motivo);
  ok(V(JSON.stringify(RESP('Gracias por tu paciencia. Tu reserva actual es del 13 al 16 de diciembre y el check-in es desde las 15:00.')), HILO + ' 15:00', 0, RES).ok, '4. «del 13 al 16» sí sale (los días de la reserva cuentan como fuente)');
  ok(!V(JSON.stringify(RESP('Thanks for your patience! Your stay is from the 12th to the 15th.')), HILO, 0, RES).ok, '4. en inglés, un rango de la estadía equivocado tampoco sale');
  ok(!V(JSON.stringify(RESP('Tu reserva es del 13 al 16 de enero, gracias por tu paciencia.')), HILO, 0, RES).ok, '4. el mes también cuenta («13 al 16 de enero» no es diciembre)');
  ok(V(JSON.stringify(RESP('Gracias por tu paciencia. La piscina está cerrada del 10 al 20 de diciembre por mantenimiento.')), 'del 10 al 20', 0, RES).ok, '4. el cierre de una amenidad con otras fechas sí sale (no habla de la reserva)');
  ok(V(JSON.stringify(RESP('Durante tu estadía, las visitas son de 06:00 a 18:00 con autorización previa.')), '06:00 18:00', 0, RES).ok, '4. un horario («de 06:00 a 18:00») no es un rango de fechas');
  ok(V(JSON.stringify(RESP('Tu reserva actual es del 12 al 15 de diciembre, gracias.')), HILO, 0).ok, '4. sin las fechas de la reserva, los llamadores de antes siguen igual');
  const pr = conVencida({ modelo: () => RESP('Gracias por tu paciencia. Tu reserva actual es del 12 al 15 de diciembre.') });
  const prop = pr.ctx.promdPropuesta_('res-9', [{ que: 'x' }], [{ tipo: 'host', texto: 'Tu reserva actual es del 12 al 15 de diciembre.' }], RES, { disponible: 0 });
  ok(!prop.ok && prop.motivo === 'fechas que no son las de la reserva' && /FECHAS DE LA RESERVA[^\n]*2026-12-13 → 2026-12-16/.test(pr.modelo[0].usr), '4. promdPropuesta_ pasa las fechas de la reserva al modelo y a la revisión');
}
/* ── 4a. La misma pregunta exacta no se paga dos veces (promdMemo_, Mejora continua 23-dic-2026) ── */
{
  const crypto = require('crypto');
  const conMemo = (resp) => {
    const x = conVencida({ modelo: () => resp }), guardado = {}, ttl = {};
    x.ctx.CacheService = { getScriptCache: () => ({ get: k => guardado[k] || null, put: (k, v, s) => { guardado[k] = v; ttl[k] = s; } }) };
    x.ctx.Utilities = Object.assign({}, x.ctx.Utilities, { DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (a, t) => Array.from(crypto.createHash(a).update(t, 'utf8').digest()), base64EncodeWebSafe: b => Buffer.from(b).toString('base64url') });
    return { x, ttl };
  };
  const RES = { checkin: '2026-12-13', checkout: '2026-12-16' }, HILO1 = [{ tipo: 'guest', texto: '¿Pueden venir 6 personas?' }];
  const a = conMemo(RESP('Gracias por tu paciencia. La capacidad máxima es de 4 personas, también por unas horas.'));
  const p1 = a.x.ctx.promdPropuesta_('res-9', [{ que: 'x' }], HILO1, RES, { disponible: 0 });
  const p2 = a.x.ctx.promdPropuesta_('res-9', [{ que: 'x' }], HILO1, RES, { disponible: 0 });
  ok(a.x.modelo.length === 1 && JSON.stringify(p1) === JSON.stringify(p2), '4a. la misma pregunta exacta dos veces: una sola llamada al modelo y la misma propuesta · ' + a.x.modelo.length);
  ok(Object.values(a.ttl)[0] === 21600, '4a. la propuesta que pasó la revisión se guarda 6 h');
  a.x.ctx.promdPropuesta_('res-9', [{ que: 'x' }], HILO1.concat([{ tipo: 'guest', texto: '¿Y 5?' }]), RES, { disponible: 0 });
  ok(a.x.modelo.length === 2, '4a. con un mensaje nuevo en la conversación se pregunta de nuevo');
  const b = conMemo(RESP('Te escribimos en cuanto sepamos.'));
  const q = b.x.ctx.promdPropuesta_('res-9', [{ que: 'x' }], HILO1, RES, { disponible: 0 });
  ok(!q.ok && Object.values(b.ttl)[0] === 1200, '4a. la que no pasó la revisión se guarda solo 20 min, para reintentarla pronto');
  const c = conVencida({ modelo: () => RESP('Gracias por tu paciencia. La capacidad máxima es de 4 personas.') });
  c.ctx.promdPropuesta_('res-9', [{ que: 'x' }], HILO1, RES, { disponible: 0 }); c.ctx.promdPropuesta_('res-9', [{ que: 'x' }], HILO1, RES, { disponible: 0 });
  ok(c.modelo.length === 2, '4a. sin la huella (Utilities), pregunta siempre, como antes');
}
/* ── 4b. Fechas de la bandeja en la zona de la hoja (Código.js · inboxDia_) ── */
{
  const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
  const m = /\nfunction inboxDia_\([^)]*\) \{[\s\S]*?\n\}/.exec(COD);
  ok(!!m, '4b. inboxDia_ está en Código.js');
  const k = caja({ reservas: { 'res-13': {} } });
  vm.runInContext(m ? m[0] : '', k.ctx, { filename: 'Código.js (inboxDia_)' });
  /* Sheets guarda «2026-12-13» como medianoche en la zona de la hoja (aquí Madrid, UTC+1 en diciembre). */
  const OFF = { 'Europe/Madrid': 1, 'America/Guatemala': -6 };
  k.ctx.Utilities = { formatDate: (d, tz, f) => new Date(d.getTime() + (OFF[tz] || 0) * H).toISOString().slice(0, f === 'yyyy-MM' ? 7 : 10) };
  const CAB = ['conv_id', 'codigo', 'huesped', 'foto', 'propiedad', 'tipo', 'checkin', 'checkout'];
  const medianocheMadrid = d => new Date(Date.parse(d + 'T00:00:00Z') - 1 * H);
  const inbox = hoja(CAB); inbox.appendRow(['res-13', '', '', '', '', 'reserva', medianocheMadrid('2026-12-13'), medianocheMadrid('2026-12-16').toISOString()]);
  k.ctx.INBOX_CAB_ = CAB;
  k.ctx.ssAlma_ = () => ({ getSpreadsheetTimeZone: () => 'Europe/Madrid', getSheetByName: n => (n === 'ALMA_INBOX' ? inbox : null) });
  k.ctx.PROM_INBOX_FECHAS_ = null;
  const r = k.ctx.promReserva_('res-13', Date.parse('2026-12-13T18:00:00Z'));
  ok(r.checkin === '2026-12-13' && r.checkout === '2026-12-16', '4b. una reserva del 13 al 16 guardada en una hoja de Madrid se lee 13 → 16 (antes salía 12 → 15) · ' + r.checkin + ' → ' + r.checkout);
  ok(k.ctx.inboxDia_('2026-12-13') === '2026-12-13' && k.ctx.inboxDia_('') === '', '4b. el texto «2026-12-13» queda igual');
}
/* ── 5. Presupuesto ── */
{
  const k = caja();
  ok(k.ctx.presDisponible_('res-1', AHORA).disponible === 0, '5. sin monto de Juan, el presupuesto es 0');
  ok(!k.ctx.presUsar_('res-1', 10, 'descuento', 'x', { ahora: AHORA }).ok, '5. en 0 no se puede usar');
  const m = conVencida(); m.ctx.promdPropuesta_('res-9', [{ que: 'x' }], [], {}, { disponible: 0 });
  ok(/No ofrezcas dinero/.test(m.modelo[0].sys), '5. con 0, al modelo se le dice que no ofrezca dinero');
  const p = caja({ props: { PRES_RESERVA_USD: '30', PRES_MES_USD: '50' } });
  const u1 = p.ctx.presUsar_('res-1', 20, 'descuento', 'la piscina estaba cerrada', { ahora: AHORA, propiedad: 'Z10 - Prueba - 101' });
  ok(u1.ok && p.hojas.ALMA_PRESUPUESTO.filas.length === 2 && p.avisos.some(a => a.tipo === 'presupuesto'), '5. cada uso se anota y Juan recibe su aviso');
  ok(!p.ctx.presUsar_('res-1', 15, 'descuento', 'x', { ahora: AHORA }).ok, '5. tope por reserva (30)');
  ok(p.ctx.presUsar_('res-2', 30, 'cortesia', 'x', { ahora: AHORA }).ok === true && !p.ctx.presUsar_('res-3', 5, 'cortesia', 'x', { ahora: AHORA }).ok, '5. tope del mes (50)');
  ok(p.ctx.presAnular_(u1.id, 'el mensaje no salió') && p.ctx.presDisponible_('res-3', AHORA).disponible === 20, '5. lo anulado no cuenta');
  ok(p.ctx.presDisponible_('res-3', AHORA + 31 * 24 * H).usado_mes === 0, '5. el mes nuevo empieza en 0');
  const hm = caja({ props: { PRES_RESERVA_USD: '30', PRES_MES_USD: '150' } });
  hm.ctx.presUsar_('res-7', 15, 'cortesia', 'x', { ahora: AHORA }); hm.ctx.presUsar_('res-8', 10, 'cortesia', 'x', { ahora: AHORA });
  hm.hojas.ALMA_PRESUPUESTO.filas.slice(1).forEach(r => { r[2] = new Date(String(r[2]) + '-01T06:00:00Z'); });   // así lo guarda la hoja de verdad
  ok(hm.ctx.presDisponible_('res-9', AHORA).usado_mes === 25 && hm.ctx.presupuestoVer_().usado_mes_usd === 25, '5. aunque la hoja convierta el mes en fecha, el tope del mes cuenta lo usado');
  const q = caja({ props: {} });
  ok(q.ctx.presPoner_({ reserva: 30, mes: 150 }).ok && q.props.PRES_RESERVA_USD === '30' && q.props.PRES_MES_USD === '150' && q.ctx.presDisponible_('res-1', AHORA).disponible === 30,
    '5. presupuesto_poner deja los límites de Juan (30 por reserva, 150 al mes)');
  ok(!q.ctx.presPoner_({ reserva: 3000, mes: 150 }).ok && !q.ctx.presPoner_({ reserva: 30, mes: 5000 }).ok && !q.ctx.presPoner_({ reserva: 200, mes: 150 }).ok && !q.ctx.presPoner_({ reserva: -1, mes: 10 }).ok && !q.ctx.presPoner_({ reserva: 'x', mes: 10 }).ok && q.props.PRES_RESERVA_USD === '30',
    '5. presupuesto_poner rechaza montos fuera de tope, negativos o una reserva mayor que el mes, y no toca lo que había');
}
/* ── 6. Amenidades ── */
{
  const k = caja();
  ok(k.ctx.amenEdificio_('Z10 - Brunelo - 705') === 'brunelo' && k.ctx.amenEdificio_('Brunelo') === 'brunelo', '6. el edificio de una propiedad');
  const r = k.ctx.amenPoner_({ propiedad: 'Z10 - Prueba - 101', amenidad: 'Piscina', estado: 'cerrada', desde: diaMas(HOY, 1), hasta: diaMas(HOY, 4), fuente: 'aviso de la administración' });
  ok(r.ok && r.fuente === 'aviso de la administración', '6. se anota un cierre con su fuente');
  ok(!k.ctx.amenPoner_({ edificio: 'Prueba', amenidad: 'piscina', estado: 'rota' }).ok && !k.ctx.amenPoner_({ edificio: 'Prueba', amenidad: 'piscina', estado: 'cerrada', desde: '2026-12-10', hasta: '2026-12-01' }).ok, '6. estado y fechas se validan');
  ok(k.ctx.amenCierres_('Z10 - Prueba - 205', diaMas(HOY, 2), diaMas(HOY, 3)).length === 1, '6. el cierre vale para todo el edificio y toca esas fechas');
  ok(!k.ctx.amenCierres_('Z10 - Prueba - 205', diaMas(HOY, 6), diaMas(HOY, 8)).length && !k.ctx.amenCierres_('Z10 - Otro - 101', diaMas(HOY, 2)).length, '6. otras fechas u otro edificio, no');
  const bl = k.ctx.amenBloque_('Z10 - Prueba - 101', HOY, diaMas(HOY, 14));
  ok(/Estado de las amenidades/.test(bl) && /Piscina: CERRADA/.test(bl) && /administración/.test(bl), '6. Alma lo lee en su base de conocimiento antes de contestar');
  k.ctx.amenPoner_({ edificio: 'Prueba', amenidad: 'piscina', estado: 'abierta', desde: diaMas(HOY, 3), fuente: 'recepcion' });
  const c2 = k.ctx.amenCierres_('Prueba', HOY, diaMas(HOY, 10));
  ok(c2.length === 1 && c2[0].hasta === diaMas(HOY, 2), '6. una reapertura anotada después acorta el cierre');
  k.ctx.amenLlegadas_ = () => [{ conv: 'res-7', propiedad: 'Z10 - Prueba - 101', huesped: '{nombre}', checkin: diaMas(HOY, 1), checkout: diaMas(HOY, 3) }];
  const a = k.ctx.amenAvisosLlegada_({ ahora: AHORA, forzar: true });
  const t = k.pend[0], tj = t && JSON.parse(t.tarjeta);
  ok(a.avisos === 1 && t.origen === 'amenidad' && /piscina del edificio va a estar cerrada/.test(tj.envio.propuesta) && !k.enviados.length, '6. quien llega en días de cierre: tarjeta con el texto para el sí de Juan (no se manda solo)');
  k.ctx.amenAvisosLlegada_({ ahora: AHORA + H, forzar: true });
  ok(k.pend.length === 1, '6. una sola vez por llegada y cierre');
  const s = k.ctx.promTarjetaRespondida_({}, { nombre: 'Juan' }, t, 'Sí, mándalo');
  ok(s.ok && k.enviados.length === 1 && k.enviados[0].conv === 'res-7' && /sí en el Centro de mando/.test(k.enviados[0].quien), '6. con su sí, sale el aviso');
  const w = caja({ props: {} });
  w.ctx.amenPoner_({ edificio: 'Prueba', amenidad: 'gimnasio', estado: 'cerrada', desde: diaMas(HOY, -8), fuente: 'equipo' });
  w.ctx.amenLlegadas_ = () => [];
  w.ctx.amenAvisosLlegada_({ ahora: AHORA, forzar: true });
  const q = w.pend[0];
  ok(q && /Sigue cerrada/.test(q.titulo), '6. un cierre sin fecha de fin que lleva una semana pregunta «¿sigue cerrada?»');
  w.ctx.amenTarjetaRespondida_({}, { nombre: 'Juan' }, q, 'Ya abrió');
  ok(!w.ctx.amenCierres_('Prueba', diaMas(HOY, 1), diaMas(HOY, 2)).length, '6. «Ya abrió» la deja abierta');
}
/* ── 7. La respuesta de Juan en la tarjeta ── */
{
  const k = conVencida();
  k.ctx.promesasEscalar_({ ahora: AHORA, forzar: true });
  const r = k.ctx.promTarjetaRespondida_({}, { nombre: 'Juan' }, k.pend[0], 'Sí, mándalo');
  ok(r.ok && k.enviados.length === 1 && /capacidad máxima/.test(k.enviados[0].texto) && k.pend[0].estado === 'resuelto', '7. «Sí, mándalo» manda la respuesta propuesta y cierra la tarjeta');
  const n = conVencida(); n.ctx.promesasEscalar_({ ahora: AHORA, forzar: true });
  n.modelo.length = 0; n.ctx.promTarjetaRespondida_({}, { nombre: 'Juan' }, n.pend[0], 'No se puede, la regla es 4');
  ok(!n.enviados.length && n.modelo.length === 1, '7. «No se puede, la regla es 4» no es el botón «no»: es lo que Juan quiere decirle');
  const y = conVencida(); y.ctx.promesasEscalar_({ ahora: AHORA, forzar: true });
  y.ctx.promTarjetaRespondida_({}, { nombre: 'Juan' }, y.pend[0], 'Yo le escribo');
  y.ctx.promesasEscalar_({ ahora: AHORA + 31 * M, forzar: true });
  ok(!y.enviados.length && y.pend[0].estado === 'resuelto', '7. «Yo le escribo»: queda con Juan y Alma no le escribe');
  let paso = 0;
  const dz = conVencida({ modelo: (sys) => (/LO QUE DIJO JUAN/.test(sys) || paso++ > 0
    ? { mensaje: 'Gracias por esperar. Sí: desde el apartamento se ve el volcán de Agua por la ventana de la sala.', resuelve: 'todo', dato_general: true, dato: 'Desde el apartamento se ve el volcán de Agua por la ventana de la sala.' }
    : RESP('Gracias por tu paciencia. Ese detalle de la vista no lo tengo confirmado.', { falta_dato: '¿Se ve el volcán desde el apartamento?' })) });
  dz.ctx.promesasEscalar_({ ahora: AHORA, forzar: true });
  ok(/Falta un dato: ¿Se ve el volcán/.test(dz.pend[0].detalle), '3. si falta un dato, la tarjeta lo pide en una línea');
  const c0 = JSON.parse(dz.pend[0].contexto || '{}');
  const rd = dz.ctx.promTarjetaRespondida_({}, { nombre: 'Juan' }, dz.pend[0], 'Sí se ve el volcán de Agua desde la sala');
  ok(rd.ok && dz.kb.length === 1 && dz.kb[0].prop === 'Z10 - Prueba - 101' && /volcán/.test(dz.kb[0].dato) && !dz.enviados.length, '7. el dato de Juan se guarda en la ficha de la propiedad y no se manda sin su sí');
  ok(/volcán/.test(JSON.parse(dz.pend[0].tarjeta).envio.propuesta), '7. la tarjeta queda con la respuesta nueva para su sí');
  /* La notificación abre la decisión con su contexto: al cambiar la tarjeta, cambian sus opciones y su recomendada
     (antes la tarjeta pasaba a «Sí, mándalo» y el contexto seguía recomendando «Yo le escribo»). Decisión 091. */
  const tj1 = JSON.parse(dz.pend[0].tarjeta), c1 = JSON.parse(dz.pend[0].contexto || '{}');
  ok(c0.recomendada && c0.recomendada.texto === 'Sí, mándalo', '7. con respuesta lista (aunque falte un dato), la decisión recomienda «Sí, mándalo»');
  ok(c1.recomendada && c1.recomendada.texto === tj1.opciones[0] && JSON.stringify(c1.opciones) === JSON.stringify(tj1.opciones) && c1.si && c1.pasaba === c0.pasaba && c1.prometimos === c0.prometimos && c1.regla,
    '7. con el dato de Juan, el contexto de la decisión cambia con la tarjeta: mismas opciones, recomienda «Sí, mándalo» y conserva qué pasó, lo prometido y la regla');
  dz.ctx.promdTarjetaCambiar_(dz.pend[0], { propuesta: '', falta: '¿Hay parqueo?', solo_dato: true, dato_ts: AHORA });
  const c2 = JSON.parse(dz.pend[0].contexto || '{}');
  ok(c2.recomendada.texto === 'Yo le escribo' && /falta un dato: ¿Hay parqueo\?/.test(c2.problema) && !c2.si && c2.opciones.indexOf('Sí, mándalo') < 0, '7. si Alma ya contestó y solo falta un dato, la decisión lo dice y no ofrece mandar nada');
  dz.ctx.promdTarjetaCambiar_(dz.pend[0], { propuesta: 'Sí hay parqueo en el sótano.', falta: '', solo_dato: false });
  const c3 = JSON.parse(dz.pend[0].contexto || '{}');
  ok(c3.recomendada.texto === 'Sí, mándalo' && c3.opciones[0] === 'Sí, mándalo' && !/falta un dato/.test(c3.problema) && /espera tu sí/.test(c3.no), '7. de «Yo le escribo» a «Sí, mándalo»: la recomendada, el problema y lo que pasa si no cambian juntos');
  const antes = dz.pend[0].contexto; dz.pend[0].contexto = '{"pasaba":""}';
  dz.ctx.promdTarjetaCambiar_(dz.pend[0], { propuesta: 'Hola' });
  ok(dz.pend[0].contexto === '{"pasaba":""}', '7. si el contexto no queda completo, se queda el de antes (nunca uno a medias)'); dz.pend[0].contexto = antes;
}
/* ── 8. Una promesa por mensaje, nunca un conteo (Juan, 17-dic-2026; Decisión 094 (docs/decisiones/094-una-promesa-por-mensaje.md)) ── */
function conViejas(n, o) {
  o = o || {};
  const k = caja(Object.assign({ turno: [{ nombre: 'Ana' }], modelo: () => RESP('Gracias por tu paciencia. Sí, hay cuna para bebé en el apartamento.'), kb: 'Hay cuna para bebé.' }, o));
  const crear = k.ctx.pendCrear_;
  k.ctx.pendCrear_ = (adm, c, op) => { const ctx = c.contexto ? k.ctx.decisionContexto_(c.contexto) : null; if (c.contexto && !ctx) return null; const x = crear(adm, c, op); x.contexto = ctx ? JSON.stringify(ctx) : ''; return x; };
  k.equipo = []; k.ctx.escalar_ = (asunto, texto, op) => k.equipo.push({ asunto, texto, op });
  for (let i = 0; i < n; i++) k.fila({ id: 'v' + i, creada: iso(AHORA - (20 + i) * 24 * H), conv_id: 'res-v' + i, huesped: '{nombre}', propiedad: 'Z10 - Prueba - ' + (100 + i), canal: 'plataforma',
    que: i === 1 ? 'Confirmar si hay cuna para bebé' : 'Enviar la factura de la estadía', vence: iso(AHORA - (19 + i) * 24 * H), estado: 'vencida', revisada: iso(AHORA - H), tipo: i === 1 ? 'confirmacion' : 'factura', dueno: '' });
  /* la del apartamento 103 llega mañana: es la más urgente aunque no sea la más vieja */
  k.ctx.PROM_INBOX_FECHAS_ = n > 3 ? { 'res-v3': { checkin: diaMas(HOY, 1), checkout: diaMas(HOY, 3), tipo: '' } } : {};
  k.abiertas = () => k.pend.filter(p => p.estado === 'abierto');
  k.mensajes = () => k.avisos.filter(a => a.tipo === 'voz' && a.op && a.op.tipo === 'promesa_vencida');
  return k;
}
{
  const k = conViejas(16);
  const r = k.ctx.promUnaSiguiente_({ ahora: AHORA, forzar: true });
  const t = k.pend[0], tj = t && JSON.parse(t.tarjeta), cx = t && JSON.parse(t.contexto), m = k.mensajes()[0];
  ok(r.ok && k.pend.length === 1 && tj.envio.una && tj.envio.ids.length === 1 && t.origen === 'promesa' && t.importancia === 1, '8. de 16 vencidas viejas llega UNA decisión (origen «promesa», nivel 1) con una sola promesa');
  ok(tj.envio.ids[0] === 'v3' && /103/.test(t.titulo), '8. es la más urgente: el huésped que llega mañana, aunque no sea la más vieja');
  ok(cx.opciones.join('|') === 'Que el equipo la cumpla hoy|Que Alma le prepare la respuesta|Ya no aplica: ciérrala' && cx.recomendada.texto === 'Que el equipo la cumpla hoy' && /factura/i.test(cx.recomendada.porque),
    '8. opciones A · B · C y la recomendada con su porqué (una factura: el equipo)');
  ok(/le prometimos «Enviar la factura de la estadía»/.test(cx.pasaba) && /hace \d+ días/.test(cx.pasaba) && /factura/.test(cx.problema) && /quedan 15/.test(cx.necesito), '8. dice qué le prometimos con sus palabras, cuándo y hace cuánto, por qué sigue viva y cuántas quedan');
  ok(m && /^Promesa sin cumplir · quedan 15$/.test(m.op.titulo) && /^Le prometimos algo a \{nombre\} de Z10 - Prueba - 103 hace \d+ días y nadie lo ha cumplido\.$/.test(m.t) && m.op.datos.some(l => /^Qué prometimos: Enviar la factura/.test(l)) && m.op.contexto && m.op.contexto.opciones.length === 3,
    '8. el mensaje es de esa promesa («quedan 15» solo en la cabecera): «' + (m && m.t) + '»');
  ok(!k.mensajes().some(a => /\b16\b|Hay \d+ cosas|Promesas vencidas:/.test(a.t + ' ' + a.op.datos.join(' '))), '8. ningún mensaje dice el conteo («Hay 16 cosas…», «Promesas vencidas: 16»)');
  ok(!k.ctx.promUnaSiguiente_({ ahora: AHORA, forzar: true }).ok && k.pend.length === 1, '8. mientras esa decisión espera, no llega otra');
  let neg = ''; try { k.ctx.avisoTexto_('promesa_vencida', { n: 16, que: 'confirmar la factura' }); } catch (e) { neg = String(e.message); }
  ok(/nunca un conteo/.test(neg), '8. el aviso «promesa_vencida» se niega con un conteo (escalón 1)');
  /* C · ya no aplica → se cierra y llega la siguiente */
  const rc = k.ctx.promTarjetaRespondida_({}, { nombre: 'Juan' }, k.pend[0], 'Ya no aplica: ciérrala');
  ok(rc.ok && k.filasProm().find(f => f.id === 'v3').estado === 'ya no aplica' && k.pend[0].estado === 'resuelto' && k.abiertas().length === 1 && /siguiente/.test(rc.respuesta), '8. C · la cierra como «ya no aplica» y llega la siguiente');
  const t2 = k.abiertas()[0], m2 = k.mensajes()[1];
  ok(JSON.parse(t2.tarjeta).envio.ids[0] === 'v15' && m2 && /quedan 14/.test(m2.op.titulo), '8. sin fechas, la siguiente es la más vieja (quedan 14)');
  /* A · el equipo la cumple hoy → dueño, plazo y aviso al equipo de esa sola promesa */
  const ra = k.ctx.promTarjetaRespondida_({}, { nombre: 'Juan' }, t2, 'la A');
  const v15 = k.filasProm().find(f => f.id === 'v15');
  ok(ra.ok && v15.dueno === 'Ana' && v15.estado === 'abierta' && Date.parse(v15.vence) > Date.now() && !v15.escalada && /Ana/.test(ra.respuesta), '8. A · queda con dueño (de turno) y plazo; si vence, sigue el camino de las promesas con dueño');
  ok(k.equipo.length === 1 && /factura/.test(k.equipo[0].texto) && k.equipo[0].op.conv === 'res-v15' && k.equipo[0].op.sinWa && !/\b1[45]\b/.test(k.equipo[0].asunto), '8. A · el equipo recibe esa promesa (con su conversación, sin WhatsApp), no un conteo');
  ok(!k.enviados.length, '8. A y C no le escriben al huésped');
}
{ /* B · Alma prepara el texto; nada sale sin «Sí, mándalo» */
  const c = conViejas(2); c.ctx.promUnaSiguiente_({ ahora: AHORA, forzar: true });
  ok(JSON.parse(c.pend[0].contexto).recomendada.texto === 'Ya no aplica: ciérrala', '8. un dato de hace 21 días sin reserva: la recomendada es cerrarla');
  const k = conViejas(2); k.ctx.PROM_INBOX_FECHAS_ = { 'res-v1': { checkin: diaMas(HOY, 2), checkout: diaMas(HOY, 4), tipo: '' } };
  k.ctx.promUnaSiguiente_({ ahora: AHORA, forzar: true });
  const t = k.abiertas()[0], cx = JSON.parse(t.contexto);
  ok(JSON.parse(t.tarjeta).envio.ids[0] === 'v1' && cx.recomendada.texto === 'Que Alma le prepare la respuesta' && /quedan 1$/.test(k.mensajes()[0].op.titulo), '8. un dato (confirmación): la recomendada es que Alma prepare la respuesta');
  const rb = k.ctx.promTarjetaRespondida_({}, { nombre: 'Juan' }, t, 'Que Alma le prepare la respuesta');
  const tj = JSON.parse(t.tarjeta), cx2 = JSON.parse(t.contexto);
  ok(rb.ok && /Así le quedaría: «Gracias por tu paciencia/.test(rb.respuesta) && !k.enviados.length && t.estado === 'abierto', '8. B · Alma muestra el texto y NO lo manda');
  ok(tj.opciones.join('|') === 'Sí, mándalo|Yo le escribo' && cx2.recomendada.texto === 'Sí, mándalo' && /cuna/.test(tj.envio.propuesta), '8. B · la decisión pasa a «Sí, mándalo» · «Yo le escribo» (la recomendada marcada)');
  const rs = k.ctx.promTarjetaRespondida_({}, { nombre: 'Juan' }, t, 'Sí, mándalo');
  ok(rs.ok && k.enviados.length === 1 && k.enviados[0].conv === 'res-v1' && /cuna/.test(k.enviados[0].texto) && t.estado === 'resuelto', '8. con su sí, sale ese texto exacto');
  ok(k.abiertas().length === 1 && JSON.parse(k.abiertas()[0].tarjeta).envio.ids[0] === 'v0', '8. y llega la siguiente');
}
{ /* Una sola: sin «quedan»; las que tienen dueño siguen su camino (promesadueno.js) */
  const k = conViejas(1);
  k.fila({ id: 'cd', creada: iso(AHORA - 2 * H), conv_id: 'res-cd', huesped: '{nombre}', propiedad: 'Z10 - Prueba - 200', que: 'Confirmar la piscina', vence: iso(AHORA - H), estado: 'vencida', revisada: iso(AHORA - H), tipo: 'confirmacion', dueno: 'Ana' });
  k.ctx.promUnaSiguiente_({ ahora: AHORA, forzar: true });
  const m = k.mensajes()[0];
  ok(m && m.op.titulo === 'Promesa sin cumplir' && !/quedan/.test(JSON.parse(k.pend[0].contexto).necesito), '8. con una sola, ni la cabecera ni el texto dicen «quedan»');
  ok(k.pend.length === 1 && JSON.parse(k.pend[0].tarjeta).envio.ids[0] === 'v0', '8. la que tiene dueño no entra aquí (sube sola por promesadueno.js)');
  const n = conViejas(1), fd = n.ctx.Utilities.formatDate;
  n.ctx.Utilities = { formatDate: (d, tz, f) => (f === 'H' ? String(+new Date(d.getTime() - 6 * H).toISOString().slice(11, 13)) : fd(d, tz, f)) };
  const rn = n.ctx.promUnaSiguiente_({ ahora: Date.parse('2026-12-12T11:00:00Z') }), rd = n.ctx.promUnaSiguiente_({ ahora: Date.parse('2026-12-12T16:00:00Z') });
  ok(!rn.ok && rn.motivo === 'fuera de horario' && rd.ok, '8. de noche (5:00 en Guatemala) no llega; a las 10:00 sí');
}
/* ── 9. Una tarjeta de promesa sigue abierta solo si una promesa viva la sostiene (22-dic-2026: 31 «vencidas» de casos terminados) ── */
{
  const k = conVencida(), T = (id, envio, ts, cruda) => { const x = { id, ts, tipo: 'atencion', estado: 'abierto', origen: 'promesa', tarjeta: cruda || JSON.stringify({ envio }) }; k.pend.push(x); return x; };
  const viva = T('t1', { conv: 'res-9', ids: ['p1'] }, AHORA), muerta = T('t2', { conv: 'z', ids: ['ya-no'] }, AHORA), rota = T('t3', null, AHORA, '{"envio":{"conv":"z","ids":["ya'), sosten = T('t4', null, AHORA, '{"envio":{"co'),
    datoHoy = T('t5', { conv: 'z', ids: ['ya-no'], solo_dato: true }, AHORA - 3 * H), datoNuevo = T('t8', { conv: 'z', ids: ['ya-no'], solo_dato: true, dato_ts: AHORA - H }, AHORA - 90 * H), datoViejo = T('t6', { conv: 'z', ids: ['ya-no'], solo_dato: true }, AHORA - 60 * H), sinIds = T('t7', { conv: 'z' }, AHORA);
  const F = k.ctx.promFilas_(), p0 = F.filas.find(f => f.id === 'p0'); k.ctx.promdEscGuardar_(F.sh, p0, { pd: 't4', ts: AHORA, gestion: '' });
  const n = k.ctx.promdCerrarTarjetas_(k.ctx.promFilas_().filas, AHORA);
  ok(n === 3 && [muerta, rota, datoViejo].every(x => x.estado !== 'abierto'), '9. se cierran la de una promesa terminada, la cortada que nadie sostiene y la que pedía un dato hace más de 48 h');
  ok([viva, sosten, datoHoy, datoNuevo, sinIds].every(x => x.estado === 'abierto'), '9. siguen la de una promesa viva (una factura también), la que pide un dato de hoy y la que no nació de la hoja');
  const largo = 'Texto largo. '.repeat(300); k.ctx.promdTarjetaCambiar_(viva, { propuesta: largo });
  ok(JSON.parse(viva.tarjeta).envio.propuesta === largo && !/tarjeta\)\.slice\(/.test(fs.readFileSync(path.join(DIR, 'pendientes.js'), 'utf8')), '9. la tarjeta se guarda entera: nunca queda cortada');
}
/* ── El robot y las piezas en su lugar ── */
{
  const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'), pen = fs.readFileSync(path.join(DIR, 'pendientes.js'), 'utf8'), pr = fs.readFileSync(path.join(DIR, 'promesas.js'), 'utf8');
  ok(['promesas_ver', 'promesas_escalar', 'presupuesto_ver', 'amenidades_ver', 'amenidad_poner'].every(a => cod.indexOf("'" + a + "'") >= 0), 'el robot tiene promesas_ver, promesas_escalar, presupuesto_ver, amenidades_ver y amenidad_poner');
  ok(/amenBloque_\(/.test(cod), 'la base de conocimiento de cada propiedad trae el estado de las amenidades');
  const ag = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8');
  ok(/amenPoner_\(/.test(ag) && /amenBloque_\(/.test(ag), 'en el chat: cambiar_dato_propiedad con campo «amenidad:…» anota el cierre y ver_propiedad lo muestra');
  ok(/promTarjetaRespondida_/.test(pen), 'la respuesta de Juan en la tarjeta llega a promTarjetaRespondida_');
  ok(/promesasEscalar_\(\)/.test(pr), 'promesasRevisar_ corre la subida a Juan en cada pasada');
  ok(/promUnaSiguiente_\(/.test(pr) && !/PROM_ULT_AVISO|'promesa_vencida', \{ n:/.test(pr), 'promesasRevisar_ manda UNA promesa (promUnaSiguiente_), ya no el resumen con el número');
  const k = conVencida(); const v = k.ctx.promesasVer_({ todas: true });
  ok(v.ok && v.vencidas_sin_respuesta === 2 && v.vencidas.every(x => !('texto' in x)), 'promesas_ver cuenta las vencidas sin traer los textos del huésped');
}
/* Con una Oferta viva: ni cortesía ni otro precio, y el revisor sabe de qué conversación es. Decisión 257 (docs/decisiones/257-oferta-con-si-de-juan.md) */
{
  const pide = oferta => { const k = caja({ oferta }); const v = k.ctx.promdPropuesta_('res-9', [{ que: 'x' }], [{ tipo: 'host', texto: 'Hola' }], {}, { disponible: 30 }); let r = null; k.ctx.revisarFuera_ = q => (r = q, { ok: true }); k.ctx.promdRevisar_({ mensaje: 'Hola', fuentes: v.fuentes }); return { sys: k.modelo[0].sys, r }; };
  const con = pide('\n\nOFERTA APROBADA'), sin = pide('');
  ok(/hasta 30 US\$/.test(sin.sys) && !/hasta 30 US\$/.test(con.sys) && /No ofrezcas dinero/.test(con.sys) && /OFERTA APROBADA$/.test(con.sys) && con.r.resId === 'res-9', 'con una Oferta viva: cortesía en 0, la nota de la Oferta y su conversación para el revisor');
}
if (fallo) { console.log('::error::promesas con dueño: hay fallas'); process.exit(1); }
console.log('OK promesas con dueño');
