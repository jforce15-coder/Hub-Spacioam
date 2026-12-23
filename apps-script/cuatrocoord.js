/* ═══ EL COORDINADOR DE LOS 4 PIENSA EN CLAUDE CODE (Juan, 20-dic-2026, opción B) ══════════════════════════════════════
   Decisión 177 (docs/decisiones/177-coordinador-en-claude-code.md)
   Juan, 18-dic-2026: «los 4 fantásticos deberían de usar Claude Code para procesar». Eligió la B: solo el Coordinador piensa
   en Claude Code (el plan de Juan, ya pagado); Buscador, Navegador y Revisor siguen por la API (turnos cortos y baratos).
   Juan, 20-dic-2026: «siempre deberíamos tener [con qué] procesar»: si Claude Code no puede, el mismo turno sigue por la API.
   Juan, 23-dic-2026 (regla fija): «el proceso es siempre el mismo… el cerebro solo se cambia».

   Cómo corre (sin bucles largos; el tic de cuatrolanzar.js llama a cuatroCoordTurno_ cuando le toca al Coordinador):
     · Turno nuevo: cuatroLPreparar_ arma el MISMO encargo, las MISMAS herramientas y el MISMO sistema que la API usaría, y
       claudioRutinaLanzar_ (paraclaude.js, la única llamada a la rutina) abre una sesión de Claude Code con ellos y una
       llave de un solo turno (id «c4…»). La sesión sigue claudio/puertas/pedido.md: avisa «empecé» y usa cada herramienta
       con { mejora:1, action:'cuatro_usar', id, llave, herramienta, entrada }. Cada uso pasa por cuatroLUsar_ igual que
       con la API (bandera, topes, foco, lo prohibido, la Agencia, los mensajes con el sí de Juan). Cuando una herramienta
       cierra el turno (planear y esperar_al_equipo, terminar, trabado…), la llave deja de valer.
     · Respaldo (nunca se queda sin hacer): si la sesión no avisa «empecé» en 10 min, si el disparo falla, si responde
       «fallo» o se calla 20 min a medio turno, ESE turno sigue por la API en el mismo tic (con su nota de despertar) y el
       Coordinador queda en la API 3 h (CUATRO_CC_LLENO_PROP_). Juan recibe un avance «cuatro_cerebro», uno por episodio.
       Con el plan de Claudio lleno (claudioPlanLleno_) ni se intenta: es el mismo plan.
     · El interruptor (Ajustes › Los 4 Fantásticos, solo el principal): «api» o «coordinador_cc» (de fábrica: lo que eligió
       Juan). Propiedad CUATRO_CEREBRO.
   Seguridad: a Claude Code solo van turnos con palabras de Juan (el plan desde su objetivo); un turno que trae lo de
   afuera (<datos_web>, lo que entregó el equipo, el despertar, el contexto que Alma trajo) va por la API (cuatroCcLimpio_): la sesión tiene shell y red.
   La llave es de un solo turno y se guarda solo su huella; un uso con la llave de un turno ya cerrado, de otro
   pedido o con el Coordinador fuera de «trabajando» se niega; solo las herramientas del Coordinador; como mucho
   CUATRO_CC_USOS_MAX_ usos por sesión. Lo que vuelve de una herramienta son datos (cuatroLDatos_ ya lo envuelve).
   Check con dobles: .github/cuatro-coord.js. */

var CUATRO_CC_MODOS_ = ['api', 'coordinador_cc'];
var CUATRO_CC_FABRICA_ = 'coordinador_cc';           // Juan eligió la B (20-dic-2026)
var CUATRO_CC_MODO_PROP_ = 'CUATRO_CEREBRO', CUATRO_CC_PROP_ = 'CUATRO_COORD_CC', CUATRO_CC_LLENO_PROP_ = 'CUATRO_COORD_API_HASTA';
var CUATRO_CC_EMPIEZA_MS_ = 10 * 60000;              // sin «empecé» en 10 min: sigue por la API (lo que Juan aprobó)
var CUATRO_CC_CALLA_MS_ = 20 * 60000;                // empezó y se calló 20 min a medio turno: sigue por la API
var CUATRO_CC_API_MS_ = 3 * 3600000;                 // tras un respaldo, el Coordinador piensa por la API 3 h
var CUATRO_CC_USOS_MAX_ = 12, CUATRO_CC_ENTRADA_MAX_ = 8000;
var CUATRO_CC_NOMBRES_ = { api: 'Todo por la API', coordinador_cc: 'Coordinador en Claude Code' };

