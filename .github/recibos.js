/* Prueba de los recibos de Alma (apps-script/recibos.js y sus enganches en agente.js y Código.js).
   Juan, 7-dic-2026 («1 y 2 ahora», lo que adaptamos de Chase AI): cada pedido a la secretaria deja un recibo con su nivel
   (1 sin IA · 2 el rápido · 3 el de siempre), sin cambiar a qué cerebro va y sin abrir la hoja en el turno.
   1. Un atajo (instantánea) queda como nivel 1, paso «instantanea»; el recibo va a la caché, no a la hoja.
   2. El rápido: nivel 2; el de siempre: nivel 3 con lo que quedó hecho; un error: resultado «error».
   3. Un pedido dentro de otro no pisa el recibo de afuera.
   4. Sin correos ni teléfonos en el recibo.
   5. recibosVolcar_ pasa los recibos a ALMA_RECIBOS en orden y una sola vez.
   6. Los enganches: opAgente_ empieza y cierra el recibo, anota el nivel antes del bucle; agPrepFin_ marca los atajos;
      procesarCola vuelca; el archivo guarda 60 días.
   node .github/recibos.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const cache = {}, hoja = { filas: [], getLastRow() { return this.filas.length; }, getRange(r, c, n, w) { const h = this; return { setValues(v) { v.forEach(f => h.filas.push(f)); } }; } };
let abrioHoja = 0;
const ctx = { console, JSON, Math, String, Number, Object, Array, RegExp, Date,
  CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, getAll: ks => { const o = {}; ks.forEach(k => { if (cache[k]) o[k] = cache[k]; }); return o; },
    put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; }, removeAll: ks => ks.forEach(k => delete cache[k]) }) },
  hojaCrear_: (n, cab) => { abrioHoja++; if (!hoja.filas.length) hoja.filas.push(cab); hoja.nombre = n; return hoja; } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'recibos.js'), 'utf8'), ctx);
const recibos = () => Object.keys(cache).filter(k => /^recq_\d/.test(k)).map(k => JSON.parse(cache[k]));
const JUAN = { nombre: 'Juan', email: 'juan@x.com' };

// 1 · atajo
let r = ctx.reciboEmpezar_(JUAN, '¿Quién llega hoy?', 'hub');
ctx.reciboAtajo_({ mc: 2, tema: 5, receta: 3, inst: 40 }, { respuesta: 'Hoy llegan 3.', hechas: [] });
ctx.reciboCerrar_(r, false);
let f = recibos()[0];
ok(f && f[3] === 1 && f[4] === 'instantanea' && f[6] === 'contestó', '1 · la instantánea queda como nivel 1 («' + (f && f[4]) + '»)');
ok(abrioHoja === 0, '1 · el turno no abre la hoja (va a la caché)');
ok(ctx.RECIBO_ === null, '1 · al cerrar, no queda recibo abierto');

// 2 · rápido, completo, error
r = ctx.reciboEmpezar_(JUAN, 'Busca la reserva de 1105', 'llamada'); r.nivel = 2; r.salida = { respuesta: 'Es de Ana.', hechas: [] }; ctx.reciboCerrar_(r, false);
r = ctx.reciboEmpezar_(JUAN, 'Mándale a la limpieza que llegue a las 2', 'whatsapp'); r.nivel = 3;
r.salida = { respuesta: 'Listo, le avisé.', hechas: [{ tipo: 'mensaje', resumen: 'x' }, { tipo: 'tarea', error: 'no se guardó' }] }; ctx.reciboCerrar_(r, false);
r = ctx.reciboEmpezar_(JUAN, 'Algo que truena', 'hub'); r.nivel = 3; ctx.reciboCerrar_(r, true);
r = ctx.reciboEmpezar_(JUAN, 'Algo largo', 'llamada'); r.nivel = 3; r.salida = { respuesta: '', seguira: true, hechas: [] }; ctx.reciboCerrar_(r, false);
const todos = recibos(), por = p => todos.find(x => x[5] === p);
ok(por('Busca la reserva de 1105')[3] === 2 && por('Busca la reserva de 1105')[4] === 'rapido', '2 · el rápido: nivel 2');
const c3 = por('Mándale a la limpieza que llegue a las 2');
ok(c3[3] === 3 && c3[7] === 'mensaje, tarea (falló)' && c3[8] === 2, '2 · el de siempre: nivel 3 con lo hecho («' + c3[7] + '»)');
ok(por('Algo que truena')[6] === 'error', '2 · un error queda como «error»');
ok(por('Algo largo')[6] === 'sigue en segundo plano', '2 · lo que sigue en segundo plano lo dice');

// 3 · anidado
const afuera = ctx.reciboEmpezar_(JUAN, 'afuera', 'llamada');
const adentro = ctx.reciboEmpezar_(JUAN, 'adentro', 'segundo_plano'); ctx.reciboAtajo_({ receta: 1 }, { respuesta: 'ok' }); ctx.reciboCerrar_(adentro, false);
ok(ctx.RECIBO_ === afuera && afuera.nivel === 0, '3 · el de adentro no pisa el de afuera');
ctx.reciboCerrar_(afuera, false);

// 4 · limpio
r = ctx.reciboEmpezar_(JUAN, 'Escríbele a ana@correo.com al +502 5555 1234', 'hub'); r.nivel = 3; r.salida = { respuesta: 'ok' }; ctx.reciboCerrar_(r, false);
const limpio = recibos().find(x => /Escríbele/.test(x[5]));
ok(limpio && !/@|5555/.test(limpio[5]) && /\[correo\]/.test(limpio[5]) && /\[número\]/.test(limpio[5]), '4 · sin correos ni teléfonos («' + (limpio && limpio[5]) + '»)');

// 5 · volcado
const n = recibos().length, v = ctx.recibosVolcar_();
ok(v === n && hoja.nombre === 'ALMA_RECIBOS' && hoja.filas.length === n + 1, '5 · ' + v + ' recibos a ALMA_RECIBOS (más el encabezado)');
ok(recibos().length === 0 && ctx.recibosVolcar_() === 0, '5 · una sola vez: la caché queda vacía');
const ts = hoja.filas.slice(1).map(x => x[0]); ok(ts.every((t, i) => !i || ts[i - 1] <= t), '5 · en orden de hora');

// 6 · enganches
const AG = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8'), COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'), AR = fs.readFileSync(path.join(DIR, 'archivo.js'), 'utf8');
const op = AG.slice(AG.indexOf('function opAgente_('), AG.indexOf('function opAgenteBucle_('));
ok(op.indexOf('reciboEmpezar_(adm, texto, canal)') > 0 && op.indexOf('reciboCerrar_(rcb') > 0 && /finally \{ if \(rcb\)/.test(op), '6 · opAgente_ empieza y cierra el recibo (finally)');
ok(op.indexOf('rcb.nivel = res ? 2 : 3') > 0 && op.indexOf('rcb.nivel = res ? 2 : 3') < op.indexOf("tramo('bucle'"), '6 · el nivel se anota antes del bucle, sin cambiar a dónde va');
const fin = AG.slice(AG.indexOf('function agPrepFin_('), AG.indexOf('function agPrepFin_(') + 400);
ok(/reciboAtajo_\(AG_PREP_ && AG_PREP_\.det, x\)/.test(fin) && fin.indexOf('reciboAtajo_') < fin.indexOf('AG_PREP_ = null'), '6 · agPrepFin_ marca el atajo antes de soltar la prep');
ok(/recibosVolcar_\(\)/.test(COD), '6 · procesarCola vuelca los recibos');
ok(/tab: 'ALMA_RECIBOS', dias: 60/.test(AR), '6 · el archivo guarda 60 días de recibos');
process.exit(fallo);
