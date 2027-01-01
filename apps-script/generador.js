/* ═══ RUTA PROPIA: EL GENERADOR DE IMÁGENES Y VIDEOS DEL HUB (Juan, 17-dic-2026: «Sí, vamos por partes con la generación
   propia»; specs/2026-12-17-generacion-propia/ y specs/2026-12-17-generacion-propia-construir/) ════════════════════════════
   Lo que eligió Juan: fotos por Google directo (siempre el Nano Banana más nuevo), videos simples con Wan, Higgsfield solo
   para lo complejo, y un mes de datos para decidir si cancela el plan de Higgsfield.
   Decisión 102 (docs/decisiones/102-ruta-propia-higgsfield-solo-lo-complejo.md).
   · UNA sola función genera imágenes: generarImagen_. Llama a Google directo por una de dos puertas (genImagenVia_): la API
     de Gemini con GEMINI_KEY si existe, y si no, Vertex AI con la cuenta de servicio del cerebro (cerConfig_ y cerToken_ de
     cerebro.js, la que ya paga BigQuery; 17-dic-2026: GEMINI_KEY no estaba en las Propiedades). Usa el primer modelo de
     genImagenModelos_: la propiedad GEN_IMAGEN_MODELO (para pasar al más nuevo sin tocar
     código) y después GEN_IMAGEN_MODELOS_, del más nuevo al anterior conocido. Si un modelo no existe (404 o «not found»),
     pasa al siguiente; una llave mala, la facturación apagada o un bloqueo de contenido no pasan: se dice claro qué falta.
   · UNA sola función genera videos simples: generarVideo_. Usa Wan por Alibaba Model Studio (DashScope) si la llave
     DASHSCOPE_API_KEY existe (Ajustes › Llaves). Sin ella, o si el video es complejo (el chef del día), devuelve la ruta de
     hoy (Higgsfield, desde una sesión) sin romper nada y lo deja anotado (GEN_RUTA_DE_HOY).
   · Higgsfield no tiene API para el Hub: lo complejo lo genera una sesión de Claude Code con Higgsfield y lo anota con el
     robot generacion_anotar (ruta higgsfield, créditos). Así el registro tiene las tres rutas.
   · Cada generación queda en IA_USO (la hoja que leen Gasto de Alma y el Reporte del día) con la función
     «Generación · <imagen|video> · <ruta>» (gastoGenFuncion_ de gasto.js, el único que arma ese nombre), el modelo y el
     costo estimado. Gasto de Alma y el Reporte del día la sacan de «Claude · tokens» y la ponen en su proveedor (Google,
     Otros de Alma). A los 30 días de la primera, el Reporte del día trae la comparación por ruta (genComparar_).
   · Todo lo generado queda privado en el Drive de alma@ (carpeta GEN_CARPETA), nunca con enlace.
   · Pirámide: .github/generador.js falla si otra parte del código llama directo a un generador de imágenes o videos.
     Robot (dsBotApi_, con la llave del robot):
       { action: 'generar_imagen', texto, aspecto?, tamano?, para, ruta?, devolver? }
       { action: 'generar_video', texto, para, aspecto?, imagen_url?, segundos?, complejo?, ruta? }   (ruta «local»: la IA local en la nube, nubeia.js)
       { action: 'generar_video_estado', tarea }
       { action: 'generacion_anotar', ruta: 'higgsfield', tipo, modelo, creditos, para }
       { action: 'generador_estado', listar? }      (listar: los modelos de imagen y video que Google ofrece a esa llave)
       { action: 'generacion_comparar', dias? }     (lo gastado por ruta y si conviene el plan de Higgsfield) */

/* Del más nuevo al anterior conocido. Para cambiar al más nuevo sin tocar código: propiedad GEN_IMAGEN_MODELO. */
var GEN_IMAGEN_MODELOS_ = ['gemini-nano-banana-3', 'gemini-3-pro-image-preview', 'gemini-2.5-flash-image'];
var GEN_ASPECTOS_ = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'];
var GEN_TAMANOS_ = ['1K', '2K', '4K'];
/* Precio de lista por imagen (USD), del estudio del 17-dic-2026 (forma.md). Se ajusta sin tocar código con la propiedad
   GEN_PRECIOS: {"<parte del modelo>": {"1K":…, "2K":…, "4K":…}} o {"<parte del modelo>": <usd por segundo de video>}. */
var GEN_PRECIO_IMAGEN_ = [
  { re: /nano-banana-3/, p: { '1K': 0.0336, '2K': 0.0504, '4K': 0.113 } },
  { re: /pro-image/, p: { '1K': 0.134, '2K': 0.134, '4K': 0.24 } },
  { re: /flash-image/, p: { '1K': 0.039, '2K': 0.039, '4K': 0.039 } }
];
var GEN_IMAGEN_USD_ = 0.05;   // sin precio conocido para ese modelo: el de Nano Banana 3 a 2K
/* Wan por DashScope (Alibaba Model Studio, región internacional). Modelos de fábrica: propiedades GEN_VIDEO_MODELO (texto
   a video) y GEN_VIDEO_MODELO_IMAGEN (foto a video). Precio por segundo, estimado (página de precios de Model Studio). */
