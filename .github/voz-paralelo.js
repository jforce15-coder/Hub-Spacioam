/* Guardia 26-nov-2026, «la secretaria en paralelo» (apps-script/vozparalelo.js, calle.js, vozfluida.js, temas.js, agente.js,
   vozlocal.js), con dobles: sin Google ni Anthropic. Revisa:
   1. calleRapida con turno deja su veredicto: contestó → «contesto»; pasó → «pasa»; lo especulativo no;
   2. la acción calle en paralelo con «contesto» se va sin la IA, sin escribir y sin anotarse en voz_traza;
   3. con «pasa» sigue la secretaria de siempre; lo que el Hub chico ya probó (senal.ya_rapida) llega a la secretaria;
   4. sin veredicto espera como mucho CALLE_PAR_ESPERA_MS_ desde que salió de la app (t_envio), calienta una sola vez y sigue;
   5. { guardar } con turno marca «contesto»; { senal } marca lo que diga; otro turno u otra persona no lo ven;
   6. lo calentado sirve: temaTurno_ no relee los temas y el prompt de la secretaria queda en la ejecución;
   7. la vuelta de la app (rapida_llega, completo_hub…) y paralelo quedan en el turno de la voz local.
   9. la rápida tardía (#1325 T4): la rápida del Hub marca «curso» y la secretaria la sigue esperando; si contestó cuando la
      app ya no la esperaba, la secretaria entrega esa respuesta sin la IA y la guarda una sola vez; un { senal } «pasa» no
      pisa a la rápida del Hub; el uso de la IA de la secretaria se anota después; los encargos se calientan.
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
/* 9 · la rápida tardía (#1325 T4). El turno de las 22:33 UTC del 4-dic: la secretaria llegó a los 4,2 s, la rápida
   contestó a los 9,9 s (contados desde que salió de la app) y la secretaria cortó a los 9 s y lo hizo todo otra vez. */
{ const { X, cache } = caja(); let vioCurso = null;
  dobles(X, null); X.fluidaModelo_ = () => { vioCurso = X.calleParLeer_(JUAN, 'tar1-turno'); return { hablar: 'Mañana llegan dos.', por: '' }; };
  X.calleRapida_({ email: JUAN.email }, { texto: '¿Quién llega mañana?', turno: 'tar1-turno' });
  const v = X.calleParLeer_(JUAN, 'tar1-turno');
  ok(vioCurso && vioCurso.que === 'curso' && vioCurso.hub === 1 && vioCurso.hasta > Date.now(), '9 · la rápida del Hub marca «curso» antes del modelo, con hasta');
  ok(v.que === 'contesto' && v.hub === 1 && v.hablar === 'Mañana llegan dos.' && v.fin > 0, '9 · y al terminar deja lo que dijo y cuándo terminó');
  X.calleRapida_({ email: JUAN.email }, { texto: 'Quién sale', especulativo: true, turno: 'tar2-turno' });
  ok(X.calleParLeer_(JUAN, 'tar2-turno') === null, '9 · lo especulativo tampoco marca «curso»');
}
{ const { X } = caja(); const envio = 100000; let t = envio + 4200;
  X.calleParCurso_(JUAN, 'tar3-turno', envio + 5600);
  const r = X.calleParEsperar_(JUAN, 'tar3-turno', envio, { ahora: () => t, calentar() {}, dormir: ms => { t += ms; if (t >= envio + 9900 && X.calleParLeer_(JUAN, 'tar3-turno').que === 'curso') X.calleParMarcar_(JUAN, 'tar3-turno', 'contesto', '', { hub: 1, hablar: 'Mañana llegan dos.', fin: t }); } });
  ok(r.que === 'contesto' && r.hablar === 'Mañana llegan dos.' && t < envio + 10300, '9 · con «curso» la secretaria espera más allá de los 9 s y ve la respuesta a los 9,9 s');
  ok(X.calleParTarde_(r, envio) && X.calleParTarde_(r, envio).hablar === 'Mañana llegan dos.', '9 · terminó a los 9,9 s: la app ya no la esperaba (rápida tardía)');
  ok(X.calleParTarde_({ que: 'contesto', hablar: 'Sí.', fin: envio + 6000 }, envio) === null, '9 · terminó a los 6 s: la app ya la dijo (nada que entregar)');
  ok(X.calleParTarde_({ que: 'pasa', fin: envio + 9000 }, envio) === null && X.calleParTarde_({ que: 'contesto', hablar: 'Sí.', fin: envio + 9000 }, 0) === null, '9 · sin respuesta o sin t_envio, nada');
  let t2 = envio + 4200; X.calleParCurso_(JUAN, 'tar4-turno', envio + 9000);
  const r2 = X.calleParEsperar_(JUAN, 'tar4-turno', envio, { ahora: () => t2, calentar() {}, dormir: ms => { t2 += ms; } });
  ok(r2.que === 'tiempo' && r2.curso && t2 <= envio + X.CALLE_PAR_CURSO_MAX_MS_ + 300 && X.CALLE_PAR_CURSO_MAX_MS_ <= 16000, '9 · una rápida que no termina no la deja esperando más de CALLE_PAR_CURSO_MAX_MS_');
  let t3 = envio + 4200; X.calleParCurso_(JUAN, 'tar5-turno', envio + 4300);
  const r3 = X.calleParEsperar_(JUAN, 'tar5-turno', envio, { ahora: () => t3, calentar() {}, dormir: ms => { t3 += ms; if (t3 >= envio + 6000) X.calleParMarcar_(JUAN, 'tar5-turno', 'pasa', '', { hub: 1, fin: t3 }); } });
  ok(r3.que === 'pasa' && t3 < envio + 6500, '9 · si la rápida pasa, la secretaria sigue en cuanto lo sabe');
}
{ const { X: Y } = caja(); const m = dobles(Y, {}); const filasY = []; let uso = null;
  Y.calleGuardarCharla_ = function (a, t, h, tu) { filasY.push({ t, h, tu }); };
  Y.calleParEsperar_ = () => ({ que: 'contesto', espera: 5600, hablar: 'Mañana llegan dos.', gif: { emocion: 'alegre' }, fin: Date.now() - 100 });
  const envio = Date.now() - 9900;
  const rc = Y.calle_({ email: JUAN.email }, { texto: '¿Quién llega mañana?\n(Nota de la app: Modo conferencia)', sin_audio: true, en_paralelo: 'tar6-turno', t_envio: envio });
  ok(rc.ok && !rc.omitido && rc.hablar === 'Mañana llegan dos.' && m() === 0, '9 · la secretaria entrega la rápida tardía sin la IA');
  ok(rc.gif && rc.gif.emocion === 'alegre' && rc.ms && rc.ms.via === 'rápida tardía', '9 · con su GIF y via «rápida tardía» en el cronómetro');
  ok(filasY.length === 1 && filasY[0].tu === 'tar6-turno' && filasY[0].t === '¿Quién llega mañana?', '9 · y la deja en el Chat con Alma con su turno (sin la nota de la app)');
  Y.calleParEsperar_ = () => ({ que: 'contesto', espera: 1000, hablar: 'Sí.', fin: Date.now() });
  const ro = Y.calle_({ email: JUAN.email }, { texto: 'Hola', sin_audio: true, en_paralelo: 'tar7-turno', t_envio: Date.now() - 6000 });
  ok(ro.omitido === true && filasY.length === 1, '9 · si la rápida terminó a tiempo, se va sin nada como antes');
  Y.calleParEsperar_ = () => ({ que: 'pasa', ya: '', espera: 100 });
  Y.opProcesar_ = () => { uso = Y.USO_LUEGO_; return { ok: true, respuesta: 'Listo.' }; };
  Y.calle_({ email: JUAN.email }, { texto: 'Mándale a Flor que ya voy', sin_audio: true, en_paralelo: 'tar8-turno', t_envio: Date.now() });
  ok(uso === true && Y.USO_LUEGO_ === false, '9 · el uso de la IA de la secretaria se anota después (y se apaga al terminar)');
}
{ const { X } = caja(); const filas = [];
  X.opGuardar_ = (adm, de, canal, texto) => { filas.push({ de, texto }); return { id: 'op' }; };
  X.calleGuardarCharla_(JUAN, 'Hola', 'Hola, Juan.', 'una1-turno'); X.calleGuardarCharla_(JUAN, 'Hola', 'Hola, Juan.', 'una1-turno');
  ok(filas.length === 2, '9 · con turno se guarda una sola vez (la secretaria y el { guardar } de la app)');
  X.calleParCurso_(JUAN, 'sen2-turno', Date.now());
  X.calleParSenal_(JUAN, { turno: 'sen2-turno', que: 'pasa' });
  ok(X.calleParLeer_(JUAN, 'sen2-turno').que === 'curso', '9 · el { senal } «pasa» de la app no pisa a la rápida del Hub');
  X.calleParSenal_(JUAN, { turno: 'sen3-turno', que: 'pasa' });
  ok(X.calleParLeer_(JUAN, 'sen3-turno').que === 'pasa', '9 · sin rápida del Hub, el { senal } marca como siempre');
}
{ const { X } = caja(); let leidas = 0;
  X.encValores_ = () => { leidas++; return [['x']]; }; X.encargosTexto_ = () => '\nENCARGOS: uno'; X.encargosPedidosTexto_ = () => '';
  X.temaFilas_ = () => []; X.weeboBase_ = () => ''; X.secretariaPrompt_ = () => '';
  X.calleParCalentar_(JUAN);
  X.AG_MS_ = {}; X.AGENTE_PLAZO_ = Date.now() + 30000;
  const t = X.vrEncTexto_(JUAN, () => { leidas++; return 'otra lectura'; });
  ok(leidas === 1 && t === '\nENCARGOS: uno' && X.AG_MS_.enc_copia === 1, '9 · mientras espera, los encargos quedan en la copia de la voz y prep no los vuelve a leer');
  X.calleParCalentar_(JUAN);
  ok(leidas === 1, '9 · con la copia ya hecha, calentar no lee la hoja');
}
process.exit(fallo);
