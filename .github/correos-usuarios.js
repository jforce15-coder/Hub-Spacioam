/* Prueba con dobles de los correos de Control de usuarios (login/apps-script/03-auth-endpoint.js). Revisa que:
   1. el correo de acceso lo cambia solo un administrador principal con su sesión, y a los demás se les dice quién lo cambia;
   2. en la hoja entra solo un correo limpio y con forma válida (setEmail, addUser, contador y ayudante de socio);
   3. principal, alternos y secundarios de Mi se comparan igual, y quien ya entraba sigue entrando;
   4. el correo alterno lo ve la propia persona, un administrador principal o el robot;
   5. el conteo para el robot trae solo cantidades y sí/no, y no escribe nada.
   node .github/correos-usuarios.js [carpeta login/apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'login', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const caso = (m, f) => { let r; try { r = f(); } catch (e) { r = false; m += ' (' + e.message + ')'; } ok(r, m); };
const CAB = ['user_id', 'nombre', 'email', 'email_alterno', 'estado', 'es_dueno', 'es_socio', 'perm_mi', 'perm_epi', 'perm_grow', 'perm_hola', 'password_hash', 'foto', 'actualizado'];
const C = k => CAB.indexOf(k);
const persona = o => CAB.map(k => o[k] === undefined ? '' : o[k]);
const BASE = () => [CAB.slice(),
  persona({ user_id: 'U1', nombre: 'Jefa', email: 'jefa@prueba.test', email_alterno: 'jefa.dos@prueba.test; jefa.tres@prueba.test', estado: 'activo', perm_mi: 'admin_principal', perm_grow: 'admin_principal', password_hash: 'h1' }),
  persona({ user_id: 'U2', nombre: 'Ana', email: 'ana@prueba.test', email_alterno: 'ana.dos@prueba.test', estado: 'activo', perm_epi: 'supervisor', password_hash: 'h2' }),
  persona({ user_id: 'U3', nombre: 'Luis', email: ' Luis @Prueba.test', email_alterno: 'luis.dos@prueba.test', estado: 'activo', es_dueno: 'sí', es_socio: 'sí', perm_mi: 'socio', password_hash: 'h3' }),
  persona({ user_id: 'U4', nombre: 'Eva', email: 'eva@prueba.test', email_alterno: 'eva.dos@prueba.test', estado: 'activo', perm_grow: 'admin_secundario', password_hash: '' }),
  persona({ user_id: 'U5', nombre: 'Antes', email: 'antes@prueba.test', estado: 'suspendido', perm_mi: 'admin_principal', password_hash: 'h5' })];
let D = BASE(), F = {}, escritos = 0, pedidas = [], borradas = [], csv = '';
const SETUP = [['property_id', 'property_name', 'Usuario ID', 'User email', 'secondary user email'], ['P1', 'Casa 1', 'Socio_1', 'luis@prueba.test', 'luis.mi@prueba.test']];
const hojaDe = datos => ({
  getDataRange: () => ({ getValues: () => datos().map(r => r.slice()), getDisplayValues: () => datos().map(r => r.map(String)), getFormulas: () => datos().map((r, i) => r.map((_, c) => F[i + ':' + c] || '')) }),
  getLastColumn: () => datos()[0].length, getLastRow: () => datos().length,
  appendRow: r => { escritos++; datos().push(r.slice()); },
  getRange: (f, c, nf, nc) => ({ setValue: v => { escritos++; datos()[f - 1][c - 1] = v; }, getValues: () => datos().slice(f - 1, f - 1 + (nf || 1)).map(r => r.slice(c - 1, c - 1 + (nc || 1))) }) });
const usuarios = hojaDe(() => D), setup = hojaDe(() => SETUP);
let uuid = 0;
const ctx = {
  console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, Error, Buffer, isNaN, parseInt,
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty() {}, deleteProperty: k => { borradas.push(k); } }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) },
  ScriptApp: { getOAuthToken: () => 'x' },
  UrlFetchApp: { fetch: u => { pedidas.push(u); return { getResponseCode: () => 200, getContentText: () => csv }; } },
  Utilities: { getUuid: () => ('0000000' + (++uuid * 7919).toString(16)).slice(-8) + '-a1b2-c3d4-e5f6-0123456789ab', formatDate: () => '2026-12-27', DigestAlgorithm: {}, Charset: {},
    computeDigest: () => [1, 2, 3], base64EncodeWebSafe: () => 'clave', parseCsv: t => t.split('\n').map(l => l.split(',')) },
  SpreadsheetApp: { flush() {}, openById: () => ({ getSheetByName: n => n === 'Usuarios' ? usuarios : setup }) }
};
vm.createContext(ctx);
const SRC = fs.readFileSync(path.join(DIR, '03-auth-endpoint.js'), 'utf8');
vm.runInContext(SRC, ctx, { filename: '03-auth-endpoint.js' });
/* Dobles de lo que no se prueba aquí: la firma (la sesión de prueba es «ses:<correo>») y la llave del robot. */
vm.runInContext(`_verificarSesion = function (t) { var m = /^ses:(.+)$/.exec(t); return m ? { e: m[1], exp: Date.now() + 1e6 } : null; };
  _diagLector = function (t) { return t === 'robot' ? { ok: true, errores: [] } : { ok: false, error: 'token' }; };
  _firmarSesion = function (p) { return 'ses:' + p.email; };`, ctx);
