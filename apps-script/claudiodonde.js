/* ═══ CADENA DE RESPALDO DE CLAUDIO (Juan, 18-dic-2026) ═══════════════════════════════════════════════════════════════
   «Quiero que tengamos un backup para cuando Claudio tenga que ejecutar tareas, que no se queden paradas por un tema de
   Google… si no es con Google ejecutamos con local, si no es local con el celular… siempre tenemos que ser capaces de
   ejecutar.»
   Lo que de verdad paró a Claudio del 11 al 18-dic (los hechos, specs/2026-12-18-cadena-respaldo-claudio/analisis.md):
   Google no cortó (su último corte fue el 18-nov). Se llenó el tope del mes de Claudio por API (US$150), inflado por 5
   reservas de US$3 que nunca se soltaron: el workflow sí terminó, pero su reporte de costo chocó con el candado ocupado del
   Hub y nadie lo volvió a intentar. Con el tope «lleno», 4 pedidos con su plan listo respondieron «No se pudo» y la cola de
   sesión no disparó, aunque la rutina de Claude Code (el plan de Juan, ya pagado) estaba libre.

   LA FUNCIÓN ÚNICA: claudioDonde_(s) decide dónde corre cada pedido de Claudio. Nadie más elige el nivel (pirámide, escalón
   1): paraClaudeDisparar_, claudioApiEjecutarPlan_, la cola de sesión y el respaldo de GitHub le preguntan a ella.
   Los niveles, en orden:
     plan    · la rutina de Claude Code (el plan de Juan): orquesta (modo hibrido) o lo hace completo.
     api     · el workflow «Claudio» en GitHub Actions con la API (tope del mes, Decisión 010/011).
     github  · Google no deja salir al Hub (sin cupo de llamadas): el workflow «Respaldo de Claudio» pregunta cada 20 min
               por los pedidos trabados (doPost no gasta ese cupo) y los lanza él mismo por la API.
     espera  · ni el plan ni la API pueden: el pedido queda guardado, sale solo cuando uno vuelve y Juan recibe un aviso.
   Lo que sigue (IA local en la nube, el agente en el teléfono) está en specs/2026-12-18-cadena-respaldo-claudio/tareas.md.
   Nunca se envía ni se paga dos veces: cada pedido tiene una sola llave de un solo uso (la respuesta a Alma) y se marca
   «con Claude» dentro del candado antes de salir; el respaldo de GitHub solo toma filas «pendiente» sin sesión ni llave.
   Las reglas de Claudio (nada a terceros ni pagos sin el sí de Juan) viajan en el pedido igual en cada nivel.
   Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md) */
var CLAUDIO_NIVEL_NOMBRE_ = { plan: 'Claude Code (tu plan)', api: 'la API en GitHub', github: 'GitHub, sin Google', espera: 'en espera' };
var CLAUDIO_RESERVA_VIEJA_MS_ = 3 * 3600000;    // claudio.yml dura 120 min como mucho: una reserva más vieja ya no corre
var CLAUDIO_RESERVA_SIN_HORA_MS_ = 48 * 3600000; // las reservas de antes (solo el número) se miden por la hora del pedido
var CLAUDIO_TRABADO_MS_ = 60 * 60000;           // un pedido «pendiente» sin salir en 1 h: lo toma el respaldo de GitHub
var CLAUDIO_TRABADOS_TANDA_ = 2;                // por pregunta del workflow (cada 20 min)

/* LA FUNCIÓN ÚNICA (pura; la prueba .github/claudio-respaldo.js).
   s: { modo: claude_code|hibrido|tokens, etapa: 'pedido'|'ejecutar'|'trabado', apiLibre, apiLimite (la cuenta de Claude
        llegó a su límite de uso: explica por qué la API no está libre), planLleno, rutinaLlave,
        fueraDelToken }
   → { nivel: plan|api|github|espera, forma: orquestar|completo|ejecutar, cambio (no es el camino de siempre), por } */
