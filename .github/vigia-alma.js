/* Prueba del Vigía de ALMA en Cloudflare (Juan eligió «A: correo + WhatsApp», 30-nov-2026) con dobles: sin red, sin
   Cloudflare ni Google. Tres piezas, cada una en su caja:
     · el Worker (infra/cloudflare/vigia-alma.js) con un KV de mentira y un Hub y un Vigía · correo de mentira;
     · el Vigía · correo (vigia-correo/vigia.js) con MailApp de mentira;
     · la parte del Hub (apps-script/vigia.js) con waEnviar_ y uf_ de mentira.
   1. Un aviso por caída y uno cuando vuelve: caída = 3 intentos con espera y un correo; sigue caída, nada; vuelve, el
      correo «volvió» con cuánto duró y el Hub lo anota. Reloj detenido = WhatsApp por el Hub (si no sale, correo); de
      reloj a caída, el correo; de caída a reloj, nada. Un aviso que no salió se reintenta, con tope.
   2. El KV solo se escribe al cambiar algo o cada 30 min; GET /estado no trae llaves, correos ni teléfonos.
   3. El Vigía · correo: solo con la llave (su huella, la misma que la del Hub), solo send_mail, textos fijos, destinatario
      del Hub, el mismo aviso una vez y tope por hora.
   4. El Hub: WhatsApp al principal solo si sigue siendo cierto, una vez cada 20 min, todo al registro; vigia_config solo
      con la llave que calza y nunca la devuelve; el destinatario una vez al día.
   5. Todo conectado: Código.js enruta las acciones del robot y aprender manda el destinatario; el Mudador lo crea; el
      Vigía de GitHub no avisa doble.
   node .github/vigia-alma.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

const LLAVE = 'llave-de-prueba-del-vigia-0123456789abcdef0123456789';
const ROBOT = 'robot-de-prueba-que-no-debe-salir-nunca';
const URL_CORREO = 'https://script.google.com/macros/s/AKfycbPRUEBAvigia/exec';
const HUELLA_PRUEBA = crypto.createHash('sha256').update(LLAVE, 'utf8').digest('hex');

/* ══ 1 y 2 · El Worker ══ */
const fuenteW = leer('infra/cloudflare/vigia-alma.js');
function worker() {
  const logs = [];
  const ctx = { console: { log: (...a) => logs.push(a.join(' ')), error: (...a) => logs.push(a.join(' ')) }, JSON, Math, Date, Number, String, Object, Array, RegExp, isFinite, Promise,
    URL, Response: class { constructor(b, o) { this.cuerpo = b; this.status = (o && o.status) || 200; this.headers = (o && o.headers) || {}; } },
    AbortSignal: { timeout: () => null }, setTimeout, module: {} };
  vm.createContext(ctx);
  vm.runInContext(fuenteW.replace(/export default/, 'module.exports ='), ctx, { filename: 'vigia-alma.js' });
  ctx.logs = logs;
  return ctx;
}
function kv() {
  const m = new Map(); let escrituras = 0;
  return { m, get escrituras() { return escrituras; }, async get(k, t) { const v = m.get(k); return v == null ? null : (t === 'json' ? JSON.parse(v) : v); },
    async put(k, v) { escrituras++; m.set(k, String(v)); } };
}
/* El mundo de mentira: cómo contesta el Hub a {salud}, al robot y cómo el Vigía · correo. */
function mundo() {
  const w = { hub: 'sano', pulso: 1, robotOk: true, robotVigente: true, correoOk: true, llamadas: [], dormidas: 0, t: Date.UTC(2026, 10, 30, 15, 0) };
  w.d = {
    ahora: () => w.t,
    dormir: async () => { w.dormidas++; },
    pedir: async (url, o) => {
      const b = JSON.parse(o.body);
      w.llamadas.push({ url, b });
      const r = (status, cuerpo) => ({ status, text: async () => (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)) });
      if (url === URL_CORREO) return w.correoOk ? r(200, { ok: true }) : r(200, { ok: false, error: 'tope' });
      if (b.salud) {
        if (w.hub === 'caida') throw new Error('timeout');
        if (w.hub === 'error') return r(200, '<html>TypeError: no se puede leer</html>');
        return r(200, { ok: true, pulso: 'x', pulso_min: w.hub === 'reloj' ? w.pulso : 1, sano: w.hub === 'sano' });
      }
      if (b.dsBot) {
        if (w.hub === 'caida') throw new Error('timeout');
        if (!w.robotOk) return r(200, { ok: false, error: 'whatsapp', whatsapp: false });
        if (!w.robotVigente) return r(200, { ok: true, vigente: false });
        return r(200, { ok: true, whatsapp: !!b.whatsapp });
      }
      return r(404, 'no');
    }
  };
  return w;
}
const env = k => ({ KV: k, ROBOT_TOKEN: ROBOT, VIGIA_LLAVE: LLAVE, VIGIA_CORREO_URL: URL_CORREO });
const correos = w => w.llamadas.filter(l => l.url === URL_CORREO);
const robots = w => w.llamadas.filter(l => l.b.dsBot);
const saludes = w => w.llamadas.filter(l => l.b.salud);

