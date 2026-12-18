/* Mandado de transporte (Juan, 12-dic-2026; registro pjmxkpqg67549, #1871; Decisión 111) sin Google, sin navegador y sin
   la app. Revisa:
   1. las reglas de la Pantalla del transporte (js/alma-transporte.js): el tiempo grande, la fase siguiente, el halo que
      entiende rocaTjEstado y qué animación toca (una por cambio de fase);
   2. la Casa guardada (apps-script/transporte.js): «casa», «a mi casa» y «para casa» la usan; «Casa Mónaco» no; sin casa
      pide la dirección; transporteUber_ arma el Uber listo con los minutos del trayecto y nunca manda WhatsApp;
   3. los ganchos: la acción del robot, la herramienta pedir_transporte en la voz, guardar_casa en guiar_camino, la página
      que carga la pantalla, el halo con su prioridad (Cocción > Transporte > Temporizador) y una sola lluvia de hojas.
   Decisión 111 (docs/decisiones/111-mandado-transporte.md)
   node .github/transporte.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

/* 1 · reglas */
const w = {}; vm.runInNewContext(leer('js/alma-transporte.js'), { window: w, Math, Date, String, Object, Array, Number });
const R = w.AlmaTransporte && w.AlmaTransporte.reglas;
ok(!!R, '1 · AlmaTransporte.reglas corre sin navegador');
const E = { activo: true, medio: 'uber', destino_nombre: 'Casa', fase: 'pedido', empezo: 'x' }, N = 1e9;
ok(R.tiempo(E, N).t === 'Confirma en Uber', '1 · pedido: «Confirma en Uber»');
ok(R.tiempo(Object.assign({}, E, { fase: 'en_camino', fin: N + 240 }), N).t === 'Llega en 4 min', '1 · en camino: «Llega en 4 min»');
ok(R.tiempo(Object.assign({}, E, { fase: 'en_camino', fin: N + 10 }), N).t === 'Llega en 1 min', '1 · menos de un minuto cuenta como 1 min');
const c = R.tiempo(Object.assign({}, E, { fase: 'contigo', fin: N + 720 }), N);
ok(c.t === 'Llegas en 12 min' && /^A Casa · \d{1,2}:\d\d$/.test(c.s), '1 · contigo: «Llegas en 12 min» y «A Casa · 9:42»');
ok(R.tiempo(Object.assign({}, E, { fase: 'llegaste' }), N).t === '¡Llegaste!', '1 · llegaste: «¡Llegaste!»');
ok(R.siguiente('pedido') === 'en_camino' && R.siguiente('contigo') === 'llegaste' && R.siguiente('llegaste') === '', '1 · las fases van en orden');
ok(R.halo(null) === null && R.halo(Object.assign({}, E, { activo: false })) === null, '1 · sin transporte, sin halo');
const hp = R.halo(E), hc = R.halo(Object.assign({}, E, { fase: 'en_camino', fin: N + 300, total_s: 300 })), hl = R.halo(Object.assign({}, E, { fase: 'llegaste' }));
ok(hp.activa && hp.fase === 'calentando' && hp.texto === 'en Uber', '1 · pedido: el halo lleno y «en Uber»');
ok(hc.fase === 'cocinando' && hc.fin === N + 300 && hc.total_s === 300, '1 · esperando: el halo cuenta con su fin y su largo');
ok(hl.fase === 'termino' && hl.alarma === false && hl.fin_texto === '¡llegaste!', '1 · llegaste: el anillo se cierra sin alarma');
ok(R.animacion('pedido', 'en_camino') === 'pedido' && R.animacion('en_camino', 'contigo') === 'recogido' && R.animacion('contigo', 'llegaste') === 'llegaste' && R.animacion('contigo', 'contigo') === '', '1 · una animación por cambio de fase');

/* 2 · Casa guardada y el Uber listo (dobles) */
const props = {}, enviados = [];
const ctx = { Math, Date, JSON, String, Number, Object, Array, isFinite, console,
  Utilities: { computeDigest: (a, s) => Array.from(Buffer.from(String(s))), DigestAlgorithm: { MD5: 1 }, base64EncodeWebSafe: b => Buffer.from(b).toString('base64') },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  Maps: { newGeocoder: () => ({ setLanguage() { return this; }, geocode: t => ({ status: 'OK', results: [{ formatted_address: t + ', Guatemala', geometry: { location: { lat: 14.6, lng: -90.5 } } }] }) }),
    DirectionFinder: { Mode: { DRIVING: 'driving' } },
    newDirectionFinder: () => { const f = { setLanguage: () => f, setOrigin: () => f, setDestination: () => f, setMode: () => f, getDirections: () => ({ routes: [{ legs: [{ duration: { value: 1260 }, end_location: { lat: 14.61, lng: -90.51 } }] }] }) }; return f; } },
  chatSesAdm_: s => s && s.email ? { email: s.email, tels: ['x'] } : null, waEnviar_: () => { enviados.push(1); return { ok: true }; } };
