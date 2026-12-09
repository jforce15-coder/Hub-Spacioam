/* Actualizar las reservas de Mi desde el Hub (Juan, 9-dic-2026: «¿Puedes poner la hoja al día tú?»). Mi trae las reservas
   de Hospitable a su hoja DATABASE una vez al día (6:00) o con su botón ↻; el resumen mensual lee esa hoja, así que una
   reserva agregada hoy no sale hasta entonces. Con esto una sesión de Claude (robot: {"action":"mi_reservas"}) lanza esa
   misma actualización ya, y con {"op":"estado"} ve cómo va. El Hub solo pasa el pedido a Mi con la llave del robot
   (acción hospitableRobot de mi-spacioam, apps-script/hospitablerobot.js); Mi hace el trabajo en segundo plano. */
function miReservasRobot_(body) {
  body = body || {};
  var op = String(body.op || 'sincronizar') === 'estado' ? 'estado' : 'sincronizar';
  var llave = llaveRobot_(); if (!llave) return { ok: false, error: 'falta ROBOT_TOKEN en el Hub' };
  var r;
  try {
    var resp = uf_(ACCESOS_APPS_.mi(), { method: 'post', contentType: 'text/plain;charset=utf-8', muteHttpExceptions: true, followRedirects: true,
      payload: JSON.stringify({ action: 'hospitableRobot', op: op, robot: llave }) }, 'Otras apps');
    r = JSON.parse(resp.getContentText() || '{}');
  } catch (e) { return { ok: false, error: 'Mi no respondió.' }; }
  if (!r || !r.ok) {
    return { ok: false, error: r && /unknown action/.test(String(r.error)) ? 'Mi todavía no tiene esta función publicada.'
      : r && r.error === 'unauthorized' ? 'Mi no reconoció la llave del robot.' : 'Mi no pudo: ' + String((r && r.error) || 'sin respuesta').slice(0, 120) };
  }
  var out = { ok: true, op: op, estado: r.state || '', desde: r.t0 || 0, hasta: r.t1 || 0 };
  if (r.r) { out.reservas = Number(r.r.reservas) || 0; out.nuevas = Number(r.r.nuevas) || 0; out.actualizadas = Number(r.r.actualizadas) || 0; out.errores = Number(r.r.errores) || 0; }
  if (r.error) out.error_mi = String(r.error).slice(0, 200);
  out.frase = out.estado === 'run' ? 'Mi está trayendo las reservas de Hospitable (tarda de 3 a 5 minutos).'
    : out.estado === 'done' ? 'Listo: ' + (out.nuevas || 0) + ' reservas nuevas y ' + (out.actualizadas || 0) + ' actualizadas.'
    : out.estado === 'error' ? 'La actualización falló en Mi.' : 'Mi no tiene actualizaciones recientes.';
  return out;
}
