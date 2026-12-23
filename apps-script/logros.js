/* ═══ LOGROS · una sola pieza para todos los módulos (Juan, 17-dic-2026; specs/2026-12-17-cocina-disenador) ═══════════════
   «The achievements… should be the same in both»: Cocina y Body Skills (y el módulo que venga) guardan sus logros AQUÍ, por
   persona, y la página los muestra con UNA pieza del Núcleo común (js/sa-logros.js). Nadie copia esto en su módulo.
   Un logro es { id, modulo, clave, titulo, texto, icono, puntos, fecha, visto }. La clave es única por persona y módulo
   (p. ej. cocina · herr-usada:sous-vide): el mismo logro nunca se gana dos veces. Los puntos suben el nivel del módulo
   (el Nivel de cocina lo arma cmiNivel_, apps-script/cocinamia.js). Se guarda en una Propiedad del script por correo,
   LOGROS:<correo> (JSON), con hasta 3 trozos como el Recetario (recetario.js). Decisión 086 (docs/decisiones/086-cocina-herramientas-y-disenador.md).
   { action: 'logros', modulo? } → { ok, logros (el más nuevo primero), nuevos: los que la persona todavía no vio }
   { action: 'logros', que: 'visto', ids: [..] } → { ok }
   UNA función lee (logrosLeer_), UNA guarda (logrosGuardar_) y UNA otorga (logroOtorgar_). */
var LOGROS_PROP_ = 'LOGROS:', LOGROS_MAX_ = 300, LOGROS_TROZO_ = 8000, LOGROS_TROZOS_ = 3;
var LOGROS_MODULOS_ = ['cocina', 'bodyskills', 'musica'];   // musica: los de Jam Studio suben desde el Perfil de oficio (perfiloficio.js; Decisión 088 (docs/decisiones/088-perfil-de-oficio.md))

function logrosQuien_(ses) { return typeof rctQuien_ === 'function' ? rctQuien_(ses) : String((ses && ses.email) || '').trim().toLowerCase(); }
function logrosLeer_(email) {
  if (!email) return [];
  var p = PropertiesService.getScriptProperties(), txt = '';
  for (var i = 1; i <= LOGROS_TROZOS_; i++) { var v = p.getProperty(LOGROS_PROP_ + email + (i > 1 ? '#' + i : '')); if (!v) break; txt += v; }
  var l = []; try { l = JSON.parse(txt || '[]'); } catch (e) { l = []; }
  return Array.isArray(l) ? l.filter(function (x) { return x && x.id && x.clave; }) : [];
}
function logrosGuardar_(email, lista) {
  var p = PropertiesService.getScriptProperties(), txt = JSON.stringify(lista.slice(0, LOGROS_MAX_));
  /* Si no cabe, se quitan los más viejos ya vistos hasta que quepa. */
  while (txt.length > LOGROS_TROZO_ * LOGROS_TROZOS_ && lista.length > 1) { lista = lista.slice(0, -1); txt = JSON.stringify(lista); }
  for (var i = 1; i <= LOGROS_TROZOS_; i++) {
    var k = LOGROS_PROP_ + email + (i > 1 ? '#' + i : ''), parte = txt.slice((i - 1) * LOGROS_TROZO_, i * LOGROS_TROZO_);
    if (parte) p.setProperty(k, parte); else p.deleteProperty(k);
  }
}
function logrosLimpio_(t, n) { return String(t == null ? '' : t).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 80); }
/* Otorga un logro si la persona no lo tenía. l = { modulo, clave, titulo, texto, icono, puntos }. → el logro nuevo o null.
   Quien llama ya tiene el candado (o no lo necesita): esto lee y guarda una vez. */
function logroOtorgar_(email, l) {
  if (!email || !l || LOGROS_MODULOS_.indexOf(l.modulo) < 0) return null;
  var clave = logrosLimpio_(l.clave, 60); if (!clave) return null;
  var lista = logrosLeer_(email);
  if (lista.some(function (x) { return x.modulo === l.modulo && x.clave === clave; })) return null;
  var nuevo = { id: Utilities.getUuid().slice(0, 12), modulo: l.modulo, clave: clave, titulo: logrosLimpio_(l.titulo, 60), texto: logrosLimpio_(l.texto, 120),
    icono: logrosLimpio_(l.icono, 24), puntos: Math.max(0, Math.min(20, Number(l.puntos) || 0)), fecha: new Date().toISOString(), visto: false };
  lista.unshift(nuevo);
  logrosGuardar_(email, lista);
  return nuevo;
}
/* Los puntos de un módulo (para su nivel). */
function logrosPuntos_(email, modulo, lista) {
  return (lista || logrosLeer_(email)).filter(function (x) { return x.modulo === modulo; }).reduce(function (s, x) { return s + (Number(x.puntos) || 0); }, 0);
}
function logrosApi_(ses, b) {
  var email = logrosQuien_(ses); if (!email) return { ok: false, error: 'session' };
  b = b || {};
  if (b.que === 'visto') {
    var ids = Array.isArray(b.ids) ? b.ids.map(String).slice(0, 50) : [];
    var soltar = typeof candadoTomar_ === 'function' ? candadoTomar_(10000, { lanzar: true }) : function () {};
    try {
      var l = logrosLeer_(email), cambio = false;
      l.forEach(function (x) { if (!x.visto && ids.indexOf(x.id) >= 0) { x.visto = true; cambio = true; } });
      if (cambio) logrosGuardar_(email, l);
    } finally { soltar(); }
    return { ok: true };
  }
  var mod = LOGROS_MODULOS_.indexOf(b.modulo) >= 0 ? b.modulo : '';
  var todos = logrosLeer_(email).filter(function (x) { return !mod || x.modulo === mod; });
  return { ok: true, logros: todos, nuevos: todos.filter(function (x) { return !x.visto; }) };
}