(async () => {
  const W = worker();
  ok(typeof W.module.exports.scheduled === 'function' && typeof W.module.exports.fetch === 'function', 'el Worker tiene scheduled (Cron) y fetch (GET /estado)');
  ok(!/[0-9a-f]{64}/.test(fuenteW) && /env\.ROBOT_TOKEN/.test(fuenteW) && /env\.VIGIA_LLAVE/.test(fuenteW) && /env\.VIGIA_CORREO_URL/.test(fuenteW) && !/@[a-z0-9-]+\./i.test(fuenteW.replace(/\/\*[\s\S]*?\*\//g, '')),
    'el Worker no trae llaves, huellas ni correos: todo de sus secretos');
  ok(/'vigia:estado'/.test(fuenteW) && !/'h1:/.test(fuenteW), 'el estado va en el KV con su prefijo «vigia:» (no choca con «h1:» del Kindle)');

  /* Sano, sin nada que avisar; el KV se escribe la primera vez y luego cada 30 min. */
  { const k = kv(), w = mundo(), E = env(k);
    await W.vigiar(E, w.d); await (w.t += 10 * 60000, W.vigiar(E, w.d)); await (w.t += 10 * 60000, W.vigiar(E, w.d));
    ok(correos(w).length === 0 && robots(w).length === 0 && saludes(w).length === 3 && w.dormidas === 0, 'sano: una pregunta por vuelta y ningún aviso');
    ok(k.escrituras === 1, 'sano: el KV se escribe solo la primera vez dentro de los 30 min (' + k.escrituras + ')');
    w.t += 11 * 60000; await W.vigiar(E, w.d);
    ok(k.escrituras === 2, 'sano: a los 30 min, el latido en el KV');
    const r = await W.module.exports.fetch({ method: 'GET', url: 'https://vigia-alma.x.workers.dev/estado' }, E);
    const j = JSON.parse(r.cuerpo);
    ok(j.ok && j.estado === 'sano' && typeof j.revisado_min === 'number' && !/@|llave|token|502\d{8}/.test(r.cuerpo) && r.cuerpo.indexOf(ROBOT) < 0 && r.cuerpo.indexOf(LLAVE) < 0,
      'GET /estado: el estado y hace cuánto revisó, sin llaves, correos ni teléfonos');
    const r404 = await W.module.exports.fetch({ method: 'GET', url: 'https://vigia-alma.x.workers.dev/otra' }, E);
    ok(r404.status === 404, 'cualquier otra ruta: 404'); }

  /* Caída: 3 intentos con espera, un correo; sigue caída, nada; vuelve: correo «volvió» y el Hub lo anota sin WhatsApp. */
  { const k = kv(), w = mundo(), E = env(k);
    await W.vigiar(E, w.d);
    w.hub = 'caida'; w.t += 10 * 60000; const t0 = w.t; await W.vigiar(E, w.d);
    ok(saludes(w).length === 4 && w.dormidas === 2, 'caída: 3 intentos con 2 esperas de 20 s antes de decir que está caída');
    ok(correos(w).length === 1 && correos(w)[0].b.tipo === 'caida' && correos(w)[0].b.motivo === 'no_contesta' && correos(w)[0].b.llave === LLAVE && correos(w)[0].b.desde === t0,
      'caída: un correo «no responde» con la llave del Vigía y desde cuándo');
    ok(!('correo' in correos(w)[0].b) && !('para' in correos(w)[0].b), 'el Worker no manda destinatario: lo sabe solo el Vigía · correo');
    for (let i = 0; i < 4; i++) { w.t += 10 * 60000; await W.vigiar(E, w.d); }
    ok(correos(w).length === 1, 'sigue caída 40 min: ningún correo más (nunca cada 10 min)');
    w.hub = 'sano'; w.t += 10 * 60000; await W.vigiar(E, w.d);
    const c = correos(w), v = c[c.length - 1], hv = robots(w).pop();
    ok(c.length === 2 && v.b.tipo === 'volvio' && v.b.duracion_min === 50 && v.b.desde === t0, 'vuelve: un correo «volvió» con cuánto duró (50 min)');
    ok(hv && hv.b.action === 'vigia_avisar' && hv.b.tipo === 'volvio' && hv.b.whatsapp === false && hv.b.token === ROBOT && hv.b.peor === 'caida', 'vuelve: el Hub anota la caída, sin WhatsApp (avisó el correo)');
    w.t += 10 * 60000; await W.vigiar(E, w.d);
    ok(correos(w).length === 2 && robots(w).length === 1, 'ya sana: nada más');
    ok(W.logs.every(l => l.indexOf(ROBOT) < 0 && l.indexOf(LLAVE) < 0), 'el registro del Worker nunca lleva la llave del robot ni la del Vigía'); }

  /* Error del Hub (HTML con el error): caída con motivo «error» y el nombre del error de una lista. */
  { const k = kv(), w = mundo(), E = env(k);
    w.hub = 'error'; await W.vigiar(E, w.d);
    const c = correos(w)[0];
    ok(c && c.b.tipo === 'caida' && c.b.motivo === 'error' && c.b.detalle === 'TypeError', 'Hub roto: correo con motivo «error» y el nombre del error'); }

  /* Reloj detenido: WhatsApp por el Hub una vez; vuelve: WhatsApp «volví», sin correo. */
  { const k = kv(), w = mundo(), E = env(k);
    await W.vigiar(E, w.d);
    w.hub = 'reloj'; w.pulso = 14; w.t += 10 * 60000; await W.vigiar(E, w.d);
    const a = robots(w)[0];
    ok(a && a.b.tipo === 'reloj' && a.b.whatsapp === true && a.b.min === 14 && correos(w).length === 0 && w.dormidas === 0, 'reloj detenido: ALMA avisa por WhatsApp (robot vigia_avisar), sin correo ni reintentos');
    w.pulso = 24; w.t += 10 * 60000; await W.vigiar(E, w.d); w.pulso = 34; w.t += 10 * 60000; await W.vigiar(E, w.d);
    ok(robots(w).length === 1, 'sigue el reloj detenido: ningún WhatsApp más');
    w.hub = 'sano'; w.t += 10 * 60000; await W.vigiar(E, w.d);
    const v = robots(w).pop();
    ok(v.b.tipo === 'volvio' && v.b.whatsapp === true && v.b.duracion_min === 30 && correos(w).length === 0, 'vuelve: WhatsApp «volví» con 30 min, sin correo'); }

  /* Pulso de 7 min (una vuelta larga de procesarCola): no es reloj detenido. Sin pulso nunca: sí. */
  { const k = kv(), w = mundo(), E = env(k);
    w.hub = 'reloj'; w.pulso = 7; await W.vigiar(E, w.d);
    ok(robots(w).length === 0, 'pulso de 7 min: todavía corre, nada que avisar');
    w.pulso = -1; w.t += 10 * 60000; await W.vigiar(E, w.d);
    ok(robots(w).length === 1 && robots(w)[0].b.min === -1, 'sin pulso nunca (-1): reloj detenido'); }

  /* El WhatsApp no sale: va el correo «reloj»; al volver, el correo «volvió». */
  { const k = kv(), w = mundo(), E = env(k);
    await W.vigiar(E, w.d);
    w.hub = 'reloj'; w.pulso = 20; w.robotOk = false; w.t += 10 * 60000; await W.vigiar(E, w.d);
    ok(correos(w).length === 1 && correos(w)[0].b.tipo === 'reloj', 'el WhatsApp no salió: el correo «el reloj de ALMA está detenido»');
    w.t += 10 * 60000; await W.vigiar(E, w.d);
    ok(correos(w).length === 1 && robots(w).length === 1, 'y no se repite');
    w.hub = 'sano'; w.robotOk = true; w.t += 10 * 60000; await W.vigiar(E, w.d);
    ok(correos(w).length === 2 && correos(w)[1].b.tipo === 'volvio', 'vuelve: correo «volvió» (por donde se avisó)'); }

  /* El Hub ve que su reloj ya corre (vigente: false): ni WhatsApp ni correo de respaldo. */
  { const k = kv(), w = mundo(), E = env(k);
    w.hub = 'reloj'; w.pulso = 15; w.robotVigente = false; await W.vigiar(E, w.d);
    ok(robots(w).length === 1 && correos(w).length === 0, 'el Hub dice que ya corre: nada de respaldo por correo'); }

  /* De reloj a caída: el correo (es peor). De caída a reloj: nada. */
  { const k = kv(), w = mundo(), E = env(k);
    w.hub = 'reloj'; w.pulso = 15; await W.vigiar(E, w.d);
    w.hub = 'caida'; w.t += 10 * 60000; await W.vigiar(E, w.d);
    ok(robots(w).length === 1 && correos(w).length === 1 && correos(w)[0].b.tipo === 'caida', 'de reloj detenido a caída: sale el correo');
    w.hub = 'reloj'; w.t += 10 * 60000; await W.vigiar(E, w.d);
    ok(robots(w).length === 1 && correos(w).length === 1, 'de caída a reloj detenido: nada (es la misma caída)');
    w.hub = 'sano'; w.t += 10 * 60000; await W.vigiar(E, w.d);
    const hv = robots(w).pop();
    ok(correos(w).length === 2 && hv.b.tipo === 'volvio' && hv.b.whatsapp === true && hv.b.duracion_min === 30, 'vuelve: correo y WhatsApp, cada uno por donde avisó, 30 min'); }

  /* El correo no sale: se reintenta en la siguiente vuelta, con tope de 12. */
  { const k = kv(), w = mundo(), E = env(k);
    w.hub = 'caida'; w.correoOk = false;
    for (let i = 0; i < 20; i++) { await W.vigiar(E, w.d); w.t += 10 * 60000; }
    ok(correos(w).length === 12, 'el correo que no sale se reintenta cada vuelta y para a las 12 (' + correos(w).length + ')'); }

  /* Sin KV no avisa nada (no sabría si ya avisó). */
  { const w = mundo(); w.hub = 'caida';
    const r = await W.vigiar({ KV: { get: async () => { throw new Error('kv'); }, put: async () => {} }, ROBOT_TOKEN: ROBOT, VIGIA_LLAVE: LLAVE, VIGIA_CORREO_URL: URL_CORREO }, w.d);
    ok(!r.ok && correos(w).length === 0, 'sin KV: no avisa (no sabe si ya avisó)'); }

  /* ══ 3 · El Vigía · correo ══ */
  const man = JSON.parse(leer('vigia-correo/appsscript.json'));
  ok(JSON.stringify(man.oauthScopes) === JSON.stringify(['https://www.googleapis.com/auth/script.send_mail']) && man.webapp.executeAs === 'USER_DEPLOYING' && man.webapp.access === 'ANYONE_ANONYMOUS',
    'Vigía · correo: un solo permiso (mandar correo) y app web de alma@ para cualquiera (la llave decide)');
  const fuenteC = leer('vigia-correo/vigia.js');
  ok(!/UrlFetchApp|GmailApp|SpreadsheetApp|DriveApp|ScriptApp|Session\./.test(fuenteC.replace(/\/\*[\s\S]*?\*\//g, '')), 'Vigía · correo: no llama a internet ni abre hojas, correos o archivos');
  ok(JSON.stringify(fs.readdirSync(path.join(RAIZ, 'vigia-correo')).sort()) === JSON.stringify(['appsscript.json', 'vigia.js']), 'Vigía · correo: solo appsscript.json y vigia.js');
  const huellaDe = t => (t.match(/var VIGIA_HUELLA_ = '([0-9a-f]{64})'/) || [])[1];
  const fuenteH = leer('apps-script/vigia.js');
  ok(huellaDe(fuenteC) && huellaDe(fuenteC) === huellaDe(fuenteH), 'la huella de la llave es la misma en el Vigía · correo y en el Hub');

  const firmados = b => Array.from(b).map(x => (x > 127 ? x - 256 : x));
  const Utilities = { DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, sleep() {},
    computeDigest: (a, v) => firmados(crypto.createHash(a).update(String(v), 'utf8').digest()),
    formatDate: (d, tz, f) => (f === 'yyyy-MM-dd' ? d.toISOString().slice(0, 10) : d.toISOString().slice(11, 16)) };
  const props = (d = {}) => ({ d, sp: { getProperty: k => (k in d ? d[k] : null), setProperty: (k, v) => { d[k] = String(v); }, deleteProperty: k => { delete d[k]; } } });
  const ContentService = { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) };
  function correoCaja(inicial) {
    const P = props(Object.assign({ VIGIA_HUELLA: HUELLA_PRUEBA }, inicial)), mails = [];
    const ctx = { console: { log() {}, error() {} }, JSON, Math, Date, Number, String, Object, Array, RegExp, Utilities, ContentService,
      PropertiesService: { getScriptProperties: () => P.sp }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
      MailApp: { sendEmail: o => mails.push(o), getRemainingDailyQuota: () => 1500 } };
    vm.createContext(ctx); vm.runInContext(fuenteC, ctx, { filename: 'vigia.js' });
    ctx.P = P; ctx.mails = mails;
    ctx.post = b => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(b) } }).t);
    return ctx;
  }
  { const C = correoCaja();
    ok(C.post({ vigia: 'aviso', llave: 'otra-llave-de-prueba-0123456789abcdef', tipo: 'caida', desde: Date.now() }).error === 'llave' && C.mails.length === 0, 'Vigía · correo: con otra llave, nada');
    ok(C.post({ vigia: 'aviso', tipo: 'caida' }).error === 'llave', 'Vigía · correo: sin llave, nada');
    const rs = C.post({ vigia: 'aviso', llave: LLAVE, tipo: 'caida', desde: Date.now() });
    ok(rs.error === 'sin_destinatario' && C.mails.length === 0, 'sin destinatario todavía: no manda y lo dice');
    ok(C.post({ vigia: 'destinatario', llave: LLAVE, correo: 'no es correo' }).error === 'correo', 'destinatario raro: no se guarda');
    ok(C.post({ vigia: 'destinatario', llave: LLAVE, correo: 'Juan@Prueba.test' }).ok && C.P.d.VIGIA_DESTINATARIO === 'juan@prueba.test', 'el Hub manda el destinatario y queda en las Propiedades');
    const g = JSON.parse(C.doGet().t);
    ok(g.ok && g.destinatario === true && JSON.stringify(g).indexOf('@') < 0, 'doGet dice si hay destinatario, nunca cuál');
    const desde = Date.UTC(2026, 10, 30, 14, 0);
    const r1 = C.post({ vigia: 'aviso', llave: LLAVE, tipo: 'caida', desde, motivo: 'error', detalle: 'TypeError' });
    const m = C.mails[0];
    ok(r1.ok && C.mails.length === 1 && m.to === 'juan@prueba.test' && m.subject === 'ALMA no responde' && /no responde desde/.test(m.body) && /TypeError/.test(m.body) && /Claude/.test(m.body),
      'caída: un correo «ALMA no responde» al principal, con el motivo y qué hacer');
    ok(C.post({ vigia: 'aviso', llave: LLAVE, tipo: 'caida', desde }).ya && C.mails.length === 1, 'el mismo aviso otra vez (reintento del Worker): no sale dos veces');
    C.post({ vigia: 'aviso', llave: LLAVE, tipo: 'caida', desde, detalle: '<script>' });
    const inyecta = C.post({ vigia: 'aviso', llave: LLAVE, tipo: 'volvio', desde, duracion_min: 85, motivo: 'texto libre <b>hola</b>' });
    ok(inyecta.ok && C.mails[1].subject === 'ALMA volvió' && /1 h 25 min/.test(C.mails[1].body) && C.mails.every(x => !/<script>|<b>hola/.test(x.body)), 'volvió: con cuánto duró (1 h 25 min); nada del pedido sale como texto libre');
    ok(C.post({ vigia: 'aviso', llave: LLAVE, tipo: 'otra_cosa', desde }).error === 'tipo', 'un tipo que no es de la lista: nada');
    for (let i = 1; i <= 4; i++) C.post({ vigia: 'aviso', llave: LLAVE, tipo: 'reloj', desde: desde + i, min: 20 });
    ok(C.mails.length === 4 && C.post({ vigia: 'aviso', llave: LLAVE, tipo: 'reloj', desde: desde + 9 }).error === 'tope', 'tope: 4 correos por hora');
    ok(/El reloj de ALMA está detenido/.test(C.mails[2].subject) && /WhatsApp no salió/.test(C.mails[2].body), 'reloj por correo: dice por qué llega por aquí');
    ok(C.post({ vigia: 'estado', llave: LLAVE }).enviados_hora === 4, 'estado: cuántos salieron, sin el destinatario'); }
  { const C = correoCaja({ VIGIA_HUELLA: '' });
    ok(C.post({ vigia: 'estado', llave: LLAVE }).error === 'llave', 'sin la Propiedad VIGIA_HUELLA vale la huella del código (otra llave no entra)'); }

  /* ══ 4 · La parte del Hub ══ */
  function hubCaja(o) {
    o = o || {};
    const P = props(o.props || {}), was = [], ufs = [];
    const ctx = { console: { log() {}, error() {} }, JSON, Math, Date, Number, String, Object, Array, RegExp, Utilities, CFG: { TZ: 'America/Guatemala' },
      PropertiesService: { getScriptProperties: () => P.sp },
      saludAlma_: () => ({ ok: true, pulso_min: o.pulso == null ? 30 : o.pulso, sano: (o.pulso == null ? 30 : o.pulso) <= 5 }),
      chatPrincipal_: () => (o.sinJefe ? null : { email: 'juan@prueba.test', nombre: 'Juan', wa: '50255550101', tels: [] }),
      waEnviar_: (n, t) => { was.push({ n, t }); return o.waFalla ? { ok: false, error: 'meta' } : { ok: true, modo: 'texto' }; },
      uf_: (url, op, canal) => { ufs.push({ url, b: JSON.parse(op.payload), canal }); return { getResponseCode: () => 200, getContentText: () => JSON.stringify(o.correoResp || { ok: true }) }; } };
    vm.createContext(ctx); vm.runInContext(fuenteH.replace(/'a52f[0-9a-f]{60}'/, "'" + HUELLA_PRUEBA + "'"), ctx, { filename: 'vigia.js' });
    ctx.P = P; ctx.was = was; ctx.ufs = ufs;
    return ctx;
  }
  { const H = hubCaja({ pulso: 25 });
    const r = H.vigiaRobot_({ action: 'vigia_avisar', tipo: 'reloj', min: 25, desde: Date.now() });
    ok(r.ok && r.whatsapp && H.was.length === 1 && H.was[0].n === '50255550101' && /reloj de cada minuto se detuvo hace 25 min/.test(H.was[0].t) && /^Alma · /.test(H.was[0].t),
      'reloj detenido: ALMA le escribe al principal por WhatsApp, corto y simple');
    ok(H.vigiaRobot_({ action: 'vigia_avisar', tipo: 'reloj', min: 35 }).ya && H.was.length === 1, 'el mismo aviso en 20 min: una sola vez');
    const reg = JSON.parse(H.P.d.VIGIA_REGISTRO);
    ok(reg.length === 1 && reg[0].tipo === 'reloj' && reg[0].canal === 'whatsapp' && reg[0].ok && JSON.stringify(reg).indexOf('5555') < 0, 'queda en el registro, sin el número');
    ok(H.vigiaRobot_({ action: 'vigia_avisar', tipo: 'otro' }).error === 'tipo', 'solo los tipos de la lista'); }
  { const H = hubCaja({ pulso: 2 });
    const r = H.vigiaRobot_({ action: 'vigia_avisar', tipo: 'reloj', min: 25 });
    ok(r.ok && r.vigente === false && H.was.length === 0, 'el reloj ya corre otra vez: no dice nada (lo comprueba antes)');
    const v = H.vigiaRobot_({ action: 'vigia_avisar', tipo: 'volvio', whatsapp: true, duracion_min: 30, desde: Date.UTC(2026, 10, 30, 15, 0) });
    ok(v.ok && v.whatsapp && /Ya volví a la normalidad\. Estuve con problemas 30 min \(desde las 15:00\)/.test(H.was[0].t), 'volvió: WhatsApp con cuánto duró');
    const sinWa = H.vigiaRobot_({ action: 'vigia_avisar', tipo: 'volvio', whatsapp: false, duracion_min: 70, peor: 'caida' });
    ok(sinWa.ok && sinWa.whatsapp === false && H.was.length === 1 && JSON.parse(H.P.d.VIGIA_REGISTRO).pop().nota === 'avisó el correo', 'caída que avisó el correo: solo al registro, sin WhatsApp'); }
  { const H = hubCaja({ pulso: 40 });
    ok(H.vigiaRobot_({ action: 'vigia_avisar', tipo: 'volvio', whatsapp: true, duracion_min: 30 }).vigente === false && H.was.length === 0, '«volví» solo si de verdad volvió'); }
  { const H = hubCaja({ pulso: 40, waFalla: true });
    const r = H.vigiaRobot_({ action: 'vigia_avisar', tipo: 'reloj', min: 40 });
    ok(!r.ok && r.whatsapp === false && !H.P.d.VIGIA_WA_ULTIMO, 'WhatsApp que no sale: lo dice (el Worker manda el correo) y no cuenta como enviado'); }
  { const H = hubCaja({ pulso: 40, sinJefe: true });
    ok(H.vigiaRobot_({ action: 'vigia_avisar', tipo: 'reloj', min: 40 }).error === 'sin_numero', 'sin principal con número: lo dice'); }
  { const H = hubCaja();
    ok(H.vigiaRobot_({ action: 'vigia_config', url: 'https://otro.sitio/exec' }).error === 'url', 'vigia_config: solo un /exec de Apps Script');
    ok(H.vigiaRobot_({ action: 'vigia_config', llave: 'otra-llave-de-prueba-0123456789abcdef' }).error && !H.P.d.VIGIA_LLAVE, 'vigia_config: una llave que no calza con la huella no se guarda');
    const r = H.vigiaRobot_({ action: 'vigia_config', url: URL_CORREO, llave: LLAVE });
    ok(r.ok && r.url && r.llave && JSON.stringify(r).indexOf(LLAVE) < 0 && H.P.d.VIGIA_LLAVE === LLAVE, 'vigia_config: guarda la URL y la llave y nunca las devuelve');
    const e = H.vigiaRobot_({ action: 'vigia_estado' });
    ok(e.ok && e.url === true && e.llave === true && JSON.stringify(e).indexOf(LLAVE) < 0 && JSON.stringify(e).indexOf('AKfyc') < 0, 'vigia_estado: sí/no, sin valores');
    H.vigiaDestinatarioSiToca_(); H.vigiaDestinatarioSiToca_();
    ok(H.ufs.length === 1 && H.ufs[0].url === URL_CORREO && H.ufs[0].b.vigia === 'destinatario' && H.ufs[0].b.correo === 'juan@prueba.test' && H.ufs[0].b.llave === LLAVE,
      'el destinatario: el correo del principal al Vigía · correo, una vez al día (por uf_)');
    const f = H.vigiaRobot_({ action: 'vigia_destinatario' });
    ok(f.ok && H.ufs.length === 2 && JSON.stringify(f).indexOf('@') < 0, 'vigia_destinatario lo manda ya y no devuelve el correo'); }
  { const H = hubCaja({ correoResp: { ok: false, error: 'llave' } });
    H.vigiaRobot_({ action: 'vigia_config', url: URL_CORREO, llave: LLAVE });
    H.vigiaDestinatarioSiToca_(); H.vigiaDestinatarioSiToca_();
    ok(H.ufs.length === 2 && !H.P.d.VIGIA_DEST_DIA, 'si el Vigía · correo no lo aceptó, lo vuelve a intentar (no marca el día)'); }
  { const H = hubCaja();
    H.vigiaDestinatarioSiToca_();
    ok(H.ufs.length === 0, 'sin configurar: no llama a nadie'); }

  /* ══ 5 · Todo conectado ══ */
  const codigo = leer('apps-script/Código.js');
  ok(/case 'vigia_avisar': case 'vigia_config': case 'vigia_destinatario': case 'vigia_estado': return json_\(vigiaRobot_\(body\)\)/.test(codigo), 'el robot del Hub enruta las acciones del Vigía');
  const apr = codigo.slice(codigo.indexOf('function aprender()'), codigo.indexOf('function aprenderSenales()'));
  ok(apr.indexOf('vigiaDestinatarioSiToca_()') > 0 && apr.indexOf('vigiaDestinatarioSiToca_()') < apr.indexOf("cupoPermite_('fondo')"), 'aprender manda el destinatario (antes de la pausa de lo de fondo)');
  const proy = JSON.parse(leer('traslado/proyectos.json'))['vigia-correo'];
  ok(proy && proy.repo === 'Hub-Spacioam' && proy.carpeta === 'vigia-correo' && proy.crear === true && proy.sincronizar === true && !proy.viejo, 'el Mudador crea el Vigía · correo (crear, sin proyecto viejo)');
  ok(/"vigia-correo\/\*\*"/.test(leer('.github/workflows/traslado.yml')), 'el Traslado corre al cambiar vigia-correo/');
  const gh = leer('.github/workflows/vigia-alma.yml');
  ok(/vigia-alma\.jforce15\.workers\.dev\/estado/.test(gh) && /revisado_min/.test(gh) && /if: steps\.cf\.outputs\.vigilar == 'si'/.test(gh) && /VIGIA_GITHUB/.test(gh),
    'el Vigía de GitHub queda de respaldo: si el de Cloudflare revisó en la última hora, no avisa doble');
  ok(/vigia-alma/.test(leer('infra/cloudflare/README.md')), 'infra/cloudflare/README.md nombra el Worker vigia-alma');
  ok(/Vigía de ALMA/.test(leer('docs/GLOSARIO.md')), 'el glosario tiene «Vigía de ALMA»');

  if (fallo) process.exit(1);
  console.log('Vigía de ALMA: todo bien.');
})().catch(e => { console.log('::error::' + (e.stack || e)); process.exit(1); });
