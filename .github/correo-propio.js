/* Cambiar el propio correo sin salir, con dobles y sin red: el login (login/apps-script/03-auth-endpoint.js) devuelve una sesión
   nueva solo a quien cambió el suyo, y js/sa-sesion.js la guarda solo si la sesión del navegador sigue siendo la que lo pidió.
   Y el lector de hojas: «hoja_no_permitida» ni se repite ni va directo.
   node .github/correo-propio.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.resolve(process.argv[2] || path.join(__dirname, '..'));
let fallo = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '::error::') + m); if (!c) fallo = 1; };
/* ── 1 ── El login. */
const CAB = ['user_id', 'nombre', 'email', 'email_alterno', 'estado', 'perm_mi', 'perm_epi', 'password_hash', 'foto', 'actualizado'];
let D; const nuevo = () => { D = [CAB, ['U1', 'Jefa', 'jefa@prueba.test', 'jefa.dos@prueba.test', 'activo', 'admin_principal', '', 'h1', '', ''], ['U2', 'Ana', 'ana@prueba.test', '', 'activo', '', 'supervisor', 'h2', '', ''], ['U3', 'Eva', 'eva@prueba.test', '', 'activo', 'admin_principal', '', 'h3', '', '']].map(f => f.slice()); };
const hoja = { getDataRange: () => ({ getValues: () => D.map(f => f.slice()) }), getRange: (f, c) => ({ setValue: v => { D[f - 1][c - 1] = v; } }) };
const cx = vm.createContext({ console: { log() {}, warn() {}, error() {} }, PropertiesService: { getScriptProperties: () => ({ getProperty: k => k === 'SESSION_SECRET' ? 'x' : null, setProperty() {}, deleteProperty() {} }) }, CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) },
  Utilities: { formatDate: () => '2026-12-27', newBlob: b => ({ getBytes: () => Buffer.from(b), getDataAsString: () => Buffer.from(b).toString('utf8') }), base64EncodeWebSafe: b => Buffer.from(b).toString('base64url'), base64DecodeWebSafe: t => Buffer.from(t, 'base64url'), computeHmacSha256Signature: (t, k) => require('crypto').createHmac('sha256', k).update(t).digest() },
  SpreadsheetApp: { flush() {}, openById: () => ({ getSheetByName: () => hoja }) } });
