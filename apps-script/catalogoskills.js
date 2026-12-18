/* Spacio AM · Catálogo de skills (Juan, 10-dic-2026: «Skill backbone: catálogo de skills con su estado y la regla de 2 veces /
   5 veces / manual si envía, gasta o publica», ajustes del mapa «Una conversación con Alma», lo que adaptamos de Chase AI).
   La regla: lo que se hace 2 veces se vuelve skill; con 5 usos bien, se puede automatizar; si envía, gasta o publica, se queda
   manual a propósito (necesita el sí de Juan). Las que ya corren solas son «automatizada».
   Junta las fijas (las que ya existen en el sistema) y las recetas aprendidas (recetas.js). Robot: catalogo_skills.
   Los botones del escritorio para el equipo vienen después. */

function skillEstado_(s) {
  s = s || {};
  if (s.automatica) return 'automatizada';
  if (s.envia || s.gasta || s.publica) return 'manual a propósito';
  var u = Number(s.usos) || 0;
  if (u >= 5) return 'probada 5 veces';
  if (u >= 2) return 'skill';
  return 'a mano';
}
var CATALOGO_FIJAS_ = [
  { id: 'respuesta-huesped', nombre: 'Respuesta a huésped', area: 'Huéspedes', automatica: true, envia: true, donde: 'Código.js' },   // automatizada: ya corre con su verificador
  { id: 'ruta-salidas', nombre: 'Programar y red de salidas', area: 'Limpieza', automatica: true, donde: 'Epi' },
  { id: 'pago-lote', nombre: 'Pago en lote', area: 'Pagos', gasta: true, donde: 'Epi' },
  { id: 'fotos', nombre: 'Fotos profesionales', area: 'Propiedades', publica: true, donde: 'skill spacio-am-photos' },
  { id: 'antialgoritmo', nombre: 'Ideas fuera de la caja (Antialgoritmo)', area: 'Alma', automatica: true, donde: 'antialgoritmo.js' }   // Decisión 109 (docs/decisiones/109-antialgoritmo-ideas-fuera-de-la-caja.md)
];
function catalogoLimpio_(t) {
  return String(t || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '').replace(/\d{6,}/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
}
function catalogoSkills_() {
  var lista = CATALOGO_FIJAS_.slice();
  (typeof INST_CALENTAR_ !== 'undefined' ? INST_CALENTAR_ : []).forEach(function (t) {
    lista.push({ id: 'instantanea-' + t, nombre: 'Respuesta instantánea · ' + t, area: 'Alma', automatica: true, donde: 'instantaneas.js' });
  });
  var recetas = []; try { recetas = typeof recFilas_ === 'function' ? recFilas_() : []; } catch (e) { console.error('catalogoSkills_ recetas: ' + e); }
  recetas.forEach(function (r) {
    lista.push({ id: 'receta-' + String(r.clave).slice(0, 40), nombre: catalogoLimpio_(r.pedido || r.palabras) || 'Receta', area: 'Recetas', usos: Number(r.usos) || 0, mia: !!r.mia, donde: 'recetas.js' });
  });
  var resumen = {};
  var skills = lista.map(function (s) {
    var e = skillEstado_(s); resumen[e] = (resumen[e] || 0) + 1;
    return { id: s.id, nombre: catalogoLimpio_(s.nombre), area: s.area, estado: e, usos: Number(s.usos) || 0, donde: s.donde || '' };
  });
  return { ok: true, skills: skills, resumen: resumen };
}
