/* Ruta propia: el generador de imágenes y videos del Hub (Juan, 17-dic-2026: «Sí, vamos por partes con la generación propia»;
   apps-script/generador.js, Decisión 102). Con dobles: sin internet, sin Google, sin gastar.
   1. Una sola puerta: fuera de apps-script/generador.js ningún archivo del código llama directo a un generador de imágenes o
      videos (Gemini con responseModalities, Imagen, Veo, Nano Banana, DashScope/Wan, fal, OpenAI Images,
      Replicate, Stability, la API de Higgsfield). Lo que necesite una imagen llama a generarImagen_; un video, a generarVideo_.
   2. Imagen: el modelo sale de GEN_IMAGEN_MODELO y luego de la lista del más nuevo al anterior; si uno no existe (404) pasa al
      siguiente; la facturación apagada o una llave mala NO pasan y lo dicen claro; guarda privado y anota el gasto.
   3. Video: sin DASHSCOPE_API_KEY o si es complejo, la ruta de hoy (Higgsfield) sin llamar a internet, y lo anota; con la llave,
      Wan por DashScope asíncrono; al terminar guarda y anota UNA vez.
   3b. Tres rutas de video y dos de imagen (Decisión 254): quien pide nombra el motor (wan · seedance · meta; google · meta); sin
      nombrarlo nada cambia; un motor sin su llave lo dice y NUNCA cae a otra ruta; cada tarea recuerda su ruta; los errores de
      llave, saldo, modelo, cupo y contenido se dicen claro; el precio sale de la tabla y, en Seedance, de los tokens que usó.
      Las respuestas fingidas tienen la forma de la documentación oficial (docs.byteplus.com y dev.meta.ai, 30-dic-2026).
   3c. Lo que cuida el dinero y las llaves en esas rutas: el tope del día de Seedance y Meta (con candado; cotizar no suma), el
      gasto anotado al crear y corregido al terminar, cotizar resuelto primero en toda ruta, la bajada que no sigue redirecciones
      sola (la llave solo viaja a la API de su proveedor), los errores sin la llave y solo tareas que el Hub guardó.
   3d. Lo reservado solo vuelve al tope del día si el proveedor dijo que no (y solo si la tarea es de hoy); las tareas y la
      devolución se guardan con el candado, releyendo; y NINGUNA llamada del generador sigue redirecciones: todas salen por genUf_.
   4. Gasto: la fila va a IA_USO como «Generación · <tipo> · <ruta>», Gasto de Alma y el Reporte del día la sacan de Claude y la
      ponen en Google u Otros; la comparación de 30 días dice cuánto por ruta y si conviene el plan de Higgsfield.
   node .github/generador.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] && fs.existsSync(path.join(process.argv[2], 'apps-script')) ? process.argv[2] : path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(R, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

/* ── 1. Una sola puerta ── */
const PROHIBIDO = [
  [/responseModalities/, 'Gemini con salida de imagen (responseModalities)'],
  [/:predictLongRunning\b/, 'Veo de Google (:predictLongRunning)'],
  [/\bimagen-[0-9]/i, 'modelo Imagen de Google'],
  [/\bveo-[0-9]/i, 'modelo Veo de Google'],
  [/gemini-[\w.-]*image|nano-banana/i, 'modelo Nano Banana (gemini-…-image)'],
  [/dashscope[\w.-]*\.aliyuncs\.com\/api|video-synthesis|GEN_WAN_HOST_/i, 'Wan por DashScope'],
  [/\bfal\.run\b|queue\.fal\.run/i, 'fal'],
  [/api\.openai\.com\/v1\/images|\/images\/generations/i, 'OpenAI Images'],
  [/api\.replicate\.com|replicate\.com\/v1/i, 'Replicate'],
  [/api\.stability\.ai/i, 'Stability'],
  [/higgsfield\.ai\//i, 'la API de Higgsfield'],
  [/bytepluses\.com|volces\.com\/api|contents\/generations\/tasks|dreamina-seedance/i, 'Seedance por BytePlus'],
  [/api\.meta\.ai\/v1\/(videos|images)|muse-(video|image)-[0-9]|GEN_META_URL_/i, 'Muse Video o Muse Image de Meta']
];
const PUERTA = 'apps-script/generador.js';
const SALTA = /^(\.git|node_modules|\.github|specs|docs|\.claude|kits)(\/|$)/;
const CODIGO = /\.(js|gs|html|mjs|cjs|ts|swift|py|sh)$/;
const vistos = [];
(function andar(dir) {
  for (const n of fs.readdirSync(path.join(R, dir), { withFileTypes: true })) {
    const rel = dir ? dir + '/' + n.name : n.name;
    if (SALTA.test(rel)) continue;
    if (n.isDirectory()) { andar(rel); continue; }
    if (!CODIGO.test(n.name) || rel === PUERTA) continue;
    const t = fs.readFileSync(path.join(R, rel), 'utf8');
    if (t.length > 3e6) continue;
    t.split('\n').forEach((l, i) => PROHIBIDO.forEach(([re, que]) => { if (re.test(l)) vistos.push(rel + ':' + (i + 1) + ' · ' + que); }));
  }
})('');
ok(!vistos.length, 'Ningún archivo llama directo a un generador de imágenes o videos fuera de ' + PUERTA + (vistos.length ? ':\n  ' + vistos.slice(0, 15).join('\n  ') +
  '\n  En su lugar: generarImagen_({ texto, para, aspecto, tamano }) o generarVideo_({ texto, para }) (apps-script/generador.js); lo complejo, ruta higgsfield desde una sesión y generacion_anotar.' : ''));
const GEN = leer(PUERTA);
ok((GEN.match(/:generateContent/g) || []).length === 1 && (GEN.match(/video-synthesis/g) || []).length === 1, 'generador.js tiene UNA llamada de imagen y UNA de video');
ok((GEN.match(/\bgenUf_\(/g) || []).length === 7 && (GEN.match(/function generarVideo_\(/g) || []).length === 1 && (GEN.match(/function generarVideoEstado_\(/g) || []).length === 1,
  'Las tres rutas de video comparten UNA función que crea y UNA que trae la tarea (6 llamadas a internet en todo el archivo: imagen de Google, imagen de Meta, crear, estado, bajar y listar modelos)');
ok((GEN.match(/\buf_\(/g) || []).length === 1 && GEN.includes('function genUf_(url, op) { op.muteHttpExceptions = true; op.followRedirects = false; return uf_(url, op); }') && !/followRedirects:|muteHttpExceptions:/.test(GEN),
  'Las 6 llamadas llevan una llave y salen por UNA sola puerta (genUf_), que nunca sigue redirecciones; ninguna llamada lo cambia por su cuenta');

/* ── Dobles ── */
const TODOS = [], ESCRITOS = [];   // toda llamada a internet y toda escritura de GEN_TAREAS o GEN_GASTO_DIA, de todas las pruebas
function mundo(props) {
  const P = Object.assign({}, props || {}), filas = [], pedidos = [], archivos = [], cache = {}, nube = [];
  /* reloj.dia: el día que dice el Hub · reloj.sinHoja: IA_USO no deja escribir · candado.ocupado: otro tiene el candado. */
  const reloj = { dia: '20261217-120000', sinHoja: false }, candado = { ocupado: false, n: 0, dentro: 0 };
  const escribir = (k, v) => { if (/^GEN_(TAREAS|GASTO_DIA)$/.test(k)) ESCRITOS.push({ k, dentro: candado.dentro, ocupado: candado.ocupado }); P[k] = String(v); };
  let respuestas = [];
  const blob = (bytes, mime) => { let nombre = ''; const b = { getBytes: () => bytes, getContentType: () => mime, setName: n => { nombre = n; return b; }, setContentType: m => { mime = m; return b; }, getName: () => nombre }; return b; };
  const ctx = {
    console: { log() {}, error() {} }, JSON, Object, Array, String, Number, Date, Math, RegExp, encodeURIComponent, isNaN, isFinite, Buffer,
    CFG: { TZ: 'America/Guatemala' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (P[k] == null ? null : P[k]), setProperty: escribir }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    /* El día: el de reloj.dia; una fecha de hace más de un día es «otro día». */
    Utilities: { formatDate: d => reloj.dia + (d && d.getTime && Date.now() - d.getTime() > 864e5 ? ' (otro día)' : ''), base64Decode: s => Array.from(Buffer.from(s, 'base64')), newBlob: (b, m) => blob(b, m) },
    DriveApp: { getFolderById: () => ({ createFile: b => { archivos.push({ nombre: b.getName(), mime: b.getContentType() }); return { getId: () => 'f' + archivos.length }; } }),
      createFolder: () => ({ getId: () => 'carpeta', createFile: b => { archivos.push({ nombre: b.getName(), mime: b.getContentType() }); return { getId: () => 'f' + archivos.length }; } }) },
    uf_: (url, op) => { const x = { url, op: op || {}, dentro: candado.dentro }; pedidos.push(x); TODOS.push(x); const r = respuestas.shift() || { cod: 500, cuerpo: '{}' };
      if (r.antes) r.antes();   // lo que otra pasada hizo mientras esta esperaba al proveedor
      if (r.tira) throw new Error(r.tira);
      return { getResponseCode: () => r.cod, getContentText: () => r.cuerpo || '', getHeaders: () => r.cab || {}, getBlob: () => blob([1, 2, 3], 'application/octet-stream') }; },
    llave_: k => String(P[k] || ''),
    /* Como el candado único (apps-script/candado.js): quien ya lo tiene pasa; ocupado, devuelve op.ocupado (o lo llama) o falla. */
    conCandado_: (fn, op) => { candado.n++;
      if (candado.ocupado && !candado.dentro) { if (!op || !('ocupado' in op)) throw new Error('candado ocupado'); return typeof op.ocupado === 'function' ? op.ocupado() : op.ocupado; }
      candado.dentro++; try { return fn(); } finally { candado.dentro--; } },
    nubePedir_: o => { nube.push(o); return { ok: false, error: 'la máquina no está' }; },
    registrarUso_: o => { if (reloj.sinHoja) throw new Error('la hoja no deja escribir'); filas.push(o); }
  };
  vm.createContext(ctx);
  vm.runInContext(leer('apps-script/gasto.js'), ctx, { filename: 'gasto.js' });
  vm.runInContext(GEN, ctx, { filename: 'generador.js' });
  return { ctx, P, filas, pedidos, archivos, cache, nube, reloj, candado, responder: l => { respuestas = l; } };
}
const IMG = Buffer.from('png falso').toString('base64');
const okImagen = JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: IMG } }] } }] });

