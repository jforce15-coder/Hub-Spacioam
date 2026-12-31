/* Spacio AM · La esfera de encargo y la mesa de trabajo (Juan, 13-dic-2026, opción B · Imán, borde y mesa; specs/2026-12-13-esfera-pestana).
   En el inicio quieto, el administrador principal presiona a Alma y desliza a un lado: de Alma nace una esfera que sigue al
   dedo (js/sa-nav.js, esferaGesto → cfg.alDeslizar → AlmaEsfera.nacer). Mientras la sostiene, habla: lo que dice se escribe
   debajo de Alma. Al soltar:
     · sin hablar, la esfera vuelve a Alma y no se lanza nada ni se gasta nada (R-08);
     · con el encargo, se pega al borde de ese lado como una pestaña y el encargo va a Los 4 como un pedido con el tope de
       hoy (apps-script/esfera.js, acción «esfera» op lanzar; US$3 por encargo, suma al tope del día).
   Hasta 3 a la vez: la primera trabaja y las otras esperan en fila con su número (R-07). Una esfera que necesita a Juan
   («decide») abre una hoja desde su borde: elegir entre opciones o seguir gastando («Te toca a ti» si pasa de US$3, R-09).
   Tocar una esfera que trabaja abre la mesa: los navegadores de Los 4 apilados a la izquierda, el chat con Alma a la derecha y
   el botón grande de grabar (js/sa-pedal.js, la misma pieza del Estudio, R-10) debajo del chat: la nota de voz va al agente
   que trabaja en eso (op nota) o, si nadie trabaja, al chat con Alma.
   Zoom al área (Juan, 13-dic-2026: «hacemos zoom en eso, y luego de eso tenemos que hacer zoom out»): en la mesa, el
   navegador que necesita a Juan (una pantalla privada, el pago, un permiso o un botón que pide su sí) crece y adentro se
   agranda su área (entrar · pago · permiso · botón, las mismas palabras que EnfoqueReglas.zona de alma-app); los demás
   siguen como están. Al terminar Juan, vuelve a su tamaño. Solo uno a la vez: el primero que lo necesita.
   Movimiento: los resortes de la roca (SANav.resortes, ds/tokens/roca.json: seguir, levantar, pegarse, soltar) en UN bucle de
   requestAnimationFrame que se apaga solo al quedarse quieto; con «reducir movimiento», todo va directo a su lugar.
   Lo que oye pasa por SAMicrofono.oir (js/sa-microfono.js) y lo que dice Alma por SAPrueba.narrar (js/sa-prueba.js): no hay
   otro micrófono ni otra voz aquí. Los relojes van con AlmaLatido (el único del inicio).
   Simulacro: alma/inicio.html?esfera=simulacro manda todo con simulacro: true (no lanza a Los 4 ni gasta).
   Lo revisa .github/esfera.js. */
