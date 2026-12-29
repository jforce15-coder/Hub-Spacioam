/* Recepción con WhatsApp caído (3-dic-2026). Una recepción cambió de número y cada registro de ingreso fallaba con el
   código 131026 de Meta; Alma le mandaba a Juan, por cada huésped, el mismo aviso genérico («No le llegó tu mensaje a
   +502… (+502…)»). Ahora (apps-script/entrega.js y recepcion.js):
   1. El aviso dice a quién (la recepción de qué edificio, o el contacto por su nombre), el número sale una vez y no dice
      «tu mensaje» si no lo pidió Juan.
   2. Con 131026 el número queda caído: un solo aviso cada 7 días, aunque fallen varios registros.
   3. A un número de recepción caído no se le mandan registros: queda «falta el WhatsApp nuevo de la recepción».
   4. Si Meta vuelve a entregarle algo o la recepción escribe, deja de estar caído.
   5. Meta avisa que una recepción, un socio o el equipo cambió de WhatsApp: UN aviso a Pendientes con el número nuevo.
   node .github/recepcion-caida.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };
const COD = leer('Código.js');

/* Números ficticios (+502 0000 000x), no reales. */
const JUAN = '50200000000', RECEP = '50200000001', RECEP2 = '50200000002', NUEVO = '50200000003', TECNICO = '50200000004', DESCONOCIDO = '50200000005';

function caja() {
  const props = { ROBOT_TOKEN: 'r', WA_WABA_ID: 'waba', RECEP_NUMS: JSON.stringify({ [RECEP.slice(-8)]: { n: RECEP, prop: 'Edificio Prueba' }, [RECEP2.slice(-8)]: { n: RECEP2, prop: 'Edificio Prueba' } }) };
  const cache = { recep_nums: '{}' }, pend = [], posts = [], filas = [];
  let holaNums = [RECEP];
  const fichas = [{ tel: TECNICO, nombre: 'Técnico Prueba', tipo: 'tecnico', propiedades: '' }];
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, Date,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    LockService: { getUserLock: () => ({ tryLock: () => true, releaseLock() {} }), getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Utilities: { sleep() {}, formatDate: d => new Date(d).toISOString().slice(0, 16), base64Decode: () => [], newBlob: (b, t, n) => ({ getName: () => n }) },
    CFG: { TZ: 'America/Guatemala', WHATSAPP_JUAN: JUAN },
    fin8_: x => String(x || '').replace(/\D/g, '').slice(-8), s_: v => (v == null || typeof v === 'object') ? '' : String(v),
    adminsOp_: () => [{ nombre: 'Juan Prueba', email: 'juan@prueba', tels: [JUAN], principal: true }], adminPorTel_: () => null, adminPorEmail_: () => null,
    waPropietarios_: () => [], contactoFicha_: w => fichas.filter(f => ctx.fin8_(f.tel) === ctx.fin8_(w))[0] || null, contactosConocidos_: () => ({}),
    encargoAbierto_: () => null, opGuardar_() {}, hojaWA_: () => ({ appendRow: r => filas.push(r) }), waEnviar_: (n, t) => { posts.push({ a: n, texto: t }); return { ok: true }; },
    pendAvisar_: (adm, t) => { pend.push(t); return true; },
    waCfg_: () => ({ token: 't', phoneId: 'p' }), holaUrl_: () => 'https://hola.prueba', llaveRobot_: () => 'r',
    uf_: (url, op) => {
      const r = (code, o) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(o) });
      if (url === 'https://hola.prueba') return r(200, { ok: true, whatsapps: holaNums.slice(), pdfB64: '', filename: 'Registro.pdf', meta: { propiedad: 'Edificio Prueba', ingreso: 'hoy', salida: 'mañana' } });
      if (/message_templates/.test(url)) return r(200, { data: [{ name: 'registro_recepcion', language: 'es', status: 'APPROVED' }] });
      if (/\/media$/.test(url)) return r(200, { id: 'm1' });
      const b = JSON.parse(op.payload); posts.push({ a: b.to, plantilla: (b.template || {}).name }); return r(200, { messages: [{ id: 'wamid.x' }] });
    }
  };
  vm.createContext(ctx);
  vm.runInContext(['normTel_', 'telsDe_'].map(n => sacar(COD, n)).join('\n'), ctx, { filename: 'Código.js (extracto)' });
  ['candado.js', 'entrega.js', 'recepcion.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  return { ctx, props, cache, pend, posts, filas, holaA: n => { holaNums = n; } };
}
const estado = (wa, id, est, code, seg) => Object.assign({ recipient_id: wa, id, status: est, timestamp: String(Math.floor(Date.now() / 1000) + (seg || 0)) }, code ? { errors: [{ code, title: 'x' }] } : {});
const veces = (txt, s) => txt.split(s).length - 1;

