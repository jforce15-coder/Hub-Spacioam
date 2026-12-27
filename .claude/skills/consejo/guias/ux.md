# Guía · UI/UX
Que Juan entienda y use lo entregado sin pensar.

1. **Lo principal se ve primero y se hace con un toque.** Sin pasos, pantallas ni confirmaciones de más.
   Bien: abre en lo que espera a Juan. Mal: una lista que hay que recorrer para llegar al botón.
   Pieza: `ds/readme.md`.
2. **Todo lo que se toca mide 44 px o más**, aunque el dibujo sea chico: crece la zona, no el ícono.
   Bien: botón de 30 px con zona de 44. Mal: «Ver 10 más» de 28 px de alto.
   Pieza: mídelo tú con getBoundingClientRect; `pruebas/bots.mjs` solo avisa de menos de 30. Visto en: #1887, #1924, #2044.
3. **Repintar no le quita nada a la persona.** Se quedan su scroll, su foco, lo que escribía y la pestaña en que estaba.
   Bien: cambiar solo el renglón que cambió. Mal: rehacer los botones cada segundo o volver la lista arriba.
   Pieza: `SAMov.quitar` (`ds/movimiento.js`). Visto en: #1904, #2016, #2018, #2044.
4. **Los cuatro estados.** Vacío, cargando, error con qué hacer y éxito; el vacío solo cuando ya llegaron los datos.
   Bien: esqueleto con la forma y «Reintentar». Mal: «Cargando…» o una pantalla en blanco.
   Pieza: `ds/esqueleto.css`. Visto en: #1887, #1910.
5. **El texto dice lo que pasa ahora y a quien lo lee.** Palabras del glosario; títulos de 4 palabras o menos.
   Bien: «Listo · otra vez». Mal: «Con Los 4», cuando todavía no les llegó.
   Pieza: `docs/GLOSARIO.md`, `tituloValidar_` (`apps-script/pruebaguiada.js`). Visto en: #1916, #1934, #2045.
6. **También se usa sin ver y sin color.** Cada botón dice su acción, lo que cambia se anuncia desde un nodo fijo y el foco se ve.
   Bien: aria-live en un nodo que no se rehace. Mal: solo un punto rojo, o la región viva dentro del botón.
   Pieza: `docs/plantillas/banco-prueba.html`. Visto en: #1905, #1921, #1934, #2045, #2048.
7. **Rómpela con datos difíciles antes de darla por buena.** Dos personas con el mismo nombre, un nombre larguísimo, 0 y 200 filas, un dato vacío, otra zona horaria.
   Bien: dos «Julio» se distinguen por su reserva, también para quien escucha la pantalla. Mal: probar solo con el ejemplo bonito.
   Pieza: los datos de ejemplo de tu banco o de tu prueba.