/* ── 2. Imagen ── */
let M = mundo({ GEMINI_KEY: 'k-prueba' });
ok(M.ctx.generarImagen_({ texto: 'Madrid', para: '' }).ok === false && !M.pedidos.length, 'Sin «para» se niega antes de llamar a Google (el gasto tiene que decir en qué se fue)');
ok(JSON.stringify(M.ctx.genImagenModelos_('')) === JSON.stringify(vm.runInContext('GEN_IMAGEN_MODELOS_', M.ctx)) && M.ctx.genImagenModelos_('nuevo-x')[0] === 'nuevo-x', 'El modelo sale de GEN_IMAGEN_MODELO y luego de la lista (del más nuevo al anterior)');
M = mundo({ GEMINI_KEY: 'k-prueba', GEN_IMAGEN_MODELO: 'modelo-que-no-existe' });
M.responder([{ cod: 404, cuerpo: '{"error":{"message":"models/modelo-que-no-existe is not found"}}' }, { cod: 200, cuerpo: okImagen }]);
let r = M.ctx.generarImagen_({ texto: 'Calle del casco viejo de Madrid, luz de tarde', para: 'trips · ciudad', aspecto: '4:3', tamano: '2K', devolver: true });
const lista = vm.runInContext('GEN_IMAGEN_MODELOS_', M.ctx);
ok(r.ok && r.modelo === lista[0] && M.pedidos.length === 2 && /modelo-que-no-existe:generateContent/.test(M.pedidos[0].url), 'Un modelo que no existe (404) pasa al anterior conocido');
const cuerpo = JSON.parse(M.pedidos[1].op.payload);
ok(cuerpo.generationConfig.responseModalities[0] === 'IMAGE' && cuerpo.generationConfig.imageConfig.aspectRatio === '4:3' && cuerpo.generationConfig.imageConfig.imageSize === '2K', 'Pide imagen con el aspecto y el tamaño');
ok(M.pedidos[1].op.headers['x-goog-api-key'] === 'k-prueba' && !/key=/.test(M.pedidos[1].url), 'La llave va en la cabecera, nunca en la URL');
ok(M.archivos.length === 1 && /^img-.*trips-ciudad\.png$/.test(M.archivos[0].nombre) && r.archivo.id && r.base64 === IMG, 'Guarda la imagen en la carpeta privada y la devuelve si se pide');
ok(M.filas.length === 1 && M.filas[0].funcion === 'Generación · imagen · google' && M.filas[0].modelo === lista[0] && Math.abs(M.filas[0].usd - 0.0504) < 1e-9 && /trips · ciudad/.test(M.filas[0].detalle),
  'Anota el gasto en IA_USO: «Generación · imagen · google», el modelo y el costo estimado (Nano Banana 3 a 2K = US$0,0504)');
ok(/^\d{4}-\d\d-\d\d$/.test(M.P.GEN_DESDE || '') || M.P.GEN_DESDE === '20261217-120000', 'La primera generación deja la fecha de inicio (GEN_DESDE) para la comparación de 30 días');
/* El Modo creador aprueba un precio con su modelo: ese o ninguno. */
M = mundo({ GEMINI_KEY: 'k-prueba' }); M.responder([{ cod: 404, cuerpo: '{"error":{"message":"models/x is not found"}}' }, { cod: 200, cuerpo: okImagen }]);
r = M.ctx.generarImagen_({ texto: 'una casa', para: 'prueba', modelo: lista[0] });
ok(!r.ok && r.clase === 'modelo' && M.pedidos.length === 1, 'Con el modelo fijo, si no existe se detiene: nunca pasa solo al siguiente');
r = M.ctx.generarImagen_({ texto: 'una casa', para: 'prueba', modelo: 'uno-inventado' }); ok(!r.ok && M.pedidos.length === 1, 'Y un modelo fuera de la lista no se llama');
M = mundo({ GEMINI_KEY: 'k-prueba' });
M.responder([{ cod: 429, cuerpo: '{"error":{"code":429,"message":"Quota exceeded for metric generate_content_free_tier_requests, limit: 0","status":"RESOURCE_EXHAUSTED"}}' }]);
r = M.ctx.generarImagen_({ texto: 'x', para: 'prueba' });
ok(!r.ok && r.clase === 'facturacion' && /facturación/.test(r.error) && M.pedidos.length === 1 && !M.filas.length, 'Sin facturación lo dice claro, no prueba otro modelo y no anota gasto');
M = mundo({ GEMINI_KEY: 'k-prueba' });
M.responder([{ cod: 400, cuerpo: '{"error":{"message":"API key not valid. Please pass a valid API key.","status":"INVALID_ARGUMENT"}}' }]);
r = M.ctx.generarImagen_({ texto: 'x', para: 'prueba' });
ok(!r.ok && r.clase === 'llave' && M.pedidos.length === 1, 'Una llave mala lo dice claro y no prueba otro modelo');
M = mundo({ GEMINI_KEY: 'k-prueba' });
M.responder([{ cod: 200, cuerpo: '{"candidates":[{"finishReason":"IMAGE_SAFETY","content":{"parts":[]}}]}' }]);
r = M.ctx.generarImagen_({ texto: 'x', para: 'prueba' });
ok(!r.ok && /IMAGE_SAFETY/.test(r.error) && !M.filas.length, 'Si Google no devuelve imagen dice por qué y no anota gasto');
M = mundo({});
r = M.ctx.generarImagen_({ texto: 'x', para: 'prueba' });
ok(!r.ok && /GEMINI_KEY/.test(r.error) && /cerebro/.test(r.error) && !M.pedidos.length, 'Sin GEMINI_KEY ni la cuenta del cerebro se cierra sin llamar a internet');
M = mundo({});
M.ctx.cerConfig_ = () => ({ proyecto: 'proyecto-prueba', email: 'cuenta@prueba.test', llave: 'x' });
M.ctx.cerToken_ = () => 'tok-prueba';
M.responder([{ cod: 404, cuerpo: '{"error":{"message":"Publisher Model was not found"}}' }, { cod: 200, cuerpo: okImagen }]);
r = M.ctx.generarImagen_({ texto: 'Calle de Madrid', para: 'trips · ciudad' });
ok(r.ok && r.via === 'vertex' && /^https:\/\/aiplatform\.googleapis\.com\/v1\/projects\/proyecto-prueba\/locations\/global\/publishers\/google\/models\/.+:generateContent$/.test(M.pedidos[1].url) &&
  M.pedidos[1].op.headers.Authorization === 'Bearer tok-prueba' && M.filas.length === 1 && /vertex/.test(M.filas[0].detalle),
  'Sin GEMINI_KEY, Google directo por Vertex AI con la cuenta del cerebro (región global), con el mismo respaldo de modelos y el mismo registro');
M = mundo({});
M.ctx.cerConfig_ = () => ({ proyecto: 'proyecto-prueba' }); M.ctx.cerToken_ = () => 'tok';
M.responder([{ cod: 403, cuerpo: '{"error":{"message":"Vertex AI API has not been used in project","status":"PERMISSION_DENIED"}}' }]);
r = M.ctx.generarImagen_({ texto: 'x', para: 'prueba' });
ok(!r.ok && r.via === 'vertex' && /Vertex AI API/.test(r.error) && M.pedidos.length === 1, 'Vertex sin permiso lo dice claro (activar la API y el rol) y no prueba otro modelo');
M = mundo({ GEMINI_KEY: 'k-prueba' });
r = M.ctx.generarImagen_({ texto: 'x', para: 'prueba', ruta: 'higgsfield' });
ok(!r.ok && r.ruta === 'higgsfield' && r.pendiente && !M.pedidos.length, 'Lo complejo puede pedir la ruta Higgsfield: va desde una sesión, no desde el Hub');

/* ── 3. Video ── */
M = mundo({});
r = M.ctx.generarVideo_({ texto: 'Olas en la playa', para: 'video gratis de usuario' });
ok(!r.ok && r.ruta === 'higgsfield' && r.motivo === 'sin_llave' && !M.pedidos.length && JSON.parse(M.P.GEN_RUTA_DE_HOY).n === 1, 'Sin DASHSCOPE_API_KEY: la ruta de hoy, sin llamar a internet, y queda anotado (GEN_RUTA_DE_HOY)');
M = mundo({ DASHSCOPE_API_KEY: 'sk-prueba' });
r = M.ctx.generarVideo_({ texto: 'Rallar queso', para: 'chef del día', complejo: true });
ok(!r.ok && r.ruta === 'higgsfield' && !M.pedidos.length, 'El chef del día (complejo) sigue por Higgsfield aunque haya llave');
M.responder([{ cod: 200, cuerpo: '{"output":{"task_id":"t-1","task_status":"PENDING"}}' }]);
r = M.ctx.generarVideo_({ texto: 'Olas en la playa', para: 'video gratis de usuario', aspecto: '9:16' });
const pv = M.pedidos[0];
ok(r.ok && r.pendiente && r.tarea === 't-1' && /dashscope-intl\.aliyuncs\.com\/api\/v1\/services\/aigc\/video-generation\/video-synthesis$/.test(pv.url) && pv.op.headers['X-DashScope-Async'] === 'enable' && pv.op.headers.Authorization === 'Bearer sk-prueba',
  'Con la llave: Wan por DashScope, asíncrono, con la llave en la cabecera');