function cuatroCcP_() { return PropertiesService.getScriptProperties(); }
function cuatroCcModo_() { var m = String(cuatroCcP_().getProperty(CUATRO_CC_MODO_PROP_) || ''); return CUATRO_CC_MODOS_.indexOf(m) >= 0 ? m : CUATRO_CC_FABRICA_; }
function cuatroCcApiHasta_() { return Number(cuatroCcP_().getProperty(CUATRO_CC_LLENO_PROP_) || 0); }
function cuatroCcEstado_() { try { return JSON.parse(cuatroCcP_().getProperty(CUATRO_CC_PROP_) || 'null'); } catch (e) { return null; } }
function cuatroCcGuardar_(s) { if (s) cuatroCcP_().setProperty(CUATRO_CC_PROP_, JSON.stringify(s)); else cuatroCcP_().deleteProperty(CUATRO_CC_PROP_); }
function cuatroCcHuella_(llave) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(llave || ''))); }

/* ¿Dónde piensa ahora el Coordinador? Lo puro: lo prueba .github/cuatro-coord.js.
   → { cc: bool, por: '…' } */
function cuatroCcDonde_(modo, ahora, apiHasta, planLleno) {
  if (modo !== 'coordinador_cc') return { cc: false, por: 'Juan eligió todo por la API' };
  if (planLleno) return { cc: false, por: 'el plan de Claude está lleno' };
  if (Number(apiHasta) > ahora) return { cc: false, por: 'Claude Code no respondió hace poco; vuelve a probar a las ' + Utilities.formatDate(new Date(Number(apiHasta)), 'America/Guatemala', 'HH:mm') };
  return { cc: true, por: '' };
}
/* La sesión viva de un turno: ¿sigue esperando, o ya toca el respaldo? Lo puro.
   s: el estado guardado; pedidoId: el pedido del Coordinador ahora. → 'nueva' | 'espera' | 'respaldo' (+ por) */
function cuatroCcVigia_(s, pedidoId, ahora) {
  if (!s || s.pedido !== pedidoId) return { que: 'nueva' };
  if (s.fallo) return { que: 'respaldo', por: s.fallo };
  if (!s.empezo) return ahora - Number(s.desde) >= CUATRO_CC_EMPIEZA_MS_ ? { que: 'respaldo', por: 'la sesión de Claude Code no empezó en 10 min' } : { que: 'espera' };
  return ahora - Math.max(Number(s.empezo) || 0, Number(s.ultimo) || 0) >= CUATRO_CC_CALLA_MS_ ? { que: 'respaldo', por: 'la sesión de Claude Code se calló 20 min a medio turno' } : { que: 'espera' };
}
/* Un uso de la sesión: ¿vale? Lo puro. → '' si vale, o el motivo. */
function cuatroCcUsoVale_(s, b, coord, nombres) {
  if (!s || !/^c4\d{6,20}$/.test(String(b.id || '')) || s.id !== String(b.id) || !b.llave || s.huella !== b.huella) return 'llave';
  if (!coord || coord.estado !== 'trabajando' || coord.pedido !== s.pedido) return 'turno cerrado';
  if ((Number(s.usos) || 0) >= CUATRO_CC_USOS_MAX_) return 'sin usos';
  if (nombres.indexOf(String(b.herramienta || '')) < 0) return 'herramienta';
  return '';
}

/* ¿El encargo trae solo palabras de Juan? Sin <datos_web>, sin despertar, sin lo que entregó el equipo y sin contexto_de_juan
   (puede traer un correo que Alma buscó, Decisión 080). Lo puro. */
function cuatroCcLimpio_(encargo) {
  if (/<\s*datos_web/i.test(JSON.stringify(encargo || {}))) return false;
  var c = (encargo && encargo.contexto) || {};
  return !c.despertaste && !(c.resultados_del_equipo && c.resultados_del_equipo.length) && !c.contexto_de_juan;
}
function cuatroCcCoord_() { var e = cuatroCon_(CUATRO_PROP_, function () { return {}; }).estado; return e && e.agentes ? e.agentes.coordinador : null; }

