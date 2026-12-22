/* Spacio AM — el Resumen de pasos (Juan, 18-dic-2026; eligió la C: línea de tiempo de 5 puntos).
   «sus últimos cinco pasos, qué hizo, qué asignó, a quién se lo mandó, y que desde ahí se le pueda dar seguimiento».
   LA ÚNICA PIEZA QUE LO PINTA: el chat con Alma (js/sa-chat.js) y Lo que pienso (js/alma-piensa.js). La forma la arma el Hub
   (pasosArmar_, apps-script/pasosresumen.js): { de, estado, pasos: [{ t, d, a, ts, ahora, error }], seguir }.
     var c = SAPasos.pintar(x, { doc, alSeguir: function (texto) {…}, vacio: true });   → el elemento, o null si no hay nada
   · plegado: los puntos con su persona y el detalle del último; tocar un punto cambia el detalle; «Ver todo» lo amplía.
   · «Seguir» abre un campo ahí mismo y entrega el texto a alSeguir; sin alSeguir no hay botón.
   · vacio: true pinta también el estado sin pasos (Lo que pienso); en el chat, sin pasos no hay tarjeta.
     SAPasos.apagar(el)   el paso de ahora deja de latir (ya llegó otro resumen de la misma solicitud)
   Todo entra como texto, nunca como HTML. Decisión 147 (docs/decisiones/147-el-resumen-de-pasos.md) */