vm.createContext(ctx);
vm.runInContext(leer('apps-script/uber.js'), ctx); vm.runInContext(leer('apps-script/transporte.js'), ctx);
ok(['casa', 'a casa', 'a mi casa', 'para casa', 'Mi Casa'].every(t => ctx.TRANSPORTE_CASA_RX_.test(t)) && !ctx.TRANSPORTE_CASA_RX_.test('Casa Mónaco'), '2 · «casa» y «a mi casa» son la Casa guardada; «Casa Mónaco» no');
const ses = { email: 'juan@ejemplo.com' };
let r = ctx.transporteUber_(ses, { destino: 'a casa', lat: 14.6, lng: -90.5 });
ok(r.ok && r.necesita_casa, '2 · sin Casa guardada: pide la dirección (necesita_casa)');
r = ctx.transporteUber_(ses, { destino: 'a casa', lat: 14.6, lng: -90.5, guardar_casa: 'Zona 14, Ciudad de Guatemala' });
ok(r.ok && r.destino_nombre === 'Casa' && /^https:\/\/m\.uber\.com\/ul\//.test(r.enlace) && /^uber:\/\//.test(r.enlace_app), '2 · con guardar_casa: guarda y deja el Uber listo a Casa');
ok(r.minutos_viaje === 21 && r.fin && r.fin.lat === 14.61, '2 · los minutos del trayecto y el punto de llegada salen de la ruta');
ok(ctx.transporteUber_(ses, { destino: 'casa', lat: 14.6, lng: -90.5 }).destino_nombre === 'Casa', '2 · la próxima vez ya recuerda la Casa');
ok(Object.keys(props).every(k => /^TRANSPORTE_CASA_/.test(k)), '2 · la Casa vive en las Propiedades del script (TRANSPORTE_CASA_…)');
ok(!ctx.transporteUber_(null, { destino: 'casa' }).ok, '2 · sin sesión: no');
ok(enviados.length === 0 && !/waEnviar_/.test(leer('apps-script/transporte.js')), '2 · nunca manda WhatsApp');

/* 3 · ganchos */
const COD = leer('apps-script/Código.js'), VOZ = leer('apps-script/voz.js'), GUIA = leer('apps-script/guia.js'), NAV = leer('js/sa-nav.js'), INI = leer('alma/inicio.html'), CC = leer('js/alma-coccion.js'), TR = leer('js/alma-transporte.js');
ok(/case 'transporteUber': return json_\(transporteUber_\(ses, body\)\)/.test(COD), '3 · el robot de la app tiene transporteUber');
ok(/vozTransporteHerramientas_\(\)/.test(VOZ) && ctx.vozTransporteHerramientas_()[0].name === 'pedir_transporte', '3 · la voz tiene pedir_transporte');
ok(/guardar_casa/.test(GUIA) && /TRANSPORTE_CASA_RX_\.test\(destino\)/.test(GUIA), '3 · la Guía de camino entiende «casa» y guardar_casa');
ok(/js\/alma-transporte\.js\?v=/.test(INI) && /js\/alma-coccion\.js\?v=/.test(INI) && /AlmaTransporte\.evento\(e\)/.test(INI), '3 · el inicio carga la Pantalla del transporte y le pasa los eventos de la app');
ok(/AlmaTransporte\.halo/.test(NAV) && /if \(c && c\.activa && c\.texto\) x\.texto/.test(NAV), '3 · el halo: Transporte gana al Temporizador y dice «en Uber»');
ok(/w\.AlmaOro = \{ hojas: oro \}/.test(CC) && /AlmaOro\.hojas\(/.test(TR) && !/function caer\(/.test(TR), '3 · una sola lluvia de hojas (AlmaOro.hojas), ninguna copia');
ok(/SANav\.rocaTemporizador/.test(TR) && /SANav\.hide\(true\)/.test(TR), '3 · el MISMO Halo temporizador y una sola roca');
process.exit(fallo);
