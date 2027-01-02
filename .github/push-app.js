/* Notificación push de la app de Alma (Ticket #28, apps-script/pushapp.js) con dobles: sin hoja, sin OneSignal, sin Google.
   Juan, 16-nov-2026: «sí» a notificaciones push reales, para que lleguen con la app dormida y Siri las anuncie.
   1. Sin las llaves de OneSignal del iPhone, todo como hoy: ni una llamada, nada marcado, la app no recibe con qué registrarse.
   2. Con llaves: la app recibe app_id y su external_id (alma_ + la clave, nunca el correo) y dice si su push está listo.
   3. Con la app dormida y el push listo, el aviso sale por push al external_id, con el id del aviso (collapse_id, data y
      una llave de idempotencia), queda marcado y la app no lo vuelve a mostrar; con la app despierta, no sale.
   4. Ajustes por tipo: el tipo apagado no sale; sin vista previa, solo de qué tipo es, sin el texto ni los datos;
      el ajuste (Siri) viaja con el push.
   5. Si OneSignal no lo entrega, se quita la marca (la app lo muestra al despertar) y no se insiste hasta que la app diga
      que está lista; sin llave no falla nada.
   6. «Probar con Siri» desde la web sale por push aunque la app esté despierta, sin voz ni historial.
   7. Lo que salió por push no se repite por WhatsApp; el registro no guarda el texto; todo por uf_.
   9. En una llamada (Juan, 27-nov-2026: «las notificaciones no deben cortar la llamada»): ningún push mientras la llamada
      está viva (vivoPublicar); queda en la cola y la app lo toma al colgar. Colgada, sale como siempre.
      Tampoco el respaldo por WhatsApp (Juan, 3-dic-2026): en plena llamada no sale ni se marca; colgada, sale en la siguiente vuelta.
   10. Al tocarla (Juan, 27-nov-2026: «nos debe llevar directamente a la conversación o al ítem»): cada aviso dice a dónde
      lleva (avisoAbrir_): la conversación del huésped, la tarjeta que necesita su sí, el aviso mismo en
      Notificaciones; igual en la local (vozAvisos) y en la push (data.alma.abrir). Ids raros, nunca.
   node .github/push-app.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const JUAN = { email: 'juan@x.com', nombre: 'Juan Ovalle', principal: true, tels: ['50200000000'], wa: '50200000000', alternos: [] };
const LLAVES = { ONESIGNAL_IOS_APP_ID: 'ios-app-1', ONESIGNAL_IOS_KEY: 'os_v2_ios_prueba' };

function caja(o) {
  o = o || {};
  const props = Object.assign({}, o.props || {}), cache = {}, llamadas = [], logs = [], wa = [];
  const lock = { tryLock: () => true, waitLock() {}, releaseLock() {} };
  const resp = (code, j) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(j || {}) });
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, Date, parseInt,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props) }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; }, getAll: () => ({}), putAll() {} }) },
    LockService: { getScriptLock: () => lock, getUserLock: () => lock },
    Utilities: { base64EncodeWebSafe: b => Buffer.from(typeof b === 'string' ? b : Buffer.from(b)).toString('base64url'),
      computeDigest: (a, t) => Array.from(require('crypto').createHash('md5').update(String(t)).digest()).map(x => (x > 127 ? x - 256 : x)),   // como Apps Script: bytes con signo
      DigestAlgorithm: { MD5: 'md5' }, Charset: { UTF_8: 'utf8' } },
    ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ after: () => ({ create() {} }) }) }) },
    CFG: { HUB_URL: 'https://hub.x', TZ: 'America/Guatemala' },
    uf_: (url, op) => { const b = op && op.payload ? JSON.parse(op.payload) : null; llamadas.push({ url, metodo: op && op.method, auth: op && op.headers && op.headers.Authorization, body: b }); return o.respuesta ? o.respuesta(url, b) : resp(200, { id: 'n' + llamadas.length }); },
    adminsOp_: () => [JUAN], adminPorEmail_: e => (e === JUAN.email ? JUAN : null), chatPrincipal_: () => JUAN,
    esAdminPrincipal_: a => !!(a && a.principal), vozColaLock_: () => lock,
    paraClaudePrincipalSes_: s => (s && s.email === JUAN.email ? JUAN : null),
    retClave_: a => 'VOZ_RET_' + Buffer.from(require('crypto').createHash('md5').update(String(a.email).toLowerCase()).digest()).toString('base64url').slice(0, 16),
    retLeer_: () => [], retMencionado_() {},
    pendFilas_: () => [], normTel_: t => String(t), tituloCorto_: (t, n) => String(t || '').slice(0, n),
    hojaCrear_: () => ({ getLastColumn: () => 15, appendRow() {}, getLastRow: () => 1, getRange: () => ({ setValues() {} }) }),
    sinEmoji_: s => String(s || ''), s_: x => (x == null ? '' : String(x)), logPush_: (...a) => logs.push(a),
    waEnviar_: (n, t) => { wa.push({ n, t }); return { ok: true }; }
  };
  vm.createContext(ctx); require('./privado-dobles')(ctx);   // la puerta de lo privado: aquí nada es privado (privado.js)
  ['candado.js', 'avisotexto.js', 'calle.js', 'voz.js', 'orbita.js', 'pendientes.js', 'almaabre.js', 'puertaadmin.js', 'notifajustes.js', 'anillo.js', 'avisowa.js', 'vivo.js', 'pushapp.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  return { ctx, props, cache, llamadas, logs, wa };
}
const SES = { email: JUAN.email };
const os = c => c.llamadas.filter(x => /api\.onesignal\.com\/notifications$/.test(x.url));
const cola = c => JSON.parse(c.props.VOZ_AVISOS || '{}')[JUAN.email] || [];
/* La app con push listo y dormida: preguntó con listo y después avisó que se dormía. */
function lista(c) { c.ctx.vozAvisos_(SES, { push: { listo: true } }); c.ctx.vozAvisos_(SES, { duerme: true }); }