(function (raiz) {
  "use strict";
  var CSS = [
    ".sa-pasos{box-sizing:border-box;width:400px;max-width:100%;padding:4px 14px 12px;border-radius:20px;text-align:left;color:#3E3F3F;background:#FAF8F6;box-shadow:0 14px 30px -22px rgba(50,30,30,.55),inset 0 0 0 1px rgba(62,63,63,.07);font-family:Montserrat,system-ui,sans-serif}",
    ".sa-pasos button{font-family:inherit;-webkit-tap-highlight-color:transparent;cursor:pointer}.sa-pasos button:focus-visible{outline:2px solid #3E3F3F;outline-offset:2px}",
    ".sa-pasos-cab{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px}",
    ".sa-pasos-lbl{font:600 10px/1.3 Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6F6867}",
    ".sa-pasos-ver{border:0;background:none;padding:0 2px;margin:0;min-height:44px;font-weight:600;font-size:12.5px;color:#A34A36}",
    ".sa-pasos-linea{position:relative;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr))}",
    ".sa-pasos-linea::before{content:'';position:absolute;top:13px;left:calc(50%/var(--n));right:calc(50%/var(--n));height:2px;background:#DCD3CB}",
    ".sa-pasos-pt{position:relative;min-width:0;min-height:48px;margin:0;padding:4px 2px 0;border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:6px}.sa-pasos-pt:first-child:last-child em{max-width:200px}",
    ".sa-pasos-pt i{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font:700 10px/1 Montserrat,system-ui,sans-serif;font-style:normal;color:#1F2A22;background:#7DA383;box-shadow:0 0 0 3px #FAF8F6}",
    ".sa-pasos-pt.ahora i{background:#E9826A;color:#3A140B}.sa-pasos-pt.error i{background:#9E3326;color:#fff}",
    ".sa-pasos-pt[aria-pressed=true] i{outline:2px solid #3E3F3F;outline-offset:2px}",
    ".sa-pasos-pt em{box-sizing:border-box;max-width:100%;padding:3px 4px;border-radius:8px;font:600 10px/1.2 Montserrat,system-ui,sans-serif;font-style:normal;color:#55524F;background:#EFEAE4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".sa-pasos-pie{display:flex;align-items:center;gap:10px;margin-top:10px;padding-top:10px;border-top:1px solid rgba(62,63,63,.1)}",
    ".sa-pasos-det{flex:1;min-width:0}.sa-pasos-det b,.sa-pasos-l b{display:block;font:600 13.5px/1.35 Montserrat,system-ui,sans-serif;overflow-wrap:anywhere}",
    ".sa-pasos-det span,.sa-pasos-l span{display:block;margin-top:2px;font:500 12px/1.4 Montserrat,system-ui,sans-serif;color:#6F6867;overflow-wrap:anywhere}",
    ".sa-pasos-det .mal,.sa-pasos-l .mal{color:#9E3326}",
    ".sa-pasos-l{list-style:none;margin:10px 0 0;padding:0;border-top:1px solid rgba(62,63,63,.1)}.sa-pasos-l li{display:flex;gap:10px;padding:9px 0;border-top:1px solid rgba(62,63,63,.08)}.sa-pasos-l li:first-child{border-top:0}",
    ".sa-pasos-l li>i{flex:none;width:9px;height:9px;margin-top:5px;border-radius:50%;background:#7DA383}.sa-pasos-l li.ahora>i{background:#E9826A}.sa-pasos-l li.error>i{background:#9E3326}.sa-pasos-l li>div{flex:1;min-width:0}",
    ".sa-pasos:not(.abierto) .sa-pasos-l,.sa-pasos.abierto .sa-pasos-det{display:none}.sa-pasos.abierto .sa-pasos-pie{margin-top:0}",
    ".sa-pasos-seg,.sa-pasos-env{flex:none;min-height:44px;margin:0;padding:0 18px;border:0;border-radius:22px;font-weight:600;font-size:13px;color:#fff;background:#3E3F3F}.sa-pasos.abierto .sa-pasos-seg{flex:1}",
    ".sa-pasos-seg:active,.sa-pasos-env:active{scale:.97}.sa-pasos-env:disabled{opacity:.45;cursor:default}",
    ".sa-pasos-f{display:flex;gap:8px;margin:10px 0 0}.sa-pasos-f[hidden]{display:none}",
    /* 16 px: con menos, el iPhone agranda la página al tocarlo */
    ".sa-pasos-f input{flex:1;min-width:0;min-height:44px;box-sizing:border-box;margin:0;padding:0 16px;border:1px solid #CFC7C0;border-radius:22px;font:500 16px Montserrat,system-ui,sans-serif;color:#3E3F3F;background:#fff}.sa-pasos-f input:focus{outline:2px solid #B3553E;outline-offset:1px}",
    ".sa-pasos.sigue .sa-pasos-seg{display:none}",
    ".sa-pasos-nada{margin:0;padding:0 0 4px;font:500 13.5px/1.45 Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".sa-pasos .ahora>i{animation:sa-pasos-late 1.6s ease-out infinite}@keyframes sa-pasos-late{0%{box-shadow:0 0 0 0 rgba(233,130,106,.55)}100%{box-shadow:0 0 0 9px rgba(233,130,106,0)}}",
    "@media (prefers-reduced-motion:reduce){.sa-pasos .ahora>i{animation:none}}"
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
    return [p.a === "Tú" ? (/^(Recibí|Sumé)/.test(p.t) ? "De ti" : "A ti") : p.a ? (/^Me respondió/.test(p.t) ? "De " : "A ") + p.a : quien(x), p.ahora ? "ahora" : cuando(p.ts, ahora)].filter(Boolean).join(" · ");
  };
  var titulo = function (x) { var n = (x.pasos || []).length; return n > 1 ? "Últimos " + n + " pasos" : n ? "Último paso" : "Sus pasos"; };
  var valido = function (x) { return !!x && Array.isArray(x.pasos) && x.pasos.every(function (p) { return p && p.t; }); };

  var estilo = function (doc) {
    if (doc.getElementById("sa-pasos-css")) return;
    var s = doc.createElement("style"); s.id = "sa-pasos-css"; s.textContent = CSS; doc.head.appendChild(s);
  };
  var pintar = function (x, o) {
    o = o || {}; if (!valido(x) || (!x.pasos.length && !o.vacio)) return null;
    var doc = o.doc || raiz.document, P = x.pasos.slice(-5), sel = P.length - 1; estilo(doc);
    var el = function (t, c, tx) { var e = doc.createElement(t); if (c) e.className = c; if (tx != null) e.textContent = tx; return e; };
    var boton = function (c, tx) { var b = el("button", c, tx); b.type = "button"; return b; };
    var clase = function (p) { return p.error ? "error" : p.ahora ? "ahora" : ""; };
    var dentro = function (cont, p) {
      cont.textContent = ""; cont.appendChild(el("b", "", p.t));
      if (p.d) cont.appendChild(el("span", p.error ? "mal" : "", p.d));
      cont.appendChild(el("span", "", linea(x, p)));
    };
    var r = el("section", "sa-pasos " + String(x.estado || "").replace(/\W/g, "")); r.setAttribute("aria-label", titulo({ pasos: P }) + " de " + quien(x));
    var cab = el("div", "sa-pasos-cab"); cab.appendChild(el("span", "sa-pasos-lbl", titulo({ pasos: P }))); r.appendChild(cab);
    if (!P.length) r.appendChild(el("p", "sa-pasos-nada", "Todavía no hay pasos."));
    else {
      var ver = boton("sa-pasos-ver", "Ver todo"); ver.setAttribute("aria-expanded", "false"); cab.appendChild(ver);
      ver.onclick = function () { var on = r.classList.toggle("abierto"); ver.textContent = on ? "Ver menos" : "Ver todo"; ver.setAttribute("aria-expanded", String(on)); if (o.alCambiar) o.alCambiar(r); };
      var ln = el("div", "sa-pasos-linea"), det = el("div", "sa-pasos-det"), ol = el("ol", "sa-pasos-l"), pts = [];
      ln.style.setProperty("--n", P.length); det.setAttribute("aria-live", "polite");
      var elegir = function (i) { sel = i; pts.forEach(function (b, k) { b.setAttribute("aria-pressed", String(k === i)); }); dentro(det, P[i]); };
      P.forEach(function (p, i) {
        var b = boton("sa-pasos-pt " + clase(p)), n = el("i", "", p.error ? "!" : String(i + 1)); n.setAttribute("aria-hidden", "true");
        b.appendChild(n); b.appendChild(el("em", "", persona(x, p))); b.setAttribute("aria-label", "Paso " + (i + 1) + ": " + p.t + ". " + linea(x, p));
        b.onclick = function () { elegir(i); }; pts.push(b); ln.appendChild(b);
        var li = el("li", clase(p)), dv = el("div"); li.appendChild(el("i")); dentro(dv, p); li.appendChild(dv); ol.appendChild(li);
      });
      r.appendChild(ln); r.appendChild(ol); elegir(sel);
    }
    var pie = el("div", "sa-pasos-pie"); if (P.length) pie.appendChild(det);
    if (o.alSeguir) {
      var seg = boton("sa-pasos-seg", "Seguir"), f = el("form", "sa-pasos-f"), c = el("input"), env = el("button", "sa-pasos-env", "Enviar");
      seg.setAttribute("aria-label", "Seguir con esta solicitud"); pie.appendChild(seg); f.hidden = true;
      c.type = "text"; c.placeholder = "¿Qué sigue?"; c.setAttribute("aria-label", "Qué sigue con esta solicitud"); c.setAttribute("enterkeyhint", "send"); c.maxLength = 1000;
      env.type = "submit"; env.disabled = true; f.appendChild(c); f.appendChild(env);
      var abrir = function (on) { f.hidden = !on; r.classList.toggle("sigue", on); if (on) c.focus({ preventScroll: true }); if (o.alCambiar) o.alCambiar(r); };
      seg.onclick = function () { abrir(true); };
      c.oninput = function () { env.disabled = !c.value.trim(); };
      c.onkeydown = function (e) { if (e.key === "Escape") { e.stopPropagation(); abrir(false); seg.focus(); } };
      f.onsubmit = function (e) { e.preventDefault(); var t = c.value.trim(); if (!t) return; c.value = ""; env.disabled = true; abrir(false); o.alSeguir(t); };
    }
    if (pie.childNodes.length) r.appendChild(pie);
    if (f) r.appendChild(f);
    r._pasos = x; return r;
  };
  var apagar = function (r) { if (r) Array.prototype.forEach.call(r.querySelectorAll(".ahora"), function (e) { e.classList.remove("ahora"); }); };

  var SAPasos = { pintar: pintar, apagar: apagar, cuando: cuando, linea: linea, titulo: titulo, valido: valido, estilos: function () { return CSS; } };
  if (typeof module !== "undefined" && module.exports) module.exports = SAPasos;
  raiz.SAPasos = SAPasos;
})(typeof window !== "undefined" ? window : globalThis);
