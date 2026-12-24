# 189 · Cada paso dice de qué pedido es, y la pestaña de Juan solo se presta para el suyo
**Estado:** vigente
**Fecha:** 24-dic-2026 · **Quién decidió:** Juan (qué: pedir algo en la página que tiene abierta y que se haga ahí) · Claude (técnica: cómo)

## Contexto
La Decisión 079 dejó a Los 4 siempre en sus propias pestañas, nunca en la de Juan. El 23-dic-2026 Juan eligió «Alma en la isla»:
estar en una página «y a partir de ahí dar el comando», con la sesión que ya tiene abierta. Para eso el Navegador trabaja un
rato en esa pestaña. Eso pide saber siempre de quién es cada paso y para qué fue cada sí.

## Decisión
- **Cada paso lleva su pedido** (`pedido`): lo pone el Hub desde el motor, nunca el agente ni quien manda una prueba. Una prueba
  del robot y la Base van sin pedido.
- **La app presta la pestaña solo a los pasos de ese pedido.** Si el pedido falta o es otro, el paso va en la pestaña del agente
  y el préstamo termina. Con un Hub que todavía no manda `pedido`, no hay préstamo: se trabaja como antes.
- **El préstamo es de un solo sitio**, el mismo con o sin «www», y nunca de un buscador. La página se revisa en el momento de
  leer o tocar y otra vez antes de contestar: fuera del sitio no se corre nada ni sale nada de lo leído.
- **En la pestaña de Juan, lo delicado lo toca Juan.** El agente nunca toca ni abre ahí algo que borra, paga, envía, cancela o cierra
  la sesión, con sí o sin sí: lo deja a la vista y resaltado, y dice «Te toca a ti: Eliminar · Ana» (`te_toca` con motivo `boton`).
  Juan ya está mirando esa página: lo toca con su dedo. El pedido sigue solo cuando la página lleva unos segundos quieta después
  de su toque, o cuando él dice «Listo». Un toque del agente o de la página no cuenta como suyo. Después, el agente primero mira.
- **En las pestañas de Los 4, el sí de Juan es para lo que leyó**: un botón o una dirección, de un pedido, en un anuncio, por 30 min y una sola vez. El Hub
  lo confirma solo para ese botón o esa dirección y le dice a la app qué sí es (`permiso`) y a qué paso contestó (`permiso_de`).
  La app lo gasta una vez, y la página comprueba en el mismo toque que sea el mismo elemento, en su fila y en esa carga.
  Si no se puede saber de cuál fila es, no se acepta un sí: también le toca a Juan.
- **La pregunta sale de la app, no del agente**: primero se da el paso, la app se detiene y dice qué botón y qué fila, o qué
  ruta. Eso lee Juan; lo que dice el agente va aparte. Sin un paso detenido no hay pregunta.
- **Pagar, contratar y firmar no se piden nunca**, por lo que dice el botón o la ruta y no solo por lo que dice el agente. Si lo que
  se ve y lo que se lee en voz alta son distintos, la app manda los dos y se revisan los dos.
- **Las nuevas primero, solo al reemplazar fotos.** Lo demás que se borra lo dice en la pregunta: «sin reemplazo».
- **Una sola lista de lo delicado** en la app (`DelicadoReglas`), para el texto del botón, el destino de un enlace y «abrir».
- Los demás pedidos siguen como en la 079: en las pestañas de Los 4, con su almacén aparte.

## Por qué
La pestaña de Juan tiene sus sesiones abiertas: lo que se hace ahí es en su nombre. Con el pedido en cada paso la regla se
cumple en el código de los dos lados y no depende de que el orden de los pasos salga bien.

## Lo que no se toca
- No tomes el pedido de lo que manda el agente o el robot: solo del motor (`af.pedido` en cuatrolanzar.js).
- No hagas que la app acepte un paso sin pedido en la pestaña prestada, ni para una prueba.
- No subas a la bitácora ni al reporte lo que había fuera del sitio: solo la frase de siempre.
- No vuelvas a armar la pregunta con las palabras del agente, ni a dar un sí por tiempo para varios botones.
- No vuelvas a aceptar un sí en la pestaña prestada: ahí lo delicado es del dedo de Juan.
- El sí para abrir un sitio no seguro sigue como en la 097: es del sitio y no sirve para tocar.

## Dónde vive
- `apps-script/sesiones.js`: sesEncolar_ (pedido y permiso del paso), sesEntregar_, sesResultado_ (lo que vio la app),
  sesPedirPermiso_ y sesPermiso_.
- `apps-script/cuatrolanzar.js`: el pedido sale del motor con la pestaña y con pedir_permiso.
- alma-app (otro repo): PrestamoReglas, PermisoReglas (y TocaJuan), DelicadoReglas, SesionAgente y las manos, con sus pruebas en
  Pruebas/NavegadorIsla y Pruebas/Manos.
- `.github/sesiones.js`, sección 21.
