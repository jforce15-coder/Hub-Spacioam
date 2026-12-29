/* Copia de la última vez (glosario; ds/velocidad.md, regla 8): LO ÚNICO que se guarda en el teléfono de lo que mostró una
   pantalla. Una sola lista cerrada para el Hub (index.html y su cascarón; js/hub-bento.js) y la app de Alma (alma/inicio.html): lo que no está aquí
   no se puede guardar, aunque el servidor lo mande (revisión de seguridad del PR #1119, 27-nov-2026).
   · Se guardan números, horas, nombres de las áreas (fijos, apps-script/areas.js), estados de una lista fija y el día de
     la familia. De un pendiente, el título SOLO si es un PR (fuente «pr»: lo escribe Claude al abrir el cambio en el repo
     público, nunca trae un huésped). Nada de títulos de la agenda, de avisos, de conversaciones, de proyectos ni resúmenes:
     esos salen como una raya del esqueleto mientras dice «actualizando».
   · Lo que no se guardó queda en null (la raya); lo que no venía, no está. Cada objeto lleva copia: true y nada se decide
     con él (sin id, sin botones): solo con lo fresco.
   · Se borra al cerrar sesión con todas las demás copias (SASesion.borrarCopias, js/sa-sesion.js).
   · Una sola puerta para escribirla: SACopia.guardar(clave, que, r) pasa r por SACopia[que] y solo escribe en una clave
     sa_foto:<app>:<versión>:… (las que borra SASesion.borrarCopias); SACopia.leer(clave) la devuelve si tiene menos de
     24 h. Cualquier otra escritura en el teléfono necesita su motivo en la lista blanca de .github/inicio-instantaneo.js.
   · Pendientes › Pruebas y › Mapas (Juan, 7-dic-2026: «debería ya estar de hecho precargado»): de una prueba, su tipo, su
     estado, su hora y si ya la revisaste (el título, el proyecto y la línea son texto libre: rayas); de un mapa, sus números
     y, solo si es el publicado en el repo (alma/mapas.json, público), su título, su esfera y su resumen.
   API: SACopia.titulo(fuente, t) · SACopia.pend(r) · SACopia.noti(r) · SACopia.areas(r) · SACopia.vida(v) ·
        SACopia.inicio(r) · SACopia.conv(r) · SACopia.viajes(r) · SACopia.personalidad(r) · SACopia.pruebas(r) · SACopia.mapas(r) · SACopia.progreso(r) · SACopia.proyectos(r) · SACopia.cambios(r) · SACopia.entUlt(r) · SACopia.entPort(r) ·
        SACopia.guardar(clave, que, r) · SACopia.leer(clave) */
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
  /* El abanico de conversaciones (js/sa-nav.js, bandeja op «relevantes»): de cada burbuja, su lugar, el canal, la esfera,
     si es urgente o espera tu decisión, y la hora; ni el nombre, ni la foto, ni las iniciales, ni el id (sin botón). */
  var CANALES = { whatsapp: 1, booking: 1, airbnb: 1, vrbo: 1, expedia: 1, instagram: 1, messenger: 1, directa: 1, correo: 1, llamada: 1, hospitable: 1 };
  var ESFERAS = { "Propósito": 1, "Relaciones": 1, "Finanzas": 1, "Health": 1, "Comunidad": 1, "Esencia": 1, proposito: 1, relaciones: 1, finanzas: 1, health: 1, comunidad: 1, espiritualidad: 1 };
  var MOMENTOS = { "Tu decisión": 1, "Urgente": 1, "Por ordenar": 1 };
  function hora(x) { return typeof x === "number" ? num(x) : /^[0-9 :\/.TZ+-]{8,30}$/.test(String(x == null ? "" : x)) ? String(x) : ""; }
  function conv(r) {
    if (!r || !r.ok) return null;
    return { ok: true, copia: true, burbujas: [].concat(r.burbujas || []).slice(0, 24).map(function (b) {
      b = b || {}; var o = { tipo: b.tipo === "tema" ? "tema" : "persona", anillo: b.anillo === 1 ? 1 : 2, nombre: null, ts: hora(b.ts), copia: true };
      if (CANALES[b.canal]) o.canal = b.canal;
      if (ESFERAS[b.esfera]) o.esfera = b.esfera;
      o.momento = MOMENTOS[b.momento] ? b.momento : null;
      if (b.rojo) o.rojo = true;
      if (b.decision) o.decision = true;
      return o;
    }) };
  }
  /* «Tu viaje» (alma/inicio.html, apps-script/viajes.js): el itinerario y nada más. Ni la confirmación (con el apellido abre
     la reserva), ni el pasajero, ni los pases de abordar, ni la cuenta, ni a quién avisar al aterrizar, ni el id (lleva la
     confirmación), ni lo vivo (se vuelve a pedir). El enlace del check-in, solo si es https y no lleva la confirmación. */
  function lugar(x) { x = x || {}; return { ciudad: txt(x.ciudad).slice(0, 60), iata: txt(x.iata).slice(0, 4), pais: txt(x.pais).slice(0, 2), zona: txt(x.zona).slice(0, 60), terminal: txt(x.terminal).slice(0, 20) }; }
  function tramo(t) {
    t = t || {};
    return { vuelo: txt(t.vuelo).slice(0, 12), opera: txt(t.opera).slice(0, 60), tambien: txt(t.tambien).slice(0, 12), origen: lugar(t.origen), destino: lugar(t.destino),
      sale: txt(t.sale).slice(0, 30), llega: txt(t.llega).slice(0, 30), llegar: txt(t.llegar).slice(0, 30), checkin_abre: txt(t.checkin_abre).slice(0, 30),
      puerta: txt(t.puerta).slice(0, 10), asiento: txt(t.asiento).slice(0, 10), trayecto: num(t.trayecto), internacional: !!t.internacional, zona_nombre: txt(t.zona_nombre).slice(0, 60) };
  }
  function viajes(r) {
    if (!r || !r.ok) return null;
    return { ok: true, copia: true, viajes: [].concat(r.viajes || []).slice(0, 12).map(function (v) {
      v = v || {}; var conf = String(v.confirmacion || "").toUpperCase(), url = String(v.checkin_url || "");
      var urlOk = /^https:\/\/[^?#\s]{1,200}$/.test(url) && !(conf && url.toUpperCase().indexOf(conf) >= 0);
      return { aerolinea: txt(v.aerolinea).slice(0, 60), codigo_aerolinea: clave(v.codigo_aerolinea).slice(0, 3), checkin_url: urlOk ? url : "",
        tramos: [].concat(v.tramos || []).slice(0, 12).map(tramo), desde: txt(v.desde).slice(0, 30), hasta: txt(v.hasta).slice(0, 30), copia: true };
    }) };
  }
  /* Ajustes → Personalidad de Alma (apps-script/medidores.js): solo números, el modo y el Modo clásico. */
  function personalidad(r) {
    if (!r || !r.ok || !r.adapt || !r.weebo) return null;
    var a = r.adapt, x = r.weebo;
    return { ok: true, copia: true, clasico: !!r.clasico,
      adapt: { nivel_juan: num(a.nivel_juan), tope: num(a.tope), tope_huesped: num(a.tope_huesped), mensajes: num(a.mensajes), paso: num(a.paso), cada: num(a.cada) },
      weebo: { modo: x.modo === "fijo" ? "fijo" : "auto", nivel_fijo: num(x.nivel_fijo), nivel_actual: typeof x.nivel_actual === "number" ? num(x.nivel_actual) : null, max_huesped: num(x.max_huesped) } };
  }
  /* Los números del bento del inicio del Hub (index.html, deFoto; el cascarón los pinta antes de React): de cada tarjeta,
     solo su número y cuándo se vio. Hoy (limpiezas, mantenimiento, check-in, check-out), Necesita tu acción, ALMA,
     Reviews, Proyectos Grow y Tareas del equipo. Un valor que no es un número («—» mientras no llega) no se guarda. */
  var INICIO = { limp: 1, mant: 1, cin: 1, cout: 1, accion: 1, alma: 1, rv: 1, grow: 1, tareas: 1 };
  function cifra(v) { var s = String(v == null ? "" : v); return /^[0-9]{1,6}([.,][0-9]{1,2})?( abiertas?)?$/.test(s) ? s : null; }
  function inicio(r) {
    if (!r || typeof r !== "object") return null;
    var o = {};
    Object.keys(INICIO).forEach(function (k) { var p = r[k]; if (p && cifra(p.v) !== null && num(p.t) > 0) o[k] = { v: cifra(p.v), t: num(p.t) }; });
    return o;
  }
  /* Pendientes › Pruebas (apps-script/pruebahistorial.js, { primeros }): lo de elegir y lo primero de Ya elegiste, sin id
     (sin botón) ni texto libre; los tipos (nombres fijos) y cuántas hay en cada sección. */
  var PR_TIPOS = { elegir: 1, funciona: 1, ver: 1 };
  var PR_ESTADOS = { "por probar": 1, revisa: 1, pregunta: 1, arreglo: 1, revisado: 1, probada: 1, cerrada: 1, preparando: 1, visual: 1 };
  function pruebas(r) {
    if (!r || !r.ok || !Array.isArray(r.lista)) return null;
    var se = {}; ["sin", "abiertas", "elegidas"].forEach(function (k) { var q = (r.secciones || {})[k]; if (q) se[k] = { n: num(q.n), nuevas: num(q.nuevas) }; });
    return { ok: true, copia: true, recientes: num(r.recientes), parcial: !!r.parcial, total: num(r.total), secciones: se,
      tipos: [].concat(r.tipos || []).slice(0, 6).filter(function (t) { return t && PR_TIPOS[t.k]; }).map(function (t) { return { k: t.k, n: txt(t.n).slice(0, 40) }; }),
      lista: r.lista.slice(0, 60).map(function (x) {
        x = x || {}; var o = { tipo: PR_TIPOS[x.tipo] ? x.tipo : "ver", ts: num(x.ts), revisado: !!x.revisado, abierta: !!x.abierta, titulo: null, proyecto: null, linea: null, copia: true };
        if (PR_ESTADOS[x.estado]) o.estado = x.estado;
        /* Ya elegiste (16-dic-2026): solo la letra, «tu versión» o «nota»; cualquier otro texto, «sí» (nada libre en la copia) */
        if (x.eligio) o.eligio = /^(?:[A-F](?: · [A-F])*|tu versión|nota)$/.test(String(x.eligio)) ? String(x.eligio) : "sí";
        return o;
      }) };
  }
  /* Pendientes › Mapas: el título, la esfera y el resumen solo del mapa publicado (publico: lo marca alma/inicio.html cuando
     no lo cambió un borrador de Juan); de los demás, rayas. Los números (pasos, ajustes) y si se envió, siempre. */
  function mapas(r) {
    if (!r || !r.ok || !Array.isArray(r.mapas)) return null;
    return { ok: true, copia: true, mapas: r.mapas.slice(0, 80).map(function (m) {
      m = m || {}; var pub = m.publico === true;
      return { titulo: pub ? txt(m.titulo) : null, esfera: pub ? txt(m.esfera).slice(0, 40) : "", resumen: pub ? txt(m.resumen) : null, pasos: num(m.pasos), ajustes: num(m.ajustes), enviado: !!m.enviado, copia: true };
    }) };
  }
  /* Progreso de cada pedido (alma/progreso.html; Decisión 143 (docs/decisiones/143-progreso-por-secciones.md)): la forma de
     la pantalla y nada más. De cada pedido, su sección, su lugar, su turno y su etapa (claves y nombres de una tabla fija);
     el nombre, la frase, el motivo y lo que se puede hacer son texto libre: rayas y sin botón hasta que llegue lo fresco. */
  var PG_GRUPOS = { trabajando: 1, cola: 1, decision: 1, frenada: 1, lista: 1 };
  var PG_ROLES = { coordinador: 1, buscador: 1, revisor: 1, navegador: 1 };
  /* Para quién es el banner de Los 4: la zona, la ciudad y un número por tema de una lista fija; nada escrito por la persona. */
  var BA_TEMAS = ["deporte", "mar", "cafe", "cocina", "musica", "familia", "arte", "casa", "negocio", "viaje"];
  function paraQuien(b) {
    if (!b || typeof b !== "object") return null;
    var t = {}; BA_TEMAS.forEach(function (k) { var n = num((b.temas || {})[k]); if (n) t[k] = n; });
    return { zona: /^[A-Za-z_]+\/[A-Za-z_\/+-]+$/.test(b.zona || "") ? String(b.zona).slice(0, 40) : "", ciudad: txt(b.ciudad).slice(0, 40), temas: t };
  }
  function progreso(r) {
    if (!r || !r.ok || !Array.isArray(r.pedidos)) return null;
    var et = [].concat(r.etapas || []).slice(0, 20).filter(function (e) { return e && clave(e.k); }).map(function (e) { return { k: e.k, t: txt(e.t).slice(0, 40), rol: PG_ROLES[e.rol] ? e.rol : "coordinador", n: num(e.n) }; });
    var tEt = {}; et.forEach(function (e) { tEt[e.k] = e; });
    return { ok: true, copia: true, banner: paraQuien(r.banner), lugares: num(r.lugares), usados: num(r.usados), etapas: et, linea: [].concat(r.linea || []).slice(0, 7).filter(function (k) { return tEt[k]; }),
      grupos: [].concat(r.grupos || []).filter(function (g) { return PG_GRUPOS[g]; }),
      pedidos: r.pedidos.slice(0, 80).map(function (x) {
        x = x || {}; var e = x.etapa || {}, f = tEt[e.k] || { k: "", t: "", rol: "coordinador" };
        return { id: "", nombre: null, grupo: PG_GRUPOS[x.grupo] ? x.grupo : "trabajando", lugar: num(x.lugar), turno: num(x.turno), log: [], copia: true,
          etapa: { k: f.k, t: f.t, rol: PG_ROLES[e.rol] ? e.rol : f.rol, quien: "", n: num(e.n), tono: clave(e.tono), frase: null, hecho: !!e.hecho } };
      }) };
  }
  /* El registro de proyectos (alma/proyectos.html): los números de arriba y, de cada tarjeta, su tipo, quién espera y hace
     cuántos días. El nombre, el contexto y las preguntas son texto libre: rayas y sin botón hasta lo fresco. */
  var PY_TIPOS = { decidir: 1, revisar: 1, desbloquear: 1, probar: 1, informativo: 1, "en marcha": 1 };
  var PY_CUENTAS = ["decidir", "probar", "desbloquear", "revisar", "informativo", "cerrados_semana", "te_esperan", "en_marcha"];
  function proyectos(r) {
    if (!r || !r.ok || !Array.isArray(r.tarjetas)) return null;
    var c = {}; PY_CUENTAS.forEach(function (k) { c[k] = num((r.cuentas || {})[k]); });
    return { ok: true, copia: true, cuentas: c, tarjetas: r.tarjetas.filter(function (p) { return p && PY_TIPOS[p.tipo]; }).slice(0, 40).map(function (p) {
      return { tipo: p.tipo, dias: num(p.dias), nombre: null, copia: true };
    }) };
  }
  /* Cambios en vivo (alma/progreso.html?cambios=1, js/cambios-vivo.js): lo que ya es público en GitHub (repo, número, título del cambio,
     en qué quedó y cuándo) y la hora de la última lectura. Nada de lo que dice el Hub: ni el pedido, ni su pregunta, ni su motivo. */
  var CV_ESTADO = { l: 1, t: 1, d: 1 };
  function cambios(r) {
    if (!r || !Array.isArray(r.lista) || !num(r.hora)) return null;
    return { ok: true, copia: true, hora: num(r.hora), tope: num(r.tope), todo: num(r.todo), lista: r.lista.filter(function (c) { return c && CV_ESTADO[c.e] && /^[\w.-]{1,100}$/.test(c.a) && num(c.n) > 0 && num(c.f) && num(c.m); }).slice(0, 1500).map(function (c) {
      return { k: c.a + "#" + num(c.n), a: c.a, n: num(c.n), t: String(c.t == null ? "" : c.t).slice(0, 300), e: c.e, f: num(c.f), m: num(c.m) };
    }) };
  }
  /* La única puerta para escribir y leer una copia en el teléfono. */
  var DIA = 864e5;
  function guardar(k, que, r) {
    if (!/^sa_foto:[a-z]+:[0-9]+:/.test(String(k || "")) || typeof LISTA[que] !== "function") return null;
    var c = LISTA[que](r); if (!c) return null;
    try { w.localStorage.setItem(k, JSON.stringify({ t: Date.now(), datos: c })); } catch (e) {}
    return c;
  }
  function leer(k) {
    if (!/^sa_foto:/.test(String(k || ""))) return null;
    try { var f = JSON.parse(w.localStorage.getItem(k) || "null"); return f && f.t && Date.now() - f.t < DIA && f.datos ? f : null; } catch (e) { return null; }
  }
  /* Entretenimiento › «Seguir viendo» (js/alma-estantes.js): solo la clave del último título que abriste de los estantes (un
     nombre fijo del código, como «bluey»); nada que escriba nadie. */
  function entUlt(r) { var k = clave(r && r.k); return k ? { k: k, copia: true } : null; }
  /* Entretenimiento › las imágenes de los estantes: direcciones públicas de TMDB o Apple por título, iguales para todos. */
  function entPort(r) {
    var o = {}, n = 0, si = function (u) { return /^https:\/\/(image\.tmdb\.org\/t\/p\/|is\d-ssl\.mzstatic\.com\/)[\w\/.:%-]{1,260}$/.test(String(u || "")) ? String(u) : ""; };
    Object.keys(r || {}).slice(0, 40).forEach(function (k) { var f = r[k] || {}, v = si(f.v), h = si(f.h); if (clave(k) && (v || h)) { o[k] = { v: v, h: h }; n++; } });
    return n ? { fotos: o, copia: true } : null;
  }
  var LISTA = { cambios: cambios, entPort: entPort, entUlt: entUlt, proyectos: proyectos, progreso: progreso, pend: pend, noti: noti, areas: areas, conv: conv, viajes: viajes, personalidad: personalidad, inicio: inicio, pruebas: pruebas, mapas: mapas };
  w.SACopia = { cambios: cambios, entPort: entPort, entUlt: entUlt, titulo: titulo, txt: txt, num: num, pend: pend, noti: noti, areas: areas, vida: vida, conv: conv, viajes: viajes, personalidad: personalidad, inicio: inicio, pruebas: pruebas, mapas: mapas, progreso: progreso, proyectos: proyectos, guardar: guardar, leer: leer };
})(window);
