/* Prueba de la hora que lee Alma (apps-script/horaalma.js) con dobles: sin internet ni Google.
   4-dic-2026: un huésped escribió por Airbnb a las 17:50 UTC (11:50 en Guatemala) y Alma, en Modo calle, le dijo a Juan
   «le escribió a las 5:50 p.m.»: ver_conversacion le pasaba la hora UTC recortada («2026-12-04 17:50»), sin zona.
   Revisa que horaParaAlma_ dé la hora local con su zona escrita y que ver_conversacion y el resto de los textos para el
   modelo ya no recorten la hora ISO.
   node .github/hora-alma.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');

/* Utilities.formatDate de verdad para los patrones que usa horaalma.js (yyyy, M, d, H, mm), con la zona de Intl. */
function formatDate(d, tz, f) {
  const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).forEach((x) => { p[x.type] = x.value; });
  return f.replace(/yyyy|mm|M|d|H/g, (t) => t === 'yyyy' ? p.year : t === 'M' ? p.month : t === 'd' ? p.day : t === 'H' ? String(Number(p.hour)) : p.minute.padStart(2, '0'));
}
const ctx = { console, Date, JSON, Math, String, Number, Array, Object, RegExp, isNaN, CFG: { TZ: 'America/Guatemala' }, Utilities: { formatDate } };
vm.createContext(ctx);
vm.runInContext(leer('calendario.js'), ctx, { filename: 'calendario.js' });
vm.runInContext(leer('horaalma.js'), ctx, { filename: 'horaalma.js' });
const H = ctx.horaParaAlma_;
/* Fuera de 2026 la hora lleva el año. El año se mira en la zona de cada caso: el 31-dic a la tarde, en Madrid ya es otro. */
const anio = (s, zona) => (new Date().toLocaleDateString('en-US', { timeZone: zona || 'America/Guatemala', year: 'numeric' }) === '2026' ? '' : ' 2026') + s;

/* 1 · el caso real: 17:50 UTC es 11:50 a.m. en Guatemala, nunca «5:50 p.m.» */
ok(H('2026-12-04T17:50:00Z') === 'vie 4 dic' + anio(', 11:50 a.m. hora de Guatemala'), '1 · 17:50 UTC → «vie 4 dic, 11:50 a.m. hora de Guatemala» (salió «' + H('2026-12-04T17:50:00Z') + '»)');
ok(!/5:50|17:50/.test(H('2026-12-04T17:50:00.000Z')), '1 · nunca sale la hora UTC');
ok(H(new Date('2026-12-04T17:50:00Z')) === H('2026-12-04T17:50:00Z') && H(Date.parse('2026-12-04T17:50:00Z')) === H('2026-12-04T17:50:00Z'), '1 · una fecha de la hoja (Date) o milisegundos dan lo mismo');
ok(H('2026-12-04T11:50:00-06:00') === H('2026-12-04T17:50:00Z'), '1 · con desfase escrito da lo mismo');

/* 2 · los bordes del día: medianoche, mediodía y el cambio de día por la zona */
ok(H('2026-12-05T06:05:00Z') === 'sáb 5 dic' + anio(', 12:05 a.m. hora de Guatemala'), '2 · 6:05 UTC del 5 es 12:05 a.m. del sábado 5 en Guatemala');
ok(H('2026-12-05T04:00:00Z') === 'vie 4 dic' + anio(', 10:00 p.m. hora de Guatemala'), '2 · 4:00 UTC del 5 todavía es viernes 4 en Guatemala');
ok(H('2026-12-04T18:00:00Z') === 'vie 4 dic' + anio(', 12:00 p.m. hora de Guatemala'), '2 · mediodía es 12:00 p.m.');

/* 3 · otra zona conocida se pasa como segundo argumento y se nombra */
ok(H('2026-12-04T17:50:00Z', 'Europe/Madrid') === 'vie 4 dic' + anio(', 6:50 p.m. hora de España', 'Europe/Madrid'), '3 · en Europe/Madrid → «6:50 p.m. hora de España»');

/* 4 · lo que no es una hora */
ok(H('') === '' && H(null) === '' && H(undefined) === '', '4 · vacío → vacío');
ok(H('mañana') === 'mañana', '4 · un texto que no es hora se deja tal cual');

/* 5 · ver_conversacion (lo que leyó Modo calle) y los demás textos para el modelo usan horaParaAlma_ */
const ag = leer('agente.js'), vc = ag.slice(ag.indexOf("case 'ver_conversacion':"), ag.indexOf("case 'buscar_reuniones':"));
ok(/horaParaAlma_\(m\.created\)/.test(vc) && !/created[^;]{0,40}slice\(0, 16\)/.test(vc), '5 · ver_conversacion manda la hora con su zona');
const crudas = fs.readdirSync(DIR).filter((f) => f.endsWith('.js') && f !== 'horaalma.js')
  .filter((f) => /\.slice\(\s*0\s*,\s*16\s*\)\s*\.replace\(\s*['"]T['"]/.test(leer(f)));
ok(!crudas.length, '5 · ningún archivo recorta la hora ISO a «AAAA-MM-DD HH:MM»' + (crudas.length ? ' (quedan en ' + crudas.join(', ') + ')' : ''));

if (!fallo) console.log('La hora que lee Alma, bien.');
process.exitCode = fallo;
