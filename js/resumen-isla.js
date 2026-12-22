/* ── El Resumen de la isla (Juan, 14-dic-2026: en el banco «El ritmo de los avisos del día» eligió la C · Resumen). Dos
   veces al día (8 y 18 h de su zona) el Hub arma el resumen (apps-script/resumenisla.js) y aquí, con la app abierta, sale
   como un estado callado de la isla del inicio: «Resumen · 3 cosas de la mañana». Nada se calcula aquí: los renglones y sus
   botones los manda el Hub («resumen_isla»).
   · Cede siempre: solo se pone si la isla está libre. Lo que pide algo (js/sa-destino.js) y el avance (js/progreso-isla.js)
     le quitan el lugar; cuando se van, vuelve en la vuelta siguiente.
   · Tocarlo abre la tarjeta oscura con sus renglones (como mucho 4), cada uno con su botón; al abrirla queda visto y no vuelve.
   Decisión 154 (docs/decisiones/154-el-resumen-de-la-isla.md) ── */
(function (w, d) {
  "use strict";
  if (w.ResumenIsla) return;
  var HUB = "https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec";
  var ID = "resumen", VUELTA_MS = 8000, CADA_TICS = 30;
  var S = { r: null, tic: 0, reloj: null, puesto: "", pidiendo: false, hoja: null, visto: "" };

  function pedir(accion, extra) {
    var ses = null; try { ses = w.SASesion && SASesion.leer && SASesion.leer(); } catch (e) {}
    if (!ses || !w.fetch) return Promise.resolve(null);
    return fetch(HUB, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store", body: JSON.stringify(Object.assign({ hub: 1, action: accion, session: ses }, extra || {})) })
      .then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  function isla() { return w.AlmaIsla && AlmaIsla.activa && AlmaIsla.activa() ? w.AlmaIsla : null; }
  /* Libre: nadie tiene el estado (o es el nuestro) y no hay pedidos fijados rotando. */
  function libre(I) {
    var de = I.estadoDe ? I.estadoDe() : "";
    var fij = 0; try { fij = w.ProgresoIsla && ProgresoIsla.fijados ? ProgresoIsla.fijados().length : 0; } catch (e) {}
    return (!de || de === ID) && !fij;
  }
  function quitar() { var I = isla(); if (I && S.puesto && I.estadoDe && I.estadoDe() === ID) I.quitar(ID); S.puesto = ""; }
  function texto(r) {
    var n = r.renglones.filter(function (x) { return x.que !== "sugerencia"; }).length, de = r.franja === "tarde" ? "de la tarde" : "de la mañana";
    return (n === 1 ? "1 cosa " : n + " cosas ") + de;
  }
  function pintar() {
    var I = isla(), r = S.r;
    if (!I || !r || !r.renglones || !r.renglones.length) { quitar(); return; }
    if (!libre(I)) { S.puesto = ""; return; }
    var clave = r.id + "|" + r.renglones.length;
    if (clave === S.puesto) return;
    var ok = I.estado({ id: ID, quien: "Resumen", texto: texto(r), tocar: abrir });
    S.puesto = ok ? clave : "";
  }

  /* ── La tarjeta: oscura, como la ventanita de los avisos; un renglón por línea con su botón ── */
  function estilo() {
    if (d.getElementById("ri-estilo")) return;
    var s = d.createElement("style"); s.id = "ri-estilo";
    s.textContent = [
      ".ri-fondo{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.28)}",
      ".ri{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 56px);transform:translateX(-50%);width:min(440px,calc(100vw - 32px));",
      "box-sizing:border-box;background:#0B0A09;color:#F3EEE7;border-radius:28px;padding:14px 16px 10px;box-shadow:0 18px 50px rgba(0,0,0,.35);",
      "font:15px/1.35 -apple-system,BlinkMacSystemFont,'SF Pro Text',system-ui,sans-serif}",
      ".ri h2{margin:0 0 6px;font-size:13px;font-weight:600;letter-spacing:.02em;color:rgba(243,238,231,.6)}",
      ".ri-r{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid rgba(243,238,231,.1)}",
      ".ri-r:first-of-type{border-top:0}",
      ".ri-r p{flex:1;margin:0;min-width:0}",
      ".ri-r button{flex:none;border:0;border-radius:999px;padding:8px 14px;min-height:36px;font:inherit;font-size:14px;font-weight:600;background:#E2DDD6;color:var(--sa-sobre-claro,#0B0A09)}",
      ".ri-r[data-que=sugerencia] button{background:#2A2725;color:var(--sa-sobre-oscuro,#F3EEE7)}",
      ".ri-cerrar{display:block;margin:6px auto 0;border:0;background:none;color:rgba(243,238,231,.6);font:inherit;font-size:14px;padding:8px 16px;min-height:36px}",
      "@media (prefers-reduced-motion:no-preference){.ri{animation:ri-entra .28s ease-out}@keyframes ri-entra{from{opacity:0;transform:translate(-50%,-8px)}}}"
    ].join("");
    d.head.appendChild(s);
  }
  function cerrar() { if (S.hoja) { S.hoja.remove(); S.hoja = null; } }
  function abrir() {
    var r = S.r; if (!r) return;
    estilo(); cerrar();
    var f = d.createElement("div"); f.className = "ri-fondo"; f.onclick = function (e) { if (e.target === f) cerrar(); };
    var c = d.createElement("div"); c.className = "ri"; c.setAttribute("role", "dialog"); c.setAttribute("aria-label", r.titulo);
    var h = d.createElement("h2"); h.textContent = r.titulo; c.appendChild(h);
    r.renglones.forEach(function (x) {
      var fila = d.createElement("div"); fila.className = "ri-r"; fila.setAttribute("data-que", x.que);
      var p = d.createElement("p"); p.textContent = x.texto; fila.appendChild(p);
      var b = d.createElement("button"); b.type = "button"; b.textContent = x.boton.texto;
      b.onclick = function () { cerrar(); ir(x.boton.abrir || {}); };
      fila.appendChild(b); c.appendChild(fila);
    });
    var z = d.createElement("button"); z.type = "button"; z.className = "ri-cerrar"; z.textContent = "Cerrar"; z.onclick = cerrar; c.appendChild(z);
    f.appendChild(c); d.body.appendChild(f); S.hoja = f;
    /* visto: no vuelve a la isla */
    S.visto = r.id; S.r = null; quitar(); pedir("resumen_isla", { visto: true });
  }
  /* A dónde lleva cada botón (lo dice el Hub: noti · atender · camino · enlace · agenda · moment · musica). */
  function ir(a) {
    var SD = w.SADestino, T = w.AlmaTablero;
    switch (a.t) {
      case "noti": if (SD && SD.abrir) SD.abrir("noti", ""); return;
      case "atender": if (SD && SD.sinLeer) SD.sinLeer(); else if (SD && SD.abrir) SD.abrir("noti", ""); return;
      case "camino": if (a.lugar) w.location.href = "https://maps.apple.com/?daddr=" + encodeURIComponent(a.lugar); return;
      case "enlace": if (/^https:\/\/(www\.)?google\.com\/calendar\//.test(String(a.url || ""))) w.open(a.url, "_blank", "noopener"); return;
      case "agenda": if (T && T.abrir) T.abrir(); return;
      case "moment": try { if (w.webkit && webkit.messageHandlers && webkit.messageHandlers.alma) webkit.messageHandlers.alma.postMessage({ accion: "camara", tipo: "moments" }); } catch (e) {} return;   // la Cámara en Moments (Decisión 064)
      case "musica": if (T && T.pantalla) T.pantalla("musica"); return;
    }
  }

  function traer() {
    if (S.pidiendo) return;
    S.pidiendo = true;
    pedir("resumen_isla").then(function (j) {
      S.pidiendo = false;
      if (j && j.ok) {
        var r = j.resumen || null;
        /* ya lo vio: no vuelve aunque el Hub no alcanzó a guardarlo (se le repite que está visto) */
        if (r && r.id === S.visto) { r = null; pedir("resumen_isla", { visto: true }); }
        S.r = r; pintar();
      }
    });
  }
  function vuelta() { S.tic++; if (S.tic % CADA_TICS === 0) traer(); pintar(); }
  function encender() { if (!S.reloj) { S.reloj = setInterval(vuelta, VUELTA_MS); traer(); } }
  function apagar() { if (S.reloj) { clearInterval(S.reloj); S.reloj = null; } }
  d.addEventListener("visibilitychange", function () { if (d.hidden) apagar(); else encender(); });
  w.addEventListener("alma:volver-inicio", function () { if (S.reloj) traer(); else encender(); });   // el inicio vivo vuelve (Decisión 138)

  /* Tocó la notificación del resumen (SADestino.abrir con «av:resumen-<clave>:<hora>»): su tarjeta, aunque ya pasó su hora. */
  function deAviso(id) {
    var m = /^av:(resumen-[A-Za-z0-9_]+)/.exec(String(id || "")); if (!m) return;
    w.SAResumenPedido = "";
    pedir("resumen_isla", { id: m[1] }).then(function (j) {
      if (j && j.ok && j.resumen) { S.r = j.resumen; abrir(); return; }
      if (w.SADestino && SADestino.mensaje) SADestino.mensaje(id);   // ya hubo otro resumen: se lee como cualquier aviso
    });
  }
  w.ResumenIsla = { traer: traer, pintar: pintar, abrir: abrir, deAviso: deAviso, reglas: { texto: texto, libre: libre } };
  if (w.SAResumenPedido) deAviso(w.SAResumenPedido);
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", encender); else encender();
})(window, document);
