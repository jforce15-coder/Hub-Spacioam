/* Voz híbrida (apps-script/vozhibrida.js; Juan eligió «Híbrida B», 24-nov-2026; #1012). Con dobles de Google, de
   ElevenLabs y de la IA (sin internet, sin gastar créditos). Revisa:
   1. el interruptor: apagado de fábrica; principal, todos, nunca; el ajuste de cada quien; sin créditos, nunca;
   2. la voz de Alma por frases: la respuesta rápida y la acción calle traen su audio (PCM 24 kHz) solo con voz_hibrida;
      en especulativo no se gasta; sin permiso, la app deja de pedirla (vozPausa); las letras se cuentan, la caché no;
   3. medir por día: turnos, primera palabra, interrupciones, llamadas y despedidas de la app; una llamada del agente
      (créditos, LLM, voz, letras, primera palabra, despedidas) y su fila por canal;
   4. comparar: la base es el agente ANTES del cambio; el ahorro y su serie acumulada; los totales por modelo;
   5. el reporte: HTML autocontenido con gráficas SVG, la marca del cambio y sin nada que llame a la red;
   6. la compuerta: el tope de 25 000 créditos no se puede subir; antes del 30-nov solo en prueba (sin voz);
   7. el cableado: acciones, robots, el cierre diario en aprender, el cupo, la ficha, la tarjeta, el aviso y el reporte.
   node .github/voz-hibrida.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

let mem = { ELEVENLABS_KEY: 'x' }, tts = [], ttsFalla = null, cacheHit = false, ia = [], respuestaIA = null, hoy = '2026-11-24';
const ctx = vm.createContext({ console: { log() {}, error() {}, warn() {} }, JSON, Math, Date, String, Number, Object, Array, RegExp, isNaN, isFinite, encodeURIComponent });
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; } }) };
ctx.CacheService = { getScriptCache: () => ({ get: () => null, put() {}, remove() {}, getAll: () => ({}), putAll() {} }) };
ctx.LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock() {}, hasLock: () => false }) };
ctx.conCandado_ = fn => fn();
ctx.Utilities = { formatDate: (d, tz, f) => f === 'yyyy-MM-dd' ? hoy : 'martes 24 nov 2026, 09:00', base64EncodeWebSafe: s => 'k', computeDigest: () => [1, 2], DigestAlgorithm: {}, Charset: {}, getUuid: () => 'u-u', sleep() {} };
ctx.CFG = { TZ: 'America/Guatemala', HUB_URL: 'https://hub.x' };
ctx.ahora_ = () => new Date();
const JUAN = { email: 'juan@x', nombre: 'Juan', principal: true }, ANA = { email: 'ana@x', nombre: 'Ana', principal: false };
ctx.chatSesAdm_ = s => (s && s.email === 'juan@x' ? JUAN : s && s.email === 'ana@x' ? ANA : null);
ctx.vozWebAdmin_ = ctx.chatSesAdm_;
ctx.esAdminPrincipal_ = a => !!(a && a.principal);
ctx.opGuardar_ = () => ({ id: 'x' });
ctx.opFilas_ = () => [];
ctx.instResponder_ = () => null; ctx.instUsada_ = () => {}; ctx.amanoBloque_ = () => ''; ctx.almaIdentidad_ = () => 'Alma.'; ctx.epiSnap_ = () => ({});
ctx.escalarNoPudo_ = () => '';
ctx.agHerramientas_ = () => ['buscar_reservas'].map(n => ({ name: n, input_schema: {} }));
ctx.agEjecutar_ = () => ({ ok: true });
ctx.claudeTools_ = (modelo, sys, msgs) => { ia.push(msgs); return respuestaIA; };
ctx.guiaPideCamino_ = () => false;
ctx.vozSinNotas_ = t => t;
ctx.vozVozId_ = () => 'vozAlma';
ctx.vozCaidaAnotar_ = () => {};
ctx.uf_ = (url, o) => {
  if (/text-to-speech/.test(url)) {
    tts.push({ url, body: JSON.parse(o.payload) });
    if (ttsFalla) return { getResponseCode: () => ttsFalla, getContentText: () => '{"detail":{"status":"quota_exceeded"}}', getBlob: () => ({ getBytes: () => [] }) };
    return { getResponseCode: () => 200, getBlob: () => ({ getBytes: () => [1, 2, 3, 4] }) };
  }
  return { getResponseCode: () => 404, getContentText: () => '{}' };
};
ctx.Utilities.base64Encode = () => 'QVVESU8=';
['telefonobusca.js', 'rapido.js', 'solicitudtipo.js', 'calle.js', 'vozsecretaria.js', 'vozfluida.js', 'vozlocal.js', 'vozhibrida.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
const R = c => vm.runInContext(c, ctx);
ctx.vozLocalSinEleven_ = () => !!mem.__sinCreditos;
const calleAudioReal = ctx.calleAudio_;
ctx.calleAudio_ = function (t, t0, o) { if (cacheHit) { R('CALLE_VOZ_CACHE_ = true; CALLE_VOZ_MOTIVO_ = ""; CALLE_VOZ_PAUSA_ = false'); return 'CACHE'; } return calleAudioReal(t, t0, o); };
R('calleAudio_ = this.calleAudio_');
const dec = o => { ctx.__o = o; return R('vozHibridaDecide_(__o)'); };

/* 1. El interruptor */
ok(R('vozHibridaGlobal_("")') === 'no' && R('vozHibridaGlobal_()') === 'no', '1 · apagada de fábrica (sin VOZ_HIBRIDA_ON)');
ok(R('vozHibridaGlobal_("principal")') === 'principal' && R('vozHibridaGlobal_("1")') === 'todos' && R('vozHibridaGlobal_("nunca")') === 'nunca', '1 · principal · todos · nunca');
ok(!dec({ global: 'no', admin: true, principal: true }).on && dec({ global: 'no', admin: true, principal: true, usuario: 'on' }).on, '1 · apagada para todos, pero Juan la enciende a mano en Ajustes');
ok(dec({ global: 'principal', admin: true, principal: true }).on && !dec({ global: 'principal', admin: true, principal: false }).on, '1 · «principal»: solo el administrador principal');
ok(dec({ global: 'todos', admin: true }).on && !dec({ global: 'todos', admin: true, usuario: 'off' }).on, '1 · «todos», salvo quien la apaga en Ajustes');
ok(!dec({ global: 'nunca', admin: true, principal: true, usuario: 'on' }).on, '1 · «nunca» la apaga también a mano (volver al agente al instante)');
ok(!dec({ global: 'todos', admin: true, eleven: false, usuario: 'on' }).on, '1 · sin créditos de ElevenLabs, nunca (habla la voz local)');
ok(!dec({ global: 'todos', admin: false }).on, '1 · solo administradores');
let f = R('vozHibridaFicha_({ principal: true }, true)');
ok(f.on === false && f.permitida === true && f.hz === 24000 && f.desde === '2026-11-30', '1 · la ficha: apagada en auto, se puede encender a mano, 24 kHz, desde el 30-nov');
mem.VOZ_HIBRIDA_ON = 'principal'; f = R('vozHibridaFicha_({ principal: true }, true)');
ok(f.on === true && /principal/.test(f.por), '1 · con VOZ_HIBRIDA_ON = principal, la ficha de Juan la trae encendida');

