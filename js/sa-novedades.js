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
  /* «Por probar» es lo que espera a Juan, y lo dice el Hub (elige: phEsperaEleccion_, el filtro único; Juan, 22-dic-2026). Sin
     ese campo (un Hub viejo): elegir un diseño o ver un prototipo sin abrir. Las pruebas de producto (lo ya en la
     app, probar que funciona) las prueban los bots después de unir y no suman (Decisión 075); igual salen en la lista. */
  function porProbar(x) {
    if (!x || x.estado === "probada" || x.estado === "cerrada" || x.eligio) return false;   // lo ya probado o elegido, nunca otra vez
    if (typeof x.elige === "boolean") return x.elige;
    if (x.tipo === "elegir") return true;
    return x.tipo === "ver" && !x.abierta && !x.revisado;
  }
  /* Un solo predicado por botón: Elegir lo que espera a Juan, Probar una prueba guiada abierta, Ver todo lo demás */
  function boton(x) {
    if (!x || marca(x)) return "Ver";
    if (x.tipo === "elegir") return "Elegir";
    if (ABIERTAS.indexOf(x.estado) >= 0 && x.proyecto_id) return "Probar";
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
  /* Portadas claras de la paleta de Alma (durazno, arena, lila, azul, salvia): la tinta encima es la pareja sobre claro */
  var COLOR = [["#F6CFC3", "#F3DCC9"], ["#D6DEEC", "#E3E1EC"], ["#F3DCC9", "#F5EBDD"], ["#E3E1EC", "#D6DEEC"], ["#D7E4D6", "#E8EFE2"]];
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
  var CSS = ".nov-vacio{color:var(--fg-muted,#6F6867);font-size:15px;padding:18px 4px}" +
    ".nov-esq{display:block;border-radius:var(--r-lg,18px);background:var(--color-ink-08,rgba(62,63,63,.08));height:190px;margin:4px 0 16px}" +
    ".nov-port{display:flex;flex-direction:column;gap:16px;margin:4px 0 26px}" +
    ".nov-tar{all:unset;box-sizing:border-box;display:block;width:100%;cursor:pointer;border-radius:var(--r-lg,18px);overflow:hidden;background:var(--surface,#fff);box-shadow:0 6px 20px rgba(62,63,63,.10)}" +
    ".nov-tar:focus-visible,.nov-fila:focus-visible,.nov-seg button:focus-visible,.nov-mas:focus-visible{outline:2px solid var(--fg,#3E3F3F);outline-offset:2px}" +
    ".nov-pt{position:relative;height:132px;display:flex;align-items:center;justify-content:center;color:var(--sa-sobre-claro,#3E3F3F)}" +
    ".nov-tar.uno .nov-pt{height:170px}" +
    ".nov-pt svg{width:56px;height:56px}.nov-tar.uno .nov-pt svg{width:68px;height:68px}" +
    ".nov-et{position:absolute;top:12px;left:14px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}" +
    ".nov-pie{display:flex;align-items:center;gap:12px;padding:12px 14px 14px}" +
    ".nov-tx{flex:1;min-width:0}.nov-tx b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:17px;line-height:1.25;color:var(--fg,#3E3F3F)}" +
    ".nov-tx small{display:block;margin-top:3px;font-size:13px;color:var(--fg-muted,#6F6867);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".nov-der{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:4px}" +
    ".nov-ok{font-size:13px;font-weight:700;color:var(--color-success,#3d6b52)}" +
    ".nov-pil{display:inline-flex;align-items:center;min-height:32px;padding:0 16px;border-radius:var(--r-pill,999px);background:#FDEFEB;color:var(--sa-sobre-claro,#3E3F3F);font-weight:700;font-size:14px}" +
    ".nov-pil.ver{background:#F5F3F0}" +
    ".nov-cab{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 2px 10px}.nov-cab h4{margin:0;font-size:20px;color:var(--fg,#3E3F3F)}" +
    ".nov-seg{display:inline-flex;padding:2px;border-radius:var(--r-sm,10px);background:var(--color-ink-08,rgba(62,63,63,.08))}" +
    ".nov-seg button{all:unset;cursor:pointer;display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border-radius:8px;font-size:14px;font-weight:600;color:var(--fg,#3E3F3F)}" +
    ".nov-seg button[aria-pressed=true]{background:var(--surface,#fff);box-shadow:0 1px 3px rgba(0,0,0,.12)}" +
    ".nov-g{margin:0 0 14px}.nov-gt{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--fg-muted,#6F6867);margin:14px 4px 6px}" +
    ".nov-gl{border-radius:var(--r-md,14px);overflow:hidden;background:var(--surface,#fff)}" +
    ".nov-fila{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:11px 14px;cursor:pointer}" +
    ".nov-fila+.nov-fila{border-top:.5px solid var(--color-ink-16,rgba(62,63,63,.16))}.nov-fila .nov-tx b{font-size:15px}" +
    ".nov-mas{all:unset;cursor:pointer;display:flex;align-items:center;min-height:44px;margin:6px auto 18px;padding:0 22px;border-radius:var(--r-pill,999px);background:#FDEFEB;color:var(--sa-sobre-claro,#3E3F3F);font-weight:700;font-size:15px}" +
    ".nov-ent{animation:nov-ent .2s ease-out}@keyframes nov-ent{from{opacity:0}to{opacity:1}}" +
    "@media (prefers-reduced-motion:reduce){.nov-ent{animation:none}}" +
    "@media (prefers-color-scheme:dark){.nov-tar,.nov-gl{background:#2A2727}.nov-tx b,.nov-cab h4,.nov-seg button{color:var(--sa-sobre-oscuro,#FFFDFB)}.nov-tx small,.nov-gt,.nov-vacio{color:var(--sa-sobre-oscuro-suave,#DDD6D0)}" +
    ".nov-seg button[aria-pressed=true]{background:#3A3532}.nov-ok{color:#9CCBAE}.nov-tar:focus-visible,.nov-fila:focus-visible{outline-color:#FFFDFB}}";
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
      return '<span class="nov-der">' + (m ? '<span class="nov-ok">' + esc(m) + "</span>" : "") + '<span class="nov-pil' + (b === "Ver" ? " ver" : "") + '">' + b + "</span></span>";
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
      var todoResto = a.todo_resto, pendientes = filtrar(todoResto, "probar").length;
      var vis = E.f === "probar" ? filtrar(todoResto, "probar").slice(0, E.n) : a.resto;
      var quedan = E.f === "probar" ? Math.max(0, pendientes - E.n) : a.quedan;
      var h = '<div class="nov-cab"><h4>Antes</h4><span class="nov-seg" role="group" aria-label="Filtro">' +
        '<button type="button" data-f="todas" aria-pressed="' + (E.f === "todas") + '">Todas</button>' +
        '<button type="button" data-f="probar" aria-pressed="' + (E.f === "probar") + '">Por probar</button></span></div>';
      var G = grupos(vis);
      if (!G.length) h += '<p class="nov-vacio">' + (E.f === "probar" ? "No queda nada por probar" : "Aquí no hay nada más por ahora") + "</p>";
      G.forEach(function (g) {
        h += '<div class="nov-g"><p class="nov-gt">' + esc(g.proyecto + (g.sub && g.sub !== g.proyecto ? " › " + g.sub : "")) + '</p><div class="nov-gl">' +
          g.filas.map(function (x) { return fila(x, g); }).join("") + "</div></div>";
      });
      if (quedan > 0) h += '<button type="button" class="nov-mas">Ver 10 más</button>';
      return h;
    }
    function pintar(soloC) {
      var r = E.r;
      if (!r || !r.ok) {
        cont.innerHTML = E.cargando ? '<span class="nov-esq" aria-hidden="true"></span><span class="nov-esq" aria-hidden="true"></span>'
          : '<p class="nov-vacio">No pude traer las novedades. Revisa la conexión.</p><button type="button" class="nov-mas" data-otra>Reintentar</button>';
        return;
      }
      var a = armar(r.lista, r.archivo, E.n);
      if (!a.portadas.length) { cont.innerHTML = '<p class="nov-vacio">Todavía no hay novedades.</p>'; return; }
      var c = cont.querySelector(".nov-c");
      if (soloC && c) { c.innerHTML = parteC(a); return; }
      cont.innerHTML = '<div' + (E.visto ? "" : ' class="nov-ent"') + '><div class="nov-port">' + a.portadas.map(tarjeta).join("") + '</div><div class="nov-c">' + parteC(a) + "</div></div>";
      E.visto = true;   // el fundido solo la primera vez: al volver de una prueba no parpadea
    }
    function buscar(id) {
      var r = E.r || {}, L = [].concat(r.lista || [], r.archivo || []);
      for (var i = 0; i < L.length; i++) if (L[i] && L[i].id === id) return L[i];
      return null;
    }
    function abrir(x) {
      if (E.abriendo) return;
      E.abriendo = true;
      try { if (api.marcar) api.marcar([x.id]); } catch (e) {}
      var p = boton(x) === "Probar" && x.proyecto_id && api.abrir ? api.abrir({ id: x.id, proyecto_id: x.proyecto_id, titulo: x.titulo })
        : api.ver ? api.ver({ id: x.id, titulo: x.titulo }) : null;
      var fin = function () { E.abriendo = false; return cargar(); };
      Promise.resolve(p).then(fin, fin);
    }
    cont.addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest("button") : null; if (!t || !cont.contains(t)) return;
      if (t.hasAttribute("data-f")) { E.f = t.getAttribute("data-f"); E.n = PASO; filtroGuardar(E.f); pintar(true); return; }
      if (t.hasAttribute("data-otra")) { cargar(); return; }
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
