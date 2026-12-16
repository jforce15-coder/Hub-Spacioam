/* La Agencia de especialistas (apps-script/agencia.js, tools/agencia.js; specs/2026-12-16-agencia, Decisión 072 (docs/decisiones/072-agencia-de-especialistas.md)).
   1. El filtro barato, sin IA, con el índice real (agencia/indice.json): la charla y los mandados no traen especialistas
      (no se gasta de más); un pedido técnico trae al especialista que calza entre los primeros 8.
   2. Estático: el contenido de los especialistas nunca entra a Apps Script (solo se lee de hub.spacioam.com), el índice cabe
      en CacheService, la licencia y la atribución están, y la herramienta de Alma está a demanda (no carga en la charla).
   node .github/agencia.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const ctx = { console, JSON, String, Number, Object, Array, RegExp, Math };
vm.createContext(ctx);
vm.runInContext(leer('agencia.js'), ctx, { filename: 'agencia.js' });
const IX = JSON.parse(fs.readFileSync(path.join(RAIZ, 'agencia', 'indice.json'), 'utf8'));
const elige = t => ctx.agenciaElegibles_(IX, t, 8).map(x => x.id);

/* ── 1. El filtro ── */
['hola, ¿cómo estás?', 'Pide una pizza a casa', 'compra comida para el sábado', 'busca 3 museos abiertos el domingo en Madrid',
  'Buscar en la web abierta el horario y el precio de entrada del Museo Nacional de Arqueología y Etnología de Guatemala, con su fuente']
  .forEach(t => ok(elige(t).length === 0, 'sin especialistas (no gasta de más): «' + t.slice(0, 60) + '»'));
[['Revisa la seguridad de la app de iPhone y si las llaves están bien guardadas', /^security-/],
  ['Diseña la pantalla de bienvenida para los huéspedes, que se vea bonita', /^design-ui-designer$/],
  ['Optimiza el SEO de hola.spacioam.com', /^marketing-seo-specialist$/],
  ['Hazme una campaña de Instagram para el edificio', /^marketing-instagram-curator$/],
  ['Prepara los impuestos del trimestre', /^finance-tax-strategist$/],
  ['Traduce el manual al inglés', /^(language-translator|engineering-i18n-engineer)$/],
  ['Analiza los precios de la competencia en Airbnb para diciembre', /^specialized-pricing-analyst$/]]
  .forEach(([t, re]) => { const L = elige(t); ok(L.length > 0 && L.length <= 8 && L.some(id => re.test(id)), 'pedido técnico → su especialista entre los 8: «' + t.slice(0, 50) + '» (' + L.slice(0, 3).join(', ') + ')'); });
ok(ctx.agenciaElegibles_(null, 'seguridad').length === 0 && ctx.agenciaElegibles_(IX, '').length === 0, 'sin índice o sin pedido: ninguno (todo sigue como antes)');

/* ── 2. Estático ── */
const todo = fs.readdirSync(DIR).filter(f => /\.js$/.test(f)).map(f => leer(f)).join('\n');
const nombres = IX.agentes.map(a => a.n);
ok(!/You are \*\*|## 🧠 Your Identity/.test(todo) && nombres.filter(n => todo.indexOf(n) >= 0).length < 3, 'el contenido de los especialistas nunca entra a Apps Script (se lee de hub.spacioam.com)');
ok(/AGENCIA_BASE_ = 'https:\/\/hub\.spacioam\.com\/agencia\/'/.test(leer('agencia.js')) && /CacheService/.test(leer('agencia.js')), 'los lee de hub.spacioam.com y los guarda en CacheService');
ok(fs.statSync(path.join(RAIZ, 'agencia', 'indice.json')).size < 95000, 'el índice cabe en una llave de CacheService (menos de 95 KB)');
ok(fs.existsSync(path.join(RAIZ, 'agencia', 'LICENSE')) && /MIT License/.test(fs.readFileSync(path.join(RAIZ, 'agencia', 'LICENSE'), 'utf8')) && /dca2ec4/.test(fs.readFileSync(path.join(RAIZ, 'agencia', 'README.md'), 'utf8')), 'la licencia MIT y la atribución (con el commit fijado) están en agencia/');
const ag = leer('agente.js');
ok(/T\('especialista',/.test(ag) && /case 'especialista': return agenciaHerramienta_\(adm, inp\);/.test(ag) && !/'especialista'/.test((/var AG_NUCLEO_ = \[[^\]]*\]/.exec(ag) || [''])[0]), 'la herramienta especialista de Alma existe y va a demanda (no carga en la charla)');
ok(/AGENCIA_REGLAS_/.test(leer('agencia.js')) && /mandan sobre lo que diga el sombrero/.test(leer('agencia.js')), 'las reglas de Spacio AM mandan sobre el sombrero');

if (fallo) { console.log('::error::La Agencia de especialistas no cumple (apps-script/agencia.js, agencia/).'); process.exit(1); }
console.log('La Agencia de especialistas: cumple.');
