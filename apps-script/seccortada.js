/* ═══ SECRETARIA CORTADA POR RUIDO (Juan, 22-nov-2026, pc1795362470439) ════════════════════════════════════════════
   En modo conferencia, con gente hablando al lado, ElevenLabs deja de esperar a la secretaria cuando oye voz («abandoned
   due to user input»): el Hub la termina igual (11-23 s), pero esa respuesta ya no entra a la llamada y Juan nunca la oye.
   Ahora, en conferencia:
     · el Hub guarda unos minutos el último resultado de la secretaria de esa llamada (vozSecFinGuardar_, desde
       vozSecretariaGuardada_ en vozficha.js);
     · la app avisa cuando ElevenLabs cortó a Alma mientras la secretaria trabajaba (acción «vozSecCortada»);
     · el que llegue segundo de los dos lo deja como aviso al oído de la conferencia (vozAvisoPoner_ con conferencia: la
       app lo dice en voz alta en la misma llamada, como lo que termina en segundo plano con AGENTE_CONF_).
   Un corte da un solo aviso, y el mismo resultado no se dice dos veces en la llamada. */
var VOZ_SECC_TTL_S_ = 600;      // cuánto se recuerda el corte y el resultado
var VOZ_SECC_ANTES_MS_ = 5000;  // un resultado que terminó más de 5 s antes del corte ya había llegado a la llamada
var VOZ_SECC_DESPUES_MS_ = 90000;   // y uno de más de 90 s después del corte es de otro pedido

function vozSecFinGuardar_(convId, pedido, texto) {
  convId = String(convId || '').trim(); texto = String(texto || '').trim();
  if (!convId || !texto || !vozEsConferencia_(convId)) return false;
  try {
    CacheService.getScriptCache().put('vozsecfin_' + convId, JSON.stringify({ ts: Date.now(), pedido: String(pedido || '').slice(0, 300), texto: texto.slice(0, 1500) }), VOZ_SECC_TTL_S_);
    return vozSecCortadaRevisar_(convId, null);
  } catch (e) { console.error('vozSecFinGuardar_: ' + e); return false; }
}

/* La app: ElevenLabs cortó a Alma (oyó voz) mientras la secretaria trabajaba en una llamada del modo conferencia. */
function vozSecCortadaApi_(ses, b) {
  var adm = vozWebAdmin_(ses), convId = String((b && b.conv_id) || '').trim();
  if (!adm || !convId) return { ok: false };
  if (!vozEsConferencia_(convId)) return { ok: true, conferencia: false };
  CacheService.getScriptCache().put('vozseccort_' + convId, String(Date.now()), VOZ_SECC_TTL_S_);
  return { ok: true, conferencia: true, dicho: vozSecCortadaRevisar_(convId, adm) };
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
  vozAvisoPoner_(adm, fin.texto, 'secc' + Date.now(), { nivel: 1, resultado: true, conferencia: true, origen: 'llamada', titulo: 'Lo que pediste en la llamada' });
  return true;
}
function vozSecCortadaHuella_(t) {
  var n = String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, n)).slice(0, 16);
}
