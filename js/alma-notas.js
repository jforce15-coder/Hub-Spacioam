/* Spacio AM — Notas (Juan, 22-dic-2026): notas escritas o de voz que Alma ordena por temas. Vive en el Tablero como una
   pantalla más (js/alma-tablero.js, «notas») y se abre con el botón de la Barra de arriba (#b-notas).
   Eligió: pestañas de cuaderno (una por tema), las notas en cuadros y un Índice para cuando hay muchas pestañas.
   Decisión 148 (docs/decisiones/148-notas.md)
   · EL APARATO GUARDA PRIMERO, SIEMPRE. guardar() escribe la nota aquí y solo entonces la pantalla dice «Guardada». Sin
     internet o sin cerebro queda «por ordenar» o «por transcribir» y sale sola después. Lo que no ha llegado al Hub no se
     borra nunca: no vence, no tiene tope y no se va al cerrar la sesión (alma-notas:cola; la voz, en IndexedDB «alma-notas»).
   · La copia de lo que ya está en el Hub (sa_foto:notas:1:<persona>) se va con la sesión, como las de todas las apps.
   · Un solo camino al Hub: sincronizar(). Una tanda a la vez; repetir no duplica (cada nota y cada pedido llevan su id).
   · Todo entra como texto, nunca como HTML.
     AlmaNotas.montar(section)   la pinta en su pantalla y trae lo nuevo
     AlmaNotas.recibir(texto, id)   una nota que llega de otra app (Compartir del iPhone). true solo si quedó en el aparato:
                                 la app la borra de su lado con ese true. El mismo id dos veces es una sola nota.
   · Si el aparato está lleno, la cola vive en memoria (N.mem manda), se dice, y sale igual al Hub.
   · Una nota siempre tiene dueño: el de la sesión, o el último que la tuvo en esta página. Nunca pasa a quien entre después.
   Prueba: .github/notas-alma.js */