const LLAVE = /var AUTH_TOKEN = [^\n]*\|\| '([^']+)'/.exec(SRC)[1];
const pedir = b => ctx._handle({ postData: { contents: JSON.stringify(Object.assign({ token: LLAVE }, b)) } });
const de = (correo, b) => pedir(Object.assign({ session: 'ses:' + correo }, b));
const nuevo = () => { D = BASE(); F = {}; escritos = 0; pedidas = []; borradas = []; };
const JEFA = 'jefa@prueba.test', ANA = 'ana@prueba.test', EVA = 'eva@prueba.test', LUIS = 'luis@prueba.test';

/* ── 1 ── Quién cambia el correo de acceso. */
for (const [quien, m] of [[ANA, 'equipo'], [LUIS, 'socio'], [EVA, 'administrador secundario'], ['antes@prueba.test', 'administrador suspendido']]) {
  nuevo(); caso(m + ': no cambia su propio correo, se le dice que lo hace un administrador y la hoja no se toca', () => {
    const r = de(quien, { action: 'setEmail', email: quien, next: 'nuevo@prueba.test' });
    return r.ok === false && r.error === 'forbidden' && /administrador/.test(r.message) && !escritos; });
}
nuevo(); caso('sin sesión: «session», también con la llave de las apps', () => pedir({ action: 'setEmail', email: ANA, next: 'nuevo@prueba.test' }).error === 'session' && !escritos);
nuevo(); caso('el administrador principal sí lo cambia, y la persona entra con el nuevo', () => {
  const r = de(JEFA, { action: 'setEmail', email: ANA, next: '  Nuevo@Prueba.test ' });
  return r.ok === true && D[2][C('email')] === 'nuevo@prueba.test' && ctx._entrarComo('nuevo@prueba.test').ok && !ctx._entrarComo(ANA).ok; });
caso('y Face ID se activa de nuevo con el correo nuevo', () => borradas.includes('face_' + ANA) && borradas.includes('face_nuevo@prueba.test'));

/* ── 2 ── Qué correo entra en la hoja. */
const MALOS = ['', 'sin-arroba', 'a@b', 'uno@prueba.test, dos@prueba.test', 'uno@prueba.test;dos@prueba.test', 'uno@prueba.test dos@prueba.test', '=A1&"@prueba.test"', '+uno@prueba.test',
  '-uno@prueba.test', '@prueba.test', "'uno@prueba.test", 'uno@@prueba.test', 'uno@prueba..test', 'uno\u200b@prueba.test', '<b>uno@prueba.test'];
