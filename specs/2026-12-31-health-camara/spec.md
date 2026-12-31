# Spec: health-camara

Estado: Juan eligió la cámara **A · Baja recta** (31-dic-2026, en la prueba «Cámara baja a Health»). Prototipo en la rama `prototipos/health-camara` (issue #2459). Nada de esto está construido.

## Problema
- Health no está en el menú de abajo: ni en `APPS` ni en `ORDEN_MENU` (`js/alma-tablero.js`).
- En la app, Health se abre encima del inicio (`fullScreenCover` con `SaludVista`, `ContentView.swift`) y Body encima de Health (otro, con `MiCuerpoVista`). Son dos hojas: hay un corte en cada paso.
- Juan pide una sola escena: el cuarto de Alma arriba, Health abajo, y una cámara que baja sin cortes, con Health y Body juntos en el menú.

## Solución
Una sola línea, `s`: 0 es el inicio, 1 es Health y 2 es Body. El cuarto, la neblina, la figura, Alma, la barra de arriba, el menú y los datos se calculan de `s`, sin relojes propios. Por eso volver es el mismo camino al revés, y cambiar de rumbo a medio camino no salta.

| Tramo | Qué pasa |
|---|---|
| 0 → 0,3 | La cámara baja. Alma y sus botones salen por arriba. El piso se deshace en neblina, que llega primero |
| 0,25 → 0,8 | Sube la figura. Los íconos del menú se guardan y quedan Health y Body |
| 0,6 → 1 | Llegan «‹ ALMA», Alma chica en el menú (para volver) y los tres datos, uno tras otro |
| 1 → 2 | La cámara se acerca y la figura gira. En las mismas tarjetas, los datos cambian a los de Body |

**El movimiento:** un resorte amortiguado que no se pasa, con arranque suave: 1,6 s por tramo en el prototipo. Al construir, los números van en `ds/tokens` y pasan por `rocaMs`. Con «Reducir movimiento», un cruce de 260 ms sin viaje.

**La cámara: A · Baja recta** (Juan, 31-dic-2026). Baja como una grúa: derecho, sin retroceder, sin inclinarse y sin acercarse a la figura. Arranca y llega suave, sin ningún corte («Esas transiciones tienen que ser seamless, como with ease»). El único acercamiento es el de Health a Body (tramo 1 → 2). Alma sale por arriba entera: no se deshace. Se descartaron B (se acercaba al bajar) y C (Alma se volvía neblina).

## Historias
1. Como administrador principal, puedo tocar Health en el menú de abajo y ver bajar la cámara hasta mi figura, sin cortes.
2. Como administrador principal, puedo pasar entre Health y Body desde el mismo menú.
3. Como administrador principal, puedo volver a Alma por el mismo camino, tocando «‹ ALMA» o Alma chica.
4. Como administrador principal, puedo tocar otra opción a medio camino y la cámara cambia de rumbo sin saltar.
5. Como persona con «Reducir movimiento», llego al mismo lugar con un cambio corto.
6. Como persona con la app sin actualizar o en un navegador, nunca veo una opción que lleve a una pantalla vacía.

## Plan técnico

### Quién manda
**La app manda la meta; cada lado calcula su propio cuadro.** No se envía el progreso cuadro a cuadro: `evaluateJavaScript` es asíncrono y la página quedaría atrás de la figura.

1. La página pide: `{ accion: "camara_salud", meta: 0|1|2 }`.
2. La app contesta a la página con `{ s0, v0, g0, meta, t0, reducido, n }`: lugar, velocidad y meta suavizada de ese instante, la hora en que empieza (unos cuadros adelante) y el número de orden.
3. Los dos lados resuelven la misma fórmula cerrada del resorte para la hora en que se verá el cuadro. La fórmula vive dos veces (JavaScript y Swift) y una prueba compara las dos con la misma tabla de valores.
4. Un cambio de rumbo es otro mensaje, con el lugar y la velocidad de ese momento. Uno viejo (`n` menor) se ignora.
5. Si la app no contesta en 300 ms, la página no se mueve y abre Health como hoy.

### Qué dibuja cada lado
De atrás hacia adelante:
1. **App:** el cuarto de abajo, la figura y su neblina (SceneKit), en una vista fija de `ContentView`, detrás de la página. Ya no es una hoja.
2. **Página:** el inicio (cuarto de arriba, Alma, barras, menú), con el fondo transparente durante el viaje. Hoy esa vista web es opaca: es el punto de más riesgo y va primero, en el ticket 1.
3. **App:** los datos y la tapa de privacidad, encima.

La figura nunca pasa por la página: el escaneo no sale de la app (Decisión 247). Los toques van a la página solo donde está el menú o «‹ ALMA»; los demás llegan a la figura.

### Lo que no cambia
- La silueta en sombra, la neblina, la tapa cuando la ventana no está al frente o se graba, y que nada salga del teléfono.
- Los 4 y la isla. Nada nuevo arriba de Alma.
- «Más datos», traer una captura y los permisos de Apple Salud siguen siendo sus pantallas.

### Sin la app, o con una app vieja
- Health y Body salen en el menú solo si la app avisa `saludEnEscena` en su estado, como `aliceEnLinea`.
- Con una app vieja o en un navegador no salen. La entrada de hoy a Health sigue igual.

### Lo que hay que decidir o escribir
- **Un solo lugar (Decisión 247):** hoy la silueta solo puede verse en la portada de Health. Body con la figura pide otra decisión y la revisión de privacidad.
- **El orden del menú:** el prototipo pone Health y Body después de Navegación, porque Música y Navegación van primero en el teléfono. En el iPhone se ve Health, y Body aparece al deslizar el menú.
- **Un nombre en el glosario** para esta bajada de cámara.

## Tickets, en orden
1. **App y Hub · Prueba de sincronía.** Página transparente sobre una escena nativa con una figura de relleno, y la fórmula en los dos lados. Listo: en un iPhone y un iPad de verdad, grabados a 60 cuadros, la página y la figura no se separan más de un cuadro. Si no se logra, la app dibuja todo el viaje sobre una foto del inicio y el plan se corrige aquí.
2. **App · Una sola escena.** `SaludVista` y `MiCuerpoVista` pasan a ser los estados 1 y 2 de una vista, sin los dos `fullScreenCover`. Con su tapa, la figura en pausa cuando no se ve y su prueba de reglas. Espera a que se unan los PR #540, #542 y #543 de alma-app, que tocan Health.
3. **Hub · El menú.** Health y Body en `APPS` y en los dos órdenes, solo con `saludEnEscena`; la píldora se transforma en Health y Body. Amplía `SAMenu`; no crea otro menú. Con `.github/menu-unico.js` y `.github/una-disposicion.js`.
4. **Hub · El inicio baja.** Alma, las barras y el cuarto cuelgan de `s`, en bajada recta: solo se mueven de arriba hacia abajo. Respeta el **Inicio libre**: en una llamada o con el chat abierto, no baja.
5. **App y Hub · Body.** Acercarse, girar y cambiar los datos en las mismas tarjetas. Necesita la decisión sobre la silueta en Body.
6. **App y Hub · Calma y bordes.** Reducir movimiento, VoiceOver, girar el aparato a medio viaje, ventana partida, volver del segundo plano y batería baja.

Orden para unir: 1; luego 2 y 5 en la app, que avisa `saludEnEscena` solo cuando todo está; al final 3 y 4 en el Hub. Así ninguna versión queda a medias.

## Éxito medible
- Ningún cuadro del viaje queda en blanco, ni de ida ni de vuelta.
- 60 cuadros por segundo en el iPhone y el iPad de Juan.
- Cambiar de rumbo a medio camino no cambia de golpe ni el lugar ni la velocidad.