/* 1 y 2 · el aviso dice a quién, el número una vez, y uno solo aunque fallen varios registros */
{
  const c = caja();
  c.ctx.waEntregaGuardar_(estado(RECEP, 'wamid.1', 'failed', 131026));
  const t = c.pend[0] || '';
  ok(c.pend.length === 1 && /^El registro de ingreso no le llegó a la recepción de Edificio Prueba/.test(t), 'el aviso nombra la recepción del edificio');
  ok(veces(t, RECEP) === 1 && !/tu mensaje/.test(t) && /Pásame el número nuevo/.test(t), 'el número sale una vez, sin «tu mensaje», y pide el número nuevo');
  c.ctx.waEntregaGuardar_(estado(RECEP, 'wamid.2', 'failed', 131026, 5));
  c.ctx.waEntregaGuardar_(estado(RECEP, 'wamid.3', 'failed', 131026, 10));
  ok(c.pend.length === 1 && !c.posts.length, 'otros dos registros que fallan no repiten el aviso (ni por WhatsApp)');
  ok(!!c.ctx.waCaido_(RECEP), 'el número queda caído');
  const m = JSON.parse(c.props.WA_CAIDOS); m[RECEP.slice(-8)].ts -= 8 * 86400000; c.props.WA_CAIDOS = JSON.stringify(m);
  c.ctx.waEntregaGuardar_(estado(RECEP, 'wamid.4', 'failed', 131026, 15));
  ok(c.pend.length === 2, 'pasados 7 días, si sigue fallando, avisa otra vez');
}
/* 3 · a una recepción caída no se le manda el registro */
{
  const c = caja();
  c.ctx.waCaidoMarcar_(RECEP, 'prueba');
  const r = c.ctx.recepcionEnviar_('HMPRUEBA1');
  ok(!r.ok && r.error === 'falta el WhatsApp nuevo de la recepción' && !c.posts.length, 'con su único número caído no manda nada y queda «falta el WhatsApp nuevo de la recepción»');
  c.props.RECEP_COLA = JSON.stringify([{ code: 'HMPRUEBA1', ts: Date.now() }]); c.ctx.recepcionProcesar_();
  const est = c.ctx.recepcionEstados_(['HMPRUEBA1']).estados.HMPRUEBA1 || {};
  ok(est.e === 'error' && est.det === 'falta el WhatsApp nuevo de la recepción' && JSON.parse(c.props.RECEP_COLA).length === 0, 'el estado del registro lo dice (sin reintentos que gasten envíos)');
  c.holaA([RECEP, RECEP2]);
  const r2 = c.ctx.recepcionEnviar_('HMPRUEBA2');
  ok(r2.ok && c.posts.length === 1 && c.posts[0].a === RECEP2 && /falta el WhatsApp nuevo de la recepción \(…0001\)/.test(r2.error), 'con otro número que sí sirve, manda solo a ese y anota el que falta');
  const pr = c.ctx.recepcionEnviar_('HMPRUEBA3', RECEP);
  ok(pr.ok && c.posts[1].a === RECEP, 'una prueba a un número puntual sí sale');
}
/* 4 · deja de estar caído si Meta le entrega algo o si la recepción escribe */
{
  const c = caja();
  c.ctx.waCaidoMarcar_(RECEP, 'prueba');
  c.ctx.waEntregaGuardar_(estado(RECEP, 'wamid.5', 'delivered'));
  ok(!c.ctx.waCaido_(RECEP), 'entregado: ya no está caído');
  c.ctx.waCaidoMarcar_(RECEP, 'prueba');
  Object.assign(c.ctx, { inboxUpsert_() {}, pushNuevo_() {}, celdaSegura_: x => x, celdaTexto_: t => t, vGet_: () => String(Date.now()), vSet_() {} });
  c.ctx.recepcionEntrante_(RECEP, 'Recepción', 'ok', new Date().toISOString(), [], 'wamid.in', { prop: 'Edificio Prueba' });
  ok(!c.ctx.waCaido_(RECEP), 'la recepción escribió: ya no está caído');
}
/* 1 · otros contactos: por su nombre, el número una vez */
{
  const c = caja();
  c.ctx.waEntregaGuardar_(estado(TECNICO, 'wamid.6', 'failed', 131026));
  const t = c.pend[0] || '';
  ok(/^No le llegó el mensaje de Alma a Técnico Prueba \(\+50200000004\)/.test(t) && veces(t, TECNICO) === 1 && /No te vuelvo a avisar por este número en 7 días/.test(t), 'un contacto conocido sale por su nombre, el número una vez');
  c.ctx.waEntregaGuardar_(estado(DESCONOCIDO, 'wamid.7', 'failed', 131051));
  const u = c.pend[1] || '';
  ok(veces(u, DESCONOCIDO) === 1 && /^No le llegó el mensaje de Alma a \+50200000005:/.test(u), 'un número desconocido sale una sola vez (antes salía dos)');
}
/* 5 · Meta avisa que la recepción cambió de WhatsApp */
{
  const c = caja();
  ok(c.ctx.waCambioNumero_(RECEP, NUEVO) === true && c.pend.length === 1, 'cambio de número de una recepción: un aviso a Pendientes');
  ok(/^La recepción de Edificio Prueba cambió de WhatsApp \(el nuevo es \+50200000003\)\..*¿Pongo el número nuevo\?$/.test(c.pend[0] || ''), 'dice quién, el número nuevo y pregunta (no lo cambia solo)');
  c.ctx.waCambioNumero_(RECEP, NUEVO);
  c.ctx.waEntregaGuardar_(estado(RECEP, 'wamid.8', 'failed', 131026));
  ok(c.pend.length === 1 && !!c.ctx.waCaido_(RECEP), 'el mismo aviso otra vez, o un registro que falla después, no repite');
  ok(c.ctx.waCambioNumero_(DESCONOCIDO, NUEVO) === false && c.pend.length === 1, 'un número que no es recepción, socio ni equipo: nada');
  ok(c.props.RECEP_NUMS.indexOf(NUEVO) < 0 && !c.posts.length, 'no cambia el número en las recepciones ni le escribe a nadie');
}
/* Código.js: el aviso de sistema guarda el número nuevo y llama a waCambioNumero_ */
{
  ok(/sis\.wa_id \|\| sis\.new_wa_id/.test(COD) && /texto \+= ' · número nuevo: \+' \+ nuevoWa/.test(COD) && /waCambioNumero_\(wa, nuevoWa\)/.test(COD),
    'el aviso de sistema de WhatsApp guarda el número nuevo y avisa el cambio');
}
process.exit(fallo);
