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
       { action: 'generar_imagen', texto, aspecto?, tamano?, para, motor?, ruta?, devolver?, cotizar? }
       { action: 'generar_video', texto, para, motor?, aspecto?, imagen_url?, segundos?, complejo?, ruta?, cotizar? }   (ruta «local»: la IA local en la nube, nubeia.js)
       { action: 'generar_video_estado', tarea }
       { action: 'generacion_anotar', ruta: 'higgsfield', tipo, modelo, creditos, para }
       { action: 'generador_estado', listar? }      (listar: los modelos de imagen y video que Google ofrece a esa llave)
       { action: 'generacion_comparar', dias? }     (lo gastado por ruta y si conviene el plan de Higgsfield)
   · TRES RUTAS DE VIDEO Y DOS DE IMAGEN, cada una con la API oficial de su proveedor (Juan, 30-dic-2026: «Para video necesito que
     usemos WAN, Seedance y el modelo de meta»; de la imagen: «Y si la generamos con meta o con Google»).
     Decisión 254 (docs/decisiones/254-tres-rutas-de-video.md). Quien pide nombra el motor (GEN_MOTORES_, con su «para» de una línea):
       video  · motor «wan» (de fábrica: el más barato) · «seedance» (ByteDance, por BytePlus ModelArk) · «meta» (Muse Video)
       imagen · motor «google» (de fábrica) · «meta» (Muse Image)
     Sin motor nombrado nada cambia: video por Wan e imagen por Google. Un motor nombrado sin su llave responde «falta la llave
     de X en Ajustes › Llaves» y NUNCA cae solo a otra ruta. Todas las rutas de video comparten una sola forma (crear → tarea →
     estado → bajar → anotar una vez): cada motor solo dice cómo arma su pedido (gen<Motor>Pedido_) y dónde se pregunta su tarea.
     «cotizar» dice el modelo y el costo estimado sin llamar al proveedor (el costo, dicho antes): se resuelve primero, en toda
     ruta, y no pide el trabajo ni toca ninguna cuenta.
   · TOPE DEL DÍA de Seedance y Meta (cobran por uso): al crear se suma el estimado de lista a la cuenta del día (GEN_GASTO_DIA,
     con el candado único) y, si con eso pasa de GEN_TOPE_DIA_USD (de fábrica US$5), se niega sin llamar al proveedor y dice el
     tope y cómo cambiarlo. Ese mismo estimado se anota en IA_USO al crear («· estimado»); al terminar solo se anota la
     diferencia («· ajuste»). Lo reservado solo se devuelve si el proveedor dijo que no (300 o más) o si la tarea falló (al
     tope, solo si es de hoy); si no respondió, o respondió bien sin tarea o sin imagen, se queda y se anota. La devolución
     y las tareas se guardan con el candado, releyendo. Wan y Google siguen como siempre.
   · Ninguna llamada del generador sigue redirecciones sola (todas salen por genUf_) y la llave de un proveedor solo viaja a
     su propia API. Lo que dice un proveedor en un error se devuelve y se guarda sin la llave (genQuita_). */

/* Del más nuevo al anterior conocido. Para cambiar al más nuevo sin tocar código: propiedad GEN_IMAGEN_MODELO. */
var GEN_IMAGEN_MODELOS_ = ['gemini-nano-banana-3', 'gemini-3-pro-image-preview', 'gemini-2.5-flash-image'];
var GEN_ASPECTOS_ = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'];
var GEN_TAMANOS_ = ['1K', '2K', '4K'];
/* Precio de lista por imagen (USD), del estudio del 17-dic-2026 (forma.md). Se ajusta sin tocar código con la propiedad
   GEN_PRECIOS: {"<parte del modelo>": {"1K":…, "2K":…, "4K":…}} o {"<parte del modelo>": <usd por segundo de video>}. */
var GEN_PRECIO_IMAGEN_ = [
  { re: /nano-banana-3/, p: { '1K': 0.0336, '2K': 0.0504, '4K': 0.113 } },
  { re: /pro-image/, p: { '1K': 0.134, '2K': 0.134, '4K': 0.24 } },
  { re: /flash-image/, p: { '1K': 0.039, '2K': 0.039, '4K': 0.039 } },
  { re: /muse-image/, p: { '1K': 0.01, '2K': 0.01, '4K': 0.01 } }   // Meta: US$0.01 por imagen, parejo (dev.meta.ai/docs/pricing-rate-limits, 30-dic-2026)
];
var GEN_IMAGEN_USD_ = 0.05;   // sin precio conocido para ese modelo: el de Nano Banana 3 a 2K
/* Wan por DashScope (Alibaba Model Studio, región internacional). Modelos de fábrica: propiedades GEN_VIDEO_MODELO (texto
   a video) y GEN_VIDEO_MODELO_IMAGEN (foto a video). Precio por segundo, estimado (página de precios de Model Studio). */
var GEN_WAN_HOST_ = 'https://dashscope-intl.aliyuncs.com';
var GEN_WAN_T2V_ = 'wan2.2-t2v-plus', GEN_WAN_I2V_ = 'wan2.2-i2v-flash';
var GEN_WAN_TAMANOS_ = { '16:9': '832*480', '9:16': '480*832', '1:1': '624*624' };
var GEN_PRECIO_SEG_ = [{ re: /(i2v|kf2v)-flash/, usd: 0.036 }, { re: /t2v-plus/, usd: 0.02 }, { re: /wan2\.[5-9]|wan3/, usd: 0.10 }, { re: /muse-video/, usd: 0.08 }];   // Meta: US$0.08 por segundo generado, con sonido (dev.meta.ai/docs/pricing-rate-limits, 30-dic-2026)
var GEN_VIDEO_USD_SEG_ = 0.10;
/* Seedance por BytePlus ModelArk (la plataforma internacional de ByteDance, región ap-southeast). Cobra por tokens:
   tokens = ancho x alto x 24 cuadros x segundos / 1024, y la tarea terminada dice los que usó (usage.completion_tokens).
   USD por millón de tokens, sin video de entrada, por resolución [480p, 720p, 1080p, 4k]; 0 = ese modelo no la hace
   (docs.byteplus.com/docs/en/modelark/model-pricing.md, precio de lista, 30-dic-2026). Del más específico al más general. */
