/* ═══ LOS 4 PIENSAN CON DOS CEREBROS: LA API Y CLAUDE CODE (Juan, 26-dic-2026) ═══════════════════════════════════════════
   Decisión 218 (docs/decisiones/218-los-4-con-dos-cerebros.md)
   Juan, 26-dic-2026: «que los 4 puedan trabajar con Claude Code como cerebro». Juan, 23-dic-2026 (regla fija): «el proceso
   es siempre el mismo… el cerebro solo se cambia». Juan, 26-dic-2026, sobre la lentitud: «no debería de tomar nada de tiempo».

   APAGADO hasta que en Ajustes › Llaves estén las dos llaves de la rutina propia de Los 4 (CUATRO_RUTINA_TOKEN y
   CUATRO_RUTINA_ID; cómo se crea: docs/infra/rutina-los-4.md). Sin ellas, todo va por la API, como siempre.

   Cómo corre:
     · El primer turno de un pedido va por la API, en el acto. Después el tic abre UNA sesión de Claude Code para ese
       pedido (cuatroCcLlamar_), que queda despierta y pregunta «¿qué sigue?» ({ mejora:1, action:'cuatro_sigue' }).
     · Con la sesión lista, el turno que toca (Coordinador, Buscador, Navegador o Revisor) lo toma ella: recibe el mismo encargo,
       sistema y herramientas que la API (cuatroLPreparar_) y usa cada herramienta con { action:'cuatro_usar' }, que pasa por
       cuatroLUsar_: bandera, topes, foco, lo prohibido y el sí de Juan, igual.
     · Lo que Juan mira no se vuelve lento (cuatroCcVa_): con la app abierta todo piensa por la API hasta que lo medido diga que
       la sesión no tarda más. Se mide con la app cerrada; sin la API, la sesión, siempre.
     · Un turno, un solo cerebro: s.turno lo dice, bajo el candado. Si la sesión se calla, el turno vuelve a la API; si la API
       no contesta, lo toma la sesión (cuatroCcToma_). En los dos sentidos pasan la nota de despertar y lo ya hecho
       (cuatroLCambia_ → ya_hiciste): nada se repite.
     · Si la sesión no arranca en 3 min o el disparo falla: 3 h por la API y un aviso (cuatroCcRespaldo_).
   Seguridad: aquí sí entra lo que viene de afuera (páginas, búsquedas), por eso la rutina es propia: sin repositorios ni
   conectores y con la red cerrada a los dos sitios del Hub. Nunca la rutina de Claudio (tiene git y red). La llave es de una
   sesión y de un pedido, vence a los 90 min, el Hub guarda solo su huella y solo abre las herramientas del turno abierto.
   Check con dobles: .github/cuatro-cerebro.js. */

var CUATRO_CC_MODOS_ = ['api', 'claude_code'], CUATRO_CC_FABRICA_ = 'claude_code';
var CUATRO_CC_NOMBRES_ = { api: 'Todo por la API', claude_code: 'Claude Code y la API' };
var CUATRO_CC_MODO_PROP_ = 'CUATRO_CEREBRO', CUATRO_CC_PROP_ = 'CUATRO_CC', CUATRO_CC_API_PROP_ = 'CUATRO_CC_API_HASTA', CUATRO_CC_MIDE_PROP_ = 'CUATRO_CC_MIDE';
var CUATRO_CC_EMPIEZA_MS_ = 3 * 60000;        // sin preguntar «¿qué sigue?» en 3 min: no arrancó
var CUATRO_CC_PRONTO_MS_ = 5000;              // vuelve a preguntar antes de esto: se le puede ceder el turno (s.prox, lo que se le dijo que esperara)
var CUATRO_CC_CEDE_MS_ = 7000;                // lo más que el tic espera a que tome el turno; después, la API
var CUATRO_CC_CALLA_MS_ = 90000, CUATRO_CC_CALLA_BUSCA_MS_ = 240000;   // callada a medio turno (el Buscador busca sin pasar por el Hub)
var CUATRO_CC_OCIO_MS_ = 5 * 60000;           // sin turnos: se cierra; si vuelve el trabajo, se abre otra
var CUATRO_CC_VENCE_MS_ = 90 * 60000, CUATRO_CC_API_MS_ = 3 * 3600000, CUATRO_CC_SIN_API_MS_ = 10 * 60000;
var CUATRO_CC_SESIONES_MAX_ = 3, CUATRO_CC_USOS_TURNO_ = 12, CUATRO_CC_USOS_MAX_ = 150, CUATRO_CC_ENTRADA_MAX_ = 8000, CUATRO_CC_MUESTRAS_ = 5;

