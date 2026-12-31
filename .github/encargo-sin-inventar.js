/* Encargo en espera sin inventar (guardia 31-dic-2026, #2452; Decisión 054 (encargo en espera)). Con un encargo por detrás,
   Juan dijo «ya no me dijiste nada» y Alma contestó un resultado que nunca le llegó; el resumen de la llamada lo guardó como hecho.
   1. VOZ_ESPERA_REGLA_ (voz.js) dice qué hacer si Juan reclama el silencio: «todavía no llega», sin adivinar el resultado.
   2. vozResumenConEncargo_ (seccortada.js) agrega la advertencia solo si la llamada colgó esperando el encargo, una sola vez.
   3. vozSigueHubo_: con la marca, o con el resultado llegado al final o ya colgada; no con uno que llegó antes.
   4. El resumen de la llamada pasa por ahí (voz.js) y segundoplano.js deja la marca vozsigue_fin_.
   node .github/encargo-sin-inventar.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const VOZ = leer('voz.js'), SEC = leer('seccortada.js'), SP = leer('segundoplano.js');

const espera = (VOZ.match(/var VOZ_ESPERA_REGLA_ = '[^\n]*/) || [''])[0];
ok(espera.indexOf('ya no me dijiste nada') >= 0 && espera.indexOf('todavía no te llega') >= 0, 'VOZ_ESPERA_REGLA_: si Juan reclama el silencio, «todavía no te llega»');
ok(espera.indexOf('AVISO DE LA APP') >= 0 && /no lo adivines/.test(espera), 'VOZ_ESPERA_REGLA_: el resultado solo con un AVISO DE LA APP, nunca adivinado');

const cache = {};
const ctx = { console, CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) } };
vm.createContext(ctx);
const trozo = (SEC.match(/var VOZ_SIGUE_FIN_MARGEN_MS_[\s\S]*?\nfunction vozResumenConEncargo_\([\s\S]*?\n}\n/) || [''])[0];
ok(!!trozo, 'vozSigueHubo_ y vozResumenConEncargo_ se leen de seccortada.js');
vm.runInContext(trozo, ctx);
const OJO = ctx.VOZ_SIGUE_OJO_ || vm.runInContext('VOZ_SIGUE_OJO_', ctx);
const con = vm.runInContext('vozResumenConEncargo_', ctx), hubo = vm.runInContext('vozSigueHubo_', ctx);
ok(con('El agente confirmó el comprobante.', true).indexOf(OJO) > 0, 'con el encargo por detrás, el resumen lleva la advertencia');
ok(con('El agente confirmó el comprobante.', false) === 'El agente confirmó el comprobante.', 'sin encargo, el resumen queda igual');
ok(con(con('Algo.', true), true).split(OJO).length === 2, 'la advertencia va una sola vez');
ok(con('', true) === '', 'sin resumen no se inventa uno');
const fin = 1798732000000;
ok(!hubo('c1', fin), 'sin marca: no hubo encargo');
cache['vozsigue_c1'] = '{}'; ok(hubo('c1', fin), 'con la marca vozsigue_: colgó esperándolo'); delete cache['vozsigue_c1'];
cache['vozsigue_fin_c2'] = String(fin + 60000); ok(hubo('c2', fin), 'el resultado llegó ya colgada: hubo');
cache['vozsigue_fin_c3'] = String(fin - 120000); ok(!hubo('c3', fin), 'el resultado llegó 2 min antes de colgar: ya se dijo');
ok(!hubo('', fin), 'sin conversación: no');

ok(/resumen = vozResumenConEncargo_\(resumen, vozSigueHubo_\(convEL,/.test(VOZ), 'voz.js: el resumen de la llamada pasa por vozResumenConEncargo_');
ok(/put\('vozsigue_fin_' \+ o\.conv/.test(SP), 'segundoplano.js deja la marca vozsigue_fin_ al llegar el resultado');

if (fallo) process.exit(1);
console.log('OK · encargo en espera sin inventar');
