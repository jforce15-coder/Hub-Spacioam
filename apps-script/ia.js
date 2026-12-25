/* ═══ LA ESCALERA DE LA IA (Juan, 3-dic-2026: «Hagamos la escalera») ═══════════════════════════════════════════════
   Antes cada llamada a Claude iba directo a api.anthropic.com y, si fallaba (Anthropic caído o saturado, se acabó el saldo,
   el límite de uso, la llave), Alma se quedaba sin cabeza. Ahora TODAS las llamadas de mensajes pasan por aquí
   (iaMensajes_) y van por LA TABLA DE RUTAS (IA_RUTAS_): una ruta es un modelo y el lugar donde corre. Juan, 23-dic-2026: «lo más
   neutrales posibles», con foco en protección de datos y en funcionalidad: si un modelo cumple y es más barato, Claude no tiene que ir primero.
     1. El orden lo pone iaRutas_, por función: las que pueden ver esos datos; de esas, primero las que llegan al mínimo; de esas, la más
        barata. Si una falla, la siguiente. Hoy eso da Claude directo y luego el mismo Claude por Google Cloud (Vertex AI, con la cuenta
        de servicio del cerebro: BQ_CUENTA y BQ_PROYECTO, cerebro.js), porque son las dos rutas ya probadas; se cambia en la tabla.
        Sin crédito cuenta como caída toda la cuenta que paga esa ruta, no solo su modelo (iaCuentaFuera_).
     2. Una consulta suelta de un administrador, sin nada de huéspedes, puede ir a las rutas abiertas solo a consultas, y si la que
        escribe no llega al mínimo la revisan los supervisores (cerebroabierto.js). Decisión 185 (docs/decisiones/185-rutas-de-la-ia-y-supervisores.md)
     3. Modo mínimo honesto: si nadie contesta, el chat no se queda mudo: Alma lo dice, guarda el pedido (IA_COLA) y lo
        termina sola cuando vuelve (iaColaRetomar, un disparador); el resultado llega a Pendientes como lo de segundo plano.
        Si ya había hecho algo, guarda el turno con sus resultados y sigue desde ahí (iaRetomaGuardar_; IA_RETOMA = 0 lo apaga).
     La Mac de IA local es una ruta más («mac-local», maclocal.js): solo consultas, apagada de fábrica (IA_MAC). Decisión 192 (docs/decisiones/192-peldano-de-la-mac.md)
     Gemini no entra (Juan, 3-dic-2026).
   El límite de uso de la cuenta de Claude (22-dic-2026: un 400 «You have reached your specified API usage limits. You will
   regain access on…»): sube de peldaño como el saldo, se anota una vez (IA_LIMITE, iaLimiteAnotar_) con su fecha de
   regreso, Juan recibe un solo aviso por episodio y la cola espera hasta esa fecha en vez de vencer a las 6 h.
   Interruptor: 3 fallos de la primera ruta en 5 min → 10 min directo a la siguiente (sin esperar el fallo cada vez).
   El peldaño: 1 = contestó la primera de su lista, 2 = otra, 3 = ninguna. Cuál contestó queda anotado: IA_ESCALERA_HOY (contadores del día y el último desvío) y el robot
   ia_escalera_estado; ia_escalera_probar prueba Claude por Google de verdad. Que nadie llame a api.anthropic.com/v1/messages
   por fuera de este archivo lo revisa .github/ia-escalera.js (corre en estandares.yml).
   Ajustes (Propiedades del script, todos opcionales): IA_VERTEX_REGION (global de fábrica), IA_VERTEX_MODELOS (JSON
   { «modelo de Claude»: «modelo en Vertex» } si alguno se llama distinto), IA_RESPALDO = 0 apaga Claude por Google e
   IA_ABIERTO = 1 enciende las rutas de modelos abiertos (apagadas de fábrica). */
var IA_URL_ = 'https://api.anthropic.com/v1/messages';
var IA_FALLOS_N_ = 3, IA_FALLOS_VENTANA_S_ = 300, IA_DESVIO_S_ = 600, IA_CAIDO_S_ = 600, IA_VERTEX_MAL_S_ = 1800;
var IA_VERTEX_VERSION_ = 'vertex-2023-10-16';
var IA_COLA_MAX_ = 25, IA_COLA_BYTES_ = 8500, IA_COLA_LIMITE_MIN_ = 180, IA_COLA_HORAS_ = 6, IA_COLA_ESPERA_MIN_ = 10, IA_COLA_POR_VEZ_ = 3;
var IA_SIN_CEREBRO_ = 'Ahora mismo mi inteligencia no responde: ni la principal ni la de respaldo. Guardé tu pedido y lo termino en cuanto vuelva; el resultado te llega al Centro de mando.';
var IA_SIN_CEREBRO_LLENA_ = 'Ahora mismo mi inteligencia no responde: ni la principal ni la de respaldo. Este pedido no lo pude guardar: pídemelo otra vez más tarde.';
var IA_SIN_CEREBRO_SUELTO_ = 'Ahora mismo mi inteligencia no responde: ni la principal ni la de respaldo. Este pedido no lo pude guardar completo (trae una foto, es muy largo o depende de lo que hablábamos): pídemelo otra vez, completo, más tarde.';
var IA_COLA_ACTUAL_ = '';   // corre un pedido de la cola: 'lee' o, cuando ya hizo algo, 'hizo' (iaColaActua_)
var IA_COLA_TOPE_MS_ = 180000;   // pasados 3 min no se empieza otro pedido: la ejecución dura como mucho 6
var IA_COLA_CORTE_MS_ = 31 * 60000;   // más que lo que puede durar cualquier ejecución: el pedido en curso ya no corre
/* Lo que dice mientras algo suyo espera en la cola: lo leerá al retomarlo (seguirDijoOtra_, retomar.js) y pregunta antes. */
var IA_ESPERA_MAS_ = ' Y de lo que ya tenía en espera: ya vi que me escribiste, así que antes de mandar o cambiar algo, te pregunto.';
var IA_ESPERA_SOLO_ = 'Ahora mismo mi inteligencia no responde: ni la principal ni la de respaldo. Esto que me dices lo tomo en cuenta para lo que ya tengo en espera: antes de mandar o cambiar algo, te pregunto. Si es un pedido nuevo, pídemelo completo más tarde.';
var IA_NO_PUDE_ = 'No pude procesarlo ahora. Intenta de nuevo en un momento.';
var IA_ULTIMO_ = null;   // { peldano, codigo, ruta, fallaron: [rutas] } de la última llamada de esta ejecución (lo leen el chat y el robot)

/* ── LAS RUTAS (una sola tabla) ── Mover, abrir o cerrar una ruta es cambiar su fila, con un PR; el código de abajo no nombra a ninguna.
   Decisión 185 (docs/decisiones/185-rutas-de-la-ia-y-supervisores.md)
   · habla: 'claude' (la API de Mensajes) o 'abierto' (la de OpenAI; iaAbiertoCuerpo_ traduce). corre: dónde. cuenta: quién la paga.
   · modelo: el nombre corto en CHICO_NUBE_MODELOS_; sin él, el que pide cada función (modeloDe_).
   · datos: qué puede ver, por la protección que tiene esa ruta y no por la marca. 'consulta' = consultas de administradores sin nada de
     huéspedes; 'todo' = también huéspedes, envíos y pagos. Una ruta nueva nace en 'consulta'; pasa a 'todo' solo cuando Juan la activa,
     después del examen, y lo dice en «activada» (sin eso no cuenta: iaRutaVe_).
   · examen: { función: puntaje de 0 a 100 en el examen propio }, con las funciones del Modelo Alma. Con puntaje, manda contra el mínimo
     de esa función, también para Claude. Sin él, solo cuenta como que llega la que ya hace hoy ese trabajo (probada).
   · precio: US$ por millón de tokens [entrada, salida]; sin él, el de precioIA_. ajuste: la propiedad que la apaga con 0;
     enciende: la que hay que poner en 1 para que cuente. busca_web: tiene la búsqueda web que lleva el turno completo del chat. */
var IA_RUTAS_ = [
  { id: 'claude-directo', habla: 'claude', corre: 'anthropic', cuenta: 'anthropic', datos: 'todo', activada: 'la de siempre', probada: true, busca_web: true },
  { id: 'claude-google', habla: 'claude', corre: 'google', cuenta: 'google', datos: 'todo', activada: 'Juan, 3-dic-2026', probada: true, busca_web: true, ajuste: 'IA_RESPALDO' },
  { id: 'deepseek-google', habla: 'abierto', corre: 'google', cuenta: 'google', modelo: 'deepseek', datos: 'consulta', precio: [0.3, 1.2], enciende: 'IA_ABIERTO' },
  { id: 'gemma-google', habla: 'abierto', corre: 'google', cuenta: 'google', modelo: 'gemma', datos: 'consulta', precio: [0.3, 1.2], enciende: 'IA_ABIERTO' },
  /* La Mac de IA local (maclocal.js): no paga por uso, solo consultas, apagada de fábrica. Decisión 192 (docs/decisiones/192-peldano-de-la-mac.md) */
  { id: 'mac-local', habla: 'abierto', corre: 'mac', cuenta: 'mac', modelo: 'mac', datos: 'consulta', precio: [0, 0], enciende: 'IA_MAC' }
];
var IA_RUTAS_PRUEBA_ = false;   // el robot prueba una ruta antes de encenderla (abiertoProbar_)
var IA_CUENTA_S_ = 600;   // cuánto se deja descansar una cuenta sin crédito antes de volver a probarla

/* ¿Puede ver esos datos? Todo lo que no diga 'consulta' se trata como si trajera huéspedes. */
function iaRutaVe_(r, datos) { return r.datos === 'todo' && !!r.activada || datos === 'consulta' && r.datos === 'consulta'; }
/* El mínimo de una función, de 0 a 100: lo que exige el Modelo Alma (modeloalma.js), dicho como puntaje (minimo), como la nota del examen
   propio que pide su exigencia (MODELO_ALMA_APRUEBA_: el examen se califica de 0 a 100 contra lo correcto, no contra el grupo) o, si no
   está, como parte del total (exigencia). null si no se sabe; entonces ningún examen alcanza. Decisión 193 (docs/decisiones/193-examen-propio.md) */
