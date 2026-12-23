/* ═══ MODELO ALMA: QUÉ MODELO CONVIENE PARA CADA FUNCIÓN (Juan, 23-dic-2026) ═══════════════════════════════════════════════
   Juan: un cerebro de fábrica que ahorra tokens y elige el modelo según cada petición, con un puntaje propio hecho de al menos
   4 fuentes que hagan sus propias pruebas, cada una con su peso, y que se actualice solo.
   ESTA REBANADA SOLO RECOMIENDA: nada de aquí cambia qué modelo contesta (eso sigue en modeloDe_, modelonuevo.js).
   · Las fuentes abiertas (LiveBench, Epoch, Arena) y los precios los junta cada semana .github/workflows/modelo-alma.yml y los
     entrega por doPost { action: 'modeloAlmaFuentes' } con la llave compartida. Artificial Analysis la lee el Hub en ese momento,
     con su llave de Ajustes › Llaves: su licencia no deja redistribuir, así que vive solo en las Propiedades y nunca sale su dato.
   · Una fuente que falla o cambia de formato no pisa su último dato bueno; a los 21 días sin leerla queda marcada vieja.
   · Robot { action: 'modelo_alma' }: solo lee.
   Spec: docs/specs/modelo-alma.md. Decisión 182 (docs/decisiones/182-modelo-alma.md). Prueba: .github/modelo-alma.js. */

