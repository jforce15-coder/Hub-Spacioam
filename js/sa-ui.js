/* Spacio AM — el pintor de las superficies A2UI v1.0 con el catálogo «Spacio AM v1» (issue #1113; ds/ui/catalogo-v1.json).
   Un solo pintor para la Tarjeta de acción del chat (Hub, app e iPad), la Decisión del equipo en el chat y Pendientes, con
   el Estilo A (#317, ds/chat.css). Lo que llega del Hub ya viene validado (apps-script/ui.js, uiValidar_); aquí solo se pinta
   y se arma la action { name, surfaceId, sourceComponentId, timestamp, context, userMessage } que vuelve al Hub.
   · SAUi.leer(s): lo que dice una superficie, con los datos resueltos (null si no es del catálogo).
   · SAUi.pintar(s, o): la tarjeta (DOM). o = { doc, alAccion(accion) }. Con datos.resuelto, se encoge a una línea
     «Resuelto por Ana · B» (P3 A). Una Opcion con campo abre su campo dentro de la tarjeta con «Enviar» apagado mientras
     falle una regla (P1 A). ElegirVarias: filas con check y «Listo (N)»; su fila «otro» abre una fecha (P2 A).
   · La Tarjeta de datos (raíz TarjetaDatos; apps-script/tarjetadatos.js) también la pinta SAUi.pintar: grupos y filas con su
     botón. Marcar no es responder: no sale un mensaje tuyo ni pasa por el agente; va por o.alDato(accion) → promesa con
     { ok, estado } (sin él, por ALMA.uiAccion). Decisión 146 (docs/decisiones/146-tarjeta-de-datos.md).
   · SAUi.iconoOpcion(titulo): el ícono de cada opción por lo que dice. Es el único: lo usan sa-chat.js, sa-nav.js e
     index.html.
   · SAUi.deOpciones(op, id): las opciones de un mensaje viejo (SAChat.opciones) como superficie local, para pintarlo igual.
   · SAUi.checar(checks, val): las reglas @checks (required, length, and, or, not), las mismas de uiChecar_ del Hub. */
