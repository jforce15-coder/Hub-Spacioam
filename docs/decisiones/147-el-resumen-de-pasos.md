# 147 · El resumen de los últimos 5 pasos va siempre a la vista, en el chat y en Lo que pienso, y desde ahí se sigue
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: la opción C, línea de tiempo de 5 puntos) · Claude (técnica: cómo)

## Contexto
Juan: «Las cosas que narra Claudio de las cinco cosas que hizo: que siempre esté disponible, sin presionar narrar, tal vez
minimizado para ampliarlo. Y después de cada solicitud, y cuando Alma cierre una anterior, poner minimizado algo así: sus
últimos cinco pasos, qué hizo, qué asignó, a quién se lo mandó, y que desde ahí se le pueda dar seguimiento.»

## Decisión
- **Una pieza arma y una pinta.** `pasosArmar_` (apps-script/pasosresumen.js) da la forma `{ de, estado, pasos, seguir }` y
  `SAPasos.pintar` (js/sa-pasos.js) la pinta, en el chat con Alma y en Lo que pienso.
- **Plegado se ve la línea de tiempo** (hasta 5 puntos con su persona) y el detalle del último; tocar un punto cambia el
  detalle y «Ver todo» lo amplía. Con un solo paso, solo el detalle.
- **En el chat, solo la tarjeta más reciente sale completa**; las de antes quedan en una línea («Últimos 5 pasos · Ver todo»)
  que se amplía al tocar. Una que estás usando no se encoge, y al repintar el chat vuelve lo abierto, lo escrito y el foco.
- **Una sola lista de pasos.** Narrar lee los pasos de esta misma tarjeta y marca el punto que suena.
- **Los pasos son lo que pasó**: salen de las acciones que el turno ya registra, de lo que Alma consultó sin error y del
  historial del Progreso (Claudio). Cada uno con su hora. No se le pide nada a la IA, así que no cuesta más por mensaje.
- **En el chat** va bajo la respuesta de Alma cuando hizo o revisó algo; un saludo no lo lleva. Cuando Alma vuelve con la
  respuesta de una solicitud anterior, el resumen empieza en «Recibí tu pedido» de esa solicitud (hasta 48 horas atrás).
- **«Seguir»** abre un campo ahí mismo y manda el texto a esa misma solicitud (`seguir` en chatEnviar), como un pedido, no
  como una pregunta de estado. Desde Lo que pienso lleva al chat con Alma, donde queda guardado.
- **Un «sí» desde «Seguir» vale solo para esa solicitud.** Cada borrador guarda su tema y, en ese turno, uno de otra
  solicitud (o sin tema conocido) no existe: ni se manda ni se toca, y la herramienta que envía se niega (`borradorVale_`,
  `borradorSiAjeno_`). También si el turno sigue en segundo plano. Un pedido para Claudio escrito desde «Seguir» con otro
  borrador de Claudio abierto se suma a ese borrador y se muestra entero antes de mandarlo, como en el resto del chat.
- **Lo que vuelve después lleva el tema de donde salió**: el mensaje programado (columna `tema_id`), lo que Alma escaló y el
  encargo cerrado. Un programado de antes de esta columna, o pedido en el primer mensaje de una solicitud que aún no tenía
  tema, sale sin él: su tarjeta muestra solo ese paso y no trae «Seguir».
- **El mensaje de Claudio al terminar** guarda el resumen de su pedido ya armado (`pasosDeClaudio_`), con su «Seguir».

## Por qué
Con dos listas de pasos (una para narrar y otra para el chat) terminarían contando cosas distintas. Y si los pasos los
redactara la IA, costarían en cada mensaje y podrían contar algo que no pasó.

## Lo que no se toca
- Nunca el nombre de una herramienta, el razonamiento, códigos de puerta, claves, montos, teléfonos, correos ni enlaces. Las
  frases salen de una tabla por tipo de acción (`PASOS_FRASES_`: lo que hizo y lo que quiso hacer); el resumen interno nunca
  se copia. Si el texto habla de un acceso, el detalle dice «Con los datos de acceso». Un tipo nuevo sin su fila no pasa el check.
- Lo que falló se dice como intento («Quise escribirle») con su motivo en simple o solo «No se pudo», nunca el error técnico, y lo que espera para salir no se cuenta como enviado.
- `ctx.hechas` no lleva las consultas: otras piezas la leen para saber qué se hizo. Van aparte, como acción interna.
- Los pasos en segundo plano se guardan en la escritura que la órbita ya hace, sin un candado más por herramienta.

## Dónde vive
- `apps-script/pasosresumen.js`; lo llaman agente.js y rapido.js (anotar), Código.js (guardar y «Seguir»), chat.js y
  ui.js (chat), paraclaude.js y piensa.js. Los borradores: enviohuesped.js, prometer.js, consultas.js, chat.js y envioconfirma.js.
- `js/sa-pasos.js`; lo usan js/sa-chat.js y js/alma-piensa.js. «Seguir» pasa por js/alma-client.js y js/sa-nav.js.
- Check: `.github/resumen-pasos.js` y, con navegador, `.github/resumen-pasos-navegador.js` (bots, después de unir)

## Cómo se revisó
Con dobles sobre las funciones reales, y con capturas de datos de ejemplo en iPhone (390 px), iPad (1024 y 1366 px) y
computadora (1440 px): en curso, terminado, con error, sin pasos, ampliado y con el campo abierto. El teclado se mide en
la página de verdad con `.github/resumen-pasos-navegador.js` (390 × 844; la ventana que se achica, como en la app, y solo el
visor, como en Safari): el campo, «Enviar» y los pasos a la vista y sin la roca encima. En un iPhone de verdad, todavía no.
