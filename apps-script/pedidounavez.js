/* ═══ Un pedido, una sola vez (23-dic-2026; Decisión 175 (docs/decisiones/175-pedido-guardado-una-sola-vez.md)) ═══
   La app de Alma guarda lo que se le pide sin internet y lo manda después, cuando la persona dice que sí. También puede pasar
   que el pedido haya llegado y se haya perdido la respuesta en el camino: al repetirlo se mandaba dos veces el mismo WhatsApp.
   Por eso cada pedido trae su id (pedido_id) desde que sale la primera vez, y la acción calle pasa por aquí:
   · sin id, o con uno mal escrito → como siempre (las apps de antes);
   · id nuevo → se anota «en curso» ANTES de hacerlo, se hace y se guarda lo que contestó;
   · el mismo id otra vez → contesta lo mismo sin hacerlo (repetido: true); si sigue en curso, { ok: false, error: 'en_curso' };
   · empezó y no se sabe si terminó (falló con algo ya hecho, o la ejecución se cortó) → no se repite: lo dice.
   guardado: true = lo mandó la cola de la app: va con el candado y además queda en las propiedades, que no se borran a las 6 h.
   Los de una conversación en vivo solo usan la caché: no se les suma espera. */
var PEDIDO_RE_ = /^[A-Za-z0-9-]{8,64}$/;
var PEDIDO_TTL_S_ = 21600;          // la caché guarda 6 h como mucho
var PEDIDO_CURSO_MS_ = 390000;      // una ejecución vive 6 min: pasado esto, ya no está en curso
var PEDIDO_HECHOS_MAX_ = 25;

function pedidoClave_(adm, id) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(adm.email || '').toLowerCase() + (id ? '|' + id : ''), Utilities.Charset.UTF_8)).slice(0, 40);
}
function pedidoHechos_(adm) {
  try { var l = JSON.parse(PropertiesService.getScriptProperties().getProperty('PEDIDOS_HECHOS_' + pedidoClave_(adm)) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
}
/* { que: 'curso' | 'hecho' | 'duda', t, r } o null. */
function pedidoLeer_(adm, id, guardado) {
  var v = null; try { v = JSON.parse(CacheService.getScriptCache().get('ped_' + pedidoClave_(adm, id)) || 'null'); } catch (e) {}
  if (!v && guardado) v = pedidoHechos_(adm).filter(function (x) { return x && x.id === id; })[0] || null;
  return v;
}
/* v null: se suelta (no se hizo nada). Devuelve si quedó anotado en algún lado. */
function pedidoAnotar_(adm, id, v, guardado) {
  var ok = false, k = 'ped_' + pedidoClave_(adm, id), c = CacheService.getScriptCache();
  try { if (v) c.put(k, JSON.stringify(v), PEDIDO_TTL_S_); else c.remove(k); ok = true; } catch (e) { console.error('pedidoAnotar_ caché: ' + e); }
  if (!guardado) return ok;
  /* La lista es de la persona: se lee y se escribe con el candado, o dos pedidos a la vez se pisan. */
  return conCandado_(function () {
    try {
      var l = pedidoHechos_(adm).filter(function (x) { return x && x.id !== id; });
      if (v) l.push({ id: id, que: v.que, t: v.t, r: v.r ? { ok: true, hablar: String(v.r.hablar || '').slice(0, 200), conversar: false } : undefined });
      l = l.slice(-PEDIDO_HECHOS_MAX_);
      while (l.length > 1 && JSON.stringify(l).replace(/[^\x00-\x7f]/g, 'xxx').length > 8000) l.shift();   // una propiedad guarda 9 KB (una letra con acento pesa más)
      PropertiesService.getScriptProperties().setProperty('PEDIDOS_HECHOS_' + pedidoClave_(adm), JSON.stringify(l));
      return true;
    } catch (e) { console.error('pedidoAnotar_ propiedades: ' + e); return false; }
  }, { espera: 10000, ocupado: false });
}
function pedidoDuda_(b) {
  var t = (typeof fluidaPedido_ === 'function' ? fluidaPedido_(String(b.texto || '')) : '') || String(b.texto || '');
  t = t.replace(/\s+/g, ' ').trim();
  return { ok: true, hablar: 'Empecé con «' + (t.length > 80 ? t.slice(0, 79) + '…' : t) + '» y no sé si quedó. No lo repetí: revísalo en el chat.', conversar: false, incierto: true };
}
/* Toma el pedido: null = es nuevo y ya quedó «en curso»; si no, lo que se contesta sin hacerlo. */
function pedidoTomar_(adm, id, b, ahora) {
  var ya = pedidoLeer_(adm, id, !!b.guardado);
  if (ya && ya.que === 'hecho' && ya.r) return Object.assign({}, ya.r, { repetido: true });
  if (ya && ya.que === 'curso' && ahora - Number(ya.t || 0) < PEDIDO_CURSO_MS_) return { ok: false, error: 'en_curso', hablar: 'Todavía estoy en eso.', conversar: false };
  if (ya) return Object.assign(pedidoDuda_(b), { repetido: true });
  /* Sin poder anotarlo no se hace lo guardado: podría salir dos veces. La app lo conserva y lo intenta después. */
  if (!pedidoAnotar_(adm, id, { que: 'curso', t: ahora }, !!b.guardado) && b.guardado) {
    try { CacheService.getScriptCache().remove('ped_' + pedidoClave_(adm, id)); } catch (e) {}   // no empezó: que no parezca en curso
    return { ok: false, error: 'en_curso', hablar: 'Ahora no pude. Lo intento en un momento.', conversar: false };
  }
  return null;
}
function pedidoUnaVez_(ses, b, hacer) {
  var id = b && String(b.pedido_id || '');
  if (!id || !PEDIDO_RE_.test(id)) return hacer(ses, b);
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session', pedido_id: id };
  var g = !!b.guardado, t = Date.now(), sale = function (r) { r.pedido_id = id; return r; };
  var ya = g ? conCandado_(function () { return pedidoTomar_(adm, id, b, t); }, { espera: 10000, ocupado: { ok: false, error: 'en_curso', hablar: 'Todavía estoy en eso.', conversar: false } })
    : pedidoTomar_(adm, id, b, t);
  if (ya) return sale(ya);
  var r;
  try { r = hacer(ses, b); } catch (e) { pedidoAnotar_(adm, id, { que: 'duda', t: t }, g); throw e; }
  if (r && r.ok && !r.omitido) {
    var x = { ok: true, hablar: String(r.hablar || '').slice(0, 1500), conversar: !!r.conversar };
    if (r.seguira) x.seguira = true;
    pedidoAnotar_(adm, id, { que: 'hecho', t: t, r: x }, g);
  } else if (r && (r.omitido || !r.hizo)) pedidoAnotar_(adm, id, null, g);   // no se hizo nada: se puede volver a pedir
  else pedidoAnotar_(adm, id, { que: 'duda', t: t }, g);                     // falló después de usar una herramienta
  return sale(r || { ok: false, error: 'error' });
}
