/* Voz local fluida (apps-script/vozfluida.js; Juan, 24-nov-2026: «después de que hablo se escucha el typing y tardan
   muchísimo en responder»). Con dobles de Google, de la IA y del chat (sin internet). Revisa:
   1. por dónde va cada pedido: charla y preguntas al modelo rápido; hacer, fotos, Claudio y la Guía a la secretaria;
   2. la charla de prueba y las preguntas instantáneas contestan sin IA, y quedan en el chat;
   3. el modelo rápido contesta con un prompt corto (no el de ~40 000 caracteres), solo herramientas de leer, y su frase
      sale corta; si pide el completo, dice que lo hizo o no sabe, pasa con un puente y no guarda nada;
   4. el puente: corto, del tipo del pedido y nunca el mismo que el anterior;
   5. pensar antes (Duplex A): en especulativo no se guarda nada; con guardar, solo se guarda;
   6. el tiempo de cada tramo de cada turno (vozLocal, evento turno) sin textos, con su resumen;
   7. el cableado: la acción en el Hub, en el cupo de la voz y el robot voz_local con los tiempos.
   node .github/voz-fluida.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

let mem = {}, guardados = [], ia = [], respuestaIA = null, inst = null;
const ctx = vm.createContext({ console: { log() {}, error() {} }, JSON, Math, Date, String, Number, Object, Array, RegExp, isNaN, isFinite });
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; } }) };
ctx.CacheService = { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) };
ctx.Utilities = { formatDate: () => 'martes 24 nov 2026, 09:00' };
ctx.CFG = { TZ: 'America/Guatemala' };
ctx.ahora_ = () => new Date();
const JUAN = { email: 'juan@x', nombre: 'Juan', principal: true };
ctx.chatSesAdm_ = s => (s && s.email === 'juan@x' ? JUAN : null);
ctx.vozWebAdmin_ = ctx.chatSesAdm_;
ctx.esAdminPrincipal_ = a => !!(a && a.principal);
ctx.opGuardar_ = (adm, de, canal, texto) => { guardados.push({ de, canal, texto }); return { id: 'x' }; };
ctx.opFilas_ = () => [{ ts: new Date().toISOString(), de: 'yo', texto: '¿Quién llega hoy?' }, { ts: new Date().toISOString(), de: 'alma', texto: 'Llegan dos.' }];
ctx.instResponder_ = () => inst;
ctx.instUsada_ = () => {};
ctx.amanoBloque_ = () => '';
ctx.almaIdentidad_ = () => 'Alma (de la fuente única).';
ctx.epiSnap_ = () => ({});
ctx.escalarNoPudo_ = t => /no tengo c[oó]mo/i.test(t) ? 'no tiene cómo' : '';
ctx.agHerramientas_ = () => ['buscar_reservas', 'ver_agenda', 'enviar_whatsapp', 'programar_mensaje'].map(n => ({ name: n, input_schema: {} }));
ctx.agEjecutar_ = (adm, n) => ({ ok: true, leido: n });
ctx.claudeTools_ = (modelo, sys, msgs, tools, max, opc) => { ia.push({ modelo, sys, msgs, tools: tools.map(t => t.name), opc }); return typeof respuestaIA === 'function' ? respuestaIA(ia.length) : respuestaIA; };
ctx.guiaPideCamino_ = t => /llévame|cómo llego/i.test(t);
['rapido.js', 'calle.js', 'vozsecretaria.js', 'vozfluida.js', 'vozlocal.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
const R = c => vm.runInContext(c, ctx);
const llamar = b => { ctx.__b = b; return R('calleRapida_({ email: "juan@x" }, __b)'); };
const texto = t => ({ content: [{ type: 'text', text: t }], stop_reason: 'end_turn' });

/* 1. Por dónde va */
const dec = t => R('fluidaDecide_(' + JSON.stringify(t) + ')');
ok(dec('Perdón, ¿me repites?') === 'rapida' && dec('¿Cómo va tu día?') === 'rapida' && dec('¿Quién llega hoy?') === 'rapida', '1 · charla y preguntas van al modelo rápido');
ok(dec('Mándale un mensaje a Flor') === 'hacer' && dec('Programa el recordatorio para mañana') === 'hacer', '1 · pedir hacer algo va a la secretaria completa');
ok(dec('Muéstrame las fotos del 301') === 'completo' && dec('Quiero hablar con Claudio') === 'completo' && dec('Llévame a la Plaza') === 'completo', '1 · fotos, Claudio y la Guía de camino van por la acción calle');
ok(dec('¿Quién llega hoy?\n(Nota de la app: Modo conferencia: Juan está en una reunión; contesta solo lo que te piden, corto. Lo último que se dijo: mándale a Flor el código)') === 'rapida', '1 · la nota de la app no cuenta para decidir (antes la hacía «pedido largo»)');

