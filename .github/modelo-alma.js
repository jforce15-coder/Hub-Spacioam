/* Modelo Alma: el puntaje por función y lo que recomienda (apps-script/modeloalma.js), con dobles y sin red.
   Decisión 182 (docs/decisiones/182-modelo-alma.md)
   1. cuentas: distancia real (0 a 100) entre los modelos en común, el peso de la fuente que falta se reparte, menos de 2 fuentes no puntúa;
   2. elige el más barato de los que llegan a la calidad mínima, dentro del tope y nunca peor que el de hoy;
   3. frenos: sin «publico: true» solo Claude, y solo de la lista cerrada aunque otro puntúe más;
   4. una fuente que falla o cambia de formato no pisa el último dato bueno; a los 21 días sale vieja y baja la confianza;
   5. Artificial Analysis: solo con llave, y ni la llave ni su dato salen en el robot, la respuesta al workflow o el registro;
   6. solo recomienda: el archivo no cambia modelos y nadie más lo usa para elegir;
   7. el lector de las fuentes: una caída no tumba a las demás.
   node .github/modelo-alma.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), SRC = fs.readFileSync(path.join(DIR, 'modeloalma.js'), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const props = {}, registro = []; let llaveAA = '', aa = () => [200, {}], pedidosAA = [];
const ctx = vm.createContext({
  console: { log: x => registro.push(String(x)), error: x => registro.push(String(x)) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; } }) },
  CFG: { MODELO_REDACTOR: 'claude-sonnet-4-6', MODELO_CLASIFICADOR: 'claude-haiku-4-5-20251001' }, modeloDe_: (f, m) => m,
  VOZ_RAPIDO_MODELO_: 'claude-haiku-5-5', creatorEscalonModelo_: () => 'claude-sonnet-5-5', llave_: () => llaveAA,
  paraAlmaAvisoLlave_: () => 'buena', paraAlmaLlaveIgual_: (a, b) => a === b,
  uf_: (u, o) => { pedidosAA.push([u, o]); const [c, j] = aa(u); return { getResponseCode: () => c, getContentText: () => JSON.stringify(j) }; }
});
vm.runInContext(SRC, ctx);
const FUN = ctx.MODELO_ALMA_FUNCIONES_, AL = ctx.MODELO_ALMA_ALIAS_, PER = Object.keys(ctx.MODELO_ALMA_PERMITIDOS_), AHORA = Date.parse('2026-12-23T00:00:00Z');
const fuente = (m, leida) => ({ publicada: '2026-12-20', leida: leida || '2026-12-22T00:00:00Z', m });
const con = (k, o) => Object.fromEntries(Object.entries(o).map(([id, v]) => [id, { [k]: v }]));

/* 1 */
const f = { senales: { livebench: { x: 1 }, epoch: { eci: 1 }, arena: { y: 1 } } };
const cinco = { a: 1, b: 2, c: 3, d: 4, e: 5 };
let p = ctx.modeloAlmaPuntajes_(f, { livebench: fuente(con('x', cinco)), epoch: fuente(con('eci', Object.assign({ solo: 99 }, cinco))) });
ok(p.a.puntaje === 0 && p.c.puntaje === 50 && p.e.puntaje === 100, '1 · de 0 a 100 entre los modelos en común');
let q; const once = Object.assign(Object.fromEntries('abcdefghi'.split('').map((id, i) => [id, 150 + i])), { bajo: 1, alto: 9999 });
q = ctx.modeloAlmaPuntajes_(f, { livebench: fuente(con('x', once)), epoch: fuente(con('eci', once)) });
ok(q.b.puntaje === 13 && q.e.puntaje === 50 && q.alto.puntaje === 100 && q.bajo.puntaje === 0, '1 · un valor muy raro no aplasta a los demás');
const casi = { a: 0, b: 50, c: 50.1, d: 50.2, e: 100 };
q = ctx.modeloAlmaPuntajes_(f, { livebench: fuente(con('x', casi)), epoch: fuente(con('eci', casi)) });
ok(q.b.puntaje === q.d.puntaje, '1 · una diferencia mínima no los separa');
ok(p.solo.puntaje === null, '1 · con una sola fuente queda sin puntaje, no en cero');
p = ctx.modeloAlmaPuntajes_(f, { livebench: fuente(con('x', cinco)), epoch: fuente(con('eci', { a: 5, b: 4, c: 3, d: 2, e: 1 })) });
ok(p.e.puntaje === 60 && p.a.puntaje === 40 && p.e.peso === 50, '1 · pesa 30 contra 20 y lo de la fuente que falta se reparte');
p = ctx.modeloAlmaPuntajes_(f, { livebench: fuente(con('x', { a: 1, b: 2, c: 3 })), epoch: fuente(con('eci', { a: 1, b: 2, c: 3 })) });
ok(p.a.puntaje === null, '1 · con menos de 5 modelos en común no hay puntaje');
ok(Object.values(ctx.MODELO_ALMA_FUENTES_).reduce((s, x) => s + x.peso, 0) === 100, '1 · los pesos suman 100');
ok(Object.values(FUN).every(x => Object.keys(x.senales).length >= 2 && Object.keys(x.senales).every(s => ctx.MODELO_ALMA_FUENTES_[s])), '1 · toda función mira al menos 2 fuentes conocidas');