function cuatroCcP_() { return PropertiesService.getScriptProperties(); }
function cuatroCcJson_(k) { try { return JSON.parse(cuatroCcP_().getProperty(k) || 'null'); } catch (e) { return null; } }
function cuatroCcPoner_(k, v) { if (v) cuatroCcP_().setProperty(k, JSON.stringify(v)); else cuatroCcP_().deleteProperty(k); }
function cuatroCcCandado_(fn, ocupado) { return conCandado_(fn, { espera: 20000, ocupado: ocupado }); }
function cuatroCcModo_() { var m = String(cuatroCcP_().getProperty(CUATRO_CC_MODO_PROP_) || ''); return CUATRO_CC_MODOS_.indexOf(m) >= 0 ? m : CUATRO_CC_FABRICA_; }
function cuatroCcLlaves_() { var p = cuatroCcP_(); return !!(p.getProperty('CUATRO_RUTINA_TOKEN') && p.getProperty('CUATRO_RUTINA_ID')); }
function cuatroCcHuella_(llave) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(llave || ''))); }
function cuatroCcEstadoE_() { return cuatroCon_(CUATRO_PROP_, function () { return {}; }).estado; }

/* ── Lo puro (lo prueba .github/cuatro-cerebro.js) ── */
/* ¿Se puede usar Claude Code ahora? o: { modo, llaves, planLleno, apiHasta, ahora } → { cc, por } */
function cuatroCcDonde_(o) {
  if (o.modo !== 'claude_code') return { cc: false, por: 'elegiste todo por la API' };
  if (!o.llaves) return { cc: false, por: 'falta la rutina de Los 4 en Ajustes › Llaves' };
  if (o.planLleno) return { cc: false, por: 'el plan de Claude está lleno' };
  if (Number(o.apiHasta) > o.ahora) return { cc: false, por: 'Claude Code no respondió; vuelve a probar a las ' + Utilities.formatDate(new Date(Number(o.apiHasta)), 'America/Guatemala', 'HH:mm') };
  return { cc: true, por: '' };
}
function cuatroCcMedio_(L) { var x = (L || []).slice().sort(function (a, b) { return a - b; }); return x.length ? x[Math.floor(x.length / 2)] : 0; }
/* ¿Este turno va a la sesión ya lista? Con la app abierta (pantalla), solo si ya se midió que no tarda más.
   o: { sinApi, pantalla, api: [ms], cc: [ms] } (ms: del turno al primer paso) */
function cuatroCcVa_(o) {
  if (o.sinApi || !o.pantalla) return true;
  return (o.api || []).length >= CUATRO_CC_MUESTRAS_ && (o.cc || []).length >= CUATRO_CC_MUESTRAS_ && cuatroCcMedio_(o.cc) <= cuatroCcMedio_(o.api);
}
/* La sesión s frente al turno de a. → 'api' | 'espera' (lo está pensando) | 'callada' | 'cede' (lista: que lo tome) | 'no_arranco' | 'arranca' */
function cuatroCcVe_(s, a, ahora) {
  if (!s || !a || s.pedido !== a.pedido || ahora - s.desde > CUATRO_CC_VENCE_MS_) return 'api';
  if (!s.empezo) return ahora - s.desde > CUATRO_CC_EMPIEZA_MS_ ? 'no_arranco' : 'arranca';
  var t = s.turno;
  if (t && t.rol === a.rol && t.parte === (a.parte || '')) return ahora - t.ultimo > ((a.como || a.rol) === 'buscador' ? CUATRO_CC_CALLA_BUSCA_MS_ : CUATRO_CC_CALLA_MS_) ? 'callada' : 'espera';
  if (t || (s.no || []).indexOf(a.rol) >= 0 || ahora > s.prox + CUATRO_CC_PRONTO_MS_ || s.prox - ahora > CUATRO_CC_PRONTO_MS_) return 'api';
  return 'cede';
}

