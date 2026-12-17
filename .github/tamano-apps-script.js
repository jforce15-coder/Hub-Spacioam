/* El código que se sube a Apps Script: compactado y con tope (8-dic-2026).
   Desde las 15:40Z del 8-dic el Hub contestaba a menudo, tras 120 s, «a server error occurred while reading from storage.
   Error code DEADLINE_EXCEEDED» (HTTP 500), también a un GET que no lee nada: Google no alcanzaba a cargar el proyecto
   (6,2 MB). Un GET vacío tardaba 4-7 s en el Hub y 1 s en los Apps Script chicos.
   Decisión 021 (docs/decisiones/021-codigo-compactado.md). Revisa:
   1. compactar.js deja los tokens idénticos y cada salto de línea en su lugar (URLs, regex con «//», plantillas, ASI);
   2. empacar.js compacta al publicar (nadie lo quita sin que esto falle);
   3. todos los archivos del Hub se compactan (ninguno sube «tal cual») y lo que se sube no pasa de TOPE_ bytes.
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
ok(s.includes('function f(a,b){') && s.includes('var E=D- -1+ +D,G=1 .toFixed,H=typeof E in{number:1}?E / 2 / 1:0,K=1000000% 900000;'),
  '1 · sin espacios que no hacen falta, pero sí los que evitan «--», «++», «//», «1.x» o «%90» (17-dic-2026)');
ok(s.split('\n').length === muestra.split('\n').length, '1 · cada salto de línea se queda (los errores dan la misma línea)');
ok(c.archivos[1].source === '{}', '1 · el manifiesto sube tal cual');
const correr = src => { const ctx = {}; vm.runInNewContext(src + '\n;this.r = [U, String(R), T, f(5, 1), D, E, String(G), H, K];', ctx); return JSON.stringify(ctx.r); };
ok(correr(s) === correr(muestra), '1 · el código compactado da lo mismo que el original (ASI y divisiones incluidas)');
const roto = compactarArchivos([{ name: 'r', type: 'SERVER_JS', source: 'var a = ;' }]);
ok(roto.archivos[0].source === 'var a = ;' && roto.detalle.tal_cual.length === 1, '1 · un archivo que no se puede leer sube tal cual (nunca frena)');

/* 2. empacar.js compacta al publicar. */
const emp = fs.readFileSync(path.join(RAIZ, 'traslado', 'empacar.js'), 'utf8');
ok(/compactarArchivos\(archivos\(dir\)\)/.test(emp), '2 · empacar.js publica con compactarArchivos (Decisión 021): no lo quites');

/* 3. El Hub entero. */
const lista = fs.readdirSync(DIR).filter(f => /\.(js|gs)$/.test(f)).sort()
  .map(f => ({ name: path.basename(f, path.extname(f)), type: 'SERVER_JS', source: fs.readFileSync(path.join(DIR, f), 'utf8') }));
const h = compactarArchivos(lista), sub = bytes_(h.archivos), repo = bytes_(lista);
ok(!h.detalle.tal_cual.length, '3 · todos los archivos se compactan' + (h.detalle.tal_cual.length ? ': no ' + h.detalle.tal_cual.join(', ') : ''));
const QUE_HACER_ = 'Saca datos grandes (como kindle/letras.json o agencia/: servidos de hub.spacioam.com) a Drive o a un Apps Script ' +
  'aparte como voz-chico, o borra código que ya nadie llama; no subas el tope.';
ok(sub <= TOPE_, '3 · el Hub sube ' + (sub / 1e6).toFixed(2) + ' MB (repo ' + (repo / 1e6).toFixed(2) + ' MB, tope ' + TOPE_ / 1e6 + ' MB)' +
  (sub > TOPE_ ? '. Pasó el tope: cada ejecución carga el proyecto entero y Google corta con DEADLINE_EXCEEDED. ' + QUE_HACER_ : ''));
if (sub <= TOPE_ && TOPE_ - sub < AVISO_) console.log('::warning::3 · quedan ' + Math.round((TOPE_ - sub) / 1000) + ' KB para el tope de ' +
  TOPE_ / 1e6 + ' MB (aviso bajo ' + AVISO_ / 1000 + ' KB): el próximo cambio grande lo pasa. ' + QUE_HACER_);

process.exit(fallo);
