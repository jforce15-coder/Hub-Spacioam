/* SADestino · a dónde lleva tocar una notificación (Juan, 17-dic-2026: «Si hago tap sobre alguna de estas notificaciones, me
   gustaría que me llevase directamente a una página donde yo pueda ver el contexto y tomar una decisión… ahorita me abre la
   aplicación pero no me muestra nada en pantalla»).
   El Hub arma el destino de toda push con pushDestino_ (apps-script/pushdestino.js): ?ver=pend:<id> (la tarjeta de su
   decisión en el Centro de mando), ?ver=noti:<id> (su renglón en Notificaciones) o ?ver=pend | ?ver=noti (la lista). Esta
   página lo lee al abrir (con la app cerrada, la notificación abre aquí; con la app abierta, OneSignal la lleva aquí:
   js/push.js, navigate) y la app de iPhone llama SADestino.abrir(t, id) (alma-app NotifPush.verJS).
   Si la tarjeta ya se resolvió, no queda una hoja vacía: un aviso dice «Ya está resuelto» y por quién (el motivo que dejó
   quien la cerró), y se abre el Centro de mando. Solo ids en la dirección: nunca un código ni datos del huésped.
   Decisión 089 (docs/decisiones/089-toda-notificacion-lleva-a-su-decision.md).
   El mensaje de Alma (noti av:…) se abre en su ventanita con su contexto, y SADestino.inicio() es la única vuelta al inicio:
   Decisión 090 (docs/decisiones/090-el-mensaje-de-alma-con-su-contexto.md). */