function iaMinimo_(funcion) {
  var F = typeof MODELO_ALMA_FUNCIONES_ !== 'undefined' && MODELO_ALMA_FUNCIONES_, f = (F && funcion && F[funcion]) || {};
  var A = typeof MODELO_ALMA_APRUEBA_ !== 'undefined' && MODELO_ALMA_APRUEBA_;
  var m = typeof f.minimo === 'number' ? f.minimo : A && typeof A[f.exigencia] === 'number' ? A[f.exigencia] : typeof MODELO_ALMA_EXIGENCIA_ !== 'undefined' ? MODELO_ALMA_EXIGENCIA_[f.exigencia] * 100 : null;
  return typeof m === 'number' && isFinite(m) ? m : null;
}
/* Lo que cuesta un modelo que tiene su precio en la tabla, o null (precioIA_, Código.js). */
function iaPrecioDe_(modelo) { var r = IA_RUTAS_.filter(function (x) { return x.precio && iaRutaModelo_(x) === modelo; })[0]; return r ? r.precio : null; }
function iaRutaAlcanza_(r, funcion) {
  var n = r.examen && funcion ? r.examen[funcion] : null, m = iaMinimo_(funcion);
  return typeof n === 'number' ? m !== null && n >= m : !!r.probada;
}
function iaRutaModelo_(r, modelo) { return r.corre === 'mac' ? MAC_TX_MODELO_ : r.modelo ? CHICO_NUBE_MODELOS_[r.modelo] : modelo; }
/* US$ por millón, con 3 de entrada por 1 de salida, como el Modelo Alma. */
function iaRutaCosto_(r, modelo) { var p = r.precio || (typeof precioIA_ === 'function' ? precioIA_(iaRutaModelo_(r, modelo)) : [0, 0]); return (3 * p[0] + p[1]) / 4; }
/* EL ORDEN: las que pueden ver esos datos; primero las que llegan al mínimo de la función; luego la más barata; si empatan, la tabla. */
function iaRutas_(funcion, datos, modelo) {
  var L = IA_RUTAS_.filter(function (r) { return iaRutaVe_(r, datos) && !(r.ajuste && iaAjuste_(r.ajuste) === '0') && (!r.enciende || IA_RUTAS_PRUEBA_ || iaAjuste_(r.enciende) === '1')
    && (r.corre !== 'mac' || typeof macTxViva_ === 'function' && macTxViva_()); });   // la Mac, solo despierta: nadie espera a una Mac dormida (Decisión 192)
  var varios = L.some(function (r) { return r.modelo !== L[0].modelo; });
  return L.map(function (r, i) { return { r: r, i: i, a: iaRutaAlcanza_(r, funcion) ? 0 : 1, c: varios ? iaRutaCosto_(r, modelo) : 0 }; })
    .sort(function (x, y) { return x.a - y.a || x.c - y.c || x.i - y.i; }).map(function (x) { return x.r; });
}
/* Las rutas de una llamada, en orden: solo las que sirven para lo que lleva. Con la búsqueda web (en el cuerpo, o con opc.web), las que la tienen;
   con opc.fijo, las que corren el modelo que se pide. */
function iaRutasDe_(cuerpo, opc) {
  var web = opc.web || (cuerpo.tools || []).some(function (t) { return t && /^web_search/.test(t.type || ''); });
  return iaRutas_(opc.funcion, opc.datos, cuerpo.model).filter(function (r) { return (!opc.fijo || !r.modelo) && (!web || r.busca_web); });
}
function iaAjuste_(k) { try { return PropertiesService.getScriptProperties().getProperty(k); } catch (e) { return null; } }
/* ¿La cuenta se quedó sin crédito? (no un límite por minuto, que es de un modelo y pasa solo). */
function iaSinCredito_(codigo, texto) {
  codigo = Number(codigo) || 0;
  return codigo === 402 || !!iaLimiteLeer_(codigo, texto) || (codigo === 400 || codigo === 403) && /credit balance|billing|saldo/i.test(String(texto || ''));
}
/* → true si esta respuesta dejó la cuenta fuera: descansan todas las rutas que paga. */
function iaCuentaFuera_(r, codigo, texto) {
  if (!iaSinCredito_(codigo, texto)) return false;
  var c = iaCache_(); if (c) c.put('ia_cuenta_' + r.cuenta, '1', IA_CUENTA_S_);
  return true;
}
function iaRutaEnPausa_(r) { var c = iaCache_(); return iaDesviado_(r.id) || !!(c && c.get('ia_cuenta_' + r.cuenta)); }
function iaRutaVolvio_(r) { var c = iaCache_(); if (c) { c.remove('ia_desvio_' + r.id); c.remove('ia_cuenta_' + r.cuenta); } }

/* ¿Este fallo del peldaño 1 se arregla subiendo al 2? Sí: sin red (0), la llave (401, 403), el límite (429), Anthropic
   caído o saturado (5xx, 529), el saldo (400 que habla de crédito o cobro) y el límite de uso de la cuenta (iaLimiteLeer_). No: un pedido mal armado (400, 404, 413):
   fallaría igual en Google. */
function iaCaeAlRespaldo_(codigo, texto) {
  codigo = Number(codigo) || 0;
  if (codigo === 0 || codigo === 401 || codigo === 403 || codigo === 408 || codigo === 429 || codigo === 529 || codigo >= 500) return true;
  return codigo === 400 && (/credit balance|billing|saldo/i.test(String(texto || '')) || !!iaLimiteLeer_(codigo, texto));
}

/* ── El límite de uso de la cuenta de Claude ── */
/* Pura: ¿esta respuesta dice que la cuenta llegó a su límite de uso? → { vuelve: ms (0 si no dice cuándo) } o null. */
function iaLimiteLeer_(codigo, texto) {
  if ([400, 403, 429].indexOf(Number(codigo)) < 0) return null;
  var t = String(texto || '');
  if (!/reached [^".]{0,40}usage limits?|regain access/i.test(t)) return null;
  var m = /regain access on (\d{4}-\d{2}-\d{2})(?: at (\d{2}:\d{2}))?/i.exec(t);
  return { vuelve: (m && Date.parse(m[1] + 'T' + (m[2] || '00:00') + ':00Z')) || 0 };
}
/* La marca: { desde, visto (la última vez que se anotó), vuelve, avisado, intento, fin (ya contestó) }. Sin fecha de regreso vale 6 h desde la última vez que se vio. */
function iaLimiteMarca_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('IA_LIMITE') || 'null'); } catch (e) { return null; } }
function iaLimiteActivo_() {
  var l = iaLimiteMarca_();
  return iaLimiteVivo_(l) ? l : null;
}
function iaLimiteVivo_(l) { var ahora = Date.now(); return !!l && !l.fin && (l.vuelve ? ahora < l.vuelve : ahora - l.visto < IA_COLA_HORAS_ * 3600000); }
/* Anota el límite que vio el Hub (el de Claudio en GitHub va aparte: claudioLimiteAnotar_, claudiodonde.js). Un aviso por
   episodio, y el mismo «vuelve» es el mismo episodio aunque en medio haya contestado: se aparta dentro del candado antes de
   mandarlo y, si no quedó puesto, se intenta otra vez a los 10 min. Corre dentro de una respuesta: el candado se espera 300 ms. */
function iaLimiteAnotar_(vuelve) {
  try {
    var p = PropertiesService.getScriptProperties(), ahora = Date.now(), toca = false;
    var falta = function (l) { return !l.avisado && ahora - (l.intento || 0) > 600000; };
    var igual = function (l) { return l && !l.fin && (l.vuelve === vuelve || (!vuelve && l.vuelve > ahora)) && (l.vuelve || ahora - l.visto < 3600000) && !falta(l); };
    if (igual(iaLimiteMarca_())) return;
    var soltar = candadoTomar_(300); if (!soltar) return;   // la próxima llamada lo anota
    try {
      var l = iaLimiteMarca_(); if (igual(l)) return;
      if (!vuelve && l && l.vuelve > ahora) vuelve = l.vuelve;   // este mensaje no trajo la fecha: vale la que ya se sabía
      if (!l || (l.vuelve ? vuelve !== l.vuelve : ahora - l.visto > 864e5)) l = { desde: ahora };   // un episodio nuevo
      delete l.fin; l.vuelve = vuelve; l.visto = ahora; toca = falta(l); if (toca) { l.avisado = true; l.intento = ahora; }
      p.setProperty('IA_LIMITE', JSON.stringify(l));
    } finally { soltar(); }
    if (!toca || iaLimiteAvisar_(l)) return;
    var x = iaLimiteMarca_(); if (x) { x.avisado = false; p.setProperty('IA_LIMITE', JSON.stringify(x)); }
  } catch (e) { console.error('iaLimiteAnotar_: ' + e); }
}
/* El aviso a Juan: texto fijo (avisotexto.js), sin IA. → true si quedó puesto. */
function iaLimiteAvisar_(l) {
  try {
    var adm = agPrincipal_(); if (!adm) return false;
    return avisoPonerPuesto_(adm, 'ia_limite', { desde: iaLimiteFecha_(l.desde), vuelve: l.vuelve ? iaLimiteFecha_(l.vuelve) : '' }, 'ialimite' + l.desde, { nivel: 2 }).puesto;
  } catch (e) { console.error('iaLimiteAvisar_: ' + e); return false; }
}
function iaLimiteFecha_(ms) {   // «31 de diciembre a las 18:00», hora de Guatemala
  var f = Utilities.formatDate(new Date(ms), 'America/Guatemala', 'yyyy-MM-dd HH:mm');
  return Number(f.slice(8, 10)) + ' de ' + CALENDARIO_MESES_[Number(f.slice(5, 7)) - 1] + ' a las ' + f.slice(11, 16);
}
/* Claude directo volvió a contestar: se acabó el episodio y la cola sale ya. t0: cuándo salió esa llamada; una que salió antes
   de ver el límite no dice nada de ahora. */
function iaLimiteFin_(t0) {
  try {
    var p = PropertiesService.getScriptProperties(), l = iaLimiteMarca_(); if (!l || l.fin || t0 <= l.visto) return;
    l.fin = Date.now(); p.setProperty('IA_LIMITE', JSON.stringify(l));
    if (JSON.parse(p.getProperty('IA_COLA') || '[]').length) iaColaProgramar_(1);
  } catch (e) { console.error('iaLimiteFin_: ' + e); }
}
function iaCache_() { try { return CacheService.getScriptCache(); } catch (e) { return null; } }
/* ruta: la primera de la tabla de fábrica. */
function iaDesviado_(ruta) { var c = iaCache_(); return !!(c && c.get('ia_desvio_' + (ruta || IA_RUTAS_[0].id))); }
function iaCaido_() { var c = iaCache_(); return !!(c && c.get('ia_caido')); }
function iaRespaldoPrendido_() { try { return PropertiesService.getScriptProperties().getProperty('IA_RESPALDO') !== '0'; } catch (e) { return true; } }

/* Un fallo de la ruta que iba primero: a la tercera en 5 min se prende su desvío (10 min directo a la siguiente). */
function iaFalloAnotar_(codigo, ruta) {
  var c = iaCache_(); if (!c) return;
  var ahora = Date.now(), l = []; try { l = JSON.parse(c.get('ia_fallos_' + ruta) || '[]'); } catch (e) {}
  l = l.filter(function (t) { return ahora - t < IA_FALLOS_VENTANA_S_ * 1000; }); l.push(ahora);
  c.put('ia_fallos_' + ruta, JSON.stringify(l.slice(-10)), IA_FALLOS_VENTANA_S_);
  if (l.length >= IA_FALLOS_N_ && !iaDesviado_(ruta)) {
    c.put('ia_desvio_' + ruta, String(ahora + IA_DESVIO_S_ * 1000), IA_DESVIO_S_);
    iaHoy_(function (h) { h.desvios++; h.ultimo_desvio = { t: new Date(ahora).toISOString(), codigo: Number(codigo) || 0, ruta: ruta }; });
    console.log('Escalera de la IA: ' + l.length + ' fallos de ' + ruta + ' en 5 min (' + codigo + '): 10 min por la siguiente ruta');
  }
}

