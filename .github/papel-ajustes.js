/* Los ajustes de Alma piden en el servidor el papel de su pantalla (apps-script/papelajustes.js). Aquí, con cuentas
   inventadas y sin tocar nada real: quién puede, quién no, y que un ajuste nuevo de hubApi_ no se quede sin anotar.
   Uso: node .github/papel-ajustes.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(__dirname, '..');
const leer = f => { try { return fs.readFileSync(path.join(DIR, f), 'utf8'); } catch (e) { return ''; } };
let fallos = 0; const ok = (b, q) => { console.log((b ? '✓ ' : '::error::✗ ') + q); if (!b) fallos++; };
const COD = leer('Código.js'), PAPEL = leer('papelajustes.js');
const fun = n => { const i = COD.indexOf('\nfunction ' + n + '('); return COD.slice(i, COD.indexOf('\n}', i) + 2); };
const HUB = fun('hubApi_');

/* hubApi_ de verdad; cada función a la que llama es un doble que solo anota su nombre. */
function hub(ses, action, extra) {
  const S = { llamo: [], conto: 0 }, g = { console: { log() {}, warn() {}, error() {} }, CUPO_ACC_ALMA_: [], CUPO_PAUSA_ALMA_: '',
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'HUB_TOKEN' ? 'llave-de-prueba' : null) }) } };
  [...new Set([...HUB.matchAll(/\b(\w+_)\(/g)].map(m => m[1]))].forEach(n => { g[n] = () => { S.llamo.push(n); return { ok: true }; }; });
  Object.assign(g, { creatorLecturaPuerta_: () => null, sesionLogin_: () => { S.con = 'guardada'; return ses; }, sesionFresca_: () => { S.con = 'recien'; return ses; }, sesionRapida_: () => ses, hubApiPrivado_: () => null, hubPuertaAdmin_: () => null, json_: x => x, sombraPermisos_: () => { S.conto++; } });
  delete g.hubApi_; if (PAPEL) { delete g.hubAjustePapelNo_; delete g.hubAjusteEs_; delete g.hubAjusteApaga_; delete g.hubAjusteQuien_; g.adminsOp_ = () => []; }
  vm.createContext(g); vm.runInContext(PAPEL + HUB, g);
  const r = g.hubApi_(Object.assign({ hub: 1, action, token: 'llave-de-prueba', session: ses ? 'x.y' : null }, extra || {}));
  return { r, S, paso: S.llamo.some(n => /^(hub(Set|Mejora|Auto|Purgar)\w*_|dsDecidir_)$/.test(n)) };
}
const u = apps => ({ email: 'persona@ejemplo.test', apps });
const PRINCIPAL = [u({ mi: 'admin_principal' }), u({ epi: 'admin' }), { email: 'a@ejemplo.test', perm_mi: 'admin_principal' }], SECUNDARIO = [u({ mi: 'admin_secundario' }), u({ hola: 'admin2', epi: 'tecnico' })];
const NADIE = [u({ epi: 'tecnico' }), u({ mi: 'propietario' }), u({}), { email: 'x@ejemplo.test' }, u({ mi: 'administrativo' }), { apps: { mi: 'admin_principal' } }];
const DEL_PRINCIPAL = ['setControl', 'setEscalamiento', 'dsDecidir'], DE_ADMINS = ['setPrompt', 'setConocimiento', 'setPropiedadDato', 'automejora', 'purgarAutomejora', 'mejoraEditar', 'mejoraEliminar', 'mejoraVerificar'];
DEL_PRINCIPAL.concat(DE_ADMINS).forEach(a => {
  const p = DEL_PRINCIPAL.includes(a);
  ok(PRINCIPAL.every(s => hub(s, a).paso), a + ': el principal lo guarda');
  ok(SECUNDARIO.every(s => hub(s, a).paso === !p), a + (p ? ': el secundario no (no ve esa pantalla)' : ': el secundario lo guarda, como hoy'));
  ok(NADIE.every(s => { const h = hub(s, a); return !h.paso && h.r.ok === false; }), a + ': otro papel no');
  const s = hub(null, a); ok(!s.paso && s.r.error === 'session', a + ': sin sesión no; pide entrar de nuevo');
});
ok(!hub(u({ epi: 'tecnico' }), 'setPrompt', { rol: 'admin', apps: { mi: 'admin_principal' }, email: 'otra@ejemplo.test' }).paso, 'el papel sale del perfil comprobado, no de lo que manda la página');
{ const h = hub(u({ epi: 'tecnico' }), 'setPrompt'); ok(h.S.conto === 1, 'la Revisión de permisos sigue contando antes de responder'); }
['prompts', 'setAuto', 'cola', 'inicio'].forEach(a => ok(PRINCIPAL.concat(SECUNDARIO).every(s => hub(s, a).r.ok === true), a + ': lo demás sigue igual'));

