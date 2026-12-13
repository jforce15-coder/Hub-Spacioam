/* Arma apps-script/kindleletras.js (comprimido) desde tools/kindleletras-fuente.js (legible).
   El Apps Script del Hub tiene tope de 5 MB (Decisión 021, .github/tamano-apps-script.js): los 310 KB de contornos en texto
   suben como gzip en base64 (~40 %), y kpLetras_() los abre una vez por ejecución, solo cuando el Kindle dibuja letras
   (Utilities.ungzip, como vozlocaltope.js). Si cambias la fuente: node tools/kindleletras-comprimir.js (hay un check).
   node tools/kindleletras-comprimir.js [--revisar] */
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const RAIZ = path.join(__dirname, '..'), FUENTE = path.join(__dirname, 'kindleletras-fuente.js'), DEST = path.join(RAIZ, 'apps-script', 'kindleletras.js');
function letras() { const c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(FUENTE, 'utf8'), c); return JSON.parse(JSON.stringify(c.KP_LETRAS_)); }
function armar() {
  const z = zlib.gzipSync(Buffer.from(JSON.stringify(letras()), 'utf8'), { level: 9, mtime: 0 }).toString('base64');
  return '/* ═══ KINDLE · LAS LETRAS DE LA PANTALLA DE BLOQUEO (#1128 T4), COMPRIMIDAS ═══════════════════════════════════════════\n' +
    '   No se edita a mano: lo arma node tools/kindleletras-comprimir.js desde tools/kindleletras-fuente.js (la fuente legible:\n' +
    '   contornos de Inter, Bebas Neue, Instrument Serif y Lora, licencia SIL Open Font License 1.1). Van en gzip y base64 para no\n' +
    '   pasar el tope de 5 MB del Apps Script (13-dic-2026); kpLetras_() las abre una vez por ejecución. */\n' +
    "var KP_LETRAS_Z_ = '" + z + "';\n" +
    "function kpLetras_() {\n" +
    "  if (!kpLetras_.v) kpLetras_.v = JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(KP_LETRAS_Z_), 'application/x-gzip')).getDataAsString('UTF-8'));\n" +
    "  return kpLetras_.v;\n" +
    "}\n";
}
module.exports = { letras, armar, DEST };
if (require.main === module) {
  const nuevo = armar();
  if (process.argv.includes('--revisar')) {
    const ok = fs.existsSync(DEST) && fs.readFileSync(DEST, 'utf8') === nuevo;
    console.log(ok ? '✓ apps-script/kindleletras.js está al día con tools/kindleletras-fuente.js' : '::error::apps-script/kindleletras.js no corresponde a tools/kindleletras-fuente.js: corre node tools/kindleletras-comprimir.js');
    process.exit(ok ? 0 : 1);
  }
  fs.writeFileSync(DEST, nuevo); console.log('Listo: ' + path.relative(RAIZ, DEST) + ' (' + Math.round(nuevo.length / 1024) + ' KB)');
}
