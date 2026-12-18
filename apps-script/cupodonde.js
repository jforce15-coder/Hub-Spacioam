/* ═══ DÓNDE CORRE LO DE FONDO Y LA RESERVA DE HUÉSPEDES (Juan, 18-dic-2026) ═══════════════════════════════════════════
   «Tenemos que evitar que Google se quede sin cupo, porque quedarse sin cupo significa que Alma no va a poder contestar los
   mensajes de los huéspedes. Eso no nos lo podemos permitir. Si ya estamos al límite, mejor que todo se ejecute por GitHub,
   que es gratis.»
   Los hechos (robot cupo_top, 18-dic-2026 ~11:00; specs/2026-12-18-cupo-reserva-huespedes/analisis.md): el cupo que se
   acaba es el de llamadas a internet de Apps Script (UrlFetch por día, de toda la cuenta). En 24 h: 14 697 llamadas = 69 %
   del límite aprendido el 18-nov (21 249). Desde el 60 % el Hub ya pausa lo de fondo, y hoy eso pasa casi todo el día.

   LA FUNCIÓN ÚNICA: cupoDonde_(s) decide dónde corre cada tarea según el % de cupo usado (pirámide, escalón 1): cupoPermite_
   (cupo.js) le pregunta a ella, y las tareas que tienen un camino en GitHub Actions (CUPO_TAREAS_[x][1]) también.
     google · corre en Apps Script, como siempre.
     github · la hace un workflow de GitHub Actions (gratis): GitHub hace las llamadas a internet y le entrega al Hub el
              resultado por doPost en una sola llamada (doPost no gasta este cupo). Desde CUPO_GITHUB_PCT_ (40 %), antes de
              la pausa del 60 %, y solo si el workflow dijo que tiene su llave (cupoGithubListo_).
     espera · lo de fondo sin camino en GitHub, desde el 60 % (como antes); lo que Juan pidió, desde el 85 %.
   RESERVA DE CUPO PARA HUÉSPEDES: desde el 94 % (el último CUPO_RESERVA_HUESPEDES_PCT_, 6 %) se paran lo de fondo, lo
   pedido y el Modo inicio (cupoHuespedesFrena_, la usa uf_ en cupo.js), aunque una tarea de fondo corra dentro del canal
   «Huéspedes». Siguen: huéspedes, WhatsApp, entrar y todo lo de CUPO_VOZ_DEJA_ y CUPO_NUNCA_ (la voz, el chat, Epi, Hola,
   la lectura de las otras apps y la limpieza: decisiones del 1-nov y #836 que siguen en pie). El respaldo de la bandeja
   corre la mitad de seguido (cupoRespaldoMin_). Escalera: 90 % entrar · 94 % huéspedes · 97 % la voz (cupo.js).
   CUPO_TAREAS_: cada paso de procesarCola dice su clase; un paso nuevo sin clase no pasa el check (.github/cupo-donde.js).
   Propiedades (sin PR): CUPO_GITHUB_PCT · CUPO_RESERVA_HUESPEDES_PCT (de 0 a 20; 0 la apaga; fuera de eso, el 6 de
   fábrica) · CUPO_PAUSAR = 0 (solo cuenta).
   Decisión 133 (docs/decisiones/133-reserva-de-huespedes-y-fondo-en-github.md) */
var CUPO_GITHUB_PCT_ = 40;              // desde aquí, lo que tiene camino en GitHub se va a GitHub
var CUPO_RESERVA_HUESPEDES_PCT_ = 6;    // el último 6 % del límite (~1 270 llamadas con 21 249): desde el 94 %
var CUPO_RESERVA_HUESPEDES_MAX_ = 20;   // la propiedad va de 0 a 20; fuera de eso, el valor de fábrica
/* Lo que sigue saliendo en la reserva de cupo para huéspedes (ids de canal): huéspedes, WhatsApp, entrar y todo lo de CUPO_VOZ_DEJA_ y
   CUPO_NUNCA_ (cupo.js). Escrito aquí porque Apps Script no garantiza el orden de los archivos; el check lo compara. */
