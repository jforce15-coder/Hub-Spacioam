/* ── Un solo chat con Alma (Juan, 28-dic-2026; Decisión 230) ─────────────────────────────────────────────────────────────
   «Hoy tenemos el chat de voz y tenemos el chat escrito… lo que tenemos que hacer es unificar esos dos.» La pantalla es una
   (js/alma-chatvoz.js: el .san-chat de sa-nav, vestido con las piezas del Chat de voz) y tiene dos estados: voz y texto.
   Este archivo es la puerta para abrirla y la **Caja para mandar**: el cuadro que sube desde abajo para escribir o mandar una
   foto, un video o un documento, con la llamada en curso si la hay.

   API: AlmaChat.abrir({ modo: "voz" | "texto", tema, desde }) → true si la abrió
          modo «voz»: empieza la llamada (o sigue en la que hay). modo «texto»: abre el chat; con una llamada en curso NO cuelga,
          solo deja el cursor en el cuadro. tema: una esfera («Finanzas»), lo mismo que SANav.chat ({ esfera, texto, orbita… }) o un tema de la lista de Chats ({ id, quien, titulo }: js/alma-chat-tema.js).
          desde: quién lo pidió («roca», «chats»…), viaja en el aviso «alma-chat-abierto» { modo, tema, desde }.
        AlmaChat.caja({ pide: "" | "texto" | "foto" | "video" | "documento", pregunta, listo }) → true si subió
          pide vacío: todo. Con pide, solo eso y la pregunta de Alma arriba. listo(r): { tipo, texto, archivo } al mandar, o null
          si la cerró sin mandar. Se niega (false) si la pregunta pide una contraseña, un código o una tarjeta.
        AlmaChat.cerrarCaja() · AlmaChat.oye(texto): lo que dice Alma; si en eso te pide una foto, un video, un documento o que
          escribas algo, la caja sube sola con esa pregunta · AlmaChat.campo(cuadro, form): guarda el borrador · AlmaChat.borrador(tema): cambia al de ese tema · reglas: las puras.

   El archivo va por el camino de siempre (sa-nav adjCargar → ALMA.almaFoto o ALMA.almaArchivo: privado, hasta 8 MB, uno a la
   vez); aquí solo se escoge, se ve antes de mandarlo, se quita y se dice en claro si no subió. De un video, Alma recibe una
   lámina con 9 momentos en orden y su minuto (hecha aquí mismo; el sonido no viaja y la caja lo dice).
   Decisión 230 (docs/decisiones/230-un-solo-chat.md) */
