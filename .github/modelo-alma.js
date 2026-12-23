/* Modelo Alma: el puntaje por función y lo que recomienda (apps-script/modeloalma.js), con dobles y sin red.
   Decisión 182 (docs/decisiones/182-modelo-alma.md)
   1. cuentas: distancia real (0 a 100) entre los modelos en común, el peso de la fuente que falta se reparte, menos de 2 fuentes no puntúa;
   2. elige igual para todos: cumple la regla de datos, llega al mínimo del grupo y de esos el más barato (por tarea; sin ese dato, su precio por token);
   3. NEUTRAL: con los nombres de los modelos y de las rutas revueltos, y los mismos números y condiciones, el resultado es el mismo; la
      regla vieja (una marca pasa siempre) no lo cumple. Una ruta sin comprobar no ve datos personales, sea de quien sea;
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
const FUN = ctx.MODELO_ALMA_FUNCIONES_, AL = ctx.MODELO_ALMA_ALIAS_, PER = Object.keys(AL).filter(id => AL[id].o), RUTAS = ctx.MODELO_ALMA_RUTAS_, AHORA = Date.parse('2026-12-23T00:00:00Z');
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

/* 2 · la regla de datos, el mínimo y el costo, con modelos inventados */
const real = { a: Object.assign({}, AL), r: Object.assign({}, RUTAS) };
const pon = (t, o) => { Object.keys(t).forEach(k => delete t[k]); Object.assign(t, o); };
const pun = o => Object.fromEntries(Object.entries(o).map(([id, n]) => [id, { puntaje: n, peso: 50, fuentes: ['livebench', 'epoch'] }]));
const buena = { nombre: 'buena', conectada: false, precio: 'lista', no_entrena: true, retiene: 0, comparte: false, donde: 'x' };
const elige = (ve, min, notas, tokens, tareas, rutas) => {
  pon(RUTAS, Object.assign({ buena }, rutas)); pon(AL, Object.fromEntries(Object.keys(notas).map(id => [id, { o: id, r: { buena: {} } }])));
  Object.keys(rutas || {}).forEach(k => { AL[k.split('_')[0]].r = { [k]: {} }; });
  const o = ctx.modeloAlmaElegir_({ ve }, min, pun(notas), { precios: fuente(Object.fromEntries(Object.entries(tokens).map(([id, n]) => [id, { entrada: n, salida: n }]))), arena: fuente(con('costo_tarea', tareas || {})) });
  pon(AL, real.a); pon(RUTAS, real.r); return o;
};
const orden = o => o.pasan.map(x => x.modelo).join();
let e = elige('huespedes', 50, { a: 40, b: 60, c: 99, d: null, e: 80 }, { a: 1, b: 4, c: 5, d: 1 });
ok(orden(e) === 'b,c' && e.fuera.length === 3 && /mínimo/.test(e.fuera[0].por) && /2 fuentes/.test(e.fuera[1].por) && e.fuera[2].por === 'sin precio', '2 · el más barato de los que llegan, no el de mejor puntaje, y cada descartado dice por qué');
const notas = { a: 60, b: 60, c: 60, d: 60, e: 60, f: 60 }, tokens = { a: 1, b: 1, c: 1, d: 1, e: 1, f: 5 };
e = elige('huespedes', 50, notas, tokens, { a: 9, b: 2, c: 2.5, d: 3, e: 1 });
ok(orden(e) === 'e,b,c,d,a,f' && e.pasan[0].costo_por === 'tarea, medido' && e.pasan[5].costo === 12.5 && /token/.test(e.pasan[5].costo_por), '2 · decide el costo por tarea; sin ese dato, su precio por token por la relación típica, y dice cuál usó');
e = elige('huespedes', 50, notas, tokens, { f: 0.1 });
ok(orden(e).endsWith('f') && e.pasan.every(x => /^token/.test(x.costo_por)), '2 · si casi nadie tiene el costo por tarea, todos se comparan por token');
const malas = { a_1: { no_entrena: null }, b_1: { retiene: null }, c_1: { comparte: true }, d_1: { no_entrena: false }, e_1: { retiene: 31 }, f_1: { donde: null } };
Object.keys(malas).forEach(k => { malas[k] = Object.assign({}, buena, malas[k]); });
ok(orden(elige('huespedes', 50, notas, tokens, {}, malas)) === '' && orden(elige('administradores', 50, notas, tokens, {}, malas)) === '' && elige('sin_personales', 50, notas, tokens, {}, malas).pasan.length === 6, '2 · una ruta sin comprobar, que entrena, comparte o guarda de más no ve datos personales; sin datos personales, sí entra');
const v = o => Object.fromEntries(o.map((n, i) => ['m' + i, { puntaje: n }]));
ok(ctx.modeloAlmaMinimo_({ exigencia: 'media' }, v([10, 20, 30, 40, 90, null])) === 30 && ctx.modeloAlmaMinimo_({ exigencia: 'alta' }, v([10, 20, 30, 40, 90, null])) === 40, '2 · el mínimo sale del grupo comparado, no del que se usa hoy');
ok(Object.values(FUN).every(x => x.ve in ctx.MODELO_ALMA_DATOS_ && ctx.MODELO_ALMA_EXIGENCIA_[x.exigencia] && !('minimo' in x) && !('tope' in x)) && Object.keys(FUN).filter(k => FUN[k].ve === 'sin_personales').join() === 'programar', '2 · toda función dice qué datos ve y cuánto exige; solo «programar» va sin datos personales');
ok(Object.values(RUTAS).every(r => /^https:/.test(r.enlace) && /^\d{4}-\d\d-\d\d$/.test(r.fecha)), '2 · cada ruta trae el enlace oficial y la fecha de sus condiciones');