/* Los contadores del día (IA_ESCALERA_HOY): cuántas veces contestó cada peldaño fuera de lo normal. Sin textos. */
function iaHoy_(fn) {
  try {
    var p = PropertiesService.getScriptProperties(), hoy = Utilities.formatDate(new Date(), 'Europe/Madrid', 'yyyy-MM-dd'), h = null;
    try { h = JSON.parse(p.getProperty('IA_ESCALERA_HOY') || 'null'); } catch (e) {}
    if (!h || h.dia !== hoy) h = { dia: hoy, directo_mal: 0, respaldo_ok: 0, respaldo_mal: 0, desvios: 0, sin_cerebro: 0, encolados: 0, ultimo_desvio: (h && h.ultimo_desvio) || null };
    if (fn) { fn(h); p.setProperty('IA_ESCALERA_HOY', JSON.stringify(h)); }
    return h;
  } catch (e) { return null; }
}

/* La configuración del peldaño 2 (la del cerebro) o null si falta algo o está apagado. */
function iaVertexConfig_() {
  if (!iaRespaldoPrendido_() || typeof cerConfig_ !== 'function') return null;
  var c = null; try { c = cerConfig_(); } catch (e) { return null; }
  if (!c) return null;
  var reg = String(PropertiesService.getScriptProperties().getProperty('IA_VERTEX_REGION') || 'global').trim();
  c.iaRegion = /^(global|[a-z]+-[a-z]+\d)$/.test(reg) ? reg : 'global';
  return c;
}
/* El nombre del modelo en Vertex: el mismo de Claude; los que llevan fecha la separan con @ (claude-haiku-4-5@20251001).
   IA_VERTEX_MODELOS cambia cualquiera sin tocar el código. */
function iaModeloVertex_(m) {
  m = String(m || '');
  var mapa = {}; try { mapa = JSON.parse(PropertiesService.getScriptProperties().getProperty('IA_VERTEX_MODELOS') || '{}') || {}; } catch (e) {}
  if (typeof mapa[m] === 'string' && /^[a-z0-9.@-]{3,80}$/.test(mapa[m])) return mapa[m];
  return m.replace(/-(\d{8})$/, '@$1');
}
function iaUrlVertex_(c, modelo) {
  var host = c.iaRegion === 'global' ? 'aiplatform.googleapis.com' : c.iaRegion + '-aiplatform.googleapis.com';
  return 'https://' + host + '/v1/projects/' + c.proyecto + '/locations/' + c.iaRegion + '/publishers/anthropic/models/' + iaModeloVertex_(modelo) + ':rawPredict';
}
/* El cuerpo para Vertex: sin model (va en la URL), con anthropic_version, sin fallbacks (no existen ahí); de las
   herramientas del servidor, la búsqueda web va en su versión básica y lo que Vertex no tiene (web_fetch, code_execution)
   se quita. Todo lo demás (system, caché, herramientas propias, effort, formato JSON) es igual. */
function iaCuerpoVertex_(cuerpo) {
  var c = JSON.parse(JSON.stringify(cuerpo || {}));
  delete c.model; delete c.fallbacks; c.anthropic_version = IA_VERTEX_VERSION_;
  if (Array.isArray(c.tools)) {
    c.tools = (typeof agHerrCompletas_ === 'function' ? agHerrCompletas_(c.tools) : c.tools).filter(function (t) { return !(t && t.type && /^(web_fetch|code_execution)/.test(t.type)); })   // sin el buscador de herramientas ni defer_loading (#1222)
      .map(function (t) { return t && t.type && /^web_search_/.test(t.type) ? Object.assign({}, t, { type: 'web_search_20250305' }) : t; });
    if (!c.tools.length) { delete c.tools; delete c.tool_choice; }
  }
  if (Array.isArray(c.messages) && typeof agSinBuscaHerr_ === 'function') c.messages = agSinBuscaHerr_(c.messages);   // los bloques del buscador no existen en Vertex
  return c;
}
/* Lo que devuelve la escalera: lo mismo que lee el código de siempre (getResponseCode, getContentText), más el peldaño. */
function iaRespuesta_(codigo, texto, peldano, ruta, fallaron, modelo) {
  IA_ULTIMO_ = { peldano: peldano, codigo: codigo, ruta: ruta || '', fallaron: fallaron || [] };
  return { peldano: peldano, ruta: ruta || '', modelo: modelo, getResponseCode: function () { return codigo; }, getContentText: function () { return texto; } };
}
function iaErrorCupo_(e) {
  var m = String((e && e.message) || e || '');
  return (typeof CUPO_RESERVA_ERROR_ !== 'undefined' && m === CUPO_RESERVA_ERROR_) || (typeof CUPO_RESERVA_VOZ_ERROR_ !== 'undefined' && m === CUPO_RESERVA_VOZ_ERROR_)
    || (typeof CUPO_RESERVA_HUESPEDES_ERROR_ !== 'undefined' && m === CUPO_RESERVA_HUESPEDES_ERROR_);   // las tres reservas (cupo.js, cupodonde.js)
  /* Decisión 133 (docs/decisiones/133-reserva-de-huespedes-y-fondo-en-github.md) */
}

/* La petición de una ruta, o null si no está configurada o si ese pedido no se puede traducir. cuerpo: el de la API de Claude. */
function iaPeticion_(r, cuerpo, opc) {
  opc = opc || {};
  var pet = function (url, h, x) { return { url: url, method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: h, payload: JSON.stringify(x) }; };
  if (r.corre === 'anthropic') {
    var h = { 'x-api-key': PropertiesService.getScriptProperties().getProperty('ANTHROPIC_KEY'), 'anthropic-version': '2023-06-01' };
    if (opc.beta) h['anthropic-beta'] = opc.beta;
    return pet(IA_URL_, h, cuerpo);
  }
  if (r.habla === 'claude') {
    var cv = iaVertexConfig_(); if (!cv) return null;
    var hv = { Authorization: 'Bearer ' + cerToken_(cv) }, beta = String(opc.beta || '').split(',').filter(function (b) { return b && !/server-side-fallback/.test(b); }).join(',');
    if (beta) hv['anthropic-beta'] = beta;
    return pet(iaUrlVertex_(cv, cuerpo.model), hv, iaCuerpoVertex_(cuerpo));
  }
  if (r.corre === 'mac') return null;   // la Mac no se llama: ella pregunta (macTxPedir_, maclocal.js)
  var c = null; try { c = cerConfig_(); } catch (e) {}
  var x = c && iaAbiertoCuerpo_(cuerpo, iaRutaModelo_(r)); if (!x) return null;
  return pet(chicoNubeUrl_(c, chicoNubeRegion_()), { Authorization: 'Bearer ' + cerToken_(c) }, x);
}
/* Lo que contestó una ruta, siempre con la forma de la API de Claude. → { codigo, texto } */
function iaLeer_(r, resp) {
  var o = { codigo: resp.getResponseCode(), texto: resp.getContentText() };
  return r.habla === 'abierto' && o.codigo === 200 ? iaAbiertoRespuesta_(o.texto, iaRutaModelo_(r)) : o;
}
function iaTextoDe_(c) { return typeof c === 'string' ? c : (c || []).filter(function (b) { return b && b.type === 'text'; }).map(function (b) { return b.text; }).join('\n'); }
/* El cuerpo de Claude, para un modelo abierto. null si trae algo que no se puede pasar (una foto, un documento, una herramienta del
   servidor, una forma de salida): esa ruta no sirve para ese pedido. El system va dentro del primer mensaje: con herramientas, Google
   avisa que DeepSeek rinde peor si va aparte. */