(function (w, d) {
  "use strict";
  var RE = /^[A-Za-z0-9:_.-]{1,120}$/;
  var TIPOS = { pend: 1, noti: 1 };
  function ses() { try { return w.SAAuth && SAAuth.session ? SAAuth.session() : null; } catch (e) { return null; } }
  /* El Hub, con la misma sesión y destino que usa ALMA (alma-client.js). */
  function hub(accion, extra) {
    var dd = w.ALMA && ALMA.destino ? ALMA.destino() : null;
    if (!dd || !dd.url || !w.fetch) return Promise.resolve({ ok: false, error: "no_url" });
    return fetch(dd.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store",
      body: JSON.stringify(Object.assign({ hub: 1, action: accion, token: dd.token, session: ses() }, extra || {})) })
      .then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: "red" }; });
  }
  /* Abre la hoja en cuanto SANav existe (así pide sus datos) y otra vez cuando ya los tiene, para ir a la tarjeta: cada
     medio segundo, hasta 15 s (lo mismo que hace la app, NotifPush.verJS). */
  function ver(t, id) {
    var n = 30, ya = false;
    (function f() {
      try {
        if (w.SANav && SANav.ver) {
          var dt = SANav.datos ? SANav.datos() : null;
          if (dt && (t === "pend" ? dt.pend : dt.noti)) { SANav.ver(t, id); return; }
          if (!ya) { ya = true; SANav.ver(t, id); }
        }
      } catch (e) {}
      if (--n > 0) setTimeout(f, 500);
    })();
  }
  function aviso(titulo, texto) {
    var a = d.createElement("div");
    a.className = "sa-aviso sa-destino-aviso"; a.setAttribute("role", "status"); a.setAttribute("data-sa-aviso", "");
    a.style.cssText = "position:fixed;left:16px;right:16px;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:2147483000;max-width:420px;margin:0 auto;padding:14px 16px;border-radius:18px;font:15px/1.35 -apple-system,system-ui,sans-serif";
    var b = d.createElement("b"); b.textContent = titulo; b.style.display = "block";
    var p = d.createElement("div"); p.textContent = texto || "";
    a.appendChild(b); if (texto) a.appendChild(p);
    a.onclick = function () { a.remove(); };
    (d.body || d.documentElement).appendChild(a);
    setTimeout(function () { if (a.isConnected) a.remove(); }, 7000);
  }
  /* VOLVER AL INICIO: una sola pieza (Juan, 17-dic-2026: «al cerrar una prueba o alguna notificación Alma se está quedando
     atascada»). Cierra las pruebas abiertas y quita su tapa (SAPrueba.cerrarTodas, js/sa-prueba.js): lo que la prueba
     escondía vuelve a verse completo. La usan abrir() y la app de iPhone antes de ir a un destino (NotifPush). */
  function inicio() {
    try { if (w.SAPrueba && SAPrueba.cerrarTodas) SAPrueba.cerrarTodas(); } catch (e) {}
    d.documentElement.classList.remove("sap-tapa");
    return true;
  }

  /* EL MENSAJE DE ALMA CON SU CONTEXTO (apps-script/mensajes.js, Decisión 090): al tocar «Alma te dejó un mensaje» se abre
     ese mensaje; al abrir Alma con mensajes sin leer, aparece el más reciente hasta que tocas «Entendido» o «Ir a decidir».
     Qué pasó · por qué te llega · qué necesito · las opciones (la recomendada marcada) · el botón al lugar donde se decide. */
  var M = { el: null, cola: [], total: 0 };
  function fila(caja, rotulo, texto) {
    if (!texto) return;
    var r = d.createElement("div"); r.style.cssText = "margin-top:10px";
    var k = d.createElement("div"); k.textContent = rotulo; k.style.cssText = "font-size:12px;letter-spacing:.04em;text-transform:uppercase;opacity:.7";
    var v = d.createElement("div"); v.textContent = texto; v.style.cssText = "margin-top:2px";
    r.appendChild(k); r.appendChild(v); caja.appendChild(r);
  }
  function boton(texto, fuerte, fn) {
    var b = d.createElement("button"); b.type = "button"; b.textContent = texto;
    b.style.cssText = "flex:1;min-height:44px;border-radius:14px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;font-weight:" + (fuerte ? 600 : 400);
    b.onclick = fn; return b;
  }
  function irDonde(m) {
    var dd = m.donde || null;
    if (dd && dd.t === "pend") { abrir("pend", dd.id); return; }
    if (dd && dd.t === "conv") {
      try { if (w.AlmaConv && AlmaConv.abrir && AlmaConv.abrir("/alma/bandeja.html?p=" + encodeURIComponent(dd.id))) return; } catch (e) {}
      location.href = "/alma/inicio.html?conv=" + encodeURIComponent(dd.id); return;
    }
    var orb = (dd && dd.t === "orbita" && dd.id) || m.orbita;
    if (orb && w.SANav && SANav.chat) { SANav.chat({ orbita: orb, texto: "¿Qué pasó con «" + (m.titulo || "este mensaje").slice(0, 80) + "»?" }); return; }
    ver("noti", m.id);
  }
  function mensajeCerrar(m) {
    if (M.el) { M.el.remove(); M.el = null; }
    if (m) hub("mensaje_leido", { id: m.id });
    var sig = M.cola.shift(); if (sig) setTimeout(function () { mensajePintar(sig); }, 250);
  }
  function mensajePintar(m) {
    if (!m || !m.contexto) return;
    if (M.el) M.el.remove();
    var a = d.createElement("div"); M.el = a;
    a.className = "sa-aviso sa-destino-mensaje"; a.setAttribute("role", "dialog"); a.setAttribute("aria-label", "Mensaje de Alma"); a.setAttribute("data-sa-aviso", "");
    a.style.cssText = "position:fixed;left:16px;right:16px;top:calc(env(safe-area-inset-top,0px) + 64px);z-index:2147483000;max-width:440px;max-height:calc(100% - env(safe-area-inset-top,0px) - 200px);overflow:auto;margin:0 auto;padding:18px;border-radius:22px;font:16px/1.4 -apple-system,system-ui,sans-serif";
    var cab = d.createElement("div"); cab.style.cssText = "font-size:13px;opacity:.7";
    var resto = M.cola.length; cab.textContent = "Mensaje de Alma" + (resto ? " · " + (resto === 1 ? "queda 1 más" : "quedan " + resto + " más") : "");
    a.appendChild(cab);
    if (m.titulo) { var t = d.createElement("div"); t.textContent = m.titulo; t.style.cssText = "font-weight:600;font-size:18px;margin-top:4px"; a.appendChild(t); }
    var c = m.contexto;
    fila(a, "Qué pasó", c.pasaba);
    if (m.datos && m.datos.length) { var ul = d.createElement("ul"); ul.style.cssText = "margin:6px 0 0;padding-left:18px"; m.datos.slice(0, 3).forEach(function (x) { var li = d.createElement("li"); li.textContent = x; ul.appendChild(li); }); a.appendChild(ul); }
    fila(a, "Por qué te llega", c.porque);
    fila(a, "Qué necesito", c.necesito);
    if (c.opciones && c.opciones.length) fila(a, "Opciones", c.opciones.map(function (o) { return "· " + o.texto + (o.recomendada ? " (la recomendada)" : ""); }).join("\n"));
    var ops = a.lastChild; if (ops && c.opciones && c.opciones.length) ops.lastChild.style.whiteSpace = "pre-line";
    var bs = d.createElement("div"); bs.style.cssText = "display:flex;gap:10px;margin-top:16px";
    if (m.donde || m.orbita) bs.appendChild(boton("Ir a decidir", true, function () { mensajeCerrar(m); irDonde(m); }));
    bs.appendChild(boton("Entendido", !(m.donde || m.orbita), function () { mensajeCerrar(m); }));
    a.appendChild(bs);
    (d.body || d.documentElement).appendChild(a);
  }
  function mensaje(id) {
    hub("mensaje_ver", { id: id }).then(function (r) {
      if (r && r.ok && r.mensaje) mensajePintar(r.mensaje); else ver("noti", id);
    });
  }
  function sinLeer() {
    if (M.el) return;
    hub("mensajes_sin_leer").then(function (r) {
      if (!r || !r.ok || !(r.mensajes || []).length || M.el) return;
      M.cola = r.mensajes.slice(1); mensajePintar(r.mensajes[0]);
    });
  }

  /* t: "pend" | "noti"; id: el de la tarjeta o "" para la lista. */
  function abrir(t, id) {
    if (!TIPOS[t]) return false;
    id = RE.test(String(id || "")) ? String(id) : "";
    inicio();
    if (t === "noti" && /^av:/.test(id)) { mensaje(id); return true; }
    if (t !== "pend" || !id) { ver(t, id); return true; }
    hub("pendiente_estado", { id: id }).then(function (r) {
      if (r && r.ok && r.estado && r.estado !== "abierto") {
        aviso("Ya está resuelto", r.estado === "no_existe" ? "Esa tarjeta ya no está en el Centro de mando." : (r.motivo || (r.estado === "vencido" ? "Venció sin respuesta." : "Alguien ya la resolvió.")));
        ver("pend", "");
      } else ver("pend", id);
    });
    return true;
  }
  /* ?ver=pend:<id> · ?ver=noti:<id> · ?ver=pend · ?ver=noti */
  function deUrl() {
    var fue = false;
    try {
      var q = new URLSearchParams(location.search), v = q.get("ver") || "";
      var m = /^(pend|noti)(?::(.{1,120}))?$/.exec(v);
      if (m) {
        q.delete("ver"); history.replaceState(history.state, "", location.pathname + (String(q) ? "?" + q : "") + location.hash);
        fue = true; abrir(m[1], m[2] || "");
      }
    } catch (e) {}
    /* Sin destino en la dirección: el mensaje sin leer aparece al abrir (con la sesión ya cargada). */
    if (!fue) setTimeout(sinLeer, 2500);
  }
  /* Al volver a la app (estaba en segundo plano): otra vez, por si llegó uno mientras tanto. */
  d.addEventListener("visibilitychange", function () { if (!d.hidden) setTimeout(sinLeer, 1200); });
  w.SADestino = { abrir: abrir, inicio: inicio, mensaje: mensaje, sinLeer: sinLeer };
  if (d.readyState === "complete") setTimeout(deUrl, 0); else w.addEventListener("load", deUrl);
})(window, document);
