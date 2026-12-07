/* Prueba con dobles del recorrido a la hoja (apps-script/recorridohoja.js; Juan, 7-dic-2026).
   1. Solo el administrador principal, con sesión.
   2. A Mi va la acción recorridoAlma con la llave del robot y solo los campos que la hoja necesita, recortados.
   3. De vuelta solo salen las cuentas y una frase; nada de direcciones, montos ni enlaces.
   4. Si Mi no contesta, está ocupada o aún no tiene la función, lo dice claro.
   Datos inventados. node .github/recorrido-hoja.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
let enviado = null, responde = () => ({ ok: true, nuevos: 2, yaEstaban: 1, sinPropiedad: 1, incompletos: 0 }), llave = 'llave';
const ctx = { console,
  chatSesAdm_: s => s && s.adm || null, esAdminPrincipal_: a => !!a && a.principal, llaveRobot_: () => llave, ACCESOS_APPS_: { mi: () => 'https://mi.example/exec' },
  uf_: (url, o) => { enviado = { url, cuerpo: JSON.parse(o.payload) }; const r = responde(); if (r === 'cae') throw new Error('red'); return { getContentText: () => JSON.stringify(r), getResponseCode: () => 200 }; } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'recorridohoja.js'), 'utf8'), ctx);
const j = x => JSON.parse(JSON.stringify(x));
const PED = [{ orderId: '1000000001', orderUrl: 'https://www.pedidosya.com.gt/order-details?orderId=1000000001&origin=myOrders', fecha: '2026-11-03', monto: '99.50',
  direccion: 'Calle 1 2-03 Depto. 12', texto: 'TODO EL TEXTO DE LA PÁGINA', nota: 'x' }, null, 'basura'];
const P = { adm: { principal: true } }, OTRO = { adm: { principal: false } };

ok(j(ctx.recorridoHoja_(null, { pedidos: PED })).error === 'session' && /principal/.test(j(ctx.recorridoHoja_(OTRO, { pedidos: PED })).error) && enviado === null, 'sin sesión o sin ser el principal: nada sale a Mi');
ok(j(ctx.recorridoHoja_(P, { pedidos: [] })).ok === false && enviado === null, 'sin pedidos, error y nada sale');
const r = j(ctx.recorridoHoja_(P, { pedidos: PED }));
ok(enviado && enviado.url === 'https://mi.example/exec' && enviado.cuerpo.action === 'recorridoAlma' && enviado.cuerpo.robot === 'llave', 'a Mi va recorridoAlma con la llave del robot');
ok(enviado.cuerpo.pedidos.length === 1 && Object.keys(enviado.cuerpo.pedidos[0]).sort().join() === 'direccion,fecha,monto,orderId,orderUrl', 'solo los campos de la hoja: el texto de la página no viaja');
ok(r.ok && r.nuevos === 2 && r.yaEstaban === 1 && r.sinPropiedad === 1 && /2 pedidos nuevos, 1 ya estaban\. 1 sin propiedad/.test(r.frase), 'devuelve las cuentas y la frase');
ok(!/Calle|99\.50|orderId=/.test(JSON.stringify(r)), 'la respuesta no trae direcciones, montos ni enlaces');
ok(/ya estaban en la hoja/.test(ctx.rhojaFrase_({ nuevos: 0, yaEstaban: 6 })) && /1 pedido nuevo\./.test(ctx.rhojaFrase_({ nuevos: 1 })) && /sin fecha o monto/.test(ctx.rhojaFrase_({ nuevos: 1, incompletos: 2 })), 'la frase dice si ya estaban y cuántos no se escribieron');
responde = () => ({ ok: false, busy: true }); ok(j(ctx.recorridoHoja_(P, { pedidos: PED })).ocupada === true, 'hoja ocupada: lo dice para reintentar');
responde = () => ({ ok: false, error: 'unknown action: recorridoAlma' }); ok(/todavía no tiene/.test(j(ctx.recorridoHoja_(P, { pedidos: PED })).error), 'Mi sin publicar: lo dice');
responde = () => 'cae'; ok(/siguen guardados/.test(j(ctx.recorridoHoja_(P, { pedidos: PED })).error), 'Mi no contesta: los pedidos siguen en la app');
llave = ''; ok(/ROBOT_TOKEN/.test(j(ctx.recorridoHoja_(P, { pedidos: PED })).error), 'sin llave del robot: lo dice');
const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
ok(/case 'recorridoHoja': return json_\(recorridoHoja_\(ses, body\)\)/.test(cod), 'la acción está conectada en Código.js');
process.exit(fallo);
