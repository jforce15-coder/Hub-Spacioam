/* MODO ALICE EN EL INICIO (Juan, 12-dic-2026: «En la pantalla de inicio, cuando se presione traducción, no quiero que se abra
   una nueva pantalla, sino que la pantalla de inicio se transforme en modo Alice… cambiar el halo de alma para que sea un color
   azul marino oscuro… una opción para finalizar este modo y regresar a la pantalla de inicio… como un morphism»; banco «Inicio
   se vuelve Modo Alice», elegida la A · La píldora se vuelve Alice).
   El mismo inicio se transforma: la píldora del menú se estira y es Pausar/Seguir y el botón del Centro de mando se vuelve
   Terminar; la barra de arriba se rompe en las fichas de idiomas («Te lo digo en», la elegida en tinta); «Pregúntale a Alma» e
   «Iniciar llamada» se vuelven la ruta (Oye · Habla); debajo de la roca, «Te escucho» / «Alma habla» / «En pausa», lo que oyó
   (chico) y la traducción (grande). La roca no se va ni cambia de tamaño (una roca, un plano): solo su halo se tiñe de azul
   marino (SANav.haloModo, la fuente «modo» de rocaHalo; ROCA.halo.modos.alice). Terminar hace el camino al revés y deja el
   inicio exacto de antes. El movimiento es el Motion Insignia entre formas (SAMov.morph, Web Animations: sin bucle propio);
   el fundido del halo va en el bucle de la roca (SANav.cuadro); el nivel de la voz mueve la roca y su halo como en una
   llamada (SANav.vozFuera). Con «reducir movimiento», un fundido corto.
   La traducción la hace la app (alma-app ModoAlice.swift). Solo si la app dice que sabe (aliceEnLinea en su «estado»), Traducción
   transforma el inicio; si no, la app abre su pantalla como antes.
     página → app: webkit.messageHandlers.alma.postMessage({ accion: "alice", que: "encender" | "apagar" | "pausa" | "destino" |
       "estado" | "lista" | "ajustes", destino })
     app → página: AlmaAlice.evento(e), e.tipo: «estado» { activo, estado: "escuchando" | "pausado" | "apagado", destino, oigo,
       detectar, hablando, idiomas: [{ codigo, nombre, nativo }], ruta: { oye, habla }, aviso, dichas }; «linea» { id, original,
       traducida, propia }; «oyendo» { texto }; «nivel» { nivel: 0…1, hablando }.
   Nada se guarda: al apagar, lo dicho se borra. Lo revisa .github/alice-inicio.js (y .github/una-roca.js 9). */
