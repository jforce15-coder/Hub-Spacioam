/* ── Un tema de la lista de Chats, en el Chat único (Decisión 230) ────────────────────────────────────────────────────────
   La lista (js/sa-chats.js, Decisión 226) trae los datos; aquí se dibuja la conversación en LA MISMA pantalla que voz y texto
   (js/alma-chatvoz.js): el mismo hilo, las mismas burbujas y el mismo cuadro. No habla con el Hub: todo sale de SAChats.tema(id).
     AlmaChatTema.abrir({ tema: { id, quien, titulo }, desde, previo, siNoEsta, alLeer, alCerrar }) → true si lo abrió
     AlmaChatTema.cerrar() · AlmaChatTema.estado()
   Quién ve qué lo decide el servidor. Decisión 230 (docs/decisiones/230-un-solo-chat.md) */
(function (w, d) {
  "use strict";
  if (w.AlmaChatTema) return;
  var QUIEN = { alma: "Alma", claudio: "Claudio", consejo: "Consejo de expertos" }, CADA = 12000, VECES = 25;
  var S = { on: false, o: {}, T: null, h: null, p: null, r: null, n: 0, t: 0, va: false, form: null };
  function el(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function boton(x, fn) { var b = el("button", "cv-linea-tema", x); b.type = "button"; b.onclick = fn; return b; }
  function campo() { return d.querySelector("#sa-nav-root .san-chat .san-in"); }
  function nombre(q) { return QUIEN[q] || QUIEN.alma; }
  function css() {
    if (d.getElementById("cvt-css")) return; var st = el("style"); st.id = "cvt-css";
    st.textContent = ".cv-linea-tema{align-self:center;flex:none;min-height:44px;max-width:100%;border:0;border-radius:22px;padding:0 18px;background:rgba(40,42,42,.86);color:#FFFDFB;font:600 13px/1.3 Montserrat,system-ui,sans-serif;cursor:pointer}.cv-linea-tema:disabled{opacity:.6}.cv-linea-tema:focus-visible{outline:2px solid #FFFDFB;outline-offset:2px}" +
      ".cv-pidio{align-self:flex-end;margin:0;padding:2px 6px 0;font:600 11.5px/1.3 Montserrat,system-ui,sans-serif;color:rgba(255,253,251,.86)}" +
      ".cv-hilo-tema .sa-chat-burbuja a{color:inherit;text-decoration:underline;text-underline-offset:2px;overflow-wrap:anywhere}" +
      ".cv-pasos-tema{list-style:none;margin:0;padding:14px 18px;border-radius:24px;background:rgba(250,248,246,.94);color:#3E3F3F;font:500 14px/1.45 Montserrat,system-ui,sans-serif}.cv-pasos-tema li{display:flex;gap:10px;align-items:baseline;padding:3px 0}.cv-pasos-tema i{flex:none;width:9px;height:9px;border-radius:50%;background:#C9C1B8}.cv-pasos-tema .hecho i{background:#7DA383}.cv-pasos-tema .en_curso i{background:#E9826A}";
    (d.head || d.documentElement).appendChild(st);
  }
  /* Un mensaje: el tuyo a la derecha; el de los demás, con su nombre. Los enlaces (solo https) se pueden tocar. */
  function pinta(m) {
    if (m.de === "yo") S.p.yo(m.texto, m.ts, { id: m.id }); else S.p.alma(m.texto, m.ts, { id: m.id });
    var n = S.h.querySelector(':scope>[data-mid="' + String(m.id).replace(/["\\]/g, "") + '"]'), b = n && n.querySelector(".sa-chat-burbuja"); if (!b) return n;
    if (m.de !== "yo") b.setAttribute("data-quien", nombre(m.de));
    var P = w.SAChats.reglas && w.SAChats.reglas.partes ? w.SAChats.reglas.partes(b.textContent) : [];
    if (P.some(function (x) { return x.url; })) {
      b.textContent = ""; P.forEach(function (x) { if (!x.url || !/^https:\/\//.test(x.url)) { b.appendChild(d.createTextNode(x.t)); return; } var a = el("a", "", x.t); a.href = x.url; a.target = "_blank"; a.rel = "noopener"; b.appendChild(a); });
    }
    return n;
  }
  function todo() {
    var D = S.T.d; S.h.innerHTML = ""; S.p.vaciar();
    if (D.hayMas) S.h.appendChild(boton("Ver lo de antes", mas));
    /* el tema llegó sin mensajes: el texto del aviso que se tocó se queda a la vista */
    if (!D.mensajes.length && S.o.previo) pinta({ id: "previo", de: S.o.tema.quien || "alma", texto: S.o.previo, ts: Date.now() });
    var or = D.original && D.original.id; D.mensajes.forEach(function (m) {
      var n = pinta(m); if (n && or && m.id === or) { var c = el("p", "cv-pidio", "Tú lo pediste · " + fecha(m.ts)); S.h.insertBefore(c, n); }
    });
    if (D.pasos && D.pasos.length) { var u = el("ul", "cv-pasos-tema"); u.setAttribute("aria-label", "Cómo va"); D.pasos.forEach(function (p) { var li = el("li", p.e); li.appendChild(el("i")); li.appendChild(el("span", "", p.n + (p.e === "hecho" ? " · hecho" : p.e === "en_curso" ? " · en curso" : ""))); u.appendChild(li); }); S.h.appendChild(u); }
    tarjeta();
  }
  function fecha(ts) { try { return new Date(ts).toLocaleDateString("es-GT", { day: "numeric", month: "long" }); } catch (e) { return ""; } }
  /* Solo se contesta la tarjeta de ahora: las anteriores quedan a la vista, apagadas. */
  function apaga() { if (S.h) S.h.querySelectorAll(".cv-tarjeta-tema").forEach(function (n) { n.dataset.va = "1"; n.classList.add("ya"); }); }
  /* Cambió lo que se decide: se trae y se dibuja todo de nuevo, para decidir mirando lo de ahora. */
  function fresco(t) {
    var k = S.n; apaga();
    return Promise.resolve(S.T.traer()).then(function (r) { if (!S.on || k !== S.n) return; if (!r || !r.ok) { falla((r && r.error) || "No pude traer lo nuevo."); return; } todo(); if (t) S.p.nota(t); w.AlmaChatVoz.bajar(); }, function () { if (S.on && k === S.n) falla("No pude traer lo nuevo. Revisa tu conexión."); });
  }
  function pon(t) { var c = campo(); if (!c) return; c.value = t; c.dispatchEvent(new Event("input", { bubbles: true })); if (c.focus) c.focus(); }
  function tarjeta() {
    apaga(); var T = S.T, x = T.item; if (!x || !w.SAChats.tarjeta) return;
    S.h.appendChild(boton("Por qué me preguntas esto", porque));
    var c = w.SAChats.tarjeta(T, x, { alElegir: function (t, y) { return manda(t, y); }, alCambiar: fresco, alSalir: siguiente }); c.classList.add("cv-tarjeta-tema"); S.h.appendChild(c);
  }
  function siguiente() {
    var x = S.on && S.T.sigue && S.T.sigue(); if (!x) return;
    S.h.appendChild(boton("Sigue: " + (x.titulo || x.frase || "lo que espera"), function () { abrir(Object.assign({}, S.o, { tema: { id: x.id, quien: x.quien, titulo: x.titulo }, previo: "" }), true); }));
  }
  function enFila(fn) {   // una sola carga a la vez, y solo si el tema sigue abierto
    if (S.va) return Promise.resolve(); S.va = true; var k = S.n;
    return Promise.resolve(fn()).then(function (r) { S.va = false; return S.on && k === S.n ? r : undefined; }, function () { S.va = false; if (S.on && k === S.n) S.p.nota("No pude traerlo. Revisa tu conexión e inténtalo otra vez."); });
  }
  function mas() {
    var a = S.h.scrollHeight - S.h.scrollTop;
    return enFila(function () { return S.T.mas(); }).then(function (r) { if (!r) return; if (!r.ok) { S.p.nota(r.error || "No pude traer lo de antes."); return; } todo(); requestAnimationFrame(function () { S.h.scrollTop = S.h.scrollHeight - a; }); });
  }
  function porque() {
    return enFila(function () { return S.T.origen(); }).then(function (m) {
      if (m === undefined) return; if (!m) { S.p.nota("No encontré el mensaje donde lo pediste."); return; }
      todo(); var n = S.h.querySelector(".cv-pidio"); if (n) requestAnimationFrame(function () { requestAnimationFrame(function () { S.h.scrollTop = Math.max(0, n.offsetTop - 48); }); });
    });
  }
  /* x: la tarjeta que se tocó; sin ella, lo escribió a mano (y si no sale, vuelve al cuadro). */
  function manda(texto, x) {
    var k = S.n, T = S.T; S.p.yo(texto, Date.now(), { cid: "yo-" + Date.now() }); S.p.pensando(true); w.AlmaChatVoz.bajar();
    return Promise.resolve(T.enviar(texto, x)).then(function (r) {
      if (!S.on || k !== S.n) return r; S.p.pensando(false); r = r || { ok: false };
      if (!r.ok) { S.p.nota(r.error || "No salió. Inténtalo otra vez."); var c = campo(); if (!x && c && !c.value.trim()) pon(texto); return r; }
      if (r.respuesta) pinta({ id: "r-" + Date.now(), de: S.o.tema.quien || "alma", texto: r.respuesta, ts: Date.now() });
      if (r.nota) S.p.nota(r.nota);
      if (r.contestado) { apaga(); siguiente(); }
      if (r.sigue) espera(0, k);
      return r;
    }, function () { if (S.on && k === S.n) { S.p.pensando(false); S.p.nota("No salió. Revisa tu conexión e inténtalo otra vez."); } return { ok: false }; });
  }
  /* Sigue trabajando: se pregunta cada 12 s con la pantalla a la vista, 5 minutos como mucho, y entonces se dice. */
  function espera(i, k) {
    clearTimeout(S.t); S.p.pensando(true);
    S.t = setTimeout(function () {
      if (!S.on || k !== S.n) return; if (d.hidden) { espera(i, k); return; }
      Promise.resolve(S.T.nuevos()).then(function (L) {
        if (!S.on || k !== S.n) return; L = (L || []).filter(function (m) { return m.de !== "yo"; });
        if (L.some(function (m) { return m.suelto; })) { S.p.pensando(false); fresco(); return; }
        if (L.length) { S.p.pensando(false); L.forEach(pinta); tarjeta(); w.AlmaChatVoz.bajar(); return; }
        if (i + 1 >= VECES) { S.p.pensando(false); S.p.nota("Sigue en eso. Cuando termine, queda aquí en este tema."); return; } espera(i + 1, k);
      }, function () { if (S.on && k === S.n) espera(i + 1, k); });
    }, CADA);
  }
  /* El cuadro es el de siempre; con un tema abierto, lo escrito va a ese tema. */
  function envia(e) {
    if (!S.on || !e.target.closest || !e.target.closest("form.san-pie")) return;
    e.preventDefault(); e.stopImmediatePropagation(); var c = campo(), t = c ? c.value.trim() : ""; if (!t || !S.p) return;
    if (!S.T.d) { S.p.nota("Todavía está cargando. Lo que escribiste sigue aquí."); return; }
    c.value = ""; c.dispatchEvent(new Event("input", { bubbles: true })); var k = S.n;
    /* La tarjeta cambió mientras escribías: se trae la de ahora, y lo escrito sigue en el cuadro para que decidas sobre esa. */
    manda(t).then(function (r) { if (!r || !r.cambio || !S.on || k !== S.n) return; fresco(r.error || "Cambió mientras lo veías. Míralo otra vez."); });
  }
  /* El pintor del chat (js/sa-chat.js) lo carga sa-nav la primera vez que se abre: se espera, 10 s como mucho. */
  function conPintor(k, fn, i) {
    if (!S.on || k !== S.n) return; if (w.SAChat && w.SAChat.pintor) { fn(); return; }
    if ((i || 0) >= 100) { S.h.appendChild(el("p", "cv-pidio", "No pude abrir este tema. Revisa tu conexión.")); S.h.appendChild(boton("Intentar otra vez", function () { abrir(S.o, true); })); return; }
    setTimeout(function () { conPintor(k, fn, (i || 0) + 1); }, 100);
  }
  function abrir(o, seguido) {
    var V = w.AlmaChatVoz, t = o && o.tema; if (!V || !t || !t.id || !(w.SAChats && w.SAChats.tema)) return false;
    if (S.on) suelta(!seguido);
    if (!V.activo() && !(w.SANav && w.SANav.chat && w.SANav.chat({}))) return false;
    css(); var h = el("div", "san-msgs cv-hilo-tema"), c = V.hilo(h, { quien: nombre(t.quien), titulo: t.titulo || "" }, function () { suelta(true); }); if (!c) return false;
    h.setAttribute("role", "log"); h.setAttribute("aria-live", "polite"); var base = c.querySelector(".san-msgs"); base.parentNode.insertBefore(h, base.nextSibling);
    S.on = true; S.o = o; S.n++; S.va = false; S.h = h; S.T = w.SAChats.tema(t.id); var k = S.n;
    S.p = null;
    if (S.form !== c) { S.form = c; c.addEventListener("submit", envia, true); }
    if (w.AlmaChat && w.AlmaChat.borrador) w.AlmaChat.borrador(t.id);
    conPintor(k, function () {
      S.p = w.SAChat.pintor(h, { estilo: "messenger", alElegir: pon, alPintar: function () {}, alPensando: function (on) { V.cabeza({ escribe: on }); } });
      if (o.previo) pinta({ id: "previo", de: t.quien || "alma", texto: o.previo, ts: Date.now() }); S.p.pensando(true);
      Promise.resolve(S.T.traer()).then(function (r) {
        if (!S.on || k !== S.n) return; S.p.pensando(false);
        if (!r || !r.ok) { if (r && r.no) { var f = o.siNoEsta; cierra(); if (f) f(); return; } falla((r && r.error) || "No pude abrir este tema."); return; }
        if (r.tema) { V.cabeza({ quien: nombre(r.tema.quien || t.quien), titulo: r.tema.titulo || t.titulo || "" }); c.classList.toggle("sin-caja", r.tema.escribir === "" && !S.T.item); }
        todo(); if (!S.T.d.mensajes.length && !o.previo) S.p.nota("Aquí todavía no hay nada escrito."); V.bajar(true);
        if (!S.T.item && typeof o.alLeer === "function") o.alLeer();   // se leyó y no espera respuesta: quien lo abrió lo marca
      }, function () { if (S.on && k === S.n) { S.p.pensando(false); falla("No pude abrir este tema. Revisa tu conexión."); } });
    });
    return true;
  }
  function falla(t) { S.p.nota(t); S.h.appendChild(boton("Intentar otra vez", function () { abrir(S.o, true); })); }
  /* Deja el hilo de siempre en su lugar; avisa: la lista de Chats vuelve al día. */
  function suelta(avisa) {
    if (!S.on) return; S.on = false; S.n++; clearTimeout(S.t); var f = S.o.alCerrar;
    if (w.AlmaChat && w.AlmaChat.borrador) w.AlmaChat.borrador("");
    if (S.form) S.form.classList.remove("sin-caja"); w.AlmaChatVoz.hilo(); if (S.h) S.h.remove(); S.h = null;
    if (avisa && typeof f === "function") try { f(); } catch (e) { console.error(e); }
  }
  function cierra() { suelta(true); if (w.SANav && w.SANav.chatAccion) w.SANav.chatAccion("atras"); }
  w.AlmaChatTema = { abrir: abrir, cerrar: cierra, estado: function () { return { on: S.on, tema: S.on ? S.o.tema.id : "" }; } };
})(window, document);