var GEN_SEEDANCE_MTOK_ = [{ re: /2-6-flash/, p: [5.2, 4.7, 4.2, 0] }, { re: /2-6/, p: [0, 11.7, 12.8, 5.2] }, { re: /2-5-flash/, p: [7, 7, 0, 0] }, { re: /2-5/, p: [10.7, 10.7, 11.7, 4.7] },
  { re: /2-0-mini/, p: [3.5, 3.5, 0, 0] }, { re: /2-0-fast/, p: [5.6, 5.6, 0, 0] }, { re: /2-0/, p: [7, 7, 7.7, 4] }];
var GEN_SEEDANCE_RES_ = ['480p', '720p', '1080p', '4k'], GEN_SEEDANCE_TOK_SEG_ = [9720, 21600, 48600, 194400];
var GEN_SEEDANCE_URL_ = 'https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks', GEN_SEEDANCE_ = 'dreamina-seedance-2-6-flash-261215';
var GEN_META_URL_ = 'https://api.meta.ai/v1/', GEN_META_VIDEO_ = 'muse-video-2.0', GEN_META_IMAGEN_ = 'muse-image-2.0';
var GEN_VIDEO_ASPECTOS_ = ['16:9', '4:3', '1:1', '3:4', '9:16', '21:9'];   // los seis que hacen Seedance y Meta
var GEN_VIDEO_SEG_MAX_ = 15;   // lo más largo que pide el Hub por Seedance o Meta (ellos llegan a 30 s): cada segundo cuesta
var GEN_TOPE_DIA_USD_ = 5;   // tope del día de Seedance y Meta juntos, en USD de lista; propiedad GEN_TOPE_DIA_USD para otro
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
/* x = { res, tokens } (solo Seedance): la resolución y, si la tarea ya terminó, los tokens que de verdad usó. */
function genPrecioVideo_(modelo, segundos, prop, x) {
  var m = String(modelo || ''), s = Math.max(1, Number(segundos) || 5);
  var k = Object.keys(prop || {}).filter(function (y) { return m.indexOf(y) >= 0; })[0];
  if (k && typeof prop[k] === 'number') return Math.round(prop[k] * s * 1e4) / 1e4;
  var S = /seedance/.test(m) && GEN_SEEDANCE_MTOK_.filter(function (y) { return y.re.test(m); })[0], i = S ? Math.max(0, GEN_SEEDANCE_RES_.indexOf(String((x || {}).res || '720p').toLowerCase())) : 0;
  if (S && S.p[i]) return Math.round(((x || {}).tokens || s * GEN_SEEDANCE_TOK_SEG_[i]) * S.p[i] / 100) / 1e4;
  var P = GEN_PRECIO_SEG_.filter(function (y) { return y.re.test(m); })[0];
  return Math.round((P ? P.usd : GEN_VIDEO_USD_SEG_) * s * 1e4) / 1e4;
}
/* Qué dice el error de una ruta (Wan, Seedance, Meta), por su código HTTP y por el código del proveedor: 'contenido',
   'facturacion', 'llave', 'modelo', 'cupo' u 'otro'. Códigos de docs.byteplus.com/docs/en/modelark/error-codes.md y
   dev.meta.ai/docs/error-handling (30-dic-2026). La cuenta sin saldo de BytePlus llega como 403: va antes que la llave. */
function genErrorRuta_(cod, codigo, texto) {
  var t = String(codigo || '') + ' ' + String(texto || '');
  if (/SensitiveContent|content_policy/i.test(t)) return 'contenido';
  if (cod === 402 || /AccountOverdue|billing/i.test(t)) return 'facturacion';
  if (cod === 401 || cod === 403 || /AuthenticationError|invalid_api_key|AccessDenied/i.test(t)) return 'llave';
  if (cod === 404 || /ModelNotOpen|model_not_found/i.test(t)) return 'modelo';
  if (cod === 429 || /RateLimit|QuotaExceeded|rate_limit/i.test(t)) return 'cupo';
  return 'otro';
}
function genErrorRutaTexto_(R, clase, cod, msg, modelo) {
  return ({
    contenido: R.nombre + ' no aceptó el texto o la foto' + (/Privacy|real person/i.test(msg) ? ' (no recibe fotos con caras de personas reales)' : '') + ': cámbialo.',
    facturacion: 'La cuenta de ' + R.cuenta + ' no tiene saldo o la facturación lista: revísala allí.',
    llave: 'La llave de ' + R.nombre + ' (' + R.llave + ') no sirve o no tiene permiso: revísala en Ajustes › Llaves.',
    modelo: R.cuenta + ' no conoce o no tiene activado el modelo ' + modelo + ': actívalo en su consola.',
    cupo: R.nombre + ' dice que se pasó el cupo: espera un rato y pídelo otra vez.'
  })[clase] || (R.nombre + ' respondió ' + cod + ': ' + msg);
}
/* La ÚNICA llamada a internet del generador. Todas llevan una llave, así que ninguna sigue redirecciones sola (un 3xx llega
   como un error más) y ninguna revienta por el código de la respuesta. */
