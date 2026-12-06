/* ═══ GUARDIA: LA SECRETARIA EN PARALELO (Juan, 26-nov-2026, microproyecto «Guardia: la secretaria del Hub», parte 3) ════
   Dos llamadas de voz local del 26-nov (20:25-20:29 UTC, conferencia): Alma tardó 15,1 y 20,7 s en contestar. La app midió
   «Hub rápido 10,2 s · Hub completo 10,5 s», pero en voz_traza la rápida tardó 3,4 s y la secretaria 7,5 s dentro del Hub:
   de 3 a 7 s se iban FUERA del Hub. La app pedía en serie: primero la respuesta rápida (calleRapida) y, si pasaba, recién
   ahí la acción calle; cada pedido paga de nuevo la llegada al Hub (arranque de Apps Script y la red, 3-4,4 s medidos).
   Ahora (la app nueva manda en_paralelo):
     1. La app pide la rápida y la secretaria A LA VEZ, con el mismo «turno» (un id al azar del turno). La acción calle
        llega mientras la rápida trabaja y espera aquí su veredicto (calleParEsperar_), sin la IA y sin escribir nada:
          · «contestó» → la secretaria se va sin hacer nada ({ omitido: true }) y la app ya dijo lo de la rápida.
          · «pasa» → sigue la secretaria de siempre, ya llegada: se ahorra la segunda llegada al Hub.
          · nadie avisó en CALLE_PAR_ESPERA_MS_ (contado desde que salió de la app; la app deja de esperar la rápida a
            los 8 s) → sigue la secretaria, como cuando la app se cansaba de esperar.
        El veredicto lo deja calleRapida del Hub en la caché (calleParMarcarDe_). Si la rápida la contestó el Hub chico
        o lo pensado antes (Duplex A), la app lo avisa con { senal: { turno, que, ya_rapida } } (o con su { guardar }).
     2. Mientras espera, calienta lo que la secretaria lee siempre y no escribe nada (calleParCalentar_): los temas de
        Juan (tema 0,4-0,8 s), la fila WEEBO de las instrucciones (weebo 0,5-0,7 s) y el prompt de la secretaria (sistema
        hasta 0,8 s). Así prep ya no los paga después del veredicto.
     3. La llegada se mide: la app manda t_envio en cada pedido y el Hub devuelve ms.llega y ms.total; la app anota
        «Hub completo 10,5 s (llega 3,1 · Hub 7,5)» y lo manda en el turno (vozlocal.js): lo que sobra es la vuelta.
   Interruptor: calleRapida responde paralelo: 1 (o 0 con VOZ_PARALELO_ON = 0) y la app solo pide en paralelo con 1; así una
   app nueva con un Hub viejo sigue en serie y no hay dos secretarias.
   PARTE 2 · LA RÁPIDA TARDÍA (#1325 T4, 5-dic-2026). VOZ_LOCAL_TIEMPOS del 4-dic: con la voz híbrida la rápida va al Hub
   grande (llega en 4-5,6 s) y suma el modelo rápido (~1,8 s) y la voz de Alma (~1,9 s): termina a los 9-11 s y la app ya
   la dejó de esperar a los 8 s (10 de 20 turnos con «rapida 8»). voz_traza del turno de las 22:33 UTC: la rápida contestó a
   los 9,9 s desde la app, la secretaria la esperó 4,7 s («tiempo» a los 9 s), no la vio y volvió a hacer todo (prep 3,4 s,
   Jev, el camino rápido, el modelo, 1,4 s de voz): primera palabra a los 19,9 s con la respuesta lista desde los 9,9 s.
   Ahora (solo con la secretaria en paralelo):
     4. La rápida del Hub marca «curso» al llegar al modelo (calleParCurso_, con hasta: cuándo termina como mucho). Mientras
        diga «curso», la secretaria la sigue esperando (hasta CALLE_PAR_CURSO_MAX_MS_ desde que salió de la app), en vez de
        cortar a los 9 s. Un { senal } «pasa» de la app (que dejó de esperar) no pisa lo que marcó la rápida del Hub.
     5. La rápida guarda en su veredicto lo que dijo (hablar, el GIF y cuándo terminó). Si terminó cuando la app ya no la
        esperaba (CALLE_PAR_TARDE_MS_ desde que salió de la app), la secretaria entrega esa misma respuesta (via «rápida
        tardía»): la deja en el Chat con Alma (una sola vez por turno: calleGuardarCharla_ con turno) y su voz sale de la
        caché de calleAudio_. Si terminó antes, se va sin nada como siempre (la app ya la dijo); si la app igual la usó,
        descarta esta respuesta (la de la secretaria en paralelo solo se usa si la rápida pasa o no llega).
     6. Mientras espera también calienta los encargos (vrEncCalentar_, vozlocaltope.js: 0,66-0,75 s de prep).
   Check con dobles: .github/voz-paralelo.js. */