var GEN_WAN_HOST_ = 'https://dashscope-intl.aliyuncs.com';
var GEN_WAN_T2V_ = 'wan2.2-t2v-plus', GEN_WAN_I2V_ = 'wan2.2-i2v-flash';
var GEN_WAN_TAMANOS_ = { '16:9': '832*480', '9:16': '480*832', '1:1': '624*624' };
var GEN_PRECIO_SEG_ = [{ re: /(i2v|kf2v)-flash/, usd: 0.036 }, { re: /t2v-plus/, usd: 0.02 }, { re: /wan2\.[5-9]|wan3/, usd: 0.10 }];
var GEN_VIDEO_USD_SEG_ = 0.10;
var GEN_USD_CREDITO_ = 0.053;   // un crédito de Higgsfield en USD (tabla de planes del Hub, 17-dic-2026); propiedad GEN_USD_CREDITO
var GEN_COMPARAR_DIAS_ = 30, GEN_COMPARAR_VENTANA_ = 14;   // la comparación sale en el Reporte del día del día 30 al 44
var GEN_RAIZ_ = 'Alma · Ruta propia';
var GEN_BASE64_MAX_ = 8 * 1024 * 1024;
var GEN_VERTEX_REGION_ = 'global';   // los modelos de imagen nuevos viven en «global»; propiedad GEN_VERTEX_REGION para otra

/* ── Pequeñas (puras) ── */
function genImagenModelos_(prop) {
  var l = [];
  [String(prop || '').trim()].concat(GEN_IMAGEN_MODELOS_).forEach(function (m) { if (m && l.indexOf(m) < 0) l.push(m); });
  return l;
}
function genPreciosProp_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('GEN_PRECIOS') || '{}') || {}; } catch (e) { return {}; }
}
function genPrecioImagen_(modelo, tamano, prop) {
  var m = String(modelo || ''), t = GEN_TAMANOS_.indexOf(tamano) >= 0 ? tamano : '2K';
  var k = Object.keys(prop || {}).filter(function (x) { return m.indexOf(x) >= 0; })[0];
  if (k && prop[k] && typeof prop[k] === 'object' && prop[k][t] != null) return Number(prop[k][t]) || 0;
  var P = GEN_PRECIO_IMAGEN_.filter(function (x) { return x.re.test(m); })[0];
  return P ? P.p[t] : GEN_IMAGEN_USD_;
}
/* Google cobra por separado lo que lee (texto e imágenes), lo que piensa y la imagen. US$ por millón de tokens: [entrada, texto y pensar, imagen].
   https://ai.google.dev/gemini-api/docs/pricing (leída el 1-ene-2027, tarifa Standard). Cada imagen que lee: 1120 tokens en los Gemini 3
   (https://ai.google.dev/gemini-api/docs/media-resolution, el mismo día). */
var GEN_TOKENS_USD_ = [{ re: /nano-banana-3/, p: [1.5, 7.5, 30] }, { re: /3-pro-image/, p: [2, 12, 120] }, { re: /2\.5-flash-image/, p: [0.3, 2.5, 30] }];
var GEN_LEE_IMAGEN_ = 1120, GEN_LEE_TEXTO_ = 2000;   // el texto va hasta 4000 letras: a 2 letras por token, hacia arriba
var GEN_PIENSA_ = 2000;                              // lo que apartamos para pensar: Google no da un máximo ni deja ponerlo; en «minimal» debería sobrar
var GEN_SALE_MAX_ = 65536;                           // lo más que puede escribir y pensar en una respuesta (https://aistudio.google.com/docs/models/gemini-nano-banana-3, leída el 1-ene-2027)
function genMargen_(modelo) { return GEN_SALE_MAX_ * (genTarifa_(modelo) || [0, 0])[1] / 1e6; }
function genTarifa_(modelo) { return (GEN_TOKENS_USD_.filter(function (x) { return x.re.test(modelo); })[0] || {}).p || null; }
/* Cuánto puede costar una imagen que lee nImg de referencia, hacia arriba. null: no sabemos la tarifa de ese modelo. */
function genEstimaImagen_(modelo, tamano, nImg, prop) {
  var t = genTarifa_(modelo); return t && genPrecioImagen_(modelo, tamano, prop) + ((GEN_LEE_TEXTO_ + GEN_LEE_IMAGEN_ * nImg) * t[0] + GEN_PIENSA_ * t[1]) / 1e6;
}
/* Lo que costó de verdad, por los tokens que dice Google (usageMetadata). null: no lo dice completo o no sabemos la tarifa. */
function genCostoTokens_(modelo, u, salio) {
  var t = genTarifa_(modelo); if (!t || !u || !(Number(u.promptTokenCount) > 0)) return null;
  var sale = Number(u.candidatesTokenCount) || 0, det = u.candidatesTokensDetails, img = Array.isArray(det) ? 0 : sale;
  if (Array.isArray(det)) det.forEach(function (x) { if (x && x.modality === 'IMAGE') img += Number(x.tokenCount) || 0; });
  if (salio && !img) return null;
  return (Number(u.promptTokenCount) * t[0] + (Math.max(0, sale - img) + (Number(u.thoughtsTokenCount) || 0)) * t[1] + img * t[2]) / 1e6;
}
function genPrecioVideo_(modelo, segundos, prop) {
  var m = String(modelo || ''), s = Math.max(1, Number(segundos) || 5);
  var k = Object.keys(prop || {}).filter(function (x) { return m.indexOf(x) >= 0; })[0];
  if (k && typeof prop[k] === 'number') return Math.round(prop[k] * s * 1e4) / 1e4;
  var P = GEN_PRECIO_SEG_.filter(function (x) { return x.re.test(m); })[0];
  return Math.round((P ? P.usd : GEN_VIDEO_USD_SEG_) * s * 1e4) / 1e4;
}
/* Qué dice un error de Google: 'modelo' (no existe: pasa al siguiente), 'facturacion', 'llave', 'cupo' u 'otro'. */
function genErrorGoogle_(cod, texto) {
  var t = String(texto || '');
  if (cod === 404 || (cod === 400 && /not found|is not supported|unsupported model|model .*does not exist/i.test(t))) return 'modelo';
  if (/billing|FAILED_PRECONDITION|free[_ ]tier|limit: ?0\b/i.test(t)) return 'facturacion';
  if (cod === 401 || cod === 403 || /API key not valid|API_KEY_INVALID|PERMISSION_DENIED/i.test(t)) return 'llave';
  if (cod === 429) return 'cupo';
  return 'otro';
}
var GEN_ERROR_TEXTO_ = {
  facturacion: 'El proyecto de Google de GEMINI_KEY no tiene la facturación activa (Nano Banana no tiene capa gratis): actívala en Google Cloud › Facturación de ese proyecto.',
  llave: 'La llave de Google (GEMINI_KEY) no sirve o no tiene permiso para generar imágenes: revísala en las Propiedades del script.',
  vertex_facturacion: 'El proyecto de Google Cloud del cerebro no tiene la facturación activa para Vertex AI: actívala en Google Cloud › Facturación.',
  vertex_llave: 'Vertex AI no deja a la cuenta del cerebro generar imágenes: activa «Vertex AI API» en el proyecto y dale el rol «Usuario de Vertex AI».',
  cupo: 'Google dice que se pasó el cupo de imágenes de ese proyecto: espera un rato o sube el límite en Google Cloud.',
  modelo: 'Ninguno de los modelos de imagen existe para esta llave: revisa GEN_IMAGEN_MODELO con generador_estado { listar: true }.'
};
function genSlug_(s) { return String(s || 'sin-para').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'sin-para'; }

