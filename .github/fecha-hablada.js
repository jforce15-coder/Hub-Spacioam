/* La fecha de hoy, en letras (apps-script/fechahablada.js; guardia 25-dic-2026, #2232): Alma dijo «hoy es viernes quince de
   diciembre» el 25 en una llamada de Juan. Con dobles (sin Google). Revisa:
   1. fechaHablada_ escribe el día, el mes y el año en letras (con «primero» el día 1) y el día de la semana correcto;
   2. fechaHoyLinea_ da hoy (con año) y mañana en letras, sin ninguna cifra del día, en hora de Guatemala;
   3. LOS PRÓXIMOS DÍAS (vozfluida.js) llevan hoy y mañana en letras y el resto igual que antes;
   4. el cableado: la ficha de toda llamada (vozInicio_) y la línea HOY de la voz rápida usan fechaHoyLinea_.
   node .github/fecha-hablada.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

/* Utilities.formatDate de mentira: solo 'yyyy-MM-dd' y 'HH:mm', en la zona fija de Guatemala (UTC-6, sin horario de verano). */
const fmt = (d, tz, f) => { const g = new Date(d.getTime() - 6 * 3600000), p = n => String(n).padStart(2, '0');
  return f === 'yyyy-MM-dd' ? g.getUTCFullYear() + '-' + p(g.getUTCMonth() + 1) + '-' + p(g.getUTCDate()) : p(g.getUTCHours()) + ':' + p(g.getUTCMinutes()); };
let ahora = Date.UTC(2026, 11, 25, 21, 44);
const ctx = vm.createContext({ console: { log() {}, error() {} }, JSON, Math, Date, String, Number, Object, Array, RegExp,
  Utilities: { formatDate: fmt }, CFG: { TZ: 'America/Guatemala' }, ahora_: () => new Date(ahora) });
vm.runInContext(leer('fechahablada.js'), ctx);
vm.runInContext((leer('vozfluida.js').match(/var FLUIDA_DIAS_N_[\s\S]*?\nfunction fluidaDias_[\s\S]*?\n\}/) || [''])[0], ctx);
const R = s => vm.runInContext(s, ctx);

// 1
ok(R('fechaHablada_("2026-12-25")') === 'viernes veinticinco de diciembre de dos mil veintiséis', '1 · el 25-dic-2026: «viernes veinticinco de diciembre de dos mil veintiséis»');
ok(R('fechaHablada_("2026-12-15")') === 'martes quince de diciembre de dos mil veintiséis', '1 · el 15 es martes (no viernes)');
ok(R('fechaHablada_("2027-01-01")') === 'viernes primero de enero de dos mil veintisiete', '1 · el día 1 es «primero»');
ok(R('fechaHablada_("2026-03-31", { sinAnio: true })') === 'martes treinta y uno de marzo', '1 · treinta y uno, sin año');
ok(R('fechaHablada_("2000-02-29")') === 'martes veintinueve de febrero de dos mil', '1 · el año 2000: «dos mil» solo');
ok(R('fechaHablada_("25/12/2026")') === '' && R('fechaHablada_("")') === '', '1 · una fecha mal escrita no da nada');
let todas = true;
for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2028, 0, 1); t += 86400000) {
  const f = new Date(t).toISOString().slice(0, 10), h = R('fechaHablada_(' + JSON.stringify(f) + ')');
  if (!h || /\d/.test(h) || h.split(' ')[0] !== ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][new Date(t).getUTCDay()]) { todas = false; console.log('  falla ' + f + ': ' + h); }
}
ok(todas, '1 · cada día de 2026 y 2027 sale en letras, sin una cifra, y con su día de la semana');

// 2
const l = R('fechaHoyLinea_()');
ok(/^HOY ES viernes veinticinco de diciembre de dos mil veintiséis \(hora de Guatemala\); mañana es sábado veintiséis de diciembre\. Dila tal cual\.$/.test(l) && !/\d/.test(l), '2 · la línea HOY: hoy con año y mañana, en letras, sin cifras');
ahora = Date.UTC(2026, 11, 26, 3, 30);   // 21:30 del 25 en Guatemala, ya 26 en UTC
ok(/^HOY ES viernes veinticinco/.test(R('fechaHoyLinea_()')), '2 · en la noche de Guatemala sigue siendo el 25 (la zona manda, no UTC)');
ahora = Date.UTC(2026, 11, 31, 18, 0);
ok(/mañana es viernes primero de enero\./.test(R('fechaHoyLinea_()')), '2 · el 31-dic, mañana es «primero de enero»');

// 3
const d = R('fluidaDias_("2026-12-25")');
ok(/^LOS PRÓXIMOS DÍAS: hoy viernes veinticinco de diciembre de dos mil veintiséis, mañana sábado veintiséis de diciembre, domingo 27 de diciembre,/.test(d) && /jueves 14 de enero\.$/.test(d),
  '3 · los próximos días: hoy y mañana en letras, los demás como siempre (21 días)');
ok(/^LOS PRÓXIMOS DÍAS: hoy jueves treinta y uno de diciembre de dos mil veintiséis, mañana viernes primero de enero, sábado 2 de enero,/.test(R('fluidaDias_("2026-12-31")')),
  '3 · el 31-dic: mañana es «viernes primero de enero» y sigue el año nuevo');

// 4
const voz = leer('voz.js'), ini = (voz.match(/function vozInicio_\([\s\S]*?\n\}/) || [''])[0];
ok(/fechaHoyLinea_\(\)[\s\S]*?ficha \+= '\\n\\n' \+ hoyF/.test(ini) && ini.indexOf('fechaHoyLinea_') < ini.indexOf("var out = { type: 'conversation_initiation_client_data'"), '4 · la ficha de toda llamada (vozInicio_) lleva la fecha en letras');
const fm = (leer('vozfluida.js').match(/function fluidaModelo_[\s\S]*?\n\}/) || [''])[0];
ok(/fechaHoyLinea_\(\)/.test(fm) && /hoyL \? hoyL \+ ' HORA: ' \+ hoy\.slice\(-5\)/.test(fm), '4 · la voz rápida usa la misma línea HOY en letras');
process.exit(fallo);