/* 2. Sin IA */
guardados = []; ia = [];
let r = llamar({ texto: 'probando' });
ok(r.ok && r.hablar === 'Te escucho bien.' && !ia.length && r.ms.via === 'sin IA', '2 · la charla de prueba, sin IA');
ok(guardados.length === 2 && guardados.every(g => g.canal === 'calle'), '2 · y queda en el Chat con Alma (canal calle)');
inst = { texto: '**Hoy** llegan 2: Ana al 301 y Luis al 1104.', tipo: 'operacion' }; guardados = [];
r = llamar({ texto: '¿Quién llega hoy?' });
ok(r.hablar === 'Hoy llegan 2: Ana al 301 y Luis al 1104.' && !ia.length && r.ms.via === 'instantánea', '2 · una pregunta instantánea, sin IA y sin markdown');
inst = null;

/* 3. El modelo rápido */
guardados = []; ia = []; respuestaIA = texto('Claro: te decía que hoy llegan dos huéspedes, Ana y Luis. ¿Quieres algo más? Puedo revisar la limpieza también y la agenda de mañana con todo el detalle que necesites para planear.');
r = llamar({ texto: 'Perdón, ¿me repites?' });
ok(r.ok && r.hablar && r.ms.via === 'rapida', '3 · contesta el modelo rápido');
ok(ia[0].modelo === R('rapidoModelo_()') && ia[0].sys.length < 3000 && ia[0].sys.indexOf('fuente única') >= 0, '3 · con el modelo rápido y un prompt corto (' + ia[0].sys.length + ' caracteres)');
ok(ia[0].tools.indexOf('enviar_whatsapp') < 0 && ia[0].tools.indexOf('buscar_reservas') >= 0 && ia[0].tools.indexOf('pasar_al_completo') >= 0, '3 · solo herramientas de leer (y pasar_al_completo)');
ok(r.hablar.split(/\s+/).length <= 40, '3 · la frase sale corta (' + r.hablar.split(/\s+/).length + ' palabras)');
ok(ia[0].msgs.some(m => m.role === 'assistant') && ia[0].msgs.some(m => m.content === 'Perdón, ¿me repites?') && ia[0].msgs[0].content === '¿Quién llega hoy?', '3 · ve la conversación reciente');
ok(guardados.length === 2, '3 · lo que contestó queda en el chat');
respuestaIA = n => n === 1 ? { content: [{ type: 'tool_use', id: 'a', name: 'buscar_reservas', input: {} }], stop_reason: 'tool_use' } : texto('Llega Ana a las tres.');
ia = []; r = llamar({ texto: '¿A qué hora llega Ana?' });
ok(r.hablar === 'Llega Ana a las tres.' && ia.length === 2, '3 · puede leer y contestar en dos vueltas');
for (const [que, resp] of [['pidió el completo', { content: [{ type: 'tool_use', id: 'b', name: 'pasar_al_completo', input: {} }] }], ['dijo que lo hizo', texto('Listo, ya le escribí.')], ['no sabe', texto('No lo sé.')], ['no tiene cómo', texto('No tengo cómo verlo.')], ['otra herramienta', { content: [{ type: 'tool_use', id: 'c', name: 'enviar_whatsapp', input: {} }] }]]) {
  guardados = []; respuestaIA = resp; r = llamar({ texto: '¿Qué opinas del precio?' });
  ok(r.ok && r.pasar && r.puente && !guardados.length, '3 · ' + que + ': pasa a la secretaria con un puente y no guarda nada');
}
ia = []; r = llamar({ texto: 'Escríbele a Flor que ya voy' });
ok(r.pasar && !ia.length && R('FLUIDA_PUENTES_.hacer').indexOf(r.puente) >= 0, '3 · pedir hacer algo pasa sin gastar IA, con un puente de hacer («' + r.puente + '»)');
mem.FLUIDA_ON = '0'; ia = []; r = llamar({ texto: '¿Cómo estás?' }); delete mem.FLUIDA_ON;
ok(r.pasar && !ia.length, '3 · FLUIDA_ON = 0 lo apaga (todo a la acción calle)');