(function (raiz) {
  "use strict";
  var CATALOGO = "https://hub.spacioam.com/ds/ui/catalogo-v1.json";
  var ICONOS = {
    chat: '<path d="M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9.5L5 20.5V6a1 1 0 0 1 1-1z"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    arrowUpRight: '<path d="M7 17L17 7M9 7h8v8"/>'
  };
  var svgIcono = function (n, t) { t = t || 17; return '<svg width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONOS[n] || ICONOS.arrowUpRight) + "</svg>"; };

  /* El ícono de cada opción por lo que dice (antes estaba copiado en sa-chat.js y en index.html, y ya no coincidían). */
  var iconoOpcion = function (t) {
    t = String(t || "").toLowerCase();
    return /cancel|descart|no,|^no$|^no\b|borra|quita/.test(t) ? "x" : /agend|mañana|hoy|lunes|martes|miércoles|jueves|viernes|sábado|domingo|fecha|hora|\d{1,2}:\d\d/.test(t) ? "calendar"
      : /tarea|hecho|listo|^s[ií]\b|confirm|aprueb/.test(t) ? "check" : /edit|cambi|ajust|corrig/.test(t) ? "pencil" : /nota|guard|document|archivo/.test(t) ? "file"
      : /espera|luego|después|recuérd/.test(t) ? "clock" : /envi|mand|escrib|respond|mensaje/.test(t) ? "chat" : "arrowUpRight";
  };

  var esRuta = function (v) { return !!v && typeof v === "object" && typeof v["@path"] === "string"; };
  var ruta = function (dm, r) { var p = String(r || "").split("/").filter(Boolean), x = dm; for (var i = 0; i < p.length; i++) { if (x == null || typeof x !== "object") return undefined; x = x[p[i]]; } return x; };
  var poner = function (dm, r, v) { var p = String(r || "").split("/").filter(Boolean), x = dm; for (var i = 0; i < p.length - 1; i++) { if (!x[p[i]] || typeof x[p[i]] !== "object") x[p[i]] = {}; x = x[p[i]]; } if (p.length) x[p[p.length - 1]] = v; };

  /* @checks de A2UI: devuelve el primer mensaje que falla o "". val(ruta) → valor. */
  var cond = function (c, val) {
    var f = c && c["@call"], a = (c && c.args) || {};
    if (f === "and") return (a.values || []).every(function (x) { return cond(x, val); });
    if (f === "or") return (a.values || []).some(function (x) { return cond(x, val); });
    if (f === "not") return !cond(a.value, val);
    var v = esRuta(a.value) ? val(a.value["@path"]) : a.value, n = Array.isArray(v) ? v.length : String(v == null ? "" : v).trim().length;
    if (f === "required") return n > 0;
    if (f === "length") return (a.min == null || n >= a.min) && (a.max == null || n <= a.max);
    return true;
  };
  var checar = function (checks, val) { var L = checks || []; for (var i = 0; i < L.length; i++) if (!cond(L[i].condition, val)) return L[i].message || "Falta algo"; return ""; };

  /* Lo que dice una superficie (la misma forma que uiLeer_ del Hub). */
  var leer = function (s) {
    var c = s && s.version === "1.0" && s.createSurface; if (!c || c.catalogId !== CATALOGO || !Array.isArray(c.components)) return null;
    var por = {}; c.components.forEach(function (x) { if (x && x.id) por[x.id] = x; });
    var r = por.root; if (r && r.component === "TarjetaDatos") return leerDatos(c, por);
    if (!r || r.component !== "TarjetaAccion" || !Array.isArray(r.children) || !r.children.length) return null;
    var dm = c.dataModel || {}, val = function (v) { return esRuta(v) ? ruta(dm, v["@path"]) : v; };
    var campo = function (id) { var f = id ? por[id] : null; return f ? { id: f.id, tipo: f.component, etiqueta: f.etiqueta || "", placeholder: f.placeholder || "", ruta: esRuta(f.valor) ? f.valor["@path"] : "/" + f.id, checks: f["@checks"] || [] } : null; };
    var out = { surfaceId: c.surfaceId, pregunta: r.pregunta || "", variante: r.variante || "lista", texto: String(dm.texto || ""), resuelto: String(val(r.resuelto) || ""), datos: dm, opciones: [], varias: null, tabla: null };
    var v0 = r.children.length === 1 && por[r.children[0]] && por[r.children[0]].component === "ElegirVarias" ? por[r.children[0]] : null;
    if (v0) {
      out.varias = { id: v0.id, opciones: v0.opciones || [], ruta: esRuta(v0.valor) ? v0.valor["@path"] : "/elegidas", otro: campo(v0.otro), otroTitulo: v0.otroTitulo || "Otro día…", boton: v0.boton || "Listo", checks: v0["@checks"] || [], evento: (v0.action || {}).event || {} };
      return out;
    }
    out.opciones = r.children.map(function (id, i) {
      var o = por[id]; if (!o || o.component !== "Opcion") return null;
      return { id: id, n: i + 1, titulo: String(o.titulo || ""), detalle: o.detalle || "", letra: o.letra || "", icono: o.icono || iconoOpcion(o.titulo), campo: campo(o.campo), evento: (o.action || {}).event || {} };
    }).filter(Boolean);
    return out.opciones.length ? out : null;
  };

  /* La Tarjeta de datos, con la misma forma que uiLeerDatos_ del Hub. */
  var leerDatos = function (c, por) {
    var r = por.root, dm = c.dataModel || {}, hechos = dm.hechos || {}, fijas = dm.fijas || {}, bien = Array.isArray(r.children) && r.children.length > 0;
    var grupos = (r.children || []).map(function (id) {
      var g = por[id]; if (!g || g.component !== "GrupoDatos" || !Array.isArray(g.children)) { bien = false; return null; }
      return { seccion: g.seccion || "", titulo: g.titulo || "", detalle: g.detalle || "", urgente: !!g.urgente, uso: g.uso || null, pide: g.pide || null, filas: g.children.map(function (k) {
        var f = por[k]; if (!f || f.component !== "FilaDato") { bien = false; return null; }
        var cx = f.action ? (f.action.event || {}).context || {} : {};
        return { id: f.id, etiqueta: f.etiqueta, valor: f.valor, detalle: f.detalle || "", unidad: f.unidad || "", cantidad: f.cantidad == null ? null : f.cantidad, boton: f.boton || "", fuente: cx.fuente || "", fila: cx.fila || "", hecho: String(hechos[f.id] || ""), fija: !!fijas[f.id] };
      }) };
    });
    if (!bien) return null;
    return { surfaceId: c.surfaceId, pregunta: "", variante: "datos", texto: String(dm.texto || ""), resuelto: "", datos: dm, opciones: [], varias: null,
      tabla: { titulo: r.titulo, detalle: r.detalle || "", totales: r.totales || [], todo: r.todo || "", todoHecho: r.todoHecho || "", nota: r.nota || "", mas: r.mas || null, grupos: grupos } };
  };

  /* Un mensaje viejo (sin superficie): sus opciones leídas del texto, como superficie local «chat:local…». */
  var deOpciones = function (op, id) {
    if (!op || !op.opciones || !op.opciones.length) return null;
    var comps = [{ id: "root", component: "TarjetaAccion", children: op.opciones.map(function (x, i) { return "o" + (i + 1); }) }];
    op.opciones.forEach(function (x, i) { comps.push({ id: "o" + (i + 1), component: "Opcion", titulo: x.titulo, detalle: x.detalle || undefined, action: { event: { name: "chat.elegir", context: { opcion: i + 1, titulo: x.titulo }, userMessage: x.titulo } } }); });
    return { version: "1.0", createSurface: { surfaceId: "chat:local" + String(id || "").replace(/[^\w]/g, ""), catalogId: CATALOGO, components: comps, dataModel: { texto: op.texto || "", resuelto: "" }, local: true } };
  };

  /* Una fila de la tarjeta (la del chat de siempre: ícono, título y detalle). tag "button" o "div" (la elegida, de tu lado). */
  var fila = function (doc, op, tag) {
    var b = doc.createElement(tag || "button");
    b.className = "sa-chat-opcion" + (tag === "div" ? " sa-chat-opcion--fija" : "") + (op.campo ? " sa-chat-opcion--otra" : "");
    b.innerHTML = '<span class="sa-chat-icono">' + svgIcono(op.icono || iconoOpcion(op.titulo)) + '</span><span class="sa-chat-opcion-texto"><span class="sa-chat-opcion-titulo"></span></span>';
    b.querySelector(".sa-chat-opcion-titulo").textContent = (op.letra ? op.letra + " · " : "") + op.titulo;   // «B · Pasarlo al 5A», como el aviso de siempre
    if (op.detalle) { var dd = doc.createElement("span"); dd.className = "sa-chat-opcion-detalle"; dd.textContent = op.detalle; b.querySelector(".sa-chat-opcion-texto").appendChild(dd); }
    if (tag !== "div") b.type = "button";
    return b;
  };

  /* La línea de una tarjeta resuelta (P3 A): ✓ «Resuelto por Ana · B» y debajo el título de lo elegido. */
  var lineaResuelta = function (doc, texto, detalle) {
    var r = doc.createElement("div"); r.className = "sa-ui-resuelto"; r.setAttribute("role", "status");
    r.innerHTML = '<span class="sa-ui-ok">' + svgIcono("check", 16) + "</span><span><b></b><small></small></span>";
    r.querySelector("b").textContent = texto; var sm = r.querySelector("small"); if (detalle) sm.textContent = detalle; else sm.remove();
    return r;
  };

  /* La action que vuelve al Hub. ev = action.event del componente; dm = los datos de la tarjeta (con lo escrito). */
  var accion = function (l, comp, ev, dm, umDefecto) {
    var ctx = {}; Object.keys(ev.context || {}).forEach(function (k) { var v = ev.context[k]; ctx[k] = esRuta(v) ? ruta(dm, v["@path"]) : v; });
    var um = esRuta(ev.userMessage) ? ruta(dm, ev.userMessage["@path"]) : ev.userMessage;
    return { name: ev.name, surfaceId: l.surfaceId, sourceComponentId: comp, timestamp: new Date().toISOString(), context: ctx, userMessage: String(um || umDefecto || "").trim() };
  };

  /* Un campo (Campo o Fecha) dentro de la tarjeta, con su ayuda y sus botones (P1 A). alListo(dm) al enviar; alCancelar(). */
  var campoEn = function (doc, f, dm, o) {
    var box = doc.createElement("div"); box.className = "sa-ui-campo";
    var id = "sa-ui-" + Math.random().toString(36).slice(2, 8);
    if (f.etiqueta) { var lb = doc.createElement("label"); lb.textContent = f.etiqueta; lb.htmlFor = id; box.appendChild(lb); }
    var x = doc.createElement(f.tipo === "Fecha" ? "input" : "textarea"); x.id = id; x.className = "sa-ui-area";
    if (f.tipo === "Fecha") x.type = "date"; else { x.rows = 3; if (f.placeholder) x.placeholder = f.placeholder; }
    box.appendChild(x);
    var pie = doc.createElement("div"); pie.className = "sa-ui-fila-btn";
    var ay = doc.createElement("span"); ay.className = "sa-ui-ayuda"; ay.setAttribute("aria-live", "polite");
    var bs = doc.createElement("span"); bs.className = "sa-ui-btns";
    var bc = null; if (o.alCancelar) { bc = doc.createElement("button"); bc.type = "button"; bc.className = "sa-ui-btn sa-ui-btn--claro"; bc.textContent = "Cancelar"; bc.onclick = o.alCancelar; bs.appendChild(bc); }
    var be = null; if (o.alListo) { be = doc.createElement("button"); be.type = "button"; be.className = "sa-ui-btn"; be.textContent = o.boton || "Enviar"; bs.appendChild(be); }
    pie.appendChild(ay); pie.appendChild(bs); box.appendChild(pie);
    var revisar = function () {
      poner(dm, f.ruta, x.value);
      var e = checar(f.checks, function (r) { return ruta(dm, r); });
      ay.textContent = e; if (be) { be.disabled = !!e; be.classList.toggle("sa-ui-btn--off", !!e); }
      if (o.alCambiar) o.alCambiar();
      return !e;
    };
    x.addEventListener("input", revisar); x.addEventListener("change", revisar);
    if (be) be.onclick = function () { if (revisar()) o.alListo(); };
    revisar();
    return { el: box, campo: x, revisar: revisar };
  };

  /* «1,234.56» */
  var monto = function (n) { var p = (Math.round((Number(n) || 0) * 100) / 100).toFixed(2).split("."); return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + p[1]; };
  /* La Tarjeta de datos (Juan eligió la A · Por banco, 18-dic-2026): título, lo que falta por unidad, cada grupo con sus
     filas y su botón, y al final el botón de todas. Se marca al instante; si el Hub no lo guardó, vuelve a como estaba y lo
     dice. Lo marcado se escribe también en la superficie (s): si la pantalla se repinta, sale igual. */
  var pintarDatos = function (s, l, o, doc) {
    var T = l.tabla, dm = s.createSurface.dataModel = s.createSurface.dataModel || {}, vistas = [], cola = [], corre = false;   // cada tarjeta pintada manda su cola; s._ocupada cuenta cuántas guardan
    var mandar = o.alDato || (raiz.ALMA && raiz.ALMA.uiAccion ? function (a) { return raiz.ALMA.uiAccion(a, { canal: "app" }); } : null);
    var el = function (tag, cls, txt) { var e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    var tj = el("section", "sa-chat-tarjeta sa-ui-datos"); tj.setAttribute("aria-label", T.titulo); tj.setAttribute("data-superficie", l.surfaceId);
    var cab = el("div", "sa-ui-datos-cab"); cab.appendChild(el("h3", "", T.titulo)); if (T.detalle) cab.appendChild(el("span", "", T.detalle)); tj.appendChild(cab);
    var tot = el("div", "sa-ui-datos-totales"), totales = T.totales.map(function (x) { var c = el("div"), v = el("strong"); c.appendChild(el("small", "", x.etiqueta)); c.appendChild(v); tot.appendChild(c); return { unidad: x.unidad, v: v }; });
    if (totales.length) tj.appendChild(tot);
    if (T.nota) tj.appendChild(el("p", "sa-ui-datos-falta", T.nota));
    var nombre = function (f) { var x = vistas.filter(function (v) { return v.f === f; })[0]; return [x.g.seccion, x.g.titulo.replace(/^Tarjeta /, ""), f.etiqueta].filter(Boolean).join(" "); };
    /* El pie de un grupo: la franja (uso), o el botón que abre los campos de un dato que falta (pide). */
    var pieDe = function (g, pie) {
      pie.textContent = ""; g._uso = null;
      if (g.uso) { g._uso = el("div", "sa-ui-uso sa-ui-uso--" + g.uso.nivel); franja(g.uso, g._uso); pie.appendChild(g._uso); }
      if (!g.pide || !mandar) return;
      var P = g.pide, abre = el("button", "sa-ui-pide-abre", P.texto); abre.type = "button"; abre.setAttribute("aria-expanded", "false"); if (P.nombre) abre.setAttribute("aria-label", P.nombre + ": " + P.texto); pie.appendChild(abre);
      var caja = el("div", "sa-ui-pide"), campos = el("div", "sa-ui-pide-campos"), aviso = el("div", "sa-ui-pide-nota"), b = el("button", "sa-ui-btn", P.boton); aviso.setAttribute("role", "status"); b.type = "button";
      var xs = P.campos.map(function (c) { var lb = el("label"), i = el("input", "sa-ui-area"); i.type = "text"; i.inputMode = "decimal"; i.autocomplete = "off"; i.maxLength = 16; lb.appendChild(el("span", "", c.etiqueta)); lb.appendChild(i); campos.appendChild(lb); return { id: c.id, i: i }; });
      caja.appendChild(campos); caja.appendChild(b); caja.appendChild(aviso); caja.setAttribute("data-grupo", P.grupo); caja.hidden = true; pie.appendChild(caja);
      /* Lo que se está escribiendo vive en la superficie: si el chat se repinta, vuelve; mientras haya foco o texto, no se
         cambia por otra lectura (sigueIgual). */
      var apuntar = function (foco) {
        var v = {}; xs.forEach(function (x) { v[x.id] = String(x.i.value || ""); }); var hay = foco || xs.some(function (x) { return v[x.id].trim(); });
        s._borrador = s._borrador || {}; if (hay && !caja.hidden) s._borrador[P.grupo] = v; else delete s._borrador[P.grupo];
      };
      xs.forEach(function (x) { x.i.setAttribute("data-campo", x.id); x.i.oninput = x.i.onfocus = function () { apuntar(true); }; x.i.onblur = function () { apuntar(false); }; if (raiz.SAPasos && raiz.SAPasos.teclado) raiz.SAPasos.teclado(doc, x.i, caja); });
      var antes = (s._borrador || {})[P.grupo]; if (antes) { xs.forEach(function (x) { x.i.value = antes[x.id] || ""; }); caja.hidden = false; abre.setAttribute("aria-expanded", "true"); }
      abre.onclick = function () { caja.hidden = !caja.hidden; abre.setAttribute("aria-expanded", caja.hidden ? "false" : "true"); if (caja.hidden) apuntar(false); else if (xs[0].i.focus) xs[0].i.focus(); };
      var enviar = function () {
        if (b.disabled) return;
        if (!xs.some(function (x) { return String(x.i.value || "").trim(); })) { aviso.textContent = "Escribe al menos uno."; return; }
        var cx = { fuente: P.fuente, grupo: P.grupo }; xs.forEach(function (x) { cx[x.id] = String(x.i.value || "").trim(); });
        b.disabled = true; aviso.textContent = ""; s._ocupada = (s._ocupada || 0) + 1; tj.setAttribute("aria-busy", "true");
        var fin = function (r) {
          b.disabled = false; s._ocupada = Math.max(0, (s._ocupada || 0) - 1); s._fin = Date.now(); tj.removeAttribute("aria-busy");
          if (!(r && r.ok && r.grupo)) { aviso.textContent = (r && r.error && !/^(session|timeout|usuario)$/.test(r.error) && r.error) || "No se guardó. Tócalo otra vez."; return; }
          caja.hidden = true; apuntar(false); g.uso = r.grupo.uso || null; g.pide = r.grupo.pide || null; pieDe(g, pie); ver();
          s.createSurface.components.forEach(function (c) { if (c.component === "GrupoDatos" && c.pide && c.pide.grupo === P.grupo) ["uso", "pide"].forEach(function (k) { if (g[k]) c[k] = g[k]; else delete c[k]; }); });   // si se repinta, sale igual
        };
        try { Promise.resolve(mandar({ name: "dato.escribir", surfaceId: l.surfaceId, sourceComponentId: "root", timestamp: new Date().toISOString(), userMessage: P.boton, context: cx })).then(fin, function () { fin(null); }); } catch (e) { fin(null); }
      };
      b.onclick = enviar; xs.forEach(function (x) { x.i.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); enviar(); } }; });
    };
    /* «Uso 22 %», la barra con su raya de buen uso (30 %) y los últimos estados de cuenta. El color nunca va solo: lo dice el texto. */
    var MES = { bien: "a tiempo", tarde: "tarde", sin: "sin marcar" };
    var franja = function (u, pie) {
      var f = el("div", "sa-ui-uso-fila"), v = el("span", "sa-ui-uso-barra"), r = el("i"); r.style = "width:" + Math.max(u.pct > 0 ? 2 : 0, Math.min(100, u.pct)) + "%"; v.appendChild(r); v.setAttribute("aria-hidden", "true");
      f.appendChild(el("b", "", u.texto)); f.appendChild(v);
      if (u.meses && u.meses.length) {
        var n = u.meses.length, m = el("span", "sa-ui-uso-meses", n === 1 ? "1 mes" : n + " meses"), dice = "Pagos de los últimos " + n + ": " + u.meses.map(function (x) { return MES[x]; }).join(", "); m.setAttribute("role", "img"); m.setAttribute("aria-label", dice); m.title = dice;
        u.meses.forEach(function (x) { m.appendChild(el("i", "sa-ui-mes sa-ui-mes--" + x)); }); f.appendChild(m);
      }
      pie.appendChild(f); if (u.detalle || u.hecho) pie.appendChild(el("small", "", u.detalle));
    };
    var sec = "";
    T.grupos.forEach(function (g) {
      if (g.seccion && g.seccion !== sec) tj.appendChild(el("h4", "sa-ui-datos-seccion", g.seccion)); sec = g.seccion;
      var caja = el("div", "sa-ui-datos-grupo"), dg = null;
      if (g.titulo || g.detalle) { var cg = el("div", "sa-ui-datos-gcab"); cg.appendChild(el("b", "", g.titulo)); if (g.detalle) { dg = el("span", "", g.detalle); cg.appendChild(dg); } caja.appendChild(cg); }
      g.filas.forEach(function (f) {
        var fl = el("div", "sa-ui-dato" + (f.etiqueta.length > 4 ? " sa-ui-dato--ancha" : "")), v = el("span", "sa-ui-dato-valor"); fl.appendChild(el("span", "sa-ui-dato-etiqueta", f.etiqueta));
        v.appendChild(el("b", "", f.valor)); if (f.detalle) v.appendChild(el("small", "", f.detalle)); fl.appendChild(v);
        var vista = { f: f, el: fl, b: null, g: g, dg: dg };
        if (f.boton) { var b = el("button", "sa-ui-dato-btn"); b.type = "button"; b.onclick = function () { tocar([f], !f.hecho); }; vista.b = b; fl.appendChild(b); }
        vistas.push(vista); caja.appendChild(fl);
      });
      var pie = el("div"); caja.appendChild(pie); pieDe(g, pie);
      tj.appendChild(caja);
    });
    var marcables = function () { return vistas.filter(function (x) { return x.b && !x.f.fija; }).map(function (x) { return x.f; }); };
    var bt = null; if (T.todo && mandar && marcables().length) { bt = el("button", "sa-ui-btn sa-ui-btn--ancho sa-ui-datos-todo"); bt.type = "button"; bt.onclick = function () { tocar(marcables().filter(function (f) { return !f.hecho; }), true); }; tj.appendChild(bt); }
    var nota = el("div", "sa-ui-datos-nota"); nota.setAttribute("role", "status"); tj.appendChild(nota);
    var mas = null; if (T.mas && o.alPedir) { mas = el("button", "sa-ui-datos-mas", T.mas.texto); mas.type = "button"; mas.onclick = function () { o.alPedir(T.mas.pide); }; tj.appendChild(mas); }
    var ver = function () {
      totales.forEach(function (t) { t.v.textContent = t.unidad + " " + monto(vistas.reduce(function (n, x) { return n + (x.f.unidad === t.unidad && !x.f.hecho && !x.f.fija ? Number(x.f.cantidad) || 0 : 0); }, 0)); });
      tot.hidden = !marcables().length && vistas.some(function (x) { return x.f.fija; });   // un estado de cuenta que ya cerró no «falta»
      vistas.forEach(function (x) {
        var f = x.f, on = !!f.hecho; x.el.classList.toggle("sa-ui-dato--hecha", on);
        if (x.dg) x.dg.classList.toggle("sa-ui-datos-urgente", x.g.urgente && x.g.filas.some(function (y) { return y.boton && !y.hecho && !y.fija; }));
        if (!x.b) return;
        x.b.hidden = (f.fija || !mandar) && !on; x.b.disabled = f.fija || !mandar; x.b.innerHTML = on ? svgIcono("check", 13) + "<span></span>" : "<span></span>"; x.b.querySelector("span").textContent = f.boton;
        if (on && f.hecho !== "1") x.b.querySelector("span").appendChild(el("small", "", f.hecho));
        x.b.setAttribute("aria-pressed", on ? "true" : "false"); x.b.setAttribute("aria-label", f.boton + (on && f.hecho !== "1" ? " " + f.hecho : "") + ": " + [x.g.seccion, x.g.titulo, f.etiqueta, f.valor].filter(Boolean).join(" "));
      });
      /* Con todo marcado, la franja queda en gris y dice que era lo del corte: el pago sí contó. */
      T.grupos.forEach(function (g) { if (!g._uso || !g.uso.hecho) return; var b = g.filas.filter(function (f) { return f.boton; }), ya = b.length > 0 && b.every(function (f) { return f.hecho; }); g._uso.classList.toggle("sa-ui-uso--hecho", ya); g._uso.querySelector("small").textContent = ya ? g.uso.hecho : g.uso.detalle || ""; });
      if (mas) mas.hidden = !marcables().length || marcables().some(function (f) { return !f.hecho; });   // con todo pagado
      if (bt) { var falta = marcables().some(function (f) { return !f.hecho; }); bt.disabled = !falta; bt.classList.toggle("sa-ui-datos-listo", !falta); bt.innerHTML = falta ? "" : svgIcono("check", 15) + " "; bt.appendChild(doc.createTextNode(falta ? T.todo : T.todoHecho || T.todo)); }
    };
    var guardar = function () { dm.hechos = {}; dm.fijas = {}; vistas.forEach(function (x) { if (x.f.hecho) dm.hechos[x.f.id] = x.f.hecho; if (x.f.fija) dm.fijas[x.f.id] = 1; }); };
    /* Cada toque se pinta al instante y espera su turno: se mandan uno por uno, en orden. f.real: cómo está en el Hub. */
    vistas.forEach(function (x) { x.f.real = x.f.hecho; });
    var tocar = function (filas, si) {
      if (!filas.length || !mandar) return;
      nota.textContent = ""; filas.forEach(function (f) { f.hecho = si ? "1" : ""; });   // «1»: marcada; la hora la pone el Hub
      cola.push({ filas: filas, si: si }); ver(); if (!corre) { corre = true; s._ocupada = (s._ocupada || 0) + 1; seguir(); }
    };
    var seguir = function () {
      var x = cola[0]; if (!x) { corre = false; s._ocupada = Math.max(0, (s._ocupada || 0) - 1); s._fin = Date.now(); tj.removeAttribute("aria-busy"); guardar(); return; }
      tj.setAttribute("aria-busy", "true");
      var fin = function (r) {
        cola.shift(); var est = (r && r.estado) || {}, bien = !!(r && r.ok);
        x.filas.forEach(function (f) {
          var e = est[f.fila]; if (e) { f.real = e.hecho || ""; f.fija = !!e.fija; } else if (bien) f.real = x.si ? "1" : "";
          if (!cola.some(function (y) { return y.filas.indexOf(f) >= 0; })) f.hecho = f.real;   // si la volvió a tocar, manda su último toque
        });
        if (!bien) nota.textContent = (x.filas.length === 1 && vistas.length > 1 ? nombre(x.filas[0]) + ": " : "") + ((r && r.error && !/^(session|timeout|usuario)$/.test(r.error) && r.error) || "No se guardó. Tócalo otra vez.");
        ver(); seguir();
      };
      var a = { name: "dato.marcar", surfaceId: l.surfaceId, sourceComponentId: x.filas.length === 1 ? x.filas[0].id : "root", timestamp: new Date().toISOString(), userMessage: x.filas.length === 1 ? x.filas[0].boton : T.todo || x.filas[0].boton,
        context: { fuente: x.filas[0].fuente, filas: x.filas.map(function (f) { return f.fila; }), marcar: x.si ? 1 : 0 } };
      try { Promise.resolve(mandar(a)).then(fin, function () { fin(null); }); } catch (e) { fin(null); }
    };
    ver(); tj._s = s; tj._sa = { apagar: function () {}, resolver: function () {} };
    return tj;
  };

  /* ¿La Tarjeta de datos pintada (vieja) puede quedarse al llegar otra lectura del mismo mensaje? Sí si dice lo mismo, si está
     guardando un toque o si acaba de guardarlo (esa lectura pudo salir antes): nunca se repinta a medio guardar. */
  var sigueIgual = function (vieja, nueva) {
    if (vieja === nueva) return true; if (!vieja || !nueva) return false;
    if (Object.keys(vieja._borrador || {}).length) return true;   // escribe en ella (o dejó algo a medias): no se le cambia
    if (vieja._ocupada || (vieja._fin && Date.now() - vieja._fin < 5000)) return true;
    var a = leer(vieja), b = leer(nueva); return !!a && !!b && a.texto === b.texto && JSON.stringify([a.surfaceId, a.tabla]) === JSON.stringify([b.surfaceId, b.tabla]);
  };

  /* El campo de una Tarjeta de datos en el que se escribe, para devolverle el foco tras repintar el chat. */
  var foco = function (doc) { var a = doc.activeElement, c = a && a.tagName === "INPUT" && a.closest && a.closest(".sa-ui-pide"); return c ? { t: c.closest("[data-superficie]").getAttribute("data-superficie"), g: c.getAttribute("data-grupo"), c: a.getAttribute("data-campo"), ini: a.selectionStart, fin: a.selectionEnd } : null; };
  var enfocar = function (caja, f) {
    if (!f) return; var i = Array.prototype.filter.call(caja.querySelectorAll(".sa-ui-pide input"), function (x) { return x.getAttribute("data-campo") === f.c && x.closest(".sa-ui-pide").getAttribute("data-grupo") === f.g && x.closest("[data-superficie]").getAttribute("data-superficie") === f.t; })[0];
    if (i) { i.focus({ preventScroll: true }); try { i.setSelectionRange(f.ini, f.fin); } catch (e) {} }
  };

  /* Pinta la superficie. Devuelve la tarjeta (o la línea resuelta) con ._sa = { apagar(), resolver(texto, detalle) }. */
  var pintar = function (s, o) {
    o = o || {};
    var l = leer(s), doc = o.doc || raiz.document; if (!l) return null;
    if (l.tabla) return pintarDatos(s, l, o, doc);
    var dm = JSON.parse(JSON.stringify(l.datos || {}));
    var elegidaTxt = function () { var x = l.opciones.filter(function (p) { return p.letra && p.letra === dm.opcion; })[0]; return x ? x.titulo : ""; };
    if (l.resuelto) { var lr = lineaResuelta(doc, l.resuelto, elegidaTxt()); lr._sa = { apagar: function () {}, resolver: function () {} }; return lr; }
    var tj = doc.createElement("div"); tj.className = "sa-chat-tarjeta sa-ui-tarjeta"; tj.setAttribute("role", "group"); tj.setAttribute("aria-label", l.pregunta || "Opciones de Alma");
    tj.setAttribute("data-superficie", l.surfaceId);
    var botones = [], abierto = null, hecho = false;
    /* Primero la action (el chat pinta tu elección con la fila que tocaste) y luego se apaga la tarjeta. */
    var mandar = function (a) { if (hecho || !a.userMessage) return; hecho = true; if (o.alAccion) o.alAccion(a); botones.forEach(function (b) { b.disabled = true; }); };
    var api = {
      apagar: function () { hecho = true; botones.forEach(function (b) { b.disabled = true; }); },
      /* Encoge la tarjeta a su línea (P3 A): lo que se resolvió aquí mismo o lo que trajo el Hub. */
      resolver: function (texto, detalle) { var r = lineaResuelta(doc, texto, detalle); if (tj.parentNode) tj.parentNode.replaceChild(r, tj); }
    };
    tj._sa = api;
    if (l.varias) {
      /* P2 A: filas con check y «Listo (N)»; la fila «otro» abre su fecha dentro de la tarjeta. */
      var V = l.varias, marcadas = {}, otroAbierto = null;
      var listo = doc.createElement("button"); listo.type = "button"; listo.className = "sa-ui-btn sa-ui-btn--ancho";
      var ayuda = doc.createElement("span"); ayuda.className = "sa-ui-ayuda"; ayuda.setAttribute("aria-live", "polite");
      var resumen = function () {
        var t = V.opciones.filter(function (x) { return marcadas[x.valor]; }).map(function (x) { return x.titulo; });
        var otro = V.otro ? ruta(dm, V.otro.ruta) : ""; if (otroAbierto && otro) t.push(String(otro));
        return t.join(" · ");
      };
      var contar = function () {
        poner(dm, V.ruta, V.opciones.filter(function (x) { return marcadas[x.valor]; }).map(function (x) { return x.valor; }));
        if (V.otro && !otroAbierto) poner(dm, V.otro.ruta, "");
        var val = function (r) { return ruta(dm, r); }, n = (ruta(dm, V.ruta) || []).length + (otroAbierto && ruta(dm, V.otro.ruta) ? 1 : 0);
        var e = n ? checar(V.checks, val) || (otroAbierto ? checar(V.otro.checks, val) : "") : "Elige al menos una";
        listo.textContent = V.boton + (n ? " (" + n + ")" : ""); listo.disabled = !!e; listo.classList.toggle("sa-ui-btn--off", !!e); ayuda.textContent = n ? e : "";
      };
      var marcar = function (b, on) { b.classList.toggle("sa-ui-on", on); b.setAttribute("aria-checked", on ? "true" : "false"); b.querySelector(".sa-ui-marca").classList.toggle("sa-ui-marca--on", on); b.querySelector(".sa-ui-marca").innerHTML = on ? svgIcono("check", 14) : ""; };
      V.opciones.forEach(function (x) {
        var b = fila(doc, { titulo: x.titulo, detalle: x.detalle, icono: iconoOpcion(x.titulo) }, "button"); b.setAttribute("role", "checkbox");
        var mk = doc.createElement("span"); mk.className = "sa-ui-marca"; b.appendChild(mk); marcar(b, false);
        b.onclick = function () { if (hecho) return; marcadas[x.valor] = !marcadas[x.valor]; marcar(b, !!marcadas[x.valor]); contar(); };
        botones.push(b); tj.appendChild(b);
      });
      if (V.otro) {
        var bo = fila(doc, { titulo: V.otroTitulo, detalle: V.otro.tipo === "Fecha" ? "Elegir en el calendario" : "", icono: V.otro.tipo === "Fecha" ? "calendar" : "pencil", campo: V.otro }, "button");
        bo.setAttribute("role", "checkbox"); var mo = doc.createElement("span"); mo.className = "sa-ui-marca"; bo.appendChild(mo); marcar(bo, false);
        var cf = null;
        bo.onclick = function () {
          if (hecho) return; otroAbierto = !otroAbierto; marcar(bo, otroAbierto);
          if (otroAbierto) { cf = campoEn(doc, V.otro, dm, { alCambiar: contar }); bo.parentNode.insertBefore(cf.el, bo.nextSibling); try { cf.campo.focus(); } catch (e) {} }
          else if (cf) { cf.el.remove(); cf = null; }
          contar();
        };
        botones.push(bo); tj.appendChild(bo);
      }
      var pieV = doc.createElement("div"); pieV.className = "sa-ui-pie"; pieV.appendChild(ayuda); pieV.appendChild(listo); tj.appendChild(pieV);
      listo.onclick = function () { if (!listo.disabled) mandar(accion(l, V.id, V.evento, dm, resumen())); };
      botones.push(listo); contar();
      return tj;
    }
    l.opciones.forEach(function (op) {
      var b = fila(doc, op, "button"); b._op = op;
      if (op.letra) b.setAttribute("aria-label", "Opción " + op.letra + ": " + op.titulo + (op.detalle ? ". " + op.detalle : ""));
      b.onclick = function () {
        if (hecho || b.disabled) return;
        if (!op.campo) { mandar(accion(l, op.id, op.evento, dm, op.titulo)); return; }
        /* P1 A: la fila se abre aquí mismo; las demás se apagan mientras escribes. */
        if (abierto) return;
        botones.forEach(function (x) { if (x !== b) { x.classList.add("sa-ui-apagada"); x.disabled = true; } });
        b.hidden = true;
        abierto = campoEn(doc, op.campo, dm, { boton: "Enviar",
          alCancelar: function () { abierto.el.remove(); abierto = null; b.hidden = false; botones.forEach(function (x) { x.classList.remove("sa-ui-apagada"); x.disabled = false; }); try { b.focus(); } catch (e) {} },
          alListo: function () { mandar(accion(l, op.id, op.evento, dm, "")); } });
        tj.insertBefore(abierto.el, b.nextSibling);
        try { abierto.campo.focus(); } catch (e) {}
      };
      botones.push(b); tj.appendChild(b);
    });
    return tj;
  };

  var SAUi = { CATALOGO: CATALOGO, ICONOS: ICONOS, svgIcono: svgIcono, iconoOpcion: iconoOpcion, leer: leer, pintar: pintar, sigueIgual: sigueIgual, foco: foco, enfocar: enfocar, fila: fila, deOpciones: deOpciones, checar: checar, accion: accion, lineaResuelta: lineaResuelta };
  if (typeof module !== "undefined" && module.exports) module.exports = SAUi;
  raiz.SAUi = SAUi;
})(typeof window !== "undefined" ? window : globalThis);
