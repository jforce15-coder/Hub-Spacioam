# Spec: menu-rueda

Estado: construida (Decisión 269). Juan eligió la A con un cambio (ronda 3, abajo): solo crece la lupa con su ícono. Donde este spec y la Decisión 269 digan distinto, manda la Decisión.

## Problema
- El menú de abajo es una fila que se arrastra. En un iPhone de 390 con el Tablero elegido se ven dos opciones de trece y la mitad izquierda queda vacía.
- Al moverlo no se siente cada opción: no hay tic ni vibración. La página pide la vibración con `navigator.vibrate`, que el iPhone no tiene.
- Juan pide una rueda como la de la hora del iPhone, pero de lado: mover, sentir el tic de cada opción y tocar para elegir, despacio o rápido.

## Solución
La ventana del centro no se mueve y las opciones pasan por ella sobre un cilindro acostado.

| Gesto | Qué pasa |
|---|---|
| Deslizar despacio | Va pegada al dedo. Al soltar, un imán suave la deja en la más cercana |
| Dar un impulso | Gira con inercia, frena y queda justo en una opción. Nunca más de una vuelta |
| Tocar el centro | Abre esa opción |
| Tocar una vecina | La trae al centro. No abre |
| Tocar la rueda mientras gira | La detiene. No abre |
| Cada cruce del centro | Un tic y una vibración muy leve. Sale del lugar de la rueda, no de un reloj |
| Elegir | Un golpe más firme, con su propio sonido |

**Da vueltas sin fin.** Con trece opciones siempre hay vecinas a los dos lados, y de la última a la primera es un paso. Con seis o menos (Health y Body) tiene topes con rebote: repetir las mismas dos confundiría.

**Rápido, los tics se aligeran:** el sonido baja y se acorta. La vibración no pasa de unas 24 por segundo, así que en un giro fuerte hay menos golpes que tics.

## Lo que eligió Juan (31-dic-2026, ronda 1)
> «De la versión A me gusta cómo está como uno, uno de los íconos cuando va pasando, como que van saltando y van tomando el escenario. Eh, eso me gusta. Pero quisiera esa versión A con el estilo de perilla de la C. Me gusta mucho el tema de la perilla. Lo que no me gusta es de que aquí no se ve ninguna animación como que está saltando. Y la perilla, eh, como que le hace falta como que tamaño, porque se siente muy pequeño para hacer la navegación. Y de la B me gustaría, eh, que tuviésemos el-- donde es el escenario, que fuera también como una especie como de lupa. Entonces, al-- similar a como lo tenemos en la B, eh, deberíamos hacer un "zoom" o una lupa de el, el ícono o la opción que está en el escenario o que está seleccionada. Entonces, en resumen, necesito una mezcla de todos. Estilo perilla, pero con sus matices.»

### Ronda 2: la perilla con lupa
- **La perilla.** Un arco con muescas que gira. La luz se queda quieta y las muescas pasan. Grande mide 214 de alto y 480 de diámetro en un iPhone (la C de la ronda 1 medía 113 y 242).
- **El salto.** Al cruzar, el que llega salta por encima del borde y cae en el centro: 0,3 s en el aire, se aplasta un poco al caer y da un rebote muy corto. El que sale da un brinquito y vuelve a su lugar. Pasa también girando despacio, porque la opción que espera se queda en el borde hasta que le toca. Desde unas 6 opciones por segundo el salto baja y en 14 ya no hay: los íconos pasan de corrido.
- **La lupa.** El escenario es una lente. Lo que está a una distancia del centro se dibuja donde la lente lo pondría: en el centro crece casi el doble y contra el borde se aplasta y se curva. Es continuo, sin desenfoque en vivo: solo `transform`.
- **El nombre** se lee grande debajo de la lupa, en el centro de la perilla.
- **Los de los lados** (Alma chica y el Centro de mando) viajan por el borde: al crecer, la perilla los empuja hacia arriba.
- **Reducir movimiento:** sin salto ni lente móvil. Cambia el ícono y el nombre, y todo lo demás hace lo mismo.

| Falta elegir | En reposo | Al usarla |
|---|---|---|
| **A · Crece al tocarla (recomendada)** | 90 de alto. Cabe bajo los botones de Alma de hoy | Crece desde el primer toque y baja 0,9 s después de quedar quieta, o al abrir |
| **B · Siempre grande** | 214 de alto. Alma y sus botones tienen que subir o achicarse, y cada pantalla pierde ese alto | Igual |

### Ronda 3: la que se construyó
> «Me gusta la de crece al tocarla, pero la perilla se mantiene igual. Lo único que crece debería ser la lupa, con el ícono. Todo lo demás permanece del mismo tamaño.»

Lo que cambió frente a este plan: tocar un ícono de los lados lo abre y acostado se abre al quedar quieta (Decisión 082, sin cambiarla); no suena (Decisión 158, sin cambiarla); los tickets 3 y 4 van juntos, para que el inicio y el Tablero no queden distintos; acostado, la rueda va de pie a la izquierda.

## Historias
1. Como persona que usa Alma, puedo mover el menú y sentir cada opción que pasa, sin abrir nada.
2. Como persona que usa Alma, puedo llegar a una opción lejana con un solo impulso.
3. Como persona que usa Alma, toco la del centro y se abre en pantalla.
4. Como persona que usa VoiceOver, el menú es un control ajustable: subo o bajo para cambiar y toco dos veces para abrir.
5. Como persona con «Reducir movimiento», la rueda sigue al dedo y al soltar queda quieta, sin inercia.
6. Como persona con el iPhone en silencio, no oigo el tic, pero sí siento la vibración.
7. Como persona en Health, veo la misma rueda con Health y Body, y a Alma chica para volver.