/* El tic, cuando le toca al Coordinador. → { api: true, que } = haz este turno por la API ahora · { que } = ya está en Claude Code. */
function cuatroCoordTurno_(adm) {
  var coord = cuatroCcCoord_(); if (!coord || coord.estado !== 'trabajando') return { api: true, que: '' };
  /* El vigía decide bajo el candado: un «empecé» o un uso que llega justo a los 10 o 20 min no deja dos cerebros en el turno. */
  var v = conCandado_(function () {
    var ahora = Date.now(), s = cuatroCcEstado_(), w = cuatroCcVigia_(s, coord.pedido, ahora);
    if (w.que === 'espera') return { que: s.empezo ? 'pensando en Claude Code' : 'esperando que empiece la sesión de Claude Code' };
    if (w.que === 'respaldo') { cuatroCcRespaldo_(s, w.por); return { api: true }; }
    if (s) cuatroCcGuardar_(null);   // la de otro pedido ya no vale
    return { nueva: true };
  }, { espera: 20000, ocupado: { que: 'candado ocupado' } });
  if (!v.nueva) return v.api ? { api: true, que: '' } : { que: v.que };
  var ahora = Date.now();
  var donde = cuatroCcDonde_(cuatroCcModo_(), ahora, cuatroCcApiHasta_(), typeof claudioPlanLleno_ === 'function' && claudioPlanLleno_());
  if (!donde.cc) return { api: true, que: '' };
  var pr = cuatroLPreparar_('coordinador'); if (!pr.ok) return { api: true, que: '' };
  /* Lo de afuera (páginas, búsquedas, Hospitable, lo que trajo el equipo) nunca entra a una sesión de Claude Code, que tiene
     shell, red y git: ese turno lo piensa la API, que solo tiene las herramientas de Los 4 (revisor-seguridad, 23-dic-2026). */
  if (!cuatroCcLimpio_(pr.encargo)) { cuatroLDespVolver_('coordinador', pr.desp); return { api: true, que: '' }; }
  var id = 'c4' + ahora, llave = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var nuevo = { id: id, huella: cuatroCcHuella_(llave), pedido: coord.pedido, desde: ahora, empezo: 0, ultimo: 0, usos: 0, desp: pr.desp || null };
  cuatroCcGuardar_(nuevo);   // antes de lanzar: el «empecé» puede llegar antes de que vuelva la llamada
  var hubUrl = cuatroCcP_().getProperty('HUB_URL') || HUB_EXEC_DEF_;
  var lz = claudioRutinaLanzar_({ id: id, llave: llave, respuesta_url: hubUrl, tipo: 'cuatro_coordinador', titulo: 'Los 4 · turno del Coordinador',
    instruccion: 'Turno del Coordinador de Los 4 Fantásticos. Sigue la sección «Turno del Coordinador de Los 4» de claudio/puertas/pedido.md: no programes, no abras ramas ni PR.',
    cuatro: { sistema: pr.system, encargo: pr.encargo, herramientas: pr.tools, usos_max: CUATRO_CC_USOS_MAX_ } }, 'sencillo');
  if (!lz.ok) { cuatroCcRespaldo_(nuevo, lz.lleno ? 'el plan de Claude está lleno' : lz.motivo); return { api: true, que: '' }; }
  try { sesAnotar_('coordinador', 'Piensa el plan en Claude Code', 'cerebro'); } catch (e) {}
  return { que: 'lanzó su turno en Claude Code' };
}
/* Claude Code no pudo: ESTE turno sigue por la API (su nota de despertar vuelve), el Coordinador queda en la API 3 h y Juan
   lo ve como avance, una vez por episodio. */
function cuatroCcRespaldo_(s, por) {
  cuatroCcGuardar_(null);
  if (s && s.desp) cuatroLDespVolver_('coordinador', s.desp);
  var P = cuatroCcP_(), yaAvise = cuatroCcApiHasta_() > Date.now();
  P.setProperty(CUATRO_CC_LLENO_PROP_, String(Date.now() + CUATRO_CC_API_MS_));
  if (yaAvise) return;
  try { var adm = agPrincipal_(); if (adm) avisoPoner_(adm, 'cuatro_cerebro', { por: por || '' }, null, { nivel: 3 }); } catch (e) { console.error('cuatroCcRespaldo_: ' + e); }
}