for (const x of MALOS) {
  nuevo(); caso('no entra como correo: ' + JSON.stringify(x), () => de(JEFA, { action: 'setEmail', email: ANA, next: x }).error === 'bad_email'
    && de(JEFA, { action: 'addUser', email: x, nombre: 'Persona', app: 'grow', rol: 'compras' }).error === 'bad_email'
    && ctx._crearContador('robot', x, [], 'Conta', true).error === 'bad_email' && ctx._accesoAyudanteMi(LUIS, x, 'Ayuda', true).error === 'bad_email' && !escritos);
}
for (const x of [' jefa@prueba.test', 'JEFA.DOS@prueba.test', ' jefa.dos @prueba.test', 'jefa.tres@prueba.test\t', 'luis@prueba.test', ' luis.mi@prueba.test']) {
  nuevo(); caso('ya es de otra persona: ' + JSON.stringify(x), () => de(JEFA, { action: 'setEmail', email: ANA, next: x }).error === 'email_taken' && !escritos);
}
nuevo(); caso('addUser guarda el correo limpio y el nombre como texto', () => { const r = de(EVA, { action: 'addUser', email: ' Nueva.Persona+1@Prueba.test ', nombre: '=Nueva Persona', app: 'grow', rol: 'compras' });
  const f = D[D.length - 1]; return r.ok && r.created && f[C('email')] === 'nueva.persona+1@prueba.test' && f[C('nombre')] === 'Nueva Persona'; });
nuevo(); caso('addUser con un correo que ya existe no crea otra fila', () => de(EVA, { action: 'addUser', email: ' ana.dos @prueba.test', nombre: 'Ana', app: 'grow', rol: 'compras' }).created === false && D.length === BASE().length);
nuevo(); caso('el contador guarda solo alternos válidos', () => ctx._crearContador('robot', 'conta@prueba.test', [' Conta.Dos@prueba.test', '=x@prueba.test', 'conta@prueba.test'], '', true).ok && D[D.length - 1][C('email_alterno')] === 'conta.dos@prueba.test');
nuevo(); caso('la foto se guarda como texto', () => { de(ANA, { action: 'setPhoto', email: ANA, url: ' =A1' }); const a = D[2][C('foto')]; de(ANA, { action: 'setPhoto', email: ANA, url: 'data:image/jpeg;base64,/9j/+=' });
  return a === 'A1' && D[2][C('foto')] === 'data:image/jpeg;base64,/9j/+='; });

/* ── 3 ── Buscar a una persona por cualquiera de sus correos. */
nuevo();
for (const [x, i] of [[JEFA, 1], [' JEFA@prueba.test ', 1], ['jefa.dos@prueba.test', 1], ['Jefa.Tres@prueba.test', 1], [' jefa.dos@prueba.test', 1], ['jefa. dos@prueba.test', 1], [LUIS, 3], ['luis.dos@prueba.test', 3],
  ['luis.mi@prueba.test', 3], [' Luis.Mi@prueba.test', 3], ['nadie@prueba.test', 0], ['', 0], [' ', 0]])
  caso('buscar ' + JSON.stringify(x) + ': ' + (i ? 'fila ' + i : 'nadie'), () => { const f = ctx._findRow(x); return i ? !!f && f.i === i : f === null; });
D[4][C('email_alterno')] = ANA; caso('el principal siempre gana sobre el alterno de otra fila', () => ctx._findRow(ANA).i === 2);
nuevo(); D[4][C('email')] = ''; caso('una fila sin correo no es de nadie', () => ctx._findRow('') === null);

