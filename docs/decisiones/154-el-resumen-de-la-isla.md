# 154 · El Resumen de la isla: dos veces al día, callado, y lo urgente sigue al momento
**Estado:** vigente
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan (qué: el ritmo C · Resumen) · Claude (técnica: horas, renglones y cómo sale)
**Cambia en parte:** la 117 (la isla solo pide algo o muestra el avance): suma una cuarta clase, «resumen».
**Cambiada en parte por:** la [198](198-los-4-primero.md) (Los 4 primero: una palabra corta y un número).

## Contexto
En el banco «El ritmo de los avisos del día» (Alma › Pruebas, issue #1960) había tres ritmos para los avisos que no
piden nada: A pocos y fijos, B orgánico por contexto y C dos resúmenes al día. Juan eligió la **C · Resumen**. Apple no
deja sugerencias en una Actividad en vivo (HIG; App Review 4.5.3 y 4.5.4): con la app cerrada el resumen sale como una
notificación sin sonido, y con la app abierta, en la isla del inicio.

## Decisión
- **Cuándo:** a las 8 («Resumen de la mañana») y a las 18 («Resumen de la tarde»), en la zona de cada administrador
  (`jornadaZona_`); nunca en Descanso. Por ahora solo el principal. Lo arma `aprender()` (el disparador de cada hora) y
  acepta la franja si la hora local es la suya. Una vez por día y franja: se guarda antes de avisar.
- **Qué lleva** (`resumenIslaArmar_`, `apps-script/resumenisla.js`, la única): como mucho 4 renglones, sin IA, en este
  orden y solo si hay algo: lo que pasó (avisos para leer desde el resumen anterior, con el más reciente) → Notificaciones;
  lo que hay por atender (cuántos avisos piden algo, sin repetirlos; la misma cuenta de la isla, mensajesPorAtender_) → la ventanita; lo que viene (el próximo evento de hoy o mañana
  con su hora) → el camino si trae lugar; y una sugerencia (mañana un Moment, tarde la Música). La sugerencia sola no es un
  resumen: sin lo demás no sale nada.
- **Cómo sale:** callado (sin voz de Alma ni sonido) y privado: el push solo lleva la frase con la cuenta. El push va con `ios_interruption_level: passive` y `isla: "resumen"` (`pushAppCuerpo_`); la app no
  enciende la Actividad en vivo para él. Con la app abierta, `js/resumen-isla.js` lo pone como estado de la isla
  («Resumen · 3 cosas de la mañana»); tocarlo abre la tarjeta oscura con sus renglones y su botón, y queda visto. Vive
  2 horas; después se queda en Notificaciones.
- **Tipo de notificación:** cae en «Pendientes de Alma» (`notifTipo_`), así que Juan lo apaga ahí; no se sumó un sexto tipo.

## Por qué
- Lo que solo se lee no tenía quién lo juntara, y las sugerencias no tenían lugar fuera de la app: dos citas fijas al día
  lo resuelven sin llenar la isla ni interrumpir.
- Callado, porque nada de esto pide algo: lo que pide algo ya llega al momento.
- Sin IA y con un tope de renglones, para que no gaste cupo y se lea de un vistazo.

## Lo que no se toca
- Lo urgente y lo que pide algo no espera al resumen: sale al momento, como manda la 117 (`pide(m)` no cambia).
- La isla cede: lo que pide algo (`js/sa-destino.js`) y el avance (`js/progreso-isla.js`) le quitan el lugar.
- Las Actividades en vivo siguen sin sugerencias.

## Dónde vive
`apps-script/resumenisla.js` (armar, ronda, la acción de la página y el robot), `apps-script/mensajes.js` (la cuarta clase de
la isla), `apps-script/pushapp.js`, `apps-script/avisotexto.js`, `js/resumen-isla.js` y `alma/inicio.html`; en alma-app,
NotifPush.swift acepta la isla «resumen».

## Cómo se cuida
`.github/resumen-isla.js` (paso en `estandares.yml`) y el bloque 14 de `.github/notif-ajustes.js` (todo tipo de aviso dice qué
es para la isla, ahora con cuatro listas).
