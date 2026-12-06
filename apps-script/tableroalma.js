/* ═══ EL TABLERO OFICIAL DE LA APP DE ALMA (docs/specs/tablero-oficial.md, T1 y T2) ═══════════════════════════════════
   El Tablero (js/alma-tablero.js) pinta Pendientes, Notificaciones y las áreas con lo que ya trae la acción «inicio».
   La acción de sesión «tablero» trae lo que «inicio» no trae y antes solo veía el Kindle; cada ticket suma su parte
   (T2: el clima; T3: Hoy en Spacio; …). Por ahora solo su huella.
   Solo administradores (Control de usuarios). Con { v } (la huella que ya tiene el Tablero) y nada cambió, vuelve
   { ok, igual: true, v }, como «inicio» (pcHuella_, pendcache.js). */
function tableroAlmaApi_(ses, body) {
  body = body || {};
  var adm = ses && ses.email ? adminPorEmail_(ses.email) : null;
  if (!ses || !(esAdminOp_(adm) || areasAdmin_(ses))) return { ok: false, error: 'El Tablero es solo de los administradores.' };
  var res = { ok: true };
  res.v = pcHuella_(res);
  return body.v && String(body.v) === res.v ? { ok: true, igual: true, v: res.v } : res;
}