ok(JSON.parse(pv.op.payload).parameters.size === '480*832', 'El 9:16 va vertical');
M.responder([{ cod: 200, cuerpo: '{"output":{"task_status":"RUNNING"}}' }]);
ok(M.ctx.generarVideoEstado_('t-1').estado === 'en_proceso' && !M.filas.length, 'Mientras Wan trabaja, no anota nada');
M.responder([{ cod: 200, cuerpo: '{"output":{"task_status":"SUCCEEDED","video_url":"https://dashscope-result.example/v.mp4"},"usage":{"video_duration":5}}' }, { cod: 200, cuerpo: '' }]);
r = M.ctx.generarVideoEstado_('t-1');
const r2 = M.ctx.generarVideoEstado_('t-1');
ok(r.ok && r.estado === 'listo' && r2.estado === 'listo' && M.filas.length === 1 && M.filas[0].funcion === 'Generación · video · wan' && Math.abs(M.filas[0].usd - 0.1) < 1e-9 && M.archivos.length === 1 && /\.mp4$/.test(M.archivos[0].nombre),
  'Al terminar guarda el video privado y anota el gasto UNA sola vez (wan2.2 t2v-plus 5 s ≈ US$0,10)');
ok(M.ctx.generarVideoEstado_('no-existe').ok === false, 'Solo trae tareas que pidió el Hub');

/* ── 3b. Tres rutas de video y dos de imagen (Decisión 254) ── */
const TODAS = { DASHSCOPE_API_KEY: 'sk-wan', ARK_API_KEY: 'ark-prueba-0000', META_MODEL_API_KEY: 'meta-prueba-0000', GEMINI_KEY: 'k-prueba' };
const cuerpoDe = x => JSON.parse(x.op.payload);
const suma = W => Math.round(W.filas.reduce((a, f) => a + f.usd, 0) * 1e4) / 1e4, hoyVan = W => JSON.parse(W.P.GEN_GASTO_DIA || '{"usd":0}').usd;
/* Elegir la ruta */
M = mundo(TODAS);
M.responder([{ cod: 200, cuerpo: '{"output":{"task_id":"t-9","task_status":"PENDING"}}' }]);
r = M.ctx.generarVideo_({ texto: 'Olas', para: 'prueba' });
ok(r.ok && r.ruta === 'wan' && /dashscope-intl/.test(M.pedidos[0].url), 'Sin nombrar el motor, el video sigue por Wan aunque estén las tres llaves (nada cambia)');
M = mundo(TODAS);
ok(['sora', 'constructor', 'higgsfield', 'google'].every(m => { const x = M.ctx.generarVideo_({ texto: 'Olas', para: 'prueba', motor: m }); return !x.ok && /wan, seedance o meta/.test(x.error); }) && !M.pedidos.length,
  'Un motor de video que no existe se niega sin llamar a internet y dice cuáles hay');
ok(['wan', 'seedance', 'meta'].every(m => { const W = mundo({ GEMINI_KEY: 'k' }), x = W.ctx.generarVideo_({ texto: 'Olas', para: 'prueba', motor: m }); return !x.ok && x.ruta === m && x.motivo === 'sin_llave' && /Falta la llave de/.test(x.error) && /Ajustes › Llaves/.test(x.error) && !x.pendiente && !W.pedidos.length && !W.P.GEN_RUTA_DE_HOY; }),
  'Un motor nombrado sin su llave dice «falta la llave de X en Ajustes › Llaves» y no cae a la ruta de hoy');
M = mundo({ DASHSCOPE_API_KEY: 'sk-wan', GEMINI_KEY: 'k' });
ok(['seedance', 'meta'].every(m => !M.ctx.generarVideo_({ texto: 'Olas', para: 'prueba', motor: m }).ok) && !M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta' }).ok && !M.pedidos.length && !M.filas.length,
  'Sin la llave de Seedance o de Meta, tampoco cae a Wan ni a Google aunque sus llaves sí estén: no llama a nadie ni gasta');
ok(/ARK_API_KEY/.test(M.ctx.generarVideo_({ texto: 'x', para: 'p', motor: 'seedance' }).error) && /META_MODEL_API_KEY/.test(M.ctx.generarVideo_({ texto: 'x', para: 'p', motor: 'meta' }).error), 'El aviso nombra la llave que falta');

/* Seedance por BytePlus ModelArk */
M = mundo(TODAS);
M.responder([{ cod: 200, cuerpo: '{"id":"cgt-20261230-abcd"}' }]);
r = M.ctx.generarVideo_({ texto: 'Una taza de café humea en la mesa', para: 'prueba', motor: 'Seedance', aspecto: '16:9' });
let ps = M.pedidos[0], cs = cuerpoDe(ps);
ok(r.ok && r.pendiente && r.ruta === 'seedance' && r.tarea === 'cgt-20261230-abcd' && ps.url === 'https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks' && ps.op.headers.Authorization === 'Bearer ark-prueba-0000' && !ps.op.headers['X-DashScope-Async'],
  'Seedance: crea la tarea en BytePlus ModelArk con su llave en la cabecera');
ok(cs.model === 'dreamina-seedance-2-6-flash-261215' && cs.content.length === 1 && cs.content[0].type === 'text' && cs.ratio === '16:9' && cs.duration === 5 && cs.resolution === '720p',
  'Seedance: pide el modelo de fábrica, 5 segundos, 720p y el aspecto');
ok(Math.abs(r.usd_estimado - 0.5076) < 1e-9 && r.segundos === 5, 'Seedance: dice el costo estimado antes (5 s a 720p con 2.6 flash = US$0,5076 de lista)');
M.responder([{ cod: 200, cuerpo: '{"id":"cgt-20261230-abcd","model":"dreamina-seedance-2-6-flash-261215","status":"running"}' }]);
ok(M.filas.length === 1 && M.filas[0].funcion === 'Generación · video · seedance' && Math.abs(M.filas[0].usd - 0.5076) < 1e-9 && /estimado/.test(M.filas[0].detalle), 'Seedance: el gasto se anota al crear, con el estimado de lista (no espera a que alguien pregunte)');
ok(M.ctx.generarVideoEstado_('cgt-20261230-abcd').estado === 'en_proceso' && /tasks\/cgt-20261230-abcd$/.test(M.pedidos[1].url) && M.filas.length === 1, 'Seedance: mientras trabaja no anota nada más');
M.responder([{ cod: 200, cuerpo: '{"id":"cgt-20261230-abcd","model":"dreamina-seedance-2-6-flash-261215","status":"succeeded","content":{"video_url":"https://ark-content-generation.example/v.mp4"},"usage":{"completion_tokens":110000,"total_tokens":110000},"resolution":"720p","ratio":"16:9","duration":5,"framespersecond":24}' }, { cod: 200, cuerpo: '' }]);
r = M.ctx.generarVideoEstado_('cgt-20261230-abcd');
ok(r.ok && r.estado === 'listo' && r.ruta === 'seedance' && Math.abs(r.usd - 0.517) < 1e-9 && M.ctx.generarVideoEstado_('cgt-20261230-abcd').estado === 'listo' && M.filas.length === 2 && M.filas[1].funcion === 'Generación · video · seedance' && /ajuste/.test(M.filas[1].detalle) && Math.abs(M.filas[1].usd - 0.0094) < 1e-9 && suma(M) === 0.517 && M.archivos.length === 1,
  'Seedance: al terminar guarda el video privado y corrige el estimado UNA vez, con los tokens que de verdad usó (110 000 a US$4,70 el millón = US$0,517 en total)');
ok(M.pedidos[3].url === 'https://ark-content-generation.example/v.mp4' && !(M.pedidos[3].op.headers || {}).Authorization, 'Seedance: la llave no viaja al enlace del video');
M = mundo(TODAS);
M.responder([{ cod: 200, cuerpo: '{"id":"cgt-foto"}' }, { cod: 200, cuerpo: '{"id":"cgt-largo"}' }, { cod: 200, cuerpo: '{"id":"cgt-corto"}' }]);
M.ctx.generarVideo_({ texto: 'La sala despierta', para: 'prueba', motor: 'seedance', imagen_url: 'https://fotos.example/sala.jpg', aspecto: '16:9' });
M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance', segundos: 60 });
M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance', segundos: 1 });
cs = cuerpoDe(M.pedidos[0]);
ok(cs.content[1].type === 'image_url' && cs.content[1].image_url.url === 'https://fotos.example/sala.jpg' && cs.content[1].role === 'first_frame' && cs.ratio === 'adaptive', 'Seedance: foto a video, la foto es el primer cuadro y el video toma su forma');
ok(cuerpoDe(M.pedidos[1]).duration === 15 && cuerpoDe(M.pedidos[2]).duration === 4, 'Seedance: los segundos quedan entre 4 y 15 (cada segundo cuesta)');
M = mundo(Object.assign({ GEN_SEEDANCE_MODELO: 'dreamina-seedance-2-0-mini-260615', GEN_SEEDANCE_RESOLUCION: '480p' }, TODAS));
r = M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance', cotizar: true });
ok(r.ok && r.cotizacion && r.modelo === 'dreamina-seedance-2-0-mini-260615' && Math.abs(r.usd_estimado - 0.1701) < 1e-9 && !M.pedidos.length && !r.tarea, 'Cotizar dice el modelo y el costo sin llamar al proveedor (2.0 mini a 480p, 5 s = US$0,1701)');
ok(Math.abs(M.ctx.genPrecioVideo_('dreamina-seedance-2-6-261215', 5, {}, { res: '1080p' }) - 3.1104) < 1e-9 && M.ctx.genPrecioVideo_('dreamina-seedance-2-6-flash-261215', 5, { 'seedance-2-6-flash': 0.2 }) === 1 && M.ctx.genPrecioVideo_('wan2.2-t2v-plus', 5, {}) === 0.1,
  'El precio de Seedance sale por resolución, la propiedad GEN_PRECIOS manda y el de Wan no cambió');
