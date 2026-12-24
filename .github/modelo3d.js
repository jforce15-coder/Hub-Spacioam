/* MODELOS 3D DE UN PROYECTO (Juan, 24-dic-2026, «Hub › Proyectos: modelos 3D»; apps-script/modelo3d.js · alma/modelo3d.html).
   Sin red ni navegador:
   1. m3dValidar_ deja pasar un modelo bueno y frena cada malo con un mensaje que dice qué arreglar.
   2. m3dLista_ junta las piezas iguales (nombre, medidas y material), suma «cant» y mide el tamaño de todo el modelo.
   3. La página pide solo «modelo3dVer», no carga librerías 3D (dibuja en un canvas) y nunca dibuja en bucle.
   4. modelo3dVer es solo del principal y modelo3d_guardar va por el robot, en Código.js.
   Uso:  node .github/modelo3d.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
const err = [], ok = (c, m) => { if (!c) err.push(m); };
const ctx = { console, JSON, Math, Number, String, Array, Object, isFinite, Date };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(R, 'apps-script/modelo3d.js'), 'utf8'), ctx);
const V = ctx.m3dValidar_, L = ctx.m3dLista_;
const pata = (x, z) => ({ nombre: 'Pata', medidas: [50, 400, 50], pos: [x, 0, z], material: 'Pino' });
const bueno = { titulo: 'Mesa de ejemplo', piezas: [{ nombre: 'Tablero', medidas: [1000, 30, 600], pos: [0, 400, 0], material: 'Pino', color: '#c9a27a' }, pata(0, 0), pata(950, 0), pata(0, 550), pata(950, 550)] };
const v = V(bueno);
ok(v.ok, '1. un modelo bueno no pasa: ' + v.error);
ok(v.ok && v.modelo.piezas[0].color === '#C9A27A' && v.modelo.unidad === 'mm', '1. el modelo limpio no normaliza color y unidad');
const malos = {
  'sin modelo': null, 'sin piezas': { piezas: [] }, 'pieza sin nombre': { piezas: [{ medidas: [1, 1, 1] }] },
  'medidas de dos': { piezas: [{ nombre: 'a', medidas: [1, 1] }] }, 'medida cero': { piezas: [{ nombre: 'a', medidas: [0, 1, 1] }] },
  'medida gigante': { piezas: [{ nombre: 'a', medidas: [1, 1, 99999] }] }, 'pos de texto': { piezas: [{ nombre: 'a', medidas: [1, 1, 1], pos: ['x', 0, 0] }] },
  'cant decimal': { piezas: [{ nombre: 'a', medidas: [1, 1, 1], cant: 1.5 }] }, 'demasiadas': { piezas: Array.from({ length: 201 }, () => ({ nombre: 'a', medidas: [1, 1, 1] })) }
};
Object.keys(malos).forEach((k) => { const r = V(malos[k]); ok(!r.ok && /\S/.test(r.error || ''), '1. deja pasar un modelo malo: ' + k); });
const l = v.ok ? L(v.modelo) : { filas: [] };
ok(l.filas.length === 2 && l.total === 5, '2. la lista no junta las 4 patas iguales (filas ' + l.filas.length + ', total ' + l.total + ')');
ok(l.filas[1] && l.filas[1].cant === 4, '2. las patas no suman 4');
ok(JSON.stringify(l.tamano) === '[1000,430,600]', '2. el tamaño del modelo no es 1000 × 430 × 600: ' + JSON.stringify(l.tamano));
const h = fs.readFileSync(path.join(R, 'alma/modelo3d.html'), 'utf8'), js = h.replace(/<!--[\s\S]*?-->/g, '');
ok(/pedir\("modelo3dVer"/.test(js), '3. la página no pide modelo3dVer');
ok(!/three(\.module)?(\.min)?\.js|model-viewer|babylon/i.test(js), '3. la página carga una librería 3D: dibuja en el canvas, que abra al instante');
ok(!/setInterval\(/.test(js) && (js.match(/requestAnimationFrame\(/g) || []).length === 1 && /if \(!pedido\) pedido = requestAnimationFrame/.test(js), '3. la vista dibuja en bucle: solo un requestAnimationFrame, al pedirlo (pide())');
const c = fs.readFileSync(path.join(R, 'apps-script/Código.js'), 'utf8'), m = fs.readFileSync(path.join(R, 'apps-script/modelo3d.js'), 'utf8');
ok(/case 'modelo3dVer': return json_\(m3dVerApi_\(ses, body\)\)/.test(c), '4. falta modelo3dVer con la sesión en Código.js');
ok(/case 'modelo3d_guardar': return json_\(m3dGuardarRobot_\(body\)\)/.test(c), '4. falta modelo3d_guardar en el robot de Código.js');
ok(/function m3dVerApi_[\s\S]{0,200}esAdminPrincipal_/.test(m), '4. m3dVerApi_ no revisa que sea el principal');
err.forEach((e) => console.log('::error::' + e));
if (!err.length) console.log('✓ modelos 3D: el formato se valida, la lista de piezas se junta y la vista no carga librerías ni dibuja en bucle');
process.exit(err.length ? 1 : 0);
