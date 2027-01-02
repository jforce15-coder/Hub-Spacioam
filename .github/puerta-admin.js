/* Puerta de administradores (apps-script/puertaadmin.js; Juan, 27-dic-2026: «Sí, publícala»).
   Sin red ni Google; todos los correos son inventados. Comprueba:
   1. hubApi_ llama a la puerta justo después de comprobar la sesión y antes de cualquier acción (y una sola vez).
   2. Administrador por su perfil firmado (admin_principal, admin, admin_secundario, admin2 en cualquier app) o por
      Control de usuarios (correo o alterno). Técnico, socio, familia o sin rol: no.
   3. Una sesión que no es de administrador se rechaza con «admin» en cualquier acción que no sea de invitados.
   4. La lista de invitados es la de las Decisiones 122 y 123 más las de siempre.
   5. Corridas de verdad con hubApi_, esas acciones le dicen que no a quien no le toca, sin escribir nada, y sí a quien le toca.
   6. El apagado de emergencia, con el robot puerta_admin: solo quita la comprobación de administrador y vale aunque esa
      comprobación falle. Toda acción pide sesión, también con la puerta apagada; la reunión sigue con su llave, también
      con el modo «solo con sesión»; el medidor de la llave del cliente se marca después de la puerta; y Ajustes dice
      cuando está apagada.
   7. De quién es la sesión: una sola regla (hubFichasDe_) para la voz, el chat, los enlaces, el estudio y el Hub chico.
   Decisión 222 (docs/decisiones/222-una-sola-puerta-de-administradores.md)
     node .github/puerta-admin.js [raíz del repo] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = process.argv.slice(2).filter(a => !/^--/.test(a))[0] || path.join(__dirname, '..'), DIR = path.join(RAIZ, 'apps-script');
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
let fallos = 0;
const ok = (c, m) => { if (c) console.log('✓ ' + m); else { fallos++; console.log('::error::✗ ' + m); } };

/* 1. El cableado en hubApi_. */
const cod_ = leer('Código.js'), ini = cod_.indexOf('function hubApi_(body) {'), fin = cod_.indexOf('\n}\n', ini);
const hub = cod_.slice(ini, fin);
const iSes = hub.indexOf("if (ses) marcaAcceso_('HUB_ULTIMA_SESION')"), iPuerta = hub.indexOf('hubPuertaAdmin_(ses, body)'), iSwitch = hub.indexOf('switch (body.action)'), iLlave = hub.indexOf("marcaAcceso_('HUB_ULTIMA_LLAVE')");
ok(ini >= 0 && iPuerta > iSes && iSes > 0, 'hubApi_ llama a la puerta después de comprobar la sesión');
ok(iLlave > iPuerta && iLlave < iSwitch && hub.split("'HUB_ULTIMA_LLAVE'").length === 2, 'el medidor de la llave del cliente se marca una vez, después de la puerta');
ok(iPuerta > 0 && iPuerta < iSwitch && iPuerta < hub.indexOf('hubApiPrivado_('), 'la puerta va antes de lo privado y de cualquier acción');
ok(hub.split('hubPuertaAdmin_(').length === 2, 'una sola puerta en hubApi_');
ok(/if \(puertaNo\) return json_\(puertaNo\)/.test(hub), 'si la puerta dice que no, hubApi_ responde eso y no sigue');

/* 2 · 3 · 5. La regla, con dobles. */
function mundo(props, admins) {
  const c = { console: { log() {}, info() {}, error() {}, warn: (...a) => c.__avisos.push(a.join(' ')) }, __avisos: [] };
  vm.createContext(c);
  c.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null) }) };
  c.adminsOp_ = () => { if (admins === 'roto') throw new Error('hoja'); return admins; };
  vm.runInContext(leer('puertaadmin.js'), c, { filename: 'puertaadmin.js' });
  return c;
}
const ADM = [{ email: 'principal@ejemplo.test', alternos: ['otro@ejemplo.test'], principal: true }, { email: 'equipo@ejemplo.test', alternos: [] }];
const m = mundo({}, ADM);
const si = [
  [{ email: 'x1@ejemplo.test', apps: { hub: 'admin_principal' } }, 'perfil: admin_principal en el Hub'],
  [{ email: 'x2@ejemplo.test', apps: { epi: 'admin_secundario', hub: 'tecnico' } }, 'perfil: admin_secundario en otra app'],
  [{ email: 'x3@ejemplo.test', apps: { mi: ' Admin ' } }, 'perfil: admin con espacios y mayúsculas'],
  [{ email: 'x4@ejemplo.test', perm_grow: 'admin2' }, 'perfil: perm_<app> suelto'],
  [{ email: 'Equipo@Ejemplo.test', apps: { epi: 'tecnico' } }, 'Control de usuarios: el correo'],
  [{ email: 'otro@ejemplo.test', apps: {} }, 'Control de usuarios: entra con su correo alterno']
];
si.forEach(([s, q]) => ok(m.hubEsAdmin_(s) === true, 'es administrador · ' + q));
const no = [
  [{ email: 'tec@ejemplo.test', apps: { epi: 'tecnico' } }, 'técnico de Epi'],
  [{ email: 'socio@ejemplo.test', apps: { mi: 'propietario' } }, 'socio de Mi'],
  [{ email: 'familia@ejemplo.test', apps: { gsp: 'familia' } }, 'familia'],
  [{ email: 'casi@ejemplo.test', apps: { hub: 'administracion_externa' } }, 'un rol que solo se parece'],
  [{ email: 'sinrol@ejemplo.test' }, 'sin rol'],
  [{ email: 'colado@ejemplo.test', email_alterno: 'principal@ejemplo.test', apps: {} }, 'el alterno del perfil no da permiso'],
  [{ apps: {} }, 'sin correo'],
  [null, 'sin sesión']
];
no.forEach(([s, q]) => ok(m.hubEsAdmin_(s) === false, 'no es administrador · ' + q));
ok(mundo({}, 'roto').hubEsAdmin_({ email: 'x@ejemplo.test', apps: { hub: 'admin' } }) === true, 'si la hoja falla, el perfil firmado alcanza');
ok(mundo({}, 'roto').hubEsAdmin_({ email: 'tec@ejemplo.test', apps: { epi: 'tecnico' } }) === false, 'si la hoja falla, un técnico sigue sin pasar');

