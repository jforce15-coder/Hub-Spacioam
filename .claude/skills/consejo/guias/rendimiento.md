# Guía · Rendimiento
Que no se trabe, no se caiga ni gaste de más.

1. **Filtra primero, trabaja después.** Lee la hoja una vez y prepara solo lo que se va a mostrar.
   Bien: elegir 5 avisos y vestir 5. Mal: vestir todos, leyendo hojas por cada uno.
   Pieza: `ds/velocidad.md` (reglas 7 a 9). Visto en: #1886.
2. **Lo que no se ve no se mueve ni se mide.** Un solo bucle de animación; pausa lo escondido, lo lejano y lo de atrás de una hoja.
   Bien: con el chat encima, las nubes se quedan quietas. Mal: animar una capa invisible.
   Pieza: `.github/prueba-liviana.js`. Visto en: #1921, #1924.
3. **Nada pesado en el camino del dedo o de la cámara.** Se calcula aparte y se guarda; se rehace solo si cambió el dato.
   Bien: el análisis fuera de la cola de los cuadros. Mal: recalcular miles de fotos en cada toque.
   Pieza: `ds/velocidad.md`. Visto en: #2048 y alma-app #423, #450.
4. **Abrir es una llamada, y volver, ninguna.** Copia de la última vez con «actualizando…».
   Bien: todo lo de la pantalla en una acción. Mal: cinco pedidos en fila al abrir.
   Pieza: `js/sa-copia.js`, `playbooks/equipo-velocidad.md`.
5. **Todo lo que repite, espera o prende algo tiene tope.** Reintentos, bucles, máquinas y listas guardadas.
   Bien: apagado programado al arrancar la máquina. Mal: subir sin fin una voz que no se entiende.
   Pieza: `cupoPermite_` (`apps-script/cupo.js`). Visto en: #1894, #1906, #2018.
6. **Lo de fondo nunca le quita lugar a la voz, el chat ni los huéspedes.** Pregunta el cupo antes; candado corto y sin internet adentro.
   Bien: cupoPermite_ con su canal. Mal: una tarea de cada hora que gasta como si fuera un huésped.
   Pieza: `uf_` y `cupoPermite_` (`apps-script/cupo.js`). Visto en: #1919, #1950, #2017.
7. **La IA cuesta: el modelo chico donde alcanza y el tope antes de llamar.** Lo que hace el código no lo hace un modelo.
   Bien: un resumen armado sin IA. Mal: llamar al modelo para sumar.
   Pieza: `iaMensajes_` (`apps-script/ia.js`) y `registrarUso_` (`apps-script/Código.js`).