/* 2. La voz de Alma por frases */
const rapida = b => { ctx.__b = b; return R('calleRapida_({ email: "juan@x" }, __b)'); };
tts = []; respuestaIA = { content: [{ type: 'text', text: 'Hoy llegan dos.' }], stop_reason: 'end_turn' };
let r = rapida({ texto: '¿Cuántos llegan hoy?' });
ok(r.hablar && !r.audio && !tts.length, '2 · sin voz_hibrida no se pide la voz (la voz local de siempre)');
r = rapida({ texto: '¿Cuántos llegan hoy?', voz_hibrida: true });
ok(r.audio === 'QVVESU8=' && r.hz === 24000 && tts.length === 1, '2 · con voz_hibrida la respuesta rápida trae su audio');
ok(/pcm_24000/.test(tts[0].url) && /vozAlma/.test(tts[0].url) && tts[0].body.model_id === 'eleven_flash_v2_5', '2 · con la voz de Alma, el modelo rápido y PCM 24 kHz');
tts = []; r = rapida({ texto: '¿Cuántos llegan hoy?', voz_hibrida: true, especulativo: true });
ok(r.hablar && !r.audio && !tts.length, '2 · pensar antes (especulativo) no gasta voz');
let m = JSON.parse(mem.VOZ_MED)[hoy].hibrida;
ok(m.letras === 'Hoy llegan dos.'.length && m.frases === 1, '2 · cuenta las letras que dijo (' + m.letras + ')');
cacheHit = true; rapida({ texto: '¿Cuántos llegan hoy?', voz_hibrida: true }); cacheHit = false;
m = JSON.parse(mem.VOZ_MED)[hoy].hibrida;
ok(m.letras === 15 && m.cache === 1, '2 · lo que sale de la caché no cuenta como letras');
ctx.__b = { frases: ['Un momento.', 'Dame un segundo.', ''] }; tts = [];
r = R('vozHibridaApi_({ email: "juan@x" }, __b)');
ok(r.ok && r.frases.length === 2 && r.frases.every(x => x.audio) && r.hz === 24000, '2 · vozHibrida: las frases fijas con su audio (para guardarlas en la app)');
ctx.__b = { frases: ['Hola'] }; ok(R('vozHibridaApi_({ email: "otro" }, __b)').error === 'session', '2 · sin sesión, nada');
mem.__sinCreditos = '1'; tts = []; r = R('vozHibridaApi_({ email: "juan@x" }, __b)'); ctx.__o = { hablar: 'Hola' }; const pu = R('vozHibridaPoner_({ principal: true }, __o, 0)'); delete mem.__sinCreditos;
ok(!r.ok && r.pausa && !tts.length && pu.vozPausa && !pu.audio, '2 · sin créditos no llama a ElevenLabs y la app deja de pedirla (vozPausa)');
ttsFalla = 402; tts = []; ctx.__o = { hablar: 'Hola de nuevo' }; const pf = R('vozHibridaPoner_({ principal: true }, __o, 0)'); ttsFalla = null;
ok(!pf.audio && pf.vozPausa && /créditos/.test(pf.vozMotivo), '2 · si ElevenLabs dice que no hay créditos: sin audio, con motivo y pausa (la frase va en voz local)');
ok(JSON.parse(mem.VOZ_MED)[hoy].hibrida.fallas >= 1, '2 · la falla se cuenta');

