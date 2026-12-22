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
process.exit(fallo);