function iaAbiertoCuerpo_(cuerpo, modelo) {
  var msgs = [], sirve = !(cuerpo.output_config && cuerpo.output_config.format), sys = iaTextoDe_(cuerpo.system);
  (cuerpo.messages || []).forEach(function (m) {
    var B = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content || [], usos = [], texto = iaTextoDe_(B);
    B.forEach(function (b) {
      if (b.type === 'tool_use') usos.push({ id: b.id, type: 'function', function: { name: b.name, arguments: JSON.stringify(b.input || {}) } });
      else if (b.type === 'tool_result') {
        if (Array.isArray(b.content) && b.content.some(function (x) { return x.type !== 'text'; })) sirve = false;
        msgs.push({ role: 'tool', tool_call_id: b.tool_use_id, content: iaTextoDe_(b.content) });
      } else if (!/^(text|thinking|redacted_thinking)$/.test(b.type)) sirve = false;
    });
    if (usos.length) msgs.push({ role: 'assistant', content: texto, tool_calls: usos }); else if (texto) msgs.push({ role: m.role, content: texto });
  });
  var T = typeof agHerrCompletas_ === 'function' ? agHerrCompletas_(cuerpo.tools) : cuerpo.tools || [];
  if (!sirve || T.some(function (t) { return !t.input_schema; })) return null;
  if (sys) { if (msgs[0] && msgs[0].role === 'user') msgs[0].content = sys + '\n\n' + msgs[0].content; else msgs.unshift({ role: 'user', content: sys }); }
  var x = { model: modelo, max_tokens: cuerpo.max_tokens, temperature: typeof cuerpo.temperature === 'number' ? cuerpo.temperature : 0.2, messages: msgs, chat_template_kwargs: { enable_thinking: false, thinking: false } };
  if (T.length) x.tools = T.map(function (t) { return { type: 'function', function: { name: t.name, description: t.description, parameters: t.input_schema } }; });
  var e = cuerpo.tool_choice; if (T.length && e) x.tool_choice = e.type === 'tool' ? { type: 'function', function: { name: e.name } } : e.type === 'any' ? 'required' : e.type;
  return x;
}
/* Y de vuelta. Una respuesta sin mensaje, o con una herramienta a medio escribir, cuenta como fallo: sigue la próxima ruta. */
function iaAbiertoRespuesta_(texto, modelo) {
  try {
    var j = JSON.parse(texto), c = j.choices[0], u = j.usage || {}, t = String(c.message.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    var usos = (c.message.tool_calls || []).map(function (x) {
      var inp = JSON.parse(x.function.arguments || '{}'); if (!inp || typeof inp !== 'object') throw new Error('entrada');
      return { type: 'tool_use', id: x.id, name: x.function.name, input: inp };
    });
    if (!t && !usos.length) throw new Error('vacía');
    return { codigo: 200, texto: JSON.stringify({ type: 'message', role: 'assistant', model: modelo, content: (t ? [{ type: 'text', text: t }] : []).concat(usos),
      stop_reason: usos.length ? 'tool_use' : c.finish_reason === 'length' ? 'max_tokens' : 'end_turn', usage: { input_tokens: Number(u.prompt_tokens) || 0, output_tokens: Number(u.completion_tokens) || 0 } }) };
  } catch (e) { return { codigo: 502, texto: JSON.stringify({ error: { message: 'El modelo abierto no contestó algo que se pueda usar.' } }) }; }
}

/* Claude directo. → { codigo, texto } (codigo 0 = sin red). La reserva del cupo no es un fallo de la ruta: se lanza como antes. */
function iaDirecto_(cuerpo, opc) {
  var t0 = Date.now();
  var out = iaPedir_({ id: 'claude-directo', habla: 'claude', corre: 'anthropic' }, cuerpo, opc), lim = iaLimiteLeer_(out.codigo, out.texto);
  if (lim) iaLimiteAnotar_(lim.vuelve); else if (out.codigo === 200) iaLimiteFin_(t0);
  return out;
}
function iaPedir_(r, cuerpo, opc) {
  if (r.corre === 'mac') return macTxPedir_(r, cuerpo);
  var x = iaPeticion_(r, cuerpo, opc); if (!x) return null;
  try { return iaLeer_(r, uf_(x.url, x, opc.canal || (r.corre === 'anthropic' ? undefined : cupoCanalDe_(IA_URL_)))); }
  catch (e) { if (iaErrorCupo_(e)) throw e; return { codigo: 0, texto: JSON.stringify({ error: { message: r.id + ' no respondió: ' + String(e).slice(0, 160) } }) }; }
}
/* Contar tokens con el contador de la API (count_tokens: gratis, no responde nada; dialecto.js). Solo Claude directo: no
   es una respuesta, no sube la escalera. → el número de tokens de entrada, o -1 si no se pudo. */
function iaContarTokens_(cuerpo) {
  var h = { 'x-api-key': PropertiesService.getScriptProperties().getProperty('ANTHROPIC_KEY'), 'anthropic-version': '2023-06-01' };
  try {
    var r = uf_(IA_URL_ + '/count_tokens', { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: h, payload: JSON.stringify(cuerpo) });
    if (r.getResponseCode() !== 200) { console.error('count_tokens ' + r.getResponseCode() + ': ' + String(r.getContentText()).slice(0, 200)); return -1; }
    return Number((JSON.parse(r.getContentText()) || {}).input_tokens) || 0;
  } catch (e) { if (iaErrorCupo_(e)) throw e; return -1; }
}
/* Claude por Google. → { codigo, texto }, o null sin configurar. 403 o 404 (Claude no activado en el proyecto, sin permiso): 30 min sin intentarlo. */
function iaVertex_(cuerpo, opc) {
  var vc = iaCache_();
  if (vc && vc.get('ia_vertex_mal') && !opc.forzar) return iaVertexConfig_() && { codigo: 503, texto: JSON.stringify({ error: { message: 'El respaldo de Google no está disponible: ' + vc.get('ia_vertex_mal') } }) };
  var o = iaPedir_({ id: 'claude-google', habla: 'claude', corre: 'google' }, cuerpo, opc);
  if (o && (o.codigo === 403 || o.codigo === 404) && vc) vc.put('ia_vertex_mal', o.codigo + ' ' + String(o.texto).replace(/\s+/g, ' ').slice(0, 140), IA_VERTEX_MAL_S_);
  return o;
}

/* ── Nunca un texto vacío a la API (Juan, 8-dic-2026, «Alma no me contestó») ──
   Un bloque de texto vacío o de solo espacios en la conversación (una nota de voz sin transcripción, un mensaje solo con
   foto, una respuesta vacía del modelo guardada en el historial) hacía que la API contestara «400 text content blocks must
   be non-empty» y, como el bloque seguía ahí, fallaba también cada llamada siguiente. Todas las llamadas a Claude pasan por
   iaMensajes_: aquí se quitan esos bloques una sola vez, para todos. Un mensaje que queda sin nada lleva «…»; el resultado
   vacío de una herramienta, «(sin resultado)»; el turno final vacío del asistente (relleno) se quita. Check:
   .github/alma-no-calla.js. */
var IA_VACIO_ = '…', IA_SIN_RESULTADO_ = '(sin resultado)';
function iaMsgsLimpios_(messages) {
  if (!Array.isArray(messages)) return messages;
  var vacio = function (t) { return !String(t == null ? '' : t).trim(); }, cambio = false;
  /* → el mismo contenido si no tenía nada vacío; uno nuevo sin los textos vacíos; null si quedó vacío. */
  var limpiar = function (c) {
    if (typeof c === 'string') return vacio(c) ? null : c;
    if (!Array.isArray(c)) return c;
    var out = [], toco = false;
    c.forEach(function (b) {
      if (!b || typeof b !== 'object') { toco = true; return; }
      if (b.type === 'text' && vacio(b.text)) { toco = true; return; }
      if (b.type === 'tool_result' && b.content != null) {
        var cr = limpiar(b.content);
        if (cr !== b.content) { toco = true; out.push(Object.assign({}, b, { content: cr == null ? IA_SIN_RESULTADO_ : cr })); return; }
      }
      out.push(b);
    });
    return !toco ? c : out.length ? out : null;
  };
  var res = [];
  messages.forEach(function (m, i) {
    if (!m || m.content == null) { res.push(m); return; }
    var c = limpiar(m.content);
    if (c === m.content) { res.push(m); return; }
    cambio = true;
    if (c == null && m.role === 'assistant' && i === messages.length - 1) return;   // el relleno final vacío: fuera
    res.push({ role: m.role, content: c == null ? IA_VACIO_ : c });
  });
  if (cambio) console.warn('iaMsgsLimpios_: quité textos vacíos de la conversación');
  return cambio ? res : messages;
}

/* ── La escalera ── cuerpo: el de la API de Claude (con model). opc: { beta, canal }.
   Devuelve un objeto con getResponseCode/getContentText (como UrlFetchApp) y .peldano (1, 2 o 3 = ninguno contestó). */
/* Lo que sale a la IA, limpio: nunca un texto vacío (iaMsgsLimpios_) y nada secreto (secretos.js). Lo usan iaMensajes_ y
   iaMensajesVarios_, así las dos puertas limpian igual. */
function iaCuerpoLimpio_(cuerpo) {
  if (cuerpo && Array.isArray(cuerpo.messages)) { var mL = iaMsgsLimpios_(cuerpo.messages); if (mL !== cuerpo.messages) cuerpo = Object.assign({}, cuerpo, { messages: mL }); }   // nunca un texto vacío (iaMsgsLimpios_)
  /* Nada secreto sale a la IA (secretos.js). Decisión 081 (docs/decisiones/081-lo-de-ultron.md): llaves, JWT, tarjetas y códigos de verificación, tachados. */
  if (cuerpo && typeof secretosMensajes_ === 'function') {
    var mS = secretosMensajes_(cuerpo.messages), sS = secretosContenido_(cuerpo.system);
    if (mS !== cuerpo.messages || sS !== cuerpo.system) cuerpo = Object.assign({}, cuerpo, { messages: mS, system: sS });
  }
  return cuerpo;
}
/* ── El modelo de siempre se retiró ── Claude contesta 404 «model: …» y todo lo que lo usa se quedaba mudo. El mismo pedido va con su
   equivalente (MODELO_NUEVO_MAPA_, modelonuevo.js: la única lista) y con el cuerpo que ese acepta, y Juan recibe un solo aviso por
   modelo. Cambia quién escribe, no el proceso: la respuesta a un huésped sigue pasando por verificar_.
   Decisión 184 (docs/decisiones/184-modelo-retirado.md) */
var IA_RETIRADOS_ = {};   // los que ya dijeron que no en esta ejecución: van directo al equivalente
function iaRetirado_(codigo, texto, modelo) {
  if (Number(codigo) !== 404 || typeof modeloEquivale_ !== 'function') return '';
  var t = String(texto || '');
  return /not_found_error/.test(t) && (t.indexOf(String(modelo)) >= 0 || /\bmodel\b/i.test(t)) ? modeloEquivale_(modelo) : '';
}
function iaConEquivalente_(cuerpo, opc, nuevo) {
  var viejo = cuerpo.model, r = iaMensajes_(cuerpoNuevo_(Object.assign({}, cuerpo, { model: nuevo }), true), opc);
  r.modelo = nuevo;   // el que de verdad contestó (IA_USO)
  if (r.getResponseCode() === 200) { IA_RETIRADOS_[viejo] = nuevo; iaRetiradoAvisar_(viejo, nuevo); }
  return r;
}
/* Una vez por modelo (IA_MODELO_RETIRADO): se aparta dentro del candado y, si el aviso no quedó puesto, se intenta a los 10 min. */
function iaRetiradoAvisar_(viejo, nuevo) {
  try {
    var p = PropertiesService.getScriptProperties(), ahora = Date.now(), leer = function () { try { return JSON.parse(p.getProperty('IA_MODELO_RETIRADO') || '{}') || {}; } catch (e) { return {}; } };
    var ya = function (l) { return l[viejo] && (l[viejo].avisado || ahora - l[viejo].t < 600000); };
    if (ya(leer())) return;
    var soltar = candadoTomar_(300); if (!soltar) return;   // corre dentro de una respuesta: lo avisa la próxima
    try { var l = leer(); if (ya(l)) return; l[viejo] = { t: ahora }; p.setProperty('IA_MODELO_RETIRADO', JSON.stringify(l)); } finally { soltar(); }
    var adm = agPrincipal_(); if (!adm || !avisoPonerPuesto_(adm, 'ia_modelo_retirado', { viejo: viejo, nuevo: nuevo }, 'iaretirado' + viejo, { nivel: 2 }).puesto) return;
    l = leer(); l[viejo] = { t: ahora, avisado: true }; p.setProperty('IA_MODELO_RETIRADO', JSON.stringify(l));
  } catch (e) { console.error('iaRetiradoAvisar_: ' + e); }
}
/* opc.funcion (una del Modelo Alma; toda llamada la dice, hay un check) y opc.datos ('consulta' o 'todo') deciden las rutas; quien no dice los
   datos va como si trajera huéspedes. opc.fijo: mide ese modelo y no otro, así que solo valen las rutas que corren el que se pide. */
function iaMensajes_(cuerpo, opc) {
  opc = opc || {};
  cuerpo = iaCuerpoLimpio_(cuerpo);
  if (cuerpo && IA_RETIRADOS_[cuerpo.model]) return iaConEquivalente_(cuerpo, opc, IA_RETIRADOS_[cuerpo.model]);
  var L = iaRutasDe_(cuerpo, opc), pausa = L.filter(iaRutaEnPausa_), vivas = L.filter(function (r) { return pausa.indexOf(r) < 0; });
  var orden = vivas.concat(pausa), sinCuenta = {}, fallaron = [], malo = null;   // las que estaban en pausa, al final: pueden haber vuelto
  for (var i = 0; i < orden.length; i++) {
    var r = orden[i]; if (sinCuenta[r.cuenta]) { fallaron.push(r.id); continue; }
    var x = r.corre === 'anthropic' ? iaDirecto_(cuerpo, opc) : r.habla === 'claude' ? iaVertex_(cuerpo, opc) : iaPedir_(r, cuerpo, opc);
    if (!x) continue;   // sin configurar, o ese pedido no se le puede pasar
    var eq = r.corre === 'anthropic' ? iaRetirado_(x.codigo, x.texto, cuerpo.model) : ''; if (eq) return iaConEquivalente_(cuerpo, opc, eq);
    if (x.codigo === 200) {
      if (pausa.indexOf(r) >= 0) iaRutaVolvio_(r);
      if (r !== L[0]) iaHoy_(function (h) { h.respaldo_ok++; });
      return iaRespuesta_(200, x.texto, r === L[0] ? 1 : 2, r.id, [], iaRutaModelo_(r, cuerpo.model));   // modelo: el que de verdad contestó (IA_USO)
    }
    /* El pedido está escrito para la API de Claude: si ella dice que está mal armado, lo está, y otra ruta no lo arregla. */
    if (r.corre === 'anthropic' && !iaCaeAlRespaldo_(x.codigo, x.texto)) return iaRespuesta_(x.codigo, x.texto, r === L[0] ? 1 : 2, r.id);
    fallaron.push(r.id); if (!malo || r.corre === 'anthropic') malo = x;   // el error que se devuelve: el de la API para la que está escrito
    if (iaCuentaFuera_(r, x.codigo, x.texto)) sinCuenta[r.cuenta] = true;
    if (r === vivas[0]) iaFalloAnotar_(x.codigo, r.id);
    iaHoy_(function (h) { h[r === L[0] ? 'directo_mal' : 'respaldo_mal']++; });
    console.error('Escalera de la IA: ' + r.id + ' ' + x.codigo + ': ' + String(x.texto).slice(0, 200));
  }
  var cc = iaCache_(); if (cc) cc.put('ia_caido', '1', IA_CAIDO_S_);
  iaHoy_(function (h) { h.sin_cerebro++; });
  return iaRespuesta_((malo && malo.codigo) || 503, malo ? malo.texto : '{}', 3, '', fallaron);
}

/* Varios pedidos a la vez (el Consejo de expertos, consejo.js; Decisión 114 (docs/decisiones/114-consejo-de-expertos.md)): la primera ruta va en
   paralelo (fetchAll, una sola espera para todos); el que no sale bien y debe subir sube solo, por la escalera de siempre (iaMensajes_).
   Con esa ruta en pausa o con un solo pedido, cada uno va por iaMensajes_. → un arreglo de respuestas como las de iaMensajes_, en el mismo orden. */
function iaMensajesVarios_(cuerpos, opc) {
  opc = opc || {};
  var L = (cuerpos || []).map(iaCuerpoLimpio_), solo = function (c) { return iaMensajes_(c, opc); };
  var ruta = L.length > 1 ? iaRutasDe_(L[0], opc)[0] : null; if (!ruta || iaRutaEnPausa_(ruta)) return L.map(solo);
  var P = L.map(function (c) { return iaPeticion_(ruta, c, opc); }); if (P.some(function (x) { return !x; })) return L.map(solo);
  var rs = null; try { rs = ufAll_(P, opc.canal); } catch (e) { if (iaErrorCupo_(e)) throw e; rs = null; }
  return L.map(function (c, i) {
    var x = rs && rs[i] ? iaLeer_(ruta, rs[i]) : null;
    if (!x || iaRetirado_(x.codigo, x.texto, c.model)) return solo(c);   // el modelo se retiró: con su equivalente
    if (x.codigo === 200 || (ruta.corre === 'anthropic' && !iaCaeAlRespaldo_(x.codigo, x.texto))) return iaRespuesta_(x.codigo, x.texto, 1, ruta.id, [], iaRutaModelo_(ruta, c.model));
    iaFalloAnotar_(x.codigo, ruta.id); iaCuentaFuera_(ruta, x.codigo, x.texto); iaHoy_(function (h) { h.directo_mal++; });
    return solo(c);
  });
}

/* ── Peldaño 3: la cola ── Un pedido del chat (o de la voz) que no pudo contestar ningún peldaño. Se guarda sin la
   conversación: solo quién, qué pidió y por dónde. → true si quedó en la cola. Llena, dice que no: nunca suelta en silencio
   uno que ya prometió. */
/* Ninguna IA contestó esta vuelta (opAgenteBucle_, en cualquier canal). → lo que se le dice a Juan; ctx.sinCerebro queda en
   'cola' (guardado), 'nada' (no se hizo nada y no se guardó) o 'hecho' (algo ya se hizo y no se pudo guardar dónde iba: el pedido
   solo no se guarda nunca, para no hacerlo dos veces). est: { system, herr } del turno, para seguirlo donde quedó. Con la guardia
   de envíos: se guardan las palabras de Juan de ese turno, no lo que escribió la voz. */
function iaSinCerebro_(adm, ctx, msgs, est) {
  /* Antes de la cola, el cerebro de respaldo (cerebroabierto.js): si pasa sus revisiones, esa es la respuesta; si solo se pudo comprobar
     una parte, va esa parte y el pedido entero espera igual. Decisión 185 (docs/decisiones/185-rutas-de-la-ia-y-supervisores.md) */
  var ab = typeof abiertoTurno_ === 'function' ? abiertoTurno_(adm, ctx, msgs) : { estado: 'no' };
  if (ab.estado === 'pasa') { ctx.abierto = true; return ab.texto; }
  return (ab.estado === 'parcial' ? ab.texto + '\n\n' : '') + iaALaCola_(adm, ctx, msgs, est);
}
function iaALaCola_(adm, ctx, msgs, est) {
  var hechas = ctx.hechas || [];
  if (hechas.length || !iaTurnoSoloLeyo_(msgs)) {
    if (iaRetomaGuardar_(adm, ctx, msgs, est)) { ctx.sinCerebro = 'cola'; return iaRetomaTexto_(hechas); }
    ctx.sinCerebro = 'hecho'; return iaHechoTexto_(hechas);
  }
  ctx.sinCerebro = 'nada';
  if (IA_COLA_ACTUAL_ || !IA_ULTIMO_ || IA_ULTIMO_.peldano !== 3) return IA_NO_PUDE_;
  if (AGENTE_PERMITIDAS_) return IA_SIN_CEREBRO_LLENA_;   // un turno con herramientas limitadas: la cola corre con todas
  var canal = AGENTE_CANAL_, fondo = !!ENVIO_FONDO_, voz = vozIdMarca_(adm, canal);
  var dicho = !fondo && canal !== 'llamada' && ENVIO_TURNO_ ? ENVIO_TURNO_ : AGENTE_TEXTO_;   // en la voz, el pedido que armó ella
  var suyo = !fondo && canal !== 'segundo_plano' && canal !== PARA_ALMA_CANAL_, otro = function (x) { return envioSinMarca_(x.pedido) !== envioSinMarca_(AGENTE_TEXTO_); };   // Decisión 183 (docs/decisiones/183-retoma-donde-quedo.md)
  var medias = suyo && iaColaEsperan_(adm.email).some(otro), espera = medias || suyo && iaColaLeer_().some(function (x) { return x.email === adm.email && otro(x); });
  if (SEGUIR_TURNO_ || AGENTE_TEXTO_.length > IA_PEDIDO_MAX_ || iaTraeAdjunto_(msgs) || iaPedidoSuelto_(dicho, fondo || canal === 'segundo_plano' ? '' : iaUltimaDeAlma_(msgs))) return espera ? IA_ESPERA_SOLO_ : IA_SIN_CEREBRO_SUELTO_;
  if (voz && vozIdUltimaOtra_(adm)) return IA_SIN_CEREBRO_LLENA_;   // pudo pedirlo otra voz, y esa huella dura 10 min. Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md)
  if (!iaColaPoner_(adm, AGENTE_TEXTO_, canal, { juan: iaJuanTurno_(), voz: voz, privado: !!ctx.privado })) return medias ? IA_ESPERA_SOLO_ : IA_SIN_CEREBRO_LLENA_;
  ctx.sinCerebro = 'cola'; return IA_SIN_CEREBRO_ + (espera ? IA_ESPERA_MAS_ : '');
}
/* Las palabras de Juan de este turno, para la guardia de envíos cuando se haga después. */
function iaJuanTurno_() {
  return ENVIO_FONDO_ ? ENVIO_TURNO_ : AGENTE_CANAL_ === 'segundo_plano' || AGENTE_CANAL_ === PARA_ALMA_CANAL_ ? '' : envioPalabrasTurno_();   // un issue público (paraalma.js) no son sus palabras
}
/* ── Se cayó con algo ya hecho: sigue donde quedó ── msgs ya trae el resultado de cada herramienta: se guarda el turno entero en la
   caché (seguirEstadoGuardar_, retomar.js) y en IA_COLA un ítem con sg: su id. Al volver, iaColaRetomar se lo pasa a
   vozSeguirPronto, que lo saca antes de seguir: cada turno guardado se sigue una sola vez. → true si quedó guardado; en la duda, no.
   IA_RETOMA = 0 en las Propiedades lo apaga. Decisión 183 (docs/decisiones/183-retoma-donde-quedo.md) */
var IA_RETOMA_MS_ = 5 * 3600000;   // la caché dura 6 h: si la IA vuelve después, no alcanza
function iaRetomaGuardar_(adm, ctx, msgs, est) {
  try {
    if (!est || typeof seguirEstadoGuardar_ !== 'function' || !IA_ULTIMO_ || IA_ULTIMO_.peldano !== 3 || AGENTE_PERMITIDAS_ || !iaTurnoCompleto_(msgs)) return false;
    if (PropertiesService.getScriptProperties().getProperty('IA_RETOMA') === '0') return false;
    var ahora = Date.now(), lim = iaLimiteActivo_(), antes = ctx.retoma || {}, desde = antes.desde || ahora;
    if ((lim && lim.vuelve && lim.vuelve - ahora >= IA_RETOMA_MS_) || ahora - desde >= IA_RETOMA_MS_) return false;
    var canal = AGENTE_CANAL_, voz = vozIdMarca_(adm, canal);
    if (voz && vozIdUltimaOtra_(adm)) return false;   // pudo pedirlo otra voz. Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md)
    var pedido = iaPedidoMarcas_(AGENTE_TEXTO_ || AGENTE_PEDIDO_), orb = antes.orb || orbitaId_();   // otra caída: el mismo pedido en curso, con lo que se le haya sumado
    var id = seguirEstadoGuardar_({ email: adm.email, system: est.system, msgs: msgs, herr: est.herr, hechas: ctx.hechas || [], ui: ctx.ui || null, privado: !!ctx.privado, app: !!AGENTE_APP_, voz: voz, conf: !!AGENTE_CONF_, conv: AGENTE_CONV_ || '',
      pedido: pedido, juan: iaJuanTurno_(), tarde: ENVIO_TARDE_ || '', seguir: SEGUIR_TURNO_ || null, tema: antes.tema || iaTemaTurno_(adm), canal: canal, orb: orb, orb_pend: 1, t_guardado: ahora, retoma: desde, visto: antes.visto || 0, frenos: ctx.retoma ? ENVIO_FONDO_FRENOS_ : [] });
    return iaColaPoner_(adm, pedido, canal, { sg: id, orb: orb, dicho: iaHechoTexto_(ctx.hechas || []), privado: !!ctx.privado });
  } catch (e) { console.error('iaRetomaGuardar_: ' + (e.stack || e)); return false; }
}
function iaTemaTurno_(adm) { try { return temaActualId_({ email: adm.email }) || ''; } catch (e) { return ''; } }
/* ¿Cada herramienta que se pidió tiene su resultado? Si a una le falta, no se sabe si corrió. */
function iaTurnoCompleto_(msgs) {
  var pidio = {}, res = {};
  (msgs || []).forEach(function (m) { (m && Array.isArray(m.content) ? m.content : []).forEach(function (b) { if (b && b.type === 'tool_use') pidio[b.id] = 1; if (b && b.type === 'tool_result') res[b.tool_use_id] = 1; }); });
  return Object.keys(pidio).every(function (id) { return res[id]; });
}
/* Lo que espera a que vuelva la IA para seguir donde quedó, como un pedido en curso (spEnCurso_, segundoplano.js): el repetido no
   se trabaja dos veces y un dato nuevo se le suma. */
function iaColaLeer_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('IA_COLA') || '[]'); } catch (e) { return []; } }
function iaColaEsperan_(email) {
  var l = iaColaLeer_();
  l = l.filter(function (x) { return x.sg && x.orb && x.email === email && seguirEstadoHay_(x.sg); });   // sin su estado ya venció: no se dice que sigue
  iaSigueLeer_().forEach(function (x) { if (x.orb && x.email === email && Date.now() - x.t < IA_COLA_CORTE_MS_ && !l.some(function (y) { return y.orb === x.orb; })) l.push(x); });
  return l.map(function (x) {
    var ped = envioSinMarca_(x.pedido); return { id: x.orb, pedido: ped, texto: ped, nombre: orbitaNombre_(ped), estado: 'en_curso', fuente: 'segundo_plano', paso: x.sg ? 'esperando a que vuelva mi inteligencia' : 'siguiendo donde quedé', desde: x.desde || x.t, canal: x.canal };
  });
}
/* ── Los turnos a medias que ya salieron de la cola ── IA_SIGUE: [{ id, orb, email, pedido, dicho, t, … }], corto. Se anota antes de
   sacarlo de IA_COLA y se borra después de su salida (vozSeguirPronto): si Google corta la ejecución, aquí queda qué se hizo y se
   avisa una vez, sin repetir nada. ini: ya empezó; t = 0: venció. Decisión 183 (docs/decisiones/183-retoma-donde-quedo.md) */
