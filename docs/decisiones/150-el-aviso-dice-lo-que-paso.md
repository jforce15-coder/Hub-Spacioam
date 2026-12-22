# 150 · El aviso dice qué pasó, al tocarlo sale ya, y nadie habla encima mientras se revisa
**Estado:** vigente
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)
**Cambia en parte:** la 090 (a dónde lleva el resultado de un pedido y el texto genérico) y la 117 (lo informativo se lee en la ventanita si Juan tocó su notificación).

## Contexto
Juan, 22-dic-2026:

> «La notificación solo dice Alma te mandó un mensaje, pero no dice nada. Y… si hacemos tap en esa notificación, realmente
> nada pasa. Como que me lleva a la pantalla de inicio, a veces carga algo, pero se tarda demasiado en cargar, no carga en
> automático lo que deberíamos de ver, que es la notificación. Y si la persona hizo tap en la notificación, deberíamos
> ponerle mute a las notificaciones de voz mientras la persona está revisando esa notificación.»

Causas:
- La vista previa «solo desbloqueado» se trataba como «nunca»: el push salía siempre con el texto genérico.
- La push de la web abría la raíz del Hub (más de 1 MB) solo para saltar al inicio, y el inicio esperaba a cargar todo.
- La ventanita esperaba la respuesta del Hub para pintarse, y lo informativo no se pintaba: iba a una lista.
- El resultado de un pedido abría el chat y le preguntaba a Alma qué había pasado, aunque el aviso ya lo decía.
- Nada le decía a la app que Juan estaba leyendo un aviso.

## Decisión
- **Contenido:** `notifVeTexto_` (apps-script/notifajustes.js) es la única que decide. «Siempre» y «solo desbloqueado» van
  con su texto; con el teléfono bloqueado lo tapa el iPhone (Mostrar previsualizaciones). «Nunca» dice solo el tipo
  (`notifGenerico_`), sin nombres ni datos. Nada sale sin limpiar (`avisoFuera_`, apps-script/avisotexto.js): ni códigos,
  correos o teléfonos; lo de tarjetas, sin montos ni dígitos (Decisión 131). Si el iPhone muestra las previsualizaciones
  «siempre» y Juan eligió «solo desbloqueado», la app la tapa ella.
- **Destino:** `pushDestino_` va directo a `/alma/inicio.html?ver=…`. `avisoAbrir_` lleva al aviso mismo (`av:<id>:<hora>`)
  salvo una conversación de huésped o una tarjeta que pide un sí. Lo que terminó en segundo plano se lee desde su tarjeta,
  en la misma ventanita. El chat del pedido queda en «Ver todo». La push de una conversación (`?conv=`) sigue por la raíz:
  en la computadora la raíz es su lugar.
- **Al tocar:** `SADestino.abrir(t, id, previo)` pinta la ventanita en ese momento con lo que decía la notificación (la app
  lo manda en `previo`); la web, sin el texto, dibuja el lugar donde va. Sale aunque el inicio esté abriendo. El Hub la
  completa después; mientras carga no se marca leído.
- **Voz:** `SADestino.revisar()` le dice a la app cada 8 s que Juan sigue ahí. Los avisos hablados esperan en su fila; no se
  pierden. El que tocó no se dice. Se acaba al cerrar, al salir de Alma, si la página muere o a los 10 minutos.

## Por qué
La dirección de una notificación sigue llevando solo ids (Decisión 089): el texto va en el push, nunca en la dirección.

## Lo que cuesta
Con «solo desbloqueado», el texto del aviso ahora viaja por OneSignal (antes salía el genérico). Vale para todos los
administradores; en la web y Android cada teléfono decide qué muestra bloqueado.

## Qué se descartó
- Abrir con «focus» en vez de «navigate» en la web: si iOS durmió la página, el toque se pierde (Decisión 089).
- Tirar los avisos hablados que lleguen mientras se revisa: uno urgente se perdería.

## Lo que no se toca
- En la dirección de una notificación, solo ids.
- «Nunca» no lleva nombres, textos ni datos.
- `revisar()` siempre tiene fin: cerrar, 20 s sin abrir nada o 10 minutos.

## Dónde vive
- `apps-script/notifajustes.js`, `apps-script/pushapp.js`, `apps-script/pushdestino.js`, `apps-script/voz.js`, `js/sa-destino.js`
- La app (alma-app): NotifPush, AjustesNotif, MomentoAviso y ModoCalle.
- Revisión: `.github/notif-ajustes.js`, `.github/push-app.js`; con navegador, `.github/aviso-al-tocar-navegador.js`.