/* 3. Medir por día */
mem.VOZ_MED = '{}';
ctx.__t = { evento: 'turno', hibrida: true, tramos: { rapida: 0.9, sintesis: 0.4, total: 1.7, interrumpida: true } }; R('vozLocalApi_({ email: "juan@x" }, __t)');
ctx.__t = { evento: 'turno', hibrida: true, tramos: { rapida: 0.9, completo: 4, total: 3.1 } }; R('vozLocalApi_({ email: "juan@x" }, __t)');
ctx.__t = { evento: 'llamada', hibrida: true, seg: 125, despedidas: 1 }; R('vozLocalApi_({ email: "juan@x" }, __t)');
ctx.__t = { evento: 'llamada', hibrida: true, seg: 60, despedidas: 2 }; R('vozLocalApi_({ email: "juan@x" }, __t)');
ctx.__t = { evento: 'turno', tramos: { total: 2 } }; R('vozLocalApi_({ email: "juan@x" }, __t)');
m = JSON.parse(mem.VOZ_MED)[hoy];
ok(m.hibrida.turnos === 2 && m.hibrida.interrupciones === 1 && m.hibrida.primeras.join() === '1.7,3.1' && m.local.turnos === 1, '3 · cada turno: primera palabra e interrupciones, por modelo (híbrida y local)');
ok(m.hibrida.llamadas === 2 && m.hibrida.seg === 185 && m.hibrida.unicas === 1 && m.hibrida.con_despedida === 2, '3 · cada llamada: minutos y despedidas');
R('vozHibridaTarjeta_({ hibrida: true }, "", true); vozHibridaTarjeta_({ hibrida: true }, "", false); vozHibridaTarjeta_({}, "conv_abc", true)');
m = JSON.parse(mem.VOZ_MED)[hoy];
ok(m.hibrida.turnos_tt === 2 && m.hibrida.tarjetas === 1 && m.agente.tarjetas === 1, '3 · turnos con tarjeta, por modelo');
let fila = R('vhFilaMedida_("2026-11-24", "hibrida", ' + JSON.stringify(Object.assign({}, m.hibrida, { letras: 1000 })) + ', 0.000165, 0.12)');
ok(fila.creditos === 500 && fila.minutos === 3.1 && fila.primera_palabra_s === 3.1 && fila.despedida_unica_pct === 50 && fila.tarjetas_pct === 50 && fila.usd_hub === 0.12, '3 · la fila de la híbrida: 0,5 créditos por letra, mediana, despedida única y tarjetas');
const conv = { metadata: { call_duration_secs: 120, cost: 2000, cost_fiat: 0.33, charging: { llm_charge: 1100, call_charge: 900, tts_usage: { total_characters: 700 } } },
  transcript: [{ role: 'agent', message: '¡Hola, Juan!', conversation_turn_metrics: { metrics: { convai_ttf_audio_since_silence: { elapsed_time: 0.08 } } } },
    { role: 'user', message: '¿Quién llega hoy?' }, { role: 'agent', message: 'Llegan dos.', conversation_turn_metrics: { metrics: { convai_ttf_audio_since_silence: { elapsed_time: 0.7 } } } },
    { role: 'user', message: 'Gracias' }, { role: 'agent', message: 'Te dejo, Juan. Si me necesitas, aquí estoy.', interrupted: true, conversation_turn_metrics: { metrics: { convai_ttf_audio_since_silence: { elapsed_time: 0.9 } } } },
    { role: 'agent', message: '¿Algo más?' }] };