function cuatroCcAhora_() { return cuatroCcDonde_({ modo: cuatroCcModo_(), llaves: cuatroCcLlaves_(), planLleno: typeof claudioPlanLleno_ === 'function' && claudioPlanLleno_(), apiHasta: cuatroCcP_().getProperty(CUATRO_CC_API_PROP_), ahora: Date.now() }); }
function cuatroCcSinApi_(s, ahora) { return !!(s && ahora - (Number(s.sinApi) || 0) < CUATRO_CC_SIN_API_MS_) || (typeof iaCaido_ === 'function' && iaCaido_()); }
function cuatroCcVaYa_(s, ahora) {
  var m = cuatroCcJson_(CUATRO_CC_MIDE_PROP_) || {}, pant = true;   // si no se sabe, como si Juan mirara
  try { pant = sesVivos_(sesLatidos_(), ahora).length > 0; } catch (e) {}
  return cuatroCcVa_({ sinApi: cuatroCcSinApi_(s, ahora), pantalla: pant, api: m.api, cc: m.cc });
}
/* Lo medido: 'api' y 'cc', del turno a su primer paso; 'arranca', del disparo a la primera pregunta. Las últimas 9. */
function cuatroCcMide_(que, ms) {
  if (!cuatroCcLlaves_()) return;
  cuatroCcCandado_(function () { var m = cuatroCcJson_(CUATRO_CC_MIDE_PROP_) || {}; m[que] = (m[que] || []).concat([Math.round(ms)]).slice(-9); cuatroCcPoner_(CUATRO_CC_MIDE_PROP_, m); }, null);
}

/* El turno abierto deja de ser de la sesión: lo que llegó y lo ya hecho quedan para quien siga. (Con el candado.) */
function cuatroCcSuelta_(s) {
  var t = s && s.turno; if (!t) return;
  s.turno = null;
  var d = null; try { d = JSON.parse(CacheService.getScriptCache().get('cuatro_cc_desp') || 'null'); } catch (e) {}
  if (!d || d.n !== t.n || d.id !== s.id) d = t.desp ? { desp: t.desp } : null;
  cuatroLCambia_({ rol: t.rol, pedido: s.pedido, parte: t.parte }, d && d.desp, t.hizo);
}
/* El tic, cuando a rol le toca pensar. → { api: true } = piensa la API, ahora · { que } = lo tiene la sesión. */
function cuatroCcTic_(rol) {
  if (!cuatroCcJson_(CUATRO_CC_PROP_)) return { api: true };
  var fin = Date.now() + CUATRO_CC_CEDE_MS_;
  for (;;) {
    var r = cuatroCcCandado_(function () {
      var ahora = Date.now(), s = cuatroCcJson_(CUATRO_CC_PROP_), a = cuatroCcEstadoE_().agentes[rol], ve = cuatroCcVe_(s, a, ahora);
      if (ve === 'espera') return { que: 'pensando en Claude Code' };
      if (ve === 'arranca') return cuatroCcSinApi_(s, ahora) ? { que: 'esperando a Claude Code' } : { api: true };
      if (ve === 'no_arranco') { cuatroCcRespaldo_(s, 'la sesión de Claude Code no arrancó en 3 min'); return { api: true }; }
      if (ve === 'callada') { cuatroCcSuelta_(s); s.prox = 0; cuatroCcPoner_(CUATRO_CC_PROP_, s); return { api: true }; }
      if (ve === 'api' || !cuatroCcVaYa_(s, ahora)) return { api: true };
      if (ahora >= fin) { s.cede = null; s.prox = 0; cuatroCcPoner_(CUATRO_CC_PROP_, s); return { api: true }; }   // no lo tomó: este y los que siguen, por la API hasta que vuelva a preguntar
      if (!s.cede || s.cede.rol !== rol) { s.cede = { rol: rol, desde: ahora }; cuatroCcPoner_(CUATRO_CC_PROP_, s); }
      return { cede: true };
    }, { api: true, ocupado: true });
    if (r.ocupado) return { que: 'candado ocupado' };   // nunca dos cerebros en un turno: este tic no lo toca
    if (!r.cede) return r;
    Utilities.sleep(1000);
  }
}
/* Una sesión por pedido, después del primer turno: así el que Juan espera nunca paga el arranque. Si ahora no tomaría turnos (Juan
   mira y la API es lo más rápido) no se abre; ya: la API no contestó. → true si hay sesión */
