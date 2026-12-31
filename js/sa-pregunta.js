/* ── Pregúntame: la barra para preguntar en cualquier pantalla (Juan, 8-dic-2026) ─────────────────────────────────────
   Juan, 8-dic-2026, en «Lo que pienso»: «me gusta eso que dice “pregúntame lo que quieras”, y esos 3 botones que están
   abajo [micrófono, campo, Enviar] me parecen ideales… los deberíamos de usar en otras pantallas cada vez que se pueda».
   Una sola pieza, para que cada pantalla no arme la suya: la etiqueta, el micrófono (dicta: graba hasta que lo tocas otra
   vez y lo pasa a texto con el Hub, ALMA.dictar, como las notas de voz), el campo y Enviar (apagado mientras esté vacío).

     var p = SAPregunta.montar(contenedor, { alEnviar: function (texto) {…}, etiqueta, placeholder, alGrabar });
     p.foco()            pone el cursor en el campo (sin mover la página)
     p.etiqueta(t)       cambia la etiqueta (sin t, vuelve a la de siempre)
     p.parar()           corta una grabación en curso (al cerrar la pantalla)
     p.el                el elemento (.sap)

   alGrabar: se llama al empezar a grabar (p. ej. para callar la voz). Lo dictado se manda solo, como si lo escribieras.
   El campo va en 16 px: con menos, el iPhone agranda la página al tocarlo y todo se sale por la derecha (pasó en Lo que
   pienso, 8-dic-2026). Los colores son de las pantallas de vidrio de Alma; otra pantalla los cambia con --sap-etq,
   --sap-campo, --sap-tinta, --sap-boton y --sap-acento. Con reducir movimiento, el micrófono no late.
   La lista de pantallas que la usan está en docs/GLOSARIO.md («Pregúntame»). */
