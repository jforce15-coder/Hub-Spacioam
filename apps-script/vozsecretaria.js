/* ═══ GUARDIA: LA SECRETARIA DE LA VOZ LOCAL (Juan, 24-nov-2026, microproyecto «Guardia: la secretaria del Hub») ═════════
   Ronda de guardia del 24-nov (voz local, ElevenLabs sin créditos): la respuesta rápida (calleRapida) ya bajó a 7-9 s, pero
   la secretaria (acción calle, «Hub completo» en la app) siguió en 16-19 s y la primera palabra llegó a los 24-28 s. Lo que
   se vio en el código:
     1. voz_traza no decía nada de la voz local: solo la llamada de ElevenLabs (voz.js) y «recoger» escribían ahí; calle y
        calleRapida dejaban sus tiempos solo en la respuesta a la app. Ahora cada turno de la voz local deja su cronómetro
        en voz_traza (h «calle» y «calle_rapida»; d = los tramos: antes, prep y prep_det, ia y vueltas, herr, resto,
        tras_corte, via, motivo; en la rápida, p con cada paso). Sin textos. Los pedidos especulativos (texto a medias del
        dictado) no se anotan: llenarían las 30 entradas.
     2. La secretaria repetía lo que la respuesta rápida ya había intentado: si calleRapida llegó al modelo rápido y pasó
        («no supo», «pidió el completo», «otra herramienta»…), la acción calle volvía a correr el portero Jev, las
        instantáneas y el camino rápido (hasta 5 s más con el prompt largo) antes del modelo de siempre. Ahora calleRapida
        deja una marca de 2 min (el mismo pedido, la misma persona) y la secretaria se salta las instantáneas y el camino
        rápido. Si pasó por «lenta: …» o «tiempo» (quería leer y no le alcanzó), el camino rápido sí corre: ahí sí tiene
        tiempo de leer y suele contestar antes que el modelo de siempre.
     3. «Esto toma un rato» llegaba tarde: el plazo de 15 s contaba 1,5 s de lo que pasa fuera del Hub (llegar y volver), y
        la app midió 3 a 4,4 s solo para llegar. Ahora CALLE_LLEGADA_ vale 3 s y, si la app manda t_envio (la hora en que
        salió el pedido), el Hub aprende la llegada real (la mediana de las últimas 5, entre 1,5 y 5 s) en calle y en
        calleRapida. Así la secretaria se corta a tiempo y Juan oye «sigo en eso» cerca de los 15 s contados desde la app.
   Check con dobles: .github/voz-secretaria.js. */
var CALLE_LLEGADA_MIN_ = 1500, CALLE_LLEGADA_MAX_ = 5000, CALLE_LLEGADA_N_ = 5;
var CALLE_YA_RAPIDA_ = '';          // mientras corre la acción calle: por qué la respuesta rápida ya pasó este mismo pedido ('' si no)
var CALLE_YA_RAPIDA_S_ = 120;       // la marca de calleRapida vale esto (s)

/* La llegada (ms) que se espera fuera de doPost: lo aprendido con t_envio o, sin eso, CALLE_LLEGADA_. */
function calleLlegada_() {
  var l = []; try { l = JSON.parse(CacheService.getScriptCache().get('calle_llega') || '[]') || []; } catch (e) {}
  l = l.map(Number).filter(function (n) { return n >= 0; }).sort(function (a, b) { return a - b; });
  if (!l.length) return CALLE_LLEGADA_;
  return Math.min(CALLE_LLEGADA_MAX_, Math.max(CALLE_LLEGADA_MIN_, l[Math.floor(l.length / 2)]));
}
/* t_envio (ms de la app) → lo que tardó en llegar a doPost, y lo aprende. Una hora rara (reloj corrido) no cuenta. */
function calleLlegadaMedir_(tEnvio) {
  var envio = Number(tEnvio) || 0; if (!envio || !PETICION_T0_) return null;
  var ms = PETICION_T0_ - envio; if (!(ms >= 0 && ms < 30000)) return null;
  try { var c = CacheService.getScriptCache(), l = []; try { l = JSON.parse(c.get('calle_llega') || '[]') || []; } catch (e) {}
    l.push(Math.round(ms)); c.put('calle_llega', JSON.stringify(l.slice(-CALLE_LLEGADA_N_)), 21600); } catch (e) {}
  return ms;
}

/* La marca «la respuesta rápida ya lo intentó»: por persona y pedido (sin la nota de la app, normalizado). */
function calleYaRapidaClave_(adm, texto) {
  var t = rapidoNorm_(fluidaPedido_(texto)); if (!adm || !adm.email || !t) return '';
  try { return 'ya_rap_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(adm.email).toLowerCase() + '|' + t)).slice(0, 22); } catch (e) { return ''; }
}
function calleYaRapidaMarcar_(adm, texto, por) {
  var k = calleYaRapidaClave_(adm, texto); if (!k) return;
  try { CacheService.getScriptCache().put(k, String(por || 'pasó').slice(0, 60), CALLE_YA_RAPIDA_S_); } catch (e) {}
}
function calleYaRapida_(adm, texto) {
  var k = calleYaRapidaClave_(adm, texto); if (!k) return '';
  try { return String(CacheService.getScriptCache().get(k) || ''); } catch (e) { return ''; }
}
/* ¿El camino rápido de la secretaria sobra? Sí, salvo si la rápida quería leer y no le alcanzó el tiempo. */
function calleYaRapidaSaltaRapido_(por) { return !!por && !/^(lenta|tiempo)/.test(String(por)); }

/* Un turno de la voz local a voz_traza (h: 'calle' | 'calle_rapida'; o: su cronómetro). Sin textos. */
function calleTraza_(h, o, ok) {
  if (typeof vozTraza_ !== 'function') return;
  var antesMs = VOZ_MS_, antesT0 = VOZ_T0_;
  try { VOZ_MS_ = o || null; VOZ_T0_ = 0; vozTraza_(h, {}, { ok: ok !== false, metodo: o && o.via || '' }); }
  finally { VOZ_MS_ = antesMs; VOZ_T0_ = antesT0; }
}