function cuatroCcLlamar_(ya) {
  if (!cuatroCcLlaves_() || !cuatroCcAhora_().cc || (!ya && !cuatroCcVaYa_(null, Date.now()))) return false;
  var llave = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var q = cuatroCcCandado_(function () {
    var ahora = Date.now(), e = cuatroCcEstadoE_(), s = cuatroCcJson_(CUATRO_CC_PROP_);
    if (!cuatroEncendido_(e, ahora)) return { no: true };
    var sirve = function (id) { return CUATRO_ROLES_.some(function (r) { var a = e.agentes[r.rol]; return a.pedido === id && (a.estado === 'trabajando' || (a.estado === 'durmiendo' && a.espera && /^(pagina|agente)$/.test(a.espera.que))); }); };
    if (s && ahora - s.desde < CUATRO_CC_VENCE_MS_ && (s.turno || (sirve(s.pedido) && (!s.empezo || ahora - s.visto < CUATRO_CC_EMPIEZA_MS_)))) return { ya: true };
    var ped = e.pedidos.filter(function (p) { return p.estado === 'en_curso' && !p.prueba && sirve(p.id) && (Number(p.sesiones_cc) || 0) < CUATRO_CC_SESIONES_MAX_; })[0];
    if (!ped) return { no: true };
    var n = { id: 'c4' + ahora, huella: cuatroCcHuella_(llave), pedido: ped.id, desde: ahora, empezo: 0, visto: 0, prox: 0, ocio: ahora, n: 0, usos: 0, no: [], turno: null, cede: null, sinApi: s && s.sinApi || 0 };
    cuatroCcPoner_(CUATRO_CC_PROP_, n);   // antes de lanzar: puede preguntar antes de que vuelva la llamada
    cuatroCon_(CUATRO_PROP_, function (e2) { var p = cuatroPedido_(e2, ped.id); if (p) p.sesiones_cc = (Number(p.sesiones_cc) || 0) + 1; return {}; });
    return { s: n };
  }, { no: true });
  if (!q.s) return !!q.ya;
  var lz = claudioRutinaLanzar_({ id: q.s.id, llave: llave, respuesta_url: cuatroCcP_().getProperty('HUB_URL') || HUB_EXEC_DEF_, tipo: 'los_4' }, 'cuatro');
  if (!lz.ok) { cuatroCcCandado_(function () { cuatroCcRespaldo_(q.s, lz.motivo); }, null); return false; }
  return true;
}
/* La API no contestó a medio turno: lo sigue la sesión, con lo ya hecho. → true si hay quien lo siga */
function cuatroCcToma_(a, desp, hizo) {
  if (!cuatroCcLlaves_() || !cuatroCcAhora_().cc) return false;
  var s0 = cuatroCcJson_(CUATRO_CC_PROP_); if (s0 && s0.pedido === a.pedido && (s0.no || []).indexOf(a.rol) >= 0) return false;
  if (!cuatroCcLlamar_(true)) return false;
  return cuatroCcCandado_(function () {
    var s = cuatroCcJson_(CUATRO_CC_PROP_); if (!s || s.pedido !== a.pedido) return false;   // la sesión es de otro pedido
    s.sinApi = Date.now(); cuatroCcPoner_(CUATRO_CC_PROP_, s); cuatroLCambia_(a, desp, hizo); return true;
  }, false);
}
/* Claude Code no pudo: lo suyo vuelve a la API y las próximas 3 h también. Juan lo ve una vez por episodio. */
function cuatroCcRespaldo_(s, por) {
  cuatroCcSuelta_(s); cuatroCcPoner_(CUATRO_CC_PROP_, null);
  var P = cuatroCcP_(), ya = Number(P.getProperty(CUATRO_CC_API_PROP_)) > Date.now();
  P.setProperty(CUATRO_CC_API_PROP_, String(Date.now() + CUATRO_CC_API_MS_));
  if (ya) return;
  try { var adm = agPrincipal_(); if (adm) avisoPoner_(adm, 'cuatro_cerebro', { por: por || '' }, null, { nivel: 3 }); } catch (e) { console.error('cuatroCcRespaldo_: ' + e); }
}

