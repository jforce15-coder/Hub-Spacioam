/* Spacio AM · El botón grande de grabar: UNA SOLA PIEZA (Juan, 13-dic-2026: «un botón grande como el que usamos para música,
   para grabar, con esa textura, para mandar notas de audio»; specs/2026-12-13-esfera-pestana R-10). Es el pedal del Estudio
   (alma/musica-estudio.html): su anillo, su cara oscura con textura, el punto que late al grabar y su estado escrito. Lo cargan
   el Estudio y la mesa de trabajo de Los 4 (js/sa-esfera.js); nadie más copia su marcado ni su CSS (lo revisa
   .github/pedal-unico.js).
   API:
     SAPedal.montar(contenedor, { prefijo, tam }) → { el, boton, cara, estado, prog, marcas }: pone dentro de contenedor el estado
       escrito y el botón (después de lo que ya tenga) y le da la clase .pedal. tam: "grande" es el pedal del Estudio como lo
       quiere Juan (el de #1631: 132 px, cara con borde de 14, letra de 13 y número de 40; Juan, 13-dic-2026: «estaba muy
       bien la versión anterior»); sin tam, el de 88 px de la mesa de trabajo. Va en :where() para que las formas B y C (data-pedal) le ganen, como en #1631; la página solo cambia el ancho y el alto. Los ids son <prefijo>pestado, <prefijo>pboton,
       <prefijo>prog, <prefijo>marcas y <prefijo>cara (sin prefijo, los del Estudio: su código los busca por id).
     SAPedal.pintar(p, { estado, cara, texto, progreso, etiqueta }): estado vacio · cuenta · grabando · tocando (el CSS de
       cada uno); cara: el HTML de adentro (punto + palabra, o el número de la cuenta); progreso 0..1 en el anillo.
   Los colores son los del Estudio y se pueden cambiar con variables (--pedal-rojo, --pedal-verde, --pedal-ambar,
   --pedal-gris); la forma B (de pie) y C (carrete) siguen con data-pedal en un contenedor de arriba, como en el Estudio. */