/* Errores de Seedance, con los códigos de su documentación */
const errSeedance = (cod, code, msg) => { const W = mundo(TODAS); W.responder([{ cod, cuerpo: JSON.stringify({ error: { code, message: msg, type: 'x' } }) }]); const x = W.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance', imagen_url: 'https://fotos.example/a.jpg' }); return Object.assign(x, { filas: W.filas.length, tareas: W.P.GEN_TAREAS, van: hoyVan(W) }); };
let e1 = errSeedance(401, 'AuthenticationError', 'The API key or AK/SK in the request is missing or invalid.'), e2 = errSeedance(403, 'AccountOverdueError', 'The request failed because your account has an overdue balance.'),
  e3 = errSeedance(404, 'ModelNotOpen', 'Your account has not activated the model.'), e4 = errSeedance(429, 'QuotaExceeded', 'quota exceeded'), e5 = errSeedance(400, 'InputImageSensitiveContentDetected.PrivacyInformation', 'The request failed because the input image may contain real person.');
ok(e1.clase === 'llave' && /ARK_API_KEY/.test(e1.error) && e2.clase === 'facturacion' && /saldo/.test(e2.error) && /BytePlus/.test(e2.error) && e3.clase === 'modelo' && /activ/.test(e3.error) && e4.clase === 'cupo' && e5.clase === 'contenido' && /caras de personas reales/.test(e5.error),
  'Seedance: llave mala, cuenta sin saldo (aunque llegue como 403), modelo sin activar, cupo y foto con cara real se dicen claro');
ok([e1, e2, e3, e4, e5].every(x => !x.ok && x.ruta === 'seedance' && !x.filas && !x.tareas && x.van === 0 && !/ark-prueba/.test(JSON.stringify(x))), 'Un error al crear no anota gasto, no guarda tarea, no gasta del tope del día y no repite la llave');
M = mundo(TODAS);
M.responder([{ cod: 200, cuerpo: '{"id":"cgt-malo"}' }, { cod: 200, cuerpo: '{"id":"cgt-malo","status":"failed","error":{"code":"OutputVideoSensitiveContentDetected","message":"The request failed because the output video may contain sensitive information."}}' }]);
M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' });
r = M.ctx.generarVideoEstado_('cgt-malo');
M.responder([{ cod: 200, cuerpo: '{"id":"cgt-malo","status":"failed","error":{"code":"OutputVideoSensitiveContentDetected","message":"x"}}' }]);
M.ctx.generarVideoEstado_('cgt-malo');
ok(!r.ok && r.estado === 'fallo' && r.clase === 'contenido' && M.filas.length === 2 && /no se cobró/.test(M.filas[1].detalle) && suma(M) === 0 && hoyVan(M) === 0 && !M.archivos.length, 'Seedance: una tarea que falla no se cobra: su estimado se devuelve UNA vez (al gasto y al tope del día), y dice por qué');
M.responder([{ cod: 401, cuerpo: '{"error":{"code":"AuthenticationError","message":"invalid"}}' }]);
M.P.GEN_TAREAS = JSON.stringify({ 'cgt-x': { t: 1, ruta: 'seedance', modelo: 'm', seg: 5, para: 'p', aspecto: '9:16' }, 't-viejo': { t: 2, modelo: 'wan2.2-t2v-plus', seg: 5, para: 'p', aspecto: '9:16' } });
r = M.ctx.generarVideoEstado_('cgt-x');
ok(!r.ok && r.clase === 'llave' && r.estado !== 'en_proceso', 'Si al preguntar la llave ya no sirve, lo dice (no se queda «en proceso» para siempre)');
M.responder([{ cod: 200, cuerpo: '{"output":{"task_status":"RUNNING"}}' }]);
r = M.ctx.generarVideoEstado_('t-viejo');
ok(r.ruta === 'wan' && r.estado === 'en_proceso' && /dashscope-intl\.aliyuncs\.com\/api\/v1\/tasks\/t-viejo$/.test(M.pedidos[M.pedidos.length - 1].url), 'Una tarea de antes (sin ruta guardada) sigue siendo de Wan');

/* Meta: Muse Video */
M = mundo(TODAS);
M.responder([{ cod: 200, cuerpo: '{"type":"video","id":"video_abc123","object":"video","model":"muse-video-2.0","status":"queued","created_at":1798675200,"seconds":"8"}' }]);
r = M.ctx.generarVideo_({ texto: 'De noche, una cafetería de carretera', para: 'prueba', motor: 'meta', segundos: 8, aspecto: '21:9' });
ps = M.pedidos[0]; cs = cuerpoDe(ps);
ok(r.ok && r.ruta === 'meta' && r.tarea === 'video_abc123' && ps.url === 'https://api.meta.ai/v1/videos' && ps.op.headers.Authorization === 'Bearer meta-prueba-0000' && ps.op.contentType === 'application/json',
  'Meta: crea el video en la API de Meta (JSON, con su llave en la cabecera)');
ok(cs.model === 'muse-video-2.0' && cs.duration === 8 && cs.ratio === '21:9' && !cs.reference_images && Math.abs(r.usd_estimado - 0.64) < 1e-9, 'Meta: pide Muse Video con los segundos y el aspecto, y dice el costo antes (8 s = US$0,64)');
M.responder([{ cod: 200, cuerpo: '{"type":"video","id":"video_abc123","object":"video","model":"muse-video-2.0","status":"in_progress","created_at":1798675200,"seconds":"8"}' }]);
ok(M.ctx.generarVideoEstado_('video_abc123').estado === 'en_proceso' && M.pedidos[1].url === 'https://api.meta.ai/v1/videos/video_abc123', 'Meta: mientras trabaja no anota nada');
M.responder([{ cod: 200, cuerpo: '{"type":"video","id":"video_abc123","object":"video","model":"muse-video-2.0","status":"completed","created_at":1798675200,"completed_at":1798675320,"seconds":"8","size":"1680x720"}' }, { cod: 200, cuerpo: '' }]);
r = M.ctx.generarVideoEstado_('video_abc123');
ok(r.ok && r.estado === 'listo' && M.pedidos[3].url === 'https://api.meta.ai/v1/videos/video_abc123/content' && M.pedidos[3].op.headers.Authorization === 'Bearer meta-prueba-0000' && M.pedidos[3].op.followRedirects === false, 'Meta: el video se baja de su propia API, con la llave, sin seguir redirecciones');
ok(M.ctx.generarVideoEstado_('video_abc123').estado === 'listo' && M.filas.length === 1 && M.filas[0].funcion === 'Generación · video · meta' && Math.abs(M.filas[0].usd - 0.64) < 1e-9 && /\.mp4$/.test(M.archivos[0].nombre) && M.pedidos.length === 4,
  'Meta: guarda el video privado y el gasto queda anotado UNA vez, desde que se creó (8 s a US$0,08 = US$0,64)');
M = mundo(TODAS);
M.responder([{ cod: 200, cuerpo: '{"id":"video_foto","status":"queued","seconds":"5"}' }, { cod: 402, cuerpo: '{"error":{"message":"Billing is not configured for this team.","type":"billing_error","param":null,"code":"billing_not_configured"}}' },
  { cod: 200, cuerpo: '{"id":"video_foto","status":"failed","seconds":"5","error":{"code":"content_policy_violation","message":"The request was blocked by the content policy.","retryable":false}}' }]);
M.ctx.generarVideo_({ texto: 'El gato entra al bar', para: 'prueba', motor: 'meta', imagen_url: 'https://fotos.example/gato.png' });
cs = cuerpoDe(M.pedidos[0]);
ok(cs.reference_images[0].image_url === 'https://fotos.example/gato.png' && /@Image1/.test(cs.prompt) && /El gato entra al bar/.test(cs.prompt), 'Meta: foto a video, la foto va de referencia y el texto la nombra (@Image1)');
r = M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'meta' });
ok(!r.ok && r.clase === 'facturacion' && /Meta Model API/.test(r.error), 'Meta: sin facturación lo dice claro');
r = M.ctx.generarVideoEstado_('video_foto');
ok(!r.ok && r.estado === 'fallo' && r.clase === 'contenido' && M.filas.length === 2 && suma(M) === 0 && hoyVan(M) === 0, 'Meta: un video bloqueado por contenido no se cobra (su estimado se devuelve) y dice por qué');

/* Meta: Muse Image */
const okMeta = JSON.stringify({ created: 1798675200, data: [{ b64_json: IMG }], output_format: 'png', size: '2048x1536', usage: { input_tokens: 20, output_tokens: 4000, total_tokens: 4020 } });
M = mundo(TODAS);
M.responder([{ cod: 200, cuerpo: okMeta }]);
r = M.ctx.generarImagen_({ texto: 'Sala con luz de tarde', para: 'prueba', motor: 'meta', aspecto: '4:3', tamano: '2K', devolver: true });
ps = M.pedidos[0]; cs = cuerpoDe(ps);
ok(r.ok && r.ruta === 'meta' && ps.url === 'https://api.meta.ai/v1/images/generations' && ps.op.headers.Authorization === 'Bearer meta-prueba-0000' && cs.model === 'muse-image-2.0' && cs.size === '2048x1536' && cs.response_format === 'b64_json' && cs.n === 1 && !cs.images,
  'Imagen por Meta: pide Muse Image con el tamaño exacto del aspecto (4:3 a 2K = 2048x1536)');