/* ── Lo que pide la sesión (Código.js, { mejora:1, id:'c4…', llave, action }) ── */
function cuatroCcApi_(b) {
  b = b || {};
  var s = cuatroCcJson_(CUATRO_CC_PROP_);
  if (!s || !/^c4\d{6,20}$/.test(String(b.id || '')) || s.id !== String(b.id) || !b.llave || s.huella !== cuatroCcHuella_(b.llave)) return { ok: false, error: 'llave', fin_sesion: true };   // sin la llave, ni el candado
  if (Date.now() - s.desde > CUATRO_CC_VENCE_MS_) return cuatroCcFinSesion_(s.id);
  return b.action === 'cuatro_sigue' ? cuatroCcSigue_(s.id) : b.action === 'cuatro_usar' ? cuatroCcUsar_(s.id, b) : b.action === 'cuatro_devolver' ? cuatroCcDevolver_(s.id, b) : { ok: false, error: 'acción' };
}
/* Cambiar el estado de ESTA sesión, con el candado. fn(s, ahora) → lo que devuelve; s.fin = true la cierra. */
function cuatroCcCon_(id, fn) {
  return cuatroCcCandado_(function () {
    var s = cuatroCcJson_(CUATRO_CC_PROP_); if (!s || s.id !== id) return { ok: false, error: 'llave', fin_sesion: true };
    var r = fn(s, Date.now()); if (s.fin) cuatroCcSuelta_(s); cuatroCcPoner_(CUATRO_CC_PROP_, s.fin ? null : s); return r;
  }, { ok: false, reintenta: true, espera: 3 });
}
function cuatroCcFinSesion_(id) { return cuatroCcCon_(id, function (s) { s.fin = true; return { ok: true, fin_sesion: true }; }); }
/* cuatro_sigue: el turno que toca, o cuántos segundos esperar. Sin un tic corriendo lo toma ya, sin esperar el disparador. */
function cuatroCcSigue_(id) {
  var arranco = 0;
  var r = cuatroCcCon_(id, function (s, ahora) {
    if (!s.empezo) { s.empezo = ahora; arranco = ahora - s.desde; }
    s.visto = ahora; cuatroCcSuelta_(s);   // si preguntó con un turno abierto, lo perdió: se le da otra vez con lo ya hecho
    var e = cuatroCcEstadoE_(), ped = cuatroPedido_(e, s.pedido);
    if (!cuatroEncendido_(e, ahora) || !ped || ped.estado !== 'en_curso' || s.usos >= CUATRO_CC_USOS_MAX_ || ahora - s.ocio > CUATRO_CC_OCIO_MS_) { s.fin = true; return { ok: true, fin_sesion: true }; }
    var tic = cuatroTicCorre_(ahora), va = cuatroCcVaYa_(s, ahora), suyos = CUATRO_ROLES_.map(function (x) { return e.agentes[x.rol]; }).filter(function (a) { return a.pedido === s.pedido; });
    var a = suyos.filter(function (x) { return x.estado === 'trabajando' && s.no.indexOf(x.rol) < 0 && (tic ? !!(s.cede && s.cede.rol === x.rol) : va); })[0];
    /* 4 s si algo puede tocarle pronto; 20 s si nadie espera nada o Juan mira y piensa la API (cada pregunta gasta cupo de Google). */
    if (!a) { var w = va && suyos.some(function (x) { return x.estado === 'trabajando' || (x.espera && x.espera.que === 'pagina'); }) ? 4 : 20; s.prox = ahora + w * 1000; return { ok: true, espera: w }; }
    s.turno = { n: ++s.n, rol: a.rol, parte: a.parte || '', desde: s.cede && s.cede.rol === a.rol ? s.cede.desde : ahora, ultimo: ahora, usos: 0, hizo: [] };
    s.cede = null; s.ocio = ahora;
    return { ok: true, n: s.turno.n, rol: a.rol };
  });
  if (arranco) cuatroCcMide_('arranca', arranco);
  if (!r.n) return r;
  var pr = cuatroLPreparar_(r.rol);   // el mismo encargo, sistema y herramientas que la API
  var q = cuatroCcCon_(id, function (s, ahora) {
    var t = s.turno; if (!pr.ok || !t || t.n !== r.n) { if (t && t.n === r.n) s.turno = null; if (pr.ok) cuatroLCambia_(pr.a, pr.desp, pr.hizo); s.prox = ahora + 4000; return { ok: true, espera: 4 }; }
    t.ultimo = ahora; t.hizo = pr.hizo || [];
    if (pr.desp) {   // entero en la caché; en la propiedad, lo justo para seguir si la caché lo olvida
      try { CacheService.getScriptCache().put('cuatro_cc_desp', JSON.stringify({ id: id, n: t.n, desp: pr.desp }), 900); } catch (x) { console.error('cuatroCcSigue_: ' + x); }
      t.desp = { nota: pr.desp.nota, llego: pr.desp.llego ? { que: pr.desp.llego.que, ref: pr.desp.llego.ref, dato: cuatroCorta_(JSON.stringify(pr.desp.llego.dato || ''), 600) } : null };
    }
    return null;
  });
  if (q) return q;
  var propias = pr.tools.filter(function (t) { return !t.type || !/^web_search/.test(t.type); });
  try { sesAnotar_(r.rol, 'Piensa en Claude Code', 'cerebro'); } catch (x) {}
  return { ok: true, turno: { n: r.n, rol: r.rol, sistema: pr.system, encargo: pr.encargo, herramientas: propias, busca_en_la_web: propias.length < pr.tools.length, usos_max: CUATRO_CC_USOS_TURNO_ } };
}
/* cuatro_usar { n, herramienta, entrada }: una herramienta del turno abierto. → { ok, resultado, fin } (fin: el turno cerró) */
function cuatroCcUsar_(id, b) {
  if (JSON.stringify(b.entrada || {}).length > CUATRO_CC_ENTRADA_MAX_) return { ok: false, error: 'La entrada es muy grande: resume (máximo ' + CUATRO_CC_ENTRADA_MAX_ + ' letras).', fin: false };
  var primero = 0, chk = cuatroCcCon_(id, function (s, ahora) {
    var t = s.turno; s.visto = ahora;
    if (!t || t.n !== Number(b.n)) return { ok: false, error: 'Ese turno ya lo sigue otro.', fin: true };
    var e = cuatroCcEstadoE_(), a = e.agentes[t.rol], ped = cuatroPedido_(e, s.pedido);
    if (a.estado !== 'trabajando' || a.pedido !== s.pedido || (a.parte || '') !== t.parte) { s.turno = null; return { ok: false, error: 'Ese turno ya cerró.', fin: true }; }
    if (ahora - (Number(t.en_uso) || 0) < 90000) return { ok: false, reintenta: true, espera: 5, fin: false };   // uno a la vez, como la API
    var nombres = cuatroLHerramientas_(a.como || t.rol, ped, []).map(function (x) { return x.name; }).filter(function (x) { return x !== 'web_search'; });
    if (nombres.indexOf(String(b.herramienta || '')) < 0) return { ok: false, error: 'Esa no es una de tus herramientas: ' + nombres.join(', ') + '.', fin: false };
    if (t.usos >= CUATRO_CC_USOS_TURNO_) { s.turno = null; return { ok: false, sin_usos: true, rol: t.rol, error: 'Usaste tus ' + CUATRO_CC_USOS_TURNO_ + ' pasos de este turno.', fin: true }; }
    if (!t.usos) primero = ahora - t.desde;
    t.usos++; s.usos++; t.ultimo = t.en_uso = s.ocio = ahora;
    return { ok: true, rol: t.rol, ped: ped };
  });
  if (chk.sin_usos) cuatroLNoSigue_(chk.rol, 'Usó sus ' + CUATRO_CC_USOS_TURNO_ + ' pasos en Claude Code sin cerrar su turno.');
  if (!chk.ok) return chk;
  if (primero) cuatroCcMide_('cc', primero);
  var adm = agPrincipal_(); if (!adm || !esAdminPrincipal_(adm)) return { ok: false, error: 'sin administrador principal', fin: true };
  if (chk.rol === 'coordinador') CUATRO_L_ESP_ = cuatroLCandidatos_(chk.ped);   // la misma lista de la Agencia que vio en su encargo (Decisión 072)
  var entrada = b.entrada && typeof b.entrada === 'object' && !Array.isArray(b.entrada) ? b.entrada : {}, out;
  try { out = cuatroLUsar_(adm, chk.rol, String(b.herramienta), entrada, 0, 0); } catch (x) { console.error('cuatroCcUsar_: ' + x); out = { r: { ok: false, error: 'No se pudo: ' + cuatroCorta_(String(x), 160) } }; }
  var r = out.r == null ? {} : out.r, c = JSON.stringify(r); if (c.length > 4000) r = { recortado: c.slice(0, 4000) + '…' };
  cuatroCcCon_(id, function (s, ahora) {
    var t = s.turno; if (!t || t.n !== Number(b.n)) return null;
    s.visto = t.ultimo = ahora; t.en_uso = 0; if (out.fin) { s.turno = null; s.prox = ahora + 2000; } else t.hizo = cuatroLHizo_(t.hizo, b.herramienta, entrada, r); return null;
  });
  if (out.fin) cuatroTicProgramar_(CUATRO_L_YA_MS_);   // el equipo sigue ya
  return { ok: true, resultado: r, fin: !!out.fin };
}
/* cuatro_devolver { n, motivo }: la sesión no puede con ese turno: lo hace la API, y los de ese agente en esta sesión también. */
function cuatroCcDevolver_(id, b) {
  var r = cuatroCcCon_(id, function (s, ahora) {
    s.visto = ahora; var t = s.turno; if (!t || t.n !== Number(b.n)) return { ok: true };
    if (s.no.indexOf(t.rol) < 0) s.no.push(t.rol);
    console.log('cuatroCcDevolver_ ' + t.rol + ': ' + cuatroCorta_(b.motivo || '', 160)); cuatroCcSuelta_(s); return { ok: true, tic: true };
  });
  if (r.tic) cuatroTicProgramar_(CUATRO_L_YA_MS_);
  return r;
}