/* Por qué puerta va Google: 'api' (GEMINI_KEY) o 'vertex' (la cuenta del cerebro). La propiedad GEN_IMAGEN_VIA la fuerza.
   → { via, url (sin el modelo), headers } o { error }. */
function genImagenVia_() {
  var P = PropertiesService.getScriptProperties(), forzada = String(P.getProperty('GEN_IMAGEN_VIA') || '').trim();
  var llave = forzada === 'vertex' ? '' : llave_('GEMINI_KEY');
  if (llave) return { via: 'api', url: 'https://generativelanguage.googleapis.com/v1beta/models/', headers: { 'x-goog-api-key': llave } };
  var c = forzada === 'api' || typeof cerConfig_ !== 'function' ? null : cerConfig_();
  if (!c) return { error: 'Falta cómo llamar a Google: ni GEMINI_KEY ni la cuenta de servicio del cerebro (BQ_PROYECTO y BQ_CUENTA) están en las Propiedades del script.' };
  var loc = String(P.getProperty('GEN_VERTEX_REGION') || GEN_VERTEX_REGION_).trim(), host = loc === 'global' ? 'aiplatform.googleapis.com' : loc + '-aiplatform.googleapis.com';
  try { return { via: 'vertex', url: 'https://' + host + '/v1/projects/' + c.proyecto + '/locations/' + loc + '/publishers/google/models/', headers: { Authorization: 'Bearer ' + cerToken_(c) } }; }
  catch (e) { return { error: 'La cuenta de servicio del cerebro no dio permiso: ' + String(e.message || e).slice(0, 140) }; }
}

/* ── La carpeta privada (se crea una vez; su id queda en GEN_CARPETA). Nunca con enlace. ── */
function genCarpeta_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('GEN_CARPETA');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder(GEN_RAIZ_); p.setProperty('GEN_CARPETA', f.getId());
  return f;
}
function genGuardar_(blob, nombre) {
  var a = genCarpeta_().createFile(blob.setName(nombre));
  return { id: a.getId(), nombre: nombre, mime: blob.getContentType(), bytes: blob.getBytes().length };
}

/* ── El registro de gasto: una fila en IA_USO por generación (gasto.js arma el nombre de la función). ── */
function genAnotar_(o) {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('GEN_DESDE')) p.setProperty('GEN_DESDE', Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd'));
  var det = [String(o.para || '').slice(0, 60), o.detalle || '', o.creditos != null ? 'créditos ' + Number(o.creditos) : ''].filter(Boolean).join(' · ');
  registrarUso_({ app: 'ALMA', funcion: gastoGenFuncion_(o.tipo, o.ruta), detalle: det, modelo: o.modelo, usd: Number(o.usd) || 0, ms: o.ms, ok: o.ok !== false, usage: {} });
}
function genUltimo_(o) { try { CacheService.getScriptCache().put('gen_ultimo', JSON.stringify(Object.assign({ ts: new Date().toISOString() }, o)), 21600); } catch (e) {} }

/* ── generarImagen_: la ÚNICA que genera imágenes. o = { texto, aspecto ('4:3'), tamano ('2K'), para (quién la pide, p. ej.
   «trips · ciudad»), imagenes?: [{ mime, base64 }] (referencias), ruta?: 'higgsfield' (lo complejo), devolver? } ── */
