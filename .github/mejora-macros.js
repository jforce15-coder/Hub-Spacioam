/* Prueba con dobles de la mejora continua de las Macros (apps-script/mejoramacros.js; specs/2026-12-08-mejora-continua).
   T2 · La Macro guardada llega al Hub, solo su forma:
   1. Solo el administrador principal, con sesión: sin eso no se escribe nada.
   2. De la forma se quitan montos, números largos, correos, el sitio y la consulta de los enlaces; lo que no es forma
      (urls, hallazgos, textos de la página) no se guarda.
   3. La misma Macro dos veces no se duplica ni pierde su estado; si cambió, vuelve a «nueva». El robot macros_mejora lista
      la muestra con sus pasos y su estado.
   T3 · Cada corrida deja su recibo:
   4. El recibo va a ALMA_CORRIDAS con solo conteos, el tiempo y cómo terminó, y la última queda en la fila de la Macro:
      la lista dice «última corrida: 24 de 24, 0 incompletas».
   5. Los recibos de más de 90 días se borran en la limpieza diaria; las acciones están conectadas en Código.js.
   Datos inventados. node .github/mejora-macros.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function hojaFalsa(cab) {
  const rows = [cab.slice()];
  return { rows, getLastRow: () => rows.length, getLastColumn: () => Math.max(...rows.map(r => r.length)),
    getRange: (r, c, nr, nc) => { nr = nr || 1; nc = nc || 1; return {
      getValues: () => { const o = []; for (let i = 0; i < nr; i++) { const row = rows[r - 1 + i] || []; o.push(Array.from({ length: nc }, (_, j) => row[c - 1 + j] === undefined ? '' : row[c - 1 + j])); } return o; },
      setValues: v => v.forEach((vr, i) => { rows[r - 1 + i] = rows[r - 1 + i] || []; vr.forEach((x, j) => { rows[r - 1 + i][c - 1 + j] = x; }); }) }; },
    appendRow: v => rows.push(v.slice()), deleteRows: (a, n) => rows.splice(a - 1, n) };
}
const hojas = {};
const ctx = { console,
  chatSesAdm_: s => s && s.adm || null, esAdminPrincipal_: a => !!a && a.principal,
  hojaCrear_: (n, cab) => hojas[n] || (hojas[n] = hojaFalsa(cab)),
  ssAlma_: () => ({ getSheetByName: n => hojas[n] || null }) };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'mejoramacros.js'), 'utf8'), ctx);
const j = x => JSON.parse(JSON.stringify(x));
const P = { adm: { principal: true } }, OTRO = { adm: { principal: false } };

/* Una Guía de pasos de ejemplo de 9 toques, con cosas que nunca deben llegar. */
const GUIA = { nombre: 'Transferencia de prueba', sitio: 'www.banco.example', tipo: 'guia', lista: 'https://www.banco.example/inicio?sesion=abc123#arriba',
  pasos: ['tocó «Transferir»', 'tocó «Terceros»', 'tocó «Cuenta 1234567890»', 'tocó «Ana Prueba ana@correo.example»', 'tocó «Monto Q 1,250.00»',
    'tocó «Continuar» (abre https://www.banco.example/transferir/paso2?token=zzz&cuenta=9876543210)', 'tocó «Revisar»', 'tocó «Atrás»', 'tocó «Revisar»'],
  urls: ['https://www.banco.example/x?orderId=1000000001'], hallazgos: [{ texto: 'TEXTO DE LA PÁGINA' }], texto: 'LO ESCRITO' };

// 1. Solo el principal
ok(j(ctx.macroGuardada_(null, { forma: GUIA })).error === 'session' && /principal/.test(j(ctx.macroGuardada_(OTRO, { forma: GUIA })).error)
  && !hojas.ALMA_MACROS, '1 · sin sesión o sin ser el principal: no se escribe nada');
ok(j(ctx.macroGuardada_(P, { forma: { nombre: '', sitio: 'x.example' } })).ok === false, '1 · sin nombre no se guarda');

