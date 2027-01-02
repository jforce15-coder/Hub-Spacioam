/* Voz local fluida (apps-script/vozfluida.js; Juan, 24-nov-2026: «después de que hablo se escucha el typing y tardan
   muchísimo en responder»). Con dobles de Google, de la IA y del chat (sin internet). Revisa:
   1. por dónde va cada pedido: charla y preguntas al modelo rápido; hacer, fotos, Claudio y la Guía a la secretaria;
   2. la charla de prueba y las preguntas instantáneas contestan sin IA, y quedan en el chat;
   3. el modelo rápido contesta con un prompt corto (no el de ~40 000 caracteres), solo herramientas de leer, y su frase
      sale corta; si pide el completo, dice que lo hizo o no sabe, pasa con un puente y no guarda nada;
   4. el puente: corto, del tipo del pedido y nunca el mismo que el anterior;
   5. pensar antes (Duplex A): en especulativo no se guarda nada; con guardar, solo se guarda;
   6. el tiempo de cada tramo de cada turno (vozLocal, evento turno) sin textos, con su resumen;
   7. el cableado: la acción en el Hub, en el cupo de la voz y el robot voz_local con los tiempos;
   8. la compuerta de la voz híbrida (30-nov-2026): navegación, «¿te contestó?», «ya se hizo» y «muéstrame los pendientes»
      van por su camino; lo simple lo contesta ella con la Ficha de la llamada; en la compuerta, lo dicho antes en esa
      llamada y nada que mueva La lista;
   9. la segunda ronda de la compuerta (30-nov): sin pensar y con el system en caché (lo fijo antes del corte, la hora
      después), los próximos días con su día de la semana, la despedida sin IA, el pasar_al_completo de la voz, no decir
      una herramienta escrita, y el reloj de la compuerta por pregunta;
  10. la tercera ronda (30-nov): «ocho o nueve, ¿qué día cae?» (la forma real de p11) con el mes del que se hablaba; aclarar
      y la ayuda del audio los contesta ella (p12, p13); a «¿te contestó?» nunca un sí suelto (p10); nada a medias (p07);
      el motivo de pasar queda en «por».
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
const GUIA_RX = eval(/var GUIA_PIDE_RX_ = (\/.*\/i);/.exec(leer('guia.js'))[1]);   // la regla real de la Guía de camino
ctx.guiaPideCamino_ = t => GUIA_RX.test(t);
['telefonobusca.js', 'rapido.js', 'solicitudtipo.js', 'calle.js', 'vozsecretaria.js', 'vozfluida.js', 'vozlocal.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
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

/* 8. La compuerta de la voz híbrida (30-nov-2026): las 3 peores y el patrón «pasa a la secretaria» en lo simple */
ok(dec('Activar navegación hacia el Parque Central.') === 'completo' && dec('Activa la navegación') === 'completo' && dec('Navega al aeropuerto') === 'completo', '8 · p17: «activar navegación hacia…» abre la Guía de camino (antes iba al modelo rápido y no la abría)');
ok(dec('¿Cuál es la ruta de hoy?') === 'rapida' && dec('¿Qué ruta tiene Sucely hoy?') === 'rapida', '8 · la ruta de limpieza sigue siendo una pregunta (no la Guía)');
ok(dec('No lo sé, dime tú, ¿te contestó?') === 'rapida' && dec('¿Ya le mandaron el código a Ana?') === 'rapida' && dec('¿Quién canceló la del 301?') === 'rapida', '8 · p10: un verbo de hacer en pasado dentro de una pregunta es leer (antes «contestó» lo mandaba a hacer)');
ok(dec('Contesta el mensaje de Ana') === 'hacer' && dec('Ana ya contestó, mándale el código') === 'hacer' && dec('Gabriel contestó') === 'hacer', '8 · sin pregunta, o con un verbo de hacer de verdad, sigue siendo hacer (en la duda, la secretaria)');
ok(dec('Alma, los pagos de la planilla ya se hicieron. Esos ya están, ya están listos.') === 'hacer' && dec('Eso ya se hizo.') === 'hacer' && dec('Ya pagué la luz') === 'hacer', '8 · p16: Juan avisa que algo ya pasó: va a la secretaria a anotarlo (antes el modelo rápido)');
ok(dec('¿Ya están listos los pagos?') === 'rapida' && dec('¿Ya se hizo la limpieza del 301?') === 'rapida', '8 · preguntar si algo ya pasó sigue siendo leer');
ok(dec('Eh, muéstrame los pendientes.') === 'rapida' && dec('Muéstrame las fotos del 301') === 'completo' && dec('Enséñame el video de la entrada') === 'completo', '8 · «muéstrame los pendientes» es leer (antes iba como fotos); fotos y videos siguen por la acción calle');
ia = []; r = llamar({ texto: 'Eso ya se hizo.' });
ok(r.pasar && !ia.length && R('FLUIDA_PUENTES_.hacer').indexOf(r.puente) >= 0, '8 · el aviso pasa sin gastar IA, con un puente de los fijos («' + r.puente + '»: la app los guarda con la voz de Alma)');
/* La Ficha de la llamada: la guarda el inicio de la llamada (vozInicio_) y el modelo rápido la lee de la caché */
const cache = {};
ctx.CacheService = { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) };
Object.assign(ctx.Utilities, { base64EncodeWebSafe: x => 'h' + String(x).length, computeDigest: (a, t) => String(t), DigestAlgorithm: { MD5: 'md5' } });
let armadas = 0;
ctx.jornadaFicha_ = () => { armadas++; return { texto: '\n\nCONVERSACIÓN DEL DÍA: Tienes 3 pendientes; el primero es la llegada temprano del 1104.' }; };
ctx.amanoFicha_ = () => '';
ia = []; respuestaIA = texto('Tienes tres pendientes; el primero es la llegada temprano del 1104.');
r = llamar({ texto: 'El listado de pendientes', especulativo: true });
ok(r.hablar && !/FICHA DE LA LLAMADA \(la preparó/.test(ia[0].sys) && !armadas, '8 · sin la ficha en la caché, un turno real no la arma (no lee hojas en el turno)');
R('fluidaFichaGuardar_({ email: "juan@x" }, "\\n\\nCONVERSACIÓN DEL DÍA: Tienes 3 pendientes; el primero es la llegada temprano del 1104.")');
ia = []; r = llamar({ texto: 'Muéstrame los pendientes' });
ok(r.hablar && ia.length === 1 && /FICHA DE LA LLAMADA \(la preparó[\s\S]*3 pendientes/.test(ia[0].sys) && /sin herramientas/.test(ia[0].sys) && r.ms.via === 'rapida', '8 · con la Ficha de la llamada, «muéstrame los pendientes» lo contesta ella en una vuelta (antes pasaba a la secretaria)');
ok(ia[0].sys.length < 3000 + R('FLUIDA_FICHA_MAX_'), '8 · el prompt sigue corto con la ficha (' + ia[0].sys.length + ' caracteres)');
/* En la compuerta: lo dicho antes en ESA llamada (no el chat de hoy), la ficha armada si falta y nada que mueva La lista */
Object.keys(cache).filter(k => /^ffi_/.test(k)).forEach(k => delete cache[k]); ia = []; let instO = 'sin llamar';
ctx.instResponder_ = (a, t, c, o) => { instO = o; return null; };
respuestaIA = texto('Sí: el 301 queda libre esta noche y mañana.');
const hist = [{ de: 'yo', texto: '¿Qué hay libre hoy en el edificio A?' }, { de: 'alma', texto: 'Hoy quedan libres el 301 y el 1004.' }];
r = llamar({ texto: '¿Hay alguno de esos para una noche, entrando hoy?', especulativo: true, compuerta: true, historia: hist });
ok(r.hablar && ia[0].msgs[0].content === hist[0].texto && ia[0].msgs.some(m => m.role === 'assistant' && m.content === hist[1].texto) && !ia[0].msgs.some(m => m.content === '¿Quién llega hoy?'), '8 · compuerta: la cascada ve lo que se dijo antes en esa llamada, no el chat de hoy');
ok(armadas === 1 && /FICHA DE LA LLAMADA \(la preparó/.test(ia[0].sys), '8 · compuerta: si la ficha no está en la caché, la arma (como la tendría la llamada real)');
ok(instO && instO.soloLeer === true, '8 · compuerta: las instantáneas corren en solo leer (La lista no se mueve)');
ia = []; r = llamar({ texto: '¿Y alguno de esos?', historia: hist });
ok(ia[0].msgs[0].content === '¿Quién llega hoy?', '8 · fuera de especulativo la historia que manda la app no cuenta: el Chat con Alma de siempre');
ctx.instResponder_ = () => inst;

/* 9. La segunda ronda de la compuerta (30-nov-2026): «pasa: tiempo», max_tokens, p08, p12 y p20 */
ia = []; respuestaIA = texto('El 8 cae martes.');
r = llamar({ texto: '¿Qué día de la semana cae el 8?' });
const o9 = ia[0].opc, s9 = ia[0].sys, corte = R('FLUIDA_CORTE_');
ok(o9.sinPensar === true && o9.corte === corte && ia[0].tools.indexOf('pasar_al_completo') >= 0, '9 · sin pensar (le costaba de 0,5 a 3 s por turno) y con el corte de la caché');
ok(s9.indexOf(corte) > s9.indexOf('ADMINISTRADOR:') && s9.indexOf('HOY:') > s9.indexOf(corte) && s9.indexOf('FICHA DE LA LLAMADA (la preparó') < s9.indexOf(corte), '9 · lo fijo (prompt, quién habla, ficha) antes del corte; la hora y A la mano después (la caché sí sirve)');
mem.VOZ_RAPIDO_PENSAR = '1'; ia = []; llamar({ texto: '¿Qué día cae el 9?' }); delete mem.VOZ_RAPIDO_PENSAR;
ok(ia[0].opc.sinPensar === false, '9 · VOZ_RAPIDO_PENSAR = 1 lo vuelve a dejar pensar, sin un PR');
const d9 = R('fluidaDias_("2026-11-30")');
ok(/^LOS PRÓXIMOS DÍAS: hoy lunes 30 de noviembre, mañana martes 1 de diciembre,/.test(d9) && /martes 8 de diciembre/.test(d9) && /domingo 20 de diciembre\.$/.test(d9), '9 · p11: los próximos 21 días con su día de la semana (sin pensar ni calcular)');
const cuerpoTools = (leer('vozfluida.js').match(/function fluidaModelo_[\s\S]*?\n\}/) || [''])[0];
ok(/FLUIDA_MAX_TOKENS_/.test(cuerpoTools) && R('FLUIDA_MAX_TOKENS_') >= 1024, '9 · p11: con tokens de sobra (antes 600 y se acababan pensando)');
ok(!/seguridad|no est[aá]s segura/.test(R('FLUIDA_PASAR_.description') + R('FLUIDA_SISTEMA_')) && /otro tema/.test(R('FLUIDA_SISTEMA_')) && /inventes/.test(R('FLUIDA_SISTEMA_')) && /despídete/.test(R('FLUIDA_SISTEMA_')),
   '9 · el prompt: contesta con lo que tiene, despídete si se despide, nunca un dato de otro tema ni inventado (p08); sin «si no estás segura, pasa»');
for (const t of ['Vale, gracias.', 'No, de momento no, gracias.', 'No, muchas gracias', 'Ok, gracias, hasta luego']) {
  ia = []; guardados = []; r = llamar({ texto: t });
  ok(r.hablar && R('FLUIDA_DESPEDIDAS_').indexOf(r.hablar) >= 0 && !ia.length && r.ms.via === 'despedida' && guardados.length === 2, '9 · p18-p20: «' + t + '» se despide sin IA y nunca va a la secretaria');
}
ok(R('fluidaDespedida_("Vale, gracias", "¿Quieres que se lo mande a Flor?", 1)') === '' && R('fluidaDespedida_("No, gracias", "¿Quieres que se lo mande a Flor?", 1)') !== '', '9 · si Alma acaba de proponer hacer algo, «vale, gracias» puede ser un sí: no se despide (un «no, gracias» sí)');
ok(R('fluidaDespedida_("Gracias, ¿y quién llega mañana?", "", 1)') === '' && R('fluidaDespedida_("Sí, gracias", "", 1)') === '' && R('fluidaDespedida_("Vale", "", 1)') === '', '9 · un gracias con otra pregunta, un «sí, gracias» o un «vale» solo no son despedida');
ok(R('fluidaFecha_("¿Qué día cae el ocho o el nueve?", "2026-11-30")') === 'El 8 cae en martes y el 9, miércoles.' && R('fluidaFecha_("que dia cae el 1", "2026-11-30")') === 'El 1 cae en martes (mañana).' && R('fluidaFecha_("¿Qué día es el treinta y uno?", "2026-11-30")') === 'El 31 cae en jueves.', '9 · «¿qué día cae el ocho o el nueve?» se contesta exacto y sin IA (p11 de la compuerta)');
ok(R('fluidaFecha_("qué día llega Ana", "2026-11-30")') === '' && R('fluidaFecha_("qué día es el 40", "2026-11-30")') === '', '9 · con un nombre o un número imposible no contesta (sigue el camino normal)');
ia = []; respuestaIA = texto('Claro, me refiero a las dos facturas de octubre que mencionaste.');
r = llamar({ texto: '¿Te refieres a las facturas de octubre?', especulativo: true, historia: [{ de: 'alma', texto: 'Faltan las facturas de octubre.' }] });
ok(r.hablar && ia.length === 1, '9 · p12: una aclaración de lo que se acaba de decir la contesta ella');
ok(R('fluidaRespuesta_("<thinking>no</thinking> Hola")') === '' && R('fluidaRespuesta_("pasar_al_completo({})")') === '' && R('fluidaRespuesta_("buscar_reservas(texto: Ana)")') === '' && R('fluidaRespuesta_("Hoy llegan dos.")') === 'Hoy llegan dos.',
   '9 · sin pensar, si escribe una herramienta o una etiqueta en el texto, eso no se dice (pasa)');
/* El system en dos bloques (agente.js): la marca de caché solo en lo fijo */
const ag = leer('agente.js'), fnSys = ag.match(/function claudeSystem_\([\s\S]*?\n\}/)[0];
const cx = vm.createContext({ AG_CORTE_CACHE_: '\n\n═══ ESTE TURNO ═══', promptJson_: t => 'J' + t, String }); vm.runInContext(fnSys, cx);
const bl = vm.runInContext('claudeSystem_("FIJO" + ' + JSON.stringify(corte) + ' + "HOY: 9:00", ' + JSON.stringify(corte) + ')', cx);
ok(bl.length === 2 && bl[0].text === 'FIJO' && bl[0].cache_control && bl[1].text === 'HOY: 9:00' && !bl[1].cache_control, '9 · claudeSystem_ con corte: lo fijo con la marca de caché, lo del turno aparte, texto tal cual');
ok(vm.runInContext('claudeSystem_("solo")', cx)[0].cache_control && /if \(opc\.sinPensar\) cuerpo\.thinking = \{ type: 'disabled' \}/.test(ag), '9 · sin corte, como siempre; sinPensar pone thinking disabled');
/* La compuerta: el reloj de la respuesta rápida empieza con cada pregunta */
ok(/PETICION_T0_ = Date\.now\(\); r = calleRapida_\(/.test(leer('vozhibrida.js')), '9 · compuerta: el reloj empieza con cada pregunta (antes contaba desde el inicio del lote y todo salía «pasa: tiempo»)');

/* 10. La tercera ronda de la compuerta (30-nov-2026): p07, p10, p11, p12 y p13 */
const F = (p, u) => R('fluidaFecha_(' + JSON.stringify(p) + ', "2026-11-30", ' + JSON.stringify(u || '') + ')');
const NOV = 'Perfecto, entonces confirmamos llegar el cuatro de noviembre y regresar el ocho o nueve.';
ok(F('Ocho o nueve, ¿qué, qué día cae?', NOV) === 'El 8 de noviembre cayó en domingo y el 9, lunes.' && F('Ocho o nueve, ¿qué, qué día cae?') === 'El 8 cae en martes y el 9, miércoles.' && F('¿Y el nueve qué día es?') === 'El 9 cae en miércoles.',
   '10 · p11: la forma real («ocho o nueve, ¿qué día cae?», los días antes) y el mes del que hablaba Alma (antes el modelo dijo «sábado»: era domingo)');
ok(F('qué día cae el 8 de enero') === 'El 8 de enero cae en viernes.' && F('¿Qué día caen el 8 y el 9 de diciembre?', NOV) === 'El 8 de diciembre cae en martes y el 9, miércoles.' && F('¿Qué día cae el 29?', 'Llegan el 29 de noviembre y salen el 2 de diciembre.') === 'El 29 cae en martes.',
   '10 · el mes de la pregunta manda; si Alma nombró dos meses, la fecha más cercana desde hoy');
ok(['¿Qué día es el pendiente de Marcela?', '¿Cuál es el pendiente del día 8?', 'Alma, ¿qué día cae?', '¿Qué día es hoy?', 'El 31 de noviembre qué día cae', 'ocho de noviembre o nueve de diciembre que dia cae', '¿Qué día llega el huésped del 301?'].every(p => F(p, NOV) === ''),
   '10 · p11: no atrapa preguntas de otra cosa (un pendiente, una llegada, hoy, una fecha que no existe, dos meses)');
const fmtAntes = ctx.Utilities.formatDate; ctx.Utilities.formatDate = (d, tz, f) => f === 'yyyy-MM-dd' ? '2026-11-30' : 'martes 24 nov 2026, 09:00';
ia = []; r = llamar({ texto: 'Ocho o nueve, ¿qué, qué día cae?', especulativo: true, compuerta: true, historia: [{ de: 'yo', texto: 'No, esas fechas están bien.' }, { de: 'alma', texto: NOV }] });
ctx.Utilities.formatDate = fmtAntes;
ok(r.hablar === 'El 8 de noviembre cayó en domingo y el 9, lunes.' && !ia.length && r.ms.via === 'fecha', '10 · p11 en la cascada: sin IA, con lo que se dijo antes en esa llamada');
ok(R('fluidaSoloContesta_("Con facturas me refiero a las facturas que tenemos que emitir, ¿verdad?")') === 'aclara' && R('fluidaSoloContesta_("Alma, ¿por qué el audio no se está reproduciendo en mis auriculares?")') === 'ayuda' &&
   ['O sea, ¿cuántos libres hay?', '¿Cómo va todo?', '¿Cómo vamos con el 301?', 'Me refiero a mañana', '¿Quién llega hoy?'].every(p => R('fluidaSoloContesta_(' + JSON.stringify(p) + ')') === ''), '10 · p12 y p13: aclarar y la ayuda del audio se reconocen; lo demás no');
ia = []; respuestaIA = texto('Sí, las que tenemos que emitir.');
r = llamar({ texto: 'Con facturas me refiero a las facturas que tenemos que emitir, ¿verdad?', especulativo: true, historia: [{ de: 'yo', texto: 'Mándame por WhatsApp el listado de facturas pendientes.' }, { de: 'alma', texto: 'Dame un momento, reviso las facturas pendientes.' }] });
ok(r.hablar === 'Sí, las que tenemos que emitir.' && ia[0].tools.indexOf('pasar_al_completo') < 0 && ia[0].sys.indexOf('ESTE TURNO: confirma o aclara') > ia[0].sys.indexOf(R('FLUIDA_CORTE_')), '10 · p12: la aclaración la contesta ella; sin pasar_al_completo y la indicación fuera de la caché');
ia = []; respuestaIA = texto('Revisa en el centro de control a dónde sale el audio y elige tus audífonos.');
r = llamar({ texto: 'Alma, ¿por qué el audio no se está reproduciendo en mis auriculares?', especulativo: true });
ok(r.hablar && ia[0].tools.indexOf('pasar_al_completo') < 0 && /ESTE TURNO: pregunta cómo usar/.test(ia[0].sys), '10 · p13: la ayuda del audio la contesta ella con un consejo práctico');
ia = []; respuestaIA = texto('No lo sé.'); r = llamar({ texto: 'Con facturas me refiero a las de octubre, ¿verdad?', especulativo: true });
ok(r.pasar, '10 · aun sin pasar_al_completo, si no sabe, pasa igual (fluidaRespuesta_)');
ia = []; respuestaIA = texto('Hoy llegan dos.'); llamar({ texto: '¿Cuántos llegan hoy?', especulativo: true });
ok(ia[0].tools.indexOf('pasar_al_completo') >= 0 && !/ESTE TURNO: (confirma|pregunta cómo)/.test(ia[0].sys), '10 · lo demás sigue con pasar_al_completo');
for (const [t, sale] of [['Sí, Gabriel está en la lista. Su reserva es en el 703. Espera tu sí.', false], ['No, todavía no ha respondido; vio el mensaje de las nueve.', true], ['Sí, contestó que llega a las tres.', true]]) {
  respuestaIA = texto(t); r = llamar({ texto: 'No lo sé, dime tú, ¿te contestó?', especulativo: true });
  ok(!!r.hablar === sale, '10 · p10: a «¿te contestó?» «' + t.slice(0, 40) + '…» ' + (sale ? 'se dice (dice claro si respondió)' : 'no se dice: un sí suelto, pasa'));
}
for (const t of ['Con Gabriel, espera tu sí y llega hoy o mañana. No veo más detalle. ¿Quieres que lo revise con calma?', 'Llega mañana. No tengo aquí el texto exacto de su respuesta.']) {
  respuestaIA = texto(t); r = llamar({ texto: 'Eh, ¿qué tenemos pendiente con él?', especulativo: true });
  ok(r.pasar, '10 · p07: contado a medias («' + t.slice(-40) + '») no se dice: pasa');
}
respuestaIA = { content: [{ type: 'tool_use', id: 'm', name: 'pasar_al_completo', input: { motivo: 'hay que buscar el mensaje' } }], stop_reason: 'tool_use' };
r = llamar({ texto: '¿Qué opinas del precio?', especulativo: true });
ok(r.pasar && r.ms.via === 'pasa: pidió el completo: hay que buscar el mensaje', '10 · el motivo de pasar queda en «por» (la compuerta y voz_traza muestran por qué)');
const S10 = R('FLUIDA_SISTEMA_'), P10 = R('FLUIDA_PASAR_.description');
ok(/aclara/.test(S10) && /audífonos/.test(S10) && /nunca empieces con un sí o un no suelto/.test(S10) && /varias partes/.test(S10) && /confirmar o aclarar/.test(P10) && /audio/.test(P10), '10 · el prompt corto y pasar_al_completo dicen lo mismo (aclarar, audio, ¿te contestó?, todas las partes)');

process.exit(fallo);