function generarImagen_(o) {
  o = o || {};
  var texto = String(o.texto || '').trim(), para = String(o.para || '').trim();
  if (!texto) return { ok: false, error: 'Falta el texto de la imagen.' };
  if (!para) return { ok: false, error: 'Falta «para»: quién la pide (p. ej. «trips · ciudad»), así el gasto dice en qué se fue.' };
  if (o.ruta === 'higgsfield') return { ok: false, ruta: 'higgsfield', pendiente: true,
    mensaje: 'Lo complejo va por Higgsfield, que no tiene API para el Hub: lo genera una sesión con Higgsfield y lo anota con generacion_anotar.' };
  if (genRutaLocal_('imagen', o.ruta)) return genLocal_('imagen', o, texto, para);
  var aspecto = GEN_ASPECTOS_.indexOf(o.aspecto) >= 0 ? o.aspecto : '4:3', tamano = GEN_TAMANOS_.indexOf(o.tamano) >= 0 ? o.tamano : '2K';
  var V = genImagenVia_();
  if (V.error) return { ok: false, ruta: 'google', error: V.error };
  var P = PropertiesService.getScriptProperties(), modelos = genImagenModelos_(P.getProperty('GEN_IMAGEN_MODELO')), fijo = String(o.modelo || ''), intentos = [], precios = genPreciosProp_();
  var partes = [{ text: texto.slice(0, 4000) }].concat((o.imagenes || []).slice(0, 4).map(function (x) { return { inline_data: { mime_type: String(x.mime || 'image/jpeg'), data: String(x.base64 || '') } }; }));
  /* o.calculado (Modo creador): US$ que se calcularon. Con él, el gasto anota lo que Google cobró, también sin foto o sin poder guardarla; los demás siguen igual. */
  var real = o.calculado != null, anota = function (usd, bien, nota) { genAnotar_({ tipo: 'imagen', ruta: 'google', modelo: modelo, usd: usd, ms: ms, para: para, detalle: aspecto + ' ' + tamano + ' · ' + V.via + (nota || ''), ok: bien }); };
  /* o.modelo: el que se aprobó con su precio (Modo creador). Se usa ese o ninguno: nunca pasa solo al siguiente. */
  if (fijo) { if (modelos.indexOf(fijo) < 0) return { ok: false, ruta: 'google', clase: 'modelo', error: GEN_ERROR_TEXTO_.modelo }; modelos = [fijo]; }
  for (var i = 0; i < modelos.length; i++) {
    var modelo = modelos[i], t0 = Date.now();
    /* Nano Banana (2.5 Flash Image) no acepta imageSize: solo los nuevos. */
    var conf = { aspectRatio: aspecto }; if (!/2\.5-flash-image/.test(modelo)) conf.imageSize = tamano;
    var gc = { responseModalities: ['IMAGE'], imageConfig: conf }; if (o.pensar && /nano-banana-3/.test(modelo)) gc.thinkingConfig = { thinkingLevel: o.pensar };   // lo que piensa también se cobra
    var r, cod, cuerpo, j;
    try {
      r = uf_(V.url + encodeURIComponent(modelo) + ':generateContent', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: V.headers,
        payload: JSON.stringify({ contents: [{ role: 'user', parts: partes }], generationConfig: gc })
      });
      cod = r.getResponseCode(); cuerpo = r.getContentText() || ''; j = {}; try { j = JSON.parse(cuerpo); } catch (e) {}
    } catch (e) { var ms = Date.now() - t0; if (real) try { anota(o.calculado, false, ' · dudoso'); } catch (x) { console.error('genAnotar_: ' + x); }   // no contestó: pudo cobrarse
      intentos.push({ modelo: modelo, error: String(e).slice(0, 160) }); genUltimo_({ tipo: 'imagen', ok: false, intentos: intentos }); return { ok: false, ruta: 'google', error: 'No pude llamar a Google: ' + String(e).slice(0, 120), intentos: intentos }; }
    ms = Date.now() - t0;
    if (cod >= 300) {
      var msg = String((j.error && j.error.message) || cuerpo).slice(0, 200), clase = genErrorGoogle_(cod, msg);
      intentos.push({ via: V.via, modelo: modelo, codigo: cod, clase: clase, error: msg.slice(0, 160) });
      if (clase === 'modelo') continue;   // ese modelo no existe: el anterior conocido
      genUltimo_({ tipo: 'imagen', ok: false, intentos: intentos });
      var txt = (V.via === 'vertex' && GEN_ERROR_TEXTO_['vertex_' + clase]) || GEN_ERROR_TEXTO_[clase] || ('Google respondió ' + cod + ': ' + msg.slice(0, 120));
      return { ok: false, ruta: 'google', via: V.via, modelo: modelo, clase: clase, error: txt, intentos: intentos };
    }
    var cand = (j.candidates || [])[0] || {}, ps = (cand.content || {}).parts || [];
    var img = ps.map(function (x) { return x.inlineData || x.inline_data; }).filter(function (x) { return x && x.data; })[0];
    var cobrado = genCostoTokens_(modelo, j.usageMetadata, !!img);
    if (real) try { anota(cobrado == null ? o.calculado : cobrado, !!img); } catch (e) { console.error('genAnotar_: ' + e); }   // antes de guardar: si el Drive falla, ya quedó; y si la hoja falla, la foto pagada no se pierde
    if (!img) {
      var por = (j.promptFeedback && j.promptFeedback.blockReason) || cand.finishReason || 'sin imagen';
      intentos.push({ modelo: modelo, codigo: cod, error: 'sin imagen: ' + por });
      genUltimo_({ tipo: 'imagen', ok: false, intentos: intentos });
      return { ok: false, ruta: 'google', modelo: modelo, sinImagen: true, cobrado: cobrado, error: 'Google no devolvió imagen (' + por + '): cambia el texto.', intentos: intentos };
    }
    var mime = String(img.mimeType || img.mime_type || 'image/png'), ext = /jpe?g/.test(mime) ? 'jpg' : 'png';
    var blob = Utilities.newBlob(Utilities.base64Decode(img.data), mime);
    var nombre = 'img-' + Utilities.formatDate(new Date(), CFG.TZ, 'yyyyMMdd-HHmmss') + '-' + genSlug_(para) + '.' + ext;
    var archivo, usd = genPrecioImagen_(modelo, tamano, precios);
    try { archivo = genGuardar_(blob, nombre); } catch (e) { if (!real) throw e; intentos.push({ modelo: modelo, error: 'no se pudo guardar' }); return { ok: false, ruta: 'google', modelo: modelo, cobrado: cobrado, error: 'No pude guardar la imagen.', intentos: intentos }; }
    intentos.push({ via: V.via, modelo: modelo, codigo: cod });
    if (!real) anota(usd);
    genUltimo_({ tipo: 'imagen', ok: true, modelo: modelo, intentos: intentos });
    var res = { ok: true, ruta: 'google', via: V.via, modelo: modelo, usd: usd, cobrado: cobrado, ms: ms, archivo: archivo, intentos: intentos };
    if (o.devolver && archivo.bytes <= GEN_BASE64_MAX_) res.base64 = img.data;
    return res;
  }
  genUltimo_({ tipo: 'imagen', ok: false, intentos: intentos });
  return { ok: false, ruta: 'google', clase: 'modelo', error: GEN_ERROR_TEXTO_.modelo, intentos: intentos };
}