const tec = { email: 'tec@ejemplo.test', apps: { epi: 'tecnico' } };
['llaveGuardar', 'pendientes', 'gasto', 'unirPr', 'enviarHuesped', 'cualquierCosa', ''].forEach(a => {
  const r = m.hubPuertaAdmin_(tec, { action: a });
  ok(r && r.ok === false && r.error === 'admin', 'sin ser administrador, «' + (a || '(vacía)') + '» se rechaza');
});
ok(m.hubPuertaAdmin_({ email: 'principal@ejemplo.test' }, { action: 'llaveGuardar' }) === null, 'el administrador pasa');
['pendientes', 'llaveGuardar', 'estudio', 'cocina', 'cajaNegra', 'cualquierCosa', ''].forEach(a => { const r = m.hubPuertaAdmin_(null, { action: a }); ok(r && r.ok === false && r.error === 'session', 'sin sesión, «' + (a || '(vacía)') + '» pide entrar'); });
const LL = 'k'.repeat(40);
ok([...m.HUB_PUERTA_CON_LLAVE_].join() === 'reunionGuardar,reunionGrabar' && m.HUB_PUERTA_CON_LLAVE_.every(a => m.hubPuertaAdmin_(null, { action: a, llave: LL }) === null && m.HUB_PUERTA_INVITADOS_.includes(a)), 'la reunión sigue con su propia llave');
ok(m.HUB_PUERTA_CON_LLAVE_.every(a => [undefined, '', 'corta', 'k'.repeat(81), 123, { length: 40 }, ['k'.repeat(40)]].every(ll => { const r = m.hubPuertaAdmin_(null, { action: a, llave: ll }); return r && r.error === 'session' && m.hubPuertaConLlave_({ action: a, llave: ll }) === false; })) && m.hubPuertaConLlave_({ action: 'pendientes', llave: LL }) === false && m.hubPuertaConLlave_(null) === false, 'sin sesión, la reunión sin una llave con forma de llave pide entrar; y esa llave no le sirve a otra acción');
m.HUB_PUERTA_INVITADOS_.forEach(a => ok(m.hubPuertaAdmin_(tec, { action: a }) === null, 'invitados: «' + a + '» llega a su propia regla'));
const apagada = mundo({ HUB_PUERTA_ADMIN: '0' }, ADM);
ok(apagada.hubPuertaAdmin_(tec, { action: 'pendientes' }) === null && apagada.__avisos.some(x => /apagada/.test(x)), 'apagada a mano deja pasar a quien trae sesión y lo anota');
ok(['pendientes', 'llaveGuardar', 'estudio', 'cajaNegra', 'reunionAbrir', 'reunionGuardar', ''].every(a => { const r = apagada.hubPuertaAdmin_(null, { action: a }); return r && r.ok === false && r.error === 'session'; }) && apagada.HUB_PUERTA_CON_LLAVE_.every(a => apagada.hubPuertaAdmin_(null, { action: a, llave: LL }) === null), 'apagada a mano sigue pidiendo sesión; solo sigue la reunión con su llave');
{ const a = apagada.hubPuertaAviso_(), e = m.hubPuertaAviso_(), u = mundo({ HUB_PUERTA_ADMIN: '1' }, ADM).hubPuertaAviso_(), roto = mundo({}, ADM); roto.PropertiesService.getScriptProperties = () => { throw new Error('propiedades'); };
  ok(/^ Puerta de administradores: apagada a mano/.test(a) && /\.$/.test(a) && !/HUB_|_ADMIN|\n|@/.test(a) && e === '' && u === '' && roto.hubPuertaAviso_() === '', 'Ajustes: una frase mientras está apagada, sin nombres de propiedades; encendida, nada'); }
{ const falla = p => { const w = mundo(p, ADM); w.hubEsAdmin_ = () => { throw new Error('de prueba'); }; return w; }, jefe = { email: 'principal@ejemplo.test' };
  const a = falla({ HUB_PUERTA_ADMIN: '0' }), b = falla({}), r = b.hubPuertaAdmin_(jefe, { action: 'pendientes' });
  ok(a.hubPuertaAdmin_(jefe, { action: 'pendientes' }) === null && a.hubPuertaAdmin_(tec, { action: 'pendientes' }) === null && (a.hubPuertaAdmin_(null, { action: 'pendientes' }) || {}).error === 'session', 'el apagado de emergencia funciona aunque comprobar quién es falle, y sigue pidiendo sesión');
  ok(r && r.ok === false && r.sin_revisar === true && /No pude comprobar tu acceso/.test(r.error) && !/de prueba/.test(JSON.stringify(r)) && b.__avisos.length === 0, 'si comprobar quién es falla, se rechaza con un aviso claro');
  const c = mundo({}, ADM); c.PropertiesService.getScriptProperties = () => { throw new Error('propiedades'); }; ok(c.hubPuertaAdmin_(jefe, { action: 'pendientes' }) === null && c.hubPuertaAdmin_(tec, { action: 'pendientes' }).error === 'admin', 'si no se puede leer el apagado, la puerta sigue encendida'); }
ok(mundo({ HUB_PUERTA_ADMIN: '1' }, ADM).hubPuertaAdmin_(tec, { action: 'pendientes' }).error === 'admin', 'cualquier otro valor la deja cerrada');

/* 4. La lista es la de las decisiones: lo de las Jam, lo que dicen la 122 y la 123; lo demás, lo de siempre. */
const docs = path.join(RAIZ, 'docs', 'decisiones'), lista = [...m.HUB_PUERTA_INVITADOS_];
const deDecision = n => { const d = fs.readFileSync(path.join(docs, fs.readdirSync(docs).filter(f => f.startsWith(n + '-'))[0]), 'utf8'), l = /Acciones de los invitados \(Decisión 222\): (.*)/.exec(d); return l ? l[1].match(/`(\w+)`/g).map(x => x.slice(1, -1)) : []; };
const igual = (a, b) => [...a].sort().join() === [...b].sort().join();
ok(deDecision('122').length === 1 && igual(lista.filter(a => /^jamVivo/.test(a)), deDecision('122')), 'invitados del En vivo: los de la Decisión 122');
ok(deDecision('123').length === 7 && igual(lista.filter(a => /^jamCocina/.test(a)), deDecision('123')), 'invitados de la Jam de la Cocina: los de la Decisión 123');
ok(igual(lista.filter(a => !/^jam/.test(a)), ['cajaNegra', 'reunionGuardar', 'reunionGrabar', 'estudio', 'estudioSubir', 'recetarioFavoritas', 'recetarioFavorita', 'recetarioChef', 'perfil_oficio', 'cocina', 'logros', 'dockLeer', 'dockGuardar', 'notifAjustes', 'notifAjustesGuardar', 'vozModo', 'vozModoGuardar']), 'los demás invitados: caja negra, la reunión, el Mini estudio y lo propio de cada cuenta');

/* 5. De verdad: carga entero apps-script como lo hace Google y llama a hubApi_ con sesiones inventadas. Solo se doblan la
   sesión, las hojas y la caché. Quien no le toca recibe un no y no se escribe nada. */
