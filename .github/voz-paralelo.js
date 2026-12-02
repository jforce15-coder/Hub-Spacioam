/* Guardia 26-nov-2026, «la secretaria en paralelo» (apps-script/vozparalelo.js, calle.js, vozfluida.js, temas.js, agente.js,
   vozlocal.js), con dobles: sin Google ni Anthropic. Revisa:
   1. calleRapida con turno deja su veredicto: contestó → «contesto»; pasó → «pasa»; lo especulativo no;
   2. la acción calle en paralelo con «contesto» se va sin la IA, sin escribir y sin anotarse en voz_traza;
   3. con «pasa» sigue la secretaria de siempre; lo que el Hub chico ya probó (senal.ya_rapida) llega a la secretaria;
   4. sin veredicto espera como mucho CALLE_PAR_ESPERA_MS_ desde que salió de la app (t_envio), calienta una sola vez y sigue;
   5. { guardar } con turno marca «contesto»; { senal } marca lo que diga; otro turno u otra persona no lo ven;
   6. lo calentado sirve: temaTurno_ no relee los temas y el prompt de la secretaria queda en la ejecución;
   7. la vuelta de la app (rapida_llega, completo_hub…) y paralelo quedan en el turno de la voz local.
   node .github/voz-paralelo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function caja() {
  const nada = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : nada, apply: () => nada });
  const mem = {}, cache = {};
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, Date, JSON, Math, String, Number, Array, Object, RegExp, Error, isNaN, encodeURIComponent, decodeURIComponent,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; }, getKeys: () => Object.keys(mem) }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; }, getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; }, putAll: o => Object.assign(cache, o) }) },
    Utilities: { formatDate: d => new Date(d).toISOString(), getUuid: () => 'u', computeDigest: (a, s) => Array.from(Buffer.from(String(s))), base64Encode: b => Buffer.from(b).toString('base64'),
      base64EncodeWebSafe: b => Buffer.from(b).toString('base64'), DigestAlgorithm: { MD5: 'md5', SHA_256: 'sha' }, Charset: {}, sleep() {} },
    SpreadsheetApp: nada, LockService: nada, ScriptApp: nada, Session: nada, UrlFetchApp: nada, DriveApp: nada, GmailApp: nada, MailApp: nada,
    CalendarApp: nada, HtmlService: nada, ContentService: nada, DocumentApp: nada, LanguageApp: nada, XmlService: nada, Logger: nada
  };
  vm.createContext(ctx);
  fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort().forEach(f => { try { vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }); } catch (e) { console.error('carga ' + f + ': ' + e.message); } });
  return { X: ctx, cache, R: c => vm.runInContext(c, ctx) };
}
const JUAN = { email: 'juan@x', nombre: 'Juan Prueba', principal: true, tels: ['50211110000'] };
const OTRO = { email: 'flor@x', nombre: 'Flor', principal: false };
const traza = cache => { try { return JSON.parse(cache.voz_traza || '[]'); } catch (e) { return []; } };
function dobles(X, modelo) {
  let llamadas = 0;
  Object.assign(X, { chatSesAdm_: () => JUAN, esAdminPrincipal_: a => !!(a && a.principal), calleCharla_: () => '', instResponder_: () => null, instUsada_() {},
    fluidaModelo_: () => modelo, calleGuardarCharla_() {}, calleAjusteVoz_: () => false, calleClaudio_: () => false, guiaPideCamino_: () => false,
    maricarmenAlter_: () => '', identidadVozDe_: () => '', spEstado_: () => null, vivoRapida_: () => null, pruebaCalle_: () => null,
    calleRespuesta_: (a, r) => ({ ok: true, hablar: r.respuesta, conversar: false }), calleParCalentar_() {},
    opProcesar_: () => { llamadas++; return { ok: true, respuesta: 'Tres llegadas hoy.', ya: X.CALLE_YA_RAPIDA_ }; } });
  return () => llamadas;
}

/* 1 y 2 · la rápida contestó → la secretaria en paralelo se va */
{ const { X, cache } = caja(); const n = dobles(X, { hablar: 'Llegan tres.', por: '' });
  const rr = X.calleRapida_({ email: JUAN.email }, { texto: '¿Quién llega hoy?', turno: 'turno-abc1' });
  ok(rr.hablar && X.calleParLeer_(JUAN, 'turno-abc1').que === 'contesto', '1 · la rápida contestó: deja «contesto» para su turno');
  ok(rr.paralelo === 1, '1 · calleRapida le dice a la app que pida en paralelo (paralelo: 1)');
  X.PropertiesService.getScriptProperties().setProperty('VOZ_PARALELO_ON', '0');
  ok(X.calleRapida_({ email: JUAN.email }, { texto: 'Hola' }).paralelo === 0, '1 · VOZ_PARALELO_ON = 0 lo apaga (paralelo: 0)');
  X.PropertiesService.getScriptProperties().deleteProperty('VOZ_PARALELO_ON');
  const antes = traza(cache).length;
  const rc = X.calle_({ email: JUAN.email }, { texto: '¿Quién llega hoy?', sin_audio: true, en_paralelo: 'turno-abc1', t_envio: Date.now() });
  ok(rc.ok && rc.omitido === true && rc.hablar === '' && n() === 0, '2 · la secretaria en paralelo se va sin la IA ni escribir nada');
  ok(traza(cache).length === antes, '2 · y no llena voz_traza');
  X.calleRapida_({ email: JUAN.email }, { texto: 'Quién sale', especulativo: true, turno: 'turno-esp1' });
  ok(X.calleParLeer_(JUAN, 'turno-esp1') === null, '1 · lo especulativo no deja veredicto');
}
/* 1 y 3 · la rápida pasó → sigue la secretaria */
{ const { X, cache } = caja(); const n = dobles(X, { hablar: '', por: 'no supo' });
  const rr = X.calleRapida_({ email: JUAN.email }, { texto: '¿Quién llega hoy?', turno: 'turno-pas1' });
  ok(rr.pasar && X.calleParLeer_(JUAN, 'turno-pas1').que === 'pasa', '1 · la rápida pasó: deja «pasa»');
  const rc = X.calle_({ email: JUAN.email }, { texto: '¿Quién llega hoy?', sin_audio: true, en_paralelo: 'turno-pas1', t_envio: Date.now() });
  ok(rc.ok && rc.hablar === 'Tres llegadas hoy.' && n() === 1 && !rc.omitido, '3 · con «pasa» contesta la secretaria de siempre');
  ok(rc.ms && rc.ms.par_que === 'pasa' && typeof rc.ms.par === 'number', '3 · su cronómetro dice lo que esperó y qué le dijo la rápida');
  const c = traza(cache).filter(e => e.h === 'calle')[0];
  ok(c && c.d && c.d.par_que === 'pasa', '3 · voz_traza anota la espera en paralelo');
}
{ const { X } = caja(); let ya = null; dobles(X, {}); X.opProcesar_ = () => { ya = X.CALLE_YA_RAPIDA_; return { ok: true, respuesta: 'Listo.' }; };
  X.calleRapida_({ email: JUAN.email }, { senal: { turno: 'turno-chi1', que: 'pasa', ya_rapida: 'chico: no supo' } });
  X.calle_({ email: JUAN.email }, { texto: 'Mándale a Flor que ya voy', sin_audio: true, en_paralelo: 'turno-chi1', t_envio: Date.now() });
  ok(ya === 'chico: no supo', '3 · lo que el Hub chico ya probó (senal.ya_rapida) llega a la secretaria');
}
/* 4 · sin veredicto: espera hasta el tope desde t_envio, calienta una vez y sigue */
{ const { X } = caja(); let t = 100000, calent = 0, dormido = 0;
  const r = X.calleParEsperar_(JUAN, 'turno-sin1', t - 3000, { ahora: () => t, dormir: ms => { t += ms; dormido += ms; }, calentar: () => { calent++; t += 700; } });
  ok(r.que === 'tiempo' && calent === 1, '4 · sin veredicto sigue sola y calienta una sola vez');
  ok(t >= 100000 - 3000 + X.CALLE_PAR_ESPERA_MS_ && t < 100000 - 3000 + X.CALLE_PAR_ESPERA_MS_ + 1000 && X.CALLE_PAR_ESPERA_MS_ >= 8000 && X.CALLE_PAR_ESPERA_MS_ <= 10000,
    '4 · el tope cuenta desde que salió de la app (la app deja de esperar la rápida a los 8 s)');
  let t2 = 100000; const r2 = X.calleParEsperar_(JUAN, 'turno-sin2', 0, { ahora: () => t2, dormir: ms => { t2 += ms; if (t2 > 101000) X.calleParMarcar_(JUAN, 'turno-sin2', 'pasa', ''); }, calentar() {} });
  ok(r2.que === 'pasa' && r2.espera < 2000, '4 · en cuanto llega el veredicto, sigue');
}
/* 5 · guardar y senal; la clave es por persona y turno */
{ const { X } = caja(); dobles(X, {});
  X.calleRapida_({ email: JUAN.email }, { guardar: { texto: 'Hola', hablar: 'Hola, Juan.' }, turno: 'turno-gua1' });
  ok((X.calleParLeer_(JUAN, 'turno-gua1') || {}).que === 'contesto', '5 · { guardar } con turno marca «contesto»');
  const s = X.calleRapida_({ email: JUAN.email }, { senal: { turno: 'turno-sen1', que: 'contesto' } });
  ok(s.ok && X.calleParLeer_(JUAN, 'turno-sen1').que === 'contesto', '5 · { senal } marca lo que diga la app');
  ok(X.calleParLeer_(OTRO, 'turno-sen1') === null && X.calleParLeer_(JUAN, 'turno-otro') === null, '5 · otro turno u otra persona no lo ven');
  ok(X.calleParMarcar_(JUAN, 'x', 'pasa') === false && X.calleParMarcar_(JUAN, 'a b c d e f', 'pasa') === false, '5 · un turno raro no se guarda');
}
/* 6 · lo calentado sirve */
{ const { X, R } = caja(); let leidas = 0, armados = 0;
  X.temaHoja_ = () => { leidas++; return { getLastRow: () => 1 }; };
  X.secretariaPromptSinMemo_ = () => { armados++; return '═══ ALMA ═══ prompt'; };
  X.weeboBase_ = () => 'weebo';
  X.calleParCalentar_(JUAN);
  X.temaTurno_(JUAN, 'hola', 'calle'); X.temaFilas_();
  ok(leidas === 1, '6 · temaTurno_ usa los temas que se leyeron mientras esperaba (no los relee)');
  X.temaTurno_(JUAN, 'hola', 'calle'); X.temaFilas_();
  ok(leidas === 2, '6 · el turno siguiente sí los vuelve a leer');
  const a = X.secretariaPrompt_('principal', 'calle'), b = X.secretariaPrompt_('principal', 'calle');
  ok(a === b && armados === 1, '6 · el prompt de la secretaria queda en la ejecución');
  X.secretariaPromptOlvidar_(); X.secretariaPrompt_('principal', 'calle');
  ok(armados === 2, '6 · al cambiar una mejora (secretariaPromptOlvidar_) se vuelve a armar');
  R('void 0');
}
/* 7 · el turno de la voz local trae la vuelta */
{ const { X } = caja();
  const o = X.vozLocalTramos_({ rapida: 10.2, rapida_llega: 3.1, rapida_hub: 3.4, completo: 10.5, completo_llega: 2.9, completo_hub: 7.5, paralelo: true, texto: 'nada' });
  ok(o.rapida_llega === 3.1 && o.rapida_hub === 3.4 && o.completo_llega === 2.9 && o.completo_hub === 7.5 && o.paralelo === true && !('texto' in o), '7 · la llegada y lo de dentro del Hub quedan en el turno (sin textos)');
}
/* 8 · sin veredicto a tiempo, la secretaria toma el turno y la rápida no guarda otra vez lo que dijo Juan (30-nov-2026:
   «En qué apartamento está el 12 06» quedó dos veces en el chat, con 2,4 s de diferencia) */
{ const { X } = caja(); dobles(X, {}); const filas = [];
  X.opGuardar_ = (adm, de, canal, texto) => { filas.push({ de, texto }); return { id: 'op' + filas.length }; };
  X.calleParEsperar_ = () => ({ que: 'tiempo', ya: '', espera: 9000 });
  X.opProcesar_ = (adm, texto) => { X.opGuardar_(adm, 'yo', 'calle', texto); X.opGuardar_(adm, 'alma', 'calle', 'Es el 1206.'); return { ok: true, respuesta: 'Es el 1206.' }; };
  X.calle_({ email: JUAN.email }, { texto: 'En qué apartamento está el 12 06', sin_audio: true, en_paralelo: 'turno-dup1', t_envio: Date.now() });
  ok(X.calleParTomada_(JUAN, 'turno-dup1') && !X.calleParTomada_(JUAN, 'otro-zz99'), '8 · sin veredicto a tiempo, la secretaria marca el turno como suyo');
  const { X: Y } = caja(); const filasY = []; Y.opGuardar_ = (adm, de, canal, texto) => { filasY.push({ de, texto }); return { id: 'op' }; };
  Y.calleParTomar_(JUAN, 'turno-dup1');
  Y.calleGuardarCharla_(JUAN, 'En qué apartamento está el 12 06', 'El 1206 de Ignacio.', 'turno-dup1');
  ok(filasY.length === 1 && filasY[0].de === 'alma', '8 · la rápida que contesta después guarda solo lo que dijo Alma (el mensaje de Juan no sale dos veces)');
  Y.calleGuardarCharla_(JUAN, 'Hola', 'Hola, Juan.', 'otro-zz99');
  ok(filasY.length === 3 && filasY[1].de === 'yo', '8 · en un turno que la secretaria no tomó, se guardan los dos como siempre');
  Y.calleGuardarCharla_(JUAN, 'Hola', 'Hola, Juan.');
  ok(filasY.length === 5, '8 · sin turno (la charla de la calle), como siempre');
  const fl = fs.readFileSync(path.join(DIR, 'vozfluida.js'), 'utf8');
  ok(/calleGuardarCharla_\(a, t, h, b\.turno\)/.test(fl) && /calleGuardarCharla_\(adm, gt, gh, b\.turno\)/.test(fl), '8 · la rápida (y su { guardar }) pasa el turno al guardar');
}
process.exit(fallo);