/* La sesión de un ajuste se comprueba en el momento; lo demás sigue con la hora de caché. */
{ const todas = DEL_PRINCIPAL.concat(DE_ADMINS);
  ok(todas.every(a => hub(PRINCIPAL[0], a).S.con === 'recien'), 'los once ajustes comprueban la sesión en el momento');
  ok(['prompts', 'setAuto', 'cola', 'inicio', 'constructor', ''].every(a => hub(PRINCIPAL[0], a).S.con === 'guardada'), 'lo demás no le pregunta de más al login');
  const h = todas.map(a => hub(Object.assign({ firma_local: true }, PRINCIPAL[0]), a));
  ok(h.every(x => !x.paso && x.r.ok === false && x.r.sin_login === true && /login no contesta/.test(x.r.error) && /No se guardó/.test(x.r.error)), 'si el login no contesta no se guarda y se dice, sin sacar a nadie de su sesión');
  ok(hub(Object.assign({ firma_local: true }, PRINCIPAL[0]), 'inicio').r.ok === true, 'si el login no contesta, leer sigue igual'); }
/* De verdad (sesionFresca_, sesionLogin_ y su caché), con un login de prueba: cuántas veces se le pregunta y qué pasa al cambiar un papel. */
{ const nada = { getProperty: k => (k === 'HUB_TOKEN' ? 'llave-de-prueba' : null), setProperty() {} }, L = { veces: 0, perfil: PRINCIPAL[0], caido: false }, M = {}, T = [];
  const g = { console: { log() {}, warn() {}, error() {} }, CUPO_ACC_ALMA_: [], CUPO_PAUSA_ALMA_: '', PropertiesService: { getScriptProperties: () => nada } };
  [...new Set([...HUB.matchAll(/\b(\w+_)\(/g)].map(m => m[1]))].forEach(n => { g[n] = () => { T.push(n); return { ok: true }; }; });
  Object.assign(g, { creatorLecturaPuerta_: () => null, hubApiPrivado_: () => null, hubPuertaAdmin_: () => null, json_: x => x, LOGIN_URL_: 'x', llave_: () => 'x', cupoAgotado_: () => false, candadoTomar_: () => () => {},
    sesionClave_: x => 'ses_' + x, sesionLocal_: () => Object.assign({}, PRINCIPAL[0], { firma_local: true }), CacheService: { getScriptCache: () => ({ get: k => M[k] || null, put: (k, v) => { M[k] = v; }, remove: k => { delete M[k]; } }) },
    uf_: () => { L.veces++; if (L.caido) throw new Error('sin respuesta'); return { getContentText: () => JSON.stringify(L.perfil ? { ok: true, profile: L.perfil } : { ok: false, error: 'session' }) }; } });
  ['hubApi_', 'sesionLogin_', 'sesionFresca_', 'hubAjustePapelNo_', 'hubAjusteEs_', 'hubAjusteApaga_', 'hubAjusteQuien_', 'sesionLoginRemota_'].forEach(n => { delete g[n]; });
  vm.createContext(g); vm.runInContext(PAPEL + HUB + ['sesionFresca_', 'sesionLogin_', 'sesionLoginRemota_'].map(fun).join('\n'), g);
  const pide = (a, valores) => { T.length = 0; const r = g.hubApi_({ hub: 1, action: a, session: 'x.y', valores }); return { r, paso: T.some(n => /^(hub(Set|Mejora|Auto|Purgar)\w*_|dsDecidir_)$/.test(n)) }; };
  let n = 0; const van = f => { n = L.veces; f(); return L.veces - n; };
  ok(van(() => { for (let i = 0; i < 20; i++) pide('inicio'); }) === 1, 'veinte lecturas: una sola pregunta al login, como hoy');
  ok(van(() => pide('setPrompt')) === 1 && van(() => pide('inicio')) === 0, 'guardar un ajuste: una pregunta al login, y lo que sigue aprovecha esa respuesta');
  L.perfil = NADIE[0]; ok(!pide('setPrompt').paso, 'un papel que se acaba de quitar ya no guarda');
  L.perfil = null; ok(pide('setControl').r.error === 'session', 'una sesión cerrada pide entrar de nuevo');
  L.perfil = PRINCIPAL[0]; L.caido = true; const c = pide('setPrompt'); ok(!c.paso && c.r.sin_login === true && pide('inicio').r.ok === true, 'login caído: el ajuste no se guarda y lo dice; el Hub sigue abierto');
  /* Frenar a Alma con el login caído: solo con la sesión guardada de un principal, y solo si el pedido no trae nada más. */
  const FRENA = [{ TOGGLE: 'OFF' }, { toggle: ' off ' }, { MODO: 'SOMBRA' }, { TOGGLE: 'OFF', MODO: 'SOMBRA' }];
  const NO_FRENA = [{ TOGGLE: 'ON' }, { MODO: 'AUTO' }, { MODO: 'BORRADOR' }, { TOGGLE: 'OFF', MODO: 'AUTO' }, { TOGGLE: 'OFF', toggle: 'ON' }, { TOGGLE: 'OFF', SOLO_RESERVA: 'X' }, { HORARIO: 'OFF' }, { TOGGLE: ['OFF'] }, {}, null, 'OFF', ['OFF']];
  const guardada = p => { Object.keys(M).forEach(k => delete M[k]); if (p) M['ses_x.y'] = JSON.stringify(p); };
  [PRINCIPAL[0], Object.assign({ firma_local: true }, PRINCIPAL[0])].forEach(s => {
    ok(FRENA.every(v => { guardada(s); return pide('setControl', v).paso; }), 'login caído: frenar a Alma se guarda con la sesión guardada del principal' + (s.firma_local ? ' (también la comprobada por su firma)' : ''));
    ok(NO_FRENA.every(v => { guardada(s); const x = pide('setControl', v); return !x.paso && x.r.sin_login === true; }), 'login caído: encender, o frenar junto con otra cosa, espera al login'); });
  ok(SECUNDARIO.concat(NADIE).every(s => { guardada(s); const x = pide('setControl', { TOGGLE: 'OFF' }); return !x.paso && x.r.ok === false; }), 'login caído: frenar a Alma sigue siendo solo del principal');
  ok(['setPrompt', 'setEscalamiento', 'dsDecidir'].every(a => { guardada(PRINCIPAL[0]); return !pide(a, { TOGGLE: 'OFF' }).paso; }), 'login caído: ningún otro ajuste pasa por traer un freno');
  guardada(PRINCIPAL[0]); L.caido = false; ok(pide('setPrompt').paso, 'cuando el login vuelve, se guarda sin esperar'); }
{ const H = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'), m = /\n  (ajusteNo\(r, siNo\) \{[^\n]*\})\n/.exec(H), f = m && vm.runInNewContext('({' + m[1] + '})').ajusteNo;
  ok(!!f && f({ ok: false, error: 'frase', sin_login: true }, 'otra') === 'frase' && f({ ok: false, error: 'red' }, 'otra') === 'otra' && f(null, 'otra') === 'otra' && (H.match(/\.ajusteNo\(/g) || []).length >= 6, 'la página muestra la frase del Hub cuando el login no contesta'); }

/* La página: el freno sale primero y solo; si lo demás falla, lo dice. */
async function pagina() {
  const H = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'), i = H.indexOf('\n  ctrlAutosave() {'), src = H.slice(i, H.indexOf('\n  }\n', i) + 4);
  const corre = async (ctrl, resp) => { const pedidos = [], g = { clearTimeout() {}, setTimeout: f => f(), console, Promise, Object, String };
    g.window = g; g.ALMA = { hasApi: () => true, setControl: v => { pedidos.push(JSON.parse(JSON.stringify(v))); return Promise.resolve(resp(v)); } };
    const o = vm.runInNewContext('({' + src + '})', g);
    o.state = { almaCtrl: ctrl, alma: { control: [{ clave: 'TOGGLE', valor: 'ON' }] } }; o.almaCtrlOriginal = () => ({ TOGGLE: 'ON', MODO: 'AUTO', HORARIO: 'ON' });
    o.ajusteNo = (r, n) => (r && r.sin_login ? r.error : n); o.setState = f => Object.assign(o.state, typeof f === 'function' ? f(o.state) : f);
    o.ctrlAutosave(); await new Promise(r => setImmediate(r)); return { pedidos, nota: o.state.almaControlNota, queda: o.state.almaCtrl }; };
  const caido = v => (JSON.stringify(v) === '{"TOGGLE":"OFF"}' ? { ok: true } : { ok: false, sin_login: true, error: 'frase' });
  const a = await corre({ TOGGLE: 'OFF', MODO: 'AUTO', HORARIO: 'OFF' }, caido);
  ok(a.pedidos.length === 2 && JSON.stringify(a.pedidos) === '[{"TOGGLE":"OFF"},{"HORARIO":"OFF"}]' && /ya quedó frenada/.test(a.nota) && /frase/.test(a.nota) && !!a.queda, 'la página manda el freno primero y solo; si lo demás no se guarda, lo dice');
  const b = await corre({ TOGGLE: 'OFF', MODO: 'AUTO', HORARIO: 'ON' }, () => ({ ok: true })); ok(b.pedidos.length === 1 && b.queda === null, 'un solo cambio, un solo pedido');
  const c = await corre({ TOGGLE: 'ON', MODO: 'BORRADOR', HORARIO: 'OFF' }, () => ({ ok: true })); ok(c.pedidos.length === 1, 'sin freno, todo junto como siempre');
}

/* El mismo cálculo que la página. */
{ const w = { document: { cookie: '' }, location: { hostname: 'x', search: '', hash: '' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, addEventListener() {}, console };
  w.window = w; let igual = false;
  try {
    vm.createContext(w); vm.runInContext(fs.readFileSync(path.join(RAIZ, 'js/sa-session.js'), 'utf8'), w);
    const g = vm.createContext({}); vm.runInContext(PAPEL, g);
    const V = ['', 'admin', 'admin2', 'admin_principal', 'admin_secundario', ' Admin ', 'tecnico']; igual = true;
    V.forEach(a => V.forEach(b => V.forEach(c => [{ apps: { hub: a, mi: b, epi: c } }, { perms: { perm_hub: a, perm_mi: b } , perm_epi: c }].forEach(p => { if ((w.SA.rolDePerfil(p) || '') !== g.hubPapelPerfil_(p)) igual = false; }))));
  } catch (e) { console.log(String(e)); }
  ok(igual, 'el papel se calcula igual que en la página (SA.rolDePerfil)'); }

/* Frenar a Alma: queda guardado, anotado con quién fue y avisado al principal en el momento. */
{ const caja = (filas, falla) => { const v = { log: [], correos: [], app: [], hoja: filas }, g = { console: { log() {}, warn() {}, error() {} }, CFG: { TAB_CONTROL: 'C', TAB_LOG: 'L', TZ: 'x', WHATSAPP_JUAN: '' }, CTRL_NUM_: null, NUM_KEYS: ['ESPERA'], CONTROL_DESC_: {}, celdaSegura_: x => x,
    repararControl_() {}, candadoTomar_: () => null, leerControl_: () => v.hoja, Utilities: { formatDate: () => '10:30' }, adminsOp_: () => [{ email: 'jefe@ejemplo.test', principal: true }, { email: 'otra@ejemplo.test', alternos: ['alterna@ejemplo.test'] }],
    chatPrincipal_: () => ({ email: 'jefe@ejemplo.test' }), notificar_: (w, a, t) => { if (falla) throw new Error('sin cupo'); v.correos.push(a + ' ' + t); }, pushA_: (e, a, t, u, de) => { v.app.push({ e, t: a + ' ' + t, de }); } };
    g.hoja_ = n => (n === 'L' ? { appendRow: f => { if (falla === 'log') throw new Error('sin hoja'); v.log.push(f); } } : { getLastRow: () => v.hoja.length, getRange: (f, c) => ({ getValues: () => v.hoja.map(x => x.slice()), setValue: x => { v.hoja[f - 1][c - 1] = x; } }), appendRow: f => v.hoja.push(f) });
    vm.createContext(g); vm.runInContext(PAPEL + fun('hubSetControl_'), g); v.pon = (val, ses) => g.hubSetControl_(val, g.hubAjusteQuien_ && g.hubAjusteQuien_(ses)); return v; };
  const base = () => [['clave', 'valor'], ['TOGGLE', 'ON'], ['MODO', 'AUTO'], ['HORARIO', 'ON']], ses = Object.assign({}, PRINCIPAL[0], { email: 'Alterna@ejemplo.test' });
  [{ TOGGLE: 'OFF' }, { MODO: 'SOMBRA' }, { toggle: ' off ' }].forEach(val => { const v = caja(base()); v.pon(val, ses);
    ok(v.correos.length === 1 && v.app.length === 1 && v.app[0].e.join() === 'jefe@ejemplo.test' && v.app[0].de.nivel === 1 && /administrador principal n\.º 2/.test(v.app[0].t) && /10:30/.test(v.app[0].t), 'frenar a Alma (' + JSON.stringify(val) + ') avisa en el momento al principal, con quién fue y la hora');
    ok(v.log.length === 1 && /por administrador principal n\.º 2$/.test(v.log[0][9]) && !/@/.test(JSON.stringify([v.log, v.correos, v.app[0].t])), 'queda anotado quién fue, sin su correo'); });
  { const v = caja(base()); v.pon({ TOGGLE: 'OFF' }, Object.assign({ firma_local: true }, ses)); ok(/login sin responder/.test(v.log[0][9]), 'con el login caído también queda anotado, y lo dice');
    v.pon({ TOGGLE: 'OFF' }, ses); ok(v.correos.length === 1 && v.log.length === 1, 'si ya estaba frenada no avisa otra vez');
    v.pon({ TOGGLE: 'ON' }, ses); ok(v.correos.length === 1 && v.log.length === 2 && v.hoja[1][1] === 'ON', 'encenderla se anota y no avisa'); }
  { const v = caja(base()); v.pon({ HORARIO: 'OFF', MODO: 'BORRADOR' }, ses); ok(!v.correos.length && !v.app.length && v.log.length === 1, 'otro ajuste se anota y no avisa'); }
  ['aviso', 'log'].forEach(q => { const v = caja(base(), q), r = v.pon({ TOGGLE: 'OFF' }, ses); ok(r.ok === true && v.hoja[1][1] === 'OFF' && v.app.length === 1, 'si falla ' + (q === 'log' ? 'el registro' : 'el correo') + ', el freno queda guardado y el aviso de la app sale'); });
  ok(/hubSetControl_\(body\.valores \|\| \{\}, hubAjusteQuien_\(ses\)\)/.test(HUB), 'quién fue sale de la sesión comprobada, no de lo que manda la página'); }

/* Instrucciones: solo las de la lista. */
{ const g = { console: { log() {}, warn() {}, error() {} }, NOTAS_PROMPTS: { REDACTOR: '', VOZ_HUMANA: '' }, promptsRespaldo_: () => ({ REDACTOR: 'a', VOZ: 'b' }), PROMPTS_: {}, CFG: { TZ: 'x', TAB_INSTRUCCIONES: 'I' }, filas: [['clave', 'prompt', 'notas']],
    leerTabla_: () => [], candadoTomar_: () => () => {}, Utilities: { formatDate: () => 'hoy' }, regMejora_() {}, celdaSegura_: x => x };
  g.hoja_ = () => ({ getLastRow: () => g.filas.length, getRange: () => ({ getValues: () => g.filas.map(f => [f[0]]) }), appendRow: f => g.filas.push(f) });
  vm.createContext(g); vm.runInContext(PAPEL + fun('hubSetPrompt_'), g);
  ok(['redactor', 'VOZ', 'VOZ_HUMANA'].every(k => g.hubSetPrompt_(k, 'texto').ok) && g.filas.length === 4, 'una instrucción de la lista se guarda');
  ok(['INVENTADA', 'constructor', '__PROTO__', 'toString', '=X'].every(k => g.hubSetPrompt_(k, 'texto').ok === false) && g.filas.length === 4, 'una que no está en la lista no se guarda'); }

/* Una acción nueva de hubApi_ que no recibe la sesión se anota: con papel en HUB_AJUSTES_PAPEL_ o aquí, porque solo lee o es
   el trabajo diario de una conversación y no un ajuste. */
const SIN_AJUSTES = (' tutoriales mejoras acciones accionHecha usoIA usoMensual prompts setAuto setBorrador enviarAhora retener proponerMejora ajustarBorrador guestReview enviarReview reviewHuesped ' +
  'respuestaReview publicarRespuesta apelacionReview hilo redactarHub promesaCerrar limpiezas pasos waNumeros resolver reservaInfo calendarioProp programados programar adelantar cancelarProg editarProg ' +
  'probarPush pushLog foto votar dsPropuestas ').split(' ');
{ const g = vm.createContext({}); vm.runInContext(PAPEL + ';var L = typeof HUB_AJUSTES_PAPEL_ === "object" ? HUB_AJUSTES_PAPEL_ : {};', g);
  const faltan = HUB.split(/\n(?=      case ')/).slice(1).filter(p => !/\bses\b/.test(p.replace(/\/\/.*$/gm, ''))).flatMap(p => [...p.matchAll(/case '(\w+)'/g)].map(m => m[1])).filter(a => !g.L[a] && !SIN_AJUSTES.includes(a));
  ok(!faltan.length, 'toda acción sin sesión está anotada' + (faltan.length ? ': falta ' + faltan.join(', ') + ' (en HUB_AJUSTES_PAPEL_ de apps-script/papelajustes.js si guarda ajustes; si no, en SIN_AJUSTES de esta prueba)' : '')); }
pagina().catch(e => ok(false, 'la página: ' + e)).then(() => {
if (fallos) { console.log('::error::Papel para cambiar ajustes: ' + fallos + ' fallo(s). Mira apps-script/papelajustes.js.'); process.exit(1); }
console.log('Papel para cambiar ajustes: bien.');
});
