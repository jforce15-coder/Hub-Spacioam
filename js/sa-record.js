/* EL BOTÓN RECORD ÚNICO. Decisión 159 (docs/decisiones/159-boton-record-unico.md).
   Juan eligió el banco A · Consola (el botón físico con su LED, como las teclas del área de música) y lo corrigió: el mismo
   estilo, todo igual, pero REDONDO. Chico, mediano y grande son círculos; la píldora es una píldora completa (ícono + «Record»),
   nunca un cuadrado de esquinas redondeadas. Y reacciona con la voz: mientras graba se agranda y se achica con lo que dice la
   persona, con la gelatina de la roca (SANav.gelatina; nunca una copia de la fórmula).
   Es liviano y no depende de nada: lo cargan las páginas del chat y de las pruebas, y sa-nav y sa-destino lo piden solos.
     SAPiezas.record({ tam: "chico|mediano|grande|pildora", etiqueta: "Record", aria: "…" }) → <button class="sar sar-<tam>">
     SARecord.clase(tam)          → las clases de la pieza, para un botón que ya existe (el de las pruebas: «sap-mic sar sar-chico»)
     SARecord.icono(sz)           → el micrófono y el cuadrado de detener (cambian con la clase sar-para)
     SARecord.vestir(btn, tam)    → viste como Record un botón que ya existe (sus clases y su ícono)
     SARecord.estado(btn, e)      → "quieto" · "graba" (LED rojo) · "pendiente" (LED ámbar: guardada en el teléfono, sin llegar)
     SARecord.nivel(an, buf)      → el nivel de la voz (0 a 1) de un AnalyserNode (una sola cuenta)
     SARecord.vivo(btn)           → { activo, paso(t, nivel), quieto() }: el nivel mueve su escala con la gelatina
   Los números salen de ds/tokens/piezas.json › record (bloque PIEZAS de abajo; tools/piezas-generar.js). Lo revisa
   .github/record-unico.js. LED sin parpadeo (Juan, 5-dic-2026, en el micrófono de las pruebas). */
