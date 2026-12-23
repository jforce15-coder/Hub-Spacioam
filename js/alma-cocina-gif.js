/* ═══ GIF DE LA COCINA (Juan, 12-dic-2026) ════════════════════════════════════════════════════════════════════════════
   «Cuando se esté cocinando se deberían poner GIF… Alma tiene un cuadrito para poner GIF y expresar emociones… deberían
   ponerse esos GIF cuando se está cocinando, con referencias a shows de cocina famosos, por ejemplo The Bear.»
   · De dónde salen: el tema «cocina» del catálogo de GIFs (apps-script/gif.js, GIF_TEMAS_.cocina): GIPHY, rating g, nunca
     stickers ni emojis, The Bear, Hell's Kitchen, MasterChef, Bake Off, Top Chef, Julia Child y Ratatouille, elegidos una
     vez y guardados. La página lo pide con la acción gifTemas { tema: "cocina" } y lo guarda 12 h en el aparato. Sin
     sesión de administrador, sin la llave de GIPHY o sin GIFs: no sale nada (nunca un emoji ni un cuadro vacío).
   · Cuándo: SOLO mientras se cocina (cocinando: el documental de la receta abierto en un paso, una cocción del Joule en
     curso o un temporizador de Alma contando aquí en la Cocina). Cuatro momentos (momento): al empezar a cocinar, al
     terminar un paso (avanzar al siguiente), cuando suena el temporizador (la cocción termina con la alarma, el Joule del
     Recetario dice «lista» o suena un temporizador de Alma) y al emplatar (llegar al último
     paso, «¡Buen provecho!»). Cada GIF guarda su momento (m) y se elige uno de ese momento sin repetir (elegir).
   · Cada cuánto: nunca seguidos. Después de un GIF, 90 s sin otro (PAUSA_COCINA); el que cae en la pausa no sale (no se
     guarda para después). La broma de siempre (js/alma-gif.js, 5 o 10 min) no cambia y no vive en la Cocina.
   · Dónde: el cuadrito de vidrio gris oscuro, chico, en una esquina de arriba que esté libre (lugar). Nunca tapa el paso
     (su texto y la línea de escenas), el temporizador (la espera del Joule, la Pantalla de cocción y el halo), el término,
     los ingredientes, la roca ni los botones: si no hay esquina libre, ese GIF no sale. Se va solo a los 6 s o al tocarlo.
   · Escucha, no manda: lee Recetario.estado() y AlmaCoccion.estado() cuando la Cocina cuenta un cambio (CocinaGif.mirar,
     desde contar en alma/cocina.html) y oye el evento «alma-temporizador» de los Temporizadores con Alma (js/sa-nav.js,
     temporizadorAlma: { lista, primero }). No toca ningún temporizador.
   Las reglas son puras (cocinando, momento, puede, lugar, elegir): las prueba .github/cocina-gif.js. Glosario: «GIF de la cocina». */