(function (w, d) {
  "use strict";
  if (w.AlmaNotas) return;
  var COLA_K = "alma-notas:cola", FOTO_K = "sa_foto:notas:1:", BORR_K = "sa_foto:notas-borrador:", SUELTAS = "Ideas sueltas", POR = "Por ordenar", VOZ_MAX = 300, FALLOS_MAX = 5, MUCHAS = 40;
  var N = { el: null, cola: null, notas: [], tema: "", graba: null, yendo: false, faltaban: 0, reloj: 0, intento: 0, mem: null, usuario: "", hoja: null, quien: "", voces: {}, mias: {}, falla: "", firma: "" };

  /* ── Guardar en el aparato ── */
  function usuario() {
    var s = null, u = ""; try { s = w.SAAuth && SAAuth.session ? SAAuth.session() : null; } catch (e) {}
    if (!s) return "";
    try { var j = typeof s === "object" ? s : JSON.parse(w.atob(String(s).split(".")[0].replace(/-/g, "+").replace(/_/g, "/"))); u = String(j.e || j.email || "").toLowerCase(); } catch (e) {}
    if (u) N.quien = u; return u;
  }
  function yo() { return usuario() || N.quien; }   // de quién es lo que se escribe y se ve aquí; para mandar, solo usuario()
  function leer(k, def) { try { var v = JSON.parse(w.localStorage.getItem(k) || "null"); return v == null ? def : v; } catch (e) { return def; } }
  function escribir(k, v) { try { w.localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  /* La cola: { notas: [{ id, texto, voz, mime, dur, origen, creada, de }], cambios: [{ id, tema, estado, de }], pedidos: [{ cid, ids, ajuste, de }] } */
  function cola() { var c = N.mem || leer(COLA_K, null) || {}; return { notas: c.notas || [], cambios: c.cambios || [], pedidos: c.pedidos || [] }; }
  function colaPoner(c) { var bien = escribir(COLA_K, c); N.mem = bien ? null : c; return bien; }   // si el aparato no guarda, manda la memoria hasta que una escritura salga bien
  function mia(x) { return !!x.de && x.de === yo(); }
  function nuevoId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  var BD = null;
  function bd() {
    if (BD) return BD;
    BD = new Promise(function (ok, mal) {
      var r = w.indexedDB.open("alma-notas", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("voz"); };
      r.onsuccess = function () { r.result.onclose = r.result.onversionchange = function () { BD = null; }; ok(r.result); }; r.onerror = function () { mal(r.error); };
    });
    BD.catch(function () { BD = null; }); return BD;
  }
  /* iOS puede cerrar la base con la app atrás: se abre otra vez y se repite una vez. */
  function voz(modo, fn) { return voz1(modo, fn).catch(function () { BD = null; return voz1(modo, fn); }); }
  function voz1(modo, fn) { return bd().then(function (b) { return new Promise(function (ok, mal) { var t = b.transaction("voz", modo), q = fn(t.objectStore("voz")); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = function () { mal(t.error); }; }); }); }
  /* El audio de una nota: en la base del aparato o, si no se pudo, en memoria. */
  function vozLeer(id) { return N.voces[id] ? Promise.resolve(N.voces[id]) : voz("readonly", function (s) { return s.get(id); }); }
  function vozBorrar(id) { delete N.voces[id]; voz("readwrite", function (s) { return s.delete(id); }).catch(function () {}); }
  function base64(buf) { var b = new Uint8Array(buf), s = "", i; for (i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return w.btoa(s); }

  var SIN_LUGAR = "Este aparato está lleno. No cierres la app: se la mando a Alma.";
  /* Guarda una nota escrita. true solo si de verdad quedó en el aparato. */
  function guardar(texto, origen, id) {
    texto = String(texto || "").trim(); if (!texto) return false;
    if (!yo()) { avisar("Entra a Alma para guardarla."); return false; }
    var c = cola(); if (id && c.notas.concat(N.notas).some(function (x) { return x.id === id; })) return !N.mem;
    var n = { id: id || nuevoId("n"), texto: texto, origen: origen || "escrita", creada: Date.now(), de: yo() }; c.notas.push(n); N.mias[n.id] = 1;
    var bien = colaPoner(c); pintar(); avisar(bien ? "Guardada" : SIN_LUGAR);
    pronto(); return bien;
  }
  function guardarVoz(blob, dur) {
    if (!yo()) { avisar("Entra a Alma para guardarla."); return Promise.resolve(); }
    var id = nuevoId("n"), mime = String(blob.type || "audio/mp4").split(";")[0], de = yo(), enBase = true;
    return blob.arrayBuffer().then(function (buf) { return voz("readwrite", function (s) { return s.put(buf, id); }).catch(function (e) { console.warn("AlmaNotas voz", e); N.voces[id] = buf; enBase = false; }); }).then(function () {
      var c = cola(); c.notas.push({ id: id, texto: "", voz: 1, mime: mime, dur: dur, origen: "voz", creada: Date.now(), de: de }); N.mias[id] = 1;
      var bien = colaPoner(c) && enBase; pintar(); avisar(bien ? "Guardada" : SIN_LUGAR); pronto();
    }).catch(function (e) { console.warn("AlmaNotas voz", e); avisar("No pude guardar tu nota de voz. Escríbela, por favor."); });
  }
  function cambiar(ids, cambio, aviso) {
    var c = cola(), solas = {}; (vista().g[POR] || []).forEach(function (x) { solas[x.id] = 1; });
    if (cambio.estado) { ids.forEach(function (id) { c.pedidos.forEach(function (p) { if (mia(p)) p.ids = p.ids.filter(function (k) { return k !== id; }); }); }); c.pedidos = c.pedidos.filter(function (p) { return p.ids.length; }); }   // lo que se deshace o se quita ya no sale a implementar
    ids.forEach(function (id) {
      var x = c.cambios.filter(function (y) { return y.id === id && mia(y); })[0];
      if (!x) c.cambios.push(x = { id: id, de: yo() }); Object.assign(x, cambio, { v: nuevoId("v") }); if (solas[id]) x.entera = 1;
    });
    var bien = colaPoner(c); pintar(); if (!bien) avisar(SIN_LUGAR); else if (aviso) avisar(aviso); pronto();
  }
  function pedir(ids, ajuste) {
    var c = cola(); for (var i = 0; i < ids.length; i += MUCHAS) c.pedidos.push({ cid: nuevoId("i"), ids: ids.slice(i, i + MUCHAS), ajuste: ajuste, de: yo() });
    var bien = colaPoner(c); pintar(); avisar(!bien ? SIN_LUGAR : enRed() ? "Enviada a Alma" : "Sale cuando vuelva internet"); pronto();
  }

  /* ── Al Hub ── */
  function enRed() { return !(w.navigator && w.navigator.onLine === false); }
  function pronto() { clearTimeout(N.reloj); N.reloj = setTimeout(sincronizar, 60); }
  function luego() { clearTimeout(N.reloj); N.intento++; N.reloj = setTimeout(sincronizar, [4e3, 15e3, 60e3][N.intento - 1] || 300e3); }
  /* Lo que contesta el Hub. u: de quién era el viaje; si mientras tanto entró otra persona, no se usa. */
  function llegaron(r, u) {
    if (!r || !Array.isArray(r.notas) || usuario() !== u) return;
    N.notas = r.notas; escribir(FOTO_K + u, { ts: Date.now(), notas: N.notas });
    var van = {}; r.notas.forEach(function (x) { var b = x.id.replace(/[.-].*$/, ""); if (N.mias[b] && x.estado !== "por_ordenar") { if (x.tema) van[x.tema] = 1; N.mias[b] = 2; } });
    Object.keys(N.mias).forEach(function (k) { if (N.mias[k] === 2) delete N.mias[k]; });
    var t = Object.keys(van); if (t.length && t.join() !== N.tema) avisar(t.length > 2 ? "Quedaron en " + t.length + " temas" : "Quedó en " + t.join(" y "));
  }
  /* Con navigator.locks solo una pestaña manda a la vez. */
  function sincronizar() {
    if (N.yendo || !w.ALMA || !ALMA.notas) return Promise.resolve();
    if (!usuario() || !enRed()) { N.falla = enRed() ? "session" : ""; pintar(); if (pendientes()) luego(); return Promise.resolve(); }
    N.yendo = true; pintarEstado();
    var fin = function (falla) {
      N.yendo = false; N.falla = falla || ""; pintar(); var n = faltan(); if (!falla && n < N.faltaban) N.intento = 0; N.faltaban = n;
      if (n) luego(); else N.intento = 0;   // sin avance, cada vez espera más (hasta 5 min)
    };
    var va = function () { return tanda(usuario()).then(function () { fin(""); }, function (e) { console.warn("AlmaNotas", e); fin(String((e && e.message) || "red")); }); };
    try { if (navigator.locks && navigator.locks.request) return navigator.locks.request("alma-notas", { ifAvailable: true }, function (lk) { return lk ? va() : (fin(""), null); }); } catch (e) {}
    return va();
  }
  function porSalir() { var c = cola(); return c.notas.concat(c.cambios, c.pedidos).filter(function (x) { return mia(x) && !x.sorda && !x.agotada; }).length; }
  function quedaPorMandar() { return porSalir() > 0; }
  function faltan() { return porSalir() + (visible() ? N.notas.filter(function (x) { return x.estado === "por_ordenar"; }).length : 0); }   // con Notas cerrada no se pregunta por lo que ya está en el Hub
  function pendientes() { return faltan() > 0; }
  /* Un pedido sale cuando ninguna de sus notas tiene un cambio sin mandar. Solo se borra de aquí cuando el Hub dijo que salió, o
     que ya no va (definitivo) y por qué; con cualquier otra respuesta se repite con el mismo cid. */
  function mandarPedido(u) {
    var c = cola(), p = c.pedidos.filter(function (x) { return mia(x) && !c.cambios.some(function (k) { return mia(k) && x.ids.indexOf(k.id) >= 0; }); })[0]; if (!p) return Promise.resolve();
    return ALMA.notas({ op: "implementar", cid: p.cid, ids: p.ids, ajuste: p.ajuste, canal: w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma ? "app" : "hub" }).then(function (q) {
      if (!q || (!q.ok && !q.definitivo)) throw new Error((q && q.error) || "red");
      var c3 = cola(); c3.pedidos = c3.pedidos.filter(function (x) { return x.cid !== p.cid; }); colaPoner(c3); llegaron(q, u);
      avisar(q.ok ? "Alma ya la tiene" : q.error);
    });
  }
  function tanda(u) {
    var mal = null;   // lo que se tocó con el dedo va antes que ordenar; si no sale, lo demás sigue su camino
    return mandarPedido(u).catch(function (e) { mal = e; }).then(function () { return subirTodo(u); }).then(function () { if (mal) throw mal; return mandarPedido(u); });
  }
  function subirTodo(u) {
    var c = cola(), escritas = c.notas.filter(function (x) { return mia(x) && !x.voz; }).slice(0, 30), habladas = c.notas.filter(function (x) { return mia(x) && x.voz && !x.sorda && !x.agotada; }).sort(function (a, b) { return (a.fallos || 0) - (b.fallos || 0); }).slice(0, 1);   // una por viaje; la que falla deja pasar a las demás
    var van = {}; escritas.concat(habladas).forEach(function (x) { van[x.id] = 1; }); var esperan = {}; c.notas.forEach(function (x) { if (!van[x.id]) esperan[x.id] = 1; });
    var cambios = c.cambios.filter(function (x) { return mia(x) && !esperan[x.id]; }).slice(0, 80);
    return Promise.all(habladas.map(function (x) {
      return vozLeer(x.id).then(function (buf) { return buf ? { id: x.id, audio: base64(buf), mime: x.mime, origen: "voz", creada: x.creada } : { id: x.id, perdida: 1 }; });
    })).then(function (av) {
      var subir = escritas.map(function (x) { return { id: x.id, texto: x.texto, origen: x.origen, creada: x.creada }; }).concat(av.filter(function (x) { return !x.perdida; }));
      return ALMA.notas({ op: "sincronizar", subir: subir, cambios: cambios.map(function (x) { return { id: x.id, tema: x.tema, estado: x.estado, texto: x.texto, entera: x.entera }; }) }).then(function (r) {
        if (!r || !r.ok) throw new Error((r && r.error) || "red");
        var malas = {}; av.forEach(function (x) { if (x.perdida) malas[x.id] = "inaudible"; }); (r.malas || []).forEach(function (m) { malas[m.id] = m.por; });
        var salio = {}, eran = {}; subir.forEach(function (x) { if (!malas[x.id]) { salio[x.id] = 1; eran[x.id] = x.texto; } });
        var c2 = cola(), v = {}; cambios.forEach(function (x) { v[x.v] = 1; });
        c2.notas = c2.notas.filter(function (x) {
          if (malas[x.id] === "inaudible") x.sorda = 1; else if (malas[x.id]) { x.fallos = (x.fallos || 0) + 1; if (x.fallos >= FALLOS_MAX) x.agotada = 1; }
          if (salio[x.id] && !x.voz && x.texto !== eran[x.id]) c2.cambios.push({ id: x.id, texto: x.texto, entera: 1, de: x.de, v: nuevoId("v") });   // la corrigió mientras viajaba
          return !salio[x.id];
        });
        c2.cambios = c2.cambios.filter(function (x) { return !v[x.v]; });   // lo que cambió mientras viajaba se queda y sale después
        colaPoner(c2); llegaron(r, u);
        av.forEach(function (x) { if (salio[x.id]) vozBorrar(x.id); });
      });
    });
  }

  /* ── Lo que se ve: lo del Hub con lo que todavía no ha salido encima ── */
  function vista() {
    var c = cola(), l = N.notas.map(function (x) { return Object.assign({}, x); }), por = {}; l.forEach(function (x) { por[x.id] = x; });
    c.notas.filter(mia).forEach(function (x) { if (!por[x.id]) l.push(por[x.id] = { id: x.id, texto: x.texto, voz: x.voz, dur: x.dur, sorda: x.sorda, agotada: x.agotada, creada: x.creada, estado: "por_ordenar", local: 1 }); });
    c.cambios.filter(mia).forEach(function (k) { var x = por[k.id]; if (!x) return; if (k.tema) { x.tema = k.tema; if (x.estado === "por_ordenar") x.estado = "lista"; } if (k.texto) x.texto = k.texto; if (k.estado) x.estado = k.estado; });
    c.pedidos.filter(mia).forEach(function (p) { p.ids.forEach(function (id) { if (por[id] && por[id].estado === "lista") { por[id].estado = "va"; por[id].espera = 1; } }); });
    l = l.filter(function (x) { return x.estado !== "quitada"; });
    var espera = l.filter(function (x) { return x.estado === "por_ordenar"; }).sort(function (a, b) { return b.creada - a.creada; });
    var temas = [], g = {};
    l.filter(function (x) { return x.estado !== "por_ordenar"; }).sort(function (a, b) { return b.creada - a.creada; }).forEach(function (x) { var t = x.tema || SUELTAS; if (!g[t]) { g[t] = []; temas.push(t); } g[t].push(x); });
    Object.keys(g).forEach(function (t) { g[t].sort(function (a, b) { return (a.estado === "hecha") - (b.estado === "hecha") || b.creada - a.creada; }); });
    if (espera.length) { temas.unshift(POR); g[POR] = espera; }
    return { temas: temas, g: g };
  }

  /* ── Pantalla ── */
  function el(tag, cls, txt) { var x = d.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; }
  var ICO = { copiar: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/>', mas: '<path d="M6 12h.01M12 12h.01M18 12h.01"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.500V21"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', indice: '<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', traer: '<path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14"/>' };
  function ico(k) { var s = d.createElementNS("http://www.w3.org/2000/svg", "svg"); if (k === "mas") s.setAttribute("class", "anx-pts"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICO[k]; return s; }
  function boton(cls, icono, texto, aria, fn) { var b = el("button", cls); b.type = "button"; if (icono) b.appendChild(ico(icono)); if (texto) b.appendChild(el("span", "", texto)); if (aria) b.setAttribute("aria-label", aria); b.addEventListener("click", function (e) { e.stopPropagation(); fn(b); }); return b; }
  var $ = function (q) { return N.el && N.el.querySelector(q); };

  function armar(sec) {
    sec.textContent = ""; N.el = sec; N.firma = "";
    var cab = el("header", "anx-cab"); cab.appendChild(el("h1", "", "Notas")); cab.appendChild(el("span", "anx-estado")); cab.lastChild.setAttribute("role", "status");
    cab.appendChild(boton("anx-r", "traer", "", "Traer una nota del iPhone", hojaTraer)); sec.appendChild(cab);
    var nav = el("div", "anx-nav"); nav.appendChild(boton("anx-r anx-idx", "indice", "", "Índice de temas", function () { hojaIndice(null); })); var t = el("div", "anx-tabs"); t.setAttribute("role", "tablist"); t.setAttribute("aria-label", "Temas"); nav.appendChild(t); sec.appendChild(nav);
    sec.appendChild(el("div", "anx-cuerpo"));
    var f = el("form", "anx-escribe"), ta = el("textarea"); ta.rows = 1; ta.placeholder = "Escribe una nota"; ta.setAttribute("aria-label", "Escribe una nota"); ta.value = leer(BORR_K + yo(), "") || "";
    ta.addEventListener("input", function () { escribir(BORR_K + yo(), ta.value); alto(ta); pintarMic(); });
    ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); enviar(); } });
    f.addEventListener("submit", function (e) { e.preventDefault(); enviar(); });
    f.appendChild(ta); f.appendChild(el("div", "anx-oye", "Te escucho")); f.appendChild(boton("anx-r anx-mic", "mic", "", "Dictar una nota", enviar)); sec.appendChild(f);
    var av = el("div", "anx-aviso"); av.setAttribute("role", "status"); sec.appendChild(av);
    alto(ta); ta.addEventListener("focus", bajo); ta.addEventListener("blur", bajo); if (w.ResizeObserver) new ResizeObserver(bajo).observe(sec);
    if (w.visualViewport && !N.vv) { N.vv = 1; visualViewport.addEventListener("resize", teclado); visualViewport.addEventListener("scroll", teclado); }
  }
  /* Con el teclado abierto, la pantalla termina donde empieza él: lo que se escribe siempre se ve. */
  function teclado() {
    var p = N.el && N.el.parentNode; if (!p || !p.getBoundingClientRect) return;
    var v = w.visualViewport, tapa = visible() && v.scale < 1.05 ? Math.round(p.getBoundingClientRect().bottom - v.offsetTop - v.height) : 0;
    N.el.style.bottom = tapa > 60 ? tapa + 6 + "px" : "";
  }
  /* El iPhone acostado con el teclado deja muy poco alto: mientras se escribe, solo queda lo que se escribe. */
  function bajo() { N.el.classList.toggle("anx-bajo", N.el.clientHeight < 240 && d.activeElement === $(".anx-escribe textarea")); }
  function alto(ta) { ta.style.height = "auto"; ta.style.height = Math.min(132, Math.max(44, ta.scrollHeight)) + "px"; }
  function enviar() {
    var ta = $("textarea"); if (N.graba) { N.graba.parar(); return; }
    if (ta.value.trim()) { var t = ta.value; if (!yo()) { guardar(t); return; } if (guardar(t)) escribir(BORR_K + yo(), ""); ta.value = ""; alto(ta); pintarMic(); return; }   // con el aparato lleno, el borrador se queda por si se cierra
    dictar();
  }
  function dictar() {
    if (N.graba || !w.SAMicrofono || !w.MediaRecorder) { if (!N.graba) avisar("Aquí no puedo oírte. Escríbela."); return; }
    N.graba = { parar: function () {} }; pintarMic();
    SAMicrofono.pedir({ audio: true }).then(function (st) {
      var partes = [], t0 = Date.now(), r = new w.MediaRecorder(st), tope;
      var parar = function () { clearTimeout(tope); if (r.state !== "inactive") r.stop(); };
      r.ondataavailable = function (e) { if (e.data && e.data.size) partes.push(e.data); };
      r.onstop = function () {
        clearTimeout(tope); d.removeEventListener("visibilitychange", oculta); st.getTracks().forEach(function (x) { x.stop(); }); N.graba = null; pintarMic();
        var b = new Blob(partes, { type: r.mimeType || "audio/mp4" }); if (Date.now() - t0 < 700 || !b.size) { avisar("Muy corta. Toca, habla y vuelve a tocar."); return; }
        guardarVoz(b, Math.round((Date.now() - t0) / 1000));
      };
      var oculta = function () { if (d.hidden) parar(); };   // al salir de la app, lo dicho hasta ahí se guarda
      d.addEventListener("visibilitychange", oculta); tope = setTimeout(parar, VOZ_MAX * 1000);
      r.start(1000); N.graba = { parar: parar }; pintarMic();
    }).catch(function (e) { N.graba = null; pintarMic(); avisar(e && e.razon === "permiso" ? "Falta el permiso del micrófono." : "No pude abrir el micrófono. Escríbela."); });
  }
  function pintarMic() {
    var f = $(".anx-escribe"); if (!f) return; var b = $(".anx-mic"), hay = !!$("textarea").value.trim(), on = hay || !!N.graba;
    f.classList.toggle("oye", !!N.graba); b.classList.toggle("on", on); b.replaceChild(ico(on ? "ok" : "mic"), b.firstChild); b.setAttribute("aria-label", N.graba ? "Terminar y guardar" : hay ? "Guardar la nota" : "Dictar una nota");
  }
  var avReloj; function avisar(t) { var a = $(".anx-aviso"); if (!a) return; a.textContent = t; a.classList.add("on"); clearTimeout(avReloj); avReloj = setTimeout(function () { a.classList.remove("on"); }, 2800); }
  function pintarEstado() { var e = $(".anx-estado"); if (!e) return; var t = !enRed() ? "Sin internet" : N.falla === "session" ? "Entra de nuevo" : atorada() ? "Sigo intentando" : N.yendo && pendientes() ? "Ordenando" : ""; if (e.textContent !== t) e.textContent = t; e.hidden = !t; }

  function atorada() { return !!N.falla && N.intento >= 2 && pendientes(); }
  function porque() {
    if (!enRed()) return "Ya están guardadas aquí. Alma las ordena cuando vuelva internet.";
    if (N.falla === "session") return "Están guardadas aquí. Tu sesión venció: salen cuando entres de nuevo.";
    if (atorada()) return "Están guardadas aquí. No he podido mandarlas y sigo intentando.";
    return N.intento >= 3 ? "Ya están guardadas. Alma las ordena en cuanto pueda pensar." : "Ya están guardadas. Alma las ordena en un momento.";
  }
  function pintar() {
    if (!N.el) return; pintarEstado();
    var v = vista(), firma = JSON.stringify([v, N.tema, porque()]); if (firma === N.firma) return;   // nada cambió: no se pierde el foco ni lo seleccionado
    pintarCon(v); N.firma = JSON.stringify([v, N.tema, porque()]);
  }
  function pintarCon(v) {
    var tabs = $(".anx-tabs"), cu = $(".anx-cuerpo"), y = cu.scrollTop, mismo = cu.getAttribute("data-tema"), tx = tabs.scrollLeft;
    if (v.temas.indexOf(N.tema) < 0) N.tema = v.temas[0] || "";
    $(".anx-nav").hidden = !v.temas.length;
    tabs.textContent = "";
    v.temas.forEach(function (t) { var b = boton("anx-tab", "", t, "", function () { ir(t); }); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(t === N.tema)); tabs.appendChild(b); if (t === N.tema) b.id = "anx-tab-on"; });
    cu.textContent = ""; cu.setAttribute("data-tema", N.tema);
    if (!v.temas.length) { var z = el("div", "anx-nada"); z.appendChild(el("b", "", "Tu primera nota")); z.appendChild(el("p", "", "Escríbela o díctala abajo. Alma la pone en su tema. Si quieres elegirlo tú, termina con «métela en el tema» y el nombre.")); cu.appendChild(z); return; }
    var l = v.g[N.tema], abiertas = l.filter(function (x) { return x.estado === "lista"; });
    if (N.tema === POR) cu.appendChild(el("p", "anx-porque", porque()));
    else { var pie = el("div", "anx-todo"); pie.appendChild(boton("anx-b", "copiar", "Copiar tema", "", function () { copiar(N.tema + "\n" + l.map(function (x) { return "• " + x.texto; }).join("\n")); })); if (abiertas.length > 1) pie.appendChild(boton("anx-b", "", "Implementar tema", "", function () { hojaImplementar(abiertas, N.tema); })); cu.appendChild(pie); }
    var g = el("div", "anx-cuadros"); l.forEach(function (x) { g.appendChild(cuadro(x)); }); cu.appendChild(g);
    if (mismo === N.tema) { cu.scrollTop = y; tabs.scrollLeft = tx; return; }   // las pestañas se quedan donde la persona las dejó
    var on = d.getElementById("anx-tab-on"); if (on && on.offsetLeft != null) tabs.scrollLeft = Math.max(0, on.offsetLeft - tabs.offsetLeft - 24);
  }
  function ir(t) { N.tema = t; pintar(); var c = $(".anx-cuerpo"); c.scrollTop = 0; }
  function dur(s) { s = Number(s) || 0; return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
  function cuadro(x) {
    var a = el("article", "anx-c " + x.estado), p = el("p", "", x.texto || "Nota de voz · " + dur(x.dur)); a.appendChild(p); recorte(a, p, x);
    if (x.estado === "por_ordenar") {
      a.appendChild(el("small", "", x.sorda ? "No se entendió." : x.agotada ? "No pude pasarla a texto." : x.voz ? "Por transcribir" : "Por ordenar"));
      if (x.voz) { var f = el("div", "anx-bts"); f.style.flexWrap = "wrap"; f.appendChild(boton("anx-b", "", "Escuchar", "", function () { oir(x.id); })); if (x.agotada || x.sorda) f.appendChild(boton("anx-b", "", "Intentar otra vez", "", function () { var c = cola(); c.notas.forEach(function (y) { if (y.id === x.id) { y.agotada = 0; y.sorda = 0; y.fallos = 0; } }); colaPoner(c); N.intento = 0; pintar(); pronto(); })); f.appendChild(boton("anx-b", "", "Quitar", "", function () { quitarLocal(x); })); a.appendChild(f); }
      else a.appendChild(copiarYMas(x));
      return a;
    }
    if (x.estado === "hecha") a.appendChild(el("small", "", "✓ Implementada · " + new Date(x.actualizada || Date.now()).toLocaleDateString("es", { day: "numeric", month: "short" })));
    if (x.estado === "va") { a.appendChild(el("small", "", x.espera ? (enRed() ? "Saliendo" : "Sale cuando vuelva internet") : x.como === "juan" ? "Quedó con Juan" : x.como === "dijo" ? "Alma te contestó. Sigue en el chat." : "Alma está en eso")); if (x.respuesta) a.appendChild(el("p", "anx-dijo", x.respuesta)); }
    if (x.estado === "lista" && x.respuesta) a.appendChild(el("small", "", x.respuesta));
    var b = copiarYMas(x);
    if (x.estado === "lista") b.appendChild(boton("anx-b si", "", "Implementar", "", function () { hojaImplementar([x], ""); }));
    if (x.estado === "va" && !x.espera) b.appendChild(boton("anx-b", "", "Ya está", "", function () { cambiar([x.id], { estado: "hecha" }); }));
    a.appendChild(b); return a;
  }
  /* Una idea va completa con su análisis: si es larga se ve el comienzo y se abre con «Ver todo». Copiar e Implementar usan el texto entero. */
  function recorte(a, p, x) {
    var t = String(x.texto || ""); if (t.length < 420 && t.split("\n").length < 11) return;
    var ab = N.abiertas || (N.abiertas = {}), b = boton("anx-ver", "", "", "", function () { ab[x.id] = !ab[x.id]; poner(); });
    var poner = function () { p.classList.toggle("anx-corto", !ab[x.id]); b.textContent = ab[x.id] ? "Ver menos" : "Ver todo"; b.setAttribute("aria-expanded", ab[x.id] ? "true" : "false"); };
    poner(); a.appendChild(b);
  }
  function copiarYMas(x) { var b = el("div", "anx-bts"); b.appendChild(boton("anx-r", "copiar", "", "Copiar", function () { copiar(x.texto); })); b.appendChild(boton("anx-r", "mas", "", "Más opciones", function () { hojaMas(x); })); return b; }
  function oir(id) { vozLeer(id).then(function (buf) { var c = cola().notas.filter(function (x) { return x.id === id; })[0]; if (!buf || !c) return; var u = URL.createObjectURL(new Blob([buf], { type: c.mime })), a = new Audio(u); a.onended = function () { URL.revokeObjectURL(u); }; return a.play(); }).catch(function () { avisar("No pude reproducirla."); }); }
  function quitar(x) { hoja("¿Quitar esta nota?", "Se borra del todo.", function (h) { pie(h, "Quitar", function () { if (x.local) quitarYa(x); cambiar([x.id], { estado: "quitada", entera: x.estado === "por_ordenar" ? 1 : undefined }, "Quitada"); }); }); }
  function quitarYa(x) { var c = cola(); c.notas = c.notas.filter(function (y) { return y.id !== x.id; }); colaPoner(c); if (x.voz) vozBorrar(x.id); }
  function quitarLocal(x) { hoja("¿Quitar esta nota de voz?", "Todavía no está escrita: se borra del todo.", function (h) { pie(h, "Quitar", function () { quitarYa(x); cambiar([x.id], { estado: "quitada", entera: x.estado === "por_ordenar" ? 1 : undefined }, "Quitada"); }); }); }
  function copiar(t) {
    var bien = function () { avisar("Copiado"); }, viejo = function () { var a = el("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; d.body.appendChild(a); a.select(); var k = false; try { k = d.execCommand("copy"); } catch (e) {} a.remove(); avisar(k ? "Copiado" : "No pude copiarlo."); };
    if (w.navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(bien, viejo); else viejo();
  }

  /* ── Las hojas que suben ── */
  function cerrar() { if (!N.hoja) return; var h = N.hoja; N.hoja = null; h.velo.remove(); N.el.classList.remove("con-hoja"); if (h.antes && h.antes.focus) try { h.antes.focus({ preventScroll: true }); } catch (e) {} }
  function hoja(titulo, texto, llenar) {
    cerrar(); var v = el("div", "anx-velo"), h = el("div", "anx-hoja"); h.setAttribute("role", "dialog"); h.setAttribute("aria-modal", "true"); h.setAttribute("aria-label", titulo);
    var c = el("header"); c.appendChild(el("h2", "", titulo)); c.appendChild(boton("anx-r", "x", "", "Cerrar", cerrar)); h.appendChild(c); if (texto) h.appendChild(el("p", "", texto));
    v.appendChild(h); v.addEventListener("click", function (e) { e.stopPropagation(); if (e.target === v) cerrar(); }); v.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); cerrar(); } });
    N.hoja = { velo: v, antes: d.activeElement }; N.el.appendChild(v); N.el.classList.add("con-hoja"); $(".anx-aviso").classList.remove("on"); llenar(h); c.lastChild.focus({ preventScroll: true });
  }
  function pie(h, texto, fn) { var f = el("div", "anx-bts"); f.appendChild(boton("anx-b", "", "Ahora no", "", cerrar)); var b = boton("anx-b si", "", texto, "", function () { if (fn() !== false) cerrar(); }); f.appendChild(b); h.appendChild(f); return b; }
  function campo(h, ph, filas) { var t = el("textarea"); t.placeholder = ph; t.rows = filas; t.setAttribute("aria-label", ph); h.appendChild(t); return t; }
  function hojaImplementar(l, tema) {
    hoja(tema ? "Implementar " + tema : "Implementar", tema ? "Quita lo que no quieras todavía." : "", function (h) {
      var m = l.map(function (x) { if (!tema) { var ci = el("p", "anx-cita", x.texto); h.appendChild(ci); recorte(h, ci, x); return { checked: true, id: x.id }; } var r = el("label"), i = el("input"); i.type = "checkbox"; i.checked = true; r.appendChild(i); r.appendChild(el("span", "anx-linea", x.texto)); h.appendChild(r); return { get checked() { return i.checked; }, id: x.id }; });
      var t = campo(h, "¿Algún ajuste? Es opcional", 3); if (l.length === 1 && l[0].ajuste) t.value = l[0].ajuste; pie(h, "Enviar a Alma", function () { var ids = m.filter(function (x) { return x.checked; }).map(function (x) { return x.id; }); if (!ids.length) { avisar("Marca al menos una."); return false; } pedir(ids, t.value.trim()); });
    });
  }
  /* El índice: todos los temas con su cuenta y un buscador que también mira dentro de las notas. mover: la nota que se cambia de tema. */
  function hojaIndice(mover) {
    hoja(mover ? "Mover a otro tema" : "Índice", "", function (h) {
      var q = el("input", "anx-busca"); q.type = "search"; q.placeholder = mover ? "Busca o escribe un tema nuevo" : "Busca un tema o una nota"; q.setAttribute("aria-label", q.placeholder); h.appendChild(q);
      var l = el("div", "anx-lista"); h.appendChild(l);
      var llano = function (t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
      var poner = function () {
        var v = vista(), b = llano(q.value.trim()), n = 0; l.textContent = "";
        v.temas.slice().filter(function (t) { return !(mover && (t === POR || t === mover.tema)); }).sort(function (x, y) { return (y === POR) - (x === POR) || x.localeCompare(y, "es"); }).forEach(function (t) {
          var dentro = b ? v.g[t].filter(function (x) { return llano(x.texto).indexOf(b) >= 0; }).length : 0; if (b && llano(t).indexOf(b) < 0 && (mover || !dentro)) return; n++;
          var f = boton("anx-fila", "", t, "", function () { cerrar(); if (mover) { cambiar([mover.id], { tema: t }, "Quedó en " + t); } else ir(t); }); f.appendChild(el("small", "", b && dentro ? dentro + (dentro === 1 ? " coincide" : " coinciden") : v.g[t].length + (v.g[t].length === 1 ? " nota" : " notas"))); l.appendChild(f);
        });
        var nuevo = q.value.replace(/\s+/g, " ").trim().slice(0, 40);
        if (mover && nuevo && !v.temas.some(function (t) { return llano(t) === b; })) l.appendChild(boton("anx-fila", "", "Tema nuevo: " + nuevo, "", function () { cerrar(); cambiar([mover.id], { tema: nuevo }, "Quedó en " + nuevo); }));
        else if (!n) l.appendChild(el("p", "", "No encontré nada con eso."));
      };
      q.addEventListener("input", poner); poner();
    });
  }
  function hojaMas(x) {
    hoja("Esta nota", "", function (h) {
      h.appendChild(boton("anx-fila", "", "Mover a otro tema", "", function () { hojaIndice(x); }));
      h.appendChild(boton("anx-fila", "", "Corregir el texto", "", function () { corregir(x); }));
      if (x.estado !== "por_ordenar") h.appendChild(boton("anx-fila", "", x.estado === "lista" ? "Marcar como implementada" : "Volver a dejarla pendiente", "", function () { cerrar(); cambiar([x.id], { estado: x.estado === "lista" ? "hecha" : "lista" }); }));
      h.appendChild(boton("anx-fila", "", "Quitar", "", function () { quitar(x); }));
    });
  }
  function corregir(x) {
    hoja("Corregir", "", function (h) {
      var t = campo(h, "El texto de la nota", 7); t.value = x.texto;
      pie(h, "Guardar", function () {
        var n = t.value.trim(); if (!n) { t.focus(); return false; } if (n === x.texto) return;
        var c = cola(), y = c.notas.filter(function (k) { return k.id === x.id; })[0]; if (y) { y.texto = n; colaPoner(c); pintar(); avisar("Guardada"); pronto(); } else cambiar([x.id], { texto: n }, "Guardada");
      });
    });
  }
  function hojaTraer() {
    hoja("Traer del iPhone", "En la app Notas del iPhone, abre la nota y copia su texto. Pégalo aquí: Alma separa cada idea en su tema.", function (h) { var t = campo(h, "Pega aquí tu nota", 7); pie(h, "Traer y ordenar", function () { if (!t.value.trim()) { t.focus(); return false; } if (!yo()) return guardar(t.value, "iphone"); guardar(t.value, "iphone"); }); });
  }

  var CSS = [
    ".tbo[data-pantalla=notas]{--anx-tx:var(--color-ink,#3E3F3F);--anx-sub:var(--fg-muted,#6F6867);--anx-pap:var(--surface,#FFFFFF);--anx-fon:var(--bg,#FAFAFA);--anx-sua:var(--bg-alt,#F5F3F0);--anx-lin:var(--color-warm-grey,#D8D4CE);--anx-ac:var(--attention-text,#B54D36);--anx-act:var(--attention-tint,#FDEFEB);--anx-avi:var(--color-warning,#9a5020);--anx-avt:var(--color-warning-tint,#F5EBE5);--anx-bien:var(--color-success,#3d6b52);--anx-inv:#FFFDFB}",
    /* de noche, como el Tablero (html[data-tbo-estilo=a]) */
    ":root[data-tbo-estilo=a] .tbo[data-pantalla=notas]{--anx-tx:#F5F0EB;--anx-sub:#BDB4AD;--anx-pap:#262323;--anx-fon:#1C1A1A;--anx-sua:#353030;--anx-lin:#453F3E;--anx-ac:#F2A08C;--anx-act:#43302B;--anx-avi:#E9BE8E;--anx-avt:#3C3126;--anx-bien:#9CCBB0;--anx-inv:#1C1A1A}",
    ".anx{user-select:text;-webkit-user-select:text;color:var(--anx-tx);background:var(--anx-fon);border-radius:var(--r-xl,28px);overflow:hidden;font:400 14px/1.45 Montserrat,system-ui,sans-serif}.anx.tbo-on{display:flex;flex-direction:column}",
    ".anx button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}.anx :is(button,textarea,input):focus-visible{outline:2px solid var(--anx-ac);outline-offset:2px}.anx [hidden]{display:none!important}",
    ".anx svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}",
    ".anx-cab{flex:none;display:flex;align-items:center;gap:10px;padding:14px 14px 8px 18px}.anx-cab h1{flex:1;margin:0;font:500 25px/1.16 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em}.anx-estado{font-size:12px;font-weight:600;padding:6px 12px;border-radius:99px;background:var(--anx-avt);color:var(--anx-avi)}",
    ".anx .anx-r{width:44px;height:44px;flex:none;padding:0;border-radius:50%;display:grid;place-items:center;background:var(--anx-sua)}",
    ".anx .anx-b{min-height:44px;padding:0 16px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;gap:7px;background:var(--anx-sua);font-weight:600;font-size:13px}.anx .anx-b.si{background:var(--anx-tx);color:var(--anx-inv);flex:1}.anx-c .anx-b.si{background:var(--anx-act);color:var(--anx-ac)}.anx :is(.anx-b,.anx-r):active{transform:scale(.97)}",
    ".anx-nav{flex:none;display:flex;align-items:flex-end;gap:8px;padding:0 0 0 14px}.anx .anx-idx{margin-bottom:2px}.anx-tabs{flex:1;min-width:0;display:flex;gap:5px;overflow-x:auto;scrollbar-width:none;padding:2px 14px 0 2px;-webkit-overflow-scrolling:touch}.anx-tabs::-webkit-scrollbar{display:none}",
    ".anx .anx-tab{flex:none;min-height:44px;padding:0 15px;border-radius:var(--r-md,14px) var(--r-md,14px) 0 0;background:var(--anx-sua);color:var(--anx-sub);font-weight:600;font-size:13px;white-space:nowrap}.anx .anx-tab[aria-selected=true]{background:var(--anx-pap);color:var(--anx-tx);box-shadow:0 0 0 1px var(--anx-lin)}",
    ".anx-cuerpo{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;position:relative;background:var(--anx-pap);box-shadow:0 -1px 0 var(--anx-lin);padding:12px 14px 18px}",
    ".anx-todo{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.anx-porque{margin:2px 2px 12px;color:var(--anx-sub)}",
    ".anx-cuadros{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:10px}.anx-c{display:flex;flex-direction:column;min-width:0;padding:14px;border-radius:var(--r-lg,18px);background:var(--anx-fon);box-shadow:0 0 0 1px var(--anx-lin)}.anx-c p{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}.anx-c small{margin-top:7px;font-size:12px;font-weight:600;color:var(--anx-avi)}",
    ".anx .anx-ver{align-self:flex-start;min-height:44px;padding:0 4px;background:none;font-weight:600;font-size:13px;color:var(--anx-ac)}.anx-corto,.anx-linea{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:8;overflow:hidden}.anx-linea{-webkit-line-clamp:3;overflow-wrap:anywhere}",
    ".anx-c.hecha>p{text-decoration:line-through;color:var(--anx-sub)}.anx-c.hecha small{color:var(--anx-bien)}.anx-c.va small{color:var(--anx-ac)}.anx-c .anx-dijo{margin-top:6px;padding:9px 12px;border-radius:var(--r-md,14px);background:var(--anx-sua);font-size:13px}.anx-c .anx-bts{margin-top:auto}",
    ".anx-bts{display:flex;gap:8px;padding-top:12px}.anx-nada{max-width:34ch;margin:12vh auto 0;text-align:center}.anx-nada b{display:block;font:500 21px/1.24 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em}.anx-nada p{margin:8px 0 0;color:var(--anx-sub)}",
    ".anx-escribe{flex:none;display:flex;align-items:flex-end;gap:6px;margin:10px 12px 12px;padding:3px;border-radius:27px;background:var(--anx-pap);box-shadow:0 0 0 1px var(--anx-lin)}.anx textarea,.anx-busca{box-sizing:border-box;font:400 16px/1.35 Montserrat,system-ui,sans-serif;color:var(--anx-tx);border:0;outline-offset:-2px;resize:none}.anx-escribe textarea{flex:1;min-width:0;height:44px;padding:11px 6px 11px 15px;background:none;border-radius:22px}.anx .anx-mic.on{background:var(--anx-ac);color:var(--anx-inv)}.anx ::placeholder{color:var(--anx-sub);opacity:1}.anx .anx-pts{stroke-width:3}",
    ".anx-oye{display:none;flex:1;align-self:center;padding-left:16px;font-weight:600;color:var(--anx-ac);animation:anx-oye 1.1s ease-in-out infinite alternate}.anx-escribe.oye textarea{display:none}.anx-escribe.oye .anx-oye{display:block}@keyframes anx-oye{from{opacity:.45}}",
    ".anx-aviso{position:absolute;z-index:6;bottom:76px;left:16px;right:16px;box-sizing:border-box;padding:12px 18px;border-radius:22px;background:var(--anx-tx);color:var(--anx-inv);font-weight:600;font-size:13px;text-align:center;opacity:0;transform:translateY(10px);transition:opacity .22s,transform .22s;pointer-events:none}.anx-aviso.on{opacity:1;transform:none}.anx.con-hoja .anx-aviso{bottom:auto;top:14px}.anx.anx-bajo :is(.anx-cab,.anx-nav){display:none}.anx.anx-bajo .anx-aviso{bottom:auto;top:6px}",
    ".anx-velo{position:absolute;inset:0;z-index:5;display:flex;align-items:flex-end;justify-content:center;background:rgba(46,42,40,.36)}.anx-hoja{box-sizing:border-box;width:100%;max-width:560px;max-height:94%;overflow-y:auto;padding:14px 16px 16px;border-radius:var(--r-xl,28px) var(--r-xl,28px) 0 0;background:var(--anx-pap);animation:anx-sube .32s var(--ease,ease-out)}@keyframes anx-sube{from{transform:translateY(30%)}}",
    ".anx-hoja header{display:flex;align-items:center;gap:10px}.anx-hoja h2{flex:1;margin:0;font:500 20px/1.24 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em}.anx-hoja>p{margin:4px 0 12px;color:var(--anx-sub)}.anx-hoja .anx-cita{color:var(--anx-tx);white-space:pre-wrap;overflow-wrap:anywhere}.anx-hoja label{display:flex;gap:11px;padding:10px 0;min-height:44px;box-sizing:border-box}.anx-hoja label input{width:22px;height:22px;margin:0;flex:none;accent-color:var(--anx-ac)}.anx-hoja textarea,.anx-busca{width:100%;margin-top:8px;padding:12px 15px;border-radius:var(--r-lg,18px);background:var(--anx-sua)}",
    ".anx .anx-fila{width:100%;min-height:50px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 4px;text-align:left;font-weight:600;box-shadow:0 1px 0 var(--anx-sua)}.anx-fila small{flex:none;font-weight:500;font-size:12px;color:var(--anx-sub)}.anx-lista{margin-top:6px}.anx-lista p{color:var(--anx-sub)}",
    "@media (prefers-reduced-motion:reduce){.anx-oye,.anx-hoja{animation:none}.anx-aviso{transition:none}}"
  ].join("\n");

  function montar(sec) {
    if (!d.getElementById("anx-css")) { var s = el("style"); s.id = "anx-css"; s.textContent = CSS; d.head.appendChild(s); }
    if (N.usuario !== yo()) { N.usuario = yo(); N.notas = []; N.mias = {}; if (N.el) { var ta = $(".anx-escribe textarea"); ta.value = leer(BORR_K + yo(), "") || ""; alto(ta); } }
    if (!N.notas.length) { var f = leer(FOTO_K + yo(), null); if (f && Array.isArray(f.notas)) N.notas = f.notas; }
    sec.classList.add("anx"); if (N.el !== sec) armar(sec); pintar(); pintarMic(); N.intento = 0; pronto(); compartidas();
  }
  function volvio() { N.intento = 0; pintarEstado(); if (N.el || quedaPorMandar()) pronto(); }
  w.addEventListener("online", volvio); w.addEventListener("offline", pintar);
  d.addEventListener("visibilitychange", function () { if (!d.hidden && (quedaPorMandar() || visible())) volvio(); });
  function visible() { return !!(N.el && N.el.classList.contains("tbo-on")); }
  setTimeout(function () { if (quedaPorMandar()) volvio(); }, 3000);   // lo que se quedó esperando sale al abrir Alma
  /* Lo que se compartió desde otra app del iPhone (CompartirReglas.swift): se pide al abrir y al volver; la app contesta con
     recibir(texto, id). Una app de antes no conoce la acción y no contesta. */
  function compartidas() { try { if (!d.hidden && yo()) w.webkit.messageHandlers.alma.postMessage({ accion: "notasCompartidas" }); } catch (e) {} }
  setTimeout(compartidas, 1500); d.addEventListener("visibilitychange", compartidas); w.addEventListener("focus", compartidas);
  w.AlmaNotas = { montar: montar, recibir: function (t, id) { return guardar(t, "iphone", /^n[a-z0-9]{6,30}$/.test(id || "") ? id : ""); }, sincronizar: sincronizar, _: { vista: vista, cola: cola, N: N, pedir: pedir, cambiar: cambiar, guardarVoz: guardarVoz } };
})(window, document);