/* 3 · neutralidad: los mismos números y condiciones con los nombres revueltos */
const todos = Object.keys(AL), azar = (i, k) => ((i * 7919 + k * 104729) % 9973) / 100;   // sin empates
const base = { livebench: ['reasoning', 'coding', 'browser', 'long_agentic', 'data_analysis', 'research'], epoch: ['eci'], arena: ['spanish', 'instruction_following', 'expert', 'coding', 'longer_query', 'agent', 'search', 'costo_tarea'], precios: ['entrada', 'salida', 'zdr_entrada', 'zdr_salida'] };
const datosN = nombre => Object.fromEntries(Object.entries(base).map(([s, ks], n) => [s, fuente(Object.fromEntries(todos.map((id, i) => [nombre(id), Object.fromEntries(ks.filter((k, j) => (i + j + n) % 6).map((k, j) => [k, 1 + azar(i + 1, n * 10 + j + 1)]))])))]));
const quita = o => o.map(x => ({ f: x.funcion, min: x.minimo, con: x.recomendado_conectado, p: x.primeros.map(y => [y.modelo, y.puntaje, y.costo, y.costo_por, y.ruta]), d: x.descartados.map(y => y.modelo + y.por).sort() }));
const igual = () => {
  const n = quita(ctx.modeloAlmaTabla_(datosN(id => id), AHORA)), al = id => todos[todos.length - 1 - todos.indexOf(id)], ru = k => (/^openrouter/.test(k) ? k : 'otra_' + k);
  const fila = a => Object.assign({}, a, a.r ? { r: Object.fromEntries(Object.entries(a.r).map(([k, x]) => [ru(k), x])) } : {});
  pon(RUTAS, Object.fromEntries(Object.entries(real.r).reverse().map(([k, r]) => [ru(k), r]))); pon(AL, Object.fromEntries(todos.map(id => [al(id), fila(real.a[id])]).reverse()));
  let m; try { m = quita(ctx.modeloAlmaTabla_(datosN(al), AHORA)); } finally { pon(AL, real.a); pon(RUTAS, real.r); }
  m.forEach(x => { x.con = x.con && al(x.con); x.p.forEach(y => { y[0] = al(y[0]); }); x.d = x.d.map(y => { const id = todos.filter(t => y.startsWith(t)).sort((a, b) => b.length - a.length)[0]; return al(id) + y.slice(id.length); }).sort(); });
  const orden = x => JSON.stringify(x).replace(/datos: [^"]*/g, 'datos');   // las rutas de un descartado salen en el orden de la tabla
  return n.some(x => x.p.length === 3) && orden(n) === orden(m);
};
ok(igual(), '3 · con los nombres revueltos, el resultado es el mismo');
vm.runInContext("var pasa_ = modeloAlmaPasa_, rutas_ = modeloAlmaRutasDe_; modeloAlmaRutasDe_ = function (id, d) { return rutas_(id, d).map(function (r) { r.de = id; return r; }); }; modeloAlmaPasa_ = function (ve, r) { return /^claude-/.test(r.de) || ve === 'sin_personales' ? '' : 'solo una marca'; };", ctx);
ok(!igual(), '3 · la regla vieja (una marca pasa siempre) no pasa esta prueba');
vm.runInContext('modeloAlmaPasa_ = pasa_; modeloAlmaRutasDe_ = rutas_;', ctx);
const codigo = SRC.replace(/var MODELO_ALMA_(RUTAS|ALIAS)_ = \{[\s\S]*?\n\};/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/ .*/g, '');
ok(!/claude|anthropic|qwen|alibaba|deepseek|gemini|gemma|google|gpt|openai|mistral|glm|kimi|grok/i.test(codigo), '3 · fuera de las tablas, el código no nombra ninguna marca');
ok(PER.length > 20 && new Set(PER.map(id => AL[id].o.split('/')[0])).size >= 8, '3 · la lista cerrada tiene opciones de muchas marcas');
ok(PER.every(id => !AL[id].r || Object.keys(AL[id].r).every(k => RUTAS[k])) && new Set(Object.values(AL).map(x => x.e).filter(Boolean)).size === Object.values(AL).filter(x => x.e).length, '3 · toda ruta de un modelo existe y ningún nombre de Epoch se repite');

/* 4 · lo que llega del workflow */
const ids = Object.keys(AL), filas = (nombre, k) => Object.fromEntries(ids.map((id, i) => [nombre(id), Object.fromEntries(k.map(s => [s, i + 1]))]));
const LB = ['reasoning', 'coding', 'browser', 'long_agentic', 'data_analysis', 'research'], AR = ['spanish', 'instruction_following', 'expert', 'coding', 'longer_query', 'agent', 'search'];
const llega = () => ({ livebench: { publicada: '2026-12-16', filas: filas(id => id, LB) }, epoch: { publicada: '2026-12-21', filas: filas(id => AL[id].e || 'nadie', ['eci']) }, arena: { publicada: '2026-12-22', filas: filas(id => AL[id].a[0] || 'nadie', AR) }, precios: { publicada: '', filas: filas(id => AL[id].o || 'nadie', ['entrada', 'salida', 'zdr_entrada', 'zdr_salida']) } });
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
ok(robot.funciones.length === 9 && robot.funciones.every(o => o.hoy && (o.recomendado ? o.primeros[0].modelo === o.recomendado && o.primeros.length <= 3 && o.primeros.every(y => y.fuentes.length >= 2 && y.puntaje >= o.minimo && y.costo > 0 && y.costo_por && y.ruta && y.conectado) : o.motivo) && o.descartados.every(y => y.por)), '6 · el robot trae las 9 funciones, con los 3 primeros, su costo, si están conectados y por qué quedó fuera cada descartado');
ok(robot.funciones.every(o => o.hoy.lugar && (!o.comparado_con_hoy || !o.recomendado || o.puntaje_contra_hoy === o.primeros[0].puntaje - o.hoy.puntaje)), '6 · el de hoy compite como uno más: dice en qué lugar queda y si el recomendado puntúa menos');
ok(robot.funciones.every(o => o.comparado_con_hoy === (typeof o.hoy.puntaje === 'number')) && ctx.modeloAlmaTabla_({ epoch: ctx.modeloAlmaDatos_().epoch }, AHORA).every(o => o.comparado_con_hoy === false), '6 · dice si se pudo comparar con el de hoy');
ok(robot.funciones.every(o => o.primeros.every(y => y.fuentes.every(s => s.esfuerzo))) && ctx.modeloAlmaEsfuerzo_('arena', 'claude-opus-5.5', { senales: { arena: { spanish: 1 } } }, { m: { 'claude-opus-5.5': { spanish: 1 } }, de: { 'claude-opus-5.5': { spanish: 1 } } }) === 'high', '6 · muestra el esfuerzo con el que se midió');
ok(/no está validado/.test(robot.nota) && /no una factura/.test(robot.nota) && robot.regla_de_datos.rutas === RUTAS, '6 · avisa lo que no está validado y muestra las condiciones de datos de cada ruta');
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
m.texto = lambda url: json.dumps({'data': [{'id': 'a/b', 'pricing': {'prompt': '1e-7', 'completion': '1e-6'}}] if url.endswith('/models') else [{'model_id': 'a/b', 'safety_retention': g, 'pricing': {'prompt': str(p * 1e-6), 'completion': '2e-6'}} for g, p in ((False, 1), (False, 2), (False, 9), (True, 50), (None, 60))]})
pr = m.precios()['filas']['a/b']
print('SAL' + json.dumps([lb, list(m.juntar({'mala': mala, 'corta': lambda: {'publicada': '', 'filas': {}}, 'rota': lambda: {'publicada': '', 'filas': {str(i): {'x': float('nan')} for i in range(20)}}, 'buena': lambda: {'publicada': '', 'filas': {str(i): {} for i in range(20)}}})), m.num('nan'), m.num('inf'), pr]))`;
const [lb, juntas, nan, inf, pr] = JSON.parse(cp.execFileSync('python3', ['-I', '-c', py], { encoding: 'utf8' }).split('SAL')[1]);
ok(lb.publicada === '2026-12-16' && JSON.stringify(lb.filas) === '{"a":{"coding":50.5},"b":{}}', '7 · LiveBench: la edición más nueva, y un hueco o un valor imposible no es un cero');
ok(juntas.join() === 'buena' && nan === null && inf === null, '7 · una fuente caída, vacía o con un número roto no viaja y no tumba a las demás');
ok(pr.zdr_entrada === 2 && pr.zdr_salida === 2 && pr.entrada === 0.1, '7 · el precio sin retención es el de en medio y no cuenta a quien se queda una copia por seguridad');
process.exit(fallo);