/* ── 1. Sin llaves, como hoy ── */
{
  const c = caja();
  const r = c.ctx.vozAvisos_(SES, { push: { listo: true } });
  ok(r.ok && !('push' in r), '1 · sin llaves la app no recibe con qué registrarse (push)');
  c.ctx.vozAvisos_(SES, { duerme: true });
  c.ctx.avisoPoner_(JUAN, 'huesped_espera', { propiedad: 'Brunelo 1808' }, 'a1', { nivel: 1 });
  ok(!c.llamadas.length && cola(c).length === 1 && !cola(c)[0].push, '1 · el aviso queda solo en la cola de la app, sin push ni llamadas');
  const v = c.ctx.vozAvisos_(SES, {});
  ok(v.avisos.length === 1 && !v.avisos[0].push, '1 · y la app lo recibe como siempre (sin marca de push)');
}

/* ── 2. Con llaves: con qué registrarse ── */
{
  const c = caja({ props: LLAVES });
  const r = c.ctx.vozAvisos_(SES, {});
  const ext = r.push && r.push.externo;
  ok(r.push && r.push.app_id === 'ios-app-1' && /^alma_[A-Za-z0-9_-]{16}$/.test(ext), '2 · la app recibe el App ID y su external_id (alma_ + la clave)');
  ok(ext.indexOf('@') < 0 && ext.indexOf('juan') < 0, '2 · el external_id no es el correo');
  ok(!c.props.PUSH_APP, '2 · sin que la app diga nada, nadie tiene push listo');
  c.ctx.vozAvisos_(SES, { push: { listo: true } });
  const l1 = c.props.PUSH_APP;
  c.ctx.vozAvisos_(SES, { push: { listo: true } });
  ok(l1 && Object.keys(JSON.parse(l1)).length === 1 && c.props.PUSH_APP === l1, '2 · la app dice que su push está listo y se guarda una vez (no en cada pregunta)');
  ok(c.props.PUSH_APP.indexOf('@') < 0, '2 · se guarda por clave, nunca por correo');
}

/* ── 3. Dormida: sale por push; despierta: no ── */
{
  const c = caja({ props: LLAVES });
  c.ctx.vozAvisos_(SES, { push: { listo: true } });   // despierta: acaba de preguntar
  c.ctx.avisoPoner_(JUAN, 'claude_listo', { titulo: 'Botón de facturas' }, 'a1', { nivel: 2 });
  ok(!os(c).length && !cola(c)[0].push, '3 · con la app despierta (preguntó hace poco), no sale push: la app lo muestra ella');
  c.ctx.vozAvisos_(SES, { duerme: true });
  c.ctx.avisoPoner_(JUAN, 'huesped_espera', { propiedad: 'Brunelo 1808' }, 'a2', { nivel: 1 });
  const n = os(c), b = (n[0] || {}).body || {}, ext = c.ctx.pushAppExterno_(JUAN);
  ok(n.length === 1 && n[0].metodo === 'post' && n[0].auth === 'Key os_v2_ios_prueba' && b.app_id === 'ios-app-1', '3 · dormida: un push a la app de OneSignal del iPhone, con su llave');
  ok(b.target_channel === 'push' && JSON.stringify(b.include_aliases) === JSON.stringify({ external_id: [ext] }), '3 · solo a su external_id');
  ok(b.collapse_id === 'a2' && b.data && b.data.alma && b.data.alma.id === 'a2' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(b.idempotency_key), '3 · con el id del aviso (collapse_id y data) y una llave de idempotencia con forma de UUID');
  ok(b.mutable_content === true && b.data.alma.tipo === 'urgentes' && b.ios_interruption_level === 'time_sensitive', '3 · pasa por la extensión (mutable_content) con su tipo; lo urgente, time-sensitive');
  ok(b.headings.es === 'Alma' && /Brunelo 1808/.test(b.contents.es), '3 · de Alma, con el texto humano del aviso');
  ok(JSON.stringify(b).indexOf(JUAN.email) < 0, '3 · en el push no va el correo');
  const q = cola(c).filter(a => a.id === 'a2')[0] || {};
  ok(q.push === true, '3 · el aviso queda marcado en la cola (push)');
  const v = c.ctx.vozAvisos_(SES, {}), a2 = v.avisos.filter(a => a.id === 'a2')[0] || {}, a1 = v.avisos.filter(a => a.id === 'a1')[0] || {};
  ok(a2.push === true && !a1.push, '3 · al despertar la app lo recibe con push: true (no arma otra notificación); el otro, sin marca');
  const antes = os(c).length;
  c.ctx.vozAvisoPoner_(JUAN, 'Otra cosa', 'a2', {});
  ok(os(c).length === antes, '3 · el mismo id no entra dos veces ni sale otro push');
  /* Dos disparos con el mismo aviso: misma llave de idempotencia */
  ok(c.ctx.pushAppUuid_('x|a2') === c.ctx.pushAppUuid_('x|a2') && c.ctx.pushAppUuid_('x|a2') !== c.ctx.pushAppUuid_('x|a3'), '3 · la llave de idempotencia sale siempre igual del mismo aviso');
  /* Pasados 100 s sin preguntar, se da por dormida aunque no lo haya avisado */
  c.ctx.vozAvisos_(SES, {});
  c.cache[c.ctx.pushAppVivaK_(JUAN)] = String(Date.now() - 101000);
  c.ctx.vozAvisoPoner_(JUAN, 'El equipo cumplió el encargo.', 'a3', { origen: 'encargo', nivel: 3 });
  ok(os(c).length === antes + 1, '3 · si no pregunta en 100 s (cerrada sin avisar), también sale por push');
}

