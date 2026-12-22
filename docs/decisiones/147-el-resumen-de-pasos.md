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
  detalle y «Ver todo» lo amplía.
- **Los pasos son lo que pasó**: salen de las acciones que el turno ya registra, de lo que Alma consultó sin error y del
  historial del Progreso (Claudio). Cada uno con su hora. No se le pide nada a la IA, así que no cuesta más por mensaje.
- **En el chat** va bajo la respuesta de Alma cuando hizo o revisó algo; un saludo no lo lleva. Cuando Alma vuelve con la
  respuesta de una solicitud anterior, el resumen empieza en «Recibí tu pedido» de esa solicitud (hasta 48 horas atrás).
- **«Seguir»** abre un campo ahí mismo y manda el texto a esa misma solicitud (`seguir` en chatEnviar), como un pedido, no
  como una pregunta de estado. Desde Lo que pienso lleva al chat con Alma, donde queda guardado.

## Por qué
Con dos listas de pasos (una para narrar y otra para el chat) terminarían contando cosas distintas. Y si los pasos los
redactara la IA, costarían en cada mensaje y podrían contar algo que no pasó.

## Lo que no se toca
- Nunca el nombre de una herramienta, el razonamiento, códigos de puerta, claves, teléfonos, correos ni enlaces: una acción
  que no se conoce se dice en general y una herramienta que no está en `PASOS_LEE_` no sale.
- Lo que falló se dice como intento («Quise escribirle») con su motivo, y lo que espera para salir no se cuenta como enviado.
- `ctx.hechas` no lleva las consultas: otras piezas la leen para saber qué se hizo. Van aparte, como acción interna.
- «Narrar» sigue igual; su lista solo se ve mientras narra.

## Dónde vive
- `apps-script/pasosresumen.js`; lo llaman agente.js y rapido.js (anotar), Código.js (guardar), chat.js y ui.js (chat) y piensa.js.
- `js/sa-pasos.js`; lo usan js/sa-chat.js y js/alma-piensa.js. «Seguir» pasa por js/alma-client.js y js/sa-nav.js.
- Check: `.github/resumen-pasos.js`

## Cómo se revisó
Con dobles sobre las funciones reales, y con capturas de datos de ejemplo en iPhone (390 px) y iPad (1024 px): en curso,
terminado, con error, sin pasos, ampliado y con el campo abierto.