function genUf_(url, op) { op.muteHttpExceptions = true; op.followRedirects = false; return uf_(url, op); }
/* Lo que dice un proveedor nunca lleva la llave: se quita antes de devolverlo o guardarlo (y antes de recortarlo). */
function genQuita_(s, llave) { return String(s || '').split(llave).join('***'); }
/* El tope del día de las rutas de pago por uso (Seedance y Meta): al crear se suma el estimado de lista y, si con eso pasa de
   GEN_TOPE_DIA_USD (de fábrica GEN_TOPE_DIA_USD_), no se crea. Con candado: dos pedidos a la vez no se cuelan. Un número negativo
   devuelve lo reservado (el proveedor dijo que no, o no lo cobró); con t (cuándo se reservó), solo si fue hoy: lo de otro día ya
   no está en esta cuenta. → '' si cabe, o el porqué. Cotizar nunca pasa por aquí. */
function genTopeDia_(usd, t) {
  return conCandado_(function () {
    var dia = function (d) { return Utilities.formatDate(d, CFG.TZ, 'yyyy-MM-dd'); }, hoy = dia(new Date());
    if (t && dia(new Date(t)) !== hoy) return '';
    var P = PropertiesService.getScriptProperties(), tope = Number(P.getProperty('GEN_TOPE_DIA_USD') || GEN_TOPE_DIA_USD_), g = {};
    try { g = JSON.parse(P.getProperty('GEN_GASTO_DIA')) || {}; } catch (e) {}
    var van = g.dia === hoy ? Number(g.usd) || 0 : 0;
    if (usd > 0 && !(van + usd <= tope)) return 'Con esto se pasa el tope del día de Seedance y Meta (US$' + tope + '; hoy van US$' + van + '). Se cambia en las Propiedades del script: GEN_TOPE_DIA_USD.';
    P.setProperty('GEN_GASTO_DIA', JSON.stringify({ dia: hoy, usd: Math.max(0, Math.round((van + usd) * 1e4) / 1e4) }));
    return '';
  }, { ocupado: 'El generador está ocupado: pídelo otra vez.' });
}
function genFaltaLlave_(ruta) { var R = GEN_MOTORES_[ruta]; return { ok: false, ruta: ruta, motivo: 'sin_llave', clase: 'llave', error: 'Falta la llave de ' + R.nombre + ' (' + R.llave + ') en Ajustes › Llaves.' }; }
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
   «trips · ciudad»), imagenes?: [{ mime, base64 }] (referencias), motor?: 'google' | 'meta', ruta?: 'higgsfield' (lo complejo),
   devolver?, cotizar? } ── */
/* El final común de una imagen, venga de Google o de Meta: guarda privado, anota el gasto y la devuelve si se pidió. */
function genImagenFin_(o, d) {
  var blob = Utilities.newBlob(Utilities.base64Decode(d.base64), d.mime);
  var nombre = 'img-' + Utilities.formatDate(new Date(), CFG.TZ, 'yyyyMMdd-HHmmss') + '-' + genSlug_(d.para) + '.' + (/jpe?g/.test(d.mime) ? 'jpg' : 'png');
  var archivo = genGuardar_(blob, nombre), usd = genPrecioImagen_(d.modelo, d.tamano, genPreciosProp_());
  genAnotar_({ tipo: 'imagen', ruta: d.ruta, modelo: d.modelo, usd: usd, ms: d.ms, para: d.para, detalle: d.aspecto + ' ' + d.tamano + ' · ' + d.via });
  genUltimo_({ tipo: 'imagen', ok: true, modelo: d.modelo, intentos: d.intentos });
  var res = { ok: true, ruta: d.ruta, via: d.via, modelo: d.modelo, usd: usd, ms: d.ms, archivo: archivo, intentos: d.intentos };
  if (o.devolver && archivo.bytes <= GEN_BASE64_MAX_) res.base64 = d.base64;
  return res;
}
/* Imagen por Meta (Muse Image, la API de Meta: dev.meta.ai/docs/api-reference/images). Sin fotos de referencia va a
   images/generations; con ellas (hasta 4, como por Google), a images/edits. Muse Image 2 hace el tamaño exacto o responde 400 con el
   más cercano que sí hace: se pide ese, UNA vez. Meta solo cobra la imagen que devuelve. */