const SCRIPTS = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).map(f => new vm.Script(leer(f), { filename: f }));
function hubDeVerdad() {
  const S = { hojas: {}, cache: {}, props: { HUB_TOKEN: 'x' }, ses: null }, nada = () => {};
  const mudo = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : mudo, apply: () => mudo });
  const hoja = cab => { const f = [cab.slice()]; return { f, getLastRow: () => f.length, getLastColumn: () => cab.length, appendRow: r => f.push(r.slice()), deleteRows: nada,
    getRange: (r, c, nr, nc) => ({ getValues: () => Array.from({ length: nr || 1 }, (_, i) => Array.from({ length: nc || 1 }, (_, j) => (f[r - 1 + i] || [])[c - 1 + j] ?? '')), setValues: v => v.forEach((x, i) => { f[r - 1 + i] = x.slice(); }), setValue: nada }) }; };
  let id = 0;
  const g = { console: { log: nada, warn: nada, error: nada, info: nada },
    Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 16), sleep: nada, getUuid: () => ('0000000' + (++id * 7919).toString(16)).slice(-8) + '-aaaa-4bbb-8ccc-dddddddddddd', computeDigest: (a, t) => [...require('crypto').createHash('sha256').update(String(t)).digest()], base64EncodeWebSafe: b => Buffer.from(b).toString('base64url'), base64Encode: b => Buffer.from(b).toString('base64'), base64Decode: t => [...Buffer.from(t, 'base64')], DigestAlgorithm: {}, Charset: {} },
    SpreadsheetApp: { flush: nada }, Session: mudo, GmailApp: mudo, DriveApp: mudo, ScriptApp: { getProjectTriggers: () => [], newTrigger: () => mudo }, HtmlService: mudo, ContentService: mudo, XmlService: mudo,
    CacheService: { getScriptCache: () => ({ get: k => k in S.cache ? S.cache[k] : null, put: (k, v) => { S.cache[k] = String(v); }, remove: k => { delete S.cache[k]; }, removeAll: nada, getAll: () => ({}) }) },
    LockService: { getScriptLock: () => ({ hasLock: () => true, tryLock: () => true, waitLock: nada, releaseLock: nada }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k in S.props ? S.props[k] : null, setProperty: (k, v) => { S.props[k] = String(v); }, deleteProperty: k => { delete S.props[k]; }, getProperties: () => S.props }) },
    UrlFetchApp: { fetch: () => { throw new Error('sin internet en la prueba'); }, fetchAll: () => { throw new Error('sin internet en la prueba'); } } };
  vm.createContext(g); SCRIPTS.forEach(x => x.runInContext(g));
  Object.assign(g, { json_: o => o, sesionLogin_: () => S.ses, adminsOp_: () => ADM, hojaCrear_: (n, cab) => (S.hojas[n] = S.hojas[n] || hoja(cab)), estudioInvitados_: () => ['invitada@ejemplo.test'], marcaAcceso_: nada, cupoCanal_: nada, cupoFuncion_: nada, cajaHoja_: () => (S.hojas.CAJA = S.hojas.CAJA || hoja(['a'])) });
  const escrito = () => Object.keys(S.hojas).reduce((n, k) => n + S.hojas[k].f.length - 1, 0);
  return { S, g, escrito, llama: (ses, accion, b) => { S.ses = ses; try { return g.hubApi_(Object.assign({ hub: 1, action: accion, session: 'x' }, b)); } catch (e) { return { ok: false, lanzo: String(e && e.message || e) }; } } };
}
const PRIN = { email: 'principal@ejemplo.test', nombre: 'Principal', apps: { hub: 'admin_principal' } }, OTRA = { email: 'otra@ejemplo.test', nombre: 'Otra', apps: { epi: 'tecnico' } };
const niega = (r, que) => !!r && r.ok === false && !r.lanzo && (!que || que.test(String(r.error)));
/* Lo que cada acción pide además de una cuenta, bien llenado: así el no viene de revisar quién llama y no de un dato que falta. */
const h = hubDeVerdad(), abierta = h.llama(PRIN, 'jamCocinaAbrir', { receta: 'Pan', paso: 0 }), cod = abierta && abierta.jam && abierta.jam.codigo;
const vivo = h.g.hojaCrear_(h.g.JAMV_HOJA_, h.g.JAMV_CAB_); vivo.appendRow(['jv-prueba1', 'abc-defg-hij', '', new Date().toISOString(), '', PRIN.email, 'abierta', '[]']);
const reu = h.g.hojaCrear_(h.g.REU_HOJA_, h.g.REU_CAB_), LLAVE = 'k'.repeat(40), REUID = 'reu-261227aaaaaaaaaa'; reu.appendRow([REUID, 'sala', new Date().toISOString(), '', PRIN.email, h.g.reuHash_(LLAVE), 'abierta', '[]', '{}', 0]);
const CASOS = {
  cajaNegra: [{ eventos: [{ c: h.g.CAJA_CAUSAS_[0], t: Date.now(), a: '/' }] }, [[{ apps: {} }, /session/]]],
  jamVivoUnirse: [{ codigo: 'abc-defg-hij', acepto: true, medios: 'audio' }, [[{ apps: {} }, /cuenta/]]],
  jamCocinaAbrir: [{ receta: 'Pan', paso: 0 }, [[{ apps: {} }, /session/]]],
  jamCocinaPaso: [{ codigo: cod, paso: 1 }, [[{ apps: {} }, /session/], [OTRA, /anfitrion/]]],
  jamCocinaTemporizador: [{ codigo: cod, minutos: 1 }, [[{ apps: {} }, /session/], [OTRA, /anfitrion/]]],
  jamCocinaEntrar: [{ codigo: cod, acepto: true }, [[{ apps: {} }, /session/]]],
  jamCocinaLatido: [{ codigo: cod }, [[{ apps: {} }, /session/], [OTRA, /fuera/]]],
  jamCocinaMoment: [{ codigo: cod }, [[{ apps: {} }, /session/], [OTRA, /fuera/]]],
  jamCocinaTerminar: [{ codigo: cod }, [[{ apps: {} }, /session/], [OTRA, /anfitrion/]]],
  reunionGuardar: [{ id: REUID, llave: 'z'.repeat(40), eventos: [] }, [[{ apps: {} }, /no es tuya/], [OTRA, /no es tuya/]]],
  reunionGrabar: [{ id: REUID, llave: 'z'.repeat(40), parte: 0, desde: 0, fin: true, mime: 'video/mp4', data: 'AAAA', total: 3 }, [[{ apps: {} }, /no es tuya/], [OTRA, /no es tuya/]]],
  estudio: [{}, [[{ apps: {} }], [OTRA]]],
  estudioSubir: [{ sesion: 1, toma: 'S1-01', n: 0, total: 1, bytes: 100, data: 'AAAA' }, [[{ apps: {} }, /solo para/], [OTRA, /solo para/]]],
  recetarioFavoritas: [{}, [[{ apps: {} }, /session/]]],
  recetarioFavorita: [{ id: 'pan', on: true }, [[{ apps: {} }, /session/]]],
  recetarioChef: [{}, []],   // el mismo para toda cuenta: abajo se comprueba que pide la sesión
  perfil_oficio: [{ modulo: 'musica', ganados: [{ clave: 'primera-pista', titulo: 'Primera pista', puntos: 1 }] }, [[{ apps: {} }, /session/]]],
  cocina: [{ que: 'guardar', herramienta: { nombre: 'Olla' } }, [[{ apps: {} }, /session/]]],
  logros: [{}, [[{ apps: {} }, /session/]]],
  dockLeer: [{}, [[{ apps: {} }, /session/]]],
  dockGuardar: [{ lista: ['hub'] }, [[{ apps: {} }, /session/]]],
  notifAjustes: [{}, [[{ apps: {} }, /Entra con tu usuario/]]],
  notifAjustesGuardar: [{ tipo: 'equipo', ajuste: { sonido: false } }, [[{ apps: {} }, /Entra con tu usuario/]]],
  vozModo: [{}, [[{ apps: {} }, /Entra con tu usuario/]]],
  vozModoGuardar: [{ modo: 'instruccion' }, [[{ apps: {} }, /Entra con tu usuario/]]]
};
ok(!!cod, 'el anfitrión abre la Jam de la Cocina');
lista.forEach(a => {
  if (!CASOS[a]) { ok(false, 'invitados: «' + a + '» no tiene su caso en esta prueba: agrega con qué cuentas debe decir que no'); return; }
  CASOS[a][1].forEach(([ses, que]) => { const antes = h.escrito(), c0 = JSON.stringify([h.S.cache, h.S.props]), r = h.llama(ses, a, CASOS[a][0]);
    ok(niega(r, que) && r.error !== 'admin' && h.escrito() === antes && JSON.stringify([h.S.cache, h.S.props]) === c0, 'invitados: «' + a + '» le dice que no a ' + (ses.email ? 'una cuenta que no le toca' : 'quien no tiene cuenta') + (niega(r, que) ? '' : ' (dio ' + JSON.stringify(r).slice(0, 120) + ')')); });
});
/* Y a quien sí le toca, sí. */
ok(h.llama(OTRA, 'jamVivoUnirse', CASOS.jamVivoUnirse[0]).ok === true, 'En vivo: una cuenta de Alma pide unirse');
ok(h.llama(OTRA, 'jamCocinaEntrar', { codigo: cod }).error === 'acepto', 'Jam de la Cocina: nadie entra sin aceptar que se graba');
const ent = h.llama(OTRA, 'jamCocinaEntrar', { codigo: cod, acepto: true });
ok(ent.ok === true && (ent.jam || {}).soyAnfitrion === false && !/@/.test(JSON.stringify(ent.jam)), 'Jam de la Cocina: una cuenta de Alma entra, y no ve correos');
ok(h.llama(OTRA, 'jamCocinaLatido', { codigo: cod }).ok === true && h.llama(OTRA, 'jamCocinaMoment', { codigo: cod }).ok === true, 'Jam de la Cocina: quien entró sigue la Jam y anota su Moment');
['jamVivoAbrir', 'jamVivoEstado', 'jamVivoAprobar', 'jamVivoCerrar', 'reunionAbrir'].forEach(a => ok(h.llama(OTRA, a, { codigo: cod, paso: 1, minutos: 1 }).error === 'admin', '«' + a + '» es solo de administradores'));
const jam = r => (r && r.jam) || {};
ok(jam(h.llama(PRIN, 'jamCocinaPaso', { codigo: cod, paso: 2 })).paso === 2 && jam(h.llama(PRIN, 'jamCocinaTerminar', { codigo: cod })).estado === 'fin', 'Jam de la Cocina: el anfitrión marca el paso y termina');
const suya = jam(h.llama(OTRA, 'jamCocinaAbrir', { receta: 'Sopa', paso: 0 }));
ok(suya.soyAnfitrion === true && jam(h.llama(OTRA, 'jamCocinaPaso', { codigo: suya.codigo, paso: 1 })).paso === 1 && !!jam(h.llama(OTRA, 'jamCocinaTemporizador', { codigo: suya.codigo, minutos: 2 })).temporizador && jam(h.llama(OTRA, 'jamCocinaTerminar', { codigo: suya.codigo })).estado === 'fin', 'Jam de la Cocina: una cuenta que no es administradora abre la suya, marca el paso, pone el temporizador y termina');
/* Lo propio: cada cuenta guarda y lee lo suyo, y no ve lo de otra (ni pidiéndolo con otro correo). */
const TERCERA = { email: 'tercera@ejemplo.test', nombre: 'Tercera', apps: { mi: 'propietario' } }, deOtra = { email: OTRA.email, correo: OTRA.email };
ok(h.llama(OTRA, 'recetarioFavorita', { id: 'pan', on: true }).ok === true && h.llama(OTRA, 'recetarioFavoritas').favoritas.join() === 'pan' && h.llama(TERCERA, 'recetarioFavoritas', deOtra).favoritas.length === 0, 'Recetario: guarda sus favoritas y nadie más las ve');
const lg = r => (r && r.logros) || [];
ok(lg(h.llama(OTRA, 'perfil_oficio', CASOS.perfil_oficio[0])).length === 1 && lg(h.llama(OTRA, 'logros')).length === 1 && h.llama(TERCERA, 'perfil_oficio', Object.assign({ modulo: 'musica' }, deOtra)).logros.length === 0 && h.llama(TERCERA, 'logros', deOtra).logros.length === 0, 'Perfil de oficio: guarda sus propios logros y nadie más los ve');
ok((h.llama(OTRA, 'cocina', CASOS.cocina[0]).herramientas || []).length === 1 && h.llama(TERCERA, 'cocina', deOtra).herramientas.length === 0, 'Cocina: guarda sus propias herramientas y nadie más las ve');
ok(h.g.recetarioChefApi_(null, { dia: '2026-12-27' }).error === 'session' && h.llama(OTRA, 'recetarioChef', { dia: '2026-12-27' }).ok === true, 'Chef del día: con sesión, sí');
ok(h.llama(OTRA, 'reunionGuardar', { id: REUID, llave: LLAVE, eventos: [] }).ok === true, 'la reunión: con su llave, sí');
{ const sin = (a, b) => h.llama(null, a, Object.assign({ session: '', token: 'x' }, b)); ok(sin('pendientes').error === 'session' && sin('reunionAbrir').error === 'session' && sin('reunionGuardar', { id: REUID, llave: LLAVE, eventos: [] }).ok === true && sin('reunionGuardar', { id: REUID, llave: 'otra', eventos: [] }).ok === false && niega(sin('reunionGuardar', { id: REUID, llave: 'z'.repeat(40), eventos: [] }), /no es tuya/), 'hubApi_ entero: toda acción pide sesión, y la reunión sigue solo con su llave'); }
/* Sin sesión, de punta a punta: con la puerta apagada, con el modo «solo con sesión» y el medidor. Cada caso en su propio Hub. */
{ const nuevo = props => { const t = hubDeVerdad(), marcas = []; Object.assign(t.S.props, props); t.g.marcaAcceso_ = k => marcas.push(k);
    t.g.hojaCrear_(t.g.REU_HOJA_, t.g.REU_CAB_).appendRow([REUID, 'sala', new Date().toISOString(), '', PRIN.email, t.g.reuHash_(LLAVE), 'abierta', '[]', '{}', 0]);
    return { t, marcas, sin: (a, b) => { marcas.length = 0; return t.llama(null, a, Object.assign({ session: '', token: 'x' }, b)); }, con: (s, a, b) => { marcas.length = 0; return t.llama(s, a, b); } }; };
  const guarda = { id: REUID, llave: LLAVE, eventos: [] }, graba = Object.assign({}, CASOS.reunionGrabar[0], { llave: LLAVE }), entro = r => !!r && !r.lanzo && r.error !== 'session' && r.error !== 'token' && r.error !== 'admin';
  /* la puerta apagada: sin sesión, nada; con sesión, cualquier cuenta */
  { const a = nuevo({ HUB_PUERTA_ADMIN: '0' }), antes = a.t.escrito();
    ok(['pendientes', 'reunionAbrir', 'llaveEstado', 'estudio', 'cajaNegra'].every(x => a.sin(x).error === 'session') && a.sin('reunionGuardar', { id: REUID, llave: 'otra', eventos: [] }).error === 'session' && a.t.escrito() === antes, 'hubApi_ entero, con la puerta apagada: sin sesión, toda acción pide entrar y nada se escribe');
    ok(a.sin('reunionGuardar', guarda).ok === true && a.con(OTRA, 'reunionAbrir', { sala: 'sala' }).error !== 'admin' && /principal/.test(String(a.con(OTRA, 'reunionAbrir', { sala: 'sala' }).error)), 'hubApi_ entero, con la puerta apagada: la reunión sigue con su llave, y con sesión cada acción conserva su propia regla');
    ok(/apagada a mano/.test(String(a.con(PRIN, 'llaveEstado').permisos)) && !/HUB_/.test(String(a.con(PRIN, 'llaveEstado').permisos)) && niega(a.con(OTRA, 'llaveEstado'), /principal/) && !('permisos' in a.con(OTRA, 'llaveEstado')), 'Ajustes › Diagnóstico: con la puerta apagada, el principal lo lee en la línea de permisos; otra cuenta no'); }
  { const e = nuevo({}); ok(e.con(PRIN, 'llaveEstado').ok === true && !/Puerta de administradores/.test(String(e.con(PRIN, 'llaveEstado').permisos)), 'Ajustes › Diagnóstico: con la puerta encendida, la línea no la nombra'); }
  /* el modo «solo con sesión»: la reunión con su llave sigue; lo demás, no */
  { const s = nuevo({ HUB_SOLO_SESION: '1' }), antes = s.t.escrito(), sinNada = (a, b) => { s.marcas.length = 0; return s.t.llama(null, a, Object.assign({ session: '' }, b)); };
    ok(s.sin('reunionGuardar', guarda).ok === true && entro(s.sin('reunionGrabar', graba)) && sinNada('reunionGuardar', guarda).ok === true && entro(sinNada('reunionGrabar', graba)), 'modo «solo con sesión»: la reunión sigue con la llave de su reunión');
    const e1 = s.t.escrito();
    ok(['pendientes', 'reunionAbrir', 'llaveEstado', 'estudio'].every(x => niega(s.sin(x), /^(session|token)$/) && niega(sinNada(x), /^(session|token)$/)) && niega(s.sin('reunionGuardar', { id: REUID, llave: 'otra', eventos: [] }), /^(session|token)$/) && niega(s.sin('reunionGuardar', { id: REUID, llave: 'z'.repeat(40), eventos: [] }), /no es tuya/) && niega(s.sin('reunionGrabar', Object.assign({}, graba, { llave: 'z'.repeat(40) })), /no es tuya/) && s.t.escrito() === e1 && e1 >= antes, 'modo «solo con sesión»: sin sesión no sigue nada más, y otra llave no abre la reunión');
    ok(s.con(PRIN, 'reunionGuardar', { id: REUID, eventos: [] }).ok === true && s.con(OTRA, 'pendientes').error === 'admin', 'modo «solo con sesión»: con sesión, todo igual');
    s.sin('reunionGuardar', guarda); const m1 = s.marcas.join(); s.sin('pendientes'); ok(m1 === '' && s.marcas.join() === '', 'modo «solo con sesión»: el medidor de la llave del cliente no se mueve'); }
  /* el medidor: solo lo que sí siguió */
  { const d = nuevo({}); d.sin('pendientes'); const m1 = d.marcas.join(); d.sin('reunionGuardar', { id: REUID, llave: 'otra', eventos: [] }); const m2 = d.marcas.join(); d.sin('reunionGuardar', guarda); const m3 = d.marcas.join(); d.con(PRIN, 'reunionGuardar', guarda); const m4 = d.marcas.join(); d.con(OTRA, 'pendientes'); const m5 = d.marcas.join();
    d.marcas.length = 0; d.t.llama(null, 'reunionGuardar', Object.assign({ session: '', token: 'otra' }, guarda)); const m6 = d.marcas.join();
    ok(m1 === '' && m2 === '', 'el medidor: una llamada que la puerta rechaza no lo mueve');
    ok(m3 === 'HUB_ULTIMA_LLAVE' && m4 === 'HUB_ULTIMA_SESION' && m5 === 'HUB_ULTIMA_SESION' && m6 === '', 'el medidor: lo mueve la llamada sin sesión que sí siguió; con sesión, el de la sesión'); } }
