/* ═══ PERFIL DE OFICIO · lo que el perfil de Cocina y de Música necesita del Hub (Juan, 17-dic-2026: «así como hicimos el
   perfil de usuario del app Body Skills… para el área de cocina, para el área de música… los skills de la persona, las
   herramientas, los logros obtenidos»; specs/2026-12-17-perfil-oficio, Decisión 088 (docs/decisiones/088-perfil-de-oficio.md)).
   La página lo pinta con UNA pieza del Núcleo común (js/sa-perfil-oficio.js). Aquí no se guarda nada nuevo para Cocina:
   se leen las Herramientas, lo cocinado y el Nivel de cocina (cocinamia.js) y los Logros (logros.js).
   Música (Jam Studio) suena y guarda en el aparato sin sesión (Decisión 065): sus skills e instrumentos los cuenta la página
   (js/jam-oficio.js). Con sesión, los logros que ganó en el aparato suben aquí para quedar con los demás logros de la persona.
   { action: 'perfil_oficio', modulo: 'cocina' } → { ok, nombre, nivel, herramientas, recetas, tecnicas, logros }
   { action: 'perfil_oficio', modulo: 'musica', ganados?: [{ clave, titulo, texto, icono, puntos }] } → { ok, nombre, logros, nuevos } */
var PO_MUSICA_CLAVE_ = /^(primera-pista|pistas-\d+|inst:[a-z]{3}|oido|con-alma|estilos-\d+|favorito)$/, PO_MUSICA_PUNTOS_ = 5, PO_MUSICA_MAX_ = 20;

function poNombre_(ses) { return String((ses && ses.nombre) || '').trim().split(/\s+/)[0].slice(0, 30); }
function poCocina_(email, ses) {
  var hecho = cmiHecho_(email), logros = logrosLeer_(email), deCocina = logros.filter(function (x) { return x.modulo === 'cocina'; });
  var tengo = {}; deCocina.forEach(function (x) { tengo[x.clave] = 1; });
  var herr = cmiListar_(email).map(function (h) { h.usada = !!tengo['herr-usada:' + h.tipo]; return h; });
  var recetas = Object.keys(hecho.recetas).map(function (k) { return { id: k, veces: Number(hecho.recetas[k]) || 0 }; })
    .sort(function (a, b) { return b.veces - a.veces; }).slice(0, 40);
  var tecnicas = Object.keys(CMI_TECNICAS_).map(function (k) { return { id: k, nombre: CMI_TECNICAS_[k], aprendida: !!tengo['tecnica:' + k] }; });
  return { ok: true, modulo: 'cocina', nombre: poNombre_(ses), nivel: cmiNivel_(email, hecho, logros), herramientas: herr, recetas: recetas, tecnicas: tecnicas,
    videos: hecho.videos, logros: deCocina, tipos: cmiTiposPublicos_() };
}
function poMusica_(email, ses, b) {
  var nuevos = [], ganados = Array.isArray(b.ganados) ? b.ganados.slice(0, PO_MUSICA_MAX_) : [];
  if (ganados.length) {
    var soltar = typeof candadoTomar_ === 'function' ? candadoTomar_(10000, { lanzar: true }) : function () {};
    try {
      ganados.forEach(function (g) {
        if (!g || !PO_MUSICA_CLAVE_.test(String(g.clave || ''))) return;
        var x = logroOtorgar_(email, { modulo: 'musica', clave: g.clave, titulo: g.titulo, texto: g.texto, icono: g.icono, puntos: Math.min(PO_MUSICA_PUNTOS_, Number(g.puntos) || 0) });
        if (x) nuevos.push(x);
      });
    } finally { soltar(); }
  }
  return { ok: true, modulo: 'musica', nombre: poNombre_(ses), logros: logrosLeer_(email).filter(function (x) { return x.modulo === 'musica'; }), nuevos: nuevos };
}
function perfilOficioApi_(ses, b) {
  var email = logrosQuien_(ses); if (!email) return { ok: false, error: 'session' };
  b = b || {};
  if (b.modulo === 'cocina') return poCocina_(email, ses);
  if (b.modulo === 'musica') return poMusica_(email, ses, b);
  return { ok: false, error: 'Ese oficio todavía no tiene perfil.' };
}
