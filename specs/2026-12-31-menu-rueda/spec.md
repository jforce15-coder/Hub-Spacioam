# Spec: menu-rueda

Estado: cómo es la rueda (A, B o C) espera la elección de Juan. Prototipo en la rama `prototipos/menu-rueda`. Nada de esto está construido.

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

**Las tres ruedas** usan el mismo motor:
- **A · Rueda en la píldora (recomendada):** del tamaño de hoy. No tapa nada y es la misma en el inicio y en cada pantalla.
- **B · Rueda grande:** crece al moverla y vuelve a ser píldora. Se lee mejor, pero mientras se usa tapa parte de los botones de Alma en un iPhone bajo o con el iPad acostado.
- **C · Perilla:** un arco con muescas. Es la que más se siente como objeto, pero ocupa el doble de alto en todas las pantallas. Al girar, el nombre sube arriba del pulgar.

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
