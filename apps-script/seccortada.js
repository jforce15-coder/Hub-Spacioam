/* ═══ SECRETARIA CORTADA POR RUIDO (Juan, 22-nov-2026, pc1795362470439) ════════════════════════════════════════════
   En modo conferencia, con gente hablando al lado, ElevenLabs deja de esperar a la secretaria cuando oye voz («abandoned
   due to user input»): el Hub la termina igual (11-23 s), pero esa respuesta ya no entra a la llamada y Juan nunca la oye.
   Ahora, en conferencia:
     · el Hub guarda unos minutos el último resultado de la secretaria de esa llamada (vozSecFinGuardar_, desde
       vozSecretariaGuardada_ en vozficha.js);
     · la app avisa cuando ElevenLabs cortó a Alma mientras la secretaria trabajaba (acción «vozSecCortada»);
     · el que llegue segundo de los dos lo deja como aviso al oído de la conferencia (vozAvisoPoner_ con conferencia: la
       app lo dice en voz alta en la misma llamada, como lo que termina en segundo plano con AGENTE_CONF_).
   Un corte da un solo aviso, y el mismo resultado no se dice dos veces en la llamada.

   ═══ ESPERANDO UN ENCARGO (guardia 13-dic-2026, parte 6, conv de 22:27 UTC) ═══
   1) Los «...» cada ~11 s eran el turno de silencio de ElevenLabs: Alma no sabía que había un encargo por detrás y a cada
      silencio dijo «Sigo en eso, ya casi tengo la respuesta completa». Y en una llamada normal (no conferencia) el resultado
      nunca entraba a la llamada: Juan esperó 150 s y colgó.
   2) El encargo de las 00:07: ElevenLabs abandonó la secretaria al oír voz; el rescate del resultado cortado solo corría en
      conferencia, y el ya_pedido de la segunda prometía un aviso que nadie mandaba.
   Ahora la secretaria marca «vozsigue_<conv>» cuando el encargo sigue por detrás (vozSigueMarcar_); la app lo pregunta
   (acción «vozSigue»), calla el relleno en los silencios y dice el resultado en la misma llamada. El rescate del resultado
   cortado corre en cualquier llamada de un administrador desde la app. Decisión 054 (docs/decisiones/054-encargo-en-espera.md). */
var VOZ_SIGUE_TTL_S_ = 900;   // 15 min: la marca se borra sola
function vozSigueMarcar_(convId, id) {
  convId = String(convId || '').trim(); if (!convId) return;
  try { CacheService.getScriptCache().put('vozsigue_' + convId, JSON.stringify({ t: Date.now(), id: String(id || '') }), VOZ_SIGUE_TTL_S_); } catch (e) { console.error('vozSigueMarcar_: ' + e); }
}
/* Guardia 31-dic-2026 (#2452): con un encargo todavía por detrás, Juan reclamó el silencio y Alma dijo un resultado que nunca le
   llegó («ya me llegó: sí aparece»); el resumen de ElevenLabs lo guardó como hecho. Si la llamada colgó esperando el encargo
   (su marca sigue, o el resultado llegó en los últimos VOZ_SIGUE_FIN_MARGEN_MS_ o ya colgada), el resumen lleva la advertencia:
   lo que vale es el resultado que llega al chat. Decisión 054 (encargo en espera). */