(function (w) {
  "use strict";
  var d = w.document;
  /* PIEZAS: GENERADO por tools/piezas-generar.js desde ds/tokens/piezas.json; no lo edites a mano. */
  var PIEZAS = {"record":{"chico":40,"mediano":48,"grande":72,"pildora_alto":44,"toque":44,"led":8,"led_margen":3,"halo_led":6,"aro_alfa":0.14,"baja_px":1,"colores":{"cuerpo_luz":"#2A2927","cuerpo":"#1C1B1A","borde":"#000000","tinta":"#EDE8E1","led_apagado":"#2A2826","led_graba":"#FF4D3D","led_pendiente":"#F0A64A"}}};
  /* fin PIEZAS */
  var R = PIEZAS.record, C = R.colores;
  var MIC = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>';
  var PARAR = '<rect x="6.5" y="6.5" width="11" height="11" rx="2.4" fill="currentColor" stroke="none"/>';
  function svg(p, sz) { return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  function icono(sz) { return '<span class="sap-mi sap-mi-m sar-mi sar-mi-m">' + svg(MIC, sz) + '</span><span class="sap-mi sap-mi-p sar-mi sar-mi-p">' + svg(PARAR, sz) + '</span>'; }
  var ICO_TAM = { chico: 18, mediano: 21, grande: 30, pildora: 20 };

  /* El LED va en la diagonal del círculo, a led_margen del borde (no en % de la caja: en el chico se salía). */
  function ledPos(lado, led) { var r = lado / 2, dist = r - R.led_margen - led / 2; return Math.round((r - dist / Math.SQRT2 - led / 2) * 10) / 10; }
  function css() {
    if (!d || d.getElementById("sar-css")) return;
    var led = R.led, ledC = Math.max(6, led - 2), baja = R.baja_px, halo = R.halo_led, aro = "0 0 0 1px rgba(255,255,255," + R.aro_alfa + ")";
    /* Un solo blindaje: button.sar.sar.sar sube la especificidad para que la pieza se vea igual sobre cualquier regla
       general de botones (.sap-chat button, .sec button, .sa-chat-pb…). Las reglas de una pantalla que pintan su micrófono
       encendido con más peso (.sap.mat … .sap-mic.on, .san-rp .mic.on) llevan :not(.sar). */
    var s = d.createElement("style"); s.id = "sar-css";
    s.textContent = [
      /* el cuerpo de tecla física, mate y oscuro, con la luz de arriba a abajo de la .tecla del área de música; un aro de
         luz de 1 px la separa de los fondos oscuros (la pantalla completa, el aviso); al apretar baja como .tecla:active */
      "button.sar.sar.sar{position:relative;box-sizing:border-box;flex:none;display:inline-grid;place-items:center;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent;color:" + C.tinta + ";border:1px solid " + C.borde + ";border-radius:50%;" +
        "background:linear-gradient(180deg," + C.cuerpo_luz + "," + C.cuerpo + ");" +
        "box-shadow:" + aro + ",0 1px 0 rgba(255,255,255,.08) inset,0 2px 0 " + C.borde + ",0 3px 6px rgba(0,0,0,.5);transition:transform .08s ease,box-shadow .08s ease}",
      "button.sar.sar.sar:active{transform:translateY(" + baja + "px);box-shadow:" + aro + ",0 1px 0 rgba(255,255,255,.05) inset,0 1px 0 " + C.borde + ",0 2px 3px rgba(0,0,0,.4)}",
      "button.sar.sar.sar:focus-visible{outline:2px solid " + C.tinta + ";outline-offset:3px}",
      "button.sar.sar.sar.on{will-change:scale}",
      "button.sar.sar.sar.sar-chico{width:" + R.chico + "px;height:" + R.chico + "px;min-width:0;min-height:0}",
      "button.sar.sar.sar.sar-chico::before{content:\"\";position:absolute;inset:" + (-(Math.max(0, R.toque - R.chico) / 2)) + "px;border-radius:50%}",
      "button.sar.sar.sar.sar-mediano{width:" + R.mediano + "px;height:" + R.mediano + "px;min-width:0;min-height:0}",
      "button.sar.sar.sar.sar-grande{width:" + R.grande + "px;height:" + R.grande + "px;min-width:0;min-height:0}",
      "button.sar.sar.sar.sar-pildora{display:inline-flex;align-items:center;gap:8px;width:auto;height:" + R.pildora_alto + "px;min-height:" + R.pildora_alto + "px;padding:0 16px 0 12px;border-radius:999px;font:600 13px/1 Montserrat,system-ui,sans-serif;letter-spacing:.04em}",
      /* el LED: arriba a la derecha en el círculo; a la izquierda del ícono en la píldora. Fijo, nunca parpadea. */
      "button.sar.sar.sar::after{content:\"\";position:absolute;width:" + led + "px;height:" + led + "px;border-radius:50%;background:" + C.led_apagado + ";box-shadow:inset 0 1px 1px rgba(0,0,0,.6);pointer-events:none;transition:background-color .15s,box-shadow .15s}",
      "button.sar.sar.sar.sar-chico::after{width:" + ledC + "px;height:" + ledC + "px;top:" + ledPos(R.chico, ledC) + "px;right:" + ledPos(R.chico, ledC) + "px}",
      "button.sar.sar.sar.sar-mediano::after{top:" + ledPos(R.mediano, led) + "px;right:" + ledPos(R.mediano, led) + "px}",
      "button.sar.sar.sar.sar-grande::after{top:" + ledPos(R.grande, led) + "px;right:" + ledPos(R.grande, led) + "px}",
      "button.sar.sar.sar.sar-pildora::after{position:static;order:-1;flex:none}",
      "button.sar.sar.sar[data-sar=\"pendiente\"]::after{background:" + C.led_pendiente + ";box-shadow:0 0 " + halo + "px " + C.led_pendiente + ",0 0 1px #fff inset}",
      /* el rojo de grabando manda sobre el ámbar (va después) */ "button.sar.sar.sar.on::after,button.sar.sar.sar[data-sar=\"graba\"]::after{background:" + C.led_graba + ";box-shadow:0 0 " + halo + "px " + C.led_graba + ",0 0 1px #fff inset}",
      /* el ícono: el micrófono pasa al cuadrado de detener con un cambio suave (sar-para o, en las pruebas, sap-para) */
      ".sar-ico{position:relative;display:inline-block;flex:none}",
      "button.sar.sar.sar .sar-mi{position:absolute;inset:0;display:grid;place-items:center;transition:opacity .22s ease,transform .34s cubic-bezier(.3,1.4,.5,1)}",
      "button.sar.sar.sar .sar-mi-p{opacity:.001;transform:scale(.3) rotate(-45deg)}",
      "button.sar.sar.sar.sar-para .sar-mi-m,button.sar.sar.sar.sap-para .sar-mi-m{opacity:.001;transform:scale(.3)}button.sar.sar.sar.sar-para .sar-mi-p,button.sar.sar.sar.sap-para .sar-mi-p{opacity:1;transform:none}",
      "button.sar.sar.sar[disabled]{opacity:.45;cursor:default}",
      "@media (prefers-reduced-motion:reduce){button.sar.sar.sar,button.sar.sar.sar .sar-mi{transition:none}}"
    ].join("\n");
    (d.head || d.documentElement).appendChild(s);
  }

  function clase(tam) { return "sar sar-" + (ICO_TAM[tam] ? tam : "mediano"); }
  function record(o) {
    o = o || {}; css();
    var tam = ICO_TAM[o.tam] ? o.tam : "mediano";
    var b = d.createElement("button"); b.type = "button"; b.className = clase(tam) + (o.clase ? " " + o.clase : "");
    var et = o.aria || (tam === "pildora" ? (o.etiqueta || "Record") : "Grabar");
    b.setAttribute("aria-label", et); b.title = et;
    if (tam === "pildora") {
      var z = ICO_TAM.pildora;
      b.innerHTML = '<span class="sar-ico" style="width:' + z + 'px;height:' + z + 'px">' + icono(z) + '</span><span class="sar-t">' + String(o.etiqueta || "Record").replace(/[<>&]/g, "") + '</span>';
    } else b.innerHTML = icono(ICO_TAM[tam]);
    return b;
  }
  /* Viste como Record un botón que ya existe (el del pie del chat de sa-nav, el del inicio): mismas clases y mismo ícono. */
  function vestir(b, tam) {
    if (!b) return b; css();
    tam = ICO_TAM[tam] && tam !== "pildora" ? tam : "mediano";
    clase(tam).split(" ").forEach(function (c) { b.classList.add(c); });
    b.innerHTML = icono(ICO_TAM[tam]);
    return b;
  }
  function estado(b, e) {
    if (!b) return;
    css();
    b.setAttribute("data-sar", e === "graba" || e === "pendiente" ? e : "quieto");
    b.classList.toggle("on", e === "graba");
    b.setAttribute("aria-pressed", String(e === "graba"));
    /* el ámbar no se explica solo por el color: lleva su texto */
    if (e === "pendiente") { b.setAttribute("aria-description", "Una nota de voz espera llegar al Hub"); if (!b.title || b.getAttribute("data-sar-t") !== null) { b.setAttribute("data-sar-t", b.title || ""); b.title = (b.getAttribute("aria-label") || "Record") + " · una nota de voz espera llegar al Hub"; } }
    else if (b.getAttribute("data-sar-t") !== null) { b.removeAttribute("aria-description"); b.title = b.getAttribute("data-sar-t"); b.removeAttribute("data-sar-t"); }
    if (e !== "graba") { b.classList.remove("sar-para"); b.style.scale = ""; }
  }
  /* El nivel de la voz (0 a 1) de un AnalyserNode, en las unidades de la llamada (RMS × 6 / 2,6). Una sola cuenta: la usan
     el dictado y cualquier grabadora que mueva el botón. */
  function nivel(an, buf) {
    if (!an) return 0;
    buf = buf && buf.length === an.fftSize ? buf : new Float32Array(an.fftSize);
    an.getFloatTimeDomainData(buf);
    var s2 = 0; for (var k = 0; k < buf.length; k++) s2 += buf[k] * buf[k];
    return Math.min(1, Math.sqrt(s2 / buf.length) * 6 / 2.6);
  }
  /* La voz mueve la escala: el nivel entra a la MISMA gelatina de la roca (SANav.gelatina; con reducir movimiento no mueve
     nada). Sin sa-nav en la página, el botón no se mueve: solo su LED (nunca otra fórmula). activo: false → no hace falta
     ni medir el nivel. */
  function vivo(b) {
    var quieto = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var gel = !quieto && w.SANav && w.SANav.gelatina ? w.SANav.gelatina() : null, ult = "";
    return {
      activo: !!(b && gel),
      paso: function (t, nv) {
        if (!b || !gel) return;
        var g = gel.paso(t, nv);
        if (!g) return;
        var v = g.sx.toFixed(4) + " " + g.sy.toFixed(4);
        if (v !== ult) { b.style.scale = v; ult = v; }
      },
      quieto: function () { ult = ""; if (b) b.style.scale = ""; }
    };
  }

  var SAR = { tokens: R, css: css, clase: clase, icono: icono, record: record, vestir: vestir, estado: estado, vivo: vivo, nivel: nivel };
  w.SARecord = SAR;
  w.SAPiezas = w.SAPiezas || {};
  w.SAPiezas.record = record;
  if (d && d.head) css();
})(window);
