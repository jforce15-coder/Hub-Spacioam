/* Recorrido a la hoja (Juan, 7-dic-2026: «No quiero que me dé texto, quiero que las escriba en la hoja Spacio AM 2025 ·
   insumos y gastos»). La app de Alma recorre «Mis pedidos» de PedidosYa (la Macro) y, al terminar, entrega aquí los
   pedidos (acción recorridoHoja). El Hub solo los pasa a Mi con la llave del robot (acción recorridoAlma de mi-spacioam,
   apps-script/recorridoalma.js): Mi deduce la propiedad como está registrada, escribe una fila por pedido en
   «insumos & gastos» y nunca duplica. Solo el administrador principal. El Hub no guarda ni registra direcciones,
   montos ni enlaces: lo que llega se va a Mi y de vuelta solo salen las cuentas. */
var RHOJA_MAX_ = 200;

/* Solo lo que la hoja necesita de cada pedido, recortado. */
function rhojaPedidos_(lista) {
  return (Array.isArray(lista) ? lista : []).slice(0, RHOJA_MAX_).filter(function (p) { return p && typeof p === 'object'; }).map(function (p) {
    return { orderId: String(p.orderId || '').slice(0, 30), orderUrl: String(p.orderUrl || '').slice(0, 300), fecha: String(p.fecha || '').slice(0, 10),
      monto: String(p.monto == null ? '' : p.monto).slice(0, 20), direccion: String(p.direccion || '').slice(0, 200) };
  });
}

/* Lo que la app le dice a Juan al terminar. */
function rhojaFrase_(r) {
  var n = Number(r.nuevos) || 0, ya = Number(r.yaEstaban) || 0, sp = Number(r.sinPropiedad) || 0, inc = Number(r.incompletos) || 0;
  var t = n === 0 && ya > 0 ? 'Los ' + ya + ' pedidos ya estaban en la hoja' : 'En la hoja: ' + n + (n === 1 ? ' pedido nuevo' : ' pedidos nuevos') + (ya ? ', ' + ya + ' ya estaban' : '');
  if (sp) t += '. ' + sp + ' sin propiedad (revísalos por su enlace)';
  if (inc) t += '. ' + inc + ' sin fecha o monto, no se escribieron';
  return t + '.';
}

function recorridoHoja_(ses, b) {
  b = b || {};
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal escribe en la hoja de gastos.' };
  var pedidos = rhojaPedidos_(b.pedidos);
  if (!pedidos.length) return { ok: false, error: 'El recorrido no trae pedidos.' };
  var llave = llaveRobot_(); if (!llave) return { ok: false, error: 'falta ROBOT_TOKEN en el Hub' };
  var r;
  try {
    var resp = uf_(ACCESOS_APPS_.mi(), { method: 'post', contentType: 'text/plain;charset=utf-8', muteHttpExceptions: true, followRedirects: true,
      payload: JSON.stringify({ action: 'recorridoAlma', robot: llave, pedidos: pedidos }) }, 'Otras apps');
    r = JSON.parse(resp.getContentText() || '{}');
  } catch (e) { return { ok: false, error: 'Mi no respondió; los pedidos siguen guardados en la app.' }; }
  if (!r || !r.ok) {
    return { ok: false, ocupada: !!(r && r.busy), error: r && r.busy ? 'La hoja está ocupada; intenta de nuevo en un momento.'
      : r && /unknown action/.test(String(r.error)) ? 'Mi todavía no tiene esta función publicada.' : 'Mi no pudo escribir en la hoja.' };
  }
  var out = { ok: true, nuevos: Number(r.nuevos) || 0, yaEstaban: Number(r.yaEstaban) || 0, sinPropiedad: Number(r.sinPropiedad) || 0, incompletos: Number(r.incompletos) || 0 };
  out.frase = rhojaFrase_(out);
  return out;
}