ctx.__c = conv; const cm = R('vhConvMedir_(__c)');
ok(cm.creditos === 2000 && cm.llm === 1100 && cm.voz === 900 && cm.letras === 700 && cm.usd === 0.33, '3 · una llamada del agente: créditos, LLM, voz y letras');
ok(cm.primeras.join() === '0.7,0.9' && cm.despedidas === 1 && cm.interrupciones === 1 && cm.turnos === 4, '3 · primera palabra (sin el saludo), despedidas (una pregunta no) e interrupciones');
ctx.__L = [cm, Object.assign({}, cm, { despedidas: 2 })]; fila = R('vhFilaAgente_("2026-11-20", "app", __L, 0.05)');
ok(fila.llamadas === 2 && fila.minutos === 4 && fila.creditos === 4000 && fila.despedida_unica_pct === 50 && fila.primera_palabra_s === 0.9, '3 · la fila del agente por canal');

/* 4. Comparar */
const filas = [
  { dia: '2026-11-28', modelo: 'agente', canal: 'app', llamadas: 4, minutos: 10, creditos: 10000, creditos_llm: 5000, usd: 1.65, usd_hub: 0, primera_palabra_s: 0.8, interrupciones: 4, despedida_unica_pct: 75, tarjetas_pct: 60, letras_voz: 3400 },
  { dia: '2026-11-29', modelo: 'agente', canal: 'app', llamadas: 2, minutos: 10, creditos: 9800, creditos_llm: 5000, usd: 1.6, usd_hub: 0, primera_palabra_s: 0.9, interrupciones: 2, despedida_unica_pct: 50, tarjetas_pct: 70, letras_voz: 3300 },
  { dia: '2026-11-29', modelo: 'agente', canal: 'telefono', llamadas: 1, minutos: 2, creditos: 2400, usd: 0.4 },
  { dia: '2026-11-30', modelo: 'hibrida', canal: 'app', llamadas: 5, minutos: 12, creditos: 2000, usd: 0.33, usd_hub: 0.2, primera_palabra_s: 1.9, interrupciones: 3, despedida_unica_pct: 100, tarjetas_pct: 80, letras_voz: 4000 },
  { dia: '2026-12-01', modelo: 'hibrida', canal: 'app', llamadas: 3, minutos: 8, creditos: 1500, usd: 0.25, usd_hub: 0.1, primera_palabra_s: 2.1, interrupciones: 1, despedida_unica_pct: 100, tarjetas_pct: 90, letras_voz: 3000 },
  { dia: '2026-11-10', modelo: 'agente', canal: 'app', llamadas: 1, minutos: 1, creditos: 99999 }];
