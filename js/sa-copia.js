/* Copia de la última vez (glosario; ds/velocidad.md, regla 8): LO ÚNICO que se guarda en el teléfono de lo que mostró una
   pantalla. Una sola lista cerrada para el Hub (js/hub-bento.js) y la app de Alma (alma/inicio.html): lo que no está aquí
   no se puede guardar, aunque el servidor lo mande (revisión de seguridad del PR #1119, 27-nov-2026).
   · Se guardan números, horas, nombres de las áreas (fijos, apps-script/areas.js), estados de una lista fija y el día de
     la familia. De un pendiente, el título SOLO si es un PR (fuente «pr»: lo escribe Claude al abrir el cambio en el repo
     público, nunca trae un huésped). Nada de títulos de la agenda, de avisos, de conversaciones, de proyectos ni resúmenes:
     esos salen como una raya del esqueleto mientras dice «actualizando».
   · Lo que no se guardó queda en null (la raya); lo que no venía, no está. Cada objeto lleva copia: true y nada se decide
     con él (sin id, sin botones): solo con lo fresco.
   · Se borra al cerrar sesión con todas las demás copias (SASesion.borrarCopias, js/sa-sesion.js).
   API: SACopia.titulo(fuente, t) · SACopia.pend(r) · SACopia.noti(r) · SACopia.areas(r) · SACopia.vida(v) */
(function (w) {
  "use strict";
  if (w.SACopia) return;
  var TITULO_OK = { pr: 1 };
  var ESTADOS = { revisando: 1, listo: 1, trabajando: 1, pregunta: 1, fallo: 1, publicando: 1, publicado: 1, fallo_pub: 1 };
  var SECCIONES = { atencion: 1, leer: 1, listo: 1 }, MODELOS = { Sonnet: 1, Opus: 1 };
  function txt(x) { return String(x == null ? "" : x).slice(0, 120); }
  function num(x) { return typeof x === "number" && isFinite(x) ? x : 0; }
  function clave(x) { return /^[a-z0-9_-]{1,40}$/i.test(String(x == null ? "" : x)) ? String(x) : ""; }
  /* El título de un pendiente que sí se puede guardar: solo el de un PR. Cualquier otro, null (la raya). */
  function titulo(fuente, t) { return TITULO_OK[String(fuente || "")] && t ? txt(t) : null; }
  function area(a) { a = a || {}; return { k: clave(a.k), n: txt(a.n), total: num(a.total), atencion: num(a.atencion) }; }
  function pendItem(p) {
    p = p || {};
    var o = { area: clave(p.area), fuente: clave(p.fuente), titulo: titulo(p.fuente, p.titulo), copia: true };
    if (ESTADOS[p.estado]) o.estado = p.estado;
    if (SECCIONES[p.seccion]) o.seccion = p.seccion;
    if (MODELOS[p.modelo]) o.modelo = p.modelo;
    if (p.resumen) o.resumen = null;
    return o;
  }
  /* Pendientes (por esfera: { areas, atencion, leer, listo, pruebas }; la forma vieja: { lista }) */
  function pend(r) {
    if (!r || !r.ok) return null;
    var o = { ok: true, copia: true, total: num(r.total) };
    if (r.areas) o.areas = [].concat(r.areas).slice(0, 12).map(area);
    ["atencion", "leer", "listo", "lista"].forEach(function (k) { if (r[k]) o[k] = [].concat(r[k]).slice(0, 60).map(pendItem); });
    if (r.pruebas) o.pruebas = { total: num(r.pruebas.total) };
    return o;
  }
  /* Notificaciones: de cada una, cuándo, de qué área y si pide algo; el título y el texto, rayas. */
  function noti(r) {
    if (!r || !r.ok) return null;
    var it = function (x) { x = x || {}; var o = { ts: num(x.ts), area: clave(x.area), pendiente: !!x.pendiente, texto: null, copia: true }; if (x.titulo) o.titulo = null; return o; };
    var o = { ok: true, copia: true, total: num(r.total) };
    if (r.areas) o.areas = [].concat(r.areas).slice(0, 12).map(area);
    if (r.items) o.items = [].concat(r.items).slice(0, 60).map(it);
    if (r.lista) o.lista = [].concat(r.lista).slice(0, 60).map(it);
    return o;
  }
  /* La vida de hoy (apps-script/vidahoy.js): de la agenda, solo la hora y el día (el título es texto libre); la familia, sí. */
  function vida(v) {
    v = v || {}; var o = {};
    if (v.agenda && v.agenda.eventos) o.agenda = { eventos: [].concat(v.agenda.eventos).slice(0, 12).map(function (e) { e = e || {}; return { dia: e.dia === "mañana" ? "mañana" : "hoy", h: txt(e.h).slice(0, 12), fin: txt(e.fin).slice(0, 40), t: null }; }) };
    var f = v.familia;
    if (f) o.familia = { lleva: txt(f.lleva), casa: txt(f.casa), tarde: txt(f.tarde), frase: txt(f.frase), finde: !!f.finde, url: /^https:\/\//.test(String(f.url || "")) ? txt(f.url) : "" };
    return o;
  }
  /* Las áreas de vida y los cajones del archivo: nombre, descripción (fijos) y cuántos; ni proyectos ni conversaciones. */
  function areas(r) {
    if (!r || !r.ok) return null;
    var g = function (a) { a = a || {}; return { k: clave(a.k), n: txt(a.n), d: txt(a.d), total: num(a.total), np: typeof a.proyectos === "number" ? num(a.proyectos) : [].concat(a.proyectos || []).length, proyectos: [], conversaciones: [] }; };
    var o = { ok: true, copia: true, areas: [].concat(r.areas || []).slice(0, 12).map(g), cajones: [].concat(r.cajones || []).slice(0, 12).map(g), sin_clasificar: num(r.sin_clasificar), archivadas: num(r.archivadas) };
    if (r.vida) o.vida = vida(r.vida);
    return o;
  }
  w.SACopia = { titulo: titulo, txt: txt, num: num, pend: pend, noti: noti, areas: areas, vida: vida };
})(window);
