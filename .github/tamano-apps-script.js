/* El código que se sube a Apps Script: compactado y con tope (8-dic-2026).
   Desde las 15:40Z del 8-dic el Hub contestaba a menudo, tras 120 s, «a server error occurred while reading from storage.
   Error code DEADLINE_EXCEEDED» (HTTP 500), también a un GET que no lee nada: Google no alcanzaba a cargar el proyecto
   (6,2 MB). Un GET vacío tardaba 4-7 s en el Hub y 1 s en los Apps Script chicos.
   Decisión 021 (docs/decisiones/021-codigo-compactado.md). Revisa:
   1. compactar.js deja los tokens idénticos y cada salto de línea en su lugar (URLs, regex con «//», plantillas, ASI);
   1b. acortar.js acorta los nombres de adentro sin cambiar lo que hace el código, y su revisión atrapa un cambio malo;
   2. empacar.js compacta al publicar (nadie lo quita sin que esto falle);
   3. todos los archivos del Hub se compactan (ninguno sube «tal cual»), sin que ninguna función cambie de nombre, y lo que se sube no pasa de TOPE_ bytes.
   node .github/tamano-apps-script.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
const DIR = process.argv[2] || path.join(RAIZ, 'apps-script');
const TOPE_ = 5000000;   // bytes compactados; el 8-dic-2026 eran 4,55 MB (6,25 MB en el repo)
const AVISO_ = 150000;   // 17-dic-2026: con menos margen que esto avisa (sin fallar), para verlo antes de chocar con el tope
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const { compactarArchivos, bytes_ } = require(path.join(RAIZ, 'traslado', 'compactar.js'));

/* 1. Casos difíciles: lo que una expresión regular confundiría con un comentario. */
const muestra = [
  '/* cabecera',
  '   de dos líneas */',
  "var U = 'https://hub.spacioam.com/a'; // la URL se queda",
  'var R = /^https?:\\/\\/[^/]+\\/*$/; /* la regex se queda */',
  'var T = `línea uno // no es comentario',
  '    sangría que es texto ${ 1 + /* dentro */ 2 } /* tampoco */`;',
  'function f(a, b) {',
  '  // solo comentario',
  '  var x = a',
  '  ++b',
  '  return x / b / 2',
  '}',
  'var D = 4 / 2 /* div */ / 1;',
  'var E = D - -1 + +D, G = 1 .toFixed, H = typeof E in { number: 1 } ? E / 2 / 1 : 0, K = 1000000 % 900000;',
  ''
].join('\n');
const c = compactarArchivos([{ name: 'm', type: 'SERVER_JS', source: muestra }, { name: 'appsscript', type: 'JSON', source: '{}' }]);
const s = c.archivos[0].source;
ok(c.detalle.compactados === 1 && !c.detalle.tal_cual.length, '1 · la muestra se compacta (acorn de Node con --expose-internals)');
ok(s.includes("'https://hub.spacioam.com/a'") && s.includes('/^https?:\\/\\/[^/]+\\/*$/'), '1 · la URL y la regex con «//» quedan enteras');
ok(s.includes('`línea uno // no es comentario\n    sangría que es texto ${') && s.includes('} /* tampoco */`'), '1 · el texto de una plantilla no se toca');
ok(!/cabecera|la URL se queda|solo comentario|\/\* div \*\/|\/\* dentro \*\//.test(s), '1 · los comentarios de afuera se van');
ok(s.includes('function f(a,b){') && s.includes('var E=D- -1+ +D,G=1 .toFixed,H=typeof E in{number:1}?E/2/1:0,K=1000000% 900000;'),
  '1 · sin espacios que no hacen falta, pero sí los que evitan «--», «++», «//», «1.x» o «%90» (17-dic-2026)');
{ const q = x => compactarArchivos([{ name: 'q', type: 'SERVER_JS', source: x }]), casos = ['var a = 8, g = 2, r = a / g / 2;', 'var r = 8 / /4/.exec("4")[0];', 'var r = /a/ in { "/a/": 1 };', 'var r = 1 < /2/.exec("2")[0];', 'var r = 3 * /2/.exec("2")[0];', 'var r = typeof /x/g;'];
  ok(casos.every(x => { const z = q(x), v = y => vm.runInNewContext(y + ';r'); return z.detalle.compactados === 1 && v(z.archivos[0].source) === v(x); }) && q(casos[0]).archivos[0].source === 'var a=8,g=2,r=a/g/2;',
    '1 · la división va sin espacios; una regex junto a «/», «*», «<» o una palabra los conserva (1-ene-2027)'); }
ok(s.split('\n').length === muestra.split('\n').length, '1 · cada salto de línea se queda (los errores dan la misma línea)');
ok(c.archivos[1].source === '{}', '1 · el manifiesto sube tal cual');
const correr = src => { const ctx = {}; vm.runInNewContext(src + '\n;this.r = [U, String(R), T, f(5, 1), D, E, String(G), H, K];', ctx); return JSON.stringify(ctx.r); };
ok(correr(s) === correr(muestra), '1 · el código compactado da lo mismo que el original (ASI y divisiones incluidas)');
const roto = compactarArchivos([{ name: 'r', type: 'SERVER_JS', source: 'var a = ;' }]);
ok(roto.archivos[0].source === 'var a = ;' && roto.detalle.tal_cual.length === 1, '1 · un archivo que no se puede leer sube tal cual (nunca frena)');

/* 1b. Acortar los nombres de adentro (22-dic-2026): los casos donde uno cambiado a ciegas rompe el código. */
const dificil = [
  'var global1 = 10, tabla = { largo: 1, otro: 2 };',
  'function sumar(primero, segundo) { var total = primero + segundo + global1; return total; }',
  'function tapa(valor) { var a = valor, bb = a + 1; return function (interno) { return a + bb + interno + valor; }(1); }',
  'function catcher() { var error = 1; try { null.x; } catch (error) { error = 5; } return error; }',
  'function atajo(uno, dos) { var hecho = { uno, dos, tres: uno }; var { uno: otro, dos: dosB, ...resto } = hecho; return [hecho, otro, dosB, resto]; }',
  'function bloques() { let salida = []; for (let indice = 0; indice < 3; indice++) { salida.push(() => indice); } { let salida2 = 1; salida.push(() => salida2); } return salida.map(function (cada) { return cada(); }); }',
  'function conEval(secreto) { return eval("secreto + 1"); }',
  'function porDefecto(base, extra = base + global1) { var base2 = base; return base2 + extra; }',
  'function conArgs(primero) { return [1, 2].map(function () { return arguments.length; }).concat(arguments.length, primero); }',
  'function conThis() { return [1].map(function () { return this.marca; }, { marca: 7 })[0]; }',
  'function enBloque(si) { if (si) { function dentro() { return 1; } } return typeof dentro; }',
  'function porNombre(tarea) { var tareaLocal = function () { return new Error().stack.split("\\n")[1].match(/at ([\\w$.]+)/)[1]; }; return [tareaLocal.name, tareaLocal(), tarea]; }',
  'function objeto() { return [3, 1, 2].map(function (numero) { return { numero: numero, si: true, no: false }; }).map(function (cosa) { return cosa.numero, cosa; }); }',
  'function etiqueta(limite) { var cuenta = 0; limite: for (;;) { if (++cuenta > limite) break limite; } if (cuenta); return cuenta; }',
  'function lineas(texto) {',
  '  var salida = texto;',
  '  (function () { salida += "!"; })();',
  '  var lista = [salida];',
  '  [1].forEach(function (numero) { lista.push(numero); });',
  '  do { lista.push(true); } while (lista.length < 4);',
  '  return lista;',
  '}',
  'function elegir(caso) { switch (caso) { case true: let nombre = "si"; return nombre; default: return typeof nombreGlobal; } }',
  'function sinDeclarar(valor) { creada = valor; return typeof a + typeof b + creada; }',
  'function K(C) { return new C(4); }',
  'function H(C) { C.prototype.z = 1; return new C().z; }',
  'function constructores() { return [K(function (v) { return { v: v }; }), H(function () {})]; }',
  'function nombresStack(si) {',
  '  var quien = function () { return new Error().stack.split("\\n")[2].replace(/evalmachine.*|\\(.*/, ""); }, caja = {}, otraCaja = {};',
  '  var elegida = si ? function () { return quien(); } : null, oTal = si && function () { return quien(); }, sino = null || function () { return quien(); };',
  '  var ultima = (1, function () { return quien(); }), enLista = [function () { return quien(); }], yaCorrida = (function () { return quien(); })();',
  '  caja.toma = si ? function () { return quien(); } : null; otraCaja.a = { b: function () { return quien(); } };',
  '  var primera, segunda = primera = si && function () { return quien(); }, honda = { lista: [function () { return quien(); }] };',
  '  return [primera(), segunda(), honda.lista[0](), elegida(), oTal(), sino(), ultima(), enLista[0](), yaCorrida, (0, caja.toma)(), (0, otraCaja.a.b)(), [1].map(function (cada) { return quien(cada); })[0]];',
  '}',
  'function vars(uno) { var dos = uno + 1; var tres = dos * 2, cuatro; var cinco = function (x) { return x + tres; }',
  '  var seis = 6; let siete = 7; let ocho = 8; const nueve = 9; for (var diez = 0; diez < 2; diez++) { var once = diez; var doce = once; } switch (uno) { case 1: var trece = 13; var catorce = 14; } return [dos, tres, cuatro, cinco(1), seis, siete, ocho, nueve, diez, doce, trece, catorce]; }',
  'function numeros() { return [60000, 1000, 1200, 0.5, 0.25, 10.5, 1e21, 0x10, 100000000000000000000000, 0, 1000 .toFixed(1), 0.5.toFixed(1), { 60000: 1 }[60000], -0.5, true ? 0.5 : 1]; }',
  'function soloLlamada(si) { var doble = function (x) { return x * 2; }, tipo = function () { return new Error().stack.split("\\n")[1].match(/at ([\\w$.]+)/)[1]; }, objeto = function (x) { return { x: x }; };',
  '  var Clase = function () { this.y = 1; }, conProto = function () {}, queSeVa = function () { return 1; }, conArg = function () { return arguments.length; };',
  '  return [doble(2), [1, 2].map(doble), tipo(), objeto(1), new Clase().y, "prototype" in conProto, K(queSeVa) instanceof queSeVa, conArg(1, 2)]; }',
  'function quienFalla(dato) {',
  '  var otroDato = dato;',
  '  // línea de comentario',
  '  return otroDato.no.existe;',
  '}',
  ''
].join('\n');
const da = compactarArchivos([{ name: 'd', type: 'SERVER_JS', source: dificil }], { acortar: true }), d1 = da.archivos[0].source;
ok(da.detalle.acortados === 1 && !da.detalle.sin_acortar.length, '1b · los casos difíciles se acortan' + (da.detalle.sin_acortar.join('') && ': ' + da.detalle.sin_acortar.join('')));
const correrD = src => { const ctx = {}; vm.runInNewContext(src + '\n;this.r = [sumar(1, 2), tapa(3), catcher(), atajo(1, 2), bloques(), conEval(4), porDefecto(5), conArgs(6), conThis(), ' +
  'enBloque(true), enBloque(false), porNombre(1), objeto(), etiqueta(3), lineas("x"), elegir(true), elegir(1), sinDeclarar("z"), constructores(), nombresStack(true), vars(1), numeros(), soloLlamada(), Object.keys(this).join()];' +
  'try { quienFalla({}); } catch (e) { this.r.push(e.stack.match(/evalmachine[^:]*:\\d+/)[0]); }', ctx); return JSON.stringify(ctx.r); };
ok(correrD(d1) === correrD(dificil), '1b · el código acortado da lo mismo que el original (y el error, en la misma línea)');
ok(!/primero|segundo|otroDato/.test(d1.split('\n')[1]) && /function sumar\(a,b\)\{/.test(d1) && /function conEval\(secreto\)/.test(d1) && /tareaLocal=function/.test(d1),
  '1b · se acortan parámetros y variables de adentro; no los nombres de función, los globales ni lo que lee un eval');
ok(/function vars\(b\)\{var c=b\+1,d=c\*2,e,cinco=x=>x\+d,\n/.test(d1) && /\[6e4,1e3,1200,\.5,\.25,10\.5,/.test(d1) && /doble=x=>x\*2,tipo=\(\)=>/.test(d1) && /Clase=function\(\)/.test(d1) && /conProto=function\(\)/.test(d1) && /queSeVa=function\(\)/.test(d1),
  '1b · «var» seguidos juntos, números cortos y flecha solo la que nada más se llama (con new, in o pasada a otro, no) (1-ene-2027)');
/* Formas cortas (apps-script/cortas.js): la misma respuesta, y solo donde de verdad existen. */
{ const CORTAS = fs.readFileSync(path.join(DIR, 'cortas.js'), 'utf8'), A = (n, source) => ({ name: n, type: 'SERVER_JS', source });
  const usa = ['var alCargar = typeof PropertiesService;', 'var LUEGO = [PropertiesService.getScriptProperties()];', 'function leer(clave) { return PropertiesService.getScriptProperties().getProperty(clave) + CacheService.getScriptCache().get(clave) + Utilities.formatDate(1, "z", "f"); }',
    'function otras(CacheService) { return [CacheService.getScriptCache(), PropertiesService.getUserProperties(), Utilities.formatDate(1, "z")]; }'].join('\n');
  const con = compactarArchivos([A('cortas', CORTAS), A('usa', usa)], { acortar: true }), sin = compactarArchivos([A('usa', usa)], { acortar: true }), t = con.archivos[1].source;
  const corre = l => { const P = { getProperty: k => 'P' + k }, ctx = { PropertiesService: { getScriptProperties: () => P, getUserProperties: () => 'U' }, CacheService: { getScriptCache: () => ({ get: k => 'C' + k }) }, Utilities: { formatDate: function () { return [].join.call(arguments); } } };
    vm.runInNewContext(l.map(a => a.source).join('\n') + '\n;this.r = JSON.stringify([alCargar, LUEGO.length, leer("k"), otras({ getScriptCache: function () { return "mia"; } })]);', ctx); return ctx.r; };
  ok(!con.detalle.sin_acortar.length && /return Pr_\(\)\.getProperty\(a\)\+Ca_\(\)\.get\(a\)\+Fd_\(1,"z","f"\)/.test(t) && corre(con.archivos) === corre([A('cortas', CORTAS), A('usa', usa)]), '1b · las formas cortas responden lo mismo que la llamada larga (1-ene-2027)');
  ok(/LUEGO=\[PropertiesService\.getScriptProperties\(\)\]/.test(t) && /return\[a\.getScriptCache\(\),PropertiesService\.getUserProperties\(\),Utilities\.formatDate\(1,"z"\)\]/.test(t), '1b · al cargar, con una variable que se llama igual o con otros datos se queda la llamada larga');
  ok(['getScriptProperties', 'getScriptCache', 'formatDate'].every(x => con.archivos[0].source.includes('.' + x + '(')) && !/Pr_|Ca_|Fd_/.test(sin.archivos[0].source), '1b · adentro de cortas.js queda la llamada larga (no se llama a sí misma), y sin ese archivo nadie usa las cortas'); }
/* La revisión de acortar.js tiene que atrapar un cambio malo: un nombre corto que pisa a otro, un global, una línea movida. */
const probarRevision = (antes, despues, flechas) => { const r = require('child_process').spawnSync(process.execPath, ['--expose-internals', '-e',
  "const a=require('internal/deps/acorn/acorn/dist/acorn'),x=require(process.argv[1]),l=s=>a.parse(s,{ecmaVersion:'latest',locations:true});" +
  "const t=l(process.argv[2]);try{const F=new Set();if(process.argv[4])JSON.stringify(t,(k,v)=>{if(v&&v.type==='FunctionExpression')F.add(v);return v});x.mismoPrograma_(t,x.ligar_(t).usos,F,l(process.argv[3]));console.log('igual')}catch(e){console.log('distinto')}",
  path.join(RAIZ, 'traslado', 'acortar.js'), antes, despues, flechas ? '1' : ''], { encoding: 'utf8' }); return (r.stdout || r.stderr).trim(); };
const base = 'function f(uno){var dos=g;return function(tres){return uno+dos+tres}}';
ok(probarRevision(base, 'function f(a){var b=g;return function(c){return a+b+c}}') === 'igual' &&
  ['function f(a){var b=g;return function(a){return a+b+a}}', 'function f(a){var g=g;return function(c){return a+g+c}}', 'function f(a){var b=h;return function(c){return a+b+c}}',
    'function f(a){var b=g;return function(c){return b+a+c}}', 'function f(a){var b=g;\nreturn function(c){return a+b+c}}', 'function k(a){var b=g;return function(c){return a+b+c}}',
    'function f(a){var b=g;return c=>a+b+c}'].every(m => probarRevision(base, m) === 'distinto'), '1b · la revisión de acortar.js atrapa un nombre pisado, uno global, un orden, una línea o una flecha que no toca');

ok(probarRevision('var r=[1].map(function(v){return v})', 'var r=[1].map(v=>v)', true) === 'igual' &&
  ['K(function(v){return v})>K(v=>v)', 'o.armar(function(v){return v})>o.armar(v=>v)', 'var f=function(v){return v}>var f=v=>v', 'new K(function(v){return v})>new K(v=>v)']
    .every(m => { const i = m.indexOf('>'); return probarRevision(m.slice(0, i), m.slice(i + 1), true) === 'distinto'; }), '1b · flechas solo en la lista cerrada (map, filter, sort…): en cualquier otro lado la revisión las rechaza');
ok(probarRevision('function f(){var g=function(v){return v};return g(1)}', 'function f(){var g=v=>v;return g(1)}', true) === 'igual' &&
  [['function f(){var g=function(v){return v};return new g(1)}', 'function f(){var g=v=>v;return new g(1)}'], ['function f(){var g=function(v){return v};return K(g)}', 'function f(){var g=v=>v;return K(g)}'],
    ['var a=1;var b=2', 'var b=2,a=1'], ['var a=1;let b=2', 'var a=1,b=2'], ['x=60000', 'x=6e3'], ['function f(){return PropertiesService.getScriptProperties()}', 'function f(){return Pr_()}'], ['function f(){return Pr_()}', 'function f(){return Ca_()}']]
    .every(([a, b]) => probarRevision(a, b, true) === 'distinto'), '1b · la revisión rechaza una flecha a la que le hacen new o que se pasa, un «var» movido o de otra clase, otro número y una forma corta que nadie pidió');
const lee = src => compactarArchivos([{ name: 'l', type: 'SERVER_JS', source: src }], { acortar: true }).detalle.leen_texto.length;
ok(["function f(){}var t=f.toString()", "function f(){}var t=''+f", 'function f(){}var t=`${f}`', "function g(){var h=function(){};return String(h)}", "function g(){var t='';function h(){}t+=h}"].every(x => lee(x) === 1) &&
  lee("function f(){return 1}function g(n){return ''+f()+n.toString()+String(n)}") === 0, '1b · se ve quién lee el texto de una función: toString, String, + y plantillas, también con las de adentro');

/* 2. empacar.js compacta al publicar. */
const emp = fs.readFileSync(path.join(RAIZ, 'traslado', 'empacar.js'), 'utf8');
ok(/lista = repartir\(proyecto, archivos\(dir\), proyectos, partes\(env\.PARTES\)\)/.test(emp) && /compactarArchivos\(lista, \{ acortar: cfg\.acortar === true \}\)/.test(emp), '2 · empacar.js publica con compactarArchivos (Decisión 021): no lo quites');
const PROYECTOS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'traslado', 'proyectos.json'), 'utf8')), cfgHub = PROYECTOS.hub;
const { repartir, encendidas, marca } = require(path.join(RAIZ, 'traslado', 'aparte.js'));   // el Kindle en su propio proyecto. Decisión 207 (docs/decisiones/207-kindle-aparte.md)
if (cfgHub.acortar !== true) console.log('::warning::2 · el Hub se publica sin acortar ("acortar" en traslado/proyectos.json): pesa unos 540 KB más. Pasos en la Decisión 021.');
/* La huella: el Mudador publica solo si cambia. */
{ const { armar, huella } = require(path.join(RAIZ, 'traslado', 'empacar.js')), os = require('os'), TR = path.join(RAIZ, 'traslado');
  const nada = { sin_acortar: [], tal_cual: [] }, con = huella('abc', { acortar: true }, nada), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'huella-'));
  const cambiado = f => { for (const x of ['acortar.js', 'compactar.js']) fs.writeFileSync(path.join(tmp, x), fs.readFileSync(path.join(TR, x), 'utf8') + (x === f ? '\n// otro' : '')); return huella('abc', { acortar: true }, nada, tmp); };
  ok(huella('abc', {}, nada) === 'abc' && huella('abc', { acortar: false }, nada) === 'abc' && /^abc-a[0-9a-f]{12}$/.test(con), '2 · poner o quitar «acortar» cambia la huella; sin él es la de la carpeta');
  ok(cambiado('') === con && cambiado('acortar.js') !== con && cambiado('compactar.js') !== con, '2 · cambiar el acortador cambia la huella; lo mismo da siempre la misma (no publica en bucle)');
  ok(huella('abc', { acortar: true }, { sin_acortar: ['x'], tal_cual: [] }) !== con, '2 · si un archivo subió sin acortar, la huella lo dice y la próxima corrida buena vuelve a publicar');
  const todos = PROYECTOS;
  /* Un proyecto con «parte» (o el Hub con una encendida) reparte apps-script/ de verdad: con otra carpeta no hay qué repartir. */
  const pedido = (p, env) => armar(['publicar', p, path.join(RAIZ, todos[p].parte || encendidas(todos[p]).length ? 'apps-script' : 'voz-chico'), 'abc', '/dev/null'], Object.assign({ MUDADOR_LLAVE: 'x', PARTES: encendidas(todos[p]).map(q => q + '=' + todos[q].biblioteca_id).join(' ') }, env)).cuerpo;
  ok(Object.keys(todos).filter(k => k[0] !== '_').every(k => pedido(k).sha === (todos[k].acortar === true ? con : 'abc') + marca(todos[k], todos)), '2 · el pedido lleva esa huella y las otras apps, la de siempre');
  ok(pedido('hub', { FORZAR: 'true' }).forzar === true && pedido('hub', { FORZAR: 'false' }).forzar === false && pedido('hub').forzar === false, '2 · «forzar» llega al Mudador solo si se pide');
  const wf = fs.readFileSync(path.join(RAIZ, '.github', 'workflows', 'traslado.yml'), 'utf8'), est = fs.readFileSync(path.join(RAIZ, '.github', 'workflows', 'estandares.yml'), 'utf8');
  const nodo = t => (t.match(/node-version: "(\d+\.\d+\.\d+)"/) || [])[1];
  ok(['acortar', 'compactar', 'empacar'].every(f => wf.includes('- "traslado/' + f + '.js"')) && /FORZAR: \$\{\{ inputs\.forzar/.test(wf), '2 · traslado.yml corre al cambiar el empaque y tiene la entrada «forzar»');
  ok(nodo(wf) && nodo(wf) === nodo(est), '2 · se publica con la misma versión exacta de Node con que se revisa (' + nodo(wf) + ')'); }

/* 3. El Hub entero. */
const carpeta = fs.readdirSync(DIR).filter(f => /\.(js|gs)$/.test(f)).sort()
  .map(f => ({ name: path.basename(f, path.extname(f)), type: 'SERVER_JS', source: fs.readFileSync(path.join(DIR, f), 'utf8') }));
/* Lo que sube de verdad: sin las partes que ya van en su propio proyecto (traslado/aparte.js). */
const lista = encendidas(cfgHub).length ? repartir('hub', carpeta.concat([{ name: 'appsscript', type: 'JSON', source: fs.readFileSync(path.join(DIR, 'appsscript.json'), 'utf8') }]), PROYECTOS) : carpeta;
const h = compactarArchivos(lista, { acortar: cfgHub.acortar === true }), sub = bytes_(h.archivos), repo = bytes_(lista);
ok(!h.detalle.tal_cual.length, '3 · todos los archivos se compactan' + (h.detalle.tal_cual.length ? ': no ' + h.detalle.tal_cual.join(', ') : ''));
if (h.detalle.sin_acortar.length) console.log('::warning::3 · suben sin acortar (compactados sí): ' + h.detalle.sin_acortar.join(', '));
const nombresFn = l => l.map(a => (a.source.match(/\bfunction\*? ?[\w$]+/g) || []).join()).join('|');
ok(nombresFn(h.archivos) === nombresFn(compactarArchivos(lista).archivos), '3 · ninguna función cambia de nombre (activadores, robot y google.script.run llaman por nombre)');
/* Google lee los archivos uno por uno, en este orden: se carga igual, y nadie puede pedir al cargar una forma corta ni su servicio. */
{ const pedidos = [], ctx = vm.createContext({ console }), espia = (o, n) => Object.defineProperty(ctx, o, { configurable: true, get() { pedidos.push(n); return new Proxy(function () {}, { get: () => () => null, apply: () => null }); } });
  ['PropertiesService', 'CacheService', 'Utilities'].forEach(o => espia(o, o));
  let falla = ''; for (const a of h.archivos) if (a.type === 'SERVER_JS' && !falla) try { vm.runInContext(a.source, ctx, { filename: a.name }); } catch (e) { falla = a.name + ': ' + String(e).slice(0, 150); }
  ok(!falla && !pedidos.length, '3 · lo que se sube carga archivo por archivo, y al cargar nadie pide Propiedades, caché ni fechas (ahí las formas cortas de cortas.js pueden no existir todavía)' + (falla || pedidos.length ? ': ' + (falla || pedidos.join(', ')) + '. Pídelo dentro de una función' : '')); }
/* Leer el texto de una función daría los nombres cortos (lo mira acortar.js con el árbol, funciones de adentro incluidas). */
ok(!h.detalle.leen_texto.length, '3 · nadie lee el texto de una función' + (h.detalle.leen_texto.length ? ' (el Hub sube acortado: guarda ese texto aparte): ' + h.detalle.leen_texto.join(', ') : ''));
const QUE_HACER_ = 'Saca datos grandes (como kindle/letras.json o agencia/: servidos de hub.spacioam.com) a Drive o a un Apps Script ' +
  'aparte como voz-chico, o borra código que ya nadie llama; no subas el tope.';
/* Las partes ya declaradas y todavía adentro (false en "aparte"): encenderlas es lo primero que da margen. Decisión 258 (docs/decisiones/258-reportes-y-pruebas-aparte.md) */
const APAGADAS_ = Object.keys(cfgHub.aparte || {}).filter(p => cfgHub.aparte[p] === false);
const ENCIENDE_ = APAGADAS_.length ? ' Lo primero: encender ' + APAGADAS_.join(' y ') + ', que ya ' + (APAGADAS_.length > 1 ? 'son partes aparte' : 'es una parte aparte') + ' y siguen adentro (pasos en la Decisión 258; cuánto baja cada una, en node .github/partes-aparte.js).' : '';
ok(sub <= TOPE_, '3 · el Hub sube ' + (sub / 1e6).toFixed(2) + ' MB (repo ' + (repo / 1e6).toFixed(2) + ' MB, tope ' + TOPE_ / 1e6 + ' MB)' +
  (sub > TOPE_ ? '. Pasó el tope: cada ejecución carga el proyecto entero y Google corta con DEADLINE_EXCEEDED.' + ENCIENDE_ + ' ' + QUE_HACER_ : ''));
if (sub <= TOPE_ && TOPE_ - sub < AVISO_) console.log('::warning::3 · quedan ' + Math.round((TOPE_ - sub) / 1000) + ' KB para el tope de ' +
  TOPE_ / 1e6 + ' MB (aviso bajo ' + AVISO_ / 1000 + ' KB): el próximo cambio grande lo pasa.' + ENCIENDE_ + ' ' + QUE_HACER_);

process.exit(fallo);
