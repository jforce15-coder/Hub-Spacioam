/* ═══ LOS 4 PIENSAN CON DOS CEREBROS: LA API Y CLAUDE CODE (Juan, 26-dic-2026) ═══════════════════════════════════════════
   Decisión 218 (docs/decisiones/218-los-4-con-dos-cerebros.md)
   Juan, 26-dic-2026: «que los 4 puedan trabajar con Claude Code como cerebro». Juan, 23-dic-2026 (regla fija): «el proceso
   es siempre el mismo… el cerebro solo se cambia». Juan, 26-dic-2026, sobre la lentitud: «no debería de tomar nada de tiempo».

   APAGADO hasta que en Ajustes › Llaves estén las tres cosas de la rutina propia de Los 4: su puerta (CUATRO_RUTINA_PUERTA,
   el Worker infra/cloudflare/los4-puerta.js), su llave (CUATRO_RUTINA_TOKEN) y su ID (CUATRO_RUTINA_ID); cómo se crean:
   docs/infra/rutina-los-4.md. Si falta una, todo va por la API, y una sesión abierta se cierra.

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
     · Una herramienta corriendo es de quien la pidió (cuatroCcEnUso_): nadie toma ese turno hasta que termine. Cada uso lleva su
       número (u): repetido, vuelve lo guardado y no se hace otra vez.
   Seguridad: aquí sí entra lo que viene de afuera (páginas, búsquedas), por eso la rutina es propia: sin repositorios ni
   conectores y con la red cerrada a su puerta, que solo llega a este Hub. Nunca la rutina de Claudio (tiene git y red). Un pedido
   con algo privado, o que no se sabe (ped.privado, salvo 0: cuatroLSoloApi_, cuatrolanzar.js), va solo por la API; si se vuelve privado a la mitad, la sesión se
   cierra. La llave es de una sesión y de un pedido, vence a los 90 min, el Hub guarda solo su huella y solo abre las
   herramientas del turno abierto.
   Check con dobles: .github/cuatro-cerebro.js. */

var CUATRO_CC_MODOS_ = ['api', 'claude_code'], CUATRO_CC_FABRICA_ = 'claude_code';
var CUATRO_CC_NOMBRES_ = { api: 'Todo por la API', claude_code: 'Claude Code y la API' };
var CUATRO_CC_MODO_PROP_ = 'CUATRO_CEREBRO', CUATRO_CC_PROP_ = 'CUATRO_CC', CUATRO_CC_API_PROP_ = 'CUATRO_CC_API_HASTA', CUATRO_CC_MIDE_PROP_ = 'CUATRO_CC_MIDE';
var CUATRO_CC_EMPIEZA_MS_ = 3 * 60000;        // sin preguntar «¿qué sigue?» en 3 min: no arrancó
var CUATRO_CC_PRONTO_MS_ = 5000;              // vuelve a preguntar antes de esto: se le puede ceder el turno (s.prox, lo que se le dijo que esperara)
var CUATRO_CC_CEDE_MS_ = 7000;                // lo más que el tic espera a que tome el turno; después, la API
var CUATRO_CC_CALLA_MS_ = 90000, CUATRO_CC_CALLA_BUSCA_MS_ = 240000;   // callada a medio turno (el Buscador busca sin pasar por el Hub)
var CUATRO_CC_USO_MS_ = 7 * 60000;            // una herramienta corriendo: más de lo que dura una ejecución de Apps Script (6 min)
var CUATRO_CC_SOLO_API_ = { hospitable: 1, bloquear_calendario: 1, pedir_a_alma: 1, safari: 1 };   // traen algo privado: ese pedido sigue por la API
var CUATRO_CC_MOTIVOS_ = ['sin_busqueda', 'no_puedo', 'error'];   // por qué devuelve un turno; lo demás se anota como «otro»
var CUATRO_CC_FIN_ = { ok: false, error: 'Este pedido ya no sigue aquí.', fin: true, fin_sesion: true };
var CUATRO_CC_OCIO_MS_ = 5 * 60000;           // sin turnos: se cierra; si vuelve el trabajo, se abre otra
var CUATRO_CC_VENCE_MS_ = 90 * 60000, CUATRO_CC_API_MS_ = 3 * 3600000, CUATRO_CC_SIN_API_MS_ = 10 * 60000;
var CUATRO_CC_SESIONES_MAX_ = 3, CUATRO_CC_USOS_TURNO_ = 12, CUATRO_CC_USOS_MAX_ = 150, CUATRO_CC_ENTRADA_MAX_ = 8000, CUATRO_CC_MUESTRAS_ = 5;

