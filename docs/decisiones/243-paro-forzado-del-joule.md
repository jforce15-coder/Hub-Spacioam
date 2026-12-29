# 243 · El paro forzado del Joule: la cocción nunca se cierra sola
**Estado:** vigente
**Fecha:** 29-dic-2026 · **Quién decidió:** Juan (qué: poder parar aunque el Joule esté desconectado, «un force stop», y que lo decida la persona) ·
Claude (el paro pendiente, sus 12 h, cuándo se cancela y cómo se entera el otro aparato)

## Contexto
Juan terminó de cocinar, apagó el Joule y Alma siguió diciendo «Cocinando». Sin conexión, «Parar» contestaba «Conecta el Joule primero» y la
cocción guardada seguía viva (el tiempo, la alarma y la píldora del inicio); en Ajustes del Joule el botón quedaba apagado. Una cocción sin tiempo,
o a la que nunca se le tocó «Ya metí la comida», no terminaba nunca. Juan: «Eso es algo que el usuario va a decidir, porque en este caso pues ya se
desconectó. Entonces no es un proceso de desconexión normal».

## Decisión
- **Con una cocción en curso, «Parar» siempre se puede tocar**, aunque el Joule no esté conectado.
- **Si «Parar» no le llega al Joule** (sin conexión, no contesta, o el otro aparato no responde en 10 s), Alma pregunta «El Joule no responde.
  ¿Cerrar la cocción aquí?» con «Cerrar de todos modos» y «Esperar». Con el Joule contestando no se pregunta: manda el Joule.
- **«Cerrar de todos modos»** acaba la cocción en ese aparato, le avisa al Hub (`jouleCierre`: el otro aparato cierra la misma cocción, que
  reconoce por su inicio) y deja un **paro pendiente**. Después dice «Si el Joule sigue encendido, apágalo en el aparato».
- **El paro pendiente**: si el Joule vuelve a conectarse y sigue calentando, la app le manda el «parar» de verdad y lo dice. Se cancela si la
  persona inicia otra cocción, se quita si el Joule vuelve y lleva 15 s quieto, y vence solo a las 12 h.
- **La pregunta vale 2 minutos y solo para su cocción.** Se apaga antes con «Esperar» (la página manda «esperar»), con un «Parar» que sí
  llega al Joule, al reconectar y con otra cocción. Un «cerrar» que llega sin pregunta vigente no cierra nada.
- **Un paro pendiente que no nació en esta conexión le pregunta primero al Hub** (`jouleEstado`, una vez y antes del primer latido, que pisa
  lo que el Hub sabe del dueño): si el Hub sabe de otra cocción en curso, iniciada desde el otro aparato, el paro se cancela y no se para.
  Si el Hub no contesta en 4 s, se para igual: es el lado seguro. Solo cancela una cocción que empezó **después** de la cerrada; una
  anterior es un estado viejo. «Soltar el Joule» borra al dueño en el Hub, así que el Hub conserva el inicio de la cocción que latía
  (`ultima` en `jouleEstado`, hasta 12 h) y esa también cancela. Si `jouleCierre` responde `otra: true`, la app quita su paro pendiente.
- **«Quieto» y «sigue calentando» salen solo del paso que dijo el feed de esa conexión.** «Quieto» es reposo o error; sin paso todavía,
  «desconocido» o «actualizando», el paro pendiente se conserva y no se manda nada.
- **El Hub no guarda un cierre cuyo inicio está a más de 60 s en el futuro**: taparía a las cocciones de después. Tampoco guarda ni
  compara un inicio así como «la cocción más nueva» (la que late el dueño o `ultima`): con un reloj adelantado respondería `otra: true`
  hasta 12 h y la app quitaría un paro pendiente legítimo.

## Por qué
Perder la señal es normal: el Joule sigue cocinando solo cuando el teléfono se aleja, y la cocción tiene que seguir contando. Solo la persona sabe
si lo apagó o si nada más salió de casa; por eso Alma pregunta y no adivina. El paro pendiente cubre el caso peligroso: cerrar aquí con el Joule
todavía calentando. Las 12 h cubren una cocción larga con el teléfono fuera; más allá, lo que el Joule haga ya es otra cosa.

## Lo que no se toca
- Ninguna cocción se cierra por tiempo sin señal, por desconexión ni por un latido viejo: solo con «Parar» que llega al Joule, con «Cerrar de
  todos modos» o, ya terminada, con «Parar» de la alarma (y su olvido a la hora).
- El mensaje «cerrar» sale solo del botón «Cerrar de todos modos», y la app solo lo acepta después de haber preguntado.
- «cerrar» no es una orden remota: `JOULE_ORDENES_OK_` no cambia. El cierre viaja aparte y solo sirve para cerrar y parar, nunca para prender.
- Un cierre o un paro pendiente no tocan una cocción más nueva (otro inicio).
- La pregunta no se vuelve un interruptor que se queda prendido: su vigencia sale de `JouleReglas.ofertaVale` (alma-app).
- No quitar la consulta al Hub antes de mandar un paro pendiente ni moverla después del latido.

## Lo que la app no puede saber
Si la cocción nueva se inició **con el botón del aparato**, no pasa por la app ni por el Hub: nadie le dice a la app que es otra. Si en esas
12 h el Joule vuelve calentando y el Hub no sabe de otra cocción, el paro pendiente la para. Lo acota que el paro se quita cuando el Joule
vuelve y está quieto 15 s, y que vence a las 12 h. Es un riesgo aceptado: parar de más es más seguro que dejar calentando lo que la
persona decidió cerrar.

Lo mismo si **el Hub tarda más de 4 s o no hay internet al reconectar**: el paro pendiente se manda igual, aunque haya una cocción nueva
iniciada desde el otro aparato. La app no espera más porque, sin respuesta, lo único que sabe es que la persona decidió cerrar.

Y si **el aparato que inicia la cocción nueva tiene la hora más de 60 s adelantada y además suelta el Joule**, el Hub no guarda ese inicio
(`jouleInicioVale_`) y un paro anterior podría pararla. También falla hacia parar, y se corrige solo cuando la hora real alcanza ese inicio.

## Dónde vive
- `apps-script/joule.js`
- `alma/cocina.html`
- `.github/joule.js`