function claudioDonde_(s) {
  s = s || {};
  var api = !!s.apiLibre, plan = !s.planLleno && !!s.rutinaLlave, modo = s.modo || 'hibrido';
  var sinApi = s.apiLimite ? 'la API de Claude llegó a su límite de uso' : 'el tope del mes de la API está lleno';
  var sinPlan = s.planLleno ? 'el plan de Claude Code está lleno' : 'la rutina de Claude Code no tiene su llave';
  var espera = function (por) { return { nivel: 'espera', forma: '', cambio: true, por: por }; };
  /* Google no deja salir al Hub: solo el workflow de GitHub puede lanzarlo, y solo por la API. */
  if (s.etapa === 'trabado') return api ? { nivel: 'github', forma: 'completo', cambio: true, por: 'Google no dejó salir el pedido: lo lanza GitHub' }
    : espera('Google no deja salir el pedido y ' + sinApi);
  /* La rutina ya armó el plan (hibrido): la API lo ejecuta; si el tope está lleno, lo ejecuta la misma rutina. */
  if (s.etapa === 'ejecutar') return api ? { nivel: 'api', forma: 'ejecutar', cambio: false, por: '' }
    : { nivel: 'plan', forma: 'ejecutar', cambio: true, por: sinApi + ': lo ejecuta Claude Code con tu plan' };
  if (modo === 'tokens') {
    if (api) return { nivel: 'api', forma: 'completo', cambio: false, por: '' };
    return plan ? { nivel: 'plan', forma: 'completo', cambio: true, por: sinApi + ': lo hace Claude Code con tu plan' }
      : espera(sinApi + ' y ' + sinPlan);
  }
  if (plan) {
    if (modo === 'claude_code') return { nivel: 'plan', forma: 'completo', cambio: false, por: '' };
    if (s.fueraDelToken) return { nivel: 'plan', forma: 'completo', cambio: false, por: '' };   // Decisión 011: su repo no está en el token
    return api ? { nivel: 'plan', forma: 'orquestar', cambio: false, por: '' }
      : { nivel: 'plan', forma: 'completo', cambio: true, por: sinApi + ': lo hace completo Claude Code con tu plan' };
  }
  return api ? { nivel: 'api', forma: 'completo', cambio: true, por: sinPlan }
    : espera(sinPlan + ' y ' + (s.apiLimite ? sinApi : 'el tope del mes de la API también'));
}

/* El estado de hoy para claudioDonde_ (lee propiedades; nada de internet). */
function claudioDondeEstado_(etapa, pedido) {
  var P = PropertiesService.getScriptProperties();
  return { modo: claudioModo_(), etapa: etapa, apiLibre: claudioApiLibre_(), apiLimite: !!claudioLimite_(), planLleno: claudioPlanLleno_(),
    rutinaLlave: !!(P.getProperty('CLAUDE_RUTINA_TOKEN') || P.getProperty('CLAUDE_RUTINA_TOKEN_SENCILLO')),
    fueraDelToken: pedido ? claudioFueraDelToken_(pedido) : false };
}
/* Libre = cabe en el tope del Hub y la cuenta de Claude no está en su límite de uso. En el límite, y solo sin el plan (con el
   plan libre no hace falta), sale UNO de prueba cada 3 h: es la forma de saber si la API de Claudio volvió. */
function claudioApiLibre_() {
  if (claudioLimite_() && !(claudioPruebaToca_() && claudioSinPlan_())) return false;
  return claudioApiCabe_();
}
function claudioSinPlan_() { var P = PropertiesService.getScriptProperties(); return claudioPlanLleno_() || !(P.getProperty('CLAUDE_RUTINA_TOKEN') || P.getProperty('CLAUDE_RUTINA_TOKEN_SENCILLO')); }
/* El límite de uso para Claudio. No se sabe si su llave (GitHub) y la del Hub comparten límite, así que cada una tiene su marca:
   IA_LIMITE (la vio el Hub, ia.js) y CLAUDIO_LIMITE (la vio Claudio). Que el Hub conteste no borra la de Claudio; la del Hub
   cuenta para Claudio hasta que un pedido suyo salga bien después (fin). */
