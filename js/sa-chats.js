/* SAChats · la lista de Chats y los datos de cada tema (Juan, 28-dic-2026: «una sección inbox o chat… solo lo que nosotros tenemos
   que contestar… lo más importante hasta arriba… ver únicamente el chat de la notificación y el historial de ese tema»).
     · La lista (SAChats.abrir): lo que espera a Juan (5 como mucho, con su porqué), los chats de Alma, Claudio, Equipo de desarrollo y
       Consejo, lo pospuesto y lo que no entró con su motivo. Las personas van en su pestaña. Es una capa del inicio con la piel de
       Escucha lo que pienso (AlmaPiensa.piel), la misma del chat de voz: nadie copia los colores.
     · Un tema NO se dibuja aquí: se abre en la pantalla única del chat (AlmaChat.abrir, Decisión 230). SAChats.tema(id) le da los
       datos: lo último, hacia arriba solo ese tema hasta «Tú lo pediste», la decisión que espera y a dónde va lo que se escribe.
       SAChats.tarjeta es la decisión de un toque. Mientras una página no tenga AlmaChat, un tema abre lo de siempre (SAChats.antes).
     · Contestar es lo mismo que en el Centro de mando (pendienteResponder, opEnviar): no hay otra lista ni otro estado.
   Quién ve qué lo decide el Hub por la sesión (apps-script/chats.js); aquí los textos entran siempre como texto.
   Decisión 226 (docs/decisiones/226-chats-lo-que-espera-a-juan.md). Revisión: .github/chats.js. */