/* ── generarVideo_: la ÚNICA que genera videos simples. o = { texto, para, aspecto ('9:16'), imagen_url? (foto a video),
   segundos?, complejo? }. Wan por DashScope es asíncrono: devuelve la tarea y generarVideoEstado_ la trae y la anota. ── */
function genSinLlave_(motivo) {
  var p = PropertiesService.getScriptProperties(), x = {};
  try { x = JSON.parse(p.getProperty('GEN_RUTA_DE_HOY') || '{}') || {}; } catch (e) { x = {}; }
  x.n = (Number(x.n) || 0) + 1; x.ultimo = new Date().toISOString(); x.motivo = motivo;
  p.setProperty('GEN_RUTA_DE_HOY', JSON.stringify(x));
  console.log('Ruta propia · video por la ruta de hoy (' + motivo + ')');
  return x;
}
function generarVideo_(o) {
  o = o || {};
  var texto = String(o.texto || '').trim(), para = String(o.para || '').trim();
  if (!texto) return { ok: false, error: 'Falta el texto del video.' };
  if (!para) return { ok: false, error: 'Falta «para»: quién lo pide (p. ej. «video gratis de usuario»).' };
  if (o.complejo) return { ok: false, ruta: 'higgsfield', pendiente: true,
    mensaje: 'Lo complejo (el chef del día y lo que se revisa cuadro por cuadro) sigue en Higgsfield: lo genera una sesión y lo anota con generacion_anotar.' };
  if (genRutaLocal_('video', o.ruta)) return genLocal_('video', o, texto, para);
  var llave = llave_('DASHSCOPE_API_KEY');
  if (!llave) { genSinLlave_('falta DASHSCOPE_API_KEY'); return { ok: false, ruta: 'higgsfield', pendiente: true, motivo: 'sin_llave',
    mensaje: 'Falta la llave de Wan (DASHSCOPE_API_KEY, en Ajustes › Llaves): este video va por la ruta de hoy (Higgsfield, desde una sesión) y se anota con generacion_anotar.' }; }
  var P = PropertiesService.getScriptProperties(), img = /^https:\/\//.test(String(o.imagen_url || '')) ? String(o.imagen_url) : '';
  var modelo = img ? (P.getProperty('GEN_VIDEO_MODELO_IMAGEN') || GEN_WAN_I2V_) : (P.getProperty('GEN_VIDEO_MODELO') || GEN_WAN_T2V_);
  var aspecto = GEN_WAN_TAMANOS_[o.aspecto] ? o.aspecto : '9:16', seg = /wan2\.[5-9]|wan3/.test(modelo) ? (Number(o.segundos) === 10 ? 10 : 5) : 5;
  var param = img ? { resolution: '720P' } : { size: GEN_WAN_TAMANOS_[aspecto] };
  if (/wan2\.[5-9]|wan3/.test(modelo)) param.duration = seg;
  param.prompt_extend = true;
  var input = { prompt: texto.slice(0, 1500) }; if (img) input.img_url = img;
  var r, j = {}, cod;
  try {
    r = uf_(GEN_WAN_HOST_ + '/api/v1/services/aigc/video-generation/video-synthesis', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + llave, 'X-DashScope-Async': 'enable' }, payload: JSON.stringify({ model: modelo, input: input, parameters: param }) });
    cod = r.getResponseCode(); try { j = JSON.parse(r.getContentText() || '{}'); } catch (e) {}
  } catch (e) { return { ok: false, ruta: 'wan', error: 'No pude llamar a Wan: ' + String(e).slice(0, 120) }; }
  var tarea = j.output && j.output.task_id;
  if (cod >= 300 || !tarea) {
    var msg = String(j.message || j.code || (r && r.getContentText()) || '').slice(0, 160);
    genUltimo_({ tipo: 'video', ok: false, codigo: cod, error: msg });
    return { ok: false, ruta: 'wan', modelo: modelo, error: cod === 401 || cod === 403 ? 'La llave de Wan (DASHSCOPE_API_KEY) no sirve: revísala en Ajustes › Llaves.' : 'Wan respondió ' + cod + ': ' + msg };
  }
  var T = genTareas_(); T[tarea] = { t: Date.now(), modelo: modelo, seg: seg, para: para.slice(0, 60), aspecto: aspecto };
  genTareasGuardar_(T);
  return { ok: true, ruta: 'wan', modelo: modelo, pendiente: true, tarea: tarea, mensaje: 'Wan tarda unos minutos: pide generar_video_estado con esta tarea.' };
}
function genTareas_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('GEN_TAREAS') || '{}') || {}; } catch (e) { return {}; } }
function genTareasGuardar_(T) {
  var ks = Object.keys(T).sort(function (a, b) { return T[b].t - T[a].t; }).slice(0, 20), o = {};   // solo las últimas 20
  ks.forEach(function (k) { o[k] = T[k]; });
  PropertiesService.getScriptProperties().setProperty('GEN_TAREAS', JSON.stringify(o));
}
/* Trae una tarea de Wan: si terminó, guarda el video en el Drive privado y anota el gasto UNA vez. */
function generarVideoEstado_(tarea) {
  tarea = String(tarea || '').trim();
  if (/^nia[a-z0-9]+$/.test(tarea)) return genLocalEstado_(tarea);
  var T = genTareas_(), x = T[tarea];
  if (!x) return { ok: false, error: 'No conozco esa tarea (solo las que pidió el Hub, las últimas 20).' };
  if (x.archivo) return { ok: true, ruta: 'wan', estado: 'listo', modelo: x.modelo, usd: x.usd, archivo: x.archivo };
  var llave = llave_('DASHSCOPE_API_KEY'); if (!llave) return { ok: false, error: 'Falta la llave de Wan (DASHSCOPE_API_KEY).' };
  var j = {};
  try { j = JSON.parse(uf_(GEN_WAN_HOST_ + '/api/v1/tasks/' + encodeURIComponent(tarea), { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + llave } }).getContentText() || '{}'); }
  catch (e) { return { ok: false, error: 'No pude preguntarle a Wan: ' + String(e).slice(0, 120) }; }
  var out = j.output || {}, est = String(out.task_status || '');
  if (est === 'FAILED' || est === 'CANCELED' || est === 'UNKNOWN') { x.fallo = est; T[tarea] = x; genTareasGuardar_(T); return { ok: false, ruta: 'wan', estado: 'fallo', error: String(out.message || est).slice(0, 160) }; }
  if (est !== 'SUCCEEDED' || !out.video_url) return { ok: true, ruta: 'wan', estado: 'en_proceso', wan: est || 'sin estado' };
  var v = uf_(String(out.video_url), { muteHttpExceptions: true });
  if (v.getResponseCode() >= 300) return { ok: false, ruta: 'wan', estado: 'listo', error: 'No pude bajar el video de Wan (' + v.getResponseCode() + ').' };
  var seg = Number((j.usage || {}).video_duration || (j.usage || {}).duration) || x.seg;
  var nombre = 'video-' + Utilities.formatDate(new Date(), CFG.TZ, 'yyyyMMdd-HHmmss') + '-' + genSlug_(x.para) + '.mp4';
  x.archivo = genGuardar_(v.getBlob().setContentType('video/mp4'), nombre); x.usd = genPrecioVideo_(x.modelo, seg, genPreciosProp_());
  T[tarea] = x; genTareasGuardar_(T);
  genAnotar_({ tipo: 'video', ruta: 'wan', modelo: x.modelo, usd: x.usd, ms: Date.now() - x.t, para: x.para, detalle: seg + ' s ' + x.aspecto });
  return { ok: true, ruta: 'wan', estado: 'listo', modelo: x.modelo, usd: x.usd, archivo: x.archivo };
}

