/* Herramientas a demanda (Juan, 3-dic-2026, #1222; apps-script/agente.js agHerrDemanda_). Revisa:
   1. en el chat por escrito van fijas solo las de AG_NUCLEO_ (y la búsqueda web) y las demás con defer_loading, más el
      buscador de herramientas; lo cargado pesa mucho menos que antes;
   2. el system lista todas por nombre y le dice que busque antes de decir que no puede;
   3. la llamada y el Modo calle siguen con la lista completa;
   4. IA_HERR_DEMANDA=0 lo apaga;
   5. en Vertex (ia.js) va la lista completa, sin el buscador ni sus bloques;
   6. si la API lo rechaza, claudeTools_ sigue con la lista completa y no lo intenta en una hora;
   7. al retomar sin el buscador, sus bloques salen de la conversación.
   node .github/herramientas-demanda.js [carpeta apps-script] */
const path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const { armar } = require('./prompts-armados.js');
const a = armar(DIR), ctx = a._ctx, R = c => vm.runInContext(c, ctx);
const tools = JSON.parse(a.chat_herramientas[0]);
const nucleo = R('AG_NUCLEO_'), cargadas = tools.filter(t => !t.defer_loading), diferidas = tools.filter(t => t.defer_loading);
ok(tools.some(t => t.type === 'tool_search_tool_bm25_20251119' && !t.defer_loading), '1 · va el buscador de herramientas (BM25), sin diferir');
ok(cargadas.filter(t => t.name && !t.type).every(t => nucleo.includes(t.name)) && diferidas.length >= 40, '1 · fijas solo las del núcleo (' + cargadas.length + ' cargadas, ' + diferidas.length + ' a demanda)');
const peso = x => JSON.stringify(x).length, antes = peso(R('agHerrCompletas_')(tools)), ahora = peso(cargadas);
ok(ahora < antes * 0.35, '1 · lo cargado pesa ' + ahora + ' caracteres (antes ' + antes + ')');
const sys = a.chat_texto.join('\n');
ok(/a demanda \(búscala con tool_search_tool_bm25 antes de decir que no puedes\): [^"]*grow_proyectos/.test(sys) && !/no puedes\): [^"]*buscar_reservas/.test(sys), '2 · el system nombra las de a demanda y le dice que las busque antes de decir que no puede');
const lista = [{ name: 'buscar_reservas', input_schema: {} }].concat(Array.from({ length: 30 }, (_, i) => ({ name: 'h' + i, input_schema: {} })));
ctx.L_ = lista;
ok(R('agHerrDemanda_(L_, "llamada")') === lista && R('agHerrDemanda_(L_, "calle")') === lista, '3 · la llamada y el Modo calle siguen con la lista completa');
const props = { IA_HERR_DEMANDA: '0' }, cache = {};
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => props[k] || null }) };
ctx.CacheService = { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; } }) };
ok(R('agHerrDemanda_(L_, "hub")') === lista, '4 · IA_HERR_DEMANDA=0 lo apaga');
delete props.IA_HERR_DEMANDA;
const dem = R('agHerrDemanda_(L_, "hub")');
ok(dem.length === 32 && dem.filter(t => t.defer_loading).length === 30, '4 · encendido: 30 a demanda, 1 fija y el buscador');
const conBusca = [{ role: 'user', content: 'hola' }, { role: 'assistant', content: [{ type: 'server_tool_use', id: 's1', name: 'tool_search_tool_bm25', input: { query: 'proyectos' } }, { type: 'tool_search_tool_result', tool_use_id: 's1', content: {} }, { type: 'tool_use', id: 't1', name: 'h3', input: {} }] }];
ctx.C_ = { model: 'x', tools: dem, messages: conBusca };
const vx = R('iaCuerpoVertex_(C_)');
ok(!vx.tools.some(t => t.defer_loading || /tool_search/.test(t.type || '')) && vx.messages[1].content.length === 1 && vx.messages[1].content[0].type === 'tool_use', '5 · Vertex: lista completa, sin el buscador ni sus bloques');
let pedidos = [];
ctx.iaMensajes_ = cuerpo => { pedidos.push(cuerpo); const malo = pedidos.length === 1; return { getResponseCode: () => malo ? 400 : 200, getContentText: () => malo ? '{"error":{"message":"tool_search_tool_bm25 is not supported"}}' : '{"content":[{"type":"text","text":"ok"}]}' }; };
ctx.registrarUso_ = () => {}; ctx.M_ = [{ role: 'user', content: 'hola' }];
const j = R('claudeTools_("m", "sys", M_, agHerrDemanda_(L_, "hub"), 100)');
ok(j && pedidos.length === 2 && !pedidos[1].tools.some(t => t.defer_loading || /tool_search/.test(t.type || '')) && cache.ag_demanda_mal, '6 · si la API lo rechaza, sigue con la lista completa y no lo intenta en una hora');
ok(R('agHerrDemanda_(L_, "hub")') === lista, '6 · durante esa hora, la lista completa');
pedidos = []; delete cache.ag_demanda_mal; ctx.iaMensajes_ = cuerpo => { pedidos.push(cuerpo); return { getResponseCode: () => 200, getContentText: () => '{}' }; };
ctx.M_ = conBusca.concat([{ role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: '{}' }] }]);
R('claudeTools_("m", "sys", M_, L_, 100)');
ok(pedidos[0].messages[1].content.every(b => !/tool_search/.test(b.type) && !(b.type === 'server_tool_use')), '7 · al retomar sin el buscador, sus bloques salen');
if (fallo) process.exit(1);
console.log('Herramientas a demanda: OK.');