ok(h.llama({ email: 'invitada@ejemplo.test', apps: {} }, 'estudio').ok === true, 'Mini estudio: la persona invitada, sí');

/* Cada cuenta, lo suyo, en todo lo que decide notifQuien_. Los administradores tienen teléfono y guardan algo en cada acción;
   después lo intentan otras cuentas (con otro correo en el pedido y en su perfil), y lo guardado queda letra por letra igual. */
{ const t = hubDeVerdad(); t.g.adminsOp_ = () => [{ email: 'principal@ejemplo.test', alternos: ['otro@ejemplo.test'], principal: true, tels: ['1'] }, { email: 'equipo@ejemplo.test', alternos: ['equipo2@ejemplo.test'], tels: ['2'] }];
  const EQUIPO = { email: 'equipo2@ejemplo.test', nombre: 'Equipo', apps: { hub: 'admin_secundario' } }, PERFIL = { email: 'equipo@ejemplo.test', nombre: 'Equipo', apps: { hub: 'admin2' } };
  const GUARDA = [['recetarioFavorita', { id: 'pan', on: true }], ['perfil_oficio', { modulo: 'musica', ganados: CASOS.perfil_oficio[0].ganados }], ['cocina', { que: 'guardar', herramienta: { nombre: 'Olla' } }], ['dockGuardar', { lista: ['mi'] }], ['notifAjustesGuardar', { tipo: 'equipo', ajuste: { sonido: false } }], ['vozModoGuardar', { modo: 'instruccion' }]];
  const LEE = [['recetarioFavoritas', {}, r => r.favoritas], ['perfil_oficio', { modulo: 'musica' }, r => r.logros], ['perfil_oficio', { modulo: 'cocina' }, r => r.herramientas], ['cocina', {}, r => r.herramientas], ['logros', {}, r => r.logros], ['dockLeer', {}, r => r.lista], ['notifAjustes', {}, r => r.tipos], ['vozModo', {}, r => r.modo]];
  const lee = (s, b) => LEE.map(([a, x, f]) => { const r = t.llama(s, a, Object.assign({}, b, x)); return r && r.ok ? JSON.stringify(f(r)) : 'no: ' + JSON.stringify(r); });
  const vacio = lee({ email: 'nueva@ejemplo.test', apps: {} }), codigos = {};
  [['el principal', PRIN], ['un administrador con rol', EQUIPO]].forEach(([q, s]) => {
    ok(GUARDA.every(([a, b]) => t.llama(s, a, b).ok === true) && (codigos[q] = jam(t.llama(s, 'jamCocinaAbrir', { receta: 'Pan', paso: 3 })).codigo) && lee(s).every((x, i) => x !== vacio[i] && !/^no:/.test(x)), q + ' guarda y lee lo suyo en cada acción'); });
  ok(lee(PERFIL).join() === lee(EQUIPO).join() && lee({ email: 'otro@ejemplo.test', apps: {} }).join() === lee(PRIN).join(), 'un administrador entra con otro de sus correos y encuentra lo suyo');
  const foto = () => JSON.stringify([lee(PRIN), lee(EQUIPO)]), antes = foto(), props0 = JSON.stringify(t.S.props);
  const jam0 = q => t.S.cache['jcz_' + codigos[q]];
  [['principal@ejemplo.test', 'el principal'], ['equipo@ejemplo.test', 'un administrador con rol'], ['x@ejemplo.test; otro@ejemplo.test', 'el principal']].forEach(([alt, q], i) => {
    const s = { email: 'cuenta' + i + '@ejemplo.test', email_alterno: alt, nombre: 'Cuenta', apps: { epi: 'tecnico' } }, b = { email: alt, correo: alt, email_alterno: alt }, c = { codigo: codigos[q] };
    ok(lee(s, b).join() === vacio.join(), 'cuenta ' + (i + 1) + ': lee solo lo suyo en cada acción');
    const j0 = jam0(q);
    ok(['jamCocinaPaso', 'jamCocinaTemporizador', 'jamCocinaLatido', 'jamCocinaMoment', 'jamCocinaTerminar'].every(a => niega(t.llama(s, a, Object.assign({ paso: 5, minutos: 5 }, b, c)), /anfitrion|fuera/)) && jam0(q) === j0, 'cuenta ' + (i + 1) + ': no mueve la Jam de otra persona');
    const e = jam(t.llama(s, 'jamCocinaEntrar', Object.assign({ acepto: true }, b, c))), p = jam(t.llama(s, 'jamCocinaAbrir', Object.assign({ receta: 'Sopa', paso: 0 }, b)));
    ok(e.soyAnfitrion === false && (e.personas || []).filter(x => x.yo && !x.anfitrion).length === 1 && p.soyAnfitrion === true && p.codigo !== codigos[q], 'cuenta ' + (i + 1) + ': entra a la Jam como ella misma y abre la suya');
    ok([['recetarioFavorita', { id: 'pan', on: false }], ['recetarioFavorita', { id: 'sopa', on: true }], ['perfil_oficio', { modulo: 'musica', ganados: [{ clave: 'con-alma', titulo: 'Con Alma', puntos: 1 }] }], ['perfil_oficio', { modulo: 'musica', que: 'estilo', estilo: { linea: 'papel' } }], ['cocina', { que: 'guardar', herramienta: { nombre: 'Sartén' } }], ['logros', { que: 'visto', ids: JSON.parse(lee(PRIN)[4]).concat(JSON.parse(lee(EQUIPO)[4])).map(x => x.id) }], ['dockGuardar', { lista: ['epi'] }], ['notifAjustesGuardar', { tipo: 'equipo', ajuste: { sonido: true, vista: 'nunca' } }], ['vozModoGuardar', { modo: 'conversacion' }]]
      .every(([a, x]) => t.llama(s, a, Object.assign({}, b, x)).ok === true) && foto() === antes, 'cuenta ' + (i + 1) + ': guarda lo suyo y no cambia nada de otra persona'); });
  const p0 = JSON.parse(props0), dePersona = k => /(principal|equipo)@ejemplo\.test/.test(k);
  ok(Object.keys(t.S.props).filter(dePersona).length > 0 && Object.keys(t.S.props).filter(dePersona).every(k => t.S.props[k] === p0[k]), 'lo guardado de los administradores queda igual, letra por letra'); }

