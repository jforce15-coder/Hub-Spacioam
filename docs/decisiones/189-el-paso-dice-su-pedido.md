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
- **El sí de Juan es de un pedido**: el Hub lo guarda con su pedido y confirma un toque solo si coincide (además del anuncio y
  los 30 min). Cada sí lleva su número (`permiso`); en la pestaña prestada la app lo gasta en un toque.
- Los demás pedidos siguen como en la 079: en las pestañas de Los 4, con su almacén aparte.

## Por qué
La pestaña de Juan tiene sus sesiones abiertas: lo que se hace ahí es en su nombre. Con el pedido en cada paso la regla se
cumple en el código de los dos lados y no depende de que el orden de los pasos salga bien.

## Lo que no se toca
- No tomes el pedido de lo que manda el agente o el robot: solo del motor (`af.pedido` en cuatrolanzar.js).
- No hagas que la app acepte un paso sin pedido en la pestaña prestada, ni para una prueba.
- No subas a la bitácora ni al reporte lo que había fuera del sitio: solo la frase de siempre.
- El sí para abrir un sitio no seguro sigue como en la 097: es del sitio y no sirve para tocar.

## Dónde vive
- `apps-script/sesiones.js`: sesEncolar_ (pedido y permiso del paso), sesEntregar_, sesPedirPermiso_ y sesPermiso_.
- `apps-script/cuatrolanzar.js`: el pedido sale del motor con la pestaña y con pedir_permiso.
- alma-app (otro repo): PrestamoReglas y SesionAgente, con su prueba en Pruebas/NavegadorIsla.
- `.github/sesiones.js`, sección 21.
