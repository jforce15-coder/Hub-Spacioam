/* El Hub mide el uso de Claude para el equipo de ahorro (apps-script/ahorrouso.js), con dobles: sin hoja real, sin red.
   Pedido pc1796658215007 (#1440): el equipo de ahorro de Claude no podía leer IA_USO desde la nube.
   1 · filtra por app, funcion y rango de fechas
   2 · suma los tokens y el porcentaje de la entrada (sin caché, lectura, escritura)
   3 · cuenta los huecos entre llamadas seguidas del mismo detalle (< 5 min, 5 a 60, > 60)
   4 · nunca devuelve montos (columna usd) ni la columna ref
   5 · las filas sueltas solo con filas:true y con tope
   6 · biblioteca.js: «uso» solo en un pedido del administrador principal
   node .github/ahorro-uso.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const src = fs.readFileSync(path.join(DIR, 'ahorrouso.js'), 'utf8');
const CAB = ['ts', 'app', 'funcion', 'detalle', 'ref', 'modelo', 'input', 'output', 'cache_read', 'cache_write', 'usd', 'ms', 'ok'];
const f = (ts, fn, det, inp, out, cr, cw, app) => [ts, app || 'ALMA', fn, det, 'REF-SECRETA', 'claude-sonnet-4-6', inp, out, cr, cw, 0.123456, 900, 'si'];
const filas = [CAB,
  f('2026-11-01T10:00:00Z', 'Chat operativo', 'canal hub', 999, 9, 9, 9),             // fuera de rango
  f('2026-12-01T10:00:00Z', 'Chat operativo', 'canal hub', 100, 50, 0, 1000),
  f('2026-12-01T10:02:00Z', 'Chat operativo', 'canal hub', 100, 50, 1000, 0),         // 2 min → menos_5
  f('2026-12-01T10:30:00Z', 'Chat operativo', 'canal hub', 100, 50, 0, 1000),         // 28 min → de_5_a_60
  f('2026-12-01T12:30:00Z', 'Chat operativo', 'canal hub', 100, 50, 0, 1000),         // 120 min → mas_60
  f('2026-12-01T12:31:00Z', 'Chat operativo', 'canal whatsapp', 100, 50, 0, 1000),    // primero de su detalle: sin hueco
  f('2026-12-01T12:32:00Z', 'Redactor', 'canal hub', 5000, 5, 5, 5),                  // otra funcion
  f('2026-12-01T12:33:00Z', 'Chat operativo', 'canal hub', 7000, 7, 7, 7, 'EPI')];    // otra app
const hoja = { getLastRow: () => filas.length, getRange: (r, c, nr, nc) => ({ getValues: () => filas.slice(r - 1, r - 1 + nr).map(x => x.slice(c - 1, c - 1 + nc)) }) };
const ctx = { JSON, Math, String, Number, Object, Array, Date, isNaN, USO_CAB_: CAB, ssAlma_: () => ({ getSheetByName: n => (n === 'IA_USO' ? hoja : null) }) };
vm.createContext(ctx); vm.runInContext(src, ctx);
const r = ctx.ahorroUso_({ funcion: 'Chat operativo', desde: '2026-11-25', hasta: '2026-12-07' });
ok(r.ok && r.llamadas === 5, '1 · filtra por app, funcion y rango (5 llamadas, salió ' + r.llamadas + ')');
ok(r.tokens.input === 500 && r.tokens.output === 250 && r.tokens.cache_read === 1000 && r.tokens.cache_write === 4000, '2 · suma los tokens');
ok(r.pct_entrada.sin_cache === 9.1 && r.pct_entrada.lectura === 18.2 && r.pct_entrada.escritura === 72.7, '2 · porcentaje de la entrada (' + JSON.stringify(r.pct_entrada) + ')');
ok(r.por_llamada.cache_write === 800 && r.modelos['claude-sonnet-4-6'] === 5 && r.por_detalle['canal hub'].llamadas === 4, '2 · medias, modelos y por detalle');
ok(r.huecos.menos_5 === 1 && r.huecos.de_5_a_60 === 1 && r.huecos.mas_60 === 1, '3 · huecos por detalle (' + JSON.stringify(r.huecos) + ')');
const conFilas = ctx.ahorroUso_({ funcion: 'Chat operativo', desde: '2026-11-25', hasta: '2026-12-07', filas: true, max: 2 });
const txt = JSON.stringify(r) + JSON.stringify(conFilas);
ok(!/usd|0\.123456|REF-SECRETA/i.test(txt), '4 · sin montos ni la columna ref');
ok(!('filas' in r) && conFilas.filas.length === 2 && conFilas.filas[1].detalle === 'canal whatsapp', '5 · filas solo con filas:true y con tope (las más recientes)');
const enorme = ctx.ahorroUso_({ filas: true, max: 99999, desde: '2026-11-25', hasta: '2026-12-07' });
ok(enorme.filas.length === 5 && /AHU_MAX_FILAS_ = 1500/.test(src), '5 · el tope de filas es 1500');
const bib = fs.readFileSync(path.join(DIR, 'biblioteca.js'), 'utf8');
const bloque = (bib.match(/if \(b\.uso\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/adminsOp_\(\)[\s\S]*principal[\s\S]*Solo en un pedido del administrador principal[\s\S]*ahorroUso_\(b\.uso\)/.test(bloque), '6 · biblioteca.js: «uso» exige un pedido del administrador principal');
process.exit(fallo);