/* ── 4. Ajustes por tipo ── */
{
  const c = caja({ props: LLAVES });
  c.ctx.notifAjustesGuardarApi_(SES, { tipo: 'equipo', ajuste: { bloqueada: false, centro: false, banner: false } });
  c.ctx.notifAjustesGuardarApi_(SES, { tipo: 'socios', ajuste: { vista: 'nunca', siri: true } });
  c.ctx.notifAjustesGuardarApi_(SES, { tipo: 'pendientes', ajuste: { vista: 'desbloqueado' } });
  lista(c); c.llamadas.length = 0;
  c.ctx.vozAvisoPoner_(JUAN, 'El equipo cumplió el encargo de la limpieza.', 'e1', { origen: 'encargo', nivel: 3 });
  ok(!os(c).length && c.logs.some(l => /apagado en sus ajustes \(equipo\)/.test(l[5])), '4 · el tipo apagado (Equipo) no sale por push y queda en el registro por qué');
  c.ctx.vozAvisoPoner_(JUAN, 'Un socio pide revisar su estado de cuenta de octubre.', 's1', { origen: 'socio', titulo: 'Estado de cuenta', datos: ['Socio: Brunelo 1808'] });
  const b = (os(c)[0] || {}).body || {};
  ok(b.contents && b.contents.es === 'Novedad de un socio. Tócalo para verlo.' && JSON.stringify(b).indexOf('octubre') < 0 && JSON.stringify(b).indexOf('Brunelo') < 0 && !b.data.alma.titulo && !b.data.alma.lineas,
    '4 · vista previa «nunca»: solo de qué tipo es, sin el texto ni los datos');
  ok(b.data.alma.tipo === 'socios' && b.data.alma.aj && b.data.alma.aj.siri === true && b.data.alma.aj.vista === 'nunca', '4 · el ajuste del tipo viaja con el push (Siri encendido para Socios)');
  /* Decisión 150 (docs/decisiones/150-el-aviso-dice-lo-que-paso.md) */
  c.ctx.vozAvisoPoner_(JUAN, 'Ya está el cambio del botón de facturas.', 'p1', { origen: 'segundo_plano' });
  const b2 = (os(c)[1] || {}).body || {};
  ok(b2.contents && /cambio del botón de facturas/.test(b2.contents.es) && b2.data.alma.aj.vista === 'siempre', '4 · «solo desbloqueado» va con su texto (lo tapa el iPhone) y la app no lo cambia por el genérico');
  c.ctx.notifAjustesGuardarApi_(SES, { tipo: 'pendientes', ajuste: { vista: 'siempre' } });
  c.ctx.vozAvisoPoner_(JUAN, 'Ya está el cambio.', 'p2', { origen: 'segundo_plano', titulo: 'Facturas', datos: ['Pedido: botón', 'Qué falta: unir'] });
  const b3 = (os(c)[2] || {}).body || {};
  ok(b3.data && b3.data.alma.titulo === 'Facturas' && JSON.stringify(b3.data.alma.lineas) === '["Pedido: botón","Qué falta: unir"]' && b3.ios_interruption_level === 'active',
    '4 · con vista previa, el título y los datos ordenados del aviso, como en vozAvisos');
  ok(Buffer.byteLength(JSON.stringify(b3.data)) < 2048, '4 · los datos caben en lo que OneSignal deja (2 KB)');
}

/* ── 5. Si no se entrega ── */
{
  const c = caja({ props: LLAVES, respuesta: () => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ id: '', errors: { invalid_aliases: { external_id: ['alma_x'] } } }) }) });
  lista(c);
  c.ctx.vozAvisoPoner_(JUAN, 'Ya está el cambio.', 'f1', { origen: 'segundo_plano', nivel: 2 });
  ok(os(c).length === 1 && !cola(c)[0].push, '5 · OneSignal no lo entregó: se quita la marca (la app lo muestra al despertar)');
  ok(!Object.keys(JSON.parse(c.props.PUSH_APP || '{}')).length, '5 · y no se insiste hasta que la app vuelva a decir que está lista');
  c.ctx.vozAvisoPoner_(JUAN, 'Otra cosa.', 'f2', { nivel: 2 });
  ok(os(c).length === 1, '5 · el siguiente aviso ya no intenta');
  const c2 = caja({ props: LLAVES, respuesta: () => { throw new Error('red'); } });
  lista(c2);
  let roto = null; try { c2.ctx.vozAvisoPoner_(JUAN, 'Algo.', 'g1', { nivel: 2 }); } catch (e) { roto = e; }
  ok(!roto && cola(c2).length === 1 && !cola(c2)[0].push, '5 · si la red falla, el aviso queda para la app sin marca (la muestra al despertar) y nada se cae');
  const c3 = caja({ props: { ONESIGNAL_IOS_APP_ID: 'ios-app-1' } });
  c3.ctx.vozAvisos_(SES, { push: { listo: true } }); c3.ctx.vozAvisos_(SES, { duerme: true });
  let roto3 = null; try { c3.ctx.vozAvisoPoner_(JUAN, 'Algo.', 'h1', { nivel: 2 }); } catch (e) { roto3 = e; }
  ok(!roto3 && !c3.llamadas.length && !cola(c3)[0].push, '5 · con solo una de las dos llaves no se intenta nada y no falla');
}

