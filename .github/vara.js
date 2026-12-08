/* Prueba de la vara (apps-script/vara.js; Juan, 8-dic-2026, Q3 de specs/2026-12-08-mejora-continua). Sin red, datos inventados.
   1. Eficacia primero: la que logra menos el objetivo pierde, aunque sea más barata.
   2. Calidad después: si la nota del juez baja, pierde; nunca puede bajar.
   3. Eficiencia al final: con eficacia y calidad iguales, gana la de menos costo, tiempo o pasos.
   4. Efectividad: mejor calidad que cuesta más no gana sola; sin medir la calidad o el objetivo, no gana.
   5. El stop: dos revisiones seguidas sin ninguna que gane.
   Decisión 016 (docs/decisiones/016-la-vara.md)
   node .github/vara.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'vara.js'), 'utf8'), ctx);
const v = (a, b, t) => JSON.parse(JSON.stringify(ctx.vara_(a, b, t)));
const BASE = { eficacia: true, calidad: 16, costo: 0.02, ms: 9000, pasos: 7 };
const con = x => Object.assign({}, BASE, x);

let r = v(BASE, con({ eficacia: false, costo: 0.001, ms: 1000, pasos: 2 }));
ok(r.veredicto === 'pierde' && /eficacia/.test(r.por), '1 · no logra el objetivo: pierde aunque sea más barata y rápida');
ok(v(con({ eficacia: 0.9 }), con({ eficacia: 0.7, pasos: 3 })).veredicto === 'pierde', '1 · logra una parte menor del objetivo: pierde');
r = v(BASE, con({ calidad: 14, costo: 0.005 }));
ok(r.veredicto === 'pierde' && /calidad/.test(r.por), '2 · la calidad baja: pierde aunque ahorre');
ok(v(BASE, con({ calidad: 15.8, pasos: 3 })).veredicto === 'gana', '2 · una diferencia de calidad dentro de la tolerancia no cuenta como bajar');
r = v(BASE, con({ pasos: 3 }));
ok(r.veredicto === 'gana' && r.efectiva && /menos pasos/.test(r.por), '3 · misma eficacia y calidad con menos pasos: gana y es efectiva');
ok(v(BASE, con({ costo: 0.01, ms: 12000 })).veredicto === 'pierde', '3 · menos costo pero más tiempo: pierde (más tiempo)');
ok(v(BASE, con({ ms: 9500 })).veredicto === 'empata', '3 · diferencias chicas: empata');
r = v(BASE, con({ calidad: 18, costo: 0.05 }));
ok(r.veredicto === 'empata' && !r.efectiva && /no gana sola/.test(r.por), '4 · mejor calidad pero cuesta más: no gana sola');
ok(v(BASE, con({ calidad: 18, ms: 5000 })).veredicto === 'gana', '4 · mejor calidad y más rápida: gana');
ok(v(BASE, con({ calidad: null, pasos: 2 })).veredicto === 'empata' && v(BASE, con({ eficacia: null, pasos: 2 })).veredicto === 'empata', '4 · sin medir la calidad o el objetivo de la nueva, no gana');
ok(v({ pasos: 9 }, { pasos: 3 }).veredicto === 'gana', '4 · sin calidad ni objetivo en ninguna de las dos, decide la eficiencia');
ok(v(BASE, con({ pasos: 6 }), { eficiencia: 0.2 }).veredicto === 'empata', '4 · la tolerancia se puede ajustar');
ok(ctx.varaParar_([{ gano: true }, { gano: false }, { gano: false }]) === true && ctx.varaParar_([{ gano: false }, { gano: true }]) === false && ctx.varaParar_([{ gano: false }]) === false,
  '5 · se para con dos revisiones seguidas sin ganadora, no con una');
/* 6 · Una sola vara: las compuertas la llaman en vez de su regla propia (Decisión 016). */
const fuente = f => fs.readFileSync(path.join(DIR, f), 'utf8');
ok(/function gastoCompuertaPasa_[^\n]*gastoVara_\(v\)\.veredicto === 'gana'/.test(fuente('gasto.js')) && /function gastoVara_[\s\S]{0,400}return vara_\(/.test(fuente('gasto.js')), '6 · la compuerta del equipo de ahorro pasa solo si la vara dice que gana');
ok(/function mcVara_[\s\S]{0,300}vara_\(a, b\)/.test(fuente('mejoramacros.js')), '6 · la versión directa de una Macro se juzga con la vara');
process.exit(fallo);
