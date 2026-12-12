/* Notas de voz de Pruebas en español (Juan, 11-dic-2026): tres notas de «Tu versión» quedaron sin texto y otra se cortó.
   Revisa, con dobles (sin Google, OpenAI ni ElevenLabs):
   1. Una sola puerta: pruebaTranscribir_ existe una vez y pide el español (idioma 'es') sin cortar (PRUEBA_VOZ_MAX_ ≥ 10000);
      ningún archivo de Pruebas llama a transcribir_ ni a transcribirDiag_ por su cuenta.
   2. Con el español pedido, transcribirDiag_ empieza por ElevenLabs Scribe con language_code 'spa' y devuelve el texto
      entero (más de 1500 letras); Whisper pide 'es' y Gemini pide el español. Sin idioma, todo sigue como antes.
   3. Lo guardado no se corta: microAjustesJson_ guarda «Tu versión» (version) y el texto de voz hasta 10000.
   4. El robot prueba_nota_retranscribir existe en dsBotApi_ (solo con la llave del robot) y no avisa a la sesión.
   node .github/pruebas-transcripcion.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m, f) => { if (c) console.log('✓ ' + m); else { console.log('::error file=apps-script/' + (f || 'pruebaguiada.js') + '::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const COD = leer('Código.js'), PG = leer('pruebaguiada.js'), MP = leer('microproyectos.js');
function fuente(src, nombre) {
  const i = src.indexOf('function ' + nombre + '(');
  if (i < 0) return '';
  let k = src.indexOf('{', i), n = 0;
  for (; k < src.length; k++) { if (src[k] === '{') n++; else if (src[k] === '}' && --n === 0) break; }
  return src.slice(i, k + 1);
}
const sinComentarios = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');

/* 1 · una sola puerta */
const todos = fs.readdirSync(DIR).filter(f => /\.js$/.test(f));
const defs = todos.reduce((n, f) => n + (leer(f).match(/function pruebaTranscribir_\(/g) || []).length, 0);
ok(defs === 1, '1 · pruebaTranscribir_ está definida una sola vez (hay ' + defs + ')');
const puerta = fuente(PG, 'pruebaTranscribir_');
ok(/transcribirDiag_\(\s*blob\s*,\s*\{[^}]*idioma:\s*'es'/.test(puerta) && /max:\s*PRUEBA_VOZ_MAX_/.test(puerta), '1 · pruebaTranscribir_ pide el español y el largo de Pruebas');
const max = Number((PG.match(/var PRUEBA_VOZ_MAX_ = (\d+);/) || [])[1] || 0);
ok(max >= 10000, '1 · PRUEBA_VOZ_MAX_ deja notas largas enteras (' + max + ')');
todos.filter(f => /^prueba/.test(f)).forEach(f => {
  const s = sinComentarios(leer(f).replace(fuente(leer(f), 'pruebaTranscribir_'), ''));
  ok(!/\btranscribir(Diag)?_\(/.test(s), '1 · ' + f + ' transcribe solo por pruebaTranscribir_ (español), nunca con transcribir_ ni transcribirDiag_', f);
});
ok(/pruebaTranscribir_\(DriveApp\.getFileById\(adj\.id\)\.getBlob\(\)\)/.test(fuente(PG, 'pruebaAdjuntoTexto_')) && !/slice\(0,\s*1500\)/.test(fuente(PG, 'pruebaAdjuntoTexto_')),
  '1 · el audio de una nota o de «Tu versión» pasa por pruebaTranscribir_ y no se corta a 1500');

/* 2 · con dobles: Scribe en español primero y el texto entero */
const lista = (COD.match(/var STT_GEMINI_MODELOS_ = \[[^\]]*\];/) || [''])[0];
const codigo = [lista, fuente(COD, 'sttGeminiModelos_'), fuente(COD, 'transcribir_'), fuente(COD, 'transcribirDiag_'),
  (PG.match(/var PRUEBA_VOZ_MAX_ = \d+;/) || [''])[0], puerta].join('\n');
function caja(props, respuestas) {
  const llamadas = [];
  const ctx = {
    console: { log() {}, error() {} }, JSON, String, Math, Array, Date, Number, RegExp,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null) }) },
    CacheService: { getScriptCache: () => ({ put() {}, get: () => null }) },
    Utilities: { base64Encode: () => 'QUFB' }, registrarUso_: () => {},
    uf_: (url, o) => {
      llamadas.push({ url, o });
      const r = respuestas.shift() || { cod: 500, cuerpo: {} };
      return { getResponseCode: () => r.cod, getContentText: () => JSON.stringify(r.cuerpo) };
    }
  };
  vm.createContext(ctx); vm.runInContext(codigo, ctx);
  return { ctx, llamadas };
}
const blob = { getBytes: () => [1, 2, 3], getContentType: () => 'audio/mp4', setName() { return this; } };
const largo = 'Quiero que la tarjeta diga la hora en grande y que se mueva despacio. '.repeat(60).trim();
let c = caja({ GEMINI_KEY: 'g', OPENAI_KEY: 'o', ELEVENLABS_KEY: 'e' }, [{ cod: 200, cuerpo: { text: largo } }]);
let t = c.ctx.pruebaTranscribir_(blob);
ok(c.llamadas.length === 1 && /elevenlabs\.io\/v1\/speech-to-text/.test(c.llamadas[0].url) && c.llamadas[0].o.payload.language_code === 'spa',
  '2 · una nota de Pruebas va primero a ElevenLabs Scribe con language_code «spa»', 'Código.js');
