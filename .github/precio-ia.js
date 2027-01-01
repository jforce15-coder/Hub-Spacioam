/* Lo que el Hub anota de cada uso de Claude es lo que Claude cobra (1-ene-2027): contaba Opus 5.5 y 5.6 un 25 % de más y Fable casi al
   doble, y a Haiku 5.5 le faltaba su precio de más de 100 mil tokens. Corre precioIA_ y costoIA_ de verdad, sin red, contra la tabla de
   https://platform.claude.com/docs/en/about-claude/pricing (leída el 1-ene-2027). Si Claude cambia un precio, cambia aquí y allá.
   node .github/precio-ia.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const JS = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Código.js'), 'utf8');
const saca = n => { const i = JS.indexOf('function ' + n + '('), f = JS.indexOf('\n}\n', i); if (i < 0 || f < 0) { console.log('::error::no encuentro ' + n + ' en apps-script/Código.js'); process.exit(1); } return JS.slice(i, f + 3); };
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const caja = prop => { const x = { PropertiesService: { getScriptProperties: () => ({ getProperty: () => prop || null }) } }; vm.createContext(x); vm.runInContext(saca('precioIA_') + saca('costoIA_'), x); return x; };
const C = caja(), M = 1e6, cerca = (a, b) => Math.abs(a - b) < 1e-9;
/* modelo: [entrada, escribir caché 5 min, escribir caché 1 h, leer caché, salida], US$ por millón */
const TABLA = {
  'claude-fable-5-2': [8, 10, 16, .2, 40], 'claude-fable-5-1': [10, 12.5, 20, .25, 50], 'claude-fable-5': [10, 12.5, 20, 1, 50],
  'claude-opus-5-6': [4, 5, 8, .2, 20], 'claude-opus-5-5': [4, 5, 8, .2, 20], 'claude-opus-5': [5, 6.25, 10, .5, 25], 'claude-opus-4-8': [5, 6.25, 10, .5, 25],
  'claude-sonnet-5-6': [2, 2.5, 4, .1, 10], 'claude-sonnet-5-5': [2, 2.5, 4, .1, 10], 'claude-sonnet-5': [2, 2.5, 4, .2, 10], 'claude-sonnet-4-6': [3, 3.75, 6, .3, 15],
  'claude-haiku-4-5-20251001': [1, 1.25, 2, .1, 5]
};
Object.keys(TABLA).forEach(m => {
  const t = TABLA[m], da = [{ input_tokens: M }, { cache_creation_input_tokens: M }, { cache_creation_input_tokens: M, cache_creation: { ephemeral_1h_input_tokens: M } }, { cache_read_input_tokens: M }, { output_tokens: M }].map(u => C.costoIA_(m, u));
  ok(da.every((x, i) => cerca(x, t[i])), m + ': ' + t.join(' · ') + (da.every((x, i) => cerca(x, t[i])) ? '' : ' (el Hub anota ' + da.join(' · ') + ')'));
});
const h = 'claude-haiku-5-5';
ok(cerca(C.costoIA_(h, { input_tokens: 1e5, output_tokens: 1000 }), .01 + .0005), h + ': hasta 100 mil tokens, 0.1 y 0.5');
ok(cerca(C.costoIA_(h, { input_tokens: 1e5, cache_read_input_tokens: 1e5, output_tokens: 1000 }), .05 + .005 + .0025), h + ': con más de 100 mil (lo leído de la caché cuenta), 0.5 y 2.5');
ok(cerca(C.costoIA_(h, { input_tokens: 3e5 }, { suma: 1 }), .03) && /costoIA_\(x\.model, usage, \{ suma: 1 \}\)/.test(JS) && /cache_creation: cc \}/.test(JS), 'el reporte del día suma muchas llamadas: sin el recargo, y con la caché de una hora a su precio');
ok(caja('{"opus":[1,2]}').precioIA_('claude-opus-5-6').join() === '1,2', 'IA_PRECIOS sigue mandando sobre la tabla');
if (fallo) process.exit(1);
console.log('Precio de la IA OK');