/* ── La IA local en la nube (nubeia.js, Decisión 120 (docs/decisiones/120-ia-local-en-la-nube.md)): la puerta para que lo audiovisual vaya a
   nuestra máquina con GPU (ComfyUI: FLUX.1 schnell para imágenes, Wan 2.2 5B para video). Va por ahí si quien llama pide
   ruta «local», o si la propiedad GEN_IMAGEN_RUTA / GEN_VIDEO_RUTA dice «local» (para pasar todo sin tocar código).
   Es asíncrona como Wan: devuelve la tarea y generarVideoEstado_ la trae (sirve para imágenes y videos locales). ── */
var GEN_LOCAL_ESPERA_MS_ = 270000;   // 4,5 min: cabe en los 6 min de Apps Script
function genRutaLocal_(tipo, ruta) {
  if (ruta === 'local') return true;
  if (ruta) return false;
  return String(PropertiesService.getScriptProperties().getProperty(tipo === 'video' ? 'GEN_VIDEO_RUTA' : 'GEN_IMAGEN_RUTA') || '').trim() === 'local';
}
function genLocal_(tipo, o, texto, para) {
  var r = nubePedir_({ tipo: tipo, texto: texto, para: para, aspecto: o.aspecto, segundos: o.segundos }, 'Ruta propia · ' + para);
  if (!r.ok) return { ok: false, ruta: 'local', error: r.error };
  /* devolver (el Estudio de motion): una imagen se espera aquí mismo, hasta GEN_LOCAL_ESPERA_MS_ (máquina fría: arranca y carga). */
  if (o.devolver && tipo === 'imagen') {
    var fin = Date.now() + GEN_LOCAL_ESPERA_MS_, e = null;
    while (Date.now() < fin) {
      Utilities.sleep(5000);
      e = genLocalEstado_(r.tarea.id);
      if (e.estado !== 'en_proceso') break;
    }
    if (e && e.estado === 'listo' && e.archivo) {
      var f = DriveApp.getFileById(e.archivo.id), bytes = f.getBlob().getBytes();
      return { ok: true, ruta: 'local', usd: e.usd, archivo: e.archivo, base64: bytes.length <= GEN_BASE64_MAX_ ? Utilities.base64Encode(bytes) : undefined };
    }
    if (e && e.estado === 'fallo') return { ok: false, ruta: 'local', error: e.error };
    return { ok: false, ruta: 'local', pendiente: true, tarea: r.tarea.id, error: 'La IA local todavía la está haciendo (la máquina estaba apagada): vuelve a pedirla en unos minutos.' };
  }
  return { ok: true, ruta: 'local', pendiente: true, tarea: r.tarea.id, maquina: r.maquina, aviso: r.aviso || '',
    mensaje: 'La IA local lo hace en unos minutos (más si la máquina estaba apagada): pide generar_video_estado con esta tarea.' };
}
function genLocalEstado_(tarea) {
  var r = nubeResultado_(tarea);
  if (!r.ok) return { ok: false, ruta: 'local', error: r.error };
  if (r.estado === 'hecha') return { ok: true, ruta: 'local', estado: 'listo', usd: r.usd, archivo: r.archivo, segundos_gpu: r.segundos_gpu };
  if (r.estado === 'pendiente' || r.estado === 'tomada') return { ok: true, ruta: 'local', estado: 'en_proceso', local: r.estado };
  return { ok: false, ruta: 'local', estado: 'fallo', error: r.resumen || r.estado };
}

