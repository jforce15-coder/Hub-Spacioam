/* ═══ TOCAR SIN ESPERAR: el recibo del Hub (Juan, 24-dic-2026). Decisión 195 (docs/decisiones/195-al-instante.md) ═══════════
   La pantalla cambia en el acto y el toque llega después (ALMA.toque, js/alma-client.js), a veces horas después si no había
   señal, y a veces dos veces si se perdió la respuesta. Este es el ÚNICO lugar que lo recibe:
     · cada toque trae su cid: el que ya se hizo no se hace otra vez, y el que se está haciendo responde «reintenta»;
     · un toque viejo (más de TOQUE_VIEJO_MS_) sobre un proyecto que cambió después no se aplica: «Ya lo hice» de antes no
       contesta una pregunta nueva;
     · un no de verdad vuelve con definitivo: true, para que el teléfono deje de intentar y el botón vuelva como estaba.
   Sin cid (una versión vieja de la página) corre como siempre. Solo toques que se pueden deshacer: ni mensajes, ni pagos, ni
   borrar, ni permisos, ni códigos. */
var TOQUE_VIEJO_MS_ = 60000, TOQUE_HECHO_S_ = 21600, TOQUE_VA_S_ = 120;
var TOQUE_REINTENTA_RE_ = /session|sesi[oó]n|ocupad|candado|cuota|quota|Solo el administrador principal/i;

function toqueUnaVez_(ses, b, hacer) {
  var cid = String((b && b.cid) || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (!cid) return hacer();
  var c = CacheService.getScriptCache(), k = 'toque_' + String((ses && ses.email) || '').toLowerCase().slice(0, 80) + '_' + cid, ya = c.get(k);
  if (ya === 'hecho') return { ok: true, repetido: true };
  if (ya === 'va') return { ok: false, error: 'El Hub está ocupado con ese mismo toque.' };
  if (toqueCambio_(b)) return { ok: false, definitivo: true, error: 'Eso cambió después de tu toque: míralo otra vez.' };
  c.put(k, 'va', TOQUE_VA_S_);
  var r = null;
  try { r = hacer(); } catch (e) { c.remove(k); throw e; }
  if (r && r.ok) { c.put(k, 'hecho', TOQUE_HECHO_S_); return r; }
  c.remove(k);
  if (r && !TOQUE_REINTENTA_RE_.test(String(r.error || ''))) r.definitivo = true;
  return r;
}
/* ¿El proyecto (pj: de una sesión, mp: de Claudio) cambió después de un toque que llegó tarde? */
function toqueCambio_(b, ahora) {
  var creada = Number(b && b.creada) || 0, m = /^(?:pj|mp):([^~]+)/.exec(String((b && b.id) || ''));
  if (!m || !creada || (ahora || Date.now()) - creada < TOQUE_VIEJO_MS_) return false;
  var x = microLeer_(m[1]);
  return !!x && Number(x.actualizado) > creada;
}
