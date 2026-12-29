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

## Dónde vive
- `apps-script/joule.js`
- `alma/cocina.html`
- `.github/joule.js`