var CALLE_PAR_ESPERA_MS_ = 9000;   // lo más que la secretaria espera el veredicto, desde que el pedido salió de la app
var CALLE_PAR_PASO_MS_ = 250;      // cada cuánto mira la caché mientras espera
var CALLE_PAR_TTL_S_ = 120;        // el veredicto vale esto en la caché
var CALLE_PAR_TURNO_RE_ = /^[A-Za-z0-9_-]{6,40}$/;
var CALLE_PAR_CURSO_MAX_MS_ = 16000;   // con la rápida trabajando en este Hub, la secretaria la espera hasta aquí (desde que salió de la app)
var CALLE_PAR_VOZ_MS_ = 3500;          // lo que la rápida puede tardar después del modelo (la voz de Alma, ~1,9 s medido)
var CALLE_PAR_TARDE_MS_ = 7000;        // la rápida que terminó después de esto (desde que salió de la app) ya no le llegó: la app la espera 8 s y la vuelta tarda
/* La app pide en paralelo solo si calleRapida le dice paralelo: 1. VOZ_PARALELO_ON = 0 en las Propiedades lo apaga al instante
   (la app vuelve a pedir en serie desde la respuesta siguiente). */
function calleParOn_() { try { return String(PropertiesService.getScriptProperties().getProperty('VOZ_PARALELO_ON') || '1') !== '0'; } catch (e) { return true; } }