vm.runInContext(fs.readFileSync(path.join(RAIZ, 'login/apps-script/03-auth-endpoint.js'), 'utf8') + '\n_alternosMi = function () { return {}; };', cx);
const pedir = b => cx._handle({ postData: { contents: JSON.stringify(Object.assign({ token: vm.runInContext('AUTH_TOKEN', cx) }, b)) } });
const sesion = correo => cx._entrarComo(correo).session, JEFA = 'jefa@prueba.test', NUEVO = 'nuevo@prueba.test';
nuevo(); let s = sesion(JEFA), r = pedir({ action: 'setEmail', session: s, email: JEFA, next: ' Nuevo@prueba.test' }), v = r.session && pedir({ action: 'verify', session: r.session });
ok(r.ok && v && v.ok && v.profile.user_id === 'U1' && v.profile.email === NUEVO && v.profile.apps.mi === 'admin_principal', 'login: quien cambia su propio correo recibe una sesión que vale, con el nuevo');
ok(r.session && !('password_hash' in cx._verificarSesion(r.session).p) && cx._verificarSesion(r.session).e === NUEVO, 'login: la sesión lleva lo mismo que al entrar');
nuevo(); r = pedir({ action: 'setEmail', session: sesion(JEFA), email: 'jefa.dos@prueba.test', next: NUEVO }); ok(r.ok && !!r.session && D[1][2] === NUEVO, 'login: también si se nombra con su correo alterno');
for (const otra of ['ana@prueba.test', 'eva@prueba.test']) { nuevo(); r = pedir({ action: 'setEmail', session: sesion(JEFA), email: otra, next: NUEVO }); ok(r.ok && Object.keys(r).join() === 'ok', 'login: al cambiar el correo de otra persona no va ninguna sesión'); }
nuevo(); s = sesion(JEFA); ok([{ session: sesion('ana@prueba.test'), email: 'ana@prueba.test', next: NUEVO }, { session: s, email: JEFA, next: 'malo' }, { session: s, email: JEFA, next: 'ana@prueba.test' }, { session: s + 'x', email: JEFA, next: NUEVO }, { email: JEFA, next: NUEVO }].every(b => { const x = pedir(Object.assign({ action: 'setEmail' }, b)); return !x.ok && !x.session; }) && D[1][2] === JEFA, 'login: si no se cambió, no va ninguna sesión');
/* ── 2 ── El navegador. */
const LOGIN = /var LOGIN = '([^']+)'/.exec(fs.readFileSync(path.join(RAIZ, 'js/sa-sesion.js'), 'utf8'))[1];
async function navegador(accion, resp, o = {}) {
  const datos = { sa_auth: 'mia' }, ls = { getItem: k => k in datos ? datos[k] : null, setItem: (k, x) => { datos[k] = String(x); }, removeItem: k => { delete datos[k]; } };
  const w = { console, JSON, Date, Promise, Object, String, Response, setTimeout() {}, setInterval() {}, clearInterval() {}, localStorage: ls, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, document: { cookie: '', addEventListener() {}, documentElement: {}, querySelectorAll: () => [], createElement: () => ({}), head: { appendChild() {} } },
    location: { hostname: 'localhost', host: 'localhost', protocol: 'http:', pathname: '/', search: '' }, navigator: {}, addEventListener() {}, dispatchEvent() {},
    fetch: async (u, i) => { w.mando = JSON.parse(i.body).session; if (o.antes) o.antes(datos, w.document); return new Response(JSON.stringify(resp), { status: 200 }); } };
  w.window = w; vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'js/sa-sesion.js'), 'utf8'), w, { filename: 'sa-sesion.js' });
  w.document.cookie = '';
  await w.fetch('https://script.google.com/macros/s/' + (o.otro ? 'OTRO' : LOGIN) + '/exec', { method: 'POST', body: JSON.stringify({ action: accion }) });
  return { queda: datos.sa_auth || '', mando: w.mando };
}
async function lectura(error) {
  const datos = { sa_auth: 'mia' }, v = { lector: 0, directo: 0, lanzo: false };
  const w = { console: { warn() {}, log() {} }, JSON, Date, Promise, Object, String, Response, Blob, Error, Event: function () {}, setTimeout: f => { setImmediate(f); }, setInterval() {}, clearInterval() {}, localStorage: { getItem: k => k in datos ? datos[k] : null, setItem: (k, x) => { datos[k] = String(x); }, removeItem: k => { delete datos[k]; } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, document: { cookie: '', addEventListener() {}, documentElement: {}, querySelectorAll: () => [], createElement: () => ({}), head: { appendChild() {} } }, location: { hostname: 'localhost', host: 'localhost', protocol: 'http:', pathname: '/', search: '' }, navigator: {}, addEventListener() {}, dispatchEvent() {},
    fetch: async (u, i) => { if (/docs\.google/.test(u)) { v.directo++; return new Response('a'); } if (JSON.parse(i.body).action === 'hoja') v.lector++; return new Response(JSON.stringify({ ok: false, error })); } };
  w.window = w; vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'js/sa-sesion.js'), 'utf8'), w, { filename: 'sa-sesion.js' });
  try { await w.fetch('https://docs.google.com/spreadsheets/d/' + 'x'.repeat(44) + '/gviz/tq?tqx=out:csv&sheet=Uno'); } catch (e) { v.lanzo = true; }
  return v;
}
(async () => {
  let n = await navegador('setEmail', { ok: true, session: 'nueva' }); ok(n.mando === 'mia' && n.queda === 'nueva', 'navegador: guarda la sesión nueva al cambiar el propio correo');
  n = await navegador('setEmail', { ok: true }); ok(n.queda === 'mia', 'navegador: si no viene sesión, se queda la de siempre');
  n = await navegador('setEmail', { ok: false, error: 'forbidden', session: 'nueva' }); ok(n.queda === 'mia', 'navegador: si el login dijo que no, tampoco cambia');
  for (const [f, m] of [[(d, doc) => { delete d.sa_auth; doc.cookie = ''; }, 'salió'], [(d, doc) => { d.sa_auth = 'otra'; doc.cookie = ''; }, 'entró otra persona']]) { n = await navegador('setEmail', { ok: true, session: 'nueva' }, { antes: f }); ok(n.queda !== 'nueva', 'navegador: si mientras tanto ' + m + ', no se guarda'); }
  n = await navegador('setEmail', { ok: true, session: 'nueva' }, { otro: true }); ok(n.queda === 'mia', 'navegador: solo vale la del login');
  n = await navegador('profile', { ok: true, session: 'nueva' }); ok(n.queda === 'mia', 'navegador: las demás acciones no la cambian');
  /* ── 3 ── El lector de hojas: «hoja_no_permitida» termina ahí; lo demás, como siempre. */
  for (const [error, pedidos, directo] of [['hoja_no_permitida', 1, 0], ['google_500', 2, 1], ['session', 1, 0]]) {
    const v = await lectura(error); ok(v.lector === pedidos && v.directo === directo && v.lanzo === (error !== 'google_500'), 'lector con «' + error + '»: ' + pedidos + ' pedido(s) y ' + (directo ? 'va' : 'no va') + ' directo'); }
  process.exit(fallo);
})();
