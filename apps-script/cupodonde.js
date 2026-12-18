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
   RESERVA DE HUÉSPEDES: el último CUPO_RESERVA_HUESPEDES_PCT_ (6 %) del límite es solo para responder a huéspedes (Hospitable
   y WhatsApp) y entrar: ahí uf_ no deja salir nada más (cupoReservaFrena_, cupo.js), ni aunque corra dentro del canal
   «Huéspedes» si su tarea está registrada como de fondo. La URL firmada de la voz sigue pasando (esencial, #737).
   CUPO_TAREAS_: cada paso de procesarCola dice su clase; un paso nuevo sin clase no pasa el check (.github/cupo-donde.js).
   Propiedades (sin PR): CUPO_GITHUB_PCT · CUPO_RESERVA_HUESPEDES_PCT (0 la apaga) · CUPO_PAUSAR = 0 (solo cuenta).
   Decisión 130 (docs/decisiones/130-reserva-de-huespedes-y-fondo-en-github.md) */
var CUPO_GITHUB_PCT_ = 40;              // desde aquí, lo que tiene camino en GitHub se va a GitHub
var CUPO_RESERVA_HUESPEDES_PCT_ = 6;    // el último 6 % del límite: solo huéspedes y entrar (~1 270 llamadas con 21 249)
var CUPO_HUESPEDES_DEJA_ = ['huespedes', 'whatsapp', 'login'];   // los canales que salen en la reserva de huéspedes
var CUPO_RESERVA_HUESPEDES_ERROR_ = 'Cupo de Google en reserva para responder a huéspedes: esto vuelve cuando baje el uso.';
var CUPO_GITHUB_VIGENTE_MS_ = 48 * 3600000;   // el «tengo la llave» de un workflow vale 2 días: si deja de preguntar, vuelve a Google
var CUPO_CLASES_ = ['huespedes', 'alma', 'pedido', 'fondo'];
/* Las tareas: [clase, camino en GitHub ('' si no tiene), 'sin red' si solo usa hojas o Gmail (no gasta este cupo) o
   'pregunta en <función>' si la que le pregunta a cupoPermite_ está más abajo].
     huespedes · responder a huéspedes y lo que lo hace posible: nunca se pausa y es dueña de la reserva.
     alma      · la voz, el chat, Epi, la limpieza y lo de turno: no se pausa (Juan, 1-nov), salvo en la reserva de huéspedes.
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
  /* Las partes de promesasRevisar_, cada una con su nombre en «Uso» (para medir cuál gasta: era el 1.º el 18-dic, 2 880 al día). */
  promesasEscalar_: ['fondo', ''], amenAvisosLlegada_: ['fondo', ''], promesasRepasar_: ['fondo', ''], promUnaSiguiente_: ['fondo', ''],
  /* Con camino en GitHub (kv: subir páginas a Cloudflare KV; .github/cupo_kv.py). Lo que Juan unió: se pausa en crítico. */
  publicarKv_: ['pedido', 'kv'], pubWebRevisar_: ['pedido', 'kv']
};

/* LA FUNCIÓN ÚNICA (pura; la prueba .github/cupo-donde.js).
   s: { clase, github (la tarea tiene camino en GitHub y su workflow está listo), pct (% de las últimas 24 h), nivel (verde ·
        fondo · critico · agotado), pausar (false: CUPO_PAUSAR = 0, solo cuenta), umbralGithub, reservaHuespedes }
   → { donde: 'google' | 'github' | 'espera', reserva (estamos en la reserva de huéspedes), por } */
function cupoDonde_(s) {
  s = s || {};
  var clase = CUPO_CLASES_.indexOf(s.clase) >= 0 ? s.clase : 'fondo', pct = Number(s.pct) || 0, nivel = String(s.nivel || 'verde');
  var umbral = s.umbralGithub != null && !isNaN(Number(s.umbralGithub)) ? Number(s.umbralGithub) : CUPO_GITHUB_PCT_;
  var res = s.reservaHuespedes != null && !isNaN(Number(s.reservaHuespedes)) ? Number(s.reservaHuespedes) : CUPO_RESERVA_HUESPEDES_PCT_;
  var reserva = res > 0 && pct >= 100 - res;
  var r = function (donde, por) { return { donde: donde, reserva: reserva, por: por || '' }; };
  if (clase === 'huespedes') return r('google');                  // la reserva es suya: nunca se mueve ni se pausa
  if (s.pausar === false) return r('google');                     // CUPO_PAUSAR = 0: el Hub solo cuenta
  if (s.github && (nivel === 'agotado' || reserva || pct >= umbral)) return r('github', 'el cupo de Google va en ' + Math.round(pct) + ' %: lo hace GitHub, que es gratis');
  if (reserva) return r('espera', 'el último ' + res + ' % del cupo de Google es para responder a huéspedes');
  if (clase === 'alma') return r('google');                       // la voz y el chat no se pausan (Juan, 1-nov), salvo la reserva
  var pausa = CUPO_PAUSAS_[clase] || CUPO_PAUSAS_.fondo;          // fondo: desde el 60 %; pedido: desde el 85 % (cupo.js)
  if (pausa.indexOf(nivel) >= 0) return r('espera', 'el cupo de Google va en ' + Math.round(pct) + ' %: espera a que baje');
  return r('google');
}

