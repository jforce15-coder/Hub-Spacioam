# Causa: aligerar-inicio
Medido en Chromium con datos de ejemplo (×8), iPhone 390×844 a 3x (scratchpad, medir.js; capas del árbol de capas × 9 × 4 B):
- **Vidrio cerrado que guardaba su capa:** .panel (#cp-panel 13+12 MB, #arch-panel 5, #vj-panel 3), .soltar (10 MB),
  .aviso, .nv-miga y los botones .ajustes apagados seguían con backdrop-filter aunque estaban fuera de la pantalla o en
  opacidad 0. 36 capas, ~99 MB; 18 vidrios «a la vista» para el navegador.
- **17 relojes:** 10 setInterval del inicio (400 ms a 60 s, varios cada 0,7–1,2 s para ubicar botones), 2 de alma-bento.js,
  3 de alma-tablero.js; corrían también con Conversaciones abierta.
- **Cada conversación, una página nueva:** el inicio se descargaba y se cargaba bandeja.html o conversaciones.html entera;
  al volver, el inicio se armaba de nuevo (con su roca, física y fondo).
