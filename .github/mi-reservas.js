/* Prueba con dobles de «mi_reservas» (apps-script/mireservas.js; Juan, 9-dic-2026: «¿Puedes poner la hoja al día tú?»).
   1. A Mi va la acción hospitableRobot con la llave del robot y solo la op (sincronizar o estado).
   2. Devuelve el estado y las cuentas con una frase simple.
   3. Si Mi no contesta, no reconoce la llave o aún no tiene la función, lo dice claro.
   node .github/mi-reservas.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
let enviado = null, responde = () => ({ ok: true, state: 'run', t0: 1 }), llave = 'llave';
const ctx = { console, llaveRobot_: () => llave, ACCESOS_APPS_: { mi: () => 'https://mi.example/exec' },
  uf_: (url, o) => { enviado = { url, cuerpo: JSON.parse(o.payload) }; const r = responde(); if (r === 'cae') throw new Error('red'); return { getContentText: () => JSON.stringify(r), getResponseCode: () => 200 }; } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'mireservas.js'), 'utf8'), ctx);
const j = x => JSON.parse(JSON.stringify(x));

let r = j(ctx.miReservasRobot_({}));
ok(enviado.url === 'https://mi.example/exec' && enviado.cuerpo.action === 'hospitableRobot' && enviado.cuerpo.robot === 'llave' && enviado.cuerpo.op === 'sincronizar', 'a Mi va hospitableRobot con la llave del robot (op por defecto: sincronizar)');
ok(Object.keys(enviado.cuerpo).sort().join() === 'action,op,robot', 'solo la acción, la op y la llave');
ok(r.ok && r.estado === 'run' && /3 a 5 minutos/.test(r.frase), 'lanzada: dice que tarda de 3 a 5 minutos');
ctx.miReservasRobot_({ op: 'borrar' }); ok(enviado.cuerpo.op === 'sincronizar', 'una op desconocida se vuelve sincronizar (nunca otra cosa)');
responde = () => ({ ok: true, state: 'done', t0: 1, t1: 2, r: { reservas: 40, nuevas: 5, actualizadas: 35, errores: 0 } });
r = j(ctx.miReservasRobot_({ op: 'estado' }));
ok(enviado.cuerpo.op === 'estado' && r.nuevas === 5 && r.actualizadas === 35 && /5 reservas nuevas/.test(r.frase), 'estado: trae las cuentas y la frase');
responde = () => ({ ok: false, error: 'unauthorized' }); ok(/llave/.test(j(ctx.miReservasRobot_({})).error), 'Mi no reconoce la llave: lo dice');
responde = () => ({ ok: false, error: 'unknown action: hospitableRobot' }); ok(/todavía no tiene/.test(j(ctx.miReservasRobot_({})).error), 'Mi sin publicar: lo dice');
responde = () => 'cae'; ok(/no respondió/.test(j(ctx.miReservasRobot_({})).error), 'Mi no contesta: lo dice');
llave = ''; enviado = null; ok(/ROBOT_TOKEN/.test(j(ctx.miReservasRobot_({})).error) && enviado === null, 'sin llave del robot: lo dice y no sale nada');
const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
ok(/case 'mi_reservas': return json_\(miReservasRobot_\(body\)\)/.test(cod), 'la acción del robot está conectada en Código.js');
process.exit(fallo);
