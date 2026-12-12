/* Prueba del Hub chico de la voz (voz-chico/ y apps-script/vozchico.js; Juan eligió «Hub voz A», 24-nov-2026) con dobles:
   sin Google, sin Anthropic. El chico y el Hub corren cada uno en su caja y se hablan por sus doPost de mentira.
   1. El chico no carga nada de más del Hub: solo appsscript.json, chico.js y hub_copia.js, y hub_copia.js es la copia
      EXACTA de las reglas puras del Hub (tools/voz-chico-copiar.js); chico.js no declara nombres del Hub.
   2. Ninguna llave en el repo (ni en el chico ni en el Hub): la de la IA y la de las sesiones llegan del Hub por el
      paquete, con el secreto compartido, y quedan solo en las Propiedades.
   3. El enlace: solo con un token de identidad de la cuenta del Hub (revisado por Google), una sola app (aud) y con tope
      al día; el chico guarda el secreto y el primer paquete; sin secreto o con otro, el chico no acepta nada del Hub.
   4. La respuesta rápida en el chico decide como la del Hub: charla de prueba sin IA (y por_guardar), el puente para
      hacer o para lo completo, las instantáneas y la voz híbrida al Hub, el modelo rápido con A la mano, la conversación
      y solo pasar_al_completo (sin temperatura, esfuerzo bajo); si el modelo pasa, falla o no sabe: el puente y
      ya_rapida. Sesión mala, vencida o de alguien que no es administrador, sin paquete, paquete viejo o apagado: al Hub.
   5. La cola (tiempos y uso de la IA, sin textos) vuelve al Hub con el empuje: IA_USO con su hora y voz_traza; el empuje
      solo sale si cambió la huella (o cada 10 min); quien faltaba entra en el siguiente paquete.
   6. VOZ_CHICO_ON = 0: la app recibe chico '' y el chico contesta al Hub al instante. Las respuestas de calleRapida y del
      turno de vozLocal llevan la URL; la secretaria respeta ya_rapida.
   node .github/voz-chico.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

/* ── 1 y 2: lo que hay en el repo ── */
const copiar = require(path.join(RAIZ, 'tools', 'voz-chico-copiar.js'));
ok(copiar.armar(RAIZ) === leer('voz-chico/hub_copia.js'), 'voz-chico/hub_copia.js es la copia exacta del Hub (si no: node tools/voz-chico-copiar.js)');
const archivos = fs.readdirSync(path.join(RAIZ, 'voz-chico')).sort();
ok(JSON.stringify(archivos) === JSON.stringify(['appsscript.json', 'chico.js', 'hub_copia.js']), 'el chico solo tiene appsscript.json, chico.js y hub_copia.js (nada más del Hub): ' + archivos.join(', '));
const nombresDe = t => (t.match(/^(?:function\s+([\w$]+)|var\s+([\w$]+))/gm) || []).map(l => l.replace(/^(?:function|var)\s+/, ''));
const delHub = new Set(copiar.LISTA.flatMap(([, n]) => n)), propios = nombresDe(leer('voz-chico/chico.js'));
ok(propios.every(n => /^(chico|CHICO_|doGet$|doPost$|vozChicoPermitir$)/.test(n) && !delHub.has(n)), 'chico.js solo declara lo suyo (chico…, CHICO_…, doGet, doPost, vozChicoPermitir)');
ok(nombresDe(leer('voz-chico/hub_copia.js')).every(n => delHub.has(n)), 'hub_copia.js solo trae los nombres de la lista');
const LLAVE_RE = /sk-ant-[\w-]{8,}|dsbot-[\w-]{8,}|AIza[\w-]{20,}|xi-api-key\s*[:=]\s*['"][\w-]{8,}/;
for (const f of ['voz-chico/chico.js', 'voz-chico/hub_copia.js', 'voz-chico/appsscript.json', 'apps-script/vozchico.js', 'tools/voz-chico-copiar.js'])
  ok(!LLAVE_RE.test(leer(f)), 'sin llaves en ' + f);
const man = JSON.parse(leer('voz-chico/appsscript.json'));
ok(man.webapp && man.webapp.executeAs === 'USER_DEPLOYING' && man.webapp.access === 'ANYONE_ANONYMOUS' && man.oauthScopes.length === 3 &&
   man.oauthScopes.includes('openid') && man.oauthScopes.some(s => /external_request/.test(s)), 'el manifiesto: app web de alma@ para cualquiera, solo internet e identidad');
const proy = JSON.parse(leer('traslado/proyectos.json'))['voz-chico'];
ok(proy && proy.repo === 'Hub-Spacioam' && proy.carpeta === 'voz-chico' && proy.sincronizar && proy.crear && !proy.viejo, 'el Mudador lo crea y lo publica al unir (sin proyecto viejo)');
ok(/"voz-chico\/\*\*"/.test(leer('.github/workflows/traslado.yml')) && /\.crear === true/.test(leer('.github/workflows/traslado.yml')), 'el Traslado corre al cambiar voz-chico/ y crea el que tiene crear: true');

/* ── Dobles de Google ── */
const firmados = b => Array.from(b).map(x => (x > 127 ? x - 256 : x));
const buf = x => (Array.isArray(x) ? Buffer.from(x.map(b => b & 255)) : Buffer.from(String(x), 'utf8'));
const Utilities = {
  DigestAlgorithm: { SHA_256: 'sha256', MD5: 'md5' }, Charset: { UTF_8: 'utf8' },
  computeDigest: (a, v) => firmados(crypto.createHash(a).update(buf(v)).digest()),
  computeHmacSha256Signature: (v, k) => firmados(crypto.createHmac('sha256', buf(k)).update(buf(v)).digest()),
  base64EncodeWebSafe: x => buf(x).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
  base64DecodeWebSafe: s => firmados(Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, ''), 'base64')),
  newBlob: b => ({ getDataAsString: () => buf(b).toString('utf8') }),
  formatDate: (d, tz, f) => (/yyyy-MM-dd$/.test(f) ? d.toISOString().slice(0, 10) : 'martes 24 nov 2026, 10:00'),
  getUuid: () => crypto.randomUUID(), sleep: () => {}
};
const propiedades = (d = {}) => ({ d, sp: { getProperty: k => (k in d ? d[k] : null), setProperty: (k, v) => { d[k] = String(v); }, getProperties: () => Object.assign({}, d),
  setProperties: (o) => { for (const k in o) d[k] = String(o[k]); }, deleteProperty: k => { delete d[k]; } } });