var CLAUDIO_PRUEBA_MS_ = 3 * 3600000, CLAUDIO_LIMITE_MAX_MS_ = 40 * 864e5;
function claudioLimiteMarca_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('CLAUDIO_LIMITE') || 'null'); } catch (e) { return null; } }
function claudioLimite_() {
  var c = claudioLimiteMarca_(), h = iaLimiteActivo_();
  return iaLimiteVivo_(c) ? c : h && !(c && c.fin > h.visto) ? h : null;
}
/* vuelve llega del workflow: nunca más de 40 días (un límite de uso es del mes); una fecha pasada o rota cuenta como sin fecha. */
function claudioLimiteAnotar_(vuelve) {
  var ahora = Date.now(); vuelve = vuelve > ahora ? Math.min(vuelve, ahora + CLAUDIO_LIMITE_MAX_MS_) : 0;
  PropertiesService.getScriptProperties().setProperty('CLAUDIO_LIMITE', JSON.stringify({ visto: ahora, vuelve: vuelve })); claudioPruebaAnotar_();
}
/* Un pedido de Claudio que salió en t0 gastó en la API: si salió después de ver el límite, la API ya volvió. */
function claudioLimiteFin_(t0) {
  var l = claudioLimite_(); if (!l || !(t0 > l.visto)) return;
  PropertiesService.getScriptProperties().setProperty('CLAUDIO_LIMITE', JSON.stringify({ visto: l.visto, vuelve: l.vuelve, fin: Date.now() }));
}
function claudioPruebaToca_() { return Date.now() - (Number(PropertiesService.getScriptProperties().getProperty('CLAUDIO_LIMITE_PRUEBA')) || 0) >= CLAUDIO_PRUEBA_MS_; }
function claudioPruebaAnotar_() { if (claudioLimite_()) PropertiesService.getScriptProperties().setProperty('CLAUDIO_LIMITE_PRUEBA', String(Date.now())); }
function claudioApiCabe_() {
  try { var m = claudioApiMes_(); return claudioApiUsado_(m) + CLAUDIO_API_RESERVA_ <= claudioApiTope_(); } catch (e) { return false; }
}
/* Pura: por qué los pedidos nuevos no empiezan, en una línea para el Progreso de cada pedido; '' si pueden empezar.
   s: claudioDondeEstado_; enDuda: el plan estuvo lleno en las últimas 24 h y sale uno de prueba por vez (claudioPlanEnDuda_).
   Decisión 155 (docs/decisiones/155-el-progreso-dice-la-verdad.md) */
function claudioEsperaLinea_(s, enDuda) {
  s = s || {};
  if (claudioDonde_(s).nivel === 'espera') return (s.planLleno ? '' : 'A la rutina de Claudio le falta su llave. ') + 'Claudio llegó a su límite de uso. Lo nuevo espera en cola y sale solo cuando haya cupo.';
  if (enDuda && !s.apiLibre) return 'Claudio llegó hace poco a su límite de uso. Lo nuevo sale de uno en uno.';
  return '';
}
function claudioEnEspera_(err) { return /^en espera:/.test(String(err || '')); }

/* Reservas que ya no corren (puro): el workflow terminó, pero su costo nunca llegó al Hub. Se cobra lo apartado (lo más
   que pudo costar) y se anota en «estimados»: si el costo real llega tarde, reemplaza a lo estimado (claudioApiWorkflow_).
   m: el mes de claudioApiMes_. Devuelve los ids soltados. */
function claudioReservasViejas_(m, ahora) {
  var sueltos = [];
  m.estimados = m.estimados || {};
  Object.keys(m.corriendo || {}).forEach(function (id) {
    var r = m.corriendo[id], usd = Number(typeof r === 'object' && r ? r.usd : r) || 0;
    var t = typeof r === 'object' && r ? Number(r.t) || 0 : Number(String(id).replace(/^pc/, '')) || 0;
    var limite = typeof r === 'object' && r ? CLAUDIO_RESERVA_VIEJA_MS_ : CLAUDIO_RESERVA_SIN_HORA_MS_;
    if (!(t > 0) || ahora - t < limite) return;
    m.usd = Math.round((Number(m.usd) + usd) * 10000) / 10000; m.estimados[id] = usd; delete m.corriendo[id]; sueltos.push(id);
  });
  return sueltos;
}

/* El progreso para la isla (Decisión 117): una sola vez por pedido y nivel. Cambiar de nivel es avance (va en la línea de
   tiempo, no como aviso); quedar en espera pide algo de Juan (subir el tope o esperar), una vez al día. */
function claudioNivelAvisar_(pedido, donde) {
  if (!donde || !donde.cambio) return;
  try {
    var c = CacheService.getScriptCache(), id = String((pedido && pedido.id) || ''), dia = Utilities.formatDate(new Date(), 'America/Guatemala', 'yyyy-MM-dd');
    var clave = 'claudio_nivel_' + id + '_' + donde.nivel;
    if (donde.nivel === 'espera') {   // la caché dura 6 h como mucho: el día se guarda en una propiedad
      var P = PropertiesService.getScriptProperties(); if (P.getProperty('CLAUDIO_ESPERA_AVISO') === dia) return; P.setProperty('CLAUDIO_ESPERA_AVISO', dia);
    } else { if (c.get(clave)) return; c.put(clave, '1', 21600); }
    var adm = agPrincipal_(); if (!adm) return;
    var titulo = String((pedido && (pedido.titulo || (pedido.micro && pedido.micro.nombre))) || 'un pedido');
    avisoPoner_(adm, donde.nivel === 'espera' ? 'claudio_espera' : 'claudio_nivel', { titulo: titulo, nivel: CLAUDIO_NIVEL_NOMBRE_[donde.nivel] || donde.nivel, por: donde.por }, null, { nivel: 3 });
  } catch (e) { console.error('claudioNivelAvisar_: ' + e); }
}

