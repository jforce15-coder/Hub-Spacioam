# 075 · Para ti: Pendientes abre en «Lo que necesito de ti» y solo trae pruebas de elegir
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan

## Contexto
Juan no respondía las decisiones porque estaban repartidas: unas en Temas, otras en Tareas, otras en el registro de
proyectos, y unas 86 pruebas «por probar» de cosas ya unidas tapaban las pocas que de verdad pedían su elección.

## Decisión
Juan, 17-dic-2026, tal cual: «al momento de yo entrar al botón de pendientes, yo ahí debería de ver todo actualizado lo que
tú necesitas de mí… quiero quitar de ahí todas las pruebas de cosas que ya se implementaron… solo las pruebas de ABC… tiene
que estar súper claro cuál es el CTA».
- El botón de Pendientes abre siempre en **Para ti** («Lo que necesito de ti»), la primera opción del menú del Centro de
  mando. Temas, Tareas, Pruebas, Mapas y Reportes siguen al lado.
- La lista se arma en cada apertura con lo fresco del Hub: lo que pide su sí (Decidir: registro de proyectos, Alma, Claudio)
  y las **pruebas de elegir** (A · B · C) que de verdad lo esperan. Por Proyecto › Subproyecto, lo urgente primero.
- Cada tarjeta dice en grande el **CTA** (un verbo: «Elige una», «Responde», «Mira la prueba y elige», «Pon la llave»,
  «Revisa y aprueba», «Di une»), qué es, el porqué en corto y el control ahí mismo. La opción recomendada va marcada.
- Las **pruebas de producto** (lo ya hecho que falta ver funcionar) no van a Juan: las prueban los bots después de unir.
  Ni Pendientes ni `pruebas_para_juan` las traen; `proyecto_upsert` lo avisa al guardarlas.
- La vista **Pruebas** trae solo pruebas de elegir (Juan, 22-dic-2026: «En pruebas hay muchísimas que no son pruebas ABC, sino
  solo para ver alguna funcionalidad implementada. Esas las quiero quitar de ahí. Solo quiero ver pruebas ABC o de diferentes
  opciones múltiples en donde yo pueda escoger»): **Por elegir** (las que esperan su elección; la que abrió sin elegir se queda
  hasta que elija) y **Ya elegiste**, plegada. Un prototipo suelto entra solo si trae botones A · B · C.
- Quién entra lo decide **un filtro único** en el Hub, `phEsperaEleccion_`: la pantalla, el número de Novedades y
  `pruebas_para_juan` lo usan. Lo demás no se borra: queda en el Historial de pruebas (Novedades lo muestra por fecha).
- El número del botón es lo que de verdad espera a Juan (Decidir + pruebas de elegir); las notificaciones no suman.
- Pendientes **nunca se abre solo** al entrar a la app, ni cuando algo es urgente (Juan, 17-dic-2026: «No, no me gustaría
  que se abra solo»). Solo cuenta el número del botón; se abre cuando Juan lo toca.
- Lo que Juan **ya respondió** se ve leído (Juan, 17-dic-2026): la tarjeta muestra en grande lo que eligió («Elegiste B · Lista»,
  «Respondiste: …», con su hora), pasa a leída (tono apagado, marca de listo, sin CTA ni botones) y baja a **Ya respondiste**
  (las de hoy, plegable). Una sola pieza (`pvLeida`) en Para ti y en las demás vistas del Centro de mando. El número no las
  cuenta. Cuenta igual lo elegido en la prueba, la voz o el chat: el Hub lo trae en `respondidas` (`pendRespondidas_`).
- El **título** de cada tarjeta lleva 4 palabras o menos y cabe en una línea, sin cortarse y nunca con «…» (Juan, 17-dic-2026).
  Sale de `titulo_corto` (el del proyecto, el `guion.titulo` de la prueba o `tituloEnCuatro_` del nombre largo, la misma regla
  de las pruebas); el título largo pasa al porqué. En la pantalla, una línea que no desborda (`nowrap`, sin «…»).

## Por qué
Una sola puerta con una sola pregunta por tarjeta: Juan entra, ve qué le toca y lo resuelve ahí. Lo que no pide nada de él
es ruido y hace que lo importante se pierda.

## Lo que no se toca
- No vuelvas a meter pruebas de producto en Pendientes, en la vista Pruebas ni en `pruebas_para_juan`, ni escribas otro filtro: usa `phEsperaEleccion_`.
- No quites el CTA de la tarjeta ni hagas que Pendientes abra en otra vista.
- No agregues apertura automática de Pendientes (al entrar, al cargar, con algo urgente).
- No copies la regla del título: usa tituloValidar_ / tituloEnCuatro_ de `apps-script/pruebaguiada.js`.
- Lo revisan `.github/pendientes-para-ti.js` y `.github/pruebas-historial.js` (punto 10).

## Dónde vive
- `js/sa-nav.js` (pvParaTi, pvParaTarjeta, pvParaJuntar, pvCta, pvRecomendada, pendNumero, pvLeida, pvYaRespondiste)
- `apps-script/pendientes.js` (pendCta_, pendVestir_, pendPruebasDeJuan_, pendParaJuanRobot_, pendRespondidas_, pendResponderAnotado_)
- `apps-script/pruebaguiada.js` (tituloValidar_, tituloEnCuatro_, pruebaTituloDe_: la única regla del título corto)
- `apps-script/pruebahistorial.js` (phEsperaEleccion_, pruebaHistorialApi_, pruebasParaJuan_ · PJ_PRODUCTO_) y `apps-script/registro.js` (aviso en regUpsert_)