ctx.__f = filas; const c = R('vozCompararFilas_(__f, "2026-11-23", "2026-12-06", "2026-11-30", 0.000165)');
ok(c.base_cred_min === 990 && c.dias.length === 4, '4 · la base: el agente en la app ANTES del cambio (990 créditos/min), fuera de rango no entra');
ok(c.totales.hibrida.cred_min === 175 && c.totales.agente.cred_min === 990 && c.totales.telefono.cred_min === 1200, '4 · créditos por minuto por modelo (híbrida 175, agente 990, teléfono 1200)');
ok(c.ahorro.creditos === Math.round(12 * 990 - 2000 + 8 * 990 - 1500) && c.ahorro.serie.length === 2 && c.ahorro.serie[1].usd > c.ahorro.serie[0].usd && c.ahorro.serie[1].usd === c.ahorro.usd, '4 · el ahorro acumulado (créditos y dólares, menos la IA del Hub) y su serie');
ok(c.totales.hibrida.primera_s != null && c.totales.agente.despedida_unica_pct === 63 && c.totales.hibrida.tarjetas_pct === 85, '4 · calidad por modelo: primera palabra, despedida única, tarjetas');
ok(c.estimado_hibrida_cred_min === Math.round(Math.round(6700 / 20) * 0.5), '4 · el estimado de la híbrida sale de las letras por minuto del agente');