function genImagenMeta_(o, texto, para, aspecto, tamano) {
  var R = GEN_MOTORES_.meta, llave = llave_(R.llave);
  if (!llave) return genFaltaLlave_('meta');
  var modelo = PropertiesService.getScriptProperties().getProperty('GEN_META_IMAGEN_MODELO') || GEN_META_IMAGEN_;
  var usd = genPrecioImagen_(modelo, tamano, genPreciosProp_());
  if (o.cotizar) return { ok: true, cotizacion: true, ruta: 'meta', modelo: modelo, usd_estimado: usd };
  var ab = aspecto.split(':'), L = { '1K': 1024, '2K': 2048, '4K': 4096 }[tamano], lado = function (n) { return Math.round(L * n / Math.max(ab[0], ab[1]) / 16) * 16; };
  var c = { model: modelo, prompt: texto.slice(0, 4000), n: 1, size: lado(ab[0]) + 'x' + lado(ab[1]), output_format: 'png', response_format: 'b64_json' };
  var refs = (o.imagenes || []).slice(0, 4).map(function (x) { return { image_url: 'data:' + String(x.mime || 'image/jpeg') + ';base64,' + String(x.base64 || '') }; });
  if (refs.length) c.images = refs;
  var intentos = [], t0 = Date.now(), cod, j, e, msg, clase, no = genTopeDia_(usd);
  if (no) return { ok: false, ruta: 'meta', clase: 'tope', error: no };
  /* Lo reservado solo vuelve si Meta dijo que no (300 o más). Si no respondió, o respondió bien sin imagen, pudo cobrarla:
     se queda en el tope del día y se anota como estimado. */
  var queda = function () { try { genAnotar_({ tipo: 'imagen', ruta: 'meta', modelo: modelo, usd: usd, para: para, detalle: 'estimado' }); } catch (x) {} };
  for (var i = 0; i < 2; i++) {
    j = {};
    try {
      var r = genUf_(GEN_META_URL_ + (refs.length ? 'images/edits' : 'images/generations'), { method: 'post', contentType: 'application/json',
        headers: { Authorization: 'Bearer ' + llave }, payload: JSON.stringify(c) });
      cod = r.getResponseCode(); try { j = JSON.parse(r.getContentText() || '{}'); } catch (x) {}
    } catch (x) { queda(); return { ok: false, ruta: 'meta', error: 'No pude llamar a Meta: ' + String(x).slice(0, 120), intentos: intentos }; }
    e = j.error || {}; msg = genQuita_(e.message, llave).slice(0, 200); clase = cod >= 300 ? genErrorRuta_(cod, e.code || e.type, msg) : 'otro';
    intentos.push({ via: 'api', modelo: modelo, codigo: cod, tamano: c.size, error: cod >= 300 && clase !== 'llave' ? msg.slice(0, 160) : undefined });
    var otro = cod === 400 && !i && (msg.match(/\d{3,5}x\d{3,5}/g) || []).filter(function (t) { return t !== c.size; }).pop();
    if (!otro) break;
    c.size = otro;
  }
  var img = ((j.data || [])[0] || {}).b64_json;
  if (cod >= 300 || !img) {
    if (cod >= 300) genTopeDia_(-usd); else queda();
    genUltimo_({ tipo: 'imagen', ok: false, intentos: intentos });
    return { ok: false, ruta: 'meta', modelo: modelo, clase: clase, error: cod >= 300 ? genErrorRutaTexto_(R, clase, cod, msg, modelo) : 'Meta no devolvió imagen: cambia el texto.', intentos: intentos };
  }
  return genImagenFin_(o, { ruta: 'meta', via: 'api', modelo: modelo, mime: 'image/png', base64: img, ms: Date.now() - t0, aspecto: aspecto, tamano: tamano, para: para, intentos: intentos });
}
function generarImagen_(o) {
  o = o || {};
  var texto = String(o.texto || '').trim(), para = String(o.para || '').trim();
  if (!texto) return { ok: false, error: 'Falta el texto de la imagen.' };
  if (!para) return { ok: false, error: 'Falta «para»: quién la pide (p. ej. «trips · ciudad»), así el gasto dice en qué se fue.' };
  if (o.ruta === 'higgsfield') return { ok: false, ruta: 'higgsfield', pendiente: true,
    mensaje: 'Lo complejo va por Higgsfield, que no tiene API para el Hub: lo genera una sesión con Higgsfield y lo anota con generacion_anotar.' };
  var motor = String(o.motor || '').trim().toLowerCase();
  if (motor && motor !== 'google' && motor !== 'meta') return { ok: false, error: 'No conozco el motor «' + motor.slice(0, 20) + '» para imágenes: google o meta.' };
  if (!motor && genRutaLocal_('imagen', o.ruta)) return genLocal_('imagen', o, texto, para);
  var aspecto = GEN_ASPECTOS_.indexOf(o.aspecto) >= 0 ? o.aspecto : '4:3', tamano = GEN_TAMANOS_.indexOf(o.tamano) >= 0 ? o.tamano : '2K';
  if (motor === 'meta') return genImagenMeta_(o, texto, para, aspecto, tamano);
  var V = genImagenVia_();
  if (V.error) return { ok: false, ruta: 'google', error: V.error };
  var P = PropertiesService.getScriptProperties(), modelos = genImagenModelos_(P.getProperty('GEN_IMAGEN_MODELO')), fijo = String(o.modelo || ''), intentos = [], precios = genPreciosProp_();
  var partes = [{ text: texto.slice(0, 4000) }].concat((o.imagenes || []).slice(0, 4).map(function (x) { return { inline_data: { mime_type: String(x.mime || 'image/jpeg'), data: String(x.base64 || '') } }; }));
  /* o.modelo: el que se aprobó con su precio (Modo creador). Se usa ese o ninguno: nunca pasa solo al siguiente. */
  if (fijo) { if (modelos.indexOf(fijo) < 0) return { ok: false, ruta: 'google', clase: 'modelo', error: GEN_ERROR_TEXTO_.modelo }; modelos = [fijo]; }
  if (o.cotizar) return { ok: true, cotizacion: true, ruta: 'google', modelo: modelos[0], usd_estimado: genPrecioImagen_(modelos[0], tamano, precios) };
  for (var i = 0; i < modelos.length; i++) {
    var modelo = modelos[i], t0 = Date.now();
    /* Nano Banana (2.5 Flash Image) no acepta imageSize: solo los nuevos. */
    var conf = { aspectRatio: aspecto }; if (!/2\.5-flash-image/.test(modelo)) conf.imageSize = tamano;
    var r, cod, cuerpo, j;
    try {
      r = genUf_(V.url + encodeURIComponent(modelo) + ':generateContent', {
        method: 'post', contentType: 'application/json', headers: V.headers,
        payload: JSON.stringify({ contents: [{ role: 'user', parts: partes }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: conf } })
      });
      cod = r.getResponseCode(); cuerpo = r.getContentText() || ''; j = {}; try { j = JSON.parse(cuerpo); } catch (e) {}
    } catch (e) { intentos.push({ modelo: modelo, error: String(e).slice(0, 160) }); genUltimo_({ tipo: 'imagen', ok: false, intentos: intentos }); return { ok: false, ruta: 'google', error: 'No pude llamar a Google: ' + String(e).slice(0, 120), intentos: intentos }; }
    var ms = Date.now() - t0;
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
    if (!img) {
      var por = (j.promptFeedback && j.promptFeedback.blockReason) || cand.finishReason || 'sin imagen';
      intentos.push({ modelo: modelo, codigo: cod, error: 'sin imagen: ' + por });
      genUltimo_({ tipo: 'imagen', ok: false, intentos: intentos });
      return { ok: false, ruta: 'google', modelo: modelo, error: 'Google no devolvió imagen (' + por + '): cambia el texto.', intentos: intentos };
    }
    intentos.push({ via: V.via, modelo: modelo, codigo: cod });
    return genImagenFin_(o, { ruta: 'google', via: V.via, modelo: modelo, mime: String(img.mimeType || img.mime_type || 'image/png'), base64: img.data, ms: ms, aspecto: aspecto, tamano: tamano, para: para, intentos: intentos });
  }
  genUltimo_({ tipo: 'imagen', ok: false, intentos: intentos });
  return { ok: false, ruta: 'google', clase: 'modelo', error: GEN_ERROR_TEXTO_.modelo, intentos: intentos };
}

