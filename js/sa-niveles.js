/* Los niveles de Tu equipo: un menú de navegación con zoom (Juan, 12-dic-2026: «se señala con el índice un proyecto y se
   hace una apertura de manos = zoom hacia lo que se señala; cada zoom entra un nivel más; cerrar la mano sube un nivel»;
   Decisión 051 (docs/decisiones/051-gestos-niveles.md)).

   Los niveles, de afuera hacia adentro:
     0 · equipo       Tu equipo: los proyectos (las esferas o los planetas)
     1 · adentro      lo que pasa adentro del proyecto: tareas, decisiones y destellos (lo que hizo, en qué trabaja)
     2 · organigrama  el equipo y su organigrama (Juan → Alma → el agente del área)
     3 · procesos     cómo funcionan sus procesos (los mapas de procesos de alma/mapas.json que son de esa área)
     4 · mapa         el mapa del proceso (alma/mapas.html#mapa-<id>), el más adentro
   Un nivel que todavía no tiene mapa queda como «pendiente» con el enlace al Mapa de todo.

   EL CONTRATO (lo usan los gestos, js/sa-gestos.js, y cualquier pantalla de Tu equipo):
     SANiveles.registrar(adaptador)  la pantalla que maneja sus niveles (p. ej. la de los planetas) se registra con:
         { activa() → bool, nivelActual() → { nivel, profundidad, migas }, entrar(id) → bool, salir() → bool,
           zoom(valor, id)?, apuntar(id)? }   (con adaptador, SANiveles le pasa todo; sin él, usa el menú de abajo)
     SANiveles.activa()              hay una pantalla de niveles a la vista (los gestos van a la pantalla)
     SANiveles.nivelActual()         { nivel, profundidad, migas: ["Tu equipo", "Finanzas", …] } o null
     SANiveles.entrar(id)            entra un nivel en id; salir() sube uno
     SANiveles.zoom(valor, id)       el zoom continuo mientras la mano se abre (0…1) o se cierra (0…−1); 0 = vuelve
     SANiveles.apuntar(id)           resalta lo señalado (null = nada)
     SANiveles.objetivoEn(x, y)      qué hay en ese punto de la pantalla (px): el data-nivel-id más cercano hacia arriba
   En el DOM: todo lo que se puede señalar lleva data-nivel-id="<id>" (las esferas de Tu equipo: «area:<k>»). Al cambiar de
   nivel sale el evento «sa-niveles» en window (detail: nivelActual()).

   Sin adaptador, Tu equipo de hoy (las esferas de js/alma-equipo.js) es el nivel 0 y este menú pinta del 1 al 4 encima,
   debajo de la roca (Alma siempre se ve en los menús de navegación), con las migas arriba para saber dónde estás. */
