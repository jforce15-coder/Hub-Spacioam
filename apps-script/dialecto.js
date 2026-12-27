/* ═══ DIALECTO MEDIDO Y CACHÉ DE INSTRUCCIONES (Juan, 5-dic-2026: «Sí» al camino «dialecto compacto medido + descifrador») ═══
   El idioma entre agentes (Alma → Claudio, Claudio → subagentes, los issues para-alma) solo cambia si se MIDE primero:
   el Dialecto compacto (claves cortas, un código por palabra del glosario, referencias en vez de copias) se adopta solo si
   ahorra al menos 25 % de tokens sin bajar la calidad. Nada de idioma inventado ni que cambie solo: lo que se mide y se
   propone, lo aprueba Juan. Este archivo es el TABLERO que mide; no cambia ningún mensaje.
   · dialecto_medir · contar: cuenta tokens con el contador de la API (count_tokens: gratis, solo Claude directo) de los
     textos que le pasa la sesión de Claude (la versión de hoy, la compacta y la de inglés del mismo mensaje).
   · dialecto_medir · correr: la prueba de calidad: un modelo recibe el mensaje y dice qué haría (o un juez compara). Tiene
     TOPE FIJO de DIALECTO_TOPE_USD_ en total (propiedad DIALECTO_GASTO), sin forma de subirlo desde el robot: al llegar,
     se niega. Solo los modelos de DIALECTO_MODELOS_. Cada llamada queda en IA_USO como «Dialecto · medición».
   · ia_cache: la caché de instrucciones por función, de IA_USO, solo números: cuánto se lee de la caché,
     cuánto se escribe, cuánto va sin caché y si el prefijo queda bajo el mínimo del modelo (ahí la marca no hace nada).
   Ningún texto se guarda: vuelven los números y, en «correr», la salida del modelo a la sesión que preguntó.
   Robot (dsBot): {action:'dialecto_medir', accion:'contar', textos:{clave:texto}, modelo?} · {accion:'correr',
   modelo, casos:[{id, system?, texto, max_tokens?}]} · {accion:'gasto'} · {action:'ia_cache', dias?}. Check: .github/dialecto.js. */

var DIALECTO_TOPE_USD_ = 5;
var DIALECTO_PROP_ = 'DIALECTO_GASTO';
var DIALECTO_MODELOS_ = ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-sonnet-5-6', 'claude-sonnet-4-6'];
var DIALECTO_MAX_CASOS_ = 8, DIALECTO_MAX_TEXTO_ = 60000, DIALECTO_MAX_SALIDA_ = 1500;
/* El prefijo más corto que la API guarda en caché, por modelo (más corto, la marca no hace nada y no da error). */
var IA_CACHE_MINIMO_ = [[/haiku-4-5|opus-4-[56]/, 4096], [/opus-4-7/, 2048], [/sonnet-4|opus-4-8|sonnet-5(?!-[56])/, 1024], [/-5-[56]|opus-5|fable/, 512]];

function dialectoGastado_() { return Number(PropertiesService.getScriptProperties().getProperty(DIALECTO_PROP_) || 0) || 0; }
function dialectoSumar_(usd) {
  var p = PropertiesService.getScriptProperties(), t = dialectoGastado_() + (Number(usd) || 0);
  p.setProperty(DIALECTO_PROP_, String(Math.round(t * 1e6) / 1e6)); return t;
}
/* Lo más que puede costar un caso (entrada estimada a 3 letras por token, más la salida completa). */
function dialectoPeorCaso_(modelo, c) {
  var p = precioIA_(modelo), entrada = (String(c.system || '').length + String(c.texto || '').length) / 3;
  return (entrada * p[0] + Math.min(DIALECTO_MAX_SALIDA_, Number(c.max_tokens) || 800) * p[1]) / 1e6;
}