(function (w) {
  "use strict";
  var d = w.document;
  var PAUSA_COCINA = 90000, VISTA = 6000, ESPERA = 1200, CLAVE = "sa_cocina_gifs", ULT = "sa_cocina_gif_ult", VIGENCIA = 12 * 3600e3;
  var MOMENTOS = ["empezar", "paso", "temporizador", "emplatar"];
  var GIPHY = /^https:\/\/(media\d?\.giphy\.com|i\.giphy\.com)\/[^\s"'<>]+$/;
  /* Lo que el GIF nunca tapa. Con la Pantalla de cocción abierta, solo lo de ella (lo de abajo está tapado). */
  var EVITAR_DOC = ".rc .escenaC .sub, .rc .linea, .rc .jchip, .rc .atras, .rc .escenaC.joulev .media, .rc .escenaC.termino .media, .rc .jbar, .ingredientes, [data-ingredientes]";
  var EVITAR_CC = ".cc-alma, .cc-txt, .cc-lista, .cc-ctl, .cc-fin";
  var EVITAR_SIEMPRE = "#sa-nav-root .san-btn, #sa-nav-root .san-rock, #sa-nav-root .san-ov-cap, #tb-hora, .cjam, .cjam-panel";   // la pastilla y el aviso de la Jam session (js/alma-cocina-jam.js)
  var V = { o: null, a: undefined, activo: false, gifs: null, pidiendo: null, vistos: [], el: null, tempo: { cuenta: false, suena: "" } };

  /* ── Reglas puras ── */
  function cocinando(s) { return !!s && ((s.abierto && typeof s.pant === "number" && s.pant >= 1) || !!s.coccion || !!s.tempo); }
  function suena(s) { return !!s && ((s.fase === "termino" && !!s.alarma) || s.joule === "terminado" || !!s.tsuena); }
  function pasoDe(s) { return s && s.abierto && typeof s.pant === "number" ? s.pant : 0; }
  /* (antes, ahora) → "empezar" | "paso" | "temporizador" | "emplatar" | null. Fuera del modo cocinando, siempre null. */
  function momento(a, b) {
    if (!cocinando(b)) return null;
    if (suena(b) && !suena(a)) return "temporizador";
    if (!cocinando(a)) return "empezar";
    var pa = pasoDe(a), pb = pasoDe(b);
    if (pa >= 1 && pb > pa) return pb === b.N ? "emplatar" : "paso";
    return null;
  }
  function puede(ult, ahora) { return !ult || ahora - ult >= PAUSA_COCINA; }
  function choca(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  /* El tamaño del cuadrito: chico en el teléfono, un poco más en el iPad. */
  function tam(W, H) { var ancha = Math.min(W, H) >= 700, ww = ancha ? 220 : Math.round(Math.min(150, W * .38)); return { w: ww, h: Math.round(ww * .75) }; }
  /* La primera esquina libre (arriba a la derecha, arriba a la izquierda, un poco más abajo…) o null.
     s: el área segura { t, r, b, l }; evitar: rectángulos { x, y, w, h } que nunca se tapan (con 8 px de aire). */
  function lugar(W, H, s, evitar, t) {
    s = s || { t: 0, r: 0, b: 0, l: 0 }; t = t || tam(W, H);
    var top = s.t + 12, der = W - Math.max(12, s.r + 12) - t.w, izq = Math.max(12, s.l + 12);
    var cand = [[der, top], [izq, top], [der, top + 60], [izq, top + 60], [der, Math.round(H * .3)], [izq, Math.round(H * .3)]];
    for (var i = 0; i < cand.length; i++) {
      var r = { x: cand[i][0], y: cand[i][1], w: t.w, h: t.h }, aire = { x: r.x - 8, y: r.y - 8, w: r.w + 16, h: r.h + 16 };
      if (r.x < 0 || r.y < 0 || r.x + r.w > W || r.y + r.h > H - s.b) continue;
      if (!(evitar || []).some(function (e) { return e && e.w > 0 && e.h > 0 && choca(aire, e); })) return r;
    }
    return null;
  }
  /* Uno del momento que no se haya visto hace poco; si no hay del momento, cualquiera sin repetir. Solo URLs de GIPHY. */
  function elegir(gifs, m, vistos) {
    var l = (gifs || []).filter(function (g) { return g && GIPHY.test(String(g.url || "")); });
    if (!l.length) return null;
    vistos = vistos || [];
    var nuevos = l.filter(function (g) { return vistos.indexOf(g.url) < 0; });
    if (!nuevos.length) nuevos = l;
    var del = nuevos.filter(function (g) { return g.m === m; });
    return (del.length ? del : nuevos)[0];
  }

  /* ── La página ── */
  function leer(k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }
  function ultimo() { return Number(leer(ULT)) || 0; }
  function foto() {
    var R = w.Recetario, s = {}, c = null;
    try { s = R && R.estado ? R.estado() || {} : {}; } catch (e) {}
    try { c = w.AlmaCoccion && w.AlmaCoccion.estado ? w.AlmaCoccion.estado() : null; } catch (e) {}
    var on = !!(c && c.activa);
    return { abierto: !!s.abierto, pant: s.pant, joule: s.joule || "", coccion: on, fase: on ? c.fase || "" : "", alarma: !!(on && c.alarma),
      tempo: V.tempo.cuenta, tsuena: V.tempo.suena, N: R && R.PASOS ? R.PASOS.length - 1 : 0 };
  }
  /* Los Temporizadores con Alma (js/sa-nav.js): el que manda ({ id, fin } en ms) cuenta o ya terminó y suena. */
  function tempoEvento(det) {
    var p = det && det.primero, n = Date.now();
    V.tempo = { cuenta: !!(p && p.fin), suena: p && p.fin && p.fin <= n ? String(p.id || "x") : "" };
  }
  function catalogo() {
    if (V.gifs) return Promise.resolve(V.gifs);
    try { var c = JSON.parse(leer(CLAVE) || "null"); if (c && Date.now() - c.t < VIGENCIA && Array.isArray(c.gifs) && c.gifs.length) { V.gifs = c.gifs; return Promise.resolve(V.gifs); } } catch (e) {}
    if (V.pidiendo) return V.pidiendo;
    if (!V.o || !V.o.hub) return Promise.resolve([]);
    V.pidiendo = V.o.hub("gifTemas", { tema: "cocina" }).then(function (r) {
      V.pidiendo = null;
      var l = r && r.ok && r.temas && r.temas.cocina && Array.isArray(r.temas.cocina.gifs) ? r.temas.cocina.gifs.filter(function (g) { return g && GIPHY.test(String(g.url || "")); }) : [];
      if (l.length) { V.gifs = l; try { w.localStorage.setItem(CLAVE, JSON.stringify({ t: Date.now(), gifs: l })); } catch (e) {} }
      return l;
    }, function () { V.pidiendo = null; return []; });
    return V.pidiendo;
  }
  function visibleRect(e) {
    if (!e || !e.getBoundingClientRect) return null;
    var b = e.getBoundingClientRect(); if (!b.width || !b.height) return null;
    var cs = w.getComputedStyle ? w.getComputedStyle(e) : null;
    if (cs && (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < .05)) return null;
    return { x: b.left, y: b.top, w: b.width, h: b.height };
  }
  function evitarAhora() {
    var cc = d.querySelector(".cc:not([hidden])"), sel = (cc ? EVITAR_CC : EVITAR_DOC) + ", " + EVITAR_SIEMPRE;
    return Array.prototype.map.call(d.querySelectorAll(sel), visibleRect).filter(Boolean);
  }
  function seguro() {
    var p = d.createElement("div"), s = { t: 0, r: 0, b: 0, l: 0 };
    p.style.cssText = "position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
    (d.body || d.documentElement).appendChild(p);
    try { var cs = w.getComputedStyle(p); s = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 }; } catch (e) {}
    p.parentNode.removeChild(p); return s;
  }
  function estilo() {
    if (d.getElementById("cgif-css")) return;
    var s = d.createElement("style"); s.id = "cgif-css";
    s.textContent =
      ".cgif{position:fixed;z-index:2147483100;border-radius:18px;overflow:hidden;background:rgba(30,28,27,.45);-webkit-backdrop-filter:blur(16px) saturate(1.2);backdrop-filter:blur(16px) saturate(1.2);" +
      "box-shadow:0 14px 30px -14px rgba(0,0,0,.55),inset 0 0 0 1px rgba(255,255,255,.14);opacity:0;transform:scale(.94);transition:opacity .35s ease,transform .35s cubic-bezier(.22,.61,.36,1);cursor:pointer}" +
      ".cgif.on{opacity:1;transform:none}.cgif img{display:block;width:100%;height:100%;object-fit:cover}" +
      ".cgif small{position:absolute;right:8px;bottom:6px;font:600 9px/1 Montserrat,system-ui,sans-serif;letter-spacing:.04em;color:rgba(255,255,255,.85);text-shadow:0 1px 2px rgba(0,0,0,.5)}" +
      "@media (prefers-reduced-motion: reduce){.cgif{transition:none;transform:none}}";
    (d.head || d.documentElement).appendChild(s);
  }
  function quitar() {
    var g = V.el; V.el = null; if (!g) { V.activo = false; return; }
    g.classList.remove("on");
    setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); V.activo = false; }, 400);
  }
  /* Pinta un GIF ya elegido en la esquina libre. false si no hay lugar (no sale). */
  function pintar(gif) {
    var W = d.documentElement.clientWidth || w.innerWidth, H = (w.visualViewport && w.visualViewport.height) || w.innerHeight;
    var r = lugar(W, H, seguro(), evitarAhora()); if (!r) return false;
    estilo();
    var g = d.createElement("div"); g.className = "cgif"; g.setAttribute("role", "img"); g.setAttribute("aria-label", "GIF: " + String(gif.alt || "cocina"));
    g.style.left = r.x + "px"; g.style.top = r.y + "px"; g.style.width = r.w + "px"; g.style.height = r.h + "px";
    var i = d.createElement("img"); i.alt = ""; i.decoding = "async"; i.referrerPolicy = "no-referrer";
    var c = d.createElement("small"); c.textContent = "GIPHY";
    g.appendChild(i); g.appendChild(c); g.addEventListener("click", quitar);
    V.el = g;
    i.onload = function () { if (V.el !== g) return; d.body.appendChild(g); requestAnimationFrame(function () { g.classList.add("on"); }); setTimeout(function () { if (V.el === g) quitar(); }, VISTA); };
    i.onerror = function () { if (V.el === g) { V.el = null; V.activo = false; } };
    i.src = gif.url;
    return true;
  }
  /* Un momento de la cocina: si toca (cocinando, fuera de la pausa, sin otro GIF a la vista), pide el catálogo, elige y pinta. */
  function mostrar(m) {
    if (MOMENTOS.indexOf(m) < 0 || V.activo || d.visibilityState === "hidden") return false;
    if (!cocinando(foto())) return false;
    var ahora = Date.now(); if (!puede(ultimo(), ahora)) return false;
    V.activo = true;
    catalogo().then(function (l) {
      var gif = elegir(l, m, V.vistos);
      if (!gif) { V.activo = false; return; }
      setTimeout(function () {
        if (!cocinando(foto()) || d.visibilityState === "hidden") { V.activo = false; return; }
        if (!pintar(gif)) { V.activo = false; return; }
        try { w.localStorage.setItem(ULT, String(Date.now())); } catch (e) {}
        V.vistos = [gif.url].concat(V.vistos.filter(function (u) { return u !== gif.url; })).slice(0, 6);
      }, ESPERA);
    });
    return true;
  }
  /* La Cocina cuenta un cambio (pantalla, paso, cocción): se compara con lo de antes. La primera vez solo se mira. */
  function mirar() {
    if (!V.o) return null;
    var b = foto(), a = V.a; V.a = b;
    if (a === undefined) return null;
    var m = momento(a, b);
    if (m) mostrar(m);
    return m;
  }
  w.addEventListener("alma-temporizador", function (e) { tempoEvento(e && e.detail); mirar(); });
  function montar(o) {
    V.o = o || {};
    if (V.o.hub) setTimeout(function () { catalogo(); }, 2500);   // el catálogo se trae despacio, una vez cada 12 h
  }
  w.CocinaGif = {
    montar: montar, mirar: mirar,
    momento: function (m) { return mostrar(m); },
    probar: function (gif) { if (V.activo) return false; V.activo = true; if (!pintar(gif)) { V.activo = false; return false; } return true; },
    reglas: { cocinando: cocinando, momento: momento, puede: puede, lugar: lugar, elegir: elegir, tam: tam, PAUSA_COCINA: PAUSA_COCINA, MOMENTOS: MOMENTOS, EVITAR_DOC: EVITAR_DOC, EVITAR_CC: EVITAR_CC }
  };
})(window);