ok(t === largo && t.length > 1500, '2 · el texto vuelve entero (' + t.length + ' letras, sin cortar a 1500)', 'Código.js');
c = caja({ GEMINI_KEY: 'g', OPENAI_KEY: 'o' }, [{ cod: 200, cuerpo: { candidates: [{ content: { parts: [{ text: 'hola' }] } }] } }]);
c.ctx.pruebaTranscribir_(blob);
ok(/espa[nñ]ol/.test(JSON.parse(c.llamadas[0].o.payload).contents[0].parts[0].text), '2 · sin llave de ElevenLabs, Gemini pide el español', 'Código.js');
c = caja({ OPENAI_KEY: 'o' }, [{ cod: 200, cuerpo: { text: 'hola' } }]);
c.ctx.pruebaTranscribir_(blob);
ok(c.llamadas[0].o.payload.language === 'es', '2 · Whisper pide el español', 'Código.js');
c = caja({ GEMINI_KEY: 'g', ELEVENLABS_KEY: 'e' }, [{ cod: 200, cuerpo: { candidates: [{ content: { parts: [{ text: 'hello' }] } }] } }]);
c.ctx.transcribir_(blob);
ok(/generativelanguage/.test(c.llamadas[0].url) && !/espa[nñ]ol/.test(JSON.parse(c.llamadas[0].o.payload).contents[0].parts[0].text),
  '2 · sin idioma (WhatsApp, dictado), transcribir_ sigue igual: Gemini primero, en el idioma que se habla', 'Código.js');

/* 3 · lo guardado no se corta */
const aj = fuente(MP, 'microAjustesJson_');
ok(/version/.test(aj) && /10000/.test(aj), '3 · microAjustesJson_ guarda «Tu versión» y la voz hasta 10000 letras', 'microproyectos.js');

/* 4 · el robot */
const bot = fuente(COD, 'dsBotApi_');
ok(/case 'prueba_nota_retranscribir':\s*return json_\(pruebaNotaRetranscribir_\(body\)\)/.test(bot), '4 · el robot prueba_nota_retranscribir vive en dsBotApi_ (solo con la llave del robot)', 'Código.js');
const re = fuente(PG, 'pruebaNotaRetranscribir_');
ok(/pruebaTranscribir_\(/.test(re) && !/pruebaParaSesion_\(/.test(re) && /notas_banco/.test(re), '4 · vuelve a transcribir por pruebaTranscribir_, corrige las notas del banco y no le avisa a la sesión');

if (fallo) { console.log('Pruebas · transcripción: hay que arreglar lo de arriba.'); process.exit(1); }
console.log('Pruebas · transcripción: OK');
