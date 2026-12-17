# 079 · El Mapa del Coordinador: el Coordinador arriba como destello y 3 filas de 4 pantallas
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (eligió el diseño el 14-dic-2026 en la prueba pjmxmayhmb134, «C · Carril»)

## Contexto
Alma creó un pedido para Los 4 y Juan no veía nada: solo texto. Juan, 17-dic-2026: «ya habíamos escogido un diseño donde
visualmente el coordinador estuviera pasando información… 4 pestañas y estaban en 3 filas… que se mire el coordinador como
destello, que se mire cómo le manda información a uno de los buscadores o al navegador… me gustaría que fuese mucho más rápido».

## Decisión
- **Sesiones de los 4** abre en el **Mapa del Coordinador**, tal cual la C elegida: el Coordinador arriba, un destello naranja
  que flota; debajo, en orden, Buscador (1), Navegador (2) y Revisor (3), cada fila con sus 4 pantallas.
- Las 4 pantallas de una fila son las partes del plan de ese rol (lista ✓, trabajando ●, en cola, «Te toca»); sin plan, lo
  último que hizo y lo de ahora.
- Los pasos y las decisiones del Coordinador se dibujan en vivo a su lado («Leí el pedido» → «Plan: …» → «Al Buscador: …»).
  Al terminar de planear brilla y un destello viaja a la fila que recibe la parte. Destellos naranjas del Coordinador a cada
  fila; verdes y azules del Buscador al Navegador y del Navegador al Revisor cuando una parte termina. Lo que Alma les pasa
  (Decisión 080) baja como un destello de Alma al Coordinador.
- Tocar una pantalla la abre en grande (con la tarjeta de su agente: la historia de 5 y el deslizar del iPhone siguen) y
  «Volver a Los 4» regresa. Cuando Los 4 necesitan a Juan, una banda arriba de todo con una frase simple e «Ir a esa pantalla».
- **Arranque rápido:** el disparador de un solo uso de Apps Script corre ~1 min tarde. La página que ve el pedido (el inicio,
  Los 4 en Safari, la app) pide el primer turno con `{ action: "cuatro", arrancar: 1 }` y corre en ese mismo pedido al Hub.
  Solo un pedido sin plan de los últimos 15 min y sin otro tic corriendo: no gasta más, empieza antes.

## Por qué
Juan ya lo había elegido mirando (14-dic-2026) y lo que se construyó fue otra cosa: texto. Un mapa con destellos deja ver
quién le manda a quién sin leer. Y el pedido tardaba 1 a 2 min en mostrar su primer paso por el disparador de Apps
Script, no por el modelo: arrancarlo desde la página que ya está mirando no cuesta un turno más.

## Lo que no se toca
- No rediseñes el mapa: es la C que Juan eligió. Si choca con las tarjetas del iPhone, gana el carril (Juan, 17-dic-2026).
- No escribas colores de Los 4 en el componente: son de `js/alma-cuatro-colores.js`.
- No corras el arranque sin `cuatroArrancarToca_`: el primer turno nunca se corre dos veces.
- La palabra es «Mapa del Coordinador», no «carril» (ya es el movimiento de la roca y el Carril por ventana).

## Dónde vive
- `apps-script/cuatro.js` (cuatroMapa_, cuatroMapaPedido_, cuatroArrancarToca_, cuatroApi_ arrancar y mapa)
- `apps-script/sesiones.js` (sesVista_ trae el mapa)
- `js/alma-cuatro-mapa.js` (AlmaCuatroMapa: pantallas, envios, necesita, coordDe, montar)
- `alma/los4.html` (el mapa como vista de entrada y la vista grande) · `alma/inicio.html` (arrancar)
- alma-app (otro repo): SesionesCarrilVista.swift y SesionesReglas.pantallas, con las mismas reglas
- `.github/cuatro-mapa.js` y la sección 13 de `.github/cuatro-lanzar.js`
