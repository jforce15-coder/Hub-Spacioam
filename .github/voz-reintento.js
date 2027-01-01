/* Mejora de llamadas, semana 21 al 27-dic-2026 (#2316; apps-script/vozreintento.js), con dobles: sin Google ni Anthropic.
   1. la secretaria se reintenta una vez si se cayó por algo pasajero ANTES de escribir nada y con tiempo; cada intento
      queda aparte en voz_traza; después de escribir, con un error del código o sin tiempo, no se reintenta;
   2. en una llamada van al modelo menos mensajes y más cortos (12 y 800; en lo demás 24 y 2000) y se mide cuánto fue;
   3. la ventana de 1 hora avisa a Juan con 3 usos o más y más de 30 % de error, una vez cada 6 h, sin números ni correos;
   4. el reporte separa los errores por tipo.
   Decisión 240 (docs/decisiones/240-reintento-de-la-secretaria.md)
   node .github/voz-reintento.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const src = f => fs.readFileSync(path.join(DIR, f), 'utf8');

function caja() {
  const nada = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : nada, apply: () => nada });
  const mem = {}, cache = {};
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, Date, JSON, Math, String, Number, Array, Object, RegExp, Error, isNaN, encodeURIComponent, decodeURIComponent,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; }, getKeys: () => Object.keys(mem) }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    Utilities: { formatDate: d => new Date(d).toISOString(), getUuid: () => 'u', computeDigest: (a, s) => Array.from(Buffer.from(String(s))), base64Encode: b => Buffer.from(b).toString('base64'),
      base64EncodeWebSafe: b => Buffer.from(b).toString('base64'), DigestAlgorithm: { MD5: 'md5', SHA_256: 'sha' }, Charset: {}, sleep() {} },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, hasLock: () => true, releaseLock() {} }) },
    SpreadsheetApp: nada, ScriptApp: nada, Session: nada, UrlFetchApp: nada, DriveApp: nada, GmailApp: nada, MailApp: nada,
    CalendarApp: nada, HtmlService: nada, ContentService: nada, DocumentApp: nada, LanguageApp: nada, XmlService: nada, Logger: nada
  };
  vm.createContext(ctx);
  fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort().forEach(f => { try { vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }); } catch (e) { console.error('carga ' + f + ': ' + e.message); } });
  return { X: ctx, cache, mem, R: c => vm.runInContext(c, ctx) };
}
const intentos = cache => { try { return JSON.parse(cache.voz_traza || '[]').filter(x => x.h === 'secretaria_intento'); } catch (e) { return []; } };
const B = { caller_id: '50255550101', pedido: 'ruta de hoy', conv_id: 'conv_x' };

/* 1 · reintento */
{ const { X, R, cache } = caja(); let n = 0;
  R('VOZ_T0_ = Date.now()');
  X.vozSecretaria_ = () => { n++; if (n === 1) throw new Error('Service Spreadsheets timed out while accessing document'); return { ok: true, resultado: 'hecho' }; };
  const r = X.vozSecretariaConReintento_(B), L = intentos(cache);
  ok(n === 2 && r && r.resultado === 'hecho', '1 · un error pasajero antes de escribir se reintenta una vez y contesta el segundo intento');
  ok(L.length === 2 && L[1].intento === 1 && L[1].ok === false && L[1].error === 'tiempo' && L[1].transitorio === true && L[0].intento === 2 && L[0].ok === true, '1 · cada intento queda aparte en voz_traza (el primero con su tipo de error)');
  ok(!JSON.stringify(L).includes('ruta de hoy'), '1 · los intentos no llevan el texto del pedido');
  ok(X.VOZ_SEC_ESCRIBIO_ === false, '1 · la marca de escritura se apaga al terminar');
}
{ const { X, R } = caja(); let n = 0; R('VOZ_T0_ = Date.now()');
  X.vozSecretaria_ = () => { n++; R('VOZ_SEC_ESCRIBIO_ = true'); throw new Error('Service unavailable'); };
  let tiro = false; try { X.vozSecretariaConReintento_(B); } catch (e) { tiro = true; }
  ok(tiro && n === 1, '1 · si ya escribió algo (chat, cola, envío) no se reintenta: sigue lo de siempre (segundo plano)');
}
{ const { X, R } = caja(); let n = 0; R('VOZ_T0_ = Date.now()');
  X.vozSecretaria_ = () => { n++; throw new TypeError('Cannot read properties of undefined'); };
  let tiro = false; try { X.vozSecretariaConReintento_(B); } catch (e) { tiro = true; }
  ok(tiro && n === 1, '1 · un error del código no se reintenta (se repetiría igual)');
}
{ const { X, R } = caja(); let n = 0; R('VOZ_T0_ = Date.now() - 6000');
  X.vozSecretaria_ = () => { n++; throw new Error('Address unavailable'); };
  let tiro = false; try { X.vozSecretariaConReintento_(B); } catch (e) { tiro = true; }
  ok(tiro && n === 1, '1 · sin tiempo (más de 5 s desde que llegó) no se reintenta');
}
{ const { X, R, cache } = caja(); let n = 0; R('VOZ_T0_ = Date.now()');
  X.vozSecretaria_ = () => { n++; throw new Error('Too many simultaneous invocations'); };
  let tiro = false; try { X.vozSecretariaConReintento_(B); } catch (e) { tiro = true; }
  ok(tiro && n === 2 && intentos(cache).length === 2 && intentos(cache)[0].ok === false, '1 · si el segundo también falla, lanza el error para que vaya a segundo plano, con los dos intentos anotados');
}
ok(/r = typeof vozSecretariaConReintento_ === 'function' \? vozSecretariaConReintento_\(b\)/.test(src('vozficha.js')), '1 · vozSecretariaGuardada_ usa el reintento');
ok(/function vozFamilia_\(tel, q, b\) \{\n\s*VOZ_SEC_ESCRIBIO_ = true;/.test(src('voz.js')) && /literalLlamadaPoner_\([^\n]*\n\s*VOZ_SEC_ESCRIBIO_ = true;/.test(src('voz.js')), '1 · vozSecretaria_ marca su primera escritura (familia y después de leer quién es)');

/* 2 · menos contexto en la llamada */
{ const { X } = caja();
  const a = X.agHistLimites_('llamada'), b = X.agHistLimites_('whatsapp');
  ok(a.n === 12 && a.c === 800 && b.n === 24 && b.c === 2000, '2 · en una llamada 12 mensajes de hasta 800 caracteres; en lo demás 24 y 2000');
  const s = src('agente.js');
  ok(/agHistLimites_\(canal\)/.test(s) && /\.slice\(-histL\.n\)/.test(s) && /\.slice\(0, histL\.c\)/.test(s) && !/\.slice\(-24\)\.forEach/.test(s), '2 · opAgente_ arma la conversación con esos límites');
  ok(/AG_MS_\.hist_n = msgs\.length; AG_MS_\.hist_c =/.test(s), '2 · cuánto contexto fue queda en voz_traza (hist_n, hist_c) para medir antes y después');
  /* Medida con una conversación de muestra (6 h de chat largo): lo que antes iba contra lo de ahora. */
  const largo = 'x'.repeat(1800), M = Array.from({ length: 30 }, (_, i) => ({ texto: i % 2 ? largo : 'pedido corto ' + i }));
  const medir = l => M.slice(-l.n).reduce((t, m) => t + Math.min(m.texto.length, l.c), 0);
  const antes = medir({ n: 24, c: 2000 }), ahora = medir(a);
  console.log('   muestra: ' + antes + ' → ' + ahora + ' caracteres de conversación (' + Math.round(100 - 100 * ahora / antes) + ' % menos)');
  ok(ahora < antes / 3, '2 · con una conversación larga va menos de un tercio del contexto');
}

/* 3 · alerta */
const tr = (err, val) => ({ role: 'agent', tool_results: [{ tool_name: 'secretaria', is_error: !!err, result_value: val || '{"ok":true}' }] });
{ const { X, mem } = caja(); const avisos = [];
  X.adminsOp_ = () => [{ email: 'j@x', principal: true }]; X.pendAvisar_ = (a, t, o) => { avisos.push({ t, o }); return true; };
  const t0 = Date.now() - 5000;
  X.vozSecVentanaSumar_({ transcript: [tr(0), tr(0), tr(0)] }, 'conferencia', t0);
  X.vozSecVentanaSumar_({ transcript: [tr(1, 'Request failed with status code 504 para 50255550101 de ana@prueba.test')] }, 'conferencia', t0 + 1000);
  ok(avisos.length === 0, '3 · 1 error de 4 (25 %) no avisa');
  X.vozSecVentanaSumar_({ transcript: [tr(1, 'timeout'), { role: 'agent', tool_results: [{ tool_name: 'end_call', is_error: true }] }] }, 'llamada_app', t0 + 2000);
  ok(avisos.length === 1 && /2 de 5 veces/.test(avisos[0].t) && /40 %/.test(avisos[0].t), '3 · 2 de 5 (40 %) avisa a Juan con la tasa (otras herramientas no cuentan)');
  ok(/conferencia \(1\)/.test(avisos[0].t) && /llamada_app \(1\)/.test(avisos[0].t) && /http_5xx · tiempo/.test(avisos[0].t), '3 · el aviso dice el modo y el tipo de los últimos errores');
  ok(!/50255550101|ana@prueba/.test(avisos[0].t), '3 · el aviso no lleva números largos ni correos');
  ok(avisos[0].o.tipo === 'atencion', '3 · va al Centro de mando como atención (con notificación)');
  X.vozSecVentanaSumar_({ transcript: [tr(1, 'timeout')] }, 'conferencia', t0 + 3000);
  ok(avisos.length === 1, '3 · un aviso cada 6 horas, no uno por llamada');
  X.vozSecVentanaSumar_({ transcript: [tr(0)] }, 'conferencia', t0 + 2 * 3600000);
  ok(X.vozSecVentanaSumar_({ transcript: [tr(1)] }, 'conferencia', Date.now() - 2 * 3600000) === null, '3 · una llamada que llega horas tarde no entra a la ventana de ahora');
  ok(JSON.parse(mem.VOZ_SEC_VENTANA).length === 1, '3 · la ventana es de 1 hora: lo viejo sale');
  const v = X.vozSecVentanaSumar_({ transcript: [tr(1, 'status 504 de Ana Inventada en Torre A 501, clave 482, reserva HMABCDEFGH')] }, 'conferencia', t0 + 2 * 3600000 + 1000);
  /* La hora (t) va aparte: es un número y sus milisegundos traen «482» 1 de cada 100 veces, y eso no es la clave. */
  ok(v && v[v.length - 1].x === 'http_5xx' && v.every((u) => typeof u.t === 'number') && !/Ana|Torre|482|HMABC/.test(JSON.stringify(v.map((u) => Object.assign({}, u, { t: 0 })))), '3 · la ventana guarda solo el tipo del error: ni nombres, ni apartamentos, ni claves, ni reservas');
  ok(X.vozSecUsoError_({ tool_name: 'secretaria', is_error: false, result_value: '{"ok":false,"error":"interno"}' }) && !X.vozSecUsoError_({ is_error: false, result_value: '{"ok":false,"error":"Falta el pedido."}' }), '3 · cuenta como error lo que marcó ElevenLabs o el «interno» del Hub; un «no» de negocio no');
  ok(X.vozSecVentanaSumar_({ transcript: [] }, 'conferencia', t0) === null, '3 · una llamada sin secretaria no toca la ventana');
}
ok(/vozSecVentanaSumar_\(d, rllModo_\(/.test(src('voz.js')), '3 · vozPostCall_ suma cada llamada a la ventana');

/* 4 · el reporte separa los errores por tipo */
{ const { X } = caja();
  ok(X.rllErrorTipo_('Request timed out') === 'tiempo' && X.rllErrorTipo_('status code 504') === 'http_5xx' && X.rllErrorTipo_('{"ok":false,"error":"interno"}') === 'interno' && X.rllErrorTipo_('{"ok":false,"error":"x"}') === 'respuesta_no', '4 · rllErrorTipo_ distingue tiempo, 5xx, interno y un «no» del Hub');
  const h = X.rllHerramientas_([{ herramientas: [{ n: 'secretaria', s: 2, error: true, et: 'http_5xx' }, { n: 'secretaria', s: 3, error: false, et: '' }] }]);
  ok(h.secretaria.errores === 1 && h.secretaria.tipos_error && h.secretaria.tipos_error.http_5xx === 1, '4 · rllHerramientas_ trae tipos_error por herramienta');
}
process.exit(fallo);
