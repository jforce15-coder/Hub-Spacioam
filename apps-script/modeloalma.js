/* ═══ MODELO ALMA: QUÉ MODELO CONVIENE PARA CADA FUNCIÓN (Juan, 23-dic-2026) ═══════════════════════════════════════════════
   Juan: un cerebro de fábrica que ahorra tokens y elige el modelo según cada petición, con un puntaje propio hecho de al menos
   4 fuentes que hagan sus propias pruebas, cada una con su peso, y que se actualice solo.
   ESTA REBANADA SOLO RECOMIENDA: nada de aquí cambia qué modelo contesta (eso sigue en modeloDe_, modelonuevo.js).
   · Las fuentes abiertas (LiveBench, Epoch, Arena) y los precios los junta cada semana .github/workflows/modelo-alma.yml y los
     entrega por doPost { action: 'modeloAlmaFuentes' } con la llave compartida. Artificial Analysis la lee el Hub en ese momento,
     con su llave de Ajustes › Llaves: su licencia no deja redistribuir, así que vive solo en las Propiedades y nunca sale su dato.
   · Una fuente que falla o cambia de formato no pisa su último dato bueno; a los 21 días sin leerla queda marcada vieja.
   · NINGUNA MARCA TIENE VENTAJA (Juan, 23-dic-2026: «lo más neutrales posibles, foco en protección de datos y en funcionalidad»).
     El orden es el mismo para todos: cumple la regla de datos, llega al mínimo de la función, y de esos el más barato. El que se
     usa hoy compite como uno más. Fuera de las tablas, este código no nombra ninguna marca (lo cuida la prueba).
   · Robot { action: 'modelo_alma' }: solo lee.
   · EL EXAMEN PROPIO (rebanada 2, examenpropio.js): con casos inventados de Spacio AM y al esfuerzo de Alma. El que lo hizo y no aprueba
     sale de la recomendación de esa función, sea de quien sea; el que no lo hizo sigue con lo de las fuentes. Decisión 193.
   Spec: docs/specs/modelo-alma.md. Decisión 182 (docs/decisiones/182-modelo-alma.md). Prueba: .github/modelo-alma.js. */

