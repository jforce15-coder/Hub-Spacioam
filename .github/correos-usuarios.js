/* Prueba con dobles de los correos de Control de usuarios (login/apps-script/03-auth-endpoint.js). Revisa que:
   1. el correo de acceso lo cambia solo un administrador principal con su sesión, y a los demás se les dice quién lo cambia;
   2. en la hoja entra solo un correo limpio y con forma válida (setEmail, addUser, contador y ayudante de socio);
   3. principal, alternos y secundarios de Mi se comparan igual, y quien ya entraba sigue entrando;
   4. el correo alterno lo ve la propia persona, un administrador principal o el robot; y profile, users y owners dan lo propio y
      lo que la pantalla de cada quien necesita;
   5. la sesión vale solo para la fila con su correo y su user_id, y las que aún no lo traen siguen valiendo;
   6. el conteo para el robot trae solo cantidades y sí/no, y no escribe nada.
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
vm.runInContext(`_verificarSesion = function (t) { var m = /^ses:([^#]+)(?:#(.*))?$/.exec(t); return m ? { e: m[1], exp: Date.now() + 1e6, p: m[2] === undefined ? undefined : { user_id: m[2] }, iat: Date.now() } : null; };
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
caso('profile: el de otra persona no, exista o no', () => [ANA, LUIS, EVA, 'antes@prueba.test', 'nadie@prueba.test'].every(q => [JEFA, 'jefa.dos@prueba.test', 'no.existe@prueba.test'].every(m => { const r = de(q, { action: 'profile', email: m }); return r.error === 'forbidden' && Object.keys(r).join() === 'ok,error'; })));
caso('profile: el propio siempre, completo y con cualquiera de sus correos', () => [[ANA, ANA, 'U2'], [ANA, 'ana.dos@prueba.test', 'U2'], ['ana.dos@prueba.test', ANA, 'U2'], [LUIS, 'luis.mi@prueba.test', 'U3'], [EVA, EVA, 'U4']].every(([q, m, id]) => { const r = de(q, { action: 'profile', email: m }); return r.ok && r.profile.user_id === id && !!r.profile.apps; }));
caso('profile: el propio también con la sesión del correo de antes (mismo user_id)', () => { ctx._verificarSesionAntes = ctx._verificarSesion; ctx._verificarSesion = () => ({ e: 'de.antes@prueba.test', p: { user_id: 'U2' } });
  const a = pedir({ action: 'profile', session: 'x', email: ANA }), b = pedir({ action: 'profile', session: 'x', email: LUIS }); ctx._verificarSesion = () => ({ e: 'de.antes@prueba.test', p: {} }); const c = pedir({ action: 'profile', session: 'x', email: ANA }); ctx._verificarSesion = ctx._verificarSesionAntes;
  return a.ok && a.profile.user_id === 'U2' && b.error === 'forbidden' && c.error === 'forbidden'; });
caso('profile: el administrador principal y el robot, el de cualquiera, y saben si no existe', () => [b => de(JEFA, b), b => pedir(Object.assign({ robot: 'robot' }, b))].every(f => f({ action: 'profile', email: ANA }).profile.nombre === 'Ana' && f({ action: 'profile', email: 'no.existe@prueba.test' }).error === 'no_user'));
caso('la propia persona sí', () => alt(de(ANA, { action: 'profile', email: ANA })) === 'ana.dos@prueba.test');
caso('la propia persona sí, con el correo de la hoja escrito con espacios', () => alt(de('luis@prueba.test', { action: 'profile', email: LUIS })) === 'luis.dos@prueba.test');
caso('un administrador principal sí', () => alt(de(JEFA, { action: 'profile', email: ANA })) === 'ana.dos@prueba.test');
caso('el robot sí', () => alt(pedir({ action: 'profile', email: ANA, robot: 'robot' })) === 'ana.dos@prueba.test');
caso('owners: igual', () => { const v = (s, r) => (s ? de(s, { action: 'owners' }) : pedir({ action: 'owners', robot: r })).owners[0].email_alterno; return v(LUIS) !== '' && v(JEFA) !== '' && v('', 'robot') !== ''; });
D.push(persona({ user_id: 'U6', nombre: 'Rosa', email: 'rosa@prueba.test', estado: 'activo', es_dueno: 'sí', perm_grow: 'dueno' }), persona({ user_id: 'U7', nombre: 'Tito', email: 'tito@prueba.test', estado: 'activo', perm_grow: 'personal_campo' }), persona({ user_id: 'U8', nombre: 'Cata', email: 'cata@prueba.test', estado: 'activo', perm_grow: 'compras_montaje', perm_epi: 'supervisor' }));
{ const ids = r => ((r.users || r.owners || []).map(u => u.user_id)).join(), lista = (q, a, app) => ids(q === 'robot' ? pedir({ action: a, app, robot: 'robot' }) : de(q, { action: a, app }));
  for (const [q, o] of [[JEFA, 'U3,U6'], ['robot', 'U3,U6'], [LUIS, 'U3'], ['rosa@prueba.test', 'U6'], [EVA, ''], ['tito@prueba.test', ''], [ANA, ''], ['antes@prueba.test', '']]) caso('owners para ' + q + ': ' + (o || 'nadie'), () => lista(q, 'owners') === o);
  for (const [q, u] of [[JEFA, 'U1,U4,U6,U7,U8'], [EVA, 'U1,U4,U6,U7,U8'], ['robot', 'U1,U4,U6,U7,U8'], ['tito@prueba.test', 'U1,U4,U7,U8'], ['cata@prueba.test', 'U1,U4,U7,U8'], ['rosa@prueba.test', 'U6'], [ANA, ''], [LUIS, ''], ['antes@prueba.test', '']]) caso('users de Grow para ' + q + ': ' + (u || 'nadie'), () => lista(q, 'users', 'grow') === u);
  caso('users de otra app: el equipo, solo a sí mismo; un administrador, a todos', () => lista(ANA, 'users', 'epi') === 'U2' && lista(LUIS, 'users', 'mi') === 'U3' && lista(EVA, 'users', 'epi') === 'U2,U8');
  caso('users trae lo que Grow usa y solo el permiso de esa app', () => { const u = de(EVA, { action: 'users', app: 'grow' }).users; return u.every(x => Object.keys(x).join() === 'user_id,email,nombre,foto,rol,apps' && Object.keys(x.apps).join() === 'grow' && x.apps.grow === x.rol); });
  caso('sin sesión, ninguna', () => ['users', 'owners', 'profile'].every(a => pedir({ action: a, email: ANA, app: 'grow' }).error === 'session')); }
nuevo();
caso('addUser: igual', () => alt(de(EVA, { action: 'addUser', email: ANA, app: 'grow', rol: 'compras' })) === '' && alt(de(JEFA, { action: 'addUser', email: ANA, app: 'grow', rol: 'compras' })) !== '');
caso('primer ingreso, antes de tener contraseña: no va', () => { const r = pedir({ action: 'login', email: EVA, password: '' }); return r.error === 'needs_password' && alt(r) === '' && r.profile.nombre === 'Eva'; });
caso('al entrar, su propio perfil lo trae', () => alt(ctx._entrarComo(ANA)) === 'ana.dos@prueba.test');
{ const id = vm.runInContext('CONTROL_SHEET_ID', ctx); csv = 'nombre,email,email_alterno,password_hash,perm_mi\nAna,ana@prueba.test,ana.dos@prueba.test,h2,';
  for (const q of ['?tqx=out:csv&sheet=Usuarios', '?tqx=out:csv&tq=select%20*%20limit%201', '?tqx=out:json', '']) {
    pedidas = []; caso('lector de Control de usuarios, la pestaña completa sin esas dos columnas: ' + q, () => { const r = de(JEFA, { action: 'hoja', q: id + '/gviz/tq' + q });
      return r.ok && r.csv.split('\n')[0] === 'nombre,email,perm_mi' && !/ana\.dos|h2/.test(r.csv) && pedidas.length === 1 && /\/gviz\/tq\?tqx=out:csv&sheet=Usuarios&headers=1$/.test(pedidas[0]); });
  } }

/* ── 5 ── La sesión y la fila son de la misma persona: mismo correo y mismo user_id. */
{ const TODO = [{ action: 'users', app: 'grow' }, { action: 'owners' }, { action: 'profile', email: JEFA }, { action: 'profile', email: ANA }, { action: 'setEmail', email: ANA, next: 'nuevo@prueba.test' }, { action: 'setPhoto', email: JEFA, url: 'x' }, { action: 'resetPassword', email: ANA },
    { action: 'addUser', email: ANA, app: 'grow', rol: 'compras' }, { action: 'accesoAyudanteMi', socio_email: LUIS, ayudante_email: 'ayuda@prueba.test', nombre: 'Ayuda' }, { action: 'faceEnroll' }, { action: 'faceOff', llave: 'x' }, { action: 'hoja', q: vm.runInContext('CONTROL_SHEET_ID', ctx) + '/gviz/tq?sheet=Usuarios' }];
  for (const b of TODO) { nuevo(); caso(b.action + ': con el user_id de otra persona no pasa y la hoja no se toca', () => { const r = de(JEFA + '#U9', b); return (!r.ok || !(r.users || r.owners || [1]).length) && !escritos && !pedidas.length; }); }
  nuevo(); caso('verify: con el user_id de otra persona, no; con el suyo, sí', () => pedir({ action: 'verify', session: 'ses:' + JEFA + '#U9' }).error === 'no_user' && pedir({ action: 'verify', session: 'ses:' + JEFA + '#U1' }).profile.user_id === 'U1' && !pedir({ action: 'verify', session: 'ses:' + JEFA + '#U1' }).session);
  for (const [s, m] of [['', 'del formato anterior'], ['#', 'con el user_id vacío']]) { nuevo(); caso('una sesión ' + m + ' sigue valiendo y verify la renueva', () => { const v = pedir({ action: 'verify', session: 'ses:' + JEFA + s }); return v.ok && !!v.session && de(JEFA + s, { action: 'owners' }).owners.length === 1 && de(JEFA + s, { action: 'setPhoto', email: JEFA, url: 'x' }).ok; }); }
  nuevo(); D[1][C('user_id')] = ''; caso('una persona sin user_id en la hoja entra igual, sin renovar cada vez', () => { const v = pedir({ action: 'verify', session: 'ses:' + JEFA + '#' }); return v.ok && !v.session; });
  nuevo(); caso('con el correo alterno también es la misma persona', () => pedir({ action: 'verify', session: 'ses:jefa.dos@prueba.test#U1' }).ok && pedir({ action: 'verify', session: 'ses:jefa.dos@prueba.test#U2' }).error === 'no_user');
  /* Un user_id en más de una fila: además cuenta el correo. Con uno solo, todo sigue igual. */
  const rep = () => { nuevo(); D[4][C('user_id')] = ' U2 '; }, foto = (s, email) => de(s, { action: 'setPhoto', email, url: 'x' }), perfil = (s, email) => de(s, { action: 'profile', email });
  for (const [yo, otra, i, j] of [[ANA, EVA, 2, 4], [EVA, ANA, 4, 2], ['ana.dos@prueba.test', EVA, 2, 4]]) { rep(); caso('user_id repetido, con la sesión de ' + yo + ': perfil, foto, verify, propietarios y Face ID son de su fila', () => { const s = yo + '#U2', mio = D[i][C('email')];
    return perfil(s, mio).profile.email === mio && perfil(s, otra).error === 'forbidden' && foto(s, mio).ok && D[i][C('foto')] === 'x' && foto(s, otra).error === 'session' && D[j][C('foto')] === '' && pedir({ action: 'verify', session: 'ses:' + s }).profile.email === mio
      && de(s, { action: 'owners' }).owners.every(o => o.email === mio) && de(s, { action: 'faceEnroll' }).email === mio; }); }
  rep(); caso('user_id repetido y el correo de antes: entra otra vez', () => { const s = 'de.antes@prueba.test#U2'; return perfil(s, ANA).error === 'forbidden' && perfil(s, EVA).error === 'forbidden' && foto(s, ANA).error === 'session' && !escritos; });
  nuevo(); caso('user_id único y correo recién cambiado: perfil y foto siguen siendo suyos, los de otra persona no', () => { const s = 'de.antes@prueba.test#U2'; return perfil(s, ANA).ok && foto(s, ANA).ok && perfil(s, EVA).error === 'forbidden' && foto(s, EVA).error === 'session'; });
  rep(); caso('user_id repetido: quien cambia su propio correo recibe su sesión', () => { D[2][C('perm_grow')] = 'admin_principal'; const r = de(ANA + '#U2', { action: 'setEmail', email: ANA, next: 'nuevo@prueba.test' }); return r.ok && r.session === 'ses:nuevo@prueba.test' && perfil('nuevo@prueba.test#U2', 'nuevo@prueba.test').ok && perfil('nuevo@prueba.test#U2', EVA).ok; });
  nuevo(); D[2][C('user_id')] = D[4][C('user_id')] = ''; caso('user_id vacío en dos filas: cada quien por su correo', () => [ANA, ANA + '#'].every(s => perfil(s, ANA).ok && foto(s, ANA).ok && perfil(s, EVA).error === 'forbidden' && foto(s, EVA).error === 'session'));
  caso('a la persona de una sesión se la busca en un solo lugar (_filaSesion)', () => SRC.split('\n').filter(l => /_findRow\(\s*(s|ses|sesAyu)\b/.test(l)).length === 1); }

/* ── 6 ── El conteo para el robot. */
nuevo();
caso('conteo: sin la llave del robot, nada', () => pedir({ action: 'diagCorreos', session: 'ses:' + JEFA }).error === 'token');
caso('conteo: hoja en orden', () => { const c = pedir({ action: 'diagCorreos', robot: 'robot' }).correos; return c.filas === 5 && c.administradores === 3 && c.administradores_con_alterno === 2 && c.correos_de_administradores_sin_fila === 3 && c.user_id_repetidos === 0 && c.user_id_vacios === 0 && c.hay_que_revisar === false; });
nuevo(); D[4][C('user_id')] = ' U2'; D[3][C('user_id')] = ''; caso('conteo: user_id repetidos y vacíos', () => { const c = pedir({ action: 'diagCorreos', robot: 'robot' }).correos; return c.user_id_repetidos === 1 && c.user_id_vacios === 1 && c.hay_que_revisar === true; });
nuevo();
D.push(persona({ nombre: 'X', email: 'JEFA.dos@prueba.test' }), persona({ nombre: 'Y', email: 'ana@ prueba.test' }), persona({ nombre: 'Z', email: 'malo', email_alterno: 'ana.dos@prueba.test, roto' }), persona({ nombre: 'W' }), persona({}));
F['2:' + C('email')] = '=A1';
caso('conteo: encuentra lo que hay que revisar', () => { const c = pedir({ action: 'diagCorreos', robot: 'robot' }).correos;
  return c.filas === 9 && c.sin_correo === 1 && c.principal_es_alterno_de_otra === 1 && c.principales_repetidos === 1 && c.alternos_repetidos === 1 && c.con_formula === 1 && c.principales_mal_formados === 1 && c.alternos_mal_formados === 1
    && c.correos_de_administradores_sin_fila === 2 && c.hay_que_revisar === true; });
caso('conteo: solo cantidades y sí/no, y no escribe', () => { const r = pedir({ action: 'diagCorreos', robot: 'robot' }); return Object.keys(r).join() === 'ok,correos' && Object.values(r.correos).every(v => typeof v === 'number' || typeof v === 'boolean') && !escritos; });
process.exit(fallo);