function cuatroCcP_() { return PropertiesService.getScriptProperties(); }
function cuatroCcJson_(k) { try { return JSON.parse(cuatroCcP_().getProperty(k) || 'null'); } catch (e) { return null; } }
function cuatroCcPoner_(k, v) { if (v) cuatroCcP_().setProperty(k, JSON.stringify(v)); else cuatroCcP_().deleteProperty(k); }
function cuatroCcCandado_(fn, ocupado) { return conCandado_(fn, { espera: 20000, ocupado: ocupado }); }
function cuatroCcModo_() { var m = String(cuatroCcP_().getProperty(CUATRO_CC_MODO_PROP_) || ''); return CUATRO_CC_MODOS_.indexOf(m) >= 0 ? m : CUATRO_CC_FABRICA_; }
/* La única dirección que la sesión conoce: su puerta. Solo la del Worker los4-puerta; con otra, como si no estuviera. */
function cuatroCcPuerta_() { var u = String(cuatroCcP_().getProperty('CUATRO_RUTINA_PUERTA') || '').trim().replace(/\/$/, ''); return /^https:\/\/los4-puerta\.[a-z0-9-]+\.workers\.dev$/.test(u) ? u : ''; }
function cuatroCcLlaves_() { var p = cuatroCcP_(); return !!(p.getProperty('CUATRO_RUTINA_TOKEN') && p.getProperty('CUATRO_RUTINA_ID') && cuatroCcPuerta_()); }
function cuatroCcHuella_(llave) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(llave || ''))); }
function cuatroCcEstadoE_() { return cuatroCon_(CUATRO_PROP_, function () { return {}; }).estado; }

