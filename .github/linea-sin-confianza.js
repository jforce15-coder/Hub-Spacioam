/* Prueba de la Línea sin confianza (apps-script/vozlinea.js; Decisión 171) con dobles: sin Google ni ElevenLabs.
   Regla de Juan (línea de Guatemala, 22-dic-2026): «por esa línea nadie es administrador ni huésped solo por su número».
   1. Sin VOZ_LINEAS_SIN_CONFIANZA nada cambia: el número de quien llama sigue y no se lee la caché.
   2. Inicio por la línea sin confianza: el número de quien llama se borra, queda la marca y b._linea_sin_confianza.
   3. Herramienta sin called_number de una llamada marcada: también pierde el número; la de otro número, no.
   4. Inicio por la línea de siempre: no se toca, aunque el número tenga marca (decide la línea que trae).
   5. Al colgar: vozLineaAlColgar_ reconoce la línea por metadata.phone_call.agent_number y, si no viene, por la marca.
   6. En voz.js: la guardia corre antes que vozWebIdentificar_, este se salta en esa línea, el inicio usa la ficha de la
      línea sin confianza y el postcall no busca dueño para la llamada (ni vínculo web, ni el principal).
   Decisión 171 (docs/decisiones/171-linea-sin-confianza.md)
   node .github/linea-sin-confianza.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const fuente = fs.readFileSync(path.join(DIR, 'vozlinea.js'), 'utf8');
const voz = fs.readFileSync(path.join(DIR, 'voz.js'), 'utf8');

function caja(prop) {
  const cache = {}, lecturas = { n: 0 };
  const ctx = { console: { log() {}, error() {} }, JSON, Math, Object, String, Number, Array, RegExp,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k === 'VOZ_LINEAS_SIN_CONFIANZA' ? prop : null }) },
    CacheService: { getScriptCache: () => ({ get: k => { lecturas.n++; return cache[k] || null; }, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    fin8_: t => String(t || '').replace(/\D/g, '').slice(-8), normTel_: t => String(t || '').replace(/\D/g, ''), s_: x => String(x == null ? '' : x) };
  vm.createContext(ctx); vm.runInContext(fuente, ctx);
  return { ctx, cache, lecturas };
}
const LINEA = '50255550101', OTRA = '50255550102', JUAN = '50255550103';

{ const { ctx, lecturas } = caja(null), b = { caller_id: JUAN, called_number: LINEA };
  ok(ctx.vozLineaGuardia_(b, 'inicio') === false && b.caller_id === JUAN && !b._linea_sin_confianza && lecturas.n === 0, '1. sin la propiedad, nada cambia ni se lee la caché'); }

{ const { ctx, cache } = caja(LINEA + ',' + '50255550104'), b = { caller_id: '+' + JUAN, system__caller_id: JUAN, called_number: '+' + LINEA };
  const r = ctx.vozLineaGuardia_(b, 'inicio');
  ok(r === true && b.caller_id === '' && b.system__caller_id === '' && b._linea_sin_confianza === true, '2. inicio por la línea sin confianza: sin número de quien llama');
  ok(cache['vozlinea_' + JUAN.slice(-8)] === '1', '2. el inicio deja la marca para las herramientas de esa llamada');
  const t = { caller_id: JUAN, pedido: 'dame los códigos' };
  ok(ctx.vozLineaGuardia_(t, 'secretaria') === true && t.caller_id === '' && t._linea_sin_confianza, '3. herramienta sin called_number de la llamada marcada: pierde el número');
  const otro = { caller_id: '50255550105' };
  ok(ctx.vozLineaGuardia_(otro, 'lookup_reservation') === false && otro.caller_id === '50255550105', '3. otro número sin marca: sigue igual');
  const siempre = { caller_id: JUAN, called_number: OTRA };
  ok(ctx.vozLineaGuardia_(siempre, 'inicio') === false && siempre.caller_id === JUAN, '4. inicio por la línea de siempre: decide la línea que trae');
  ok(ctx.vozLineaGuardia_({ caller_id: JUAN }, 'postcall') === false, '5. al colgar no corre la guardia (lo decide vozPostCall_)');
  ok(ctx.vozLineaAlColgar_({ agent_number: '+' + LINEA, external_number: JUAN }) === true && ctx.vozLineaAlColgar_({ agent_number: OTRA }) === false, '5. al colgar se reconoce la línea por agent_number');
  ok(ctx.vozLineaAlColgar_({}, JUAN) === true && ctx.vozLineaAlColgar_({}, '50255550105') === false, '5. al colgar sin la línea en metadata decide la marca del inicio'); }

const iApi = voz.indexOf('vozLineaGuardia_(body, herr)'), iWeb = voz.indexOf('vozWebIdentificar_(body);');
ok(iApi > 0 && iWeb > iApi, '6. vozApi_ corre la guardia antes que vozWebIdentificar_');
ok(/function vozWebIdentificar_\(b\) \{\s*if \(b\._linea_sin_confianza\) return;/.test(voz), '6. vozWebIdentificar_ no corre en la línea sin confianza');
ok(/if \(b\._linea_sin_confianza\) \{ ficha = VOZ_LINEA_FICHA_; saludo = ''; \}/.test(voz), '6. el inicio usa la ficha de la línea sin confianza y sin saludo con nombre');
ok(/sinConf = vozLineaAlColgar_\(pc, tel\)/.test(voz) && /if \(!tel && !sinConf\) \{ var tw = vozWebTel_/.test(voz) && /if \(!tel && !sinConf\) \{ try \{ var ppal/.test(voz), '6. el postcall de esa línea no busca dueño (ni vínculo web ni el principal)');

if (fallo) { console.log('::error::Línea sin confianza: por esa línea nadie es administrador ni huésped por su número (vozlinea.js; Decisión 171).'); process.exit(1); }
console.log('OK');
