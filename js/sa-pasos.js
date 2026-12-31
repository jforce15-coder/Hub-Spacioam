/* Spacio AM — el Resumen de pasos (Juan, 18-dic-2026; eligió la C: línea de tiempo de 5 puntos).
   «sus últimos cinco pasos, qué hizo, qué asignó, a quién se lo mandó, y que desde ahí se le pueda dar seguimiento».
   LA ÚNICA PIEZA QUE LO PINTA: el chat con Alma (js/sa-chat.js) y Lo que pienso (js/alma-piensa.js). La forma la arma el Hub
   (pasosArmar_, apps-script/pasosresumen.js): { de, estado, pasos: [{ t, d, a, ts, ahora, error }], seguir }.
     var c = SAPasos.pintar(x, { doc, alSeguir: function (texto) {…}, vacio: true });   → el elemento, o null si no hay nada
   · plegado: los puntos con su persona y el detalle del último; tocar un punto cambia el detalle; «Ver todo» lo amplía (y
     entonces un punto resalta y acerca su renglón). Con un solo paso: solo el detalle.
   · corto: true (o SAPasos.encoger(el)): una línea, «Últimos 5 pasos · Ver todo»; así quedan en el chat las tarjetas de antes.
   · la lista y el campo se arman al primer toque: un hilo largo no carga lo que nadie abrió.
   · «Seguir» abre un campo ahí mismo y entrega el texto a alSeguir; sin alSeguir no hay botón.
   · vacio: true pinta también el estado sin pasos (Lo que pienso); en el chat, sin pasos no hay tarjeta.
     SAPasos.apagar(el)        el paso de ahora deja de latir (llegó su respuesta, u otro resumen de la misma solicitud)
     SAPasos.suena(el, i)      Narrar marca el punto que está diciendo; -1 lo quita
     SAPasos.estado(el) · SAPasos.poner(el, estado)   lo abierto, lo escrito y el foco, para devolverlos tras repintar
   Todo entra como texto, nunca como HTML. Decisión 147 (docs/decisiones/147-el-resumen-de-pasos.md) */
