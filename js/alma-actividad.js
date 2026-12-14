/* ── Actividades en vivo de Alma (Juan, 14-dic-2026: «Alma tiene que tener por defecto activado Live Activities para dar
   mensajes cuando Alma está cerrado a través del Island Bar»). Con la app cerrada, la isla del iPhone y la pantalla
   bloqueada muestran lo que está pasando; las empieza, cambia y termina la app (alma-app IslaActividades.swift, sus reglas
   en ActividadReglas.swift) y una página del Hub se las pide por el Puente ({ accion: "actividad" }).
   Esta es la ÚNICA entrada del Hub: ninguna página le habla a la app de Actividades sino por aquí (lo revisa
   .github/correcciones.js, «actividad-una-entrada»).
     AlmaActividad.poner(tipo, datos)  tipo: musica · jam · moment · limpieza (las que puede poner una página; el encargo de
                                       Los 4 y la llamada los pone la app sola). datos: { titulo, linea, hechos, total,
                                       fin (ms) o segundos, desde (ms), nivel (0…1), gente, fuente, pagina (/alma/…, a dónde
                                       lleva un toque; sin ella, esta página) }. Sin la app (Safari, la compu) no hace nada
                                       y devuelve false.
     AlmaActividad.quitar(tipo)        la quita (la app la termina).
     AlmaActividad.estado()            le pregunta a la app { habilitadas, activas, aviso }.
     AlmaActividad.alCambiar(fn)       fn(respuesta) cada vez que la app contesta (Ajustes → Tú la usa para el aviso).
     AlmaActividad.evento(e)           la respuesta de la app (la llama Puente.swift: AlmaActividad.evento).
   Nunca una sugerencia ni un anuncio («¿Pongo música?»): Apple no lo deja (HIG Live Activities; App Review 4.5.3) y el tipo
   no existe aquí. Solo lo que está pasando ahora. Lo mismo dos veces seguidas no se vuelve a mandar antes de 4 s (la app
   tampoco lo mandaría: ActividadReglas.cadaCuanto); después de 4 s sí, para que el ecualizador de la isla se mueva. ── */
(function (w) {
  "use strict";
  if (w.AlmaActividad) return;
  var TIPOS = { musica: 1, jam: 1, moment: 1, limpieza: 1 };   // ActividadReglas.Tipo.dePagina
  var CAMPOS = ["titulo", "linea", "hechos", "total", "fin", "segundos", "desde", "nivel", "gente", "fuente"];
  var REPITE_MS = 4000;
  var A = { clave: {}, t: {}, oyentes: [], ultima: null };

  function app() { try { return !!(w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma); } catch (e) { return false; } }
  function mandar(m) { if (!app()) return false; try { w.webkit.messageHandlers.alma.postMessage(m); return true; } catch (e) { return false; } }
  /* la ruta del Hub a la que lleva un toque en la isla: solo /alma/… (la app tampoco acepta otra: ActividadReglas.rutaHub) */
  function ruta(p) {
    var r = typeof p === "string" && p ? p : (w.location && w.location.pathname) || "";
    return /^\/alma\/[A-Za-z0-9\/._?=&%:-]*$/.test(r) && r.indexOf("..") < 0 && r.indexOf("//") < 0 && r.length <= 200 ? r : "";
  }

  function poner(tipo, datos) {
    if (!TIPOS[tipo] || !app()) return false;
    var o = datos || {}, m = { accion: "actividad", que: "poner", tipo: tipo }, p = ruta(o.pagina);
    CAMPOS.forEach(function (k) { var v = o[k]; if (v != null && v !== "" && (typeof v !== "number" || isFinite(v))) m[k] = v; });
    if (p) m.pagina = p;
    var clave = JSON.stringify(m), ahora = Date.now();
    if (A.clave[tipo] === clave && ahora - (A.t[tipo] || 0) < REPITE_MS) return true;
    A.clave[tipo] = clave; A.t[tipo] = ahora;
    return mandar(m);
  }
  function quitar(tipo) {
    if (!TIPOS[tipo] || !app()) return false;
    if (A.clave[tipo] === "quitada") return true;
    A.clave[tipo] = "quitada"; A.t[tipo] = Date.now();
    return mandar({ accion: "actividad", que: "quitar", tipo: tipo });
  }
  function estado() { return mandar({ accion: "actividad", que: "estado" }); }
  function evento(e) {
    if (!e || typeof e !== "object") return;
    A.ultima = { habilitadas: e.habilitadas !== false, activas: Array.isArray(e.activas) ? e.activas.slice() : [], aviso: typeof e.aviso === "string" ? e.aviso : "" };
    A.oyentes.forEach(function (fn) { try { fn(A.ultima); } catch (x) {} });
  }
  function alCambiar(fn) {
    if (typeof fn !== "function") return;
    A.oyentes.push(fn);
    if (A.ultima) { try { fn(A.ultima); } catch (x) {} }
  }

  w.AlmaActividad = { poner: poner, quitar: quitar, estado: estado, evento: evento, alCambiar: alCambiar, app: app };

  /* Al abrir y al volver a la página (quizá desde Ajustes del iPhone), la app dice si están encendidas. Una app sin
     Actividades en vivo no contesta y nada cambia. */
  if (app()) {
    estado();
    try { w.document.addEventListener("visibilitychange", function () { if (w.document.visibilityState === "visible") estado(); }); } catch (e) {}
  }
})(window);
