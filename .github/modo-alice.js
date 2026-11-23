/* Prueba del Modo Alice en el Hub (apps-script/alice.js, Hub #988) con dobles de ElevenLabs y Google: sin internet.
   Revisa que:
   1. sin sesión de administrador no da voz, ni traducción, ni token (gastan créditos);
   2. aliceVoz pide la voz de Alma (qpGRZJK2msOprnlnBj0M) con eleven_turbo_v2_5, speed 1.08, previous_text e idioma; si
      turbo falla, sigue con eleven_flash_v2_5; sin créditos para y lo dice (pausa) sin probar el otro modelo;
   3. aliceVoz sin ELEVENLABS_KEY dice por qué, y el motivo nunca lleva la llave;
   4. aliceTraducir usa el endpoint gratis de Google (gtx), junta los pedazos y devuelve el idioma que detectó; si Google
      falla, LanguageApp; un idioma que no es de Alice no se pide;
   5. aliceToken pide el token de un uso de Scribe con la llave en el encabezado y solo devuelve el token;
   6. PRIVADO: nada se guarda (ni Propiedades, ni caché) y el texto nunca va al registro.
   node .github/modo-alice.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function caja(props, respuestas, o) {
  o = o || {};
  const llamadas = [], registro = [], escritos = [];
  const log = (...a) => registro.push(a.join(' '));
  const ctx = {
    console: { log, warn: log, error: log }, JSON, Date, Math, String, Number, Object, Array, RegExp, encodeURIComponent,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { escritos.push(k); } }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put: k => escritos.push('cache:' + k) }) },
    Utilities: { base64Encode: b => Buffer.from(b).toString('base64') },
    LanguageApp: { translate: (t, de, a) => { llamadas.push({ url: 'LanguageApp', de, a }); if (o.languageApp === false) throw new Error('no'); return '[' + a + '] ' + t; } },
    uf_: (url, op) => {
      llamadas.push({ url, op: op || {}, cuerpo: op && op.payload ? JSON.parse(op.payload) : null });
      const [code, cuerpo] = respuestas.length ? respuestas.shift() : [200, ''];
      return { getResponseCode: () => code, getContentText: () => cuerpo, getBlob: () => ({ getBytes: () => [109, 112, 51] }) };
    },
    chatSesAdm_: s => (s && s.email ? { email: s.email } : null)
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'alice.js'), 'utf8'), ctx);
  return { ctx, llamadas, registro, escritos };
}
const ses = { email: 'juan@x' };
const FRASE = 'El tren a Florencia sale del andén seis';

{ const c = caja({ ELEVENLABS_KEY: 'k' }, []);
  const a = c.ctx.aliceVoz_(null, { texto: FRASE }), b = c.ctx.aliceTraducir_({}, { texto: 'hi', a: 'es' }), t = c.ctx.aliceToken_(null);
  ok(!a.ok && !b.ok && !t.ok && a.error === 'session' && !c.llamadas.length, 'sin sesión de administrador: ni voz, ni traducción, ni token, sin llamar a nadie'); }

{ const c = caja({ ELEVENLABS_KEY: 'llave-secreta' }, [[200, '']]);
  const r = c.ctx.aliceVoz_(ses, { texto: FRASE, idioma: 'es', previo: 'Buenos días a todos.' });
  const l = c.llamadas[0];
  ok(r.ok && r.audio === Buffer.from([109, 112, 51]).toString('base64'), 'aliceVoz devuelve el audio en base64');
  ok(/text-to-speech\/qpGRZJK2msOprnlnBj0M\?output_format=mp3_/.test(l.url) && l.op.headers['xi-api-key'] === 'llave-secreta', 'la voz de Alma de Alice, con la llave en el encabezado (nunca en la app)');
  ok(l.cuerpo.model_id === 'eleven_turbo_v2_5' && l.cuerpo.voice_settings.speed === 1.08 && l.cuerpo.previous_text === 'Buenos días a todos.' && l.cuerpo.language_code === 'es',
    'turbo v2.5, speed 1.08, previous_text y el idioma'); }

{ const c = caja({ ELEVENLABS_KEY: 'k' }, [[500, '{"detail":{"message":"boom"}}'], [200, '']]);
  const r = c.ctx.aliceVoz_(ses, { texto: FRASE, idioma: 'xx' });
  ok(r.ok && c.llamadas.length === 2 && c.llamadas[1].cuerpo.model_id === 'eleven_flash_v2_5', 'turbo falla → sigue con eleven_flash_v2_5');
  ok(!('language_code' in c.llamadas[0].cuerpo) && !('previous_text' in c.llamadas[0].cuerpo), 'un idioma que no es de Alice no se manda; sin frase previa, sin previous_text'); }

{ const c = caja({ ELEVENLABS_KEY: 'k' }, [[401, JSON.stringify({ detail: { status: 'quota_exceeded', message: 'quota' } })]]);
  const r = c.ctx.aliceVoz_(ses, { texto: FRASE });
  ok(!r.ok && r.pausa && /créditos/.test(r.motivo) && c.llamadas.length === 1, 'sin créditos: lo dice, pausa y no prueba el otro modelo'); }

{ const c = caja({}, []);
  const r = c.ctx.aliceVoz_(ses, { texto: FRASE });
  ok(!r.ok && /ELEVENLABS_KEY/.test(r.motivo) && r.pausa && !c.llamadas.length, 'sin llave: dice por qué, sin llamar a ElevenLabs'); }

{ const c = caja({ ELEVENLABS_KEY: 'llave-secreta' }, [[401, '{"detail":{"status":"invalid_api_key"}}']]);
  const r = c.ctx.aliceVoz_(ses, { texto: FRASE });
  ok(JSON.stringify(r).indexOf('llave-secreta') < 0, 'el motivo nunca lleva la llave'); }

{ const c = caja({}, [[200, JSON.stringify([[['Hola, ', 'Hello, ', null], ['mundo.', 'world.', null]], null, 'en'])]]);
  const r = c.ctx.aliceTraducir_(ses, { texto: 'Hello, world.', a: 'es' });
  ok(r.ok && r.texto === 'Hola, mundo.' && r.de === 'en' && /client=gtx/.test(c.llamadas[0].url) && /sl=auto&tl=es/.test(c.llamadas[0].url),
    'aliceTraducir: gtx de Google, junta los pedazos y dice el idioma que detectó'); }

{ const c = caja({}, [[429, 'Too Many Requests']]);
  const r = c.ctx.aliceTraducir_(ses, { texto: 'Bonjour', de: 'fr', a: 'es' });
  ok(r.ok && r.texto === '[es] Bonjour' && r.por === 'languageapp', 'Google responde 429 → LanguageApp de respaldo'); }

{ const c = caja({}, [[500, '']], { languageApp: false });
  const r = c.ctx.aliceTraducir_(ses, { texto: 'Bonjour', a: 'es' });
  ok(!r.ok, 'si los dos fallan, lo dice (la app pone el original)'); }

{ const c = caja({}, []);
  const r = c.ctx.aliceTraducir_(ses, { texto: 'Hola', a: 'ja' });
  ok(!r.ok && !c.llamadas.length, 'un idioma que no es de Alice no se pide'); }

{ const c = caja({ ELEVENLABS_KEY: 'llave-secreta' }, [[200, JSON.stringify({ token: 'tok-1' })]]);
  const r = c.ctx.aliceToken_(ses);
  ok(r.ok && r.token === 'tok-1' && /single-use-token\/realtime_scribe$/.test(c.llamadas[0].url) && c.llamadas[0].op.headers['xi-api-key'] === 'llave-secreta' && c.llamadas[0].op.method === 'post',
    'aliceToken: token de un uso de Scribe pedido con la llave del Hub'); }

{ const c = caja({ ELEVENLABS_KEY: 'k' }, [[500, ''], [500, ''], [200, '[[["x","y"]],null,"en"]']]);
  c.ctx.aliceVoz_(ses, { texto: FRASE, idioma: 'es', previo: 'Antes' });
  c.ctx.aliceTraducir_(ses, { texto: FRASE, a: 'en' });
  ok(!c.escritos.length, 'privado: nada se guarda en Propiedades ni en caché');
  ok(!c.registro.some(l => l.indexOf('Florencia') >= 0 || l.indexOf('Antes') >= 0), 'privado: el texto nunca va al registro'); }

process.exit(fallo);