(function (raiz) {
  "use strict";
  var CSS = [
    ".sa-pasos{box-sizing:border-box;width:400px;max-width:100%;padding:4px 14px 12px;border-radius:20px;text-align:left;color:#3E3F3F;background:#FAF8F6;box-shadow:0 14px 30px -22px rgba(50,30,30,.55),inset 0 0 0 1px rgba(62,63,63,.07);font-family:Montserrat,system-ui,sans-serif}",
    ".sa-pasos button{font-family:inherit;-webkit-tap-highlight-color:transparent;cursor:pointer}.sa-pasos button:focus-visible{outline:2px solid #3E3F3F;outline-offset:2px}",
    ".sa-pasos-cab{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px}",
    ".sa-pasos-lbl{font:600 10px/1.3 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.14em;text-transform:uppercase;color:#6F6867}",
    ".sa-pasos-ver{border:0;background:none;padding:0 2px;margin:0;min-height:44px;font-weight:600;font-size:12.5px;color:var(--attention-text,#B54D36)}",
    ".sa-pasos-linea{position:relative;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr))}",
    ".sa-pasos-linea::before{content:'';position:absolute;top:13px;left:calc(50%/var(--n));right:calc(50%/var(--n));height:2px;background:var(--color-warm-grey,#D8D4CE)}",
    ".sa-pasos-pt{position:relative;min-width:0;min-height:48px;margin:0;padding:4px 0 0;border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:6px}",
    ".sa-pasos-pt i{box-sizing:border-box;position:relative;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font:700 10px/1 Montserrat,system-ui,sans-serif;font-style:normal;color:#1F2A22;background:#7DA383;box-shadow:0 0 0 3px #FAF8F6}",
    ".sa-pasos-pt.ahora i{background:var(--attention-tint,#FDEFEB);border:2px solid var(--accent,#E9826A);color:#3E3F3F}.sa-pasos-pt.error i{background:#9E3326;color:#fff}",
    ".sa-pasos-pt[aria-pressed=true] i{outline:2px solid #3E3F3F;outline-offset:2px}.sa-pasos-pt i{transition:scale .2s ease}.sa-pasos-pt.suena i{scale:1.12;outline-color:var(--attention-text,#B54D36)}.sa-pasos-pt.suena em{color:#3E3F3F}",
    ".sa-pasos-pt em{box-sizing:border-box;max-width:calc(100% + 10px);margin:0 -5px;font:600 10px/1.3 Montserrat,system-ui,sans-serif;letter-spacing:-.03em;font-style:normal;color:#55524F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".sa-pasos-pie{display:flex;align-items:center;gap:10px;margin-top:10px;padding-top:10px;border-top:1px solid rgba(62,63,63,.1)}",
    ".sa-pasos-det{flex:1;min-width:0}.sa-pasos-det b,.sa-pasos-l b{display:block;font:600 13.5px/1.35 Montserrat,system-ui,sans-serif;overflow-wrap:anywhere}",
    ".sa-pasos-det span,.sa-pasos-l span{display:block;margin-top:2px;font:500 12px/1.4 Montserrat,system-ui,sans-serif;color:#6F6867;overflow-wrap:anywhere}",
    ".sa-pasos-det .mal,.sa-pasos-l .mal{color:#9E3326}",
    ".sa-pasos-l{list-style:none;margin:10px 0 0;padding:0;border-top:1px solid rgba(62,63,63,.1)}.sa-pasos-l{animation:sa-pasos-abre var(--resorte-d,.42s) var(--resorte,cubic-bezier(.3,1.3,.55,1)) both}@keyframes sa-pasos-abre{from{opacity:0;transform:translateY(-8px)}}.sa-pasos-l li{display:flex;gap:10px;margin:0 -8px;padding:9px 8px;scroll-margin:12px;transition:background-color .2s ease;border-top:1px solid rgba(62,63,63,.08)}.sa-pasos-l li:first-child{border-top:0}",
    ".sa-pasos-l li.sel{border-radius:12px;background:#F1ECE6}.sa-pasos-l li>i{box-sizing:border-box;position:relative;flex:none;width:9px;height:9px;margin-top:5px;border-radius:50%;background:#7DA383}.sa-pasos-l li.ahora>i{background:var(--attention-tint,#FDEFEB);border:2px solid var(--accent,#E9826A)}.sa-pasos-l li.error>i{background:#9E3326}.sa-pasos-l li>div{flex:1;min-width:0}",
    ".sa-pasos:not(.abierto) .sa-pasos-l,.sa-pasos.abierto .sa-pasos-det{display:none}.sa-pasos.abierto .sa-pasos-pie{margin-top:0}",
    ".sa-pasos-seg{margin-left:auto}.sa-pasos-seg,.sa-pasos-env{flex:none;min-height:44px;margin-top:0;margin-bottom:0;padding:0 18px;border:0;border-radius:22px;font-weight:600;font-size:13px;color:#fff;background:#3E3F3F}",
    ".sa-pasos-seg:active,.sa-pasos-env:active{scale:.97}.sa-pasos-env:disabled{opacity:.45;cursor:default}",
    ".sa-pasos-f{display:flex;gap:8px;margin:10px 0 0;scroll-margin:12px}.sa-pasos .sa-pasos-f[hidden]{display:none}",
    /* el chat (.san-chat form, js/sa-nav.js) le pone a todo formulario fondo, borde y aire de su cuadro: aquí no van */
    ".sa-pasos .sa-pasos-f.sa-pasos-f{margin:10px 0 0;padding:0;border:0;background:none}",
    /* 16 px: con menos, el iPhone agranda la página al tocarlo */
    ".sa-pasos-f input{flex:1;min-width:0;min-height:44px;box-sizing:border-box;margin:0;padding:0 16px;border:1px solid #CFC7C0;border-radius:22px;font:500 16px Montserrat,system-ui,sans-serif;color:#3E3F3F;background:#fff}.sa-pasos-f input:focus{outline:2px solid #B3553E;outline-offset:1px}",
    ".sa-pasos.sigue .sa-pasos-seg{display:none}",
    /* un solo paso o ninguno: sin línea; y la de antes en el chat, en un renglón */
    ".sa-pasos.uno{padding-bottom:10px}.sa-pasos.uno .sa-pasos-pie{margin-top:0;padding-top:0;border-top:0}",
    ".sa-pasos.corto{width:auto;padding:0;border-radius:22px;background:none;box-shadow:none}.sa-pasos-min{display:block;max-width:100%;min-height:44px;margin:0;padding:0 14px;border:0;border-radius:22px;text-align:left;font-weight:500;font-size:12.5px;color:#6F6867;background:none}.sa-pasos-min b{font-weight:600;color:var(--attention-text,#B54D36)}",
    ".sa-pasos-nada{flex:1;min-width:0;margin:0;font:500 13.5px/1.45 Montserrat,system-ui,sans-serif;color:#6F6867}",
    /* el latido: un aro que crece y se apaga (solo transform y opacity) */
    ".sa-pasos .ahora>i::after{content:'';position:absolute;inset:-2px;border-radius:50%;border:2px solid var(--accent,#E9826A);pointer-events:none;animation:sa-pasos-late 1.6s ease-out infinite}@keyframes sa-pasos-late{from{transform:scale(1);opacity:.7}to{transform:scale(1.9);opacity:0}}",
    "@media (prefers-reduced-motion:reduce){.sa-pasos .ahora>i::after,.sa-pasos-l{animation:none}.sa-pasos-pt i,.sa-pasos-l li{transition:none}}"
  ].join("\n");

  /* «ahora», «hace 5 min» y, pasada una hora, la hora de 12 horas (js/sa-hora.js); de otro día, con su fecha. Pura. */
  var cuando = function (ts, ahora) {
    ts = Number(ts) || 0; if (!ts) return "";
    var n = ahora || Date.now(), m = Math.max(0, Math.round((n - ts) / 60000)); if (m < 1) return "ahora"; if (m < 60) return "hace " + m + " min";
    var H = raiz.SAHora, z = raiz.SAChat && raiz.SAChat.zona ? raiz.SAChat.zona() || undefined : undefined; if (!H) return "hace " + Math.round(m / 60) + " h";
    var op = { day: "numeric", month: "short" }, f = H.fecha(ts, z, op);
    return (f !== H.fecha(n, z, op) ? f + " · " : "") + H.texto(ts, z);
  };
  var quien = function (x) { return x.de === "claudio" ? "Claudio" : "Alma"; };
  /* La persona del punto: a quién le tocó; si no fue para nadie, quien lo hizo. */
  var persona = function (x, p) { return p.a || quien(x); };
  /* La línea chica del detalle: «A Recepción · hace 5 min», «A ti · 9:05 a. m.», «Alma · ahora». Pura. */
  var linea = function (x, p, ahora) {
    return [p.a === "Tú" ? (/^(Recibí|Sumé)/.test(p.t) ? "De ti" : "A ti") : p.a ? (/^(Me respondió|Quedé esperando)/.test(p.t) ? "De " : "A ") + p.a : quien(x), p.ahora ? "ahora" : cuando(p.ts, ahora)].filter(Boolean).join(" · ");
  };
  var titulo = function (x) { var n = (x.pasos || []).length; return n > 1 ? "Últimos " + n + " pasos" : n ? "Último paso" : "Sus pasos"; };
  var valido = function (x) { return !!x && Array.isArray(x.pasos) && x.pasos.every(function (p) { return p && p.t; }); };

  var estilo = function (doc) {
    if (doc.getElementById("sa-pasos-css")) return;
    var s = doc.createElement("style"); s.id = "sa-pasos-css"; s.textContent = CSS; doc.head.appendChild(s);
  };
  /* Lleva algo a lo que se ve: su contenedor lo acerca y, con el teclado del iPhone encima (visualViewport más bajo que la
     página), se corre lo que falte. En Safari la página no se achica: si la tarjeta es lo último del hilo ya no queda qué
     correr, y se le abre al contenedor un hueco abajo mientras escribes (sinHueco lo quita). */
  var hueco = null;
  var sinHueco = function () { if (hueco) hueco.e.style.paddingBottom = hueco.antes; hueco = null; };
  var aLaVista = function (e) {
    if (!e || !e.scrollIntoView) return; e.scrollIntoView({ block: "nearest" });
    var vv = raiz.visualViewport; if (!vv) return;
    /* En el chat de Safari la roca sube con el teclado (su lugar, .san-send, quedó debajo de él): el campo va encima de ella. */
    var ve = vv.offsetTop + vv.height, ch = e.closest && e.closest(".san-chat"), lr = ch && ch.querySelector(".san-send"), rr = lr && lr.getBoundingClientRect();
    var falta = e.getBoundingClientRect().bottom + (rr && rr.height && rr.bottom > ve + 1 ? Math.round(rr.height * 1.2) + 16 : 12) - ve;
    for (var p = e.parentElement; falta > 0 && p; p = p.parentElement) {
      if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(raiz.getComputedStyle(p).overflowY)) { var a = p.scrollTop; p.scrollTop += falta; falta -= p.scrollTop - a; }
    }
    if (falta <= 0 || !escribiendo(e.ownerDocument)) return;
    p = e.parentElement; while (p && !/auto|scroll/.test(raiz.getComputedStyle(p).overflowY)) p = p.parentElement;
    if (!p) return;
    if (!hueco) hueco = { e: p, antes: p.style.paddingBottom };
    hueco.e.style.paddingBottom = parseFloat(raiz.getComputedStyle(hueco.e).paddingBottom) + Math.ceil(falta) + "px"; hueco.e.scrollTop = hueco.e.scrollHeight;
  };
  /* Mientras el campo tiene el foco: el alto del teclado queda en --sa-teclado (Lo que pienso lo suma abajo, js/alma-piensa.js)
     y el campo se mantiene a la vista. Al perder el foco, o si repintaron el chat, se quita todo. */
  var conTeclado = function (doc, c, f) {
    var vv = raiz.visualViewport, root = doc.documentElement; if (!vv || !vv.addEventListener) return;
    var va = function () {
      if (!c.isConnected) { fuera(); return; }
      root.style.setProperty("--sa-teclado", Math.max(0, Math.round(raiz.innerHeight - vv.offsetTop - vv.height)) + "px"); sinHueco(); aLaVista(f);
    };
    /* «scroll» también: Safari corre la página después de subir el teclado */
    var fuera = function () { vv.removeEventListener("resize", va); vv.removeEventListener("scroll", va); sinHueco(); root.style.removeProperty("--sa-teclado"); };
    c.addEventListener("focus", function () { vv.addEventListener("resize", va); vv.addEventListener("scroll", va); va(); });
    c.addEventListener("blur", fuera);
  };

  var pintar = function (x, o) {
    o = o || {}; if (!valido(x) || (!x.pasos.length && !o.vacio)) return null;
    var doc = o.doc || raiz.document, P = x.pasos.slice(-5), sel = P.length - 1, uno = P.length < 2, nom = titulo({ pasos: P }); estilo(doc);
    var el = function (t, c, tx) { var e = doc.createElement(t); if (c) e.className = c; if (tx != null) e.textContent = tx; return e; };
    var boton = function (c, tx) { var b = el("button", c, tx); b.type = "button"; return b; };
    var late = function (p) { return !!p.ahora && !x.apagado; };
    var clase = function (p) { return p.error ? "error" : late(p) ? "ahora" : ""; };
    var renglon = function (p) { return linea(x, late(p) ? p : { t: p.t, a: p.a, ts: p.ts }); };
    var dentro = function (cont, p) {
      cont.textContent = ""; cont.appendChild(el("b", p.error && uno ? "mal" : "", p.t));
      if (p.d) cont.appendChild(el("span", p.error ? "mal" : "", p.d));
      cont.appendChild(el("span", "", renglon(p)));
    };
    var r = el("section", "sa-pasos " + String(x.estado || "").replace(/\W/g, "")), T = {}; r.setAttribute("aria-label", nom + " de " + quien(x));
    r._pasos = x;
    var elegir = function (i) {
      sel = i; (T.pts || []).forEach(function (b, k) { b.setAttribute("aria-pressed", String(k === i)); });
      if (T.det) dentro(T.det, P[i]);
      (T.lis || []).forEach(function (l, k) { l.classList.toggle("sel", k === i); });
    };
    var lista = function () {
      if (T.ol) return; T.ol = el("ol", "sa-pasos-l");
      T.lis = P.map(function (p, i) { var li = el("li", clase(p) + (i === sel ? " sel" : "")), dv = el("div"); li.appendChild(el("i")); dentro(dv, p); li.appendChild(dv); T.ol.appendChild(li); return li; });
      r.insertBefore(T.ol, T.pie);
    };
    var ampliar = function (on) {
      if (uno) return; if (on) lista(); r.classList.toggle("abierto", on);
      T.ver.textContent = on ? "Ver menos" : "Ver todo"; T.ver.setAttribute("aria-expanded", String(on));
      if (on) aLaVista(r.classList.contains("sigue") ? T.f : r);
    };
    var formulario = function () {
      if (T.f) return; var f = T.f = el("form", "sa-pasos-f"), c = T.c = el("input"), env = T.env = el("button", "sa-pasos-env", "Enviar"); f.hidden = true;
      c.type = "text"; c.placeholder = "¿Qué sigue?"; c.setAttribute("aria-label", "Qué sigue con esta solicitud"); c.setAttribute("enterkeyhint", "send"); c.maxLength = 1000;
      env.type = "submit"; env.disabled = true; f.appendChild(c); f.appendChild(env); r.appendChild(f); conTeclado(doc, c, f);
      c.oninput = function () { env.disabled = !c.value.trim(); };
      c.onkeydown = function (e) { if (e.key === "Escape") { e.stopPropagation(); seguir(false); T.seg.focus(); } };
      f.onsubmit = function (e) { e.preventDefault(); var t = c.value.trim(); if (!t) return; c.value = ""; env.disabled = true; c.blur(); seguir(false); o.alSeguir(t); };
    };
    var seguir = function (on, sinFoco) { formulario(); T.f.hidden = !on; r.classList.toggle("sigue", on); if (on && !sinFoco) { T.c.focus({ preventScroll: true }); aLaVista(T.f); } };
    var armar = function (corto) {
      T = {}; r.textContent = ""; ["corto", "uno", "abierto", "sigue"].forEach(function (k) { r.classList.remove(k); });
      if (corto) {
        r.classList.add("corto"); var m = boton("sa-pasos-min", nom + " · "); m.appendChild(el("b", "", uno ? "Ver" : "Ver todo")); m.setAttribute("aria-expanded", "false"); r.appendChild(m);
        m.onclick = function () { armar(false); ampliar(true); var b = T.ver || T.seg; if (b) b.focus({ preventScroll: true }); if (uno) aLaVista(r); };
        return;
      }
      var cab = el("div", "sa-pasos-cab"); cab.appendChild(el("span", "sa-pasos-lbl", nom)); r.appendChild(cab);
      T.pie = el("div", "sa-pasos-pie");
      if (uno) r.classList.add("uno");
      else {
        T.ver = boton("sa-pasos-ver", "Ver todo"); T.ver.setAttribute("aria-expanded", "false"); cab.appendChild(T.ver);
        T.ver.onclick = function () { ampliar(!r.classList.contains("abierto")); };
        var ln = el("div", "sa-pasos-linea"); ln.style.setProperty("--n", P.length);
        T.pts = P.map(function (p, i) {
          var b = boton("sa-pasos-pt " + clase(p)), n = el("i", "", p.error ? "!" : String(i + 1)); n.setAttribute("aria-hidden", "true");
          b.appendChild(n); b.appendChild(el("em", "", persona(x, p))); b.setAttribute("aria-label", "Paso " + (i + 1) + ": " + p.t + ". " + renglon(p));
          b.onclick = function () { elegir(i); if (r.classList.contains("abierto")) aLaVista(T.lis[i]); }; ln.appendChild(b); return b;
        });
        r.appendChild(ln);
      }
      if (P.length) { T.det = el("div", "sa-pasos-det"); T.det.setAttribute("aria-live", "polite"); T.pie.appendChild(T.det); elegir(sel); }
      else T.pie.appendChild(el("p", "sa-pasos-nada", "Todavía no hay pasos."));
      if (o.alSeguir) {
        T.seg = boton("sa-pasos-seg", "Seguir"); T.seg.setAttribute("aria-label", "Seguir con esta solicitud"); T.pie.appendChild(T.seg);
        T.seg.onclick = function () { seguir(true); };
      }
      r.appendChild(T.pie);
    };
    r._sa = {
      apagar: function () { if (x.apagado) return; x.apagado = true; if (r.classList.contains("corto")) return; (T.pts || []).concat(T.lis || []).forEach(function (e) { e.classList.remove("ahora"); }); if (T.det) dentro(T.det, P[sel]); },
      suena: function (i) { if (r.classList.contains("corto")) return; if (P[i]) elegir(i); (T.pts || []).forEach(function (b, k) { b.classList.toggle("suena", k === i); }); },
      /* En uso (la abriste, escribes en ella): no se encoge. */
      encoger: function (si) { var u = r.classList.contains("abierto") || r.classList.contains("sigue"); if (si !== r.classList.contains("corto") && !(si && u)) armar(si); },
      estado: function () {
        if (r.classList.contains("corto")) return null; var e = { abierto: r.classList.contains("abierto"), sigue: r.classList.contains("sigue"), sel: sel, texto: T.c ? T.c.value : "" };
        if (T.c && doc.activeElement === T.c) { e.foco = true; e.ini = T.c.selectionStart; e.fin = T.c.selectionEnd; }
        return e.abierto || e.sigue || e.texto ? e : null;
      },
      poner: function (e) {
        if (!e) return; if (r.classList.contains("corto")) armar(false); if (P[e.sel]) elegir(e.sel);
        if (e.abierto && !uno) ampliar(true);
        if ((e.sigue || e.texto) && o.alSeguir) { seguir(!!e.sigue, true); T.c.value = e.texto; T.c.oninput(); }
        if (e.foco && T.c) { T.c.focus({ preventScroll: true }); try { T.c.setSelectionRange(e.ini, e.fin); } catch (x2) {} aLaVista(T.f); }
      }
    };
    armar(!!o.corto); return r;
  };
  var pide = function (que) { return function (r, v) { return r && r._sa ? r._sa[que](v) : null; }; };
  /* ¿Se está escribiendo en una tarjeta? Entonces el chat no baja al final. */
  var escribiendo = function (doc) { var a = doc.activeElement; return !!(a && a.tagName === "INPUT" && a.closest && a.closest(".sa-pasos, .sa-ui-pide")); };   // .sa-ui-pide: el campo de una Tarjeta de datos (js/sa-ui.js)

  /* El contenedor cambió de alto (subió el teclado): el campo en el que escribes sigue a la vista. */
  var acercar = function (doc) { if (escribiendo(doc)) aLaVista(doc.activeElement.closest(".sa-pasos-f, .sa-ui-pide")); };

  var SAPasos = { pintar: pintar, apagar: pide("apagar"), suena: pide("suena"), encoger: pide("encoger"), estado: pide("estado"), poner: pide("poner"), escribiendo: escribiendo, acercar: acercar, teclado: conTeclado, cuando: cuando, linea: linea, titulo: titulo, valido: valido, estilos: function () { return CSS; } };
  if (typeof module !== "undefined" && module.exports) module.exports = SAPasos;
  raiz.SAPasos = SAPasos;
})(typeof window !== "undefined" ? window : globalThis);