/* ── Lo puro (lo prueba .github/cuatro-cerebro.js) ── */
/* ¿Se puede usar Claude Code ahora? o: { modo, llaves, planLleno, apiHasta, ahora } → { cc, por } */
function cuatroCcDonde_(o) {
  if (o.modo !== 'claude_code') return { cc: false, por: 'elegiste todo por la API' };
  if (!o.llaves) return { cc: false, por: 'falta la rutina de Los 4 o su puerta en Ajustes › Llaves' };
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
/* ¿Corre todavía una herramienta que pidió la sesión? */
function cuatroCcEnUso_(s, ahora) { return !!(s && s.turno && s.turno.en_uso && ahora - s.turno.en_uso < CUATRO_CC_USO_MS_); }
/* La sesión s frente al turno de a. → 'api' | 'espera' (lo está pensando) | 'callada' | 'cede' (lista: que lo tome) | 'no_arranco' | 'arranca' */
function cuatroCcVe_(s, a, ahora) {
  var t = s && s.turno, suyo = !!(t && a && s.pedido === a.pedido && t.rol === a.rol && t.parte === (a.parte || ''));
  if (suyo && cuatroCcEnUso_(s, ahora)) return 'espera';   // aunque venza o se cierre: primero termina lo que corre
  if (!s || !a || s.muerta || s.pedido !== a.pedido || ahora - s.desde > CUATRO_CC_VENCE_MS_) return 'api';
  if (!s.empezo) return ahora - s.desde > CUATRO_CC_EMPIEZA_MS_ ? 'no_arranco' : 'arranca';
  if (suyo) return ahora - t.ultimo > ((a.como || a.rol) === 'buscador' ? CUATRO_CC_CALLA_BUSCA_MS_ : CUATRO_CC_CALLA_MS_) ? 'callada' : 'espera';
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
/* ¿La sesión puede seguir? Con sus llaves, sin vencer y con un pedido sin nada privado. e: el estado de Los 4 */
function cuatroCcVale_(s, e, ahora) { var p = cuatroPedido_(e, s.pedido); return !s.muerta && !(p && p.privado !== 0) && ahora - s.desde <= CUATRO_CC_VENCE_MS_ && cuatroCcLlaves_(); }
/* Cerrar la sesión. Con una herramienta corriendo queda «muerta»: no recibe nada más, y el turno pasa a la API cuando termine. (Con el candado.) */
function cuatroCcCierra_(s, ahora) {
  if (cuatroCcEnUso_(s, ahora)) { s.muerta = 1; s.cede = null; cuatroCcPoner_(CUATRO_CC_PROP_, s); return; }
  cuatroCcSuelta_(s); cuatroCcPoner_(CUATRO_CC_PROP_, null);
}
/* El tic, cuando a rol le toca pensar. → { api: true } = piensa la API, ahora · { que } = lo tiene la sesión. */
function cuatroCcTic_(rol) {
  if (!cuatroCcJson_(CUATRO_CC_PROP_)) return { api: true };
  var fin = Date.now() + CUATRO_CC_CEDE_MS_;
  for (;;) {
    var r = cuatroCcCandado_(function () {
      var ahora = Date.now(), s = cuatroCcJson_(CUATRO_CC_PROP_), e = cuatroCcEstadoE_(), a = e.agentes[rol];
      if (s && !cuatroCcVale_(s, e, ahora)) { cuatroCcCierra_(s, ahora); s = cuatroCcJson_(CUATRO_CC_PROP_); }
      var ve = cuatroCcVe_(s, a, ahora);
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
    if (s && !cuatroCcVale_(s, e, ahora)) { cuatroCcCierra_(s, ahora); if (cuatroCcJson_(CUATRO_CC_PROP_)) return { no: true }; s = null; }   // con algo corriendo, no se abre otra encima
    if (s && (s.turno || (sirve(s.pedido) && (!s.empezo || ahora - s.visto < CUATRO_CC_EMPIEZA_MS_)))) return { ya: true };
    var ped = e.pedidos.filter(function (p) { return p.estado === 'en_curso' && !p.prueba && p.privado === 0 && sirve(p.id) && (Number(p.sesiones_cc) || 0) < CUATRO_CC_SESIONES_MAX_; })[0];
    if (!ped) return { no: true };
    var n = { id: 'c4' + ahora, huella: cuatroCcHuella_(llave), pedido: ped.id, desde: ahora, empezo: 0, visto: 0, prox: 0, ocio: ahora, n: 0, usos: 0, no: [], turno: null, cede: null, sinApi: s && s.sinApi || 0 };
    cuatroCcPoner_(CUATRO_CC_PROP_, n);   // antes de lanzar: puede preguntar antes de que vuelva la llamada
    cuatroCon_(CUATRO_PROP_, function (e2) { var p = cuatroPedido_(e2, ped.id); if (p) p.sesiones_cc = (Number(p.sesiones_cc) || 0) + 1; return {}; });
    return { s: n };
  }, { no: true });
  if (!q.s) return !!q.ya;
  var lz = claudioRutinaLanzar_({ id: q.s.id, llave: llave, respuesta_url: cuatroCcPuerta_(), tipo: 'los_4' }, 'cuatro');
  if (!lz.ok) { cuatroCcCandado_(function () { cuatroCcRespaldo_(q.s, lz.motivo); }, null); return false; }
  return true;
}
/* La API no contestó a medio turno: lo sigue la sesión, con lo ya hecho. → true si hay quien lo siga */
function cuatroCcToma_(a, desp, hizo) {
  if (!cuatroCcLlaves_() || !cuatroCcAhora_().cc) return false;
  var p0 = cuatroPedido_(cuatroCcEstadoE_(), a.pedido); if (!p0 || p0.privado !== 0) return false;   // lo privado espera a la API
  var s0 = cuatroCcJson_(CUATRO_CC_PROP_); if (s0 && s0.pedido === a.pedido && (s0.no || []).indexOf(a.rol) >= 0) return false;
  if (!cuatroCcLlamar_(true)) return false;
  return cuatroCcCandado_(function () {
    var s = cuatroCcJson_(CUATRO_CC_PROP_); if (!s || s.muerta || s.pedido !== a.pedido) return false;   // la sesión es de otro pedido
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
  if (Date.now() - s.desde > CUATRO_CC_VENCE_MS_ || !cuatroCcLlaves_()) return cuatroCcFinSesion_(s.id);
  return b.action === 'cuatro_sigue' ? cuatroCcSigue_(s.id) : b.action === 'cuatro_usar' ? cuatroCcUsar_(s.id, b) : b.action === 'cuatro_devolver' ? cuatroCcDevolver_(s.id, b) : { ok: false, error: 'acción' };
}
/* Cambiar el estado de ESTA sesión, con el candado. fn(s, ahora) → lo que devuelve; s.fin = true la cierra. muerta: true = también con la
   sesión ya cerrada (solo para anotar cómo terminó lo que corría). */
function cuatroCcCon_(id, fn, muerta) {
  return cuatroCcCandado_(function () {
    var s = cuatroCcJson_(CUATRO_CC_PROP_); if (!s || s.id !== id || (s.muerta && !muerta)) return { ok: false, error: 'llave', fin_sesion: true };
    var ahora = Date.now(), r = fn(s, ahora); if (s.fin) { delete s.fin; cuatroCcCierra_(s, ahora); } else cuatroCcPoner_(CUATRO_CC_PROP_, s); return r;
  }, { ok: false, reintenta: true, espera: 3 });
}
function cuatroCcFinSesion_(id) { return cuatroCcCon_(id, function (s) { s.fin = true; return { ok: true, fin_sesion: true }; }); }
/* cuatro_sigue: el turno que toca, o cuántos segundos esperar. Sin un tic corriendo lo toma ya, sin esperar el disparador. */
function cuatroCcSigue_(id) {
  var arranco = 0;
  var r = cuatroCcCon_(id, function (s, ahora) {
    if (!s.empezo) { s.empezo = ahora; arranco = ahora - s.desde; }
    s.visto = ahora;
    if (cuatroCcEnUso_(s, ahora)) { s.prox = ahora + 5000; return { ok: true, espera: 5 }; }   // lo que pidió sigue corriendo
    cuatroCcSuelta_(s);   // si preguntó con un turno abierto, lo perdió: se le da otra vez con lo ya hecho
    var e = cuatroCcEstadoE_(), ped = cuatroPedido_(e, s.pedido);
    if (!cuatroCcVale_(s, e, ahora)) { s.fin = true; return { ok: true, fin_sesion: true, tic: 1 }; }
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
  if (r.tic) { cuatroTicProgramar_(CUATRO_L_YA_MS_); delete r.tic; }
  if (!r.n) return r;
  var pr = cuatroLPreparar_(r.rol);   // el mismo encargo, sistema y herramientas que la API
  var q = cuatroCcCon_(id, function (s, ahora) {
    var t = s.turno; if (!pr.ok || !t || t.n !== r.n) { if (t && t.n === r.n) s.turno = null; if (pr.ok) cuatroLCambia_(pr.a, pr.desp, pr.hizo); s.prox = ahora + 4000; return { ok: true, espera: 4 }; }
    /* Algo privado entró mientras se armaba el encargo: no sale de aquí. La marca se pone antes que el dato (cuatroLContextoEscribir_). */
    if (!cuatroCcVale_(s, cuatroCcEstadoE_(), ahora)) { s.turno = null; cuatroLCambia_(pr.a, pr.desp, pr.hizo); s.fin = true; return { ok: true, fin_sesion: true, tic: 1 }; }
    t.ultimo = ahora; t.hizo = pr.hizo || [];
    if (pr.desp) {   // entero en la caché; en la propiedad, lo justo para seguir si la caché lo olvida
      try { CacheService.getScriptCache().put('cuatro_cc_desp', JSON.stringify({ id: id, n: t.n, desp: pr.desp }), 900); } catch (x) { console.error('cuatroCcSigue_: ' + x); }
      t.desp = { nota: pr.desp.nota, llego: pr.desp.llego ? { que: pr.desp.llego.que, ref: pr.desp.llego.ref, dato: cuatroCorta_(JSON.stringify(pr.desp.llego.dato || ''), 600) } : null };
    }
    return null;
  });
  if (q) { if (q.tic) { cuatroTicProgramar_(CUATRO_L_YA_MS_); delete q.tic; } return q; }
  var propias = pr.tools.filter(function (t) { return !t.type || !/^web_search/.test(t.type); });
  try { sesAnotar_(r.rol, 'Piensa en Claude Code', 'cerebro'); } catch (x) {}
  return { ok: true, turno: { n: r.n, rol: r.rol, sistema: pr.system, encargo: pr.encargo, herramientas: propias, busca_en_la_web: propias.length < pr.tools.length, usos_max: CUATRO_CC_USOS_TURNO_ } };
}
/* cuatro_usar { n, u, herramienta, entrada }: una herramienta del turno abierto; u sube en cada uso. → { ok, resultado, fin } (fin: el
   turno cerró). Con el mismo u, lo guardado: nunca se hace dos veces. */
function cuatroCcUsar_(id, b) {
  if (JSON.stringify(b.entrada || {}).length > CUATRO_CC_ENTRADA_MAX_) return { ok: false, error: 'La entrada es muy grande: resume (máximo ' + CUATRO_CC_ENTRADA_MAX_ + ' letras).', fin: false };
  var u = Number(b.u), h = String(b.herramienta || ''); if (!(u >= 1 && u % 1 === 0)) return { ok: false, error: 'Falta u: el número de este uso (1, 2, 3…).', fin: false };
  var primero = 0, chk = cuatroCcCon_(id, function (s, ahora) {
    var t = s.turno; s.visto = ahora;
    if (!cuatroCcVale_(s, cuatroCcEstadoE_(), ahora)) { s.fin = true; return { privado: true }; }
    if (s.ult && s.ult.n === Number(b.n) && u <= s.ult.u) return cuatroCcEnUso_(s, ahora) ? { ok: false, reintenta: true, espera: 5, fin: false } : { rep: true, fin: !(t && t.n === s.ult.n) };
    if (!t || t.n !== Number(b.n)) return { ok: false, error: 'Ese turno ya lo sigue otro.', fin: true };
    var e = cuatroCcEstadoE_(), a = e.agentes[t.rol], ped = cuatroPedido_(e, s.pedido);
    if (a.estado !== 'trabajando' || a.pedido !== s.pedido || (a.parte || '') !== t.parte) { s.turno = null; return { ok: false, error: 'Ese turno ya cerró.', fin: true }; }
    if (cuatroCcEnUso_(s, ahora)) return { ok: false, reintenta: true, espera: 5, fin: false };   // uno a la vez, como la API
    var nombres = cuatroLHerramientas_(a.como || t.rol, ped, []).map(function (x) { return x.name; }).filter(function (x) { return x !== 'web_search'; });
    if (nombres.indexOf(h) < 0) return { ok: false, error: 'Esa no es una de tus herramientas: ' + nombres.join(', ') + '.', fin: false };
    /* Lo que trae algo privado no se hace aquí: el pedido queda marcado y ese turno lo sigue la API. */
    if (CUATRO_CC_SOLO_API_[h] || (h === 'mensaje' && b.entrada && b.entrada.para === 'huesped')) { cuatroLSoloApi_(s.pedido); s.fin = true; return { privado: true }; }
    if (t.usos >= CUATRO_CC_USOS_TURNO_) { s.turno = null; return { ok: false, sin_usos: true, rol: t.rol, error: 'Usaste tus ' + CUATRO_CC_USOS_TURNO_ + ' pasos de este turno.', fin: true }; }
    if (!t.usos) primero = ahora - t.desde;
    s.ult = { n: t.n, u: u };   // antes de hacerlo: si se corta a la mitad, tampoco se repite
    t.usos++; s.usos++; t.ultimo = t.en_uso = s.ocio = ahora;
    return { ok: true, rol: t.rol, ped: ped };
  });
  if (chk.privado) { cuatroTicProgramar_(CUATRO_L_YA_MS_); return CUATRO_CC_FIN_; }
  if (chk.rep) {
    var g = null; try { g = JSON.parse(CacheService.getScriptCache().get('cuatro_cc_uso') || 'null'); } catch (x) {}
    return { ok: true, repetido: true, resultado: g && g.id === id && g.n === Number(b.n) && g.u === u ? g.r : { que: 'Ese paso ya se pidió y no se repite. Sigue con el próximo.' }, fin: chk.fin };
  }
  if (chk.sin_usos) cuatroLNoSigue_(chk.rol, 'Usó sus ' + CUATRO_CC_USOS_TURNO_ + ' pasos en Claude Code sin cerrar su turno.');
  if (!chk.ok) return chk;
  if (primero) cuatroCcMide_('cc', primero);
  var adm = agPrincipal_(); if (!adm || !esAdminPrincipal_(adm)) return { ok: false, error: 'sin administrador principal', fin: true };
  if (chk.rol === 'coordinador') CUATRO_L_ESP_ = cuatroLCandidatos_(chk.ped);   // la misma lista de la Agencia que vio en su encargo (Decisión 072)
  var entrada = b.entrada && typeof b.entrada === 'object' && !Array.isArray(b.entrada) ? b.entrada : {}, out;
  try { out = cuatroLUsar_(adm, chk.rol, String(b.herramienta), entrada, 0, 0); } catch (x) { console.error('cuatroCcUsar_: ' + x); out = { r: { ok: false, error: 'No se pudo: ' + cuatroCorta_(String(x), 160) } }; }
  var r = out.r == null ? {} : out.r, c = JSON.stringify(r); if (c.length > 4000) r = { recortado: c.slice(0, 4000) + '…' };
  var fin = null, anota = function (s, ahora) {
    var t = s.turno, sigue = !s.muerta && cuatroCcVale_(s, cuatroCcEstadoE_(), ahora); if (!sigue) s.fin = true;
    if (!t || t.n !== Number(b.n)) return { sigue: sigue };
    s.visto = t.ultimo = ahora; t.en_uso = 0; if (out.fin) { s.turno = null; s.prox = ahora + 2000; } else t.hizo = cuatroLHizo_(t.hizo, b.herramienta, entrada, r);
    if (sigue) try { CacheService.getScriptCache().put('cuatro_cc_uso', JSON.stringify({ id: id, n: t.n, u: u, r: r }), 5400); } catch (x) { console.error('cuatroCcUsar_: ' + x); }
    return { sigue: sigue };
  };
  for (var i = 0; i < 3; i++) { fin = cuatroCcCon_(id, anota, true); if (!fin.reintenta) break; }   // sin anotarlo, el turno quedaría tomado 7 min
  if (!fin.sigue) { cuatroTicProgramar_(CUATRO_L_YA_MS_); return CUATRO_CC_FIN_; }   // se cerró o algo privado entró a la mitad: el resultado queda para la API
  if (out.fin) cuatroTicProgramar_(CUATRO_L_YA_MS_);   // el equipo sigue ya
  return { ok: true, resultado: r, fin: !!out.fin };
}
/* cuatro_devolver { n, motivo } (motivo: de CUATRO_CC_MOTIVOS_): la sesión no puede con ese turno: lo hace la API, y los de ese agente en esta sesión también. */
function cuatroCcDevolver_(id, b) {
  var r = cuatroCcCon_(id, function (s, ahora) {
    s.visto = ahora; var t = s.turno; if (!t || t.n !== Number(b.n)) return { ok: true };
    if (cuatroCcEnUso_(s, ahora)) return { ok: false, reintenta: true, espera: 5 };
    if (s.no.indexOf(t.rol) < 0) s.no.push(t.rol);
    console.log('cuatroCcDevolver_ ' + t.rol + ': ' + (CUATRO_CC_MOTIVOS_.indexOf(String(b.motivo)) >= 0 ? b.motivo : 'otro')); cuatroCcSuelta_(s); return { ok: true, tic: true };
  });
  if (r.tic) cuatroTicProgramar_(CUATRO_L_YA_MS_);
  return r;
}

/* Ajustes › Los 4 Fantásticos: { cerebro: 'api' | 'claude_code' | 'fabrica' } (cuatroApi_ ya comprobó que es el principal). */
function cuatroCcFijar_(modo) {
  if (modo !== 'fabrica' && CUATRO_CC_MODOS_.indexOf(String(modo)) < 0) return { ok: false, error: 'No conozco ese cerebro.' };
  if (modo === 'fabrica') cuatroCcP_().deleteProperty(CUATRO_CC_MODO_PROP_); else cuatroCcP_().setProperty(CUATRO_CC_MODO_PROP_, String(modo));
  if (modo === 'api') cuatroCcCandado_(function () { var s = cuatroCcJson_(CUATRO_CC_PROP_); if (s) cuatroCcCierra_(s, Date.now()); }, null);
  else cuatroCcP_().deleteProperty(CUATRO_CC_API_PROP_);   // Juan lo eligió otra vez: se prueba ya
  return { ok: true, que: 'Los 4 piensan con: ' + CUATRO_CC_NOMBRES_[cuatroCcModo_()] + '.' };
}
/* Para Ajustes y el robot: lo elegido, qué pasa ahora y lo medido (segundos). */
function cuatroCcVista_() {
  var d = cuatroCcAhora_(), s = cuatroCcJson_(CUATRO_CC_PROP_), m = cuatroCcJson_(CUATRO_CC_MIDE_PROP_) || {}, seg = function (L) { return L && L.length ? Math.round(cuatroCcMedio_(L) / 100) / 10 : null; };
  return { modo: cuatroCcModo_(), nombres: CUATRO_CC_NOMBRES_, llaves: cuatroCcLlaves_(), ahora: d.cc ? 'claude_code' : 'api', por: d.por,
    sesion: !s || s.muerta || !d.cc ? '' : s.turno ? 'pensando' : s.empezo ? 'lista' : 'arrancando', medido: { arranca_s: seg(m.arranca), sesion_s: seg(m.cc), api_s: seg(m.api) } };
}
