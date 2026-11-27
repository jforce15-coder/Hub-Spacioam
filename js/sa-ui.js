/* Spacio AM — el pintor de las superficies A2UI v1.0 con el catálogo «Spacio AM v1» (issue #1113; ds/ui/catalogo-v1.json).
   Un solo pintor para la Tarjeta de acción del chat (Hub, app e iPad), la Decisión del equipo en el chat y Pendientes, con
   el Estilo A (#317, ds/chat.css). Lo que llega del Hub ya viene validado (apps-script/ui.js, uiValidar_); aquí solo se pinta
   y se arma la action { name, surfaceId, sourceComponentId, timestamp, context, userMessage } que vuelve al Hub.
   · SAUi.leer(s): lo que dice una superficie, con los datos resueltos (null si no es del catálogo).
   · SAUi.pintar(s, o): la tarjeta (DOM). o = { doc, alAccion(accion) }. Con datos.resuelto, se encoge a una línea
     «Resuelto por Ana · B» (P3 A). Una Opcion con campo abre su campo dentro de la tarjeta con «Enviar» apagado mientras
     falle una regla (P1 A). ElegirVarias: filas con check y «Listo (N)»; su fila «otro» abre una fecha (P2 A).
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
    var r = por.root; if (!r || r.component !== "TarjetaAccion" || !Array.isArray(r.children) || !r.children.length) return null;
    var dm = c.dataModel || {}, val = function (v) { return esRuta(v) ? ruta(dm, v["@path"]) : v; };
    var campo = function (id) { var f = id ? por[id] : null; return f ? { id: f.id, tipo: f.component, etiqueta: f.etiqueta || "", placeholder: f.placeholder || "", ruta: esRuta(f.valor) ? f.valor["@path"] : "/" + f.id, checks: f["@checks"] || [] } : null; };
    var out = { surfaceId: c.surfaceId, pregunta: r.pregunta || "", variante: r.variante || "lista", texto: String(dm.texto || ""), resuelto: String(val(r.resuelto) || ""), datos: dm, opciones: [], varias: null };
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

  /* Pinta la superficie. Devuelve la tarjeta (o la línea resuelta) con ._sa = { apagar(), resolver(texto, detalle) }. */
  var pintar = function (s, o) {
    o = o || {};
    var l = leer(s), doc = o.doc || raiz.document; if (!l) return null;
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

  var SAUi = { CATALOGO: CATALOGO, ICONOS: ICONOS, svgIcono: svgIcono, iconoOpcion: iconoOpcion, leer: leer, pintar: pintar, fila: fila, deOpciones: deOpciones, checar: checar, accion: accion, lineaResuelta: lineaResuelta };
  if (typeof module !== "undefined" && module.exports) module.exports = SAUi;
  raiz.SAUi = SAUi;
})(typeof window !== "undefined" ? window : globalThis);