(function (w, d) {
  "use strict";
  if (w.AlmaChat) return;
  var RM = false; try { RM = !!(w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) {}
  var TOPE = 8e6, MOMENTOS = 9, TIPOS = ["texto", "foto", "video", "documento"];

  /* ── Las reglas (puras: las prueba .github/chat-unico.js) ── */
  var llano = function (t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); };
  /* Alma nunca pide esto, ni hablado ni en la caja: contraseñas, claves, códigos ni tarjetas de banco. */
  var PROHIBIDO = /\b(contrasenas?|passwords?|claves?|pin|cvv|cvc|token|codigos? (?:de )?(?:verificacion|seguridad|acceso|sms|que te llego)|tarjetas?(?! de (?:embarque|presentacion))|numeros? de (?:la )?cuenta)\b/;
  /* Lo que Alma le pide A LA PERSONA («mándame», «me mandas», «necesito que me envíes»…), nunca lo que ella ofrece mandar. */
  var PIDE = "(?:(?:manda|envia|pasa|comparte|sube|adjunta|ensena|muestra)(?:me|mela|melo|la|lo)?|(?:mande|envie|pase|comparta|suba|adjunte)(?:me|melo|mela)|me (?:mandas|envias|pasas|compartes|subes|adjuntas|ensenas|muestras)|(?:puedes|podrias) (?:mandar|enviar|pasar|compartir|subir|adjuntar|ensenar|mostrar|tomar)(?:me|mela|melo)?|me (?:puedes|podrias) (?:mandar|enviar|pasar|compartir|subir|adjuntar|ensenar|mostrar)|que me (?:mandes|envies|pases|compartas|subas|adjuntes)|(?:puedes |podrias )?tomar?(?:le|me)?|necesito|me falta)";
  var COSAS = [["foto", "fotos?|imagen|imagenes|captura|pantallazo"], ["video", "videos?"], ["documento", "documentos?|archivos?|pdf|excel|word|factura|contrato"]];
  var RE = COSAS.map(function (c) { return [c[0], new RegExp("(?:^|[\\s¿¡,:;(])" + PIDE + "\\s+(?:[a-z]+\\s+){0,5}?(?:" + c[1] + ")(?![a-z])")]; });
  var RE_TEXTO = /(?:^|[\s¿¡,:;(])(?:escribe(?:me|melo|mela|lo) (?:aqui|abajo|el |la |los |las |tu )|escribelo\b|me (?:lo |la )?escribes\b|(?:puedes|podrias) escribir(?:me|lo|la|melo|mela)\b)/;
  var R = {
    prohibido: function (t) { return PROHIBIDO.test(llano(t)); },
    /* { pide, pregunta } si en lo que dijo Alma te pide algo; null si no (o si es algo que nunca se pide) */
    pideDe: function (texto) {
      var F = String(texto || "").replace(/\[\[[\s\S]*?\]\]/g, " ").split(/(?<=[.!?…])\s+|\n+/);
      for (var i = F.length - 1; i >= 0; i--) {
        var f = F[i].trim(), t = llano(f); if (!t || t.length > 220) continue;
        if (/\bno (?:me|hace falta|necesito|tienes que)\b|\bpor (?:whatsapp|correo|airbnb)\b|\bal correo\b|\b(?:al|a la|a los|a el|para el|para la) (?:huesped|equipo|recepcion|cliente|grupo|socio)/.test(t) || PROHIBIDO.test(t)) continue;
        for (var k = 0; k < RE.length; k++) if (RE[k][1].test(t)) return { pide: RE[k][0], pregunta: f };
        if (RE_TEXTO.test(t)) return { pide: "texto", pregunta: f };
      }
      return null;
    },
    pide: function (x) { x = llano(x).trim(); return TIPOS.indexOf(x) >= 0 ? x : ""; },
    /* ¿sirve este archivo? "" o la razón en claro. que: foto, video o documento; ext: las que lee el Hub */
    sirve: function (que, a, ext) {
      if (!a || !a.size) return "Ese archivo está vacío. Prueba con otro.";
      var mb = "Pesa " + R.peso(a.size) + " y el máximo es 8 MB.";
      if (que === "foto") return /^image\//.test(a.type || "") || /\.(jpe?g|png|heic|webp)$/i.test(a.name || "") ? (a.size > TOPE ? mb : "") : "Eso no es una foto. Escoge otra.";
      if (que === "video") return /^video\//.test(a.type || "") || /\.(mov|mp4|m4v|webm)$/i.test(a.name || "") ? "" : "Eso no es un video. Escoge otro.";
      var x = (/\.[a-z0-9]+$/i.exec(a.name || "") || [""])[0].toLowerCase();
      if (ext && ext.length && ext.indexOf(x) < 0 && !/^audio\//.test(a.type || "")) return "Ese tipo de archivo no lo puedo abrir. Mándame un PDF, Word, Excel, CSV o un audio.";
      return a.size > TOPE ? mb : "";
    },
    peso: function (n) { n = +n || 0; return n >= 1e6 ? (n / 1e6).toFixed(1).replace(".0", "").replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1000)) + " KB"; },
    minuto: function (s) { s = Math.max(0, Math.floor(+s || 0)); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); },
    /* los momentos de un video: al centro de n pedazos iguales (nunca el primer cuadro negro ni el último) */
    momentos: function (dur, n) { var L = []; for (var i = 0; i < n; i++) L.push(Math.round((i + .5) / n * dur * 100) / 100); return L; },
    /* sin texto, lo que se manda con el archivo */
    sinTexto: function (que, pedido) { return pedido ? "Aquí está." : que === "video" ? "Te mando un video." : que === "documento" ? "Te mando un documento." : "Te mando una foto."; },
    /* ¿se cierra al soltarla? pasó un tercio de su alto, o iba rápido hacia abajo (px por ms) */
    suelta: function (dy, alto, vel) { return dy > alto / 3 || (dy > 24 && vel > .6); }
  };

  /* ── Abrir la pantalla ── */
  function nav() { return w.SANav || {}; }
  function voz() { return w.AlmaChatVoz || null; }
  function enVoz() { var v = voz(); return !!(v && v.estado().llamada); }
  function campoChat() { return d.querySelector("#sa-nav-root .san-chat .san-in"); }
  function abrir(o) {
    o = o || {}; var modo = o.modo === "voz" ? "voz" : "texto", ok = false, v = voz(), abierta = !!(v && v.activo());
    if (S.on) cerrar();
    if (o.tema && o.tema.id && w.AlmaChatTema) { ok = w.AlmaChatTema.abrir(o); if (ok) avisa(o, modo); return ok; }   // un tema de la lista de Chats
    try {
      if (modo === "voz") ok = enVoz() ? true : abierta && v ? v.aVoz() : !!(nav().alma && nav().alma());
      else if (enVoz() && abierta && !o.tema) { ok = true; enfocar(); }
      else ok = !!(nav().chat && nav().chat(typeof o.tema === "string" ? { esfera: o.tema } : o.tema || {}));
    } catch (e) { ok = false; }
    if (ok) avisa(o, modo);
    return ok;
  }
  function avisa(o, modo) { try { w.dispatchEvent(new CustomEvent("alma-chat-abierto", { detail: { modo: modo, tema: o.tema || "", desde: o.desde || "" } })); } catch (e) {} }
  function enfocar() { var c = campoChat(); if (c) try { c.focus(); } catch (e) {} }

  /* ── El borrador: lo que escribiste y no mandaste sigue ahí si cierras el chat o la app (por persona, en este aparato) ── */
  function clave() { var p = null; try { p = w.SASesion && w.SASesion.perfilRapido ? w.SASesion.perfilRapido() : null; } catch (e) {} return "sa_borradores:chat:" + String((p && p.email) || "yo").toLowerCase() + (temaB ? ":" + temaB : ""); }
  var temaB = "";
  /* Cada tema tiene su borrador: al entrar se guarda el de antes y sale el suyo. */
  function borrador(id) { var c = campoChat(); if (c) guarda(c.value); temaB = String(id || ""); var t = ""; try { t = guardado(); } catch (e) {} if (c) poner(c, t); }
  function guarda(t) { try { if (String(t || "").trim() && !secreto(t)) localStorage.setItem(clave(), JSON.stringify({ t: String(t).slice(0, 4000), ts: Date.now() })); else localStorage.removeItem(clave()); } catch (e) {} }
  /* Dura 14 días y nunca guarda lo que parece una llave o una contraseña. */
  function guardado() { var k = clave(), s = localStorage.getItem(k); if (!s) return ""; var o = null; try { o = JSON.parse(s); } catch (e) {} if (o && o.t && Date.now() - Number(o.ts || 0) < 12096e5) return String(o.t); localStorage.removeItem(k); return ""; }
  function secreto(t) { t = String(t || "").replace(/https?:\/\/\S+/g, ""); return /(contrase[ñn]a|password|clave|pin|cvv|token|llave)\s*(es|:|=)\s*\S/i.test(t) || /(?=[\w\-]*\d)(?=[\w\-]*[A-Za-z])[\w\-]{24,}/.test(t); }
  function campo(c, f) {
    if (!c || c._borrador) return; c._borrador = true;
    var t = ""; try { t = guardado(); } catch (e) {}
    if (t && !c.value) poner(c, t);
    c.addEventListener("input", function () { guarda(c.value); });
    if (f) f.addEventListener("submit", function () { setTimeout(function () { guarda(c.value); }, 0); });
  }
  function poner(c, t) { c.value = t; c.dispatchEvent(new Event("input", { bubbles: true })); }

  /* ── La Caja para mandar ── */
  var S = { on: false, el: null, o: {}, pide: "", arch: null, espera: false, mo: null, foco: null, t: 0 };
  var IC = {
    foto: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="M20.5 15.5l-5-5-9 9"/>',
    video: '<rect x="3" y="6" width="12.5" height="12" rx="2.5"/><path d="M15.5 10.5l5-3v9l-5-3"/>',
    documento: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    plantilla: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  function svg(k) {
    if (k === "nota") { var m = d.querySelector("#sa-nav-root .cv-pil .cv-mic svg"); return m ? m.outerHTML : ""; }   // el micrófono es uno: el de la píldora
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + "</svg>";
  }
  function css() {
    if (d.getElementById("acj-css")) return;
    var p = (w.AlmaPiensa && w.AlmaPiensa.piel) || { claro: "background:#FAF8F6" }, st = d.createElement("style"); st.id = "acj-css";
    st.textContent = [
      ".acj{position:absolute;left:0;right:0;bottom:0;z-index:31;display:flex;justify-content:center;padding:0 10px calc(env(safe-area-inset-bottom,0px) + var(--acj-tecl,0px) + 10px);pointer-events:none;font-family:Montserrat,system-ui,sans-serif;visibility:hidden;transition:visibility 0s linear .4s}",
      ".acj.on{visibility:visible;transition:none}",
      ".acj-c{pointer-events:auto;box-sizing:border-box;width:100%;max-width:600px;max-height:calc(100vh - var(--acj-tecl,0px) - 72px);overflow-y:auto;overscroll-behavior:contain;border-radius:28px;padding:0 14px 14px;color:#3E3F3F;" + p.claro + ";box-shadow:0 24px 60px -24px rgba(40,25,25,.6),inset 0 0 0 .5px rgba(255,255,255,.8);transform:translateY(calc(100% + 40px));transition:transform .36s cubic-bezier(.4,0,.7,.4)}",
      ".acj.on .acj-c{transform:translateY(var(--acj-dy,0px));transition:transform .52s cubic-bezier(.22,1.12,.36,1)}.acj.arrastra .acj-c{transition:none}",
      ".acj-h{display:flex;align-items:flex-start;gap:8px;padding:18px 0 10px 4px;position:relative;touch-action:none;cursor:grab}.acj-h::before{content:'';position:absolute;left:50%;top:7px;width:38px;height:4px;margin-left:-19px;border-radius:2px;background:rgba(62,63,63,.24)}",
      ".acj-q{flex:1;min-width:0;margin:0;padding:10px 0 0;font:600 16px/1.35 Montserrat,system-ui,sans-serif;overflow-wrap:anywhere}",
      ".acj-x{flex:none;width:44px;height:44px;border:0;padding:0;border-radius:50%;display:grid;place-items:center;background:none;color:#6F6867;cursor:pointer}",
      ".acj svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.acj-x svg{width:18px;height:18px}",
      ".acj-t[hidden]{display:none!important}.acj-t{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin-bottom:10px}.acj-t button{grid-column:span 2;min-width:0;min-height:68px;border:0;border-radius:20px;padding:10px 2px 9px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:rgba(255,255,255,.72);color:#4A4746;font:600 11.5px/1.15 Montserrat,system-ui,sans-serif;cursor:pointer;box-shadow:inset 0 0 0 .5px rgba(62,63,63,.12);transition:transform .3s cubic-bezier(.3,1.4,.5,1)}",
      ".acj-t button:active{transform:scale(.95)}.acj-t svg{color:#B4452A}.acj-t span{max-width:100%;overflow-wrap:anywhere;text-align:center}",
      /* foto, video y documento, grandes; la nota de voz y las plantillas, debajo y más bajas */
      ".acj-t button[data-t=nota],.acj-t button[data-t=plantilla]{grid-column:span 3;min-height:44px;flex-direction:row;padding:4px 10px;font-size:12.5px}.acj-t button[data-t=plantilla]:nth-child(4){grid-column:span 6}.acj-t button[data-t=nota] svg,.acj-t button[data-t=plantilla] svg{width:18px;height:18px}",
      ".acj.pide .acj-t button{grid-column:span 6;min-height:56px;flex-direction:row;gap:10px;font-size:15px}",
      ".acj-v{display:flex;align-items:center;gap:12px;margin-bottom:10px;padding:8px;border-radius:20px;background:rgba(255,255,255,.72);box-shadow:inset 0 0 0 .5px rgba(62,63,63,.12)}.acj-v[hidden]{display:none}",
      ".acj-m{flex:none;width:84px;height:84px;border-radius:14px;display:grid;place-items:center;background:#EFEBE7 center/cover no-repeat;color:#B4452A}.acj-v.doc .acj-m{width:52px;height:52px}",
      ".acj-d{flex:1;min-width:0}.acj-d b{display:block;font:600 14px/1.3 Montserrat,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.acj-d small{display:block;margin-top:3px;font:500 12.5px/1.35 Montserrat,system-ui,sans-serif;color:#6F6867}",
      ".acj-v.mal small{color:#A53A22}.acj-otra{margin-top:6px;border:0;border-radius:16px;min-height:44px;padding:0 14px;background:#3E3F3F;color:#FFFDFB;font:600 13px Montserrat,system-ui,sans-serif;cursor:pointer}.acj-otra[hidden]{display:none}",
      ".acj-v.sube .acj-m{position:relative}.acj-v.sube .acj-m::after{content:'';position:absolute;inset:0;margin:auto;width:26px;height:26px;border-radius:50%;border:2.5px solid #E9826A;border-right-color:transparent;animation:acj-gira .9s linear infinite}",
      "@keyframes acj-gira{to{transform:rotate(360deg)}}",
      ".acj-p{display:flex;align-items:flex-end;gap:4px;margin:0;min-height:52px;padding:4px 5px 4px 14px;box-sizing:border-box;border-radius:26px;background:rgba(255,255,255,.92);box-shadow:inset 0 0 0 .5px rgba(62,63,63,.14)}",
      ".acj-p textarea{flex:1;min-width:0;height:42px;max-height:124px;margin:0;border:0;outline:0;background:none;padding:11px 0;box-sizing:border-box;resize:none;font:500 16px/20px Montserrat,system-ui,sans-serif;color:#3E3F3F;-webkit-appearance:none;appearance:none}.acj-p textarea::placeholder{color:#77716E}",
      ".acj-p .sa-env{display:grid;margin:1px 0}",
      ".acj-c{outline:0}.acj .cv-tacha{display:none}html.acj-on #sa-nav-root .san-chat .san-adj{visibility:hidden}.acj button:focus-visible{outline:2px solid #B4452A;outline-offset:2px}.acj-p:focus-within{box-shadow:inset 0 0 0 1.5px #E9826A}",
      "@media (prefers-reduced-motion:reduce){.acj .acj-c,.acj.on .acj-c{transition:opacity .2s ease;transform:none}.acj:not(.on) .acj-c{opacity:0}.acj-v.sube .acj-m::after{animation-duration:2.4s}.acj-t button{transition:none}}"
    ].join("\n");
    (d.head || d.documentElement).appendChild(st);
  }
  function q(s) { return S.el.querySelector(s); }
  function construir(ov) {
    if (S.el) { if (S.el.parentNode !== ov) ov.appendChild(S.el); return; }
    css(); var r = S.el = d.createElement("div"); r.className = "acj"; r.setAttribute("role", "dialog"); r.setAttribute("aria-label", "Mandarle algo a Alma");
    r.innerHTML = '<div class="acj-c" tabindex="-1"><div class="acj-h"><p class="acj-q" id="acj-q"></p><button type="button" class="acj-x" aria-label="Cerrar">' + svg("x") + "</button></div>" +
      '<div class="acj-v" hidden aria-live="polite"><div class="acj-m" role="img"></div><div class="acj-d"><b></b><small></small><button type="button" class="acj-otra" hidden>Intentar otra vez</button></div><button type="button" class="acj-x acj-quitar" aria-label="Quitar">' + svg("x") + "</button></div>" +
      '<div class="acj-t"></div>' +
      '<form class="acj-p" autocomplete="off"><textarea rows="1" aria-label="Mensaje para Alma" enterkeyhint="enter"></textarea>' +
      (w.SAPiezas && w.SAPiezas.enviarHTML ? w.SAPiezas.enviarHTML("acj-env", false) : '<button type="submit" class="sa-env acj-env" aria-label="Enviar" aria-disabled="true">↑</button>') + "</form>" +
      '<input type="file" hidden></div>';
    ov.appendChild(r);
    var ta = q("textarea"), arch = q("input[type=file]");
    /* sus toques son suyos: ni la roca ni los gestos de la pantalla completa los ven */
    ["pointerdown", "pointermove", "pointerup", "touchstart", "touchmove", "touchend", "click", "wheel"].forEach(function (n) { r.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
    q(".acj-h .acj-x").addEventListener("click", cerrar);
    q(".acj-quitar").addEventListener("click", function () { quitar(); });
    q(".acj-otra").addEventListener("click", function () { var a = S.arch; if (a && a.file) escogido(a.file, a.tipo); });
    q(".acj-p").addEventListener("submit", function (e) { e.preventDefault(); enviar(); });
    ta.addEventListener("input", function () { alto(); if (!S.pide) { var c = campoChat(); if (c) poner(c, ta.value); } botones(); });
    r.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); cerrar(); } });
    arch.addEventListener("change", function () { var f = arch.files && arch.files[0], t = arch._tipo; arch.value = ""; if (f) escogido(f, t); });
    arrastre(q(".acj-h")); if (w.ResizeObserver) new ResizeObserver(avisaAlto).observe(q(".acj-c"));
    if (w.visualViewport) ["resize", "scroll"].forEach(function (n) { w.visualViewport.addEventListener(n, teclado); });
  }
  /* Alma a pantalla completa (Decisión 227): se le dice cuánto mide la caja y sus ojos suben. */
  function avisaAlto() { var X = w.AlmaExpandida; if (X && X.caja) try { X.caja(S.on ? q(".acj-c").offsetHeight + (parseFloat(getComputedStyle(S.el).paddingBottom) || 0) : 0); } catch (e) {} }
  function teclado() { var v = w.visualViewport; if (v && S.el) S.el.style.setProperty("--acj-tecl", Math.max(0, Math.round(w.innerHeight - v.height - (v.offsetTop || 0))) + "px"); avisaAlto(); }
  function alto() { var t = q("textarea"); t.style.height = "42px"; t.style.height = Math.min(124, t.scrollHeight) + "px"; }
  /* Sigue el dedo 1 a 1; pasado un tercio (o rápido) se va; si no, vuelve a su lugar. */
  function arrastre(h) {
    var y0 = null, ult = [], c = q(".acj-c");
    h.addEventListener("pointerdown", function (e) { if (e.target.closest && e.target.closest("button")) return; y0 = e.clientY; ult = [[e.timeStamp, y0]]; S.el.classList.add("arrastra"); try { h.setPointerCapture(e.pointerId); } catch (x) {} });
    h.addEventListener("pointermove", function (e) { if (y0 == null) return; ult.push([e.timeStamp, e.clientY]); ult = ult.slice(-5); S.el.style.setProperty("--acj-dy", Math.max(0, e.clientY - y0) + "px"); });
    var fin = function (e) {
      if (y0 == null) return; var dy = e.clientY - y0, a = ult[0], b = ult[ult.length - 1], v = b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0; y0 = null;
      S.el.classList.remove("arrastra"); if (e.type === "pointerup" && R.suelta(dy, c.offsetHeight, v)) cerrar(); S.el.style.removeProperty("--acj-dy");
    };
    h.addEventListener("pointerup", fin); h.addEventListener("pointercancel", fin);
  }
  function fila() {
    var t = q(".acj-t"), chat = !!(voz() && voz().activo()), L = S.pide === "texto" ? [] : S.pide ? [S.pide] : ["foto", "video", "documento"];
    if (!S.pide && chat && !enVoz()) L.push("nota"); if (!S.pide && chat) L.push("plantilla");
    var N = { foto: S.pide ? "Escoger o tomar la foto" : "Foto", video: S.pide ? "Escoger o grabar el video" : "Video", documento: S.pide ? "Escoger el documento" : "Documento", nota: "Nota de voz", plantilla: "Plantillas" };
    t.innerHTML = ""; t.hidden = !L.length;
    L.forEach(function (k) {
      var b = d.createElement("button"); b.type = "button"; b.setAttribute("data-t", k); b.innerHTML = svg(k) + "<span></span>"; b.lastChild.textContent = N[k];
      b.onclick = function () {
        if (k === "nota") { cerrar(); voz().notaDeVoz(); return; }
        if (k === "plantilla") { cerrar(); if (nav().chatAccion) nav().chatAccion("mas", d.querySelector("#sa-nav-root .cv-pil .cv-img")); return; }
        var i = q("input[type=file]"); i._tipo = k; i.accept = k === "foto" ? "image/*" : k === "video" ? "video/*" : (docIn() && docIn().accept) || ".pdf,.docx,.xlsx,.csv,.txt"; i.click();
      };
      t.appendChild(b);
    });
  }
  function docIn() { return d.querySelector("#sa-nav-root .san-chat .san-doc"); }
  function adj() { return d.querySelector("#sa-nav-root .san-chat .san-adj"); }
  /* Lo cargado: el estado lo dice la barra de adjuntos de sa-nav (una sola verdad); aquí se ve en grande. */
  function mirar() {
    var a = adj(), m = S.arch;
    if (a && a.hidden && m && m.cargado) S.arch = m = null;   // sa-nav ya lo quitó o ya lo mandó
    if (a && !a.hidden) {
      if (!m) { m = S.arch = { tipo: /url\(/.test((a.querySelector(".ic") || { style: {} }).style.backgroundImage || "") ? "foto" : "documento", nombre: (a.querySelector("b") || {}).textContent || "Archivo", url: "" }; m.img = a.querySelector(".ic").style.backgroundImage; }
      m.cargado = true; m.estado = a.classList.contains("mal") ? "mal" : a.classList.contains("listo") ? "listo" : "sube"; m.error = m.estado === "mal" ? (a.querySelector("small") || {}).textContent : "";
    }
    verArch();
    if (S.espera && m && m.estado === "listo") { S.espera = false; manda(); }
    if (S.espera && (!m || m.estado === "mal")) { S.espera = false; botones(); }
  }
  function verArch() {
    var v = q(".acj-v"), a = S.arch; v.hidden = !a; q(".acj-t").hidden = !!a || S.pide === "texto"; botones(); if (!a) return;
    v.className = "acj-v" + (a.tipo === "documento" ? " doc" : "") + (a.estado === "mal" ? " mal" : a.estado === "sube" ? " sube" : "");
    var m = q(".acj-m"), img = a.img || (a.url ? 'url("' + a.url + '")' : ""); m.style.backgroundImage = img; m.innerHTML = img ? "" : svg(a.tipo === "documento" ? "documento" : a.tipo); m.setAttribute("aria-label", a.tipo === "documento" ? "Documento" : "Vista previa");
    q(".acj-d b").textContent = a.nombre; q(".acj-otra").hidden = !(a.estado === "mal" && a.file && a.puede);
    q(".acj-d small").textContent = a.estado === "mal" ? a.error : a.estado === "sube" ? (S.espera ? "Subiendo… se manda en cuanto termine" : a.tipo === "video" && !a.cargado ? "Preparando el video…" : "Subiendo…") :
      a.tipo === "video" ? "Alma verá " + MOMENTOS + " momentos, sin el sonido" : "Listo para mandar" + (a.tam ? " · " + R.peso(a.tam) : "");
  }
  function botones() {
    if (!S.el) return; var a = S.arch, si = !S.espera && (!!q("textarea").value.trim() || !!a) && !(a && a.estado === "mal");
    q(".acj-env").setAttribute("aria-disabled", si ? "false" : "true");
  }
  function mal(tipo, f, texto, puede) { S.arch = { tipo: tipo, nombre: f.name || "Archivo", tam: f.size, file: f, estado: "mal", error: texto, puede: !!puede, url: "" }; verArch(); }
  function escogido(f, tipo) {
    if (!S.on) return; quitar(true);
    var ext = String((docIn() || {}).accept || "").split(",").map(function (x) { return x.trim().toLowerCase(); }).filter(function (x) { return x[0] === "."; });
    var no = R.sirve(tipo, f, ext); if (no) { mal(tipo, f, no); return; }
    if (w.navigator && w.navigator.onLine === false) { mal(tipo, f, "No hay internet. Cuando vuelva, toca «Intentar otra vez».", true); return; }
    var a = S.arch = { tipo: tipo, nombre: f.name || (tipo === "foto" ? "Foto" : "Archivo"), tam: f.size, file: f, estado: "sube", puede: true, url: tipo === "foto" ? URL.createObjectURL(f) : "" }; verArch();
    if (tipo !== "video") { cargar(f, tipo); return; }
    lamina(f).then(function (x) { if (S.arch !== a) return; a.url = x.url; cargar(x.archivo, "foto"); verArch(); },
      function () { if (S.arch === a) mal(tipo, f, "No pude abrir ese video. Prueba con otro o mándame una foto."); });
  }
  /* al camino de siempre: el archivo entra por la misma puerta que el «+» del chat (sa-nav adjCargar), sin abrir otra pantalla */
  function cargar(f, tipo) {
    var i = d.querySelector("#sa-nav-root .san-chat " + (tipo === "foto" ? ".san-file" : ".san-doc"));
    try { var x = new DataTransfer(); x.items.add(f); i.files = x.files; i.dispatchEvent(new Event("change")); } catch (e) { if (S.arch) mal(S.arch.tipo, f, "Este aparato no me deja subirlo desde aquí."); return; }
    var m = S.arch; setTimeout(function () { var a = adj(); if (m && S.arch === m && !m.cargado && (!a || a.hidden)) mal(m.tipo, m.file, "No lo pude subir. Intenta de nuevo.", true); }, 400);
  }
  function quitar(callado) {
    var a = adj(), x = a && !a.hidden && a.querySelector(".x"), m = S.arch; S.arch = null; S.espera = false;
    if (x) x.click(); if (m && m.url && m.url.indexOf("blob:") === 0) try { URL.revokeObjectURL(m.url); } catch (e) {}
    if (!callado) { verArch(); fila(); var b = q(".acj-t button"); if (b) b.focus(); }
  }
  /* Un video en una lámina: 9 momentos en orden, cada uno con su minuto (como «Ver video»). Se hace en el aparato. */
  function lamina(f) {
    return new Promise(function (ok, no) {
      var v = d.createElement("video"), u = URL.createObjectURL(f), fin = false, t = setTimeout(function () { sale(no); }, 30000);
      function sale(fn, x) { if (fin) return; fin = true; clearTimeout(t); try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} URL.revokeObjectURL(u); fn(x); }
      v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto"; v.onerror = function () { sale(no); };
      v.onloadeddata = function () {
        v.onloadeddata = null; var D = v.duration, W = v.videoWidth, H = v.videoHeight; if (!W || !H || !isFinite(D) || D <= 0) { sale(no); return; }
        var k = 420 / Math.max(W, H), cw = Math.round(W * k), ch = Math.round(H * k), c = d.createElement("canvas"), g = c.getContext("2d"), T = R.momentos(D, MOMENTOS), i = 0;
        c.width = cw * 3 + 8; c.height = ch * 3 + 8 + 34; g.fillStyle = "#222"; g.fillRect(0, 0, c.width, c.height);
        g.fillStyle = "#fff"; g.font = "600 17px system-ui,sans-serif"; g.fillText("Video de " + R.minuto(D) + ": " + MOMENTOS + " momentos en orden", 8, 23, c.width - 16);
        var pinta = function () {
          var x = (i % 3) * (cw + 4), y = 34 + Math.floor(i / 3) * (ch + 4); g.drawImage(v, x, y, cw, ch);
          g.fillStyle = "rgba(0,0,0,.65)"; g.fillRect(x, y, 52, 24); g.fillStyle = "#fff"; g.font = "600 15px system-ui,sans-serif"; g.fillText(R.minuto(T[i]), x + 8, y + 17);
          if (++i < T.length) { v.currentTime = T[i]; return; }
          v.onseeked = null; c.toBlob(function (b) { if (!b) { sale(no); return; } sale(ok, { archivo: new File([b], "video.jpg", { type: "image/jpeg" }), url: c.toDataURL("image/jpeg", .7) }); }, "image/jpeg", .85);
        };
        v.onseeked = function () { if (!fin) try { pinta(); } catch (e) { sale(no); } };
        var p = v.play(); Promise.resolve(p).catch(function () {}).then(function () { v.pause(); v.currentTime = T[0]; });   // el iPhone no pinta un video que nunca corrió
      };
      v.src = u; v.load();
    });
  }

  function caja(o) {
    o = o || {}; var ov = d.querySelector("#sa-nav-root .san-ov"), pide = R.pide(o.pide);
    if (!ov || !campoChat() || (o.pregunta && R.prohibido(o.pregunta))) return false;
    if (S.on) { fin(null); } construir(ov);
    S.o = o; S.pide = pide; S.espera = false; S.on = true; S.foco = d.activeElement;
    q(".acj-q").textContent = String(o.pregunta || "").slice(0, 240) || (pide ? { texto: "Escríbele a Alma", foto: "Mándale una foto a Alma", video: "Mándale un video a Alma", documento: "Mándale un documento a Alma" }[pide] : "¿Qué le mandas a Alma?");
    S.el.setAttribute("aria-label", q(".acj-q").textContent); S.el.classList.toggle("pide", !!pide);
    var ta = q("textarea"); ta.value = pide ? "" : campoChat().value; ta.placeholder = pide && pide !== "texto" ? "Agrega algo, si quieres…" : "Mensaje…";
    S.arch = null; fila(); mirar(); alto(); teclado();
    if (S.mo) S.mo.disconnect(); S.mo = new MutationObserver(mirar); if (adj()) S.mo.observe(adj(), { attributes: true, childList: true, subtree: true, characterData: true });
    void S.el.offsetHeight; S.el.classList.add("on"); d.documentElement.classList.add("acj-on");
    /* para escribir, el cursor queda listo; para lo demás, el teclado no sale hasta que lo pidas */
    setTimeout(function () { if (S.on) try { (pide === "texto" ? ta : q(".acj-c")).focus({ preventScroll: true }); } catch (e) {} }, RM ? 0 : 80);
    return true;
  }
  function fin(r) { var f = S.o.listo; S.o = {}; if (typeof f === "function") try { f(r); } catch (e) { console.error(e); } }
  function baja() {
    S.on = false; avisaAlto(); if (S.mo) { S.mo.disconnect(); S.mo = null; }
    var a = d.activeElement; if (a && S.el.contains(a)) a.blur();
    S.el.classList.remove("on"); d.documentElement.classList.remove("acj-on");
    if (S.foco && S.foco.isConnected && S.foco !== d.body && !/^(TEXTAREA|INPUT)$/.test(S.foco.tagName)) try { S.foco.focus({ preventScroll: true }); } catch (e) {} S.foco = null;
  }
  /* Cerrar sin mandar: el texto se queda en el cuadro del chat y el archivo cargado, en su barra. Nada se pierde. */
  function cerrar() { if (!S.on) return false; S.espera = false; if (S.arch && S.arch.estado === "mal") quitar(true); baja(); fin(null); return true; }
  function enviar() {
    var a = S.arch; if (!S.on || S.espera || (!a && !q("textarea").value.trim())) return;
    if (a && a.estado === "mal") return;
    if (a && a.estado === "sube") { S.espera = true; verArch(); return; }   // sale sola en cuanto suba; si no sube, lo dice aquí
    manda();
  }
  function manda() {
    var a = S.arch, t = q("textarea").value.trim() || R.sinTexto(a && a.tipo, !!S.pide), c = campoChat(), antes = S.pide ? c.value : "", v = voz();
    var ir = function () {
      poner(c, t); c.form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); if (antes) poner(c, antes);
      c.blur();   // el teclado no sale solo después de mandar
    };
    var r = { tipo: a ? a.tipo : "texto", texto: t, archivo: a ? { nombre: a.nombre } : null };
    if (S.mo) { S.mo.disconnect(); S.mo = null; } S.arch = null; q("textarea").value = ""; baja();
    /* sin llamada y sin el chat a la vista (desde el inicio), primero se abre el chat para que veas la respuesta */
    if (!enVoz() && !(v && v.activo())) { abrir({ modo: "texto", desde: "caja" }); setTimeout(ir, 120); } else ir();
    fin(r);
  }
  /* Lo que Alma acaba de decir (en voz o por escrito). Si te pide algo, la caja sube con su pregunta; en texto, para escribir
     ya está el cuadro. Con algo a medio escribir o a medio mandar no se mete: la pregunta queda en el hilo. */
  function oye(t) {
    var x = R.pideDe(t); if (!x || S.on || d.hidden || (x.pide === "texto" && !enVoz())) return false;
    var c = campoChat(), a = adj(); if (!c || c.value.trim() || (a && !a.hidden)) return false;
    return caja({ pide: x.pide, pregunta: x.pregunta });
  }

  w.AlmaChat = { abrir: abrir, caja: caja, cerrarCaja: cerrar, oye: oye, campo: campo, borrador: borrador, reglas: R,
    estado: function () { return { caja: S.on, pide: S.pide, archivo: S.arch ? { tipo: S.arch.tipo, estado: S.arch.estado } : null, espera: S.espera }; } };
})(window, document);