/* 2 y 3 · todos los permitidos, con el puntaje que diga cada caso */
const precios = o => fuente(Object.fromEntries(PER.map(id => [id, { entrada: (o[id] || 1), salida: (o[id] || 1) }])));
const pun = o => Object.fromEntries(Object.entries(o).map(([id, n]) => [id, { puntaje: n, peso: 50, fuentes: ['livebench', 'epoch'] }]));
const elige = (fn, min, o, pr) => ctx.modeloAlmaElegir_(fn, min, pun(o), { precios: precios(pr || {}) });
const pub = { publico: true, tope: 6 }, pri = { tope: 6 };
ok(elige(pri, 50, { 'claude-haiku-5.5': 40, 'claude-sonnet-5.6': 60, 'claude-opus-5.6': 99 }, { 'claude-haiku-5.5': 0.2, 'claude-sonnet-5.6': 4, 'claude-opus-5.6': 5 }) === 'claude-sonnet-5.6', '2 · el más barato de los que llegan, no el de mejor puntaje');
ok(elige(pri, 50, { 'claude-opus-5.6': 99 }, { 'claude-opus-5.6': 8 }) === null, '2 · por encima del tope no se recomienda');
ok(elige(pri, 50, { 'claude-haiku-5.5': null }) === null, '2 · sin datos no se recomienda');
ok(elige(pub, 50, { 'qwen4-max': 90, 'claude-sonnet-5.6': 90 }, { 'claude-sonnet-5.6': 4 }) === 'qwen4-max', '3 · una función pública sí puede recomendar otro modelo');
ok(elige(pri, 50, { 'qwen4-max': 90, 'claude-sonnet-5.6': 90 }, { 'claude-sonnet-5.6': 4 }) === 'claude-sonnet-5.6', '3 · sin «publico: true», solo Claude aunque otro sea más barato');
ok(Object.keys(FUN).filter(k => FUN[k].publico).join() === 'programar', '3 · hoy solo «programar» es pública (abrir otra la decide Juan)');
ok(elige(pub, 50, { 'gpt-6.3-astra': 100, 'nuevo-modelo': 100 }) === null, '3 · fuera de la lista cerrada no se recomienda nada');
ok(PER.every(id => AL[id] && AL[id].o) && new Set(Object.values(AL).map(x => x.e).filter(Boolean)).size === Object.values(AL).filter(x => x.e).length, '3 · todo permitido tiene su fila de nombres y ningún nombre de Epoch se repite');