function iaSigueLeer_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('IA_SIGUE') || '[]'); } catch (e) { return []; } }
/* fn recibe la lista y devuelve la nueva. → false si no se pudo guardar. */
function iaSigueCambia_(fn) {
  var soltar = candadoTomar_(5000, { usuario: true }); if (!soltar) return false;
  try {
    var p = PropertiesService.getScriptProperties(), l = fn(iaSigueLeer_());
    if (l.length) p.setProperty('IA_SIGUE', JSON.stringify(l)); else p.deleteProperty('IA_SIGUE');
    return true;
  } catch (e) { console.error('iaSigueCambia_: ' + e); return false; } finally { soltar(); }
}
function iaSiguePoner_(it) {
  return iaSigueCambia_(function (l) {
    return l.filter(function (x) { return x.id !== it.sg; }).concat([{ id: it.sg, orb: it.orb, email: it.email, pedido: String(it.pedido).slice(0, 200), dicho: String(it.dicho || '').slice(0, 500), canal: it.canal, privado: it.privado, desde: it.t, t: seguirEstadoHay_(it.sg) ? Date.now() : 0 }]);
  });
}
function iaSigueEmpieza_(id) { return iaSigueCambia_(function (l) { l.forEach(function (x) { if (x.id === id) { x.t = Date.now(); x.ini = 1; } }); return l; }); }
function iaSigueQuitar_(id) { return iaSigueCambia_(function (l) { return l.filter(function (x) { return x.id !== id; }); }); }
/* Los de la cola cuyo estado ya venció pasan a IA_SIGUE con t = 0, para avisar aunque la IA siga caída. */
function iaColaVencidos_() {
  var p = PropertiesService.getScriptProperties(), vencio = function (x) { return x.sg && !seguirEstadoHay_(x.sg); }, soltar = candadoTomar_(5000); if (!soltar) return;
  try {
    var cola = JSON.parse(p.getProperty('IA_COLA') || '[]'), v = cola.filter(vencio);
    if (v.length && v.every(iaSiguePoner_)) p.setProperty('IA_COLA', JSON.stringify(cola.filter(function (x) { return v.indexOf(x) < 0; })));
  } catch (e) { console.error('iaColaVencidos_: ' + e); } finally { soltar(); }
}
/* Lo que venció o se cortó: sale de la lista y se avisa una vez con lo hecho. El que nunca empezó (su estado sigue entero) se vuelve a encolar. */
function iaSigueRevisar_() {
  var ahora = Date.now(), otra = [], fin = [];
  if (!iaSigueLeer_().length || !iaSigueCambia_(function (l) {
    return l.filter(function (x) {
      if (x.t && ahora - x.t < IA_COLA_CORTE_MS_) return true;
      if (x.ini || !seguirEstadoHay_(x.id)) { fin.push(x); return false; }
      x.t = ahora; otra.push(x); return true;
    });
  })) return;
  otra.forEach(function (x) { try { seguirEncolar_(x.id, x.email); } catch (e) { console.error('iaSigueRevisar_ encolar: ' + e); } });
  fin.forEach(function (x) {
    var adm = adminsOp_().filter(function (a) { return a.email === x.email; })[0]; if (!adm) return;
    try { spSalida_(adm, { pedido: x.pedido, id: '', t_guardado: x.desde, orbs: [x.orb], r: { hechas: [], fallo: x.ini ? 'se cortó' : 'sin IA', privado: !!x.privado, respuesta: (x.ini ? 'Lo estaba siguiendo y se cortó: pude alcanzar a hacer algo más. ' : '') + x.dicho } }); }
    catch (e) { console.error('iaSigueRevisar_ aviso: ' + (e.stack || e)); }
  });
}
/* En cuántos minutos hay que volver a mirar por un turno a medias: cuando vence su estado o se da por cortado. */
function iaColaRevisaEn_() {
  var l = []; try { l = JSON.parse(PropertiesService.getScriptProperties().getProperty('IA_COLA') || '[]'); } catch (e) {}
  var cuando = l.filter(function (x) { return x.sg; }).map(function (x) { return x.t + 6 * 3600000; }).concat(iaSigueLeer_().map(function (x) { return x.t + IA_COLA_CORTE_MS_; }));
  return cuando.length ? Math.max(1, Math.ceil((Math.min.apply(null, cuando) - Date.now()) / 60000) + 1) : Infinity;
}
var IA_PEDIDO_MAX_ = 1500;
/* ¿En este turno solo se usaron herramientas de leer? El historial va como texto: todo tool_use de msgs es de este turno. */
function iaTurnoSoloLeyo_(msgs) {
  return !(msgs || []).some(function (m) { return m && m.role === 'assistant' && Array.isArray(m.content) && m.content.some(function (b) { return b.type === 'tool_use' && !herrSoloLee_(b.name, b.input); }); });
}
function iaTraeAdjunto_(msgs) {
  return (msgs || []).some(function (m) { return m && m.role === 'user' && Array.isArray(m.content) && m.content.some(function (b) { return b.type === 'image' || b.type === 'document'; }); });
}
/* Lo último que dijo Alma antes de este pedido (sin lo que hizo). */
function iaUltimaDeAlma_(msgs) {
  var l = (msgs || []).filter(function (m) { return m && m.role === 'assistant' && typeof m.content === 'string' && m.content !== '(continúo)'; });
  return l.length ? l[l.length - 1].content : '';
}
/* Pura: ¿este pedido no se entiende solo? «sí, hazlo», «mándaselo», «lo mismo para mañana», o la respuesta corta a una pregunta. */
var IA_SUELTO_INICIO_RE_ = /^(?:s[ií]+|no|ok(?:ay|ey)?|va|vale|dale|claro|perfecto|adelante|listo|hazlo|correcto|exacto|eso|esa|ese|ah[ií]|as[ií]|tambi[eé]n|y|pero|entonces|mejor)(?![a-záéíóúñ])/i;
var IA_SUELTO_RE_ = /(?:^|[^a-záéíóúñ])(?:eso|esto|aquello|lo mismo|lo anterior|lo de arriba|lo otro|como te (?:dije|digo|ped[ií])|(?:el|la) (?:primer[oa]|segund[oa]|tercer[oa]|otr[oa]|opci[oó]n|misma?o?))(?![a-záéíóúñ])/i;
var IA_SUELTO_CORTO_RE_ = /(?:^|[^a-záéíóúñ])(?:es[eao]s?|est[eao]s?(?! (?:semana|mes|a[nñ]o|noche|tarde|ma[nñ]ana|fin|d[ií]as))|él|ellos|ellas?|(?:h[aá]z|m[aá]nd[aá]|env[ií][aá]|escr[ií]be|p[oó]n|b[oó]rr[aá]|c[aá]mbi[aá]|qu[ií]t[aá]|agr[eé]g[aá]|d[ií]|d[aá]|progr[aá]m[aá]|cancel[aá]|canc[eé]l[aá]|apru[eé]b[aá]|publ[ií]c[aá]|rep[ií]te|resp[oó]nde|cont[eé]sta|conf[ií]rm[aá]|res[eé]rv[aá]|p[aá]g[aá]|ci[eé]rr[aá]|gu[aá]rd[aá]|termin[aá]|term[ií]n[aá])(?:me|se|le|les|nos)?l[oa]s?)(?![a-záéíóúñ])/i;
function iaPedidoSuelto_(texto, antes) {
  var t = String(texto || '').replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim(), n = t.split(/\s+/).filter(Boolean).length;
  if (n <= 2 || IA_SUELTO_INICIO_RE_.test(t) || IA_SUELTO_RE_.test(t)) return true;
  return n <= 12 && (IA_SUELTO_CORTO_RE_.test(t) || /\?/.test(String(antes || '').slice(-200)));
}
function iaHechasDi_(hechas, bien, mal) {
  var di = function (error) { return hechas.filter(function (h) { return !!h.error === error; }).map(function (h) { return h.resumen || h.tipo; }).join('; '); }, b = di(false), m = di(true);
  return (b ? bien + b + '. ' : '') + (m ? mal + m + '. ' : '');
}
/* Se cayó con algo ya hecho y quedó guardado dónde iba. */
function iaRetomaTexto_(hechas) { return 'Me quedé a medias. ' + iaHechasDi_(hechas, 'Ya hice: ', 'Esto no salió: ') + 'Lo que falta lo sigo en cuanto vuelva; no lo pidas otra vez.'; }
/* Se cayó con algo ya hecho y no se pudo guardar: qué se hizo y que pida solo lo que falta. */
function iaHechoTexto_(hechas) {
  return 'Me quedé a medias: mi inteligencia dejó de responder. ' + iaHechasDi_(hechas, 'Esto YA se hizo, no lo pidas otra vez: ', 'Esto no salió: ') +
    (hechas.length ? 'No sé si faltó algo: revísalo y pídeme solo eso.' : 'Alcancé a dar algún paso y no lo repito sola, para no hacerlo dos veces: revísalo y pídeme solo lo que falte.');
}
/* El pedido con la marca de dónde viene, para que la guardia lo sepa cuando se haga después. */
function iaPedidoMarcas_(pedido) {
  pedido = String(pedido || '').trim();
  if (typeof envioEsNota_ === 'function' && envioEsNota_(pedido)) pedido = pedido.slice(pedido.search(ENVIO_NOTA_RE_));   // que el recorte no le quite de dónde viene (envioconfirma.js)
  if (typeof envioArmadaTurno_ === 'function' && envioArmadaTurno_()) pedido = ENVIO_ARMADA_FRASE_ + ' ' + pedido.replace(ENVIO_ARMADA_FRASE_, '').trim();   // ni la opción armada de Pendientes. Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md)
  if (typeof envioGuardadoTurno_ === 'function' && envioGuardadoTurno_()) pedido = ENVIO_GUARDADO_FRASE_ + ' ' + pedido.split(ENVIO_GUARDADO_FRASE_).join('').trim();   // ni lo que la app guardó sin internet. Decisión 175 (docs/decisiones/175-pedido-guardado-una-sola-vez.md)
  return pedido;
}
/* extra: { juan, voz, privado } de iaSinCerebro_: las palabras de Juan para la guardia de envíos (sin ellas, el pedido), si vino
   de una llamada (Voice ID mira) y si es privado; o { sg, orb, dicho, privado } de iaRetomaGuardar_: el turno guardado, su anillo y
   lo que se dice si ya no se puede seguir. */