/* ── generarVideo_: la ÚNICA que genera videos. o = { texto, para, motor? ('wan' | 'seedance' | 'meta'), aspecto ('9:16'),
   imagen_url? (foto a video), segundos?, complejo?, cotizar? }. Las tres rutas son asíncronas: devuelve la tarea y
   generarVideoEstado_ la trae, la guarda y la anota. Decisión 254 (docs/decisiones/254-tres-rutas-de-video.md). ── */
function genSinLlave_(motivo) {
  var p = PropertiesService.getScriptProperties(), x = {};
  try { x = JSON.parse(p.getProperty('GEN_RUTA_DE_HOY') || '{}') || {}; } catch (e) { x = {}; }
  x.n = (Number(x.n) || 0) + 1; x.ultimo = new Date().toISOString(); x.motivo = motivo;
  p.setProperty('GEN_RUTA_DE_HOY', JSON.stringify(x));
  console.log('Ruta propia · video por la ruta de hoy (' + motivo + ')');
  return x;
}
/* Cómo arma su pedido cada motor: (o = { texto, aspecto, segundos }, img, P) → { modelo, seg, aspecto, res?, url, cab?, cuerpo }. */
function genWanPedido_(o, img, P) {
  var modelo = img ? (P.getProperty('GEN_VIDEO_MODELO_IMAGEN') || GEN_WAN_I2V_) : (P.getProperty('GEN_VIDEO_MODELO') || GEN_WAN_T2V_), nuevo = /wan2\.[5-9]|wan3/.test(modelo);
  var aspecto = GEN_WAN_TAMANOS_[o.aspecto] ? o.aspecto : '9:16', seg = nuevo && Number(o.segundos) === 10 ? 10 : 5;
  var param = img ? { resolution: '720P' } : { size: GEN_WAN_TAMANOS_[aspecto] };
  if (nuevo) param.duration = seg;
  param.prompt_extend = true;
  var input = { prompt: o.texto.slice(0, 1500) }; if (img) input.img_url = img;
  return { modelo: modelo, seg: seg, aspecto: aspecto, url: GEN_WAN_HOST_ + '/api/v1/services/aigc/video-generation/video-synthesis', cab: { 'X-DashScope-Async': 'enable' },
    cuerpo: { model: modelo, input: input, parameters: param } };
}
function genSegundos_(s, max) { return Math.min(Math.max(Math.round(Number(s)) || 5, 4), max, GEN_VIDEO_SEG_MAX_); }
function genAspectoVideo_(a) { return GEN_VIDEO_ASPECTOS_.indexOf(a) >= 0 ? a : '9:16'; }
/* Seedance (docs.byteplus.com/docs/en/modelark/create-video-generation-task-api.md): con foto, la foto es el primer cuadro y el
   video sale con su forma («adaptive»: los Seedance 2.5 y 2.6 no dejan elegir otra). No recibe fotos con caras de personas reales. */
function genSeedancePedido_(o, img, P) {
  var modelo = P.getProperty('GEN_SEEDANCE_MODELO') || GEN_SEEDANCE_, res = String(P.getProperty('GEN_SEEDANCE_RESOLUCION') || '720p').toLowerCase();
  var aspecto = img ? 'adaptive' : genAspectoVideo_(o.aspecto), seg = genSegundos_(o.segundos, /2-0/.test(modelo) ? 15 : 30);
  var c = [{ type: 'text', text: o.texto.slice(0, 4000) }];
  if (img) c.push({ type: 'image_url', image_url: { url: img }, role: 'first_frame' });
  return { modelo: modelo, seg: seg, aspecto: aspecto, res: res, url: GEN_SEEDANCE_URL_, cuerpo: { model: modelo, content: c, ratio: aspecto, duration: seg, resolution: res } };
}
/* Meta (dev.meta.ai/docs/api-reference/videos): solo 720p; la foto va como referencia y el texto la nombra con @Image1. */
function genMetaPedido_(o, img, P) {
  var modelo = P.getProperty('GEN_META_VIDEO_MODELO') || GEN_META_VIDEO_, aspecto = genAspectoVideo_(o.aspecto), seg = genSegundos_(o.segundos, 30);
  var c = { model: modelo, prompt: o.texto.slice(0, 4000), duration: seg, ratio: aspecto };
  if (img) { c.reference_images = [{ image_url: img }]; if (c.prompt.indexOf('@Image1') < 0) c.prompt = 'Start from @Image1 as the first frame. ' + c.prompt; }
  return { modelo: modelo, seg: seg, aspecto: aspecto, url: GEN_META_URL_ + 'videos', cuerpo: c };
}
/* Los motores: un nombre, su llave (Ajustes › Llaves), su cuenta, para qué sirve en una línea, cómo arma el pedido y dónde se
   pregunta por la tarea. Todos llevan la llave como «Authorization: Bearer». */
