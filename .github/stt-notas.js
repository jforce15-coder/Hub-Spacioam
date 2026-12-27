/* Notas de voz (Guardia 26-nov-2026): una nota de voz de un huésped por WhatsApp salió «no se pudo transcribir». Revisa,
   con dobles (sin Google, OpenAI ni ElevenLabs), transcribirDiag_ de apps-script/Código.js:
   1. Si el primer modelo de Gemini no existe (404), prueba el siguiente (gemini-flash-latest, gemini-2.5-flash) y transcribe.
   2. Una llave mala (403) o un inaudible no recorren todos los modelos: pasan a la vía siguiente.
   3. Cada intento queda anotado (vía, modelo, código) sin el audio ni el texto, y transcribir_ sigue devolviendo el texto.
   4. Sin GEMINI_KEY lo dice en los intentos; con todo fallando, texto vacío (el webhook pone «no se pudo transcribir»).
   6. Los tiempos: tramos [{ t, dur, texto }] con Scribe (cortados por pausa) y Whisper (verbose_json); vacío con Gemini; el
      texto no cambia, un fallo de los tramos no lo pierde, sinEleven se respeta y las reuniones (confVoces_) salen igual.
   node .github/stt-notas.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=apps-script/Código.js::' + m); fallo = 1; } };
const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
const CONF = fs.readFileSync(path.join(DIR, 'conferencia.js'), 'utf8');
function fuente(nombre, SRC = COD) {
  const i = SRC.indexOf('function ' + nombre + '(');
  if (i < 0) return '';
  let k = SRC.indexOf('{', i), n = 0;
  for (; k < SRC.length; k++) { if (SRC[k] === '{') n++; else if (SRC[k] === '}' && --n === 0) break; }
  return SRC.slice(i, k + 1);
}
const lista = (COD.match(/var STT_GEMINI_MODELOS_ = \[[^\]]*\];/) || [''])[0];
ok(/gemini-flash-latest/.test(lista), '0 · la lista de modelos de Gemini incluye el alias que Google mantiene al día (gemini-flash-latest)');
const codigo = [lista, fuente('sttGeminiModelos_'), fuente('transcribir_'), fuente('transcribirDiag_'),
  (CONF.match(/var STT_PAUSA_ = [\d.]+;/) || [''])[0], fuente('sttAgrupar_', CONF), fuente('sttTramosDe_', CONF), fuente('confVoces_', CONF)].join('\n');
ok(!/gemini-2\.0-flash/.test(codigo), '0 · la transcripción ya no fija gemini-2.0-flash');

function caja(props, respuestas) {
  const cache = {}, llamadas = [], cuerpos = [];
  const ctx = {
    console: { log() {}, error() {} }, JSON, String, Math, Array, Date, Number, RegExp,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null) }) },
    CacheService: { getScriptCache: () => ({ put: (k, v) => { cache[k] = v; }, get: k => cache[k] || null }) },
    Utilities: { base64Encode: () => 'QUFB' },
    registrarUso_: () => {},
    uf_: (url, o) => {
      llamadas.push(url); cuerpos.push(o.payload);
      const r = respuestas.shift() || { cod: 500, cuerpo: {} };
      return { getResponseCode: () => r.cod, getContentText: () => JSON.stringify(r.cuerpo) };
    }
  };
  vm.createContext(ctx); vm.runInContext(codigo, ctx);
  return { ctx, cache, llamadas, cuerpos };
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

const robot = COD.indexOf("case 'stt_probar'") > 0 && COD.indexOf("case 'stt_estado'") > 0;
ok(robot, '5 · el robot tiene stt_estado y stt_probar');

/* 6 · los tiempos de cada tramo */
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const pal = (text, start, end, speaker_id) => ({ type: 'word', text, start, end, speaker_id });
const esp = (start, end, speaker_id) => ({ type: 'spacing', text: ' ', start, end, speaker_id });
const words = [esp(0, 0.5), pal('Hola', 0.5, 0.9), esp(0.9, 1.6), pal('Alma.', 1.6, 2), { type: 'audio_event', text: '(risas)', start: 2, end: 9 }, esp(2, 12.3), pal('Sigo', 12.3, 12.7), esp(12.7, 12.8), pal('aquí.', 12.8, 13.25)];
const scribe = { cod: 200, cuerpo: { text: ' Hola Alma. (risas) Sigo aquí. ', words } };
c = caja({ ELEVENLABS_KEY: 'e' }, [scribe]); d = c.ctx.transcribirDiag_(blob, { idioma: 'es' });
ok(igual(d.tramos, [{ t: 0.5, dur: 1.5, texto: 'Hola Alma.' }, { t: 12.3, dur: 0.95, texto: 'Sigo aquí.' }]), '6 · Scribe: una pausa larga corta el tramo y una corta no; el silencio no cuenta en dur');
ok(d.texto === 'Hola Alma. (risas) Sigo aquí.', '6 · Scribe: el texto es el de siempre, no el de los tramos');
ok(c.cache.stt_ultimo.indexOf('Hola') < 0, '6 · la caché stt_ultimo tampoco guarda los tramos');
c = caja({ ELEVENLABS_KEY: 'e' }, [{ cod: 200, cuerpo: { text: 'sin palabras' } }]); d = c.ctx.transcribirDiag_(blob);
ok(d.texto === 'sin palabras' && igual(d.tramos, []), '6 · sin words ni segments: el texto y los tramos vacíos');
c = caja({ ELEVENLABS_KEY: 'e' }, [{ cod: 200, cuerpo: { text: 'texto a salvo', words: [null] } }]); d = c.ctx.transcribirDiag_(blob);
ok(d.texto === 'texto a salvo' && igual(d.tramos, []) && c.llamadas.length === 1, '6 · si los tramos fallan, el texto sale igual y no se paga otra vía');
c = caja({ OPENAI_KEY: 'o', ELEVENLABS_KEY: 'e' }, [{ cod: 200, cuerpo: { text: ' Uno. Dos.', segments: [{ start: 0, end: 1.234, text: ' Uno.' }, { start: 61.5, end: 63, text: ' Dos.' }, { start: 63, end: 64, text: ' ' }] } }]);
d = c.ctx.transcribirDiag_(blob, { idioma: 'es', sinEleven: true });
ok(c.cuerpos[0].response_format === 'verbose_json' && d.texto === 'Uno. Dos.' && igual(d.tramos, [{ t: 0, dur: 1.23, texto: 'Uno.' }, { t: 61.5, dur: 1.5, texto: 'Dos.' }]), '6 · Whisper: pide verbose_json y sus segments son los tramos');
ok(c.llamadas.length === 1 && !c.llamadas.some(u => /elevenlabs/.test(u)), '6 · con sinEleven, los tramos nunca salen de ElevenLabs (Decisión 093)');
c = caja({ ELEVENLABS_KEY: 'e' }, [scribe]); d = c.ctx.transcribirDiag_(blob, { sinEleven: true });
ok(d.texto === '' && igual(d.tramos, []) && c.llamadas.length === 0, '6 · con sinEleven y sin otra llave, no llama a ElevenLabs ni para medir');
c = caja({ GEMINI_KEY: 'k' }, [texto('hola')]); d = c.ctx.transcribirDiag_(blob);
ok(d.texto === 'hola' && igual(d.tramos, []), '6 · Gemini no da tiempos: tramos vacíos');
const frase = 'a'.repeat(300);
c = caja({ OPENAI_KEY: 'o' }, [{ cod: 200, cuerpo: { text: [frase, frase].join(' '), segments: [{ start: 0, end: 5, text: frase }, { start: 5, end: 9, text: frase }] } }]);
d = c.ctx.transcribirDiag_(blob, { max: 500 });
ok(d.texto.length === 500 && d.tramos.length === 1, '6 · si el texto se corta en max, no vuelve un tramo que pasa del corte');
ok(c.ctx.confVoces_({ words: [pal('Buenas', 1, 1.4, 'speaker_0'), esp(1.4, 9, 'speaker_0'), pal('tardes.', 9, 9.4, 'speaker_0'), pal('Hola.', 75.8, 76, 'speaker_1')] }, 1)
  === '[parte 2 · 00:01] Persona 1: Buenas tardes.\n[parte 2 · 01:15] Persona 2: Hola.' && c.ctx.confVoces_({ text: 'solo texto' }, 0) === 'solo texto',
  '6 · las reuniones siguen cortando por quién habla (no por pausa) y con el mismo formato');
console.log(fallo ? 'Notas de voz: FALLA' : 'Notas de voz: OK');
process.exit(fallo);
