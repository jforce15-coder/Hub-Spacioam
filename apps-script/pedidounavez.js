/* ═══ Un pedido, una sola vez (23-dic-2026; Decisión 175 (docs/decisiones/175-pedido-guardado-una-sola-vez.md)) ═══
   La app de Alma guarda lo que se le pide sin internet y lo manda después, cuando la persona dice que sí. También puede pasar
   que el pedido haya llegado y se haya perdido la respuesta en el camino: al repetirlo se mandaba dos veces el mismo WhatsApp.
   Por eso cada pedido trae su id (pedido_id) desde que sale la primera vez, y la acción calle pasa por aquí:
   · sin id, o con uno mal escrito → como siempre (las apps de antes);
   · id nuevo → se anota «en curso» ANTES de hacerlo, se hace y se guarda lo que contestó;
   · el mismo id otra vez → contesta lo mismo sin hacerlo (repetido: true); si sigue en curso, { ok: false, error: 'en_curso' };
   · empezó y no se sabe si terminó (falló con algo ya hecho, o la ejecución se cortó) → no se repite: lo dice (incierto: true).
   guardado: true = lo mandó la cola de la app. Va con el candado y su id queda también en las propiedades (30 días; solo id,
   estado y hora: lo que contestó vive en la caché, 6 h). Y NUNCA le manda nada a un tercero: ENVIO_GUARDADO_ (envioconfirma.js)
   deja borrador; si algo quedó esperando su sí, borrador: true. pedido_en = la hora en que lo dijo (ISO con zona).
   Los de una conversación en vivo solo usan la caché: no se les suma espera. */
var PEDIDO_RE_ = /^[A-Za-z0-9-]{8,64}$/;
var PEDIDO_TTL_S_ = 21600;             // la caché guarda 6 h como mucho
var PEDIDO_CURSO_MS_ = 390000;         // una ejecución vive 6 min: pasado esto, ya no está en curso
var PEDIDO_INTENTO_MS_ = 5 * 3600000;  // un pedido en vivo se recuerda 6 h en la caché: con margen, hasta 5 h «no está» quiere decir que no llegó
var PEDIDO_HECHOS_MAX_ = 60, PEDIDO_HECHOS_MS_ = 30 * 86400000, PEDIDO_PROP_ = 'PEDIDOS_HECHOS_';
var PEDIDO_ISO_RE_ = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/;

