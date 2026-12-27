/* Prueba con dobles del lector de hojas y del límite de intentos del login (login/apps-script/03-auth-endpoint.js).
   node .github/lector-hojas.js [carpeta login/apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'login', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const caso = (m, f) => { let r; try { r = f(); } catch (e) { r = false; m += ' (' + e.message + ')'; } ok(r, m); };
const cab = ['nombre', 'email', 'email_alterno', 'telefono', 'estado', 'perm_mi', 'perm_epi', 'perm_grow', 'perm_hola', 'password_hash', 'actualizado'];
const fila = o => cab.map(k => o[k] || '');
let U, cache = {}, pedidas = [], csv = '', codigo = 200, pestanas = {};
const nuevo = () => { cache = {}; pedidas = []; csv = ''; codigo = 200; pestanas = {}; U = [cab,
  fila({ nombre: 'Jefa', email: 'jefa@prueba.test', email_alterno: 'jefa.dos@prueba.test', telefono: '1', estado: 'activo', perm_mi: 'admin_principal', password_hash: 'h1' }),
  fila({ nombre: 'Eva', email: 'eva@prueba.test', estado: 'activo', perm_epi: 'admin_secundario', password_hash: 'h2' }),
  fila({ nombre: 'Ana', email: 'ana@prueba.test', estado: 'activo', perm_epi: 'tecnico_limpieza', password_hash: 'h3' }),
  fila({ nombre: 'Luis', email: 'luis@prueba.test', estado: 'activo', perm_mi: 'socio', password_hash: 'h4' }),
  fila({ nombre: 'Antes', email: 'antes@prueba.test', estado: 'suspendido', perm_mi: 'admin_principal', password_hash: 'h5' })]; };
const hoja = f => ({ getDataRange: () => ({ getValues: () => f().map(r => r.slice()), getDisplayValues: () => f().map(r => r.map(String)) }), getSheetId: () => 7 });
const ctx = {
  console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, Error, Buffer, isNaN, parseInt, decodeURIComponent, encodeURIComponent,
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty() {}, deleteProperty() {} }) },
  CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
  ScriptApp: { getOAuthToken: () => 'x' },
  UrlFetchApp: { fetch: u => { pedidas.push(u); return { getResponseCode: () => codigo, getContentText: () => csv }; } },
  Utilities: { getUuid: () => 'u', DigestAlgorithm: {}, Charset: {}, computeDigest: (a, s) => String(s), base64EncodeWebSafe: s => require('crypto').createHash('sha256').update(s).digest('hex'),
    parseCsv: t => t.split('\n').map(l => l.split(',').map(c => c.replace(/^"|"$/g, ''))) },
  SpreadsheetApp: { openById: id => ({ getSheetByName: n => n === 'Usuarios' ? hoja(() => U) : pestanas[n] ? hoja(() => pestanas[n]) : null, getSheets: () => [hoja(() => U)] }) }
};
vm.createContext(ctx);
const SRC = fs.readFileSync(path.join(DIR, '03-auth-endpoint.js'), 'utf8');
vm.runInContext(SRC, ctx, { filename: '03-auth-endpoint.js' });
vm.runInContext("_verificarSesion = function (t) { var m = /^ses:(.+)$/.exec(t); return m ? { e: m[1], exp: Date.now() + 1e6 } : null; }; _alternosMi = function () { return {}; }; _claveOk = function (h, c) { return h === c; };", ctx);
const LLAVE = /var AUTH_TOKEN = [^\n]*\|\| '([^']+)'/.exec(SRC)[1];
const pedir = b => ctx._handle({ postData: { contents: JSON.stringify(Object.assign({ token: LLAVE }, b)) } });
const leer = (quien, id, q) => pedir({ action: 'hoja', session: quien && 'ses:' + quien, q: id + '/gviz/tq' + q });
const JEFA = 'jefa@prueba.test', EVA = 'eva@prueba.test', ANA = 'ana@prueba.test', LUIS = 'luis@prueba.test';

/* ── 1 ── Hojas de la lista y límite de intentos. */
nuevo();
caso('una hoja fuera de la lista no se lee', () => leer(JEFA, '11V5EoY84H8tDQ6DvZ9jqtIcoBarY7EODqueNmNr71iM', '?tqx=out:csv').error === 'hoja_no_permitida' && !pedidas.length);
caso('el diagnóstico muestra las mismas hojas que la lista', () => { const h = fs.readFileSync(path.join(__dirname, '..', 'diagnostico.html'), 'utf8'), ids = (h.match(/'[A-Za-z0-9_-]{44}'/g) || []).map(x => x.slice(1, -1)).sort();
  return ids.join() === vm.runInContext('Object.keys(HOJAS_PERMITIDAS)', ctx).sort().join(); });
nuevo(); caso('límite de intentos: el mismo correo cuenta igual con espacios o mayúsculas', () => {
  for (const x of [ANA, ' ' + ANA, 'ana @prueba.test', 'ANA@prueba.test', ANA + '\t']) if (pedir({ action: 'login', email: x, password: 'no' }).error !== 'bad_pass') return false;
  return [ANA, '  ' + ANA, 'a na@prueba.test'].every(x => pedir({ action: 'login', email: x, password: 'h3' }).error === 'too_many') && pedir({ action: 'login', email: EVA, password: 'no' }).error === 'bad_pass'; });
process.exit(fallo);
