# 090 · El mensaje de Alma se abre con su contexto (y no deja la pantalla atascada)
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
El 17-dic Juan mandó dos capturas. La primera: «Alma · Alma te dejó un mensaje» en la pantalla bloqueada; al tocarla no
se abría el mensaje y al abrir Alma tampoco aparecía. La segunda: al cerrar una prueba, o al volver de una notificación,
Alma se quedaba en una pantalla crema vacía con solo la roca. Y el mismo día: «Todos estos mensajes siempre deberían de
ir con contexto detrás, explicado cuál es el contexto del mensaje, para ayudar al usuario a que tome una mejor decisión».
Qué pasaba:
- El push de la app (pushapp.js) con la vista previa escondida dice «Alma te dejó un mensaje» y lleva al renglón del aviso
  en Notificaciones; la hoja se abría, pero sin el mensaje a la vista, y no había nada que lo mostrara al abrir la app.
- El aviso guardaba solo su texto: ni por qué te llega, ni las opciones, ni dónde se decide.
- La tapa de las pruebas (`html.sap-tapa`, js/sa-prueba.js) era un contador: si una prueba salía de la pantalla sin pasar
  por cerrar, el contador quedaba arriba de cero y la tapa escondía todo menos la roca.

## Decisión
- **Una sola pieza arma el contexto**: `mensajeContexto_` (apps-script/mensajes.js) devuelve qué pasó, por qué te llega
  (del tipo del aviso si quien avisa no lo dio), las opciones (la recomendada marcada) y qué necesita. `vozAvisoPoner_`
  (voz.js, la única puerta de los avisos) no guarda un aviso sin qué pasó, y guarda el contexto que trae `o.contexto`.
- **Revisión «mensaje-sin-contexto»** (.github/correcciones.js): no se puede agregar una llamada a vozAvisoPoner_ sin
  `contexto:` ni `datos:`.
- **Tocar la notificación abre ese mensaje**: SADestino (js/sa-destino.js) recibe `noti` con un id `av:…`, pide
  `mensaje_ver` y muestra la ventanita: Qué pasó · Por qué te llega · Qué necesito · Opciones · «Ir a decidir» (la
  tarjeta, la conversación o su órbita) · «Entendido». Si el mensaje ya no está, abre Notificaciones.
- **Al abrir Alma con mensajes sin leer** de las últimas 12 horas, aparece el más reciente (y los demás, uno por uno)
  hasta que lo lees. Leído se guarda por usuario (`mensaje_leido`), sin datos del mensaje.
- **Volver al inicio es una sola pieza**: `SADestino.inicio()` cierra las pruebas abiertas (`SAPrueba.cerrarTodas`) y
  quita la tapa. La tapa ya no es un contador: la piden las pruebas que siguen en pantalla y abiertas, y se vuelve a
  mirar cuando una sale del documento, al volver a la app y al regresar a la página. La app de iPhone llama
  `SADestino.inicio()` antes de ir a cualquier destino.

## Por qué
Un mensaje sin su contexto obliga a Juan a buscar qué pasó antes de decidir, y la decisión se atrasa o sale peor. Una
sola pieza y una revisión hacen que el próximo aviso no se pueda escribir sin contexto. Una tapa que se cuenta a mano
se desbalancea con cualquier salida rara; mirar qué pruebas siguen abiertas no.

## Lo que no se toca
- En la pantalla bloqueada sigue lo que dicen los ajustes (sin vista previa: «Alma te dejó un mensaje»): nada de datos
  de huéspedes; el contexto completo vive dentro de la app. (Cambiada en parte por la 150: con vista previa va el texto, limpio.)
- En la dirección de la notificación solo viaja el id del aviso.
- La ventanita no decide sola: «Ir a decidir» lleva al lugar donde se decide.

## Dónde vive
- `apps-script/mensajes.js` (mensajeContexto_, mensajeVerApi_, mensajesSinLeerApi_, mensajeLeidoApi_) y el freno en
  vozAvisoPoner_ de `apps-script/voz.js`; las acciones en `apps-script/Código.js`.
- `js/sa-destino.js` (SADestino.abrir, inicio, mensaje, sinLeer) y `js/sa-prueba.js` (la tapa, SAPrueba.cerrarTodas).
- La revisión «mensaje-sin-contexto» en `.github/correcciones.js`.
- La app de iPhone: NotifPush en alma-app.