var CUPO_HUESPEDES_DEJA_ = ['huespedes', 'whatsapp', 'login', 'voz', 'chat', 'epi', 'hola', 'apps', 'sesion', 'documentos', 'limpieza'];
/* Lo que se para en la reserva de cupo para huéspedes: los canales de lo de fondo y el Modo inicio, y toda tarea de clase fondo o pedido. */
var CUPO_HUESPEDES_PARA_ = ['fondo', 'cerebro', 'viajes', 'vigilar', 'inicio'];
var CUPO_RESERVA_HUESPEDES_ERROR_ = 'Cupo de Google en reserva para responder a huéspedes: esto vuelve cuando baje el uso.';
var CUPO_GITHUB_VIGENTE_MS_ = 2 * 3600000;   // GitHub cuenta como listo solo si subió bien en las últimas 2 h
var CUPO_GITHUB_FALLOS_MAX_ = 2;             // 2 fallos seguidos: deja de probar (hasta 2 h después) y avisa a Juan
var CUPO_CLASES_ = ['huespedes', 'alma', 'pedido', 'fondo'];
/* Las tareas: [clase, camino en GitHub ('' si no tiene), 'sin red' si solo usa hojas o Gmail (no gasta este cupo) o
   'pregunta en <función>' si la que le pregunta a cupoPermite_ está más abajo].
     huespedes · responder a huéspedes y lo que lo hace posible: nunca se pausa.
     alma      · la voz, el chat, Epi, la limpieza y lo de turno: no se pausa (Juan, 1-nov), tampoco en la reserva de cupo para huéspedes.
     pedido    · lo que Juan pidió directo y corre después: se pausa en crítico (85 %), Decisión 049.
     fondo     · lo que puede esperar: se pausa desde el 60 % o se va a GitHub desde el 40 %.
   Un paso de fondo o pedido fuera del «if (cupoPermite_('fondo'))» de procesarCola tiene que preguntar adentro (cupoPermite_
   o cupoDondeHoy_) o decir «sin red»: lo revisa .github/cupo-donde.js. */
var CUPO_TAREAS_ = {
  /* procesarCola, fuera de la pausa */
  enviarPropios_: ['huespedes', ''], procesarColaNucleo_: ['huespedes', ''], recepcionProcesar_: ['huespedes', ''],
  progProcesar_: ['huespedes', ''], envioEsperaProcesar_: ['huespedes', ''], earlyRevisar_: ['huespedes', ''],
  extensionRevisar_: ['huespedes', ''], sincronizarInbox_: ['huespedes', ''], revisarSinRespuesta_: ['huespedes', ''],
  hubDespuesProcesar_: ['huespedes', ''], decisionesSalir_: ['huespedes', ''], decisionesProcesar_: ['huespedes', ''],
  usoLuegoVolcar_: ['alma', ''], recibosVolcar_: ['alma', ''], opWaProcesar_: ['alma', ''], nrRevisar_: ['alma', ''],
  diaAvisosProcesar_: ['alma', ''], vozSecProcesar_: ['alma', ''], pendProcesar_: ['alma', ''], chatPreguntasRevisar_: ['alma', ''],
  claudeBorradoresRevisar_: ['alma', ''], chatMarcarCola_: ['alma', ''], vrAdaptCola_: ['alma', ''], vrReservasRefrescar_: ['alma', ''],
  jornadaBandejaRefrescar_: ['alma', ''], fichaListaRenovar_: ['alma', ''], vozCierreProcesar_: ['alma', ''],
  confAudioProcesar_: ['alma', ''], confCerrarViejas_: ['alma', ''], fotoProcesar_: ['alma', ''], socioDeudasRevisar_: ['alma', ''],
  avlProcesar_: ['alma', ''], avisoWaRespaldo_: ['alma', ''], epiSnapSiToca_: ['alma', ''], amlsSiToca_: ['alma', ''],
  amanoPrepararSiToca_: ['alma', ''], vozChicoSiToca_: ['alma', ''],
  claudioRespaldoRevisar_: ['pedido', ''], paraClaudeVozProcesar_: ['pedido', ''], escalarRevisar_: ['pedido', ''],
  paraAlmaRevisar_: ['pedido', ''], pagProcesar_: ['pedido', ''],
  pendLimpiar_: ['fondo', '', 'pregunta en pendContexto_'], promesasRevisar_: ['fondo', ''], vigProcesar_: ['fondo', ''], pubSoloRevisar_: ['fondo', ''],
  lecturaRespaldo_: ['fondo', ''], temasMigrar_: ['fondo', '', 'sin red'], temasRenombrar_: ['fondo', '', 'sin red'],
  buzonRevisar_: ['fondo', '', 'sin red'], ctriProgramado_: ['fondo', '', 'sin red'],
  /* procesarCola, dentro de la pausa del 60 % */
  vozRecoger_: ['fondo', ''], archivoSiToca_: ['fondo', ''], bandejaCodigosReparar_: ['fondo', ''], vozSyncSiToca_: ['fondo', ''],
  contactosProcesar_: ['fondo', ''], contactosConocidosSiToca_: ['fondo', ''], usoMensualSiToca_: ['fondo', ''], microRevisar_: ['fondo', ''],
  mcDirectaSiToca_: ['fondo', ''], socioPlantillaAsegurar_: ['fondo', ''], seguimPlantillaAsegurar_: ['fondo', ''], kmtNotasSiToca_: ['fondo', ''],
  /* Las partes de promesasRevisar_, cada una con su nombre en «Uso» (para medir cuál gasta: era el 1.º el 18-dic, 2 880 al día).
     promesasEscalar_ es de huéspedes: escala lo que se le prometió a un huésped y no se cumplió. */
  promesasEscalar_: ['huespedes', ''], amenAvisosLlegada_: ['fondo', ''], promesasRepasar_: ['fondo', ''], promUnaSiguiente_: ['fondo', ''],
  /* Con camino en GitHub (kv: subir páginas a Cloudflare KV; .github/cupo_kv.py). Lo que Juan unió: se pausa en crítico. */
  publicarKv_: ['pedido', 'kv'], pubWebRevisar_: ['pedido', 'kv']
};