/* La clave del veredicto: por persona y turno (el turno solo no basta: es un id que manda la app). */
function calleParClave_(adm, turno) {
  turno = String(turno || ''); if (!adm || !adm.email || !CALLE_PAR_TURNO_RE_.test(turno)) return '';
  try { return 'cpar_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(adm.email).toLowerCase() + '|' + turno)).slice(0, 22); } catch (e) { return ''; }
}
/* que: 'contesto' (la rápida ya contestó) | 'pasa' (sigue la secretaria). ya: lo que la rápida ya probó (Hub chico).
   x (la rápida de este Hub): { hub: 1, hablar, gif, fin } para la rápida tardía (parte 2). */
function calleParMarcar_(adm, turno, que, ya, x) {
  var k = calleParClave_(adm, turno); if (!k) return false;
  var v = { que: que === 'contesto' ? 'contesto' : 'pasa' }; if (ya) v.ya = String(ya).slice(0, 60);
  if (x && x.hub) { v.hub = 1; v.fin = Number(x.fin) || Date.now(); if (v.que === 'contesto' && x.hablar) { v.hablar = String(x.hablar).slice(0, 600); if (x.gif) v.gif = x.gif; } }
  try { CacheService.getScriptCache().put(k, JSON.stringify(v), CALLE_PAR_TTL_S_); return true; } catch (e) { return false; }
}
/* La rápida de este Hub llegó al modelo: «curso», con hasta (ms) = cuándo termina como mucho (su tope y la voz). */
function calleParCurso_(adm, turno, t0) {
  var k = calleParClave_(adm, turno); if (!k) return false;
  var v = { que: 'curso', hub: 1, hasta: (Number(t0) || Date.now()) + FLUIDA_MS_ + CALLE_PAR_VOZ_MS_ };
  try { CacheService.getScriptCache().put(k, JSON.stringify(v), CALLE_PAR_TTL_S_); return true; } catch (e) { return false; }
}
/* ¿La secretaria entrega lo que dijo la rápida? Solo si contestó cuando la app ya no la esperaba. Pura. */
function calleParTarde_(par, tEnvio) {
  var envio = Number(tEnvio) || 0;
  if (!par || par.que !== 'contesto' || !par.hablar || !envio || !(par.fin > 0)) return null;
  return par.fin - envio >= CALLE_PAR_TARDE_MS_ ? { hablar: String(par.hablar), gif: par.gif || null } : null;
}
function calleParLeer_(adm, turno) {
  var k = calleParClave_(adm, turno); if (!k) return null;
  try { var s = CacheService.getScriptCache().get(k); return s ? JSON.parse(s) : null; } catch (e) { return null; }
}
/* Lo que contestó calleRapida → su veredicto para la secretaria en paralelo. Lo especulativo, { guardar } y { senal } no. */
function calleParMarcarDe_(ses, b, o) {
  if (!b || !b.turno || b.especulativo || b.guardar || b.senal) return;
  var adm = null; try { adm = chatSesAdm_(ses); } catch (e) {} if (!adm) return;
  var contesto = !!(o && o.ok !== false && !o.pasar && o.hablar);
  calleParMarcar_(adm, b.turno, contesto ? 'contesto' : 'pasa', '', { hub: 1, hablar: contesto ? o.hablar : '', gif: contesto ? o.gif : null, fin: Date.now() });
}
/* { senal: { turno, que, ya_rapida } } (calleRapida): la app avisa lo que pasó con la rápida que no contestó este Hub. */
function calleParSenal_(adm, s) {
  s = s || {};
  /* La app avisa «pasa» cuando dejó de esperar la rápida (8 s); si la rápida es de este Hub, manda lo que ella marcó (parte 2). */
  if (s.que !== 'contesto') { var ya = calleParLeer_(adm, s.turno); if (ya && ya.hub) return { ok: true, ignorado: true }; }
  return { ok: calleParMarcar_(adm, s.turno, s.que === 'contesto' ? 'contesto' : 'pasa', s.ya_rapida || '') };
}

/* LA SECRETARIA TOMÓ EL TURNO (2-dic-2026): si el veredicto no llegó a tiempo, la secretaria sigue y guarda lo que dijo Juan
   (opProcesar_). Si después la rápida también contesta, guardaba OTRA VEZ su mensaje: el 30-nov, «En qué apartamento está
   el 12 06» y «OK, dame un segundo» quedaron dos veces en el chat, con 2-4 s de diferencia, y cada uno con dos respuestas.
   Ahora la secretaria marca el turno como suyo y calleGuardarCharla_ (calle.js) guarda de la rápida solo lo que dijo Alma. */
function calleParTomar_(adm, turno) {
  var k = calleParClave_(adm, turno); if (!k) return false;
  try { CacheService.getScriptCache().put(k + '_s', '1', CALLE_PAR_TTL_S_); return true; } catch (e) { return false; }
}
function calleParTomada_(adm, turno) {
  var k = calleParClave_(adm, turno); if (!k) return false;
  try { return !!CacheService.getScriptCache().get(k + '_s'); } catch (e) { return false; }
}
/* La secretaria en paralelo espera el veredicto. Devuelve { que: 'contesto' | 'pasa' | 'tiempo', ya, espera (ms) } y, de la
   rápida de este Hub, hablar, gif y fin. Con «curso» (la rápida de este Hub en el modelo) espera hasta su hasta, sin pasar
   de CALLE_PAR_CURSO_MAX_MS_ desde que salió de la app (parte 2). */
function calleParEsperar_(adm, turno, tEnvio, o) {
  o = o || {};
  var ahora = o.ahora || Date.now, dormir = o.dormir || function (ms) { Utilities.sleep(ms); };
  var t0 = ahora(), envio = Number(tEnvio) || 0, desde = envio && t0 - envio >= 0 && t0 - envio < 30000 ? envio : t0;
  var limite = desde + CALLE_PAR_ESPERA_MS_, calentado = false, curso = false;
  while (true) {
    var v = calleParLeer_(adm, turno);
    if (v && v.que === 'curso') { curso = true; limite = Math.max(limite, Math.min(Number(v.hasta) || 0, desde + CALLE_PAR_CURSO_MAX_MS_)); }
    else if (v && v.que) {
      var r = { que: v.que === 'contesto' ? 'contesto' : 'pasa', ya: v.ya || '', espera: ahora() - t0 };
      if (v.hub) { r.fin = Number(v.fin) || 0; if (v.hablar) r.hablar = String(v.hablar); if (v.gif) r.gif = v.gif; }
      return r;
    }
    if (!calentado) { calentado = true; try { (o.calentar || calleParCalentar_)(adm); } catch (e) { console.error('calleParCalentar_: ' + e); } continue; }
    if (ahora() >= limite) return { que: 'tiempo', ya: '', espera: ahora() - t0, curso: curso };
    dormir(CALLE_PAR_PASO_MS_);
  }
}
/* Lo que la secretaria va a leer de todas formas y que no escribe nada: los temas, la fila WEEBO y su prompt. */
function calleParCalentar_(adm) {
  if (typeof temaFilas_ === 'function') { TEMA_MEMO_ = null; temaFilas_(); TEMA_TIBIO_ = true; }   // temaTurno_ no los vuelve a leer (temas.js)
  if (typeof weeboBase_ === 'function') weeboBase_();                                              // prompt_ deja las instrucciones en PROMPTS_
  if (typeof secretariaPrompt_ === 'function' && typeof audienciaDe_ === 'function') secretariaPrompt_(audienciaDe_({ adm: adm }), 'calle');   // queda en SEC_PROMPT_MEMO_ (agente.js)
  if (typeof vrEncCalentar_ === 'function') vrEncCalentar_(adm);   // los encargos, a la copia de la voz (vozlocaltope.js; parte 2)
}