/* 5. El reporte */
ctx.__c = c; const html = R('vhReporteHtml_(__c)');
ok(/^<!doctype html>/.test(html) && (html.match(/<svg /g) || []).length >= 4 && /cambio/.test(html), '5 · HTML con 4 gráficas SVG y la marca del día del cambio');
ok(!/<script\b[^>]*src|fetch\(|XMLHttpRequest|<iframe/i.test(html), '5 · nada que llame a la red (corre en el marco aislado de la Página explicativa)');
ok(/Ahorro acumulado/.test(html) && /Créditos por minuto/.test(html) && /Primera palabra/.test(html) && /Despedida única/.test(html), '5 · créditos por día, por minuto, ahorro y calidad');
ok(!/[\w.+-]+@[\w-]+\.[a-z]|\+\d{6,}|\d{9,}/i.test(html.replace(/<style>[\s\S]*?<\/style>|<link[^>]*>/g, '')), '5 · sin correos ni teléfonos');
ok(!/undefined|NaN|>ined</.test(R('vhReporteHtml_({ desde: "2026-11-10", hasta: "2026-11-23", cambio: "2026-11-30", dias: [{ dia: "2026-11-10", agente: { creditos: 900, cred_min: 1000 } }], totales: { agente: { cred_min: 1000 } }, ahorro: { serie: [] } })')), '5 · antes del cambio (sin días de la híbrida) no sale «undefined» ni «NaN»');
ok(R('vozReporteTema_("cómo va la voz híbrida")') && !R('vozReporteTema_("la limpieza del 301")'), '5 · Alma lo arma cuando le piden la página de la voz híbrida');

/* 6. La compuerta */
ok(R('vhJuezLeer_("```json\\n{\\"veredicto\\": \\"Igual\\", \\"razon\\": \\"x\\"}\\n```")').veredicto === 'igual' && R('vhJuezLeer_("PEOR: no responde")').veredicto === 'peor' && R('vhJuezLeer_("no sé")') === null, '6 · el juez se lee aunque conteste con mayúsculas o entre comillas de código');
/* Compuerta justa (30-nov-2026): la cascada pregunta con lo que se dijo antes en ESA llamada, como en la llamada real
   (antes iba sin nada y casi todo «pasaba a la secretaria»), en especulativo (no guarda nada) y sin mover La lista. */
const T = [{ role: 'agent', message: 'Te escucho.' }, { role: 'user', message: '¿Qué hay libre hoy en el edificio A?' }, { role: 'agent', message: '' }, { role: 'agent', message: 'Quedan libres el 301 y el 1004.' },
  { role: 'user', message: '...' }, { role: 'user', message: '¿Alguno de esos para una noche?', conversation_turn_metrics: {} }, { role: 'agent', message: 'El 301.', conversation_turn_metrics: { metrics: { convai_ttf_audio_since_silence: { elapsed_time: 0.7 } } } }, { role: 'user', message: 'gracias' }];
ctx.__T = T; let o = R('vhCompuertaTurno_(__T, 5)');
ok(o.pregunta === '¿Alguno de esos para una noche?' && o.agente === 'El 301.' && o.agente_s === 0.7, '6 · la pregunta, lo que dijo el agente y su primera palabra');
ok(o.historia.length === 3 && o.historia[0].de === 'alma' && o.historia[1].de === 'yo' && o.historia[2].texto === 'Quedan libres el 301 y el 1004.' && !o.historia.some(h => !h.texto || h.texto === '...'), '6 · la historia: lo dicho antes en esa llamada, sin turnos vacíos ni «...»');
ok(R('vhCompuertaTurno_(__T, 3)') === null, '6 · un turno que no es de Juan no es pregunta');
const ufAntes = ctx.uf_, iaAntes = ctx.claudeTools_; let vio = null; ctx.agPrincipal_ = () => JUAN; mem.ELEVENLABS_KEY = "x";
ctx.uf_ = (url) => /convai\/conversations\/conv_a/.test(url) ? { getResponseCode: () => 200, getContentText: () => JSON.stringify({ transcript: T }) } : { getResponseCode: () => 404, getContentText: () => '{}' };
ctx.claudeTools_ = (modelo, sys, msgs) => { vio = msgs; return { content: [{ type: 'text', text: 'Sí, el 301 queda libre esta noche.' }], stop_reason: 'end_turn' }; };
R('uf_ = this.uf_; claudeTools_ = this.claudeTools_');
r = R('vozCompuerta_({ prueba: true, sin_juez: true, preguntas: [{ id: "p1", conv: "conv_a", turno: 5, tipo: "leer" }, { id: "p2", conv: "conv_a", turno: 7, tipo: "despedida" }] })');
const x1 = r.resultados[0];
ok(r.ok && x1.camino === 'rapida' && x1.contesta && x1.via === 'rapida' && /301/.test(x1.cascada), '6 · la cascada contesta ella misma la pregunta simple (via ' + x1.via + ')');
ok(vio && vio[0].content === '¿Qué hay libre hoy en el edificio A?' && vio.some(m => m.role === 'assistant' && m.content === 'Quedan libres el 301 y el 1004.'), '6 · con lo que se dijo antes en esa llamada');
ok(r.simples === 1 && r.contesto === 1 && x1.pasos && typeof x1.pasos === 'object', '6 · cuenta cuántas de lo simple contestó ella y trae el tiempo de cada paso');
ok(/compuerta: true, historia: o\.historia/.test(leer('vozhibrida.js')) && /b\.especulativo && Array\.isArray\(b\.historia\)/.test(leer('vozfluida.js')), '6 · la historia solo cuenta en especulativo (no guarda nada)');
ctx.uf_ = ufAntes; ctx.claudeTools_ = iaAntes; R('uf_ = this.uf_; claudeTools_ = this.claudeTools_');
ok(R('VH_COMPUERTA_TOPE_') === 25000, '6 · el tope que fijó Juan: 25 000 créditos');
ok(R('vhCompuertaPuede_(24000, 900)') && !R('vhCompuertaPuede_(24500, 900)') && !R('vhCompuertaPuede_(24500, 900, 999999)') && !R('vhCompuertaPuede_(1000, 900, 1500)'), '6 · se corta sola al tope y no se puede subir (sí bajar)');
mem.ELEVENLABS_KEY = 'x'; ctx.agPrincipal_ = () => JUAN;
r = R('vozCompuerta_({ voz: true, preguntas: [] })');
ok(!r.ok && /30/.test(r.error), '6 · antes del 30-nov no se corre con voz (solo prueba)');
const preg = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'docs', 'voz-hibrida', 'compuerta-preguntas.json'), 'utf8'));
ok(preg.preguntas.length >= 15 && preg.tope_creditos === 25000 && preg.preguntas.every(q => /^conv_\w+$/.test(q.conv) && Number.isInteger(q.turno) && q.tipo), '6 · las preguntas reales: referencias a la llamada y el turno (' + preg.preguntas.length + ')');
ok(!/@|\+\d{6,}|\b\d{8}\b/.test(JSON.stringify(preg)), '6 · el archivo de preguntas no trae correos ni teléfonos (repo público)');