/* Ajustes › Los 4 Fantásticos: { cerebro: 'api' | 'claude_code' | 'fabrica' } (cuatroApi_ ya comprobó que es el principal). */
function cuatroCcFijar_(modo) {
  if (modo !== 'fabrica' && CUATRO_CC_MODOS_.indexOf(String(modo)) < 0) return { ok: false, error: 'No conozco ese cerebro.' };
  if (modo === 'fabrica') cuatroCcP_().deleteProperty(CUATRO_CC_MODO_PROP_); else cuatroCcP_().setProperty(CUATRO_CC_MODO_PROP_, String(modo));
  if (modo === 'api') cuatroCcCandado_(function () { var s = cuatroCcJson_(CUATRO_CC_PROP_); if (s) { cuatroCcSuelta_(s); cuatroCcPoner_(CUATRO_CC_PROP_, null); } }, null);
  else cuatroCcP_().deleteProperty(CUATRO_CC_API_PROP_);   // Juan lo eligió otra vez: se prueba ya
  return { ok: true, que: 'Los 4 piensan con: ' + CUATRO_CC_NOMBRES_[cuatroCcModo_()] + '.' };
}
/* Para Ajustes y el robot: lo elegido, qué pasa ahora y lo medido (segundos). */
function cuatroCcVista_() {
  var d = cuatroCcAhora_(), s = cuatroCcJson_(CUATRO_CC_PROP_), m = cuatroCcJson_(CUATRO_CC_MIDE_PROP_) || {}, seg = function (L) { return L && L.length ? Math.round(cuatroCcMedio_(L) / 100) / 10 : null; };
  return { modo: cuatroCcModo_(), nombres: CUATRO_CC_NOMBRES_, llaves: cuatroCcLlaves_(), ahora: d.cc ? 'claude_code' : 'api', por: d.por,
    sesion: !s || !d.cc ? '' : s.turno ? 'pensando' : s.empezo ? 'lista' : 'arrancando', medido: { arranca_s: seg(m.arranca), sesion_s: seg(m.cc), api_s: seg(m.api) } };
}
