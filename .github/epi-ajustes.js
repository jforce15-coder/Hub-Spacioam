/* Prueba de apps-script/epiajustes.js con un Epi de mentira: cambia solo lo pedido y nunca muestra el código. */
const fs = require('fs'), path = require('path'), vm = require('vm');
let fallo = 0; const ok = (c, m) => { console.log(c ? '✓ ' + m : '::error::' + m); if (!c) fallo = 1; };
function caja(cfg, guarda = true) {
  const g = [], c = { JSON, Object, String, Array, CacheService: { getScriptCache: () => ({ remove() {} }) }, lista_: x => (Array.isArray(x) ? x : []), propNombre_: p => p.name,
    cdNorm_: s => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(),
    epiCfg_: () => ({ schedules: JSON.parse(JSON.stringify(cfg.schedules || [])) }),
    epiPost_: (a, p) => { if (a === 'getConfig') return JSON.parse(JSON.stringify(cfg)); g.push(p.key); if (guarda) cfg[p.key] = p.value; return { ok: true }; } };
  vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'epiajustes.js'), 'utf8'), c); return { c, g, cfg };
}
const T = () => ({ schedules: [{ id: 'a', hora: '15:00', horaFin: '19:00', propiedad: 'P1', fecha: '2026-01-02', vendorEmail: 'x@x', estado: 'pendiente' }, { id: 'b', hora: '11:00' }] });
let k = caja(T()), r = k.c.epiTrabajoHora_({ id: 'a', hora: '13:30' });
ok(r.ok && k.cfg.schedules.length === 2 && k.cfg.schedules[0].hora === '13:30' && k.cfg.schedules[1].hora === '11:00', 'cambia la hora de ese trabajo y de ninguno más');
k = caja(T()); ok(!k.c.epiTrabajoHora_({ id: 'z', hora: '13:30' }).ok && !k.c.epiTrabajoHora_({ id: 'a', hora: '25:00' }).ok && !k.g.length, 'un id que no existe o una hora mala no tocan nada');
ok(!caja(T(), false).c.epiTrabajoHora_({ id: 'a', hora: '13:30' }).ok, 'si Epi no guardó, lo dice');
const C = () => ({ props: [{ name: 'Z1 - Casa - 10' }, { name: 'Z1 - Casa - 1' }], codigos: { __cfg: { otra: { mode: 'none', permCode: '' } }, '2026-01-05': { otra: 'q1' } } });
k = caja(C()); r = k.c.epiCodigoPermanente_({ propiedad: 'Z1 - Casa - 1', codigo: 'abc123' });
ok(r.ok && k.cfg.codigos.__cfg['z1 casa 1'].permCode === 'abc123' && k.cfg.codigos.__cfg.otra.mode === 'none' && k.cfg.codigos['2026-01-05'].otra === 'q1', 'guarda el código de esa propiedad y conserva los demás');
ok(!/abc123/.test(JSON.stringify(r)), 'el código no sale en la respuesta');
k = caja(Object.assign(C(), { codigos: null })); ok(!k.c.epiCodigoPermanente_({ propiedad: 'Z1 - Casa - 1', codigo: 'abc123' }).ok && !k.g.length, 'sin la tabla de códigos no escribe nada');
k = caja(Object.assign(C(), { codigos: '9876 dañada' })); r = k.c.epiCodigoPermanente_({ propiedad: 'Z1 - Casa - 1', codigo: 'abc123' }); ok(!r.ok && !k.g.length && !/9876/.test(JSON.stringify(r)), 'una tabla dañada no se escribe ni se muestra');
k = caja(C()); ok(!k.c.epiCodigoPermanente_({ propiedad: 'Casa', codigo: 'abc123' }).ok && !k.g.length, 'sin el nombre exacto no adivina');
/* Pasar un trabajo a otra persona (Juan, 26-dic-2026): el mismo trabajo cambia de dueño, nunca se crea otro. */
function pasar(p, o = {}) {
  const cfg = { vendors: [{ id: '3', name: 'Iris Mora', email: 'i@x' }, { id: '1', name: 'Ana  Ruiz ', email: 'A@x' }, { id: '2', name: 'Flor Mora', email: 'f@x', notifEmail: 'aviso@x' }],
    schedules: [{ id: 't1', fecha: '2026-01-02', propiedad: 'Z1 - Casa - 1', tipo: 'Limpieza', estado: o.estado || 'confirmada', vendorEmail: 'a@x', hora: '11:00' }, { id: 't2', fecha: '2026-01-02', propiedad: 'Z1 - Casa - 2', tipo: 'Limpieza', estado: 'confirmada', vendorEmail: 'f@x' }].concat(o.mas || []) };
  const avisos = [], z = caja(cfg, o.guarda !== false), base = z.c.epiPost_;
  Object.assign(z.c, { CFG: { TZ: 'x' }, console, Date, ahora_: () => new Date(), Utilities: { formatDate: () => '2026-01-02' }, vendNombre_: v => v.name,
    epiCfg_: () => JSON.parse(JSON.stringify(cfg)),
    epiPost_: (a, q) => (a === 'notify' ? (avisos.push(q), { ok: true }) : base(a, q)) });
  const base0 = { propiedad: 'Z1 - Casa - 1', fecha: '2026-01-02', trabajo: 'Limpieza', tecnico: 'Flor Mora', por: 'Juan' };
  return { r: z.c.epiPasarTrabajo_(Object.assign(base0, p)), cfg, avisos, g: z.g };
}
let q = pasar({}); const t1 = q.cfg.schedules[0];
ok(q.r.ok && q.cfg.schedules.length === 2 && t1.vendorEmail === 'f@x' && t1.vendorId === '2' && t1.orden === 2 && t1.origEmail === 'a@x' && q.cfg.schedules[1].vendorEmail === 'f@x', 'pasa ese trabajo a la otra persona, sin crear otro ni tocar los demás');
ok(q.avisos.length === 2 && q.avisos[0].to[0] === 'aviso@x' && q.avisos[0].data.total === '2' && q.avisos[1].to[0] === 'A@x' && /Sin limpiezas/.test(q.avisos[1].data.limpiezas) && q.avisos[0].data.dia === 'viernes', 'el correo de cambio de Epi va a las dos personas, con su ruta nueva');
q = pasar({ tecnico: 'Ana Ruiz' }); ok(q.r.igual && !q.g.length && !q.avisos.length, 'si ya la tenía, no escribe ni avisa');
q = pasar({ tecnico: 'Nadie' }); ok(!q.r.ok && !q.g.length && !q.avisos.length, 'una persona que no existe no cambia nada ni duplica');
q = pasar({ tecnico: 'Mora' }); ok(!q.r.ok && /Iris Mora, Flor Mora/.test(q.r.error) && q.r.nombres.length === 3 && !q.g.length && !q.avisos.length, 'un apellido repetido no elige a nadie');
ok(pasar({ tecnico: 'flor' }).r.a === 'Flor Mora', 'con solo el nombre, si hay una sola, sí');
ok(pasar({ fecha: '2026-01-03' }).r === null && pasar({ trabajo: 'Mantenimiento' }).r === null, 'sin ese trabajo ese día, deja agendar uno nuevo');
q = pasar({}, { mas: [{ id: 't3', fecha: '2026-01-02', propiedad: 'Z1 - Casa - 1', tipo: 'Limpieza Profunda', estado: 'confirmada' }] }); ok(!q.r.ok && !q.g.length, 'con dos trabajos así no adivina');
q = pasar({}, { guarda: false }); ok(!q.r.ok && !q.avisos.length, 'si Epi no guardó, lo dice y no avisa a nadie');
q = pasar({}, { estado: 'tentativa' }); ok(q.r.ok && !q.avisos.length, 'una tentativa cambia sin correo: la avisa Epi al confirmarla');
process.exit(fallo);