/* LA FUNCIÓN ÚNICA (pura; la prueba .github/cupo-donde.js).
   s: { clase, github (la tarea tiene camino en GitHub y su workflow está listo), pct (% de las últimas 24 h), nivel (verde ·
        fondo · critico · agotado), pausar (false: CUPO_PAUSAR = 0, solo cuenta), umbralGithub, reservaHuespedes }
   → { donde: 'google' | 'github' | 'espera', reserva (estamos en la reserva de cupo para huéspedes), por } */
function cupoDonde_(s) {
  s = s || {};
  var clase = CUPO_CLASES_.indexOf(s.clase) >= 0 ? s.clase : 'fondo', pct = Number(s.pct) || 0, nivel = String(s.nivel || 'verde');
  var umbral = s.umbralGithub != null && !isNaN(Number(s.umbralGithub)) ? Number(s.umbralGithub) : CUPO_GITHUB_PCT_;
  var res = s.reservaHuespedes != null && !isNaN(Number(s.reservaHuespedes)) ? Number(s.reservaHuespedes) : CUPO_RESERVA_HUESPEDES_PCT_;
  var reserva = cupoEnReservaHuespedes_(pct, res);
  var r = function (donde, por) { return { donde: donde, reserva: reserva, por: por || '' }; };
  if (clase === 'huespedes' || clase === 'alma') return r('google');   // huéspedes, la voz y el chat no se pausan (Juan, 1-nov)
  if (s.pausar === false) return r('google');                     // CUPO_PAUSAR = 0: el Hub solo cuenta
  if (s.github && (nivel === 'agotado' || reserva || pct >= umbral)) return r('github', 'el cupo de Google va en ' + Math.round(pct) + ' %: lo hace GitHub, que es gratis');
  if (reserva) return r('espera', 'desde el ' + cupoReservaHuespedesDesde_(res) + ' % el cupo de Google se guarda para responder a huéspedes');
  var pausa = CUPO_PAUSAS_[clase] || CUPO_PAUSAS_.fondo;          // fondo: desde el 60 %; pedido: desde el 85 % (cupo.js)
  if (pausa.indexOf(nivel) >= 0) return r('espera', 'el cupo de Google va en ' + Math.round(pct) + ' %: espera a que baje');
  return r('google');
}

/* La única cuenta de la reserva de cupo para huéspedes (el check prohíbe repetirla suelta): desde qué % y si ya estamos en ella. */
function cupoReservaHuespedesDesde_(res) { return 100 - (Number(res) || 0); }
function cupoEnReservaHuespedes_(pct, res) {
  if (res == null) res = cupoReservaHuespedesPct_();
  return Number(res) > 0 && Number(pct) >= cupoReservaHuespedesDesde_(res);
}
/* ¿uf_ frena esta llamada en la reserva de cupo para huéspedes? id = canal (CUPO_CANALES_), clase = la de la tarea (CUPO_TAREAS_). */
function cupoHuespedesFrena_(id, clase) {
  if (clase === 'fondo' || clase === 'pedido') return true;          // aunque corra en el canal «Huéspedes» (promesasRevisar_)
  if (clase === 'huespedes' || clase === 'alma') return false;
  return CUPO_HUESPEDES_DEJA_.indexOf(id) < 0 && CUPO_HUESPEDES_PARA_.indexOf(id) >= 0;
}
/* Cada cuántos minutos corre el respaldo de la bandeja: en la reserva de cupo para huéspedes, el doble (lo de siempre, 15 → 30). */
function cupoRespaldoMin_() {
  var m = cupoIntervalo_('CUPO_RESPALDO_MIN');
  try { if (cupoEnReserva_().huespedes) m = m * 2; } catch (e) {}
  return m;
}