(function (w, d) {
  if (w.SAPedal) return;
  var ARCO = 389.6;   // el largo del anillo (2·π·62): el progreso es una parte de esto
  var CSS = [
    ".pboton{position:relative;width:88px;height:88px;flex:none;border-radius:50%;touch-action:none;border:0;padding:0;background:none;color:#EDE8E1;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".pboton svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}",
    ".pboton .anillo{fill:none;stroke:#2A2826;stroke-width:6}",
    ".pboton .prog{fill:none;stroke:var(--pedal-verde,#7FD6A2);stroke-width:6;stroke-linecap:round;transform:rotate(-90deg);transform-origin:50% 50%}",
    ".pboton .marca{stroke:#0E0E0D;stroke-width:3}",
    ".pboton .cara{position:absolute;inset:9px;border-radius:50%;display:grid;place-items:center;text-align:center;background:radial-gradient(circle at 38% 30%,#3B3A37,#1C1B1A 60%,#0E0D0D);box-shadow:0 6px 14px rgba(0,0,0,.8),0 0 0 4px #0B0B0A,inset 0 1px 0 rgba(255,255,255,.08)}",
    ".pboton:active .cara{transform:scale(.97)}",
    ".pboton .cara b{font:700 11px/1.05 Montserrat,-apple-system,system-ui,sans-serif;letter-spacing:.08em}",
    ".pboton .cara big{font:700 28px/1 'SF Mono',ui-monospace,Menlo,monospace;color:var(--pedal-ambar,#F0A64A)}",
    ".pboton .punto{width:15px;height:15px;border-radius:50%;background:#3A1210;box-shadow:inset 0 1px 2px #000;margin:0 auto 4px}",
    ".pedal[data-estado=grabando] .punto{background:var(--pedal-rojo,#FF4D3D);box-shadow:0 0 14px var(--pedal-rojo,#FF4D3D);animation:pedalLatir .5s ease-in-out infinite alternate}",
    ".pedal[data-estado=grabando] .prog{stroke:var(--pedal-rojo,#FF4D3D)}",
    ".pedal[data-estado=cuenta] .prog{stroke:var(--pedal-ambar,#F0A64A)}",
    ".pedal[data-estado=tocando] .punto{background:var(--pedal-verde,#7FD6A2);box-shadow:0 0 10px var(--pedal-verde,#7FD6A2)}",
    "@keyframes pedalLatir{from{opacity:.55}to{opacity:1}}",
    ".pestado{font-size:10.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--pedal-gris,#8E8983);text-align:center;min-height:14px}",
    ".pedal[data-estado=grabando] .pestado{color:var(--pedal-rojo,#FF4D3D)}",
    "[data-pedal=B] .pboton{width:120px;height:140px;border-radius:18px;background:linear-gradient(180deg,#24231F,#121210);box-shadow:0 6px 14px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.07)}",
    "[data-pedal=B] .pboton svg{inset:auto 10px 8px;width:auto;height:34px}",
    "[data-pedal=B] .pboton .cara{inset:16px 22px 50px;border-radius:50%}",
    "[data-pedal=C] .pboton .cara{background:repeating-conic-gradient(from var(--giro,0deg),#2B2A27 0 20deg,#151514 20deg 60deg)}",
    "[data-pedal=C] .pboton .cara>div{background:#0E0E0D;border-radius:50%;width:64%;height:64%;display:grid;place-items:center;box-shadow:0 0 0 3px #232220}",
    ":where(.pedal[data-tam=grande]) .pboton{width:132px;height:132px}",
    ":where(.pedal[data-tam=grande]) .pboton .cara{inset:14px}",
    ":where(.pedal[data-tam=grande]) .pboton .cara b{font-size:13px}",
    ":where(.pedal[data-tam=grande]) .pboton .cara big{font-size:40px}",
    ":where(.pedal[data-tam=grande]) .pboton .punto{width:22px;height:22px}",
    "@media (prefers-reduced-motion: reduce){.pedal[data-estado=grabando] .punto{animation:none}}"
  ].join("\n");
  function estilo() { if (d.getElementById("sa-pedal-css")) return; var s = d.createElement("style"); s.id = "sa-pedal-css"; s.textContent = CSS; (d.head || d.documentElement).insertBefore(s, (d.head || d.documentElement).firstChild); }
  function montar(c, o) {
    o = o || {}; var px = o.prefijo || ""; estilo();
    c.classList.add("pedal"); if (o.tam) c.setAttribute("data-tam", o.tam); if (!c.hasAttribute("data-estado")) c.setAttribute("data-estado", "vacio");
    var es = d.createElement("div"); es.className = "pestado"; es.id = px + "pestado"; es.textContent = "Toca para grabar";
    var b = d.createElement("button"); b.type = "button"; b.className = "pboton"; b.id = px + "pboton"; b.setAttribute("aria-label", o.etiqueta || "Grabar");
    b.innerHTML = '<svg viewBox="0 0 132 132" aria-hidden="true"><circle class="anillo" cx="66" cy="66" r="62"/><circle class="prog" id="' + px + 'prog" cx="66" cy="66" r="62" stroke-dasharray="0 999"/><g id="' + px + 'marcas"></g></svg>' +
      '<span class="cara"><div id="' + px + 'cara"><span class="punto"></span><b>Grabar</b></div></span>';
    c.appendChild(es); c.appendChild(b);
    return { el: c, boton: b, estado: es, cara: b.querySelector("#" + px + "cara"), prog: b.querySelector(".prog"), marcas: b.querySelector("g") };
  }
  function pintar(p, o) {
    if (!p) return; o = o || {};
    if (o.estado) p.el.setAttribute("data-estado", o.estado);
    if (o.cara != null) p.cara.innerHTML = o.cara;
    if (o.texto != null) p.estado.textContent = o.texto;
    if (o.etiqueta) p.boton.setAttribute("aria-label", o.etiqueta);
    if (o.progreso != null) p.prog.setAttribute("stroke-dasharray", (Math.max(0, Math.min(1, +o.progreso || 0)) * ARCO).toFixed(1) + " 999");
  }
  w.SAPedal = { montar: montar, pintar: pintar, ARCO: ARCO };
})(window, document);