(function (w, d) {
  "use strict";
  if (w.AlmaAlice) return;
  var h = d.documentElement;
  /* los idiomas mientras la app no manda los suyos (su primer «estado» los trae) */
  var IDIOMAS = [{ codigo: "es", nombre: "español", nativo: "Español" }, { codigo: "en", nombre: "inglés", nativo: "English" }, { codigo: "fr", nombre: "francés", nativo: "Français" },
    { codigo: "pt", nombre: "portugués", nativo: "Português" }, { codigo: "it", nombre: "italiano", nativo: "Italiano" }, { codigo: "de", nombre: "alemán", nativo: "Deutsch" }];
  /* lo del inicio que se apaga mientras el Modo Alice está: arriba, alrededor de Alma, abajo y lo demás (la roca se queda) */
  var ARRIBA = "#ini-arriba,#tb-hora,#hola,#b-arch,#b-ajustes,#b-notas,#comp-ind";
  var ALMA = "#sa-nav-root .san-ov-st,#sa-nav-root .san-ov-btns,#sa-nav-root .san-ov-cap,#sa-nav-root .san-ov-tip,#sa-nav-root .san-hint";
  var ABAJO = "#tb-menu";
  var RESTO = "#orbita,#nivel,.nv-guia,#nv-goo,#nv-miga,#nv-det,#pob,#pob-nube,#pob-voz,#aviso,#b-mudo,#b-conf,#b-calle,#calle-linea,#b-avion,#vj-vivo,#vj-salas";
  var TODO = [ARRIBA, ALMA, ABAJO, RESTO].join(",");
  var A = { enLinea: false, abierto: false, mueve: false, cerrarLuego: false, est: { estado: "escuchando", destino: "es", detectar: true }, idiomas: IDIOMAS,
    ultima: null, oyendo: "", capa: null, el: {}, piezas: [], reales: [], L: null };

  function nativa(o) { try { w.webkit.messageHandlers.alma.postMessage(Object.assign({ accion: "alice" }, o)); } catch (e) {} }
  function quieto() { try { return w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }
  function $(s) { return d.querySelector(s); }
  function caja(s) {
    var el = typeof s === "string" ? $(s) : s; if (!el) return null;
    var r = w.AlmaCaja ? w.AlmaCaja(el) : el.getBoundingClientRect(); if (!r) return null;
    var x = r.left != null ? r.left : r.x, y = r.top != null ? r.top : r.y;
    return r.width > 1 && r.height > 1 ? { x: x, y: y, w: r.width, h: r.height } : null;
  }
  function centro(c, k) { return { x: c.x + c.w * (1 - k) / 2, y: c.y + c.h * (1 - k) / 2, w: c.w * k, h: c.h * k }; }
  function lento() { try { return w.SANav && w.SANav.rocaMs ? Math.max(.5, w.SANav.rocaMs(1000) / 1000) : 1; } catch (e) { return 1; } }
  function token(n, def) { try { var v = parseFloat(getComputedStyle(h).getPropertyValue(n)); return isFinite(v) && v > 0 ? v : def; } catch (e) { return def; } }
  function sm(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function nodo(tag, cls, html) { var x = d.createElement(tag); if (cls) x.className = cls; if (html != null) x.innerHTML = html; return x; }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ── Íconos (los trazos del inicio) ── */
  var I = {
    oreja: '<path d="M7.5 9.5a4.5 4.5 0 1 1 9 0c0 2.5-1.6 3.4-2.6 4.6-.9 1-.9 2.2-.9 3a2.5 2.5 0 0 1-4.6 1.3"/><path d="M10 10a2 2 0 0 1 4 0"/>',
    onda: '<path d="M4 12h.5M7.5 8.5v7M11 5.5v13M14.5 8.5v7M18 10.5v3"/>',
    flecha: '<path d="M4 12h15M14 7l5 5-5 5"/>', cerrar: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', arriba: '<path d="M5 14l7-5 7 5"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[n] + "</svg>"; }
  var PAUSA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';
  var SEGUIR = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  var PUNTOS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="18.5" cy="12" r="1.8"/></svg>';

  /* ── El estilo: los colores del Vidrio del momento (--vid-*, html[data-vidrio]); el texto sobre el cielo, como «Toca a Alma» ── */
  var CSS = "#alice{position:fixed;inset:0;z-index:893;pointer-events:none;font-family:Montserrat,system-ui,sans-serif;--al-s:1;--al-cielo:#F5F1EC;--al-sobre:#FFFFFF;--al-sombra:0 1px 6px rgba(40,30,25,.4)}" +
    ":root[data-vidrio=noche] #alice{--al-sobre:#1B1E30}" +
    "#alice .al-f{position:absolute;left:0;top:0;border-radius:999px;box-sizing:border-box}" +
    "#alice .al-vid{box-shadow:inset 0 0 0 1px var(--vid-luz,rgba(255,255,255,.9)),var(--vid-sombra,0 14px 30px -16px rgba(20,14,40,.52))}" +
    "#alice .al-c{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:calc(var(--al-s)*7px);white-space:nowrap}" +
    "#alice button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    "#alice button:focus-visible{outline:2px solid var(--vid-accion,#E9826A);outline-offset:2px}" +
    "#alice .al-on{pointer-events:auto}" +
    /* el texto nunca pasa el borde de su botón (Juan, 17-dic-2026: «hay textos que aparecen por encima de los bordes de los
       botones»): aire a los lados, y si aun así no cabe, se corta con «…» adentro (el botón ya se midió para que quepa) */
    "#alice .al-ficha .al-c,#alice .al-ruta .al-c,#alice .al-pausar .al-c,#alice .al-terminar .al-c{padding:0 calc(var(--al-s)*12px);overflow:hidden}" +
    "#alice .al-c svg,#alice .al-c i{flex:none}#alice .al-tx{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    "#alice .al-fondo{position:absolute;left:0;top:0;touch-action:pan-x}" +
    "#alice .al-tit{font:600 calc(var(--al-s)*19px)/1 Montserrat,system-ui,sans-serif;color:var(--al-cielo);text-shadow:var(--al-sombra)}" +
    "#alice .al-mas{color:var(--vid-tx,#2A2652)}#alice .al-mas svg{width:calc(var(--al-s)*20px);height:calc(var(--al-s)*20px)}" +
    "#alice .al-etq{font:600 calc(var(--al-s)*10.5px)/1 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;color:var(--al-cielo);opacity:.86;text-shadow:var(--al-sombra)}" +
    "#alice .al-fichas{position:absolute;left:0;right:0;overflow:visible;scrollbar-width:none;-webkit-overflow-scrolling:touch}#alice .al-fichas::-webkit-scrollbar{display:none}" +
    "#alice .al-fichas.al-quieta{overflow-x:auto;overflow-y:hidden}" +
    "#alice .al-fichas-in{position:relative;height:100%}" +
    "#alice .al-ficha .al-c{font:500 calc(var(--al-s)*15px)/1 Montserrat,system-ui,sans-serif;color:var(--vid-tx,#2A2652)}" +
    "#alice .al-ficha.al-sel .al-c{color:var(--al-sobre)}" +
    "#alice .al-estado .al-c{flex-direction:column;gap:calc(var(--al-s)*5px);font:600 calc(var(--al-s)*11px)/1 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;color:var(--al-cielo);text-shadow:var(--al-sombra)}" +
    "#alice .al-estado svg{width:calc(var(--al-s)*22px);height:calc(var(--al-s)*22px)}#alice .al-estado.al-habla svg{color:var(--vid-accion,#E9826A)}" +
    "#alice .al-oyo .al-c,#alice .al-trad .al-c{white-space:normal;text-align:center;align-items:flex-start;color:var(--al-cielo);text-shadow:var(--al-sombra);text-wrap:balance}" +
    "#alice .al-oyo .al-c{font:400 calc(var(--al-s)*14px)/1.3 Montserrat,system-ui,sans-serif;opacity:.86;align-items:flex-end;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}" +
    "#alice .al-trad .al-c{font-weight:600;line-height:1.2;overflow:hidden}" +
    "#alice .al-trad.al-espera .al-c{font-weight:400;opacity:.86}" +
    "#alice .al-ver .al-c{flex-direction:column;gap:1px;font:400 calc(var(--al-s)*11px)/1.1 Montserrat,system-ui,sans-serif;color:var(--al-cielo);opacity:.8;text-shadow:var(--al-sombra)}#alice .al-ver svg{width:calc(var(--al-s)*22px);height:calc(var(--al-s)*12px)}" +
    "#alice .al-ruta .al-c{font:400 calc(var(--al-s)*13.5px)/1 Montserrat,system-ui,sans-serif;color:var(--vid-tx,#2A2652);gap:calc(var(--al-s)*5px)}#alice .al-ruta b{font-weight:600}" +
    "#alice .al-punto{width:calc(var(--al-s)*8px);height:calc(var(--al-s)*8px);border-radius:50%;background:#3F9E6E;flex:none}#alice .al-punto.al-mala{background:var(--vid-accion,#E9826A)}" +
    "#alice .al-flecha .al-c{color:var(--al-cielo)}#alice .al-flecha svg{width:calc(var(--al-s)*14px);height:calc(var(--al-s)*14px)}" +
    "#alice .al-aviso .al-c{white-space:normal;text-align:center;font:500 calc(var(--al-s)*12px)/1.3 Montserrat,system-ui,sans-serif;color:var(--al-cielo);text-shadow:var(--al-sombra)}" +
    "#alice .al-pausar .al-c{font:600 calc(var(--al-s)*18px)/1 Montserrat,system-ui,sans-serif;color:var(--al-sobre)}#alice .al-pausar svg{width:calc(var(--al-s)*17px);height:calc(var(--al-s)*17px)}" +
    "#alice .al-terminar .al-c{font:600 calc(var(--al-s)*16px)/1 Montserrat,system-ui,sans-serif;color:var(--vid-tx,#2A2652)}#alice .al-terminar svg{width:calc(var(--al-s)*16px);height:calc(var(--al-s)*16px)}" +
    /* lo del inicio, mientras el Modo Alice está: no se toca (durante el viaje) ni se ve (ya llegado); la roca se queda */
    TODO.split(",").map(function (s) { return "html[data-alice] " + s; }).join(",") + "{pointer-events:none!important}" +
    TODO.split(",").map(function (s) { return "html[data-alice=on] " + s; }).join(",") + "{visibility:hidden!important}";

  /* ── Los colores ya resueltos (el viaje los necesita en rgba: Web Animations no mezcla var()) ── */
  function colores() {
    var p = nodo("i"); p.style.cssText = "position:fixed;left:-9px;top:0;width:1px;height:1px;visibility:hidden"; d.body.appendChild(p);
    var de = function (v, def) { p.style.backgroundColor = ""; p.style.backgroundColor = v; var c = getComputedStyle(p).backgroundColor; return c && c !== "rgba(0, 0, 0, 0)" ? c : def; };
    var c = { barra: de("var(--vid-barra)", "rgba(255,255,255,.34)"), tono: de("var(--vid-tono)", "rgba(255,255,255,.5)"), pil: de("var(--vid-pil)", "#FFFFFF"),
      accion: de("var(--vid-accion)", "#E9826A"), tinta: de("var(--vid-tx)", "#2A2652") };
    var ob = $("#sa-nav-root .san-ov .san-ob"); c.papel = "rgb(238,234,229)";
    if (ob) { var m = /rgba?\([^)]*\)/.exec(getComputedStyle(ob).backgroundImage || ""); if (m) c.papel = m[0]; }
    p.remove(); return c;
  }
  function ancho(t, px, peso) {
    var cv = ancho.cv || (ancho.cv = d.createElement("canvas").getContext("2d")), f = (peso || 400) + " " + px + "px Montserrat";
    cv.font = f + ", system-ui, sans-serif";
    /* si Montserrat todavía no cargó, el lienzo mide con la del sistema (más angosta) y el texto, al llegar la fuente, se salía
       del botón: se mide con margen, y al cargar se vuelve a acomodar todo (acomodar) */
    var listo = true; try { listo = !d.fonts || d.fonts.check(f); } catch (e) {}
    return cv.measureText(t).width * (listo ? 1 : 1.14);
  }

  /* ── Dónde va todo (de lo que hay en el inicio de verdad) ── */
  function medir() {
    var W = w.innerWidth, H = w.innerHeight, s = Math.max(.85, Math.min(1.2, W / 390, H / 844));
    var top = caja("#ini-arriba") || { x: 10, y: 8, w: W - 20, h: 52 };
    var roca = caja("#sa-nav-root .san-ov .san-rock"); if (!roca) { var dd = Math.min(W * .64, H * .32); roca = { x: W / 2 - dd / 2, y: H * .42 - dd / 2, w: dd, h: dd }; }
    var apps = caja("#tb-apps") || { x: 16, y: H - 76, w: W - 32 - 62, h: 58 }, coral = caja("#tb-b-pend") || { x: W - 16 - 52, y: apps.y + 3, w: 52, h: 52 };
    var L0 = { top: top, roca: roca, apps: apps, coral: coral, hora: caja("#tb-hora"), ajustes: caja("#b-ajustes"), arch: caja("#b-arch"),
      b1: caja("#sa-nav-root .san-ov .san-ob[data-a=chat]"), b2: caja("#sa-nav-root .san-ov .san-ob.start"), st: caja("#sa-nav-root .san-ov .san-ov-st") };
    var M = Math.min(W - 40 * s, 640 * s), mx = (W - M) / 2;
    var L1 = { s: s };
    L1.titulo = { x: W / 2 - 110 * s, y: top.y, w: 220 * s, h: top.h };
    L1.mas = L0.ajustes || { x: W - 56 * s, y: top.y + top.h / 2 - 20 * s, w: 40 * s, h: 40 * s };
    L1.etiqueta = { x: W / 2 - 120 * s, y: top.y + top.h + 10 * s, w: 240 * s, h: 14 * s };
    L1.fichas = { x: 0, y: L1.etiqueta.y + L1.etiqueta.h + 8 * s, w: W, h: 40 * s };
    var pieH = 54 * s, pieY = apps.y + apps.h / 2 - pieH / 2, izq = apps.x, der = coral.x + coral.w, tw = 136 * s;
    /* acostado (data-ini-lado), el menú es una columna a la izquierda y el Centro de mando va arriba: el pie de Alice no sale de
       ahí (Terminar quedaba fuera de la pantalla), va abajo, centrado y del ancho del contenido */
    if (h.hasAttribute("data-ini-lado") || der - izq < 260 * s || coral.y < H / 2) {
      izq = mx; der = mx + M; pieY = Math.max(apps.y + apps.h, H * .8) - pieH - 4 * s;
      pieY = Math.min(pieY, H - pieH - 16 * s);
    }
    L1.terminar = { x: der - tw, y: pieY, w: tw, h: pieH };
    L1.pausar = { x: izq, y: pieY, w: Math.max(120 * s, L1.terminar.x - 10 * s - izq), h: pieH };
    var rutaY = pieY - 10 * s - 30 * s, ft = 13.5 * s;
    var r = A.est.ruta || {}, ow = ancho("Oye: " + (r.oye || "iPhone"), ft, 600) + 40 * s + 13 * s, hw = ancho("Habla: " + (r.habla || "AirPods"), ft, 600) + 40 * s;
    /* las dos fichas de la ruta caben en la pantalla, centradas como grupo: la corta queda entera y la larga (un nombre largo
       de audífonos) se corta con «…» adentro, nunca afuera ni pasado el borde; si las dos son largas, mitad y mitad */
    var entre = 26 * s, cabe = W - 2 * 16 * s - entre;
    if (ow + hw > cabe) { var mitad = cabe / 2; if (ow <= mitad) hw = cabe - ow; else if (hw <= mitad) ow = cabe - hw; else ow = hw = mitad; }
    var rx = (W - (ow + entre + hw)) / 2;
    L1.oye = { x: rx, y: rutaY, w: ow, h: 30 * s }; L1.habla = { x: rx + ow + entre, y: rutaY, w: hw, h: 30 * s };
    L1.flecha = { x: rx + ow + entre / 2 - 9 * s, y: rutaY + 6 * s, w: 18 * s, h: 18 * s };
    L1.ver = { x: W / 2 - 100 * s, y: rutaY - 6 * s - 34 * s, w: 200 * s, h: 34 * s };
    L1.estado = { x: W / 2 - 110 * s, y: roca.y + roca.h + 10 * s, w: 220 * s, h: 42 * s };
    var t0 = L1.estado.y + L1.estado.h + 4 * s, t1 = L1.ver.y - 4 * s, colX = roca.x + roca.w + 28 * s;
    if (t1 - t0 >= 110 * s || W - colX - 20 * s < 200 * s) {   // abajo de la roca (el teléfono y el iPad de pie)
      L1.oyo = { x: mx, y: t0, w: M, h: 38 * s }; L1.trad = { x: mx, y: t0 + 42 * s, w: M, h: Math.max(40 * s, t1 - t0 - 42 * s) };
    } else {   // acostado: a un lado de la roca
      var cw = Math.min(W - colX - 24 * s, 560 * s), cy = roca.y + roca.h / 2;
      L1.oyo = { x: colX, y: cy - 84 * s, w: cw, h: 38 * s }; L1.trad = { x: colX, y: cy - 40 * s, w: cw, h: 150 * s };
    }
    L1.aviso = { x: mx, y: L1.ver.y - 36 * s, w: M, h: 34 * s };
    return { L0: L0, L1: L1, W: W, H: H };
  }
  /* las fichas de idiomas: su lugar dentro de la fila (la elegida primero si no se ve) */
  function fichasCajas(L1) {
    var s = L1.s, x = 16 * s, out = [];
    A.idiomas.forEach(function (i) { var wv = ancho(i.nativo || i.nombre || i.codigo, 15 * s, 500) + 36 * s; out.push({ x: x, y: 0, w: wv, h: L1.fichas.h }); x += wv + 8 * s; });
    out.total = x + 8 * s; return out;
  }

  /* ── Lo que se ve dentro (lo pinta cada evento de la app) ── */
  function nombreDe(cod) { var i = A.idiomas.filter(function (x) { return x.codigo === cod; })[0]; return i ? (i.nombre || i.nativo || cod) : cod; }
  function pintar() {
    var E = A.el; if (!E.estado) return;
    var e = A.est, pausa = e.estado === "pausado", habla = !!e.hablando && !pausa;
    var t = pausa ? "En pausa" : habla ? "Alma habla" : "Te escucho";
    if (E.estado.dataset.t !== t) { E.estado.dataset.t = t; E.estado.classList.toggle("al-habla", habla); E.estadoC.innerHTML = (pausa ? PAUSA : ic(habla ? "onda" : "oreja")) + "<span>" + t + "</span>"; }
    var pt = pausa ? "Seguir" : e.activo === false && e.estado === "apagado" ? "Empezar" : "Pausar";
    if (E.pausar.dataset.t !== pt) { E.pausar.dataset.t = pt; E.pausarC.innerHTML = (pt === "Pausar" ? PAUSA : SEGUIR) + '<span class="al-tx">' + pt + "</span>"; E.pausar.setAttribute("aria-label", pt); }
    /* lo que oyó y la traducción (como la vista B de la app): la última traducida; si no, lo que va oyendo; si no, la espera */
    var u = A.ultima, oyo = "", tr = "", espera = false;
    if (u) { oyo = "«" + u.original + "»"; tr = u.traducida || ""; }
    else if (A.oyendo) oyo = "«" + A.oyendo + "»";
    else { espera = true; tr = pausa ? "En pausa. Toca la roca para seguir." : e.detectar !== false && !e.oigo ? "Te escucho. Detecto el idioma solo." : "Te escucho. Oigo " + nombreDe(e.oigo) + "."; }
    if (E.oyoC.textContent !== oyo) E.oyoC.textContent = oyo;
    if (E.tradC.textContent !== tr || E.trad.classList.contains("al-espera") !== espera) { E.tradC.textContent = tr; E.trad.classList.toggle("al-espera", espera); ajustarTrad(); }
    var dest = e.destino || "es";
    (E.fichas || []).forEach(function (f) { var on = f.dataset.codigo === dest; f.classList.toggle("al-sel", on); f.setAttribute("aria-pressed", String(on)); if (!A.mueve) f.style.backgroundColor = on ? A.col.tinta : A.col.tono; });
    var r = e.ruta || {};
    E.oyeC.innerHTML = '<i class="al-punto' + (e.aviso && /llamada/i.test(e.aviso) ? " al-mala" : "") + '"></i><span class="al-tx">Oye: <b>' + esc(r.oye || "iPhone") + "</b></span>";
    E.hablaC.innerHTML = '<span class="al-tx">Habla: <b>' + esc(r.habla || "AirPods") + "</b></span>";
    E.avisoC.textContent = e.aviso || ""; E.aviso.style.visibility = e.aviso && A.abierto && !A.mueve ? "" : "hidden";
  }
  /* la traducción grande (27 pt como la app) baja de tamaño hasta 60 % para caber, como minimumScaleFactor */
  function ajustarTrad() {
    var E = A.el, L = A.L && A.L.L1; if (!E.trad || !L) return;
    var s = L.s, box = L.trad, espera = E.trad.classList.contains("al-espera"), t = E.tradC.textContent, f = espera ? 15 * s : 27 * s;
    for (var i = 0; i < 6 && !espera; i++) { var lin = Math.ceil(ancho(t, f, 600) * 1.12 / Math.max(1, box.w)); if (lin * f * 1.2 <= box.h) break; f *= .9; }
    E.tradC.style.fontSize = Math.max(16 * s, f).toFixed(1) + "px";
  }

  /* ── Armar la capa (una vez por apertura) ── */
  function armar(M) {
    if (!d.getElementById("alice-css")) { var st = nodo("style"); st.id = "alice-css"; st.textContent = CSS; d.head.appendChild(st); }
    var capa = d.getElementById("alice"); if (capa) capa.remove();
    capa = nodo("div"); capa.id = "alice"; capa.setAttribute("role", "region"); capa.setAttribute("aria-label", "Modo Alice"); capa.style.setProperty("--al-s", M.L1.s.toFixed(3));
    var E = A.el = {};
    var forma = function (cls, tag, html) { var f = nodo(tag || "div", "al-f " + cls), c = nodo("span", "al-c", html || ""); f.appendChild(c); capa.appendChild(f); return [f, c]; };
    E.fondo = nodo("div", "al-fondo"); capa.appendChild(E.fondo);
    var x;
    x = forma("al-tit", "div", "<span>Modo Alice</span>"); E.titulo = x[0]; E.titulo.setAttribute("role", "heading"); E.titulo.setAttribute("aria-level", "1");
    x = forma("al-mas al-vid", "button", PUNTOS); E.mas = x[0]; E.mas.setAttribute("aria-label", "Ajustes del Modo Alice"); E.mas.dataset.que = "ajustes";
    x = forma("al-etq", "div", "Te lo digo en"); E.etiqueta = x[0];
    E.fila = nodo("div", "al-fichas"); E.filaIn = nodo("div", "al-fichas-in"); E.fila.appendChild(E.filaIn); capa.appendChild(E.fila);
    E.fila.style.top = M.L1.fichas.y.toFixed(1) + "px"; E.fila.style.height = M.L1.fichas.h.toFixed(1) + "px";
    E.fila.setAttribute("role", "group"); E.fila.setAttribute("aria-label", "Te lo digo en");
    E.fichas = A.idiomas.map(function (i) {
      var f = nodo("button", "al-f al-ficha al-vid"), c = nodo("span", "al-c"), tx = nodo("span", "al-tx"); tx.textContent = i.nativo || i.nombre || i.codigo; c.appendChild(tx); f.appendChild(c);
      f.dataset.codigo = i.codigo; f.dataset.que = "destino"; f.setAttribute("aria-label", "Te lo digo en " + (i.nombre || i.nativo)); E.filaIn.appendChild(f); return f;
    });
    x = forma("al-estado", "div"); E.estado = x[0]; E.estadoC = x[1]; E.estado.setAttribute("aria-live", "polite");
    x = forma("al-oyo", "div"); E.oyo = x[0]; E.oyoC = x[1];
    x = forma("al-trad", "div"); E.trad = x[0]; E.tradC = x[1]; E.trad.setAttribute("aria-live", "polite");
    x = forma("al-ver", "button", ic("arriba") + "<span>Desliza para ver todo</span>"); E.ver = x[0]; E.ver.dataset.que = "lista"; E.ver.setAttribute("aria-label", "Ver todo lo que va diciendo");
    x = forma("al-aviso", "div"); E.aviso = x[0]; E.avisoC = x[1]; E.aviso.setAttribute("aria-live", "polite");
    x = forma("al-ruta al-vid", "div"); E.oye = x[0]; E.oyeC = x[1];
    x = forma("al-flecha", "div", ic("flecha")); E.flecha = x[0];
    x = forma("al-ruta al-vid", "div"); E.habla = x[0]; E.hablaC = x[1];
    x = forma("al-pausar", "button"); E.pausar = x[0]; E.pausarC = x[1]; E.pausar.dataset.que = "pausa";
    x = forma("al-terminar al-vid", "button", ic("cerrar") + '<span class="al-tx">Terminar</span>'); E.terminar = x[0]; E.terminar.dataset.que = "apagar"; E.terminar.setAttribute("aria-label", "Terminar el Modo Alice y volver al inicio");
    /* deslizar hacia arriba se oye en la franja de abajo de la roca (nada de la capa tapa la roca: si la tapara, la roca se iría
       a una esquina, «la roca siempre visible» de js/sa-nav.js) */
    var fb = { x: 0, y: M.L1.estado.y, w: M.W, h: Math.max(0, M.L1.pausar.y - 6 * M.L1.s - M.L1.estado.y) }; poner(E.fondo, fb);
    d.body.appendChild(capa); A.capa = capa;
    capa.addEventListener("click", toque);
    /* deslizar hacia arriba: la lista de todo lo que va diciendo (como en la app) */
    var y0 = null;
    capa.addEventListener("pointerdown", function (ev) { y0 = A.abierto && !A.mueve ? ev.clientY : null; });
    capa.addEventListener("pointerup", function (ev) { if (y0 != null && ev.clientY - y0 < -60 && !ev.target.closest(".al-fichas")) nativa({ que: "lista" }); y0 = null; });
    pintar();
  }
  function toque(ev) {
    var b = ev.target.closest("button"); if (!b || !A.abierto || A.mueve) return;
    var q = b.dataset.que;
    if (q === "apagar") { cerrar(); return; }
    if (q === "destino") { A.est.destino = b.dataset.codigo; pintar(); nativa({ que: "destino", destino: b.dataset.codigo }); return; }
    if (q) nativa({ que: q });
  }
  function poner(el, c) { el.style.transform = "translate(" + c.x.toFixed(1) + "px," + c.y.toFixed(1) + "px)"; el.style.width = Math.max(0, c.w).toFixed(1) + "px"; el.style.height = Math.max(0, c.h).toFixed(1) + "px"; }

  /* ── El viaje: las piezas del inicio (de) y del Modo Alice (a) ── */
  function piezas(M) {
    var L0 = M.L0, L1 = M.L1, E = A.el, C = A.col, P = [], dest = A.est.destino || "es";
    /* lo de abajo: la píldora del menú se estira y es Pausar; el botón del Centro de mando se vuelve Terminar (lo pesado) */
    P.push({ el: E.pausar, de: L0.apps, a: L1.pausar, deColor: C.barra, aColor: C.tinta, entra: E.pausarC, peso: "pesado" });
    P.push({ el: E.terminar, de: L0.coral, a: L1.terminar, deColor: C.accion, aColor: C.pil, entra: E.terminar.firstChild, peso: "pesado" });
    /* «Pregúntale a Alma» e «Iniciar llamada» se vuelven la ruta: Oye · Habla */
    P.push({ el: E.oye, de: L0.b1 || centro(L1.oye, .4), a: L1.oye, deColor: C.papel, aColor: C.tono, entra: E.oyeC, aparece: !L0.b1 });
    P.push({ el: E.habla, de: L0.b2 || centro(L1.habla, .4), a: L1.habla, deColor: C.papel, aColor: C.tono, entra: E.hablaC, aparece: !L0.b2 });
    /* «Toca a Alma» se vuelve lo que está haciendo */
    P.push({ el: E.estado, de: L0.st ? { x: L0.st.x + L0.st.w / 2 - L1.estado.w / 2, y: L0.st.y + L0.st.h / 2 - L1.estado.h / 2, w: L1.estado.w, h: L1.estado.h } : L1.estado, a: L1.estado, entra: E.estadoC, aparece: !L0.st });
    /* arriba: el reloj se vuelve el título; Ajustes, «…»; la carpeta se guarda en la barra; la barra se rompe en las fichas */
    P.push({ el: E.titulo, de: L0.hora || L1.titulo, a: L1.titulo, entra: E.titulo.firstChild, aparece: true });
    P.push({ el: E.mas, de: L0.ajustes || L1.mas, a: L1.mas, deColor: C.tono, aColor: C.tono, entra: E.mas.firstChild });
    var cajas = fichasCajas(L1), n = cajas.length, vis = cajas.filter(function (c) { return c.x < M.W; }).length || 1;
    E.filaIn.style.width = cajas.total.toFixed(1) + "px";
    E.fichas.forEach(function (f, i) {
      var a = cajas[i], sl = i < vis ? { x: L0.top.x + L0.top.w * i / vis, y: L0.top.y - L1.fichas.y, w: L0.top.w / vis, h: L0.top.h } : { x: a.x, y: a.y, w: a.w, h: a.h };
      P.push({ el: f, de: sl, a: a, deColor: C.barra, aColor: f.dataset.codigo === dest ? C.tinta : C.tono, entra: f.firstChild, aparece: true, peso: "ligero" });
    });
    /* lo que nace en su lugar (no es un morph: es lo de adentro del Modo Alice) */
    P.push({ el: E.etiqueta, a: L1.etiqueta, aparece: true, peso: "ligero" });
    P.push({ el: E.flecha, de: centro(L1.flecha, .3), a: L1.flecha, aparece: true });
    P.push({ el: E.oyo, a: L1.oyo, aparece: true }); P.push({ el: E.trad, a: L1.trad, aparece: true }); P.push({ el: E.ver, a: L1.ver, aparece: true });
    return P;
  }
  /* la misma lista, al revés (Terminar): cada pieza vuelve a su caja del inicio */
  function alReves(P) {
    return P.slice().reverse().map(function (p) {
      var viaja = p.de && (Math.abs(p.de.x - p.a.x) > 1 || Math.abs(p.de.y - p.a.y) > 1 || Math.abs(p.de.w - p.a.w) > 1);
      /* lo que tiene su pieza en el inicio viaja entera y se funde con ella al llegar; lo que nació en su lugar se apaga pronto */
      return { el: p.el, de: p.a, a: p.de || p.a, deColor: p.aColor, aColor: p.deColor, sale: p.entra, entra: null, se_va: viaja ? "tarde" : true, peso: p.peso };
    });
  }
  function reales(sel) { return Array.prototype.slice.call(d.querySelectorAll(sel)); }
  /* lo del inicio se apaga (al ir) o se enciende (al volver) con el mismo reloj que el viaje: arriba y abajo con su pieza,
     lo demás primero (Web Animations sobre opacity; no pisa la física, que usa translate y scale) */
  function apagarInicio(va, D) {
    A.reales.forEach(function (a) { try { a.cancel(); } catch (e) {} }); A.reales = [];
    if (!D) return;
    [[RESTO, 0], [ALMA, .05], [ABAJO, 0], [ARRIBA, .08]].forEach(function (g) {
      reales(g[0]).forEach(function (el) {
        if (!el.animate) return;
        /* sin el valor de reposo: cada uno vuelve a la opacidad que le da su propio código (p. ej. el saludo escondido) */
        var k = va ? [{ opacity: 0, offset: .35 }, { opacity: 0, offset: 1 }] : [{ opacity: 0, offset: 0 }, { opacity: 0, offset: .6 }];
        try { A.reales.push(el.animate(k, { duration: D, delay: Math.round(g[1] * D), fill: "both", easing: "linear" })); } catch (e) {}
      });
    });
  }
  /* el halo azul marino entra (o sale) en el bucle de la roca, al ritmo del viaje */
  function halo(va, D) {
    var S = w.SANav; if (!S || !S.haloModo) return;
    if (!D || !S.cuadro) { S.haloModo(va ? "alice" : null, 1); return; }
    var t0 = null;
    S.cuadro(function (t) {
      if (t0 == null) t0 = t; var k = sm((t - t0) / (D * .8));
      if (va) S.haloModo("alice", k); else if (k < 1) S.haloModo("alice", 1 - k); else S.haloModo(null, 0);
      return k < 1;
    });
  }

  /* ── Abrir y cerrar ── */
  function abrir(o) {
    o = o || {};
    if (A.abierto || A.mueve || !d.body) return false;
    if (!o.sinAvisar) nativa({ que: "encender" });
    /* la opción elegida del menú antes de tocar Traducción: al volver, el menú queda como estaba (SAMenu, #tb-apps) */
    var mn = ($("#tb-apps") || {}).__saMenu; A.selAntes = mn && mn.sel ? mn.sel() : null;
    A.col = colores(); A.L = medir(); armar(A.L);
    var P = A.piezas = piezas(A.L), rm = quieto(), directo = !!o.directo, D = 0, lt = lento();
    A.abierto = true; A.mueve = !directo && !rm;
    h.setAttribute("data-alice", directo || rm ? "on" : "va");
    A.capa.classList.toggle("al-mueve", A.mueve);
    E_on(false);
    if (directo || rm) {
      SAMovMorph(P, { quieto: true });
      if (rm && !directo && A.capa.animate) A.capa.animate([{ opacity: 0 }, { opacity: 1 }], { duration: token("--d-fast", 180), easing: "ease-out" });   // reducir movimiento: un fundido corto
      halo(true, 0); llegar(); return true;
    }
    A.el.fila.classList.remove("al-quieta");
    D = (w.SAMov.acordeon(1).asienta || 700) * lt;
    apagarInicio(true, D); halo(true, D);
    SAMovMorph(P, { lento: lt }).then(llegar);
    return true;
  }
  /* Acomodar sin viaje: al girar el iPad o el teléfono, o al llegar la fuente, cada pieza vuelve a medirse y se pone en su lugar
     nuevo (antes se quedaba con las medidas de cuando abrió: textos encimados y fuera de sus botones). */
  function acomodar() {
    if (!A.abierto || A.mueve || !A.capa) return;
    var M = A.L = medir(), E = A.el;
    A.capa.style.setProperty("--al-s", M.L1.s.toFixed(3));
    E.fila.style.top = M.L1.fichas.y.toFixed(1) + "px"; E.fila.style.height = M.L1.fichas.h.toFixed(1) + "px";
    poner(E.fondo, { x: 0, y: M.L1.estado.y, w: M.W, h: Math.max(0, M.L1.pausar.y - 6 * M.L1.s - M.L1.estado.y) });
    piezas(M).forEach(function (p) { if (p.a) poner(p.el, p.a); });
    pintar(); ajustarTrad();
  }
  var acomodarLuego = null;
  function pedirAcomodar() { clearTimeout(acomodarLuego); acomodarLuego = setTimeout(acomodar, 120); }
  w.addEventListener("resize", pedirAcomodar);
  try { if (d.fonts) { d.fonts.addEventListener("loadingdone", pedirAcomodar); } } catch (e) {}
  function llegar() {
    if (!A.abierto) return;
    A.mueve = false; h.setAttribute("data-alice", "on");
    A.capa.classList.remove("al-mueve"); A.el.fila.classList.add("al-quieta"); E_on(true); acomodar();
    nativa({ que: "estado" });
    if (A.cerrarLuego) { A.cerrarLuego = false; cerrar({ desdeApp: true }); }
  }
  function cerrar(o) {
    o = o || {};
    if (!A.abierto) return false;
    if (A.mueve) { A.cerrarLuego = true; return true; }
    if (!o.desdeApp) nativa({ que: "apagar" });
    var M = medir(), rm = quieto(), lt = lento(), D = (w.SAMov.acordeon(1).asienta || 700) * lt;
    A.L = M; var P = piezas(M);
    /* las fichas salen de donde están (la fila pudo deslizarse) */
    var sl = A.el.fila.scrollLeft || 0; A.el.fila.classList.remove("al-quieta"); A.el.fila.scrollLeft = 0;
    if (sl) P.forEach(function (p) { if (p.el.classList.contains("al-ficha")) { p.a = { x: p.a.x - sl, y: p.a.y, w: p.a.w, h: p.a.h }; poner(p.el, p.a); } });
    A.mueve = !rm; E_on(false); A.capa.classList.add("al-mueve"); A.el.aviso.style.visibility = "hidden";
    h.setAttribute("data-alice", "vuelve");
    var mn = ($("#tb-apps") || {}).__saMenu; if (mn && A.selAntes && mn.botones) { var i = mn.botones().indexOf(A.selAntes); if (i >= 0) try { mn.elegir(i, { animar: false }); } catch (e) {} }
    var fin = function () {
      apagarInicio(false, 0); h.removeAttribute("data-alice");
      if (w.SANav && w.SANav.haloModo && rm) w.SANav.haloModo(null, 0);
      if (A.capa) A.capa.remove(); A.capa = null; A.el = {}; A.abierto = false; A.mueve = false; A.ultima = null; A.oyendo = "";
    };
    if (rm) { halo(false, 0); fin(); return true; }
    apagarInicio(false, D); halo(false, D);
    SAMovMorph(alReves(P), { lento: lt }).then(fin);
    return true;
  }
  function SAMovMorph(P, opts) { return w.SAMov && w.SAMov.morph ? w.SAMov.morph(P, opts) : Promise.resolve(); }
  /* lo que se toca solo vale ya llegado (durante el viaje nada responde, como un cuadro de cine) */
  function E_on(on) {
    var E = A.el; if (!E.fondo) return;
    [E.fondo, E.mas, E.fila, E.ver, E.pausar, E.terminar].forEach(function (x) { x.classList.toggle("al-on", on); });
  }

  /* ── Lo que manda la app ── */
  function evento(e) {
    if (!e || typeof e !== "object") return;
    if (e.tipo === "estado") {
      if (Array.isArray(e.idiomas) && e.idiomas.length) A.idiomas = e.idiomas.filter(function (i) { return i && i.codigo; });
      ["activo", "estado", "destino", "oigo", "detectar", "hablando", "ruta", "aviso", "dichas"].forEach(function (k) { if (k in e) A.est[k] = e[k]; });
      if (e.activo && !A.abierto && A.enLinea) abrir({ directo: true, sinAvisar: true });   // la página se recargó con el modo encendido
      else if (A.abierto && (e.activo === false || e.estado === "apagado")) cerrar({ desdeApp: true });   // lo apagó la app (Ajustes, la otra pantalla)
      if (e.estado === "apagado") { A.ultima = null; A.oyendo = ""; }
    } else if (e.tipo === "linea") {
      if (!e.propia && e.traducida) { A.ultima = { id: e.id, original: String(e.original || ""), traducida: String(e.traducida || "") }; A.oyendo = ""; }
    } else if (e.tipo === "oyendo") {
      A.oyendo = String(e.texto || "");
    } else if (e.tipo === "nivel") {
      /* la roca y su halo respiran con la voz que suena, en su propio bucle (como el aviso que se dice fuera de la llamada) */
      if ("hablando" in e) A.est.hablando = !!e.hablando;
      if (A.abierto && w.SANav && w.SANav.vozFuera) try { w.SANav.vozFuera(Math.max(0, Math.min(1, +e.nivel || 0)) * 2.6); } catch (x) {}
    }
    if (A.abierto) pintar();
  }

  /* Tocar la roca pausa o sigue (como en la app). La roca es de js/sa-nav.js y nada de esta capa la tapa: su toque se toma
     antes que nadie (captura en window) y no sigue a sus gestos de siempre mientras el Modo Alice está. */
  function deLaPiedra(ev) { var t = ev.target; return !!(A.abierto && t && t.closest && t.closest("#sa-nav-root .san-ov .san-rock")); }
  ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend"].forEach(function (n) {
    w.addEventListener(n, function (ev) { if (deLaPiedra(ev)) ev.stopPropagation(); }, true);
  });
  w.addEventListener("click", function (ev) { if (!deLaPiedra(ev)) return; ev.stopPropagation(); ev.preventDefault(); if (!A.mueve) nativa({ que: "pausa" }); }, true);

  w.AlmaAlice = {
    evento: evento,
    /* la app dice si sabe mostrar el Modo Alice en el inicio (aliceEnLinea en su «estado»; alma/inicio.html) */
    bandera: function (on) { A.enLinea = !!on; if (!on && A.abierto) cerrar({ desdeApp: true }); },
    puede: function () { return A.enLinea && !!(w.SAMov && w.SAMov.morph); },
    abrir: function () { return abrir(); },
    cerrar: function () { return cerrar(); },
    abierto: function () { return A.abierto; }
  };
})(window, document);
