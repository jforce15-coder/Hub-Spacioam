/* Dock por persona en el Hub (Juan, 23-nov-2026, «Chat recomendado»): el orden y las apps del Dock del escritorio
   (js/alma-escritorio.js) se guardan aquí, por correo, y son iguales en todas las computadoras de esa persona.
   El navegador guarda una copia (localStorage) para pintar al instante; al abrir pide dockLeer una vez y solo escribe
   (dockGuardar) cuando la persona cambia el Dock. Cada persona en su propia Propiedad del script (DOCK:<correo>), así
   dos computadoras guardando a la vez no se pisan entre personas. Sin IA, sin hojas.
   { action: 'dockLeer' } → { ok, lista: [...] | null (nunca guardó), t }
   { action: 'dockGuardar', lista: [...] } → { ok, lista, t } */
var DOCK_PROP_ = 'DOCK:', DOCK_MAX_ = 20;
var DOCK_CLAVES_ = ['hub', 'hola', 'epi', 'grow', 'mi', 'docs', 'preguntar', 'llamar', 'archivos', 'ajustes'];   // sin «companero»: es automático (5-dic-2026)

/* Quién: el correo de la sesión verificada (el del administrador si entra con un alterno). Sin sesión, nadie. */
function dockQuien_(ses) { return typeof notifQuien_ === 'function' ? notifQuien_(ses) : String((ses && ses.email) || '').trim().toLowerCase(); }
/* Solo claves del catálogo del Dock, sin repetir, 20 como mucho. */
function dockLimpio_(lista) {
  if (!Array.isArray(lista)) return null;
  var visto = {}, out = [];
  lista.forEach(function (k) { k = String(k || '').trim().toLowerCase(); if (DOCK_CLAVES_.indexOf(k) >= 0 && !visto[k]) { visto[k] = 1; out.push(k); } });
  return out.slice(0, DOCK_MAX_);
}
function dockLeerApi_(ses) {
  var email = dockQuien_(ses); if (!email) return { ok: false, error: 'session' };
  var v = null; try { v = JSON.parse(PropertiesService.getScriptProperties().getProperty(DOCK_PROP_ + email) || 'null'); } catch (e) { v = null; }
  if (!v || !Array.isArray(v.lista)) return { ok: true, lista: null, t: 0 };
  return { ok: true, lista: dockLimpio_(v.lista), t: Number(v.t) || 0 };
}
function dockGuardarApi_(ses, b) {
  var email = dockQuien_(ses); if (!email) return { ok: false, error: 'session' };
  var lista = dockLimpio_(b && b.lista); if (!lista) return { ok: false, error: 'lista' };
  var t = Date.now();
  PropertiesService.getScriptProperties().setProperty(DOCK_PROP_ + email, JSON.stringify({ lista: lista, t: t }));
  return { ok: true, lista: lista, t: t };
}
