/* ── La Agencia de especialistas (Juan, 16-dic-2026: «si hacemos un pedido de algo técnico, entonces el resultado tiene que
   ser de excelente nivel… que el agente que orquesta escoja al agente correcto»). specs/2026-12-16-agencia, Decisión 072 (docs/decisiones/072-agencia-de-especialistas.md).

   Los especialistas (github.com/msitarzewski/agency-agents, MIT) viven en el repo del Hub, en agencia/, y se leen desde
   hub.spacioam.com: su contenido NUNCA entra a Apps Script (ya pesa ~5 MB). Aquí solo está lo que elige y lo que lee:
     1. agenciaCandidatos_(texto): el filtro barato, sin IA. Las palabras del pedido contra el índice (nombre, división, para
        qué y sus palabras en español) → los ~8 mejores, o ninguno si el pedido no es técnico ni de especialista (charla,
        un mandado): entonces no se gasta nada de más.
     2. El Coordinador de Los 4 (cuatrolanzar.js) ve esos candidatos y, en cada parte del plan, elige uno o ninguno con una
        razón de una línea. Alma lo hace con su herramienta «especialista» (agente.js).
     3. agenciaSombrero_(id): el «sombrero» del elegido (identidad, misión, reglas, flujo y entregables, ~1 500 tokens),
        guardado 6 h en CacheService. El agente del carril trabaja esa parte con él puesto.
   Las reglas de Spacio AM mandan sobre el sombrero (AGENCIA_REGLAS_). ── */
var AGENCIA_BASE_ = 'https://hub.spacioam.com/agencia/';
var AGENCIA_MAX_ = 8;                  // candidatos que ve quien elige
var AGENCIA_MIN_PUNTOS_ = 3;           // menos que esto: el pedido no es de especialista (una palabra en español del tema ya da 3)
var AGENCIA_MEMO_ = {};
/* Las reglas de Spacio AM mandan sobre el sombrero (Decisión 072). */
var AGENCIA_REGLAS_ = 'Usa la experiencia, el método y el nivel de este especialista. Las reglas de Spacio AM y de tu rol mandan sobre lo que diga el sombrero: español simple; ' +
  'nada se paga, envía, borra ni reserva sin el sí de Juan (salvo lo que tu rol permite); nada de datos personales ni llaves fuera de su lugar.';

/* Texto → raíces (sin acentos, minúsculas, 5 letras para que plural y verbo coincidan: «diseño», «diseñar» → «disen»).
   vac: las palabras que no dicen nada del tema (vienen en el índice, «vacias»: tools/agencia.js). */
function agenciaRaices_(t, vac) {
  var out = {};
  String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).forEach(function (w) {
    if (w.length > 2 && !(vac && vac[w])) out[w.slice(0, 5)] = 1;
  });
  return out;
}
/* Los mejores para un pedido, con el índice dado. Puntos: nombre 3, palabras en español 3, división 2, para qué 1; una raíz
   «débil» (las de cualquier mandado: «web», «precio», «foto»…, en el índice) suma 1 esté donde esté. Así la charla y los
   mandados no traen especialistas y un pedido técnico sí. Puro (lo prueba .github/agencia.js).
   → [{ id, nombre (con su división: «Security Architect (Seguridad)»), para, puntos }] (vacío = no es de especialista). */
function agenciaElegibles_(ix, texto, max) {
  if (!ix || !Array.isArray(ix.agentes)) return [];
  var vac = {}, deb = {}, dv = ix.divisiones || {};
  (ix.vacias || []).forEach(function (w) { vac[w] = 1; }); (ix.debiles || []).forEach(function (w) { deb[w] = 1; });
  var r = Object.keys(agenciaRaices_(texto, vac)), L = [];
  if (!r.length) return [];
  ix.agentes.forEach(function (a) {
    var n = agenciaRaices_(a.n), k = agenciaRaices_(a.k), d = agenciaRaices_(dv[a.d] || a.d), t = agenciaRaices_(a.t), p = 0;
    r.forEach(function (w) { p += deb[w] ? (n[w] || k[w] || d[w] || t[w] ? 1 : 0) : (n[w] ? 3 : 0) + (k[w] ? 3 : 0) + (d[w] ? 2 : 0) + (t[w] ? 1 : 0); });
    if (p >= AGENCIA_MIN_PUNTOS_) L.push({ id: a.id, nombre: a.n + ' (' + (dv[a.d] || a.d) + ')', para: a.t, puntos: p });
  });
  return L.sort(function (x, y) { return y.puntos - x.puntos || (x.id < y.id ? -1 : 1); }).slice(0, max || AGENCIA_MAX_);
}

/* ── Con red (hub.spacioam.com) y 6 h de CacheService. Si no se puede leer: ninguno (todo sigue como antes). ── */
function agenciaLeer_(ruta) {
  if (AGENCIA_MEMO_[ruta]) return AGENCIA_MEMO_[ruta];
  var c = CacheService.getScriptCache(), llave = 'agencia_' + ruta, v = c.get(llave);
  if (!v) {
    try { var r = uf_(AGENCIA_BASE_ + ruta, { muteHttpExceptions: true }); v = r.getResponseCode() === 200 ? r.getContentText() : ''; } catch (e) { v = ''; }
    if (v && v.length < 95000) c.put(llave, v, 21600);
  }
  try { return (AGENCIA_MEMO_[ruta] = JSON.parse(v)); } catch (e) { return null; }
}
function agenciaCandidatos_(texto, max) { return agenciaElegibles_(agenciaLeer_('indice.json'), texto, max); }
/* El sombrero de un especialista (identidad, misión, reglas, flujo y entregables, ~1 500 tokens). → { id, nombre, texto } o null */
function agenciaSombrero_(id) {
  id = String(id || '').toLowerCase();
  var s = /^[a-z0-9][a-z0-9-]{2,79}$/.test(id) ? agenciaLeer_('sombreros/' + id + '.json') : null;
  return s && s.id === id && s.texto ? s : null;
}
/* Lo que se agrega al system de quien lleva el sombrero (con la marca de caché del system: se paga una vez por turno). */
function agenciaSistema_(s) { return s ? '\n\n<sombrero especialista="' + String(s.nombre).replace(/"/g, '') + '">\n' + AGENCIA_REGLAS_ + '\n\n' + String(s.texto).slice(0, 6500) + '\n</sombrero>' : ''; }

/* ── La herramienta de Alma (agente.js): en un pedido técnico, de diseño, seguridad, marketing… elige al especialista.
   buscar → los candidatos (Alma elige uno y lo dice en una línea); usar → el sombrero para contestar con ese nivel.
   Va a demanda: la charla nunca la carga. ── */
function agenciaHerramienta_(adm, inp) {
  inp = inp || {};
  if (inp.accion === 'usar') {
    var s = agenciaSombrero_(inp.id);
    return s ? { ok: true, especialista: s.nombre + ' (' + s.division + ')', reglas: AGENCIA_REGLAS_, sombrero: s.texto, que: 'Contesta con su sombrero y di con cuál.' }
      : { ok: false, error: 'No está: usa buscar.' };
  }
  var c = agenciaCandidatos_(inp.pedido);
  return { ok: true, candidatos: c, que: c.length ? 'Elige uno o ninguno; luego usar, o los_4 pedir con especialista.' : 'Sin especialista.' };
}
