/* MAPA DEL DÍA (Juan, 28-dic-2026; Decisión 235 (docs/decisiones/235-mapa-del-dia.md)): lo primero que se ve al abrir Spacio AM. Un mapa que se toca con las rutas de
   Epi, lo que no cuadra y con qué se arregla; al deslizar (o con los dos puntos de arriba) queda «Lo de hoy», el inicio de
   siempre, que sigue montado debajo sin ningún cambio.
   Se monta con SAMapaDia.hub({ vista, H, hub }) desde componentDidUpdate de index.html. No pide nada a Epi por su cuenta: usa lo
   que ya trajo hoyCargar (con la sesión de la persona: lo que cada una ve lo recorta Epi). Solo pide al Hub dónde queda cada
   propiedad (mapaLugares). Pasar un trabajo: mapaPasar (apps-script/mapadeldia.js) o hoyAsignar, siempre después de confirmar.
   Las reglas (rutas, problemas, quién puede) viven en js/mapa-del-dia-reglas.js; las calles, en js/mapa-guatemala.js.
   Piezas con nombre, para el Reporte vivo: mapa, filtros, hoja, cifras y secciones (data-pieza). */
(function (w) {
  "use strict";
  if (w.SAMapaDia) return;   // la plantilla puede correr dos veces los scripts del encabezado: un solo mapa
  var d = document, NS = "http://www.w3.org/2000/svg", EPI = "https://epi.spacioam.com/", R = w.MapaDelDia;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var quieto = function () { return !!w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches; };
  var S = { pag: 0, mas: 0, seg: "arreglar", per: "", sel: [], aro: null, v: { x: 0, y: 0, k: 40 }, hoja: 0, tocado: false }, PUEDE = null, ultimo = null;   // PUEDE: lo que dijo el servidor (mapaPuede_); null, todavía no contesta
  var M = null, D = null, dentro = false, hub = null, H = {}, ult = {}, coords = null, coordsPide = 0, ficha = null, W = 0, Hh = 0, LADO = false, noClic = 0, arrastra = null;

  /* ── Hora y palabras ── */
  function hora(m) { m = Math.round(m / 5) * 5; return w.SAHora.deHm(Math.floor(m / 60), m % 60); }
  function las(m) { var t = hora(m); return (/^1:/.test(t) ? "la " : "las ") + t; }
  function cuantos(n, uno, varios) { return n + " " + (n === 1 ? uno : varios); }
  function siglas(n) { var p = String(n).split(" ").filter(Boolean); return ((p[0] || "").charAt(0) + (p[1] || "").charAt(0)).toUpperCase(); }
  /* Dos personas con el mismo nombre de pila salen con su apellido. */
  function llama(p) { var u = p.n.split(" ")[0]; return D.personas.filter(function (q) { return q.n.split(" ")[0] === u; }).length > 1 ? p.n : u; }

  /* ── El armazón ── */
  function montar() {
    if (M) return;
    var s = d.createElement("section"); s.id = "mdd"; s.className = "mdd"; s.setAttribute("aria-label", "Mapa del día"); s.setAttribute("data-no-swipe", "");
    s.innerHTML = '<div class="mdd-mapa" data-pieza="mapa"><canvas aria-hidden="true"></canvas><svg class="mdd-capa" role="group" aria-label="Edificios con trabajo"><path class="mdd-fuera" fill-rule="evenodd"/><circle class="mdd-aro"/><g class="mdd-rutas" aria-hidden="true"></g><g class="mdd-pines"></g><g class="mdd-nombres" aria-hidden="true"></g>' +
      '<g class="mdd-asa mdd-centro" tabindex="0" role="button" aria-label="Centro de la zona. Muévelo con las flechas."><circle r="24" class="mdd-dedo"/><circle r="10"/></g><g class="mdd-asa mdd-borde" tabindex="0" role="slider" aria-label="Tamaño de la zona"><circle r="24" class="mdd-dedo"/><circle r="9"/></g></svg>' +
      '<div class="mdd-chips" data-pieza="filtros"></div><div class="mdd-lados"><button type="button" data-ac="aro" aria-pressed="false" aria-label="Elegir una zona en el mapa"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" stroke-dasharray="3 3"/><circle cx="12" cy="12" r="1.6"/></svg></button><button type="button" data-ac="centrar" aria-label="Ver todas las propiedades"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>' +
      '<a class="mdd-cred" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></div>' +
      '<div class="mdd-hoja" data-pieza="hoja"><div class="mdd-cab"><button type="button" class="mdd-tira" data-ac="hoja" aria-label="Subir o bajar la hoja"><i></i></button><div class="mdd-cifras" data-pieza="cifras" role="group" aria-label="Cifras del día"></div></div>' +
      '<div class="mdd-segs" role="tablist" aria-label="Qué ver"><button type="button" role="tab" data-seg="elegidos">Elegidos</button><button type="button" role="tab" data-seg="arreglar">Por arreglar</button><button type="button" role="tab" data-seg="personas">Personas</button><button type="button" role="tab" data-seg="paradas">Paradas</button></div>' +
      '<div class="mdd-cuerpo" data-pieza="secciones" role="tabpanel" aria-label="Detalle" tabindex="-1"></div></div><p class="mdd-aviso" role="status" aria-live="polite"></p><p class="mdd-voz" role="status" aria-live="polite"></p>';
    var p = d.createElement("div"); p.id = "mdd-puntos"; p.className = "mdd-puntos"; p.setAttribute("role", "tablist"); p.setAttribute("aria-label", "Pantallas de Spacio AM");
    p.innerHTML = '<button type="button" role="tab" data-pag="0"><i></i><span>Mapa</span></button><button type="button" role="tab" data-pag="1"><i></i><span>Lo de hoy</span></button>';
    var f = d.createElement("div"); f.id = "mdd-ficha"; f.className = "mdd-velo"; f.hidden = true; f.setAttribute("data-no-swipe", "");
    d.body.appendChild(s); d.body.appendChild(p); d.body.appendChild(f);
    var q = function (x) { return s.querySelector(x); };
    M = { s: s, puntos: p, ficha: f, mapa: q(".mdd-mapa"), cv: q("canvas"), rutas: q(".mdd-rutas"), pines: q(".mdd-pines"), nombres: q(".mdd-nombres"), fuera: q(".mdd-fuera"), aro: q(".mdd-aro"), centro: q(".mdd-centro"), borde: q(".mdd-borde"),
      chips: q(".mdd-chips"), hoja: q(".mdd-hoja"), cifras: q(".mdd-cifras"), segs: q(".mdd-segs"), cuerpo: q(".mdd-cuerpo"), voz: q(".mdd-voz"), aviso: q(".mdd-aviso") };
    M.cx = M.cv.getContext("2d"); M.mide = d.createElement("canvas").getContext("2d");
    d.addEventListener("click", alTocar); gestosMapa(); gestosHoja(); gestosPagina(); teclado();
    /* Su tamaño, no el de la ventana: cambia también cuando la hoja de estilos llega después de los datos. */
    var talla = function () { if (!dentro || M.s.clientWidth === W && M.s.clientHeight === Hh) return; medir(); if (!S.tocado && D) encuadra(0); todo(); };
    if (w.ResizeObserver) new ResizeObserver(talla).observe(s); else w.addEventListener("resize", talla);
    calles();
  }
  function medir() {
    var cab = d.querySelector(".hub-raiz > header"), q = cab && cab.getBoundingClientRect(); if (q && q.height) { M.s.style.top = Math.round(q.bottom) + "px"; M.puntos.style.top = Math.round(q.top) + "px"; }   // debajo del encabezado, esté donde esté
    W = M.s.clientWidth; Hh = M.s.clientHeight; LADO = W >= 900 || (W > Hh && Hh < 480);
    M.s.classList.toggle("mdd-lado", LADO); M.s.setAttribute("data-hoja", S.hoja);
    var dp = Math.min(2.5, w.devicePixelRatio || 1), a = Math.round(W * dp), b = Math.round(Hh * dp);
    if (M.cv.width !== a || M.cv.height !== b) { M.cv.width = a; M.cv.height = b; }
  }

  /* ── Las calles de verdad: se arman una vez en km y se pintan con la vista ── */
  var C = null;
  function calles() {
    var s = d.createElement("script"); s.src = "js/mapa-guatemala.js?v=2026-12-28-calles"; s.async = true;
    s.onload = armarCalles; s.onerror = function () { s.remove(); };   // sin las calles el mapa sigue: las propiedades y las rutas se ven igual
    d.head.appendChild(s);
  }
  function lee(t, q, cada) {
    var AB = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_", ix = {}, i = 0, x = 0, y = 0, k; for (k = 0; k < 64; k++) ix[AB.charAt(k)] = k;
    function num() { var v = 0, sh = 0, c; do { c = ix[t.charAt(i++)]; v |= (c & 31) << sh; sh += 5; } while (c & 32); return v & 1 ? -((v + 1) >> 1) : v >> 1; }
    while (i < t.length) { var n = num(), l = []; while (n--) { x += num(); y += num(); l.push(x / q, y / q); } cada(l); }
  }
  function armarCalles() {
    var g = w.SAMapaGuatemala; if (!g || C) return;
    var linea = function (P, l, cierra) { P.moveTo(l[0], l[1]); for (var i = 2; i < l.length; i += 2) P.lineTo(l[i], l[i + 1]); if (cierra) P.closePath(); };
    C = { c: g.c.map(function () { return {}; }), v: new Path2D(), a: new Path2D() };
    /* Por cuadros de 4 km: solo se pinta lo que está a la vista. */
    g.c.forEach(function (t, n) { lee(t, g.q, function (l) {
      var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (var i = 0; i < l.length; i += 2) { x0 = Math.min(x0, l[i]); x1 = Math.max(x1, l[i]); y0 = Math.min(y0, l[i + 1]); y1 = Math.max(y1, l[i + 1]); }
      var k = Math.floor(x0 / 4) + "," + Math.floor(y0 / 4), z = C.c[n][k] || (C.c[n][k] = { p: new Path2D(), x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 });
      linea(z.p, l); z.x0 = Math.min(z.x0, x0); z.x1 = Math.max(z.x1, x1); z.y0 = Math.min(z.y0, y0); z.y1 = Math.max(z.y1, y1);
    }); });
    lee(g.v, g.q, function (l) { linea(C.v, l, true); }); lee(g.a, g.q, function (l) { linea(C.a, l); });
    pide();
  }
  var tk = {};
  function tono(n) { return tk[n] || (tk[n] = getComputedStyle(d.documentElement).getPropertyValue("--mapa-" + n).trim()); }
  function pintaCalles() {
    var cx = M.cx, dp = M.cv.width / W, k = S.v.k * dp, u = 1 / S.v.k, ox = M.cv.width / 2 - S.v.x * k, oy = M.cv.height / 2 - S.v.y * k;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.fillStyle = tono("base"); cx.fillRect(0, 0, M.cv.width, M.cv.height);
    if (!C) return;
    var en = function (px) { cx.setTransform(k, 0, 0, k, ox + px * dp, oy + px * 1.3 * dp); };
    var x0 = S.v.x - W / 2 * u, x1 = S.v.x + W / 2 * u, y0 = S.v.y - Hh / 2 * u, y1 = S.v.y + Hh / 2 * u;
    var veo = function (n) { return Object.keys(C.c[n]).map(function (q) { return C.c[n][q]; }).filter(function (z) { return z.x0 < x1 && z.x1 > x0 && z.y0 < y1 && z.y1 > y0; }); };
    cx.lineCap = cx.lineJoin = "round";
    /* Clay: los verdes hundidos y las calles en relieve suave; las grandes, más anchas y claras. */
    en(0); cx.fillStyle = "black"; cx.globalAlpha = .22; cx.fill(C.v); en(-1); cx.strokeStyle = tono("linea"); cx.globalAlpha = .35; cx.lineWidth = u; cx.stroke(C.v);
    en(0); cx.strokeStyle = tono("vidrio"); cx.globalAlpha = .5; cx.lineWidth = Math.max(.05, 3 * u); cx.stroke(C.a);
    var gr = [[.030, 3.4, .95], [.024, 2.5, .85], [.018, 1.8, .72], [.013, 1.2, .55], [.008, .8, .42]], desde = [0, 0, 0, 16, 62];
    for (var n = 4; n >= 0; n--) {
      if (S.v.k < desde[n]) continue;
      var an = Math.max(gr[n][0], gr[n][1] * u * (S.v.k < 30 ? .7 : 1)), asoma = desde[n] ? Math.min(1, (S.v.k - desde[n]) / (desde[n] * .35)) : 1, zs = veo(n), i;
      if (n < 4) { en(1.4); cx.strokeStyle = "black"; cx.globalAlpha = .3 * asoma; cx.lineWidth = an + u; for (i = 0; i < zs.length; i++) cx.stroke(zs[i].p); }
      en(0); cx.strokeStyle = tono(n < 2 ? "vidrio" : "linea"); cx.globalAlpha = gr[n][2] * asoma; cx.lineWidth = an; for (i = 0; i < zs.length; i++) cx.stroke(zs[i].p);
    }
    cx.globalAlpha = 1;
  }

  /* ── La vista: km → pantalla. Un solo cuadro de animación para todo ── */
  function kmX(l) { return (l.lng + 90.515) * 107.7; } function kmY(l) { return -(l.lat - 14.6095) * 110.6; }
  function sx(x) { return (x - S.v.x) * S.v.k + W / 2; } function sy(y) { return (y - S.v.y) * S.v.k + Hh / 2; }
  function wx(px) { return (px - W / 2) / S.v.k + S.v.x; } function wy(py) { return (py - Hh / 2) / S.v.k + S.v.y; }
  function acota(k) { return Math.max(5, Math.min(420, k)); }
  function radio(r) { return Math.max(.4, Math.min(12, r)); }
  var cuadro = 0, vuelo = null;
  function pide() { if (!cuadro) cuadro = w.requestAnimationFrame(pinta); }
  function pinta(t) {
    cuadro = 0; if (!dentro || !W || S.pag && !arrastra) return;
    if (vuelo) { vuelo.t0 = vuelo.t0 || t; var u = Math.min(1, (t - vuelo.t0) / vuelo.ms), e = 1 - Math.pow(1 - u, 3), a = vuelo.a, b = vuelo.b; S.v = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, k: a.k * Math.pow(b.k / a.k, e) }; if (u >= 1) vuelo = null; }
    pintaCalles(); pintaCapa(); if (vuelo) pide();
  }
  function vuela(b, ms) { if (!ms || quieto()) { vuelo = null; S.v = b; } else vuelo = { a: S.v, b: b, ms: ms }; pide(); }
  /* Lo que queda libre de mapa: sin la hoja ni los filtros. */
  function hueco() { var t = M.hoja.offsetTop, l = M.hoja.offsetLeft; return LADO ? { x0: 40, y0: 74, x1: l - 60, y1: Hh - 104 } : { x0: 36, y0: 82, x1: W - 40, y1: t - (S.hoja ? 26 : 44) }; }
  function encuadra(ms, ls) {
    ls = (ls || cerca()).filter(function (l) { return l.lat; }); if (!ls.length || !W) return;
    var xs = ls.map(kmX), ys = ls.map(kmY), a = Math.min.apply(0, xs), b = Math.max.apply(0, xs), c = Math.min.apply(0, ys), e = Math.max.apply(0, ys), g = hueco(), an = Math.max(60, g.x1 - g.x0), al = Math.max(60, g.y1 - g.y0);
    var k = acota(Math.min(an / Math.max(b - a, .5), al / Math.max(e - c, .5), 170));
    vuela({ x: (a + b) / 2 - ((g.x0 + g.x1) / 2 - W / 2) / k, y: (c + e) / 2 - ((g.y0 + g.y1) / 2 - Hh / 2) / k, k: k }, ms);
  }
  /* Lo que está muy lejos del resto (Antigua, la costa) no achica la ciudad: tiene su botón. */
  function cerca() {
    var ls = D.lugares.filter(function (l) { return l.lat; }); if (ls.length < 3) return ls;
    var med = function (v) { v = v.slice().sort(function (a, b) { return a - b; }); return v[Math.floor(v.length / 2)]; }, mx = med(ls.map(kmX)), my = med(ls.map(kmY));
    var dd = function (l) { return Math.hypot(kmX(l) - mx, kmY(l) - my); }, tope = Math.max(8, 2.5 * med(ls.map(dd)));
    return ls.filter(function (l) { return dd(l) <= tope; });
  }
  function lejos() { var c = cerca(), z = {}; D.lugares.forEach(function (l) { if (l.lat && c.indexOf(l) < 0) (z[l.zona] = z[l.zona] || []).push(l); }); return z; }

  /* Quién está en lo que se mira: lo tocado manda; si no, la zona; si no, todo. */
  function en(l) { return S.sel.length ? S.sel.indexOf(l.k) >= 0 : S.aro ? !!l.lat && Math.hypot(kmX(l) - S.aro.x, kmY(l) - S.aro.y) <= S.aro.r : true; }
  function el(n, cls, h) { var e = d.createElementNS(NS, n); if (cls) e.setAttribute("class", cls); if (h != null) e.innerHTML = h; return e; }
  function persona(id) { return D.personas.filter(function (p) { return p.id === id; })[0]; }

  /* ── La capa del mapa: los pines se crean al cambiar los datos y con el dedo solo se mueven ── */
  function armarCapa() {
    var foco = d.activeElement && d.activeElement.getAttribute && M.pines.contains(d.activeElement) && d.activeElement.getAttribute("data-lugar");
    M.pines.textContent = M.nombres.textContent = M.rutas.textContent = "";
    D.lugares.forEach(function (l) {
      if (!l.lat) return; l.wx = kmX(l); l.wy = kmY(l);
      l.g = el("g", "mdd-pin", '<rect class="mdd-dedo" x="-24" y="-24" width="48" height="48"/><rect class="mdd-halo" x="-21" y="-21" width="42" height="42" rx="15"/><rect class="mdd-c" x="-16" y="-16" width="32" height="32" rx="11"/><text y="4.8"></text>');
      l.g.setAttribute("tabindex", "0"); l.g.setAttribute("role", "button"); l.g.setAttribute("data-lugar", l.k); M.pines.appendChild(l.g);
      l.tx = el("text"); l.tx.textContent = l.ed + (l.aprox ? " (aprox.)" : ""); M.nombres.appendChild(l.tx); if (foco === l.k) l.g.focus({ preventScroll: true });
    });
    D.rutas = D.personas.filter(function (p) { return p.ts.length; }).map(function (p) {
      var ls = []; p.ts.forEach(function (t) { if (t.lugar.lat && ls[ls.length - 1] !== t.lugar) ls.push(t.lugar); });
      var g = el("g", "mdd-ruta", '<path class="mdd-r0"/><path class="mdd-r1"/>'), f = el("g", "mdd-ini", '<circle r="12"/><text y="4">' + esc(siglas(p.n)) + "</text>"); M.rutas.appendChild(g); M.rutas.appendChild(f);
      return { p: p, ls: ls, g: g, f: f };
    });
  }
  /* Dos edificios vecinos vistos de lejos se apartan lo justo para poder tocarlos; al acercar, cada uno vuelve a su lugar. */
  function aparta(ls) {
    ls.forEach(function (l) { l.px = sx(l.wx); l.py = sy(l.wy); });
    for (var v = 0; v < 10; v++) { var toco = false;
      for (var i = 0; i < ls.length; i++) for (var j = i + 1; j < ls.length; j++) {
        var a = ls[i], b = ls[j], dx = b.px - a.px, dy = b.py - a.py, q = Math.hypot(dx, dy); if (q >= 36) continue;
        if (q < .5) { dx = Math.cos(j * 2.4); dy = Math.sin(j * 2.4); q = 1; } var m = (36.5 - q) / 2 / q; toco = true; a.px -= dx * m; a.py -= dy * m; b.px += dx * m; b.py += dy * m;
      }
      if (!toco) break;
    }
  }
  /* La línea une las paradas en su orden; no es el camino calle por calle. */
  function trazo(ls) { return ls.map(function (b, i) { var x1 = b.px, y1 = b.py; if (!i) return "M" + x1.toFixed(1) + " " + y1.toFixed(1); var a = ls[i - 1], x0 = a.px, y0 = a.py; return "Q" + ((x0 + x1) / 2 - (y1 - y0) * .16).toFixed(1) + " " + ((y0 + y1) / 2 + (x1 - x0) * .16).toFixed(1) + " " + x1.toFixed(1) + " " + y1.toFixed(1); }).join(""); }
  function pintaCapa() {
    if (!D) return;
    var mal = {}, ocupa = [], per = S.per && persona(S.per); M.mide.font = "600 12px Montserrat,system-ui,sans-serif";
    D.problemas.forEach(function (x) { mal[x.t.lugar.k] = 1; });
    var con = D.lugares.filter(function (l) { return l.lat; }); aparta(con);
    var vis = con.map(function (l) {
      var ts = per ? l.ts.filter(function (t) { return t.per === per; }) : l.ts;
      return { l: l, ts: ts, hay: en(l) && ts.length > 0, x: l.px, y: l.py, mal: !!mal[l.k], sel: S.sel.indexOf(l.k) >= 0 };
    });
    vis.forEach(function (o) {
      var l = o.l, lista = l.ts.every(function (t) { return t.hecha; }), cls = "mdd-pin" + (o.mal ? " mal" : "") + (o.sel ? " sel" : "") + (o.hay ? "" : " apaga") + (lista ? " lista" : "");
      var tx = lista ? "✓" : String(per && o.ts.length ? per.ts.indexOf(o.ts[0]) + 1 : l.ts.length);
      l.g.setAttribute("transform", "translate(" + o.x.toFixed(1) + " " + o.y.toFixed(1) + ")");
      if (l.pinta !== cls + tx) { l.pinta = cls + tx; l.g.setAttribute("class", cls); l.g.lastChild.textContent = tx; l.g.setAttribute("aria-pressed", o.sel);
        l.g.setAttribute("aria-label", l.ed + ", " + l.zona + ": " + cuantos(l.ts.length, "trabajo", "trabajos") + (o.mal ? ", hay algo por arreglar" : "") + (l.aprox ? ", lugar aproximado" : "")); }
      ocupa.push([o.x - 18, o.y - 18, o.x + 18, o.y + 18]);
    });
    var libre = function (c, aire) { return !ocupa.some(function (q) { return c[0] + aire < q[2] && c[2] - aire > q[0] && c[1] + aire < q[3] && c[3] - aire > q[1]; }); };
    /* Los nombres que caben sin encimarse (arriba, abajo o al lado del pin); primero lo elegido y lo que hay que arreglar. */
    vis.slice().sort(function (a, b) { return (b.sel - a.sel) || (b.mal - a.mal) || (b.l.ts.length - a.l.ts.length); }).forEach(function (o) {
      var t = o.l.tx, an = (o.l.an = o.l.an || M.mide.measureText(t.textContent).width + 6), c = null;
      if (o.hay && (S.v.k > 20 || o.sel)) [[-an / 2, 18], [20, -8], [-an - 20, -8], [-an / 2, -36]].some(function (q) { var k = [o.x + q[0], o.y + q[1], o.x + q[0] + an, o.y + q[1] + 17]; if (k[0] < 2 || k[2] > W - 2 || !libre(k, 0)) return false; c = k; return true; });
      if (c) { ocupa.push(c); t.setAttribute("x", (c[0] + an / 2).toFixed(1)); t.setAttribute("y", (c[1] + 13).toFixed(1)); } t.style.display = c ? "" : "none";
    });
    D.rutas.forEach(function (r) {
      var on = per ? per === r.p : r.ls.some(en), t = trazo(r.ls), a = r.ls[0], pos = null; r.g.firstChild.setAttribute("d", t); r.g.lastChild.setAttribute("d", t);
      r.g.setAttribute("class", "mdd-ruta" + (per && on ? " foco" : on ? "" : " apaga"));
      if (a && on) [[-22, -22], [22, -22], [-22, 22], [22, 22], [0, -33], [-33, 0], [33, 0]].some(function (q) { var x = a.px + q[0], y = a.py + q[1], c = [x - 12, y - 12, x + 12, y + 12]; if (!libre(c, 3)) return false; pos = [x, y]; ocupa.push(c); return true; });
      r.f.style.display = pos ? "" : "none"; if (pos) r.f.setAttribute("transform", "translate(" + pos[0].toFixed(1) + " " + pos[1].toFixed(1) + ")");
    });
    var z = S.aro && !S.sel.length; M.s.classList.toggle("con-aro", !!z);
    if (z) {
      var X = sx(S.aro.x), Y = sy(S.aro.y), q = S.aro.r * S.v.k, km = S.aro.r.toFixed(1); M.aro.setAttribute("cx", X); M.aro.setAttribute("cy", Y); M.aro.setAttribute("r", q);
      M.fuera.setAttribute("d", "M0 0H" + W + "V" + Hh + "H0ZM" + (X - q) + " " + Y + "a" + q + " " + q + " 0 1 0 " + 2 * q + " 0a" + q + " " + q + " 0 1 0 " + -2 * q + " 0Z");
      M.centro.setAttribute("transform", "translate(" + X + " " + Y + ")"); M.borde.setAttribute("transform", "translate(" + (X + q * .7071) + " " + (Y + q * .7071) + ")");
      M.borde.setAttribute("aria-valuemin", ".4"); M.borde.setAttribute("aria-valuemax", "12"); M.borde.setAttribute("aria-valuenow", km); M.borde.setAttribute("aria-valuetext", km.replace(".", ",") + " km");
    }
  }

  /* ── Lo que dice la hoja ── */
  var TIT = {
    sin: function (x) { return [x.t.clase === "limpieza" ? "Nadie limpia " + x.t.corto : "Sin persona: " + x.t.tipo + " en " + x.t.corto, (x.t.sale ? "Sale un huésped" : "Está en Epi sin persona") + (x.t.entra ? " y ese mismo día entra otro" : "")]; },
    ausente: function (x) { return [llama(x.p) + " no está ese día", "Tiene " + x.t.corto + (x.t.entra ? " y entra un huésped" : "")]; },
    inactiva: function (x) { return [llama(x.p) + " ya no está en el equipo", "Tiene " + x.t.corto]; },
    tarde: function (x) { return [x.t.corto + " terminaría tarde", llama(x.p) + " acabaría cerca de " + las(x.t.fin) + " y entra un huésped"]; },
    larga: function (x) { return ["A " + llama(x.p) + " no le cabe la ruta", cuantos(x.p.ts.length, "trabajo", "trabajos") + "; acabaría cerca de " + las(x.p.fin)]; }
  };
  function marcas(t) { return (t.entra ? '<span class="mdd-m">Entra un huésped</span>' : "") + (t.hecha ? '<span class="mdd-m ok">Cerrada</span>' : !D.esHoy && !t.nueva && t.estado !== "confirmada" ? '<span class="mdd-m">Tentativa</span>' : ""); }
  function fila(t) {
    var n = t.per ? t.per.ts.indexOf(t) + 1 : "!";
    return '<button type="button" class="mdd-fila" data-ac="trabajo" data-d="' + esc(t.id) + '" data-k="t' + esc(t.id) + '"><b class="mdd-n' + (D.problemas.some(function (x) { return x.t === t; }) ? " mal" : "") + '">' + (t.hecha ? "✓" : n) + '</b><span class="mdd-tx"><strong>' + esc(t.corto) + "</strong><small>" +
      esc(t.nueva ? "Limpieza sin programar" : t.tipo + (t.per ? " · cerca de " + las(t.ini) : " · sin persona")) + "</small>" + marcas(t) + '</span><i aria-hidden="true">›</i></button>';
  }
  function vacio(t, s) { return '<div class="mdd-vacio"><strong>' + esc(t) + "</strong><p>" + esc(s) + "</p></div>"; }
  var SEC = {
    elegidos: function () {
      return D.lugares.filter(function (l) { return S.sel.indexOf(l.k) >= 0; }).map(function (l) {
        var g = {}; l.ts.forEach(function (t) { if (t.per) g[llama(t.per)] = 1; }); var fin = Math.max.apply(0, l.ts.map(function (t) { return t.fin || 0; })), q = Object.keys(g);
        return '<section class="mdd-bl"><h3>' + esc(l.ed) + " <small>" + esc(l.zona) + "</small></h3><p>" + cuantos(l.ts.length, "trabajo", "trabajos") + (q.length ? " · " + esc(q.join(" y ")) : "") + (fin ? " · termina cerca de " + las(fin) : "") + "</p>" + l.ts.map(fila).join("") + "</section>";
      }).join("");
    },
    arreglar: function (c) {
      var dia = D.esHoy ? "hoy" : "mañana";
      if (!D.trabajos.length) return vacio("Sin trabajos " + dia, "Epi no tiene nada programado para " + dia + ".");
      if (!c.trabajos) return vacio("Aquí no hay trabajos", "Mueve la zona o quita el filtro.");
      if (!c.problemas.length) return vacio("Nada por arreglar", "Todo lo que se ve tiene persona y le da tiempo.");
      return c.problemas.map(function (x) { var t = TIT[x.k](x); return '<button type="button" class="mdd-prob" data-ac="trabajo" data-d="' + esc(x.t.id) + '" data-k="p' + esc(x.id) + '"><span class="mdd-tx"><strong>' + esc(t[0]) + "</strong><small>" + esc(t[1]) + '</small></span><em>Resolver</em></button>'; }).join("");
    },
    personas: function () {
      var tope = Math.max.apply(0, [240].concat(D.personas.map(function (p) { return p.min; }))), aqui = function (p) { return p.ts.filter(function (t) { return en(t.lugar) && (!S.per || S.per === p.id); }).reduce(function (a, t) { return a + t.dur; }, 0); };
      var con = D.personas.filter(function (p) { return p.ts.length; }).sort(function (a, b) { return b.min - a.min; }), sin = D.personas.filter(function (p) { return !p.ts.length && p.limpia; });
      return (con.length ? con.map(function (p) {
        return '<button type="button" class="mdd-per" data-ac="persona" data-d="' + esc(p.id) + '" data-k="v' + esc(p.id) + '" aria-pressed="' + (S.per === p.id) + '"><span><strong>' + esc(p.n) + "</strong><small>" + cuantos(p.ts.length, "trabajo", "trabajos") + " · acaba cerca de " + las(p.fin) + (p.ausente ? " · ausente" : "") + '</small></span><span class="mdd-barra"><i style="width:' + (p.min / tope * 100).toFixed(1) + '%"></i><b style="width:' + (aqui(p) / tope * 100).toFixed(1) + '%"></b></span></button>';
      }).join("") : vacio("Nadie tiene ruta", "Cuando Epi programe el día, aquí sale cada persona.")) +
        (sin.length ? '<p class="mdd-nota">Sin trabajos: ' + sin.map(function (p) { return esc(llama(p)) + (p.ausente ? " (ausente)" : p.descansa ? " (descansa)" : ""); }).join(", ") + ".</p>" : "");
    },
    paradas: function (c) {
      var bl = function (t, ts) { return ts.length ? '<section class="mdd-bl"><h3>' + esc(t) + "</h3>" + ts.map(fila).join("") + "</section>" : ""; };
      return bl("Sin persona", c.ts.filter(function (t) { return !t.per; })) + D.personas.map(function (p) { return bl(p.n, p.ts.filter(function (t) { return c.ts.indexOf(t) >= 0; })); }).join("") || vacio("Aquí no hay paradas", "Mueve la zona o quita el filtro.");
    }
  };
  function pon(nodo, html) {   // repinta sin perder el foco ni el lugar
    if (nodo._h === html) return; var a = d.activeElement, k = a && nodo.contains(a) && a.getAttribute("data-k"), t = nodo.scrollTop; nodo.innerHTML = nodo._h = html; nodo.scrollTop = t;
    if (k) (porK(nodo, k) || M.cuerpo).focus({ preventScroll: true });
  }
  function porK(nodo, k) { return [].filter.call(nodo.querySelectorAll("[data-k]"), function (x) { return x.getAttribute("data-k") === k; })[0]; }
  function pintaHoja() {
    var falla = !H.cfg && H.errEpi, carga = !D && !falla; M.s.setAttribute("data-estado", falla ? "error" : carga ? "carga" : "listo"); M.cuerpo.setAttribute("aria-busy", carga); M.segs.hidden = !D;
    if (!D) {
      pon(M.cifras, ["Trabajos", "Entran", "Salen", "Por arreglar"].map(function (t) { return '<div><b class="mdd-esq"></b><span>' + t + "</span></div>"; }).join("")); pon(M.chips, "");
      pon(M.cuerpo, falla ? '<div class="mdd-vacio"><strong>No pude leer Epi</strong><p>El mapa necesita la ruta del día. Lo demás sigue en «Lo de hoy».</p><button type="button" class="mdd-bot" data-ac="reintentar" data-k="r0">Reintentar</button></div>' : '<i class="mdd-esq r"></i><i class="mdd-esq r"></i>');
      return;
    }
    var c = R.cifras(D, { per: S.per }, en), f = !!(S.per || S.sel.length || S.aro), seg = !S.sel.length && S.seg === "elegidos" ? "arreglar" : S.seg;
    pon(M.cifras, [[c.trabajos, "Trabajos", f ? " de " + c.de : ""], [c.entran, "Entran", ""], [c.salen, "Salen", ""], [c.problemas.length, "Por arreglar", ""]].map(function (x, i) { return "<div" + (i === 3 && x[0] ? ' class="mal"' : "") + "><b>" + x[0] + (x[2] ? "<small>" + x[2] + "</small>" : "") + "</b><span>" + x[1] + "</span></div>"; }).join(""));
    [].forEach.call(M.segs.querySelectorAll("[data-seg]"), function (b) { var s = b.getAttribute("data-seg"); if (s === "elegidos") b.hidden = !S.sel.length; b.setAttribute("aria-selected", s === seg); b.tabIndex = s === seg ? 0 : -1; });
    var act = M.segs.querySelector('[data-seg="' + seg + '"]'); if (w.SAMov && w.SAMov.insignia && act.offsetWidth) w.SAMov.insignia(M.segs, act);
    pon(M.cuerpo, SEC[seg](c) + (seg === "paradas" || seg === "personas" ? '<p class="mdd-nota">Las horas son un cálculo: las paradas en orden, con el tiempo por habitación y el traslado que usa Epi. Las líneas del mapa muestran el orden de las paradas, no las calles.</p>' : "") + (D.sin.length ? '<p class="mdd-nota">' + cuantos(D.sin.length, "propiedad no tiene", "propiedades no tienen") + " lugar en el mapa (" + esc(D.sin.map(function (l) { return l.ed; }).join(", ")) + "); están en Paradas.</p>" : ""));
    /* Los filtros puestos, cada uno con su salida, y lo que queda lejos */
    var z = lejos(), per = S.per && persona(S.per), ch = '<div class="mdd-dias" role="group" aria-label="Día">' + ["Hoy", "Mañana"].map(function (t, i) { return '<button type="button" data-ac="dia" data-d="' + i + '" data-k="d' + i + '" aria-pressed="' + (S.mas === i) + '">' + t + "</button>"; }).join("") + "</div>";
    if (per) ch += '<button type="button" class="on" data-ac="persona" data-d="' + esc(per.id) + '" data-k="cp" aria-label="Quitar el filtro de ' + esc(per.n) + '">' + esc(llama(per)) + " ✕</button>";
    if (S.sel.length) ch += '<button type="button" class="on" data-ac="soltar" data-k="cs" aria-label="Soltar lo elegido">' + cuantos(S.sel.length, "elegido", "elegidos") + " ✕</button>";
    Object.keys(z).forEach(function (n, i) { ch += '<button type="button" data-ac="lejos" data-d="' + esc(n) + '" data-k="l' + i + '">' + esc(n) + " · " + z[n].reduce(function (a, l) { return a + l.ts.length; }, 0) + " ›</button>"; });
    if (H.cfg === H.cfgCopia) ch += '<span class="mdd-act"><i></i>Actualizando…</span>'; else if (H.errEpi) ch += '<button type="button" data-ac="reintentar" data-k="r1">Epi no contestó · Reintentar</button>';
    pon(M.chips, ch); M.s.querySelector('[data-ac="aro"]').setAttribute("aria-pressed", !!S.aro);
    clearTimeout(M.dt); M.dt = setTimeout(function () { M.voz.textContent = cuantos(c.trabajos, "trabajo", "trabajos") + ", " + c.problemas.length + " por arreglar"; }, 500);
  }
  function todo() { if (!dentro) return; pintaHoja(); pide(); }

  /* ── Datos ── */
  function hoyMas(n) { var x = new Date(hub.hoyISO() + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  function datos() {
    if (!H.cfg || !w.SCHED || !R) { D = null; return; }
    var antes = D && D.fecha; D = R.dia({ cfg: H.cfg, hechas: H.hechas, lugares: coords || [], fecha: hoyMas(S.mas), hoy: hub.hoyISO(), SCHED: w.SCHED });
    S.sel = S.sel.filter(function (k) { return D.lugares.some(function (l) { return l.k === k; }); }); if (S.per && !(persona(S.per) || { ts: [] }).ts.length) S.per = "";
    armarCapa(); if (antes !== D.fecha) S.tocado = false;
    if (!S.tocado) setTimeout(function () { if (dentro && D && !S.tocado) encuadra(antes ? 420 : 0); }, 0);
  }
  function pideLugares() {
    if (coords || PUEDE === false || Date.now() - coordsPide < 60000) return; coordsPide = Date.now();
    hub.hubApi("mapaLugares", {}).then(function (r) {
      if (r && r.no_puede) { PUEDE = false; return delHub(ultimo); }   // el inicio de siempre
      if (!r || !r.ok || !Array.isArray(r.lugares)) return;
      if (!M) S.pag = 1;   // ya estaba viendo «Lo de hoy»: el mapa queda a un deslizar, sin saltarle encima
      PUEDE = true; coords = r.lugares; ult = {}; delHub(ultimo);
    }).catch(function () {});   // sin ellas, el centro de cada zona, y lo dice: «(aprox.)»
  }

  /* ── Lo que se toca ── */
  function alTocar(e) {
    if (e.target === M.ficha) return cierra();
    var b = e.target.closest && e.target.closest("[data-ac],[data-seg],[data-pag]"); if (!b || !(M.s.contains(b) || M.puntos.contains(b) || M.ficha.contains(b)) || Date.now() - noClic < 80) return;
    if (b.hasAttribute("data-pag")) return ir(+b.getAttribute("data-pag"));
    if (b.hasAttribute("data-seg")) { S.seg = b.getAttribute("data-seg"); M.cuerpo.scrollTop = 0; if (!S.hoja && !LADO) sube(1); return todo(); }
    AC[b.getAttribute("data-ac")](b.getAttribute("data-d"), b);
  }
  var AC = {
    hoja: function () { sube(S.hoja ? 0 : 1); },
    dia: function (n) { S.mas = +n; S.sel = []; S.per = ""; S.aro = null; datos(); todo(); },
    persona: function (id) { S.per = S.per === id ? "" : id; var r = S.per && D.rutas.filter(function (x) { return x.p.id === S.per; })[0]; encuadra(420, r && r.ls.length ? r.ls : null); todo(); },
    soltar: function () { S.sel = []; if (S.seg === "elegidos") S.seg = S.antes || "arreglar"; todo(); },
    aro: function () { if (S.aro) S.aro = null; else { var g = hueco(); S.sel = []; S.aro = { x: wx((g.x0 + g.x1) / 2), y: wy((g.y0 + g.y1) / 2), r: radio(Math.min(g.x1 - g.x0, g.y1 - g.y0) * .36 / S.v.k) }; } todo(); },
    centrar: function () { S.aro = null; S.sel = []; S.per = ""; S.tocado = false; encuadra(420); todo(); },
    lejos: function (n) { S.tocado = true; encuadra(620, lejos()[n]); },
    reintentar: function () { hub.hoyCargar(true); },
    trabajo: function (id, b) { abre(id, b); }, elegir: function (id) { ficha.a = id; ficha.error = ""; ficha.fin = false; pintaFicha(); }, todos: function () { ficha.todos = true; pintaFicha(); },
    volver: function () { ficha.a = null; ficha.error = ""; pintaFicha(); }, cerrar: function () { cierra(); }, pasar: function () { pasar(); }
  };
  function toca(k) { var i = S.sel.indexOf(k); if (i >= 0) { S.sel.splice(i, 1); if (!S.sel.length) return AC.soltar(); } else { S.sel.push(k); if (S.seg !== "elegidos") { S.antes = S.seg; S.seg = "elegidos"; } } todo(); }

  /* ── La ficha: quién puede tomarlo, y el sí antes de guardar ── */
  function trab(id) { return D && D.trabajos.filter(function (t) { return t.id === id; })[0]; }
  function abre(id, b) { if (!trab(id)) return; ficha = { id: id, a: null, desde: b && b.getAttribute("data-k") }; M.ficha.hidden = false; pintaFicha(); void M.ficha.offsetWidth; M.ficha.classList.add("on"); }
  function cierra() {
    if (!ficha || ficha.va) return; var k = ficha.desde; ficha = null; M.ficha.classList.remove("on"); setTimeout(function () { if (!ficha) { M.ficha.hidden = true; M.ficha.textContent = ""; } }, 220);
    if (dentro) (k && porK(M.s, k) || M.cuerpo).focus({ preventScroll: true });
  }
  var NO = { ausente: "No está ese día", descansa: "Es su día de descanso", llena: "Ya tiene su tope de trabajos", nocabe: "No le cabe en la jornada", tarde: "Acabaría después de la entrada" };
  function pintaFicha() {
    if (!ficha) return; var t = trab(ficha.id), foco = ".mdd-ft"; if (!t) { ficha.va = false; return cierra(); }
    var x = D.problemas.filter(function (q) { return q.t === t; })[0], ops = R.opciones(D, t), a = ficha.a && ops.filter(function (o) { return o.p.id === ficha.a; })[0], h = '<button type="button" class="mdd-x" data-ac="cerrar" aria-label="Cerrar"' + (ficha.va ? " disabled" : "") + ">✕</button>";
    if (a) {
      var av = R.avisa(t, a.p.n, D.esHoy); foco = ficha.error ? '[data-ac="volver"]' : '[data-ac="pasar"]';
      h += '<h2 class="mdd-ft" tabindex="-1">' + (t.nueva ? "Asignar " : "Pasar ") + esc(t.corto) + " a " + esc(a.p.n) + '</h2><p class="mdd-fs">' + esc(av.txt) + "</p>" + (ficha.error ? '<p class="mdd-err" role="alert">' + esc(ficha.error) + "</p>" : "") +
        '<div class="mdd-dos"><button type="button" class="mdd-bot claro" data-ac="volver"' + (ficha.va ? " disabled" : "") + ">Volver</button>" + (ficha.fin ? "" : '<button type="button" class="mdd-bot" data-ac="pasar"' + (ficha.va ? " disabled" : "") + ">" + (ficha.va ? "Guardando en Epi…" : av.va.length ? "Pasar y avisar" : t.nueva ? "Asignar" : "Pasar") + "</button>") + "</div>";
    } else {
      h += '<h2 class="mdd-ft" tabindex="-1">' + esc(x ? TIT[x.k](x)[0] : t.corto) + '</h2><p class="mdd-fs">' + esc([t.corto, t.tipo, t.nueva ? "todavía no está en Epi" : t.per ? "la tiene " + t.per.n : "sin persona"].concat(t.per && !t.hecha ? ["acabaría cerca de " + las(t.fin)] : []).join(" · ")) + (t.entra ? " · <b>entra un huésped ese día</b>" : "") + "</p>";
      if (t.hecha) h += '<p class="mdd-fs">Ya tiene su formulario de cierre.</p>';
      else if (t.nueva && !D.esHoy) h += '<p class="mdd-fs">Epi programa ese día en su corrida de las 6 p. m. Si después sigue sin persona, aquí sale para asignarla.</p>';
      else if (H.cfg === H.cfgCopia) h += '<p class="mdd-fs">Estás viendo la última copia. En cuanto llegue lo nuevo de Epi podrás cambiarla.</p>';
      else if (!ops.length) h += '<p class="mdd-fs">No hay otra persona activa para este tipo de trabajo en Epi.</p>';
      else h += "<h3>" + (t.per ? "Pasar a" : "Quién puede") + '</h3><div class="mdd-ops">' + ops.slice(0, ficha.todos ? 99 : 4).map(function (o, i) {
        var s = NO[o.no] || (o.junto ? "Ya está en " + t.edificio : o.p.ts.length ? "A unos " + o.viaje + " min de su última parada" : "Sin trabajos ese día");
        return '<button type="button" class="mdd-op' + (o.no ? " no" : "") + '" data-ac="elegir" data-d="' + esc(o.p.id) + '"' + (o.no === "ausente" ? " disabled" : "") + "><b>" + esc(siglas(o.p.n)) + '</b><span class="mdd-tx"><strong>' + esc(o.p.n) + "</strong><small>" + esc(s) + (o.no === "ausente" ? "" : " · acabaría cerca de " + las(o.fin)) + "</small></span>" + (i === 0 && !o.no ? "<em>Mejor</em>" : "") + "</button>"; }).join("") + "</div>" +
        (!ficha.todos && ops.length > 4 ? '<button type="button" class="mdd-bot claro" data-ac="todos">Ver a las ' + ops.length + " personas</button>" : "");
      h += '<p class="mdd-nota">La hora, el código o cancelarla se cambian en <a href="' + EPI + '">Epi</a>.</p>';
    }
    M.ficha.innerHTML = '<div class="mdd-caja" role="dialog" aria-modal="true" aria-label="' + esc(t.corto) + '">' + h + "</div>";
    var n = M.ficha.querySelector(foco); (n && !n.disabled ? n : M.ficha.querySelector(".mdd-ft")).focus({ preventScroll: true });
  }
  function pasar() {
    var t = trab(ficha.id), v = persona(ficha.a), F = ficha; if (!t || !v || F.va) return; F.va = true; F.error = ""; pintaFicha();
    var bien = function (txt) { F.va = false; if (ficha === F) cierra(); if (txt) hub.aviso(txt, 5000); }, mal = function (txt, fin) { F.va = false; F.error = txt; F.fin = !!fin; if (ficha === F) pintaFicha(); };
    var perdido = "No hubo respuesta. Mira si el mapa ya cambió antes de repetirlo.";
    if (t.nueva) {   // la misma acción de Hoy › Sin limpieza: relee Epi, crea el trabajo y dice ella misma cómo quedó
      Promise.resolve(hub.hoyAsignar({ propertyName: t.prop, habitaciones: t.hab }, v.id, t.entra)).then(function () { setTimeout(function () { if (trab(F.id)) mal("Epi no guardó la limpieza. Prueba otra vez."); else bien(); }, 250); });
      return;
    }
    hub.hubApi("mapaPasar", { id: t.id, propiedad: t.prop, fecha: D.fecha, a: v.id, de: t.correo, avisa: R.avisa(t, v.n, D.esHoy).va.length > 0 }).then(function (r) {
      if (!r || !r.ok) { mal(r && r.error && !/^(red|no_url|session|token)$/.test(r.error) ? r.error : perdido, !r || r.cambio); hub.hoyCargar(true); return; }
      var f = D.fecha, n = v.ts.length + 1;
      hub.hoySet(function (X) { var c = X.cfg || {}; return { cfg: Object.assign({}, c, { schedules: (c.schedules || []).map(function (s) { return s && String(s.id) === t.id && String(s.fecha).slice(0, 10) === f ? Object.assign({}, s, { vendorId: v.id, vendorEmail: v.correo, vendorRaw: v.n, orden: n, ajustadaPorAdmin: true }) : s; }) }) }; });
      bien(r.igual ? v.n + " ya la tenía" : t.corto + " quedó con " + v.n + (r.avisados && r.avisados.length ? ". Epi le escribió a " + r.avisados.join(" y ") : ". No salió ningún correo"));
    }).catch(function () { mal(perdido, true); hub.hoyCargar(true); });
  }

  /* ── El dedo en el mapa: arrastrar mueve, dos dedos acercan, tocar elige ── */
  function zoom(q, ax, ay, bx, by) { var x = wx(ax), y = wy(ay), k = acota(S.v.k * q); S.v = { k: k, x: x - (bx - W / 2) / k, y: y - (by - Hh / 2) / k }; }
  function gestosMapa() {
    var P = {}, g = null, z = M.mapa;
    var pos = function (e) { var r = M.s.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    z.addEventListener("pointerdown", function (e) {
      if (!D || e.button > 0 || e.target.closest("button,a")) return; var p = pos(e), as = e.target.closest(".mdd-asa"), pin = e.target.closest(".mdd-pin"); P[e.pointerId] = p; vuelo = null;
      try { z.setPointerCapture(e.pointerId); } catch (x) {}
      if (Object.keys(P).length === 1) g = { a: p, asa: as && S.aro && (as.classList.contains("mdd-centro") ? "c" : "b"), pin: pin && pin.getAttribute("data-lugar"), dx: S.aro ? sx(S.aro.x) - p.x : 0, dy: S.aro ? sy(S.aro.y) - p.y : 0 }; else if (g) { g.va = true; g.asa = null; }
    });
    z.addEventListener("pointermove", function (e) {
      if (!P[e.pointerId] || !g) return; var p = pos(e), v = P[e.pointerId], ids = Object.keys(P); P[e.pointerId] = p;
      if (ids.length >= 2) { var o = P[ids[0] === String(e.pointerId) ? ids[1] : ids[0]], d0 = Math.hypot(v.x - o.x, v.y - o.y), d1 = Math.hypot(p.x - o.x, p.y - o.y); S.tocado = true; zoom(d0 > 8 ? d1 / d0 : 1, (v.x + o.x) / 2, (v.y + o.y) / 2, (p.x + o.x) / 2, (p.y + o.y) / 2); return pide(); }
      if (!g.va && Math.hypot(p.x - g.a.x, p.y - g.a.y) < 7) return; g.va = true;
      if (g.asa === "c") { S.aro.x = wx(p.x + g.dx); S.aro.y = wy(p.y + g.dy); pintaHoja(); }
      else if (g.asa === "b") { S.aro.r = radio(Math.hypot(wx(p.x) - S.aro.x, wy(p.y) - S.aro.y)); pintaHoja(); }
      else { S.tocado = true; S.v = { k: S.v.k, x: S.v.x - (p.x - v.x) / S.v.k, y: S.v.y - (p.y - v.y) / S.v.k }; }
      pide();
    });
    var fin = function (e) { if (!P[e.pointerId]) return; delete P[e.pointerId]; if (Object.keys(P).length) return; var x = g; g = null; if (!x || x.va || e.type === "pointercancel") return; if (x.pin) toca(x.pin); else if (!x.asa && S.sel.length) AC.soltar(); };
    z.addEventListener("pointerup", fin); z.addEventListener("pointercancel", fin);
    z.addEventListener("wheel", function (e) { if (!D || e.target.closest(".mdd-chips")) return; e.preventDefault(); var p = pos(e); vuelo = null; S.tocado = true; zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0022)), p.x, p.y, p.x, p.y); pide(); }, { passive: false });
  }
  function teclado() {
    M.s.addEventListener("keydown", function (e) {
      var t = e.target, F = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], pin = t.closest(".mdd-pin"), as = t.closest(".mdd-asa");
      if (pin && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toca(pin.getAttribute("data-lugar")); }
      else if (as && F && S.aro) { e.preventDefault(); if (as === M.centro) { S.aro.x += F[0] * .25; S.aro.y += F[1] * .25; } else S.aro.r = radio(S.aro.r + (F[0] - F[1]) * .25); todo(); }
      else if (F && F[0] && t.hasAttribute("data-seg")) { var l = [].filter.call(M.segs.querySelectorAll("[data-seg]"), function (b) { return !b.hidden; }), n = l[(l.indexOf(t) + F[0] + l.length) % l.length]; e.preventDefault(); n.click(); n.focus(); }
    });
    M.puntos.addEventListener("keydown", function (e) { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.preventDefault(); ir(e.key === "ArrowRight" ? 1 : 0); M.puntos.children[S.pag].focus(); });
    M.ficha.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.stopPropagation(); return cierra(); } if (e.key !== "Tab") return;
      var l = [].filter.call(M.ficha.querySelectorAll("button,a"), function (b) { return !b.disabled; }), a = l[0], z = l[l.length - 1], q = d.activeElement; if (!a) return;
      if (e.shiftKey && l.indexOf(q) <= 0) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && q === z) { e.preventDefault(); a.focus(); }
    });
  }

  /* ── La hoja (teléfono): sube y baja con el dedo; de lado, pasa a «Lo de hoy» ── */
  function sube(n) { S.hoja = n; M.hoja.style.height = ""; M.s.setAttribute("data-hoja", n); if (!n) M.cuerpo.scrollTop = 0; }
  function gestosHoja() {
    var g = null;
    M.hoja.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse") return; g = { x: e.clientX, y: e.clientY, h: M.hoja.offsetHeight, alza: !LADO && (!!e.target.closest(".mdd-cab") || !S.hoja), id: e.pointerId, t: e.timeStamp }; });
    M.hoja.addEventListener("pointermove", function (e) {
      if (!g || g.id !== e.pointerId) return; var dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.eje) {
        if (Math.hypot(dx, dy) < 10) return; var eje = Math.abs(dx) > Math.abs(dy) * 1.3 ? "x" : "y";
        if (eje === "y" ? !g.alza : dx > 0 || e.target.closest(".mdd-segs") && M.segs.scrollWidth > M.segs.clientWidth + 2) { g = null; return; }
        g.eje = eje; if (eje === "x") arrastra = 1; try { M.hoja.setPointerCapture(g.id); } catch (x) {} M.s.classList.add("arrastra");
      }
      if (g.eje === "x") corre(Math.min(0, dx)); else M.hoja.style.height = Math.max(140, Math.min(Hh - 60, g.h - dy)) + "px";
    });
    var fin = function (e) {
      if (!g || g.id !== e.pointerId) return; var x = g, dx = e.clientX - x.x, dy = e.clientY - x.y, v = Math.max(1, e.timeStamp - x.t); g = null; M.s.classList.remove("arrastra"); if (!x.eje) return; noClic = Date.now();
      if (x.eje === "x") suelta(e.type !== "pointercancel" && (dx < -Math.min(W * .3, 130) || dx / v < -.45) ? 1 : 0); else sube(dy < -40 || dy < 40 && S.hoja ? 1 : 0);
    };
    M.hoja.addEventListener("pointerup", fin); M.hoja.addEventListener("pointercancel", fin);
  }

  /* ── Las dos pantallas: la capa del mapa se corre y deja ver «Lo de hoy», que siempre estuvo debajo ── */
  function corre(x) { M.s.style.transition = "none"; M.s.style.visibility = "visible"; M.s.style.transform = "translate3d(" + x + "px,0,0)"; }
  function suelta(p) { arrastra = null; M.s.style.transition = ""; void M.s.offsetWidth; ir(p); }
  function ir(p) {
    S.pag = p; M.s.style.visibility = M.s.style.transform = ""; M.s.classList.toggle("ido", !!p); if (p) M.s.setAttribute("inert", ""); else M.s.removeAttribute("inert");
    [].forEach.call(M.puntos.querySelectorAll("[data-pag]"), function (b, i) { b.setAttribute("aria-selected", i === p); b.tabIndex = i === p ? 0 : -1; });
    d.documentElement.classList.toggle("mdd-tapa", dentro && !p); if (!p) todo();
  }
  function gestosPagina() {   // en «Lo de hoy», deslizar hacia la derecha trae el mapa; lo que ya se desliza solo (listas, ventanas, la roca) no se toca
    var g = null;
    d.addEventListener("touchstart", function (e) {
      g = null; if (!dentro || !S.pag || e.touches.length !== 1 || e.touches[0].clientX < 22) return; var n = e.target;
      if (!n.closest || n.closest('[role="dialog"],input,textarea,select,.san-scope,[data-no-swipe]')) return;
      for (; n && n !== d.body; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return;
      g = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp, dx: 0 };
    }, { passive: true });
    d.addEventListener("touchmove", function (e) {
      if (!g) return; var dx = e.touches[0].clientX - g.x, dy = e.touches[0].clientY - g.y; g.dx = dx;
      if (!g.va) { if (Math.hypot(dx, dy) < 14) return; if (dx < Math.abs(dy) * 1.6) { g = null; return; } g.va = true; arrastra = 1; pide(); }
      corre(Math.min(0, dx - W));
    }, { passive: true });
    var fin = function (e) { if (!g) return; var x = g; g = null; if (x.va) suelta(e.type === "touchend" && (x.dx > Math.min(W * .3, 130) || x.dx / Math.max(1, e.timeStamp - x.t) > .45) ? 0 : 1); };
    d.addEventListener("touchend", fin, { passive: true }); d.addEventListener("touchcancel", fin, { passive: true });
  }

  /* ── La puerta: index.html la llama en cada cambio; solo trabaja si algo cambió ── */
  /* Mientras el servidor contesta, el papel que trae la sesión: principal del Hub, o administrador en Epi. Manda el servidor. */
  function porSesion() { var s = w.SA && w.SA.session && w.SA.session(), a = (s && s.apps) || {}; return a.hub === "admin" || a.epi === "admin" || a.epi === "admin2"; }
  function delHub(o) {
    var html = d.documentElement, toca = o.vista === "hub"; ultimo = o; hub = o.hub; H = o.H || {}; html.classList.remove("mdd-antes");
    if (toca) { pideLugares(); toca = PUEDE === null ? porSesion() : PUEDE; } if (!toca && !M) return;
    if (!M) montar();
    if (toca !== dentro) {
      dentro = toca; M.s.classList.toggle("on", toca); M.puntos.classList.toggle("on", toca);
      if (toca) { medir(); S.tocado = false; ult = {}; ir(S.pag); } else { html.classList.remove("mdd-tapa"); if (ficha) { ficha.va = false; cierra(); } }
    }
    if (!toca) return;
    /* El aviso corto del Hub (hub.aviso) no tenía dónde salir en el inicio: aquí se ve sobre el mapa. */
    if (M.aviso.textContent !== (o.toast || "")) { M.aviso.textContent = o.toast || ""; M.aviso.classList.toggle("on", !!o.toast); }
    if (ult.cfg !== H.cfg || ult.hechas !== H.hechas || ult.dia !== hub.hoyISO()) { ult = { cfg: H.cfg, hechas: H.hechas, dia: hub.hoyISO() }; datos(); }
    var x = [!!H.errEpi, H.cfg === H.cfgCopia, !!H.cfg].join(); if (ult.x !== x) { ult.x = x; todo(); if (ficha && !ficha.va) pintaFicha(); }
  }
  w.SAMapaDia = { hub: delHub, estado: function () { return { S: S, D: D, ficha: ficha }; } };
})(window);