var VOZ_SIGUE_FIN_MARGEN_MS_ = 20000;
var VOZ_SIGUE_OJO_ = 'Ojo: esta llamada colgó con un encargo todavía por detrás; lo que Alma haya dicho de su resultado no cuenta como hecho: el resultado que vale es el que llega al chat.';
function vozSigueHubo_(convId, finMs) {
  convId = String(convId || '').trim(); if (!convId) return false;
  try {
    var c = CacheService.getScriptCache();
    if (c.get('vozsigue_' + convId)) return true;
    var f = Number(c.get('vozsigue_fin_' + convId) || 0);
    return !!f && f > Number(finMs || 0) - VOZ_SIGUE_FIN_MARGEN_MS_;
  } catch (e) { console.error('vozSigueHubo_: ' + e); return false; }
}
function vozResumenConEncargo_(resumen, hubo) {
  resumen = String(resumen || '');
  if (!hubo || !resumen || resumen.indexOf(VOZ_SIGUE_OJO_) >= 0) return resumen;
  return resumen + '\n' + VOZ_SIGUE_OJO_;
}
/* La app: ¿esta llamada espera un encargo por detrás? */
function vozSigueApi_(ses, b) {
  var adm = vozWebAdmin_(ses), conv = String((b && b.conv_id) || '').trim();
  if (!adm || !conv) return { ok: false, error: 'session' };
  if (!tvDeLaLlamada_(adm, conv)) return { ok: false, error: 'Esa llamada no es tuya.' };
  var s = null; try { s = JSON.parse(CacheService.getScriptCache().get('vozsigue_' + conv) || 'null'); } catch (e) {}
  return { ok: true, seguira: !!s, desde: s ? s.t : 0 };
}
var VOZ_SECC_TTL_S_ = 600;      // cuánto se recuerda el corte y el resultado
var VOZ_SECC_ANTES_MS_ = 5000;  // un resultado que terminó más de 5 s antes del corte ya había llegado a la llamada
var VOZ_SECC_DESPUES_MS_ = 90000;   // y uno de más de 90 s después del corte es de otro pedido

function vozSecFinGuardar_(convId, pedido, texto) {
  convId = String(convId || '').trim(); texto = String(texto || '').trim();
  if (!convId || !texto || !CacheService.getScriptCache().get('vozweb_' + convId)) return false;   // Decisión 054 (docs/decisiones/054-encargo-en-espera.md): cualquier llamada de un administrador desde la app
  try {
    CacheService.getScriptCache().put('vozsecfin_' + convId, JSON.stringify({ ts: Date.now(), pedido: String(pedido || '').slice(0, 300), texto: texto.slice(0, 1500) }), VOZ_SECC_TTL_S_);
    return vozSecCortadaRevisar_(convId, null);
  } catch (e) { console.error('vozSecFinGuardar_: ' + e); return false; }
}

/* La app: ElevenLabs cortó a Alma (oyó voz) mientras la secretaria trabajaba en una llamada del modo conferencia. */
function vozSecCortadaApi_(ses, b) {
  var adm = vozWebAdmin_(ses), convId = String((b && b.conv_id) || '').trim();
  if (!adm || !convId) return { ok: false };
  /* Decisión 054 (docs/decisiones/054-encargo-en-espera.md): en cualquier llamada de la app, no solo en conferencia. */
  CacheService.getScriptCache().put('vozseccort_' + convId, String(Date.now()), VOZ_SECC_TTL_S_);
  return { ok: true, conferencia: vozEsConferencia_(convId), dicho: vozSecCortadaRevisar_(convId, adm) };
}

/* ¿Hay corte y resultado de la misma vuelta? Entonces va al oído (una vez). */
function vozSecCortadaRevisar_(convId, adm) {
  var c = CacheService.getScriptCache(), cort = Number(c.get('vozseccort_' + convId)) || 0, fin = null;
  try { fin = JSON.parse(c.get('vozsecfin_' + convId) || 'null'); } catch (e) {}
  if (!cort || !fin || !fin.texto) return false;
  if (fin.ts < cort - VOZ_SECC_ANTES_MS_ || fin.ts > cort + VOZ_SECC_DESPUES_MS_) return false;
  var clave = 'vozseccdicho_' + convId + '_' + vozSecCortadaHuella_(fin.texto);
  if (c.get(clave)) { c.remove('vozseccort_' + convId); return false; }   // ese mismo resultado ya se dijo en esta llamada
  if (!adm) { var tel = c.get('vozweb_' + convId); adm = tel ? adminPorTel_(tel) : null; }
  if (!adm) return false;
  c.put(clave, '1', VOZ_SECC_TTL_S_); c.remove('vozseccort_' + convId);
  /* conferencia: true aunque no sea conferencia: quiere decir «en la llamada»; la app lo dice dentro si sigue abierta
     (encargo en espera, Decisión 054) y, si no, queda como notificación. */
  vozAvisoPoner_(adm, fin.texto, 'secc' + Date.now(), { nivel: 1, resultado: true, conferencia: true, origen: 'llamada', titulo: 'Lo que pediste en la llamada' });
  return true;
}
function vozSecCortadaHuella_(t) {
  var n = String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, n)).slice(0, 16);
}
