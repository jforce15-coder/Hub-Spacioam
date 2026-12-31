/* LA CÁMARA BAJA A HEALTH (Juan, 31-dic-2026: «el cuadro que dibujamos para Alma es nuestro escenario… hacer un zoom down hacia
   abajo y se va a ver Health… Esas transiciones tienen que ser seamless, como with ease»; en el banco «Cámara baja a Health» eligió
   la A · Baja recta). Decisión 263 (docs/decisiones/263-la-camara-baja-a-health.md)
   Una sola línea, s: 0 es el inicio, 1 es Health y 2 es Body (la misma figura, más cerca: la página ya no mueve nada). El inicio sube derecho y entero, el fondo un poco más lento (parallax), y debajo
   viene el papel de Health con su neblina. El menú se queda en su lugar: la misma píldora guarda sus íconos y deja Health y Body,
   con Alma chica para volver. La figura y los datos los pone la app encima (alma-app Health/EscenaSalud.swift): el escaneo nunca
   pasa por la página (Decisión 247).
     página → app: { accion: "camara_salud", meta: 0 | 1 | 2, banda, lado } (banda: lo que ocupa el menú desde su orilla, en puntos)
     app → página: AlmaSaludEscena.tramo({ s0, v0, g0, meta, t0, n, reducido }) · no() · corta()
   No se mandan los cuadros: cada lado resuelve la misma fórmula para la misma hora (punto(); la gemela es EscenaSaludReglas.swift y
   las dos se comparan con .github/salud-escena.tabla.json). El viaje entero va en Web Animations: sin bucle propio, y sigue liso aunque
   la página esté ocupada. Solo si la app avisa saludEnEscena; si no contesta o el inicio está ocupado, Health abre como siempre. */
