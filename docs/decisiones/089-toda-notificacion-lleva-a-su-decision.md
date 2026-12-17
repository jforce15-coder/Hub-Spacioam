# 089 · Toda notificación lleva a su contexto y su decisión
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
El 17-dic Juan, con una captura de su pantalla bloqueada (avisos de «Spacio AM»: «Alma pide un código para una extensión»,
su recordatorio y «Falta el código de la extensión»): «Si hago tap sobre alguna de estas notificaciones, me gustaría que
me llevase directamente a una página donde yo pueda ver el contexto y tomar una decisión. Ahorita, al tocar la
notificación, simplemente me abre la aplicación pero no me muestra nada en pantalla; lo tengo que buscar.»
Qué pasaba: esas notificaciones son las del Hub web (pushA_, OneSignal del Hub). 13 llamadas mandaban la url vacía y
pushA_ ponía la raíz del Hub: la conversación que venía en `de.conv` se perdía. Con el Hub ya abierto, OneSignal solo
enfocaba la ventana («focus») y el inicio de Alma no escucha ese aviso: tampoco pasaba nada. La petición del código de
una extensión no tenía tarjeta en el Centro de mando: no había dónde decidir.

## Decisión
- **Un solo armador del destino**: `pushDestino_` (apps-script/pushdestino.js). pushA_ y pushNuevo_ lo llaman; nadie arma
  su dirección. De lo más concreto a lo más general: la tarjeta (`pend`), el renglón (`noti`), la url que trae, la
  conversación (`conv`), la prueba, la lista (`ver`). Sin nada, la lista de lo que espera tu decisión, nunca la raíz vacía.
- **Revisión `push-sin-destino`** (.github/correcciones.js): no se puede agregar una llamada a pushA_ sin url ni destino.
- **La página la abre**: `?ver=pend:<id>` / `?ver=noti:<id>` van a alma/inicio.html y SADestino (js/sa-destino.js) abre la
  tarjeta. Si ya se resolvió, dice «Ya está resuelto» y por quién (el motivo de su cierre) en vez de una hoja vacía. La
  app de iPhone usa la misma pieza (alma-app NotifPush.verJS).
- **Con el Hub abierto, la notificación navega** (js/push.js: `notificationClickHandlerAction: 'navigate'`, no `focus`).
- **La extensión tiene su tarjeta**: codigoextension.js crea la tarjeta en el Centro de mando (contexto, «Abrir su
  conversación»; el código se sigue dando respondiéndole a Alma o en la conversación) y la cierra con quién lo resolvió.
  «Ya está» en la tarjeta apaga el recordatorio. Nunca lleva el código.

## Por qué
Juan decide mirando el contexto: una notificación que abre una pantalla vacía lo obliga a buscar y la decisión se atrasa.
Si cada llamada arma su propia dirección, la próxima vuelve a olvidarla; con una sola pieza y una revisión, no se puede.

## Lo que no se toca
- En la dirección de una notificación solo viajan ids: ningún código de puerta, llave ni dato del huésped.
- El código de una extensión lo sigue dando una persona (WhatsApp a Alma o la conversación); la tarjeta no lo pide ni lo guarda.
- Con el Hub abierto la notificación navega (`navigate`); volver a `focus` deja otra vez la pantalla sin nada.

## Dónde vive
- `apps-script/pushdestino.js` (pushDestino_, pushDestinoEstado_) y pushA_ / pushNuevo_ en `apps-script/Código.js`.
- `apps-script/codigoextension.js` (extTarjeta_, extTarjetaCerrar_) y `apps-script/pendientes.js` (pendCerrar_ con motivo).
- `js/sa-destino.js` (SADestino), `js/push.js` (navigate) y el desvío de ?ver= en `index.html`.
- La revisión «push-sin-destino» en `.github/correcciones.js` y sus casos en `.github/notif-ajustes.js`.