/* ── 4 ── Quién ve el correo alterno. */
nuevo();
const alt = r => r.profile.email_alterno;
caso('otra persona no lo ve en profile, y lo demás sigue igual', () => { const r = de(ANA, { action: 'profile', email: JEFA }); return r.ok && alt(r) === '' && r.profile.nombre === 'Jefa' && r.profile.apps.mi === 'admin_principal'; });
caso('un administrador secundario tampoco', () => alt(de(EVA, { action: 'profile', email: JEFA })) === '');
caso('la propia persona sí', () => alt(de(ANA, { action: 'profile', email: ANA })) === 'ana.dos@prueba.test');
caso('la propia persona sí, con el correo de la hoja escrito con espacios', () => alt(de('luis@prueba.test', { action: 'profile', email: LUIS })) === 'luis.dos@prueba.test');
caso('un administrador principal sí', () => alt(de(JEFA, { action: 'profile', email: ANA })) === 'ana.dos@prueba.test');
caso('el robot sí', () => alt(pedir({ action: 'profile', email: ANA, robot: 'robot' })) === 'ana.dos@prueba.test');
caso('owners: igual', () => { const v = (s, r) => (s ? de(s, { action: 'owners' }) : pedir({ action: 'owners', robot: r })).owners[0].email_alterno; return v(ANA) === '' && v(LUIS) !== '' && v(JEFA) !== '' && v('', 'robot') !== ''; });
caso('addUser: igual', () => alt(de(EVA, { action: 'addUser', email: ANA, app: 'grow', rol: 'compras' })) === '' && alt(de(JEFA, { action: 'addUser', email: ANA, app: 'grow', rol: 'compras' })) !== '');
caso('primer ingreso, antes de tener contraseña: no va', () => { const r = pedir({ action: 'login', email: EVA, password: '' }); return r.error === 'needs_password' && alt(r) === '' && r.profile.nombre === 'Eva'; });
caso('al entrar, su propio perfil lo trae', () => alt(ctx._entrarComo(ANA)) === 'ana.dos@prueba.test');
{ const id = vm.runInContext('CONTROL_SHEET_ID', ctx); csv = 'nombre,email,email_alterno,password_hash,perm_mi\nAna,ana@prueba.test,ana.dos@prueba.test,h2,';
  for (const q of ['?tqx=out:csv&sheet=Usuarios', '?tqx=out:csv&tq=select%20*%20limit%201', '?tqx=out:json', '']) {
    pedidas = []; caso('lector de Control de usuarios, la pestaña completa sin esas dos columnas: ' + q, () => { const r = de(JEFA, { action: 'hoja', q: id + '/gviz/tq' + q });
      return r.ok && r.csv.split('\n')[0] === 'nombre,email,perm_mi' && !/ana\.dos|h2/.test(r.csv) && pedidas.length === 1 && /\/gviz\/tq\?tqx=out:csv&sheet=Usuarios&headers=1$/.test(pedidas[0]); });
  } }

/* ── 5 ── El conteo para el robot. */
nuevo();
caso('conteo: sin la llave del robot, nada', () => pedir({ action: 'diagCorreos', session: 'ses:' + JEFA }).error === 'token');
caso('conteo: hoja en orden', () => { const c = pedir({ action: 'diagCorreos', robot: 'robot' }).correos; return c.filas === 5 && c.administradores === 3 && c.administradores_con_alterno === 2 && c.correos_de_administradores_sin_fila === 3 && c.hay_que_revisar === false; });
D.push(persona({ nombre: 'X', email: 'JEFA.dos@prueba.test' }), persona({ nombre: 'Y', email: 'ana@ prueba.test' }), persona({ nombre: 'Z', email: 'malo', email_alterno: 'ana.dos@prueba.test, roto' }), persona({ nombre: 'W' }), persona({}));
F['2:' + C('email')] = '=A1';
caso('conteo: encuentra lo que hay que revisar', () => { const c = pedir({ action: 'diagCorreos', robot: 'robot' }).correos;
  return c.filas === 9 && c.sin_correo === 1 && c.principal_es_alterno_de_otra === 1 && c.principales_repetidos === 1 && c.alternos_repetidos === 1 && c.con_formula === 1 && c.principales_mal_formados === 1 && c.alternos_mal_formados === 1
    && c.correos_de_administradores_sin_fila === 2 && c.hay_que_revisar === true; });
caso('conteo: solo cantidades y sí/no, y no escribe', () => { const r = pedir({ action: 'diagCorreos', robot: 'robot' }); return Object.keys(r).join() === 'ok,correos' && Object.values(r.correos).every(v => typeof v === 'number' || typeof v === 'boolean') && !escritos; });
process.exit(fallo);