/* Las propiedades, leídas una sola vez por ejecución (getProperties): cupoPermite_ y cupoDondeHoy_ corren muchas veces. */
var CUPO_PROPS_ = null;
function cupoProp_(k) {
  if (!CUPO_PROPS_) {
    try { var P = PropertiesService.getScriptProperties(); CUPO_PROPS_ = typeof P.getProperties === 'function' ? (P.getProperties() || {}) : null; } catch (e) { CUPO_PROPS_ = null; }
    if (!CUPO_PROPS_) { try { var v = PropertiesService.getScriptProperties().getProperty(k); return v == null ? null : String(v); } catch (e) { return null; } }
  }
  return Object.prototype.hasOwnProperty.call(CUPO_PROPS_, k) ? String(CUPO_PROPS_[k]) : null;
}
function cupoPropPoner_(k, v) {
  try { PropertiesService.getScriptProperties().setProperty(k, String(v)); } catch (e) {}
  if (CUPO_PROPS_) CUPO_PROPS_[k] = String(v);
}
/* Un número de las propiedades (sin PR); fuera de [0, max], el de fábrica. */
function cupoPropNum_(k, def, max) {
  var v = cupoProp_(k);
  if (v !== null && v !== '' && !isNaN(Number(v)) && Number(v) >= 0 && (max == null || Number(v) <= max)) return Number(v);
  return def;
}
function cupoPausar_() { return cupoProp_('CUPO_PAUSAR') !== '0'; }
function cupoGithubPct_() { return cupoPropNum_('CUPO_GITHUB_PCT', CUPO_GITHUB_PCT_); }
function cupoReservaHuespedesPct_() {
  if (!cupoPausar_()) return 0;
  return cupoPropNum_('CUPO_RESERVA_HUESPEDES_PCT', CUPO_RESERVA_HUESPEDES_PCT_, CUPO_RESERVA_HUESPEDES_MAX_);
}
function cupoTareaClase_(nombre) { var t = CUPO_TAREAS_[String(nombre || '')]; return t ? t[0] : ''; }

/* ¿GitHub puede subir a KV? Se anota en CUPO_GITHUB_<CAMINO> = { llave, t, ok_t, fallos, f_t }:
   · { llave } cada vez que el workflow pregunta (tiene o no el secreto; Cloudflare dijo 401/403 → false);
   · { ok: true } solo tras una subida que salió bien (o la llave que Cloudflare confirmó): eso es «listo»;
   · { fallo: true } si una subida falló: a los 2 seguidos deja de probar 2 h y avisa a Juan (cupoGithubFalloAvisar_).
   El Hub decide con «listo» (subió bien en las últimas 2 h); al workflow que pregunta le deja probar con la llave. */
function cupoGithubEstado_(camino) {
  try { return JSON.parse(cupoProp_('CUPO_GITHUB_' + String(camino).toUpperCase()) || 'null') || {}; } catch (e) { return {}; }
}
function cupoGithubAnotar_(camino, cambio) {
  var o = cupoGithubEstado_(camino), ahora = Date.now();
  cambio = cambio || {};
  if ('llave' in cambio) { o.llave = !!cambio.llave; o.t = ahora; }
  if (cambio.ok) { o.llave = true; o.ok_t = ahora; o.fallos = 0; }
  if (cambio.fallo) { o.fallos = (Number(o.fallos) || 0) + 1; o.f_t = ahora; if (cambio.sin_llave) o.llave = false; }
  cupoPropPoner_('CUPO_GITHUB_' + String(camino).toUpperCase(), JSON.stringify(o));
  if (cambio.fallo && o.fallos >= CUPO_GITHUB_FALLOS_MAX_) { try { cupoGithubFalloAvisar_(camino, o); } catch (e) { console.warn('cupoGithubFalloAvisar_: ' + e); } }
  return o;
}
/* Listo para que el Hub le deje el trabajo: tiene la llave y subió bien hace menos de maxMs (2 h por defecto). */
function cupoGithubListo_(camino, maxMs) {
  if (!camino) return false;
  var o = cupoGithubEstado_(camino);
  return !!(o.llave && o.ok_t && Date.now() - Number(o.ok_t) < (maxMs || CUPO_GITHUB_VIGENTE_MS_));
}
/* Puede probar (la respuesta al workflow que pregunta): con la llave, y sin 2 fallos seguidos en las últimas 2 h. */
function cupoGithubPuedeProbar_(camino) {
  var o = cupoGithubEstado_(camino);
  if (!o.llave) return false;
  return !(Number(o.fallos) >= CUPO_GITHUB_FALLOS_MAX_ && Date.now() - Number(o.f_t || 0) < CUPO_GITHUB_VIGENTE_MS_);
}

