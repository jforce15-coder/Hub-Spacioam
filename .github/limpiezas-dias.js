/* Datos para Claudio (apps-script/datosclaudio.js) con dobles: sin Epi, sin hoja, sin Google.
   26-nov-2026 (pedido pc1795721266146, #1086): Juan pidió el reporte de Mónaco «que jamás me entregaste» y las limpiezas
   del 20 de octubre y el 1 de noviembre por técnico con lo pagado. Claudio no tenía cómo leer Epi ni la hoja de Mi.
   1. Solo los formularios de limpieza de esos días (otra fecha u otra categoría no cuentan), agrupados por técnico.
   2. El monto sale del comprobante de Epi donde va el trabajo (sin anulados); si no está en uno, del total del formulario.
   3. Depositado = comprobante con soporte; los totales por técnico y del reporte cuadran.
   4. Fechas inválidas o demasiadas: error claro, sin leer Epi.
   5. Solo con el lector de un pedido del administrador principal (biblioteca.js) y reporte_mes es la misma herramienta.
   node .github/limpiezas-dias.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const reps = [
  { id: 'a', categoria: 'Limpieza', propiedad: 'Z7 - Monaco 501', fecha: '2026-10-20', reportadoPor: 'Hélen Pineda', total: 150, createdAt: Date.parse('2026-10-20T17:05:00Z') },
  { id: 'b', categoria: 'Limpieza profunda', propiedad: 'Rue 301', fecha: '2026-11-01', reportadoPor: 'helen pineda', total: 0, createdAt: Date.parse('2026-11-01T18:00:00Z') },
  { id: 'c', categoria: 'Limpieza', propiedad: 'Rue 1301', fecha: '2026-11-01', reportadoPor: 'Karen', total: 120, paid: 'TRUE', hayDanios: true, qaStatus: 'aprobado' },
  { id: 'd', categoria: 'Mantenimiento', propiedad: 'Rue 301', fecha: '2026-11-01', reportadoPor: 'Karen', total: 300 },
  { id: 'e', categoria: 'Limpieza', propiedad: 'Rue 301', fecha: '2026-10-21', reportadoPor: 'Karen', total: 100 },
  { id: 'f', categoria: 'Limpieza', propiedad: 'Z7 - Monaco 502', fecha: '2026-10-20', reportadoPor: 'Karen', total: 110 }];
const cfg = {
  pagos: JSON.stringify([
    { id: 1, folio: 'CP-2026-0101', fechaPago: '2026-10-25', createdAt: 1, soporte: { url: 'x' }, tecnicos: [{ vendorName: 'Helen Pineda', trabajos: [{ repId: 'a', monto: 160 }] }] },
    { id: 2, folio: 'CP-2026-0102', fechaPago: '2026-11-05', createdAt: 2, soporte: null, tecnicos: [{ vendorName: 'Helen Pineda', trabajos: [{ repId: 'b', monto: 200 }] }] },
    { id: 3, folio: 'CP-2026-0103', fechaPago: '2026-11-05', createdAt: 3, soporte: { url: 'y' }, tecnicos: [{ vendorName: 'Karen López', trabajos: [{ repId: 'f', monto: 999 }] }] }]),
  pagos_anulados: JSON.stringify([{ id: 3 }]) };
const leidos = [];
const ctx = { console, Math, JSON, Date, String, Number, Object, Array, RegExp,
  Utilities: { formatDate: (d, tz, f) => f === 'yyyy-MM-dd' ? '2026-11-26' : new Date(d).toISOString().slice(0, 16).replace('T', ' ') },
  epiPost_: (a, p) => { leidos.push([a, p]); return a === 'getAll' ? { reports: reps } : cfg; },
  adminsOp_: () => [{ nombre: 'Juan', principal: true }, { nombre: 'Equipo' }],
  reporteMes_: (adm, inp) => ({ ok: !!(adm && adm.principal), propiedad: inp.propiedad }) };
vm.createContext(ctx);
const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
const fn = (src, n) => { const i = src.indexOf('function ' + n + '('); return src.slice(i, src.indexOf('\n}', i) + 2); };
vm.runInContext([fn(cod, 's_'), fs.readFileSync(path.join(DIR, 'pagosepi.js'), 'utf8'), fs.readFileSync(path.join(DIR, 'formlimpieza.js'), 'utf8'),
  fs.readFileSync(path.join(DIR, 'datosclaudio.js'), 'utf8')].join('\n'), ctx);

const r = ctx.limpiezasDias_({ fechas: ['2026-11-01', '2026-10-20', '2026-10-20'] });
ok(r.ok && r.fechas.join() === '2026-10-20,2026-11-01' && r.limpiezas === 4, '1 · 4 limpiezas en los dos días (sin repetir fecha, sin el 21 ni mantenimiento): ' + r.limpiezas);
ok(r.por_dia['2026-10-20'] === 2 && r.por_dia['2026-11-01'] === 2, '1 · conteo por día');
const h = r.tecnicos.find(t => /helen/i.test(t.tecnico)), k = r.tecnicos.find(t => /karen/i.test(t.tecnico));
ok(h && h.limpiezas === 2 && h.tecnico === 'Helen Pineda' && h.por_dia['2026-10-20'] === 1 && h.por_dia['2026-11-01'] === 1, '1 · Helen junta sus 2 formularios aunque escriba su nombre distinto');
ok(h.total === 360 && h.en_comprobante === 360 && h.depositado === 160, '2 · Helen: monto del comprobante (160 + 200), depositado solo el que tiene soporte (' + JSON.stringify([h.total, h.depositado]) + ')');
ok(k && k.limpiezas === 2 && k.total === 230 && k.sin_comprobante === 230, '2 · Karen: el comprobante anulado no cuenta; sale el total del formulario (' + (k && k.total) + ')');
ok(/marcado pagado/.test(k.formularios.find(f => f.propiedad === 'Rue 1301').pago) && /comprobante CP-2026-0102.*sin soporte/.test(h.formularios[1].pago), '3 · el estado del pago de cada formulario');
ok(r.total === 590 && r.depositado === 160 && r.sin_comprobante === 230 && r.total_texto === 'Q590.00', '3 · los totales del reporte cuadran (' + r.total_texto + ')');
ok(h.formularios[0].fecha === '2026-10-20' && k.formularios.some(f => f.danios && f.calidad === 'aprobado'), '1 · cada formulario con fecha, daños y calidad');
leidos.length = 0;
ok(!ctx.limpiezasDias_({ fechas: ['20 oct'] }).ok && !ctx.limpiezasDias_({ fechas: Array.from({ length: 11 }, (_, i) => '2026-10-' + String(10 + i)) }).ok && !leidos.length, '4 · fechas inválidas o más de 10: error, sin leer Epi');
const d = ctx.claudioDatos_({ reporte_mes: { propiedad: 'Mónaco' } });
ok(d.ok && d.reporte_mes.ok && d.reporte_mes.propiedad === 'Mónaco' && !ctx.claudioDatos_({}).ok, '5 · reporte_mes con el principal; sin pedir nada, error');
const bib = fs.readFileSync(path.join(DIR, 'biblioteca.js'), 'utf8'), i = bib.indexOf('if (b.datos)');
ok(i > 0 && i < bib.indexOf('var docs = biblioActivos_()') && /ppalD\.indexOf\(String\(fila\[cQd\]\)\) < 0\) return \{ ok: false/.test(bib.slice(i, i + 400)), '5 · biblioteca.js: datos solo con el lector de un pedido del principal');
ok(!/epiPost_\('(save|update|delete|set)/i.test(fs.readFileSync(path.join(DIR, 'datosclaudio.js'), 'utf8')), '5 · solo lee Epi');
process.exit(fallo);