var GEN_MOTORES_ = {
  wan: { nombre: 'Wan', llave: 'DASHSCOPE_API_KEY', cuenta: 'Alibaba Model Studio', para: 'El más barato: videos simples y cortos.', pedido: genWanPedido_, estado: GEN_WAN_HOST_ + '/api/v1/tasks/' },
  seedance: { nombre: 'Seedance', llave: 'ARK_API_KEY', cuenta: 'BytePlus ModelArk', para: 'El que mejor sigue el guion, con sonido; el más caro.', pedido: genSeedancePedido_, estado: GEN_SEEDANCE_URL_ + '/' },
  meta: { nombre: 'Meta', llave: 'META_MODEL_API_KEY', cuenta: 'Meta Model API', para: 'Video con sonido a precio medio; en imagen, el más barato.', pedido: genMetaPedido_, estado: GEN_META_URL_ + 'videos/' }
};
function generarVideo_(o) {
  o = o || {};
  var texto = String(o.texto || '').trim(), para = String(o.para || '').trim(), motor = String(o.motor || '').trim().toLowerCase();
  if (!texto) return { ok: false, error: 'Falta el texto del video.' };
  if (!para) return { ok: false, error: 'Falta «para»: quién lo pide (p. ej. «video gratis de usuario»).' };
  if (o.complejo) return { ok: false, ruta: 'higgsfield', pendiente: true,
    mensaje: 'Lo complejo (el chef del día y lo que se revisa cuadro por cuadro) sigue en Higgsfield: lo genera una sesión y lo anota con generacion_anotar.' };
  if (motor && !GEN_MOTORES_.hasOwnProperty(motor)) return { ok: false, error: 'No conozco el motor «' + motor.slice(0, 20) + '» para videos: wan, seedance o meta.' };
  if (!motor && genRutaLocal_('video', o.ruta)) return genLocal_('video', o, texto, para);
  var ruta = motor || 'wan', R = GEN_MOTORES_[ruta], llave = llave_(R.llave);
  /* Un motor nombrado sin su llave lo dice y no cae a otra ruta; sin motor nombrado, lo de siempre: la ruta de hoy, anotada. */
  if (!llave && motor) return genFaltaLlave_(ruta);
  if (!llave) { o.cotizar || genSinLlave_('falta DASHSCOPE_API_KEY'); return { ok: false, ruta: 'higgsfield', pendiente: true, motivo: 'sin_llave',
    mensaje: 'Falta la llave de Wan (DASHSCOPE_API_KEY, en Ajustes › Llaves): este video va por la ruta de hoy (Higgsfield, desde una sesión) y se anota con generacion_anotar.' }; }
  var img = /^https:\/\//.test(String(o.imagen_url || '')) ? String(o.imagen_url) : '';
  var p = R.pedido({ texto: texto, aspecto: o.aspecto, segundos: o.segundos }, img, PropertiesService.getScriptProperties());
  var usd = genPrecioVideo_(p.modelo, p.seg, genPreciosProp_(), { res: p.res });
  if (o.cotizar) return { ok: true, cotizacion: true, ruta: ruta, modelo: p.modelo, segundos: p.seg, usd_estimado: usd };
  /* Seedance y Meta cobran por uso: su estimado entra al tope del día antes de crear y se anota en cuanto el proveedor acepta
     (el gasto no depende de que alguien pregunte después). Wan sigue como siempre: se anota al terminar. */
  var pago = ruta !== 'wan', no = pago && genTopeDia_(usd), est = 0;   // est: lo ya anotado de esta tarea
  if (no) return { ok: false, ruta: ruta, clase: 'tope', error: no };
  /* Lo reservado solo vuelve si el proveedor dijo que no (300 o más). Si aceptó, no respondió o respondió bien sin tarea, pudo
     cobrarlo: se queda en el tope del día y se anota como estimado. Si la hoja no deja, est queda en 0 y se anota al terminar. */
  var queda = function () { if (pago) try { genAnotar_({ tipo: 'video', ruta: ruta, modelo: p.modelo, usd: usd, para: para, detalle: p.seg + ' s ' + p.aspecto + ' · estimado' }); est = usd; } catch (e) {} };
  var r, j = {}, cod;
  try {
    r = genUf_(p.url, { method: 'post', contentType: 'application/json', headers: Object.assign({ Authorization: 'Bearer ' + llave }, p.cab), payload: JSON.stringify(p.cuerpo) });
    cod = r.getResponseCode(); try { j = JSON.parse(r.getContentText() || '{}'); } catch (e) {}
  } catch (e) { queda(); return { ok: false, ruta: ruta, error: 'No pude llamar a ' + R.nombre + ': ' + String(e).slice(0, 120) }; }
  var tarea = (j.output && j.output.task_id) || j.id;
  if (cod >= 300 || !tarea) {
    var x = j.error || j, msg = genQuita_([x.code, x.message].filter(Boolean).join(': ') || r.getContentText(), llave).slice(0, 160), clase = genErrorRuta_(cod, x.code || x.type, msg);
    if (cod < 300) queda(); else if (pago) genTopeDia_(-usd);
    genUltimo_({ tipo: 'video', ok: false, ruta: ruta, codigo: cod, error: clase === 'llave' ? '' : msg });
    return { ok: false, ruta: ruta, modelo: p.modelo, clase: clase, error: genErrorRutaTexto_(R, clase, cod, msg, p.modelo) };
  }
  queda();
  genTareaPon_(tarea, { ruta: ruta, modelo: p.modelo, seg: p.seg, para: para.slice(0, 60), aspecto: p.aspecto, res: p.res, est: est });
  return { ok: true, ruta: ruta, modelo: p.modelo, pendiente: true, tarea: tarea, segundos: p.seg, usd_estimado: usd, mensaje: R.nombre + ' tarda unos minutos: pide generar_video_estado con esta tarea.' };
}
function genTareas_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('GEN_TAREAS') || '{}') || {}; } catch (e) { return {}; } }
function genTareasGuardar_(T) {
  var ks = Object.keys(T).sort(function (a, b) { return T[b].t - T[a].t; }).slice(0, 20), o = {};   // solo las últimas 20
  ks.forEach(function (k) { o[k] = T[k]; });
  PropertiesService.getScriptProperties().setProperty('GEN_TAREAS', JSON.stringify(o));
}
/* Guarda cambios de UNA tarea con el candado único y releyendo GEN_TAREAS (otra pasada pudo guardar entre medio). Si no consigue
   el candado lo guarda igual: una tarea que el proveedor ya aceptó nunca se pierde. Nunca se llama a internet con el candado. */
