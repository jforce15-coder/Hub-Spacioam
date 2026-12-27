/* Puerta de administradores (apps-script/puertaadmin.js; Juan, 27-dic-2026: «Sí, publícala»).
   Sin red ni Google; todos los correos son inventados. Comprueba:
   1. hubApi_ llama a la puerta justo después de comprobar la sesión y antes de cualquier acción (y una sola vez).
   2. Administrador por su perfil firmado (admin_principal, admin, admin_secundario, admin2 en cualquier app) o por
      Control de usuarios (correo o alterno). Técnico, socio, familia o sin rol: no.
   3. Una sesión que no es de administrador se rechaza con «admin» en cualquier acción que no sea de invitados.
   4. Las acciones de invitados existen en hubApi_ y su función revisa quién llama.
   5. Sin sesión (llave antigua) la puerta no decide; apagada a mano (HUB_PUERTA_ADMIN=0) deja pasar y lo anota.
   Decisión 222 (docs/decisiones/222-una-sola-puerta-de-administradores.md)
     node .github/puerta-admin.js [raíz del repo] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = process.argv.slice(2).filter(a => !/^--/.test(a))[0] || path.join(__dirname, '..'), DIR = path.join(RAIZ, 'apps-script');
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
let fallos = 0;
const ok = (c, m) => { if (c) console.log('✓ ' + m); else { fallos++; console.log('::error::✗ ' + m); } };

/* 1. El cableado en hubApi_. */
const cod = leer('Código.js'), ini = cod.indexOf('function hubApi_(body) {'), fin = cod.indexOf('\n}\n', ini);
const hub = cod.slice(ini, fin);
const iSes = hub.indexOf("marcaAcceso_('HUB_ULTIMA_LLAVE')"), iPuerta = hub.indexOf('hubPuertaAdmin_(ses, body)'), iSwitch = hub.indexOf('switch (body.action)');
ok(ini >= 0 && iPuerta > iSes && iSes > 0, 'hubApi_ llama a la puerta después de comprobar la sesión');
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
ok(m.hubPuertaAdmin_(null, { action: 'pendientes' }) === null, 'sin sesión (llave antigua) la puerta no decide: hubApi_ ya lo revisó');
m.HUB_PUERTA_INVITADOS_.forEach(a => ok(m.hubPuertaAdmin_(tec, { action: a }) === null, 'invitados: «' + a + '» llega a su propia regla'));
const apagada = mundo({ HUB_PUERTA_ADMIN: '0' }, ADM);
ok(apagada.hubPuertaAdmin_(tec, { action: 'pendientes' }) === null && apagada.__avisos.some(x => /apagada/.test(x)), 'apagada a mano deja pasar y lo anota');
ok(mundo({ HUB_PUERTA_ADMIN: '1' }, ADM).hubPuertaAdmin_(tec, { action: 'pendientes' }).error === 'admin', 'cualquier otro valor la deja cerrada');

/* 4. Cada acción de invitados existe en hubApi_ y su función mira quién llama (ses). */
const todo = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).map(leer).join('\n');
m.HUB_PUERTA_INVITADOS_.forEach(a => {
  const caso = hub.match(new RegExp("case '" + a + "': return json_\\((\\w+)\\((ses)\\b"));
  ok(!!caso, 'invitados: «' + a + '» está en hubApi_ y recibe la sesión');
  if (!caso) return;
  const i = todo.indexOf('function ' + caso[1] + '('), cuerpo = i >= 0 ? todo.slice(i, todo.indexOf('\n}', i)) : '';
  ok(/\bses\b|\bllave\b/.test(cuerpo.split('\n').slice(1).join('\n')), 'invitados: ' + caso[1] + ' revisa la sesión o la llave');
});

if (fallos) { console.log('::error::Puerta de administradores: ' + fallos + ' fallo(s). Mira apps-script/puertaadmin.js y la Decisión 222.'); process.exit(1); }
console.log('Puerta de administradores: OK');