ok(M.filas.length === 1 && M.filas[0].funcion === 'Generación · imagen · meta' && M.filas[0].usd === 0.01 && /^img-.*prueba\.png$/.test(M.archivos[0].nombre) && r.base64 === IMG && r.usd === 0.01, 'Imagen por Meta: guarda privado, la devuelve si se pide y anota US$0,01');
M = mundo(TODAS);
M.responder([{ cod: 400, cuerpo: '{"error":{"message":"Unsupported size 2048x880. Closest supported size: 2048x864.","type":"invalid_request_error","param":"size","code":null}}' }, { cod: 200, cuerpo: okMeta }]);
r = M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta', aspecto: '21:9', imagenes: [{ mime: 'image/png', base64: 'QUJD' }] });
ok(r.ok && M.pedidos.length === 2 && cuerpoDe(M.pedidos[0]).size === '2048x880' && cuerpoDe(M.pedidos[1]).size === '2048x864' && M.filas.length === 1, 'Imagen por Meta: si ese tamaño no existe, pide el más cercano que Meta dice, una vez');
ok(/\/v1\/images\/edits$/.test(M.pedidos[0].url) && cuerpoDe(M.pedidos[0]).images[0].image_url === 'data:image/png;base64,QUJD', 'Imagen por Meta: con fotos de referencia va a images/edits');
M = mundo(TODAS);
M.responder([{ cod: 400, cuerpo: '{"error":{"message":"Unsupported size 2048x1536. Closest supported size: 2048x1520.","type":"invalid_request_error","param":"size","code":null}}' }, { cod: 400, cuerpo: '{"error":{"message":"Unsupported size 2048x1520. Closest supported size: 1024x768.","type":"invalid_request_error","param":"size","code":null}}' }, { cod: 200, cuerpo: okMeta }]);
r = M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta' });
ok(!r.ok && M.pedidos.length === 2 && !M.filas.length, 'Imagen por Meta: el tamaño se corrige UNA sola vez (nunca un bucle)');
M = mundo(TODAS);
M.responder([{ cod: 401, cuerpo: '{"error":{"message":"Invalid API key.","type":"authentication_error","param":null,"code":"invalid_api_key"}}' }, { cod: 400, cuerpo: '{"error":{"message":"The request was blocked.","type":"invalid_request_error","param":null,"code":"content_policy_violation"}}' }]);
r = M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta' });
const rc = M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta' });
ok(!r.ok && r.clase === 'llave' && /META_MODEL_API_KEY/.test(r.error) && rc.clase === 'contenido' && !M.filas.length && M.pedidos.length === 2, 'Imagen por Meta: llave mala o contenido bloqueado se dicen claro, sin gasto y sin probar por Google');
M = mundo(TODAS);
r = M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'dalle' });
const rq = M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta', cotizar: true }), rg = M.ctx.generarImagen_({ texto: 'x', para: 'prueba', cotizar: true });
ok(!r.ok && /google o meta/.test(r.error) && rq.cotizacion && rq.usd_estimado === 0.01 && rg.cotizacion && rg.ruta === 'google' && Math.abs(rg.usd_estimado - 0.0504) < 1e-9 && !M.pedidos.length, 'Un motor de imagen que no existe se niega; cotizar dice el costo de Meta y de Google sin llamar');
M.responder([{ cod: 200, cuerpo: okImagen }]);
r = M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'google' });
ok(r.ok && r.ruta === 'google' && /generativelanguage/.test(M.pedidos[0].url) && M.filas[0].funcion === 'Generación · imagen · google', 'Nombrar «google» es lo mismo que no nombrar nada');
const est = M.ctx.genEstado_(false);
ok(est.llaves.seedance === true && est.llaves.meta === true && est.motores.length === 3 && est.motores.every(m => m.para && m.para.length <= 70 && m.llave) && !/prueba-0000|sk-wan/.test(JSON.stringify(est)), 'El estado dice qué motores hay, para qué sirve cada uno en una línea y si su llave está, nunca la llave');

/* ── 3c. Tope del día, el gasto al crear, cotizar primero, la bajada y los errores (Decisión 254) ── */
const creaMeta = id => ({ cod: 200, cuerpo: '{"id":"' + id + '","status":"queued","seconds":"5"}' }), listoMeta = id => ({ cod: 200, cuerpo: '{"id":"' + id + '","status":"completed","seconds":"5"}' });
const tareaDe = (W, id) => JSON.parse(W.P.GEN_TAREAS)[id];
/* La bajada no sigue redirecciones */
M = mundo(TODAS);
M.responder([creaMeta('video_r'), listoMeta('video_r'), { cod: 302, cab: { Location: 'https://cdn.otro.example/v.mp4?firma=1' } }, { cod: 200 }]);
M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'meta' });
r = M.ctx.generarVideoEstado_('video_r');
let baja = M.pedidos.slice(2);
ok(r.ok && r.estado === 'listo' && baja.length === 2 && baja.every(p => p.op.followRedirects === false) && baja[0].op.headers.Authorization === 'Bearer meta-prueba-0000' && baja[1].url === 'https://cdn.otro.example/v.mp4?firma=1' && !Object.keys(baja[1].op.headers).length && M.archivos.length === 1,
  'La bajada no sigue redirecciones sola: si Meta manda a otro lado, el video se baja de ahí sin ninguna cabecera');
ok(M.pedidos.every(p => /^https:\/\/api\.meta\.ai\//.test(p.url) || !/meta-prueba/.test(JSON.stringify(p))), 'La llave de Meta solo viaja a la API de Meta');
M = mundo(TODAS);
M.responder([creaMeta('video_h'), listoMeta('video_h'), { cod: 302, cab: { location: 'http://cdn.otro.example/v.mp4' } }, listoMeta('video_h'), { tira: 'Timeout' }, listoMeta('video_h'), { cod: 200 }]);
M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'meta' });
r = M.ctx.generarVideoEstado_('video_h');
ok(!r.ok && /No pude bajar/.test(r.error) && M.pedidos.length === 3 && !M.archivos.length && !tareaDe(M, 'video_h').archivo, 'Un salto que no es https no se sigue, y el video no queda marcado como guardado');
r = M.ctx.generarVideoEstado_('video_h');
ok(!r.ok && /No pude bajar/.test(r.error) && !M.archivos.length && M.filas.length === 1 && suma(M) === 0.4, 'Si la bajada se cae, lo dice sin romperse; el gasto ya quedó anotado desde que se creó');
r = M.ctx.generarVideoEstado_('video_h');
ok(r.ok && r.estado === 'listo' && M.archivos.length === 1 && M.filas.length === 1 && suma(M) === 0.4, 'Al volver a pedirla se baja, sin anotar el gasto otra vez');
M = mundo(TODAS);
M.responder([{ cod: 200, cuerpo: '{"id":"cgt-salta"}' }, { cod: 200, cuerpo: '{"id":"cgt-salta","status":"succeeded","content":{"video_url":"https://ark-content-generation.example/v.mp4"}}' }].concat(Array.from({ length: 8 }, (_, i) => ({ cod: 302, cab: { Location: 'https://salto' + i + '.example/v.mp4' } }))));
M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' });
r = M.ctx.generarVideoEstado_('cgt-salta');
ok(!r.ok && M.pedidos.length === 6 && M.pedidos.slice(2).every(p => !Object.keys(p.op.headers).length && p.op.followRedirects === false) && !M.archivos.length, 'La bajada da como mucho 3 saltos (nunca un bucle) y la llave no viaja a ningún enlace');
/* El gasto se anota antes de marcar el video como guardado */
M = mundo(TODAS);
M.responder([{ cod: 200, cuerpo: '{"id":"cgt-n"}' }, { cod: 200, cuerpo: '{"id":"cgt-n","status":"succeeded","content":{"video_url":"https://ark-content-generation.example/v.mp4"},"usage":{"completion_tokens":110000}}' }, { cod: 200 },
  { cod: 200, cuerpo: '{"id":"cgt-n","status":"succeeded","content":{"video_url":"https://ark-content-generation.example/v.mp4"},"usage":{"completion_tokens":110000}}' }, { cod: 200 }]);
M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' });
M.reloj.sinHoja = true;
let cayo = false; try { M.ctx.generarVideoEstado_('cgt-n'); } catch (e) { cayo = true; }
M.reloj.sinHoja = false;
ok(cayo && !tareaDe(M, 'cgt-n').archivo && M.ctx.generarVideoEstado_('cgt-n').estado === 'listo' && M.filas.length === 2 && suma(M) === 0.517, 'Si el gasto no se pudo anotar, el video no queda como terminado: la próxima vez se anota (ningún gasto se pierde)');
M = mundo(TODAS); M.reloj.sinHoja = true;
M.responder([creaMeta('video_s'), listoMeta('video_s'), { cod: 200 }]);
r = M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'meta' });
M.reloj.sinHoja = false;
ok(r.ok && r.tarea === 'video_s' && tareaDe(M, 'video_s').est === 0 && M.ctx.generarVideoEstado_('video_s').estado === 'listo' && M.filas.length === 1 && suma(M) === 0.4 && !/ajuste/.test(M.filas[0].detalle),
  'Si al crear no se pudo anotar el estimado, la tarea no se pierde y el gasto entero se anota al terminar');