(function (w, d) {
  "use strict";
  var ETIQUETA = "Pregúntame lo que quieras de esto";
  var CSS = [
    ".sap{display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;box-sizing:border-box}",
    ".sap-etq{min-height:1.25em;text-align:center;font:600 10px/1.25 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;color:var(--sap-etq,rgba(255,253,251,.82))}",
    ".sap-fila{display:flex;gap:10px;align-items:center;width:100%;max-width:520px}",
    ".sap-mic{flex:none;width:50px;height:50px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:var(--sap-tinta,#3E3F3F);background:var(--sap-campo,rgba(250,248,246,.95));-webkit-tap-highlight-color:transparent}",
    ".sap-mic.rec{color:#FFFDFB;background:var(--sap-acento,#E9826A);animation:sap-oye 1.6s ease-out infinite}",
    "@keyframes sap-oye{0%{box-shadow:0 0 0 0 rgba(233,130,106,.5)}100%{box-shadow:0 0 0 16px rgba(233,130,106,0)}}",
    ".sap-campo{flex:1;min-width:0;min-height:50px;box-sizing:border-box;margin:0;border:0;border-radius:25px;padding:0 18px;font:500 16px Montserrat,system-ui,sans-serif;color:var(--sap-tinta,#3E3F3F);background:var(--sap-campo,rgba(250,248,246,.95));-webkit-appearance:none;appearance:none}",
    ".sap-campo::placeholder{color:#8D8784}.sap-campo:focus{outline:2px solid var(--sap-acento,#E9826A);outline-offset:1px}",
    ".sap-env{flex:none;min-height:50px;border:0;border-radius:25px;padding:0 18px;font:600 14px Montserrat,system-ui,sans-serif;color:#FFFDFB;background:var(--sap-boton,#3E3F3F);cursor:pointer;transition:opacity .2s ease}",
    ".sap-env[disabled]{opacity:.45;cursor:default}",
    ".sap-mic:active,.sap-env:not([disabled]):active{scale:.95}",
    ".sap-mic:focus-visible,.sap-env:focus-visible{outline:2px solid var(--sap-acento,#E9826A);outline-offset:2px}",
    "@media (prefers-reduced-motion:reduce){.sap-mic.rec{animation:none}}"
  ].join("\n");
  var MIC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  /* El micrófono solo, sin la barra (lo usa montar y Entretenimiento, js/alma-estantes.js): tocar empieza a grabar, tocar otra
     vez termina y lo pasa a texto con el Hub (ALMA.dictar). o.etiqueta(t) dice qué pasa (sin t, lo de siempre), o.texto(t)
     recibe lo dictado, o.grabando(si) cambia el botón, o.alGrabar() al empezar. Devuelve { tocar, parar }. */
  function dictado(o) {
    var rec = null, et = o.etiqueta || function () {}, gr = o.grabando || function () {};
    function parar() { if (rec) { try { rec.stop(); } catch (e) {} } }
    function tocar() {
      if (rec) { parar(); return; }
      if (!w.ALMA || !ALMA.dictar || !w.navigator || !navigator.mediaDevices || !w.MediaRecorder) { et("Aquí no puedo grabar: escríbelo"); return; }
      try { if (o.alGrabar) o.alGrabar(); } catch (e) {}
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (flujo) {
        var tipo = ["audio/mp4", "audio/webm"].filter(function (t) { return w.MediaRecorder.isTypeSupported && w.MediaRecorder.isTypeSupported(t); })[0], partes = [];
        var r = rec = new w.MediaRecorder(flujo, tipo ? { mimeType: tipo } : undefined);
        r.ondataavailable = function (e) { if (e.data && e.data.size) partes.push(e.data); };
        r.onstop = function () {
          flujo.getTracks().forEach(function (t) { t.stop(); }); rec = null; gr(false);
          var mime = r.mimeType || tipo || "audio/mp4"; if (!partes.length) { et("No se grabó nada"); return; }
          et("Pasándolo a texto…");
          var fr = new FileReader();
          fr.onload = function () {
            Promise.resolve(ALMA.dictar({ audio: String(fr.result).split(",")[1], mime: mime })).then(function (j) {
              var t = j && j.ok && j.texto ? String(j.texto).trim() : "";
              if (t) { et(); try { o.texto(t); } catch (e) {} } else et("No te entendí: inténtalo otra vez");
            }, function () { et("No te entendí: inténtalo otra vez"); });
          };
          fr.readAsDataURL(new Blob(partes, { type: mime }));
        };
        r.start(); gr(true); et("Te escucho… toca otra vez para terminar");
      }, function () { et("Sin permiso del micrófono: escríbelo"); });
    }
    return { tocar: tocar, parar: parar };
  }

  function montar(contenedor, o) {
    o = o || {};
    if (!d.getElementById("sap-css")) { var s = el("style"); s.id = "sap-css"; s.textContent = CSS; d.head.appendChild(s); }
    var base = o.etiqueta || ETIQUETA;
    var raiz = el("div", "sap"), etq = el("span", "sap-etq", base), fila = el("div", "sap-fila");
    var mic = el("button", "sap-mic"); mic.type = "button"; mic.setAttribute("aria-label", "Dictar"); mic.innerHTML = MIC;
    var campo = el("input", "sap-campo"); campo.type = "text"; campo.setAttribute("enterkeyhint", "send"); campo.setAttribute("autocomplete", "off");
    campo.placeholder = o.placeholder || "Escribe tu pregunta"; campo.setAttribute("aria-label", o.placeholder || "Tu pregunta");
    var env = el("button", "sap-env", "Enviar"); env.type = "button"; env.disabled = true;
    fila.appendChild(mic); fila.appendChild(campo); fila.appendChild(env); raiz.appendChild(etq); raiz.appendChild(fila);
    if (contenedor) contenedor.appendChild(raiz);

    function etiqueta(t) { etq.textContent = t || base; }
    function mandar(t) { t = String(t || "").trim(); if (!t) return; try { if (o.alEnviar) o.alEnviar(t); } catch (e) {} }
    function enviar() { var t = campo.value.trim(); if (!t) return; campo.value = ""; env.disabled = true; mandar(t); }
    campo.addEventListener("input", function () { env.disabled = !campo.value.trim(); });
    campo.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); enviar(); } });
    env.onclick = enviar;

    var dic = dictado({ etiqueta: etiqueta, texto: mandar, alGrabar: o.alGrabar,
      grabando: function (si) { mic.classList.toggle("rec", si); mic.setAttribute("aria-label", si ? "Terminar de dictar" : "Dictar"); } });
    mic.onclick = dic.tocar;
    var parar = dic.parar;

    return {
      el: raiz,
      foco: function () { try { campo.focus({ preventScroll: true }); } catch (e) {} },
      etiqueta: etiqueta,
      parar: parar
    };
  }

  w.SAPregunta = { montar: montar, dictado: dictado };
})(window, document);