/* { mejora:1, action:'empece', id:'c4…', llave }: la sesión del Coordinador empezó. */
function cuatroCoordEmpece_(b) {
  b = b || {};
  var s0 = cuatroCcEstado_(); if (!s0 || s0.id !== String(b.id || '') || s0.huella !== cuatroCcHuella_(b.llave)) return { ok: false, error: 'llave' };   // sin la llave, ni el candado
  return conCandado_(function () {
    var s = cuatroCcEstado_(), coord = cuatroCcCoord_();
    var mal = cuatroCcUsoVale_(s, { id: b.id, llave: b.llave, huella: cuatroCcHuella_(b.llave), herramienta: 'terminar' }, coord, ['terminar']);
    if (mal === 'llave' || mal === 'turno cerrado') return { ok: false, error: mal === 'llave' ? 'llave' : 'no lo tienes' };
    if (!s.empezo) { s.empezo = Date.now(); cuatroCcGuardar_(s); }
    return { ok: true, relevo: null, memoria: false, cuatro: true, usos_max: CUATRO_CC_USOS_MAX_ };
  }, { espera: 20000, ocupado: { ok: false, reintenta: true, error: 'reintenta' } });
}
/* { mejora:1, action:'cuatro_usar', id, llave, herramienta, entrada }: el Coordinador usa una herramienta desde Claude Code.
   → { ok, resultado, fin } (fin: su turno cerró; la llave ya no vale). */
