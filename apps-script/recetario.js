/* ═══ RECETARIO DE ALMA · FAVORITAS (Juan, 12-dic-2026; specs/2026-12-12-recetario) ═══════════════════════════════════
   «Funciona como los Libros del Kindle»: la biblioteca base por categorías, el feed que se renueva y las favoritas que se
   quedan para siempre. Esta rebanada guarda SOLO las favoritas, por persona, como guarda el Kindle sus cosas
   (apps-script/kindlemislibros.js) y el Dock (dock.js): en una Propiedad del script por correo, RECETARIO_FAV:<correo>.
   Si la lista no cabe en una propiedad (8 000 letras), sigue en RECETARIO_FAV:<correo>#2 y #3.
   El agente que busca recetas, el feed semanal y los topes por persona son los tickets siguientes del spec; el tope de
   favoritas (RCT_FAV_MAX_) es la recomendación mientras Juan decide (pregunta en specs/2026-12-12-recetario/aclaraciones.md).
   { action: 'recetarioFavoritas' } → { ok, favoritas: [id…] (la más nueva primero), max }
   { action: 'recetarioFavorita', id, on } → { ok, favoritas, max }
   UNA sola función lee (rctFavLeer_) y UNA escribe (rctFavGuardar_). Nombres con rct (rec es de recetas.js, lo que Alma
   aprendió). Check: .github/recetario.js. */
var RCT_PROP_ = 'RECETARIO_FAV:', RCT_FAV_MAX_ = 500, RCT_TROZO_ = 8000, RCT_TROZOS_ = 3;
var RCT_ID_RX_ = /^[a-z0-9][a-z0-9-]{1,39}$/;

/* Quién: el correo de la sesión verificada (el mismo «quién» que el Dock y las notificaciones). Sin sesión, nadie. */
function rctQuien_(ses) { return typeof notifQuien_ === 'function' ? notifQuien_(ses) : String((ses && ses.email) || '').trim().toLowerCase(); }
function rctIdLimpio_(id) { id = String(id == null ? '' : id).trim().toLowerCase(); return RCT_ID_RX_.test(id) ? id : ''; }
/* Las favoritas de un correo: ids limpios, sin repetir, hasta RCT_FAV_MAX_, en el orden guardado. */
function rctFavLeer_(email) {
  var p = PropertiesService.getScriptProperties(), txt = '';
  for (var i = 1; i <= RCT_TROZOS_; i++) { var v = p.getProperty(RCT_PROP_ + email + (i > 1 ? '#' + i : '')); if (!v) break; txt += v; }
  var visto = {}, out = [];
  txt.split(',').forEach(function (x) { x = rctIdLimpio_(x); if (x && !visto[x] && out.length < RCT_FAV_MAX_) { visto[x] = 1; out.push(x); } });
  return out;
}
function rctFavGuardar_(email, lista) {
  var p = PropertiesService.getScriptProperties(), txt = lista.join(',');
  for (var i = 1; i <= RCT_TROZOS_; i++) {
    var k = RCT_PROP_ + email + (i > 1 ? '#' + i : ''), parte = txt.slice((i - 1) * RCT_TROZO_, i * RCT_TROZO_);
    if (parte) p.setProperty(k, parte); else p.deleteProperty(k);
  }
}
function recetarioFavoritasApi_(ses) {
  var email = rctQuien_(ses); if (!email) return { ok: false, error: 'session' };
  return { ok: true, favoritas: rctFavLeer_(email), max: RCT_FAV_MAX_ };
}
function recetarioFavoritaApi_(ses, b) {
  var email = rctQuien_(ses); if (!email) return { ok: false, error: 'session' };
  var id = rctIdLimpio_(b && b.id); if (!id) return { ok: false, error: 'Esa receta no existe.' };
  var on = !!(b && b.on), soltar = typeof candadoTomar_ === 'function' ? candadoTomar_(10000, { lanzar: true }) : function () {};
  try {
    var l = rctFavLeer_(email).filter(function (x) { return x !== id; });
    if (on) {
      if (l.length >= RCT_FAV_MAX_) return { ok: false, error: 'Ya tienes ' + RCT_FAV_MAX_ + ' favoritas: quita una para guardar otra.', favoritas: l, max: RCT_FAV_MAX_ };
      l.unshift(id);
    }
    rctFavGuardar_(email, l);
    return { ok: true, favoritas: l, max: RCT_FAV_MAX_ };
  } finally { soltar(); }
}
