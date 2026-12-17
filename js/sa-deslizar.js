/* Revisar deslizando: la regla única de los gestos (Juan, 16-dic-2026, Correos; specs/2026-12-17-correo-deslizar).
   Derecha = Listo, izquierda = Después, arriba = Responder. Un arrastre corto no hace nada; en diagonal gana el eje más
   largo. La usan Correos (alma/correos.html) y la ventanita de los mensajes de Alma (js/sa-destino.js): los mismos
   gestos en todos lados. Decisión 093 (docs/decisiones/093-para-despues-y-responder-desde-la-ventanita.md) */
(function (w) {
  "use strict";
  var UMBRAL = 90;
  function decidir(dx, dy) {
    dx = Number(dx) || 0; dy = Number(dy) || 0; var ax = Math.abs(dx), ay = Math.abs(dy);
    if (dy < -UMBRAL && ay > ax) return "responder";
    if (ax > UMBRAL && ax >= ay) return dx > 0 ? "listo" : "despues";
    return "";
  }
  /* qué color se asoma mientras arrastras y cuánto (0 a 1) */
  function tinte(dx, dy) {
    dx = Number(dx) || 0; dy = Number(dy) || 0; var ax = Math.abs(dx), ay = Math.abs(dy);
    if (dy < 0 && ay > ax) return { k: "responder", f: Math.min(1, ay / UMBRAL) };
    if (ax > 0) return { k: dx > 0 ? "listo" : "despues", f: Math.min(1, ax / UMBRAL) };
    return { k: "", f: 0 };
  }
  w.SADeslizar = { UMBRAL: UMBRAL, decidir: decidir, tinte: tinte };
})(typeof window !== "undefined" ? window : globalThis);