/* Cotizar se resuelve primero */
M = mundo(Object.assign({ GEN_VIDEO_RUTA: 'local', GEN_IMAGEN_RUTA: 'local' }, TODAS));
let antes = JSON.stringify(M.P);
const cl = [M.ctx.generarVideo_({ texto: 'x', para: 'p', cotizar: true }), M.ctx.generarImagen_({ texto: 'x', para: 'p', cotizar: true }), M.ctx.generarImagen_({ texto: 'x', para: 'p', ruta: 'local', cotizar: true })];
ok(cl.every(x => x.ok && x.cotizacion && x.ruta === 'local') && !M.nube.length && !M.pedidos.length && !M.filas.length && JSON.stringify(M.P) === antes, 'Cotizar por la ruta local no pide el trabajo');
M.ctx.generarVideo_({ texto: 'x', para: 'p' });
ok(M.nube.length === 1, 'Sin cotizar, la ruta local sí pide el trabajo (nada cambia)');
M = mundo({ GEMINI_KEY: 'k' });
r = M.ctx.generarVideo_({ texto: 'x', para: 'p', cotizar: true });
ok(!r.ok && r.motivo === 'sin_llave' && !M.P.GEN_RUTA_DE_HOY && !M.pedidos.length, 'Cotizar sin la llave de Wan no suma a la cuenta de la ruta de hoy');
M = mundo(TODAS); antes = JSON.stringify(M.P);
ok(['wan', 'seedance', 'meta', ''].every(m => M.ctx.generarVideo_({ texto: 'x', para: 'p', motor: m, cotizar: true }).cotizacion) && ['google', 'meta'].every(m => M.ctx.generarImagen_({ texto: 'x', para: 'p', motor: m, cotizar: true }).cotizacion) && JSON.stringify(M.P) === antes && !M.pedidos.length && !M.filas.length && !M.candado.n,
  'Cotizar, por cualquier motor, no llama a nadie, no anota y no toca ninguna cuenta (ni el tope del día)');

/* Lo que dice el proveedor nunca lleva la llave */
M = mundo(TODAS);
M.responder([{ cod: 401, cuerpo: '{"error":{"code":"AuthenticationError","message":"The API key ark-prueba-0000 is invalid."}}' }, { cod: 500, cuerpo: 'upstream error for Bearer ark-prueba-0000' }]);
r = M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' });
const u1 = M.cache.gen_ultimo, r5 = M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' }), u2 = M.cache.gen_ultimo;
ok(r.clase === 'llave' && !/ark-prueba/.test(JSON.stringify(r) + u1) && !/invalid/.test(u1) && JSON.parse(u1).codigo === 401, 'Con una llave que no sirve, lo que dijo el proveedor no se guarda (solo el código)');
ok(r5.clase === 'otro' && /\*\*\*/.test(r5.error) && /upstream error/.test(u2) && !/ark-prueba/.test(JSON.stringify(r5) + u2), 'Si el proveedor repite la llave en su error, se quita antes de devolverlo o guardarlo');
M.P.GEN_TAREAS = JSON.stringify({ 'cgt-e': { t: 1, ruta: 'seedance', modelo: 'm', seg: 5, para: 'p', aspecto: '9:16' } });
M.responder([{ cod: 500, cuerpo: '{"error":{"code":"InternalServiceError","message":"failed for ark-prueba-0000"}}' }, { cod: 200, cuerpo: '{"id":"cgt-e","status":"failed","error":{"code":"Raro","message":"key ark-prueba-0000 rejected"}}' }]);
const r6 = M.ctx.generarVideoEstado_('cgt-e'), r7 = M.ctx.generarVideoEstado_('cgt-e');
ok(!r6.ok && !r7.ok && r7.estado === 'fallo' && /\*\*\*/.test(r6.error + r7.error) && !/ark-prueba/.test(JSON.stringify([r6, r7])), 'Al preguntar por una tarea, tampoco');
M = mundo(TODAS);
M.responder([{ cod: 401, cuerpo: '{"error":{"message":"Invalid API key meta-prueba-0000.","code":"invalid_api_key"}}' }, { cod: 500, cuerpo: '{"error":{"message":"boom meta-prueba-0000","code":"server_error"}}' }]);
const r8 = M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta' }), u8 = M.cache.gen_ultimo, r9 = M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta' });
ok(r8.clase === 'llave' && !/Invalid API key/.test(u8) && r9.clase === 'otro' && /boom \*\*\*/.test(r9.error) && !/meta-prueba/.test(JSON.stringify([r8, r9]) + u8 + M.cache.gen_ultimo) && hoyVan(M) === 0, 'En la imagen por Meta, igual; y una imagen que no salió no gasta del tope del día');

/* Una tarea que el Hub no pidió, o de una ruta que no existe */
M = mundo(TODAS);
M.P.GEN_TAREAS = JSON.stringify({ 't-rara': { t: 1, ruta: 'constructor', modelo: 'm', seg: 5, para: 'p' }, 't-otra': { t: 2, ruta: 'sora', modelo: 'm' } });
ok(['constructor', '__proto__', 'toString', 'hasOwnProperty', 'valueOf', 't-rara', 't-otra'].every(t => { const x = M.ctx.generarVideoEstado_(t); return x.ok === false && /No conozco esa tarea/.test(x.error); }) && !M.pedidos.length,
  'Solo se trae una tarea que el Hub guardó, de una ruta que existe (un nombre raro no pasa por tarea)');

/* Tope del día de Seedance y Meta */
M = mundo(TODAS);
M.responder(Array.from({ length: 12 }, (_, i) => ({ cod: 200, cuerpo: '{"id":"cgt-' + i + '"}' })));
const tanda = Array.from({ length: 11 }, () => M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' }));
ok(tanda.slice(0, 9).every(x => x.ok) && tanda.slice(9).every(x => !x.ok && x.clase === 'tope' && /US\$5/.test(x.error) && /GEN_TOPE_DIA_USD/.test(x.error)) && M.pedidos.length === 9 && hoyVan(M) === 4.5684 && M.filas.length === 9 && M.candado.n >= 11,
  'Tope del día: de fábrica US$5 entre Seedance y Meta; lo que se pasa se niega sin llamar al proveedor y dice el tope y cómo cambiarlo (con candado)');
r = M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'meta', segundos: 8 });
ok(!r.ok && r.clase === 'tope' && M.pedidos.length === 9 && M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'meta', segundos: 8, cotizar: true }).usd_estimado === 0.64 && hoyVan(M) === 4.5684, 'Tope del día: Seedance y Meta suman a la misma cuenta; cotizar sigue respondiendo y no suma');
M.responder([{ cod: 200, cuerpo: '{"output":{"task_id":"t-w","task_status":"PENDING"}}' }, { cod: 200, cuerpo: okMeta }]);
ok(M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'wan' }).ok && hoyVan(M) === 4.5684 && M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta' }).ok && hoyVan(M) === 4.5784, 'Tope del día: Wan no entra en esta cuenta (sigue como siempre); la imagen por Meta sí');
M.reloj.dia = '20261218-080000';
M.responder([{ cod: 200, cuerpo: '{"id":"cgt-manana"}' }]);
ok(M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' }).ok && hoyVan(M) === 0.5076, 'Tope del día: al otro día la cuenta empieza de cero');
M = mundo(Object.assign({ GEN_TOPE_DIA_USD: '1' }, TODAS));
M.responder([{ cod: 200, cuerpo: '{"id":"cgt-a"}' }, { cod: 500, cuerpo: '{}' }, { tira: 'Timeout' }]);
r = [M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' }), M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' })];
ok(r[0].ok && !r[1].ok && r[1].clase === 'tope' && /US\$1 /.test(r[1].error.replace(';', ' ')) && M.pedidos.length === 1, 'Tope del día: la propiedad GEN_TOPE_DIA_USD lo cambia');
M.P.GEN_TOPE_DIA_USD = '1.2';
r = [M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' }), M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' })];
ok(!r[0].ok && !r[1].ok && r[0].clase !== 'tope' && r[1].clase !== 'tope' && M.pedidos.length === 3 && hoyVan(M) === 1.0152 && M.filas.length === 2 && /estimado/.test(M.filas[1].detalle) && Object.keys(JSON.parse(M.P.GEN_TAREAS)).length === 1,
  'Tope del día: si el proveedor dijo que no, su estimado se devuelve y no se anota; si no respondió, se queda en la cuenta y se anota como estimado');
ok(['0', 'abc', '-3'].every(t => { const W = mundo(Object.assign({ GEN_TOPE_DIA_USD: t }, TODAS)), x = W.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'meta' }), y = W.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta' }); return !x.ok && !y.ok && x.clase === 'tope' && y.clase === 'tope' && !W.pedidos.length; }),
  'Tope del día: con cero, o con algo que no es un número, no se crea nada de pago');
M = mundo(TODAS); M.candado.ocupado = true;
r = M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' });
ok(!r.ok && /ocupado/.test(r.error) && !M.pedidos.length && !M.filas.length, 'Tope del día: si no consigue el candado, no crea el video (pide que lo intenten otra vez)');

/* ── 3d. Lo reservado solo vuelve si el proveedor dijo que no; las tareas y la devolución, con candado; ninguna llamada sigue
   redirecciones (Decisión 254) ── */
/* Sin respuesta, o una respuesta buena sin tarea o sin imagen: se queda en la cuenta y se anota */
M = mundo(TODAS);
M.responder([{ cod: 200, cuerpo: '{}' }, { cod: 200, cuerpo: 'no es json' }, { cod: 200, cuerpo: '{"data":[]}' }, { tira: 'Timeout' },
  { cod: 400, cuerpo: '{"error":{"message":"Unsupported size 2048x1536. Closest supported size: 2048x1520."}}' }, { tira: 'Timeout' }]);