/* Las tareas que se miden con su propio número (sin PR). */
function cupoPropNum_(k, def) {
  try { var v = PropertiesService.getScriptProperties().getProperty(k); if (v !== null && v !== '' && !isNaN(Number(v)) && Number(v) >= 0) return Number(v); } catch (e) {}
  return def;
}
function cupoGithubPct_() { return cupoPropNum_('CUPO_GITHUB_PCT', CUPO_GITHUB_PCT_); }
function cupoReservaHuespedesPct_() {
  try { var p = PropertiesService.getScriptProperties(); if (p.getProperty('CUPO_PAUSAR') === '0') return 0; } catch (e) {}
  return cupoPropNum_('CUPO_RESERVA_HUESPEDES_PCT', CUPO_RESERVA_HUESPEDES_PCT_);
}
function cupoTareaClase_(nombre) { var t = CUPO_TAREAS_[String(nombre || '')]; return t ? t[0] : ''; }

/* ¿El workflow de este camino tiene su llave? Lo dice él cada vez que pregunta (cupoGithubAnotar_); vale 2 días. */
function cupoGithubAnotar_(camino, llave) {
  try { PropertiesService.getScriptProperties().setProperty('CUPO_GITHUB_' + String(camino).toUpperCase(), JSON.stringify({ llave: !!llave, t: Date.now() })); } catch (e) {}
}
function cupoGithubListo_(camino) {
  if (!camino) return false;
  try {
    var o = JSON.parse(PropertiesService.getScriptProperties().getProperty('CUPO_GITHUB_' + String(camino).toUpperCase()) || 'null');
    return !!(o && o.llave && Date.now() - Number(o.t) < CUPO_GITHUB_VIGENTE_MS_);
  } catch (e) { return false; }
}

/* El estado de hoy para cupoDonde_ (el nivel ya cacheado 5 min; nada de internet salvo la lectura de las otras apps, cacheada
   60 min). Si algo falla al medir, corre en Google: un contador roto no debe apagar nada. */
function cupoDondeHoy_(nombre) {
  var t = CUPO_TAREAS_[String(nombre || '')] || ['fondo', ''];
  var o = null; try { o = cupoNivel_(); } catch (e) { return { donde: 'google', reserva: false, por: 'no se pudo medir el cupo' }; }
  var pausar = true; try { pausar = PropertiesService.getScriptProperties().getProperty('CUPO_PAUSAR') !== '0'; } catch (e) {}
  return cupoDonde_({ clase: t[0], github: !!t[1] && cupoGithubListo_(t[1]), pct: o.pct, nivel: o.nivel, pausar: pausar,
    umbralGithub: cupoGithubPct_(), reservaHuespedes: cupoReservaHuespedesPct_() });
}

/* El aviso a Juan (isla, Decisión 117: pide algo; uno al día como mucho), solo si la reserva de huéspedes está en peligro:
   ya estamos en ella, o faltan menos de 5 puntos, o a este ritmo se llega hoy. Lo llama cupoNivel_ (cupo.js) al recalcular. */
var CUPO_HUESP_AVISO_MARGEN_ = 5;
function cupoHuespedesPeligro_(o, res) {
  if (!o || !(res > 0) || o.nivel === 'agotado') return false;
  var desde = 100 - res;
  return Number(o.pct) >= desde - CUPO_HUESP_AVISO_MARGEN_ || (!o.alcanza && Number(o.proyeccion) >= desde);
}
function cupoHuespedesAvisar_(o) {
  try {
    var res = cupoReservaHuespedesPct_(); if (!cupoHuespedesPeligro_(o, res)) return false;
    var P = PropertiesService.getScriptProperties(), dia = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd');
    if (P.getProperty('CUPO_HUESP_AVISO') === dia) return false;
    P.setProperty('CUPO_HUESP_AVISO', dia);
    var adm = agPrincipal_(); if (!adm) return false;
    avisoPoner_(adm, 'cupo_huespedes', { pct: Math.round(Number(o.pct) || 0), desde: 100 - res, hora: o.horaAgotado || '' }, null, { nivel: 1, origen: 'cupo' });
    return true;
  } catch (e) { console.warn('cupoHuespedesAvisar_: ' + e); return false; }
}
