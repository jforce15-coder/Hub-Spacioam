/* ═══ EL INICIO EN UNA SOLA LLAMADA (27-nov-2026) ═══════════════════════════════════════════════════════════════════════
   Juan: que el inicio del Hub se sienta instantáneo (eligió C: «se ve lo de la última vez apenas atenuado… hasta que llega
   lo nuevo»). Medido en el teléfono: la banda «Tu día» llegaba a los 7,5 s. El inicio del Hub (js/hub-bento.js) y el de la
   app de Alma (alma/inicio.html) pedían Pendientes, Notificaciones y las áreas en 3 llamadas sueltas, y cada una paga el
   arranque del Apps Script (~4 s medidos con curl) y cuenta en el límite de ejecuciones a la vez (ds/velocidad.md, regla 7:
   mejor UNA llamada que traiga todo lo de la pantalla). Ahora la acción «inicio» trae las tres, con lo que ya existe:
   · Pendientes y Notificaciones: pendientesTodo_ y notificacionesTodo_, con su caché de 20 s y su huella (pendcache.js).
   · Las áreas: areas_ guardada con la misma caché (pcRespuesta_; mover una conversación la marca vieja) y su huella.
     areas 'resumen' (el Hub) trae solo lo que pinta la banda: cada área con su número de proyectos y la vida personal
     (agenda y familia), sin conversaciones; 'todo' (la app de Alma) trae lo mismo que la acción «areas».
   Con { vp, vn, va } (las huellas que ya tiene la app) cada parte que no cambió vuelve como { ok, igual: true, v }.
   Una parte que falla no tumba a las otras: vuelve { ok: false, error }. */
function inicioApi_(ses, body) {
  body = body || {};
  var modo = body.areas === 'todo' ? 'todo' : 'resumen';
  return {
    ok: true,
    pend: inicioParte_('pendientes', function () { return pendientesTodo_(ses, body.vp); }),
    noti: inicioParte_('notificaciones', function () { return notificacionesTodo_(ses, body.vn); }),
    areas: inicioParte_('areas', function () { return inicioAreas_(ses, modo, body.va); })
  };
}
function inicioParte_(que, armar) {
  try { return armar(); } catch (e) { console.error('inicio ' + que + ': ' + e); return { ok: false, error: 'interno' }; }
}
/* Las áreas del inicio: la respuesta completa se guarda 20 s (pcRespuesta_) y el resumen sale de ella. */
function inicioAreas_(ses, modo, v) {
  var adm = areasAdmin_(ses); if (!adm) return { ok: false, error: 'Por ahora las áreas son solo del administrador principal.' };
  var todo = pcRespuesta_('areas', adm, modo === 'todo' ? v : '', function () { return areas_(ses); });
  if (modo === 'todo' || !todo || !todo.ok) return todo;
  var res = { ok: true, vida: todo.vida || {}, areas: (todo.areas || []).map(function (a) { return { k: a.k, n: a.n, proyectos: (a.proyectos || []).length }; }) };
  res.v = pcHuella_(res);
  return v && String(v) === res.v ? { ok: true, igual: true, v: res.v } : res;
}
