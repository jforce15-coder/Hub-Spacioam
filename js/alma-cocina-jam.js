/* ═══ JAM SESSION EN LA COCINA (Juan, 14-dic-2026; banco: opción C, «nace en la isla» con las escenas por dentro) ═══════
   Cocinar la misma receta en vivo con otras cuentas de Alma. Se graba por defecto y termina en el Moment del plato.
   · Nace en la isla: al empezar una receta (portada o paso 1), la isla ofrece «¿Cocinar esta receta en Jam? Se graba».
     Sin isla en el aparato (Safari, la computadora), el mismo aviso sale en un panel propio arriba (nunca window.confirm).
   · El anfitrión (quien la abre) comparte el enlace él mismo (hoja de compartir o copiar). Alma no invita a nadie.
   · Quien llega con ?jam=CODIGO lee antes «Esta Jam se graba…» y entra solo con «Entrar» (acepto:true en el Hub).
   · El anfitrión marca el paso: los demás lo siguen solos; si uno se va a otro paso, sale «Volver al paso de la Jam».
   · Temporizador para todos (solo el anfitrión lo pone), con su cuenta en la pastilla y en la isla; al llegar a 0, aviso
     y un sonido corto (solo si ya hubo un toque).
   · Al terminar: «Jam terminada · ¿Moment del plato?» y, si hay una canción de Jam Studio guardada en este aparato, se
     sugiere con ella (Juan, 14-dic-2026). «Grabar Moment» abre la Cámara de Alma en Moments (solo dentro de la app).
   · Latido cada 2 s solo con la página a la vista (apps-script/jamcocina.js, caché del script; sin servidores nuevos).
   La Cocina todavía no carga la isla (js/alma-isla.js, solo en el inicio): ahí sale el panel propio, arriba, en su lugar.
   Decisión 123 (docs/decisiones/123-jam-session-cocina.md)
   Check con dobles: .github/cocina-jam.js. */