/* 4 · lo que llega del workflow */
const ids = Object.keys(AL), filas = (nombre, k) => Object.fromEntries(ids.map((id, i) => [nombre(id), Object.fromEntries(k.map(s => [s, i + 1]))]));
const LB = ['reasoning', 'coding', 'browser', 'long_agentic', 'data_analysis', 'research'], AR = ['spanish', 'instruction_following', 'expert', 'coding', 'longer_query', 'agent', 'search'];
const llega = () => ({ livebench: { publicada: '2026-12-16', filas: filas(id => id, LB) }, epoch: { publicada: '2026-12-21', filas: filas(id => AL[id].e || 'nadie', ['eci']) }, arena: { publicada: '2026-12-22', filas: filas(id => AL[id].a[0], AR) }, precios: { publicada: '', filas: filas(id => AL[id].o || 'nadie', ['entrada', 'salida']) } });
ok(!ctx.modeloAlmaRecibir_({ llave: 'mala', fuentes: llega() }).ok && !Object.keys(props).length, '4 · con otra llave no guarda nada');
let r = ctx.modeloAlmaRecibir_({ llave: 'buena', fuentes: llega() });
ok(r.ok && ['livebench', 'epoch', 'arena', 'precios'].every(s => r.fuentes[s] === 'guardada') && Object.values(props).every(v => v.length < 9000), '4 · guarda las 3 abiertas y los precios, y caben en las Propiedades');
const antes = props.MODELO_ALMA_livebench, mala = llega(); delete mala.epoch; mala.livebench.filas = { otro: { reasoning: 'n/a' } };
const antesE = props.MODELO_ALMA_epoch; r = ctx.modeloAlmaRecibir_({ llave: 'buena', fuentes: mala });
ok(props.MODELO_ALMA_livebench === antes && props.MODELO_ALMA_epoch === antesE && /formato/.test(r.fuentes.livebench) && r.fuentes.epoch === 'no llegó', '4 · la que falla o cambia de formato conserva su último dato bueno');
const coja = llega(), antesA = props.MODELO_ALMA_arena, antesP = props.MODELO_ALMA_precios;
Object.values(coja.livebench.filas).forEach(v => { delete v.browser; });
Object.values(coja.arena.filas).slice(4).forEach(v => { delete v.search; });
Object.values(coja.precios.filas).forEach(v => { v.salida = null; });
const rc = ctx.modeloAlmaRecibir_({ llave: 'buena', fuentes: coja });
ok(/falta browser/.test(rc.fuentes.livebench) && /falta search/.test(rc.fuentes.arena) && /falta salida/.test(rc.fuentes.precios) && props.MODELO_ALMA_livebench === antes && props.MODELO_ALMA_arena === antesA && props.MODELO_ALMA_precios === antesP, '4 · si falta una columna que se usa (menos de 5 modelos), no pisa el dato bueno');
const nuevos = llega(); nuevos.livebench.filas['modelo-9\n::error::x'] = {}; nuevos.epoch.recientes = ['Claude Opus 5.6', 'Modelo Nuevo 9'];
const sa = ctx.modeloAlmaRecibir_({ llave: 'buena', fuentes: nuevos }).sin_alias;
ok(sa.epoch.join() === 'Modelo Nuevo 9' && sa.livebench.join() === 'modelo-9errorx', '4 · lista los modelos nuevos sin alias, con el nombre limpio');
const x = { peso: 70, fuentes: ['epoch', 'arena'] }, d21 = l => ({ epoch: fuente({}, l), arena: fuente({}) });
ok(ctx.modeloAlmaConfianza_(x, d21('2026-12-03T00:00:00Z'), AHORA) === 'media' && ctx.modeloAlmaConfianza_(x, d21('2026-12-01T00:00:00Z'), AHORA) === 'baja', '4 · a los 21 días sin leerla, vieja y con menos confianza');

/* 5 */
ok(/falta la llave/.test(r.fuentes.artificialanalysis) && !pedidosAA.length, '5 · sin llave no se llama a Artificial Analysis');
llaveAA = 'aa-secreta-123'; const RARO = 77.123;
aa = u => [200, { data: /page=1$/.test(u) ? ids.map((id, i) => ({ slug: AL[id].s || id.replace(/\./g, '-'), evaluations: { artificial_analysis_intelligence_index: RARO + i } })) : [], pagination: { has_more: /page=1$/.test(u) } }];
r = ctx.modeloAlmaRecibir_({ llave: 'buena', fuentes: {} });
const robot = ctx.modeloAlmaRobot_(), todo = JSON.stringify([r, robot, registro]);
ok(r.fuentes.artificialanalysis === 'guardada' && pedidosAA.length === 2 && pedidosAA[0][1].headers['x-api-key'] === llaveAA, '5 · con llave la lee entera, página por página');
ok(!todo.includes(llaveAA) && !/77\.123|78\.123/.test(todo) && /77\.123/.test(props.MODELO_ALMA_artificialanalysis), '5 · ni la llave ni su dato salen del Hub');
aa = () => [429, {}]; const antesAA = props.MODELO_ALMA_artificialanalysis; r = ctx.modeloAlmaRecibir_({ llave: 'buena', fuentes: {} });
ok(props.MODELO_ALMA_artificialanalysis === antesAA && r.fuentes.artificialanalysis === 'respondió 429', '5 · si responde mal, queda su último dato bueno');