(function (w, d) {
  "use strict";
  if (w.AlmaEsfera) return;
  var MAX = 3, DIAM = 46, CADA_MS = 20000, CADA_MESA_MS = 8000, OIR_S = 20, ESPERA_FINAL_MS = 2500, MIN_LETRAS = 3;
  var SIM = /[?&]esfera=simulacro\b/.test(location.search);
  var RM = false; try { RM = w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var NATIVA = !!(w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma);
  var ETIQUETA = { escucha: "Te escucho", trabaja: "Trabajando", fila: "En fila", toca: "Te toca", decide: "Decide tú", lista: "Listo" };
  var S = { capa: null, dicho: null, B: [], raf: 0, t: 0, vista: [], ult: 0, mesa: null, hoja: null, montada: false, dichoT: 0 };

  /* ── El Hub: la misma sesión y destino que ALMA (alma-client.js) ── */
  function ses() { try { return w.SAAuth && w.SAAuth.session ? w.SAAuth.session() : null; } catch (e) { return null; } }
  function perfil() {
    try { var s = ses(); if (!s) return {}; var c = s.slice(0, s.lastIndexOf(".")).replace(/-/g, "+").replace(/_/g, "/");
      var j = JSON.parse(decodeURIComponent(escape(atob(c + "===".slice((c.length + 3) % 4))))) || {}; return { apps: (j.p && j.p.apps) || j.apps || {} };
    } catch (e) { return {}; }
  }
  function principal() { var a = perfil().apps || {}; return Object.keys(a).some(function (k) { return a[k] === "admin_principal"; }); }
  function hub(accion, extra) {
    var dd = w.ALMA && w.ALMA.destino ? w.ALMA.destino() : null;
    if (!dd || !dd.url) return Promise.resolve({ ok: false, error: "Sin conexión con el Hub." });
    return fetch(dd.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store",
      body: JSON.stringify(Object.assign({ hub: 1, action: accion, token: dd.token, session: ses() }, extra || {})) })
      .then(function (r) { return r.json(); }).then(function (j) { if (w.SAAuth && w.SAAuth.checkResponse) w.SAAuth.checkResponse(j); return j || {}; })
      .catch(function () { return { ok: false, error: "No pude hablar con el Hub. Revisa la conexión." }; });
  }
  function esfera(op, extra) { return hub("esfera", Object.assign({ op: op }, SIM ? { simulacro: true } : {}, extra || {})); }

  /* ── Lo que dice Alma: la única voz (SAPrueba.narrar); el texto va debajo de Alma ── */
  function decir(t, quien) {
    t = String(t || "").trim(); if (!t) return;
    ponerDicho(t, quien === "tu" ? "Tú" : "Alma", false);
    if (quien === "tu") return;
    try { if (w.SAPrueba && w.SAPrueba.narrar) w.SAPrueba.narrar(t, { quien: "alma" }); } catch (e) {}
  }
  function ponerDicho(t, quien, oyendo) {
    var el = S.dicho; if (!el) return;
    var p = piedra(); el.style.top = Math.round(p.y + p.s / 2 + 14) + "px";
    el.classList.toggle("tu", quien === "Tú");
    el.innerHTML = '<span class="quien"></span>' + (oyendo ? '<span class="mic" aria-hidden="true"></span>' : "") + '<span class="txt"></span>';
    el.querySelector(".quien").textContent = quien; el.querySelector(".txt").textContent = t;
    el.classList.add("on"); clearTimeout(S.dichoT);
    if (!oyendo) S.dichoT = setTimeout(function () { el.classList.remove("on"); }, Math.min(9000, 2600 + t.length * 45));
  }
  function piedra() {
    var p = null; try { p = w.SANav && w.SANav.piedra ? w.SANav.piedra() : null; } catch (e) {}
    return p || { x: w.innerWidth / 2, y: w.innerHeight * 0.55, s: 120 };
  }

  /* ── Resortes (los de la roca) y el único bucle ── */
  function resortes() { var r = null; try { r = w.SANav && w.SANav.resortes ? w.SANav.resortes() : null; } catch (e) {} return r || { seguir: [0.5, 0.8], pegarse: [0.25, 1], levantar: [0.4, 0.85], soltar: [0.55, 0.8] }; }
  function resorte(v) { return { x: v, v: 0, t: v, r: [0.5, 0.8] }; }
  function apunta(sp, t, r) { sp.t = t; if (r) sp.r = r; if (RM) { sp.x = t; sp.v = 0; } }
  function paso(sp, dt) {
    var w0 = 2 * Math.PI / Math.max(0.05, sp.r[0]), k = w0 * w0, c = 2 * sp.r[1] * w0;
    sp.v += (-k * (sp.x - sp.t) - c * sp.v) * dt; sp.x += sp.v * dt;
    if (Math.abs(sp.x - sp.t) < 0.05 && Math.abs(sp.v) < 0.05) { sp.x = sp.t; sp.v = 0; return false; }
    return true;
  }
  function anda() { if (!S.raf) { S.t = 0; S.raf = requestAnimationFrame(cuadro); } }
  function cuadro(ts) {
    var dt = S.t ? Math.min(1 / 30, (ts - S.t) / 1000) : 1 / 60; S.t = ts; var mueve = false;
    S.B.forEach(function (b) {
      if (paso(b.x, dt)) mueve = true; if (paso(b.y, dt)) mueve = true; if (paso(b.s, dt)) mueve = true;
      pintarPos(b);
      if (b.fuera && Math.abs(b.s.x) < 0.04) quitarB(b);
    });
    var zm = S.mesa && S.mesa.zoom; if (zm) { if (paso(zm.z, dt)) mueve = true; pintarZoom(); }
    if (S.capa) S.capa.classList.toggle("vuela", S.B.some(function (b) { return b.fase !== "pegada"; }));
    S.raf = mueve ? requestAnimationFrame(cuadro) : 0;
    if (!mueve) { S.B.filter(function (b) { return b.fuera; }).forEach(quitarB); if (zm && zm.z.t === 0) quitarZoom(); }
  }
  function pintarPos(b) { b.el.style.transform = "translate3d(" + b.x.x.toFixed(1) + "px," + b.y.x.toFixed(1) + "px,0) scale(" + Math.max(0, b.s.x).toFixed(3) + ")"; }

  /* ── Las esferas ── */
  function nuevaB(id) {
    var el = d.createElement("button"); el.type = "button"; el.className = "esf"; el.setAttribute("data-e", "escucha");
    el.innerHTML = '<span class="aura"></span><span class="aro"></span><span class="mat"><span class="sig"></span></span><span class="et"><b></b><small></small></span>';
    var b = { id: id || "", el: el, x: resorte(0), y: resorte(0), s: resorte(0), fase: "nace", lado: "der", v: null };
    el.addEventListener("click", function () { if (b.fase === "pegada") tocar(b); });
    S.capa.appendChild(el); S.B.push(b); return b;
  }
  function quitarB(b) { var i = S.B.indexOf(b); if (i >= 0) S.B.splice(i, 1); if (b.el.parentNode) b.el.parentNode.removeChild(b.el); }
  function vivas() { return S.B.filter(function (b) { return !b.fuera && (!b.v || b.v.estado !== "lista"); }); }
  /* el lugar en el borde: de arriba abajo, en el orden en que nacieron, en su lado */
  function lugar(b) {
    var W = w.innerWidth, H = w.innerHeight, R = DIAM / 2;
    var mismos = S.B.filter(function (o) { return !o.fuera && o.fase !== "nace" && o.fase !== "dedo" && o.lado === b.lado; });
    var i = Math.max(0, mismos.indexOf(b));
    return { x: b.lado === "izq" ? R * 0.9 : W - R * 0.9, y: Math.min(H - R * 3, H * 0.24 + 44 + i * R * 2.9) };
  }
  function pegar(b) { b.fase = "pegada"; b.el.classList.add("pegada"); acomodar(); }
  /* cada esfera pegada va a su lugar del borde con el resorte «pegarse» */
  function acomodar() {
    var rs = resortes();
    S.B.forEach(function (o) { o.el.classList.toggle("izq", o.lado === "izq"); });
    S.B.forEach(function (o) { if (o.fase === "pegada" && !o.fuera) { var l = lugar(o); apunta(o.x, l.x, rs.pegarse); apunta(o.y, l.y, rs.pegarse); apunta(o.s, 1, rs.soltar); } });
    anda();
  }
  function volver(b) {
    var p = piedra(), rs = resortes(); b.fase = "vuelve"; b.fuera = true;
    apunta(b.x, p.x, rs.soltar); apunta(b.y, p.y, rs.soltar); apunta(b.s, 0, rs.soltar); anda();
    if (RM) quitarB(b);
  }
  function pintarB(b) {
    var v = b.v || { estado: b.fase === "pegada" ? "trabaja" : "escucha", titulo: "" }, e = v.estado;
    b.el.setAttribute("data-e", e);
    var sig = e === "fila" ? String(v.posicion || "") : e === "lista" ? "✓" : e === "decide" ? "?" : e === "toca" ? "!" : "";
    b.el.querySelector(".sig").textContent = sig;
    var et = ETIQUETA[e] || ""; if (e === "fila" && v.posicion) et += " · " + v.posicion;
    b.el.querySelector(".et b").textContent = v.titulo || "Encargo";
    b.el.querySelector(".et small").textContent = et;
    b.el.setAttribute("aria-label", "Encargo " + (v.titulo || "") + ": " + et + (e === "toca" && v.toca ? ". " + v.toca : ""));
  }

  /* ── El nacimiento: lo llama sa-nav (cfg.alDeslizar) con el dedo ya en camino a un lado ── */
  function nacer(o) {
    if (!S.montada || !ses() || !principal()) return null;
    if (vivas().length >= MAX) { decir("Ya tengo tres encargos. Cuando termine uno, me das otro."); return null; }
    if (!w.SAMicrofono || !w.SAMicrofono.oir) return null;
    cerrarHoja(); var p = piedra(), rs = resortes(), b = nuevaB("");
    b.x.x = b.x.t = p.x; b.y.x = b.y.t = p.y; b.s.x = 0.3; b.lado = o && o.lado === "izq" ? "izq" : "der";
    apunta(b.s, 1, rs.levantar); apunta(b.x, o.x, rs.seguir); apunta(b.y, o.y, rs.seguir); b.fase = "dedo"; pintarB(b); pintarPos(b); anda();
    var dicho = [], parcial = "", fin = null, termino = false;
    function texto() { return dicho.concat(parcial ? [parcial] : []).join(" ").replace(/\s+/g, " ").trim(); }
    ponerDicho("Te escucho…", "Tú", true);
    var oido = w.SAMicrofono.oir({ continuo: true, parciales: true, segundos: OIR_S,
      alOir: function (t, final) { if (final) { dicho.push(t); parcial = ""; } else parcial = t; ponerDicho(texto() || "Te escucho…", "Tú", !termino); },
      alTerminar: function (err) { termino = true; if (err === "not-allowed") decir("No tengo el micrófono. Revísalo en Ajustes del iPhone."); if (fin) { var f = fin; fin = null; f(); } } });
    return {
      mover: function (x, y) { if (b.fase !== "dedo") return; var r = resortes().seguir; apunta(b.x, x, r); apunta(b.y, y, r); b.lado = x < w.innerWidth / 2 ? "izq" : "der"; anda(); },
      soltar: function (cancelado) {
        if (cancelado) { try { oido.parar(); } catch (e) {} S.dicho.classList.remove("on"); volver(b); return; }
        b.fase = "piensa"; var hecho = false;
        var seguir = function () {
          if (hecho) return; hecho = true; var t = texto();
          if (t.replace(/[^\p{L}\p{N}]/gu, "").length < MIN_LETRAS) { S.dicho.classList.remove("on"); volver(b); return; }   // sin hablar: vuelve a Alma, nada se lanza
          ponerDicho(t, "Tú", false); lanzar(b, t);
        };
        if (termino) seguir(); else { fin = seguir; setTimeout(seguir, ESPERA_FINAL_MS); try { oido.soltar(); } catch (e) { seguir(); } }
      }
    };
  }
  function lanzar(b, t) {
    b.v = { estado: "trabaja", titulo: "" }; pegar(b); pintarB(b);
    esfera("lanzar", { texto: t, lado: b.lado }).then(function (r) {
      if (!r || !r.ok) { decir((r && r.error) || "No pude lanzar el encargo."); volver(b); return; }
      b.id = r.id; if (r.dice) decir(r.dice); recibir(r.esferas);
    });
  }

  /* ── El estado: cada CADA_MS con esferas vivas (o la mesa abierta), al volver a la app y después de cada cambio ── */
  function cargar() {
    if (!ses() || !principal()) return Promise.resolve();
    S.ult = Date.now();
    return esfera("estado").then(function (r) { if (r && r.ok) recibir(r.esferas); });
  }
  function recibir(L) {
    if (!Array.isArray(L)) return; S.vista = L;
    var ids = {}; L.forEach(function (v) { ids[v.id] = v; });
    S.B.forEach(function (b) { if (b.fase === "pegada" && b.id && !ids[b.id] && !b.fuera) volver(b); });
    L.forEach(function (v) {
      var b = S.B.filter(function (x) { return x.id === v.id; })[0], antes = b && b.v ? b.v.estado : "";
      if (!b) { b = nuevaB(v.id); b.lado = v.lado === "izq" ? "izq" : "der"; b.v = v; b.fase = "pegada"; b.el.classList.add("pegada"); var l = lugar(b); b.x.x = b.x.t = l.x; b.y.x = b.y.t = l.y; b.s.x = 0.2; }
      b.v = v; b.lado = v.lado === "izq" ? "izq" : "der"; pintarB(b);
      if (antes && antes !== v.estado && (v.estado === "decide" || v.estado === "toca" || v.estado === "lista")) { b.el.classList.remove("llama"); void b.el.offsetWidth; b.el.classList.add("llama"); }
      if (S.hoja && S.hoja.b === b && antes !== v.estado) cerrarHoja();
    });
    acomodar();
    if (S.mesa) pintarMesaEsferas();
  }
  function latido() {
    var hay = S.B.some(function (b) { return b.fase === "pegada" && b.v && b.v.estado !== "lista"; });
    var cada = S.mesa ? CADA_MESA_MS : hay ? CADA_MS : 0;
    if (cada && Date.now() - S.ult >= cada) { cargar(); if (S.mesa) cargarMesa(); }
  }

  /* ── Tocar una esfera: decide → la hoja; lista → lo que hizo; las demás → la mesa ── */
  function tocar(b) {
    var v = b.v || {};
    if (v.estado === "decide" || v.estado === "lista") abrirHoja(b); else abrirMesa(b);
  }
  function abrirHoja(b) {
    cerrarHoja(); var v = b.v || {}, hw = Math.min(340, Math.round(w.innerWidth * 0.86));
    var velo = d.createElement("div"); velo.className = "esf-velo";
    var h = d.createElement("section"); h.className = "esf-hoja " + (b.lado === "izq" ? "izq" : "der"); h.style.width = hw + "px";
    h.setAttribute("role", "dialog"); h.setAttribute("aria-modal", "true"); h.setAttribute("aria-label", "Encargo " + (v.titulo || ""));
    h.innerHTML = '<button type="button" class="esf-x" aria-label="Cerrar">×</button><h3></h3><p class="sub"></p><div class="esf-ops"></div>';
    h.querySelector("h3").textContent = v.titulo || "Encargo";
    var sub = h.querySelector(".sub"), ops = h.querySelector(".esf-ops");
    if (v.estado === "decide" && v.tipo === "elegir") {
      sub.textContent = v.pregunta || "¿Con cuál sigo?";
      (v.opciones || []).forEach(function (o, i) {
        var bt = d.createElement("button"); bt.type = "button"; bt.className = "esf-op";
        bt.innerHTML = "<b></b><span></span><em></em>"; bt.querySelector("b").textContent = o.nombre || ""; bt.querySelector("span").textContent = o.detalle || ""; bt.querySelector("em").textContent = o.precio || "";
        bt.addEventListener("click", function () { decidir(b, "elegir", { i: i }, bt); });
        ops.appendChild(bt);
      });
    } else if (v.estado === "decide") {
      sub.textContent = v.pregunta || "¿Sigo?";
      h.querySelector("h3").insertAdjacentHTML("beforebegin", '<p class="esf-tetoca">Te toca a ti</p>');
      [["Sí, sigue", true], ["No, así está bien", false]].forEach(function (x) {
        var bt = d.createElement("button"); bt.type = "button"; bt.className = "esf-si" + (x[1] ? " si" : ""); bt.textContent = x[0];
        bt.addEventListener("click", function () { decidir(b, "seguir", { si: x[1] }, bt); });
        ops.appendChild(bt);
      });
    } else {
      sub.textContent = v.hecho || "Listo: el resultado está en el Centro de mando.";
      var q = d.createElement("button"); q.type = "button"; q.className = "esf-si"; q.textContent = "Quitar la esfera";
      q.addEventListener("click", function () { esfera("quitar", { id: b.id }).then(function (r) { if (r && r.ok) { cerrarHoja(); recibir(r.esferas); } }); });
      ops.appendChild(q);
    }
    var m = d.createElement("button"); m.type = "button"; m.className = "esf-link"; m.textContent = "Ver la mesa de trabajo";
    m.addEventListener("click", function () { cerrarHoja(); abrirMesa(b); }); ops.appendChild(m);
    d.body.appendChild(velo); d.body.appendChild(h);
    velo.addEventListener("click", cerrarHoja); h.querySelector(".esf-x").addEventListener("click", cerrarHoja);
    S.hoja = { b: b, el: h, velo: velo };
    requestAnimationFrame(function () { velo.classList.add("on"); h.classList.add("on"); var f = h.querySelector("button.esf-op, button.esf-si"); if (f) try { f.focus({ preventScroll: true }); } catch (e) {} });
    if (v.estado === "decide") decir(v.pregunta || "");
  }
  function cerrarHoja() {
    var x = S.hoja; if (!x) return; S.hoja = null;
    x.el.classList.remove("on"); x.velo.classList.remove("on");
    setTimeout(function () { [x.el, x.velo].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); }); }, RM ? 0 : 450);
  }
  function decidir(b, op, extra, bt) {
    if (bt) bt.disabled = true;
    esfera(op, Object.assign({ id: b.id }, extra)).then(function (r) {
      if (!r || !r.ok) { if (bt) bt.disabled = false; decir((r && r.error) || "No pude guardar la decisión."); return; }
      if (op === "elegir" || (extra && extra.si === true)) try { if (w.SANav && SANav.sonido) SANav.sonido("clave"); } catch (e) {}   // la decisión ya llegó al Hub: botón clave (Sonidos de Alma; Decisión 158 (docs/decisiones/158-sonidos-de-alma.md))
      cerrarHoja(); if (r.dice) decir(r.dice); recibir(r.esferas);
    });
  }

  /* ── La mesa de trabajo (B): navegadores apilados a la izquierda, el chat con Alma a la derecha y el botón grande abajo ── */
  function abrirMesa(b) {
    if (S.mesa) return; cerrarHoja();
    var m = d.createElement("section"); m.className = "esf-mesa"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", "Mesa de trabajo de Los 4");
    m.innerHTML = '<header><b>Mesa de trabajo</b><span class="esf-m-esf"></span><button type="button" class="esf-x" aria-label="Cerrar la mesa">×</button></header>' +
      '<div class="esf-m-vs" aria-label="Los navegadores de Los 4"></div>' +
      '<div class="esf-m-der"><div class="esf-m-chat"><b>Alma</b><div class="esf-m-msgs" aria-live="polite"></div></div><div class="esf-m-ped"></div></div>';
    d.body.appendChild(m);
    var ped = w.SAPedal ? w.SAPedal.montar(m.querySelector(".esf-m-ped"), { prefijo: "m-", etiqueta: "Grabar una nota de voz para Los 4" }) : null;
    S.mesa = { el: m, b: b || null, ped: ped, oido: null, vista: null };
    m.querySelector(".esf-x").addEventListener("click", cerrarMesa);
    if (ped) ped.boton.addEventListener("click", pedal);
    msg("alma", "Aquí ves a Los 4 trabajando. Toca el botón para dejarles una nota de voz; se la paso al que trabaja en eso.");
    pintarMesaEsferas(); cargarMesa();
    requestAnimationFrame(function () { m.classList.add("on"); });
  }
  function cerrarMesa() {
    var x = S.mesa; if (!x) return; S.mesa = null;
    if (x.oido) { try { x.oido.parar(); } catch (e) {} }
    x.el.classList.remove("on"); setTimeout(function () { if (x.el.parentNode) x.el.parentNode.removeChild(x.el); }, RM ? 0 : 450);
  }
  function msg(quien, t, nota) {
    if (!S.mesa) return; var p = d.createElement("p"); p.className = quien === "tu" ? "tu" + (nota ? " nota" : "") : "";
    p.textContent = t; var c = S.mesa.el.querySelector(".esf-m-msgs"); c.appendChild(p); c.scrollTop = c.scrollHeight;
  }
  function pintarMesaEsferas() {
    if (!S.mesa) return; var b = S.mesa.b, v = b && b.v;
    S.mesa.el.querySelector(".esf-m-esf").textContent = v ? (v.titulo || "") + " · " + (ETIQUETA[v.estado] || "") + (v.posicion ? " " + v.posicion : "") : "";
  }
  function cargarMesa() {
    S.ult = Date.now();
    hub("sesiones", { op: "ver" }).then(function (r) { if (S.mesa && r && r.ok && r.vista) { S.mesa.vista = r.vista; pintarVentanas(); } else if (S.mesa) pintarVentanas(); });
  }
  function pintarVentanas() {
    var x = S.mesa; if (!x) return; var c = x.el.querySelector(".esf-m-vs"), ag = ((x.vista && x.vista.agentes) || []).filter(function (a) { return a.estado && a.estado !== "libre" || a.url; });
    c.textContent = "";
    if (!ag.length) { var p = d.createElement("p"); p.className = "esf-m-nada"; p.textContent = "Los 4 descansan. Cuando trabajen, aquí ves sus navegadores."; c.appendChild(p); return; }
    var foco = null;   // el primero que necesita a Juan: ese hace zoom
    ag.forEach(function (a) { if (!foco && zonaDe(a)) foco = a; });
    apuntarZoom(foco);
    ag.forEach(function (a) {
      var toca = /^(persona|pago|aprobacion)$/.test(a.espera || "") || !!a.pausa, col = w.AlmaCuatroColores ? w.AlmaCuatroColores.punto(a.color || a.rol) : "";
      var v = d.createElement("div"); v.className = "esf-v"; v.setAttribute("data-rol", a.rol || ""); v.setAttribute("data-e", toca || a.pide ? "toca" : a.estado === "trabajando" ? "trabaja" : "quieto"); if (col) v.style.setProperty("--c", col);
      v.innerHTML = '<div class="esf-v-bar"><i></i><span class="esf-v-url"></span></div><button type="button" class="esf-v-pag"><b></b><span></span></button><span class="esf-v-pil"><span class="esf-v-q"></span></span>';
      /* su punto es la pieza de Los 4 (Una pieza por cosa, Decisión 136): el mismo dibujo de la isla, en su estado */
      if (w.SAPiezas && w.SAPiezas.los4) v.querySelector(".esf-v-pil").insertBefore(w.SAPiezas.los4(a.color || a.rol, { tam: "pequeno", estado: a.estado === "trabado" ? "trabado" : toca || a.pide ? "te_toca" : a.estado === "trabajando" ? "trabaja" : "descansa", claro: true }), v.querySelector(".esf-v-q"));
      v.querySelector(".esf-v-url").textContent = a.sitio || a.url || "Navegador";
      v.querySelector(".esf-v-pag b").textContent = a.titulo || a.nombre || "";
      v.querySelector(".esf-v-pag span").textContent = toca ? (a.pausa && a.pausa.aviso) || "Te toca a ti en esta pantalla." : a.paso || "";
      v.querySelector(".esf-v-q").textContent = (a.nombre || a.rol) + " · " + (toca || a.pide ? "te toca" : a.estado === "trabajando" ? "trabajando" : a.estado || "");
      v.querySelector(".esf-v-pag").addEventListener("click", verNavegador);
      /* La cola del carril, B · «Un renglón bajo cada pestaña» (Juan lo eligió en Pruebas; specs/2026-12-13-cola-del-carril,
         T4): el sello sobre la página que te espera y abajo lo que sigue en esa pestaña (sigue, de sesSigueEn_). */
      if (toca || a.pide) {
        v.querySelector(".esf-v-q").textContent = (a.nombre || a.rol) + " · " + (a.estado === "trabado" ? "trabada" : a.pausa ? "te toca" : "espera tu sí");
        var se = d.createElement("em"); se.className = "esf-v-sello"; se.textContent = a.estado === "trabado" ? "Trabada" : a.pausa ? "Te toca a ti" : "Espera tu sí";
        v.querySelector(".esf-v-pag").appendChild(se);
      }
      var sg = Array.isArray(a.sigue) ? a.sigue : [], pie;
      if (a.rol === "coordinador") pie = { k: "Cola", t: (x.vista && x.vista.pendiente) || "vacía", vacio: !(x.vista && x.vista.pendiente) };
      else if (toca || a.pide) pie = sg.length ? { k: "Luego", t: sg[0], n: sg.length - 1 } : { k: "Vuelve", t: "al frente con tu sí" };
      else pie = sg.length ? { k: "Sigue", t: sg[0], n: sg.length - 1 } : { k: "Sigue", t: "nada", vacio: true };
      var pe = d.createElement("div"); pe.className = "esf-v-pie" + (pie.vacio ? " vacio" : "");
      pe.innerHTML = "<small></small><span></span>"; pe.querySelector("small").textContent = pie.k; pe.querySelector("span").textContent = pie.t;
      if (pie.n > 0) { var mas = d.createElement("em"); mas.textContent = "+" + pie.n; pe.appendChild(mas); }
      v.appendChild(pe);
      if (toca) {
        var s = d.createElement("button"); s.type = "button"; s.className = "esf-v-sigue"; s.textContent = "Listo, sigue";
        s.addEventListener("click", function () {
          if (SIM) { msg("alma", "Simulacro: aquí le diría al " + (a.nombre || a.rol) + " que siga."); return; }
          s.disabled = true; hub("sesiones", { op: "listo", rol: a.rol }).then(function (r) { if (r && r.ok && r.vista && S.mesa) { S.mesa.vista = r.vista; pintarVentanas(); } else s.disabled = false; });
        });
        v.appendChild(s);
      } else if (a.pide) {
        /* El sí de verdad (Juan, 13-dic-2026: su «sí» dibujado en el zoom no contaba): los mismos dos botones que Los 4
           (alma/los4.html), con op permiso. El dibujo del zoom ya no lleva botón: el único botón es este. */
        var bq = d.createElement("p"); bq.className = "esf-v-que"; bq.textContent = "¿" + (a.pide.que || "Sigo") + "?" + (a.pide.anuncio ? " " + a.pide.anuncio + "." : "");   // lo que vio la app y, aparte, lo que dice el agente
        v.appendChild(bq);
        var bp = d.createElement("div"); bp.className = "esf-v-pide";
        [["Sí, permitir", true], ["No", false]].forEach(function (o) {
          var b = d.createElement("button"); b.type = "button"; b.textContent = o[0]; if (!o[1]) b.className = "no";
          b.addEventListener("click", function () {
            if (SIM) { msg("alma", "Simulacro: aquí le diría al " + (a.nombre || a.rol) + " que " + (o[1] ? "sí" : "no") + "."); return; }
            var bs = bp.querySelectorAll("button"); for (var i = 0; i < bs.length; i++) bs[i].disabled = true;
            hub("sesiones", { op: "permiso", rol: a.rol, si: o[1], de: a.pide.id }).then(function (r) {
              if (r && r.ok && r.vista && S.mesa) { S.mesa.vista = r.vista; pintarVentanas(); }
              else { for (var j = 0; j < bs.length; j++) bs[j].disabled = false; msg("alma", (r && r.error) || "No llegó tu respuesta. Tócalo otra vez."); }
            });
          });
          bp.appendChild(b);
        });
        v.appendChild(bp);
      }
      c.appendChild(v);
    });
    ponerZona(); pintarZoom();
  }

  /* ── El zoom de la mesa: el área de la acción en el navegador que necesita a Juan ── */
  var ZONA_TXT = { entrar: "El formulario de entrar", pago: "La parte del pago", permiso: "El permiso", boton: "El botón" };
  /* qué área: la pantalla privada por su motivo (como EnfoqueReglas.zona), el permiso que pide (un botón con su sí), o la espera */
  function zonaDe(a) {
    if (a.pausa) { var m = a.pausa.motivo || ""; return { z: /^(clave|codigo|captcha)$/.test(m) ? "entrar" : /^(tarjeta|pago)$/.test(m) ? "pago" : m === "acceso" ? "permiso" : "boton", frase: a.pausa.aviso || "Te toca a ti en esta pantalla.", boton: "" }; }
    if (a.pide) return { z: "boton", frase: "Pide tu sí: " + (a.pide.que || "un paso"), boton: "", real: true };
    if (a.espera === "pago") return { z: "pago", frase: "Aprueba el pago.", boton: "" };
    if (a.espera === "aprobacion") return { z: "permiso", frase: "Revisa el permiso.", boton: "" };
    if (a.espera === "persona") return { z: "boton", frase: "Te toca a ti en esta pantalla.", boton: "Listo" };
    return null;
  }
  /* el resorte va a 100 (zoom) con «levantar» o a 0 (de vuelta) con «soltar»; otro navegador: el viejo vuelve y entra el nuevo */
  function apuntarZoom(a) {
    var x = S.mesa, rs = resortes(), zo = a ? zonaDe(a) : null;
    if (!x) return;
    if (zo && x.zoom && x.zoom.rol !== a.rol) { x.zoom = null; }
    if (zo) {
      if (!x.zoom) x.zoom = { rol: a.rol, z: resorte(0), zona: zo };
      x.zoom.zona = zo; apunta(x.zoom.z, 100, rs.levantar);
    } else if (x.zoom) apunta(x.zoom.z, 0, rs.soltar);
    anda();
  }
  function ponerZona() {
    var x = S.mesa, zm = x && x.zoom; if (!zm) return;
    var v = x.el.querySelector('.esf-v[data-rol="' + zm.rol + '"]'); if (!v) return;
    v.classList.add("zoom");
    var zn = d.createElement("div"); zn.className = "esf-v-zona"; zn.setAttribute("data-z", zm.zona.z); zn.setAttribute("aria-live", "polite");
    zn.innerHTML = '<small></small><b></b><span class="esq" aria-hidden="true"></span>';
    zn.querySelector("small").textContent = ZONA_TXT[zm.zona.z] || "";
    zn.querySelector("b").textContent = zm.zona.frase;
    var q = zn.querySelector(".esq");
    if (zm.zona.z === "entrar") q.innerHTML = "<i></i><i></i><em>Entrar</em>";
    else if (zm.zona.z === "pago") q.innerHTML = '<i class="tj"></i><em>Pagar</em>';
    else if (zm.zona.z === "permiso") q.innerHTML = "<em class=\"no\">No</em><em>Permitir</em>";
    else if (!zm.zona.real) { q.innerHTML = "<em></em>"; q.querySelector("em").textContent = zm.zona.boton || "Sí"; }   // con «real», el botón de verdad está abajo (esf-v-pide)
    var pag = v.querySelector(".esf-v-pag"); pag.insertBefore(zn, pag.firstChild);
    if (chica() && zm.z.t === 100 && !zm.mostrado) { zm.mostrado = true; try { v.scrollIntoView({ block: "nearest", inline: "center", behavior: RM ? "auto" : "smooth" }); } catch (e) {} }
  }
  function chica() { try { return w.matchMedia("(max-width:640px)").matches; } catch (e) { return false; } }
  function pintarZoom() {
    var x = S.mesa, zm = x && x.zoom; if (!zm) return;
    var v = x.el.querySelector('.esf-v[data-rol="' + zm.rol + '"]'); if (!v) return;
    var k = Math.max(0, zm.z.x / 100);   // 0: como los demás · 1: zoom (con su pequeño rebote)
    if (chica()) v.style.flexBasis = (82 + 12 * Math.min(1, k)).toFixed(1) + "%"; else v.style.flexGrow = (1 + 2.2 * k).toFixed(3);
    var zn = v.querySelector(".esf-v-zona");
    if (zn) { zn.style.transform = "scale(" + (0.55 + 0.45 * k).toFixed(3) + ")"; zn.style.opacity = Math.min(1, k * 1.5).toFixed(2); }
  }
  function quitarZoom() {
    var x = S.mesa, zm = x && x.zoom; if (!zm) return; x.zoom = null;
    var v = x.el.querySelector('.esf-v[data-rol="' + zm.rol + '"]'); if (!v) return;
    v.classList.remove("zoom"); v.style.flexGrow = ""; v.style.flexBasis = "";
    var zn = v.querySelector(".esf-v-zona"); if (zn) zn.parentNode.removeChild(zn);
  }
  /* el navegador en vivo: en la app, la pantalla de sesiones (Puente.swift); en Safari, Los 4 */
  function verNavegador() {
    if (NATIVA) { try { w.webkit.messageHandlers.alma.postMessage({ accion: "sesiones" }); return; } catch (e) {} }
    w.open("los4.html", "_blank");
  }
  /* el botón grande: un toque graba, otro toque manda (como en el Estudio) */
  function pedal() {
    var x = S.mesa; if (!x || !x.ped) return;
    if (x.oido) { var o = x.oido; x.oido = null; try { o.soltar(); } catch (e) {} return; }
    if (!w.SAMicrofono || !w.SAMicrofono.oir) { msg("alma", "Aquí no tengo micrófono."); return; }
    var dicho = [], parcial = "", t0 = Date.now(), corre = true;
    w.SAPedal.pintar(x.ped, { estado: "grabando", cara: '<span class="punto"></span><b>Grabando</b>', texto: "Toca para mandar", progreso: 0 });
    var tic = function () { if (!corre || !S.mesa) return; w.SAPedal.pintar(x.ped, { progreso: (Date.now() - t0) / (OIR_S * 1000) }); requestAnimationFrame(tic); };
    if (!RM) requestAnimationFrame(tic);
    x.oido = w.SAMicrofono.oir({ continuo: true, parciales: true, segundos: OIR_S,
      alOir: function (t, final) { if (final) { dicho.push(t); parcial = ""; } else parcial = t; if (S.mesa) w.SAPedal.pintar(x.ped, { texto: dicho.concat(parcial ? [parcial] : []).join(" ").slice(-60) }); },
      alTerminar: function () {
        corre = false; if (S.mesa) S.mesa.oido = null;
        w.SAPedal.pintar(x.ped, { estado: "vacio", cara: '<span class="punto"></span><b>Grabar</b>', texto: "Toca para grabar", progreso: 0 });
        var t = dicho.concat(parcial ? [parcial] : []).join(" ").replace(/\s+/g, " ").trim();
        if (t.length >= MIN_LETRAS) nota(t);
      } });
    setTimeout(function () { if (S.mesa && S.mesa.oido) pedal(); }, OIR_S * 1000);
  }
  function nota(t) {
    msg("tu", t, true);
    var foco = S.mesa && S.mesa.b ? S.mesa.b.id : "";
    esfera("nota", { texto: t, foco: foco }).then(function (r) {
      if (!r || !r.ok) { msg("alma", (r && r.error) || "No pude mandar la nota."); return; }
      if (r.a) { msg("alma", r.dice); return; }
      /* nadie trabaja: la nota va al chat con Alma */
      if (SIM || !w.ALMA || !w.ALMA.opEnviar) { msg("alma", SIM ? "Simulacro: esta nota iría al chat con Alma." : "Los 4 no están trabajando ahora."); return; }
      Promise.resolve(w.ALMA.opEnviar({ texto: t, canal: "app" })).then(function (c) {
        var a = c && c.alma; msg("alma", (a && (a.texto || a.text)) || (typeof a === "string" ? a : "") || "Te leí. Te contesto en el chat.");
      }, function () { msg("alma", "No pude llegar al chat."); });
    });
  }

  /* ── El estilo: el material de la roca (var(--san-esfera)), los colores de Los 4 (js/alma-cuatro-colores.js) ── */
  var CSS = [
    "#esf-capa{position:fixed;inset:0;z-index:891;pointer-events:none}",
    "#esf-capa.vuela{z-index:var(--sa-capa-vuelo)}",   // lo que vuela pasa por debajo de la roca (.github/roca-siempre.js, 5)
    "html.san-ocupada #esf-capa{visibility:hidden}",
    ".esf{position:absolute;left:0;top:0;width:" + DIAM + "px;height:" + DIAM + "px;margin:-" + DIAM / 2 + "px 0 0 -" + DIAM / 2 + "px;padding:0;border:0;background:none;border-radius:50%;pointer-events:none;will-change:transform;-webkit-tap-highlight-color:transparent;touch-action:manipulation}",
    ".esf.pegada{pointer-events:auto;cursor:pointer}",
    ".esf .aura{position:absolute;inset:-40%;border-radius:50%;background:radial-gradient(circle,rgba(233,130,106,.38) 0%,rgba(233,130,106,0) 68%);pointer-events:none}",
    ".esf .aro{position:absolute;inset:-3px;border-radius:50%;background:var(--cuatro-arcoiris-aro);opacity:0;transition:opacity .5s}",
    ".esf .mat{position:absolute;inset:0;border-radius:50%;background:var(--san-esfera,#EFECE8);box-shadow:inset 0 -3px 6px rgba(120,100,85,.18),0 6px 14px -8px rgba(70,50,40,.45);display:grid;place-items:center}",
    ".esf .sig{font:700 15px/1 Montserrat,system-ui,sans-serif;color:#B3553E;opacity:.85}",
    ".esf .et{position:absolute;top:50%;right:calc(100% + 8px);transform:translateY(-50%);white-space:nowrap;max-width:46vw;overflow:hidden;text-overflow:ellipsis;font:600 11px/1.2 Montserrat,system-ui,sans-serif;color:#2E2D2C;background:rgba(255,255,255,.94);border:1px solid #E6E0D9;border-radius:999px;padding:4px 9px;opacity:0;transition:opacity .4s;pointer-events:none}",
    ".esf.izq .et{right:auto;left:calc(100% + 8px)}",
    ".esf.pegada .et{opacity:1}",
    ".esf .et small{font-weight:500;color:#77716C;margin-left:5px;font-size:10px}",
    ".esf.pegada .aura{opacity:0}",
    ".esf[data-e=trabaja] .aro{opacity:1;animation:esf-gira 2.4s linear infinite}",
    ".esf[data-e=fila] .mat{opacity:.72}",
    ".esf[data-e=toca] .aro{opacity:1;background:var(--cuatro-azul);animation:esf-late .9s ease-in-out infinite}",
    ".esf[data-e=toca] .aura{opacity:1;background:radial-gradient(circle,rgba(76,141,255,.42) 0%,rgba(76,141,255,0) 68%)}",
    ".esf[data-e=decide] .aro{opacity:1;background:#E9826A;animation:esf-late 1.4s ease-in-out infinite}",
    ".esf[data-e=decide] .aura{opacity:1}",
    ".esf[data-e=lista] .aro{opacity:1;background:var(--cuatro-verde)}",
    ".esf.llama .mat{animation:esf-llama .9s ease-out 2}",
    "@keyframes esf-gira{to{transform:rotate(360deg)}}",
    "@keyframes esf-late{50%{opacity:.45}}",
    "@keyframes esf-llama{40%{transform:scale(1.12)}}",
    ".esf-dicho{position:fixed;left:18px;right:18px;z-index:891;text-align:center;margin:0;font:400 14px/1.35 Montserrat,system-ui,sans-serif;color:#2E2D2C;pointer-events:none;opacity:0;transition:opacity .3s}",
    ".esf-dicho.on{opacity:1}",
    "html.san-ocupada .esf-dicho{visibility:hidden}",
    ".esf-dicho .quien{display:block;font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;font-family:var(--letra-rotulo,Montserrat,sans-serif);color:#B3553E}",
    ".esf-dicho.tu .quien{color:#77716C}",
    ".esf-dicho .mic{display:inline-block;width:7px;height:7px;border-radius:50%;background:#E9826A;margin-right:6px;vertical-align:1px;animation:esf-late .9s ease-in-out infinite}",
    ".esf-velo{position:fixed;inset:0;z-index:var(--sa-capa-tope);background:rgba(46,45,44,.22);opacity:0;transition:opacity .35s}",
    ".esf-velo.on{opacity:1}",
    ".esf-hoja{position:fixed;top:0;bottom:0;z-index:var(--sa-capa-tope);background:#FFFDFB;border:1px solid #E6E0D9;padding:max(54px,env(safe-area-inset-top)) 14px 14px;display:flex;flex-direction:column;gap:8px;overflow-y:auto;box-shadow:0 20px 50px -24px rgba(46,45,44,.5);font-family:Montserrat,system-ui,sans-serif;color:#2E2D2C;transition:transform .55s cubic-bezier(.3,1.25,.55,1)}",
    ".esf-hoja.der{right:0;border-radius:22px 0 0 22px;transform:translateX(105%)}",
    ".esf-hoja.izq{left:0;border-radius:0 22px 22px 0;transform:translateX(-105%)}",
    ".esf-hoja.on{transform:none}",
    ".esf-hoja h3{margin:0;font:500 17px/1.24 var(--letra-alma,Montserrat,sans-serif)}",
    ".esf-hoja .sub{margin:0 0 4px;font-size:13px;color:#77716C}",
    ".esf-tetoca{margin:0;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;font-family:var(--letra-rotulo,Montserrat,sans-serif);color:var(--cuatro-azul)}",
    ".esf-x{position:absolute;top:max(12px,env(safe-area-inset-top));right:12px;width:36px;height:36px;border-radius:50%;border:1px solid #E6E0D9;background:#fff;font-size:20px;line-height:1;color:#77716C;cursor:pointer}",
    ".esf-ops{display:flex;flex-direction:column;gap:8px}",
    ".esf-op{display:block;width:100%;text-align:left;padding:10px 12px;border-radius:14px;background:#fff;border:1px solid #E6E0D9;font:inherit;color:inherit;cursor:pointer}",
    ".esf-op b{display:block;font:500 15px/1.16 var(--letra-alma,Montserrat,sans-serif)}",
    ".esf-op span{display:block;font-size:12px;color:#77716C;margin-top:2px}",
    ".esf-op em{display:block;font-style:normal;font-weight:700;color:#B3553E;margin-top:4px}",
    ".esf-si{width:100%;min-height:44px;border-radius:999px;border:1px solid #E6E0D9;background:#fff;font:600 14px Montserrat,system-ui,sans-serif;color:#2E2D2C;cursor:pointer}",
    ".esf-si.si{background:var(--cuatro-azul);border-color:transparent;color:#fff}",
    ".esf-link{margin-top:6px;border:0;background:none;font:600 13px Montserrat,system-ui,sans-serif;color:#B3553E;text-decoration:underline;cursor:pointer;align-self:flex-start;min-height:44px}",
    ".esf-mesa{position:fixed;inset:0;z-index:var(--sa-capa-tope);display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);gap:8px;padding:max(8px,env(safe-area-inset-top)) 8px max(8px,env(safe-area-inset-bottom));background:#E8E3DC;font-family:Montserrat,system-ui,sans-serif;color:#2E2D2C;transform:scale(.96);opacity:0;transition:transform .5s cubic-bezier(.3,1.25,.55,1),opacity .3s}",
    ".esf-mesa.on{transform:none;opacity:1}",
    ".esf-mesa header{grid-column:1/-1;display:flex;align-items:center;gap:10px;padding:4px 50px 2px 6px;position:relative;min-height:44px}",
    ".esf-mesa header b{font:500 17px/1.08 var(--letra-alma,Montserrat,sans-serif)}",
    ".esf-m-esf{font-size:12px;color:#77716C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".esf-mesa .esf-x{top:4px;right:4px}",
    ".esf-m-vs{min-height:0;display:flex;flex-direction:column;gap:8px;overflow-y:auto}",
    ".esf-m-nada{margin:auto;max-width:280px;text-align:center;color:#77716C;font-size:13px}",
    ".esf-v{position:relative;flex:1 1 0;min-height:120px;border-radius:14px;background:#fff;border:1px solid rgba(0,0,0,.08);display:flex;flex-direction:column;overflow:hidden}",
    ".esf-v-bar{flex:none;display:flex;align-items:center;gap:6px;padding:5px 7px;background:#F3F1EE;border-bottom:1px solid #ECE8E3}",
    ".esf-v-bar i{width:18px;height:7px;border-radius:4px;background:#D9D4CE;flex:none}",
    ".esf-v-url{flex:1;min-width:0;text-align:center;font-size:11px;color:#57524D;background:#fff;border-radius:999px;padding:2px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".esf-v-pag{position:relative;flex:1;min-height:0;border:0;background:none;text-align:left;padding:8px 10px 34px;font:inherit;color:inherit;cursor:pointer;display:flex;flex-direction:column;gap:4px}",
    ".esf-v-pag b{font-weight:600;font-size:13px}",
    ".esf-v-pag span{font-size:12px;color:#77716C}",
    ".esf-v-pil{position:absolute;right:6px;bottom:30px;display:inline-flex;align-items:center;gap:5px;max-width:calc(100% - 12px);white-space:nowrap;overflow:hidden;font-size:11px;font-weight:600;padding:3px 8px;border-radius:999px;background:#F3F1EE}",
    ".esf-v[data-e=toca]{border-color:#B3553E}",
    ".esf-v[data-e=toca] .esf-v-pag span{display:none}",
    /* B · el sello sobre la página que te espera y el renglón de abajo con lo que sigue en esa pestaña */
    ".esf-v-sello{position:absolute;right:8px;bottom:36px;transform:rotate(-4deg);font-style:normal;padding:2px 8px;border:2px solid #B3553E;border-radius:7px;background:rgba(255,255,255,.92);color:#B3553E;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-family:var(--letra-rotulo,Montserrat,sans-serif);white-space:nowrap}",
    ".esf-v-pie{flex:none;display:flex;align-items:center;gap:6px;min-height:24px;padding:2px 8px;background:#F7F4F0;border-top:1px solid #ECE8E3;font-size:11px;line-height:1.25;color:#57524D;white-space:nowrap;overflow:hidden}",
    ".esf-v-pie small{flex:none;font-size:9.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;font-family:var(--letra-rotulo,Montserrat,sans-serif);color:#B3553E}",
    ".esf-v-pie span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}",
    ".esf-v-pie em{flex:none;font-style:normal;font-weight:700;padding:0 5px;border-radius:999px;background:#E9E4DD}",
    ".esf-v-pie.vacio{color:#A39C95}",
    ".esf-v-que{position:absolute;left:8px;right:8px;bottom:72px;margin:0;padding:8px 10px;border-radius:12px;background:#fff;color:#2B2826;font:600 13px/1.35 Montserrat,system-ui,sans-serif;max-height:96px;overflow:auto;overflow-wrap:anywhere}",
    ".esf-v-pide{position:absolute;left:8px;right:8px;bottom:30px;display:flex;gap:8px;justify-content:flex-start}",
    ".esf-v-pide button{min-height:36px;border:0;border-radius:999px;padding:0 14px;background:var(--cuatro-azul);color:#fff;font:700 13px Montserrat,system-ui,sans-serif;cursor:pointer}",
    ".esf-v-pide button.no{background:#F3F1EE;color:#57524D}",
    ".esf-v-pide button:disabled{opacity:.55}",
    ".esf-v-sigue{position:absolute;left:8px;bottom:30px;min-height:32px;border:0;border-radius:999px;padding:0 12px;background:var(--cuatro-azul);color:#fff;font:700 12px Montserrat,system-ui,sans-serif;cursor:pointer}",
    ".esf-v.zoom .esf-v-pag{justify-content:center}",
    ".esf-v-zona{box-sizing:border-box;transform-origin:50% 40%;display:flex;flex-direction:column;align-items:center;gap:8px;margin:auto;max-width:340px;width:100%;padding:12px 14px;border-radius:14px;background:#fff;box-shadow:0 0 0 2px var(--cuatro-azul),0 0 0 600px rgba(46,45,44,.08);text-align:center}",
    ".esf-v-zona small{font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;font-family:var(--letra-rotulo,Montserrat,sans-serif);color:#B3553E}",
    ".esf-v-zona b{font-size:16px;line-height:1.25;color:#2E2D2C}",
    ".esf-v-zona .esq{display:flex;flex-direction:column;gap:6px;width:100%;max-width:240px}",
    ".esf-v-zona .esq i{display:block;height:24px;border-radius:7px;border:1.5px solid #CFC8C0;background:#FBFAF8}",
    ".esf-v-zona .esq i.tj{height:46px;background:linear-gradient(135deg,#F3EFEA,#E6E0D9)}",
    ".esf-v-zona .esq em{font-style:normal;font-weight:700;font-size:13px;padding:8px 12px;border-radius:9px;background:var(--cuatro-azul);color:#fff}",
    ".esf-v-zona[data-z=permiso] .esq{flex-direction:row;justify-content:flex-end}",
    ".esf-v-zona .esq em.no{background:#F3F1EE;color:#57524D}",
    ".esf-m-der{min-height:0;display:flex;flex-direction:column;gap:8px}",
    ".esf-m-chat{flex:1;min-height:0;border-radius:14px;background:#FFFDFB;border:1px solid #E6E0D9;display:flex;flex-direction:column;overflow:hidden}",
    ".esf-m-chat>b{flex:none;font:500 14px/1.08 var(--letra-alma,Montserrat,sans-serif);padding:9px 10px 7px;border-bottom:1px solid #E6E0D9}",
    ".esf-m-msgs{flex:1;min-height:0;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:6px}",
    ".esf-m-msgs p{margin:0;max-width:92%;padding:7px 10px;border-radius:12px;font-size:13px;line-height:1.35;background:#F7ECE7;align-self:flex-start}",
    ".esf-m-msgs p.tu{background:#fff;border:1px solid #E6E0D9;align-self:flex-end}",
    ".esf-m-msgs p.nota::before{content:\"Nota de voz\";display:block;font-size:10px;font-weight:700;letter-spacing:.06em;color:#B3553E;margin-bottom:2px}",
    ".esf-m-ped{flex:none;display:flex;align-items:center;justify-content:center;gap:12px;padding:6px 0}",
    ".esf-m-ped .pestado{color:#6B655F;max-width:150px;font-size:12px}",
    "@media (max-width:640px){.esf-mesa{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) minmax(0,1fr)}.esf-m-vs{flex-direction:row;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory}.esf-v{flex:0 0 82%;scroll-snap-align:start}}",
    "@media (prefers-reduced-motion: reduce){.esf .aro,.esf .mat,.esf-dicho .mic{animation:none!important}.esf-hoja,.esf-velo,.esf-mesa,.esf-dicho{transition:none!important}}"
  ].join("\n");

  function montar() {
    if (S.montada || !d.body) return; S.montada = true;
    var st = d.createElement("style"); st.id = "sa-esfera-css"; st.textContent = CSS; d.head.appendChild(st);
    S.capa = d.createElement("div"); S.capa.id = "esf-capa"; d.body.appendChild(S.capa);
    S.dicho = d.createElement("p"); S.dicho.className = "esf-dicho"; S.dicho.setAttribute("aria-live", "polite"); d.body.appendChild(S.dicho);
    d.addEventListener("keydown", function (e) { if (e.key === "Escape") { if (S.hoja) cerrarHoja(); else if (S.mesa) cerrarMesa(); } });
    d.addEventListener("visibilitychange", function () { if (!d.hidden) cargar(); });
    w.addEventListener("resize", acomodar);
    if (typeof w.AlmaLatido === "function") w.AlmaLatido(latido, 2000);
    setTimeout(function () { if (ses() && principal()) cargar(); }, 2800);
  }

  w.AlmaEsfera = { montar: montar, nacer: nacer, cargar: cargar, abrirMesa: abrirMesa, simulacro: SIM,
    /* para el banco y las pruebas: pintar una lista como la que da el Hub, sin pedirla */
    pintar: function (L) { recibir(L); },
    /* para el banco y las pruebas: pintar la mesa con una vista como la de sesiones (op ver), sin pedirla */
    pintarMesa: function (vista) { if (S.mesa) { S.mesa.vista = vista; pintarVentanas(); } } };
})(window, document);