/* Juez estable (compuerta 30-nov, tercera ronda): 3 votos, gana la mayoría; «dividido» si no coinciden; sin mayoría, «sin juez» */
const V = l => JSON.stringify(l.map(v => ({ veredicto: v, razon: 'r ' + v })));
let jm = R('vhJuezMayoria_(' + V(['igual', 'igual', 'igual']) + ')');
ok(jm.veredicto === 'igual' && !jm.dividido && jm.votos.join() === 'igual,igual,igual', '6 · juez: 3 votos iguales, sin dividir');
jm = R('vhJuezMayoria_(' + V(['igual', 'peor', 'igual']) + ')');
ok(jm.veredicto === 'igual' && jm.dividido && jm.razon === 'r igual', '6 · juez: gana la mayoría (2 de 3) y se reporta «dividido»');
jm = R('vhJuezMayoria_(' + V(['mejor', 'igual', 'peor']) + ')');
ok(jm.veredicto === 'peor' && jm.dividido, '6 · juez: los 3 distintos → el más estricto (no se ablanda para que pase)');
ok(R('vhJuezMayoria_(' + V(['peor', 'igual']) + ')').veredicto === 'sin juez' && R('vhJuezMayoria_(' + V(['peor']) + ')').veredicto === 'sin juez' && R('vhJuezMayoria_([])').veredicto === 'sin juez' && R('vhJuezMayoria_(' + V(['igual', 'igual']) + ')').veredicto === 'igual',
   '6 · juez: con menos de 2 votos, o 2 que no coinciden, «sin juez» (2 iguales ya son mayoría)');