const n1 = [M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' }), M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'meta' }),
  M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta' }), M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta' }), M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta' })];
ok(n1.every(x => !x.ok) && M.pedidos.length === 6 && hoyVan(M) === 0.9376 && M.filas.length === 5 && suma(M) === 0.9376 && M.filas.every(f => /estimado/.test(f.detalle)) && !M.P.GEN_TAREAS && !M.archivos.length,
  'Si el proveedor no respondió, o respondió bien pero sin tarea o sin imagen, pudo cobrarlo: lo reservado se queda en el tope del día y se anota como estimado');
M = mundo({ DASHSCOPE_API_KEY: 'sk-wan' });
M.responder([{ cod: 200, cuerpo: '{}' }, { tira: 'Timeout' }]);
ok(!M.ctx.generarVideo_({ texto: 'x', para: 'prueba' }).ok && !M.ctx.generarVideo_({ texto: 'x', para: 'prueba' }).ok && !M.filas.length && !M.P.GEN_GASTO_DIA, 'Wan sigue como siempre: no entra en esa cuenta ni anota al crear');

/* Ninguna llamada sigue redirecciones: un 3xx es un error más */
const salto = { cod: 302, cuerpo: '', cab: { Location: 'https://otro.example/x' } };
M = mundo(TODAS);
M.P.GEN_TAREAS = JSON.stringify({ 'cgt-s': { t: Date.now(), ruta: 'seedance', modelo: 'm', seg: 5, para: 'p', aspecto: '9:16', est: 0.5 }, video_s: { t: Date.now(), ruta: 'meta', modelo: 'm', seg: 5, para: 'p', aspecto: '9:16', est: 0.4 }, 't-s': { t: Date.now(), modelo: 'm', seg: 5, para: 'p', aspecto: '9:16' } });
const tareasAntes = M.P.GEN_TAREAS;
M.responder(Array.from({ length: 9 }, () => salto));
const n4 = [M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'wan' }), M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' }), M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'meta' }),
  M.ctx.generarImagen_({ texto: 'x', para: 'prueba', motor: 'meta' }), M.ctx.generarImagen_({ texto: 'x', para: 'prueba' }), M.ctx.generarVideoEstado_('cgt-s'), M.ctx.generarVideoEstado_('video_s'), M.ctx.generarVideoEstado_('t-s')];
ok(n4.every(x => x.ok === false) && M.pedidos.length === 8 && M.pedidos.every(x => !/otro\.example/.test(x.url) && x.op.followRedirects === false) && !M.filas.length && hoyVan(M) === 0 && M.P.GEN_TAREAS === tareasAntes && !M.archivos.length,
  'Al crear, al preguntar por una tarea y en la imagen (Wan, Seedance, Meta y Google) tampoco se sigue una redirección: llega como un error, sin gasto');
M.ctx.genEstado_(true);
ok(M.pedidos.length === 9 && M.pedidos[8].op.followRedirects === false && !/otro\.example/.test(M.pedidos[8].url), 'Listar los modelos de Google, igual');

/* La devolución: una vez, con candado, releyendo la tarea; al tope del día solo si la tarea es de hoy */
M = mundo(TODAS);
const falla = id => ({ cod: 200, cuerpo: '{"id":"' + id + '","status":"failed","error":{"code":"Raro","message":"x"}}' });
M.responder([{ cod: 200, cuerpo: '{"id":"cgt-hoy"}' }, { cod: 200, cuerpo: '{"id":"cgt-ayer"}' }, falla('cgt-ayer'), falla('cgt-hoy'), falla('cgt-hoy')]);
M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' }); M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' });
let TT = JSON.parse(M.P.GEN_TAREAS); TT['cgt-ayer'].t = Date.now() - 2 * 864e5; M.P.GEN_TAREAS = JSON.stringify(TT);
r = M.ctx.generarVideoEstado_('cgt-ayer');
ok(!r.ok && r.estado === 'fallo' && hoyVan(M) === 1.0152 && M.filas.length === 3 && M.filas[2].usd === -0.5076 && tareaDe(M, 'cgt-ayer').est === 0, 'Una tarea de otro día que falla: su renglón del gasto se devuelve, pero la cuenta de hoy no se toca (ya no estaba ahí)');
M.ctx.generarVideoEstado_('cgt-hoy');
ok(hoyVan(M) === 0.5076 && M.filas.length === 4 && suma(M) === 0 && tareaDe(M, 'cgt-hoy').est === 0 && tareaDe(M, 'cgt-hoy').fallo === 'failed', 'Una tarea de hoy que falla vuelve también a la cuenta de hoy, y queda con su estimado en cero');
TT = JSON.parse(M.P.GEN_TAREAS); delete TT['cgt-hoy'].fallo; M.P.GEN_TAREAS = JSON.stringify(TT);
M.ctx.generarVideoEstado_('cgt-hoy');
ok(hoyVan(M) === 0.5076 && M.filas.length === 4, 'Lo ya devuelto no se devuelve otra vez (lo dice el estimado en cero, no una marca aparte)');
M = mundo(TODAS);
M.responder([{ cod: 200, cuerpo: '{"id":"cgt-dos"}' }, Object.assign(falla('cgt-dos'), { antes: () => { const t = JSON.parse(M.P.GEN_TAREAS); t['cgt-dos'].est = 0; t['cgt-dos'].fallo = 'failed'; M.P.GEN_TAREAS = JSON.stringify(t); } })]);
M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' });
r = M.ctx.generarVideoEstado_('cgt-dos');
ok(!r.ok && r.estado === 'fallo' && hoyVan(M) === 0.5076 && M.filas.length === 1, 'Dos pasadas a la vez por la misma tarea: la segunda relee la tarea con el candado y no devuelve lo que la primera ya devolvió');
M = mundo(TODAS);
M.responder([{ cod: 200, cuerpo: '{"id":"cgt-oc"}' }, falla('cgt-oc'), falla('cgt-oc')]);
M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'seedance' });
M.candado.ocupado = true; r = M.ctx.generarVideoEstado_('cgt-oc'); M.candado.ocupado = false;
ok(!r.ok && r.estado === 'fallo' && hoyVan(M) === 0.5076 && M.filas.length === 1 && tareaDe(M, 'cgt-oc').est === 0.5076 && !tareaDe(M, 'cgt-oc').fallo, 'Sin el candado no se devuelve nada (dice que falló y lo deja para la próxima pasada)');
M.ctx.generarVideoEstado_('cgt-oc');
ok(hoyVan(M) === 0 && M.filas.length === 2 && suma(M) === 0 && tareaDe(M, 'cgt-oc').est === 0, 'La próxima pasada lo devuelve, una vez');
/* Las tareas se guardan releyendo, y nunca se pierden */
M = mundo(TODAS);
const otraTarea = id => () => { const t = JSON.parse(M.P.GEN_TAREAS || '{}'); t[id] = { t: Date.now(), ruta: 'meta', modelo: 'm', seg: 5, para: 'otra pasada', aspecto: '9:16', est: 0 }; M.P.GEN_TAREAS = JSON.stringify(t); };
M.responder([creaMeta('video_m'), listoMeta('video_m'), { cod: 200, antes: otraTarea('video_otra') }]);
M.ctx.generarVideo_({ texto: 'x', para: 'prueba', motor: 'meta' });
r = M.ctx.generarVideoEstado_('video_m');
ok(r.ok && r.estado === 'listo' && tareaDe(M, 'video_m').archivo && tareaDe(M, 'video_m').usd === 0.4 && tareaDe(M, 'video_otra') && tareaDe(M, 'video_otra').para === 'otra pasada', 'Al terminar se guarda solo lo de esa tarea, releyendo: la tarea que otra pasada guardó mientras se bajaba el video no se pierde');
M = mundo({ DASHSCOPE_API_KEY: 'sk-wan' });
M.responder([{ cod: 200, cuerpo: '{"output":{"task_id":"t-oc","task_status":"PENDING"}}' }, { cod: 200, cuerpo: '{"output":{"task_status":"SUCCEEDED","video_url":"https://dashscope-result.example/v.mp4"},"usage":{"video_duration":5}}' }, { cod: 200 }]);
M.candado.ocupado = true;
r = [M.ctx.generarVideo_({ texto: 'x', para: 'prueba' }), M.ctx.generarVideoEstado_('t-oc')];
M.candado.ocupado = false;
ok(r[0].ok && r[1].ok && r[1].estado === 'listo' && tareaDe(M, 't-oc').archivo && M.filas.length === 1 && M.ctx.generarVideoEstado_('t-oc').estado === 'listo' && M.pedidos.length === 3, 'Con el candado ocupado, una tarea que el proveedor ya aceptó se guarda igual (nunca se pierde), y su video también');

/* ── 4. Gasto y comparación ── */
ok(M.ctx.gastoGen_('Generación · imagen · google').ruta === 'google' && M.ctx.gastoGen_('Chat operativo') === null && M.ctx.gastoGenFuncion_('video', 'wan') === 'Generación · video · wan', 'Un solo lugar arma y lee el nombre de la función (gasto.js)');
M = mundo({});
ok(M.ctx.genAnotarHiggsfield_({ ruta: 'higgsfield', tipo: 'video', modelo: 'seedance_2_5', creditos: 35, para: 'chef del día' }).ok && M.filas[0].usd === 0 && /créditos 35/.test(M.filas[0].detalle) && M.filas[0].funcion === 'Generación · video · higgsfield',
  'Lo de Higgsfield se anota con sus créditos y sin dólares (ya lo paga el plan)');
