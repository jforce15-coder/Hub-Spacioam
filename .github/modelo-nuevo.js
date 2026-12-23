/* El cambio a los modelos actuales, apagado de fábrica (apps-script/modelonuevo.js, 23-dic-2026), con dobles y sin red:
   1. sin IA_MODELO_NUEVO, el modelo y el cuerpo son los mismos objetos de hoy;
   2. cada función se enciende sola; un nombre que no existe no enciende nada;
   3. encendida, el cuerpo no lleva nada que el modelo nuevo rechace (temperature, thinking apagado donde no se puede,
      obligar una herramienta) y lleva esfuerzo y margen de tokens;
   4. un cuerpo ya preparado (el camino rápido) no se toca;
   5. en la llamada y el Modo calle, «chat» no cambia el modelo;
   6. si el razonamiento guardado ya no vale (400), repite una sola vez sin él.
   node .github/modelo-nuevo.js [carpeta apps-script] */
const path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const ctx = require('./prompts-armados.js').armar(DIR)._ctx, R = c => vm.runInContext(c, ctx), props = {}, cuerpos = [];
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty() {}, deleteProperty() {}, getKeys: () => [] }) };
ctx.registrarUso_ = () => {};
let responde = () => [200, { content: [{ type: 'text', text: 'ok' }], usage: {} }];
ctx.iaMensajes_ = c => { cuerpos.push(JSON.parse(JSON.stringify(c))); const [k, j] = responde(c); return { getResponseCode: () => k, getContentText: () => JSON.stringify(j) }; };
const SON = R('CFG.MODELO_REDACTOR'), HAI = R('CFG.MODELO_CLASIFICADOR');
const adaptar = c => { ctx.K_ = c; return R('cuerpoNuevo_(K_)'); }, modelo = (f, m) => { ctx.M_ = m; return R('modeloDe_("' + f + '", M_)'); };
const FN = ['redactar', 'verificar', 'clasificar', 'chat'];

ok(FN.every(f => modelo(f, SON) === SON && modelo(f, HAI) === HAI), '1 · de fábrica, cada función sigue con su modelo');
const hoy = { model: SON, max_tokens: 700, temperature: 0.6, messages: [] };
ok(adaptar(hoy) === hoy && adaptar({ model: 'claude-sonnet-5-6', temperature: 0.2, max_tokens: 9 }).temperature === 0.2, '1 · de fábrica, ningún cuerpo cambia');
R('claude_("' + SON + '", 700, "s", "u", 0.6)');
ok(JSON.stringify(cuerpos[0]) === JSON.stringify({ temperature: 0.6, model: SON, max_tokens: 700, system: 's', messages: [{ role: 'user', content: [{ type: 'text', text: 'u' }] }] }), '1 · de fábrica, claude_ manda lo mismo que siempre');

props.IA_MODELO_NUEVO = 'clasificar, inventada';
ok(modelo('clasificar', HAI) === 'claude-haiku-5-5' && modelo('verificar', HAI) === HAI && modelo('inventada', HAI) === HAI, '2 · se enciende una sola función; un nombre que no existe no hace nada');
ok(adaptar(hoy) === hoy, '2 · los pedidos con el modelo de hoy siguen iguales aunque otra función esté encendida');

props.IA_MODELO_NUEVO = FN.join(',');
const h = adaptar({ model: modelo('clasificar', HAI), max_tokens: 300, temperature: 0, messages: [] });
ok(!('temperature' in h) && h.output_config.effort === 'low' && h.thinking.type === 'disabled' && h.max_tokens === 405, '3 · el chico: sin temperature, esfuerzo bajo, sin pensar antes y 35 % más de tokens');
['any', 'tool', 'auto', 'none'].forEach(t => {
  const s = adaptar({ model: modelo('chat', SON), max_tokens: 1600, temperature: 0.2, thinking: { type: 'disabled' }, tool_choice: { type: t, name: 'x' }, messages: [] });
  ok(!('temperature' in s) && !('thinking' in s) && s.output_config.effort === 'low' && s.max_tokens === 4160 && s.tool_choice.type === (/any|tool/.test(t) ? 'auto' : t), '3 · el grande con tool_choice ' + t + ': sin temperature ni thinking apagado, esfuerzo bajo, margen para pensar y tool_choice ' + s.tool_choice.type);
});
const listo = { model: 'claude-haiku-5-5', max_tokens: 2000, output_config: { effort: 'low' }, messages: [] };
ok(adaptar(listo) === listo, '4 · un cuerpo ya preparado (sin temperature) no se toca');

ok(R('agModelo_()') === 'claude-sonnet-5-6', '5 · con «chat» encendida, el chat escrito usa el nuevo');
R('AGENTE_PLAZO_ = 1'); ok(R('agModelo_()') === SON, '5 · en la llamada y el Modo calle sigue el de siempre'); R('AGENTE_PLAZO_ = 0');

const hist = [{ role: 'user', content: 'hola' }, { role: 'assistant', content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'tool_use', id: 't', name: 'x', input: {} }] }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't', content: 'r' }] }];
ctx.H_ = hist; cuerpos.length = 0;
responde = c => JSON.stringify(c.messages).indexOf('"thinking"') >= 0 ? [400, { error: { message: 'Invalid `signature` in `thinking` block' } }] : [200, { content: [{ type: 'text', text: 'ok' }], usage: {} }];
let j = R('claudeTools_("claude-sonnet-5-6", "s", H_, [], 100)');
ok(j && cuerpos.length === 2 && /tool_use/.test(JSON.stringify(cuerpos[1])) && hist[1].content.length === 2, '6 · repite sin el razonamiento, conserva las herramientas y no cambia la conversación guardada');
cuerpos.length = 0; responde = () => [400, { error: { message: 'thinking' } }];
j = R('claudeTools_("claude-sonnet-5-6", "s", H_, [], 100)');
ok(j === null && cuerpos.length === 2, '6 · si vuelve a fallar, no insiste');

if (fallo) process.exit(1);
console.log('Modelos nuevos, apagados y listos: OK.');
