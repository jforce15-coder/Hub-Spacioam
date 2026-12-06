/* ═══ EL TABLERO OFICIAL DE LA APP DE ALMA (docs/specs/tablero-oficial.md, T1 y T2) ═══════════════════════════════════
   El Tablero (js/alma-tablero.js) pinta Pendientes, Notificaciones y las áreas con lo que ya trae la acción «inicio».
   La acción de sesión «tablero» trae lo que «inicio» no trae y antes solo veía el Kindle; cada ticket suma su parte:
   · T2 · clima: el del lugar de Juan, como el Inicio C del Kindle (kpClima_(kpZonaJuan_()), Open-Meteo sin llave, 30 min
     en caché). Solo números y textos limpios; si no se pudo leer, no viaja (el Tablero dice «Sin clima por ahora»).
   Solo administradores (Control de usuarios). Con { v } (la huella que ya tiene el Tablero) y nada cambió, vuelve
   { ok, igual: true, v }, como «inicio» (pcHuella_, pendcache.js). */
function tableroAlmaApi_(ses, body) {
  body = body || {};
  var adm = ses && ses.email ? adminPorEmail_(ses.email) : null;
  if (!ses || !(esAdminOp_(adm) || areasAdmin_(ses))) return { ok: false, error: 'El Tablero es solo de los administradores.' };
  var res = { ok: true, clima: tableroAlmaClima_() };
  res.v = pcHuella_(res);
  return body.v && String(body.v) === res.v ? { ok: true, igual: true, v: res.v } : res;
}
/* El clima limpio: ciudad, grados, cielo e icono (sol · solnube · nube · lluvia), si es de día, máxima, mínima y el
   amanecer y el anochecer en minutos del día. null si no llegó. */
function tableroAlmaClima_() {
  var c = null;
  try { c = kpClima_(kpZonaJuan_()); } catch (e) { console.error('tablero clima: ' + e); return null; }
  if (!c || c.error || !isFinite(c.temp)) return null;
  var num = function (x) { return isFinite(x) && x !== null && x !== '' ? Math.round(Number(x)) : null; };
  var txt = function (x) { return String(x == null ? '' : x).replace(/[<>&"]/g, '').slice(0, 40); };
  return { ciudad: txt(c.ciudad), temp: num(c.temp), cielo: txt(c.cielo), icono: /^(sol|solnube|nube|lluvia)$/.test(c.icono) ? c.icono : 'nube',
    dia: c.dia === 0 ? 0 : 1, max: num(c.max), min: num(c.min), amanece: num(c.amanece), anochece: num(c.anochece) };
}