/* ── Lo que una sesión genera con Higgsfield (lo complejo) también se anota: créditos, sin dólares (ya los paga el plan). ── */
function genAnotarHiggsfield_(b) {
  var tipo = b.tipo === 'video' ? 'video' : b.tipo === 'imagen' ? 'imagen' : '', cr = Number(b.creditos);
  if (String(b.ruta || 'higgsfield') !== 'higgsfield') return { ok: false, error: 'Solo se anota a mano la ruta higgsfield: Google y Wan se anotan solos.' };
  if (!tipo) return { ok: false, error: 'tipo: imagen o video.' };
  if (!(cr > 0 && cr < 1000)) return { ok: false, error: 'creditos: los créditos que costó (Higgsfield los dice en el trabajo).' };
  if (!String(b.para || '').trim() || !String(b.modelo || '').trim()) return { ok: false, error: 'Faltan modelo y para.' };
  genAnotar_({ tipo: tipo, ruta: 'higgsfield', modelo: String(b.modelo).slice(0, 60), usd: 0, para: String(b.para), creditos: Math.round(cr * 100) / 100 });
  return { ok: true, anotado: { tipo: tipo, ruta: 'higgsfield', creditos: Math.round(cr * 100) / 100 } };
}

/* ── La comparación por ruta (Ticket 3). Pura: filas de IA_USO [ts, app, funcion, detalle, …, usd (10)], el plan de
   Higgsfield al mes en USD (null = falta el dato), los días y el USD por crédito. ── */
