/* ── Fijar en la Isla: el avance de los pedidos se cuenta con Los 4 (Juan, 17-dic-2026: «si lo fijamos… en la Isla se
   mantiene ese indicador y me mantiene actualizado»; 24-dic-2026: «ya nunca se miran Los 4 porque siempre está en
   notificación»). Lo pone el inicio (alma/inicio.html), donde vive la isla de la página (js/alma-isla.js); con la app
   cerrada lo sigue la Actividad en vivo de la app (alma-app ProgresoReglas.swift · IslaActividades.swift).
   · El que se mueve no escribe nada: quien de Los 4 lo lleva (etapa.rol) se ve trabajando; atorado, con su aro ámbar.
   · Un trámite se ve además con su línea de pasos, y la isla se ensancha (Juan, 29-dic-2026, «B · Línea de pasos»): primero el
     que te toca, luego el fijado, luego el que se mueve solo. Son puntos; tocarlos dice su nombre y en qué paso va.
     Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md)
   · El que espera tu decisión entra con «Decide» y queda en el número junto a Los 4; el atorado y el fijado que ya llegó a
     tu app suman al número callados. Tocar el número abre su texto completo y de ahí su línea de tiempo.
     Decisión 198 (docs/decisiones/198-los-4-primero.md)
   · Nada se calcula aquí: la etapa, quién la hace y cuándo se quita cada fijado (quitar_en) los manda el Hub
     (apps-script/progreso.js, «progreso_lista» con solo_fijados). Aquí solo se compara la hora con quitar_en.
   · Un solo reloj: cada TIC_MS se repinta y cada CADA_TICS vueltas le pregunta al Hub; se para si la página no se ve.
   · El avance no ocupa el lugar del estado: Alma (escucha o acompaña), Jam En vivo y el Resumen conviven con él.
   · Abrirlo: si ese ya está en tu app, se quita (progreso_visto); si no, abre su línea de tiempo (alma/progreso.html).
   · Sin fijar nada, el Hub manda también las solicitudes que se mueven ahora o se quedaron atoradas (auto: true,
     progresoAuto_). Es lo que reemplaza los avisos de «cambio listo».
     Decisión 117 (docs/decisiones/117-la-isla-solo-pide-o-muestra-el-avance.md)
   Decisión 100 (docs/decisiones/100-progreso-de-cada-pedido.md) ── */