const cache = () => { const m = {}; return { m, c: { get: k => (k in m ? m[k] : null), put: (k, v) => { m[k] = String(v); }, remove: k => { delete m[k]; },
  getAll: ks => { const o = {}; ks.forEach(k => { if (k in m) o[k] = m[k]; }); return o; }, removeAll: ks => ks.forEach(k => delete m[k]) } }; };
const ContentService = { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) };
const resp = (code, cuerpo) => ({ getResponseCode: () => code, getContentText: () => (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)) });

const URL_CHICO = 'https://script.google.com/macros/s/AKfycbChicoDePruebaChicoDePrueba000/exec';
const LOGIN = 'secreto-del-login-de-prueba', IA = 'llave-de-la-ia-de-prueba';
/* Una sesión como la firma el login (login/apps-script/03-auth-endpoint.js): cuerpo base64url . HMAC base64url. */
const sesion = (email, venceEn = 3600000, sec = LOGIN, extra = {}) => {
  const cuerpo = Buffer.from(JSON.stringify(Object.assign({ e: email, n: 'X', exp: Date.now() + venceEn }, extra))).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return cuerpo + '.' + crypto.createHmac('sha256', sec).update(cuerpo).digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/* ── El chico ── */
const ch = { props: propiedades(), cache: cache(), ia: [], guion: [], hub: null };
const cajaChico = vm.createContext({ console: { log: () => {}, error: () => {}, warn: () => {} }, Utilities, ContentService, JSON, Date, Math,
  PropertiesService: { getScriptProperties: () => ch.props.sp }, CacheService: { getScriptCache: () => ch.cache.c },
  ScriptApp: { getService: () => ({ getUrl: () => URL_CHICO }), getIdentityToken: () => ch.token },
  UrlFetchApp: { fetch: (url, o) => {
    if (/api\.anthropic\.com/.test(url)) {
      const cuerpo = JSON.parse(o.payload); ch.ia.push({ cuerpo, llave: o.headers['x-api-key'] });
      const x = ch.guion.shift() || { text: 'Todo bien por aquí.' };
      if (x.http) return resp(x.http, { type: 'error' });
      return resp(200, { content: x.tools ? x.tools.map((n, i) => ({ type: 'tool_use', id: 't' + i, name: n, input: {} })) : [{ type: 'text', text: x.text }],
        stop_reason: x.stop || (x.tools ? 'tool_use' : 'end_turn'), usage: { input_tokens: 900, output_tokens: 30 } });
    }
    if (url === cajaChico.CHICO_HUB_URL_) return resp(200, hub.ctx.vozChicoApi_(JSON.parse(o.payload)));
    throw new Error('red no esperada: ' + url);
  } } });
vm.runInContext(leer('voz-chico/hub_copia.js') + '\n' + leer('voz-chico/chico.js'), cajaChico, { filename: 'chico' });
const alChico = (cuerpo) => { cajaChico.CHICO_PROPS_ = null; return JSON.parse(cajaChico.doPost({ postData: { contents: JSON.stringify(cuerpo) } }).t); };

/* ── El Hub (solo vozchico.js, con lo demás de mentira) ── */
const ADMS = [{ email: 'juan@x.com', alternos: ['juan@otro.com'], nombre: 'Juan', principal: true, tels: ['502'] }, { email: 'ana@x.com', alternos: [], nombre: 'Ana', principal: false, tels: [] }];
const hub = { props: propiedades({ ANTHROPIC_KEY: IA, LOGIN_SECRETO: LOGIN }), cache: cache(), usos: [], trazas: [], tokeninfo: null, historia: { 'juan@x.com': [] }, posts: 0, gets: 0 };
hub.ctx = vm.createContext({ console: { log: () => {}, error: () => {}, warn: () => {} }, Utilities, JSON, Date, Math, Object,
  PropertiesService: { getScriptProperties: () => hub.props.sp }, CacheService: { getScriptCache: () => hub.cache.c },
  Session: { getEffectiveUser: () => ({ getEmail: () => 'alma@spacioam.com' }) },
  CFG: { TZ: 'America/Guatemala' }, FLUIDA_HISTORIA_: 8, AMANO_PRUEBA_: false, USO_LUEGO_: false,
  adminsOp_: () => ADMS, fluidaHistoria_: a => hub.historia[a.email] || [], almaIdentidad_: () => 'Soy Alma, de Spacio AM.', rapidoModelo_: () => 'claude-haiku-5-5',
  amanoOn_: () => true, amanoCerca_: () => [{ clave: 'limpieza' }], amanoUsable_: p => !!p, amanoHoraTxt_: () => '9:55', amanoCorta_: (t, n) => String(t).slice(0, n),
  amanoLeer_: () => ({ clave: 'limpieza', titulo: 'Limpieza de hoy', fuente: 'copia de Epi', corto: 'Hoy hay 4 limpiezas, Sucely hace 2.', detalle: ['1104 a las 11'], de: new Date().toISOString() }),
  amlsBloque_: () => 'Llegadas y salidas (dato de las 9:58, hace 2 min; hoja de reservas): Hoy llegan 2: Marta (1102).',
  registrarUso_: o => hub.usos.push(Object.assign({ luego: hub.ctx.USO_LUEGO_ }, o)), calleTraza_: (h, o, okk) => hub.trazas.push({ h, o, ok: okk }),
  uf_: (url, o) => {
    if (/oauth2\.googleapis\.com\/tokeninfo/.test(url)) return hub.tokeninfo ? resp(200, hub.tokeninfo) : resp(400, { error: 'invalid_token' });
    if (url === URL_CHICO) { if (!o.method || o.method === 'get') { hub.gets++; return resp(200, JSON.parse(cajaChico.doGet().t)); } hub.posts++; cajaChico.CHICO_PROPS_ = null; return resp(200, cajaChico.doPost({ postData: { contents: o.payload } }).t); }
    throw new Error('red no esperada: ' + url);
  } });
vm.runInContext(leer('apps-script/vozchico.js'), hub.ctx, { filename: 'vozchico' });
const H = hub.ctx;

/* ── 3. El enlace ── */
const tokenDe = (email, aud = 'app-del-chico', extra = {}) => Object.assign({ email, email_verified: 'true', iss: 'https://accounts.google.com', aud, exp: String(Math.floor(Date.now() / 1000) + 600) }, extra);
ok(H.vozChicoUrlApp_() === '' && !H.vozChicoListo_(), 'sin enlace la app usa el Hub grande (chico vacío)');
ok(alChico({ action: 'calleRapida', session: sesion('juan@x.com'), texto: 'probando' }).hub === true, 'el chico sin paquete manda todo al Hub');
ok(alChico({ chico: 'paquete', secreto: 'x', paquete: { admins: [] } }).error === 'sin_enlace', 'sin enlace el chico no acepta paquetes de nadie');
hub.tokeninfo = tokenDe('otro@gmail.com'); ch.token = 'a.b.c';
let r = H.vozChicoApi_({ vozChico: 'enlazar', id_token: 'a.b.c', url: URL_CHICO });
ok(!r.ok && /identidad/.test(r.error) && !hub.props.d.VOZ_CHICO_SECRETO, 'otra cuenta no se enlaza');
hub.tokeninfo = tokenDe('alma@spacioam.com', 'app-del-chico', { exp: String(Math.floor(Date.now() / 1000) - 5) });
ok(!H.vozChicoApi_({ vozChico: 'enlazar', id_token: 'a.b.c', url: URL_CHICO }).ok, 'un token vencido no se enlaza');
hub.tokeninfo = null;
ok(!H.vozChicoApi_({ vozChico: 'enlazar', id_token: 'a.b.c', url: URL_CHICO }).ok, 'un token que Google no acepta no se enlaza');
ok(!H.vozChicoApi_({ vozChico: 'enlazar', id_token: 'no es token', url: URL_CHICO }).ok, 'algo que no es un token no se enlaza');
ok(!H.vozChicoApi_({ vozChico: 'enlazar', id_token: 'a.b.c', url: 'https://malo.com/exec' }).ok && !hub.props.d.VOZ_CHICO_URL, 'una URL rara no se guarda');
hub.tokeninfo = tokenDe('alma@spacioam.com');
delete hub.props.d.VOZ_CHICO_DIA;
cajaChico.vozChicoPermitir();   // el paso de Juan: en el editor del chico
ok(hub.props.d.VOZ_CHICO_SECRETO && hub.props.d.VOZ_CHICO_SECRETO.length >= 32 && ch.props.d.CHICO_SECRETO === hub.props.d.VOZ_CHICO_SECRETO, 'vozChicoPermitir enlaza: el mismo secreto al azar en los dos');
ok(hub.props.d.VOZ_CHICO_URL === URL_CHICO && hub.props.d.VOZ_CHICO_AUD === 'app-del-chico', 'el Hub guarda la URL del chico y fija su app (aud)');
ok(ch.props.d.CHICO_IA === IA && ch.props.d.CHICO_LOGIN === LOGIN, 'la llave de la IA y la de las sesiones llegan del Hub a las Propiedades del chico');
const paqTexto = Object.keys(ch.props.d).filter(k => /^PAQ_\d/.test(k)).map(k => ch.props.d[k]).join('') + Object.values(ch.cache.m).join('');
ok(paqTexto.indexOf(IA) < 0 && paqTexto.indexOf(LOGIN) < 0 && Number(ch.props.d.PAQ_N) >= 1, 'el paquete guardado no lleva las llaves (solo las Propiedades CHICO_IA y CHICO_LOGIN)');
hub.tokeninfo = tokenDe('alma@spacioam.com', 'otra-app');
ok(H.vozChicoApi_({ vozChico: 'enlazar', id_token: 'a.b.c' }).error.indexOf('otra_app') === 0, 'otra app de la misma cuenta no se puede enlazar sin olvidar la primera');
hub.props.d.VOZ_CHICO_DIA = JSON.stringify({ d: new Date().toISOString().slice(0, 10), n: 99 });
ok(H.vozChicoApi_({ vozChico: 'enlazar', id_token: 'a.b.c' }).error === 'tope_del_dia', 'el enlace tiene tope al día');
ok(alChico({ chico: 'cola', secreto: 'otro' }).error === 'secreto', 'con otro secreto el chico no entrega nada');
hub.cache.c.remove('vc_app');
ok(H.vozChicoUrlApp_() === URL_CHICO, 'enlazado y encendido: la app recibe la URL del chico');

/* ── 4. La respuesta rápida en el chico ── */
const rap = (texto, extra = {}) => alChico(Object.assign({ hub: 1, action: 'calleRapida', app: 'alma', token: 't', session: sesion('juan@x.com'), texto, guardar_aparte: true }, extra));
const nIA = () => ch.ia.length;
r = rap('probando');
ok(r.ok && r.hablar === 'Te escucho bien.' && r.por_guardar === true && /chico · sin IA/.test(r.ms.via) && nIA() === 0, 'charla de prueba: sin IA, al instante y la app la guarda (por_guardar)');
r = rap('Escríbele a Recepción Brunelo que llego tarde');
ok(r.pasar && ['Claro, ya lo hago.', 'Perfecto, déjame hacerlo.', 'Claro, en eso estoy.', 'Dame un momento y lo hago.'].includes(r.puente) && !r.ya_rapida && nIA() === 0, 'hacer algo: el puente de hacer y a la secretaria, sin IA');
r = rap('Muéstrame las fotos del 1104');
ok(r.pasar && r.por === 'completo' && nIA() === 0, 'fotos: a la secretaria (lo completo)');
r = rap('¿Quién llega hoy?');
ok(r.ok && r.hub === true && r.por === 'instantánea' && nIA() === 0, 'una pregunta instantánea va al Hub grande (lee hojas, sin IA)');
r = rap('¿Cómo va todo?', { voz_hibrida: true });
ok(r.hub === true && r.por === 'voz híbrida' && nIA() === 0, 'la voz híbrida va al Hub (su audio lo pone el Hub)');
r = rap('¿Cómo va todo?', { alter: 'maricarmen' });
ok(r.pasar && r.por === 'Maricarmen', 'Maricarmen con el principal: a la secretaria, como en el Hub');
ch.guion.push({ text: 'Todo va bien. Hoy hay 4 limpiezas y Sucely hace 2.' });
r = rap('¿Cómo va todo?');
const c1 = ch.ia[ch.ia.length - 1];
ok(r.ok && r.hablar === 'Todo va bien. Hoy hay 4 limpiezas y Sucely hace 2.' && r.por_guardar && /chico · rapida/.test(r.ms.via) && r.ms.n === 1, 'lo demás: el modelo rápido contesta y la app lo guarda');
ok(c1.llave === IA && c1.cuerpo.model === 'claude-haiku-5-5' && !('temperature' in c1.cuerpo) && c1.cuerpo.output_config.effort === 'low' &&
   c1.cuerpo.tools.length === 1 && c1.cuerpo.tools[0].name === 'pasar_al_completo', 'el modelo del paquete, sin temperatura, esfuerzo bajo y solo pasar_al_completo');
const sys1 = (c1.cuerpo.system || []).map(b => b.text).join('\n');
ok(/Soy Alma, de Spacio AM\./.test(sys1) && /A LA MANO/.test(sys1) && /Sucely hace 2/.test(sys1) && /Marta/.test(sys1) &&
   !/hace 2 min/.test(sys1) && /ADMINISTRADOR: Juan \(administrador principal\)/.test(sys1), 'el prompt: identidad, A la mano (con hora fija) y quién habla');
/* Compuerta de la voz híbrida 30-nov (segunda ronda): lo mismo que el Hub */
ok(c1.cuerpo.system[0].cache_control && /A LA MANO/.test(c1.cuerpo.system[0].text) && !/HOY:/.test(c1.cuerpo.system[0].text) && /HOY:/.test(c1.cuerpo.system[1].text) && !c1.cuerpo.system[1].cache_control,
   'el prompt fijo va con la marca de caché; la hora va aparte (antes cada turno lo pagaba entero)');
ok(c1.cuerpo.thinking && c1.cuerpo.thinking.type === 'disabled' && c1.cuerpo.max_tokens >= 1024 && !/seguridad/.test(c1.cuerpo.tools[0].description),
   'sin pensar (VOZ_RAPIDO_PENSAR del Hub), con tokens de sobra y el pasar_al_completo de la voz');
const nDesp = nIA(); r = rap('Vale, gracias.');
ok(r.ok && r.hablar && /chico · despedida/.test(r.ms.via) && nIA() === nDesp, 'una despedida, sin IA (compuerta p20: «vale, gracias» iba a la secretaria)');
ch.guion.push({ text: 'Te decía que hay 4 limpiezas.' });
rap('¿Me repites?');
const c2 = ch.ia[ch.ia.length - 1].cuerpo.messages;
const iCv = c2.findIndex(m => m.role === 'user' && /¿Cómo va todo\?/.test(m.content));
ok(iCv >= 0 && c2[iCv + 1] && c2[iCv + 1].role === 'assistant' && /4 limpiezas/.test(c2[iCv + 1].content) && c2[c2.length - 1].content === '¿Me repites?', 'recuerda lo que contestó desde el último paquete («¿me repites?»)');
ch.guion.push({ tools: ['pasar_al_completo'] });
r = rap('¿Cuánto facturamos en octubre?');
ok(r.pasar && r.por === 'pidió el completo' && r.ya_rapida === 'pidió el completo' && !r.por_guardar, 'si el modelo pasa: el puente y ya_rapida (la secretaria no lo repite)');
ch.guion.push({ http: 529 });
r = rap('¿Y el clima?');
ok(r.pasar && r.por === 'falló la API' && r.ya_rapida, 'si la IA falla: el puente, a la secretaria');
ch.guion.push({ text: 'Listo, ya le escribí.' });
ok(rap('¿Qué dijo Marta?').pasar, 'si dice que hizo algo, no se le cree: a la secretaria');
const antesEsp = Object.keys(ch.cache.m).filter(k => /^q_/.test(k)).length;
ch.guion.push({ text: 'Todo bien.' });
r = rap('¿Qué tal la mañana?', { especulativo: true, guardar_aparte: undefined });
ok(r.hablar && !r.por_guardar && Object.keys(ch.cache.m).filter(k => /^q_/.test(k)).length === antesEsp + 1, 'en especulativo: contesta, no pide guardar y solo anota el uso de la IA (no el turno)');
ok(rap('¿Cómo va todo?', { session: sesion('juan@x.com', -1000) }).por === 'sesión', 'sesión vencida: al Hub');
ok(rap('¿Cómo va todo?', { session: sesion('juan@x.com', 3600000, 'otra-llave') }).por === 'sesión', 'sesión con otra firma: al Hub');
ok(rap('¿Cómo va todo?', { session: 'basura' }).por === 'sesión', 'sin sesión: al Hub');
ok(rap('¿Cómo va todo?', { session: sesion('nadie@x.com') }).por === 'sin administrador', 'quien no es administrador: al Hub');
ok(rap('probando', { session: sesion('juan@otro.com') }).hablar === 'Te escucho bien.', 'su correo alterno también vale');
r = rap('¿Cómo va todo?', { session: sesion('ana@x.com') });
ok(r.hub && r.por === 'sin su paquete', 'una administradora sin paquete: al Hub, y el chico avisa que falta');
ok(rap('').ok === false, 'sin texto: pide que lo repita');
ok(alChico({ action: 'otra' }).hub === true, 'otra acción: al Hub');

/* El Hub y la sesión: la misma firma que revisa el Hub (sesionLocal_, Código.js). */
const sesHub = (() => { const t = leer('apps-script/Código.js'), i = t.indexOf('function sesionLocal_('); const j = t.indexOf('\n}\n', i); return t.slice(i, j + 2); })();
const cajaSes = vm.createContext({ console: { warn: () => {} }, Utilities, JSON, Date, PropertiesService: { getScriptProperties: () => propiedades({ LOGIN_SECRETO: LOGIN }).sp } });
vm.runInContext(sesHub, cajaSes);
const s1 = sesion('juan@x.com'), s2 = sesion('juan@x.com', -5), s3 = s1.slice(0, -2) + 'xx';
ok(!!cajaSes.sesionLocal_(s1) === !!cajaChico.chicoFirma_(s1, LOGIN) && !!cajaChico.chicoFirma_(s1, LOGIN) && !cajaSes.sesionLocal_(s2) && !cajaChico.chicoFirma_(s2, LOGIN) &&
   !cajaSes.sesionLocal_(s3) && !cajaChico.chicoFirma_(s3, LOGIN), 'el chico acepta y rechaza las mismas sesiones que el Hub (sesionLocal_)');

/* ── 5. Empujar el paquete y traer la cola ── */
const colaAntes = Object.keys(ch.cache.m).filter(k => /^q_/.test(k)).map(k => ch.cache.m[k]).join('\n');
ok(colaAntes && ['¿Cómo va todo?', 'Sucely', 'facturamos', 'Escríbele'].every(t => colaAntes.indexOf(t) < 0), 'la cola del chico no lleva textos (solo tiempos y uso)');
hub.posts = 0; hub.cache.c.remove('vc_t');
r = H.vozChicoSiToca_();
ok(r && r.ok && hub.posts === 1 && r.cola > 0, 'procesarCola empuja el paquete y trae la cola');
const usosIA = hub.usos.filter(u => u.modelo === 'claude-haiku-5-5');
ok(usosIA.length >= 5 && usosIA.every(u => u.luego === true && u.t > 0 && u.funcion === 'Voz local · rápida (Hub chico)') && usosIA.filter(u => u.ok).every(u => u.usage.input_tokens === 900) && usosIA.some(u => !u.ok), 'el uso de la IA va a IA_USO con su hora (por la cola de la voz rápida)');
ok(hub.trazas.length >= 5 && hub.trazas.every(x => x.h === 'calle_rapida' && /^chico · /.test(x.o.via)), 'cada turno del chico queda en voz_traza (calle_rapida, via «chico · …»)');
ok(Object.keys(ch.cache.m).filter(k => /^q_/.test(k)).length === 0, 'la cola queda vacía después');
ok(JSON.parse(hub.props.d.VOZ_CHICO_VISTOS)['ana@x.com'] > 0, 'quien faltaba queda anotado');
/* Compuerta 30-nov, tercera ronda (como el Hub): aclarar o la ayuda del audio va sin pasar_al_completo; «¿te contestó?»
   con un sí suelto no se dice; ofrecer ir a revisar es contarlo a medias. */
ch.guion.push({ text: 'Sí, las que tenemos que emitir.' });
r = rap('Con facturas me refiero a las facturas que tenemos que emitir, ¿verdad?');
const cA = ch.ia[ch.ia.length - 1].cuerpo;
ok(r.hablar === 'Sí, las que tenemos que emitir.' && !cA.tools && /ESTE TURNO: confirma o aclara/.test(cA.system[1].text) && !/ESTE TURNO/.test(cA.system[0].text), 'p12: aclarar lo que se dijo lo contesta ella (sin pasar_al_completo; la indicación va fuera de la caché)');
ch.guion.push({ text: 'Sí, Gabriel está en la lista. Espera tu sí.' });
ok(rap('No lo sé, dime tú, ¿te contestó?').pasar, 'p10: a «¿te contestó?» un sí suelto no se dice: pasa');
ch.guion.push({ text: 'Llega mañana. No veo más detalle. ¿Quieres que lo revise con calma?' });
ok(rap('¿Qué tenemos pendiente con él?').pasar, 'p07: contado a medias (ofrece revisarlo): pasa');
hub.cache.c.remove('vc_t'); hub.posts = 0;
r = H.vozChicoSiToca_();
ok(hub.posts === 1, 'con alguien nuevo, la huella cambia y se empuja otra vez');
ok(rap('probando', { session: sesion('ana@x.com') }).hablar === 'Te escucho bien.', 'y ya tiene su paquete');
hub.cache.c.remove('vc_t'); hub.posts = 0;
r = H.vozChicoSiToca_();
ok(r.sin_cambios && hub.posts === 0, 'sin cambios no se empuja (hasta 10 min)');
hub.cache.c.remove('vc_t'); hub.cache.c.put('vc_ult', String(Date.now() - 11 * 60000));
H.vozChicoSiToca_();
ok(hub.posts === 1, 'cada 10 min se empuja aunque no cambie (y se trae la cola)');
hub.historia['juan@x.com'] = [{ ts: new Date().toISOString(), de: 'yo', texto: 'Hola' }, { ts: new Date().toISOString(), de: 'alma', texto: 'Hola, Juan.' }];
hub.posts = 0;
r = H.vozChicoTrasTurno_({ ok: true });
ok(r.chico === URL_CHICO && hub.posts === 1, 'tras cada turno: la URL para la app y, si cambió la conversación, el paquete al chico');
hub.posts = 0; hub.cache.c.remove('vc_t');
ok(H.vozChicoSiToca_().sin_cambios && hub.posts === 0, 'lo mismo otra vez: no se empuja');
/* Guardia 7-dic-2026 (pc1796658549005): con la app abierta, el chico se mantiene tibio con un GET cada 4 min. */
hub.gets = 0; hub.cache.c.remove('vc_t'); hub.cache.c.remove('vc_ping');
ok(!H.vozChicoSiToca_().ping && hub.gets === 0, 'sin la app abierta: ni empuje ni ping');
hub.cache.c.put('vc_app_abierta', '1');
for (let i = 0; i < 3; i++) { hub.cache.c.remove('vc_t'); H.vozChicoSiToca_(); }
ok(hub.gets === 1 && hub.posts === 0, 'con la app abierta y sin cambios: un solo GET liviano en 4 min (sin empujar)');
hub.cache.c.put('vc_ping', String(Date.now() - 5 * 60000)); hub.cache.c.remove('vc_t');
ok(H.vozChicoSiToca_().ping >= 0 && hub.gets === 2, 'pasados 4 min, otro GET');
hub.cache.c.remove('vc_app_abierta');
ok(/CacheService\.getScriptCache\(\)\.put\('vc_app_abierta', '1', 600\)/.test(leer('apps-script/voz.js')), 'la ficha de antemano de la app marca que la app está abierta (10 min)');
const viejo = JSON.parse(ch.cache.m.paq); viejo.t = Date.now() - 31 * 60000; ch.cache.m.paq = JSON.stringify(viejo);
ok(rap('probando').por === 'paquete viejo', 'paquete de hace más de 30 min: al Hub');
H.vozChicoEmpujar_(true);

/* ── 6. Apagar y volver ── */
r = H.vozChicoRobot_({ on: false });
ok(r.ok && hub.props.d.VOZ_CHICO_ON === '0' && H.vozChicoUrlApp_() === '' && r.estado.app_usa === 'hub', 'VOZ_CHICO_ON = 0: la app deja de usar el chico al instante');
ok(rap('probando').por === 'apagado', 'y el chico, con el paquete apagado, manda todo al Hub');
r = H.vozChicoRobot_({ on: true });
ok(H.vozChicoUrlApp_() === URL_CHICO && rap('probando').hablar === 'Te escucho bien.', 'encendido otra vez: vuelve el chico');
ok(!H.vozChicoRobot_({ url: 'http://x' }).ok, 'el robot no acepta una URL rara');
ch.guion.push({ text: 'Todo bien.' });
r = H.vozChicoMedir_({ veces: 1 });
ok(r.ok && r.vueltas[0].ok && r.vueltas[0].medidas.length === 2 && r.vueltas[0].medidas[0].via === 'chico · sin IA' && JSON.stringify(r).indexOf('Todo bien') < 0, 'voz_chico_medir: tiempos de ida y vuelta, sin textos');
ok(H.vozChicoEstado_().ping.chico === true, 'voz_chico_estado ve al chico vivo');

/* Lo del Hub que lo usa (fuera de vozchico.js) */
const codigo = leer('apps-script/Código.js');
ok(/if \(body\.vozChico && !body\.hub\)[^\n]*vozChicoApi_\(body\)/.test(codigo), 'doPost atiende el enlace del chico (sin llave: lo prueba el token)');
ok(/case 'voz_chico_estado'/.test(codigo) && /case 'voz_chico':/.test(codigo) && /case 'voz_chico_empujar'/.test(codigo) && /case 'voz_chico_medir'/.test(codigo), 'los robots voz_chico_estado, voz_chico, voz_chico_empujar y voz_chico_medir');
ok(/vozChicoSiToca_\(\)/.test(codigo) && /o\.t \? new Date\(o\.t\)/.test(codigo), 'procesarCola empuja al chico y registrarUso_ respeta la hora de la cola');
ok(/o\.chico = vozChicoUrlApp_\(\)/.test(leer('apps-script/vozfluida.js')), 'la respuesta de calleRapida le dice a la app la URL del chico');
ok(/vozChicoTrasTurno_\(vozLocalTurno_\(b\)\)/.test(leer('apps-script/vozlocal.js')), 'el turno de vozLocal también');
ok(/calleYaRapida_\(adm, texto\) \|\| \(b\.ya_rapida/.test(leer('apps-script/calle.js')), 'la secretaria respeta ya_rapida que manda la app (el chico ya probó el camino rápido)');

process.exit(fallo);