function pedidoClave_(adm, id) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(adm.email || '').toLowerCase() + (id ? '|' + id : ''), Utilities.Charset.UTF_8)).slice(0, 40);
}
function pedidoLista_(txt, ahora) {
  try { var l = JSON.parse(txt || '[]'); return Array.isArray(l) ? l.filter(function (x) { return x && ahora - Number(x.t || 0) < PEDIDO_HECHOS_MS_; }) : []; } catch (e) { return []; }
}
function pedidoHechos_(adm) { return pedidoLista_(PropertiesService.getScriptProperties().getProperty(PEDIDO_PROP_ + pedidoClave_(adm)), Date.now()); }
/* Una vez al día (rspSiToca_, respaldo.js): lo de más de 30 días se borra también de quien ya no pide nada. */
function pedidoLimpiar_(ahora) {
  conCandado_(function () {
    var p = PropertiesService.getScriptProperties();
    p.getKeys().filter(function (k) { return k.indexOf(PEDIDO_PROP_) === 0; }).forEach(function (k) {
      var l = pedidoLista_(p.getProperty(k), ahora); if (l.length) p.setProperty(k, JSON.stringify(l)); else p.deleteProperty(k);
    });
  }, { espera: 5000, ocupado: null });
}
/* { que: 'curso' | 'hecho' | 'duda', t, r } o null. */
function pedidoLeer_(adm, id, guardado) {
  var v = null; try { v = JSON.parse(CacheService.getScriptCache().get('ped_' + pedidoClave_(adm, id)) || 'null'); } catch (e) {}
  if (!v && guardado) v = pedidoHechos_(adm).filter(function (x) { return x.id === id; })[0] || null;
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
      var l = pedidoHechos_(adm).filter(function (x) { return x.id !== id; });
      if (v) l.push({ id: id, que: v.que, t: v.t });   // nunca lo que contestó: puede nombrar a alguien
      PropertiesService.getScriptProperties().setProperty(PEDIDO_PROP_ + pedidoClave_(adm), JSON.stringify(l.slice(-PEDIDO_HECHOS_MAX_)));
      return true;
    } catch (e) { console.error('pedidoAnotar_ propiedades: ' + e); return false; }
  }, { espera: 10000, ocupado: false });
}
function pedidoDuda_(b, empece) {
  var t = String(b.texto || '').replace(/\n?\(Nota de la app:[\s\S]*$/, '').replace(/\s+/g, ' ').trim();
  t = '«' + (t.length > 80 ? t.slice(0, 79) + '…' : t) + '»';
  return { ok: true, hablar: (empece ? 'Empecé con ' + t + ' y no sé si quedó.' : t + ' ya había salido antes y no sé si se hizo.') + ' No lo repetí: revísalo en el chat.', conversar: false, incierto: true };
}
/* Toma el pedido: null = es nuevo y ya quedó «en curso»; si no, lo que se contesta sin hacerlo. */
function pedidoTomar_(adm, id, b, ahora) {
  var g = b.guardado === true, ya = pedidoLeer_(adm, id, g), en = Number(b.intentado) || 0;
  if (ya && ya.que === 'hecho') return Object.assign({}, ya.r || { ok: true, hablar: 'Eso ya lo hice; está en el chat.', conversar: false }, { repetido: true });
  if (ya && ya.que === 'curso' && ahora - Number(ya.t || 0) < PEDIDO_CURSO_MS_) return { ok: false, error: 'en_curso', hablar: 'Todavía estoy en eso.', conversar: false };
  if (ya) return Object.assign(pedidoDuda_(b, true), { repetido: true });
  /* Ya había salido una vez y aquí no hay rastro: si fue hace poco, no llegó; si no, la caché pudo olvidarlo y no se repite a ciegas. */
  if (g && en && ahora - en > PEDIDO_INTENTO_MS_) { pedidoAnotar_(adm, id, { que: 'duda', t: ahora }, true); return pedidoDuda_(b, false); }
  /* Sin poder anotarlo no se hace lo guardado: podría salir dos veces. La app lo conserva y lo intenta después. */
  if (!pedidoAnotar_(adm, id, { que: 'curso', t: ahora }, g) && g) {
    try { CacheService.getScriptCache().remove('ped_' + pedidoClave_(adm, id)); } catch (e) {}   // no empezó: que no parezca en curso
    return { ok: false, error: 'en_curso', hablar: 'Ahora no pude. Lo intento en un momento.', conversar: false };
  }
  return null;
}
/* La nota para Alma de un pedido guardado (el chat guarda solo lo que dijo): la marca del freno y desde qué hora calcular. */
function pedidoNota_(b, ahora) {
  var iso = PEDIDO_ISO_RE_.test(String(b.pedido_en || '')) ? String(b.pedido_en) : '', min = iso ? Math.round((ahora - Date.parse(iso)) / 60000) : 0;
  return ENVIO_GUARDADO_FRASE_ + ' (Lo dijo sin internet y la app lo mandó después, con su permiso. ' +
    (iso && min >= 1 ? 'Lo pidió el ' + iso + ', hace ' + min + ' min: calcula «ahora», «hoy», «mañana» y «en 10 minutos» desde esa hora, no desde esta; si ese momento ya pasó, no lo hagas: dile que ya pasó y pregúntale. ' : '') +
    'No contesta a nada de lo que está arriba en el chat: no confirma borradores ni elige opciones. Si hay que escribirle a alguien, deja el borrador, muéstrale a quién va y el texto, y pregúntale «¿Lo envío?».)';
}
function pedidoUnaVez_(ses, b, hacer) {
  var id = b && String(b.pedido_id || ''), g = !!b && b.guardado === true;
  if (!id || !PEDIDO_RE_.test(id)) return g ? { ok: false, error: 'pedido_id' } : hacer(ses, b);
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session', pedido_id: id };
  var t = Date.now(), sale = function (r) { r.pedido_id = id; return r; };
  var ya = g ? conCandado_(function () { return pedidoTomar_(adm, id, b, t); }, { espera: 10000, ocupado: { ok: false, error: 'en_curso', hablar: 'Todavía estoy en eso.', conversar: false } })
    : pedidoTomar_(adm, id, b, t);
  if (ya) return sale(ya);
  var r, frenos = 0;
  if (g && b.aviso_id) { b = Object.assign({}, b); delete b.aviso_id; }   // lo guardado no contesta ningún aviso
  ENVIO_GUARDADO_ = g; ENVIO_GUARDADO_FRENOS_ = 0;   // nada a terceros en este turno (envioconfirma.js)
  try { r = hacer(ses, b); } catch (e) { pedidoAnotar_(adm, id, { que: 'duda', t: t }, g); throw e; }
  finally { frenos = ENVIO_GUARDADO_FRENOS_; ENVIO_GUARDADO_ = false; ENVIO_GUARDADO_FRENOS_ = 0; }
  if (r && r.ok && g && frenos) r.borrador = true;
  /* Alma se cayó y se disculpó: no es «hecho». Con algo usado queda en duda; sin nada, se suelta y la app conserva el pedido. */
  if (r && r.ok && r.fallo) {
    var duda = r.fallo === 'hecho'; pedidoAnotar_(adm, id, duda ? { que: 'duda', t: t } : null, g);
    if (!g) return sale(r);   // en vivo oye la disculpa de siempre
    return sale(duda ? pedidoDuda_(b, true) : { ok: false, error: 'fallo', hablar: 'No pude hacerlo ahora. Sigue guardado.', conversar: false });
  }
  if (r && r.ok && !r.omitido) {
    var x = { ok: true, hablar: String(r.hablar || '').slice(0, 1500), conversar: !!r.conversar };
    if (r.seguira) x.seguira = true; if (r.borrador) x.borrador = true; if (r.incierto) x.incierto = true;
    pedidoAnotar_(adm, id, { que: 'hecho', t: t, r: x }, g);
  } else if (r && (r.omitido || !r.hizo)) pedidoAnotar_(adm, id, null, g);   // no se hizo nada: se puede volver a pedir
  else pedidoAnotar_(adm, id, { que: 'duda', t: t }, g);                     // falló después de usar una herramienta
  return sale(r || { ok: false, error: 'error' });
}