/* ── 6. «Probar con Siri» por push ── */
{
  const c = caja({ props: LLAVES });
  c.ctx.vozAvisos_(SES, { push: { listo: true } });   // despierta
  const r = c.ctx.notifPruebaApi_(SES), b = (os(c)[0] || {}).body || {};
  ok(r.ok && r.push === true && os(c).length === 1 && b.data.alma.prueba === true && /Siri te lee esto/.test(b.contents.es) && b.ios_interruption_level === 'time_sensitive',
    '6 · la prueba sale por push al instante aunque la app esté despierta, como mensaje urgente de Alma');
  ok(!Object.keys(c.props).some(k => /^VOZ_AVISOS_H_/.test(k)) && !c.props.AVISO_VOZ_COLA, '6 · sin historial ni voz de ElevenLabs');
  const v = c.ctx.vozAvisos_(SES, {}), a = v.avisos[0] || {};
  ok(a.prueba === true && a.push === true, '6 · la app la recibe marcada: no la vuelve a programar');
  const c2 = caja();
  const r2 = c2.ctx.notifPruebaApi_(SES);
  ok(r2.ok && !r2.push && r2.en === 45 && !c2.llamadas.length, '6 · sin push, como hoy (la app la recoge con vozAvisos)');
}

/* ── 7. WhatsApp, registro y uf_ ── */
{
  const c = caja({ props: LLAVES });
  lista(c);
  c.ctx.vozAvisoPoner_(JUAN, 'Ya está el cambio del botón.', 'w1', { resultado: true, nivel: 2 });
  c.ctx.vozAvisoPoner_(JUAN, 'Ya revisé la factura que pediste.', 'w2', { resultado: true, nivel: 2, historial: false });
  /* w2 sin push: se quita la marca a mano, como si OneSignal hubiera fallado */
  c.ctx.pushAppDesmarcar_(JUAN, 'w2');
  const t = JSON.parse(c.props.VOZ_AVISOS); t[JUAN.email].forEach(a => { a.ts -= 11 * 60000; }); c.props.VOZ_AVISOS = JSON.stringify(t);
  c.ctx.avisoWaRespaldo_();
  ok(c.wa.length === 1 && /revisé la factura/.test(c.wa[0].t) && !/botón/.test(c.wa[0].t), '7 · lo que salió por push no se repite por WhatsApp; lo que no salió, sí');
  ok(c.logs.length >= 2 && c.logs.every(l => JSON.stringify(l).indexOf('botón') < 0 && JSON.stringify(l).indexOf('factura') < 0 && JSON.stringify(l).indexOf('@') < 0), '7 · el registro (ALMA_PUSH) no guarda el texto ni el correo');
  const P = leer('pushapp.js');
  ok(!/UrlFetchApp/.test(P) && /uf_\('https:\/\/api\.onesignal\.com\/notifications'/.test(P), '7 · la llamada a OneSignal pasa por uf_ (cuenta en el cupo)');
  const L = (leer('llaves.js').match(/var LLAVES_PERMITIDAS_ = \[([\s\S]*?)\n\];/) || [])[1] || '';
  ok(/'ONESIGNAL_IOS_APP_ID'/.test(L) && /'ONESIGNAL_IOS_KEY'/.test(L), '7 · las dos llaves se guardan desde Ajustes → Llaves');
  const VOZ = leer('voz.js');
  ok(/pushAppToca_\(adm, nuevo\)/.test(VOZ) && /pushAppMandar_\(adm, nuevo\)/.test(VOZ) && /pushAppAlPreguntar_\(adm, b, resp\)/.test(VOZ), '7 · los ganchos: al nacer el aviso (vozAvisoPoner_) y cuando la app pregunta (vozAvisos_)');
}

/* ── 8. Avisos de unir: nunca por WhatsApp (Juan, 17-nov-2026: «desactivar el envío de mensajes de unir por WhatsApp») ── */
{
  const c = caja();
  c.ctx.vozAvisoPoner_(JUAN, 'Ya quedó listo el cambio para «X»; solo falta que lo unas.', 'u1', { nivel: 2, tipo: 'claude_listo' });
  c.ctx.vozAvisoPoner_(JUAN, 'No pude unir sola el cambio de «Y».', 'u2', { nivel: 2, tipo: 'escalar_no_unido' });
  c.ctx.vozAvisoPoner_(JUAN, 'Ya quedó unido el cambio de «Z».', 'u3', { resultado: true, nivel: 3, tipo: 'claude_unido' });
  c.ctx.vozAvisoPoner_(JUAN, 'Necesito tu respuesta sobre «V».', 'u4', { nivel: 2, tipo: 'claude_pregunta' });
  c.ctx.vozAvisoPoner_(JUAN, 'Ya está el reporte que pediste de «W».', 'u5', { resultado: true, nivel: 3, tipo: 'reporte' });
  const t = JSON.parse(c.props.VOZ_AVISOS); t[JUAN.email].forEach(a => { a.ts -= 11 * 60000; }); c.props.VOZ_AVISOS = JSON.stringify(t);
  c.ctx.avisoWaRespaldo_();
  ok(c.wa.length === 1 && /«W»/.test(c.wa[0].t) && !/unid|unas|unir|«V»/.test(c.wa[0].t), '8 · listo para unir, unido, no se pudo unir y una pregunta no salen por WhatsApp; un resultado sí (Decisión 025)');
  const E = leer('escalar.js');
  ok(!/escalarWhatsApp_\(e, conDatos\)/.test(E) && /escalarWhatsApp_\(e, resp\)/.test(E), '8 · escalar sola: por WhatsApp solo el resultado, sin la línea de lo que se unió ni los avisos de unir');
}

/* ── 9. En una llamada, ningún push: la llamada no se corta ── */
{
  const c = caja({ props: LLAVES });
  lista(c);
  const k = 'vivo_est_' + c.ctx.vivoClave_(JUAN.email);
  c.cache[k] = JSON.stringify({ conv: 'conv1', estado: 'hablando', dev: 'iPhone', ts: Date.now() - 5000 });
  ok(c.ctx.pushAppEnLlamada_(JUAN), '9 · la llamada publicada hace 5 s está viva');
  c.ctx.avisoPoner_(JUAN, 'huesped_espera', { propiedad: 'Brunelo 1808' }, 'l1', { nivel: 1 });
  ok(!os(c).length && cola(c).length === 1 && !cola(c)[0].push, '9 · con la app dormida pero en una llamada: no sale push (ni Siri ni sonido cortan la llamada); queda en la cola');
  c.ctx.notifPruebaApi_ && c.ctx.notifPruebaApi_(SES, {});
  ok(!os(c).length, '9 · ni la prueba de Siri sale en plena llamada');
  c.cache[k] = JSON.stringify({ conv: 'conv1', estado: 'fin', dev: 'iPhone', ts: Date.now() });
  ok(!c.ctx.pushAppEnLlamada_(JUAN), '9 · colgada («fin») ya no cuenta');
  c.ctx.avisoPoner_(JUAN, 'huesped_espera', { propiedad: 'Rue 301' }, 'l2', { nivel: 1 });
  ok(os(c).length === 1 && os(c)[0].body.data.alma.id === 'l2', '9 · colgada, el aviso nuevo sale por push como siempre');
  c.cache[k] = JSON.stringify({ conv: 'conv2', estado: 'hablando', dev: 'iPhone', ts: Date.now() - 31000 });
  ok(!c.ctx.pushAppEnLlamada_(JUAN), '9 · sin noticias de la llamada en 30 s, ya terminó (la app se cerró a media llamada)');
  const v = c.ctx.vozAvisos_(SES, {});
  ok(v.avisos.some(a => a.id === 'l1' && !a.push), '9 · al colgar la app recibe el aviso guardado (sin marca de push: lo muestra ella)');
}

/* ── 9 bis. En una llamada, tampoco el respaldo por WhatsApp: no suena encima de la llamada ── */
{
  const c = caja();
  const k = 'vivo_est_' + c.ctx.vivoClave_(JUAN.email);
  c.ctx.vozAvisoPoner_(JUAN, 'Ya revisé la factura que pediste.', 'll1', { resultado: true, nivel: 2 });
  const t = JSON.parse(c.props.VOZ_AVISOS); t[JUAN.email].forEach(a => { a.ts -= 11 * 60000; }); c.props.VOZ_AVISOS = JSON.stringify(t);
  c.cache[k] = JSON.stringify({ conv: 'conv1', estado: 'hablando', dev: 'iPhone', ts: Date.now() - 5000 });
  c.ctx.avisoWaRespaldo_();
  ok(!c.wa.length && cola(c).length === 1 && !cola(c)[0].wa, '9 bis · en plena llamada el aviso no sale por WhatsApp ni se marca: queda para la siguiente vuelta');
  c.cache[k] = JSON.stringify({ conv: 'conv1', estado: 'fin', dev: 'iPhone', ts: Date.now() });
  c.ctx.avisoWaRespaldo_();
  ok(c.wa.length === 1 && /revisé la factura/.test(c.wa[0].t) && cola(c)[0].wa, '9 bis · colgada (y la app sin recogerlo), sale por WhatsApp en la siguiente vuelta, una sola vez');
  c.ctx.avisoWaRespaldo_();
  ok(c.wa.length === 1, '9 bis · no se repite');
}

/* ── 10. Al tocarla: la conversación o el ítem exacto ── */
{
  const c = caja({ props: LLAVES });
  lista(c);
  c.ctx.avisoPoner_(JUAN, 'huesped_espera', { propiedad: 'Brunelo 1808' }, 'h1', { nivel: 1, conv: 'HM4X2B9' });
  const b = (os(c)[0] || {}).body || {};
  ok(JSON.stringify(b.data && b.data.alma && b.data.alma.abrir) === JSON.stringify({ t: 'conv', id: 'HM4X2B9' }), '10 · el push de un huésped que espera lleva a su conversación (data.alma.abrir)');
  const A = c.ctx.avisoAbrir_;
  ok(JSON.stringify(A({ id: 'r1', ts: 5 }, { id: 'p9', tipo: 'atencion' }, 'mpabc1')) === JSON.stringify({ t: 'pend', id: 'p9' }), '10 · lo que necesita su sí abre su tarjeta en Pendientes (antes que el chat)');
  ok(JSON.stringify(A({ id: 'r1', ts: 5, resultado: true }, { id: 'p9', tipo: 'aviso' }, 'mpabc1')) === JSON.stringify({ t: 'noti', id: 'av:r1:5' }), '10 · el resultado de un pedido abre el aviso mismo, no una pregunta en el chat');
  ok(JSON.stringify(A({ id: 'r1', ts: 5, sin_historial: true }, null, 'mpabc1')) === JSON.stringify({ t: 'orbita', id: 'mpabc1' }), '10 · si el aviso no se guardó y no tiene tarjeta, el chat de su pedido');
  ok(JSON.stringify(A({ id: 'pd9', ts: 5, sin_historial: true }, { id: 'pd9', tipo: 'aviso' }, 'mpabc1')) === JSON.stringify({ t: 'noti', id: 'pd9' }), '10 · con su tarjeta para leer, la tarjeta en la ventanita (no el chat)');
  ok(JSON.stringify(A({ id: 'r1', ts: 5, sin_historial: true }, { id: 'p9', tipo: 'leer' }, '')) === JSON.stringify({ t: 'noti', id: 'p9' }), '10 · una tarjeta para leer (sin aviso guardado) abre su renglón en Notificaciones');
  ok(JSON.stringify(A({ id: 'av7', ts: 123 }, null, '')) === JSON.stringify({ t: 'noti', id: 'av:av7:123' }), '10 · un aviso suelto abre su renglón en Notificaciones (el mismo id que la lista)');
  ok(A({ id: 'x', ts: 1, conv: 'a"><script>' }, null, '').t === 'noti' && A({ id: 'x', ts: 1, prueba: true }, null, '') === null, '10 · un id raro nunca va a la página; la prueba de Siri no abre nada');
  /* «Te toca a ti» de Los 4: la pestaña de ese agente, antes que su tarjeta y su renglón. En las páginas, su tarjeta. */
  vm.runInContext(leer('sesiones.js'), c.ctx); c.ctx.PEND_VENCE_H_ = 72;
  ['coordinador', 'buscador', 'navegador', 'revisor'].forEach(rol => ok(JSON.stringify(A({ id: 't1', ts: 5, toca: rol }, { id: 'p9', tipo: 'atencion' }, 'mpabc1')) === JSON.stringify({ t: 'tetoca', id: rol }), '10 · «Te toca a ti» lleva a la pestaña del ' + rol + ' (antes que pend y noti)'));
  ok(A({ id: 't1', ts: 5, toca: 'otro' }, null, '').t === 'noti' && A({ id: 't1', ts: 5 }, null, '').t === 'noti', '10 · un rol que no es de Los 4, o un aviso sin rol, abre su renglón como siempre');
  c.ctx.vozAvisoPoner_(JUAN, 'Te toca a ti: Inicia sesión en example.com', 't2', { nivel: 1, toca: 'navegador' });
  const pt = os(c).map(x => x.body).filter(x => x.data.alma.id === 't2')[0]; ok(pt && JSON.stringify(pt.data.alma.abrir) === JSON.stringify({ t: 'tetoca', id: 'navegador' }), '10 · y el push lo lleva en data.alma.abrir');
  const FT = { id: 't1', tipo: 'atencion', titulo: 'Los 4 · Navegador', estado: 'abierto', ts: Date.now() }, viejas = c.ctx.pendFilas_; c.ctx.pendFilas_ = () => [FT]; vm.runInContext(leer('mensajes.js'), c.ctx);
  const mv = c.ctx.mensajeVestir_({ id: 't1', ts: 5, texto: 'Te toca a ti: Inicia sesión', toca: 'navegador' }, JUAN, []); c.ctx.pendFilas_ = viejas;
  ok(mv && JSON.stringify(mv.donde) === JSON.stringify({ t: 'pend', id: 't1' }), '10 · en las páginas (que no tienen esa pestaña) abre su tarjeta, como antes');
  /* «latir» (la app late ya, sin abrir nada) no se manda: la app no le dice su versión a la página y una anterior abriría la pantalla de Los 4. */
  { const R = path.join(__dirname, '..'), hay = []; const ver = d => fs.readdirSync(path.join(R, d), { withFileTypes: true }).forEach(f => { if (f.isDirectory()) { if (d === 'alma') ver(d + '/' + f.name); return; } if (/\.(js|html)$/.test(f.name) && /\bque["']?\s*:\s*["']latir["']/.test(fs.readFileSync(path.join(R, d, f.name), 'utf8'))) hay.push(d + '/' + f.name); });
    ['js', 'alma'].forEach(ver); ok(!hay.length, '10 · ninguna página manda «latir» a la app' + (hay.length ? ': ' + hay.join(', ') + '. Una app anterior abriría la pantalla de Los 4: primero la app tiene que decirle a la página que lo entiende' : '')); }
  const v = c.ctx.vozAvisos_(SES, {}), h1 = v.avisos.filter(a => a.id === 'h1')[0] || {};
  ok(h1.abrir && h1.abrir.t === 'conv' && h1.abrir.id === 'HM4X2B9', '10 · la notificación local lleva lo mismo (vozAvisos)');
}

/* 10b · Nada sensible sale en la notificación, ni push ni local (avisoFuera_, avisotexto.js) */
{
  const c = caja({ props: LLAVES });
  const o = c.ctx.avisoFuera_({ texto: 'Entra con el código 4821# y escribe a ana@ejemplo.com', titulo: 'Puerta', lineas: ['PIN: 0912'] }, { tipo: 'x' });
  ok(!/4821|0912|ejemplo/.test(JSON.stringify(o)), '10b · sin códigos, PIN ni correos en texto, título y líneas');
  const p = c.ctx.avisoFuera_({ texto: 'Vence la tarjeta 4321', titulo: 'Tarjetas', lineas: ['Saldo 9876'] }, { tipo: 'tarjetas_pago' });
  ok(!p.titulo && !p.lineas && !/4321|9876/.test(p.texto), '10b · lo de tarjetas, además, sin título, líneas ni dígitos');
}

/* 10c · Quién escribe y de qué tema (Decisión 226): Claudio firma lo suyo; con el texto tapado, solo «Alma» */
{
  const c = caja({ props: LLAVES }); c.ctx.CFG = c.ctx.CFG || { TZ: 'America/Guatemala' }; vm.runInContext(leer('chats.js'), c.ctx, { filename: 'chats.js' });
  const cu = (a) => c.ctx.pushAppCuerpo_(JUAN, a, { app: 'app', key: 'k' }).body, q = { id: 'q1', ts: 5, texto: 'Tengo una duda.', nivel: 1, tipo: 'claude_pregunta', titulo: 'Necesito tu respuesta', datos: ['Pedido: Cámara del iPad', 'La duda: ¿derecha o abajo?'], pedidos: ['mpcam1'], decide: true };
  const b = cu(q); ok(b.headings.es === 'Claudio' && b.data.alma.quien === 'claudio' && b.data.alma.tema === 'Cámara del iPad' && b.data.alma.abrir.id === 'mp:mpcam1', '10c · lo de desarrollo lo firma Claudio, con su tema, y abre ese tema');
  ok(b.contents.es === '¿derecha o abajo?', '10c · el aviso firmado dice la duda, no que hay una duda');
  const di = (datos, x) => cu(Object.assign({}, q, { datos }, x || {})).contents.es;
  ok(di(['Pedido: Cámara', 'Respuesta: Sí, se puede.'], { tipo: 'claude_consulta' }) === 'Sí, se puede.' && di(['Pedido: Cámara', 'Qué pasó: el iPad no contestó'], { tipo: 'claude_fallo' }) === 'No se pudo terminar: el iPad no contestó' && di(['Pedido: Cámara']) === 'Tengo una duda.', '10c · la respuesta o lo que pasó; sin eso, su frase');
  const lim = di(['Pedido: Cámara', 'La duda: ¿Uso ana@prueba.test o el 5555 0142?']); ok(!/ana@|5555/.test(lim) && /¿Uso/.test(lim), '10c · la duda pasa por la misma limpieza: «' + lim + '»');
  const mo = (t, x) => c.ctx.avisoFuera_(Object.assign({ texto: t }, x || { quien: 'claudio' }), {}).texto;
  [['¿Lo aparto por Q450?', '¿Lo aparto?'], ['Bajó de Q450 a Q300', 'Bajó de un monto a un monto'], ['Son Q 1,250.50 con todo', 'Son un monto con todo'], ['Cuesta $20.', 'Cuesta un monto.'], ['Son 300 quetzales', 'Son un monto'], ['Subió 2 mil dólares', 'Subió un monto'], ['Sale USD 95 al año', 'Sale un monto al año'], ['El plan del Q4 va bien', 'El plan del Q4 va bien'], ['Sube 8 % en el 1104', 'Sube 8 % en el 1104'], ['Faltan 3 q no vi', 'Faltan 3 q no vi'], ['Son 450 al mes', 'Son un monto al mes'], ['Cuesta Q2', 'Cuesta un monto'], ['La versión 26.10 y el Q3', 'La versión 26.10 y el Q3']]
    .concat(['Q.450.00', 'q450', '450 Q', '20 US$', '$450MXN', '1200 pesos', '£30', 'Q450mil', '$1,200USD', 'Q 1 250', 'Q-450', 'US 450', '450 dls', '450k', '4,500.00', '1.2 millones'].map((m) => ['Son ' + m + ' hoy', 'Son un monto hoy'])).forEach(([x, y]) => ok(mo(x) === y, '10c · firmado, sin montos: «' + x + '» → «' + mo(x) + '»'));
  ok(mo('Vence hoy: Q450 por la luz', {}) === 'Vence hoy: Q450 por la luz', '10c · lo que no firman Claudio ni el Consejo sale como siempre');
  [['claude_pregunta', ['Pedido: Respuesta a la huésped Lola Pinto', 'La duda: ¿Le doy a Lola Pinto el código 7391?'], 'Tengo una duda sobre un huésped. Ábrela para verla.'], ['claude_pregunta', ['Pedido: Tabla de Lola Pinto', 'La duda: ¿pongo 450 Q o menos?'], 'Tengo una duda sobre un tema de dinero. Ábrela para verla.'],
    ['claude_consulta', ['Pedido: Tabla', 'Respuesta: Lola Pinto pagó, código 7391'], 'Ya tengo la respuesta que pediste. Ábrela para verla.'], ['claude_fallo', ['Pedido: Reserva de Lola Pinto', 'Qué pasó: el código 7391 no sirvió'], 'No pude terminar algo que pediste. Ábrelo para ver por qué.'], ['claude_listo', ['Pedido: Factura de Lola Pinto'], 'Ya quedó algo que pediste. Ábrelo para verlo.']
  ].forEach(([tipo, datos, va]) => { const z = cu(Object.assign({}, q, { tipo, datos, titulo: 'Lola Pinto', voz: datos[1] || '', texto: 'Revisé lo que me pediste de «' + datos[0].slice(8) + '».' })), al = z.data.alma; ok(z.contents.es === va && z.contents.en === va && z.headings.es === 'Claudio' && !('tema' in al) && !al.lineas && !al.titulo && !('reservado' in al) && !/Lola|Pinto|7391|Tabla|450/.test(JSON.stringify(z)), '10c · de un huésped o de dinero, un aviso general: «' + z.contents.es + '»'); });
  /* Lo reservado se decide con el texto entero, y también mira la tarjeta que acompaña al aviso */
  /* el nombre del aviso, contado y no al azar: «no sale 7391» fallaba sola cuando el azar traía esas cifras (1-ene-2027) */
  let nArma = 0; const arma = (tipo, d) => cu(c.ctx.vozAvisoPoner_(JUAN, c.ctx.avisoTexto_(tipo, d).texto, 'e' + (++nArma), Object.assign({ pedidos: ['mpcam1'], historial: false, sinVoz: true }, c.ctx.avisoTexto_(tipo, d)))), largo = 'Revisé el plano, las medidas, los colores, la letra, el orden de las secciones y los botones de la pantalla nueva; ';
  [['un huésped', { titulo: 'Texto', detalle: largo + 'es para Lola Pinto, huésped del 1104.' }], ['un acceso', { titulo: 'Lola Pinto', detalle: 'La puerta quedó con 7391, ¿la cambio?' }], ['un acceso', { titulo: 'Lola Pinto', detalle: '¿Entra con 7391?' }], ['algo de otra persona', { titulo: 'Mensaje para Lola Pinto', detalle: '¿Va así?' }], ['algo de otra persona', { titulo: 'Texto', detalle: '¿Conviene escribirle a Lola Pinto?' }]]
    .forEach(([de, d]) => { const z = arma('claude_pregunta', d), al = z.data.alma; ok(z.contents.es === 'Tengo una duda sobre ' + de + '. Ábrela para verla.' && !al.lineas && !al.titulo && !('tema' in al) && !/Lola|Pinto|7391|reservado/.test(JSON.stringify(z)), '10c · con el texto entero, un aviso general: «' + z.contents.es + '»'); });
  ok(arma('claude_pregunta', { titulo: 'Cámara del iPad', detalle: '¿derecha o abajo?' }).contents.es === '¿derecha o abajo?', '10c · lo demás sigue diciendo la duda');
  { const pf = c.ctx.pendFilas_; c.ctx.pendFilas_ = () => [{ id: 'q1', tipo: 'atencion', titulo: 'Lola Pinto', resumen: 'Lola Pinto', detalle: 'Es huésped del 1104', tema_id: '' }]; const z = cu(q); c.ctx.pendFilas_ = pf; ok(!/Lola|Pinto/.test(JSON.stringify(z)) && !z.data.alma.lineas && z.contents.es === 'Tengo una duda sobre un huésped. Ábrela para verla.', '10c · la tarjeta que acompaña al aviso también se revisa'); }
  const n = cu({ id: 'n1', ts: 5, texto: 'Hay agua.', nivel: 1 }); ok(n.headings.es === 'Alma' && !('quien' in n.data.alma), '10c · lo demás lo escribe Alma, como siempre');
  const pv = cu(Object.assign({}, q, { privado: true })); ok(pv.headings.es === 'Alma' && !/laudio|Cámara|derecha/.test(JSON.stringify(pv.data) + pv.contents.es), '10c · un aviso privado no dice ni quién ni de qué');
  c.ctx.notifVeTexto_ = () => false; const t = cu(q); ok(t.headings.es === 'Alma' && !/Claudio|claudio|Cámara|derecha/.test(JSON.stringify(t.data) + t.contents.es), '10c · sin vista previa no dice ni quién ni de qué');
}

/* 11 · Lo privado (tarjetas pedidas en una llamada que siguió por detrás): a OneSignal, sin título, líneas ni dígitos */
{
  const c = caja({ props: { ONESIGNAL_APP_ID: 'app', ONESIGNAL_API_KEY: 'os_v2_x' } });
  const n = c.ctx.vozAvisoPoner_(JUAN, 'Ya tengo lo de la 9876', 'pv1', { resultado: true, origen: 'segundo_plano', privado: true, titulo: 'BAC 9876', datos: ['Q 3,210.45'], historial: false });
  const b = c.ctx.pushAppCuerpo_(JUAN, n, { app: 'app', key: 'k' });
  ok(n.privado === true && b.body && !/9876|3,210/.test(JSON.stringify(b.body)), '11 · un aviso privado sale sin montos ni 4 dígitos');
}

/* 12 · A media llamada la app manda solo sus pasos (Guardia Hub #1526 parte 4): la cola de avisos queda intacta */
{
  const c = caja();
  c.ctx.avisoPoner_(JUAN, 'huesped_espera', { propiedad: 'Brunelo 1808' }, 'a1', { nivel: 1 });
  const r = c.ctx.vozAvisos_(SES, { solo_pasos: true, pasos: ['02:54:30 La guía le avisa a Alma un paso del GPS'], anillo: false });
  const k = Object.keys(c.props).filter(x => /^ANILLO_APP_/.test(x))[0];
  ok(r.ok && r.solo_pasos && !('avisos' in r), '12 · solo_pasos contesta sin avisos');
  ok(k && /paso del GPS/.test(c.props[k]), '12 · y los pasos quedan en el anillo del Hub');
  ok(cola(c).length === 1, '12 · la cola de avisos sigue intacta');
  const v = c.ctx.vozAvisos_(SES, {});
  ok(v.avisos.length === 1, '12 · al colgar, el aviso sale como siempre');
}

if (fallo) process.exit(1);
console.log('Todo bien.');
