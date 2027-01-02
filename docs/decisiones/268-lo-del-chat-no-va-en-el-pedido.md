# 268 · Lo que pasa en el chat no va en el pedido a Desarrollo
**Estado:** vigente
**Fecha:** 31-dic-2026 · **Quién decidió:** Claude (técnica); la regla de que en GitHub no va nada personal es de Juan

## Contexto
Un pedido a Desarrollo tiene dos salidas: el issue de GitHub, que es público, y la instrucción que recibe Claudio, que es privada.

## Decisión
- Lo que Alma contestó, las herramientas que usó y su última respuesta van solo en la instrucción (`escalarPrivado_` →
  `inp.privado`). En el issue queda lo que pidió Juan y por qué se escaló.
- Todo texto que el Hub escribe como pedido o comentario en GitHub pasa por `pedidoPublico_`: sin correos, teléfonos ni códigos.
  Los montos se quedan: un pedido puede ser sobre un precio.
- Los pedidos a Desarrollo llevan solo las palabras de Juan; sin un pedido suyo, un texto fijo. Lo que redactó Alma va en lo
  privado, como «Entendió» (`escalarDeAlma_`).
- Si el pedido espera y sale después con el reintento, la fila guarda solo el texto público; lo que redactó Alma vuelve de la tarea
  del agente (`escalarPrivadoDeFila_`) y lo demás del chat no va.

## Por qué
- Claudio necesita ese contexto para no repetir lo que Alma ya probó; quien mira el repo, no.

## Lo que no se toca
- Un dato nuevo del chat va en `escalarPrivado_`, nunca en `escalarJson_`.
- Nada escribe un pedido en GitHub sin `pedidoPublico_`. Lo cuida `.github/escalar-sola.js`.

## Dónde vive
- `apps-script/escalar.js` (la parte privada) · `apps-script/paraclaude.js` (el filtro de lo que sale a GitHub) · `apps-script/agentes.js` (los
  pedidos a los agentes).
- `.github/escalar-sola.js` (la prueba).