function iaColaPoner_(adm, pedido, canal, extra) {
  pedido = String(pedido || '').trim();
  if (!adm || !adm.email || !pedido) return false;
  if (!(extra && extra.sg)) pedido = iaPedidoMarcas_(pedido);
  var p = PropertiesService.getScriptProperties(), soltar = candadoTomar_(10000);
  if (!soltar) return false;
  pedido = pedido.slice(0, IA_PEDIDO_MAX_); extra = extra || {};
  try {
    var cola = []; try { cola = JSON.parse(p.getProperty('IA_COLA') || '[]'); } catch (e) {}
    var igual = function (x) { return x.email === adm.email && x.pedido === pedido; };
    if (extra.sg) {   // el mismo pedido ya esperaba: entero, lo reemplaza el turno a medias; a medias dos veces, no se sabe qué falta y no sigue ninguno
      var dos = cola.some(function (x) { return x.sg && igual(x); }); cola = cola.filter(function (x) { return !igual(x); });
      if (dos) { p.setProperty('IA_COLA', JSON.stringify(cola)); return false; }
    }
    if (!cola.some(igual))
      cola.push({ id: 'ic' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), email: adm.email, pedido: pedido, canal: String(canal || ''), t: Date.now(), vuelve: iaColaVuelve_() || undefined,
        juan: extra.juan === undefined || extra.juan === pedido ? undefined : String(extra.juan), voz: extra.voz === 'cortada' ? 'cortada' : extra.voz ? 1 : undefined, privado: extra.privado ? 1 : undefined, sg: extra.sg || undefined, orb: extra.orb || undefined, dicho: extra.dicho ? String(extra.dicho).slice(0, 700) : undefined });
    var txt = JSON.stringify(cola);
    if (cola.length > IA_COLA_MAX_ || unescape(encodeURIComponent(txt)).length > IA_COLA_BYTES_) { console.error('iaColaPoner_: la cola está llena (' + cola.length + ')'); return false; }   // una propiedad llega a 9 KB
    p.setProperty('IA_COLA', txt);
  } finally { soltar(); }
  iaHoy_(function (h) { h.encolados++; });
  iaColaProgramar_(iaColaEspera_(IA_COLA_ESPERA_MIN_));
  return true;
}
/* Con el límite de uso: hasta cuándo no vence un pedido (sin fecha de regreso, 31 días). 0 sin límite. */
function iaColaVuelve_() { var l = iaLimiteActivo_(); return l ? l.vuelve || Date.now() + 31 * 864e5 : 0; }
/* En cuántos minutos se mira otra vez: con el límite de uso, cada 3 h o justo al volver (y antes, si Claude contesta: iaLimiteFin_). */
function iaColaEspera_(min) {
  var l = iaLimiteActivo_(); if (!l) return min;
  return l.vuelve ? Math.min(IA_COLA_LIMITE_MIN_, Math.ceil((l.vuelve - Date.now()) / 60000) + 2) : IA_COLA_LIMITE_MIN_;
}
function iaColaProgramar_(min) {
  min = Math.min(min, iaColaRevisaEn_());
  try {
    ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'iaColaRetomar'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('iaColaRetomar').timeBased().after(min * 60000).create();
  } catch (e) { console.error('iaColaProgramar_: ' + e); }
}
/* ¿Ya hay cabeza? Una pregunta mínima por las rutas que puede usar el turno completo (con búsqueda web) y con su modelo: otra puede contestar
   mientras esas siguen caídas. */