function cuatroCoordUsar_(b) {
  b = b || {};
  var huella = cuatroCcHuella_(b.llave), s0 = cuatroCcEstado_();
  if (!s0 || s0.id !== String(b.id || '') || s0.huella !== huella) return { ok: false, error: 'llave', fin: true };   // sin la llave, ni el candado
  if (JSON.stringify(b.entrada || {}).length > CUATRO_CC_ENTRADA_MAX_) return { ok: false, error: 'La entrada es muy grande: resume (máximo ' + CUATRO_CC_ENTRADA_MAX_ + ' letras).', fin: false };
  /* Revisar y contar el uso bajo el candado (la herramienta corre afuera: puede ir a la red, cuatroLAfuera_). */
  var chk = conCandado_(function () {
    var s = cuatroCcEstado_(), e = cuatroCon_(CUATRO_PROP_, function () { return {}; }).estado, coord = e && e.agentes ? e.agentes.coordinador : null;
    var ped = coord ? cuatroPedido_(e, coord.pedido) : null;
    var nombres = cuatroLHerramientas_('coordinador', ped, []).map(function (t) { return t.name; });
    var mal = cuatroCcUsoVale_(s, { id: b.id, llave: b.llave, huella: huella, herramienta: b.herramienta }, coord, nombres);
    if (!mal && Date.now() - (Number(s.en_uso) || 0) < 90000) mal = 'reintenta';   // uno a la vez, como la API
    if (!mal) { s.usos = (Number(s.usos) || 0) + 1; s.ultimo = Date.now(); s.en_uso = s.ultimo; s.empezo = s.empezo || s.ultimo; cuatroCcGuardar_(s); }
    else if (mal === 'sin usos' || mal === 'turno cerrado') cuatroCcGuardar_(null);   // una llave de un turno cerrado no vuelve a valer
    return { mal: mal, nombres: nombres, ped: ped, sid: s ? s.id : '' };
  }, { espera: 20000, ocupado: { mal: 'reintenta' } });
  var mal = chk.mal, ped = chk.ped;
  if (mal === 'reintenta') return { ok: false, reintenta: true, error: 'reintenta', fin: false };
  if (mal === 'llave' || mal === 'turno cerrado') return { ok: false, error: mal === 'llave' ? 'llave' : 'no lo tienes', fin: true };
  if (mal === 'herramienta') return { ok: false, error: 'Esa no es una de tus herramientas: ' + chk.nombres.join(', ') + '.', fin: false };
  if (mal === 'sin usos') { cuatroLNoSigue_('coordinador', 'El Coordinador usó sus ' + CUATRO_CC_USOS_MAX_ + ' pasos en Claude Code sin dejar a su equipo trabajando ni cerrar el pedido.'); return { ok: false, error: 'sin usos', fin: true }; }
  var adm = agPrincipal_(); if (!adm || !esAdminPrincipal_(adm)) return { ok: false, error: 'sin administrador principal', fin: true };
  CUATRO_L_ESP_ = cuatroLCandidatos_(ped);   // la Agencia del turno: la misma lista que vio en su encargo (Decisión 072)
  var entrada = b.entrada && typeof b.entrada === 'object' && !Array.isArray(b.entrada) ? b.entrada : {};
  var out = cuatroLUsar_(adm, 'coordinador', String(b.herramienta), entrada, 0, 0);
  var r = out.r == null ? {} : out.r, c = JSON.stringify(r); if (c.length > 4000) r = { recortado: c.slice(0, 4000) + '…' };
  conCandado_(function () { var s2 = cuatroCcEstado_(); if (s2 && s2.id === chk.sid) { if (out.fin) s2 = null; else s2.en_uso = 0; cuatroCcGuardar_(s2); } }, { espera: 20000, ocupado: null });
  if (out.fin) { if (typeof cuatroTicProgramar_ === 'function') cuatroTicProgramar_(CUATRO_L_YA_MS_); }   // el equipo empieza ya
  return { ok: true, resultado: r, fin: !!out.fin };
}
/* { mejora:1, action:'respuesta', id:'c4…', … }: la sesión terminó sin cerrar el turno (o no pudo leer sus instrucciones). */
function cuatroCoordRespuesta_(b) {
  b = b || {};
  var huella = cuatroCcHuella_(b.llave), s0 = cuatroCcEstado_();
  if (!s0 || s0.id !== String(b.id || '') || s0.huella !== huella) return { ok: false, error: 'llave' };
  var r = conCandado_(function () {
    var s = cuatroCcEstado_(); if (!s || s.id !== String(b.id) || s.huella !== huella) return { ok: false, error: 'llave' };
    s.fallo = 'la sesión de Claude Code terminó sin cerrar el turno' + (b.estado === 'fallo' && b.detalle ? ': ' + cuatroCorta_(b.detalle, 120) : '');
    cuatroCcGuardar_(s); return { ok: true };
  }, { espera: 20000, ocupado: { ok: false, reintenta: true, error: 'reintenta' } });
  if (r.ok && typeof cuatroTicProgramar_ === 'function') cuatroTicProgramar_(CUATRO_L_YA_MS_);   // el respaldo, ya
  return r;
}

/* Ajustes › Los 4 Fantásticos: { cerebro: 'api' | 'coordinador_cc' | 'fabrica' } (cuatroApi_ ya comprobó que es el principal). */
function cuatroCcFijar_(modo) {
  if (modo === 'fabrica') cuatroCcP_().deleteProperty(CUATRO_CC_MODO_PROP_);
  else if (CUATRO_CC_MODOS_.indexOf(String(modo)) >= 0) cuatroCcP_().setProperty(CUATRO_CC_MODO_PROP_, String(modo));
  else return { ok: false, error: 'No conozco ese cerebro.' };
  if (modo === 'coordinador_cc') cuatroCcP_().deleteProperty(CUATRO_CC_LLENO_PROP_);   // Juan lo eligió otra vez: se prueba ya
  return { ok: true, que: 'El Coordinador piensa con: ' + CUATRO_CC_NOMBRES_[cuatroCcModo_()] + '.' };
}
/* Para la página y el robot: el cerebro elegido y dónde piensa ahora. */
function cuatroCcVista_() {
  var ahora = Date.now(), modo = cuatroCcModo_(), d = cuatroCcDonde_(modo, ahora, cuatroCcApiHasta_(), typeof claudioPlanLleno_ === 'function' && claudioPlanLleno_()), s = cuatroCcEstado_();
  return { modo: modo, fabrica: CUATRO_CC_FABRICA_, nombres: CUATRO_CC_NOMBRES_, ahora: d.cc ? 'claude_code' : 'api', por: d.por, sesion: s ? (s.empezo ? 'pensando' : 'empezando') : '' };
}
