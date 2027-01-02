/* Ajustes de notificaciones por tipo (#551, apps-script/notifajustes.js) con dobles: sin hoja, sin OneSignal, sin Google.
   Juan, 16-nov-2026: ajustes como los de WhatsApp en iOS, por tipo (urgentes, huéspedes, equipo, socios y pendientes de
   Alma), guardados por usuario en el Hub, que la app de Alma aplica al armar cada notificación y el Hub web respeta.
   1. Clasificación: cada notificación cae en UN tipo, y solo notifTipo_ lo decide (lo urgente primero, salvo conferencia).
   2. Ajustes por usuario: sin sesión no hay nada; cada quien guarda los suyos (con su alterno, el del administrador); lo
      que no sirve queda de fábrica; las etiquetas de OneSignal quedan al día (si · oculto · no) sin tocar a nadie más.
   3. Lo que la app recibe (vozAvisos): el tipo de cada aviso, los ajustes de quien pregunta y el número del ícono solo con
      los tipos que lo tienen encendido.
   4. Hub web (pushA_ y pushNuevo_): quien lo apagó no lo recibe, quien lo ocultó recibe «Alma te dejó un mensaje» y, si
      nadie cambió ese tipo, el envío es exactamente el de antes.
   5. Los ganchos en el código y la pantalla (alma/avisos.html) con los componentes de Ajustes.
   6. «Probar con Siri» (16-nov-2026): solo el principal con su sesión; la prueba llega a la app sin voz ni historial.
   7. Los pasos del anillo (16-nov-2026): llegan con vozAvisos, se guardan los últimos 30 por usuario, con origen «app» y
      sin datos personales.
   8. Conversación continua en Modo calle y conferencia (16-nov-2026): sin despedidas y sin colgar; la app cierra sola
      tras un silencio (los segundos van en la ficha).
   node .github/notif-ajustes.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const JUAN = { email: 'juan@x.com', nombre: 'Juan Ovalle', principal: true, tels: ['50200000000'], alternos: ['juan.alterno@x.com'] };
const ANA = { email: 'ana@x.com', nombre: 'Ana', principal: false, tels: [], alternos: [] };

function caja(o) {
  o = o || {};
  const props = Object.assign({}, o.props || {}), cache = {}, llamadas = [], logs = [];
  const lock = { tryLock: () => true, waitLock() {}, releaseLock() {} };
  const resp = (code, j) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(j || {}) });
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, Date,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props) }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; }, getAll: () => ({}), putAll() {} }) },
    LockService: { getScriptLock: () => lock, getUserLock: () => lock },
    Utilities: { base64EncodeWebSafe: b => Buffer.from(typeof b === 'string' ? b : Buffer.from(b)).toString('base64url'),
      computeDigest: (a, t) => Array.from(require('crypto').createHash('md5').update(String(t)).digest()), DigestAlgorithm: { MD5: 'md5' }, Charset: { UTF_8: 'utf8' } },
    ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ after: () => ({ create() {} }) }) }) },
    CFG: { HUB_URL: 'https://hub.x', TZ: 'America/Guatemala' },
    uf_: (url, op) => { const b = op && op.payload ? JSON.parse(op.payload) : null; llamadas.push({ url, metodo: op && op.method, auth: op && op.headers && op.headers.Authorization, body: b }); return resp(200, { id: 'n' + llamadas.length, recipients: 1 }); },
    adminsOp_: () => [JUAN, ANA], adminPorEmail_: e => [JUAN, ANA].filter(a => a.email === String(e).toLowerCase())[0] || null,
    esAdminPrincipal_: a => !!(a && a.principal), vozColaLock_: () => lock,
    paraClaudePrincipalSes_: s => { const a = s && s.email ? [JUAN, ANA].filter(x => x.email === String(s.email).toLowerCase() || x.alternos.indexOf(String(s.email).toLowerCase()) >= 0)[0] : null; return a && a.principal ? a : null; },
    retClave_: a => 'VOZ_RET_' + a.email.replace(/\W/g, ''), retLeer_: () => o.rets || [], retMencionado_() {},
    pendFilas_: () => [], normTel_: t => String(t), tituloCorto_: (t, n) => String(t || '').slice(0, n),
    hojaCrear_: () => ({ getLastColumn: () => 15, appendRow() {}, getLastRow: () => 1, getRange: () => ({ setValues() {} }) }),
    sinEmoji_: s => String(s || ''), s_: x => (x == null ? '' : String(x)), logPush_: (...a) => logs.push(a)
  };
  vm.createContext(ctx); require('./privado-dobles')(ctx);   // la puerta de lo privado: aquí nada es privado (privado.js)
  ['candado.js', 'avisotexto.js', 'calle.js', 'voz.js', 'orbita.js', 'pendientes.js', 'almaabre.js', 'puertaadmin.js', 'notifajustes.js', 'anillo.js', 'pushdestino.js', 'mensajes.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  /* pushA_ y pushNuevo_, sacadas de Código.js tal cual */
  const COD = leer('Código.js');
  const sacar = n => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(COD); if (!m) throw new Error('no encontré ' + n + ' en Código.js'); return m[0]; };
  vm.runInContext(sacar('pushA_') + '\n' + sacar('pushNuevo_'), ctx, { filename: 'Código.js (push)' });
  return { ctx, props, llamadas, logs };
}

/* ── 1. Clasificación ── */
{
  const { ctx } = caja();
  const T = a => ctx.notifTipo_(a);
  const casos = [
    [{ tipo: 'huesped_espera', nivel: 1 }, 'urgentes', 'un huésped esperando al equipo (nivel 1) es urgente'],
    [{ tipo: 'promesa_vencida', nivel: 1 }, 'urgentes', 'una promesa vencida (nivel 1) es urgente'],
    [{ tipo: 'vigilancia_paso', nivel: 1 }, 'urgentes', 'lo que vigilaba y pasó (nivel 1) es urgente'],
    [{ tipo: 'huesped_espera', nivel: 2 }, 'huespedes', 'un huésped sin urgencia va a Huéspedes'],
    [{ origen: 'decision', nivel: 2 }, 'huespedes', 'una decisión del equipo sobre un huésped va a Huéspedes'],
    [{ origen: 'reserva' }, 'huespedes', 'un cambio de reserva va a Huéspedes'],
    [{ origen: 'mensaje' }, 'huespedes', 'un mensaje nuevo de un huésped va a Huéspedes'],
    [{ origen: 'socio', nivel: 2 }, 'socios', 'lo que pide un socio va a Socios'],
    [{ origen: 'chat', nivel: 2 }, 'equipo', 'alguien del equipo que pide un cambio va a Equipo'],
    [{ origen: 'encargo' }, 'equipo', 'un encargo cumplido va a Equipo'],
    [{ origen: 'recepcion' }, 'equipo', 'un WhatsApp de Recepción va a Equipo'],
    [{ tipo: 'claude_listo', nivel: 2 }, 'pendientes', 'un cambio por unir va a Pendientes de Alma'],
    [{ tipo: 'correo_respuesta', nivel: 2 }, 'pendientes', 'un correo va a Pendientes de Alma'],
    [{ tipo: 'vuelo_aterrizo', nivel: 3 }, 'pendientes', 'un aviso de vuelo va a Pendientes de Alma'],
    [{ origen: 'segundo_plano', nivel: 3 }, 'pendientes', 'lo que terminó en segundo plano va a Pendientes de Alma'],
    [{ origen: 'conferencia', conferencia: true, nivel: 1 }, 'pendientes', 'lo que él pidió en conferencia (nivel 1) no cuenta como urgente'],
    [{}, 'pendientes', 'sin nada que lo ubique: Pendientes de Alma'],
    [null, 'pendientes', 'sin aviso: Pendientes de Alma']
  ];
  casos.forEach(([a, k, m]) => ok(T(a) === k, '1 · ' + m + ' (' + T(a) + ')'));
  const tipos = ctx.NOTIF_TIPOS_.map(t => t.k);
  ok(JSON.stringify(tipos) === JSON.stringify(['urgentes', 'huespedes', 'equipo', 'socios', 'pendientes']), '1 · los 5 tipos de Juan, en su orden');
  /* Cada tipo de avisotexto.js cae en uno de los 5, con su nivel de siempre */
  const ts = (leer('avisotexto.js').match(/case '([a-z_]+)'/g) || []).map(x => x.slice(6, -1));
  ok(ts.length > 15 && ts.every(t => tipos.indexOf(T({ tipo: t, nivel: 2 })) >= 0), '1 · cada notificación de avisotexto.js tiene su tipo (' + ts.length + ')');
  /* Un solo lugar: nadie más decide el tipo por su cuenta */
  const otros = fs.readdirSync(DIR).filter(f => /\.js$/.test(f) && f !== 'notifajustes.js').filter(f => /function notifTipo_|NOTIF_ORIGEN_\s*=/.test(leer(f)));
  ok(!otros.length, '1 · notifTipo_ es el único lugar que clasifica' + (otros.length ? ': también ' + otros.join(', ') : ''));
}