(function (w, d) {
  "use strict";
  var QUIEN = { alma: "Alma", claudio: "Claudio", equipo: "Equipo de desarrollo", consejo: "Consejo de sabios" };
  var CORTO = { alma: "Alma", claudio: "Claudio", equipo: "Desarrollo", consejo: "Consejo" };
  var MAX = 5;

  /* ── Piezas puras (las prueba .github/chats.js) ── */
  var DIA = 86400000;
  function ms(x) { var n = typeof x === "number" ? x : Date.parse(x || ""); return isNaN(n) ? 0 : n; }
  function dia(t, zona) { try { return new Intl.DateTimeFormat("en-CA", { timeZone: zona || undefined, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t)); } catch (e) { return new Date(t).toDateString(); } }
  function horaDe(t, zona) { return w.SAHora.texto(t, zona); }
  function diaTexto(t, ahora, zona) {
    var k = dia(t, zona); if (k === dia(ahora, zona)) return "Hoy"; if (k === dia(ahora - DIA, zona)) return "Ayer"; if (k === dia(ahora + DIA, zona)) return "Mañana";
    var o = { timeZone: zona || undefined, weekday: "long", day: "numeric", month: "long" }; if (Math.abs(ahora - t) > 300 * DIA) o.year = "numeric";
    var s = new Intl.DateTimeFormat("es-GT", o).format(new Date(t)).replace(",", ""); return s.charAt(0).toUpperCase() + s.slice(1);
  }
  /* En la lista, como en cualquier mensajería: la hora si es de hoy, «Ayer», el día de la semana o la fecha. */
  function cuando(t, ahora, zona) {
    if (!t) return ""; var x = diaTexto(t, ahora, zona); if (x === "Hoy") return horaDe(t, zona); if (x === "Ayer") return x;
    return new Intl.DateTimeFormat("es-GT", ahora - t < 6 * DIA && t < ahora ? { timeZone: zona || undefined, weekday: "short" } : { timeZone: zona || undefined, day: "numeric", month: "short" }).format(new Date(t));
  }
  /* Cuándo vuelve lo pospuesto: { k, t (ms) } para «En 1 hora», «Esta noche» (8:00 p. m., si falta más de 1 h) y «Mañana 8:00 a. m.». */
  function luego(ahora) {
    var n = new Date(ahora), noche = new Date(n.getFullYear(), n.getMonth(), n.getDate(), 20).getTime(), man = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 8).getTime();
    var l = [{ k: "En 1 hora", t: ahora + 3600000 }]; if (noche - ahora > 3600000) l.push({ k: "Esta noche", t: noche }); l.push({ k: "Mañana", t: man }); return l;
  }
  /* Los mensajes sin repetidos por id, en su orden (dos páginas pueden traer el mismo). */
  function unir(viejos, nuevos) { var v = {}; return (viejos || []).concat(nuevos || []).filter(function (m) { var k = String(m.id || ""); if (k && v[k]) return false; v[k] = 1; return true; }); }
  /* ¿Es la misma pregunta que se acaba de contestar (hace menos de 2 minutos)? */
  function repetida(h, q, ahora) { return !!(h && h.q === q && ahora - h.t < 120000); }
  /* El texto en trozos: { t } o { t, url } (solo https, sin el punto o la coma del final). */
  function partes(texto) {
    var l = [], i = 0, x, rx = /https:\/\/[^\s<>"'«»]+/g; texto = String(texto == null ? "" : texto);
    while ((x = rx.exec(texto))) { var u = x[0].replace(/[).,;:!?\]]+$/, ""); if (x.index > i) l.push({ t: texto.slice(i, x.index) }); l.push({ t: u, url: u }); i = x.index + u.length; }
    if (i < texto.length || !l.length) l.push({ t: texto.slice(i) }); return l;
  }
  /* El siguiente que espera, después del que se acaba de contestar. */
  function sigue(l, id) { return (l || []).filter(function (x) { return x.id !== id; })[0] || null; }

  /* ── Dibujo ── */
  function el(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function btn(c, x, fn) { var b = el("button", c, x); b.type = "button"; if (fn) b.onclick = fn; return b; }
  function svg(p, n) { var s = d.createElementNS("http://www.w3.org/2000/svg", "svg"), a = d.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", n || 20); s.setAttribute("height", n || 20); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "ch-ic"); a.setAttribute("d", p); s.appendChild(a); return s; }
  var I = { atras: "M15 5l-7 7 7 7", arriba: "M12 19V6M6 11l6-6 6 6", abajo: "M12 5v13M6 13l6 6 6-6", check: "M5 12.5l4.5 4.5L19 7.5", ir: "M9 5l7 7-7 7", luego: "M12 7v5l3 2M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z", equipo: "M8.5 8 4.5 12l4 4M15.5 8l4 4-4 4M13.3 5.5l-2.6 13", consejo: "M12 4.2v.1M19.4 9.6v.1M16.6 18.3v.1M7.4 18.3v.1M4.6 9.6v.1", callado: "M5 5l14 14M9 6.2A5 5 0 0 1 17 10v3l1.6 3M7 10v3l-2 4h11M10 20h4" };
  function quieto() { try { return w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }
  var EASE = "cubic-bezier(.32,.72,0,1)";

  /* ── El Hub ── (SAChats.conectar(h) lo cambia por uno de mentira: los bancos de prueba) */
  var hub = {
    llama: function (b) { return w.ALMA && ALMA.chats ? ALMA.chats(b) : Promise.resolve({ ok: false, error: "Abre Chats desde la app de Alma." }); },
    responder: function (x, t) { return ALMA.pendienteResponder(x.id, t, x.pide && x.pide.huella).then(function (r) { var a = r && (r.respuesta || (r.alma && r.alma.texto)); return r && r.ok ? { ok: true, respuesta: a || "" } : r; }); },
    listo: function (x) { return ALMA.pendienteResolver(x.id); },
    escribir: function (t, texto) {
      if (t.escribir === "claudio") return ALMA.claudioEscribir(texto, t.id);
      return ALMA.opEnviar({ texto: texto, canal: "app", orbita: t.orbita || "" }).then(function (r) { return r && r.ok ? { ok: true, respuesta: (r.alma && r.alma.texto) || "", sigue: !!r.seguira } : r; });
    },
    personas: function () {
      return ALMA.bandeja({ op: "lista" }).then(function (r) {
        if (!r || !r.ok) return r; var g = function (c) { return r.personas.filter(function (p) { return p.carril === c; }).length; }, t = r.personas.filter(function (p) { return p.carril === "toca"; });
        return { ok: true, toca: t.slice(0, 20).map(function (p) { return { id: p.id, nombre: p.nombre, sobre: (p.reserva && p.reserva.propiedad) || "", frase: p.texto || "", porque: p.razon || "", ts: p.ultimo_ts }; }), orden: g("alma") + g("espera") + g("listo"),
          por: [{ n: g("alma"), t: "los lleva Alma" }, { n: g("espera"), t: "esperan a la otra persona" }, { n: g("listo"), t: "quedaron listos hoy" }].filter(function (x) { return x.n; }) };
      });
    },
    ir: function (u) { if (!(w.AlmaConv && AlmaConv.abrir(u))) w.location.href = u; },
    ahora: function () { return Date.now(); }
  };
  function llama(op, x) { return Promise.resolve(hub.llama(Object.assign({ op: op }, x || {}))); }

  /* ── Lo que se sabe (la lista, lo recién contestado y cada tema abierto leen lo mismo) ── */
  var S = { v: null, err: "", hechos: {}, personas: null, callado: null, tab: "alma", casa: "", casas: {}, mas: false, vez: 0 };
  function zona() { return (S.v && S.v.zona) || ""; }
  function pregunta(x) { return String((x.pide && x.pide.necesito) || x.frase || ""); }
  function pendiente(x) { return !repetida(S.hechos[x.id], pregunta(x), hub.ahora()); }
  function esperan() { return S.v ? (S.v.esperan || []).concat(S.v.mas || []) : []; }
  /* Sale de la lista al instante; entra la que sigue. */
  function quitar(x) {
    S.hechos[x.id] = { q: pregunta(x), t: hub.ahora() }; if (!S.v) return;
    var l = esperan(), y = l.filter(function (z) { return z.id === x.id; })[0]; if (!y) return; l = l.filter(function (z) { return z !== y; });
    S.v.esperan = l.slice(0, MAX); S.v.mas = l.slice(MAX); (S.v.fijos || []).forEach(function (f) { if (f.k === y.quien && f.espera) f.espera--; });
    irse(x.id);
  }
  function cargar() {
    var n = ++S.vez; S.err = "";
    return llama("lista", S.v && !S.v.ultima && S.v.v ? { v: S.v.v } : null).then(function (r) {
      if (n !== S.vez || (r && r.ok && r.igual)) return;
      if (!r || !r.ok) { S.err = (r && r.error) || "No pude traer tus chats."; if (S.v) avisar("No pude actualizar. Esto es lo último que vi."); pintar(); return; }
      var l = (r.esperan || []).concat(r.mas || []).filter(pendiente); r.esperan = l.slice(0, MAX); r.mas = l.slice(MAX); S.v = r; pintar();
    }, function () { if (n !== S.vez) return; S.err = "Sin conexión. Tus chats siguen a salvo."; if (S.v) avisar("Sin conexión. Esto es lo último que vi."); pintar(); });
  }
  function traer() {
    var u = S.v ? Promise.resolve() : llama("ultima").then(function (r) { if (r && r.ok && !S.v) { r.ultima = r.ultima || 1; S.v = r; pintar(); } }, function () {});
    var l = cargar(); l.then(function () { traerPersonas(); llama("callado").then(function (r) { S.callado = r; pintar(); }, function () {}); }); return Promise.all([u, l]);
  }
  function traerPersonas() { return Promise.resolve(hub.personas()).then(function (r) { S.personas = r || { ok: false }; pintar(); }, function () { S.personas = { ok: false, error: "Sin conexión." }; pintar(); }); }
  function posponer(x, hasta) {
    return llama("posponer", { id: x.id, hasta: hasta }).then(function (r) {
      if (!r || !r.ok) return { ok: false, error: (r && r.error) || "No pude guardarlo. Inténtalo otra vez." };
      if (!hasta) { delete S.hechos[x.id]; if (S.v) S.v.v = ""; return cargar().then(function () { return r; }); }
      quitar(x); if (S.v) { S.v.despues = (S.v.despues || []).filter(function (y) { return y.id !== x.id; }).concat([{ id: x.id, titulo: x.titulo, quien: x.quien, hasta: hasta }]); S.v.v = ""; } return r;
    }, function () { return { ok: false, error: "No pude guardarlo. Revisa tu conexión." }; });
  }
  function dice(x, hasta) { posponer(x, hasta).then(function (r) { if (!r.ok) { avisar(r.error); pintar(); return; } if (hasta) avisar("Vuelve " + vuelve(hasta), "Deshacer", function () { dice(x, 0); }); }); }

  /* ── Un tema (lo usa la pantalla del chat, js/alma-chat.js) ── */
  function tema(id) {
    var T = { id: String(id), d: null, item: null, vistos: {} };
    function guarda(r, antes) {
      if (!r || !r.ok) return r || { ok: false, error: "No pude abrir este tema." };
      r.mensajes = r.mensajes || []; r.mensajes.forEach(function (m) { T.vistos[visto(m)] = 1; }); if (r.item && !pendiente(r.item)) r.item = null;
      if (antes) { T.d.mensajes = unir(r.mensajes, T.d.mensajes); T.d.hayMas = !!(r.hayMas && r.antes && r.antes !== T.d.antes); T.d.antes = r.antes; if (r.original) T.d.original = r.original; r.hayMas = T.d.hayMas; }
      else { T.d = Object.assign({}, r); T.item = r.item || null; }
      return r;
    }
    T.traer = function () { return llama("tema", { id: T.id }).then(guarda); };
    T.mas = function () {
      if (!T.d || !T.d.hayMas) return Promise.resolve({ ok: true, mensajes: [], hayMas: false }); if (T.va) return T.va;
      return (T.va = llama("tema", { id: T.id, antes: T.d.antes }).then(function (r) { T.va = null; return guarda(r, true); }, function (e) { T.va = null; throw e; }));
    };
    /* Hasta lo que Juan pidió: trae las páginas que falten (12 como mucho). */
    T.origen = function (n) {
      if (!T.d) return Promise.resolve(null); if (T.d.original || !T.d.hayMas || (n || 0) >= 12) return Promise.resolve(T.d.original ? T.d.mensajes.filter(function (m) { return m.id === T.d.original.id; })[0] || null : null);
      return T.mas().then(function (r) { return r && r.ok ? T.origen((n || 0) + 1) : null; });
    };
    /* Se contesta la tarjeta que se ve: su huella es la que viaja. x: la que se tocó; lo escrito a mano usa la pintada (T.vista). */
    T.enviar = function (texto, tocada) {
      if (!T.d) return Promise.resolve({ ok: false, error: "Todavía está cargando. Espera un momento." });
      var x = tocada || (T.item && T.vista) || T.item; if (!x && T.d.tema && T.d.tema.escribir === "") return Promise.resolve({ ok: false, error: "Aquí ya no se escribe." });
      var no = function () { return { ok: false, error: "No salió. Revisa tu conexión e inténtalo otra vez." }; };
      return Promise.resolve(x ? hub.responder(x, texto) : hub.escribir((T.d && T.d.tema) || { id: T.id }, texto)).then(function (r) {
        if (!r || !r.ok) return r && r.error ? r : no(); if (x) { T.item = T.vista = null; quitar(x); r.contestado = true; } return r;
      }, no);
    };
    T.nuevos = function () {
      return llama("tema", { id: T.id }).then(function (r) { if (!r || !r.ok) return []; var l = (r.mensajes || []).filter(function (m) { return !T.vistos[visto(m)]; }); l.forEach(function (m) { T.vistos[visto(m)] = 1; }); if (r.item && pendiente(r.item)) { T.item = r.item; if (T.vista && firma(T.vista) !== firma(r.item) && T.repinta) T.repinta("Cambió mientras lo veías. Míralo otra vez."); } return l; }, function () { return []; });
    };
    T.posponer = function (hasta) { return T.item ? posponer(T.item, hasta) : Promise.resolve({ ok: false, error: "Aquí no hay nada que espere." }); };
    T.listo = function () { var x = T.item; return x ? Promise.resolve(hub.listo(x)).then(function (r) { if (r && r.ok) { T.item = null; quitar(x); } return r; }) : Promise.resolve({ ok: false }); };
    T.sigue = function () { return sigue(esperan(), T.item ? T.item.id : T.id); };
    return T;
  }
  /* «Qué pasa» no es un mensaje guardado: si su texto cambia, es uno nuevo y se vuelve a mostrar. */
  function visto(m) { return String(m.id) + (m.suelto ? "|" + String(m.texto || "") : ""); }
  function firma(x) { return x.id + "|" + ((x.pide && x.pide.huella) || ""); }
  /* Lo que Juan decide con un toque: sus opciones (la recomendada, marcada), más tarde y ya está. */
  function tarjeta(T, x, h) {
    estilos(); h = h || {}; T.vista = x; var p = x.pide || {}, c = el("div", "ch-tar"), err = el("p", "ch-err"); err.hidden = true; err.setAttribute("role", "alert");
    function mal(t) { delete c.dataset.va; c.querySelectorAll("[aria-pressed]").forEach(function (b) { b.removeAttribute("aria-pressed"); }); err.textContent = t || "No salió. Inténtalo otra vez."; err.hidden = false; }
    /* La tarjeta cambió mientras la veías (su pregunta, su texto o sus opciones): se arma de nuevo con la de ahora, y se decide sobre esa. */
    function repinta(t) { if (T.vista !== x || c.dataset.va || !c.parentNode) return; if (h.alCambiar) { h.alCambiar(t); return; } var n = tarjeta(T, T.item, h), e = n.querySelector(".ch-err"); n.className = c.className; e.textContent = t; e.hidden = false; c.parentNode.replaceChild(n, c); }
    T.repinta = repinta;
    function otra(t) { T.traer().then(function () { if (!T.item || !c.parentNode) { mal("Esa ya no espera nada."); return; } delete c.dataset.va; repinta(t); }, function () { mal(t); }); }
    function hace(b, fn, fin) { if (c.dataset.va) return; c.dataset.va = "1"; err.hidden = true; if (b) b.setAttribute("aria-pressed", "true"); Promise.resolve(fn()).then(function (r) { if (r && r.cambio) { otra(r.error); return; } if (r && r.ok === false) { mal(r.error); return; } c.classList.add("ya"); if (fin) fin(r); }, function (e) { mal(e && e.message); }); }
    if (p.necesito) c.appendChild(el("p", "ch-nec", p.necesito));
    if (p.texto) { c.appendChild(el("p", "ch-ex-r", "Esto es lo que saldría")); c.appendChild(el("blockquote", "ch-exacto", p.texto)); }
    (p.opciones || []).forEach(function (o) {
      var b = btn("ch-op", null, function () { hace(b, function () { return h.alElegir ? h.alElegir(o.texto, x) : T.enviar(o.texto, x); }); }), t = el("span"); t.appendChild(el("b", "", o.texto));
      if (o.rec) { t.appendChild(el("small", "", "Recomendada" + (p.porque ? " · " + p.porque : ""))); b.classList.add("rec"); } b.appendChild(t); b.appendChild(svg(I.ir, 16)); c.appendChild(b);
    });
    if (x.enlace && /^https:\/\//.test(x.enlace.url)) { var a = el("a", "ch-op"); a.href = x.enlace.url; a.appendChild(el("b", "", x.enlace.texto || "Abrir")); a.appendChild(svg(I.ir, 16)); c.appendChild(a); }
    c.appendChild(err); var f = el("div", "ch-dos"), g = el("div", "ch-luego"), l = btn("ch-txt", "Más tarde", function () { g.hidden = !g.hidden; l.setAttribute("aria-expanded", g.hidden ? "false" : "true"); if (!g.hidden) g.scrollIntoView({ block: "nearest" }); });
    l.setAttribute("aria-expanded", "false"); f.appendChild(l); if (x.listo) { var y = btn("ch-txt", "Ya está", function () { hace(y, T.listo, h.alSalir); }); f.appendChild(y); } c.appendChild(f); g.hidden = true;
    luego(hub.ahora()).forEach(function (k) { var b = btn("ch-pil", k.k, function () { hace(b, function () { return T.posponer(k.t); }, function () { avisar("Vuelve " + vuelve(k.t)); if (h.alSalir) h.alSalir(); }); }); g.appendChild(b); }); c.appendChild(g); return c;
  }

  /* ── Abrir un tema ── */
  function abrirTema(x, desde, previo, siNoEsta, alLeer) {
    if (w.AlmaChat && AlmaChat.abrir) {
      if (A.r) A.r.classList.add("detras");
      AlmaChat.abrir({ modo: "texto", tema: { id: x.id, quien: x.quien || "alma", titulo: x.titulo || "" }, desde: desde, previo: previo || "", alLeer: alLeer, siNoEsta: function () { vuelta(); if (siNoEsta) siNoEsta(); else avisar("Ese tema ya no está guardado."); }, alCerrar: vuelta });
      return true;
    }
    return SAChats.antes(x);
  }
  function vuelta() { if (!A.r) return; A.r.classList.remove("detras"); if (A.on) { pintar(); cargar(); } }
  /* Mientras la página no tiene la pantalla única del chat, un tema abre lo de siempre. */
  function antes(x) {
    var id = String(x.id);
    if (esperan().some(function (y) { return y.id === id; }) && w.SANav && SANav.ver) { cerrar(); SANav.ver("pend", id); return true; }
    if (/^tm/.test(id)) { hub.ir("/alma/conversaciones.html?tab=tema&tema=" + encodeURIComponent(id)); return true; }
    w.location.href = /^(pj|db):/.test(id) ? "proyectos.html" : "claudio.html"; return true;
  }
  /* Tocar una notificación abre su tema (js/sa-destino.js). false: esa persona o esa página siguen con lo de siempre. */
  function deAviso(t, id, previo, siNoEsta, alLeer) {
    if (!id || !(w.AlmaChat && AlmaChat.abrir) || !puede()) return false; var p = previo && typeof previo === "object" ? previo : {};
    return abrirTema({ id: id, quien: p.quien, titulo: String(p.titulo || "").slice(0, 80) }, "aviso", String(p.texto || "").slice(0, 1000), siNoEsta, alLeer);
  }
  function puede() { try { return !!(w.AlmaAjustes && AlmaAjustes.principal()); } catch (e) { return false; } }

  /* ── La lista ── */
  var A = { r: null, on: false, cuerpo: null, t: 0, reloj: 0 };
  function vuelve(t) { var x = diaTexto(t, hub.ahora(), zona()); return (x === "Hoy" ? "a las " : x.toLowerCase() + ", ") + horaDe(t, zona()); }
  function cara(q, persona) {
    var c = el("span", "ch-cara ch-cara--" + (persona ? "persona" : q)); c.setAttribute("aria-hidden", "true");
    if (persona) c.textContent = String(persona).split(/\s+/).slice(0, 2).map(function (p) { return p.charAt(0); }).join("").toUpperCase();
    else if (q === "claudio") c.textContent = "C"; else if (q === "alma") c.textContent = "✦"; else c.appendChild(svg(I[q], 24)); return c;
  }
  function avisar(t, boton, fn) {
    if (!A.on) return; clearTimeout(A.t); A.toast.textContent = ""; A.toast.appendChild(el("span", "", t)); if (boton) A.toast.appendChild(btn("", boton, function () { A.toast.hidden = true; fn(); }));
    A.toast.hidden = false; A.t = setTimeout(function () { A.toast.hidden = true; }, 6000);
  }
  function montar() {
    if (A.r) return; estilos(); var r = A.r = el("section", "ach"), P = w.AlmaChatVoz && AlmaChatVoz.piezas; r.setAttribute("role", "dialog"); r.setAttribute("aria-label", "Chats"); r.setAttribute("data-sa-esquina", "br"); r.hidden = true;
    var fondo = null; try { fondo = P && P.fondo ? P.fondo() : null; } catch (e) {} r.appendChild(fondo && fondo.nodeType ? fondo : el("div", "ach-velo"));
    var c = el("div", "ach-in"), cab = el("header", "ach-cab"); A.x = btn("ach-x", null, function () { if (S.casa) casa(""); else cerrar(); }); A.h = el("h1", "", "Chats"); A.h.tabIndex = -1; A.tabs = el("div", "ch-tabs"); A.tabs.setAttribute("role", "tablist");
    cab.appendChild(A.x); cab.appendChild(A.h); A.cuerpo = el("div", "ach-cuerpo"); c.appendChild(cab); c.appendChild(A.tabs); c.appendChild(A.cuerpo); r.appendChild(c); A.toast = el("div", "ch-toast"); A.toast.hidden = true; A.toast.setAttribute("role", "status"); r.appendChild(A.toast); d.body.appendChild(r);
    w.addEventListener("popstate", function () { if (A.on && !(history.state && history.state.saChats)) cerrar(true); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && A.on && !r.classList.contains("detras")) { if (S.casa) casa(""); else cerrar(); } });
    d.addEventListener("visibilitychange", function () { if (!d.hidden && A.on) cargar(); });
  }
  function abrir() {
    if (A.on) return true; montar(); A.on = true; S.casa = ""; S.tab = "alma"; A.r.hidden = false; pintar(); void A.r.offsetWidth; A.r.classList.add("on"); A.r.classList.remove("detras"); traer();
    try { history.pushState({ saChats: 1 }, ""); } catch (e) {} try { A.h.focus({ preventScroll: true }); } catch (e) {}
    A.reloj = setInterval(function () { if (!d.hidden && A.on && !A.r.classList.contains("detras") && !S.casa) cargar(); }, 60000); return true;
  }
  function cerrar(desdeHistoria) {
    if (!A.on) return; A.on = false; clearInterval(A.reloj); clearTimeout(A.t); A.toast.hidden = true; A.r.classList.remove("on"); setTimeout(function () { if (!A.on) { A.r.hidden = true; A.cuerpo.textContent = ""; } }, 380);
    if (!desdeHistoria && history.state && history.state.saChats) { try { history.back(); } catch (e) {} }
  }
  function casa(k) { S.casa = k; pintar(); A.cuerpo.scrollTop = 0; try { A.h.focus({ preventScroll: true }); } catch (e) {} if (k && k !== "callado") llama("casa", { k: k }).then(function (r) { S.casas[k] = r || { ok: false }; if (S.casa === k) pintar(); }, function () { S.casas[k] = { ok: false, error: "Sin conexión." }; if (S.casa === k) pintar(); }); }

  function rotulo(t, n) { var h = el("h2", "ch-rot", t); if (n) h.appendChild(el("span", "", n)); return h; }
  function espera() { var e = el("div", "ch-esq"); for (var i = 0; i < 4; i++) e.appendChild(el("i")); e.setAttribute("role", "status"); e.setAttribute("aria-label", "Cargando"); return e; }
  function fallo(t, otra) { var e = el("div", "ch-vacio"); e.appendChild(el("p", "", t)); e.appendChild(btn("ch-pil", "Intentar otra vez", otra)); return e; }
  function vacio(t, s) { var e = el("div", "ch-vacio"); e.appendChild(el("h2", "", t)); if (s) e.appendChild(el("p", "", s)); return e; }
  /* Una burbuja de la lista: quién, de qué, cuándo, la frase y por qué llegó. */
  function burbuja(x, alTocar) {
    var b = btn("ch-b", null, alTocar), m = el("span", "ch-m"), l = el("span", "ch-l1"); l.appendChild(el("b", "", x.nombre)); l.appendChild(el("small", "", cuando(ms(x.ts), hub.ahora(), zona()))); m.appendChild(l);
    if (x.titulo) m.appendChild(el("span", "ch-tema", x.titulo)); if (x.frase) m.appendChild(el("span", "ch-l2", x.frase)); if (x.porque) m.appendChild(el("span", "ch-por", x.porque));
    if (x.total) { var g = el("span", "ch-barra"); g.setAttribute("role", "img"); g.setAttribute("aria-label", "Paso " + x.indice + " de " + x.total); for (var i = 0; i < x.total; i++) g.appendChild(el("i", i < x.indice ? "si" : "")); m.appendChild(g); }
    if (x.cara) b.appendChild(x.cara); b.appendChild(m); return b;
  }
  function fila(x) {
    var r = el("div", "ch-res"), tras = el("span", "ch-tras"); r.dataset.id = x.id; tras.setAttribute("aria-hidden", "true"); tras.appendChild(svg(I.luego, 20)); tras.appendChild(el("span", "", "En 1 hora"));
    var b = burbuja({ nombre: QUIEN[x.quien] || "Alma", titulo: x.titulo, frase: x.frase, porque: x.porque, ts: x.ts, cara: cara(x.quien) }, function () { if (!r.dataset.arrastro) abrirTema(x, "chats"); });
    r.appendChild(tras); r.appendChild(b); arrastre(r, b, function () { dice(x, hub.ahora() + 3600000); }); return r;
  }
  /* Deslizar a la izquierda: más tarde (1 hora). Lo mismo está en el tema, con un botón. */
  function arrastre(r, b, fn) {
    var x0 = 0, y0 = 0, dx = 0, va = false, id = null;
    b.addEventListener("pointerdown", function (e) { x0 = e.clientX; y0 = e.clientY; dx = 0; va = false; id = e.pointerId; delete r.dataset.arrastro; });
    b.addEventListener("pointermove", function (e) {
      if (id !== e.pointerId) return; var a = e.clientX - x0, v = e.clientY - y0;
      if (!va) { if (Math.abs(a) < 10 || Math.abs(a) < Math.abs(v) * 1.4 || a > 0) return; va = true; r.dataset.arrastro = "1"; r.classList.add("va"); try { b.setPointerCapture(id); } catch (x) {} }
      dx = Math.min(0, a); b.style.transform = "translate3d(" + dx + "px,0,0)"; r.classList.toggle("lista", dx < -96);
    });
    var fin = function () {
      id = null; if (!va) return; va = false; var ya = dx < -96;
      b.style.transition = "transform .28s " + EASE; b.style.transform = ya ? "translate3d(-100%,0,0)" : ""; setTimeout(function () { b.style.transition = ""; delete r.dataset.arrastro; r.classList.remove("va"); if (ya) fn(); }, ya ? 180 : 290);
    };
    b.addEventListener("pointerup", fin); b.addEventListener("pointercancel", function () { dx = 0; fin(); });
  }
  /* La que se contestó se va, y las demás suben a su lugar. */
  function irse(id) {
    var f = A.on && A.cuerpo ? [].filter.call(A.cuerpo.querySelectorAll(".ch-res"), function (r) { return r.dataset.id === id; })[0] : null; if (!f || quieto() || !f.animate || A.r.classList.contains("detras")) { pintar(); return; }
    var antes = {}; A.cuerpo.querySelectorAll(".ch-res").forEach(function (r) { antes[r.dataset.id] = r.getBoundingClientRect().top; });
    f.animate([{ opacity: 1 }, { opacity: 0, transform: "translate3d(-24px,0,0)" }], { duration: 180, easing: "ease-in", fill: "forwards" }).onfinish = function () {
      pintar(); A.cuerpo.querySelectorAll(".ch-res").forEach(function (r) { var a = antes[r.dataset.id], b = r.getBoundingClientRect().top; if (a == null) r.animate([{ opacity: 0, transform: "translate3d(0,18px,0)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: EASE }); else if (Math.abs(a - b) > 1) r.animate([{ transform: "translate3d(0," + (a - b) + "px,0)" }, { transform: "none" }], { duration: 360, easing: EASE }); });
    };
  }
  function pestanas() {
    A.tabs.textContent = ""; A.tabs.hidden = !!S.casa; var n = S.personas && S.personas.ok ? S.personas.toca.length : 0;
    [["alma", "Alma y equipo"], ["personas", "Personas"]].forEach(function (t) {
      var b = btn("ch-tab", t[1], function () { if (S.tab === t[0]) return; S.tab = t[0]; pintar(); A.cuerpo.scrollTop = 0; }); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", S.tab === t[0] ? "true" : "false");
      if (t[0] === "personas" && n) { b.appendChild(el("i", "", String(n))); b.setAttribute("aria-label", "Personas, " + n + (n === 1 ? " espera" : " esperan") + " tu respuesta"); } A.tabs.appendChild(b);
    });
  }
  function pintar() {
    if (!A.on || !A.cuerpo) return; var c = A.cuerpo, y = c.scrollTop, k = S.casa; if (c.querySelector(".va")) return;   // con un dedo arrastrando, no se repinta debajo
    A.h.textContent = !k ? "Chats" : k === "callado" ? "Fuera de tu lista" : QUIEN[k]; A.x.textContent = ""; A.x.appendChild(svg(k ? I.atras : "M6 6l12 12M18 6 6 18", 20)); A.x.setAttribute("aria-label", k ? "Volver a Chats" : "Cerrar Chats");
    pestanas(); c.textContent = ""; c.inert = !!(S.v && S.v.ultima && !k && S.tab === "alma" && !S.err);
    if (k === "callado") pintarCallado(c); else if (k) pintarCasa(c, k); else if (S.tab === "personas") pintarPersonas(c); else if (!S.v) c.appendChild(S.err ? fallo(S.err, function () { S.err = ""; pintar(); traer(); }) : espera()); else pintarLista(c);
    c.scrollTop = y;
  }
  function pintarLista(c) {
    var l = S.v.esperan || [], mas = S.v.mas || [];
    if (S.v.ultima && !S.err) c.appendChild(el("p", "ch-act", "Actualizando…"));
    if (l.length) { c.appendChild(rotulo("Te esperan")); l.forEach(function (x) { c.appendChild(fila(x)); }); } else c.appendChild(vacio("Nada te espera", "Alma sigue trabajando y te escribe si hace falta."));
    if (mas.length) { var b = btn("ch-linea", null, function () { S.mas = !S.mas; pintar(); }); b.setAttribute("aria-expanded", S.mas ? "true" : "false"); b.appendChild(el("span", "", mas.length === 1 ? "1 más puede esperar" : mas.length + " más pueden esperar")); b.appendChild(svg(I.ir, 16)); c.appendChild(b); if (S.mas) mas.forEach(function (x) { c.appendChild(fila(x)); }); }
    var f = el("div", "ch-fijos"); f.setAttribute("role", "group"); f.setAttribute("aria-label", "Tus chats");
    (S.v.fijos || []).forEach(function (k) { var b = btn("ch-fijo", null, function () { casa(k.k); }); b.appendChild(cara(k.k)); b.appendChild(el("span", "", CORTO[k.k])); if (k.espera) b.appendChild(el("i", "", String(k.espera))); b.setAttribute("aria-label", QUIEN[k.k] + (k.espera ? ", " + k.espera + (k.espera === 1 ? " espera" : " esperan") + " tu respuesta" : "")); f.appendChild(b); }); c.appendChild(f);
    (S.v.despues || []).forEach(function (x) { var a = el("div", "ch-linea"); a.appendChild(svg(I.luego, 18)); a.appendChild(el("span", "", x.titulo + " · vuelve " + vuelve(ms(x.hasta)))); a.appendChild(btn("ch-txt", "Traer ya", function () { dice(x, 0); })); c.appendChild(a); });
    var n = S.callado && S.callado.ok ? S.callado.items.length : 0, q = btn("ch-linea", null, function () { casa("callado"); }); q.appendChild(svg(I.callado, 18)); q.appendChild(el("span", "", n ? n + (n === 1 ? " cosa que no necesita nada de ti" : " cosas que no necesitan nada de ti") : "Lo que no necesita nada de ti")); q.appendChild(svg(I.ir, 16)); c.appendChild(q);
  }
  function pintarPersonas(c) {
    var p = S.personas; if (!p) { c.appendChild(espera()); return; } if (!p.ok) { c.appendChild(fallo(p.error || "No pude traer a las personas.", function () { S.personas = null; pintar(); traerPersonas(); })); return; }
    if (p.toca.length) { c.appendChild(rotulo("Esperan tu respuesta")); p.toca.forEach(function (x) { c.appendChild(burbuja({ nombre: x.nombre, titulo: x.sobre, frase: x.frase, porque: x.porque, ts: x.ts, cara: cara("", x.nombre) }, function () { hub.ir("/alma/bandeja.html?p=" + encodeURIComponent(x.id)); })); }); } else c.appendChild(vacio("Nadie te espera", "Alma está contestando lo demás."));
    if (p.orden) { var b = btn("ch-linea", null, function () { hub.ir("/alma/bandeja.html"); }), t = el("span", "", p.orden + " en orden"); b.appendChild(svg(I.check, 18)); (p.por || []).forEach(function (q) { t.appendChild(el("small", "", q.n + " " + q.t)); }); b.appendChild(t); b.appendChild(svg(I.ir, 16)); c.appendChild(b); }
  }
  /* Los temas de Alma, de Claudio, del equipo o del Consejo: primero lo que espera, luego lo que va y lo terminado. */
  function pintarCasa(c, k) {
    var r = S.casas[k], es = esperan().filter(function (x) { return x.quien === k; });
    if (es.length) { c.appendChild(rotulo("Te esperan")); es.forEach(function (x) { c.appendChild(fila(x)); }); }
    if (k === "alma" || k === "claudio") { var n = btn("ch-linea", null, function () { abrirTema({ id: "con:" + k, quien: k, titulo: QUIEN[k] }, "chats"); }); n.appendChild(svg("M12 5v14M5 12h14", 18)); n.appendChild(el("span", "", k === "alma" ? "Escribirle a Alma" : "Pedirle algo a Claudio")); n.appendChild(svg(I.ir, 16)); if (w.AlmaChat) c.appendChild(n); }
    if (!r) { c.appendChild(espera()); return; } if (!r.ok) { c.appendChild(fallo(r.error || "No pude abrir este chat.", function () { delete S.casas[k]; casa(k); })); return; }
    var l = (r.temas || []).filter(function (t) { return !es.some(function (x) { return x.id === t.id || (x.tema && x.tema === t.tema); }); });
    [["curso", "En curso"], ["listo", k === "consejo" ? "Lo que discutieron para ti" : "Terminados"]].forEach(function (g) { var q = l.filter(function (t) { return (t.est === "listo") === (g[0] === "listo"); }); if (!q.length) return; c.appendChild(rotulo(g[1])); q.forEach(function (t) { c.appendChild(burbuja({ nombre: t.titulo, frase: t.texto, ts: t.ts, indice: t.indice, total: t.total }, function () { abrirTema({ id: t.id, quien: k === "equipo" ? "claudio" : k, titulo: t.titulo }, "chats"); })); }); });
    if (!es.length && !l.length) c.appendChild(vacio("Todavía no hay temas aquí"));
  }
  function pintarCallado(c) {
    var r = S.callado; if (!r) { c.appendChild(espera()); return; } if (!r.ok) { c.appendChild(fallo(r.error || "No pude traerlo.", function () { S.callado = null; pintar(); llama("callado").then(function (x) { S.callado = x; pintar(); }); })); return; }
    var g = {}, o = []; r.items.forEach(function (x) { if (!g[x.porque]) { g[x.porque] = []; o.push(x.porque); } g[x.porque].push(x); });
    o.forEach(function (k) { c.appendChild(rotulo(k, String(g[k].length))); g[k].forEach(function (x) { c.appendChild(burbuja({ nombre: x.titulo, frase: x.texto !== x.titulo ? x.texto : "", ts: x.ts }, function () { abrirTema({ id: x.tema, quien: x.quien, titulo: x.titulo }, "chats"); })); }); }); if (!o.length) c.appendChild(vacio("Hoy todo lo que pasó está en tu lista"));
  }
  function estilos() {
    if (d.getElementById("ach-css")) return; var p = (w.AlmaPiensa && AlmaPiensa.piel) || {}, s = el("style"); s.id = "ach-css";
    s.textContent = [
      ".ach{position:fixed;inset:0;z-index:2147483100;isolation:isolate;color:#FFFDFB;font:500 14.5px/1.4 Montserrat,system-ui,sans-serif;-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent;opacity:0;pointer-events:none;transition:opacity .34s ease;overflow:hidden}",
      ".ach.on{opacity:1;pointer-events:auto}.ach.on.detras{visibility:hidden;transition:visibility 0s linear .5s}.ach[hidden],.ach [hidden],.ch-tar [hidden]{display:none!important}",
      ".ach-velo{position:absolute;inset:0;" + p.velo + "}.ach::before{content:'';position:absolute;inset:0;background:rgba(48,34,36,.34)}",   // más tupido que en la llamada: aquí se lee, no se mira
      ".ach-in{position:relative;height:100%;max-width:640px;margin:0 auto;display:flex;flex-direction:column;padding:0 max(14px,env(safe-area-inset-right)) 0 max(14px,env(safe-area-inset-left))}",
      ".ach button,.ch-tar button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent}.ach *,.ch-tar,.ch-tar *{box-sizing:border-box}.ach button:focus-visible,.ch-tar button:focus-visible{outline:2px solid #FFFDFB;outline-offset:2px}.ach h1:focus{outline:none}",
      ".ch-ic{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}",
      ".ach-cab{flex:none;display:flex;align-items:center;gap:12px;padding:calc(env(safe-area-inset-top,0px) + 12px) 0 4px}.ach-cab h1{flex:1;min-width:0;margin:0;font:500 30px/1.25 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em;color:#FFFDFB;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".ach .ach-x{width:44px;height:44px;flex:none;border-radius:50%;display:grid;place-items:center;background:rgba(46,48,48,.8);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.18);transition:transform .2s}.ach .ach-x:active{transform:scale(.92)}",
      ".ch-tabs{flex:none;display:flex;gap:22px;padding:0 6px}.ach .ch-tab{position:relative;min-height:44px;display:inline-flex;align-items:center;gap:7px;font-weight:600;color:rgba(255,253,251,.8)}.ach .ch-tab[aria-selected=true]{color:#FFFDFB}.ch-tab[aria-selected=true]::after{content:'';position:absolute;left:0;right:0;bottom:4px;height:2px;border-radius:2px;background:var(--color-peach,#E9826A)}",
      ".ch-tab i,.ch-fijo i{min-width:20px;height:20px;padding:0 6px;border-radius:10px;display:inline-grid;place-items:center;background:var(--color-peach,#E9826A);color:#2B2322;font:700 12px/1 Montserrat,sans-serif}",
      ".ach-cuerpo{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding:0 0 calc(env(safe-area-inset-bottom,0px) + 104px);-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 12px,#000 calc(100% - 40px),transparent);mask-image:linear-gradient(180deg,transparent 0,#000 12px,#000 calc(100% - 40px),transparent)}.ach-cuerpo::-webkit-scrollbar{display:none}",
      ".ch-rot{margin:0;padding:16px 6px 8px;font:600 13px/1.3 Montserrat,sans-serif;color:#FFFDFB;display:flex;gap:8px}.ch-act{margin:0;padding:12px 6px 0;font-size:12.5px;color:#FFFDFB}",
      ".ch-res{position:relative;margin-bottom:8px}.ch-tras{position:absolute;inset:0;display:flex;align-items:center;justify-content:flex-end;gap:8px;padding-right:20px;font-weight:600;font-size:13.5px;opacity:0}.ch-res.va .ch-tras{opacity:.7}.ch-res.lista .ch-tras{opacity:1}",
      ".ach .ch-b{" + p.burbuja + ";" + p.claroLiviano + ";position:relative;width:100%;display:flex;align-items:flex-start;gap:12px;padding:13px 15px;touch-action:pan-y;transition:scale .2s}.ach-cuerpo>.ch-b{margin-bottom:8px}.ach .ch-b:active{scale:.985}",
      ".ch-m{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.ch-l1{display:flex;align-items:baseline;gap:8px}.ch-l1 b{flex:1;min-width:0;font-weight:600;font-size:15.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ch-l1 small{flex:none;font-size:12px;color:#6F6867;font-variant-numeric:tabular-nums}",
      ".ch-tema{font-size:13px;color:#6F6867;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ch-l2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.36;overflow-wrap:anywhere}.ch-por{margin-top:2px;font-size:12.5px;line-height:1.35;font-weight:600;color:#A04A35}",
      ".ch-cara{width:42px;height:42px;flex:none;border-radius:50%;display:grid;place-items:center;background:#E7E0DA;color:var(--sa-sobre-claro);font:600 14px/1 Montserrat,sans-serif}.ch-cara--alma{color:var(--sa-sobre-oscuro);font-size:18px;background:linear-gradient(100deg,#E64E37,#EE7552 45%,#F59D68)}.ch-cara--claudio{border-radius:34%;color:var(--sa-sobre-oscuro);font-size:18px;background:linear-gradient(160deg,#F2A25C,#D65F12)}.ch-cara--equipo{background:#3E3F3F;color:var(--sa-sobre-oscuro)}.ch-cara--consejo .ch-ic{stroke-width:4.2}",
      ".ch-fijos{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:18px 0 12px}.ach .ch-fijo{position:relative;min-width:0;display:flex;flex-direction:column;align-items:center;gap:8px;font-size:12.5px;font-weight:600;text-align:center;transition:transform .14s}.ch-fijo:active{transform:scale(.95)}.ch-fijo .ch-cara{width:54px;height:54px;font-size:22px;box-shadow:0 0 0 2px rgba(255,255,255,.75)}.ch-fijo>i{position:absolute;top:-4px;left:calc(50% + 14px)}",
      ".ach .ch-linea{width:100%;min-height:48px;display:flex;align-items:center;gap:10px;padding:6px;font-size:13.5px;font-weight:600;color:#FFFDFB}.ch-linea>span{flex:1;min-width:0;overflow-wrap:anywhere}.ch-linea small{display:block;font-size:12.5px;font-weight:500}.ch-linea[aria-expanded] .ch-ic{transition:transform .2s}.ch-linea[aria-expanded=true] .ch-ic{transform:rotate(90deg)}.ach .ch-linea .ch-txt{color:#FFFDFB;text-decoration:underline;text-underline-offset:3px}",
      ".ch-vacio{padding:44px 20px 30px;text-align:center}.ch-vacio h2{margin:0 0 6px;font:500 24px/1.16 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em}.ch-vacio p{margin:0 0 14px}",
      ".ach .ch-pil,.ch-tar .ch-pil{min-height:44px;padding:0 16px;border-radius:22px;background:#EFEAE5;color:#3E3F3F;font-weight:600;font-size:13.5px}.ch-pil:active{transform:scale(.97)}.ach .ch-txt,.ch-tar .ch-txt{min-height:44px;padding:0 10px;font-weight:600;font-size:13.5px;color:#6F6867}",
      ".ch-esq{padding:16px 0;display:grid;gap:8px}.ch-esq i{height:92px;border-radius:22px;background:rgba(250,248,246,.34);animation:ch-late 1.5s ease-in-out infinite}@keyframes ch-late{50%{opacity:.5}}.ch-barra{display:flex;gap:3px;margin-top:6px;max-width:200px}.ch-barra i{flex:1;height:4px;border-radius:2px;background:#D8D0C9}.ch-barra i.si{background:var(--color-peach,#E9826A)}",
      ".ch-toast{position:absolute;z-index:5;left:14px;right:86px;bottom:calc(env(safe-area-inset-bottom,0px) + 20px);width:max-content;max-width:calc(100% - 100px);display:flex;align-items:center;gap:6px;padding:4px 8px 4px 18px;min-height:48px;border-radius:24px;background:rgba(40,42,42,.95);font-size:13.5px;animation:ch-sube .2s ease-out}.ach .ch-toast button{min-height:44px;padding:0 10px;font-weight:600;color:var(--color-peach-claro,#F3B4A2)}@keyframes ch-sube{from{opacity:0;transform:translateY(10px)}}",
      /* la decisión de un toque (también en la pantalla del chat) */
      ".ch-tar{" + p.burbuja + ";" + p.claroLiviano + ";width:100%;padding:14px 0 4px;font:500 14.5px/1.4 Montserrat,system-ui,sans-serif;transition:opacity .2s}.ch-tar.ya{opacity:.55;pointer-events:none}.ch-nec{margin:0;padding:0 16px 10px;font-weight:600;line-height:1.38}.ch-ex-r{margin:0;padding:0 16px;font-size:12.5px;color:#6F6867}.ch-exacto{margin:4px 16px 10px;padding:10px 13px;border-radius:14px;background:#F1ECE7;font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:180px;overflow:auto}",
      ".ch-tar .ch-op{width:100%;min-height:52px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 16px;border-top:1px solid rgba(62,63,63,.1);color:#3E3F3F;text-decoration:none}.ch-op b{display:block;font-weight:600;line-height:1.3}.ch-op small{display:block;margin-top:2px;font-size:12.5px;line-height:1.35;color:#A04A35}.ch-tar .ch-op:active,.ch-tar .ch-op[aria-pressed=true]{background:#FBEAE4}.ch-err{margin:0;padding:10px 16px;font-size:13px;color:#A3231C;border-top:1px solid rgba(62,63,63,.1)}",
      ".ch-dos{display:flex;gap:6px;padding:0 6px;border-top:1px solid rgba(62,63,63,.1)}.ch-luego{display:flex;flex-wrap:wrap;gap:8px;padding:4px 14px 12px}",
      "@media (prefers-reduced-motion:reduce){.ach,.ach *,.ch-tar *{animation:none!important;transition:none!important}}"
    ].join("\n"); d.head.appendChild(s);
  }
  w.SAChats = { abrir: abrir, cerrar: cerrar, abierta: function () { return A.on; }, tema: tema, tarjeta: tarjeta, abrirTema: abrirTema, deAviso: deAviso, antes: antes, conectar: function (h) { Object.assign(hub, h); }, reglas: { MAX: MAX, diaTexto: diaTexto, cuando: cuando, horaDe: horaDe, luego: luego, unir: unir, sigue: sigue, repetida: repetida, partes: partes } };
})(typeof window !== "undefined" ? window : this, typeof document !== "undefined" ? document : null);
