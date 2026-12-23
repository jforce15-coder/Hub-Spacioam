# Apariencia post-acción · Los 4 al actuar

Microproyecto de Alma «Apariencia post-acción» (Refs #1903). Kit: construir, fase **aclarar** (Juan elige mirando).

## Problema
Juan (18-dic-2026): «Así es como se deberían ver los 4 trabajando, sobre todo después de ejecutar alguna acción del
usuario», con un video de referencia. Hoy, después de una acción (archivar, aprobar, mandar), Los 4 no muestran que se
pusieron a trabajar ni cómo se reparten el trabajo.

## Lo que se tomó del video (solo el lenguaje de movimiento)
El video se vio el 22-dic-2026 (fotos clave, nada de él queda en el repo). De ahí sale cómo se mueve, no su arte:
1. **Foco**: lo que está trabajando se enciende con un borde de luz y lo demás se apaga atrás.
2. **Relevo con línea**: al conectar dos cosas, una línea con un punto viaja de una a la otra.
3. **Pasos numerados**: abajo, «01 …», «02 …» con una barra partida por pasos que se va llenando.
4. **Procesando con tiempo**: una píldora con el tiempo que falta mientras algo se hace.
5. **Asentar**: al terminar, todo vuelve quieto; nada se queda prendido.

## Solución: tres formas para elegir (banco)
`banco.html.txt` (es el HTML del banco; va con .txt para que no se tome como pantalla del Hub. Escena oscura con la Isla y Los 4; acción de ejemplo «Archivar»). Los 4 son la pieza de siempre
(`SAPiezas.los4`, copiada tal cual; Decisión 136) con sus estados (trabaja, en cola, listo). Un solo bucle de animación
que se apaga al terminar; sin vidrio; con «reducir movimiento», los pasos cambian sin viaje.
- **A · Relevo**: en la isla, cada uno se enciende por turno (crece y pasa a «trabaja») y le pasa el trabajo al
  siguiente con la línea y su punto. Abajo, el paso numerado y la barra de 4 colores.
- **B · Foco**: la tarjeta sube al centro con su borde de luz (del color de quien trabaja), lo demás se apaga, Los 4
  bajan sobre ella y la píldora «Archivando · 3 s» cuenta. Al final la tarjeta se va.
- **C · La isla cuenta**: la isla crece, dice «Archivar · paso 2 de 4» y quién hace qué, con una barra por cada uno
  en su color; al terminar se cierra y dice «Listo».

`opcion-A.jpg`, `opcion-B.jpg`, `opcion-C.jpg`: capturas del banco a mitad de la acción. `guion.json`: la prueba.

## Historias de usuario
1. Como administrador, después de tocar una acción veo que Los 4 se pusieron a trabajar.
2. Como administrador, veo quién de Los 4 hace cada paso y cuánto falta.
3. Como administrador, cuando termina veo «Listo» y nada se queda moviendo.

## Sigue
Juan elige A, B o C en Alma › Pruebas. Con su elección: spec de construcción (isla web `js/alma-isla.js` y alma-app
`PiezaLos4`), con `equipo-los-4` y `physics-motion`. El banco y las capturas se borran al construir la elegida.
