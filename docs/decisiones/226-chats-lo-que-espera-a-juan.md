# 226 · Chats: lo que espera por Juan, y cada tema en su chat
**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué: «tenemos muchas cosas pendientes y no estamos logrando resolver porque hay demasiada información… solo nos debería de aparecer lo que nosotros tenemos que contestar… lo más importante hasta arriba… no mezclar con otros temas») · Claude (cómo)

## Contexto
Lo que necesitaba a Juan salía en ocho pantallas (Centro de mando, La lista de Alma, Proyectos, Agentes, Claudio, la Bandeja, la ventanita
del aviso y Notificaciones), con lo que no necesitaba nada mezclado en el mismo sitio. Un aviso abría una ventanita sin su historia: había
que recordar por qué Alma preguntaba.

## Decisión
**Chats** es el lugar principal: una capa del inicio, en el menú justo después de Navegación (lo que Juan pidió primero ahí no se mueve), solo del administrador principal.
- **Te esperan**, 5 como mucho. Entra lo que cumple una de cuatro: es una decisión suya, es dinero, hay alguien esperando o tiene un plazo. Cada
  una dice su porqué. El orden es el puntaje de La lista de Alma más el peso de ese motivo (`CHATS_PESO_`).
- Lo demás va callado, en «Lo que no necesita nada de ti», agrupado por su motivo. Nada se esconde sin decir por qué.
- **Alma · Claudio · Equipo de desarrollo · Consejo** tienen la misma forma: lo que espera, lo que va y lo terminado. Las **personas** van en
  su pestaña, solo las que Juan tiene que contestar; el resto es un renglón.
- Un tema se abre en la **pantalla única del chat** (Decisión 230) con su propio historial, hacia arriba hasta el pedido original. Tocar
  un aviso abre ese mismo chat; si el tema ya no está guardado, abre lo de siempre.
- Contestar usa las mismas acciones del Centro de mando (`pendienteResponder`, `opEnviar`): no hay otra lista ni otro estado.

- La tarjeta de un tema sale siempre de la lista al día. En Chats, la respuesta lleva la huella de la tarjeta que se ve; la
  huella cubre toda la tarjeta: pregunta, texto y opciones. Si algo cambia, la tarjeta se arma de nuevo y lo dice.
- El tema se toma de su dueño, y el nombre del trabajo viaja como dato cuando se le escribe a Claudio.
- Un aviso de Claudio o del Consejo lo firma quien lo escribe, con su tema; con el texto tapado, solo «Alma». Su texto es lo
  que dijo (la duda, la respuesta o lo que pasó), con la limpieza de todo aviso; un trabajo de un huésped, de un acceso, de dinero
  o de otra persona sale con un aviso general, sin tema ni detalle.

## Por qué
Una sola pregunta por pantalla: «¿qué espera por mí?». Cinco se resuelven; cincuenta se ignoran. El historial de un solo tema quita la duda
de por qué Alma pregunta sin tener que buscar.

## Lo que no se toca
- El Hub decide por la sesión: a quien no es el principal, `chats` no le da nada. No lo pases a la página.
- No subas el tope de 5 ni metas avances en «Te esperan»: para eso está el renglón de lo callado.
- No dibujes otra conversación aquí: la única es la del chat.
- La última copia (`pcUltima_`) es solo para leer: no le quites `inert`.

## Dónde vive
- `apps-script/chats.js`
- `js/sa-chats.js`
- `js/sa-destino.js`
- `.github/chats.js`
- `.github/chats-navegador.js`