/* 6. El apagado de emergencia, con el robot. */
{ const r = hubDeVerdad(), rob = b => r.g.puertaAdminRobot_(b);
  ok(rob({}).puerta_admin === true && rob({}).cambio === '' && !('HUB_PUERTA_ADMIN' in r.S.props), 'robot: sin valor solo dice cómo está');
  ok(rob({ valor: 0 }).puerta_admin === true && rob({ valor: 'no' }).puerta_admin === true, 'robot: otro valor no la cambia');
  ok(rob({ valor: '0' }).puerta_admin === false && r.g.hubPuertaAdmin_(OTRA, { action: 'pendientes' }) === null, 'robot: la apaga');
  const f1 = rob({}).cambio; r.S.props.HUB_PUERTA_ADMIN_FECHA = '2026-01-01T00:00:00.000Z';
  ok(/^\d{4}-\d\d-\d\dT/.test(f1) && rob({ valor: '0' }).cambio.startsWith('2026-01-01') && rob({}).cambio.startsWith('2026-01-01'), 'robot: guarda y devuelve la fecha del último cambio, y repetir lo mismo no la mueve');
  ok(rob({ valor: '1' }).puerta_admin === true && !rob({}).cambio.startsWith('2026-01-01') && r.g.hubPuertaAdmin_(OTRA, { action: 'pendientes' }).error === 'admin', 'robot: la enciende');
  const iR = cod_.indexOf("case 'puerta_admin':"), iS = cod_.indexOf("case 'solo_sesion':"); ok(iR > iS && iS > 0 && cod_.split("case 'puerta_admin'").length === 2 && !hub.includes("'puerta_admin'"), 'robot: vive junto a solo_sesion, con la llave del robot, y no en hubApi_'); }