var MODELO_ALMA_FUENTES_ = {
  livebench: { peso: 30, nombre: 'LiveBench', enlace: 'https://livebench.ai', licencia: 'CC BY 4.0' },
  artificialanalysis: { peso: 30, nombre: 'Artificial Analysis', enlace: 'https://artificialanalysis.ai/', licencia: 'uso interno, con atribución; no se redistribuye' },
  epoch: { peso: 20, nombre: 'Epoch AI (ECI)', enlace: 'https://epoch.ai/data', licencia: 'CC BY' },
  arena: { peso: 20, nombre: 'Arena (LMArena)', enlace: 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset', licencia: 'CC BY 4.0' }
};
var MODELO_ALMA_VIEJA_DIAS_ = 21, MODELO_ALMA_MIN_FUENTES_ = 2;
var MODELO_ALMA_MIN_BASE_ = 5;   // una señal con menos modelos en común no dice nada: no cuenta

/* LAS FUNCIONES (una sola tabla). senales: qué mira de cada fuente y cuánto pesa; una fuente sin senales no mide esa función.
   minimo: puntaje para entrar; se compara contra los mejores del mundo, así que 50 ya es alto (nunca se recomienda uno con menos
   puntaje que el de hoy). OJO: son de arranque, elegidos viendo los datos del 23-dic-2026 y SIN VALIDAR; los afina el examen
   propio (rebanada 2). tope: US$ por millón de tokens, 3 de entrada por 1 de
   salida. esperando: hay una persona esperando (ninguna fuente abierta mide la velocidad: hoy se muestra, no puntúa).
   publico: true = no toca huéspedes, envíos, pagos ni llaves. Sin ese true, solo Claude (modeloAlmaPuede_). */
var MODELO_ALMA_FUNCIONES_ = {
  conversar: { nombre: 'Conversar en español', esperando: true, minimo: 40, tope: 6, hoy: function () { return modeloDe_('chat', CFG.MODELO_REDACTOR); },
    senales: { livebench: { reasoning: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { spanish: 1 } } },
  buscar: { nombre: 'Buscar', esperando: true, minimo: 15, tope: 4, hoy: function () { return VOZ_RAPIDO_MODELO_; },
    senales: { livebench: { research: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { search: 1 } } },
  comprar: { nombre: 'Comprar o navegar', esperando: false, minimo: 50, tope: 10, hoy: function () { return modeloDe_('chat', CFG.MODELO_REDACTOR); },
    senales: { livebench: { browser: 2, long_agentic: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { agent: 1 } } },
  herramientas: { nombre: 'Usar herramientas', esperando: true, minimo: 50, tope: 6, hoy: function () { return modeloDe_('chat', CFG.MODELO_REDACTOR); },
    senales: { livebench: { long_agentic: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { agent: 1 } } },
  clasificar: { nombre: 'Clasificar', esperando: true, minimo: 15, tope: 2, hoy: function () { return modeloDe_('clasificar', CFG.MODELO_CLASIFICADOR); },
    senales: { livebench: { reasoning: 1, data_analysis: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { instruction_following: 1 } } },
  redactar: { nombre: 'Redactar a huéspedes', esperando: true, minimo: 50, tope: 6, hoy: function () { return modeloDe_('redactar', CFG.MODELO_REDACTOR); },
    senales: { artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { spanish: 1, instruction_following: 1 } } },   // LiveBench no mide redacción
  revisar: { nombre: 'Revisar', esperando: true, minimo: 50, tope: 6, hoy: function () { return modeloDe_('verificar', CFG.MODELO_CLASIFICADOR); },
    senales: { livebench: { reasoning: 1, data_analysis: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { expert: 1 } } },
  programar: { nombre: 'Programar', esperando: false, minimo: 50, tope: 10, publico: true, hoy: function () { return creatorEscalonModelo_(1); },
    senales: { livebench: { coding: 2, long_agentic: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { coding: 1, agent: 1 } } },
  documentos: { nombre: 'Documentos', esperando: false, minimo: 40, tope: 10, hoy: function () { return modeloDe_('chat', CFG.MODELO_REDACTOR); },
    senales: { livebench: { data_analysis: 1, research: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { longer_query: 1 } } }
};

/* LISTA CERRADA: los únicos que se pueden recomendar. Un modelo nuevo entra aquí con un PR, nunca solo.
   Los que no son de Claude todavía no están conectados y su precio es de referencia (el de un tercero en OpenRouter, a veces promocional). */
var MODELO_ALMA_PERMITIDOS_ = {
  'claude-haiku-4.5': 'Anthropic', 'claude-haiku-5.5': 'Anthropic', 'claude-sonnet-4.6': 'Anthropic', 'claude-sonnet-5.5': 'Anthropic',
  'claude-sonnet-5.6': 'Anthropic', 'claude-opus-5.5': 'Anthropic', 'claude-opus-5.6': 'Anthropic',
  'qwen4-max': 'sin conectar', 'qwen4-35b-a3b': 'sin conectar', 'deepseek-v4.1-flash-1214': 'sin conectar'
};

/* EL MISMO MODELO EN CADA FUENTE, escrito a mano (nada de adivinar por parecido). Clave = su nombre en LiveBench.
   e: Epoch · a: Arena, con el nivel de esfuerzo medido; el primero que tenga la señal · o: OpenRouter (precio) · s: Artificial
   Analysis, si no es la clave con guiones. LiveBench y Artificial Analysis miden al esfuerzo más alto. Los que no se
   recomiendan están para comparar. */
var MODELO_ALMA_ALIAS_ = {
  'claude-haiku-4.5': { e: 'Claude Haiku 4.5', a: ['Claude Haiku 4.5 (20251001)'], o: 'anthropic/claude-haiku-4.5' },
  'claude-haiku-5.5': { e: 'Claude Haiku 5.5', a: ['Claude Haiku 5.5 (High)'], o: 'anthropic/claude-haiku-5.5' },
  'claude-sonnet-4.6': { e: 'Claude Sonnet 4.6', a: ['Claude Sonnet 4.6', 'Claude Sonnet 4.6 (Search)'], o: 'anthropic/claude-sonnet-4.6' },
  'claude-sonnet-5': { e: 'Claude Sonnet 5', a: ['Claude Sonnet 5 (High)', 'Claude Sonnet 5 (Search)'] },
  'claude-sonnet-5.5': { e: 'Claude Sonnet 5.5', a: ['Claude Sonnet 5.5 (Max)', 'Claude Sonnet 5.5 (xHigh)'], o: 'anthropic/claude-sonnet-5.5' },
  'claude-sonnet-5.6': { e: 'Claude Sonnet 5.6', a: ['Claude Sonnet 5.6 (Max)'], o: 'anthropic/claude-sonnet-5.6' },
  'claude-opus-4.7': { e: 'Claude Opus 4.7', a: ['Claude Opus 4.7 (High)', 'Claude Opus 4.7'] },
  'claude-opus-4.8': { e: 'Claude Opus 4.8', a: ['Claude Opus 4.8 (High)', 'Claude Opus 4.8'] },
  'claude-opus-5': { e: 'Claude Opus 5', a: ['Claude Opus 5 (Max)', 'Claude Opus 5 (High)'] },
  'claude-opus-5.5': { e: 'Claude Opus 5.5', a: ['Claude Opus 5.5 (Max)', 'Claude Opus 5.5 (High)', 'Claude Opus 5.5 (Medium)'], o: 'anthropic/claude-opus-5.5' },
  'claude-opus-5.6': { e: 'Claude Opus 5.6', a: ['Claude Opus 5.6 (Max)'], o: 'anthropic/claude-opus-5.6' },
  'claude-fable-5': { e: 'Claude Fable 5', a: ['Claude Fable 5 (High)'] },
  'claude-fable-5.1': { e: 'Claude Fable 5.1', a: ['Claude Fable 5.1 (Max)', 'Claude Fable 5.1 (High)'] },
  'claude-fable-5.2': { e: 'Claude Fable 5.2', a: ['Claude Fable 5.2 (Max)'] },
  'qwen4-max': { e: 'Qwen4-Max', a: ['Qwen4-Max (xHigh)'], o: 'qwen/qwen4-max' },
  'qwen4-35b-a3b': { e: 'Qwen4-35B-A3B', a: ['Qwen4-35B-A3B'], o: 'qwen/qwen4-35b-a3b' },
  'qwen3.8-max': { e: 'Qwen 3.8 Max', a: ['Qwen3.8-Max'] },
  'qwen3.8-27b': { e: 'Qwen 3.8 27B', a: ['Qwen3.8-27B'] },
  'deepseek-v4.1-flash-1214': { a: ['DeepSeek-V4.1-Flash-20261214 (Max)'], o: 'deepseek/deepseek-v4.1-flash-1214', s: 'deepseek-v4-1-flash' },
  'deepseek-v4.1-flash-1017': { e: 'DeepSeek V4.1 Flash 1017', a: ['DeepSeek-V4.1-Flash-20261017 (Max)'] },
  'gemini-3.8-flash': { e: 'Gemini 3.8 Flash', a: ['Gemini 3.8 Flash (High)'] },
  'gemini-4-argon': { e: 'Gemini 4 Argon', a: ['Gemini 4 Argon (High)'] },
  'gemini-4-carbon': { e: 'Gemini 4 Carbon', a: ['Gemini 4 Carbon (High)'] },
  'gemini-4-hydrogen': { e: 'Gemini 4 Hydrogen', a: ['Gemini 4 Hydrogen (xHigh)'] },
  'gemini-4-neon': { e: 'Gemini 4 Neon', a: ['Gemini 4 Neon (xHigh)'] },
  'gemini-helium': { e: 'Gemini Helium', a: ['Gemini Helium (xHigh)'] },
  'gpt-5.6-sol': { e: 'GPT-5.6 Sol', a: ['GPT-5.6 Sol (xHigh)'] },
  'gpt-6-astra': { e: 'GPT-6 Astra', a: ['GPT-6 Astra (Max)'] },
  'gpt-6-luna': { e: 'GPT-6 Luna', a: ['GPT-6 Luna (Max)'] },
  'gpt-6-sol': { e: 'GPT-6 Sol', a: ['GPT-6 Sol (Max)'] },
  'gpt-6.1-sol': { e: 'GPT-6.1 Sol', a: ['GPT-6.1 Sol (Max)'] },
  'gpt-6.1-terra': { e: 'GPT-6.1 Terra', a: ['GPT-6.1 Terra (Max)'] },
  'gpt-6.2-astra': { e: 'GPT-6.2 Astra', a: ['GPT-6.2 Astra (Max)'] },
  'gpt-6.2-sol': { e: 'GPT-6.2 Sol', a: ['GPT-6.2 Sol (Max)'] },
  'gpt-6.3-astra': { e: 'GPT-6.3 Astra', a: ['GPT-6.3 Astra (Max)'] },
  'glm-5.3-flash': { e: 'GLM-5.3-Flash', a: ['GLM-5.3-Flash'] },
  'glm-5.4': { e: 'GLM-5.4', a: ['GLM-5.4 (Max)'] },
  'grok-4.7': { e: 'Grok 4.7', a: ['Grok 4.7 (xHigh)'] },
  'kimi-k3.1-pro': { e: 'Kimi K3.1 Pro', a: ['Kimi K3.1 Pro (Max)'] },
  'inkling-2-small': { e: 'Inkling 2 Small', a: ['Inkling 2 Small'] },
  'minimax-m4': { a: ['MiniMax-M4'] },
  'mimo-v2.6-pro': { a: ['MiMo-V2.6-Pro'] },
  'mistral-large-4': { e: 'Mistral Large 4', a: ['Mistral Large 4'] },
  'muse-ember-1.1': { e: 'Muse Ember 1.1', a: ['Muse Ember 1.1 (Max)'] },
  'muse-spark-1.3': { e: 'Muse Spark 1.3', a: ['Muse Spark 1.3 (Max)'] },
  'muse-wonder-1.0': { e: 'Muse Wonder', a: ['Muse Wonder (Max)'] }
};

/* ── El cálculo (puro) ── datos: { fuente: { publicada, leida, m: { modelo: { señal: número } } } } ── */

/* El freno: sin un «publico: true» escrito en la función, solo Claude. */
function modeloAlmaPuede_(f, id) { return /^claude-/.test(id) || f.publico === true; }

/* El puntaje de cada modelo en una función → { modelo: { puntaje, peso, fuentes } }. Con menos de 2 fuentes, puntaje null.
   Cada señal va de 0 a 100 por su distancia real entre los modelos en común (los que tienen al menos 2 fuentes de esta función).
   Los extremos de la escala son el 10 % más bajo y el 10 % más alto: así uno muy raro no aplasta a los demás, y una diferencia
   mínima vale poco (con percentiles, dos casi iguales quedaban lejos). */
function modeloAlmaPuntajes_(f, datos) {
  var de = {}, out = {};
  Object.keys(f.senales).forEach(function (s) {
    var m = (datos[s] && datos[s].m) || {};
    Object.keys(m).forEach(function (id) {
      if (Object.keys(f.senales[s]).some(function (k) { return isFinite(m[id][k]); })) (de[id] = de[id] || []).push(s);
    });
  });
  var comun = Object.keys(de).filter(function (id) { return de[id].length >= MODELO_ALMA_MIN_FUENTES_; });
  Object.keys(de).forEach(function (id) { out[id] = { puntaje: null, peso: 0, fuentes: [], suma: 0 }; });
  Object.keys(f.senales).forEach(function (s) {
    var m = (datos[s] && datos[s].m) || {}, acum = {};
    Object.keys(f.senales[s]).forEach(function (k) {
      var base = comun.filter(function (id) { return m[id] && isFinite(m[id][k]); }), w = f.senales[s][k];
      if (base.length < MODELO_ALMA_MIN_BASE_) return;
      var v = base.map(function (id) { return m[id][k]; }).sort(function (a, b) { return a - b; }), n = Math.round((v.length - 1) / 10);
      var bajo = v[n], alto = v[v.length - 1 - n];
      base.forEach(function (id) {
        var a = acum[id] = acum[id] || { v: 0, w: 0 };
        a.v += w * (alto > bajo ? 100 * Math.max(0, Math.min(1, (m[id][k] - bajo) / (alto - bajo))) : 50); a.w += w;
      });
    });
    var peso = MODELO_ALMA_FUENTES_[s].peso;
    Object.keys(acum).forEach(function (id) { var o = out[id]; o.suma += peso * acum[id].v / acum[id].w; o.peso += peso; o.fuentes.push(s); });
  });
  Object.keys(out).forEach(function (id) {   // el peso de la fuente que falta se reparte entre las que hay
    var o = out[id]; if (o.fuentes.length >= MODELO_ALMA_MIN_FUENTES_) o.puntaje = Math.round(o.suma / o.peso);
    delete o.suma;
  });
  return out;
}

function modeloAlmaVieja_(fuente, ahora) { return !(ahora - Date.parse(fuente.leida) <= MODELO_ALMA_VIEJA_DIAS_ * 86400000); }
/* Cuánto creerle: el peso de las fuentes que lo midieron; con una vieja, un escalón menos. */
function modeloAlmaConfianza_(x, datos, ahora) {
  var n = x.peso >= 80 ? 2 : x.peso >= 50 ? 1 : 0;
  if (x.fuentes.some(function (s) { return modeloAlmaVieja_(datos[s], ahora); })) n = Math.max(0, n - 1);
  return ['baja', 'media', 'alta'][n];
}
function modeloAlmaCosto_(id, datos) {
  var p = datos.precios && datos.precios.m && datos.precios.m[id];
  return p && p.entrada > 0 && p.salida > 0 ? Math.round((3 * p.entrada + p.salida) / 4 * 1000) / 1000 : null;
}

/* El recomendado: de los permitidos que pueden ver esos datos, con precio, dentro del tope y con la calidad mínima, el más
   barato; si cuestan igual, el de mejor puntaje. */
function modeloAlmaElegir_(f, minimo, puntajes, datos) {
  return Object.keys(MODELO_ALMA_PERMITIDOS_).filter(function (id) {
    var c = modeloAlmaCosto_(id, datos), x = puntajes[id];
    return modeloAlmaPuede_(f, id) && x && x.puntaje !== null && x.puntaje >= minimo && c !== null && c <= f.tope;
  }).sort(function (a, b) { return modeloAlmaCosto_(a, datos) - modeloAlmaCosto_(b, datos) || puntajes[b].puntaje - puntajes[a].puntaje; })[0] || null;
}

/* «claude-sonnet-4-6» o «claude-haiku-4-5-20251001» (como los pide el Hub) → la clave de la tabla, o null. */
function modeloAlmaClave_(modelo) {
  var n = String(modelo || '').replace(/-\d{8}$/, '');
  return Object.keys(MODELO_ALMA_ALIAS_).filter(function (id) { return id.replace(/\./g, '-') === n; })[0] || null;
}

/* Con qué esfuerzo se midió: Arena lo dice en el nombre medido (d.de guarda cuál se usó si no fue el primero). */
function modeloAlmaEsfuerzo_(s, id, f, d) {
  if (s === 'epoch') return 'no lo dice';
  if (s !== 'arena') return 'el más alto';
  var v = Object.keys(f.senales.arena).filter(function (k) { return d.m[id] && k in d.m[id]; }).map(function (k) {
    var n = MODELO_ALMA_ALIAS_[id].a[((d.de || {})[id] || {})[k] || 0], e = /\((max|xhigh|high|medium|low)\b/i.exec(n || '');
    return e ? e[1].toLowerCase() : 'no lo dice';
  });
  return v.filter(function (x, i) { return v.indexOf(x) === i; }).join(' y ');
}

function modeloAlmaFicha_(id, f, puntajes, datos, ahora) {
  var x = puntajes[id] || { puntaje: null, fuentes: [] }, con = x.puntaje !== null;
  return {
    modelo: id, puntaje: con ? x.puntaje : 'sin datos', confianza: con ? modeloAlmaConfianza_(x, datos, ahora) : 'sin datos',
    fuentes: x.fuentes.map(function (s) { return { fuente: s, publicada: datos[s].publicada, leida: datos[s].leida, vieja: modeloAlmaVieja_(datos[s], ahora), esfuerzo: modeloAlmaEsfuerzo_(s, id, f, datos[s]) }; }),
    corre_en: MODELO_ALMA_PERMITIDOS_[id] || '', costo: modeloAlmaCosto_(id, datos),
    costo_tarea_agente: (datos.arena && datos.arena.m[id] && datos.arena.m[id].costo_tarea) || null,
    precio_de: /^claude-/.test(id) ? 'OpenRouter' : 'OpenRouter, de referencia: no es lo que pagaría Spacio AM'
  };
}

function modeloAlmaTabla_(datos, ahora) {
  return Object.keys(MODELO_ALMA_FUNCIONES_).map(function (k) {
    var f = MODELO_ALMA_FUNCIONES_[k], p = modeloAlmaPuntajes_(f, datos), hoy = String(f.hoy()), clave = modeloAlmaClave_(hoy);
    var minimo = Math.max(f.minimo, (p[clave] && p[clave].puntaje) || 0), r = modeloAlmaElegir_(f, minimo, p, datos);
    var o = { funcion: k, nombre: f.nombre, esperando: f.esperando, minimo: minimo, tope: f.tope, solo_claude: f.publico !== true,
      recomendado: r ? modeloAlmaFicha_(r, f, p, datos, ahora) : null, hoy: clave ? modeloAlmaFicha_(clave, f, p, datos, ahora) : { modelo: hoy, puntaje: 'sin datos' } };
    o.comparado_con_hoy = typeof o.hoy.puntaje === 'number';
    if (!r) o.motivo = 'Ninguno de los permitidos llega a la calidad mínima dentro del tope con al menos 2 fuentes.';
    if (o.solo_claude) o.si_juan_abre = modeloAlmaElegir_({ publico: true, tope: f.tope }, minimo, p, datos);   // solo para que Juan decida
    return o;
  });
}

/* ── Los datos ── una propiedad por fuente (MODELO_ALMA_<fuente>), solo con los modelos de la tabla de nombres ── */
function modeloAlmaDatos_() {
  var p = PropertiesService.getScriptProperties(), d = {};
  Object.keys(MODELO_ALMA_FUENTES_).concat('precios').forEach(function (s) {
    try { var x = JSON.parse(p.getProperty('MODELO_ALMA_' + s) || 'null'); if (x && x.m) d[s] = x; } catch (e) { console.error('modeloAlmaDatos_ ' + s + ': ' + e); }
  });
  return d;
}

/* filas: { nombre en la fuente: { señal: número } } → { m: { modelo: { señal: número } }, de }, con la tabla de nombres. de: qué
   nombre de Arena dio cada señal, solo si no fue el primero. */
function modeloAlmaTraducir_(fuente, filas) {
  var m = {}, de = {};
  Object.keys(MODELO_ALMA_ALIAS_).forEach(function (id) {
    var a = MODELO_ALMA_ALIAS_[id], v = {};
    var nombres = { livebench: [id], epoch: [a.e], arena: a.a, precios: [a.o], artificialanalysis: [a.s || id.replace(/\./g, '-')] }[fuente];
    nombres.forEach(function (n, i) {
      var x = (n && filas[n]) || {};
      Object.keys(x).forEach(function (k) { 
        if (typeof x[k] !== 'number' || !isFinite(x[k]) || k in v) return;
        v[k] = x[k]; if (i) (de[id] = de[id] || {})[k] = i;
      });
    });
    if (Object.keys(v).length) m[id] = v;
  });
  return { m: m, de: de };
}

/* Las señales de una fuente que alguna función usa. */
function modeloAlmaUsadas_(fuente) {
  if (fuente === 'precios') return ['entrada', 'salida'];
  var u = {};
  Object.keys(MODELO_ALMA_FUNCIONES_).forEach(function (k) { Object.keys(MODELO_ALMA_FUNCIONES_[k].senales[fuente] || {}).forEach(function (x) { u[x] = 1; }); });
  return Object.keys(u);
}

/* Guarda una fuente solo si trae TODAS las señales que se usan, cada una con al menos 5 modelos conocidos; si no, queda el último dato bueno. → '' o por qué no. */
function modeloAlmaGuardar_(fuente, x) {
  if (!x || typeof x.filas !== 'object' || !x.filas) return 'no llegó';
  var t = modeloAlmaTraducir_(fuente, x.filas), m = t.m;
  var falta = modeloAlmaUsadas_(fuente).filter(function (k) { return Object.keys(m).filter(function (id) { return k in m[id]; }).length < MODELO_ALMA_MIN_BASE_; });
  if (falta.length) return 'cambió de formato (falta ' + falta.join(', ') + '): queda el último dato bueno';
  try {
    PropertiesService.getScriptProperties().setProperty('MODELO_ALMA_' + fuente, JSON.stringify({ publicada: String(x.publicada || '').slice(0, 10), leida: new Date().toISOString(), m: m, de: t.de }));
    return '';
  } catch (e) { return 'no se pudo guardar'; }
}

/* Artificial Analysis: solo la lee el Hub. Ni su dato ni su respuesta van a un log. */
function modeloAlmaLeerAA_() {
  var llave = llave_('ARTIFICIAL_ANALYSIS_KEY'); if (!llave) return 'falta la llave ARTIFICIAL_ANALYSIS_KEY en Ajustes › Llaves';
  var filas = {}, pag = 1, mas = true;
  try {
    for (; mas && pag <= 10; pag++) {
      var r = uf_('https://artificialanalysis.ai/api/v2/language/models/free?page=' + pag, { muteHttpExceptions: true, headers: { 'x-api-key': llave } }, 'Mejoras y fondo');
      if (r.getResponseCode() !== 200) return 'respondió ' + r.getResponseCode();
      var j = JSON.parse(r.getContentText());
      j.data.forEach(function (x) {
        var e = x.evaluations || {};
        filas[x.slug] = { inteligencia: e.artificial_analysis_intelligence_index };
      });
      mas = !!(j.pagination && j.pagination.has_more);
    }
  } catch (e) { return 'no se pudo leer'; }
  return modeloAlmaGuardar_('artificialanalysis', { publicada: new Date().toISOString(), filas: filas });
}

/* Los modelos recientes (edición actual de LiveBench y los de Epoch de los últimos 90 días) que no están en la tabla de nombres:
   el workflow los lista para que alguien los sume con un PR. Solo nombres públicos: Artificial Analysis no entra aquí. */
function modeloAlmaSinAlias_(f) {
  var e = Object.keys(MODELO_ALMA_ALIAS_).map(function (id) { return MODELO_ALMA_ALIAS_[id].e; });
  var lb = Object.keys((f.livebench && f.livebench.filas) || {}).filter(function (n) { return !MODELO_ALMA_ALIAS_[n]; });
  var ep = ((f.epoch && f.epoch.recientes) || []).filter(function (n) { return e.indexOf(n) < 0; });
  var limpio = function (n) { return String(n).replace(/[^\w .()\-]/g, '').slice(0, 60); };
  return { livebench: lb.slice(0, 40).map(limpio), epoch: ep.slice(0, 40).map(limpio) };
}

/* doPost { action: 'modeloAlmaFuentes', llave, fuentes: { livebench, epoch, arena, precios } } desde el workflow semanal. */
function modeloAlmaRecibir_(body) {
  var llave = paraAlmaAvisoLlave_(); if (!llave) return { ok: false, error: 'el Hub no tiene la llave' };
  if (!paraAlmaLlaveIgual_(String(body.llave || ''), llave)) return { ok: false, error: 'llave incorrecta' };
  var f = body.fuentes || {}, out = {};
  ['livebench', 'epoch', 'arena', 'precios'].forEach(function (s) { out[s] = modeloAlmaGuardar_(s, f[s]) || 'guardada'; });
  out.artificialanalysis = modeloAlmaLeerAA_() || 'guardada';
  return { ok: true, fuentes: out, sin_alias: modeloAlmaSinAlias_(f) };
}

/* Robot modelo_alma: solo lee. */
function modeloAlmaRobot_() {
  var datos = modeloAlmaDatos_(), ahora = Date.now();
  return {
    ok: true, nota: 'Solo recomienda: no cambia qué modelo contesta. Los mínimos de calidad y los topes son de arranque: se eligieron viendo los datos y no están validados. ' +
      'Las fuentes miden casi siempre al esfuerzo más alto; Alma usa el bajo. El costo es por token (US$ por millón, 3 de entrada por 1 de salida), no por tarea: un modelo que gasta más palabras puede salir más caro. ' +
      'costo_tarea_agente es lo que Arena midió por tarea de agente (US$, la mitad cuesta menos); se muestra, no decide.',
    fuentes: Object.keys(MODELO_ALMA_FUENTES_).map(function (s) {
      var x = MODELO_ALMA_FUENTES_[s], d = datos[s];
      return { fuente: s, nombre: x.nombre, enlace: x.enlace, licencia: x.licencia, peso: x.peso, publicada: d ? d.publicada : 'sin datos', leida: d ? d.leida : 'sin datos', vieja: d ? modeloAlmaVieja_(d, ahora) : false };
    }),
    precios_leidos: datos.precios ? datos.precios.leida : 'sin datos', funciones: modeloAlmaTabla_(datos, ahora)
  };
}
