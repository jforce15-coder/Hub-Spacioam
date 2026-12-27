/* El equipo de ahorro mide de qué está hecha la ficha de cada llamada (apps-script/ahorromedir.js, ahorroFichaMedida_).
   Pedido pc1797867081614 (#2003): en conferencia cada turno del LLM relee unos 27 mil tokens; para recortar sin bajar la
   calidad hay que saber qué bloque de la ficha pesa.
   1 · cuenta los caracteres de toda la ficha y de cada bloque, por su título en MAYÚSCULAS
   2 · nunca devuelve el texto de la ficha (solo títulos y largos), y de las otras variables solo nombre y largo
   3 · ahorroMedirUna_ la deja en cada llamada y el resumen trae el promedio
   node .github/ahorro-ficha.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const src = fs.readFileSync(path.join(DIR, 'ahorromedir.js'), 'utf8');
const ctx = { JSON, Math, String, Number, Object, Array, Date, isNaN };
vm.createContext(ctx); vm.runInContext(src, ctx);
const q = 'Hola, es Juan.\nLA LISTA (lo más alto):\n· pagar la luz de la casa secreta\n· otra cosa\n\nMODO CONFERENCIA: Juan está en una reunión y escuchas.\nLO ÚLTIMO QUE SE DIJO:\nnombre privado dijo algo\n═══ ARCHIVOS EN ÓRBITA ═══\nfoto de algo';
const r = ctx.ahorroFichaMedida_({ quien_llama: q, sa_web: 'firma-secreta', marca_principal: 'x' });
const t = {}; r.bloques.forEach(b => { t[b.t] = b.chars; });
ok(r.chars === q.length, '1 · cuenta toda la ficha (' + r.chars + ')');
ok(t['LA LISTA'] > 0 && t['MODO CONFERENCIA'] > 0 && t['LO ÚLTIMO QUE SE DIJO'] > 0 && t['ARCHIVOS EN ÓRBITA'] > 0 && t['(inicio)'] > 0, '1 · un bloque por título: ' + Object.keys(t).join(', '));
ok(r.bloques.reduce((s, b) => s + b.chars, 0) >= q.length, '1 · los bloques suman toda la ficha');
const json = JSON.stringify(r);
ok(!/casa secreta|nombre privado|firma-secreta|foto de algo|reunión/.test(json), '2 · no devuelve el texto de la ficha ni el valor de las variables');
ok(r.otras.sa_web === 'firma-secreta'.length && !('quien_llama' in r.otras), '2 · de las otras variables, solo el largo');
ok(/x\.ficha = ahorroFichaMedida_\(dv\)/.test(src) && /ficha_chars_medio/.test(src), '3 · cada llamada la trae y el resumen tiene el promedio');
ok(ctx.ahorroFichaMedida_({}).chars === 0, '3 · sin ficha no falla');
const r2 = ctx.ahorroFichaMedida_({ quien_llama: 'CÓDIGO PUERTA 4821: algo\nWIFI CASA2024\nHMXQ7Z2KPA\nMARÍA LÓPEZ (apto 3)\nLA LISTA: x' });
const j2 = JSON.stringify(r2), t2 = r2.bloques.map(b => b.t);
ok(!/4821|CASA2024|HMXQ7Z2KPA|MARÍA|LÓPEZ|PUERTA|WIFI/.test(j2) && t2.indexOf('(otro)') >= 0 && t2.indexOf('LA LISTA') >= 0, '2 · un código, una reserva o un nombre en mayúsculas no salen como título: ' + t2.join(', '));
process.exit(fallo);