function dialectoRobot_(b) {
  b = b || {};
  var acc = String(b.accion || '');
  if (acc === 'gasto') return { ok: true, gasto_usd: dialectoGastado_(), tope_usd: DIALECTO_TOPE_USD_ };
  var modelo = String(b.modelo || 'claude-sonnet-5-5');
  if (DIALECTO_MODELOS_.indexOf(modelo) < 0) return { ok: false, error: 'Modelo no permitido. Usa uno de: ' + DIALECTO_MODELOS_.join(', ') + '.' };
  if (acc === 'contar') {
    var tx = b.textos && typeof b.textos === 'object' ? b.textos : null, claves = tx ? Object.keys(tx).slice(0, 60) : [];
    if (!claves.length) return { ok: false, error: 'Falta textos: { clave: texto }.' };
    var out = {};
    claves.forEach(function (k) {
      var t = String(tx[k] || '').slice(0, DIALECTO_MAX_TEXTO_);
      out[k] = t ? iaContarTokens_({ model: modelo, messages: [{ role: 'user', content: t }] }) : 0;
    });
    return { ok: true, modelo: modelo, tokens: out };
  }
  if (acc === 'correr') {
    var casos = Array.isArray(b.casos) ? b.casos.slice(0, DIALECTO_MAX_CASOS_) : [];
    if (!casos.length) return { ok: false, error: 'Falta casos: [{ id, system?, texto, max_tokens? }].' };
    var gastado = dialectoGastado_();
    var peor = casos.reduce(function (s, c) { return s + dialectoPeorCaso_(modelo, c); }, 0);
    if (gastado + peor > DIALECTO_TOPE_USD_) return { ok: false, tope: true, gasto_usd: gastado, tope_usd: DIALECTO_TOPE_USD_, error: 'Llegó al tope de la medición (US$' + DIALECTO_TOPE_USD_ + '): no corre más.' };
    var salidas = {}, usd = 0;
    casos.forEach(function (c) {
      var id = String(c.id || '').slice(0, 60) || ('caso' + Object.keys(salidas).length);
      var cuerpo = { model: modelo, max_tokens: Math.min(DIALECTO_MAX_SALIDA_, Number(c.max_tokens) || 800), output_config: { effort: 'low' },
        messages: [{ role: 'user', content: String(c.texto || '').slice(0, DIALECTO_MAX_TEXTO_) }] };
      if (c.system) cuerpo.system = String(c.system).slice(0, DIALECTO_MAX_TEXTO_);
      var t0 = Date.now(), r = iaMensajes_(cuerpo, { funcion: 'documentos', fijo: true }), j = {};
      try { j = JSON.parse(r.getContentText()) || {}; } catch (e) {}
      var costo = costoIA_(modelo, j.usage || {}); usd += costo;
      dialectoSumar_(costo);   // el gasto se anota antes de seguir: si la ejecución se corta, igual cuenta para el tope
      try { registrarUso_({ app: 'ALMA', funcion: 'Dialecto · medición', modelo: modelo, usage: j.usage || {}, ms: Date.now() - t0, ok: r.getResponseCode() === 200 }); } catch (e) {}
      salidas[id] = r.getResponseCode() === 200 ? { texto: (j.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join(''), usage: j.usage || {} }
        : { error: r.getResponseCode() + ' ' + String(r.getContentText()).slice(0, 200) };
    });
    return { ok: true, modelo: modelo, salidas: salidas, usd: Math.round(usd * 1e6) / 1e6, gasto_usd: dialectoGastado_(), tope_usd: DIALECTO_TOPE_USD_ };
  }
  return { ok: false, error: 'accion: contar, correr o gasto.' };
}

/* ── La caché de instrucciones por función (IA_USO), solo números ── */
function iaCacheMinimo_(modelo) {
  var m = String(modelo || '').toLowerCase();
  for (var i = 0; i < IA_CACHE_MINIMO_.length; i++) if (IA_CACHE_MINIMO_[i][0].test(m)) return IA_CACHE_MINIMO_[i][1];
  return 1024;
}
/* filas: [ts, app, funcion, detalle, ref, modelo, input, output, cache_read, cache_write, usd, ms, ok] (USO_CAB_). */
function iaCacheResumen_(filas, desde) {
  var F = {}, tot = { n: 0, sin: 0, lee: 0, escribe: 0, usd: 0 };
  (filas || []).forEach(function (v) {
    var t = v[0] instanceof Date ? v[0].getTime() : Date.parse(v[0]); if (!(t >= desde)) return;
    var mod = String(v[5] || ''); if (!/claude/i.test(mod)) return;
    var k = String(v[2] || 'Otro') + ' · ' + mod, f = F[k] = F[k] || { funcion: String(v[2] || 'Otro'), modelo: mod, n: 0, sin: 0, lee: 0, escribe: 0, usd: 0, con_lectura: 0, sin_marca: 0, frias: 0, frias_1h: 0, ult: {} };
    var sin = +v[6] || 0, lee = +v[8] || 0, esc = +v[9] || 0;
    [f, tot].forEach(function (o) { o.n++; o.sin += sin; o.lee += lee; o.escribe += esc; o.usd += +v[10] || 0; });
    if (lee) f.con_lectura++; if (!lee && !esc) f.sin_marca++;
    /* Arranques en frío (escribe todo, no lee nada) y cuáles llegaron entre 5 y 60 min después de la llamada anterior del
       mismo canal (detalle): esos los habría leído la caché de 1 h. Dice si conviene IA_CHAT_CACHE_1H (cachegeneral.js). */
    var d = String(v[3] || ''), hace = f.ult[d] ? t - f.ult[d] : 0; f.ult[d] = t;
    if (!lee && esc) { f.frias++; if (hace > 300000 && hace <= 3600000) f.frias_1h++; }
  });
  var pct = function (a, b) { return b ? Math.round(a / b * 1000) / 10 : 0; };
  var lista = Object.keys(F).map(function (k) {
    var f = F[k], entrada = f.sin + f.lee + f.escribe, prom = f.n ? Math.round(entrada / f.n) : 0, min = iaCacheMinimo_(f.modelo), p = precioIA_(f.modelo)[0];
    /* Lo que costaría la entrada si TODO lo que se escribe se leyera las veces que se llama (cota del arreglo posible) */
    var hoy = (f.sin * p + f.lee * p * 0.1 + f.escribe * p * 1.25) / 1e6;
    var nota = f.sin_marca === f.n && prom < min ? 'bajo el mínimo de caché del modelo (' + min + ' tokens): la marca no hace nada'
      : f.sin_marca === f.n ? 'sin caché: ' + prom + ' tokens por llamada'
      : f.escribe > f.lee ? 'escribe más de lo que lee: la caché se vence o el prefijo cambia'
      : '';
    return { funcion: f.funcion, modelo: f.modelo, n: f.n, usd: Math.round(f.usd * 100) / 100, tokens_por_llamada: prom, minimo_cache: min,
      lee_pct: pct(f.lee, entrada), escribe_pct: pct(f.escribe, entrada), sin_cache_pct: pct(f.sin, entrada), llamadas_que_leen_pct: pct(f.con_lectura, f.n), frias: f.frias, frias_que_salva_1h: f.frias_1h,
      entrada_usd: Math.round(hoy * 100) / 100, nota: nota };
  }).sort(function (a, b) { return b.usd - a.usd; });
  var e = tot.sin + tot.lee + tot.escribe;
  return { total: { n: tot.n, usd: Math.round(tot.usd * 100) / 100, lee_pct: pct(tot.lee, e), escribe_pct: pct(tot.escribe, e), sin_cache_pct: pct(tot.sin, e) }, funciones: lista.slice(0, 30) };
}
function iaCacheRobot_(b) {
  var dias = Math.max(1, Math.min(30, Number((b || {}).dias) || 7)), desde = Date.now() - dias * 86400000;
  var sh = ssAlma_().getSheetByName('IA_USO'); if (!sh || sh.getLastRow() < 2) return { ok: true, dias: dias, total: { n: 0 }, funciones: [] };
  var n = sh.getLastRow(), ini = Math.max(2, n - 40000);
  /* La base de conocimiento: si cabe entera, su parte general va a la caché (cachegeneral.js); si no, se paga completa. */
  var base = null; try { conocimiento_('*'); base = { letras: KB_GENERAL_.letras, tope: KB_TOPE_, cabe: KB_GENERAL_.cabe, letras_generales: KB_GENERAL_.secciones.join('\n\n').length }; } catch (e) {}
  return Object.assign({ ok: true, dias: dias, base: base }, iaCacheResumen_(sh.getRange(ini, 1, n - ini + 1, USO_CAB_.length).getValues(), desde));
}