// 2. Solo la forma, limpia
const r1 = j(ctx.macroGuardada_(P, { forma: GUIA }));
const H = hojas.ALMA_MACROS, cab = H.rows[0], fila = H.rows[1], col = k => fila[cab.indexOf(k)];
ok(r1.ok && r1.estado === 'nueva' && H.rows.length === 2 && col('estado') === 'nueva' && col('id') === 'transferencia de prueba·banco.example', '2 · la guía queda en ALMA_MACROS con su id y estado «nueva»');
const todo = JSON.stringify(H.rows);
ok(!/1234567890|9876543210|1000000001|1,250|ana@correo|Ana Prueba|token=|sesion=|abc123|#arriba|TEXTO DE LA PÁGINA|LO ESCRITO|orderId|hallazgos|urls/.test(todo),
  '2 · no llegan números largos, montos, correos, nombres de personas, consultas de enlaces, urls, hallazgos ni lo escrito');
ok(ctx.mcLimpio_('tocó «María José Prueba» y «Ver detalle»', 120, true) === 'tocó «(nombre)» y «Ver detalle»' && ctx.mcLimpio_('Ana Prueba', 60) === 'Ana Prueba', '2 · en lo que Juan tocó, dos palabras con mayúscula seguidas son un nombre y no llegan (el nombre de la Macro sí)');
const leccion = JSON.parse(col('leccion')), forma = JSON.parse(col('forma'));
ok(leccion.length === 9 && col('pasos_antes') === 9 && leccion[5] === 'tocó «Continuar» (abre /transferir/paso2)', '2 · el Hub tiene sus 9 pasos y los enlaces quedan como su ruta');
ok(forma.lista === '/inicio' && forma.sitio === 'banco.example' && forma.tipo === 'guia' && !('pasos' in forma), '2 · la lista va sin sitio, consulta ni fragmento');
ok(ctx.mcLimpio_('Pedido 12 · Q83.80 · GTQ 216,30 · 5555 1234 · x@y.example') === 'Pedido 12 · (monto) · (monto) · # · (correo)', '2 · mcLimpio_ quita montos, teléfonos y correos y deja los números cortos');

// 3. Sin duplicar; si cambia, vuelve a «nueva»
H.rows[1][cab.indexOf('estado')] = 'a prueba';
const r2 = j(ctx.macroGuardada_(P, { forma: GUIA }));
ok(r2.nueva === false && H.rows.length === 2 && H.rows[1][cab.indexOf('estado')] === 'a prueba', '3 · la misma Macro otra vez: ni se duplica ni pierde su estado');
const r3 = j(ctx.macroGuardada_(P, { forma: Object.assign({}, GUIA, { pasos: GUIA.pasos.slice(0, 4) }) }));
ok(r3.nueva === true && H.rows.length === 2 && H.rows[1][cab.indexOf('estado')] === 'nueva' && H.rows[1][cab.indexOf('pasos_antes')] === 4, '3 · si cambió, se actualiza y vuelve a «nueva»');
const REC = { nombre: 'Pedidos de noviembre', sitio: 'www.tienda.example', tipo: 'recorrido', lista: 'https://www.tienda.example/my-orders?page=2', filtro: 'order-details',
  toques: ['Dirección de entrega'], datos: [{ nombre: 'monto', etiqueta: 'Total' }], cuidados: 'No toques Repetir pedido; el total de Q 99.50 es de ejemplo', pasos: ['tocó «Pedido 1» (abre https://www.tienda.example/order-details?orderId=2000000001)'] };
j(ctx.macroGuardada_(P, { forma: REC }));
const l1 = j(ctx.macrosMejoraRobot_({ accion: 'lista' }));
const m1 = l1.macros.find(m => m.nombre === 'Pedidos de noviembre');
ok(l1.ok && l1.macros.length === 2 && m1 && m1.estado === 'nueva' && m1.pasos.length === 1 && m1.forma.filtro === 'order-details' && m1.forma.cuidados.indexOf('(monto)') > 0,
  '3 · macros_mejora lista: cada Macro con sus pasos y su estado «nueva», sin montos');