/* El robot entero */
ok(robot.funciones.length === 9 && robot.funciones.every(o => o.hoy && (o.recomendado ? o.recomendado.fuentes.length >= 2 && o.recomendado.puntaje >= o.minimo : o.motivo)), '6 · el robot trae las 9 funciones, con el de hoy y su porqué');
ok(robot.funciones.every(o => typeof o.hoy.puntaje !== 'number' || o.minimo >= o.hoy.puntaje), '2 · nunca se recomienda uno peor que el de hoy');
ok(robot.funciones.every(o => o.comparado_con_hoy === (typeof o.hoy.puntaje === 'number')) && ctx.modeloAlmaTabla_({ epoch: ctx.modeloAlmaDatos_().epoch }, AHORA).every(o => o.comparado_con_hoy === false), '6 · dice si se pudo comparar con el de hoy');
ok(robot.funciones.every(o => !o.recomendado || o.recomendado.fuentes.every(s => s.esfuerzo)) && ctx.modeloAlmaEsfuerzo_('arena', 'claude-opus-5.5', { senales: { arena: { spanish: 1 } } }, { m: { 'claude-opus-5.5': { spanish: 1 } }, de: { 'claude-opus-5.5': { spanish: 1 } } }) === 'high', '6 · muestra el esfuerzo con el que se midió');
ok(/no están validados/.test(robot.nota) && /no por tarea/.test(robot.nota), '6 · avisa que los mínimos no están validados y que el costo es por token');
ok(robot.fuentes.every(s => s.enlace && s.licencia && s.nombre), '6 · cada fuente sale con su crédito y su enlace');

/* 6 */
const otros = fs.readdirSync(DIR).filter(a => a.endsWith('.js') && a !== 'modeloalma.js').filter(a => /modeloAlma\w*_\(/.test(fs.readFileSync(path.join(DIR, a), 'utf8')));
ok(otros.join() === 'Código.js' && (fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8').match(/modeloAlma\w*_\(/g) || []).join() === 'modeloAlmaRecibir_(,modeloAlmaRobot_(', '6 · solo se consulta: nadie lo usa para elegir qué modelo contesta');
ok(!/iaMensajes_|claude_\(|claudeTools_|IA_MODELO_NUEVO/.test(SRC), '6 · no llama a ningún modelo ni toca el interruptor');

/* 7 */
const py = `import importlib.util as u, json
s = u.spec_from_file_location('m', ${JSON.stringify(path.join(__dirname, 'modelo-alma-fuentes.py'))}); m = u.module_from_spec(s); s.loader.exec_module(m)
def mala(): raise KeyError('x')
r = {'<html>': ''}
m.texto = lambda url: {'https://livebench.ai/': '<script src="./static/js/main.0a.js"></script>', 'https://livebench.ai/static/js/main.0a.js': 'x="20991231",Yt=["20261014","20261216"]', 'https://livebench.ai/data/20261216/table.csv': 'model,coding,browser\\na,50.5,n/a\\nb,,900\\n'}[url]
lb = m.livebench()
print('SAL' + json.dumps([lb, list(m.juntar({'mala': mala, 'corta': lambda: {'publicada': '', 'filas': {}}, 'rota': lambda: {'publicada': '', 'filas': {str(i): {'x': float('nan')} for i in range(20)}}, 'buena': lambda: {'publicada': '', 'filas': {str(i): {} for i in range(20)}}})), m.num('nan'), m.num('inf')]))`;
const [lb, juntas, nan, inf] = JSON.parse(cp.execFileSync('python3', ['-I', '-c', py], { encoding: 'utf8' }).split('SAL')[1]);
ok(lb.publicada === '2026-12-16' && JSON.stringify(lb.filas) === '{"a":{"coding":50.5},"b":{}}', '7 · LiveBench: la edición más nueva, y un hueco o un valor imposible no es un cero');
ok(juntas.join() === 'buena' && nan === null && inf === null, '7 · una fuente caída, vacía o con un número roto no viaja y no tumba a las demás');
process.exit(fallo);