(function (w, d) {
  "use strict";

  /* ── Reglas puras (también para node: .github/cocina-jam.js) ── */
  var R = {
    LATIDO: 2000, MAX: 6,
    codigoValido: function (c) { return /^[A-HJ-NP-Z]{8}$/.test(String(c || "")); },
    enlace: function (codigo) { return "https://hub.spacioam.com/alma/cocina.html?jam=" + codigo; },
    /* ¿La isla ofrece abrir una Jam? Solo al empezar una receta, sin Jam y si no dijo «Ahora no» en esta receta. */
    sugerirJam: function (s, hayJam, rechazada) {
      if (!s || !s.abierto || hayJam || rechazada) return false;
      return s.pant === 1 || s.pant === "portada";
    },
    restante: function (t, ahora) { return t && t.fin ? Math.max(0, Math.ceil((Number(t.fin) - ahora) / 1000)) : 0; },
    textoRestante: function (s) { s = Math.max(0, Math.round(Number(s) || 0)); var m = Math.floor(s / 60), r = s % 60; return m + ":" + (r < 10 ? "0" : "") + r; },
    lineaIsla: function (jam) { var n = jam && jam.personas ? jam.personas.length : 0; return "● Jam · Grabando · " + n; },
    /* La canción de Jam Studio para el Moment (localStorage 'alma_estudio_v2'): la última escena con nombre o, si no, la
       última pista; null si no hay o si el JSON está roto. */
    cancionJam: function (raw) {
      var o = raw; if (typeof raw === "string") { try { o = JSON.parse(raw); } catch (e) { return null; } }
      if (!o || typeof o !== "object") return null;
      function ultima(l) { if (!Array.isArray(l)) return null; for (var i = l.length - 1; i >= 0; i--) { var n = l[i] && String(l[i].nombre || "").trim(); if (n) return n.slice(0, 40); } return null; }
      return ultima(o.escenas) || ultima(o.pistas) || null;
    },
    /* Dónde va el aviso (w × h) sin tapar nada: el primer lugar libre de arriba abajo, al centro, a la derecha o a la izquierda,
       con 8 px de aire; null si no cabe. s: la zona segura { t, r, b, l }; tapa: los rectángulos { x, y, w, h } que no se tapan. */
    lugarAviso: function (W, H, s, tapa, w, h) {
      var x = [Math.round((W - w) / 2), W - s.r - 12 - w, s.l + 12];
      for (var y = s.t + 10; y + h <= H - s.b - 10; y += 6) for (var i = 0; i < 3; i++) {
        if (x[i] < s.l + 8 || x[i] + w > W - s.r - 8) continue;
        if (!tapa.some(function (q) { return x[i] < q.x + q.w + 8 && x[i] + w + 8 > q.x && y < q.y + q.h + 8 && y + h + 8 > q.y; })) return { x: x[i], y: y };
      }
      return null;
    },
    /* Lo que la llamada de Alma sabe de la Jam (contexto de la Cocina). */
    contexto: function (jam, de) {
      if (!jam || jam.estado !== "viva") return "";
      var n = jam.personas ? jam.personas.length : 0;
      return "Jam session con " + n + (n === 1 ? " persona" : " personas") + ", paso " + jam.paso + (de ? " de " + de : "");
    }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = R;
  if (!w || !d) return;
  w.JamCocinaReglas = R;

  var ISLA_ID = "jam-cocina", NO_KEY = "sa_jam_no_";
  var V = { forma: "", pregunta: null, o: null, jam: null, codigo: "", reloj: null, tic: null, pasoVisto: null, ofrecida: {}, tocado: false, sonoFin: 0, el: null, panel: null, menu: false, s: null };

  function hub(a, x) { return V.o && V.o.hub ? V.o.hub(a, x) : Promise.resolve({ ok: false }); }
  function aviso(t) { try { if (w.Recetario) Recetario.aviso(t); } catch (e) {} }
  function receta() { try { var r = (Recetario.elegida && Recetario.elegida()) || Recetario.RECETA; return (r && r.nombre) || ""; } catch (e) { return ""; } }
  /* La receta con su forma («Hamburguesa en sartén»): la Jam se abre con ella y el invitado la pone, para que el paso 4 sea el mismo. Decisión 265 (docs/decisiones/265-formas-de-hacer-una-receta.md). */
  function conForma() { try { return Recetario.nombre() || receta(); } catch (e) { return receta(); } }
  function nPasos() { try { return Math.max(0, (Recetario.PASOS || []).length - 1); } catch (e) { return 0; } }
  function pantNum(s) { return s && s.abierto ? (typeof s.pant === "number" ? s.pant : s.pant === "portada" ? 0 : null) : null; }
  function rechazada(r) { try { return w.sessionStorage.getItem(NO_KEY + r) === "1"; } catch (e) { return !!V.ofrecida["no:" + r]; } }
  function rechazar(r) { V.ofrecida["no:" + r] = 1; try { w.sessionStorage.setItem(NO_KEY + r, "1"); } catch (e) {} }
  function isla() { try { return w.AlmaIsla && AlmaIsla.activa && AlmaIsla.activa() ? w.AlmaIsla : null; } catch (e) { return null; } }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ── Estilos: oscuros como el Recetario, letra de la Cocina, el durazno de la casa ── */
  function css() {
    if (d.getElementById("cjam-css")) return;
    var st = d.createElement("style"); st.id = "cjam-css";
    st.textContent =
      ".cjam,.cjam-panel{position:fixed;left:50%;transform:translateX(-50%);z-index:60;font:600 14px/1.3 Montserrat,system-ui,sans-serif;color:var(--sa-sobre-oscuro,#fff);background:#12100E;border:1px solid #2E2A26;box-shadow:0 6px 24px rgba(0,0,0,.35)}" +
      ".cjam{top:calc(env(safe-area-inset-top) + 52px);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px;padding:4px 6px 4px 14px;border-radius:26px;max-width:calc(100vw - 24px)}" +
      ".cjam .cj-l{white-space:nowrap;padding-right:4px}.cjam .cj-l i{color:var(--durazno,#E9826A);font-style:normal}" +
      ".cjam .cj-t{font-variant-numeric:tabular-nums;color:var(--durazno,#E9826A);padding:0 4px}" +
      ".cjam button,.cjam-panel button{min-height:44px;min-width:44px;padding:0 12px;border-radius:22px;border:0;font:inherit;color:var(--sa-sobre-oscuro,#fff);background:#2E2A26;cursor:pointer}" +
      ".cjam button.pri,.cjam-panel button.pri{background:var(--durazno,#E9826A);color:#1a1310}" +
      ".cjam .cj-m{display:flex;flex-wrap:wrap;gap:4px;width:100%;justify-content:center;padding:2px 0 4px}" +
      ".cjam-panel{top:calc(env(safe-area-inset-top) + 10px);width:min(420px,calc(100vw - 24px));box-sizing:border-box;border-radius:22px;padding:12px 14px;scroll-margin:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)}" +
      ".cjam-panel b{font-size:13px;color:var(--durazno,#E9826A);margin-bottom:2px}.cjam-panel b:not([hidden]){display:block}.cjam-panel p{margin:0 0 10px;font-weight:500}" +
      ".cjam-panel .cj-b{display:flex;gap:8px;justify-content:flex-end}" +
      "@media (prefers-reduced-motion:no-preference){.cjam,.cjam-panel{animation:cjamEntra .28s cubic-bezier(.22,.61,.36,1)}}" +
      "@keyframes cjamEntra{from{opacity:0;transform:translate(-50%,-8px)}to{opacity:1;transform:translate(-50%,0)}}";
    d.head.appendChild(st);
  }

  /* ── El aviso con botones: en la isla si vive aquí; si no, un panel propio arriba ── */
  function preguntar(x) {
    V.pregunta = x.id; var resp = x.responder;
    x.responder = function (v) { V.pregunta = null; resp(v); };
    var I = isla();
    if (I) {
      var id = I.avisar({ id: x.id, quien: x.quien, texto: x.texto, icono: "vivo", color: "#E9826A", tarjeta: { titulo: x.quien, texto: x.largo || x.texto },
        botones: x.botones.map(function (b, i) { return { texto: b.texto, valor: b.valor, principal: i === 0 }; }), responder: function (v) { x.responder(v); return true; } });
      if (id) return;
    }
    css(); cerrarPanel();
    var p = d.createElement("div"); p.className = "cjam-panel"; p.setAttribute("role", "dialog"); p.setAttribute("aria-live", "polite");
    p.innerHTML = "<b>" + esc(x.quien) + "</b><p>" + esc(x.largo || x.texto) + '</p><div class="cj-b">' +
      x.botones.map(function (b, i) { return '<button type="button" data-v="' + esc(b.valor) + '"' + (i === 0 ? ' class="pri"' : "") + ' aria-label="' + esc(b.texto) + '">' + esc(b.texto) + "</button>"; }).reverse().join("") + "</div>";
    p.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("button"); if (!b) return; cerrarPanel(); x.responder(b.getAttribute("data-v")); });
    d.body.appendChild(p); V.panel = p; acomodar(x); V.acomoda = setInterval(function () { acomodar(x); }, 400);
  }
  /* El aviso busca un lugar donde no tape el título, el texto ni los botones de la pantalla, y donde Alma chica no lo tape a él. Si no
     cabe entero, prueba más angosto y con la frase corta; si ni así, se queda arriba. Ya puesto, solo se mueve si algo le queda debajo
     (Alma se fue a otra esquina, giró el aparato), y una sola vez: mientras Alma va de camino espera a que llegue (1,6 s como mucho).
     Al girar se esconde en esa espera, para no verse a medias fuera de la pantalla. */
  function acomodar(x) {
    var p = V.panel, W = w.innerWidth, H = w.innerHeight, cs = getComputedStyle(p), z = function (k) { return parseFloat(cs.getPropertyValue("scroll-margin-" + k)) || 0; }, s = { t: z("top"), r: z("right"), b: z("bottom"), l: z("left") };
    var tapa = [].filter.call(d.querySelectorAll(".rc h1, .rc h2, .rc h3, .rc .cap, .rc button, .rc .dportada .txt > *, .rc .escenaC .sub > *, .sa-inicio, #joule h1, #joule button"), function (e) {
      var r = e.getBoundingClientRect(), v = r.width > 0 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W && (!e.checkVisibility || e.checkVisibility());
      if (!v) return false;
      var L = d.elementsFromPoint(Math.max(1, Math.min(W - 1, r.left + r.width / 2)), Math.max(1, Math.min(H - 1, r.top + r.height / 2))).filter(function (q) { return !p.contains(q) && !q.closest("#sa-nav-root"); })[0];
      return !!L && (e.contains(L) || L.contains(e));   // lo que otra pantalla tapa no cuenta
    }).map(function (e) { var r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    var a = null, k = null; try { k = SANav.tapada().roca; } catch (e) {}
    var v0 = V.roca, viaja = !!k && !!v0 && Math.hypot(k.x - v0.x, k.y - v0.y) > 4, giro = !!V.lugar && V.lugar !== W + "x" + H; V.roca = k;
    if (k) tapa.push({ x: k.x - k.d / 2, y: k.y - k.d / 2, w: k.d, h: k.d });
    var b = p.getBoundingClientRect();
    if (V.lugar && !giro && !tapa.some(function (q) { return b.left < q.x + q.w && b.right > q.x && b.top < q.y + q.h && b.bottom > q.y; })) { V.espera = 0; return; }
    if (V.lugar && viaja && (V.espera = (V.espera || 0) + 1) <= 4) { if (giro) p.style.visibility = "hidden"; return; }
    V.espera = 0; p.style.visibility = "";
    [x.largo || x.texto, x.texto].some(function (t) {
      p.querySelector("p").textContent = t; p.querySelector("b").hidden = t !== (x.largo || x.texto);   // la frase corta ya dice «Jam»
      return [420, 360, 300, 264].some(function (n) { n = Math.min(n, W - 24); p.style.width = n + "px"; a = R.lugarAviso(W, H, s, tapa, n, p.offsetHeight); return a; });
    });
    V.lugar = W + "x" + H;
    if (!a) { p.querySelector("p").textContent = x.largo || x.texto; p.querySelector("b").hidden = false; p.style.width = p.style.left = p.style.top = ""; return; }
    p.style.left = a.x + p.offsetWidth / 2 + "px"; p.style.top = a.y + "px";
  }
  function cerrarPanel() { clearInterval(V.acomoda); V.lugar = ""; if (V.panel && V.panel.parentNode) V.panel.parentNode.removeChild(V.panel); V.panel = null; }

  /* ── Nace en la isla: al empezar una receta ── */
  function ofrecer(r) {
    V.ofrecida[r] = 1;
    preguntar({ id: "jam-ofrece", quien: "Jam en la Cocina", texto: "¿Cocinar esta receta en Jam? Se graba",
      largo: "¿Cocinar «" + r + "» en Jam con otros? Se graba: quién está, los pasos y los Moments del plato.",
      botones: [{ texto: "Abrir Jam", valor: "si" }, { texto: "Ahora no", valor: "no" }],
      responder: function (v) { if (v === "si") abrir(); else rechazar(r); } });
  }
  function abrir() {
    var s = V.s || (w.Recetario ? Recetario.estado() : null), n = pantNum(s);
    return hub("jamCocinaAbrir", { receta: conForma(), paso: n == null ? 0 : n }).then(function (j) {
      if (j && j.sinSesion) { aviso("Entra a Alma para abrir una Jam"); return; }
      if (!j || !j.ok || !j.jam) { aviso((j && typeof j.error === "string" && j.error.length > 12 && j.error) || "No pude abrir la Jam. Intenta otra vez."); return; }
      V.codigo = j.jam.codigo; V.pasoVisto = j.jam.paso; aplicar(j.jam); latir(); compartir();
    });
  }
  function compartir() {
    if (!V.codigo) return;
    var url = R.enlace(V.codigo);
    var copiar = function () {
      var hecho = function () { aviso("Enlace copiado"); };
      try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url).then(hecho, function () { aviso(url); }); return; } } catch (e) {}
      aviso(url);
    };
    try { if (navigator.share) { navigator.share({ title: "Jam en la Cocina", text: "Cocina conmigo en Alma", url: url }).catch(function (e) { if (!e || e.name !== "AbortError") copiar(); }); return; } } catch (e) {}
    copiar();
  }

  /* ── Llegar con ?jam=CODIGO: antes de entrar, que se graba ── */
  function llegar() {
    var m = /[?&]jam=([^&#]+)/.exec(w.location.search || ""), c = m ? decodeURIComponent(m[1]).toUpperCase() : "";
    if (!c) return;
    var limpiar = function () { try { w.history.replaceState(null, "", w.location.pathname + w.location.hash); } catch (e) {} };
    if (!R.codigoValido(c)) { limpiar(); aviso("Ese enlace de Jam no sirve"); return; }
    var ses = null; try { ses = w.SASesion && SASesion.leer && SASesion.leer(); } catch (e) {}
    if (!ses) { limpiar(); aviso("Entra a Alma para unirte a la Jam"); return; }
    preguntar({ id: "jam-entra", quien: "Jam en la Cocina", texto: "Esta Jam se graba. ¿Entras?",
      largo: "Esta Jam se graba: quién está, los pasos y los Moments del plato.",
      botones: [{ texto: "Entrar", valor: "si" }, { texto: "No entrar", valor: "no" }],
      responder: function (v) {
        limpiar();
        if (v !== "si") return;
        hub("jamCocinaEntrar", { codigo: c, acepto: true }).then(function (j) {
          if (j && j.sinSesion) { aviso("Entra a Alma para unirte a la Jam"); return; }
          if (!j || !j.ok || !j.jam) { aviso(j && j.error === "llena" ? "La Jam está llena (" + R.MAX + ")" : j && j.error === "no_existe" ? "Esa Jam ya terminó" : "No pude entrar a la Jam"); return; }
          V.codigo = c; V.pasoVisto = null; V.ofrecida[receta()] = 1; V.sonoFin = j.jam.temporizador ? j.jam.temporizador.fin : 0; aplicar(j.jam); latir();
        });
      } });
  }

  /* ── Dentro: el latido, solo con la página a la vista ── */
  function latir() {
    clearTimeout(V.reloj); V.reloj = null;
    if (!V.codigo || d.visibilityState !== "visible") return;
    V.reloj = setTimeout(function () {
      hub("jamCocinaLatido", { codigo: V.codigo }).then(function (j) {
        if (!V.codigo) return;
        if (j && j.ok && j.jam) {
          aplicar(j.jam);
          var aqui = pantNum(w.Recetario ? Recetario.estado() : null);
          if (V.jam && V.jam.soyAnfitrion && V.jam.estado === "viva" && aqui != null && aqui !== V.jam.paso) hub("jamCocinaPaso", { codigo: V.codigo, paso: aqui });   // no le llegó: otra vez
        } else if (j && (j.error === "no_existe" || j.error === "fuera")) { aviso("La Jam terminó"); salir(); return; }
        latir();
      });
    }, R.LATIDO);
  }
  function aplicar(jam) {
    var antes = V.jam;
    V.jam = jam;
    /* lo que Alma sabe en la Cocina cambia con la gente y el paso (alma/cocina.html, CocinaCambio) */
    if (!antes || antes.paso !== jam.paso || antes.personas.length !== jam.personas.length || antes.estado !== jam.estado) { try { if (w.CocinaCambio) w.CocinaCambio(); } catch (e) {} }
    if (jam.estado === "fin") { terminada(); return; }
    if (!jam.soyAnfitrion && jam.receta) { try { Recetario.formaDeNombre(jam.receta); } catch (e) {} }
    if (!jam.soyAnfitrion && jam.paso !== V.pasoVisto) {   // el anfitrión cambió el paso: el invitado lo sigue solo
      V.pasoVisto = jam.paso;
      var aqui = pantNum(w.Recetario ? Recetario.estado() : null);
      if (aqui !== jam.paso) { try { Recetario.ir(jam.paso ? String(jam.paso) : "portada"); } catch (e) {} if (jam.paso) aviso("Paso " + jam.paso); }
    }
    pintar(); reloj();
  }
  /* El tic de 1 s solo mientras hay temporizador (la cuenta y el «¡Tiempo!»). */
  function reloj() {
    var t = V.jam && V.jam.temporizador;
    if (!t) { clearInterval(V.tic); V.tic = null; return; }
    if (V.tic) return;
    V.tic = setInterval(function () {
      var tt = V.jam && V.jam.temporizador; if (!tt) { clearInterval(V.tic); V.tic = null; return; }
      var s = R.restante(tt, Date.now());
      if (s <= 0 && V.sonoFin !== tt.fin) { V.sonoFin = tt.fin; aviso("¡Tiempo!"); sonar(); }
      pintar();
      if (s <= 0) { clearInterval(V.tic); V.tic = null; }
    }, 1000);
  }
  function sonar() {
    if (!V.tocado) return;
    try {
      var C = w.AudioContext || w.webkitAudioContext; if (!C) return;
      var ac = V.ac || (V.ac = new C()), o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime;
      o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
      o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + 0.65);
    } catch (e) {}
  }

  /* ── La pastilla de la Jam (y su estado fijo en la isla) ── */
  function pintar() {
    var jam = V.jam; if (!jam || jam.estado !== "viva") return;
    css();
    if (!V.el) {
      V.el = d.createElement("div"); V.el.className = "cjam"; V.el.setAttribute("role", "region"); V.el.setAttribute("aria-label", "Jam en la Cocina");
      V.el.addEventListener("click", tocar); d.body.appendChild(V.el);
    }
    var t = jam.temporizador, seg = t && Date.now() - t.fin < 30000 ? R.restante(t, Date.now()) : -1;   // uno que ya sonó hace 30 s se quita
    var aqui = pantNum(w.Recetario ? Recetario.estado() : null), fuera = !jam.soyAnfitrion && aqui !== jam.paso;
    var manda = jam.soyAnfitrion || jam.personas.length === 1;   // el anfitrión, o el último que queda dentro, la termina
    var tt = seg >= 0 ? "⏱ " + R.textoRestante(seg) : "";
    var h = '<span class="cj-l"><i>●</i> Jam · ' + jam.personas.length + "</span>" +
      (seg >= 0 ? '<span class="cj-t" aria-label="Temporizador para todos"></span>' : "") +
      (fuera ? '<button type="button" class="pri" data-a="volver" aria-label="Volver al paso de la Jam">Volver al paso de la Jam</button>' : "") +
      (jam.soyAnfitrion ? '<button type="button" data-a="compartir" aria-label="Compartir el enlace de la Jam">Compartir</button>' +
        '<button type="button" data-a="menu" aria-label="Temporizador para todos" aria-expanded="' + V.menu + '">⏱ Para todos</button>' : "") +
      (manda ? '<button type="button" data-a="terminar" aria-label="Terminar la Jam">Terminar</button>' : "") +
      (jam.soyAnfitrion && V.menu ? '<div class="cj-m">' + [1, 3, 5, 10, 15].map(function (m) { return '<button type="button" data-a="t" data-m="' + m + '" aria-label="' + m + ' minutos para todos">' + m + " min</button>"; }).join("") +
        (jam.temporizador ? '<button type="button" data-a="t" data-m="0" aria-label="Quitar el temporizador">Quitar</button>' : "") + "</div>" : "");
    if (V.forma !== h) { V.forma = h; V.el.innerHTML = h; }   // los botones solo se rehacen si cambia algo (no cada segundo)
    var ct = V.el.querySelector(".cj-t"); if (ct && ct.textContent !== tt) ct.textContent = tt;
    var I = isla();
    if (I && (!I.estadoDe || !I.estadoDe() || I.estadoDe() === ISLA_ID)) {
      try { I.estado({ id: ISLA_ID, quien: "Jam", icono: "vivo", color: "#E9826A", texto: R.lineaIsla(jam).replace(/^● Jam · /, "") + (seg >= 0 ? " · ⏱ " + R.textoRestante(seg) : "") }); } catch (e) {}
    }
  }
  function tocar(e) {
    var b = e.target.closest && e.target.closest("button"); if (!b || !V.jam) return;
    var a = b.getAttribute("data-a");
    if (a === "volver") { var p = V.jam.paso; try { Recetario.ir(p ? String(p) : "portada"); } catch (x) {} pintar(); }
    else if (a === "compartir") compartir();
    else if (a === "menu") { V.menu = !V.menu; pintar(); }
    else if (a === "t") {
      V.menu = false; pintar();
      hub("jamCocinaTemporizador", { codigo: V.codigo, minutos: Number(b.getAttribute("data-m")) || 0, nombre: "Para todos" }).then(function (j) { if (j && j.ok && j.jam) aplicar(j.jam); else aviso("No pude poner el temporizador"); });
    } else if (a === "terminar") {
      hub("jamCocinaTerminar", { codigo: V.codigo }).then(function (j) { if (j && j.ok && j.jam) aplicar(j.jam); else aviso("No pude terminar la Jam"); });
    }
  }

  /* ── El final: el Moment del plato (con una canción de Jam Studio si hay) ── */
  function terminada() {
    var codigo = V.codigo; salir(); V.ofrecida[receta()] = 1;
    var song = null; try { song = R.cancionJam(w.localStorage.getItem("alma_estudio_v2")); } catch (e) {}
    preguntar({ id: "jam-fin", quien: "Jam terminada", texto: "¿Moment del plato?" + (song ? " Con «" + song.slice(0, 30) + "»" : ""),
      largo: "¿Grabamos el Moment del plato" + (song ? " con «" + song + "» de Jam Studio" : "") + "?",
      botones: [{ texto: "Grabar Moment", valor: "si" }, { texto: "Luego", valor: "no" }],
      responder: function (v) {
        if (v !== "si") return;
        if (codigo) V.o.hub("jamCocinaMoment", { codigo: codigo });
        if (V.o && V.o.nativa) { try { w.webkit.messageHandlers.alma.postMessage({ accion: "camara", tipo: "moments" }); return; } catch (e) {} }
        aviso("Abre la Cámara de Alma en Moments");
      } });
  }
  function salir() {
    clearTimeout(V.reloj); V.reloj = null; clearInterval(V.tic); V.tic = null;
    V.codigo = ""; V.jam = null; V.menu = false;
    if (V.el && V.el.parentNode) V.el.parentNode.removeChild(V.el); V.el = null; V.forma = "";
    try { if (w.AlmaIsla && AlmaIsla.quitar) AlmaIsla.quitar(ISLA_ID); } catch (e) {}
  }

  w.CocinaJam = {
    montar: function (o) {
      V.o = o || {};
      d.addEventListener("pointerdown", function () {
        V.tocado = true;
        try { var C = w.AudioContext || w.webkitAudioContext; if (C && !V.ac) V.ac = new C(); if (V.ac && V.ac.resume) V.ac.resume(); } catch (e) {}   // iOS: el sonido nace de un toque
      }, { once: true, passive: true });
      d.addEventListener("visibilitychange", function () { if (d.visibilityState === "visible") latir(); else { clearTimeout(V.reloj); V.reloj = null; } });
      llegar();
    },
    /* Cada pantalla nueva del Recetario (cambio de Recetario.montar). */
    cambio: function (s) {
      V.s = s || null; if (!V.o) return;
      var jam = V.jam;
      if (jam && jam.estado === "viva") {
        var n = pantNum(s);
        if (jam.soyAnfitrion && n != null && n !== jam.paso) {
          jam.paso = n; pintar();
          hub("jamCocinaPaso", { codigo: V.codigo, paso: n }).then(function (j) { if (j && j.ok && j.jam && V.codigo) aplicar(j.jam); });
        } else pintar();
        return;
      }
      var r = receta();
      if (r && !V.ofrecida[r] && !V.codigo && !V.panel && !V.pregunta && R.sugerirJam(s, false, rechazada(r))) ofrecer(r);
    },
    /* La línea de la Jam para lo que Alma sabe en la Cocina ("" sin Jam). */
    linea: function () { return R.contexto(V.jam, nPasos()); },
    estado: function () { return V.jam; }
  };
})(typeof window !== "undefined" ? window : null, typeof document !== "undefined" ? document : null);