/* ── 2. Ajustes por usuario ── */
{
  const { ctx, props, llamadas } = caja({ props: { ONESIGNAL_APP_ID: 'app1', ONESIGNAL_KEY: 'os_v2_prueba' } });
  ok(!ctx.notifAjustesApi_(null).ok && !ctx.notifAjustesGuardarApi_(null, { tipo: 'huespedes', ajuste: { sonido: false } }).ok && !props.NOTIF_AJUSTES,
    '2 · sin sesión (la llave vieja del Hub) no se lee ni se guarda nada');
  ok(!ctx.notifAjustesApi_({}).ok && !ctx.notifAjustesApi_({ email: '  ' }).ok, '2 · sin correo en la sesión, tampoco');
  const l = ctx.notifAjustesApi_({ email: JUAN.email });
  const h = l.tipos.filter(t => t.k === 'huespedes')[0], u = l.tipos.filter(t => t.k === 'urgentes')[0];
  ok(l.ok && l.tipos.length === 5 && h.nombre === 'Huéspedes' && h.que && h.ajuste.bloqueada && h.ajuste.centro && h.ajuste.banner && h.ajuste.sonido && h.ajuste.numero && !h.ajuste.siri && h.ajuste.vista === 'siempre' && h.ajuste.agrupar === 'auto' && u.ajuste.siri,
    '2 · de fábrica todo llega como hoy, y Siri solo en Urgentes');
  ok(!ctx.notifAjustesGuardarApi_({ email: JUAN.email }, { tipo: 'clima', ajuste: {} }).ok, '2 · un tipo que no existe no se guarda');
  const g = ctx.notifAjustesGuardarApi_({ email: 'Juan.Alterno@x.com' }, { tipo: 'huespedes', ajuste: { banner: false, sonido: false, siri: true, vista: 'nunca', agrupar: 'tipo', numero: 'si', raro: 'x', bloqueada: 1 } });
  const guardado = JSON.parse(props.NOTIF_AJUSTES || '{}');
  ok(g.ok && guardado[JUAN.email] && !guardado['juan.alterno@x.com'], '2 · con su correo alterno se guarda en el del administrador');
  const gh = (guardado[JUAN.email] || {}).huespedes || {};
  ok(gh.banner === false && gh.sonido === false && gh.siri === true && gh.vista === 'nunca' && gh.agrupar === 'tipo' && gh.numero === true && gh.bloqueada === true && !('raro' in gh),
    '2 · solo las llaves conocidas, con su tipo; lo que no sirve queda de fábrica');
  ok(ctx.notifAjustesDe_(ANA.email).huespedes.banner === true && ctx.notifAjustesDe_(JUAN.email).equipo.banner === true, '2 · los de Juan no tocan los de Ana ni los otros tipos de Juan');
  ctx.notifAjustesGuardarApi_({ email: ANA.email }, { tipo: 'equipo', ajuste: { bloqueada: false, centro: false, banner: false } });
  ok(ctx.notifAjustesDe_(JUAN.email).huespedes.vista === 'nunca' && !ctx.notifLlega_(ctx.notifAjustesDe_(ANA.email).equipo), '2 · cada quien con lo suyo (Ana apagó Equipo; Juan sigue igual)');
  const os = llamadas.filter(x => /onesignal\.com\/apps\/app1\/users\/by\/external_id\//.test(x.url));
  const tj = os[0] && os[0].body.properties.tags, ta = os[1] && os[1].body.properties.tags;
  ok(os.length === 2 && os[0].metodo === 'patch' && /juan%40x\.com$/.test(os[0].url) && /ana%40x\.com$/.test(os[1].url) && os[0].auth === 'Key os_v2_prueba',
    '2 · al guardar, las etiquetas del usuario en OneSignal (por su correo, con la llave de siempre)');
  ok(tj && tj.n_huespedes === 'oculto' && tj.n_urgentes === 'si' && ta && ta.n_equipo === 'no' && Object.keys(tj).length === 5, '2 · etiquetas n_<tipo>: si · oculto · no');
  ok(g.web === true, '2 · la respuesta dice que la web quedó al día');
}

/* ── 3. Lo que la app recibe (vozAvisos) ── */
{
  const rets = [{ id: 'rt1', origen: 'segundo_plano', ts: Date.now() }, { id: 'rt2', origen: 'socio', ts: Date.now() }, { id: 'rt3', origen: 'decision', ts: Date.now() }];
  const { ctx } = caja({ rets });
  ctx.notifAjustesGuardarApi_({ email: JUAN.email }, { tipo: 'socios', ajuste: { numero: false, siri: true } });
  ctx.avisoPoner_(JUAN, 'huesped_espera', { propiedad: 'Brunelo 1808' }, 'a1', { nivel: 1 });
  ctx.avisoPoner_(JUAN, 'claude_listo', { titulo: 'Botón de facturas' }, 'a2', { nivel: 2 });
  ctx.vozAvisoPoner_(JUAN, 'Un socio pide revisar su estado de cuenta.', 'a3', { origen: 'socio' });
  ctx.vozAvisoPoner_(JUAN, 'El equipo cumplió el encargo.', 'a4', { origen: 'encargo', nivel: 3 });
  ctx.vozAvisoPoner_(JUAN, 'Ya está lo que pediste en la reunión.', 'a5', { origen: 'conferencia', conferencia: true, resultado: true, nivel: 1 });
  const r = ctx.vozAvisos_({ email: JUAN.email }, {}), por = id => (r.avisos || []).filter(x => x.id === id)[0] || {};
  ok(r.ok && por('a1').notif_tipo === 'urgentes' && por('a2').notif_tipo === 'pendientes' && por('a3').notif_tipo === 'socios' && por('a4').notif_tipo === 'equipo' && por('a5').notif_tipo === 'pendientes',
    '3 · cada aviso llega con su tipo (urgentes, pendientes, socios, equipo; lo de conferencia no es urgente)');
  const aj = r.notif_ajustes || {};
  ok(Object.keys(aj).length === 5 && aj.socios.siri === true && aj.socios.numero === false && aj.huespedes.numero === true, '3 · con los ajustes de quien pregunta, los 5 tipos');
  ok(r.pendientes === 3 && r.numero === 2, '3 · el número del ícono cuenta solo los tipos con «Número en el ícono» (' + r.numero + ' de ' + r.pendientes + ')');
  const r2 = ctx.vozAvisos_({ email: JUAN.email }, {});
  ok(r2.ok && !(r2.avisos || []).length && r2.notif_ajustes && r2.notif_ajustes.socios.siri === true, '3 · sin avisos nuevos, los ajustes igual llegan (la app los guarda)');
  ok(JSON.stringify(aj).indexOf('@') < 0, '3 · en los ajustes no va ningún correo');
}

/* ── 4. Hub web (pushA_ y pushNuevo_) ── */
{
  /* Nadie cambió nada: exactamente como antes */
  let v = caja({ props: { ONESIGNAL_APP_ID: 'app1', ONESIGNAL_KEY: 'os_v2_prueba' } });
  v.ctx.pushA_(null, 'Rojo · Brunelo', 'Un huésped espera', '', { origen: 'rojo', nivel: 1 });
  v.ctx.pushNuevo_('c1', 'Ana Pérez', 'Brunelo 1808', 'Hola, ¿a qué hora es el check-in?');
  const n0 = v.llamadas.filter(x => /notifications$/.test(x.url));
  ok(n0.length === 2 && JSON.stringify(n0[0].body.included_segments) === '["Total Subscriptions"]' && !n0[0].body.filters, '4 · si nadie cambió el tipo, el aviso a todos sale con los segmentos de siempre');
  ok(JSON.stringify(n0[1].body.filters) === JSON.stringify([{ field: 'tag', key: 'nuevos', relation: '!=', value: '0' }, { operator: 'OR' }, { field: 'tag', key: 'nuevos', relation: 'not_exists' }]),
    '4 · y el de un mensaje nuevo, con los filtros de siempre');
  /* Con ajustes: Ana apagó Huéspedes; Juan lo tiene sin vista previa */
  v = caja({ props: { ONESIGNAL_APP_ID: 'app1', ONESIGNAL_KEY: 'os_v2_prueba' } });
  v.ctx.notifAjustesGuardarApi_({ email: ANA.email }, { tipo: 'huespedes', ajuste: { bloqueada: false, centro: false, banner: false } });
  v.ctx.notifAjustesGuardarApi_({ email: JUAN.email }, { tipo: 'huespedes', ajuste: { vista: 'nunca' } });
  v.llamadas.length = 0;
  v.ctx.pushA_([JUAN.email, ANA.email, 'otro@x.com'], 'Cambio en reserva · Ana Pérez', 'Cambio de fechas: 3 – 5 dic', '', { origen: 'reserva' });
  let n = v.llamadas.filter(x => /notifications$/.test(x.url)), para = x => JSON.stringify((x.body.include_aliases || {}).external_id || []);
  const gen = n.filter(x => x.body.contents.es === 'Novedad de un huésped. Tócalo para verlo.'), comp = n.filter(x => /Cambio de fechas/.test(x.body.contents.es));
  ok(gen.length === 1 && para(gen[0]) === '["juan@x.com"]' && gen[0].body.headings.es === 'Alma', '4 · a quien puso «nunca»: solo de qué tipo es, sin el texto ni el nombre');
  ok(comp.length === 1 && para(comp[0]) === '["otro@x.com"]', '4 · el completo solo a quien no lo cambió; a quien lo apagó, nada');
  v.llamadas.length = 0; v.logs.length = 0;
  const rr = v.ctx.pushA_([ANA.email], 'Cambio en reserva', 'x', '', { origen: 'reserva' });
  ok(rr.ok && !v.llamadas.length && v.logs.length === 1 && /apagado en sus ajustes \(huespedes\)/.test(v.logs[0][5]), '4 · si todos lo apagaron, no sale nada y queda en el registro por qué');
  v.llamadas.length = 0;
  v.ctx.pushA_(null, 'Huésped sin código', 'x', '', { origen: 'huesped', nivel: 2 });
  n = v.llamadas.filter(x => /notifications$/.test(x.url));
  const f0 = JSON.stringify(n[0] && n[0].body.filters), f1 = JSON.stringify(n[1] && n[1].body.filters);
  ok(n.length === 2 && !n[0].body.included_segments && f0 === JSON.stringify([{ field: 'tag', key: 'n_huespedes', relation: 'not_exists' }, { operator: 'OR' }, { field: 'tag', key: 'n_huespedes', relation: '=', value: 'si' }]),
    '4 · aviso a todos: el completo a quien no lo cambió o lo tiene igual (n_huespedes)');
  ok(f1 === JSON.stringify([{ field: 'tag', key: 'n_huespedes', relation: '=', value: 'oculto' }]) && n[1].body.contents.es === 'Novedad de un huésped. Tócalo para verlo.', '4 · y el genérico a quien lo ocultó; a quien lo apagó (no), nada');
  v.llamadas.length = 0;
  v.ctx.pushNuevo_('c2', 'Ana Pérez', 'Brunelo 1808', 'Hola');
  n = v.llamadas.filter(x => /notifications$/.test(x.url));
  const fn = n[0] && n[0].body.filters || [];
  ok(n.length === 2 && fn.filter(x => x.operator === 'OR').length === 3 && fn.filter(x => x.key === 'nuevos').length === 4 && fn.filter(x => x.key === 'n_huespedes').length === 4,
    '4 · un mensaje nuevo: «Mensajes nuevos» y Huéspedes juntos (4 grupos) y el genérico aparte');
  ok(n[1] && n[1].body.contents.es === 'Novedad de un huésped. Tócalo para verlo.' && n[1].body.headings.es === 'Alma' && JSON.stringify(n[1].body).indexOf('Hola') < 0, '4 · el genérico no lleva el nombre ni el texto del huésped');
  /* «Solo desbloqueado» va con su texto: lo tapa el iPhone (Decisión 150 (docs/decisiones/150-el-aviso-dice-lo-que-paso.md)) */
  v.ctx.notifAjustesGuardarApi_({ email: JUAN.email }, { tipo: 'huespedes', ajuste: { vista: 'desbloqueado' } });
  v.llamadas.length = 0;
  v.ctx.pushA_([JUAN.email], 'Cambio en reserva · Ana Pérez', 'Cambio de fechas: 3 – 5 dic', '', { origen: 'reserva' });
  n = v.llamadas.filter(x => /notifications$/.test(x.url));
  ok(n.length === 1 && n[0].body.contents.es === 'Cambio de fechas: 3 – 5 dic' && n[0].body.headings.es === 'Cambio en reserva · Ana Pérez', '4 · «solo desbloqueado»: dice lo que pasó (antes, siempre el genérico)');
  v.ctx.adminsOp_ = () => [{ principal: true, email: JUAN.email }];
  const nv = v.ctx.notifVistasRobot_({});
  ok(nv.ok && nv.vistas.huespedes === 'desbloqueado' && nv.vistas.equipo === 'siempre' && JSON.stringify(nv).indexOf('@') < 0, '4 · el robot dice la vista previa de cada tipo, sin correos ni textos');
  v.llamadas.length = 0;
  v.ctx.pushNuevo_('c3', 'Recepción', 'WhatsApp de ALMA', 'Llegó un paquete', { origen: 'recepcion' });
  n = v.llamadas.filter(x => /notifications$/.test(x.url));
  ok(n.length === 1 && JSON.stringify(n[0].body.filters).indexOf('n_huespedes') < 0, '4 · Recepción es Equipo: los ajustes de Huéspedes no la tocan');
  v.llamadas.length = 0;
  v.ctx.pushA_([ANA.email], 'Prueba de ALMA', 'Si ves esto…');
  ok(v.llamadas.filter(x => /notifications$/.test(x.url)).length === 1, '4 · sin tipo (la prueba del Hub) sale como siempre');
  /* Al tocarla (Decisión 089 (docs/decisiones/089-toda-notificacion-lleva-a-su-decision.md), pushdestino.js): la tarjeta, la conversación o la lista; nunca la raíz vacía, nunca un código. */
  const urlDe = (de, u) => { v.llamadas.length = 0; v.ctx.pushA_([JUAN.email], 'Código para una extensión', 'x', u || '', de); const m = v.llamadas.filter(x => /notifications$/.test(x.url)); return m.length ? m[m.length - 1].body.url : ''; };
  ok(urlDe({ origen: 'escalado', conv: 'c-77', pend: 'pdabc12' }) === 'https://hub.x/alma/inicio.html?ver=pend%3Apdabc12', '4 · con su tarjeta, al tocarla abre la tarjeta de la decisión (?ver=pend:<id>)');
  ok(urlDe({ origen: 'escalado', conv: 'c-77' }) === 'https://hub.x/?conv=c-77', '4 · con la conversación y url vacía, abre la conversación (antes, la raíz vacía)');
  ok(urlDe({ origen: 'escalado' }) === 'https://hub.x/alma/inicio.html?ver=pend', '4 · sin nada, la lista de lo que espera tu decisión, no la raíz');
  ok(urlDe({ origen: 'escalado', conv: '"><script>' }) === 'https://hub.x/alma/inicio.html?ver=pend', '4 · un id raro no llega a la dirección');
  ok(urlDe({ origen: 'cupo' }, 'https://hub.spacioam.com/alma/uso.html') === 'https://hub.spacioam.com/alma/uso.html', '4 · la página que trae el que avisa se respeta');
}

/* ── 5. Ganchos y pantalla ── */
{
  const COD = leer('Código.js'), VOZ = leer('voz.js');
  ok(/case 'notifAjustes': return json_\(notifAjustesApi_\(ses\)\)/.test(COD) && /case 'notifAjustesGuardar': return json_\(notifAjustesGuardarApi_\(ses, body\)\)/.test(COD), '5 · las acciones del Hub, con la sesión');
  ok(/notifAvisos_\(adm, mios, salida, rets, resp\)/.test(VOZ) && /nuevo\.origen = /.test(VOZ), '5 · vozAvisos manda el tipo y los ajustes; cada aviso guarda su origen');
  ok((COD.match(/pushA_\([^;]*\{ origen: '/g) || []).length >= 7 && /pushNuevo_\(convId, quien, propiedad, texto, de\)/.test(COD), '5 · los avisos web dicen de dónde vienen');
  ok(/notifAjustes notifAjustesGuardar/.test(leer('cupo.js')), '5 · las acciones cuentan en el cupo como «Inicio»');
  const H = fs.readFileSync(path.join(RAIZ, 'alma', 'avisos.html'), 'utf8');
  ok(/\.grupo \{/.test(H) && /el\("div", "grupo"\)/.test(H) && /\.interruptor/.test(H) && /\.fila \.sel select/.test(H) && /\.tit-g|\.nota-g/.test(H), '5 · la pantalla usa los componentes de Ajustes (grupo, fila, interruptor, selector)');
  ok(['Bloqueada', 'Centro', 'Banner', 'Sonido', 'Número en el ícono', 'Anunciar con Siri', 'Vista previa', 'Agrupar', 'Solo desbloqueado', 'Automático', 'Por tipo'].every(t => H.indexOf(t) >= 0), '5 · todas las opciones del diseño B');
  ok(/if \(NATIVA\) g\.appendChild\(interruptor\("siri"/.test(H), '5 · en el Hub web no hay fila de Siri');
  ok(/href="avisos\.html"/.test(fs.readFileSync(path.join(RAIZ, 'alma', 'inicio.html'), 'utf8')) && /href="\.\/alma\/avisos\.html"/.test(fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8')), '5 · se entra desde Ajustes de la app y desde el menú del Hub');
}

/* ── 6. «Probar con Siri» desde el Hub web ── */
{
  const { ctx, props } = caja();
  ok(!ctx.notifPruebaApi_(null).ok && !ctx.notifPruebaApi_({}).ok && !props.VOZ_AVISOS, '6 · sin sesión (la llave vieja del Hub) no hay prueba');
  ok(!ctx.notifPruebaApi_({ email: ANA.email }).ok && !props.VOZ_AVISOS, '6 · otro administrador no la pide: solo el principal');
  const r = ctx.notifPruebaApi_({ email: JUAN.email });
  const cola = (JSON.parse(props.VOZ_AVISOS || '{}')[JUAN.email] || []);
  ok(r.ok && cola.length === 1 && cola[0].prueba === true && cola[0].texto === 'Prueba: si Siri te lee esto, los anuncios funcionan.', '6 · el principal: queda en la cola de su app, con el texto de Juan');
  ok(!Object.keys(props).some(k => /^VOZ_AVISOS_H_/.test(k)) && !props.AVISO_VOZ_COLA, '6 · no entra al historial ni gasta voz de ElevenLabs');
  const v = ctx.vozAvisos_({ email: JUAN.email }, { hablado: 3, ahora: true }), a = (v.avisos || [])[0] || {};
  ok(v.ok && a.prueba === true && !a.hablar && !a.audio, '6 · la app la recibe marcada como prueba, sin frase para decir ni audio');
  ok(/case 'notifPrueba': return json_\(notifPruebaApi_\(ses\)\)/.test(leer('Código.js')) && /notifPrueba/.test(leer('cupo.js')), '6 · la acción, con la sesión, y cuenta en el cupo como «Inicio»');
  const H = fs.readFileSync(path.join(RAIZ, 'alma', 'avisos.html'), 'utf8');
  ok(/Probar con Siri/.test(H) && /que: "probarSiri"/.test(H) && /pedir\("notifPrueba"\)/.test(H) && /Bloquea el teléfono, ponte los AirPods y espera 15 segundos/.test(H), '6 · el botón en Ajustes → Notificaciones: la app la programa; en la web, el Hub');
}

/* ── 7. Los pasos del anillo ── */
{
  const { ctx, props } = caja();
  const pasos = ['10:00:01 El anillo encendió el modo conferencia', '10:00:09 Aviso: Flor (flor@x.com) pagó https://x.co/a «hola»'];
  ctx.vozAvisos_({ email: JUAN.email }, { pasos, anillo: true });
  const k = Object.keys(props).filter(x => /^ANILLO_APP_/.test(x));
  const l = k.length ? JSON.parse(props[k[0]]) : [];
  ok(k.length === 1 && k[0].indexOf('@') < 0 && l.length === 2 && l.every(x => x.origen === 'app' && x.anillo === true && x.f), '7 · llegan con vozAvisos y se guardan por usuario (la clave no es el correo), con origen «app»');
  ok(!/@|https?:|hola/.test(JSON.stringify(l)), '7 · sin correos, enlaces ni lo que va entre «»');
  for (let i = 0; i < 5; i++) ctx.vozAvisos_({ email: JUAN.email }, { pasos: Array.from({ length: 14 }, (_, j) => '10:0' + i + ':' + j + ' paso ' + j) });
  ok(JSON.parse(props[k[0]]).length === 30, '7 · solo los últimos 30');
  ctx.vozAvisos_({ email: JUAN.email }, {});
  ok(JSON.parse(props[k[0]]).length === 30, '7 · sin pasos nuevos no se toca nada');
  ctx.ssAlma_ = () => ({ getSheetByName: () => null });
  const leido = ctx.anilloLeer_(30);
  ok(leido.ok && Object.keys(leido.app || {}).length === 1, '7 · el robot los lee con «anillo» aunque la hoja esté vacía');
}

/* ── 8. Conversación continua en Modo calle y conferencia: sin despedidas y sin colgar ── */
{
  const VOZ = leer('voz.js');
  const regla = n => (VOZ.match(new RegExp("'· " + n + "[^\\n]*")) || [''])[0];
  ok(/MODO CALLE o MODO CONFERENCIA con CONVERSACIÓN CONTINUA[^']*ante el silencio no te despidas ni cuelgues[^']*skip_turn/.test(regla('SILENCIO LARGO')), '8 · SILENCIO LARGO: con conversación continua el silencio no la hace despedirse ni colgar: se queda en silencio');
  ok(/MODO CALLE o MODO CONFERENCIA con CONVERSACIÓN CONTINUA no te despides por tu cuenta ni cuelgas por un silencio[^']*sigues escuchando/.test(regla('Nunca cuelgues tú primero')), '8 · «Nunca cuelgues tú primero»: con conversación continua no cuelga por un silencio (solo con la despedida única)');
  ok(/di solo una frase corta y nueva de que lo haces y le avisas[^']*y, con CONVERSACIÓN CONTINUA, sigue escuchando sin despedirte ni colgar/.test(regla('SEGUNDO PLANO')), '8 · segundo plano: una frase corta (que no se repite) y sigue escuchando');
  // Decisión 027 (docs/decisiones/027-no-colgar-cuando-tarda.md): cuando la secretaria tarda, Alma no cuelga.
  ok(/lo trabajas por detrás y pregunta «¿algo más\?», sin colgar/.test(regla('SEGUNDO PLANO')) && !/despídete y cuelga con end_call|despídete corto y cuelga con end_call/.test(VOZ), '8 · «TARDA MÁS DE LO NORMAL»: Alma no cuelga sola (guardia 10-dic-2026, Decisión 027); pregunta «¿algo más?»');
  ok(/Me adelanté: lo estoy haciendo por detrás/.test(VOZ) && /Me adelanté: todavía lo estoy terminando/.test(VOZ), '8 · segundo plano: si dijo «listo» antes de tiempo, lo corrige (guardia 10-dic-2026)');
  const ec = (VOZ.match(/end_call: '[^\n]*/) || [''])[0];
  ok(/Con CONVERSACIÓN CONTINUA \(MODO CALLE o MODO CONFERENCIA[^']*no la uses por un silencio ni después de responder \(la app cierra sola\), solo con tu única despedida cuando Juan se despide/.test(ec) && !/apenas termines/.test(ec) && !/salvo en MODO CALLE/.test(ec), '8 · la descripción de end_call: con conversación continua solo con la despedida única (23-nov-2026)');
  ok(/Si la ficha trae la regla SIN DESPEDIDAS \(una versión anterior de la app, que no cierra sola\), cuelga como ella dice/.test(ec), '8 · una app de antes (que no cierra sola) sigue colgando: ninguna llamada queda abierta');
  const st = (VOZ.match(/skip_turn: '[^\n]*/) || [''])[0];
  ok(/MODO CALLE o MODO CONFERENCIA cuando ya respondiste/.test(st), '8 · la descripción de skip_turn: quedarse escuchando después de responder');
  ok(/sin decir nada antes ni después: nada de frases de presencia[^']*sigo aquí/.test(st) && /cuelgues: skip_turn sin frases de presencia/.test(regla('SILENCIO LARGO')), '8 · skip_turn sin frases de presencia («sigo aquí en silencio»; Juan, 18-nov-2026)');
  /* Nada de la voz del Hub manda colgar en esos modos (así empezó «se corta en automático», 16-nov-2026). Lo decide la
     ficha de la app («CONVERSACIÓN CONTINUA»): una app de antes, que no sabe cerrar sola, sigue colgando como antes. */
  const cuelga = /MODO (?:CALLE|CONFERENCIA)[^.'\n]{0,90}(?:cuelga con end_call|cuelgas tú al terminar|úsala apenas)/i;
  ok(!cuelga.test(VOZ) && !cuelga.test(leer('almaabre.js')), '8 · ninguna regla manda colgar en Modo calle o conferencia');
  ok(/Si tu ficha dice CONVERSACIÓN CONTINUA, no cuelgues ni te despidas: sigue escuchando/.test(VOZ) && /con CONVERSACIÓN CONTINUA en tu ficha no: ahí sigue escuchando/.test(VOZ), '8 · lo que tarda de más: con conversación continua tampoco cuelga');
  ok(/no cuelgues tú: la app cierra sola/.test(leer('almaabre.js')), '8 · Alma abre: tampoco cuelga ella');
  ok(/en Modo calle o conferencia no cuelgas por un silencio: la app cierra sola/.test(fs.readFileSync(path.join(RAIZ, 'playbooks', 'alma.json'), 'utf8')), '8 · la fuente única dice lo mismo de end_call');
  /* La app cierra sola: los segundos van en la ficha y se ajustan con las Propiedades del script. */
  const { ctx, props } = caja();
  const d = ctx.confSueno_();
  ok(d.silencio === 30 && d.tope === 60, '8 · de fábrica: 30 s de silencio y 60 s sin que Alma hable');
  props.CONF_SILENCIO_S = '40'; props.CONF_TOPE_S = '90';
  const a1 = ctx.confSueno_(); ok(a1.silencio === 40 && a1.tope === 90, '8 · se ajustan con CONF_SILENCIO_S y CONF_TOPE_S');
  props.CONF_SILENCIO_S = '2'; props.CONF_TOPE_S = '9999';
  const a2 = ctx.confSueno_(); ok(a2.silencio === 10 && a2.tope === 300, '8 · con límites: nunca menos de 10 s ni más de 5 min abierta sin que Alma hable');
  ok(/case 'voz_sync':[^\n]*vozHerramientasSiCambiaron_\(\)/.test(leer('Código.js')), '8 · el robot voz_sync también sube las descripciones de end_call y skip_turn (no esperan la vuelta de 30 min)');
  ok(/out\.conferencia_silencio_s = cf\.silencio; out\.conferencia_tope_s = cf\.tope/.test(VOZ), '8 · la ficha de la llamada los lleva (conferencia_silencio_s, conferencia_tope_s)');
}

/* ── 9. El mensaje de Alma con su contexto (mensajes.js; Decisión 090 (docs/decisiones/090-el-mensaje-de-alma-con-su-contexto.md)) ── */
{
  const { ctx, props } = caja();
  ok(ctx.mensajeContexto_('', {}) === null && ctx.mensajeContexto_('   ', { contexto: {} }) === null, '9 · sin qué pasó no hay contexto');
  const c1 = ctx.mensajeContexto_('Un socio pide revisar su estado de cuenta.', { origen: 'socio' });
  ok(c1 && c1.pasaba === 'Un socio pide revisar su estado de cuenta.' && !c1.porque && !c1.opciones, '9 · sin contexto dado: qué pasó es el texto y sin un porqué concreto no hay «Por qué te llega» (Decisión 099)');
  const cu = ctx.mensajeContexto_('Un huésped no puede entrar.', { nivel: 1 });
  ok(cu && cu.porque === ctx.MENSAJE_PORQUE_.urgentes, '9 · lo urgente sí dice por qué (alguien espera)');
  const c2 = ctx.mensajeContexto_('x', { contexto: { pasaba: 'La limpieza llegó tarde.', porque: 'Tú apruebas el cambio.', opciones: [{ texto: 'Mover la entrada', recomendada: true }, 'Dejarlo igual'], necesito: 'Que elijas una.' } });
  ok(c2.pasaba === 'La limpieza llegó tarde.' && c2.porque === 'Tú apruebas el cambio.' && c2.opciones.length === 2 && c2.opciones[0].recomendada && !c2.opciones[1].recomendada && c2.necesito === 'Que elijas una.', '9 · con contexto: qué pasó, por qué, opciones (la recomendada) y qué necesito');
  ctx.vozAvisoPoner_(JUAN, '   ', 'm0', {});
  ok(!props.VOZ_AVISOS || !(JSON.parse(props.VOZ_AVISOS)[JUAN.email] || []).length, '9 · un aviso sin qué pasó no se guarda');
  ctx.vozAvisoPoner_(JUAN, 'La limpieza de un apartamento llegó tarde.', 'm1', { nivel: 2, contexto: { porque: 'Tú apruebas el cambio.', opciones: [{ texto: 'Mover la entrada', recomendada: true }, { texto: 'Dejarlo igual' }] } });
  const h = Object.keys(props).filter(k => /^VOZ_AVISOS_H_/.test(k)).map(k => JSON.parse(props[k]))[0] || [];
  const m1 = h.filter(a => a.id === 'm1')[0];
  ok(m1 && m1.ctx && m1.ctx.porque === 'Tú apruebas el cambio.' && m1.ctx.opciones.length === 2 && !m1.ctx.pasaba, '9 · el aviso guarda solo el contexto que trajo (sin repetir el texto)');
  const sl = ctx.mensajesSinLeerApi_({ email: JUAN.email });
  const mm = (sl.mensajes || [])[0] || {};
  ok(sl.ok && sl.total === 1 && mm.id === 'av:m1:' + m1.ts && mm.contexto.pasaba === 'La limpieza de un apartamento llegó tarde.' && mm.contexto.opciones[0].recomendada, '9 · al abrir Alma: el mensaje sin leer, con su contexto');
  const v = ctx.mensajeVerApi_({ email: JUAN.email }, { id: mm.id });
  ok(v.ok && v.estado === 'ok' && v.mensaje.contexto.porque === 'Tú apruebas el cambio.', '9 · tocar la notificación: mensaje_ver trae ese mensaje');
  ok(ctx.mensajeVerApi_({ email: JUAN.email }, { id: 'av:nada:1' }).estado === 'no_existe', '9 · si ya no está: no_existe (la app abre Notificaciones)');
  ok(ctx.mensajeLeidoApi_({ email: JUAN.email }, { id: mm.id }).ok && ctx.mensajesSinLeerApi_({ email: JUAN.email }).total === 0, '9 · leído: ya no vuelve a aparecer');
  ok(!ctx.mensajesSinLeerApi_({ email: 'nadie@x.com' }).ok && !ctx.mensajeVerApi_({}, { id: mm.id }).ok, '9 · quien no es administrador no ve nada');
}

/* ── 10. La decisión con su recomendada (decisionContexto_; Decisión 091 (docs/decisiones/091-la-decision-con-su-recomendada.md)) ── */
{
  const { ctx } = caja();
  const base = { pasaba: 'Un huésped preguntó por la cortina.', problema: 'Nadie le ha escrito.', necesito: 'Que apruebes la respuesta.', opciones: ['Sí, mándalo', 'Yo le escribo'], recomendada: { texto: 'Sí, mándalo', porque: 'Ya está lista.' } };
  ok(!!ctx.decisionContexto_(base), '10 · completa: se arma');
  ['pasaba', 'problema', 'necesito'].forEach(k => ok(ctx.decisionContexto_(Object.assign({}, base, { [k]: '' })) === null, '10 · sin ' + k + ': no se arma'));
  ok(ctx.decisionContexto_(Object.assign({}, base, { recomendada: { texto: 'Sí, mándalo' } })) === null, '10 · la recomendada sin su porqué: no se arma');
  ok(ctx.decisionContexto_(Object.assign({}, base, { recomendada: { texto: 'Otra cosa', porque: 'x' } })) === null, '10 · la recomendada tiene que ser una de las opciones');
  ok(ctx.pendCrear_({ email: 'juan@x.com' }, { tipo: 'atencion', titulo: 'x', contexto: { pasaba: 'a' } }, {}) === null, '10 · pendCrear_ no crea una tarjeta con el contexto incompleto');
  const m = ctx.mensajeContexto_('texto', { contexto: ctx.decisionContexto_(base) });
  ok(m.problema === 'Nadie le ha escrito.' && m.opciones[0].recomendada && !m.opciones[1].recomendada && m.porque_rec === 'Ya está lista.', '10 · el mensaje lleva lo mismo: el problema y la recomendada marcada con su porqué');
}

/* ── 11. La ventanita cuelga de la isla y el número no tapa el texto (Juan, 17-dic-2026, en su iPhone: salía abajo como hoja
   porque la roca la apartaba, y la señal «5» tapaba «mensajes por leer»). Decisión 092 (docs/decisiones/092-la-ventanita-cuelga-de-la-isla.md) ── */
{
  const SD = fs.readFileSync(path.join(RAIZ, 'js', 'sa-destino.js'), 'utf8'), NAV = fs.readFileSync(path.join(RAIZ, 'js', 'sa-nav.js'), 'utf8');
  const crea = (SD.match(/a\.className = "sa-aviso sa-destino-mensaje";[^\n]*/) || [''])[0];
  ok(crea && !/data-sa-aviso/.test(crea), '11 · la ventanita no es un aviso que se aparta de la roca (sin data-sa-aviso): si no, la roca la empuja hacia abajo');
  ok(/data-sa-hoja/.test(crea) && /hasAttribute\("data-sa-hoja"\)/.test(NAV), '11 · la ventanita es una hoja para la roca (data-sa-hoja): la roca se hace a un lado y no queda encima del texto');
  const col = (SD.match(/function colocar\(a\) \{[\s\S]*?\n  \}/) || [''])[0], mar = (SD.match(/function marco\(i, vw, vh, o\) \{[\s\S]*?\n  \}/) || [''])[0];
  const colB = (SD.match(/function colocarBanner\(b\) \{[\s\S]*?\n  \}/) || [''])[0], marB = (SD.match(/function marcoBanner\(i, vw, o\) \{[\s\S]*?\n  \}/) || [''])[0];
  ok(/marco\(i, /.test(col) && /arriba: arribaSeguro\(\)/.test(col) && /top = Math\.max\(i\.bottom \|\| 0, o\.arriba \|\| 0\) \+ MARCO\.aire/.test(mar) && /setProperty\("translate", "none", "important"\)/.test(col), '11 · A nace de la isla y empieza debajo de ella y del área segura real (marco, Decisión 107); nada le puede poner un translate');
  ok(/marcoBanner\(ancla\(\), w\.innerWidth, \{ arriba: arribaSeguro\(\) \}\)/.test(colB) && /top = Math\.max\(i\.bottom \|\| 0, o\.arriba \|\| 0\) \+ MARCO\.aire/.test(marB) && /setProperty\("translate", "none", "important"\)/.test(colB) && /b\.setAttribute\("data-sa-hoja", ""\)/.test(SD), '11 · B cuelga debajo de la isla (marcoBanner), es hoja para la roca y nada le puede poner un translate');
  ok(!/bottom\s*:/.test((SD.match(/var CSS = [\s\S]*?;\n/) || [''])[0].replace(/inset|padding-bottom|margin-bottom|position:sticky;bottom/g, '')), '11 · el estilo de la ventanita no la pega abajo (nada de bottom:)');
  const chip = (SD.match(/function chip\(\) \{[\s\S]*?\n  \}/) || [''])[0];
  ok(/if \(islaAvisa\(\)\) return;/.test(chip), '11 · si la isla ya dice cuántos mensajes hay, no se pone otra señal encima de ella');
  ok(/n \+ " por atender"/.test(SD) && /AlmaIsla\.estado\(\{ id: "mensajes-alma"/.test(SD), '11 · el número va dentro del texto de la isla («2 por atender»: solo lo que pide algo, Decisión 117) y se queda fijo');
}

/* ── 12. Para después y responder desde la ventanita (Juan, 17-dic-2026: deslizar para posponer como en los correos,
   respuestas A · B · C y contestar con voz). Decisión 093 (docs/decisiones/093-para-despues-y-responder-desde-la-ventanita.md) ── */
{
  const { ctx, props } = caja();
  const ses = { email: JUAN.email };
  ctx.vozAvisoPoner_(JUAN, 'El equipo terminó la limpieza.', 'q0', { origen: 'encargo', nivel: 2 });
  ctx.vozAvisoPoner_(JUAN, 'Hay un huésped esperando al equipo.', 'q1', { nivel: 2, tipo: 'huesped_espera' });
  ctx.vozAvisoPoner_(JUAN, 'Un huésped espera tu decisión.', 'q2', { nivel: 2, contexto: { opciones: [{ texto: 'Sí, mándalo' }, { texto: 'Yo le escribo', recomendada: true }, { texto: 'Ya está' }] } });
  let sl = ctx.mensajesSinLeerApi_(ses);
  const q1 = sl.mensajes.filter(m => /^av:q1:/.test(m.id))[0], q2 = sl.mensajes.filter(m => /^av:q2:/.test(m.id))[0];
  ok(!sl.mensajes.some(m => /^av:q0:/.test(m.id)), '12 · lo informativo no llega a la isla (Decisión 117)');
  ok(q1 && !q1.respuestas && q1.decide === false && q1.isla === 'accion' && q1.contexto.opciones.length === 3 && q1.contexto.opciones[0].ir, '12 · lo que pide algo sin ser decisión trae sus respuestas rápidas (Decisión 117)');
  ok(q2 && !q2.respuestas && q2.decide === true && q2.contexto.opciones.length === 3, '12 · una decisión trae sus opciones A · B · C (decide)');
  const po = ctx.mensajePosponerApi_(ses, { id: q1.id });
  const h = new Date(po.hasta);
  ok(po.ok && po.hasta > Date.now() && h.getHours() === 8 && h.getMinutes() === 0, '12 · Después: vuelve mañana a las 8, como el correo');
  sl = ctx.mensajesSinLeerApi_(ses);
  ok(!sl.mensajes.some(m => m.id === q1.id) && sl.para_despues === 1, '12 · lo pospuesto no sale en la ventanita y cuenta en «Para después»');
  const k = Object.keys(props).filter(x => /^VOZ_DESPUES_/.test(x))[0], dd = JSON.parse(props[k]); dd.q1 = Date.now() - 1000; props[k] = JSON.stringify(dd);
  sl = ctx.mensajesSinLeerApi_(ses);
  ok(sl.mensajes.some(m => m.id === q1.id) && sl.para_despues === 0, '12 · al llegar su hora vuelve solo');
  const O = ['Sí, mándalo', 'Yo le escribo', 'Ya está'];
  ok(ctx.mensajeOpcionDe_('La B, yo le escribo hoy', O) === 1 && ctx.mensajeOpcionDe_('opción a por favor', O) === 0 && ctx.mensajeOpcionDe_('la tercera', O) === 2, '12 · la nota dice la opción («la B», «opción A», «la tercera»): se marca');
  ok(ctx.mensajeOpcionDe_('ya está, gracias', O) === 2 && ctx.mensajeOpcionDe_('no sé, déjame pensarlo', O) === -1 && ctx.mensajeOpcionDe_('la A o la B', O) === -1, '12 · el texto de la opción también cuenta; si no lo dice claro (o dice dos), queda como respuesta libre');
  /* A · B · C de una decisión del Centro de mando: va por el mismo camino del botón de la tarjeta */
  const env = []; ctx.pendResponderAnotado_ = (s, b) => { env.push(b); return { ok: true, respuesta: 'Listo, se lo pasé.' }; };
  const v0 = ctx.vozAvisoSalida_; ctx.vozAvisoSalida_ = (a) => a.id === 'q2' ? { abrir: { t: 'pend', id: 'pd9' } } : {};
  const r1 = ctx.mensajeResponder_(ses, { id: q2.id, opcion: 1 });
  ok(r1.ok && r1.opcion === 'Yo le escribo' && env.length === 1 && env[0].id === 'pd9' && env[0].texto === 'Yo le escribo', '12 · tocar B responde ESA decisión por pendResponderAnotado_ (el mismo camino de la tarjeta)');
  ok(!ctx.mensajesSinLeerApi_(ses).mensajes.some(m => m.id === q2.id), '12 · respondido: queda leído');
  /* La nota de voz: se guarda, se pasa a texto SIN ElevenLabs y marca la opción si la dice */
  ctx.vozAvisoPoner_(JUAN, 'Otra decisión.', 'q3', { nivel: 2, contexto: { opciones: [{ texto: 'Sí, mándalo' }, { texto: 'Yo le escribo' }] } });
  const q3 = ctx.mensajesSinLeerApi_(ses).mensajes.filter(m => /^av:q3:/.test(m.id))[0];
  ctx.vozAvisoSalida_ = (a) => a.id === 'q3' ? { abrir: { t: 'pend', id: 'pd10' } } : {};
  const opT = []; ctx.transcribirDiag_ = (blob, o) => { opT.push(o); return { texto: 'Mejor la B, yo le escribo.' }; };
  ctx.Utilities.base64Decode = x => Buffer.from(String(x), 'base64'); ctx.Utilities.newBlob = (b, m, n) => ({ b, m, n });
  ctx.DriveApp = { getFolderById: () => ({ createFile: () => ({ getUrl: () => 'https://drive.example/audio' }) }), createFolder: () => ({ getId: () => 'f1', createFile: () => ({ getUrl: () => 'https://drive.example/audio' }) }) };
  const r2 = ctx.mensajeResponder_(ses, { id: q3.id, audio: Buffer.from('audio').toString('base64'), mime: 'audio/mp4;codecs=opus' });
  ok(r2.ok && r2.audio === 'https://drive.example/audio' && r2.texto === 'Mejor la B, yo le escribo.' && r2.opcion === 'Yo le escribo', '12 · la nota de voz se guarda, se pasa a texto y marca la opción que dice');
  ok(opT.length === 1 && opT[0].sinEleven === true, '12 · la voz de Juan se pasa a texto sin ElevenLabs (sinEleven)');
  const rs = ctx.mensajeRespuestas_(JUAN);
  ok(rs[0] && rs[0].audio && rs[0].texto && rs[0].opcion === 'Yo le escribo' && rs[1].opcion === 'Yo le escribo', '12 · quien lee las respuestas recibe la opción, el texto y el enlace al audio');
  ok(!ctx.mensajeResponder_(ses, { id: 'av:nada:1', opcion: 0 }).ok && !ctx.mensajeResponder_({ email: 'nadie@x.com' }, { id: q3.id, opcion: 0 }).ok, '12 · un mensaje que no está o quien no es administrador: no responde');
  ctx.vozAvisoSalida_ = v0;
  const COD = leer('Código.js'), td = (COD.match(/function transcribirDiag_[\s\S]*?\n\}/) || [''])[0];
  ok(/if \(o\.sinEleven\) vias = \[gemini, whisper\];/.test(td), '12 · transcribirDiag_ con sinEleven deja fuera a ElevenLabs');
  const SD = fs.readFileSync(path.join(RAIZ, 'js', 'sa-destino.js'), 'utf8');
  ok(/G\.decidir\(/.test(SD) && /w\.SADeslizar/.test(SD) && !/UMBRAL\s*=\s*\d/.test(SD), '12 · la ventanita usa la regla única de los gestos (js/sa-deslizar.js), no una propia');
  ok(/hub\("mensaje_responder", \{ id: m\.id, audio: audio, mime: mime \}\)/.test(SD) && /SAComp\.dictar\(/.test(SD) && !/new MediaRecorder/.test(SD), '12 · Contestar con voz usa el grabador de siempre (SAComp.dictar) y guarda con mensaje_responder');
}

/* ── 13. La ventanita solo sale sola con una decisión (Juan, 17-dic-2026, con la captura del iPhone: «Están obstruyendo la
   pantalla… no se pueden esconder, si las escondes una se empieza a salir otra… Ahí están en 1000 notificaciones… Alma…
   si la toco se va para arriba, se pone en el centro de la pantalla tapando el texto»). Segunda vez que Juan corrige la
   posición y el solape: aquí falla si una ventanita sale sola sin decisión, si salen dos seguidas sin que Juan abra, si
   Alma y la ventanita se cruzan o si lo informativo trae botones de decisión.
   Decisión 099 (docs/decisiones/099-la-ventanita-solo-sale-con-una-decision.md) ── */
{
  const SD = fs.readFileSync(path.join(RAIZ, 'js', 'sa-destino.js'), 'utf8'), NAV = fs.readFileSync(path.join(RAIZ, 'js', 'sa-nav.js'), 'utf8');
  const INI = fs.readFileSync(path.join(RAIZ, 'alma', 'inicio.html'), 'utf8');
  const fn = (n) => (SD.match(new RegExp('function ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}')) || [''])[0];
  /* las reglas puras, cargando la pieza en una página de mentira */
  const oyentes = [], w = { addEventListener: () => {}, localStorage: { getItem: () => null, setItem() {} }, innerWidth: 390, innerHeight: 844 };
  const dd = { readyState: 'loading', addEventListener: (t) => oyentes.push(t), documentElement: {}, querySelector: () => null };
  vm.runInNewContext(SD, { window: w, document: dd, setTimeout: () => 0, URLSearchParams, Promise, JSON, Math, Date, Object, Array, String, Number, RegExp, console });
  const R = w.SADestino && w.SADestino.reglas;
  ok(!!R, '13 · SADestino.reglas existe (abreSola, botonesDe, marco)');
  const ahora = Date.now(), C = { pasaba: 'x' }, D = { pasaba: 'y', opciones: [{ texto: 'Sí', recomendada: true }, { texto: 'No' }] };
  const info = { id: 'i1', ts: ahora, contexto: C, decide: false }, info2 = { id: 'i2', ts: ahora - 5, contexto: C }, dec = { id: 'd1', ts: ahora - 9, contexto: D, decide: true }, dec2 = { id: 'd2', ts: ahora - 20, contexto: D, decide: true }, urg = { id: 'u1', ts: ahora - 30, contexto: D, decide: true, urgente: true };
  ok(R.abreSola([info, info2], { ahora }) === null, '13 · lo informativo nunca sale solo (suma al número de la isla)');
  ok(R.abreSola([info, dec], { ahora }) === dec, '13 · una decisión sí sale sola');
  ok(R.abreSola([info, dec, dec2], { ahora, vistos: { d1: 1 }, calladoHasta: ahora + R.CALLA_MIN * 60000 }) === null, '13 · cerrada una, la siguiente NO sale sola (queda callada ' + R.CALLA_MIN + ' min)');
  ok(R.abreSola([dec], { ahora, vistos: { d1: 1 } }) === null, '13 · la que ya salió no vuelve a salir sola');
  ok(R.abreSola([dec2, urg], { ahora, calladoHasta: ahora + 60000 }) === urg, '13 · callada, solo lo urgente (la lista fija de La jornada de Alma) sale');
  ok(R.abreSola([dec2], { ahora, calladoHasta: ahora - 1 }) === dec2, '13 · pasado el rato, una decisión nueva vuelve a poder salir');
  const bi = R.botonesDe(info), bd = R.botonesDe(Object.assign({ donde: { t: 'pend', id: 'p' } }, dec));
  ok(!bi.opciones.length && !bi.secundarios.length && !('entendido' in bi), '13 · lo informativo: sin botones (ya no llega a la isla, Decisión 117)');
  ok(!bd.entendido && bd.opciones.length === 2 && bd.opciones.filter(o => o.rec).length === 1 && bd.secundarios.join() === 'voz,ver', '13 · una decisión: A · B · C con una recomendada; voz y «Ver todo» como secundarios');
  ok(!R.botonesDe({ id: 'x', contexto: D, decide: false }).opciones.length, '13 · decide manda: algo informativo con opciones viejas no trae botones de decisión');
  /* Alma y la ventanita no se cruzan: Alma va a su hueco en la barra de arriba; la ventanita nunca llega a la barra de abajo */
  /* Debajo de la isla Y del área segura (Juan, 18-dic-2026, captura del iPhone: la tarjeta detrás de la Dynamic Island y
     Alma fuera de su hueco; Decisión 107). arriba: env(safe-area-inset-top) del aparato (59 en un iPhone con Dynamic
     Island, 24 en el iPad, 20 en un iPhone viejo). La roca nunca entra al área segura (rocaEncaje, js/sa-nav.js): su borde
     visible (el radio con su anillo, ×1.08) tiene que caber debajo de ella para que se siente en su hueco.
     Decisión 107 (docs/decisiones/107-la-ventanita-debajo-de-la-isla.md) */
  const rVis = (s) => s / 2 * 1.08;
  [[390, 844, { x: 195, top: 11, bottom: 48, w: 126 }, 59], [430, 932, { x: 215, top: 11, bottom: 48, w: 126 }, 59], [820, 1180, { x: 410, top: 6, bottom: 30, w: 120 }, 24], [1180, 820, { x: 590, top: 6, bottom: 30, w: 120 }, 24], [320, 568, { x: 160, top: 28, bottom: 58, w: 120 }, 20], [390, 844, { x: 195, top: 11, bottom: 48, w: 126 }, 0]].forEach(([vw, vh, i, arriba]) => {
    const n = vw + '×' + vh + ' (área segura ' + arriba + ')';
    const k = R.marco(i, vw, vh, { abajo: 112, arriba }), a = k.alma, barraFin = k.top + 8 + 48;
    ok(k.top >= i.bottom && k.top >= arriba && k.left >= 16 && k.left + k.width <= vw - 16 && k.top + k.maxH <= vh - 112 && k.maxH <= Math.max(160, vh / 3) + 1,
      '13 · ' + n + ': A empieza debajo de la isla y del área segura (nada detrás de la Dynamic Island), nunca más de un tercio de la pantalla ni hasta la barra de abajo');
    ok(a.s === R.ALMA_TAM && a.x - a.s / 2 >= k.left && a.y - a.s / 2 >= k.top && a.y + a.s / 2 <= barraFin && a.y - rVis(a.s) >= arriba,
      '13 · ' + n + ': el hueco de Alma está en la barra de arriba y entero dentro del área segura (la roca sí puede sentarse ahí, no cae sobre el texto)');
    const b = R.marcoBanner(i, vw, { arriba }), ab = b.alma;
    ok(b.top >= i.bottom && b.top >= arriba && b.height <= 60 && b.left >= 16 && b.left + b.width <= vw - 16 && ab.x - ab.s / 2 >= b.left && ab.y - ab.s / 2 >= b.top && ab.y + ab.s / 2 <= b.top + b.height && ab.y - rVis(ab.s) >= arriba,
      '13 · ' + n + ': B es un banner angosto debajo de la isla y del área segura, con Alma en su hueco');
  });
  /* LAS TRES FORMAS (Juan, 17-dic-2026, banco «Avisos desde la isla»; Decisión 103): C en una reunión, B en lo demás, A solo
     al tocar. Lo informativo nunca sale solo en ninguna. Es la misma tabla que AvisoFormaReglas.forma en la app. */
  const tabla = [
    [dec, { sola: true }, 'banner', 'una decisión que sale sola, en cualquier pantalla: B (el banner)'],
    [dec, { sola: true, conferencia: true }, 'pildora', 'en el modo conferencia: C (solo el número)'],
    [dec, { sola: true, llamada: true }, 'pildora', 'en una llamada: C'],
    [dec, { sola: true, reunion: true }, 'pildora', 'en una pantalla de reunión (data-no-molestar): C'],
    [urg, { sola: true, conferencia: true }, 'pildora', 'en una reunión, ni lo urgente sale solo: C'],
    [info, { sola: true }, 'pildora', 'lo informativo nunca es banner'],
    [info, {}, 'pildora', 'lo informativo: el número'],
    [dec, { tocado: true }, 'isla', 'tocar (el banner, el número o la notificación): A'],
    [dec, { tocado: true, conferencia: true }, 'isla', 'en una reunión, tocar el número también abre A'],
    [info, { tocado: true }, 'isla', 'la forma de algo tocado es A (lo informativo no llega: mensaje() lo lleva a su renglón, Decisión 117)'],
    [null, { tocado: true }, 'pildora', 'sin mensaje no hay nada que abrir'],
  ];
  tabla.forEach(([m, o, f, d]) => ok(R.forma(m, o) === f, '13 · forma: ' + d));
  ok(R.noMolestar({ conferencia: true }) && R.noMolestar({ llamada: true }) && R.noMolestar({ reunion: true }) && !R.noMolestar({}), '13 · no molestar = reunión, llamada o conferencia');
  const po = fn('poner');
  ok(/var f = forma\(sola, momentoAhora\(\{ tocado: !!abre, sola: !!sola \}\)\);/.test(po) && /if \(f === "pildora"\) \{ M\.min = true; senal\(\); chip\(\); return; \}/.test(po) && /if \(f === "banner"\) \{ banner\(sola\); return; \}/.test(po),
    '13 · poner decide con forma(): el número (C), el banner (B) o A, y nada más');
  const ba = fn('banner');
  ok(/pintar\(true\)/.test(ba) && /recogerBanner\(/.test(ba) && /setAttribute\("data-sa-hueco", ALMA_HUECO\)/.test(fn('montar')) && /montar\(b, lugarAviso\(\)\)/.test(ba) && /K_VISTOS/.test(ba), '13 · el banner: tocarlo abre A, se recoge al número, Alma va en su hueco y sale una sola vez');
  ok(/SADestino\.momento\(\{ conferencia:/.test(INI) && /SADestino\.momento\(\{ llamada:/.test(INI), '13 · el inicio le cuenta a la isla la conferencia y la llamada (no molestar)');
  /* El código de la página: una sola forma de cerrar, que nunca pinta la siguiente */
  ok(['leido', 'posponer', 'hecho', 'cerrar'].every(n => fn(n) && !/pintar\(/.test(fn(n))), '13 · Entendido, deslizar, responder y cerrar nunca pintan la siguiente');
  ok(/cerrar\(\)/.test(fn('leido')) && /cerrar\(\)/.test(fn('posponer')) && /guardar\(K_CALLA/.test(fn('cerrar')), '13 · todo cierre pasa por cerrar(), que calla las que siguen');
  ok(/boton\("Minimizar", "min", function \(\) \{ cerrar\(\); \}\)/.test(SD) && /if \(dy < -36\) cerrar\(\)/.test(SD) && /d\.addEventListener\("pointerdown", function \(e\) \{\s*if \(!M\.el/.test(SD), '13 · Minimizar, deslizar hacia arriba y tocar fuera la esconden (y la callan)');
  const pin = fn('pintar');
  ok(/botonesDe\(m\)/.test(pin) && /if \(bt\.opciones\.length\)/.test(pin) && !/Entendido/.test(pin) && !/m\.respuestas/.test(SD), '13 · pintar pone los botones solo de botonesDe y nunca un «Entendido» solo (Decisión 117)');
  ok(/abreSola\(M\.lista/.test(fn('poner')) && !/pintar\(/.test(fn('sinLeer')), '13 · al abrir o volver a Alma, solo abreSola decide si sale una');
  ok(/setAttribute\("data-sa-hueco", ALMA_HUECO\)/.test(pin) && /hu\.removeAttribute\("data-sa-hueco"\)/.test(fn('recoger')), '13 · la ventanita le da a Alma su hueco y se lo quita al recogerse');
  ok(/!cp\.el\.hasAttribute\("data-sa-hoja"\)\)\) continue;/.test(NAV) && /d\.querySelector\("\[data-sa-hoja\] \[data-sa-hueco\]"\)/.test(NAV), '13 · sa-nav sienta a Alma en el hueco de la ventanita aunque no la tape (hojaConHueco)');
  /* La cara: el título dice la cosa concreta y la línea trae lo que importa, no «está en el hilo» */
  const { ctx: cx } = caja();
  const cv = cx.mensajeCara_({ titulo: 'Ya vi el video', texto: 'Ya vi el video «Cómo ordenar una bodega»; el resumen está en el hilo de desarrollo.', datos: ['Resumen: Una persona ordena una bodega con cajas de colores.', 'Dónde: en el hilo de desarrollo'], contexto: { pasaba: 'Ya vi el video «Cómo ordenar una bodega»; el resumen está en el hilo de desarrollo.' } });
  ok(cv.titulo === 'Cómo ordenar una bodega' && cv.linea === 'Una persona ordena una bodega con cajas de colores.' && cv.de === 'Ya vi el video', '13 · la cara del video: título concreto y el hallazgo en la primera línea (no «está en el hilo»)');
  const cn = cx.mensajeCara_({ titulo: 'Cambio listo', texto: 'Ya quedó el cambio para «Botón de facturas»; se publica solo.', datos: ['Pedido: Botón de facturas'], contexto: { pasaba: 'Ya quedó el cambio para «Botón de facturas»; se publica solo.' } });
  ok(cn.titulo === 'Cambio listo' && /Ya quedó el cambio/.test(cn.linea), '13 · un texto que ya dice lo que importa se queda igual');
  const MJ = leer('mensajes.js');
  ok(/out\.decide = /.test(MJ) && /out\.urgente = /.test(MJ) && !/MENSAJE_RESPUESTAS_/.test(MJ), '13 · el Hub marca decide y urgente en cada mensaje y ya no arma respuestas cortas');
}

/* ── 14. La isla solo pide algo o muestra el avance (Juan, 18-dic-2026, con las capturas de «Cambio listo» y «Huésped
   escalado»: «solo deberíamos de poner notificaciones que necesiten nuestra acción o ver el progreso de alguna solicitud…
   Todas las notificaciones de quedó pedido, ya está en proceso, esas no son necesarias»). Falla si un aviso de avance
   vuelve a la isla, si lo que pide algo sale sin respuestas rápidas, si un caso ya atendido sigue saliendo o si un tipo de
   aviso nuevo no dice qué es para la isla. Decisión 117 (docs/decisiones/117-la-isla-solo-pide-o-muestra-el-avance.md) ── */
{
  const { ctx, props } = caja();
  const ses = { email: JUAN.email };
  ok(ctx.mensajeIsla_({ tipo: 'claude_listo' }, null) === 'progreso' && ctx.mensajeIsla_({ tipo: 'claude_unido' }, null) === 'progreso' && ctx.mensajeIsla_({ tipo: 'cola_sesion' }, null) === 'progreso', '14 · cambio listo, unido y retomado son avance (van en la línea de tiempo, no como aviso)');
  ok(ctx.mensajeIsla_({ tipo: 'huesped_espera' }, null) === 'accion' && ctx.mensajeIsla_({ tipo: 'vuelo_aterrizo' }, null) === '' && ctx.mensajeIsla_({ tipo: 'otro' }, { opciones: [{ texto: 'Sí' }] }) === 'accion', '14 · pide algo: una decisión o un tipo con respuestas rápidas; lo demás se queda en Notificaciones');
  /* Pago de tarjetas (Decisión 131): sus opciones propias conservan ir y despues al guardar y la primera abre el correo. */
  const ctj = ctx.mensajeContexto_('x', { contexto: { opciones: [{ texto: 'Ver el estado de cuenta', ir: true, recomendada: true }, { texto: 'Ya pagué BAC 9876' }, { texto: 'Más tarde', despues: true }] } });
  ok(ctj.opciones[0].ir && ctj.opciones[0].recomendada && ctj.opciones[2].despues && !ctj.opciones[1].ir && ctx.MENSAJE_ACCION_.tarjetas_pago[0].ir && ctx.MENSAJE_ACCION_.tarjetas_error[0].ir && ctx.mensajeIsla_({ tipo: 'tarjetas_pago' }, null) === 'accion',
    '14 · Pago de tarjetas: respuestas rápidas con «Ver el estado de cuenta» (abre), «Ya pagué …» y «Más tarde» (pospone)');
  ctx.avisoPoner_(JUAN, 'claude_listo', { titulo: 'Mandados: llévame' }, 'p1', { nivel: 3 });
  ctx.avisoPoner_(JUAN, 'huesped_espera', { propiedad: 'Edificio de ejemplo 101', escalado: true }, 'h1', { nivel: 1, conv: 'res-ejemplo-1' });
  let sl = ctx.mensajesSinLeerApi_(ses);
  ok(sl.ok && sl.total === 1 && /^av:h1:/.test(sl.mensajes[0].id), '14 · a la isla llega el huésped escalado y no «Cambio listo»');
  const h1 = sl.mensajes[0], op = h1.contexto.opciones.map(o => o.texto);
  ok(op.join('|') === 'Abrir la conversación|Ya lo atiendo yo|Que lo vea el equipo' && h1.contexto.opciones[0].ir && h1.contexto.opciones[0].recomendada && h1.cara.titulo === 'Huésped escalado', '14 · el huésped escalado trae respuestas rápidas (abrir la conversación, la recomendada; ya lo atiendo; que lo vea el equipo)');
  const r = ctx.mensajeResponder_(ses, { id: h1.id, opcion: 1 });
  ok(r.ok && r.opcion === 'Ya lo atiendo yo' && ctx.mensajeRespuestas_(JUAN)[0].opcion === 'Ya lo atiendo yo', '14 · «Ya lo atiendo yo» queda como su respuesta (Alma la lee)');
  ctx.avisoPoner_(JUAN, 'huesped_espera', { propiedad: 'Edificio de ejemplo 102', escalado: true }, 'h2', { nivel: 1, conv: 'res-ejemplo-2' });
  const h2 = ctx.mensajesSinLeerApi_(ses).mensajes.filter(m => /^av:h2:/.test(m.id))[0];
  ok(h2 && !ctx.mensajeResponder_(ses, { id: h2.id, opcion: 0 }).ok, '14 · «Abrir la conversación» no es una respuesta: lo hace la página (ir)');
  /* se cierra solo cuando el caso ya se atendió (vigAvisos_: la decisión del caso ya no está abierta) */
  let llamadas = 0; const vf = ctx.vigFiltrar_;
  ctx.vigFiltrar_ = (fuente, lista, o) => { llamadas++; return fuente === 'aviso' ? lista.filter(a => a.conv !== 'res-ejemplo-2') : lista; };
  sl = ctx.mensajesSinLeerApi_(ses);
  ok(llamadas === 1 && !sl.mensajes.some(m => /^av:h2:/.test(m.id)), '14 · el caso ya atendido (vigencia) deja de salir solo en la isla');
  ctx.vigFiltrar_ = vf;
  /* la página: una sola puerta (pide) */
  const SD = fs.readFileSync(path.join(RAIZ, 'js', 'sa-destino.js'), 'utf8');
  const oy = [], w = { addEventListener: () => {}, localStorage: { getItem: () => null, setItem() {} }, innerWidth: 390, innerHeight: 844 };
  vm.runInNewContext(SD, { window: w, document: { readyState: 'loading', addEventListener: (t) => oy.push(t), documentElement: {}, querySelector: () => null }, setTimeout: () => 0, URLSearchParams, Promise, JSON, Math, Date, Object, Array, String, Number, RegExp, console });
  const R = w.SADestino.reglas, rap = [{ texto: 'Abrir la conversación', ir: true, recomendada: true }, { texto: 'Ya lo atiendo yo' }];
  ok(!R.pide({ id: 'a', contexto: { pasaba: 'Cambio listo' }, decide: false }) && R.pide({ id: 'b', contexto: { pasaba: 'x', opciones: rap }, isla: 'accion', decide: false }) && !R.pide({ id: 'c', contexto: { pasaba: 'x' }, isla: 'accion' }), '14 · pide(): solo lo que pide algo y trae respuestas');
  const bt = R.botonesDe({ id: 'b', contexto: { pasaba: 'x', opciones: rap }, isla: 'accion', decide: false, donde: { t: 'conv', id: 'c' } });
  ok(bt.opciones.length === 2 && bt.opciones[0].ir && bt.secundarios.join() === 'voz', '14 · sus respuestas rápidas en fila (la que abre, primero) y sin «Ver todo» repetido');
  ok(/if \(pide\(x\) && !ya\[x\.id\]\)/.test(SD) && /else if \(pide\(x\)\) poner\(\[x\], false\)/.test(SD) && /if \(o\.ir\) irYa\(m\); else if \(o\.despues\) posponer\(m\);/.test(SD), '14 · poner y mensaje() pasan por pide(); ir abre su conversación y «Más tarde» pospone');
  /* mientras se revisa un aviso tocado, la app calla sus avisos hablados (Decisión 150 (docs/decisiones/150-el-aviso-dice-lo-que-paso.md)) */
  ok(R.rvSigue({ abierto: true, visto: true, ms: 60000 }) && R.rvSigue({ abierto: false, visto: false, ms: 5000 }) && R.rvSigue({ abierto: false, visto: true, ms: 5000, nada: 900 }) && !R.rvSigue({ abierto: false, visto: true, ms: 5000, nada: 2600 })
    && !R.rvSigue({ abierto: false, visto: false, ms: 21000 }) && !R.rvSigue({ abierto: true, visto: true, ms: 600000 }), '14 · revisando: mientras esté abierto y en el salto de la ventanita a «Ver todo»; se acaba al cerrarlo, si en 20 s no abrió nada o a los 10 min');
  /* todo tipo de aviso dice qué es para la isla: pide algo, avance o para leer */
  const AT = leer('avisotexto.js'), MJ = leer('mensajes.js');
  const tipos = (AT.match(/case '([a-z_0-9]+)'/g) || []).map(x => x.slice(6, -1));
  const sinLugar = tipos.filter(t => !ctx.MENSAJE_ACCION_[t] && !ctx.MENSAJE_PROGRESO_[t] && !(ctx.MENSAJE_RESUMEN_ || {})[t] && ctx.MENSAJE_SOLO_LEER_.indexOf(t) < 0);
  ok(tipos.length > 20 && !sinLugar.length, '14 · cada tipo de aviso dice qué es para la isla (MENSAJE_ACCION_, MENSAJE_PROGRESO_, MENSAJE_RESUMEN_ o MENSAJE_SOLO_LEER_ en mensajes.js): ' + (sinLugar.join(', ') || 'todos'));
  ok(/datos\.isla = isla/.test(leer('pushapp.js')), '14 · el push le dice a la app qué es para la isla (fuera de la app, la isla del iPhone solo lleva lo que pide algo)');
  ok(/mensajeIsla_/.test(MJ) && /m\.isla === 'accion'/.test(MJ), '14 · mensajes_sin_leer solo devuelve lo que pide algo');
}

/* ── 15. El aviso del inicio va dentro de la Tarjeta de la hora (Juan, 18-dic-2026, con la captura del iPhone: el aviso
   encima de la Barra de arriba tapaba la hora, Carpeta y Navegador). Aquí, el contrato del HTML y banner() por lo que
   hace, en un documento de mentira: con lugar nace dentro de él y la hora cede; sin lugar (o con su vidrio apartado)
   cuelga de body; si el lugar aparece, se muda. La parte con navegador es .github/aviso-en-la-hora-navegador.js.
   Decisión 144 (docs/decisiones/144-el-aviso-va-en-la-hora.md) ── */
const bloque15 = (async () => {
  const SD = fs.readFileSync(path.join(RAIZ, 'js', 'sa-destino.js'), 'utf8'), INI = fs.readFileSync(path.join(RAIZ, 'alma', 'inicio.html'), 'utf8');
  ok(/id="aviso-hora" data-sa-aviso-lugar="ini-arriba"/.test(INI) && /id="tb-hora"[^>]*data-sa-aviso-cede/.test(INI) && /class="hola"[^>]*data-sa-aviso-cede/.test(INI), '15 · el inicio marca su lugar (#aviso-hora, el centro de la Barra de arriba) y lo que le cede (la hora y el saludo)');
  /* un DOM de mentira: lo justo para que banner() arme y ponga el aviso */
  class Cl { constructor() { this.s = new Set(); } add(...a) { a.forEach((x) => this.s.add(x)); } remove(...a) { a.forEach((x) => this.s.delete(x)); } contains(x) { return this.s.has(x); } toggle(x, f) { if (f === undefined ? !this.s.has(x) : f) this.s.add(x); else this.s.delete(x); } }
  class El {
    constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentNode = null; this.at = {}; this.classList = new Cl(); this.style = { setProperty() {} }; this.dataset = {}; this.textContent = ''; this.vis = 'visible'; this.op = '1'; this.w = 200; }
    set className(v) { this.classList = new Cl(); String(v).split(/\s+/).filter(Boolean).forEach((c) => this.classList.add(c)); } get className() { return [...this.classList.s].join(' '); }
    setAttribute(k, v) { this.at[k] = String(v); if (k === 'id') this.id = v; } getAttribute(k) { return k in this.at ? this.at[k] : null; } hasAttribute(k) { return k in this.at; } removeAttribute(k) { delete this.at[k]; }
    appendChild(c) { if (c.parentNode) c.remove(); c.parentNode = this; this.children.push(c); return c; }
    insertBefore(c, r) { if (c.parentNode) c.remove(); c.parentNode = this; const i = this.children.indexOf(r); this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; }
    get firstChild() { return this.children[0] || null; }
    remove() { const p = this.parentNode; if (p) { p.children = p.children.filter((x) => x !== this); this.parentNode = null; } }
    contains(e) { for (let x = e; x; x = x.parentNode) if (x === this) return true; return false; }
    addEventListener() {} getBoundingClientRect() { return { left: 0, top: 0, width: this.w, height: 44, right: this.w, bottom: 44 }; }
    get scrollWidth() { return 10; } get clientWidth() { return 100; }
    todos() { return this.children.reduce((a, c) => a.concat([c], c.todos()), []); }
    querySelectorAll(sel) { return this.todos().filter((e) => sel.split(',').some((q) => cumple(e, q.trim()))); }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }
  function cumple(e, q) {
    if (/[\s>:]/.test(q)) return false;   // lo complejo (la isla, la barra de abajo): no hay
    let m; if ((m = /^\[([\w-]+)\]$/.exec(q))) return e.hasAttribute(m[1]);
    if ((m = /^\.([\w-]+)$/.exec(q))) return e.classList.contains(m[1]);
    if ((m = /^#([\w-]+)$/.exec(q))) return e.id === m[1];
    return false;
  }
  async function probar(conLugar, vidrioVisible) {
    const html = new El('html'), body = new El('body'); html.appendChild(body);
    const dd = { readyState: 'complete', documentElement: html, body, head: html, addEventListener() {}, createElement: (t) => new El(t), createTextNode: (t) => ({ textContent: t }),
      querySelector: (q) => html.querySelector(q), querySelectorAll: (q) => html.querySelectorAll(q), getElementById: (id) => html.todos().find((e) => e.id === id) || null };
    let vidrio = null, lugar = null;
    if (conLugar) { vidrio = new El('div'); vidrio.setAttribute('id', 'ini-arriba'); vidrio.op = vidrioVisible ? '1' : '0'; body.appendChild(vidrio);
      lugar = new El('div'); lugar.setAttribute('id', 'aviso-hora'); lugar.setAttribute('data-sa-aviso-lugar', 'ini-arriba'); body.appendChild(lugar); }
    const msj = { id: 'av:ej', decide: true, isla: 'accion', cara: { titulo: 'Huésped escalado', de: 'Alma' }, contexto: { opciones: [{ texto: 'Lo veo yo' }, { texto: 'Más tarde', despues: true }] } };
    const oy = {}, w = { addEventListener: (t, f) => { (oy[t] = oy[t] || []).push(f); }, localStorage: { getItem: () => null, setItem() {} }, innerWidth: 390, innerHeight: 844, matchMedia: () => ({ matches: true }),
      getComputedStyle: (e) => ({ display: 'block', visibility: e.vis, opacity: e.op }), ALMA: { destino: () => ({ url: 'x', token: 't' }) },
      fetch: () => Promise.resolve({ json: () => Promise.resolve({ ok: true, mensajes: [msj] }) }) };
    const timers = [];
    vm.runInNewContext(SD, { window: w, document: dd, ALMA: w.ALMA, fetch: w.fetch, setTimeout: (f, t) => { timers.push(f); return timers.length; }, clearTimeout() {}, URLSearchParams, Promise, JSON, Math, Date, Object, Array, String, Number, RegExp, console });
    w.SADestino.sinLeer(); for (let i = 0; i < 6; i++) await Promise.resolve();
    await new Promise((r) => setImmediate(r));
    const b = html.querySelector('.sa-destino-banner');
    return { b, lugar, body, html, vidrio, w, timers, oy };
  }
  const con = await probar(true, true);
  ok(con.b && con.lugar.contains(con.b) && con.html.classList.contains('sad-en-hora') && !con.b.hasAttribute('data-sa-hoja') && !con.b.querySelector('[data-sa-hueco]'),
    '15 · con lugar, el aviso nace dentro de #aviso-hora, sin hueco de Alma ni hoja, y la hora le cede su lugar (html.sad-en-hora)');
  const sin = await probar(false);
  ok(sin.b && sin.b.parentNode === sin.body && !sin.html.classList.contains('sad-en-hora') && sin.b.querySelector('[data-sa-hueco]'), '15 · sin lugar, cuelga de body (de la isla) con el hueco de Alma, y la hora no cede');
  const apartada = await probar(true, false);
  ok(apartada.b && apartada.b.parentNode === apartada.body, '15 · con el vidrio de la barra apartado, cuelga de la isla (nunca escondido con la barra)');
  /* la barra vuelve: el resize (y el cambio de clase) lo muda a la hora */
  apartada.vidrio.op = '1'; (apartada.oy.resize || []).forEach((f) => f());
  ok(apartada.lugar.contains(apartada.b) && apartada.html.classList.contains('sad-en-hora'), '15 · si la barra vuelve (o se gira la pantalla), el aviso se muda a la hora: una sola regla, revisarLugar');
  apartada.vidrio.vis = 'hidden'; (apartada.oy.resize || []).forEach((f) => f());
  ok(apartada.b.parentNode === apartada.body && !apartada.html.classList.contains('sad-en-hora'), '15 · si la barra se aparta con el aviso dentro, se muda a la isla y la hora deja de ceder');
})();

bloque15.then(() => { if (fallo) process.exit(1); console.log('Todo bien.'); }, (e) => { console.log('::error::15 · ' + e.message); process.exit(1); });
