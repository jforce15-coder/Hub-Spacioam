/* Ruta propia: el generador de imágenes y videos del Hub (Juan, 17-dic-2026: «Sí, vamos por partes con la generación propia»;
   apps-script/generador.js, Decisión 102). Con dobles: sin internet, sin Google, sin gastar.
   1. Una sola puerta: fuera de apps-script/generador.js ningún archivo del código llama directo a un generador de imágenes o
      videos (Gemini con responseModalities, Imagen, Veo, Nano Banana, DashScope/Wan, fal, OpenAI Images,
      Replicate, Stability, la API de Higgsfield). Lo que necesite una imagen llama a generarImagen_; un video, a generarVideo_.
   2. Imagen: el modelo sale de GEN_IMAGEN_MODELO y luego de la lista del más nuevo al anterior; si uno no existe (404) pasa al
      siguiente; la facturación apagada o una llave mala NO pasan y lo dicen claro; guarda privado y anota el gasto.
   3. Video: sin DASHSCOPE_API_KEY o si es complejo, la ruta de hoy (Higgsfield) sin llamar a internet, y lo anota; con la llave,
      Wan por DashScope asíncrono; al terminar guarda y anota UNA vez.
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
  [/higgsfield\.ai\//i, 'la API de Higgsfield']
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

/* ── Dobles ── */
function mundo(props) {
  const P = Object.assign({}, props || {}), filas = [], pedidos = [], archivos = [], cache = {};
  let respuestas = [];
  const blob = (bytes, mime) => { let nombre = ''; const b = { getBytes: () => bytes, getContentType: () => mime, setName: n => { nombre = n; return b; }, setContentType: m => { mime = m; return b; }, getName: () => nombre }; return b; };
  const ctx = {
    console: { log() {}, error() {} }, JSON, Object, Array, String, Number, Date, Math, RegExp, encodeURIComponent, isNaN, isFinite, Buffer,
    CFG: { TZ: 'America/Guatemala' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (P[k] == null ? null : P[k]), setProperty: (k, v) => { P[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    Utilities: { formatDate: () => '20261217-120000', base64Decode: s => Array.from(Buffer.from(s, 'base64')), newBlob: (b, m) => blob(b, m) },
    DriveApp: { getFolderById: () => ({ createFile: b => { archivos.push({ nombre: b.getName(), mime: b.getContentType() }); return { getId: () => 'f' + archivos.length }; } }),
      createFolder: () => ({ getId: () => 'carpeta', createFile: b => { archivos.push({ nombre: b.getName(), mime: b.getContentType() }); return { getId: () => 'f' + archivos.length }; } }) },
    uf_: (url, op) => { pedidos.push({ url, op: op || {} }); const r = respuestas.shift() || { cod: 500, cuerpo: '{}' }; return { getResponseCode: () => r.cod, getContentText: () => r.cuerpo, getBlob: () => blob([1, 2, 3], 'application/octet-stream') }; },
    llave_: k => String(P[k] || ''),
    registrarUso_: o => { filas.push(o); }
  };
  vm.createContext(ctx);
  vm.runInContext(leer('apps-script/gasto.js'), ctx, { filename: 'gasto.js' });
  vm.runInContext(GEN, ctx, { filename: 'generador.js' });
  return { ctx, P, filas, pedidos, archivos, responder: l => { respuestas = l; } };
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
const sinImg = (uso, modelo) => { M = mundo({ GEMINI_KEY: 'k-prueba' }); M.responder([{ cod: 200, cuerpo: JSON.stringify(Object.assign({ candidates: [{ finishReason: 'SAFETY' }] }, uso && { usageMetadata: uso })) }]); return M.ctx.generarImagen_({ texto: 'una casa', para: 'prueba', modelo: modelo || lista[0] }); };
r = sinImg({ promptTokenCount: 4000, candidatesTokenCount: 100, thoughtsTokenCount: 1000, candidatesTokensDetails: [{ modality: 'TEXT', tokenCount: 100 }] });
ok(!r.ok && r.sinImagen && Math.abs(r.cobrado - 0.01425) < 1e-9 && Math.abs(sinImg({ promptTokenCount: 4000, candidatesTokenCount: 1680 }).cobrado - 0.0564) < 1e-9, 'Un 200 sin imagen dice lo que costó según sus tokens; sin detalle, lo que salió cuenta como imagen');
ok([sinImg(), sinImg({})].every(x => x.sinImagen && x.cobrado === null) && M.ctx.genCostoTokens_('modelo-sin-tarifa', { promptTokenCount: 4000 }) === null && M.ctx.genEstimaImagen_('modelo-sin-tarifa', '2K', 3) === null, 'Si Google no lo dice, o no sabemos la tarifa de ese modelo, no inventa un costo');
ok(Math.abs(M.ctx.genEstimaImagen_(lista[0], '2K', 3) - 0.07344) < 1e-9 && Math.abs(M.ctx.genEstimaImagen_(lista[0], '2K', 4) - 0.07512) < 1e-9, 'El precio de antes suma la imagen, leer el texto y las láminas, y pensar, hacia arriba');
M = mundo({ GEMINI_KEY: 'k-prueba' }); const conUso = u => JSON.stringify(Object.assign(JSON.parse(okImagen), { usageMetadata: u })), USO = { promptTokenCount: 4000, thoughtsTokenCount: 500, candidatesTokenCount: 1680, candidatesTokensDetails: [{ modality: 'IMAGE', tokenCount: 1680 }] };
M.responder([{ cod: 200, cuerpo: conUso(USO) }, { cod: 200, cuerpo: conUso({ promptTokenCount: 4000 }) }]); r = M.ctx.generarImagen_({ texto: 'una casa', para: 'prueba', modelo: lista[0], pensar: 'minimal' });
ok(r.ok && Math.abs(r.cobrado - 0.06015) < 1e-9 && JSON.parse(M.pedidos[0].op.payload).generationConfig.thinkingConfig.thinkingLevel === 'minimal', 'Con la imagen hecha también dice lo que costó de verdad, y pide que piense lo mínimo');
r = M.ctx.generarImagen_({ texto: 'una casa', para: 'prueba', modelo: lista[0] }); ok(r.ok && r.cobrado === null && !JSON.parse(M.pedidos[1].op.payload).generationConfig.thinkingConfig, 'Si no cuenta la imagen que dio, no se le cree; y a los demás no les cambia cómo piensa');
/* Gasto de Alma: quien trae lo calculado (Modo creador) anota lo cobrado; los demás, lo de siempre. */
ok(M.filas.length === 2 && M.filas.every(f => f.usd === 0.0504 && f.ok === true), 'Los demás usos siguen anotando el precio de lista, aunque Google diga cuánto costó');
const anota = (cuerpo, o, daño) => { M = mundo({ GEMINI_KEY: 'k-prueba' }); M.responder([{ cod: 200, cuerpo }]); if (daño) daño(M.ctx); let x; try { x = M.ctx.generarImagen_(Object.assign({ texto: 'una casa', para: 'prueba', modelo: lista[0] }, o)); } catch (e) { x = { tiro: true }; } return { x, f: M.filas }; }, nada = u => JSON.stringify({ candidates: [{ finishReason: 'SAFETY' }], usageMetadata: u }), SIN = { promptTokenCount: 4000, thoughtsTokenCount: 1000 }, C = { calculado: 0.0734 };
r = anota(conUso(USO), C); ok(r.x.ok && r.f.length === 1 && Math.abs(r.f[0].usd - 0.06015) < 1e-9 && r.f[0].ok, 'Con lo calculado, el gasto anota una vez lo que Google cobró, no el precio de lista');
ok(anota(conUso(null), C).f[0].usd === 0.0734, 'Si Google no dice cuánto, anota lo calculado');
r = anota(nada(SIN), C); ok(r.x.sinImagen && r.f.length === 1 && Math.abs(r.f[0].usd - 0.0135) < 1e-9 && r.f[0].ok === false && anota(nada(), C).f[0].usd === 0.0734 && !anota(nada(SIN)).f.length, 'Si cobró sin dar foto también queda anotado; en los demás usos, como antes, no');
const sinDrive = c => { c.genGuardar_ = () => { throw new Error('Drive'); }; }; r = anota(conUso(USO), C, sinDrive); ok(!r.x.ok && !r.x.tiro && Math.abs(r.x.cobrado - 0.06015) < 1e-9 && r.x.intentos.some(y => !y.codigo) && r.f.length === 1, 'Si no se pudo guardar la foto, lo cobrado queda anotado y se dice');
const sinRed = c => { c.uf_ = () => { throw new Error('tiempo'); }; }; r = anota('', C, sinRed); ok(!r.x.ok && r.x.cobrado == null && r.f.length === 1 && r.f[0].usd === 0.0734 && r.f[0].ok === false && /dudoso/.test(r.f[0].detalle) && !anota('', {}, sinRed).f.length, 'Si Google no contesta a tiempo, anota lo calculado como dudoso; en los demás usos, como antes, nada');
r = anota(conUso(USO), {}, sinDrive); ok(r.x.tiro && !r.f.length, 'Y en los demás usos ese error sigue saliendo igual');
ok(Math.abs(M.ctx.genMargen_(lista[0]) - 0.49152) < 1e-9, 'El margen es lo más que puede escribir y pensar en una respuesta: US$0,49');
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
const pag = ctx2.rddHtml_(ctx2.rddDia_(dia, { planes: [], ia: ia, claudio: null, convs: null }), null, null, [], { dias: 30, texto: 'En 30 días, la Ruta propia costó US$0.2.' });
ok(/Ruta propia y Higgsfield/.test(pag) && /costó US\$0\.2/.test(pag) && !/Ruta propia y Higgsfield/.test(ctx2.rddHtml_(ctx2.rddDia_(dia, { planes: [], ia: ia }), null, null, [])), 'Reporte del día: la tarjeta de la comparación sale solo cuando toca');

/* Cableado */
const COD = leer('apps-script/Código.js'), RDD = leer('apps-script/reportedia.js'), LL = leer('apps-script/llaves.js');
ok(['generar_imagen', 'generar_video', 'generar_video_estado', 'generacion_anotar', 'generador_estado', 'generacion_comparar'].every(a => COD.includes("case '" + a + "'")) && /genRobot_\(body\)/.test(COD), 'El robot conoce las acciones de la Ruta propia');
ok(/genCompararSiToca_\(dia\)/.test(RDD), 'El Reporte del día pide la comparación de la Ruta propia');
ok(/nombre: 'DASHSCOPE_API_KEY'/.test(LL), 'La llave de Wan se guarda desde Ajustes › Llaves (DASHSCOPE_API_KEY)');
ok(!/setSharing|ANYONE/.test(GEN) && /llave_\('GEMINI_KEY'\)/.test(GEN) && /llave_\('DASHSCOPE_API_KEY'\)/.test(GEN) && !/UrlFetchApp/.test(GEN), 'Lo generado queda privado, las llaves se leen con llave_ y todo va por uf_');

if (fallo) { console.log('::error::Ruta propia: revisa apps-script/generador.js (la única puerta a los generadores) y gastoGen_ de gasto.js.'); process.exit(1); }