function iaHayCabeza_() {
  var c = { model: typeof agModelo_ === 'function' ? agModelo_() : CFG.MODELO_CLASIFICADOR, max_tokens: 5, temperature: 0, messages: [{ role: 'user', content: 'Responde: ok' }] };
  var r = iaMensajes_(typeof cuerpoNuevo_ === 'function' ? cuerpoNuevo_(c) : c, { funcion: 'herramientas', web: true });
  return r.getResponseCode() === 200;
}
/* El disparador: si volvió la cabeza, termina hasta IA_COLA_POR_VEZ_ pedidos (como lo de segundo plano: spSalida_ deja la
   tarjeta y su aviso); si no, vuelve a mirar en 15 min. Lo de más de IA_COLA_HORAS_ horas se suelta con un aviso; con el límite
   de uso, esas horas cuentan desde su fecha de regreso. Un pedido que esperó más que eso se hace, pero lo que le escribe a
   alguien o cambia algo le pregunta a Juan otra vez: su sí era para ese momento (turno tardío, envioconfirma.js). Si la IA se cae a
   medias sin haber hecho nada, el pedido vuelve a la cola. El que está corriendo queda en IA_COLA_CURSO: si la ejecución se
   corta, el disparador de rescate lo devuelve a la cola o, si ya había hecho algo, se lo cuenta a Juan sin repetirlo. */