/* 7. De quién es la sesión: la misma regla en todos lados, y todo administrador entra con cada uno de sus correos. */
{ const FICHAS = [{ email: 'principal@ejemplo.test', alternos: ['otro@ejemplo.test', 'casa@ejemplo.test'], nombre: 'Principal', principal: true, tels: ['1'] }, { email: 'equipo@ejemplo.test', alternos: ['equipo2@ejemplo.test'], nombre: 'Equipo', principal: false, tels: ['2'] }];
  const nuevo = lista => { const t = hubDeVerdad(); t.g.adminsOp_ = typeof lista === 'function' ? lista : () => lista; t.g.privadoPuedeVer_ = a => !!a.principal; return t; }, t = nuevo(FICHAS), g = t.g;
  const chico = vm.createContext({ console: { log() {}, warn() {}, error() {} } }); ['hub_copia.js', 'chico.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(RAIZ, 'voz-chico', f), 'utf8'), chico, { filename: 'voz-chico/' + f }));
  const de = a => (a && a.email) || null, enlace = (x, s) => { x.S.ses = s; return x.g.enlacePrivadoPuede_('https://hub.spacioam.com/?conv=op:prueba', 's.s'); };
  const quien = s => [de(g.vozWebAdmin_(s)), de(g.chatSesAdm_(s)), g.notifQuien_(s), de(chico.chicoAdm_(s, { admins: FICHAS }))];
  const es = (s, email, q) => ok(g.hubEsAdmin_(s) && quien(s).every(x => x === email), 'voz, chat, ajustes y Hub chico: ' + q);
  ['principal@ejemplo.test', 'otro@ejemplo.test', 'casa@ejemplo.test', ' Principal@Ejemplo.test '].forEach((c, i) => [{}, { hub: 'admin_principal' }].forEach(apps => {
    const s = { email: c, apps }; es(s, 'principal@ejemplo.test', 'el principal entra con su correo ' + (i + 1) + (apps.hub ? ', con rol' : ', sin rol'));
    ok(de(g.paraClaudePrincipalSes_(s)) === 'principal@ejemplo.test' && enlace(t, s) === 'si' && g.estudioQuien_(s).principal === true, '…y abre lo del principal'); }));
  es({ email: 'equipo2@ejemplo.test', apps: { hub: 'admin_secundario' } }, 'equipo@ejemplo.test', 'un administrador con rol');
  es({ email: 'equipo@ejemplo.test', apps: {} }, 'equipo@ejemplo.test', 'uno sin rol, en Control de usuarios');
  /* Roles mezclados, con y sin teléfono: cada quien es su propia ficha o solo él mismo. [caso, sesión, lista, voz, chat, principal] */
  const [FP, FE] = FICHAS, TRES = { email: 'tres@ejemplo.test', alternos: [], nombre: 'Tres', principal: false, tels: ['3'] }, sinTel = a => Object.assign({}, a, { tels: [] }), P = FP.email, E = FE.email, T3 = TRES.email, N = 'nuevo@ejemplo.test';
  [['secundario con el correo de otro', { email: E, email_alterno: P, apps: { hub: 'admin_secundario' } }, [FP, FE, TRES], E, E, 0],
    ['secundario del Hub y admin en otra app', { email: E, email_alterno: P, apps: { hub: 'admin_secundario', epi: 'admin' } }, [FP, FE, TRES], E, E, 0],
    ['sin ficha, admin en otra app', { email: N, email_alterno: P, apps: { epi: 'admin' } }, [FP, FE, TRES], null, N, 0],
    ['sin ficha, admin en una columna perm_', { email: N, email_alterno: P, perm_epi: 'admin', perm_hub: 'admin' }, [FP, FE, TRES], null, N, 0],
    ['sin ficha, admin_principal en otra app', { email: N, email_alterno: P, apps: { mi: 'admin_principal' } }, [FP, FE, TRES], null, N, 0],
    ['dos secundarios, con ficha', { email: T3, email_alterno: E, apps: { hub: 'admin2' } }, [FP, FE, TRES], T3, T3, 0],
    ['dos secundarios, sin ficha', { email: N, email_alterno: E, apps: { hub: 'admin2' } }, [FP, FE, TRES], null, N, 0],
    ['ficha sin teléfono, admin en otra app', { email: T3, email_alterno: P, apps: { hub: 'admin_secundario', epi: 'admin' } }, [FP, FE, sinTel(TRES)], null, T3, 0],
    ['ficha sin teléfono y otro secundario', { email: T3, email_alterno: E, apps: { hub: 'admin2' } }, [FP, FE, sinTel(TRES)], null, T3, 0],
    ['el principal sin teléfono y otro secundario', { email: P, email_alterno: E, apps: { hub: 'admin_principal' } }, [sinTel(FP), FE], null, P, 1],
    ['el principal, también alterno en otra fila', { email: P, apps: { hub: 'admin_principal' } }, [Object.assign({}, FE, { alternos: [P] }), FP], P, P, 1],
    ['sin ficha, con cualquier rol en su perfil', { email: N, email_alterno: P, perm_hub: 'admin_principal', apps: { hub: 'admin_principal' } }, [FP, FE], null, N, 0]
  ].forEach(([q, s, l, voz, chat, ppal]) => { const c = nuevo(l).g, h = de(chico.chicoAdm_(s, { admins: l }));
    ok(de(c.vozWebAdmin_(s)) === voz && de(c.chatSesAdm_(s)) === chat && h === (chat === N ? null : chat) && c.notifQuien_(s) === chat, q + ': es quien le toca');
    ok(c.esAdminPrincipal_(c.chatSesAdm_(s)) === !!ppal && !!c.paraClaudePrincipalSes_(s) === !!ppal && !!c.llavesAdmin_(s) === !!ppal, q + (ppal ? ': es el principal' : ': no es el principal')); });
  /* La hoja no se puede leer: quien trae el rol sigue siendo administrador; quien no lo trae, no lo es. */
  [['vacía', []], ['con error', () => { throw new Error('hoja'); }]].forEach(([q, l]) => { const c = nuevo(l), a = c.g;
    ok(a.hubEsAdmin_({ email: 'x@ejemplo.test', apps: { hub: 'admin_principal' } }) && a.hubEsAdmin_({ email: 'x@ejemplo.test', apps: { epi: 'admin_secundario' } }) && a.hubPuertaAdmin_({ email: 'x@ejemplo.test', apps: { hub: 'admin2' } }, { action: 'pendientes' }) === null, 'la lista ' + q + ': con su rol, entra');
    if (Array.isArray(l)) ok(!!a.paraClaudePrincipalSes_({ email: 'principal@ejemplo.test', apps: { hub: 'admin_principal' } }), 'la lista vacía: el principal sigue siendo el principal');
    if (Array.isArray(l)) [[{ email: 'principal@ejemplo.test', apps: { mi: 'admin_principal' } }, true], [{ email: 'equipo@ejemplo.test', apps: { hub: 'admin_secundario', epi: 'admin' } }, false], [{ email: 'equipo@ejemplo.test', apps: { hub: 'admin' } }, false], [{ email: 'equipo@ejemplo.test', apps: {} }, false], [OTRA, false]].forEach(([s, si], i) => {
      ok(a.esAdminPrincipal_(a.chatSesAdm_(s)) === si && !!a.paraClaudePrincipalSes_(s) === si && a.llavesAdmin_(s) === null, 'sin lista, sesión ' + (i + 1) + (si ? ': con admin_principal en su perfil, sí; las llaves esperan a la lista' : ': no es el principal'));
      if (!si) ok(['areasAdmin_', 'cuatroPrincipal_', 'conexiones_', 'paraClaudeLlave_', 'agTablero_', 'agAccion_', 'spotifyAppApi_', 'notifPruebaApi_'].every(f => { const r = a[f](s, {}); return r === null || r.ok === false; }), '…y nada de lo del principal'); });
    ok(!a.hubEsAdmin_(OTRA) && (Array.isArray(l) ? a.paraClaudePrincipalSes_(OTRA) === null && a.estudioQuien_(OTRA) === null : true) && a.vozWebAdmin_(OTRA) === null, 'la lista ' + q + ': sin rol, no'); });
  /* Con cada cuenta que no es administradora y con un administrador que no es el principal: nada de lo que es de otro. */
  const S1 = { email: 'cuenta@ejemplo.test', email_alterno: 'principal@ejemplo.test', nombre: 'Cuenta', apps: { epi: 'tecnico' } }, S2 = { email: 'cuenta@ejemplo.test', email_alterno: 'x@ejemplo.test, equipo2@ejemplo.test', apps: {} }, S3 = { email: 'invita@ejemplo.test', email_alterno: 'invitada@ejemplo.test', apps: {} }, S4 = { email: 'equipo@ejemplo.test', email_alterno: 'principal@ejemplo.test', apps: { hub: 'admin_secundario' } }, S5 = Object.assign({}, S4, { email: 'nuevo@ejemplo.test' });
  g.hojaCrear_(g.REU_HOJA_, g.REU_CAB_).appendRow([REUID, 'sala', new Date().toISOString(), '', PRIN.email, g.reuHash_(LLAVE), 'abierta', '[]', '{}', 0]);
  [S1, S2, S3].forEach((s, i) => { const q = 'cuenta ' + (i + 1) + ': ', antes = JSON.stringify([t.S.props, t.S.hojas[g.REU_HOJA_].f]);
    ok(g.vozWebAdmin_(s) === null && !g.chatSesAdm_(s).principal && de(g.chatSesAdm_(s)) === s.email && g.notifQuien_(s) === s.email && chico.chicoAdm_(s, { admins: FICHAS }) === null && !g.hubEsAdmin_(s), q + 'es ella misma en la voz, el chat, los ajustes y el Hub chico');
    ok(niega(t.llama(s, 'estudio')) && niega(t.llama(s, 'estudioSubir', CASOS.estudioSubir[0]), /solo para/), q + 'el Mini estudio');
    ok(niega(t.llama(s, 'reunionGuardar', { id: REUID, eventos: [] }), /no es tuya/) && niega(t.llama(s, 'reunionGrabar', Object.assign({}, CASOS.reunionGrabar[0], { llave: '' })), /no es tuya/), q + 'la reunión sin su llave');
    ok(enlace(t, s) === 'no', q + 'el enlace privado');
    ok(JSON.stringify([t.S.props, t.S.hojas[g.REU_HOJA_].f]) === antes, q + 'nada cambió'); });
  es(S4, 'equipo@ejemplo.test', 'un administrador que no es el principal es él mismo');
  ok(enlace(t, S4) === 'no' && niega(t.llama(S4, 'reunionGuardar', { id: REUID, eventos: [] }), /no es tuya/), '…y no abre lo del principal');
  ok(g.hubEsAdmin_(S5) && g.vozWebAdmin_(S5) === null && de(g.chatSesAdm_(S5)) === S5.email && !g.chatSesAdm_(S5).principal && g.notifQuien_(S5) === S5.email && enlace(t, S5) === 'no' && niega(t.llama(S5, 'reunionGuardar', { id: REUID, eventos: [] }), /no es tuya/), 'otro administrador, sin ficha propia: tampoco');
  /* Todo lo que pide al principal, llamado directo (sin la puerta delante). */
  const PIDEN = { agTablero_: r => r.ok === false, agAccion_: r => r.ok === false, areasAdmin_: r => r === null, cuatroPrincipal_: r => r === null, conexiones_: r => r.ok === false, paraClaudeLlave_: r => r.ok === false, paraClaudePrincipalSes_: r => r === null, spotifyAppApi_: r => r.ok === false, notifPruebaApi_: r => r.ok === false, recetarioChefCocinarApi_: r => r.pedido === false };
  Object.keys(PIDEN).forEach(f => ok([S1, S2, S3, S4, S5].every(s => PIDEN[f](g[f](s, {}))), f + ' es solo del principal'));
  ok(['areasAdmin_', 'cuatroPrincipal_', 'paraClaudePrincipalSes_'].every(f => de(g[f]({ email: 'otro@ejemplo.test', apps: {} })) === 'principal@ejemplo.test') && g.spotifyAppApi_({ email: 'casa@ejemplo.test', apps: {} }).ok === true, '…y él entra con cualquiera de sus correos');
  /* La voz no lee hojas de más: con la lista en caché, ninguna. */
  { const v = hubDeVerdad(); let n = 0; vm.runInContext(cod_.slice(cod_.indexOf('function adminsOp_() {'), cod_.indexOf('\n}\n', cod_.indexOf('function adminsOp_() {')) + 2), v.g);
    v.g.SpreadsheetApp = { flush() {}, openById: () => { n++; throw new Error('no debe abrir hojas'); }, getActive: () => { n++; throw new Error('no'); } };
    v.S.cache.op_admins3 = JSON.stringify(FICHAS);
    ok(de(v.g.vozWebAdmin_(PRIN)) === PRIN.email && de(v.g.chatSesAdm_(PRIN)) === PRIN.email && v.g.vozWebAdmin_(S1) === null && !!v.g.paraClaudePrincipalSes_(PRIN) && n === 0, 'con la lista en caché, saber quién habla no abre ninguna hoja'); }
  /* Control de usuarios: lo bueno se guarda 30 min; si la hoja falla o sale vacía, la última lista buena, y prueba de nuevo al minuto. */
  { const src = cod_.slice(cod_.indexOf('function adminsOp_() {'), cod_.indexOf('\n}\n', cod_.indexOf('function adminsOp_() {')) + 2), CAB = ['email', 'nombre', 'telefono', 'email_alterno', 'perm_mi'];
    const BUENA = [CAB, [P, 'Principal', '', '', 'admin_principal'], [E, 'Equipo', '', '', 'admin_secundario'], ['cuenta@ejemplo.test', 'Cuenta', '', '', 'propietario']], cache = {}, ttl = {};
    const lee = (hoja, vence) => { const v = hubDeVerdad(); let n = 0; vm.runInContext('OP_ADM_ = null;' + src, v.g); if (vence) delete cache.op_admins3;
      v.g.CacheService = { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, x, s) => { cache[k] = x; ttl[k] = s; } }) };
      v.g.SpreadsheetApp = { flush() {}, openById: () => { n++; if (!hoja) throw new Error('hoja'); return { getSheets: () => [{ getDataRange: () => ({ getDisplayValues: () => hoja }) }] }; } };
      return { l: v.g.adminsOp_(), g: v.g, n: () => n }; };
    let r = lee(null, true); ok(!r.l.length && ttl.op_admins3 <= 60 && !cache.op_admins3_buena, 'sin ninguna lista buena: vacía, y como mucho 1 minuto');
    r = lee(BUENA, true); ok(r.l.length === 2 && r.l[0].principal && ttl.op_admins3 === 1800 && ttl.op_admins3_buena === 21600 && de(r.g.llavesAdmin_({ email: P, apps: {} })) === P && de(lee(null).g.llavesAdmin_({ email: P, apps: {} })) === P, 'una lectura buena se guarda');
    [['falla', null], ['sale vacía', [CAB]]].forEach(([q, h]) => { r = lee(h, true); ok(r.l.length === 2 && r.n() === 1 && ttl.op_admins3 <= 60 && ttl.op_admins3_buena === 21600 && de(r.g.chatSesAdm_({ email: P, apps: {} })) === P && !!r.g.paraClaudePrincipalSes_({ email: P, apps: {} }) && r.g.llavesAdmin_({ email: P, apps: {} }) === null && lee(h).g.llavesAdmin_({ email: P, apps: {} }) === null && r.g.hubEsAdmin_({ email: E, apps: {} }) && !r.g.hubEsAdmin_(OTRA), 'la hoja ' + q + ': los administradores siguen entrando, nadie más, y las llaves esperan'); });
    r = lee(BUENA.slice(0, 2), true); ok(r.l.length === 1 && JSON.parse(cache.op_admins3_buena).length === 1 && !!r.g.llavesAdmin_({ email: P, apps: {} }), 'al volver la hoja, manda lo que dice');
    /* Los invitados del Mini estudio sin fila propia: solo números. */
    r = lee(BUENA); r.g.estudioInvitados_ = () => ['cuenta@ejemplo.test', 'sinfila@ejemplo.test'];
    const inv = r.g.estudioInvitadosRobot_(); ok(inv.ok && inv.invitados === 2 && inv.sin_fila === 1 && !/@/.test(JSON.stringify(inv)), 'estudio_invitados: cuántos no tienen fila, sin correos');
    r = lee(null); ok(r.g.estudioInvitadosRobot_().ok === false, '…y si la hoja no se puede leer, lo dice'); }
  /* Una sola regla: nadie más vuelve a leer el otro correo del perfil para decidir quién es. La Revisión de permisos
     (sombrapermisos.js, temporal) solo cuenta y no decide: que su copia sea exacta y que nadie use su respuesta lo cuida
     .github/sombra-permisos.js. */
  const usan = fs.readdirSync(DIR).filter(f => f.endsWith('.js') && f !== 'sombrapermisos.js' && /ses\.email_alterno/.test(leer(f)));
  ok(usan.join() === 'puertaadmin.js' && !/email_alterno/.test(fs.readFileSync(path.join(RAIZ, 'voz-chico', 'chico.js'), 'utf8')), 'una sola función decide de quién es la sesión: hubFichasDe_ (puertaadmin.js)' + (usan.length > 1 ? ' · también en ' + usan.join(', ') : '')); }

if (fallos) { console.log('::error::Puerta de administradores: ' + fallos + ' fallo(s). Mira apps-script/puertaadmin.js y la Decisión 222.'); process.exit(1); }
console.log('Puerta de administradores: OK');
