/* SADestino · a dónde lleva tocar una notificación (Juan, 17-dic-2026: «Si hago tap sobre alguna de estas notificaciones, me
   gustaría que me llevase directamente a una página donde yo pueda ver el contexto y tomar una decisión… ahorita me abre la
   aplicación pero no me muestra nada en pantalla»).
   El Hub arma el destino de toda push con pushDestino_ (apps-script/pushdestino.js): ?ver=pend:<id> (la tarjeta de su
   decisión en el Centro de mando), ?ver=noti:<id> (su renglón en Notificaciones) o ?ver=pend | ?ver=noti (la lista). Esta
   página lo lee al abrir (con la app cerrada, la notificación abre aquí; con la app abierta, OneSignal la lleva aquí:
   js/push.js, navigate) y la app de iPhone llama SADestino.abrir(t, id) (alma-app NotifPush.verJS).
   Si la tarjeta ya se resolvió, no queda una hoja vacía: un aviso dice «Ya está resuelto» y por quién (el motivo que dejó
   quien la cerró), y se abre el Centro de mando. Solo ids en la dirección: nunca un código ni datos del huésped.
   Decisión 089 (docs/decisiones/089-toda-notificacion-lleva-a-su-decision.md). */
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
  /* t: "pend" | "noti"; id: el de la tarjeta o "" para la lista. */
  function abrir(t, id) {
    if (!TIPOS[t]) return false;
    id = RE.test(String(id || "")) ? String(id) : "";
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
    try {
      var q = new URLSearchParams(location.search), v = q.get("ver") || "";
      var m = /^(pend|noti)(?::(.{1,120}))?$/.exec(v); if (!m) return;
      q.delete("ver"); history.replaceState(history.state, "", location.pathname + (String(q) ? "?" + q : "") + location.hash);
      abrir(m[1], m[2] || "");
    } catch (e) {}
  }
  w.SADestino = { abrir: abrir };
  if (d.readyState === "complete") setTimeout(deUrl, 0); else w.addEventListener("load", deUrl);
})(window, document);