ok(!M.ctx.genAnotarHiggsfield_({ ruta: 'google', tipo: 'imagen', modelo: 'x', creditos: 1, para: 'y' }).ok && !M.ctx.genAnotarHiggsfield_({ ruta: 'higgsfield', tipo: 'imagen', modelo: 'x', para: 'y' }).ok, 'Google y Wan no se anotan a mano; sin créditos se niega');
const ahora = Date.parse('2027-01-20T12:00:00Z'), d = n => new Date(ahora - n * 864e5).toISOString();
const fila = (t, fn, det, usd, okk) => [t, 'ALMA', fn, det, '', 'm', 0, 0, 0, 0, usd, '', okk || 'si'];
const filas = [fila(d(1), 'Generación · imagen · google', 'trips', 0.05), fila(d(2), 'Generación · imagen · google', 'trips', 0.05), fila(d(3), 'Generación · video · wan', 'gratis', 0.10),
  fila(d(4), 'Generación · video · higgsfield', 'chef · créditos 35', 0), fila(d(5), 'Chat operativo', '', 3), fila(d(40), 'Generación · imagen · google', 'viejo', 9)];
let c = M.ctx.genCompararDe_(filas, 49, 30, 0.053, ahora);
ok(c.ruta_propia.usd === 0.2 && c.ruta_propia.imagenes === 2 && c.ruta_propia.videos === 1 && c.higgsfield.creditos === 35 && c.higgsfield.valor_usd === 1.86 && c.veredicto === 'cancelar' && /Conviene cancelar/.test(c.texto),
  'La comparación de 30 días suma por ruta (sin Claude ni lo de antes) y dice si conviene el plan de Higgsfield');
c = M.ctx.genCompararDe_(filas, null, 30, 0.053, ahora);
ok(c.veredicto === 'falta_dato' && /Falta el precio del plan/.test(c.texto), 'Sin el precio del plan, lo dice (nunca un cero inventado)');
c = M.ctx.genCompararDe_(filas.concat([fila(d(1), 'Generación · video · seedance', 'x', 0.5), fila(d(2), 'Generación · video · meta', 'x', 0.64), fila(d(2), 'Generación · imagen · meta', 'x', 0.01)]), 49, 30, 0.053, ahora);
ok(c.ruta_propia.usd === 1.35 && c.ruta_propia.imagenes === 3 && c.ruta_propia.videos === 3 && c.ruta_propia.seedance_usd === 0.5 && c.ruta_propia.meta_usd === 0.65 && /Seedance US\$0\.5/.test(c.texto) && /Meta US\$0\.65/.test(c.texto),
  'La comparación también suma lo de Seedance y lo de Meta (si no, la Ruta propia parecería más barata de lo que es)');
c = M.ctx.genCompararDe_(filas.concat([fila(d(1), 'Generación · video · seedance', 'p · 5 s 9:16 · estimado', 0.5), fila(d(1), 'Generación · video · seedance', 'p · 5 s 9:16 · ajuste', 0.01), fila(d(2), 'Generación · video · meta', 'p · 8 s 9:16 · estimado', 0.64), fila(d(2), 'Generación · video · meta', 'p · no se cobró · ajuste', -0.64)]), 49, 30, 0.053, ahora);
ok(c.ruta_propia.usd === 0.71 && c.ruta_propia.videos === 2 && c.ruta_propia.seedance_usd === 0.51 && c.ruta_propia.meta_usd === 0, 'La comparación cuenta un video una vez: el ajuste de su estimado solo suma dinero y el que falló se descuenta');
ok(!M.ctx.genCompararToca_('2026-12-17', '2027-01-15') && M.ctx.genCompararToca_('2026-12-17', '2027-01-16') && M.ctx.genCompararToca_('2026-12-17', '2027-01-30') && !M.ctx.genCompararToca_('2026-12-17', '2027-01-31') && !M.ctx.genCompararToca_('', '2027-01-16'),
  'La comparación sale en el Reporte del día del día 30 al 44 desde la primera generación');

/* Gasto de Alma y el Reporte del día: la Ruta propia sale de Claude y va a su proveedor. */
const ctx2 = { console, JSON, Object, Array, String, Number, Date, Math, RegExp, encodeURIComponent, isNaN, isFinite, CFG: { TZ: 'America/Guatemala', HUB_URL: 'https://hub.example' } };
vm.createContext(ctx2);
['apps-script/gasto.js', 'apps-script/reporte_llamadas.js', 'apps-script/reporteoperacion.js', 'apps-script/reportedia.js'].forEach(f => vm.runInContext(leer(f), ctx2, { filename: f }));
const dia = '2026-12-18', ts = dia + 'T10:00:00-06:00';
const ia = ctx2.rddIaUsoPorDia_([fila(ts, 'Chat operativo', '', 1), fila(ts, 'Generación · imagen · google', 'trips', 0.05), fila(ts, 'Generación · video · wan', 'x', 0.1), fila(ts, 'Generación · video · higgsfield', 'créditos 35', 0)], false);
const g = ctx2.rddGasto_(dia, [], { ia: ia, claudio: null });
const P2 = id => g.proveedores.filter(p => p.id === id)[0] || { lineas: [] };
ok(P2('anthropic').lineas[0].usd === 1 && P2('anthropic').lineas[0].n === 1, 'Reporte del día: la Ruta propia no cuenta como tokens de Claude');
ok(P2('google').lineas.some(l => /Ruta propia/.test(l.nombre) && l.usd === 0.05 && l.como === 'medido') && P2('otros').lineas.some(l => /Wan/.test(l.nombre) && l.usd === 0.1), 'Reporte del día: las imágenes van a Google y Wan a Otros de Alma');
const lin = ctx2.gastoGenLineas_('otros', { wan: 0.1, seedance: 0.5, meta: 0.65, google: 9 });
ok(lin.length === 3 && lin.some(l => /Seedance/.test(l.nombre) && l.usd === 0.5) && lin.some(l => /Meta/.test(l.nombre) && l.usd === 0.65) && ctx2.gastoGen_('Generación · video · seedance').ruta === 'seedance',
  'Gasto de Alma y el Reporte del día: Seedance y Meta salen en Otros de Alma, cada uno con su línea (ningún gasto se pierde)');
const pag = ctx2.rddHtml_(ctx2.rddDia_(dia, { planes: [], ia: ia, claudio: null, convs: null }), null, null, [], { dias: 30, texto: 'En 30 días, la Ruta propia costó US$0.2.' });
ok(/Ruta propia y Higgsfield/.test(pag) && /costó US\$0\.2/.test(pag) && !/Ruta propia y Higgsfield/.test(ctx2.rddHtml_(ctx2.rddDia_(dia, { planes: [], ia: ia }), null, null, [])), 'Reporte del día: la tarjeta de la comparación sale solo cuando toca');

/* Cableado */
const COD = leer('apps-script/Código.js'), RDD = leer('apps-script/reportedia.js'), LL = leer('apps-script/llaves.js');
ok(['generar_imagen', 'generar_video', 'generar_video_estado', 'generacion_anotar', 'generador_estado', 'generacion_comparar'].every(a => COD.includes("case '" + a + "'")) && /genRobot_\(body\)/.test(COD), 'El robot conoce las acciones de la Ruta propia');
ok(/genCompararSiToca_\(dia\)/.test(RDD), 'El Reporte del día pide la comparación de la Ruta propia');
ok(/nombre: 'DASHSCOPE_API_KEY'/.test(LL), 'La llave de Wan se guarda desde Ajustes › Llaves (DASHSCOPE_API_KEY)');
const INI = leer('alma/inicio.html'), motores = vm.runInContext('GEN_MOTORES_', M.ctx);
ok(Object.keys(motores).every(k => new RegExp("nombre: '" + motores[k].llave + "'").test(LL) && new RegExp('\\n  ' + motores[k].llave + ": \\{ url: 'https://").test(LL) && INI.includes(motores[k].llave + ': ["')),
  'La llave de cada motor se guarda desde Ajustes › Llaves, con dónde conseguirla, y sale en la pantalla (ARK_API_KEY, META_MODEL_API_KEY)');
ok(/motor: b\.motor/.test(GEN) && (GEN.match(/motor: b\.motor/g) || []).length === 2 && /motor === 'meta' \? 'meta' : undefined/.test(leer('apps-script/motion.js')), 'El robot deja nombrar el motor en generar_imagen y generar_video, y el Estudio de motion puede mandar su arte por Meta');
ok(/function genTopeDia_\(usd, t\) \{\n  return conCandado_\(/.test(GEN) && !/LockService/.test(GEN) && (GEN.match(/genTareasGuardar_\(/g) || []).length === 3, 'El tope del día suma con el candado único del Hub, y GEN_TAREAS solo se guarda en dos lugares, los dos con el candado');
ok(TODOS.length > 80 && TODOS.every(x => x.op.followRedirects === false && x.op.muteHttpExceptions === true && !x.dentro), 'En todas las pruebas (' + TODOS.length + ' llamadas): ninguna sigue redirecciones sola y ninguna sale con el candado tomado');
ok(ESCRITOS.length > 40 && ESCRITOS.every(x => x.dentro || x.ocupado), 'En todas las pruebas: la cuenta del día y las tareas solo se guardan con el candado (o, si estaba ocupado, para no perder una tarea ya aceptada)');
ok(!/setSharing|ANYONE/.test(GEN) && /llave_\('GEMINI_KEY'\)/.test(GEN) && /llave_\('DASHSCOPE_API_KEY'\)/.test(GEN) && !/UrlFetchApp/.test(GEN), 'Lo generado queda privado, las llaves se leen con llave_ y todo va por uf_');

if (fallo) { console.log('::error::Ruta propia: revisa apps-script/generador.js (la única puerta a los generadores) y gastoGen_ de gasto.js.'); process.exit(1); }