function genTareaPon_(tarea, c) {
  var f = function () { var T = genTareas_(); T[tarea] = Object.assign(T[tarea] || { t: Date.now() }, c); genTareasGuardar_(T); };
  conCandado_(f, { ocupado: f });
}
/* Trae una tarea de video: cada tarea recuerda su ruta (las de antes de la Decisión 254 son de Wan). Si terminó, guarda el video
   en el Drive privado y deja el gasto anotado UNA vez. Los estados de los tres proveedores se leen igual: Wan dice SUCCEEDED ·
   FAILED en output.task_status; Seedance, succeeded · failed · expired · cancelled en status; Meta, completed · failed en status.
   El video de Wan y Seedance llega como enlace (24 h); el de Meta se baja de videos/<id>/content con la llave (lo guarda 30 días).
   · La bajada no sigue redirecciones: si el proveedor manda a otro lado, se baja de ahí (solo https) sin ninguna cabecera.
   · Seedance y Meta ya anotaron su estimado al crear (x.est): al terminar solo se anota la diferencia con lo que de verdad costó
     («· ajuste»), y si la tarea falla, el proveedor no la cobra: se devuelve entera, una vez. Se anota antes de marcar el archivo.
     La devolución se decide con el candado, releyendo la tarea, y deja su est en 0 (dos pasadas a la vez no devuelven dos veces);
     al tope del día solo vuelve si la tarea es de hoy. Sin candado no se devuelve: lo hace la próxima pasada. */
