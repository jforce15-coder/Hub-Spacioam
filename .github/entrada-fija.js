/* La Entrada fija del Hub (traslado/entrada-fija.js, Decisión 165 (docs/decisiones/165-publicar-sin-versiones.md)) con archivos de ejemplo y luego
   con el repo de verdad:
   1. Encuentra doGet, doPost y los activadores de un texto fijo, de una CONSTANTE y de LISTA.forEach(function (x) … x[0]).
   2. Falla con qué hacer si un activador termina en «_» (privado en la biblioteca), si no existe o si no se puede resolver.
   3. El acortado (traslado/acortar.js) no cambia el nombre de ninguna función que llama la Entrada fija.
   4. entrada-fija/hub está al día con apps-script/ (node traslado/entrada-fija.js --revisar).
   node .github/entrada-fija.js */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.join(__dirname, '..');
const { handlers, entradaJs, manifiesto } = require(path.join(RAIZ, 'traslado', 'entrada-fija.js'));
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const base = {
  'a.js': "var MI_FN_ = 'tic';\nfunction doGet(e) {}\nfunction doPost(e) {}\nfunction uno() { ScriptApp.newTrigger('reporte').timeBased().everyHours(1).create(); ScriptApp.newTrigger(MI_FN_).timeBased().after(1).create(); }\nfunction reporte() {}\nfunction tic() {}\n",
  'b.js': "var FIJOS_ = [['cola', 'min', 1], ['aprender', 'h', 1]];\nfunction encender() { FIJOS_.forEach(function (x) { var b = ScriptApp.newTrigger(x[0]).timeBased(); }); }\nfunction cola() {}\nfunction aprender() {}\n"
};
const r = handlers(base);
ok(r.errores.length === 0 && r.funciones.join(' ') === 'doGet doPost aprender cola reporte tic', '1. texto fijo, constante y lista x[0]: ' + r.funciones.join(' '));
const js = entradaJs(r.funciones);
ok(/function tic\(e\) \{ return Vivo\.tic\(e\); \}/.test(js) && /function doPost\(e\) \{ return Vivo\.doPost\(e\); \}/.test(js), '1. cada función solo reenvía al Código vivo');
const man = JSON.parse(manifiesto({ timeZone: 'x', dependencies: { enabledAdvancedServices: [{ userSymbol: 'Gmail' }] }, webapp: { access: 'ANYONE_ANONYMOUS' } }, ''));
ok(man.dependencies.libraries[0].developmentMode === true && man.dependencies.libraries[0].version === '0' && man.dependencies.libraries[0].libraryId === 'PENDIENTE' &&
  man.dependencies.enabledAdvancedServices.length === 1 && man.webapp.access === 'ANYONE_ANONYMOUS', '1. el manifiesto usa el Código vivo en modo desarrollo y guarda servicios y app web');

const con = (extra) => handlers(Object.assign({}, base, { 'c.js': extra })).errores.join(' | ');
ok(/termina en «_»/.test(con("function x() { ScriptApp.newTrigger('privado_').timeBased(); }\nfunction privado_() {}\n")), '2. un activador privado (con «_») falla');
ok(/no existe como function/.test(con("function x() { ScriptApp.newTrigger('fantasma').timeBased(); }\n")), '2. un activador sin función falla');
ok(/sin «NADA_ = 'nombre'»/.test(con("function x() { ScriptApp.newTrigger(NADA_).timeBased(); }\n")), '2. una constante sin texto fijo falla');
ok(/no se puede resolver/.test(con("function x(f) { ScriptApp.newTrigger(f).timeBased(); }\n")), '2. una variable cualquiera falla');
ok(/sin una lista/.test(con("function x() { otra.map(function (y) { ScriptApp.newTrigger(y[0]); }); }\n")), '2. un x[0] sin su lista falla');

/* 3. El acortado no toca los nombres que llama la Entrada fija (Decisión 021: nunca cambia un nombre global). */
const { compactarArchivos } = require(path.join(RAIZ, 'traslado', 'compactar.js'));
const { archivos } = require(path.join(RAIZ, 'traslado', 'empacar.js'));
const real = handlers(Object.fromEntries(fs.readdirSync(path.join(RAIZ, 'apps-script')).filter(f => /\.js$/.test(f)).map(f => [f, fs.readFileSync(path.join(RAIZ, 'apps-script', f), 'utf8')])));
const subido = compactarArchivos(archivos(path.join(RAIZ, 'apps-script')), { acortar: true }).archivos.map(a => a.source).join('\n');
const perdidos = real.funciones.filter(f => !new RegExp('(^|[;}\\s])function ' + f + '\\(').test(subido));
ok(perdidos.length === 0, '3. el código acortado conserva las ' + real.funciones.length + ' funciones de la Entrada fija' + (perdidos.length ? ' (faltan: ' + perdidos.join(', ') + ')' : ''));

/* 4. Lo guardado está al día. */
try { console.log(execFileSync('node', [path.join(RAIZ, 'traslado', 'entrada-fija.js'), '--revisar'], { encoding: 'utf8' }).trim()); ok(true, '4. entrada-fija/hub al día'); }
catch (e) { console.log(String(e.stdout || '').trim()); ok(false, '4. entrada-fija/hub no está al día: corre node traslado/entrada-fija.js y sube entrada-fija/hub'); }
process.exit(fallo);
