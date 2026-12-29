/* Los pedidos de factura que Alma anota en la hoja de Hola (registrarFactura_, Código.js). 22-dic-2026: la hoja tiene sus columnas en
   inglés (at, code, apartment) y Alma buscaba «codigo»: 42 filas quedaron sin reserva y repetidas en cada mensaje.
   node .github/facturas-pedidas.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(process.argv[2] || path.join(__dirname, '..', 'apps-script'), 'Código.js'), 'utf8');
const i = src.indexOf('function registrarFactura_('), f = src.slice(i, src.indexOf('\nfunction ', i + 10));
let mal = 0; const ok = (c, m) => { console.log(c ? '✓ ' + m : '::error::' + m); if (!c) mal = 1; };
function hoja(cab) {
  const D = [cab], ctx = { console, Date, String, Math, Array, RegExp, log_() {}, candadoTomar_: () => () => {} };
  const sh = { getName: () => 'Facturas', getLastColumn: () => cab.length, getLastRow: () => D.length, appendRow: r => D.push(r),
    getRange: (r, c, n, m) => ({ getDisplayValues: () => D.slice(r - 1, r - 1 + n).map(x => x.slice(c - 1, c - 1 + m).map(String)), setValue: v => { D[r - 1][c - 1] = v; } }) };
  ctx.ssWebapp_ = () => ({ getSheets: () => [sh] }); ctx.celdaSegura_ = x => x; vm.createContext(ctx); vm.runInContext(f, ctx);
  return { D, pide: (cod, nit, com) => ctx.registrarFactura_({ codigo: cod, propiedad: 'Prueba - 101', checkin: '2026-12-01', factura: { nit, razon_social: 'Empresa Prueba', comentario: com || '' } }) };
}
const h = hoja(['at', 'code', 'apartment', 'checkin_date', 'nit', 'razon_social', 'comentario', 'deadline', 'status', 'factura_url']);
h.pide('HMPRUEBA01', '123456-7', 'Por hospedaje');
ok(h.D.length === 2 && h.D[1][1] === 'HMPRUEBA01' && h.D[1][2] === 'Prueba - 101' && h.D[1][0] && h.D[1][8] === 'pendiente', 'queda con su fecha, su reserva y su apartamento');
h.pide('HMPRUEBA01', '1234567', 'Por hospedaje'); ok(h.D.length === 2 && h.D[1][6] === 'Por hospedaje', 'el mismo pedido no se repite');
h.pide('HMPRUEBA01', '1234567', 'En dos facturas'); ok(h.D.length === 2 && h.D[1][6] === 'Por hospedaje · En dos facturas', 'una indicación nueva se suma a su fila');
h.D[1][8] = 'lista'; h.pide('HMPRUEBA01', '1234567', 'Otra cosa'); ok(h.D.length === 2 && !/Otra cosa/.test(h.D[1][6]), 'una factura ya emitida no se toca');
h.pide('HMPRUEBA01', '7654321'); h.pide('HMPRUEBA02', '1234567'); ok(h.D.length === 4, 'otro NIT u otra reserva sí es otra factura');
const e = hoja(['fecha', 'codigo', 'huesped', 'propiedad', 'checkout', 'nit', 'razon_social', 'correo', 'comentario', 'estado', 'origen']);
e.pide('HMPRUEBA03', '1234567'); e.pide('HMPRUEBA03', '1234567'); ok(e.D.length === 2 && e.D[1][1] === 'HMPRUEBA03' && e.D[1][3] === 'Prueba - 101', 'con columnas en español también');
process.exit(mal);
