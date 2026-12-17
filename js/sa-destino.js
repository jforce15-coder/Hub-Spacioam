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
     ese mensaje; al abrir Alma con mensajes sin leer, aparece el más reciente hasta que tocas «Entendido».
     Qué pasó · el problema · por qué te llega · qué necesito · las opciones (la recomendada marcada, con su porqué) · el
     botón al lugar donde se decide.
     SALE DE LA ISLA (Juan, 17-dic-2026, con la captura del iPad: «deberían de salir del Island Bar… deberían de poder
     minimizarse… puse ir a decisión y no la puedo ver completa»): la ventanita nace de la isla (la de verdad o la simulada,
     js/alma-isla.js; sin isla, del centro de arriba) y crece hacia abajo. «Minimizar» (o deslizarla hacia arriba) la
     recoge de vuelta a la isla y deja junto a ella la señal de cuántos mensajes quedan; tocar la señal la vuelve a abrir.
     «Ir a decidir» la recoge sola antes de abrir el lugar de la decisión: nunca queda encima.
     Decisión 091 (docs/decisiones/091-la-decision-con-su-recomendada.md). */
  var M = { el: null, lista: [], min: false, chip: null };
  function quieto() { try { return w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }
  function arribaSeguro() {
    var p = d.createElement("div"); p.style.cssText = "position:fixed;top:0;left:0;height:env(safe-area-inset-top,0px);width:1px;visibility:hidden";
    (d.body || d.documentElement).appendChild(p); var h = p.getBoundingClientRect().height || 0; p.remove(); return h;
  }
  /* Dónde está la isla ahora: la de Alma (.isla4 .i4-f) si se ve; si no, una isla de mentira arriba al centro. */
  function ancla() {
    try { var f = d.querySelector(".isla4:not([hidden]) .i4-f"); if (f) { var r = f.getBoundingClientRect(); if (r.width > 0 && r.height > 0) return { x: r.left + r.width / 2, top: r.top, bottom: r.bottom, w: r.width, h: r.height }; } } catch (e) {}
    var t = arribaSeguro() + 8; return { x: w.innerWidth / 2, top: t, bottom: t + 30, w: 120, h: 30 };
  }
  function fila(caja, rotulo, texto, cls) {
    if (!texto) return null;
    var r = d.createElement("div"); r.className = "f" + (cls ? " " + cls : "");
    var k = d.createElement("div"); k.className = "k"; k.textContent = rotulo;
    var v = d.createElement("div"); v.className = "v"; v.textContent = texto;
    r.appendChild(k); r.appendChild(v); caja.appendChild(r); return r;
  }
  function boton(texto, cls, fn) { var b = d.createElement("button"); b.type = "button"; b.className = cls || ""; b.textContent = texto; b.onclick = fn; return b; }
  var CSS = ".sa-destino-mensaje{position:fixed;z-index:2147483000;overflow:auto;-webkit-overflow-scrolling:touch;padding:10px 18px 18px;border-radius:24px;font:16px/1.4 -apple-system,system-ui,sans-serif;box-sizing:border-box;touch-action:pan-y}" +
    ".sa-destino-mensaje .asa{display:flex;align-items:center;gap:8px;min-height:44px;cursor:grab;touch-action:none}.sa-destino-mensaje .asa:before{content:'';position:absolute;left:50%;top:6px;width:36px;height:5px;margin-left:-18px;border-radius:3px;background:currentColor;opacity:.18}" +
    ".sa-destino-mensaje .cab{flex:1;font-size:13px;opacity:.72}.sa-destino-mensaje .min{min-width:44px;min-height:44px;margin-right:-10px;border:0;border-radius:14px;background:transparent;color:inherit;font:inherit;font-size:14px;cursor:pointer}" +
    ".sa-destino-mensaje h3{margin:0 0 2px;font-size:18px;font-weight:600}.sa-destino-mensaje .f{margin-top:10px}.sa-destino-mensaje .k{font-size:12px;letter-spacing:.04em;text-transform:uppercase;opacity:.7}.sa-destino-mensaje .v{margin-top:2px}" +
    ".sa-destino-mensaje ul{margin:6px 0 0;padding-left:18px}.sa-destino-mensaje .ops{list-style:none;padding:0}.sa-destino-mensaje .ops li{display:flex;align-items:center;gap:8px;padding:6px 0}.sa-destino-mensaje .ops em{margin-left:auto;padding:2px 8px;border-radius:999px;background:#A8432E;color:#fff;font-size:11px;font-style:normal;font-weight:600;flex:none}" +
    ".sa-destino-mensaje .rec .v{font-weight:600}.sa-destino-mensaje .bs{display:flex;gap:10px;margin-top:16px}.sa-destino-mensaje .bs button{flex:1;min-height:44px;border-radius:14px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;cursor:pointer}.sa-destino-mensaje .bs .si{font-weight:600}" +
    ".sa-destino-chip{position:fixed;z-index:2147483000;display:flex;align-items:center;gap:6px;min-height:32px;min-width:44px;padding:0 12px;border:0;border-radius:999px;background:#111;color:#fff;font:600 13px -apple-system,system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25)}.sa-destino-chip i{width:8px;height:8px;border-radius:50%;background:#E9826A}";
  function estilo() { if (d.getElementById("sa-destino-css")) return; var st = d.createElement("style"); st.id = "sa-destino-css"; st.textContent = CSS; (d.head || d.documentElement).appendChild(st); }
  /* La forma de salir y volver a la isla: la ventanita encogida al ancho y al alto de la isla, en su lugar. */
  function desdeIsla(a) {
    var r = a.getBoundingClientRect(), i = ancla();
    return { transform: "translate(" + (i.x - (r.left + r.width / 2)).toFixed(1) + "px," + (i.top - r.top).toFixed(1) + "px) scale(" + Math.max(0.05, i.w / r.width).toFixed(3) + "," + Math.max(0.03, i.h / r.height).toFixed(3) + ")", opacity: 0.6, borderRadius: "999px" };
  }
  function animar(a, de, a2, ms, fin) {
    if (quieto() || !a.animate) { if (fin) fin(); return; }
    try { var an = a.animate([de, a2], { duration: ms, easing: fin ? "cubic-bezier(.55,0,.75,.2)" : "cubic-bezier(.2,.9,.25,1.1)" }); if (fin) an.onfinish = fin; } catch (e) { if (fin) fin(); }
  }
  function colocar(a) {
    var i = ancla(), ancho = Math.min(440, w.innerWidth - 32), izq = Math.max(16, Math.min(i.x - ancho / 2, w.innerWidth - ancho - 16)), top = i.bottom + 10;
    a.style.left = izq + "px"; a.style.top = top + "px"; a.style.width = ancho + "px"; a.style.maxHeight = Math.max(200, w.innerHeight - top - 24) + "px";
    a.style.transformOrigin = (i.x - izq).toFixed(0) + "px 0px";
    /* Cuelga de la isla y de ahí no se mueve (Juan, 17-dic-2026: en el iPhone salía abajo, como hoja): no es un aviso que
       se aparta de la roca (sin data-sa-aviso; data-sa-hoja: la roca se hace a un lado, js/sa-nav.js tapaEmpieza) y
       nada le puede poner un translate. Decisión 092 (docs/decisiones/092-la-ventanita-cuelga-de-la-isla.md) */
    a.style.setProperty("translate", "none", "important");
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
  function islaAvisa() { try { return !!(w.AlmaIsla && AlmaIsla.activa && AlmaIsla.activa()); } catch (e) { return false; } }
  /* La señal en la isla misma: un estado fijo «N mensajes por leer» (el número va dentro del texto; tocarlo la reabre). */
  function senal() {
    if (!islaAvisa()) return;
    var n = M.lista.length, reabre = function () { M.min = false; senalFuera(); chip(); pintar(true); };
    try { AlmaIsla.estado({ id: "mensajes-alma", quien: "Alma", texto: n === 1 ? "1 mensaje por leer" : n + " mensajes por leer", tocar: reabre }); } catch (e) {}
  }
  function senalFuera() { try { if (w.AlmaIsla && AlmaIsla.quitar) AlmaIsla.quitar("mensajes-alma"); } catch (e) {} }
  /* La señal junto a la isla: cuántos mensajes quedan; tocarla vuelve a abrir la ventanita. */
  function chip() {
    if (M.chip) { M.chip.remove(); M.chip = null; }
    if (!M.min || !M.lista.length) return;
    /* Si la isla de Alma ya dice «N mensajes por leer», la señal sobra: encima de la isla tapaba su texto (Decisión 092). */
    if (islaAvisa()) return;
    estilo(); var i = ancla(), c = d.createElement("button"); c.type = "button"; c.className = "sa-destino-chip";
    var n = M.lista.length; c.setAttribute("aria-label", (n === 1 ? "1 mensaje de Alma" : n + " mensajes de Alma") + ". Toca para verlo");
    c.appendChild(d.createElement("i")); c.appendChild(d.createTextNode(String(n)));
    c.style.top = (i.top + i.h / 2 - 16).toFixed(0) + "px"; c.style.left = Math.min(w.innerWidth - 60, i.x + i.w / 2 + 8).toFixed(0) + "px";
    c.onclick = function () { M.min = false; chip(); pintar(true); };
    (d.body || d.documentElement).appendChild(c); M.chip = c;
    animar(c, { transform: "scale(.3)", opacity: 0 }, { transform: "none", opacity: 1 }, 320);
  }
  /* Recoger la ventanita a la isla. min: queda la señal (Minimizar, Ir a decidir); sin min: ya no queda nada que leer. */
  function recoger(min, luego) {
    var a = M.el; M.el = null; M.min = !!min;
    var fin = function () { if (a) a.remove(); chip(); if (luego) luego(); };
    if (!a) { fin(); return; }
    animar(a, { transform: "none", opacity: 1, borderRadius: "24px" }, desdeIsla(a), 300, fin);
    if (min && M.lista.length) senal(); else senalFuera();
  }
  function leido(m) {
    hub("mensaje_leido", { id: m.id });
    M.lista = M.lista.filter(function (x) { return x.id !== m.id; });
    if (M.lista.length) pintar(false); else recoger(false);
  }
  /* Pinta el primero de la lista. nace: sale de la isla (si no, cambia el contenido en su lugar). */
  function pintar(nace) {
    var m = M.lista[0]; if (!m || !m.contexto) return;
    estilo(); senalFuera();
    var a = M.el, nuevo = !a;
    if (nuevo) { a = d.createElement("div"); M.el = a; a.className = "sa-aviso sa-destino-mensaje"; a.setAttribute("role", "dialog"); a.setAttribute("aria-label", "Mensaje de Alma"); a.setAttribute("data-sa-hoja", ""); }
    a.innerHTML = "";
    var asa = d.createElement("div"); asa.className = "asa";
    var cab = d.createElement("div"); cab.className = "cab"; var resto = M.lista.length - 1;
    cab.textContent = "Mensaje de Alma" + (resto ? " · " + (resto === 1 ? "queda 1 más" : "quedan " + resto + " más") : "");
    var mn = boton("Minimizar", "min", function () { recoger(true); }); mn.setAttribute("aria-label", "Minimizar a la isla");
    asa.appendChild(cab); asa.appendChild(mn); a.appendChild(asa);
    /* deslizar hacia arriba desde la barra de arriba la recoge (como una hoja que vuelve a su lugar) */
    var y0 = null;
    asa.addEventListener("pointerdown", function (e) { if (e.target === mn) return; y0 = e.clientY; try { asa.setPointerCapture(e.pointerId); } catch (x) {} });
    asa.addEventListener("pointermove", function (e) { if (y0 == null) return; var dy = Math.min(0, e.clientY - y0); a.style.transform = "translateY(" + dy + "px)"; });
    var suelta = function (e) { if (y0 == null) return; var dy = e.clientY - y0; y0 = null; a.style.transform = ""; if (dy < -36) recoger(true); };
    asa.addEventListener("pointerup", suelta); asa.addEventListener("pointercancel", function () { y0 = null; a.style.transform = ""; });
    if (m.titulo) { var t = d.createElement("h3"); t.textContent = m.titulo; a.appendChild(t); }
    var c = m.contexto;
    fila(a, "Qué pasó", c.pasaba);
    if (m.datos && m.datos.length) { var ul = d.createElement("ul"); m.datos.slice(0, 3).forEach(function (x) { var li = d.createElement("li"); li.textContent = x; ul.appendChild(li); }); a.appendChild(ul); }
    fila(a, "El problema", c.problema);
    fila(a, "Por qué te llega", c.porque);
    fila(a, "Qué necesito de ti", c.necesito);
    if (c.opciones && c.opciones.length) {
      var f = fila(a, "Opciones", " "), ol = d.createElement("ul"); ol.className = "ops"; f.replaceChild(ol, f.lastChild);
      c.opciones.forEach(function (o) { var li = d.createElement("li"), s = d.createElement("span"); s.textContent = o.texto; li.appendChild(s); if (o.recomendada) { var em = d.createElement("em"); em.textContent = "Recomendada"; li.appendChild(em); } ol.appendChild(li); });
    }
    fila(a, "Por qué la recomiendo", c.porque_rec, "rec");
    var bs = d.createElement("div"); bs.className = "bs";
    if (m.donde || m.orbita) bs.appendChild(boton("Ir a decidir", "si", function () { recoger(true, function () { irDonde(m); }); }));
    bs.appendChild(boton("Entendido", m.donde || m.orbita ? "" : "si", function () { leido(m); }));
    a.appendChild(bs);
    if (nuevo) (d.body || d.documentElement).appendChild(a);
    colocar(a); a.scrollTop = 0;
    if (nuevo || nace) animar(a, desdeIsla(a), { transform: "none", opacity: 1, borderRadius: "24px" }, 440);
  }
  /* Los mensajes que llegan (del Hub): se juntan con los que ya estaban, el más reciente primero. */
  function poner(lista, abre) {
    var ya = {}; M.lista.forEach(function (x) { ya[x.id] = 1; });
    (lista || []).forEach(function (x) { if (x && x.contexto && !ya[x.id]) { M.lista.push(x); ya[x.id] = 1; } });
    if (!M.lista.length) return;
    if (abre) { M.min = false; chip(); }
    if (M.min) { senal(); chip(); return; }
    pintar(!M.el);
  }
  function mensaje(id) {
    hub("mensaje_ver", { id: id }).then(function (r) {
      if (!(r && r.ok && r.mensaje)) { ver("noti", id); return; }
      M.lista = M.lista.filter(function (x) { return x.id !== r.mensaje.id; }); M.lista.unshift(r.mensaje);
      if (M.el) { M.min = false; chip(); pintar(false); } else poner([], true);
    });
  }
  function sinLeer() {
    if (M.el) return;
    hub("mensajes_sin_leer").then(function (r) { if (r && r.ok && (r.mensajes || []).length && !M.el) poner(r.mensajes, false); });
  }
  w.addEventListener("resize", function () { if (M.el) colocar(M.el); if (M.chip) chip(); });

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
