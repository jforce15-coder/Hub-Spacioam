# Guía · Interfaz por plataforma
Que se vea y funcione bien en iPhone, iPad, computadora y la app nativa.

1. **Pruébalo en 375×667, 844×390 (acostado) y 820×1180 antes del PR.** También en modo oscuro y con letra grande; con captura si cambia lo que se ve.
   Bien: el aro se achica con el teléfono acostado. Mal: revisar solo 390×844.
   Pieza: `.github/armazon-prueba-navegador.js` (cómo abrir los tamaños). Visto en: #1935, #2018, #2044, #2045.
2. **Con el teclado abierto se ve lo que se escribe y su botón.**
   Bien: el alto sale de visualViewport. Mal: 100vh, con «Enviar» debajo del teclado.
   Pieza: `js/sa-nav.js` (VH). Visto en: #1935, #2017, #2018, #2036.
3. **Campos de texto de 16 px o más.** Con menos, el iPhone agranda la página al tocarlos.
   Bien: font-size: 16px. Mal: font: 500 14px en un textarea.
   Pieza: regla campo-16px de `.github/correcciones.js`; la barra `js/sa-pregunta.js`. Visto en: #1935, #2044.
4. **Nada tapa a nada.** Mide tú los rectángulos contra la isla, las barras, la roca, los avisos y la hoja abierta, con el texto más largo y en 320 px.
   Bien: buscar un lugar libre y tener uno de respaldo. Mal: una etiqueta debajo del chip.
   Pieza: getBoundingClientRect, `env(safe-area-inset-*)` y `var(--sa-capa-tope)`; `SANav.tapada` (`js/sa-nav.js`) solo dice dónde está la roca. Visto en: #1912, #1921, #1927, #2021, #2048.
5. **Una sola disposición.** Lo que cambia en el teléfono cambia igual en el iPad y la computadora; en grande solo cambia la escala.
   Bien: --ini-k. Mal: un @media que mueve botones.
   Pieza: `docs/decisiones/030-una-sola-disposicion-inicio.md`.
6. **La app y la web se comportan igual.** Lo que Safari o la vista de la app no tienen lleva su camino; en Swift la lógica va aparte y con prueba.
   Bien: Alma/AlgoReglas.swift con Pruebas/Algo y su paso en testflight.yml. Mal: la regla dentro de la vista.
   Pieza: alma-app/CLAUDE.md. Visto en: #1905, #2046.
