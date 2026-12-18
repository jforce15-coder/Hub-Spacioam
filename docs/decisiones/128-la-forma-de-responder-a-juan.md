# 128 · La forma de responder a Juan: solo lo nuevo, y nada se queda callado 24 h
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan, 18-dic-2026: «me estás repitiendo y repitiendo el mismo texto múltiples veces, porque vamos haciendo como layering
de pedidos y nunca hay algunos que se van quedando como en ejecución y nunca tenemos un update». Cada respuesta traía otra
vez la lista «En cola» con las mismas tarjetas y los mismos enlaces, y lo que quedaba a medias no volvía a aparecer hasta
que Juan preguntaba. Ese día aprobó la nueva forma de responder.

## Decisión
- **Solo lo nuevo**: cada respuesta trae únicamente lo que cambió; nunca se repiten tarjetas, listas ni enlaces que no
  cambiaron.
- **Sin lista «En cola»**: lo abierto vive en el registro de proyectos (hub.spacioam.com/alma/proyectos.html).
- **Pedido nuevo** → una línea «Anotado: X» y su `proyecto_upsert`; se vuelve a nombrar solo cuando avanza, se traba o
  necesita a Juan.
- **Cada decisión se pregunta UNA vez** y queda en el Centro de mando; como mucho una pregunta abierta por respuesta.
- **Corto**: de 5 a 10 líneas si no hay nada grande; tarjetas «Proyecto › Subproyecto» breves (Qué pasaba → Qué hice →
  Qué necesito).
- **Nunca se promete «va en un PR»** sin lanzarlo en ese mismo turno.
- **Nada se queda callado 24 h** (en código, no en prosa): una vez al día, la Rutina de cada hora revisa el registro
  (`regQuietoRevisar_`) y lo que alguien estaba haciendo (en trabajo, espera a Claudio, o de Claudio de la app en trabajo
  o listo para unir) y lleva 24 h sin una línea nueva sale en UN aviso, `proyecto_quieto`: «Sin avance en 24 h: X y N más»,
  con Ver · Reintentar · Cerrar. Reintentar lo vuelve a mandar a Claude (lo de Claudio de la app o lo ya pasado, «mp:») o
  a la fila de la sesión automática; Cerrar lo cierra con la tanda del cierre, que «Reabrir» deshace. Lo ya avisado no
  vuelve a salir hasta que se mueva y se quede quieto otras 24 h.

## Por qué
Repetir lo que no cambió esconde lo que sí cambió, y una lista larga cada vez cansa. El registro ya guarda lo abierto con
su estado; el chat solo tiene que contar lo nuevo. Y una promesa de avisar no se cumple sola: la revisión diaria la cumple.

## Lo que no se toca
- La isla solo pide algo o muestra el avance (Decisión 117): `proyecto_quieto` es de los que piden algo (MENSAJE_ACCION_)
  y por eso trae respuestas rápidas.
- Lo que espera a Juan no entra en el aviso de 24 h: ya está en el Centro de mando y una decisión de más de 24 h baja y calla
  (La jornada de Alma).
- El prompt de voz de ElevenLabs (Alma y Claudio) no cambia con esta decisión; su FORMATO CON JUAN de la ficha ya pide
  una decisión a la vez.
- El triage de correos (Correo con Alma) conserva su sección «En cola»: es la cola de correos, no una respuesta de trabajo.

## Dónde vive
- `apps-script/microproyectos.js`: CLAUDIO_FORMA_JUAN_, la única copia en el código, al principio de MICRO_RESPONDER_
  (lo que recibe cada sesión de Claude); el chat de Claudio por texto la suma a sus reglas (claudioacciones.js) y
  .github/claudio/instrucciones.md lleva la misma, palabra por palabra.
- `apps-script/registroquieto.js`: regQuietoElegir_, regQuietoRevisar_ y regQuietoResponder_.
- `apps-script/rutinahora.js`: el paso 3d.
- `apps-script/avisotexto.js`: el aviso proyecto_quieto.
- `apps-script/mensajes.js`: sus respuestas rápidas y la respuesta (mensajeResponder_).
- `apps-script/Código.js`: el robot proyectos_quietos (ensayo de fábrica).

## Cómo se cuida
- `.github/registro-quieto.js` (en `estandares.yml`): la función pura, un aviso al día sin repetir, Ver · Reintentar ·
  Cerrar con un solo toque, que instrucciones.md diga lo mismo que el código y que nadie vuelva a pedir «lo demás en cola».
