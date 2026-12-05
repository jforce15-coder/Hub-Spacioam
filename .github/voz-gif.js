/* El GIF de la emoción en la voz híbrida (Juan, 5-dic-2026: «Sí»; apps-script/gif.js, calle.js, vozfluida.js, js/alma-gif.js),
   con dobles: sin Google, GIPHY ni Anthropic. Desde el 30-nov la llamada de Juan es la voz híbrida y el GIF se había perdido
   (mostrar_gif solo existe en el agente de ElevenLabs). Revisa:
   1. la regla (vozGifEmocion_, sin IA): una emoción de la lista cerrada con su idea en inglés; nada con datos (números),
      urgencias, problemas, quejas, cobros o disculpas, ni en lo neutral; «uy» solo si Juan empieza así;
   2. vozGifPoner_: solo el administrador principal y nunca si pasa a la secretaria, sigue por detrás o pregunta con opciones;
   3. EL CAMINO: la respuesta rápida (calleRapida) y la secretaria (acción calle) con voz_hibrida devuelven gif { emocion,
      idea } de verdad (corriendo el código del Hub con dobles); si alguien quita la llamada, esto falla;
   4. la página (js/alma-gif.js): el evento «gif» pasa la emoción, la pausa sigue igual (5 min ancho, 10 teléfono; la decide
      Juan) y los que no muestra se cuentan y viajan con el próximo pedido (saltados);
   5. la cuenta del día (acción gif y robot gif_cuenta): pedidos, de dónde salió, por emoción y los saltados.
   node .github/voz-gif.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function caja() {
  const nada = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : nada, apply: () => nada });
  const mem = {}, cache = {};
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, Date, JSON, Math, String, Number, Array, Object, RegExp, Error, isNaN, encodeURIComponent, decodeURIComponent,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; }, getKeys: () => Object.keys(mem) }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10), getUuid: () => 'u', computeDigest: (a, s) => Array.from(Buffer.from(String(s))), base64Encode: b => Buffer.from(b).toString('base64'),
      base64EncodeWebSafe: b => Buffer.from(b).toString('base64'), DigestAlgorithm: { MD5: 'md5', SHA_256: 'sha' }, Charset: {}, sleep() {} },
    SpreadsheetApp: nada, LockService: nada, ScriptApp: nada, Session: nada, UrlFetchApp: nada, DriveApp: nada, GmailApp: nada, MailApp: nada,
    CalendarApp: nada, HtmlService: nada, ContentService: nada, DocumentApp: nada, LanguageApp: nada, XmlService: nada, Logger: nada
  };
  vm.createContext(ctx);
  fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort().forEach(f => { try { vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }); } catch (e) { console.error('carga ' + f + ': ' + e.message); } });
  return { X: ctx, mem, R: c => vm.runInContext(c, ctx) };
}
const JUAN = { email: 'juan@x', nombre: 'Juan Prueba', principal: true }, OTRA = { email: 'otra@x', nombre: 'Otra', principal: false };

/* 1 · la regla */
{ const { X } = caja();
  const E = (p, h) => X.vozGifEmocion_(p, h);
  const lista = Object.keys(X.VOZ_GIF_EMOCIONES_ || {});
  ok(['celebracion', 'alegria', 'sorpresa', 'ternura', 'uy'].every(k => lista.includes(k)) && lista.length === 5, '1 · la lista cerrada: celebracion, alegria, sorpresa, ternura, uy');
  ok(lista.every(k => X.VOZ_GIF_EMOCIONES_[k].every(i => /^[a-z' ]{2,40}$/.test(i))), '1 · cada idea es corta y en inglés (para GIPHY)');
  const casos = [
    ['jajaja qué bueno', 'Jaja, me alegra mucho.', 'alegria'],
    ['¡Lo logramos, cerramos el trato!', '¡Felicidades, Juan!', 'celebracion'],
    ['no me digas', 'Sí, increíble pero cierto.', 'sorpresa'],
    ['mis hijos me dieron un abrazo enorme', 'Qué lindo, Juan.', 'ternura'],
    ['uy, se me olvidó lo que iba a decir', 'Tranquilo, aquí estoy.', 'uy'],
    ['¿Quién llega hoy?', 'Llega una persona por la tarde.', null],
    ['¿cuánto cobramos este mes? genial', 'Llevamos 1200 dólares.', null],
    ['es urgente, el huésped no tiene código', 'Qué bien que me avisas, lo reviso.', null],
    ['jaja el aire no funciona', 'Uy, lo reviso.', null],
    ['qué bien, gracias', 'Lo siento, no pude enviarlo.', null],
    ['vale, gracias', 'Con gusto. Aquí estoy cuando me necesites.', null],
    ['la reunión de las 3, qué bien', 'Genial, es a las 3.', null],
    ['me parece genial', 'Perfecto.', 'alegria'],
    ['dime cómo vamos, uy', 'Todo en orden.', null]
  ];
  casos.forEach(([p, h, e]) => { const r = E(p, h); ok(e === null ? r === null : !!r && r.emocion === e && X.VOZ_GIF_EMOCIONES_[e].includes(r.idea), '1 · «' + p + '» → ' + (e || 'sin GIF') + (r && e !== r.emocion ? ' (dio ' + r.emocion + ')' : r && !e ? ' (dio ' + r.emocion + ')' : '')); });
  const a = E('jajaja', 'Jaja, qué risa.'), b = E('jajaja', 'Jaja, qué risa.');
  ok(a && b && a.idea === b.idea, '1 · la misma respuesta da la misma idea (sin azar en el Hub)');
}

/* 2 · vozGifPoner_ */
{ const { X } = caja();
  X.adminsOp_ = () => [JUAN, OTRA];
  const P = (adm, o, p) => X.vozGifPoner_(adm, o, p);
  ok(P(JUAN, { ok: true, hablar: '¡Felicidades!' }, 'lo logramos').gif.emocion === 'celebracion', '2 · con el principal, la respuesta trae gif');
  ok(!P(OTRA, { ok: true, hablar: '¡Felicidades!' }, 'lo logramos').gif, '2 · con otro administrador, nunca');
  ok(!P(JUAN, { ok: true, pasar: true, puente: 'Claro.' }, 'lo logramos').gif, '2 · si pasa a la secretaria, no');
  ok(!P(JUAN, { ok: true, hablar: 'Sigo en eso; te aviso al terminar.', seguira: true }, 'lo logramos').gif, '2 · si sigue por detrás, no');
  ok(!P(JUAN, { ok: true, hablar: '¿Lo mando? La A, sí. O la B, no.', conversar: true }, 'qué bien').gif, '2 · si pregunta con opciones, no');
}

/* 3 · el camino de la voz híbrida, corriendo el Hub con dobles */
function escena() {
  const c = caja(), X = c.X;
  Object.assign(X, { chatSesAdm_: () => JUAN, esAdminPrincipal_: a => !!(a && a.principal), calleCharla_: () => '', instResponder_: () => null, instUsada_() {},
    calleGuardarCharla_() {}, calleAjusteVoz_: () => false, calleClaudio_: () => false, guiaPideCamino_: () => false, spEstado_: () => null, vivoRapida_: () => null,
    maricarmenAlter_: () => '', identidadVozDe_: () => '', calleYaRapida_: () => '', uiCalleAccion_: () => null, pruebaCalle_: () => null,
    vozHibridaPuede_: () => true, vozHibridaAudio_: () => 'QUFB', calleTraza_() {}, vozHibridaContar_() {} });
  return c;
}
{ const { X } = escena();
  X.fluidaModelo_ = () => ({ hablar: '¡Felicidades, Juan! Qué gran noticia.' });
  const r = X.calleRapida_({ email: JUAN.email }, { texto: '¡Lo logramos, cerramos el trato!', voz_hibrida: true });
  ok(r && r.hablar && r.gif && r.gif.emocion === 'celebracion' && !!r.gif.idea, '3 · la respuesta rápida de la voz híbrida trae gif { emocion, idea }' + (r && !r.gif ? ' (vino sin gif: ' + JSON.stringify(r).slice(0, 160) + ')' : ''));
  X.fluidaModelo_ = () => ({ hablar: 'Llegan dos personas hoy.' });
  const n = X.calleRapida_({ email: JUAN.email }, { texto: '¿Quién llega hoy?', voz_hibrida: true });
  ok(n && n.hablar && !n.gif, '3 · y sin emoción, sin gif');
  X.fluidaModelo_ = () => ({ hablar: '¡Felicidades, Juan!' });
  const e = X.calleRapida_({ email: JUAN.email }, { texto: '¡Lo logramos, cerramos el trato!', especulativo: true });
  ok(e && e.gif && e.gif.emocion === 'celebracion', '3 · también lo pensado antes (especulativo), que la app usa si la frase coincide');
}
{ const { X } = escena();
  X.opProcesar_ = () => ({ ok: true, alma: { texto: '¡Jaja, qué bien, Juan!' } });
  const r = X.calle_({ email: JUAN.email }, { texto: 'jajaja ya quedó todo listo', sin_audio: true, voz_hibrida: true });
  ok(r && r.hablar && r.gif && r.gif.emocion === 'alegria', '3 · la secretaria (acción calle) en la voz híbrida trae gif' + (r && !r.gif ? ' (vino: ' + JSON.stringify(r).slice(0, 160) + ')' : ''));
  const v = X.calle_({ email: JUAN.email }, { texto: 'jajaja ya quedó todo listo', sin_audio: true });
  ok(v && v.gif && v.gif.emocion === 'alegria', '3 · y en la voz local (la misma respuesta: el GIF no se pierde al cambiar de voz)');
  X.opProcesar_ = () => ({ ok: true, alma: { texto: 'Listo.' } });
  const a = X.calle_({ email: JUAN.email }, { texto: 'jajaja', sin_audio: true, voz_hibrida: true, aviso_id: 'a1' });
  ok(a && !a.gif, '3 · la respuesta a un aviso, sin gif');
}

/* 4 · la página */
{ const G = fs.readFileSync(path.join(RAIZ, 'js', 'alma-gif.js'), 'utf8'), I = fs.readFileSync(path.join(RAIZ, 'alma', 'inicio.html'), 'utf8');
  ok(/e\.tipo === "gif"\) mostrar\(e\.idea, e\.emocion\)/.test(G), '4 · el evento «gif» de la app pasa la idea y la emoción');
  ok(/PAUSA_ANCHA = 300000, PAUSA_TEL = 600000/.test(G), '4 · la pausa sigue siendo la de Juan (5 min ancho, 10 en el teléfono), la única');
  ok(/saltar\("pausa"\)/.test(G) && /saltar\("pantalla"\)/.test(G) && /saltar\("ocupado"\)/.test(G) && /saltados: van/.test(G), '4 · los que no muestra se cuentan (pausa, pantalla, ocupado) y viajan con el próximo pedido');
  ok(/AlmaGif\.evento\(e\)/.test(I) && /js\/alma-gif\.js\?v=2026-12-05/.test(I), '4 · el inicio pasa los eventos de la app a alma-gif.js (con su ?v= nuevo)');
}

/* 5 · la cuenta del día */
{ const { X, mem, R } = caja();
  X.paraClaudePrincipalSes_ = () => true;
  X.gifGiphy_ = () => ({ ok: true, url: 'https://media.giphy.com/media/x/giphy.gif', alt: 'x', fuente: 'giphy', credito: 'GIPHY', segundos: 6 });
  const r = X.gifApi_({}, 'happy dance', { emocion: 'alegria', saltados: { pausa: 2, pantalla: 1, ocupado: 0 } });
  X.gifApi_({}, 'happy dance', { emocion: 'alegria' });
  X.gifGiphy_ = () => null; X.gifDelCatalogo_ = () => null;
  X.gifApi_({}, 'slow clap', { emocion: 'broma' });
  const c = X.gifCuentaRobot_({});
  const d = c.dias && c.dias[0];
  ok(r.ok && d && d.pedidos === 3 && d.giphy === 1 && d.cache === 1 && d.sin_gif === 1 && d.pausa === 2 && d.pantalla === 1, '5 · la cuenta del día: pedidos, giphy, caché, sin GIF y los saltados' + (d ? ' (' + JSON.stringify(d) + ')' : ''));
  ok(d && d.por.alegria === 2 && d.por.broma === 1, '5 · y por emoción (la broma del agente aparte)');
  X.gifApi_({}, 'x', { emocion: '<script>' });
  ok(!JSON.stringify(gifCuenta(mem)).includes('script'), '5 · una emoción que no es de la lista cuenta como «otro»');
  ok(/case 'gif_cuenta': return json_\(gifCuentaRobot_\(body\)\)/.test(fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8')), '5 · el robot gif_cuenta la lee');
  ok(/case 'gif': return json_\(gifApi_\(ses, body\.idea, body\)\)/.test(fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8')), '5 · la acción gif pasa emocion y saltados');
}
function gifCuenta(mem) { try { return JSON.parse(mem.GIF_CUENTA || '{}'); } catch (e) { return {}; } }

process.exit(fallo);
