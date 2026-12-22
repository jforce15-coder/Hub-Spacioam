# Isla › Avisos del día: el Resumen de la isla

## Problema
La isla solo lleva lo que pide algo o el avance (Decisión 117). Lo que solo se lee se queda en Notificaciones y nadie lo
junta; y las sugerencias (Moment, Música, el camino a lo que viene) no tienen lugar: Apple no las deja en una Actividad
en vivo. En el banco «El ritmo de los avisos del día» (issue #1960) Juan eligió la **C · Resumen**: dos resúmenes al día.

## Solución
Decisión 154. A las 8 y a las 18 de su zona, el Hub arma sin IA un resumen de como mucho 4 renglones (lo que pasó · lo
por atender · lo que viene · una sugerencia), lo guarda y lo avisa callado (push `passive`, `isla: "resumen"`). Con la app
abierta sale como estado de la isla del inicio y cede ante lo que pide algo y ante el avance. Lo urgente no lo espera.

## Historias de usuario
1. Como administrador principal, a las 8 de mi zona recibo en silencio el «Resumen de la mañana» si pasó o viene algo.
2. Como administrador principal, a las 18 recibo el «Resumen de la tarde», sin repetir lo que ya contó el de la mañana.
3. Como administrador principal, toco el resumen en la isla y veo sus renglones, cada uno con un botón que me lleva a su lugar.
4. Como administrador principal, lo que pide algo sigue llegando al momento y le gana el lugar al resumen.
5. Como administrador principal, de noche (Descanso) no me llega ningún resumen.

## Tickets (una rebanada)
- T1 · Hub: `apps-script/resumenisla.js`, `mensajeIsla_` «resumen», push `passive`, acción `resumen_isla`, `js/resumen-isla.js`
  en el inicio, check `.github/resumen-isla.js`.
- T2 · alma-app: `NotifPush` acepta `isla: "resumen"`: la notificación sale pasiva y no enciende la Actividad en vivo.
