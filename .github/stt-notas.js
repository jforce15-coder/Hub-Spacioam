/* Notas de voz (Guardia 26-nov-2026): una nota de voz de un huésped por WhatsApp salió «no se pudo transcribir». Revisa,
   con dobles (sin Google, OpenAI ni ElevenLabs), transcribirDiag_ de apps-script/Código.js:
   1. Si el primer modelo de Gemini no existe (404), prueba el siguiente (gemini-flash-latest, gemini-2.5-flash) y transcribe.
   2. Una llave mala (403) o un inaudible no recorren todos los modelos: pasan a la vía siguiente.
   3. Cada intento queda anotado (vía, modelo, código) sin el audio ni el texto, y transcribir_ sigue devolviendo el texto.
   4. Sin GEMINI_KEY lo dice en los intentos; con todo fallando, texto vacío (el webhook pone «no se pudo transcribir»).
   node .github/stt-notas.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=apps-script/Código.js::' + m); fallo = 1; } };
const SRC = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
function fuente(nombre) {
  const i = SRC.indexOf('function ' + nombre + '(');
  if (i < 0) return '';
  let k = SRC.indexOf('{', i), n = 0;
  for (; k < SRC.length; k++) { if (SRC[k] === '{') n++; else if (SRC[k] === '}' && --n === 0) break; }
  return SRC.slice(i, k + 1);
}
const lista = (SRC.match(/var STT_GEMINI_MODELOS_ = \[[^\]]*\];/) || [''])[0];
ok(/gemini-flash-latest/.test(lista), '0 · la lista de modelos de Gemini incluye el alias que Google mantiene al día (gemini-flash-latest)');
const codigo = [lista, fuente('sttGeminiModelos_'), fuente('transcribir_'), fuente('transcribirDiag_')].join('\n');
ok(!/gemini-2\.0-flash/.test(codigo), '0 · la transcripción ya no fija gemini-2.0-flash');

function caja(props, respuestas) {
  const cache = {}, llamadas = [];
  const ctx = {
    console: { log() {}, error() {} }, JSON, String, Math, Array, Date, Number, RegExp,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null) }) },
    CacheService: { getScriptCache: () => ({ put: (k, v) => { cache[k] = v; }, get: k => cache[k] || null }) },
    Utilities: { base64Encode: () => 'QUFB' },
    registrarUso_: () => {},
    uf_: (url, o) => {
      llamadas.push(url);
      const r = respuestas.shift() || { cod: 500, cuerpo: {} };
      return { getResponseCode: () => r.cod, getContentText: () => JSON.stringify(r.cuerpo) };
    }
  };
  vm.createContext(ctx); vm.runInContext(codigo, ctx);
  return { ctx, cache, llamadas };
}
const blob = { getBytes: () => [1, 2, 3], getContentType: () => 'audio/ogg', setName() { return this; } };
const texto = t => ({ cod: 200, cuerpo: { candidates: [{ content: { parts: [{ text: t }] } }] } });
const no404 = { cod: 404, cuerpo: { error: { message: 'models/gemini-2.0-flash is not found for API version v1beta' } } };

/* 1 · el modelo que no existe pasa al siguiente */
let c = caja({ GEMINI_KEY: 'k', GEMINI_MODELO: 'gemini-2.0-flash' }, [no404, texto('Hola Alma, ya me entregaron los apartamentos')]);
let d = c.ctx.transcribirDiag_(blob);
ok(d.texto === 'Hola Alma, ya me entregaron los apartamentos', '1 · con GEMINI_MODELO retirado (404), el siguiente modelo transcribe');
ok(/gemini-2\.0-flash/.test(c.llamadas[0]) && /gemini-flash-latest/.test(c.llamadas[1]), '1 · prueba primero GEMINI_MODELO y luego gemini-flash-latest');
ok(d.intentos.length === 2 && d.intentos[0].codigo === 404 && d.intentos[1].via === 'gemini' && !d.intentos[1].error, '1 · los dos intentos quedan anotados');

/* 2 · una llave mala no recorre todos los modelos; pasa a Whisper */
c = caja({ GEMINI_KEY: 'k', OPENAI_KEY: 'o' }, [{ cod: 403, cuerpo: { error: { message: 'API key not valid' } } }, { cod: 200, cuerpo: { text: 'nota por whisper' } }]);
d = c.ctx.transcribirDiag_(blob);
ok(d.texto === 'nota por whisper' && c.llamadas.length === 2 && /openai/.test(c.llamadas[1]), '2 · una llave mala de Gemini pasa directo a Whisper (no prueba los otros modelos)');
c = caja({ GEMINI_KEY: 'k' }, [texto('[inaudible]')]);
d = c.ctx.transcribirDiag_(blob);
ok(d.texto === '' && c.llamadas.length === 1 && d.intentos[0].error === 'inaudible', '2 · un inaudible no vuelve a cobrar con otro modelo');

/* 3 · lo que se guarda */
c = caja({ GEMINI_KEY: 'k' }, [texto('dato privado del huésped')]);
ok(c.ctx.transcribir_(blob) === 'dato privado del huésped', '3 · transcribir_ sigue devolviendo el texto');
ok(c.cache.stt_ultimo && c.cache.stt_ultimo.indexOf('dato privado') < 0 && JSON.parse(c.cache.stt_ultimo).ok === true, '3 · la caché stt_ultimo guarda los intentos, nunca el texto');

/* 4 · sin llaves */
c = caja({}, []);
d = c.ctx.transcribirDiag_(blob);
ok(d.texto === '' && d.intentos.some(x => x.error === 'sin GEMINI_KEY') && c.llamadas.length === 0, '4 · sin GEMINI_KEY lo dice y no llama a nadie');

const robot = SRC.indexOf("case 'stt_probar'") > 0 && SRC.indexOf("case 'stt_estado'") > 0;
ok(robot, '5 · el robot tiene stt_estado y stt_probar');
console.log(fallo ? 'Notas de voz: FALLA' : 'Notas de voz: OK');
process.exit(fallo);
