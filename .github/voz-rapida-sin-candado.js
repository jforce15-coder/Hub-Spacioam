/* La respuesta rápida no espera (Juan, 24-nov-2026, build 443: «Alma saluda y luego nunca responde»; calleRapida tardaba
   9-10 s y la app decía «Estoy sin internet»). Con dobles de Google, de la IA y del chat (sin internet). Revisa:
   1. calleRapida no toma ni espera ningún candado (ni el del script ni el del usuario), en ningún camino: sin IA, instantánea,
      modelo rápido en una y dos vueltas, y la cuenta de la voz híbrida (vhContar_ no espera dentro de calleRapida);
   2. la sesión de calleRapida (sesionRapida_): de la caché o firmada aquí, sin candado y sin ir al login si la firma sirve;
      en el Hub, la acción calleRapida usa sesionRapida_ y las demás siguen con sesionLogin_;
   3. la conversación reciente sale de la caché (la hoja se lee una vez) y opGuardar_ la deja al día;
   4. guardar_aparte (la app nueva): no escribe en la hoja y avisa por_guardar; la app manda { guardar } después;
   5. la segunda vuelta del modelo rápido solo si caben la herramienta y otra vuelta del modelo (FLUIDA_MS_ menos
      FLUIDA_MARGEN_MS_), y ms.p trae el tiempo de cada paso;
   6. el robot voz_rapida_medir: solo tiempos, sin lo que contestó, y en especulativo (no guarda);
   7. el uso de la IA de la voz rápida no abre la hoja en el turno: queda en la caché y procesarCola lo pasa a IA_USO.
   node .github/voz-rapida-sin-candado.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

let mem = {}, cache = {}, guardados = [], ia = [], respuestaIA = null, inst = null, esperas = [], filasLeidas = 0, loginRemoto = 0, ahora = 0;
const lock = tipo => ({ hasLock: () => false, tryLock: ms => { esperas.push({ tipo, ms }); return true; }, waitLock: ms => { esperas.push({ tipo, ms }); }, releaseLock() {} });
const ctx = vm.createContext({ console: { log() {}, error() {}, warn() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, isFinite });
ctx.Date = class extends Date { static now() { return ahora || Date.now(); } };
ctx.LockService = { getScriptLock: () => lock('script'), getUserLock: () => lock('usuario') };
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; } }) };
ctx.CacheService = { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; },
  getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; }, removeAll: ks => ks.forEach(k => { delete cache[k]; }) }) };
ctx.Utilities = { formatDate: () => 'martes 24 nov 2026, 09:00', DigestAlgorithm: { MD5: 'md5', SHA_256: 'sha256' },
  computeDigest: (a, s) => Array.from(require('crypto').createHash(a).update(String(s)).digest()), base64EncodeWebSafe: b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_') };
ctx.CFG = { TZ: 'America/Guatemala' };
ctx.ahora_ = () => new Date();
const JUAN = { email: 'juan@x', nombre: 'Juan', principal: true };
ctx.chatSesAdm_ = s => (s && s.email === 'juan@x' ? JUAN : null);
ctx.adminsOp_ = () => [JUAN];
ctx.esAdminPrincipal_ = a => !!(a && a.principal);
ctx.opGuardar_ = (adm, de, canal, t) => { guardados.push(t); ctx.fluidaHistoriaSumar_(adm.email, { ts: new Date().toISOString(), de: de, texto: t }); return { id: 'x' }; };   // como opGuardar_ en Código.js
ctx.opFilas_ = () => { filasLeidas++; return [{ ts: new Date().toISOString(), de: 'yo', texto: '¿Quién llega hoy?' }, { ts: new Date().toISOString(), de: 'alma', texto: 'Llegan dos.' }]; };
ctx.instResponder_ = () => inst;
ctx.instUsada_ = () => {};
ctx.amanoBloque_ = () => '';
ctx.almaIdentidad_ = () => 'Alma.';
ctx.epiSnap_ = () => ({});
ctx.agHerramientas_ = () => ['buscar_reservas', 'ver_agenda', 'enviar_whatsapp'].map(n => ({ name: n, input_schema: {} }));
ctx.agEjecutar_ = (adm, n) => ({ ok: true, leido: n });
ctx.agHerrAprender_ = (n, ms) => { cache['herr_ms_' + n] = String(ms); };   // como en agente.js
ctx.claudeTools_ = (modelo, sys, msgs, tools) => { ia.push({ msgs }); ctx.registrarUso_({ funcion: 'Voz local · rápida', modelo, usage: { input_tokens: 10, output_tokens: 5 }, ms: 900, ok: true }); return typeof respuestaIA === 'function' ? respuestaIA(ia.length) : respuestaIA; };
/* registrarUso_ de verdad (Código.js), con la hoja de dobles. */
let usoFilas = [], usoAppend = 0;
const hojaUso = { appendRow: f => { usoAppend++; usoFilas.push(f); }, getLastRow: () => 1 + usoFilas.length, getRange: (r, c, n, w) => ({ setValues: v => { usoFilas.push(...v); } }) };
ctx.celdaSegura_ = x => x; ctx.hojaCrear_ = () => hojaUso; ctx.USO_CAB_ = []; ctx.USO_DET_ = ''; ctx.USO_REF_ = ''; ctx.s_ = x => (x == null ? '' : String(x)); ctx.costoIA_ = () => 0.001;
const mUso = leer('Código.js').match(/function registrarUso_\([\s\S]*?\n\}/);
if (mUso) vm.runInContext(mUso[0].replace(/\bconst\b/g, 'var'), ctx, { filename: 'Código.js (registrarUso_)' });
ctx.guiaPideCamino_ = () => false;
ctx.sesionLocal_ = s => (s === 'buena.firma' ? { email: 'juan@x', nombre: 'Juan' } : null);
ctx.sesionLoginRemota_ = () => { loginRemoto++; return null; };
/* La voz híbrida: con su vhContar_ de verdad (el que toma el candado para anotar la cuenta del día). */
const vh = leer('vozhibrida.js'), mVh = vh.match(/function vhContar_\([\s\S]*?\n\}/);
ctx.vhSumar_ = m => m; ctx.vhMedLeer_ = () => ({}); ctx.vhDia_ = () => '2026-11-24';
ctx.vozHibridaPoner_ = (adm, o) => { ctx.vhContar_('hibrida', { frases: 1 }); o.audio = 'x'; return o; };
['telefonobusca.js', 'candado.js', 'rapido.js', 'solicitudtipo.js', 'calle.js', 'vozsecretaria.js', 'vozfluida.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
if (mVh) vm.runInContext(mVh[0], ctx, { filename: 'vozhibrida.js (vhContar_)' });
const R = c => vm.runInContext(c, ctx);
const llamar = b => { ctx.__b = b; return R('calleRapida_({ email: "juan@x" }, __b)'); };
const texto = t => ({ content: [{ type: 'text', text: t }], stop_reason: 'end_turn' });
const conEspera = () => esperas.filter(e => e.ms > 0);

/* 1. Sin candado */
ok(!!mVh, '1 · vhContar_ está en vozhibrida.js');
esperas = [];
llamar({ texto: 'probando' });
inst = { texto: 'Hoy llegan 2.', tipo: 'operacion' }; llamar({ texto: '¿Quién llega hoy?' }); inst = null;
respuestaIA = texto('Todo bien por aquí.'); llamar({ texto: '¿Cómo va todo?', voz_hibrida: true });
respuestaIA = n => n === 1 ? { content: [{ type: 'tool_use', id: 'a', name: 'buscar_reservas', input: {} }], stop_reason: 'tool_use' } : texto('Llega Ana a las tres.');
ia = []; const r2 = llamar({ texto: '¿A qué hora llega Ana?' });
ok(r2.hablar === 'Llega Ana a las tres.' && ia.length === 2, '1 · (las dos vueltas sí corren cuando hay tiempo)');
ok(conEspera().length === 0, '1 · calleRapida no espera ningún candado en ningún camino' + (conEspera().length ? ' (esperó: ' + JSON.stringify(conEspera()) + ')' : ''));
ok(!R('FLUIDA_SIN_CANDADO_'), '1 · al salir de calleRapida, lo demás vuelve a esperar el candado como siempre');
esperas = []; ctx.vhContar_('hibrida', { frases: 1 });
ok(esperas.length === 1 && esperas[0].ms === 1500, '1 · fuera de calleRapida, vhContar_ espera el candado como antes (1,5 s)');
const fuentes = ['vozfluida.js'].map(leer).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
ok(!/candadoTomar_|conCandado_|LockService|waitLock|tryLock/.test(fuentes), '1 · vozfluida.js no toca el candado');

/* 2. La sesión */
esperas = []; cache = {}; loginRemoto = 0;
const s1 = R('sesionRapida_("buena.firma")');
ok(s1 && s1.email === 'juan@x' && !loginRemoto && esperas.length === 0, '2 · sin caché, la firma se comprueba aquí: sin candado y sin ir al login');
ok(R('sesionRapida_("buena.firma")').email === 'juan@x' && !loginRemoto, '2 · la segunda vez, de la caché');
ok(R('sesionRapida_("mala.firma")') === null && loginRemoto === 1 && esperas.length === 0, '2 · si la firma no sirve, el login (sin el candado del usuario)');
const cod = leer('Código.js');
ok(/body\.action === 'calleRapida' \? sesionRapida_\(body\.session\) : sesionLogin_\(body\.session\)/.test(cod), '2 · en el Hub, calleRapida usa sesionRapida_ y lo demás sesionLogin_');
const fnSes = (leer('vozfluida.js').match(/function sesionRapida_\([\s\S]*?\n\}/) || [''])[0];
ok(fnSes && !/candado|Lock|sesionLogin_\(/.test(fnSes), '2 · sesionRapida_ no toma candado ni pasa por sesionLogin_');

/* 3. La conversación reciente, de la caché */
cache = {}; filasLeidas = 0; respuestaIA = texto('Claro.'); ia = [];
llamar({ texto: '¿Me repites?' }); llamar({ texto: '¿Y mañana?' });
ok(filasLeidas === 1 && ia.length === 2, '3 · la hoja del chat se lee una vez; el turno siguiente sale de la caché');
ok(ia[1].msgs.some(m => m.content === '¿Me repites?') && ia[1].msgs.some(m => m.role === 'assistant' && m.content === 'Claro.'), '3 · y el turno anterior ya está en la caché (opGuardar_ la deja al día)');
ok(/fluidaHistoriaSumar_\(adm\.email, \{ ts: ts, de: de, texto: tx, acciones: acciones \}\)/.test(cod), '3 · opGuardar_ suma cada fila nueva a la caché');

/* 4. guardar_aparte */
guardados = []; respuestaIA = texto('Todo en orden.');
const r4 = llamar({ texto: '¿Cómo vamos?', guardar_aparte: true });
ok(r4.hablar && r4.por_guardar === true && !guardados.length, '4 · con guardar_aparte no escribe en la hoja y avisa por_guardar');
const r4b = llamar({ texto: 'probando', guardar_aparte: true });
ok(r4b.por_guardar === true && !guardados.length, '4 · también sin IA');
const r4c = llamar({ guardar: { texto: '¿Cómo vamos?', hablar: 'Todo en orden.' } });
ok(r4c.guardado && guardados.length === 2, '4 · luego { guardar } lo deja en el chat');
guardados = []; llamar({ texto: 'probando' });
ok(guardados.length === 2, '4 · la app vieja (sin guardar_aparte) sigue guardando como antes');

/* 5. La segunda vuelta solo con tiempo, y el tiempo de cada paso */
respuestaIA = n => { if (n === 1) ahora = Date.now() + 5000; return n === 1 ? { content: [{ type: 'tool_use', id: 'a', name: 'buscar_reservas', input: {} }], stop_reason: 'tool_use' } : texto('Tarde.'); };
ia = []; const r5 = llamar({ texto: '¿A qué hora llega Luis?' }); ahora = 0;
ok(r5.pasar && ia.length === 1 && /tiempo: buscar_reservas/.test(r5.ms.via), '5 · si otra vuelta ya no cabe en ' + (R('FLUIDA_MS_') - R('FLUIDA_MARGEN_MS_')) / 1000 + ' s, no empieza: pasa a la secretaria (y dice qué quería leer)');
cache['herr_ms_buscar_reservas'] = '6500';
respuestaIA = n => n === 1 ? { content: [{ type: 'tool_use', id: 'a', name: 'buscar_reservas', input: {} }], stop_reason: 'tool_use' } : texto('No debía llegar aquí.');
ia = []; let corridas = 0; const agE = ctx.agEjecutar_; ctx.agEjecutar_ = (a, n) => { corridas++; return agE(a, n); };
const r5c = llamar({ texto: '¿Cómo va todo hoy?' }); delete cache['herr_ms_buscar_reservas'];
ok(r5c.pasar && !corridas && ia.length === 1 && /lenta: buscar_reservas/.test(r5c.ms.via), '5 · una herramienta que suele tardar (buscar_reservas, 6,5 s) no se corre: pasa ya a la secretaria');
ia = []; corridas = 0; respuestaIA = n => n === 1 ? { content: [{ type: 'tool_use', id: 'a', name: 'ver_agenda', input: {} }], stop_reason: 'tool_use' } : texto('Tienes una cita.');
const r5d = llamar({ texto: '¿Qué tengo hoy?' }); ctx.agEjecutar_ = agE;
ok(r5d.hablar === 'Tienes una cita.' && corridas === 1 && Number(cache['herr_ms_ver_agenda']) >= 0, '5 · una rápida sí se corre, y se aprende cuánto tardó');
ok(r5d.ms && typeof r5d.ms.p.h_ver_agenda === 'number', '5 · ms.p anota qué herramienta corrió y cuánto tardó (h_ver_agenda)');
delete cache['herr_ms_ver_agenda'];
ia = []; corridas = 0; ctx.agEjecutar_ = (a, n) => { corridas++; return agE(a, n); };
respuestaIA = n => { if (n === 1) ahora = Date.now() + 1500; return n === 1 ? { content: [{ type: 'tool_use', id: 'a', name: 'ver_agenda', input: {} }], stop_reason: 'tool_use' } : texto('No debía llegar aquí.'); };
const r5e = llamar({ texto: '¿Qué tengo mañana?' }); ahora = 0; ctx.agEjecutar_ = agE;
ok(r5e.pasar && !corridas && /lenta: ver_agenda/.test(r5e.ms.via), '5 · una herramienta sin tiempo conocido no se corre si ya pasaron 1,5 s (guardia 25-nov-2026: tardó 10,3 s)');
ok(R('fluidaHerrTarda_("no_existe")') >= 3000, '5 · lo que se supone que tarda una herramienta desconocida es 3 s o más (antes 800 ms)');
/* Compuerta 30-nov (segunda ronda): la segunda vuelta cuenta lo que tardó el modelo en la primera (no un tope fijo de 4 s
   para empezar): una herramienta conocida y rápida se corre si ella y otra vuelta caben. */
cache['herr_ms_ver_agenda'] = '400'; ia = []; corridas = 0; ctx.agEjecutar_ = (a, n) => { corridas++; return agE(a, n); };
respuestaIA = n => { if (n === 1) ahora = Date.now() + 1200; return n === 1 ? { content: [{ type: 'tool_use', id: 'a', name: 'ver_agenda', input: {} }], stop_reason: 'tool_use' } : texto('Tienes dos citas.'); };
const r5f = llamar({ texto: '¿Qué tengo el jueves?' }); ahora = 0; ctx.agEjecutar_ = agE; delete cache['herr_ms_ver_agenda'];
ok(r5f.hablar === 'Tienes dos citas.' && corridas === 1, '5 · una herramienta conocida y rápida (0,4 s) sí se corre si ella y otra vuelta caben');
respuestaIA = texto('Bien.'); const r5b = llamar({ texto: '¿Qué tal?' });
ok(r5b.ms && r5b.ms.p && ['adm', 'charla', 'inst', 'historia', 'modelo1'].every(k => typeof r5b.ms.p[k] === 'number'), '5 · ms.p trae el tiempo de cada paso (' + Object.keys(r5b.ms.p || {}).join(', ') + ')');

/* 6. El robot */
guardados = []; respuestaIA = texto('Todo bien, Juan, aquí estoy.');
const m = R('fluidaMedir_({ textos: ["probando", "¿Cómo va todo?"] })');
ok(m.ok && m.medidas.length === 2 && m.medidas.every(x => x.ms && x.ms.p) && !guardados.length, '6 · voz_rapida_medir mide sin guardar nada');
ok(!JSON.stringify(m).includes('aquí estoy') && !JSON.stringify(m).includes('escucho'), '6 · y no devuelve lo que contestó');
ok(/case 'voz_rapida_medir': return json_\(fluidaMedir_\(body\)\)/.test(cod), '6 · el robot voz_rapida_medir en el Hub');

const fnDia = (leer('instantaneas.js').match(/function instReservasDia_\([\s\S]*?\n\}/) || [''])[0];
ok(/agEstadosVivos_\(/.test(fnDia) && fnDia.indexOf('agEstadosVivos_(') < fnDia.indexOf('var lleg'), '5 · «¿Quién llega hoy?»: el estado en vivo de las reservas del día se pide de una vez (no una por una)');

/* 7. El uso de la IA, después */
ok(!!mUso, '7 · registrarUso_ está en Código.js');
/* Las vueltas de arriba ya dejaron filas en la caché del mismo minuto (12 o más): si los 4 lugares que se prueban al azar
   ya están ocupados, registrarUso_ anota en la hoja (es lo correcto) y esta prueba fallaba de vez en cuando. Se empieza
   con la caché del uso vacía para medir solo este turno. */
Object.keys(cache).filter(k => /^usoq_/.test(k)).forEach(k => { delete cache[k]; });
usoFilas = []; usoAppend = 0; respuestaIA = texto('Bien.'); llamar({ texto: '¿Y el clima?' });
ok(usoAppend === 0 && usoFilas.length === 0 && Object.keys(cache).some(k => /^usoq_/.test(k)), '7 · en calleRapida el uso queda en la caché, sin abrir la hoja');
ctx.registrarUso_({ funcion: 'Chat', modelo: 'x', usage: {}, ok: true });
ok(usoAppend === 1, '7 · fuera de calleRapida se anota en la hoja como siempre');
usoFilas = []; const n7 = R('usoLuegoVolcar_()');
ok(n7 >= 1 && usoFilas.length === n7 && !Object.keys(cache).some(k => /^usoq_/.test(k)), '7 · procesarCola lo pasa a la hoja de una vez (' + n7 + ' fila(s)) y lo quita de la caché');
ok(R('usoLuegoVolcar_()') === 0, '7 · y no lo anota dos veces');
ok(/usoLuegoVolcar_\(\); \} catch/.test(cod) && /USO_LUEGO_ && usoLuegoGuardar_\(fila\)/.test(cod), '7 · cableado en procesarCola y en registrarUso_');

process.exit(fallo);