function genCompararDe_(filas, planMes, dias, usdCredito, ahora) {
  dias = Math.max(1, Number(dias) || GEN_COMPARAR_DIAS_); ahora = ahora || Date.now();
  var desde = ahora - dias * 864e5, R = { google: { n: 0, usd: 0 }, wan: { n: 0, usd: 0 }, higgsfield: { n: 0, creditos: 0 } };
  (filas || []).forEach(function (v) {
    var t = v[0] instanceof Date ? v[0].getTime() : Date.parse(v[0]); if (!(t >= desde && t <= ahora)) return;
    var g = gastoGen_(v[2]); if (!g || !R[g.ruta] || String(v[12]) === 'no') return;
    R[g.ruta].n++;
    if (g.ruta === 'higgsfield') { var m = /créditos ([\d.]+)/.exec(String(v[3] || '')); R.higgsfield.creditos += m ? Number(m[1]) || 0 : 0; }
    else R[g.ruta].usd += Number(v[10]) || 0;
  });
  var r2 = function (x) { return Math.round(x * 100) / 100; };
  var propia = r2(R.google.usd + R.wan.usd), valorHf = r2(R.higgsfield.creditos * (Number(usdCredito) || GEN_USD_CREDITO_));
  var plan = planMes == null ? null : r2(Number(planMes) * dias / 30);
  var out = { ok: true, dias: dias, ruta_propia: { usd: propia, imagenes: R.google.n, videos: R.wan.n, google_usd: r2(R.google.usd), wan_usd: r2(R.wan.usd) },
    higgsfield: { generaciones: R.higgsfield.n, creditos: r2(R.higgsfield.creditos), valor_usd: valorHf, plan_usd: plan } };
  var base = 'En ' + dias + ' días, la Ruta propia costó US$' + propia + ' (' + R.google.n + ' imágenes por Google, ' + R.wan.n + ' videos por Wan). Higgsfield: ' +
    R.higgsfield.n + ' generaciones, ' + r2(R.higgsfield.creditos) + ' créditos (≈US$' + valorHf + ')';
  if (plan == null) { out.veredicto = 'falta_dato'; out.texto = base + '. Falta el precio del plan de Higgsfield en la tabla de gastos para decir si conviene.'; return out; }
  out.ahorro_mes = r2((plan - valorHf) * 30 / dias);
  if (valorHf < plan) { out.veredicto = 'cancelar'; out.texto = base + ' contra el plan de US$' + plan + '. Conviene cancelar el plan: lo que usas de Higgsfield vale menos que lo que pagas (ahorro ≈US$' + out.ahorro_mes + ' al mes si lo complejo se paga por uso).'; }
  else { out.veredicto = 'seguir'; out.texto = base + ' contra el plan de US$' + plan + '. Todavía conviene el plan: lo que usas de Higgsfield pasa lo que pagas.'; }
  return out;
}
function genComparar_(dias) {
  var sh = ssAlma_().getSheetByName('IA_USO'), filas = [];
  if (sh && sh.getLastRow() >= 2) { var n = sh.getLastRow(), ini = Math.max(2, n - 60000); filas = sh.getRange(ini, 1, n - ini + 1, USO_CAB_.length).getValues(); }
  var mes = gastoMesDe_(Date.now()), plan = null;
  gastoPlanes_().filter(function (p) { return p.prov === 'higgsfield' && p.tipo !== 'una_vez'; }).forEach(function (p) {
    var v = gastoPlanEnMes_(p, mes); if (v == null) return; plan = (plan || 0) + v;
  });
  var uc = Number(PropertiesService.getScriptProperties().getProperty('GEN_USD_CREDITO')) || GEN_USD_CREDITO_;
  var r = genCompararDe_(filas, plan, dias, uc);
  r.desde = PropertiesService.getScriptProperties().getProperty('GEN_DESDE') || '';
  return r;
}
/* ¿Toca la comparación en el Reporte del día? Del día 30 al 44 desde la primera generación anotada (GEN_DESDE). Pura con desde. */
function genCompararToca_(desde, dia) {
  if (!/^\d{4}-\d\d-\d\d$/.test(String(desde || '')) || !/^\d{4}-\d\d-\d\d$/.test(String(dia || ''))) return false;
  var edad = Math.round((Date.parse(dia + 'T12:00:00Z') - Date.parse(desde + 'T12:00:00Z')) / 864e5);
  return edad >= GEN_COMPARAR_DIAS_ && edad <= GEN_COMPARAR_DIAS_ + GEN_COMPARAR_VENTANA_;
}
function genCompararSiToca_(dia) {
  var desde = PropertiesService.getScriptProperties().getProperty('GEN_DESDE') || '';
  return genCompararToca_(desde, dia) ? genComparar_(GEN_COMPARAR_DIAS_) : null;
}

/* ── El estado (sin llaves): qué llaves hay, qué modelos, lo último y los videos que cayeron a la ruta de hoy. ── */
function genEstado_(listar) {
  var P = PropertiesService.getScriptProperties(), u = null, sl = null;
  try { u = JSON.parse(CacheService.getScriptCache().get('gen_ultimo') || 'null'); } catch (e) {}
  try { sl = JSON.parse(P.getProperty('GEN_RUTA_DE_HOY') || '{}'); } catch (e) {}
  var r = { ok: true, llaves: { google: !!llave_('GEMINI_KEY'), vertex: typeof cerConfig_ === 'function' && !!cerConfig_(), wan: !!llave_('DASHSCOPE_API_KEY') }, modelos_imagen: genImagenModelos_(P.getProperty('GEN_IMAGEN_MODELO')),
    video: { texto: P.getProperty('GEN_VIDEO_MODELO') || GEN_WAN_T2V_, foto: P.getProperty('GEN_VIDEO_MODELO_IMAGEN') || GEN_WAN_I2V_ },
    desde: P.getProperty('GEN_DESDE') || '', sin_llave: sl, ultimo: u, tareas: Object.keys(genTareas_()).length };
  if (listar && r.llaves.google) {
    try {
      var j = JSON.parse(uf_('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', { muteHttpExceptions: true, headers: { 'x-goog-api-key': llave_('GEMINI_KEY') } }).getContentText() || '{}');
      r.google_modelos = (j.models || []).filter(function (m) { return /image|banana|veo|imagen/i.test(m.name); })
        .map(function (m) { return { modelo: String(m.name).replace(/^models\//, ''), nombre: m.displayName || '', metodos: m.supportedGenerationMethods || [] }; });
      if (j.error) r.google_error = String(j.error.message || '').slice(0, 160);
    } catch (e) { r.google_error = String(e).slice(0, 160); }
  }
  return r;
}

/* ── Robot ── */
function genRobot_(b) {
  b = b || {};
  switch (b.action) {
    case 'generar_imagen': return generarImagen_({ texto: b.texto, aspecto: b.aspecto, tamano: b.tamano, para: b.para, ruta: b.ruta, imagenes: b.imagenes, devolver: !!b.devolver });
    case 'generar_video': return generarVideo_({ texto: b.texto, para: b.para, aspecto: b.aspecto, imagen_url: b.imagen_url, segundos: b.segundos, complejo: !!b.complejo, ruta: b.ruta });
    case 'generar_video_estado': return generarVideoEstado_(b.tarea);
    case 'generacion_anotar': return genAnotarHiggsfield_(b);
    case 'generador_estado': return genEstado_(!!b.listar);
    case 'generacion_comparar': return genComparar_(b.dias);
  }
  return { ok: false, error: 'acción desconocida' };
}