ok(j(ctx.macrosMejoraRobot_({ accion: 'analizar' })).ok === false, '3 · lo que todavía no existe (analizar) lo dice y no hace nada');

// 4. El recibo de corrida
ok(j(ctx.macroCorrida_(OTRO, { recibo: { nombre: 'Pedidos de noviembre', sitio: 'tienda.example' } })).ok === false && !hojas.ALMA_CORRIDAS, '4 · sin ser el principal no se anota la corrida');
const rc = j(ctx.macroCorrida_(P, { recibo: { nombre: 'Pedidos de noviembre', sitio: 'tienda.example', version: 'original', modo: 'enlaces', pasos: 1, paginas: 24, total: 24,
  completas: 24, incompletas: 0, noAbrio: 0, esperoJuan: 0, ms: 600000, fin: 'terminó', url: 'https://www.tienda.example/order-details?orderId=2000000001', monto: '99.50', texto: 'Calle 1 2-03' } }));
const C = hojas.ALMA_CORRIDAS;
ok(rc.ok && rc.linea === 'última corrida: 24 de 24, 0 incompletas' && C && C.rows.length === 2 && C.rows[1][1] === 'macro' && C.rows[1][2] === 'pedidos de noviembre·tienda.example',
  '4 · el recibo queda en ALMA_CORRIDAS y dice «última corrida: 24 de 24, 0 incompletas»');
ok(!/orderId|99\.50|Calle|https?:/.test(JSON.stringify(C.rows)), '4 · el recibo no lleva enlaces, montos ni textos');
ok(j(ctx.macrosMejoraRobot_({ accion: 'lista' })).macros.find(m => m.nombre === 'Pedidos de noviembre').ultima_corrida === 'última corrida: 24 de 24, 0 incompletas', '4 · la lista muestra la última corrida de la Macro');
const rp = j(ctx.macroCorrida_(P, { recibo: { nombre: 'Pedidos de noviembre', sitio: 'tienda.example', paginas: 10, total: 30, completas: 7, incompletas: 2, noAbrio: 1, esperoJuan: 1, fin: 'paró' } }));
ok(rp.linea === 'última corrida: 10 de 30, 2 incompletas, 1 no abrieron, esperó a Juan 1 vez · paró', '4 · una corrida parada dice lo que no abrió, las esperas y que paró');
ok(ctx.mcRecibo_({ fin: 'otra cosa', paginas: -3, ms: 'x' }).fin === 'falló' && ctx.mcRecibo_({ paginas: -3 }).paginas === 0, '4 · un recibo raro no rompe nada: fin desconocido = falló, números malos = 0');

// 5. Poda de 90 días y conexiones
C.rows.splice(1, 0, [new Date(Date.now() - 100 * 86400000).toISOString(), 'macro', 'vieja', 'original'], [new Date(Date.now() - 95 * 86400000).toISOString(), 'macro', 'vieja2', 'original']);
ok(ctx.mcCorridasPodar_() === 2 && C.rows.length === 3 && C.rows[1][2] === 'pedidos de noviembre·tienda.example', '5 · los recibos de más de 90 días se borran y los nuevos quedan');
const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
ok(/case 'macroGuardada': return json_\(macroGuardada_\(ses, body\)\)/.test(cod) && /case 'macroCorrida': return json_\(macroCorrida_\(ses, body\)\)/.test(cod), '5 · macroGuardada y macroCorrida están conectadas en Código.js');
ok(/case 'macros_mejora': return json_\(macrosMejoraRobot_\(body\)\)/.test(cod), '5 · el robot macros_mejora está conectado');
ok(/function limpiezaDiaria_\(\) \{[\s\S]{0,400}mcCorridasPodar_\(\)/.test(cod), '5 · la limpieza diaria poda los recibos');
process.exit(fallo);
