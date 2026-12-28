# 228 · Reporte vivo: el gráfico es el control, una sola pieza para todos los reportes
**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué: reportes que se tocan, con acciones y una barra por tema) · Claude (el gráfico de cada uno y la técnica)

Cambia una línea de la 100 (la barra por tema).

## Contexto
Cada reporte era una página propia con filtros. Juan pidió (27-dic-2026) «un dashboard dinámico de Alma […] cómo fue el gasto, cómo fue el
performance, todos los temas de desarrollo», que «el usuario tiene que tener un componente gráfico», «ya no solo un solo filtro, sino que hay
una variable de touch en el reporte», y que «todo el tema de pendientes, pruebas y todo esto, debería estar integrado». El 28-dic: «Quiero
ver barra de progreso de cada tema».

## Decisión
- **Una pieza, `SAReporteVivo`.** Un reporte es una descripción: su gráfico, 4 cifras, secciones, acciones y la misma información en lista. La
  pieza pone el dedo, los puntitos, la hoja de detalle, el segundo sí, cargando, error y el iPad. Si a la descripción le falta el gráfico, la
  lista o una acción, se niega a montarla.
- **El gráfico es el control.** Todo cambia mientras el dedo se mueve, no al soltar. A medio día, las cifras llevan la parte de ese día.
- **Alma en vivo usa la línea del tiempo** (Gasto, Respuesta, Fallas, Cambios sobre las mismas fechas), no la órbita que también se pensó:
  se lee en tres segundos y enseña qué pasó antes y después de un cambio. **Pendientes** usa el campo con el aro del mapa de Epi: de quién es
  cada cosa y cuánto lleva quieta. Un mapa va solo donde importa el lugar (Epi, Mi).
- **Sin dato no es cero.** Un día que no se leyó no suma y se cuenta aparte. Hoy es solo lo medido. El gasto de desarrollo y de operación va
  aparte, nunca sumado al de Alma.
- **Un aviso dice qué subió y qué coincidió, nunca la causa.** Sale con más de 2.2 veces la mediana de los 7 días anteriores (3 en fallas).
- **La barra por tema son pasos cumplidos** de la línea que da `progresoEtapa_`: «3 de 7», nunca un porcentaje.
- **Todo lo que gasta, escribe, publica o borra pide un segundo sí,** y «listo» sale solo cuando el Hub lo confirma.
  Ninguna opción viene escogida, el detalle se lee entero antes del sí y un toque repetido no cuenta.
- **Lo que le llega a otra persona se abre en su tarjeta** (`esEnvio`): aquí se ve su resumen y un solo botón, y no entra en «Resolver N».
  Se contesta aquí solo lo que se sabe que vuelve a Claudio, a una sesión o a quien preguntó.
- **Quién lo ve lo decide el Hub:** `reporteVivoApi_` comprueba al administrador principal antes de mirar la caché.

## Por qué
Con una pieza, un arreglo del gesto o del segundo sí llega a todos los reportes, y el que venga se hace describiéndolo. Los datos ya existían
(GASTO_DIAS, IA_USO, ALMA_RECIBOS, el registro): el Hub solo suma y no guarda nada nuevo.

## Lo que no se toca
- No calcules la etapa de un tema en la página: léela del Hub (Decisión 100 (docs/decisiones/100-progreso-de-cada-pedido.md)).
- No agregues un reporte a `REP_FIJOS_` sin la pieza. La lista `VIEJOS` de `.github/reporte-vivo.js` solo baja.
- Las pantallas de antes siguen abriendo hasta que Juan pruebe la nueva y lo diga.
- No guardes en el teléfono montos, títulos ni pendientes de estos reportes.

## Orden para pasar los demás
Pendientes, Pruebas y Proyectos (hecho aquí) → Los 4, Progreso y Navegación (un recorrido por minuto) → Gasto, Cupos y Gasto de ayer (línea y
reloj de 24 horas) → Llamadas (duración contra cortes) → Operación (mapa del día) → el resto.

## Dónde vive
- `js/reporte-vivo.js` y `ds/reporte-vivo.css` (la pieza)
- `js/reporte-vivo-alma.js` y `alma/vivo.html` (los dos reportes de Alma)
- `apps-script/reportevivo.js` (la acción reporteVivo) y su línea en `apps-script/reportes.js`
- `.github/reporte-vivo.js` (la revisión con dobles y la regla)