(function (raiz, fabrica) {
  "use strict";
  var A = fabrica();
  if (typeof module === "object" && module.exports) { module.exports = A.arbol; return; }
  A.montar(raiz, raiz.document);
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var NIVELES = ["equipo", "adentro", "organigrama", "procesos", "mapa"];
  var NOMBRE = { equipo: "Tu equipo", adentro: "Adentro", organigrama: "Equipo", procesos: "Procesos", mapa: "Mapa" };
  /* Qué mapas de procesos son de cada área: por la esfera del mapa y por su id (los nuevos entran solos por su esfera). */
  var AREA_MAPAS = {
    operaciones: { esferas: ["Operación"], ids: [] },
    huespedes: { esferas: [], ids: ["alma-huespedes", "epi-calificaciones"] },
    finanzas: { esferas: ["Dinero"], ids: [] },
    crecimiento: { esferas: [], ids: [] },
    marketing: { esferas: [], ids: [] },
    mantenimiento: { esferas: [], ids: [] },
    mejora: { esferas: [], ids: ["todo", "libreria-mapas", "skill-backbone"] },
    desarrollo: { esferas: ["Plataforma"], ids: ["alma-conversacion"] }
  };

  function corto(t, n) { t = String(t == null ? "" : t).replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; }
  function areas(datos) { return (datos && datos.equipos) || []; }
  function area(datos, k) { var L = areas(datos); for (var i = 0; i < L.length; i++) if (L[i].k === k) return L[i]; return null; }
  function mapasDe(k, mapas) {
    var r = AREA_MAPAS[k] || { esferas: [], ids: [] };
    return (mapas || []).filter(function (m) { return m && m.id && (r.ids.indexOf(m.id) >= 0 || r.esferas.indexOf(m.esfera) >= 0); });
  }
  function mapa(mapas, id) { var L = mapas || []; for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }

  /* Lo que se ve en un paso de la pila: { titulo, nota, items: [{ id, nombre, sub, tipo, pendiente?, enlace? }], marco? } */
  function contenido(paso, datos, mapas) {
    var e = paso.area ? area(datos, paso.area) : null, n = e ? e.n : "";
    if (paso.nivel === "equipo") {
      return { titulo: "Tu equipo", nota: "Señala un proyecto y abre la mano para entrar.",
        items: areas(datos).map(function (a) { return { id: "area:" + a.k, nombre: a.n, sub: a.items && a.items.length ? a.items.length + (a.items.length === 1 ? " espera" : " esperan") : "al día", tipo: "area", k: a.k }; }) };
    }
    if (paso.nivel === "adentro") {
      var it = [];
      ((e && e.items) || []).slice(0, 7).forEach(function (x) {
        it.push({ id: "item:" + x.id, nombre: corto(x.titulo, 48), sub: x.tipo === "unir" ? "listo para unir" : x.tipo === "pregunta" ? "pregunta" : "decisión", tipo: "tarea" });
      });
      if (e && e.trabaja) it.push({ id: "destello:trabaja", nombre: corto(e.trabaja, 60), sub: "trabaja en", tipo: "destello" });
      if (e && e.hizo) it.push({ id: "destello:hizo", nombre: corto(e.hizo, 60), sub: e.cuando ? "hizo · " + e.cuando : "hizo", tipo: "destello" });
      it.push({ id: "equipo:" + paso.area, nombre: "Equipo de " + n, sub: "quién lo hace", tipo: "puerta" });
      return { titulo: n, nota: it.length > 1 ? "Lo que pasa adentro." : "Al día: nada espera tu sí.", items: it };
    }
    if (paso.nivel === "organigrama") {
      var ag = e && e.quien ? e.quien : "Agente de " + n;
      return { titulo: "Equipo de " + n, nota: "Quién responde a quién.", organigrama: true, items: [
        { id: "org:juan", nombre: "Juan", sub: "decide", tipo: "persona", fila: 0 },
        { id: "org:alma", nombre: "Alma", sub: "coordina", tipo: "persona", fila: 1 },
        { id: "org:" + paso.area, nombre: ag, sub: n, tipo: "agente", fila: 2 }
      ] };
    }
    if (paso.nivel === "procesos") {
      var L = mapasDe(paso.area, mapas).map(function (m) { return { id: "mapa:" + m.id, nombre: corto(m.titulo, 40), sub: m.esfera || "mapa", tipo: "proceso" }; });
      if (!L.length) {
        L.push({ id: "pendiente:" + paso.area, nombre: "Sin mapa todavía", sub: "pendiente", tipo: "proceso", pendiente: true });
        if (mapa(mapas, "todo")) L.push({ id: "mapa:todo", nombre: "El mapa de todo", sub: "Spacio AM", tipo: "proceso" });
      }
      return { titulo: "Cómo funciona " + n, nota: "Señala un proceso y abre la mano para ver su mapa.", items: L };
    }
    if (paso.nivel === "mapa") {
      var m = mapa(mapas, paso.mapa);
      return { titulo: m ? corto(m.titulo, 40) : "Mapa", nota: m ? corto(m.resumen, 140) : "", items: [], marco: "mapas.html#mapa-" + (paso.mapa || "") };
    }
    return { titulo: "", nota: "", items: [] };
  }

  /* El paso que sigue al entrar en `id` desde lo alto de la pila (null = no hay más adentro). */
  function siguiente(pila, id, datos, mapas) {
    var top = pila[pila.length - 1];
    id = String(id || "");
    if (!top) return null;
    if (top.nivel === "equipo") { var k = id.replace(/^area:/, ""); return id.indexOf("area:") === 0 && area(datos, k) ? { nivel: "adentro", area: k } : null; }
    var hay = contenido(top, datos, mapas).items.some(function (x) { return x.id === id; });
    if (!hay) return null;
    if (top.nivel === "adentro") return { nivel: "organigrama", area: top.area, desde: id };
    if (top.nivel === "organigrama") return { nivel: "procesos", area: top.area };
    if (top.nivel === "procesos") return id.indexOf("mapa:") === 0 && mapa(mapas, id.slice(5)) ? { nivel: "mapa", area: top.area, mapa: id.slice(5) } : null;
    return null;
  }

  /* Las migas: dónde estás, corto («Tu equipo › Finanzas › Equipo › Procesos › Pago en lote»). */
  function migas(pila, datos, mapas) {
    return pila.map(function (p) {
      if (p.nivel === "equipo") return NOMBRE.equipo;
      if (p.nivel === "adentro") { var e = area(datos, p.area); return e ? e.n : p.area; }
      if (p.nivel === "mapa") { var m = mapa(mapas, p.mapa); return m ? corto(m.titulo, 22) : NOMBRE.mapa; }
      return NOMBRE[p.nivel];
    });
  }

  var arbol = { NIVELES: NIVELES, AREA_MAPAS: AREA_MAPAS, contenido: contenido, siguiente: siguiente, migas: migas, mapasDe: mapasDe };

  function montar(w, d) {
    if (!d || w.SANiveles) return;
    var RM = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var BASE = (function () { var s = d.currentScript && d.currentScript.src; try { return new URL("../alma/", s || w.location.href).href; } catch (x) { return "../alma/"; } })();
    var S = { adaptador: null, pila: [], datos: null, mapas: null, capa: null, abierta: false, apuntado: null, zoomEl: null, ocupado: false };

    var css = [
      ".snv{position:fixed;inset:0;z-index:875;pointer-events:none;opacity:0;transition:opacity .3s ease;font-family:Montserrat,system-ui,-apple-system,sans-serif;color:#3E3A37}",
      ".snv.on{opacity:1;pointer-events:auto}",
      ".snv-velo{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 45%,rgba(250,248,246,.62),rgba(242,237,232,.86));-webkit-backdrop-filter:blur(14px) saturate(1.2);backdrop-filter:blur(14px) saturate(1.2)}",
      ".snv-cab{position:absolute;left:50%;top:max(14px,calc(env(safe-area-inset-top,0px) + 8px));transform:translateX(-50%);display:flex;align-items:center;gap:6px;max-width:calc(100vw - 32px);box-sizing:border-box;padding:6px 8px;border-radius:999px;background:rgba(255,255,255,.72);box-shadow:0 10px 28px -14px rgba(60,35,30,.4),inset 0 0 0 .5px rgba(255,255,255,.8)}",
      ".snv-cab button{flex:none;width:32px;height:32px;border:0;border-radius:50%;background:rgba(62,58,55,.07);color:inherit;font:600 17px/32px Montserrat,system-ui,sans-serif;cursor:pointer;padding:0}",
      ".snv-migas{display:flex;align-items:center;gap:4px;min-width:0;overflow:hidden;white-space:nowrap;font:500 12.5px/1.2 Montserrat,system-ui,sans-serif;padding:0 6px}",
      ".snv-migas span{overflow:hidden;text-overflow:ellipsis;max-width:22vw;color:#8A817A}",
      ".snv-migas span:last-child{color:#3E3A37;font-weight:600}",
      ".snv-migas i{font-style:normal;color:#C2B8AF}",
      ".snv-esc{position:absolute;inset:0;transform-origin:50% 50%;will-change:transform,opacity}",
      ".snv-tit{position:absolute;left:50%;top:max(64px,calc(env(safe-area-inset-top,0px) + 58px));transform:translateX(-50%);width:min(560px,calc(100vw - 32px));text-align:center}",
      ".snv-tit b{display:block;font:600 19px/1.25 Montserrat,system-ui,sans-serif;letter-spacing:-.01em}",
      ".snv-tit small{display:block;margin-top:4px;font:400 12.5px/1.4 Montserrat,system-ui,sans-serif;color:#7C736C}",
      ".snv-it{position:absolute;left:0;top:0;width:92px;margin:-46px 0 0 -46px;border:0;background:none;padding:0;color:inherit;cursor:pointer;text-align:center;font:inherit;transition:transform .35s cubic-bezier(.3,1.4,.5,1)}",
      ".snv-it .pz{display:block;width:64px;height:64px;margin:0 auto;border-radius:50%;background:radial-gradient(70% 70% at 35% 30%,#FFFDFB,#EEE7E0 70%,#E2D9D0);box-shadow:0 12px 24px -12px rgba(60,35,30,.45),inset 0 0 0 1.5px var(--c,#D8CEC5);position:relative}",
      ".snv-it .pz::after{content:'';position:absolute;inset:22px;border-radius:50%;background:var(--c,#D8CEC5);opacity:.55}",
      ".snv-it.destello .pz::after{inset:26px;opacity:.9;box-shadow:0 0 14px 4px var(--c,#E9826A)}",
      ".snv-it.pendiente .pz{background:none;box-shadow:inset 0 0 0 1.5px #C9BFB6;outline:1.5px dashed #C9BFB6;outline-offset:4px}",
      ".snv-it.pendiente .pz::after{display:none}",
      ".snv-it .nm{display:block;margin-top:8px;font:600 11.5px/1.25 Montserrat,system-ui,sans-serif;max-height:3.8em;overflow:hidden}",
      ".snv-it .sb{display:block;margin-top:2px;font:500 9.5px/1.2 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.06em;text-transform:uppercase;color:#9A9089}",
      ".snv-org{position:absolute;width:2px;margin-left:-1px;background:linear-gradient(#D8CEC5,#E9DFD6);pointer-events:none}",
      ".snv-alma{position:absolute;transform:translateY(-50%);font:600 11.5px/1.25 Montserrat,system-ui,sans-serif;pointer-events:none}",
      ".snv-alma span{display:block;margin-top:2px;font:500 9.5px/1.2 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.06em;text-transform:uppercase;color:#9A9089}",
      ".snv-marco{position:absolute;left:16px;right:16px;bottom:16px;top:max(116px,calc(env(safe-area-inset-top,0px) + 110px));border-radius:22px;overflow:hidden;background:#FAF8F6;box-shadow:0 20px 44px -18px rgba(60,35,30,.45)}",
      ".snv-marco iframe{width:100%;height:100%;border:0;display:block}",
      ".snv-marco a{position:absolute;right:12px;top:10px;font:600 12px Montserrat,system-ui,sans-serif;color:#AF490E;background:rgba(255,255,255,.85);padding:6px 10px;border-radius:999px;text-decoration:none}",
      /* lo señalado: un anillo que respira (sirve igual en las esferas de Tu equipo y aquí) */
      "[data-nivel-id].sa-apuntado{outline:2px solid rgba(233,130,106,.85);outline-offset:6px;border-radius:50%}",
      ".snv-it.sa-apuntado{outline:none}.snv-it.sa-apuntado .pz{box-shadow:0 0 0 3px rgba(233,130,106,.9),0 0 26px 6px rgba(233,130,106,.35),inset 0 0 0 1.5px var(--c,#D8CEC5)}",
      ".snv-it.sa-apuntado{transform:scale(1.12)}",
      "@media (prefers-reduced-motion: reduce){.snv,.snv-it{transition:none}}"
    ].join("");

    var COLOR = { area: "#E3A47F", tarea: "#E9826A", destello: "#F2B08F", puerta: "#8FA5C8", persona: "#A9A4CC", agente: "#6F9AA8", proceso: "#8FB38C" };

    function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function armar() {
      if (S.capa) return;
      var st = el("style"); st.textContent = css; d.head.appendChild(st);
      var c = el("div", "snv"); c.setAttribute("role", "dialog"); c.setAttribute("aria-label", "Niveles de Tu equipo");
      c.appendChild(el("div", "snv-velo"));
      var esc = el("div", "snv-esc"); c.appendChild(esc);
      var cab = el("nav", "snv-cab"); cab.setAttribute("aria-label", "Dónde estás");
      var at = el("button", "snv-atras", "‹"); at.type = "button"; at.setAttribute("aria-label", "Subir un nivel"); at.onclick = function () { salir(); };
      var mg = el("div", "snv-migas");
      var cx = el("button", "snv-cerrar", "×"); cx.type = "button"; cx.setAttribute("aria-label", "Cerrar los niveles"); cx.onclick = function () { cerrar(); };
      cab.appendChild(at); cab.appendChild(mg); cab.appendChild(cx); c.appendChild(cab);
      d.body.appendChild(c);
      S.capa = c; S.esc = esc; S.migasEl = mg;
    }

    /* El centro: donde está la roca (Alma se queda a la vista en el medio del menú); si no se ve, el centro de la pantalla. */
    function centro() {
      var r = d.querySelector("#sa-nav-root .san-rock"), W = w.innerWidth, H = w.innerHeight;
      if (r) { var b = r.getBoundingClientRect(); if (b.width > 0 && b.top > 40 && b.bottom < H - 40) return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 }; }
      return { x: W / 2, y: H * 0.52, r: 40 };
    }

    function pintar() {
      armar();
      var top = S.pila[S.pila.length - 1], c = contenido(top, S.datos, S.mapas), esc = S.esc;
      esc.innerHTML = "";
      var tit = el("div", "snv-tit"); tit.appendChild(el("b", null, c.titulo)); if (c.nota) tit.appendChild(el("small", null, c.nota)); esc.appendChild(tit);
      var ms = migas(S.pila, S.datos, S.mapas);
      S.migasEl.innerHTML = "";
      ms.forEach(function (t, i) { if (i) S.migasEl.appendChild(el("i", null, "›")); S.migasEl.appendChild(el("span", null, t)); });
      if (c.marco) {
        var mk = el("div", "snv-marco"), fr = el("iframe"); fr.title = c.titulo; fr.src = BASE + c.marco; fr.loading = "lazy";
        var a = el("a", null, "Abrir el mapa"); a.href = BASE + c.marco; a.target = "_top";
        mk.appendChild(fr); mk.appendChild(a); esc.appendChild(mk);
        return;
      }
      var C = centro(), W = w.innerWidth, H = w.innerHeight, n = c.items.length;
      if (c.organigrama) {
        // La roca ES Alma en el organigrama: Juan arriba de ella, el agente abajo y la línea pasa por la roca.
        var gap = Math.max(C.r + 80, Math.min(170, (H - 120) * 0.26)), yJ = Math.max(170, C.y - gap), yA = Math.min(H - 90, C.y + gap);
        var ln = el("div", "snv-org"); ln.style.left = C.x + "px"; ln.style.top = yJ + "px"; ln.style.height = (yA - yJ) + "px"; esc.appendChild(ln);
        c.items.forEach(function (x) {
          if (x.fila === 1) { var et = el("div", "snv-alma"); et.appendChild(el("b", null, x.nombre)); et.appendChild(el("span", null, x.sub)); et.style.left = (C.x + C.r + 14) + "px"; et.style.top = C.y + "px"; esc.appendChild(et); return; }
          esc.appendChild(item(x, C.x, x.fila === 0 ? yJ : yA));
        });
        return;
      }
      var R = Math.max(C.r + 70, Math.min(W, H - 120) * 0.34);
      c.items.forEach(function (x, i) {
        var ang = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(n, 1);
        var px = C.x + Math.cos(ang) * R * Math.min(1.25, W / Math.max(H, 1) > 1.2 ? 1.25 : 1), py = C.y + Math.sin(ang) * R;
        px = Math.max(56, Math.min(W - 56, px)); py = Math.max(150, Math.min(H - 70, py));
        esc.appendChild(item(x, px, py));
      });
    }
    function item(x, px, py) {
      var b = el("button", "snv-it " + x.tipo + (x.pendiente ? " pendiente" : "")); b.type = "button";
      b.setAttribute("data-nivel-id", x.id);
      b.style.left = px + "px"; b.style.top = py + "px"; b.style.setProperty("--c", COLOR[x.tipo] || "#D8CEC5");
      b.appendChild(el("span", "pz")); b.appendChild(el("span", "nm", x.nombre)); if (x.sub) b.appendChild(el("span", "sb", x.sub));
      b.setAttribute("aria-label", x.nombre + (x.sub ? " · " + x.sub : ""));
      b.onclick = function () { entrar(x.id); };
      return b;
    }

    function avisar() { try { w.dispatchEvent(new CustomEvent("sa-niveles", { detail: nivelActual() })); } catch (x) {} }

    /* El paso de un nivel a otro: lo de ahora se acerca (entra) o se aleja (sube) y lo nuevo llega desde el otro lado. */
    function transicion(entra, origen, hecho) {
      var esc = S.esc;
      if (RM || !esc || !esc.animate) { hecho(); return; }
      if (origen) esc.style.transformOrigin = origen.x + "px " + origen.y + "px";
      var de = esc.style.transform || "scale(1)";
      var a = esc.animate([{ transform: de, opacity: 1 }, { transform: entra ? "scale(2.6)" : "scale(.55)", opacity: 0 }], { duration: 260, easing: "cubic-bezier(.5,0,.75,0)" });
      a.onfinish = function () {
        esc.style.transform = ""; hecho();
        esc.style.transformOrigin = "50% 50%";
        esc.animate([{ transform: entra ? "scale(.6)" : "scale(1.6)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 340, easing: "cubic-bezier(.2,.9,.3,1.05)" });
      };
    }
    function origenDe(id) {
      var e = id && d.querySelector('[data-nivel-id="' + cssId(id) + '"]');
      if (!e) return null; var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    }
    function cssId(id) { return String(id).replace(/["\\]/g, "\\$&"); }

    function cargar() {
      var p1 = S.datos ? Promise.resolve(S.datos) : (w.AlmaEquipo && w.AlmaEquipo.datos && w.AlmaEquipo.datos()) ? Promise.resolve(w.AlmaEquipo.datos())
        : (w.ALMA && w.ALMA.agentes) ? Promise.resolve(w.ALMA.agentes({ equipo: 1 })).then(function (r) { return r && r.ok ? r : null; }, function () { return null; }) : Promise.resolve(null);
      var p2 = S.mapas ? Promise.resolve(S.mapas) : fetch(BASE + "mapas.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (j) { return (j && j.mapas) || []; }, function () { return []; });
      return Promise.all([p1, p2]).then(function (v) { if (v[0]) S.datos = v[0]; S.mapas = v[1]; });
    }

    /* Abre el menú: sin pila, en Tu equipo (nivel 0); con pila, ahí (p. ej. desde las esferas: [equipo, adentro]). */
    function abrir(pila) {
      armar();
      return cargar().then(function () {
        S.pila = pila && pila.length ? pila : [{ nivel: "equipo" }];
        S.abierta = true; S.capa.classList.add("on"); d.body.classList.add("snv-on");
        pintar(); avisar();
      });
    }
    function cerrar() {
      if (!S.abierta) return;
      S.abierta = false; S.pila = []; apuntar(null);
      S.capa.classList.remove("on"); d.body.classList.remove("snv-on");
      avisar();
    }
    function enEsferas() { return !S.abierta && w.AlmaEquipo && w.AlmaEquipo.abierta && w.AlmaEquipo.abierta(); }

    function activa() {
      if (S.adaptador) { try { return !!S.adaptador.activa(); } catch (x) { return false; } }
      return S.abierta || !!enEsferas();
    }
    function nivelActual() {
      if (S.adaptador) { try { return S.adaptador.nivelActual(); } catch (x) { return null; } }
      if (S.abierta) { var top = S.pila[S.pila.length - 1]; return { nivel: top.nivel, profundidad: NIVELES.indexOf(top.nivel), migas: migas(S.pila, S.datos, S.mapas), area: top.area || null, mapa: top.mapa || null }; }
      if (enEsferas()) return { nivel: "equipo", profundidad: 0, migas: [NOMBRE.equipo] };
      return null;
    }
    function entrar(id) {
      if (S.adaptador) { try { return !!S.adaptador.entrar(id); } catch (x) { return false; } }
      if (S.ocupado) return false;
      zoom(0);
      if (!S.abierta) {
        if (!enEsferas() || String(id).indexOf("area:") !== 0) return false;
        var dat = w.AlmaEquipo.datos && w.AlmaEquipo.datos(); if (dat) S.datos = dat;
        abrir([{ nivel: "equipo" }, { nivel: "adentro", area: String(id).slice(5) }]);
        return true;
      }
      var sig = siguiente(S.pila, id, S.datos, S.mapas);
      if (!sig) { pulso(id); return false; }
      S.ocupado = true; apuntar(null);
      transicion(true, origenDe(id), function () { S.pila.push(sig); pintar(); S.ocupado = false; avisar(); });
      return true;
    }
    function salir() {
      if (S.adaptador) { try { return !!S.adaptador.salir(); } catch (x) { return false; } }
      if (S.ocupado) return false;
      zoom(0);
      if (S.abierta) {
        // Volver a Tu equipo desde adentro: si las esferas están detrás, se ven ellas (son el nivel 0).
        if (S.pila.length <= 1 || (S.pila.length === 2 && w.AlmaEquipo && w.AlmaEquipo.abierta && w.AlmaEquipo.abierta())) { cerrar(); return true; }
        S.ocupado = true; apuntar(null);
        transicion(false, null, function () { S.pila.pop(); pintar(); S.ocupado = false; avisar(); });
        return true;
      }
      if (enEsferas()) { w.AlmaEquipo.cerrar(); avisar(); return true; }
      return false;
    }
    /* Un id que no lleva a otro nivel (p. ej. un pendiente): se mueve un poco para decir «aquí no hay más». */
    function pulso(id) {
      var e = id && d.querySelector('[data-nivel-id="' + cssId(id) + '"]');
      if (e && e.animate && !RM) e.animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }], { duration: 280 });
    }

    /* El zoom continuo: la escena se acerca hacia lo señalado mientras la mano se abre (o se aleja al cerrarse). */
    function zoom(valor, id) {
      if (S.adaptador) { if (S.adaptador.zoom) try { S.adaptador.zoom(valor, id); } catch (x) {} return; }
      var v = Math.max(-1, Math.min(1, +valor || 0));
      var capa = S.abierta ? S.esc : enEsferas() ? d.querySelector(".eqp") : null;
      if (S.zoomEl && S.zoomEl !== capa) { S.zoomEl.style.transform = ""; S.zoomEl.style.transformOrigin = ""; }
      S.zoomEl = capa;
      if (!capa) return;
      if (!v) { capa.style.transition = RM ? "" : "transform .25s ease"; capa.style.transform = ""; return; }
      if (RM) return;
      var o = v > 0 ? origenDe(id) : null;
      if (o) capa.style.transformOrigin = o.x + "px " + o.y + "px";
      capa.style.transition = "transform .08s linear";
      capa.style.transform = "scale(" + (v > 0 ? 1 + 0.45 * v : 1 + 0.25 * v).toFixed(3) + ")";
    }
    function apuntar(id) {
      if (S.adaptador && S.adaptador.apuntar) { try { S.adaptador.apuntar(id); } catch (x) {} return; }
      if (S.apuntado === id) return;
      var viejos = d.querySelectorAll(".sa-apuntado"); for (var i = 0; i < viejos.length; i++) viejos[i].classList.remove("sa-apuntado");
      S.apuntado = id || null;
      if (!id) return;
      var e = d.querySelectorAll('[data-nivel-id="' + cssId(id) + '"]'); for (var j = 0; j < e.length; j++) e[j].classList.add("sa-apuntado");
    }
    function objetivoEn(x, y) {
      var e = d.elementFromPoint(x, y), t = e && e.closest ? e.closest("[data-nivel-id]") : null;
      if (t) return t.getAttribute("data-nivel-id");
      // Cerca también cuenta (el dedo no es un ratón): lo señalable más cercano a menos de 70 px.
      var L = (S.abierta && S.capa ? S.capa : d).querySelectorAll("[data-nivel-id]"), mejor = null, md = 70 * 70;   // con el menú abierto, solo lo suyo (las esferas quedan detrás del velo)
      for (var i = 0; i < L.length; i++) {
        var b = L[i].getBoundingClientRect(); if (!b.width) continue;
        var dx = x - (b.left + b.width / 2), dy = y - (b.top + b.height / 2), dd = dx * dx + dy * dy;
        if (dd < md) { md = dd; mejor = L[i]; }
      }
      return mejor ? mejor.getAttribute("data-nivel-id") : null;
    }

    w.addEventListener("keydown", function (e) { if (S.abierta && e.key === "Escape") salir(); });
    w.addEventListener("resize", function () { if (S.abierta) pintar(); });

    w.SANiveles = {
      version: 1, NIVELES: NIVELES, arbol: arbol,
      registrar: function (a) { S.adaptador = a || null; if (a && S.abierta) cerrar(); },
      activa: activa, nivelActual: nivelActual, entrar: entrar, salir: salir, zoom: zoom, apuntar: apuntar, objetivoEn: objetivoEn,
      abrir: abrir, cerrar: cerrar, abierta: function () { return S.abierta; },
      /* Para el banco de prueba y los bots: datos de ejemplo (nada real). */
      probar: function (datos, mapas, pila) { S.datos = datos; S.mapas = mapas || []; return abrir(pila); }
    };
  }

  return { arbol: arbol, montar: montar };
});
