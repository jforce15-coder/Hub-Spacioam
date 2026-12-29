# 091 · La decisión con su recomendada, y el mensaje que sale de la isla
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
El 17-dic Juan vio en su iPad la ventanita «Mensaje de Alma · quedan 2 más» encima del Centro de mando. Dijo cuatro
cosas:
- La ventanita debería salir del Island Bar.
- Debería poder minimizarse.
- Al tocar «Ir a decidir», la ventanita siguió encima y no dejaba ver la tarjeta.
- La tarjeta «Promesa vencida» «muestra una descripción del problema, pero no me dice nada». Pidió un resumen: qué pasó,
  cuál es el problema, qué necesita de nosotros, decisiones fáciles y una opción recomendada.

Además, el mismo huésped salía con dos nombres: uno en la ventanita y otro en la tarjeta.

## Decisión
- **Una sola pieza arma la decisión**: `decisionContexto_` (apps-script/mensajes.js). Junta qué pasó · el problema ·
  qué necesito de ti · las opciones · UNA recomendada, que es una de las opciones, con su porqué. Devuelve null si falta
  algo.
- **pendCrear_ no crea la tarjeta** si su contexto está incompleto.
- **Revisión «decision-sin-contexto»** (.github/correcciones.js): no deja agregar un pendCrear_ de tipo «atencion» sin
  `contexto:`.
- **El mensaje de esa decisión lleva lo mismo** (el problema, la recomendada marcada y su porqué), así que la ventanita y
  la tarjeta dicen lo mismo y en el mismo orden.
- **La tarjeta del Centro de mando** (js/sa-nav.js, pvDecidir) muestra:
  - «El problema»;
  - «Te recomiendo» con su «Por qué»;
  - el botón de la recomendada marcado «Recomendada».
- **La ventanita sale de la isla y vuelve a ella** (js/sa-destino.js):
  - nace del lugar de la isla (`.isla4 .i4-f`; sin isla, del centro de arriba) y crece hacia abajo;
  - «Minimizar» (o deslizarla hacia arriba) la recoge a la isla y deja junto a ella la señal con cuántos mensajes quedan;
  - tocar esa señal la vuelve a abrir;
  - «Ir a decidir» la recoge antes de abrir la decisión.
- **Un solo nombre del huésped**: la promesa usa el nombre de la reserva (`promdNombre_`, preContexto_).
- **La hora de la promesa va en 12 horas** (horaPantalla_).

## Por qué
Una decisión sin el problema ni una recomendada obliga a Juan a investigar antes de decidir. Si la pieza única se niega,
la próxima tarjeta no puede salir sin eso. Una ventanita que no se puede recoger tapa la pantalla donde se decide.

## Lo que no se toca
- El dibujo de Los 4 y de la isla: la ventanita solo usa el lugar de la isla, no cambia su forma.
- En la pantalla bloqueada sigue sin datos de huéspedes; el contexto completo vive dentro de la app.
- Las tarjetas viejas (sin contexto) se siguen mostrando como antes. Las nuevas no se pueden crear sin él.

## Dónde vive
- `apps-script/mensajes.js` (decisionContexto_, mensajeContexto_) y `apps-script/pendientes.js` (pendCrear_ y la
  columna contexto).
- `apps-script/promesadueno.js` (promdContexto_, promdNombre_; promdCtxSegun_ y promdTarjetaCambiar_: cuando la tarjeta
  cambia, su contexto cambia con ella, con las mismas opciones y una recomendada entre ellas; si no queda completo, se
  queda el de antes) y `apps-script/voz.js` (el contexto solo en el historial,
  sin pasar de 9 KB).
- `js/sa-destino.js` (la ventanita desde la isla, Minimizar, la señal) y `js/sa-nav.js` (pvContexto, pvDecidir,
  pendOpciones).
- La revisión «decision-sin-contexto» en `.github/correcciones.js` y el bloque 10 de `.github/notif-ajustes.js`.
