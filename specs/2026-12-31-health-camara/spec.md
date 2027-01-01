# Spec: health-camara

Estado: Juan eligió la cámara **A · Baja recta** (31-dic-2026, en la prueba «Cámara baja a Health»). Prototipo en la rama `prototipos/health-camara` (issue #2459). Construido y apagado de fábrica.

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
**Cambio del plan (31-dic-2026).** Antes: la escena de la app detrás de una página transparente. Ahora: Health va **encima** de la página. Así no
hay que volver transparente la vista web, que era lo de más riesgo, y los dos lados no comparten ninguna orilla: entre ellos va la neblina.

1. **Página:** el inicio sube, el fondo un poco más lento, y debajo viene un piso de papel con su neblina. El menú de verdad se queda quieto.
2. **App:** encima, la figura con su neblina por delante; sube desde abajo de la pantalla. Al final llegan los datos. Donde está el menú la capa se
   deshace y no hay nada de la app: ahí los toques van a la página.

La figura nunca pasa por la página: el escaneo no sale de la app (Decisión 247).

### Lo que no cambia
- La silueta en sombra, la neblina, la tapa cuando la ventana no está al frente o se graba, y que nada salga del teléfono.
- Los 4 y la isla. Nada nuevo arriba de Alma.
- «Más datos», traer una captura y los permisos de Apple Salud siguen siendo sus pantallas.

### Sin la app, o con una app vieja
- Health y Body salen en el menú solo si la app avisa `saludEnEscena` en su estado, como `aliceEnLinea`.
- Health es solo de Juan, también en la app: la página y la app comprueban la cuenta, cada una por su lado.
- Con una app vieja o en un navegador no salen. La entrada de hoy a Health sigue igual.

### Lo que hay que decidir o escribir
- **Un solo lugar (Decisión 247):** resuelto en la 263. Body es la misma vista de la portada, más cerca, con las mismas protecciones.
- **El orden del menú:** Health y Body van después de Navegación y Chats (Decisión 226). En el iPhone hay que girar la rueda para verlos.

## Tickets, en orden
1. **App y Hub · El mismo viaje.** Hecho en código: la fórmula en los dos lados, comparada con la misma tabla. Falta grabarlo en un iPhone y un iPad
   de verdad, a 60 cuadros: se prende con `alma://salud-escena`.
2. **App · Una sola escena.** Hecho para Health: `SaludVista` es el estado 1 dentro del inicio, sin hoja. Va encima de los PR #540 y #543 de alma-app.
3. **Hub · El menú.** Hecho: Health y Body en `APPS` y en los dos órdenes, solo con `saludEnEscena`; la rueda guarda las demás (su `solo`).
4. **Hub · El inicio baja.** Hecho en `js/alma-salud-escena.js`. Con una llamada o el chat abierto no baja, y si Alma se ocupa a medio camino, vuelve.
5. **App y Hub · Body.** Hecho en código: la misma figura más cerca, los datos de Mi cuerpo en las mismas tarjetas y la vuelta por el mismo camino. La figura propia gira sola; que gire la silueta del escaneo necesita un cambio en `EscaneoVista.swift`, que hoy tiene el PR #542 de alma-app.
6. **App y Hub · Calma y bordes.** Hecho: Reducir movimiento, girar a medio viaje, recargar la página. Falta en un aparato: VoiceOver, ventana partida, volver del segundo plano y batería baja.

Orden para unir: la app, apagada de fábrica; luego el Hub (sin una app que avise `saludEnEscena` nada cambia). Se prende para todos cuando esté probado en un iPhone y un iPad.

## Éxito medible
- Ningún cuadro del viaje queda en blanco, ni de ida ni de vuelta.
- 60 cuadros por segundo en el iPhone y el iPad de Juan.
- Cambiar de rumbo a medio camino no cambia de golpe ni el lugar ni la velocidad.
