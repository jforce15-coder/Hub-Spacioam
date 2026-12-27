# 196 · Una solicitud todavía no es una reserva: Alma no le escribe
**Estado:** vigente
**Fecha:** 24-dic-2026 · **Quién decidió:** Juan (qué: no se contacta a quien solo mandó una solicitud) · Claude (técnica: cómo)

## Contexto
Alguien pidió reservar una casa para la misma noche. Nadie había aceptado y Alma intentó contestarle dos veces, como si fuera un huésped. Los
mensajes no salieron solo porque Airbnb rechazó el enlace que llevaban. Además, el estado «checkpoint» (Airbnb revisa a la persona antes de
que la solicitud llegue) contaba como reserva confirmada: con él se podían compartir datos que son solo para quien ya reservó.

## Decisión
- **Alma no contesta una solicitud.** Se decide en el código, antes del clasificador (`reservaSoloSolicitud_`, en `procesarTurno_`): ni
  respuesta, ni contención, ni código. Vale también para una rechazada o vencida. La fila queda en «silencio» con su motivo.
- **Tampoco por otro camino:** lo que Alma manda sola fuera de la cola (una promesa vencida, la rutina de cada hora, el early check-in) mira el
  estado antes de salir (`solicitudFrena_`).
- **«checkpoint» no es una reserva confirmada** (`reservaEstadoOk_`).
- **Una persona manda:** si alguien activa a Alma a mano en esa conversación, contesta con las reglas de una reserva sin confirmar. Eso vale
  para contestar en la cola; lo que Alma manda sola (`solicitudFrena_`) mira el estado aunque esté activada.

## Por qué
Contestar da a entender que la estadía va, y quien decide todavía puede decir que no.

## Lo que no se toca
- **Las consultas** (`inq:`): quien solo pregunta sigue recibiendo lo público (Decisión 190 y `consultas.js`).
- **Una reserva cancelada** sí fue reserva: sigue igual.
- **WhatsApp**: quien escribe a nuestro número sigue recibiendo respuesta.
- Lo que preguntó en la solicitud no se contesta solo al aceptarla: la confirmación automática lleva los pasos, y su siguiente mensaje ya
  lo atiende Alma.

## Dónde vive
- `apps-script/Código.js`: reservaSoloSolicitud_, reservaEstadoOk_, el freno de procesarTurno_ y solicitudFrena_ en hubResponder_.
- `.github/sin-revision.js` (caso 0).