let guionJ = [], llamadasJ = [];
ctx.rapidoModelo_ = () => 'claude-haiku-5-5';
ctx.claude_ = (m, max, sys, user, temp) => { llamadasJ.push({ m, temp }); return guionJ.length ? guionJ.shift() : ''; };
R('claude_ = this.claude_; rapidoModelo_ = this.rapidoModelo_');
guionJ = ['no sé', '{"veredicto":"igual","razon":"a"}', '{"veredicto":"peor","razon":"b"}', '{"veredicto":"igual","razon":"c"}']; llamadasJ = [];
jm = R('vhJuez_("¿p?", "A", "B", "leer")');
ok(jm.veredicto === 'igual' && jm.dividido && llamadasJ.length === 4 && llamadasJ.every(c => c.temp === null && c.m === 'claude-haiku-5-5'), '6 · juez: si una vez no contesta, pide otra hasta tener 3 votos (modelo rápido, sin temperature: la familia 5.5 no la acepta)');
guionJ = []; llamadasJ = [];
jm = R('vhJuez_("¿p?", "A", "B", "leer")');
ok(jm.veredicto === 'sin juez' && llamadasJ.length === R('VH_JUEZ_INTENTOS_'), '6 · juez: si nunca contesta, «sin juez» tras ' + llamadasJ.length + ' intentos');
ctx.uf_ = (url) => /convai\/conversations\/conv_a/.test(url) ? { getResponseCode: () => 200, getContentText: () => JSON.stringify({ transcript: T }) } : { getResponseCode: () => 404, getContentText: () => '{}' };
ctx.claudeTools_ = () => ({ content: [{ type: 'text', text: 'Sí, el 301 queda libre esta noche.' }], stop_reason: 'end_turn' });
R('uf_ = this.uf_; claudeTools_ = this.claudeTools_');
r = R('vozCompuerta_({ prueba: true, preguntas: [{ id: "p1", conv: "conv_a", turno: 5, tipo: "leer" }] })');
ok(r.ok && r.sin_juez === 1 && r.peores === 0 && r.pasa === false && r.resultados[0].juez.veredicto === 'sin juez', '6 · «sin juez» nunca da PASA en el Hub');
guionJ = ['{"veredicto":"igual","razon":"x"}', '{"veredicto":"mejor","razon":"y"}', '{"veredicto":"igual","razon":"z"}'];
r = R('vozCompuerta_({ prueba: true, preguntas: [{ id: "p1", conv: "conv_a", turno: 5, tipo: "leer" }] })');
ok(r.pasa === true && r.divididos === 1 && r.resultados[0].juez.votos.length === 3, '6 · con mayoría pasa y cuenta las divididas');
ctx.uf_ = ufAntes; ctx.claudeTools_ = iaAntes; R('uf_ = this.uf_; claudeTools_ = this.claudeTools_');
const herr = fs.readFileSync(path.join(DIR, '..', 'tools', 'compuerta-voz.js'), 'utf8');
ok(/peores === 0 && caminoMal === 0 && sinJuez === 0/.test(herr) && /dividido/.test(herr), '6 · la herramienta de la compuerta tampoco pasa con «sin juez» y muestra los votos');

/* 7. El cableado */
const cod = leer('Código.js'), cupo = leer('cupo.js');
ok(/case 'vozHibrida': return json_\(vozHibridaApi_\(ses, body\)\)/.test(cod), '7 · la acción vozHibrida en el Hub (con sesión)');
ok(['voz_creditos', 'voz_comparar', 'voz_reporte', 'voz_compuerta'].every(a => new RegExp("case '" + a + "'").test(cod)), '7 · los robots voz_creditos, voz_comparar, voz_reporte y voz_compuerta');
ok(/function aprender\(\)[\s\S]{0,1800}vozCreditosSiToca_\(\)[\s\S]{0,600}cupoPermite_\('fondo'\)/.test(cod), '7 · el cierre diario corre cada hora en aprender, antes de la pausa del cupo');
ok(/calleRapida vozHibrida/.test(cupo), '7 · cuenta como voz en el cupo (no se pausa)');
ok(/vozHibridaPoner_\(adm, out, t0\)/.test(leer('calle.js')) && /b\.voz_hibrida && !b\.especulativo/.test(leer('vozfluida.js')), '7 · la acción calle y la respuesta rápida ponen la voz de Alma');
ok(/out\.voz_hibrida = vozHibridaFicha_/.test(leer('voz.js')), '7 · la ficha de la voz dice si va la híbrida');
ok(/vozHibridaTarjeta_/.test(leer('tarjetaturno.js')) && /'llamada'\) return vozHibridaLlamada_/.test(leer('vozlocal.js')), '7 · las tarjetas y el fin de llamada se cuentan');
ok(/case 'voz_hibrida_reporte'/.test(leer('avisotexto.js')) && /vozReporteTema_\(tema\)/.test(leer('paginaexplicativa.js')), '7 · el aviso del 7-dic y explicar_en_pagina arman el reporte');

process.exit(fallo);