(function (w, d) {
  if (w.AlmaSaludEscena) return;
  var W0 = 4.6, TARDA = 6.5, CRUCE_S = .26, CERCA = .0008, ESPERA_MS = 300, FONDO = .16, NEBLINA = .1, ASOMA = .42;   // la neblina tapa la orilla de abajo del cuarto desde un poco más arriba
  var S = { sabe: false, n: 0, t: null, meta: 0, an: [], que: [], piso: null, alma: null, el: null, pedido: 0, fin: 0, antes: null, luego: null, girado: false };
  var h = d.documentElement;
  function $(q) { return d.querySelector(q); }
  function nativa(m) { try { w.webkit.messageHandlers.alma.postMessage(m); return true; } catch (e) { return false; } }
  function libre() { return !w.SANav || !SANav.libre || SANav.libre(); }

  /* ── El resorte, en forma cerrada: lugar (s) y velocidad (v) a los seg segundos de empezar el tramo ── */
  function punto(t, seg) {
    seg = Math.max(0, seg);
    if (t.reducido) return { s: t.s0 + (t.meta - t.s0) * Math.min(1, seg / CRUCE_S), v: 0 };
    var a = TARDA, o = W0, q = t.g0 - t.meta, k = o * o * q / ((a - o) * (a - o)), c = t.s0 - t.meta - k, b = t.v0 + o * c + a * k;
    var ea = Math.exp(-a * seg), eo = Math.exp(-o * seg);
    return { s: t.meta + k * ea + (c + b * seg) * eo, v: -a * k * ea + (b - o * (c + b * seg)) * eo };
  }
  function dura(t) {
    if (t.reducido) return CRUCE_S;
    for (var x = .1; x < 5; x += .05) { var p = punto(t, x); if (Math.abs(p.s - t.meta) < CERCA && Math.abs(p.v) < CERCA * 4) return x; }
    return 5;
  }
  function bueno(t) { return !!t && ["s0", "v0", "g0", "meta", "t0", "n"].every(function (k) { return typeof t[k] === "number" && isFinite(t[k]); }) && (t.meta === 0 || t.meta === 1 || t.meta === 2); }

  /* ── Las piezas ── */
  function hoja() {
    if (d.getElementById("alma-salud-css")) return;
    var s = d.createElement("style"); s.id = "alma-salud-css";
    s.textContent = ":root{--salud-papel:#F7F2EC}#salud-piso{position:fixed;left:0;right:0;top:" + (100 - ASOMA * 100) + "%;height:" + (100 + (ASOMA + NEBLINA) * 100) + "%;z-index:891;opacity:0;pointer-events:none;background:linear-gradient(to bottom,transparent" + [[.12, 18], [.25, 58], [.36, 90], [.44, 100]].map(function (q) { return ",color-mix(in srgb,var(--salud-papel) " + q[1] + "%,transparent) " + (q[0] / (1 + ASOMA + NEBLINA) * 100).toFixed(1) + "%"; }).join("") + ")}" +
      "html[data-salud-calma] #salud-piso{top:0;height:100%;background:var(--salud-papel)}" +
      ".salud-arriba{visibility:hidden!important}" +
      "#salud-alma{position:absolute;z-index:2;width:46px;height:46px;margin:0;padding:0;border:0;border-radius:50%;background:none;opacity:0;scale:.6;pointer-events:none;transition:opacity .3s ease,scale .46s var(--vid-salida)}" +
      "#salud-alma>*{pointer-events:none}#salud-alma:focus-visible{outline:2px solid var(--vid-accion);outline-offset:2px}" +
      "html[data-salud-va=va] #salud-alma,html[data-salud-va=on] #salud-alma{opacity:1;scale:1;pointer-events:auto;transition-delay:.42s}" +
      "@media (prefers-reduced-motion:reduce){#salud-alma{transition:opacity .2s linear;scale:1}}";
    d.head.appendChild(s);
  }
  function arma() {
    hoja();
    if (!S.piso) { S.piso = d.createElement("div"); S.piso.id = "salud-piso"; S.piso.setAttribute("aria-hidden", "true"); }
    if (!S.piso.isConnected) d.body.appendChild(S.piso);
    var nav = $("#tb-menu");
    if (!S.alma) {
      S.alma = d.createElement("button"); S.alma.type = "button"; S.alma.id = "salud-alma"; S.alma.setAttribute("aria-label", "Volver a Alma");
      S.alma.addEventListener("click", function () { ir(0); });
      if (w.SANav && SANav.roca) SANav.roca(S.alma, { tam: "bandeja" });
    }
    if (nav && S.alma.parentNode !== nav) nav.appendChild(S.alma);
    lugarAlma();
  }
  /* La rueda del menú (Decisión 269): su centro y su radio, en puntos de #tb-menu; null si el menú no es la rueda */
  function perilla(fr) { var q = fr.querySelector(".sa-menu-dial"), R = q && parseFloat(fr.style.getPropertyValue("--ru-r")); return R ? { x: fr.offsetLeft + parseFloat(q.style.left) + R, y: fr.offsetTop + parseFloat(q.style.top) + R, R: R } : null; }
  /* Alma chica: con la rueda, por fuera de la perilla (de pie a la izquierda, frente al Centro de mando; acostado debajo, sin salirse de la
     pantalla). Sin la rueda, dentro de la píldora, al principio. Devuelve lo que la píldora le deja. */
  function lugarAlma() {
    var nav = $("#tb-menu"), fr = $("#tb-apps"); if (!nav || !fr || !S.alma) return 0;
    var m = 6, lado = h.hasAttribute("data-ini-lado"), P = perilla(fr), pend = $("#tb-b-pend"), x, y;
    if (P) {
      var D = P.R + 23 + m;   // de centro a centro, lo menos para que no se toquen
      if (lado) { y = Math.min(P.y + D, w.innerHeight - nav.getBoundingClientRect().top - 23 - m); x = Math.max(23, P.x + Math.sqrt(Math.max(0, D * D - (y - P.y) * (y - P.y)))); }
      else { x = 26; y = pend && pend.offsetHeight ? pend.offsetTop + pend.offsetHeight / 2 : P.y - 60; }
      S.alma.style.left = x - 23 + "px"; S.alma.style.top = y - 23 + "px"; return 0;
    }
    x = fr.offsetLeft; y = fr.offsetTop;
    S.alma.style.left = (lado ? x + (fr.offsetWidth - 46) / 2 : x + m) + "px"; S.alma.style.top = (lado ? y + fr.offsetHeight - 46 - m : y + (fr.offsetHeight - 46) / 2) + "px";
    return 46 + m;
  }
  function menu() { var fr = $("#tb-apps"); return fr && fr.__saMenu; }
  function opcion(k) { return $('#tb-apps button[data-app="' + k + '"]'); }
  /* meta: 0, 1 (Health) o 2 (Body): la opción que queda elegida */
  function guarda(meta) {
    var m = menu(), nav = $("#tb-menu"), si = meta > 0, va = opcion(meta === 2 ? "cuerpo" : "salud"); if (!m || !m.solo) return;
    if (si) { if (!S.antes) S.antes = m.sel(); m.solo([opcion("salud"), opcion("cuerpo")].filter(function (b) { return b && !b.hidden; }), lugarAlma()); if (va && m.sel() !== va) m.elegir(va, { animar: true }); }
    /* al volver, queda elegida la que estaba; si era Health o Body, la de fábrica de la barra */
    else { var a = S.antes; S.antes = null; if (a === opcion("salud") || a === opcion("cuerpo")) a = opcion("camara") && !opcion("camara").hidden ? opcion("camara") : $("#tb-b-tablero"); m.solo(null, 0, a); }
    if (nav) nav.classList.toggle("vid-dia", !!si);   // sobre el papel de Health, el vidrio del día en cualquier fase
  }
  /* Ya en Health, lo del inicio no se toca, no se lee ni se pinta (está arriba, fuera de la vista); al salir vuelve como estaba */
  function calla(si) {
    [].forEach.call(d.body.children, function (e) {
      if (e.id === "tb-menu" || e.id === "salud-piso") return;
      if (si && !e.inert) { e.inert = true; e._salud = true; } else if (!si && e._salud) { e.inert = false; e._salud = false; }
    });
    S.que.forEach(function (e) { if (e !== S.piso) e.classList.toggle("salud-arriba", !!si); });   // y lo que no se ve no se pinta
  }

  /* ── El viaje ──
     Se mueve cada cosa del inicio, no el cuerpo de la página: así el menú de verdad se queda quieto y nadie lo vuelve a dibujar, y lo
     que es fijo sigue siéndolo. Con «translate» (no transform), que se suma a lo que cada pieza ya hace (el vaivén de los botones). */
  function piezas() {
    var L = [];
    [].forEach.call(d.body.children, function mira(e) {
      if (e.id === "tb-menu" || !e.animate || /^(SCRIPT|STYLE|TEMPLATE|LINK)$/.test(e.tagName)) return;
      var c = getComputedStyle(e); if (c.display === "none") return;
      if (c.position === "static") { [].forEach.call(e.children, mira); return; }   // la raíz de la roca no tiene cuerpo: van sus capas
      if (e.id === "salud-piso" || (c.visibility !== "hidden" && +c.opacity > 0)) L.push(e);
    });
    return L;
  }
  function mueve() {
    var t = S.t; if (!t) return;
    arma();
    var H = w.innerHeight, D = dura(t), pasos = t.reducido ? 1 : Math.max(2, Math.ceil(D * 60)), A = [], C = [], O = [], i;
    h.toggleAttribute("data-salud-calma", !!t.reducido);
    for (i = 0; i <= pasos; i++) {
      var s = Math.min(1, i === pasos ? t.meta : punto(t, D * i / pasos).s), q = Math.max(0, Math.min(1, t.reducido ? s : s / .35)), y = function (k) { return { translate: "0 " + (-s * H * k).toFixed(2) + "px" }; };
      A.push(y(1)); C.push(y(1 - FONDO)); O.push({ opacity: q * q * (3 - 2 * q) });
    }
    var viejas = S.an, o = { duration: D * 1000, delay: t.t0 - Date.now(), fill: "both", easing: "linear" }, suma = Object.assign({ composite: "add" }, o);
    S.an = [S.piso.animate(O, o)];
    /* a medio camino siguen las mismas de antes, más lo que haya aparecido */
    if (!t.reducido) { S.que = S.que.filter(function (e) { return e.isConnected; }); piezas().forEach(function (e) { if (S.que.indexOf(e) < 0) S.que.push(e); });
      S.que.forEach(function (e) { S.an.push(e.animate(e.classList.contains("alma-fondo-luz") ? C : A, suma)); }); }
    viejas.forEach(function (a) { a.cancel(); });
    clearTimeout(S.fin); S.fin = setTimeout(llega, Math.max(0, o.delay + o.duration) + 20);
  }
  function llega() {
    if (S.meta > 0) { h.setAttribute("data-salud-va", "on"); calla(true); return; }
    limpia();
    var f = S.luego; S.luego = null; if (f) f();
  }
  function limpia() {
    clearTimeout(S.fin); S.an.forEach(function (a) { a.cancel(); }); S.an = []; S.que = []; S.t = null; S.meta = 0;
    calla(false); h.removeAttribute("data-salud-va"); h.removeAttribute("data-salud-calma");
    if (S.piso) S.piso.remove();
    if (S.antes) guarda(0);
    /* se giró en Health: Alma y sus botones se acomodan con el inicio ya en su lugar */
    if (S.girado) { S.girado = false; w.dispatchEvent(new Event("resize")); }
  }
  function tramo(t) {
    if (!S.sabe || !bueno(t) || t.n < S.n) return;   // uno viejo no manda
    clearTimeout(S.pedido); S.pedido = 0;
    if (t.n === S.n && S.t) return;
    S.n = t.n; S.t = t;
    var va = t.meta > 0, antes = S.meta; S.meta = t.meta;
    if (va && antes && h.getAttribute("data-salud-va") === "on") { guarda(t.meta); return; }   // entre Health y Body el inicio ya está arriba: no se mueve nada
    h.setAttribute("data-salud-va", va ? "va" : "vuelve"); calla(false);
    mueve(); if (va || antes) guarda(t.meta);
  }

  /* ── Pedir el viaje ── */
  function banda() {
    var n = $("#tb-menu"), H = w.innerHeight, W = w.innerWidth, fr = $("#tb-apps"); if (!n || !fr) return { banda: 96, lado: "abajo" };
    var r = fr.getBoundingClientRect(), P = perilla(fr), mas = P ? Math.ceil(P.R * .3) : 10;   // el menú está quieto en la pantalla durante todo el viaje; la lupa de la rueda, en uso, se asoma .3 de su radio
    if (h.hasAttribute("data-ini-lado")) return r.left < W / 2 ? { banda: Math.round(r.right + mas), lado: "izquierda" } : { banda: Math.round(W - r.left + mas), lado: "derecha" };
    return { banda: Math.round(H - r.top + mas), lado: "abajo" };
  }
  function ir(meta) {
    if (meta > 0 && !S.sabe) return comoSiempre();
    if (!meta && !S.t) return;
    if (meta > 0 && !S.t && !libre()) return cuandoLibre(function () { ir(meta); }, comoSiempre);
    if (!S.antes && meta > 0 && menu()) S.antes = menu().sel();
    var b = banda(); clearTimeout(S.pedido);
    S.pedido = setTimeout(meta ? comoSiempre : limpia, ESPERA_MS);
    nativa({ accion: "camara_salud", meta: meta, banda: b.banda, lado: b.lado });
  }
  /* El Tablero se cierra antes de bajar: se espera a que Alma llegue a su lugar */
  function cuandoLibre(si, no) { var n = 0; (function mira() { if (libre()) return si(); if (++n > 15) return no(); setTimeout(mira, 60); })(); }
  function comoSiempre() { clearTimeout(S.pedido); S.pedido = 0; if (!S.t) S.antes = null; nativa({ accion: "health" }); }

  /* El Centro de mando se abre en el inicio: primero se vuelve, y al llegar se abre */
  d.addEventListener("click", function (e) {
    if (!S.meta || !e.target.closest || !e.target.closest("#tb-b-pend")) return;
    e.preventDefault(); e.stopImmediatePropagation(); vuelveY(function () { if (w.SANav && SANav.pendientes) SANav.pendientes(); });
  }, true);
  ["pointerdown", "pointerup"].forEach(function (k) { d.addEventListener(k, function (e) { if (S.meta > 0 && e.target.closest && e.target.closest("#tb-b-pend")) e.stopImmediatePropagation(); }, true); });
  function vuelveY(f) { S.luego = f; ir(0); }
  /* Alma se ocupa (una llamada, el chat): la cámara vuelve con ella */
  if (w.MutationObserver) new MutationObserver(function () { if (S.meta > 0 && h.classList.contains("san-ocupada")) ir(0); }).observe(h, { attributes: true, attributeFilter: ["class"] });
  var luego = 0;
  w.addEventListener("resize", function () {
    if (!S.t) return; S.girado = true; clearTimeout(luego);
    luego = setTimeout(function () { if (!S.t) return; mueve(); var m = menu(); if (S.meta > 0) { if (m) guarda(S.meta); ir(S.meta); } }, 120);
  });
  w.addEventListener("alma:volver-inicio", function () { if (S.t) limpia(); });
  d.addEventListener("keydown", function (e) { if (e.key === "Escape" && S.meta > 0) ir(0); });

  w.AlmaSaludEscena = {
    /* la app dice si sabe hacerlo (saludEnEscena en su estado): Health y Body salen en el menú (js/alma-tablero.js, solo: "salud") */
    bandera: function (si) {
      si = !!si; if (si && !S.sabe) nativa({ accion: "camara_salud", que: "carga" });   // la página empieza en el inicio
      if (!si && S.t) limpia();
      S.sabe = si; if (h.hasAttribute("data-salud") !== si) { h.toggleAttribute("data-salud", si); if (w.AlmaTablero && AlmaTablero.menuVer) AlmaTablero.menuVer(); }
    },
    ir: ir, tramo: tramo, punto: punto, dura: dura,
    no: function () { if (S.pedido) comoSiempre(); },
    corta: function () { if (S.t) limpia(); },
    estado: function () { return { sabe: S.sabe, meta: S.meta, n: S.n, va: h.getAttribute("data-salud-va") || "" }; }
  };
})(window, document);