## Plan técnico

### Dónde vive
- Es una forma nueva de `SAMenu` (`js/sa-nav.js`), no otro menú: `rueda: true` en los dos menús de navegación. Ajustes y el Centro de mando siguen con la píldora de hoy.
- Los botones salen de la Tabla del menú, sin cambiar opciones ni orden.
- El motor (lugar, velocidad, fricción, imán, cruces) va en una función pura con su prueba. Los números del prototipo son el punto de partida: fricción 3,1 por segundo, impulso desde 2,8 opciones por segundo, margen de 0,06 opciones en la mitad para que un dedo que tiembla no repita el tic. Al construir van en `ds/tokens` y sus tiempos pasan por `rocaMs`.
- Un solo bucle, que se duerme quieto. Solo `transform` y `opacity`.

### La vibración
- **Hoy la app ya puede vibrar cuando la página lo pide:** `{ accion: "isla", golpe: "vuelve" | "aviso" }` (Decisión 069). Son dos golpes, uno suave y otro firme. Sirven de respaldo, pero crean el generador en cada golpe y no están hechos para muchos seguidos.
- **Falta un puente propio:** `{ accion: "tactil", que: "prepara" | "muesca" | "elige" }`. La app prepara el generador al poner el dedo, da `UISelectionFeedbackGenerator` en cada muesca y un golpe firme al elegir. La app avisa `tactil` en su estado; sin ese aviso, la página usa los golpes de hoy.
- **El sonido del tic en la app** sale del mismo mensaje, para que suene y vibre a la vez, y respeta el silencio (Decisión 158).
- **Con el micrófono abierto iOS calla las vibraciones** si no se le pide permitirlas. Hoy la app solo lo pide para el aviso de volumen de la llamada. El inicio con escucha activa puede tener el micrófono abierto: hay que pedirlo también ahí y medirlo.
- **En Safari del iPhone** no hay vibración para páginas. El prototipo intenta el golpecito del interruptor del sistema; no está comprobado y el menú no depende de eso.
- **En Alma › Pruebas** el prototipo va aislado y la app no acepta sus mensajes. Por eso ahí puede no sentirse.

### Decisiones que cambia
| Decisión | Qué cambia |
|---|---|
| 082 · Abrir con un toque | Acostado tampoco abre al soltar. Tocar una vecina ya no abre: la trae al centro |
| 158 · Sonidos de Alma | Hoy prohíbe sonar al desplazar. Entran dos sonidos nuevos, la muesca y el elegir, con su propia regla de frecuencia. Siguen callando en llamada, conferencia y Solo texto |
| 064 · La elegida al centro | Sigue: el centro es el de la pantalla y la Cámara va primero. Mantener o subir la Cámara abre Moments solo cuando está en el centro |
| 047 · Una sola tabla | La tabla no cambia. El nombre va debajo del ícono. Los cinco movimientos de la píldora ya no se sortean en estos dos menús |
| 034 · El Giro | No cambia si acostado sigue la columna (abajo) |

Siguen igual la 033 (vidrio del momento), la 048 (Alma primero), la 068 (el menú siempre vuelve), la 211 y la 231.

### Lo que falta decidir
**Acostado.** Hoy el menú es una columna a la izquierda. Recomiendo dejarla y poner la misma rueda de pie: no se toca el Giro y el inicio acostado no se mueve. La otra opción es la rueda siempre abajo; en el iPhone acostado taparía a Alma si el inicio no se reacomoda. El prototipo la muestra abajo.

## Tickets, en orden
1. **App · El puente de vibración.** La acción `tactil` con sus reglas en `Alma/TactilReglas.swift` y su prueba, el aviso en el estado, el sonido de la muesca y el permiso con el micrófono abierto. Listo: en un iPhone de verdad, 13 muescas seguidas se sienten separadas, y también con la escucha activa.
2. **Hub · Sentirla en Pruebas.** El armazón de la prueba (`js/sa-prueba.js`) pasa a la app el golpe que pide el prototipo; el prototipo ya lo manda. Es chico y puede ir con el 1. Es de otro equipo: se le avisa.
3. **Hub · La rueda en la Barra del inicio.** El motor con su prueba, el dibujo que elija Juan, el tic, el toque, teclado, mouse, trackpad, VoiceOver y Reducir movimiento. Con la Cámara primero y Moments. Corrige las Decisiones 082 y 158, el glosario y `.github/menu-unico.js`.
4. **Hub · La rueda en el Tablero y acostado.** El mismo menú con Alma chica a la izquierda, lo abierto marcado con un punto, la columna con la rueda de pie y el Giro. Con `.github/giro-menu.js` y `.github/menu-siempre-vuelve.js`.
5. **Hub y App · Health y Body.** La rueda cambia sus opciones por esas dos, con topes. Espera la elección de la cámara de Health (`specs/2026-12-31-health-camara`), que mueve esta misma píldora.

## Éxito medible
- Un cruce, un tic: ni de más ni de menos, despacio y rápido.
- Mover nunca abre una pantalla.
- Soltar siempre deja la rueda en una opción.
- 60 cuadros por segundo en el iPhone y el iPad de Juan.
- La muesca se siente a la vez que se ve: menos de 30 ms entre el cruce y el golpe.
