/* Prueba de las esferas del reporte de consumo de IA (apps-script/usomensual.js; Juan, 1-dic-2026, #1164): «Huéspedes no
   debe de ir en relaciones, va en propósito pues está dentro del proyecto de Spacio AM».
   1. La semilla de IA_CATEGORIAS pone Huéspedes en Propósito.
   2. Una fila vieja de la hoja (Relaciones · Huéspedes) igual cuenta en Propósito: la esfera de una subcategoría la dice el
      mapa del chat (CHAT_SUBCATS_, chat.js), una sola fuente.
   Con dobles, sin Google. node .github/uso-esferas.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const filas = [];
const ctx = { console, String, Object, Array, RegExp, hojaCrear_: () => ({ getLastRow: () => filas.length + 1, appendRow: f => filas.push(f), getRange: (r, c, n) => ({ getValues: () => filas.slice(0, n) }) }) };
vm.createContext(ctx);
vm.runInContext((leer('chat.js').match(/^var CHAT_SUBCATS_ = \{[\s\S]*?\n\};/m) || [''])[0], ctx);
vm.runInContext(leer('usomensual.js'), ctx);
ok(ctx.USOM_SEMILLA_.filter(f => f[2] === 'Huéspedes').every(f => f[1] === 'Propósito'), 'la semilla pone Huéspedes en Propósito');
ok(ctx.usoMesEsfera_('Relaciones', 'Huéspedes') === 'Propósito', 'una fila vieja Relaciones · Huéspedes cuenta en Propósito');
ok(ctx.usoMesEsfera_('Relaciones', 'Familia') === 'Relaciones' && ctx.usoMesEsfera_('Finanzas', 'Algo nuevo') === 'Finanzas', 'lo que el mapa no conoce queda como lo dice la hoja');
filas.push(['Redactar|Clasificar', 'Relaciones', 'Huéspedes']);
const r = ctx.usoMesReglas_();
ok(r.length === 1 && r[0].esfera === 'Propósito' && r[0].sub === 'Huéspedes', 'las reglas leídas de la hoja ya salen con Propósito');
process.exit(fallo);
