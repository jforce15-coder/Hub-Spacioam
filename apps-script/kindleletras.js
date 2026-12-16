/* ═══ KINDLE · LAS LETRAS DE LA PANTALLA DE BLOQUEO (#1128 T4) ═══════════════════════════════════════════════════════
   No se edita a mano: lo arma node tools/kindleletras-comprimir.js desde tools/kindleletras-fuente.js (la fuente legible:
   contornos de Inter, Bebas Neue, Instrument Serif y Lora, licencia SIL Open Font License 1.1). Las letras van en gzip y
   base64 en hub.spacioam.com/kindle/letras.json, fuera del proyecto, para no pasar su tope de 5 MB (16-dic-2026);
   kpLetras_() las abre una vez por ejecución y la caché del script las guarda 6 h, en partes (hasta 100 KB por llave). */
var KP_LETRAS_V_ = '8f00047a6f96', KP_LETRAS_PARTE_ = 90000;
function kpLetras_() {
  if (!kpLetras_.v) kpLetras_.v = JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(kpLetrasZ_()), 'application/x-gzip')).getDataAsString('UTF-8'));
  return kpLetras_.v;
}
function kpLetrasZ_() {
  var c = CacheService.getScriptCache(), k = 'kpletras_' + KP_LETRAS_V_, n = Number(c.get(k) || 0), z = '', i, o = {};
  if (n) { var ks = []; for (i = 0; i < n; i++) ks.push(k + '_' + i); var p = c.getAll(ks); if (ks.every(function (x) { return p[x]; })) return ks.map(function (x) { return p[x]; }).join(''); }
  var r = uf_('https://hub.spacioam.com/kindle/letras.json?v=' + KP_LETRAS_V_, { muteHttpExceptions: true }), j = r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : {};
  if (j.v !== KP_LETRAS_V_ || !j.z) throw new Error('kpLetras_: hub.spacioam.com/kindle/letras.json no trae la versión ' + KP_LETRAS_V_ + ' (' + r.getResponseCode() + ')');
  z = j.z; for (i = 0; i * KP_LETRAS_PARTE_ < z.length; i++) o[k + '_' + i] = z.slice(i * KP_LETRAS_PARTE_, (i + 1) * KP_LETRAS_PARTE_);
  o[k] = String(i); try { c.putAll(o, 21600); } catch (e) { console.error('kpLetrasZ_: ' + e); }
  return z;
}
