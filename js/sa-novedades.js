/* Novedades en Ajustes (specs/2026-12-13-novedades · registro pjmxl3ej41631 · issue #1879).
   Juan, 12-dic-2026 (banco 1t_P1jCUYwGZBmLxxlOTJiQNJBlJtneUq): «que salgan con el estilo B las primeras siete y después de eso,
   el resto empiecen a aparecer con el estilo C… que podamos filtrar por todas o por probar igual que de estilo C».
   Lo último que cambió en Alma, como las Novedades del App Store: las 7 más nuevas en Portadas (B) y el resto Por proyecto
   › Subproyecto (C) con el filtro Todas · Por probar, de 10 en 10 («Ver 10 más»; «Archivo de pruebas» ya es otra cosa).
   Cada renglón es una Prueba que se abre ahí mismo; lo ya probado o elegido queda marcado («Funcionó», «Elegiste B») con «Ver».
   La misma fuente que la Plataforma de pruebas (ALMA.pruebasHistorial), vista por fecha.
   La parte pura (armar, filtrar, grupos, boton, marca) corre también en node: la revisa .github/novedades.js. */
(function (w) {
  "use strict";
  var PORTADAS = 7, PASO = 10;
  var ABIERTAS = ["por probar", "revisado", "arreglo"];

  function fecha(x) { return Number((x && (x.desde || x.ts)) || 0) || 0; }
  function entra(x) { return !!(x && x.id && x.estado !== "preparando" && !x.robot); }
  function porProbar(x) {
    if (!x) return false;
    if (x.estado === "probada" || x.estado === "cerrada" || x.eligio) return false;   // lo ya probado o elegido, nunca otra vez
    if (ABIERTAS.indexOf(x.estado) >= 0) return true;
    if (x.tipo === "elegir" && !x.eligio) return true;
    return x.tipo === "ver" && !x.abierta && !x.revisado;
  }
  function boton(x) {
    if (porProbar(x) && ABIERTAS.indexOf(x.estado) >= 0) return "Probar";
    if (x && x.tipo === "elegir" && !x.eligio && x.estado !== "probada" && x.estado !== "cerrada") return "Elegir";
    return "Ver";
  }
  /* Las mismas palabras que el chip de la Plataforma de pruebas (js/sa-nav.js, «Elegiste B») */
  function marca(x) {
    if (!x) return "";
    if (x.estado === "probada") return "Funcionó";
    if (x.eligio) {
      var e = String(x.eligio);
      if (e === "nota") return "Dejaste una nota";
      if (/^tu versi/i.test(e) || e === "otra") return "Elegiste tu versión";
      return "Elegiste " + e;
    }
    if (x.estado === "cerrada") return "Cerrada";
    return "";
  }
  function ruta(x) {
    var r = (x && x.ruta) || {};
    return { proyecto: String(r.proyecto || "Otros"), sub: String(r.subproyecto || (x && x.proyecto) || "") };
  }
  /* n: cuántas del resto se ven (de fábrica 10) */
  function armar(lista, archivo, n) {
    var vistos = {}, todo = [];
    [].concat(lista || [], archivo || []).forEach(function (x) { if (entra(x) && !vistos[x.id]) { vistos[x.id] = 1; todo.push(x); } });
    todo.sort(function (a, b) { return fecha(b) - fecha(a) || (String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0); });
    n = n == null ? PASO : Math.max(0, Number(n) || 0);
    var resto = todo.slice(PORTADAS);
    return { portadas: todo.slice(0, PORTADAS), resto: resto.slice(0, n), todo_resto: resto, quedan: Math.max(0, resto.length - n),
      por_probar: todo.filter(porProbar).length };
  }
  function filtrar(resto, f) { return f === "probar" ? (resto || []).filter(porProbar) : (resto || []).slice(); }
  /* Por Proyecto: grupos ordenados por su prueba más nueva; si todas comparten subproyecto, el encabezado lo lleva */
  function grupos(resto) {
    var G = {}, orden = [];
    (resto || []).forEach(function (x) {
      var r = ruta(x);
      if (!G[r.proyecto]) { G[r.proyecto] = { proyecto: r.proyecto, nueva: 0, filas: [], subs: {} }; orden.push(G[r.proyecto]); }
      var g = G[r.proyecto]; g.filas.push(x); g.subs[r.sub] = 1; g.nueva = Math.max(g.nueva, fecha(x));
    });
    orden.forEach(function (g) {
      g.filas.sort(function (a, b) { return fecha(b) - fecha(a); });
      var s = Object.keys(g.subs); g.sub = s.length === 1 ? s[0] : "";
      delete g.subs;
    });
    return orden.sort(function (a, b) { return b.nueva - a.nueva; });
  }
  function numero(r) { return r && r.ok ? armar(r.lista, r.archivo, 0).por_probar : 0; }
  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  function cuando(x, ahora) {
    var t = fecha(x); if (!t) return "";
    var d = new Date(t), h = new Date(ahora || Date.now());
    var dias = Math.round((new Date(h.getFullYear(), h.getMonth(), h.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    if (dias <= 0) return "hoy";
    if (dias === 1) return "ayer";
    if (dias <= 6) return "hace " + dias + " días";
    return d.getDate() + " " + MESES[d.getMonth()];
  }

  /* ── La pantalla ── */
  var TIPO = { elegir: "Elegir diseño", ver: "Ver en pantalla", funciona: "Probar que funciona", app: "Ya en la app" };
  var COLOR = [["#E9826A", "#E3A47F"], ["#8FA5C8", "#B8B6C8"], ["#E3A47F", "#E8CFA8"], ["#B8B6C8", "#8FA5C8"], ["#7FA88A", "#B9CDA8"]];
  var ICO = {
    elegir: '<rect x="3" y="7" width="5" height="10" rx="1.4"/><rect x="9.5" y="7" width="5" height="10" rx="1.4"/><rect x="16" y="7" width="5" height="10" rx="1.4"/>',
    ver: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    ok: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12.3l2.7 2.7L16 9.5"/>'
  };
  function colorDe(x) {
    var k = String((x && (x.area || x.esfera || ruta(x).proyecto)) || ""), h = 0;
    for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
    return COLOR[h % COLOR.length];
  }
  var CSS = ".nov-cargando,.nov-vacio{color:var(--sub,#8a8580);font-size:15px;padding:18px 4px}" +
    ".nov-port{display:flex;flex-direction:column;gap:16px;margin:4px 0 26px}" +
    ".nov-tar{all:unset;box-sizing:border-box;display:block;width:100%;cursor:pointer;border-radius:18px;overflow:hidden;background:var(--card,#fff);box-shadow:0 6px 20px rgba(60,40,30,.10)}" +
    ".nov-tar:focus-visible,.nov-fila:focus-visible{outline:2px solid #E9826A;outline-offset:2px}" +
    ".nov-pt{position:relative;height:132px;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.95)}" +
    ".nov-tar.uno .nov-pt{height:170px}" +
    ".nov-pt svg{width:56px;height:56px}.nov-tar.uno .nov-pt svg{width:68px;height:68px}" +
    ".nov-et{position:absolute;top:12px;left:14px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.95)}" +
    ".nov-pie{display:flex;align-items:center;gap:12px;padding:12px 14px 14px}" +
    ".nov-tx{flex:1;min-width:0}.nov-tx b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:17px;line-height:1.25;color:var(--txt,#2b2623)}" +
    ".nov-tx small{display:block;margin-top:3px;font-size:13px;color:var(--sub,#8a8580);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".nov-pil{flex:none;padding:6px 14px;border-radius:999px;background:#FBE4DC;color:var(--sa-sobre-claro,#3E3F3F);font-weight:700;font-size:14px}" +
    ".nov-ok{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:2px;font-size:12px;color:#4E8A5E;font-weight:600}.nov-ok i{font-style:normal;font-size:14px;color:#C9654D;font-weight:700}" +
    ".nov-cab{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 2px 10px}.nov-cab h4{margin:0;font-size:20px;color:var(--txt,#2b2623)}" +
    ".nov-seg{display:inline-flex;padding:2px;border-radius:9px;background:rgba(120,110,100,.14)}" +
    ".nov-seg button{all:unset;cursor:pointer;padding:5px 11px;border-radius:7px;font-size:13px;font-weight:600;color:var(--txt,#2b2623)}" +
    ".nov-seg button[aria-pressed=true]{background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.12)}" +
    ".nov-g{margin:0 0 14px}.nov-gt{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--sub,#8a8580);margin:14px 4px 6px}" +
    ".nov-gl{border-radius:14px;overflow:hidden;background:var(--card,#fff)}" +
    ".nov-fila{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;padding:11px 14px;cursor:pointer}" +
    ".nov-fila+.nov-fila{border-top:.5px solid rgba(120,110,100,.22)}.nov-fila .nov-tx b{font-size:15px;-webkit-line-clamp:1}" +
    ".nov-mas{all:unset;cursor:pointer;display:block;margin:6px auto 18px;padding:9px 18px;border-radius:999px;background:#FBE4DC;color:var(--sa-sobre-claro,#3E3F3F);font-weight:700;font-size:15px}" +
    ".nov-ent{animation:nov-ent .2s ease-out}@keyframes nov-ent{from{opacity:0}to{opacity:1}}" +
    "@media (prefers-reduced-motion:reduce){.nov-ent{animation:none}}" +
    "@media (prefers-color-scheme:dark){.nov-tar,.nov-gl{background:var(--card,#232020)}.nov-tx b,.nov-cab h4,.nov-seg button{color:var(--txt,#f2ece6)}.nov-seg button[aria-pressed=true]{background:var(--card,#3a3532)}.nov-ok{color:#8FC49C}}";
  function estilos(doc) {
    if (doc.getElementById("sa-nov-css")) return;
    var s = doc.createElement("style"); s.id = "sa-nov-css"; s.textContent = CSS; doc.head.appendChild(s);
  }
  function filtroLeer() { try { return localStorage.getItem("nov-filtro") === "probar" ? "probar" : "todas"; } catch (e) { return "todas"; } }
  function filtroGuardar(f) { try { localStorage.setItem("nov-filtro", f); } catch (e) {} }

  function montar(cont, api) {
    if (!cont || !api) return null;
    var doc = cont.ownerDocument, esc = api.esc || function (t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var E = { r: null, n: PASO, f: filtroLeer(), cargando: false };
    estilos(doc);
    function derecha(x) {
      var m = marca(x), b = boton(x);
      return m ? '<span class="nov-ok">' + esc(m) + "<i>" + b + "</i></span>" : '<span class="nov-pil">' + b + "</span>";
    }
    function linea(x) { var r = ruta(x); return r.proyecto + (r.sub && r.sub !== r.proyecto ? " › " + r.sub : ""); }
    function etiqueta(x) { var m = marca(x); return [x.titulo, linea(x), m || (porProbar(x) ? "por probar" : x.estado || "")].filter(Boolean).join(", "); }
    function tarjeta(x, i) {
      var c = colorDe(x), ico = x.tipo === "elegir" ? ICO.elegir : x.tipo === "ver" ? ICO.ver : ICO.ok;
      return '<button type="button" class="nov-tar' + (i === 0 ? " uno" : "") + '" data-id="' + esc(x.id) + '" aria-label="' + esc(etiqueta(x)) + '">' +
        '<span class="nov-pt" style="background:linear-gradient(135deg,' + c[0] + "," + c[1] + ')"><span class="nov-et">' + esc(TIPO[x.tipo] || "Novedad") + "</span>" +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ico + "</svg></span>" +
        '<span class="nov-pie"><span class="nov-tx"><b>' + esc(x.titulo || "Prueba") + "</b><small>" + esc(linea(x) + " · " + cuando(x)) + "</small></span>" + derecha(x) + "</span></button>";
    }
    function fila(x, g) {
      var sub = !g.sub && ruta(x).sub ? ruta(x).sub + " · " : "";
      return '<button type="button" class="nov-fila" data-id="' + esc(x.id) + '" aria-label="' + esc(etiqueta(x)) + '"><span class="nov-tx"><b>' + esc(x.titulo || "Prueba") +
        "</b><small>" + esc(sub + (x.linea ? x.linea + " · " : "") + cuando(x)) + "</small></span>" + derecha(x) + "</button>";
    }
    function parteC(a) {
      var todoResto = a.todo_resto, pendientes = todoResto.filter(porProbar).length;
      var vis = E.f === "probar" ? filtrar(todoResto, "probar").slice(0, E.n) : a.resto;
      var quedan = E.f === "probar" ? Math.max(0, pendientes - E.n) : a.quedan;
      var h = '<div class="nov-cab"><h4>Antes</h4><span class="nov-seg" role="group" aria-label="Filtro">' +
        '<button type="button" data-f="todas" aria-pressed="' + (E.f === "todas") + '">Todas</button>' +
        '<button type="button" data-f="probar" aria-pressed="' + (E.f === "probar") + '">Por probar (' + pendientes + ")</button></span></div>";
      var G = grupos(vis);
      if (!G.length) h += '<p class="nov-vacio">' + (E.f === "probar" ? "No queda nada por probar" : "Todavía no hay más") + "</p>";
      G.forEach(function (g) {
        h += '<div class="nov-g"><p class="nov-gt">' + esc(g.proyecto + (g.sub && g.sub !== g.proyecto ? " › " + g.sub : "")) + '</p><div class="nov-gl">' +
          g.filas.map(function (x) { return fila(x, g); }).join("") + "</div></div>";
      });
      if (quedan > 0) h += '<button type="button" class="nov-mas">Ver 10 más</button>';
      return h;
    }
    function pintar(soloC) {
      var r = E.r;
      if (!r || !r.ok) { cont.innerHTML = '<p class="nov-vacio">' + (E.cargando ? "Cargando…" : "No pude traer las novedades. Vuelve a intentar.") + "</p>"; return; }
      var a = armar(r.lista, r.archivo, E.n);
      if (!a.portadas.length) { cont.innerHTML = '<p class="nov-vacio">Todavía no hay novedades.</p>'; return; }
      var c = cont.querySelector(".nov-c");
      if (soloC && c) { c.innerHTML = parteC(a); return; }
      cont.innerHTML = '<div class="nov-ent"><div class="nov-port">' + a.portadas.map(tarjeta).join("") + '</div><div class="nov-c">' + parteC(a) + "</div></div>";
    }
    function buscar(id) {
      var r = E.r || {}, L = [].concat(r.lista || [], r.archivo || []);
      for (var i = 0; i < L.length; i++) if (L[i] && L[i].id === id) return L[i];
      return null;
    }
    function abrir(x) {
      try { if (api.marcar) api.marcar([x.id]); } catch (e) {}
      var p = boton(x) === "Probar" && x.proyecto_id && api.abrir ? api.abrir({ id: x.id, proyecto_id: x.proyecto_id, titulo: x.titulo })
        : api.ver ? api.ver({ id: x.id, titulo: x.titulo }) : null;
      Promise.resolve(p).then(cargar, cargar);
    }
    cont.addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest("button") : null; if (!t || !cont.contains(t)) return;
      if (t.hasAttribute("data-f")) { E.f = t.getAttribute("data-f"); E.n = PASO; filtroGuardar(E.f); pintar(true); return; }
      if (t.classList.contains("nov-mas")) { E.n += PASO; pintar(true); return; }
      var x = buscar(t.getAttribute("data-id")); if (x) abrir(x);
    });
    function cargar() {
      E.cargando = true; if (!E.r) pintar();
      return Promise.resolve(api.cargar && api.cargar()).then(function (r) {
        E.cargando = false; if (r && r.ok) E.r = r; else if (!E.r) E.r = null; pintar(); return r;
      }, function () { E.cargando = false; pintar(); });
    }
    cargar();
    return { cargar: cargar, estado: E };
  }

  var API = { PORTADAS: PORTADAS, PASO: PASO, entra: entra, fecha: fecha, porProbar: porProbar, boton: boton, marca: marca,
    armar: armar, filtrar: filtrar, grupos: grupos, numero: numero, cuando: cuando, montar: montar };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else w.SANovedades = API;
})(typeof window !== "undefined" ? window : this);