(function (w, d) {
  "use strict";
  if (w.ProgresoIsla) return;
  var HUB = "https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec";
  var ID = "progreso", ROJO = "#B03A2E", TIC_MS = 6000, CADA_TICS = 10, CARGADA = Date.now();
  var S = { fijados: [], tic: 0, reloj: null, puesto: "", piden: {}, pidiendo: false };

  function pedir(accion, extra) {
    var ses = null; try { ses = w.SASesion && SASesion.leer && SASesion.leer(); } catch (e) {}
    if (!ses || !w.fetch) return Promise.resolve(null);
    return fetch(HUB, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store", body: JSON.stringify(Object.assign({ hub: 1, action: accion, session: ses }, extra || {})) })
      .then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  function vivos() { var t = Date.now(); return S.fijados.filter(function (f) { return !f.quitar_en || t < f.quitar_en; }); }
  function isla() { return w.AlmaIsla && AlmaIsla.activa && AlmaIsla.activa() ? w.AlmaIsla : null; }
  /* Lo que un pedido le pide a la persona: decidir, saber que se atoró o ver que ya llegó (solo si lo fijó). "" si solo avanza. */
  function pideDe(f) { var e = f.etapa || {}; return e.tono === "decision" ? "decision" : e.tono === "detenido" ? "atorado" : e.hecho && !f.auto ? "listo" : ""; }
  function quitar() {
    var I = isla(); if (!I) return;
    if (S.puesto) I.quitar(ID); S.puesto = "";
    Object.keys(S.piden).forEach(function (k) { I.quitar(k); }); S.piden = {};
  }

  /* El trámite que va en la línea de la isla (uno), o null. «Paso 3 de 5 · Navegador» o «Te toca a ti: pagar la tasa»: las
     palabras las manda el Hub (etapa.t, etapa.quien y etapa.frase). */
  function lineaDe(l) {
    var t = l.filter(function (f) { return (f.pasos || []).length && !(f.etapa || {}).hecho; });
    function peso(f) { return pideDe(f) === "decision" ? 0 : f.auto ? 2 : 1; }
    var f = t.sort(function (a, b) { return peso(a) - peso(b); })[0]; if (!f) return null;
    var e = f.etapa || {}, q = pideDe(f);
    return { quien: f.corto || "Trámite", texto: q ? (e.t || "") + (e.frase ? ": " + e.frase : "") : [e.t, e.quien].filter(Boolean).join(" · "), pasos: f.pasos, tocar: function () { tocar(f); } };
  }
  function pintar() {
    var I = isla(), l = vivos(), C4 = w.AlmaCuatroColores;
    if (!I || !l.length) { quitar(); return; }
    var mueven = l.filter(function (f) { return !(f.etapa || {}).hecho && pideDe(f) !== "decision"; });
    var clave = mueven.map(function (f) { var e = f.etapa || {}; return f.id + e.rol + e.t + e.tono; }).join("|") || "nadie", li = lineaDe(l);
    if (li) clave += "#" + li.quien + li.texto + li.pasos.map(function (p) { return p.e + p.r; }).join("");
    if (clave !== S.puesto) {
      var r = I.estado({ id: ID, avance: mueven.map(function (f) { return { rol: (f.etapa || {}).rol, atorado: pideDe(f) === "atorado" }; }),
        dicho: mueven.map(function (f) { return (f.corto || "Pedido") + ": " + ((f.etapa || {}).t || "en camino"); }).join(". "), linea: li });
      S.puesto = r ? clave : "";
    }
    var hay = {};
    l.forEach(function (f) {
      var q = pideDe(f), e = f.etapa || {}, id = ID + ":" + f.id; if (!q) return;
      var k = q + "|" + (e.t || "") + "|" + (e.frase || ""); hay[id] = k; if (S.piden[id] === k) return;
      /* Un trámite atorado se ve rojo en su tarjeta (Juan, 18-dic-2026: «que nos dé visualmente esa indicación»); de ahí se
         abre su hoja con todos los pasos. El estado lo manda el Hub (tramiteVista_ → progresoEtapa_). Decisión 124 */
      if (!I.estado({ id: id, quien: f.corto || "Pedido", texto: e.frase || e.t || "", tarjeta: { titulo: f.corto || "Pedido", texto: (e.t || "") + (e.frase && e.frase !== e.t ? ". " + e.frase : "") },
        color: e.tramite && e.tono === "detenido" ? ROJO : (C4 && C4.punto(e.rol)) || "", decide: q === "decision", callado: q !== "decision", detalle: q === "listo" ? "Ya lo vi" : "Abrir", tocar: function () { tocar(f); } })) delete hay[id];
    });
    Object.keys(S.piden).forEach(function (k) { if (!hay[k]) I.quitar(k); });
    S.piden = hay;
  }
  function tocar(f) {
    if (f.etapa && f.etapa.hecho && !f.auto) {
      S.fijados = S.fijados.filter(function (x) { return x.id !== f.id; }); pintar();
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
  function encender() { if (!S.reloj) { S.reloj = setInterval(vuelta, TIC_MS); traer(); } }
  function apagar() { if (S.reloj) { clearInterval(S.reloj); S.reloj = null; } }
  d.addEventListener("visibilitychange", function () { if (d.hidden) apagar(); else encender(); });
  w.addEventListener("alma:volver-inicio", function () { if (S.reloj) traer(); else encender(); });   // el inicio vivo vuelve: los fijados, ya (Decisión 138)

  w.ProgresoIsla = { traer: traer, pintar: pintar, fijados: function () { return vivos().slice(); } };
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", encender); else encender();
})(window, document);