/* 4. El puente */
const p1 = R('fluidaPuente_("leer", 3, "")'), p2 = R('fluidaPuente_("leer", 3, ' + JSON.stringify(p1) + ')');
ok(p1 !== p2 && R('FLUIDA_PUENTES_.leer').indexOf(p2) >= 0, '4 · nunca el mismo puente dos veces seguidas');
ok(R('FLUIDA_PUENTES_.hacer.concat(FLUIDA_PUENTES_.leer)').every(p => p.split(' ').length <= 6 && !/voz local|cr[eé]dito|elevenlabs/i.test(p)), '4 · puentes cortos, sin hablar de la voz ni de créditos');

/* 5. Pensar antes */
guardados = []; respuestaIA = texto('Hoy llegan dos.');
r = llamar({ texto: '¿Cuántos llegan hoy?', especulativo: true });
ok(r.hablar === 'Hoy llegan dos.' && !guardados.length, '5 · en especulativo contesta y no guarda nada');
ia = []; r = llamar({ guardar: { texto: '¿Cuántos llegan hoy?', hablar: 'Hoy llegan dos.' } });
ok(r.guardado && guardados.length === 2 && !ia.length, '5 · si la app la usó, guardar solo la deja en el chat (sin IA)');
ok(llamar({ texto: 'hola' }) && R('calleRapida_({ email: "otro" }, { texto: "hola" })').error === 'session', '5 · sin sesión, nada');

/* 6. Los tiempos */
ctx.__t = { evento: 'turno', modo: 'llamada', tramos: { dictado: 0.43, rapida: 1.21, sintesis: 0.3, total: 1.96, via: 'rapida', texto: 'no va' } };
ok(R('vozLocalApi_({ email: "juan@x" }, __t)').ok, '6 · el evento turno se anota');
const tiempos = JSON.parse(mem.VOZ_LOCAL_TIEMPOS || '[]');
ok(tiempos.length === 1 && tiempos[0].total === 2 && tiempos[0].dictado === 0.4 && !('texto' in tiempos[0]) && !mem.VOZ_LOCAL_REGISTRO, '6 · cada tramo en segundos, sin textos, aparte del registro de entradas');
ctx.__t = { evento: 'turno', tramos: { rapida: 1, completo: 9, total: 10.5 } }; R('vozLocalApi_({ email: "juan@x" }, __t)');
const res = R('vozLocalTiemposResumen_(' + mem.VOZ_LOCAL_TIEMPOS + ')');
ok(res.turnos === 2 && res.en_meta === 1, '6 · el resumen cuenta cuántos turnos cumplieron la meta (≤ 2 s; ≤ 4 s con la secretaria)');

/* 7. El cableado */
const cod = leer('Código.js'), cupo = leer('cupo.js');
ok(/case 'calleRapida': return json_\(calleRapida_\(ses, body\)\)/.test(cod), '7 · la acción calleRapida en el Hub (con sesión)');
ok(/calleVoz calleRapida/.test(cupo), '7 · cuenta como voz en el cupo (no se pausa)');
ok(/case 'voz_local':[^\n]*tiempos:[^\n]*vozLocalTiemposResumen_/.test(cod), '7 · el robot voz_local trae los tiempos y su resumen');

process.exit(fallo);