function iaColaRetomar() {
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'iaColaRetomar'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  var p = PropertiesService.getScriptProperties(), cola = [];
  try { cola = JSON.parse(p.getProperty('IA_COLA') || '[]'); } catch (e) {}
  var curso = iaColaCurso_();
  if (curso) {
    var falta = curso.t + IA_COLA_CORTE_MS_ - Date.now();
    if (falta > 0) { iaColaProgramar_(Math.ceil(falta / 60000) + 1); return; }   // otra ejecución lo está haciendo
    iaColaRescatar_(curso); try { cola = JSON.parse(p.getProperty('IA_COLA') || '[]'); } catch (e) {}
  }
  if (cola.some(function (x) { return x.sg; })) { iaColaVencidos_(); try { cola = JSON.parse(p.getProperty('IA_COLA') || '[]'); } catch (e) {} }
  iaSigueRevisar_();   // antes de preguntar si hay IA: lo que venció o se cortó se avisa aunque siga caída
  if (!cola.length) { if (iaSigueLeer_().length) iaColaProgramar_(IA_COLA_CORTE_MS_ / 60000 + 1); return; }
  if (!iaHayCabeza_()) {
    var vuelve = iaColaVuelve_(), sol = vuelve ? candadoTomar_(5000) : null;
    if (sol) {   // los que ya esperaban por otra caída también esperan el regreso
      try { cola = JSON.parse(p.getProperty('IA_COLA') || '[]'); cola.forEach(function (x) { if (Date.now() < iaColaVence_(x)) x.vuelve = vuelve; }); p.setProperty('IA_COLA', JSON.stringify(cola)); } catch (e) { console.error('iaColaRetomar vuelve: ' + e); } finally { sol(); }
    }
    iaColaProgramar_(iaColaEspera_(15)); return;
  }
  iaColaProgramar_(IA_COLA_CORTE_MS_ / 60000 + 1);   // el rescate: si esta ejecución se corta, nada se queda esperando
  for (var n = 0, t0 = Date.now(), yo = false; n < IA_COLA_POR_VEZ_ && Date.now() - t0 < IA_COLA_TOPE_MS_; n++) {
    var it = null, soltar = candadoTomar_(5000); if (!soltar) break;
    try {
      if (iaColaCurso_()) return;   // otra ejecución empezó uno: su rescate sigue puesto
      cola = []; try { cola = JSON.parse(p.getProperty('IA_COLA') || '[]'); } catch (e) {}
      if (cola[0] && cola[0].sg && !iaSiguePoner_(cola[0])) { iaColaProgramar_(2); return; }   // anotado antes de salir de la cola: nunca deja de contar como en curso
      it = cola.shift(); if (it) { p.setProperty('IA_COLA_CURSO', JSON.stringify({ it: it, t: Date.now() })); p.setProperty('IA_COLA', JSON.stringify(cola)); }
    } finally { soltar(); }
    if (!it) break;
    var adm = adminsOp_().filter(function (a) { return a.email === it.email; })[0];
    if (!adm) { p.deleteProperty('IA_COLA_CURSO'); continue; }
    if (it.sg) {   // un turno a medias: lo sigue vozSeguirPronto desde sus resultados, nunca opAgente_ desde cero. Decisión 183 (docs/decisiones/183-retoma-donde-quedo.md)
      if (seguirEstadoHay_(it.sg)) try { if (!seguirEncolar_(it.sg, it.email)) yo = true; } catch (e) {   // el candado ocupado: vuelve a la cola; si tampoco se puede, queda en curso y lo devuelve el rescate
        console.error('iaColaRetomar sg: ' + e); if (iaColaDevolver_(it)) { iaSigueQuitar_(it.sg); p.deleteProperty('IA_COLA_CURSO'); iaColaProgramar_(2); } return;
      }   // si acaba de vencer, lo avisa iaSigueRevisar_
      p.deleteProperty('IA_COLA_CURSO'); continue;
    }
    var r, tIni = Date.now(), viejo = tIni > iaColaVence_(it), tarde = tIni - it.t > IA_COLA_HORAS_ * 3600000;
    SP_SALIDA_ = {};
    AGENTE_CANAL_ = 'segundo_plano'; AGENTE_TEXTO_ = it.pedido; AGENTE_PEDIDO_ = it.pedido;
    IA_COLA_ACTUAL_ = 'lee'; envioFondoPoner_([tarde ? '' : it.juan !== undefined ? it.juan : it.pedido], tarde); if (it.voz) VOZID_FONDO_VOZ_ = it.voz === 'cortada' ? it.voz : true;   // vacío = no hay sí; la guardia de envíos, con sus palabras de ese pedido (envioconfirma.js)
    if (!tarde && typeof seguirDijoOtra_ === 'function') SEGUIR_MIRA_ = { adm: adm, o: { pedido: it.pedido, t_guardado: it.t } };
    if (!tarde && typeof seguirDijoOtra_ === 'function' && seguirDijoOtra_(adm, SEGUIR_MIRA_.o)) ENVIO_TARDE_ = ENVIO_POR_DIJO_;   // escribió algo más después de pedirlo, o no se pudo leer su chat (retomar.js). Decisión 183 (docs/decisiones/183-retoma-donde-quedo.md)
    try {
      r = viejo ? { respuesta: 'Tu pedido «' + envioSinMarca_(it.pedido).slice(0, 120) + '» quedó sin hacer: mi inteligencia estuvo caída más de ' + IA_COLA_HORAS_ + ' horas. ¿Lo hago ahora?', hechas: [], fallo: 'sin IA' }
        : opAgente_(adm, (tarde ? '(Este pedido es del ' + iaLimiteFecha_(it.t) + ', hora de Guatemala, y esperó a que volviera la IA. Si ya pasó su momento, no lo hagas: dilo y pregunta.)\n\n' : '') + it.pedido, 'segundo_plano', [], opFilas_(adm.email, 20));   // la nota, antes: lo último es lo que pidió (estadoTurnoEs_)
      envioFondoCerrar_(r);
    } catch (e) { r = { respuesta: 'No pude terminar lo que me pediste: ' + String(e).slice(0, 150) + '. ¿Lo intentamos de nuevo?', hechas: [], fallo: String(e).slice(0, 150) }; }
    finally { AGENTE_CANAL_ = ''; AGENTE_TEXTO_ = ''; AGENTE_PEDIDO_ = ''; IA_COLA_ACTUAL_ = ''; SEGUIR_MIRA_ = null; if (ENVIO_FONDO_ || ENVIO_TARDE_) envioFondoCerrar_(r); }
    if (r && it.privado) r.privado = true;
    if (!viejo && r && r.sin_cerebro === 'nada' && iaColaDevolver_(it)) {
      p.deleteProperty('IA_COLA_CURSO'); SP_SALIDA_ = null; iaColaProgramar_(iaColaEspera_(15)); return;
    }
    try { spSalida_(adm, { pedido: it.pedido, r: r || {}, id: r && r.sin_cerebro === 'cola' ? '' : it.id, t_guardado: it.t, t_inicio: tIni }); } catch (e) { console.error('iaColaRetomar spSalida_: ' + (e.stack || e)); }
    finally { SP_SALIDA_ = null; p.deleteProperty('IA_COLA_CURSO'); }
  }
  try { if (JSON.parse(p.getProperty('IA_COLA') || '[]').length) iaColaProgramar_(1); } catch (e) {}
  if (yo) { SEGUIR_T0_ = t0; try { vozSeguirPronto(); } finally { SEGUIR_T0_ = 0; } }   // no se pudo programar su disparador: aquí mismo
}
/* El pedido de la cola que está corriendo: { it, t, hizo }. */
function iaColaCurso_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('IA_COLA_CURSO') || 'null'); } catch (e) { return null; } }
/* Desde agEjecutar_, antes de una herramienta que no solo mira: el pedido en curso queda marcado. Si no se puede anotar, lanza y
   la herramienta no corre: mejor no hacerlo que hacerlo dos veces. */
function iaColaActua_(nombre, inp) {
  if (IA_COLA_ACTUAL_ !== 'lee' || herrSoloLee_(nombre, inp)) return;
  var c = iaColaCurso_(); if (!c) throw new Error('No pude anotar el pedido en curso.');
  c.hizo = 1; PropertiesService.getScriptProperties().setProperty('IA_COLA_CURSO', JSON.stringify(c)); IA_COLA_ACTUAL_ = 'hizo';
}
/* La ejecución que lo tenía se cortó: vuelve a la cola (hasta 2 veces) o, si ya había hecho algo, Juan lo sabe y no se repite. */
function iaColaRescatar_(c) {
  var p = PropertiesService.getScriptProperties(), it = c.it || {};
  if (it.sg && iaSigueLeer_().some(function (x) { return x.id === it.sg; })) { p.deleteProperty('IA_COLA_CURSO'); return; }   // ya está anotado: lo sigue o lo avisa iaSigueRevisar_
  it.cortes = (it.cortes || 0) + 1;
  if (!c.hizo && it.cortes < 3 && iaColaDevolver_(it)) { p.deleteProperty('IA_COLA_CURSO'); return; }
  var adm = adminsOp_().filter(function (a) { return a.email === it.email; })[0], que = 'Tu pedido «' + envioSinMarca_(it.pedido).slice(0, 120) + '» se cortó ';
  try {
    if (adm) spSalida_(adm, { pedido: it.pedido, id: it.id, t_guardado: it.t, t_inicio: c.t, r: { hechas: [], fallo: 'se cortó', privado: !!it.privado,
      respuesta: it.sg ? it.dicho : que + (c.hizo ? 'a medias y alcancé a dar algún paso. No lo repito sola, para no hacerlo dos veces: revísalo y pídeme solo lo que falte.' : 'sin terminar y no alcancé a hacer nada. ¿Lo intento otra vez?') } });
  } catch (e) { console.error('iaColaRescatar_: ' + (e.stack || e)); } finally { p.deleteProperty('IA_COLA_CURSO'); }
}

function iaColaVence_(it) { return Math.max(Number(it.t) || 0, Number(it.vuelve) || 0) + IA_COLA_HORAS_ * 3600000; }
/* La IA se cayó otra vez a medias y no alcanzó a hacer nada: el pedido vuelve al frente. */
function iaColaDevolver_(it) {
  var p = PropertiesService.getScriptProperties(), soltar = candadoTomar_(5000); if (!soltar) return false;
  try {
    var cola = JSON.parse(p.getProperty('IA_COLA') || '[]'); it.vuelve = iaColaVuelve_() || it.vuelve;
    p.setProperty('IA_COLA', JSON.stringify([it].concat(cola.filter(function (x) { return x.id !== it.id; })))); return true;
  } catch (e) { console.error('iaColaDevolver_: ' + e); return false; } finally { soltar(); }
}

/* ── Robot ── */
/* El orden de hoy por función, con y sin datos de huéspedes («*»: no llega al mínimo, va con supervisores donde los hay), y qué descansa. */
function iaRutasEstado_() {
  var orden = {}, m = typeof modeloDe_ === 'function' ? modeloDe_('chat', CFG.MODELO_REDACTOR) : '';
  Object.keys(typeof MODELO_ALMA_FUNCIONES_ !== 'undefined' ? MODELO_ALMA_FUNCIONES_ : {}).forEach(function (f) {
    orden[f] = {}; ['consulta', 'todo'].forEach(function (d) { orden[f][d] = iaRutas_(f, d, m).map(function (r) { return r.id + (iaRutaAlcanza_(r, f) ? '' : '*'); }); });
  });
  return { orden: orden, en_pausa: IA_RUTAS_.filter(iaRutaEnPausa_).map(function (r) { return r.id; }), sin_busqueda_web: IA_RUTAS_.filter(function (r) { return !r.busca_web; }).map(function (r) { return r.id; }),
    mac: typeof macTxEstado_ === 'function' ? macTxEstado_() : null };   // el peldaño de la Mac: encendido y si hay una despierta (Decisión 192)
}
function iaEscaleraEstado_() {
  var c = iaCache_(), cola = []; try { cola = JSON.parse(PropertiesService.getScriptProperties().getProperty('IA_COLA') || '[]'); } catch (e) {}
  var v = iaVertexConfig_(), l = iaLimiteActivo_();
  return { ok: true, motivo: l ? 'la cuenta de Claude llegó a su límite de uso' : '',
    limite: l ? { visto_desde: new Date(l.desde).toISOString(), vuelve: l.vuelve ? new Date(l.vuelve).toISOString() : '', avisado: !!l.avisado } : null,
    desvio_activo: iaDesviado_(), sin_cerebro: iaCaido_(), hoy: iaHoy_() || {},
    respaldo: { configurado: !!v, region: v ? v.iaRegion : '', apagado: !iaRespaldoPrendido_(), pausa: (c && c.get('ia_vertex_mal')) || '' },
    rutas: iaRutasEstado_(), abierto: typeof abiertoEstado_ === 'function' ? abiertoEstado_() : null,
    cola: cola.length };
}
/* Prueba el peldaño 2 de verdad (sin pasar por el 1). b.modelo opcional (el barato de fábrica). Sin textos de la cuenta. */
function iaEscaleraProbar_(b) {
  b = b || {};
  var c = iaVertexConfig_();
  if (!c) return { ok: false, error: iaRespaldoPrendido_() ? 'Falta la cuenta de servicio del cerebro (BQ_CUENTA y BQ_PROYECTO).' : 'El respaldo está apagado (IA_RESPALDO = 0).' };
  var modelo = /^claude-[a-z0-9.-]{3,60}$/.test(String(b.modelo || '')) ? String(b.modelo) : CFG.MODELO_CLASIFICADOR, t0 = Date.now();
  var r = iaVertex_({ model: modelo, max_tokens: 20, messages: [{ role: 'user', content: 'Responde solo: listo' }] }, { forzar: true });
  var j = {}; try { j = JSON.parse(r.texto) || {}; } catch (e) {}
  if (r.codigo === 200) { var vc = iaCache_(); if (vc) vc.remove('ia_vertex_mal'); }
  return { ok: r.codigo === 200, codigo: r.codigo, modelo_vertex: iaModeloVertex_(modelo), region: c.iaRegion, ms: Date.now() - t0,
    respuesta: r.codigo === 200 ? ((j.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join('')).slice(0, 40) : '',
    error: r.codigo === 200 ? '' : String((j.error && (j.error.message || j.error.status)) || (j[0] && j[0].error && j[0].error.message) || r.texto).replace(/\s+/g, ' ').slice(0, 300) };
}