/* El estado de hoy para cupoDonde_ (el nivel ya cacheado 5 min; nada de internet salvo la lectura de las otras apps, cacheada
   60 min). probar = la pregunta del workflow (cupoGithubPuedeProbar_); si no, el Hub exige una subida buena reciente.
   Si algo falla al medir, corre en Google: un contador roto no debe apagar nada. */
function cupoDondeHoy_(nombre, probar) {
  var t = CUPO_TAREAS_[String(nombre || '')] || ['fondo', ''];
  var o = null; try { o = cupoNivel_(); } catch (e) { return { donde: 'google', reserva: false, por: 'no se pudo medir el cupo' }; }
  var github = !!t[1] && (probar ? cupoGithubPuedeProbar_(t[1]) : cupoGithubListo_(t[1]));
  return cupoDonde_({ clase: t[0], github: github, pct: o.pct, nivel: o.nivel, pausar: cupoPausar_(),
    umbralGithub: cupoGithubPct_(), reservaHuespedes: cupoReservaHuespedesPct_() });
}

/* El aviso a Juan si la reserva de cupo para huéspedes está en peligro: ya estamos en ella, o faltan menos de 5 puntos, o a este ritmo
   se llega hoy. Va en la isla (Decisión 117: pide algo), nivel 2. Lo llama solo cupoAvisarSiToca_ (cupo.js), que lleva la
   cuenta de «uno al día» y la marca solo si el aviso salió. */
var CUPO_HUESP_AVISO_MARGEN_ = 5;
function cupoHuespedesPeligro_(o, res) {
  if (!o || !(res > 0) || o.nivel === 'agotado') return false;
  var desde = cupoReservaHuespedesDesde_(res);
  return Number(o.pct) >= desde - CUPO_HUESP_AVISO_MARGEN_ || (!o.alcanza && Number(o.proyeccion) >= desde);
}
function cupoHuespedesAvisar_(o, res) {
  var adm = agPrincipal_(); if (!adm) return false;
  var antes = CUPO_EN_AVISO_; CUPO_EN_AVISO_ = true;   // el aviso también llama a internet: que no se revise a sí mismo
  try {
    avisoPoner_(adm, 'cupo_huespedes', { pct: Math.round(Number(o.pct) || 0), desde: cupoReservaHuespedesDesde_(res), hora: o.horaAgotado || '', dura: o.reservaDuraH != null ? o.reservaDuraH : '' }, null, { nivel: 2, origen: 'cupo' });
    return true;
  } catch (e) { console.warn('cupoHuespedesAvisar_: ' + e); return false; } finally { CUPO_EN_AVISO_ = antes; }
}
/* GitHub falló 2 veces seguidas al subir a KV: el Hub vuelve a subir y Juan lo sabe (Notificaciones, nivel 2, uno al día). */
function cupoGithubFalloAvisar_(camino, o) {
  var P = PropertiesService.getScriptProperties(), dia = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd'), k = 'CUPO_GITHUB_AVISO_' + String(camino).toUpperCase();
  if (P.getProperty(k) === dia) return false;
  cupoAvisar_('GitHub no pudo subir las páginas a Cloudflare ' + o.fallos + ' veces seguidas' + (o.llave === false ? ' (Cloudflare no aceptó la llave CLOUDFLARE_KV_TOKEN de los secretos de GitHub)' : '')
    + '. Las sube el Hub mientras tanto, gastando cupo de Google. Revisa ese secreto en GitHub.', false);
  P.setProperty(k, dia);
  return true;
}