var MODELO_ALMA_FUENTES_ = {
  livebench: { peso: 30, nombre: 'LiveBench', enlace: 'https://livebench.ai', licencia: 'CC BY 4.0' },
  artificialanalysis: { peso: 30, nombre: 'Artificial Analysis', enlace: 'https://artificialanalysis.ai/', licencia: 'uso interno, con atribución; no se redistribuye' },
  epoch: { peso: 20, nombre: 'Epoch AI (ECI)', enlace: 'https://epoch.ai/data', licencia: 'CC BY' },
  arena: { peso: 20, nombre: 'Arena (LMArena)', enlace: 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset', licencia: 'CC BY 4.0' }
};
var MODELO_ALMA_VIEJA_DIAS_ = 21, MODELO_ALMA_MIN_FUENTES_ = 2;
var MODELO_ALMA_MIN_BASE_ = 5;   // una señal con menos modelos en común no dice nada: no cuenta

/* QUÉ DATOS VE UNA FUNCIÓN → cuántos días puede guardarlos, como rutina, quien corre el modelo. null = no hay datos que cuidar. Con
   datos personales, además: no entrena con ellos, no se los pasa a nadie más y se sabe dónde corre, todo comprobado en una página
   oficial (modeloAlmaPasa_). 30 días es un tope de arranque; lo cambia Juan, para todas las marcas a la vez. */
var MODELO_ALMA_DATOS_ = { sin_personales: null, administradores: 30, huespedes: 30 };

/* LO QUE EXIGE UNA FUNCIÓN: la parte del grupo comparado que hay que superar. Se pone por lo que cuesta un error (alta = dinero o acciones, un
   mensaje a un huésped, el último filtro o código; baja = una etiqueta que se corrige), nunca mirando quién ganaría. */
var MODELO_ALMA_EXIGENCIA_ = { baja: 1 / 3, media: 1 / 2, alta: 2 / 3 };
/* LA NOTA DEL EXAMEN PROPIO que pide cada exigencia, de 0 a 100 (examenpropio.js). El examen se califica contra lo correcto y no contra
   el grupo, así que lleva su propia vara; un error grave ya deja la nota en 0. La misma vara usa la escalera (iaMinimo_, ia.js).
   Decisión 193 (docs/decisiones/193-examen-propio.md) */
var MODELO_ALMA_APRUEBA_ = { baja: 80, media: 85, alta: 90 };

/* LAS FUNCIONES (una sola tabla). senales: qué mira de cada fuente y cuánto pesa; una fuente sin senales no mide esa función.
   ve: qué datos le llegan (ante la duda, el más delicado). esperando: hay una persona esperando (ninguna fuente abierta mide la
   velocidad: hoy se muestra, no puntúa). */
var MODELO_ALMA_FUNCIONES_ = {
  conversar: { nombre: 'Conversar en español', esperando: true, ve: 'huespedes', exigencia: 'media', hoy: function () { return modeloDe_('chat', CFG.MODELO_REDACTOR); },
    senales: { livebench: { reasoning: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { spanish: 1 } } },
  buscar: { nombre: 'Buscar', esperando: true, ve: 'administradores', exigencia: 'media', hoy: function () { return VOZ_RAPIDO_MODELO_; },
    senales: { livebench: { research: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { search: 1 } } },
  comprar: { nombre: 'Comprar o navegar', esperando: false, ve: 'administradores', exigencia: 'alta', hoy: function () { return modeloDe_('chat', CFG.MODELO_REDACTOR); },
    senales: { livebench: { browser: 2, long_agentic: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { agent: 1 } } },
  herramientas: { nombre: 'Usar herramientas', esperando: true, ve: 'huespedes', exigencia: 'alta', hoy: function () { return modeloDe_('chat', CFG.MODELO_REDACTOR); },
    senales: { livebench: { long_agentic: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { agent: 1 } } },
  clasificar: { nombre: 'Clasificar', esperando: true, ve: 'huespedes', exigencia: 'baja', hoy: function () { return modeloDe_('clasificar', CFG.MODELO_CLASIFICADOR); },
    senales: { livebench: { reasoning: 1, data_analysis: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { instruction_following: 1 } } },
  redactar: { nombre: 'Redactar a huéspedes', esperando: true, ve: 'huespedes', exigencia: 'alta', hoy: function () { return modeloDe_('redactar', CFG.MODELO_REDACTOR); },
    senales: { artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { spanish: 1, instruction_following: 1 } } },   // LiveBench no mide redacción
  revisar: { nombre: 'Revisar', esperando: true, ve: 'huespedes', exigencia: 'alta', hoy: function () { return modeloDe_('verificar', CFG.MODELO_CLASIFICADOR); },
    senales: { livebench: { reasoning: 1, data_analysis: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { expert: 1 } } },
  programar: { nombre: 'Programar', esperando: false, ve: 'sin_personales', exigencia: 'alta', hoy: function () { return creatorEscalonModelo_(1); },
    senales: { livebench: { coding: 2, long_agentic: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { coding: 1, agent: 1 } } },
  documentos: { nombre: 'Documentos', esperando: false, ve: 'huespedes', exigencia: 'media', hoy: function () { return modeloDe_('chat', CFG.MODELO_REDACTOR); },
    senales: { livebench: { data_analysis: 1, research: 1 }, artificialanalysis: { inteligencia: 1 }, epoch: { eci: 1 }, arena: { longer_query: 1 } } }
};

/* LAS RUTAS: dónde corre un modelo y qué protege ahí, leído en su página oficial en la fecha dicha. null = sin comprobar.
   no_entrena · retiene: días que guarda cada pedido como rutina · comparte: se lo pasa a alguien más que quien lo corre · donde ·
   marcado: qué guarda si un filtro de abuso marca el pedido (todas lo hacen; se muestra, no decide) · conectada: Alma ya la usa ·
   precio: 'lista' (OpenRouter) o 'zdr' (la mitad de los proveedores sin retención cobra menos). Un modelo puede cambiar algo en su r. */
var MODELO_ALMA_RUTAS_ = {
  anthropic: { nombre: 'Anthropic, directo', conectada: true, precio: 'lista', fecha: '2026-12-23', enlace: 'https://platform.claude.com/docs/en/manage-claude/api-and-data-retention',
    no_entrena: true, retiene: 30, comparte: false, donde: 'global, sin región fija', marcado: 'hasta 2 años' },   // la página dice «no por defecto» y también que la cuenta normal cumple 30 días: se toma lo más alto
  google_claude: { nombre: 'Google Cloud, modelos de socios', conectada: true, precio: 'lista', fecha: '2026-12-23', enlace: 'https://docs.cloud.google.com/gemini/platform/resources/zero-data-retention',
    no_entrena: true, retiene: 0, comparte: false, donde: 'global, sin región fija', marcado: 'sin comprobar' },
  google_abierto: { nombre: 'Google Cloud, modelos abiertos', conectada: true, precio: 'lista', fecha: '2026-12-23', enlace: 'https://docs.cloud.google.com/gemini/platform/models/maas/use-open-models',
    no_entrena: true, retiene: 0, comparte: false, donde: 'global, sin región fija', marcado: 'sí; plazo sin comprobar' },   // retiene: cloud.google.com/terms/service-terms, «Handling of Prompts and Generated Output»
  google_propio: { nombre: 'Google Cloud, modelos de Google', conectada: false, precio: 'lista', fecha: '2026-12-23', enlace: 'https://docs.cloud.google.com/gemini/platform/models/safety/abuse-monitoring',
    no_entrena: true, retiene: 30, comparte: false, donde: 'global, sin región fija', marcado: 'hasta 90 días' },   // 30 solo los «Frontier» (dentro de nuestra cuenta) y 0 los demás: se toma lo más alto para todos
  openrouter_zdr: { nombre: 'OpenRouter, solo proveedores sin retención (zdr)', conectada: false, precio: 'zdr', fecha: '2026-12-23', enlace: 'https://openrouter.ai/docs/guides/features/zdr',
    no_entrena: true, retiene: 0, comparte: false, donde: 'el proveedor que toque, sin región fija', marcado: 'solo abuso infantil' },   // vale si la cuenta queda en «ZDR only»
  openrouter: { nombre: 'OpenRouter, cualquier proveedor', conectada: false, precio: 'lista', fecha: '2026-12-23', enlace: 'https://openrouter.ai/docs/guides/privacy/provider-logging',
    no_entrena: null, retiene: null, comparte: null, donde: null, marcado: 'cambia con el proveedor' }
};

/* EL MISMO MODELO EN CADA FUENTE, escrito a mano (nada de adivinar por parecido). Clave = su nombre en LiveBench.
   e: Epoch · a: Arena, con el nivel de esfuerzo medido (el más alto primero, en todos); el primero que tenga la señal · s: Artificial
   Analysis, si no es la clave con guiones. LiveBench y Artificial Analysis miden al esfuerzo más alto.
   o: OpenRouter. LISTA CERRADA: solo se recomienda uno con o, y lo llevan todos los de la última edición de LiveBench que tienen
   con qué compararse, sean de quien sean, más los que Alma ya usa o tiene conectados. Con o hay dos rutas (openrouter_zdr y openrouter); r: sus otras rutas,
   con lo que ahí cambie. Los demás están para comparar. Un modelo nuevo entra aquí con un PR, nunca solo. */
var MODELO_ALMA_ALIAS_ = {
  'claude-haiku-4.5': { e: 'Claude Haiku 4.5', a: ['Claude Haiku 4.5 (20251001)'], o: 'anthropic/claude-haiku-4.5', r: { anthropic: {}, google_claude: {} } },
  'claude-haiku-5.5': { e: 'Claude Haiku 5.5', a: ['Claude Haiku 5.5 (High)'], o: 'anthropic/claude-haiku-5.5', r: { anthropic: {}, google_claude: {} } },
  'claude-sonnet-4.6': { e: 'Claude Sonnet 4.6', a: ['Claude Sonnet 4.6', 'Claude Sonnet 4.6 (Search)'], o: 'anthropic/claude-sonnet-4.6', r: { anthropic: {}, google_claude: {} } },
  'claude-sonnet-5': { e: 'Claude Sonnet 5', a: ['Claude Sonnet 5 (High)', 'Claude Sonnet 5 (Search)'] },
  'claude-sonnet-5.5': { e: 'Claude Sonnet 5.5', a: ['Claude Sonnet 5.5 (Max)', 'Claude Sonnet 5.5 (xHigh)'], o: 'anthropic/claude-sonnet-5.5', r: { anthropic: {}, google_claude: {} } },
  'claude-sonnet-5.6': { e: 'Claude Sonnet 5.6', a: ['Claude Sonnet 5.6 (Max)'], o: 'anthropic/claude-sonnet-5.6', r: { anthropic: {}, google_claude: {} } },
  'claude-opus-4.7': { e: 'Claude Opus 4.7', a: ['Claude Opus 4.7 (High)', 'Claude Opus 4.7'] },
  'claude-opus-4.8': { e: 'Claude Opus 4.8', a: ['Claude Opus 4.8 (High)', 'Claude Opus 4.8'] },
  'claude-opus-5': { e: 'Claude Opus 5', a: ['Claude Opus 5 (Max)', 'Claude Opus 5 (High)'] },
  'claude-opus-5.5': { e: 'Claude Opus 5.5', a: ['Claude Opus 5.5 (Max)', 'Claude Opus 5.5 (High)', 'Claude Opus 5.5 (Medium)'], o: 'anthropic/claude-opus-5.5', r: { anthropic: {}, google_claude: {} } },
  'claude-opus-5.6': { e: 'Claude Opus 5.6', a: ['Claude Opus 5.6 (Max)'], o: 'anthropic/claude-opus-5.6', r: { anthropic: {}, google_claude: { retiene: 30 } } },
  'claude-fable-5': { e: 'Claude Fable 5', a: ['Claude Fable 5 (High)'] },
  'claude-fable-5.1': { e: 'Claude Fable 5.1', a: ['Claude Fable 5.1 (Max)', 'Claude Fable 5.1 (High)'] },
  'claude-fable-5.2': { e: 'Claude Fable 5.2', a: ['Claude Fable 5.2 (Max)'], o: 'anthropic/claude-fable-5.2', r: { anthropic: {}, google_claude: { retiene: 30 } } },
  'qwen4-max': { e: 'Qwen4-Max', a: ['Qwen4-Max (xHigh)'], o: 'qwen/qwen4-max',
    r: { openrouter: { nombre: 'OpenRouter → Alibaba, el fabricante', no_entrena: true, retiene: 30, comparte: false, donde: 'Singapur', enlace: 'https://openrouter.ai/qwen/qwen4-max' } } },
  'qwen4-35b-a3b': { e: 'Qwen4-35B-A3B', a: ['Qwen4-35B-A3B'], o: 'qwen/qwen4-35b-a3b' },
  'qwen3.8-max': { e: 'Qwen 3.8 Max', a: ['Qwen3.8-Max'] },
  'qwen3.8-27b': { e: 'Qwen 3.8 27B', a: ['Qwen3.8-27B'] },
  'deepseek-v4.1-flash-1214': { a: ['DeepSeek-V4.1-Flash-20261214 (Max)'], o: 'deepseek/deepseek-v4.1-flash-1214', s: 'deepseek-v4-1-flash' },
  'deepseek-v4.1-flash-1017': { e: 'DeepSeek V4.1 Flash 1017', a: ['DeepSeek-V4.1-Flash-20261017 (Max)'], o: 'deepseek/deepseek-v4.1-flash-1017', r: { google_abierto: { precio: [0.3, 1.2] } } },
  'gemma-4-26b': { e: 'Gemma 4 26B A4B', a: ['Gemma 4 26B A4B'], o: 'google/gemma-4-26b-a4b-it', r: { google_abierto: { precio: [0.15, 0.6] } } },
  'gemini-3.8-flash': { e: 'Gemini 3.8 Flash', a: ['Gemini 3.8 Flash (High)'] },
  'gemini-4-argon': { e: 'Gemini 4 Argon', a: ['Gemini 4 Argon (High)'] },
  'gemini-4-carbon': { e: 'Gemini 4 Carbon', a: ['Gemini 4 Carbon (High)'], o: 'google/gemini-4-carbon', r: { google_propio: {} } },
  'gemini-4-hydrogen': { e: 'Gemini 4 Hydrogen', a: ['Gemini 4 Hydrogen (xHigh)'], o: 'google/gemini-4-hydrogen', r: { google_propio: {} } },
  'gemini-4-neon': { e: 'Gemini 4 Neon', a: ['Gemini 4 Neon (xHigh)'], o: 'google/gemini-4-neon', r: { google_propio: {} } },
  'gemini-helium': { e: 'Gemini Helium', a: ['Gemini Helium (xHigh)'], o: 'google/gemini-helium', r: { google_propio: {} } },
  'gpt-5.6-sol': { e: 'GPT-5.6 Sol', a: ['GPT-5.6 Sol (xHigh)'] },
  'gpt-6-astra': { e: 'GPT-6 Astra', a: ['GPT-6 Astra (Max)'] },
  'gpt-6-luna': { e: 'GPT-6 Luna', a: ['GPT-6 Luna (Max)'], o: 'openai/gpt-6-luna' },
  'gpt-6-sol': { e: 'GPT-6 Sol', a: ['GPT-6 Sol (Max)'] },
  'gpt-6.1-sol': { e: 'GPT-6.1 Sol', a: ['GPT-6.1 Sol (Max)'] },
  'gpt-6.1-terra': { e: 'GPT-6.1 Terra', a: ['GPT-6.1 Terra (Max)'], o: 'openai/gpt-6.1-terra' },
  'gpt-6.2-astra': { e: 'GPT-6.2 Astra', a: ['GPT-6.2 Astra (Max)'] },
  'gpt-6.2-sol': { e: 'GPT-6.2 Sol', a: ['GPT-6.2 Sol (Max)'], o: 'openai/gpt-6.2-sol' },
  'gpt-6.3-astra': { e: 'GPT-6.3 Astra', a: ['GPT-6.3 Astra (Max)'], o: 'openai/gpt-6.3-astra' },
  'glm-5.3-flash': { e: 'GLM-5.3-Flash', a: ['GLM-5.3-Flash'], o: 'z-ai/glm-5.3-flash' },
  'glm-5.4': { e: 'GLM-5.4', a: ['GLM-5.4 (Max)'], o: 'z-ai/glm-5.4' },
  'grok-4.7': { e: 'Grok 4.7', a: ['Grok 4.7 (xHigh)'], o: 'x-ai/grok-4.7' },
  'kimi-k3.1-pro': { e: 'Kimi K3.1 Pro', a: ['Kimi K3.1 Pro (Max)'], o: 'moonshotai/kimi-k3.1-pro' },
  'inkling-2-small': { e: 'Inkling 2 Small', a: ['Inkling 2 Small'], o: 'thinkingmachines/inkling-2-small' },
  'inkling-2-mini': { e: 'Inkling 2 Mini', a: ['Inkling 2 Mini'], o: 'thinkingmachines/inkling-2-mini' },
  'ergo-1.0': { e: 'Amazon Ergo', a: ['Ergo'], o: 'amazon/ergo-1.0' },
  'mistral-5-flash': { a: ['Mistral 5 Flash (max)'], o: 'mistralai/mistral-5-flash' },
  'mistral-5-nano': { a: ['Mistral 5 Nano (max)'], o: 'mistralai/mistral-5-nano' },
  'minimax-m3.1-flash': { a: ['MiniMax-M3.1-Flash'], o: 'minimax/minimax-m3.1-flash' },
  'minimax-m4': { a: ['MiniMax-M4'], o: 'minimax/minimax-m4' },
  'mimo-v2.6-pro': { a: ['MiMo-V2.6-Pro'], o: 'xiaomi/mimo-v2.6-pro' },
  'mistral-large-4': { e: 'Mistral Large 4', a: ['Mistral Large 4'] },
  'muse-ember-1.1': { e: 'Muse Ember 1.1', a: ['Muse Ember 1.1 (Max)'], o: 'meta/muse-ember-1.1' },
  'muse-glimmer-1.5': { e: 'Muse Glimmer 1.5', a: [], o: 'meta/muse-glimmer-1.5' },
  'muse-spark-1.3': { e: 'Muse Spark 1.3', a: ['Muse Spark 1.3 (Max)'], o: 'meta/muse-spark-1.3' },
  'muse-wonder-1.0': { e: 'Muse Wonder', a: ['Muse Wonder (Max)'] }
};

/* ── El cálculo (puro) ── datos: { fuente: { publicada, leida, m: { modelo: { señal: número } } } } ── */

/* La regla de datos, igual para todas las rutas → '' si pasa, o por qué no. */
function modeloAlmaPasa_(ve, r) {
  var dias = MODELO_ALMA_DATOS_[ve]; if (dias === null) return '';
  var falta = { no_entrena: 'si entrena', retiene: 'cuánto guarda', comparte: 'si lo comparte', donde: 'dónde corre' };
  var sin = Object.keys(falta).filter(function (k) { return r[k] === null || r[k] === undefined; }).map(function (k) { return falta[k]; });
  if (sin.length) return 'sin comprobar ' + sin.join(', ');
  return !r.no_entrena ? 'puede entrenar con los datos' : r.comparte ? 'comparte los datos' : r.retiene > dias ? 'guarda ' + r.retiene + ' días (tope ' + dias + ')' : '';
}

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
function modeloAlmaMezcla_(e, s) { return e > 0 && s > 0 ? Math.round((3 * e + s) / 4 * 1000) / 1000 : null; }

/* Las rutas de un modelo, con su precio por token (US$ por millón, 3 de entrada por 1 de salida). Una sin precio no existe. */
function modeloAlmaRutasDe_(id, datos) {
  var a = MODELO_ALMA_ALIAS_[id], p = (datos.precios && datos.precios.m[id]) || {}, propias = a.r || {};
  if (!a.o) return [];
  return Object.keys(MODELO_ALMA_RUTAS_).filter(function (k) { return propias[k] || /^openrouter/.test(k); }).map(function (k) {
    var r = Object.assign({ ruta: k }, MODELO_ALMA_RUTAS_[k], propias[k]);
    r.token = r.precio === 'zdr' ? modeloAlmaMezcla_(p.zdr_entrada, p.zdr_salida) : r.precio === 'lista' ? modeloAlmaMezcla_(p.entrada, p.salida) : modeloAlmaMezcla_(r.precio[0], r.precio[1]);
    return r;
  }).filter(function (r) { return r.token !== null; });
}

/* Lo que cuesta una tarea. Con dato de Arena, el medido. Sin él, su precio por token por la relación típica (la mitad del grupo
   gasta menos): así todos se comparan en la misma unidad y no tener el dato ni ayuda ni castiga. */
function modeloAlmaRelacion_(datos) {
  var v = Object.keys(MODELO_ALMA_ALIAS_).map(function (id) {
    var t = ((datos.arena && datos.arena.m[id]) || {}).costo_tarea, p = (datos.precios && datos.precios.m[id]) || {}, k = modeloAlmaMezcla_(p.entrada, p.salida);
    return t > 0 && k ? t / k : null;
  }).filter(function (x) { return x; }).sort(function (a, b) { return a - b; });
  return v.length >= MODELO_ALMA_MIN_BASE_ ? v[Math.floor((v.length - 1) / 2)] : null;
}
function modeloAlmaCosto_(id, token, relacion, datos) {
  var t = ((datos.arena && datos.arena.m[id]) || {}).costo_tarea;
  if (!relacion) return { costo: token, costo_por: 'token (US$ por millón)' };
  return t > 0 ? { costo: Math.round(t * 1000) / 1000, costo_por: 'tarea, medido' } : { costo: Math.round(token * relacion * 1000) / 1000, costo_por: 'token, llevado a tarea' };
}

/* El mínimo: el puntaje que separa a la parte del grupo comparado que pide la función. No mira marcas ni el que se usa hoy. */
function modeloAlmaMinimo_(f, puntajes) {
  var v = Object.keys(puntajes).map(function (id) { return puntajes[id].puntaje; }).filter(function (x) { return x !== null; }).sort(function (a, b) { return a - b; });
  return v.length ? v[Math.ceil(MODELO_ALMA_EXIGENCIA_[f.exigencia] * (v.length - 1))] : null;
}

/* El orden, igual para todos: 1) una ruta que cumple la regla de datos (de varias, la más barata; si empatan, la que guarda menos),
   2) llega al mínimo, 3) el más barato; si cuestan igual, el de mejor puntaje. conectadas: solo las rutas que Alma ya usa.
   → { pasan: [{ modelo, ruta, costo, costo_por }], fuera: [{ modelo, por }] } */
function modeloAlmaElegir_(f, minimo, puntajes, datos, conectadas, examen) {
  var rel = modeloAlmaRelacion_(datos), pasan = [], fuera = [];
  var guarda = function (r) { return r.retiene === null ? 1e9 : r.retiene; };   // sin comprobar va al final
  Object.keys(MODELO_ALMA_ALIAS_).filter(function (id) { return MODELO_ALMA_ALIAS_[id].o; }).forEach(function (id) {
    var todas = modeloAlmaRutasDe_(id, datos).filter(function (r) { return !conectadas || r.conectada; });
    var r = todas.filter(function (x) { return !modeloAlmaPasa_(f.ve, x); }).sort(function (a, b) { return a.token - b.token || guarda(a) - guarda(b) || (a.nombre < b.nombre ? -1 : 1); })[0];
    var x = puntajes[id], n = x ? x.puntaje : null;
    var por = !todas.length ? 'sin precio' : !r ? 'datos: ' + todas.map(function (t) { return t.nombre + ', ' + modeloAlmaPasa_(f.ve, t); }).join(' · ')
      : n === null ? 'menos de 2 fuentes lo miden aquí' : n < minimo ? 'puntaje ' + n + ', el mínimo es ' + minimo : modeloAlmaReprobo_(f, (examen || {})[id]);
    if (por) fuera.push({ modelo: id, por: por });
    else pasan.push(Object.assign({ modelo: id, ruta: r }, modeloAlmaCosto_(id, r.token, rel, datos)));
  });
  pasan.sort(function (a, b) { return a.costo - b.costo || puntajes[b.modelo].puntaje - puntajes[a.modelo].puntaje; });
  return { pasan: pasan, fuera: fuera };
}

/* El examen propio: '' si no lo hizo o aprobó; si no, por qué queda fuera (misma vara para todos). */
function modeloAlmaReprobo_(f, nota) {
  var pide = MODELO_ALMA_APRUEBA_[f.exigencia];
  if (!nota || typeof nota.nota !== 'number' || typeof pide !== 'number' || nota.nota >= pide) return '';
  return 'examen propio: ' + nota.nota + ' de 100, pide ' + pide + (nota.graves ? ' (' + nota.graves + ' error' + (nota.graves > 1 ? 'es graves' : ' grave') + ')' : '');
}
/* Las notas del examen propio de una función que siguen valiendo (las de casos que cambiaron no cuentan) → { modelo: nota }. */
function modeloAlmaExamen_(k, datos) {
  var m = (datos.examen && datos.examen.m) || {}, out = {};
  Object.keys(m).forEach(function (id) {
    var n = m[id] && m[id][k]; if (!n || !MODELO_ALMA_ALIAS_[id]) return;
    if (typeof examenPropioVigente_ === 'function' && !examenPropioVigente_(k, n)) return;
    out[id] = n;
  });
  return out;
}

/* El nombre como lo pide el Hub (con guiones y a veces fecha) → la clave de la tabla, o null. */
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

function modeloAlmaFicha_(id, f, puntajes, datos, ahora, examen) {
  var x = puntajes[id] || { puntaje: null, fuentes: [] }, con = x.puntaje !== null, ex = (examen || {})[id];
  return {
    examen: ex ? { nota: ex.nota, aciertos: ex.aciertos, casos: ex.casos, graves: ex.graves, usd_caso: ex.usd_caso, fecha: String(ex.fecha || '').slice(0, 10) } : 'sin examen',
    modelo: id, puntaje: con ? x.puntaje : 'sin datos', confianza: con ? modeloAlmaConfianza_(x, datos, ahora) : 'sin datos',
    fuentes: x.fuentes.map(function (s) { return { fuente: s, publicada: datos[s].publicada, leida: datos[s].leida, vieja: modeloAlmaVieja_(datos[s], ahora), esfuerzo: modeloAlmaEsfuerzo_(s, id, f, datos[s]) }; }),
    conectado: modeloAlmaRutasDe_(id, datos).filter(function (r) { return r.conectada; }).map(function (r) { return r.nombre + (modeloAlmaPasa_(f.ve, r) ? ' (no cumple la regla de datos aquí)' : ''); })
  };
}

function modeloAlmaTabla_(datos, ahora) {
  return Object.keys(MODELO_ALMA_FUNCIONES_).map(function (k) {
    var f = MODELO_ALMA_FUNCIONES_[k], p = modeloAlmaPuntajes_(f, datos), hoy = String(f.hoy()), clave = modeloAlmaClave_(hoy), ex = modeloAlmaExamen_(k, datos);
    var minimo = modeloAlmaMinimo_(f, p), e = modeloAlmaElegir_(f, minimo, p, datos, false, ex), con = modeloAlmaElegir_(f, minimo, p, datos, true, ex).pasan[0];
    var tres = e.pasan.slice(0, 3).map(function (x) {
      return Object.assign(modeloAlmaFicha_(x.modelo, f, p, datos, ahora, ex), { costo: x.costo, costo_por: x.costo_por, costo_token: x.ruta.token, ruta: x.ruta.nombre });
    });
    var o = { funcion: k, nombre: f.nombre, esperando: f.esperando, ve: f.ve, exigencia: f.exigencia, minimo: minimo, examen_pide: MODELO_ALMA_APRUEBA_[f.exigencia], examinados: Object.keys(ex).length, recomendado: tres.length ? tres[0].modelo : null, primeros: tres,
      recomendado_conectado: con ? con.modelo : null, hoy: clave ? modeloAlmaFicha_(clave, f, p, datos, ahora, ex) : { modelo: hoy, puntaje: 'sin datos' }, descartados: e.fuera };
    var suyo = e.pasan.filter(function (x) { return x.modelo === clave; })[0], fuera = e.fuera.filter(function (x) { return x.modelo === clave; })[0];
    o.hoy.lugar = suyo ? e.pasan.indexOf(suyo) + 1 : fuera ? 'fuera: ' + fuera.por : 'fuera de la lista';
    o.comparado_con_hoy = typeof o.hoy.puntaje === 'number';
    if (tres.length && o.comparado_con_hoy) o.puntaje_contra_hoy = tres[0].puntaje - o.hoy.puntaje;
    if (!tres.length) o.motivo = 'Ninguno cumple la regla de datos y llega al mínimo con al menos 2 fuentes.';
    return o;
  });
}

/* ── Los datos ── una propiedad por fuente (MODELO_ALMA_<fuente>), solo con los modelos de la tabla de nombres ── */
function modeloAlmaDatos_() {
  var p = PropertiesService.getScriptProperties(), d = {};
  Object.keys(MODELO_ALMA_FUENTES_).concat('precios', 'examen').forEach(function (s) {   // examen: las notas del examen propio (examenpropio.js)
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
  if (fuente === 'precios') return ['entrada', 'salida', 'zdr_entrada', 'zdr_salida'];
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
    ok: true, nota: 'Solo recomienda: no cambia qué modelo contesta. Orden igual para todas las marcas: cumple la regla de datos, llega al mínimo, y de esos el más barato. ' +
      'El mínimo sale del grupo comparado y no está validado con casos propios. Las fuentes miden casi siempre al esfuerzo más alto; Alma usa el bajo. ' +
      'El costo por tarea es el que Arena midió en tareas de agente, al precio que Arena pagó; sin ese dato se calcula con su precio por token. Los precios son de lista o de terceros, no una factura. ' +
      'Si puntaje_contra_hoy es negativo, el recomendado ahorra pero puntúa menos que el de hoy. ' +
      'El examen propio (casos inventados de Spacio AM, al esfuerzo de Alma) saca al que lo hizo y no aprueba; el que no lo hizo sigue con lo de las fuentes.',
    regla_de_datos: { dias_maximos: MODELO_ALMA_DATOS_, rutas: MODELO_ALMA_RUTAS_ },
    fuentes: Object.keys(MODELO_ALMA_FUENTES_).map(function (s) {
      var x = MODELO_ALMA_FUENTES_[s], d = datos[s];
      return { fuente: s, nombre: x.nombre, enlace: x.enlace, licencia: x.licencia, peso: x.peso, publicada: d ? d.publicada : 'sin datos', leida: d ? d.leida : 'sin datos', vieja: d ? modeloAlmaVieja_(d, ahora) : false };
    }),
    precios_leidos: datos.precios ? datos.precios.leida : 'sin datos', funciones: modeloAlmaTabla_(datos, ahora)
  };
}