/* RESPALDO DE GITHUB: { claudio:'trabados', llave } desde .github/workflows/claudio-respaldo.yml (cada 20 min).
   Entra por doPost: no gasta el cupo de llamadas de Google. Si Google no deja salir al Hub (cupoAgotado_) o un pedido
   «pendiente» lleva más de 1 h sin salir, lo deja listo para la API (pedido en la caché, reserva, llave de un solo uso) y
   devuelve su id; el workflow lanza «Claudio» con ese id. Dentro del candado y solo filas «pendiente» sin sesión ni llave:
   lo que ya salió por otro lado no se toma, y lo que toma queda «con Claude» antes de soltar el candado. */
function claudioTrabados_(ahora) {
  ahora = ahora || Date.now();
  var out = { ok: true, ids: [], motivo: '' }, sinCupo = false;
  try { sinCupo = cupoAgotado_(); } catch (e) {}
  var C = {}; PARA_CLAUDE_CAB_.forEach(function (k, i) { C[k] = i; });
  var desde = ahora - PC_REINTENTO_H_ * 3600000;
  var trabada = function (r) {
    var t = Number(String(r[C.id]).replace(/^pc/, ''));
    return String(r[C.estado]) === 'pendiente' && !String(r[C.sesion]) && !String(r[C.llave]) && t > desde && (sinCupo || ahora - t >= CLAUDIO_TRABADO_MS_);   // con Google bien, el reintento de cada hora va primero
  };
  var leer = function (sh) { var n = sh.getLastRow(), ini = Math.max(2, n - 300); return { ini: ini, v: n < 2 ? [] : sh.getRange(ini, 1, n - ini + 1, PARA_CLAUDE_CAB_.length).getValues() }; };
  /* Primero sin candado (cada 20 min, casi siempre no hay nada): el candado solo si hay algo que tomar. */
  if (!leer(paraClaudeHoja_()).v.some(trabada)) return out;
  var soltar = candadoTomar_(20000); if (!soltar) { out.motivo = 'candado ocupado'; return out; }
  try {
    var sh = paraClaudeHoja_(), L = leer(sh), ini = L.ini, v = L.v;
    var hubUrl = PropertiesService.getScriptProperties().getProperty('HUB_URL') || HUB_EXEC_DEF_;
    for (var i = 0; i < v.length && out.ids.length < CLAUDIO_TRABADOS_TANDA_; i++) {
      var r = v[i], id = String(r[C.id]);
      if (!trabada(r)) continue;
      if (claudioRelevoOcupado_({ id: id, micro: { id: String(r[C.micro] || '') } })) continue;   // otro cerebro tiene ese trabajo: no salen dos. Decisión 149 (docs/decisiones/149-un-solo-claudio.md)
      if (claudioFueraDelToken_({ app: String(r[C.app]), titulo: String(r[C.titulo]), instruccion: String(r[C.detalle]) })) continue;   // la API no escribe en su repo (Decisión 011)
      var donde = claudioDonde_({ etapa: 'trabado', apiLibre: claudioApiLibre_(), apiLimite: !!claudioLimite_() });
      claudioNivelAvisar_({ id: id, titulo: String(r[C.titulo]) }, donde);
      if (donde.nivel !== 'github') { out.motivo = donde.por; break; }
      var armado = paraClaudeArmarFila_(r, C, hubUrl, sh, ini + i);
      claudioApiGuardarPedido_(armado.pedido, claudeNivel_(String(r[C.nivel])));
      var m = claudioApiMes_(); m.corriendo[id] = { usd: CLAUDIO_API_RESERVA_, t: ahora }; claudioApiMesGuardar_(m); claudioPruebaAnotar_();
      var fila = ini + i;
      sh.getRange(fila, C.estado + 1).setValue('con Claude');
      sh.getRange(fila, C.sesion + 1).setValue('https://github.com/' + PARA_ALMA_REPO_ + '/actions/workflows/claudio.yml');   // como claudioApiDisparar_
      sh.getRange(fila, C.llave + 1).setValue(paraClaudeHuella_(armado.llave));
      if (armado.lector) { sh.getRange(fila, C.lector + 1).setValue(paraClaudeHuella_(armado.lector)); sh.getRange(fila, C.fecha_lector + 1).setValue(Date.now()); }
      if (armado.m) { armado.m.estado = MICRO_ESTADOS_.trabajo; try { microGuardar_(armado.m); } catch (e) { console.error('microGuardar_: ' + e); } }
      out.ids.push(id);
    }
  } finally { soltar(); }
  out.sin_cupo = sinCupo;
  return out;
}
