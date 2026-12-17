/* Arma kindle/letras.json (las letras en gzip y base64) y apps-script/kindleletras.js (lo que las lee) desde
   tools/kindleletras-fuente.js (legible). El Apps Script del Hub tiene tope de 5 MB (Decisión 021, .github/tamano-apps-script.js):
   el 16-dic-2026 los 150 KB de letras comprimidas salieron del proyecto (con la Agencia el Hub pasó el tope). Ahora se sirven
   de hub.spacioam.com/kindle/letras.json y kpLetras_() las lee de ahí una vez por ejecución, con la caché del script 6 h
   (en partes: la caché guarda hasta 100 KB por llave). La versión (KP_LETRAS_V_) es la huella del texto: si la fuente cambia,
   cambian la llave de la caché y el ?v= del enlace. Si cambias la fuente: node tools/kindleletras-comprimir.js (hay un check).
   node tools/kindleletras-comprimir.js [--revisar] */
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..'), FUENTE = path.join(__dirname, 'kindleletras-fuente.js');
const DEST = path.join(RAIZ, 'apps-script', 'kindleletras.js'), DEST_JSON = path.join(RAIZ, 'kindle', 'letras.json');
function letras() { const c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(FUENTE, 'utf8'), c); return JSON.parse(JSON.stringify(c.KP_LETRAS_)); }
function comprimidas() { return zlib.gzipSync(Buffer.from(JSON.stringify(letras()), 'utf8'), { level: 9, mtime: 0 }).toString('base64'); }
function version(z) { return crypto.createHash('sha256').update(z).digest('hex').slice(0, 12); }
function armarJson(z) { return JSON.stringify({ v: version(z), z: z }) + '\n'; }
function armar(z) {
  z = z || comprimidas();
  return '/* ═══ KINDLE · LAS LETRAS DE LA PANTALLA DE BLOQUEO (#1128 T4) ═══════════════════════════════════════════════════════\n' +
    '   No se edita a mano: lo arma node tools/kindleletras-comprimir.js desde tools/kindleletras-fuente.js (la fuente legible:\n' +
    '   contornos de Inter, Bebas Neue, Instrument Serif y Lora, licencia SIL Open Font License 1.1). Las letras van en gzip y\n' +
    '   base64 en hub.spacioam.com/kindle/letras.json, fuera del proyecto, para no pasar su tope de 5 MB (16-dic-2026);\n' +
    '   kpLetras_() las abre una vez por ejecución y la caché del script las guarda 6 h, en partes (hasta 100 KB por llave). */\n' +
    "var KP_LETRAS_V_ = '" + version(z) + "', KP_LETRAS_PARTE_ = 90000;\n" +
    "function kpLetras_() {\n" +
    "  if (!kpLetras_.v) kpLetras_.v = JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(kpLetrasZ_()), 'application/x-gzip')).getDataAsString('UTF-8'));\n" +
    "  return kpLetras_.v;\n" +
    "}\n" +
    "function kpLetrasZ_() {\n" +
    "  var c = CacheService.getScriptCache(), k = 'kpletras_' + KP_LETRAS_V_, n = Number(c.get(k) || 0), z = '', i, o = {};\n" +
    "  if (n) { var ks = []; for (i = 0; i < n; i++) ks.push(k + '_' + i); var p = c.getAll(ks); if (ks.every(function (x) { return p[x]; })) return ks.map(function (x) { return p[x]; }).join(''); }\n" +
    "  var r = uf_('https://hub.spacioam.com/kindle/letras.json?v=' + KP_LETRAS_V_, { muteHttpExceptions: true }), j = r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : {};\n" +
    "  if (j.v !== KP_LETRAS_V_ || !j.z) throw new Error('kpLetras_: hub.spacioam.com/kindle/letras.json no trae la versión ' + KP_LETRAS_V_ + ' (' + r.getResponseCode() + ')');\n" +
    "  z = j.z; for (i = 0; i * KP_LETRAS_PARTE_ < z.length; i++) o[k + '_' + i] = z.slice(i * KP_LETRAS_PARTE_, (i + 1) * KP_LETRAS_PARTE_);\n" +
    "  o[k] = String(i); try { c.putAll(o, 21600); } catch (e) { console.error('kpLetrasZ_: ' + e); }\n" +
    "  return z;\n" +
    "}\n";
}
module.exports = { letras, armar, armarJson, comprimidas, version, DEST, DEST_JSON };
if (require.main === module) {
  const z = comprimidas(), js = armar(z), json = armarJson(z);
  if (process.argv.includes('--revisar')) {
    const ok = fs.existsSync(DEST) && fs.readFileSync(DEST, 'utf8') === js && fs.existsSync(DEST_JSON) && fs.readFileSync(DEST_JSON, 'utf8') === json;
    console.log(ok ? '✓ apps-script/kindleletras.js y kindle/letras.json están al día con tools/kindleletras-fuente.js' : '::error::apps-script/kindleletras.js o kindle/letras.json no corresponden a tools/kindleletras-fuente.js: corre node tools/kindleletras-comprimir.js');
    process.exit(ok ? 0 : 1);
  }
  fs.writeFileSync(DEST, js); fs.writeFileSync(DEST_JSON, json);
  console.log('Listo: ' + path.relative(RAIZ, DEST) + ' (' + Math.round(js.length / 1024) + ' KB) y ' + path.relative(RAIZ, DEST_JSON) + ' (' + Math.round(json.length / 1024) + ' KB)');
}