function generarVideoEstado_(tarea) {
  tarea = String(tarea || '').trim();
  if (/^nia[a-z0-9]+$/.test(tarea)) return genLocalEstado_(tarea);
  var T = genTareas_(), x = Object.prototype.hasOwnProperty.call(T, tarea) && T[tarea], ruta = (x || {}).ruta || 'wan', R = GEN_MOTORES_.hasOwnProperty(ruta) && GEN_MOTORES_[ruta];
  if (!x || !R) return { ok: false, error: 'No conozco esa tarea (solo las que pidió el Hub, las últimas 20).' };
  if (x.archivo) return { ok: true, ruta: ruta, estado: 'listo', modelo: x.modelo, usd: x.usd, archivo: x.archivo };
  var llave = llave_(R.llave); if (!llave) return genFaltaLlave_(ruta);
  var cab = { Authorization: 'Bearer ' + llave }, donde = R.estado + encodeURIComponent(tarea), j = {}, cod;
  try { var q = genUf_(donde, { headers: cab }); cod = q.getResponseCode(); j = JSON.parse(q.getContentText() || '{}'); }
  catch (e) { return { ok: false, ruta: ruta, error: 'No pude preguntarle a ' + R.nombre + ': ' + String(e).slice(0, 120) }; }
  var out = j.output || {}, e2 = j.error || {}, u = j.usage || {}, est = String(out.task_status || j.status || '').toLowerCase();
  var codigo = e2.code || out.code || j.code, msg = genQuita_([codigo, out.message || e2.message || j.message].filter(Boolean).join(': '), llave).slice(0, 160) || est;
  if (cod >= 300) { var c1 = genErrorRuta_(cod, codigo, msg); return { ok: false, ruta: ruta, clase: c1, error: genErrorRutaTexto_(R, c1, cod, msg, x.modelo) }; }
  var nota = function (usd, que) { genAnotar_({ tipo: 'video', ruta: ruta, modelo: x.modelo, usd: usd, ms: Date.now() - x.t, para: x.para, detalle: que + (x.est ? ' · ajuste' : '') }); };
  if (/^(failed|canceled|cancelled|unknown|expired)$/.test(est)) {
    var dev = conCandado_(function () {
      var T2 = genTareas_(), y = T2[tarea], d = y && y.est || 0;
      if (y) { y.fallo = est; y.est = 0; genTareasGuardar_(T2); }
      if (d) genTopeDia_(-d, y.t);
      return d;
    }, { ocupado: 0 });
    if (dev) nota(-dev, 'no se cobró');
    var c2 = genErrorRuta_(0, codigo, msg);
    return { ok: false, ruta: ruta, estado: 'fallo', clase: c2, error: c2 === 'otro' ? msg : genErrorRutaTexto_(R, c2, 0, msg, x.modelo) };
  }
  var url = ruta === 'meta' ? donde + '/content' : String(out.video_url || (j.content || {}).video_url || '');
  if (!/^(succeeded|completed)$/.test(est) || !url) return { ok: true, ruta: ruta, estado: 'en_proceso', proveedor: est || 'sin estado' };
  var v, vc = 0, k = 0, h;
  try {
    do {   // la llave solo viaja al propio Meta (k = 0); a donde mande después, hasta 3 saltos, ninguna cabecera
      v = genUf_(url, { headers: ruta === 'meta' && !k ? cab : {} });
      vc = v.getResponseCode(); h = v.getHeaders() || {}; url = String(h.Location || h.location || '');
    } while (vc > 299 && vc < 400 && /^https:\/\//.test(url) && ++k < 4);
  } catch (e) { vc = 0; }
  if (vc !== 200) return { ok: false, ruta: ruta, estado: 'listo', error: 'No pude bajar el video de ' + R.nombre + ' (' + vc + ').' };
  var seg = Number(u.video_duration || u.duration || j.duration || j.seconds) || x.seg;
  var archivo = genGuardar_(v.getBlob().setContentType('video/mp4'), 'video-' + Utilities.formatDate(new Date(), CFG.TZ, 'yyyyMMdd-HHmmss') + '-' + genSlug_(x.para) + '.mp4');
  var usd = genPrecioVideo_(x.modelo, seg, genPreciosProp_(), { res: j.resolution || x.res, tokens: Number(u.completion_tokens) || 0 }), d = Math.round((usd - (x.est || 0)) * 1e4) / 1e4;
  if (d) nota(d, seg + ' s ' + x.aspecto);
  genTareaPon_(tarea, { archivo: archivo, usd: usd });
  return { ok: true, ruta: ruta, estado: 'listo', modelo: x.modelo, usd: usd, archivo: archivo };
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
  if (o.cotizar) return { ok: true, cotizacion: true, ruta: 'local' };   // cotizar nunca pide el trabajo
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
  if (String(b.ruta || 'higgsfield') !== 'higgsfield') return { ok: false, error: 'Solo se anota a mano la ruta higgsfield: las demás se anotan solas.' };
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
  var desde = ahora - dias * 864e5, R = { google: { n: 0, usd: 0 }, wan: { n: 0, usd: 0 }, seedance: { n: 0, usd: 0 }, meta: { n: 0, usd: 0 }, higgsfield: { n: 0, creditos: 0 } }, vid = 0, img = 0;
  (filas || []).forEach(function (v) {
    var t = v[0] instanceof Date ? v[0].getTime() : Date.parse(v[0]); if (!(t >= desde && t <= ahora)) return;
    var g = gastoGen_(v[2]); if (!g || !R[g.ruta] || String(v[12]) === 'no') return;
    var n = /no se cobró/.test(v[3]) ? -1 : /· ajuste/.test(v[3]) ? 0 : 1;   // la corrección de un estimado suma dinero, no otro video; el que falló se descuenta
    R[g.ruta].n += n;
    if (g.ruta === 'higgsfield') { var m = /créditos ([\d.]+)/.exec(String(v[3] || '')); R.higgsfield.creditos += m ? Number(m[1]) || 0 : 0; }
    else { R[g.ruta].usd += Number(v[10]) || 0; if (g.tipo === 'video') vid += n; else img += n; }
  });
  var r2 = function (x) { return Math.round(x * 100) / 100; };
  var propia = r2(R.google.usd + R.wan.usd + R.seedance.usd + R.meta.usd), valorHf = r2(R.higgsfield.creditos * (Number(usdCredito) || GEN_USD_CREDITO_));
  var por = [['Google', R.google], ['Wan', R.wan], ['Seedance', R.seedance], ['Meta', R.meta]].filter(function (y) { return y[1].n; }).map(function (y) { return y[0] + ' US$' + r2(y[1].usd); }).join(', ');
  var plan = planMes == null ? null : r2(Number(planMes) * dias / 30);
  var out = { ok: true, dias: dias, ruta_propia: { usd: propia, imagenes: img, videos: vid, google_usd: r2(R.google.usd), wan_usd: r2(R.wan.usd), seedance_usd: r2(R.seedance.usd), meta_usd: r2(R.meta.usd) },
    higgsfield: { generaciones: R.higgsfield.n, creditos: r2(R.higgsfield.creditos), valor_usd: valorHf, plan_usd: plan } };
  var base = 'En ' + dias + ' días, la Ruta propia costó US$' + propia + ' (' + img + ' imágenes y ' + vid + ' videos' + (por ? ': ' + por : '') + '). Higgsfield: ' +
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
  var r = { ok: true, llaves: { google: !!llave_('GEMINI_KEY'), vertex: typeof cerConfig_ === 'function' && !!cerConfig_(), wan: !!llave_('DASHSCOPE_API_KEY'), seedance: !!llave_('ARK_API_KEY'), meta: !!llave_('META_MODEL_API_KEY') }, modelos_imagen: genImagenModelos_(P.getProperty('GEN_IMAGEN_MODELO')),
    video: { texto: P.getProperty('GEN_VIDEO_MODELO') || GEN_WAN_T2V_, foto: P.getProperty('GEN_VIDEO_MODELO_IMAGEN') || GEN_WAN_I2V_, seedance: P.getProperty('GEN_SEEDANCE_MODELO') || GEN_SEEDANCE_,
      meta: P.getProperty('GEN_META_VIDEO_MODELO') || GEN_META_VIDEO_, meta_imagen: P.getProperty('GEN_META_IMAGEN_MODELO') || GEN_META_IMAGEN_ },
    motores: Object.keys(GEN_MOTORES_).map(function (k) { return { motor: k, para: GEN_MOTORES_[k].para, llave: GEN_MOTORES_[k].llave }; }),
    desde: P.getProperty('GEN_DESDE') || '', sin_llave: sl, ultimo: u, tareas: Object.keys(genTareas_()).length };
  if (listar && r.llaves.google) {
    try {
      var j = JSON.parse(genUf_('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', { headers: { 'x-goog-api-key': llave_('GEMINI_KEY') } }).getContentText() || '{}');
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
    case 'generar_imagen': return generarImagen_({ texto: b.texto, aspecto: b.aspecto, tamano: b.tamano, para: b.para, motor: b.motor, ruta: b.ruta, imagenes: b.imagenes, devolver: !!b.devolver, cotizar: !!b.cotizar });
    case 'generar_video': return generarVideo_({ texto: b.texto, para: b.para, motor: b.motor, aspecto: b.aspecto, imagen_url: b.imagen_url, segundos: b.segundos, complejo: !!b.complejo, ruta: b.ruta, cotizar: !!b.cotizar });
    case 'generar_video_estado': return generarVideoEstado_(b.tarea);
    case 'generacion_anotar': return genAnotarHiggsfield_(b);
    case 'generador_estado': return genEstado_(!!b.listar);
    case 'generacion_comparar': return genComparar_(b.dias);
  }
  return { ok: false, error: 'acción desconocida' };
}
