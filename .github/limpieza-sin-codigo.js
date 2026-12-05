/* Prueba: una limpieza de mañana sin código del equipo nunca es urgente (apps-script/codigos.js y la ruta del día de
   agente.js), con dobles: sin Google ni Epi de verdad. Juan, 5-dic-2026 (pedido pc1796462110697, Hub #1329): «una limpieza
   sin códigos del día de mañana nunca debe ser considerada como urgente… cuando el administrador no ha puesto el código.
   La limpieza, sí.»
   node .github/limpieza-sin-codigo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');

const HOY = '2026-12-07', MANANA = '2026-12-08';   // lunes y martes (misma quincena)
const TABLA = { __cfg: { 'edificio 1104': { mode: 'none' }, 'edificio 703': { mode: 'permanent', permCode: '5511' } },
  '2026-11-16': { 'edificio 901': '1234', 'edificio 502': '7788' }, '2026-11-30': { 'edificio 502': '4321' } };   // códigos de mentira
const X = {
  console, JSON, Math, String, Number, Object, Array, RegExp, Date, isNaN,
  CFG: { TZ: 'America/Guatemala', SHEET_EPI_ID: 'x' },
  ahora_: () => new Date(HOY + 'T15:00:00Z'),
  Utilities: { formatDate: (d) => new Date(d.getTime() - 6 * 3600e3).toISOString().slice(0, 10) },
  CacheService: { getScriptCache: () => ({ get: () => JSON.stringify(TABLA), put() {} }) },
  propNombre_: (p) => p.nombre, bqBuscar_: () => []
};
vm.createContext(X); vm.runInContext(leer('codigos.js'), X);

/* 1 · La ruta: mañana sin código dice «no urgente»; hoy solo «sin código cargado»; con código o «no usa», igual que antes. */
ok(X.codigoEnRuta_('Edificio 901', MANANA, []) === 'sin código cargado, no urgente', '1 · mañana sin el código de la quincena: «sin código cargado, no urgente»');
ok(X.codigoEnRuta_('Edificio 999', MANANA, []) === 'sin código cargado, no urgente', '1 · mañana, una propiedad que nunca tuvo código: también «no urgente»');
ok(X.codigoEnRuta_('Edificio 901', HOY, []) === 'sin código cargado', '1 · hoy sin código: sin la marca de mañana (no se cambia lo de hoy)');
ok(X.codigoEnRuta_('Edificio 502', MANANA, []) === 'código 4321 (quincena)', '1 · con el código de la quincena, el código');
ok(X.codigoEnRuta_('Edificio 703', MANANA, []) === 'código 5511 (permanente)' && X.codigoEnRuta_('Edificio 1104', MANANA, []) === '', '1 · permanente y «no usa código», igual que antes');

/* 2 · La herramienta codigo_acceso: la nota del que falta mañana dice que no es urgente. */
const cfg = { props: [{ nombre: 'Edificio 901' }, { nombre: 'Edificio 999' }, { nombre: 'Edificio 502' }], schedules: [] };
const e1 = X.codigosAcceso_({ propiedad: 'Edificio 901', fecha: MANANA }, cfg).equipo[0];
ok(e1.codigo === '' && e1.urgente === false && /No es urgente/.test(e1.nota) && /quincena/.test(e1.nota), '2 · quincena pendiente mañana: urgente = false y la nota lo dice');
const e2 = X.codigosAcceso_({ propiedad: 'Edificio 999', fecha: MANANA }, cfg).equipo[0];
ok(e2.urgente === false && /No es urgente/.test(e2.nota), '2 · sin código cargado mañana: urgente = false y la nota lo dice');
const e3 = X.codigosAcceso_({ propiedad: 'Edificio 901', fecha: HOY }, cfg).equipo[0];
ok(!/No es urgente/.test(e3.nota), '2 · hoy la nota queda como estaba');
const e4 = X.codigosAcceso_({ propiedad: 'Edificio 502', fecha: MANANA }, cfg).equipo[0];
ok(e4.codigo === '4321' && e4.urgente === undefined, '2 · con código no se agrega nada');

/* 3 · La ruta del día usa esta pieza (una sola regla; el dato lo dice, sin texto nuevo en el prompt). */
const AG = leer('agente.js');
ok(/codigoEnRuta_\(t\.x\.propiedad, fd, cfg\.schedules\)/.test(AG) && !/codigoEquipo_\(x\.propiedad, fd/.test(AG), '3 · ruta_del_dia saca el código de codigoEnRuta_ (sin su copia vieja)');
ok(/CODIGO_SIN_CARGAR_NO_URGENTE_/.test(AG), '3 · la ruta de mañana con un código faltante trae la nota «no es urgente»');

process.exit(fallo);
