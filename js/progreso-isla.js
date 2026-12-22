/* ── Fijar en la Isla: los pedidos fijados rotan en la Isla de Alma (Juan, 17-dic-2026: «si lo fijamos… aparece en todos
   lados… en la Isla se mantiene ese indicador y me mantiene actualizado. Si fijo varios procesos, debe haber una rotación
   entre los estados»). Lo pone el inicio (alma/inicio.html), donde vive la isla de la página (js/alma-isla.js); con la app
   cerrada lo sigue la Actividad en vivo de la app (alma-app ProgresoReglas.swift · IslaActividades.swift).
   · Nada se calcula aquí: la etapa, quién de Los 4 la hace y cuándo se quita cada fijado (quitar_en) los manda el Hub
     (apps-script/progreso.js, «progreso_lista» con solo_fijados). Aquí solo se compara la hora con quitar_en.
   · Un solo reloj: cada ROTAR_MS cambia al siguiente fijado (el turno sale de la hora, como en la app) y cada CADA_TICS
     vueltas le pregunta al Hub; se para si la página no se ve.
   · La isla tiene un solo estado fijo: si Alma está ahí (escucha o acompaña) o lo tiene otro (Jam En vivo), no se toca y
     se vuelve a intentar en la vuelta siguiente (AlmaIsla.estadoDe).
   · Tocarla: si ese ya está en tu app, se quita (progreso_visto); si no, abre su línea de tiempo (alma/progreso.html).
   · Sin fijar nada, el Hub manda también las solicitudes que se mueven ahora o se quedaron atoradas (auto: true,
     progresoAuto_): rotan igual y tocarlas abre su línea de tiempo. Es lo que reemplaza los avisos de «cambio listo».
     Decisión 117 (docs/decisiones/117-la-isla-solo-pide-o-muestra-el-avance.md)
   Decisión 100 (docs/decisiones/100-progreso-de-cada-pedido.md) ── */
(function (w, d) {
  "use strict";
  if (w.ProgresoIsla) return;
  var HUB = "https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec";
  var ID = "progreso", ROJO = "#B03A2E", ROTAR_MS = 6000, CADA_TICS = 10, CARGADA = Date.now();
  var S = { fijados: [], tic: 0, reloj: null, puesto: "", pidiendo: false };

  function pedir(accion, extra) {
    var ses = null; try { ses = w.SASesion && SASesion.leer && SASesion.leer(); } catch (e) {}
    if (!ses || !w.fetch) return Promise.resolve(null);
    return fetch(HUB, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store", body: JSON.stringify(Object.assign({ hub: 1, action: accion, session: ses }, extra || {})) })
      .then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  function vivos() { var t = Date.now(); return S.fijados.filter(function (f) { return !f.quitar_en || t < f.quitar_en; }); }
  /* el turno: el mismo para todos los que miran a la misma hora (la app usa la misma cuenta) */
  function turno(n) { return n ? Math.floor(Date.now() / ROTAR_MS) % n : 0; }
  function isla() { return w.AlmaIsla && AlmaIsla.activa && AlmaIsla.activa() ? w.AlmaIsla : null; }
  /* El Resumen de la isla (js/resumen-isla.js) le cede el lugar al avance. Decisión 154 (docs/decisiones/154-el-resumen-de-la-isla.md) */
  function libre(I) { var de = I.estadoDe ? I.estadoDe() : ""; return !de || de === ID || de === "resumen"; }
  function quitar() { var I = isla(); if (I && S.puesto && I.estadoDe && I.estadoDe() === ID) I.quitar(ID); S.puesto = ""; }

  function pintar() {
    var I = isla(), l = vivos();
    if (!I || !l.length) { quitar(); return; }
    if (!libre(I)) { S.puesto = ""; return; }
    var f = l[turno(l.length)], e = f.etapa || {}, C4 = w.AlmaCuatroColores;
    var texto = (e.quien ? e.quien + " · " : "") + (e.t || "") + (l.length > 1 ? "  " + (l.indexOf(f) + 1) + "/" + l.length : "");
    var clave = f.id + "|" + texto + "|" + (e.tono || "");
    if (clave === S.puesto) return;
    /* Un trámite atorado se ve rojo en la píldora (Juan, 18-dic-2026: «que nos dé visualmente esa indicación»); tocarla abre
       su hoja con todos los pasos. El estado lo manda el Hub (tramiteVista_ → progresoEtapa_). Decisión 124 */
    var color = e.tramite && e.tono === "detenido" ? ROJO : (C4 && C4.punto(e.rol)) || "";
    var r = I.estado({ id: ID, quien: f.corto || "Pedido", texto: texto, color: color, tocar: function () { tocar(f); } });
    S.puesto = r ? clave : "";
  }
  function tocar(f) {
    if (f.etapa && f.etapa.hecho && !f.auto) {
      S.fijados = S.fijados.filter(function (x) { return x.id !== f.id; }); S.puesto = ""; pintar();
      pedir("progreso_visto", { id: f.id });
      return;
    }
    /* Ir a la página (no abrir una hoja encima): en la app el inicio queda vivo detrás y «Volver al inicio» lo destapa en
       el mismo cuadro, sin cargarlo de cero (alma-app InicioVivoReglas). Decisión 138 (docs/decisiones/138-el-inicio-queda-vivo.md) */
    w.location.href = "progreso.html#" + encodeURIComponent(f.id);
  }
  function traer() {
    if (S.pidiendo) return;
    S.pidiendo = true;
    pedir("progreso_lista", { solo_fijados: true, cargada: CARGADA }).then(function (j) {
      S.pidiendo = false;
      if (j && j.ok && Array.isArray(j.fijados)) { S.fijados = j.fijados; pintar(); }
    });
  }
  function vuelta() { S.tic++; if (S.tic % CADA_TICS === 0) traer(); pintar(); }
  function encender() { if (!S.reloj) { S.reloj = setInterval(vuelta, ROTAR_MS); traer(); } }
  function apagar() { if (S.reloj) { clearInterval(S.reloj); S.reloj = null; } }
  d.addEventListener("visibilitychange", function () { if (d.hidden) apagar(); else encender(); });
  w.addEventListener("alma:volver-inicio", function () { if (S.reloj) traer(); else encender(); });   // el inicio vivo vuelve: los fijados, ya (Decisión 138)

  w.ProgresoIsla = { traer: traer, pintar: pintar, fijados: function () { return vivos().slice(); } };
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", encender); else encender();
})(window, document);
