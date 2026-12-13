# Spec · Estudio por capas

## Problema
El Music Studio de #1612 era un grabador de pistas con instrumentos. Juan quiere crear música por capas, con ritmos y
personajes que se suman en bucle, que se sienta como un aparato análogo y que entienda solo, sin explicación.

## Solución
Una sola pantalla negra mate: arriba el tempo y Favoritos; a la izquierda el **Pedal**; al centro las pistas y los
**Personajes**; a la derecha **Alma** (sigue, sugiere, canta, voz); una consola (tono, modo, loop, metrónomo, escenas,
efectos, exportar, volumen) y abajo el atril con el instrumento elegido. Todo se genera y suena en el aparato (Web Audio), sin costo.

## Historias de usuario
1. Como administrador, toco ＋ y sumo un personaje; entra a tiempo en el siguiente compás y suena en bucle.
2. Como administrador, toco el pedal, veo la cuenta y «GRABANDO» al empezar el compás, y queda UNA pista del largo del loop.
3. Como administrador, elijo el largo del loop (1, 2, 4 u 8 compases).
4. Como administrador, silencio una pista o un personaje con un toque, y al quitarlos se desvanecen (antes puedo guardar la pista).
5. Como administrador, toco la kalimba con los pulgares, el piano con las dos manos, el sinte deslizando, la flauta tapando agujeros y soplando.
6. Como administrador, elijo entre 40 ritmos en 8 familias (× 3 variantes) y 4 bancos de pads circulares.
7. Como administrador, guardo en Favoritos ritmos, sonidos, pads y melodías; una melodía entra a tiempo y en el tono de ahora.
8. Como administrador, cambio el tempo con − / + o arrastrando el número, con un clic por BPM y el número en grande.
9. Como administrador, prendo «Alma sigue» y veo en la matriz cómo varía lo que suena, en el mismo tempo y tono.
10. Como administrador, digo «graba», «para», «más rápido», «otro instrumento», «Alma sigue».
11. Como administrador, guardo escenas y las traigo a tiempo; mantengo Filtro, Eco o Corte; exporto el loop como audio.

## Estudio corto de herramientas de loops (solo ideas de interacción, nada copiado)
| Idea que se repite en pedales, apps de loops, grooveboxes y estaciones | ¿Entra? | Cómo quedó aquí |
|---|---|---|
| **Cuantizar el arranque** (lo nuevo entra al compás) | Sí | Personajes, ritmos, melodías de favoritos y escenas entran en el siguiente compás. |
| **Largo del loop fijo por el primero** | Adaptado | El largo se elige (1·2·4·8) y cada pista graba exactamente ese largo, alineada al loop. |
| **Grabar → repetir → sobregrabar** con un solo pie | Sí | El Pedal: cada toque graba UNA pista nueva encima (capa por capa = sobregrabación por pistas). |
| **Deshacer / rehacer la última capa** | Sí (deshacer) | Mantener el pedal o «Deshacer»; al quitar, «toca para traerla de vuelta» unos segundos. |
| **Silenciar por pista** | Sí | La luz de cada pista y tocar un personaje. |
| **Escenas** (fotos de qué suena) | Sí | 4 escenas: tocar vacía guarda; tocar guardada la trae al compás; mantener la vuelve a guardar. |
| **Efectos de un dedo** (mantener) | Sí | Filtro, Eco y Corte (gate en 1/16) mientras se mantienen. |
| **Metrónomo y cuenta** | Sí | Cuenta de un compás al grabar; metrónomo opcional. |
| **Exportar** | Sí | Dos vueltas del loop a audio (compartir o bajar). |
| Cortar y mover clips, piano roll, mezclador por canal | No | Demasiado para «que se entienda solo»; queda en cola si Juan lo pide. |
| Sincronía MIDI con otros aparatos | No | Sin hardware hoy. |
