# 185 · Sin Claude, contesta un modelo abierto con supervisores, y solo consultas de administradores
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué: seguir con otro sistema cuando uno se queda sin créditos, con supervisores y guías del Consejo) · Claude (técnica: cómo)

## Contexto
Con Claude directo y su respaldo de Google caídos, todo pedido esperaba en la cola, también una consulta sencilla. Juan: «cuando no hay
créditos en un sistema debemos ir con el otro disponible y si no está a la altura de la tarea debemos aplicar supervisores para revisarlo
con diferentes guidelines (los define el consejo). En estos casos no podemos esperar resultados perfectos». Los modelos abiertos solo
atienden consultas de administradores y sin datos de huéspedes.

## Decisión
- **Un peldaño más en la escalera**: Claude directo → el mismo Claude por Google → el cerebro de respaldo → la cola.
- **La compuerta es una lista de lo que sí entra** (`ABIERTO_TEMAS_`): el reporte del mes, el gasto y el cupo, cómo se hace un proceso y preguntas
  generales. Un administrador, por escrito, una pregunta que se entiende sola. Una orden, un nombre desconocido, un código o la duda: no entra.
- **Ese modelo ve solo la pregunta**: ni la conversación, ni la memoria, ni el prompt. Las herramientas son las de su tema, de solo leer, y lo que
  devuelven se limpia antes; si trae algo de un huésped, se para todo.
- **Primero revisa el código** (`abiertoRevisar_`): cifras, fechas, nombres y enlaces que no salen de las herramientas, y decir que hizo algo.
- **Luego dos supervisores a la vez** (`abiertoSupervisar_`): miembros del Consejo con su propia lista de chequeo, según el tema. Piensan con el otro
  modelo abierto, nunca con el que escribió. Detiene lo CRÍTICO y lo ALTO; lo MEDIO y lo BAJO sale igual. Si uno no contesta, no sale.
- **Una corrección como mucho.** Si pasa, sale con su aviso. Si solo una parte se sostiene, sale esa parte y el pedido espera en la cola. Si no, a la cola.
- **Hoy los supervisores pasan siempre**: `ABIERTO_ALCANZA_` está vacía. Los mínimos del Modelo Alma (Decisión 182) son de arranque y miden al esfuerzo
  más alto, y aquí se escribe sin pensar largo: no hay dato que diga que alcanza. Una entrada nueva va con un PR y un examen propio.
- **Topes**: 60 segundos para empezar la última llamada, 200 llamadas al día (`IA_ABIERTO_TOPE_DIA`) y su gasto en IA_USO. `IA_ABIERTO` = 0 lo apaga.

## Por qué
Una consulta de gasto no tiene que esperar a que vuelva Claude. Un modelo menos capaz se equivoca sobre todo en inventar datos y en decir que hizo
algo: eso lo ve el código sin gastar nada. Lo que el código no ve lo miran dos pares de ojos distintos, y uno no se revisa a sí mismo.

## Lo que no se toca
- Huéspedes, envíos y pagos siguen solo con Claude hasta que Juan diga otra cosa. Un tema o una herramienta nueva entra con un PR, si no devuelve nada de huéspedes.
- Los permisos y las confirmaciones: toda herramienta pasa por `agEjecutar_` y `herrSoloLee_`.
- La cola y la retoma de la Decisión 183. La voz no usa este peldaño: no puede esperar a los supervisores.

## Dónde vive
- `apps-script/cerebroabierto.js`: la compuerta, las llamadas, las dos revisiones, los topes y el robot.
- `apps-script/ia.js`: iaSinCerebro_ lo intenta antes de la cola.
- `apps-script/consejo.js`: consejoEncargo_ acepta lo que devolvieron las herramientas.
- `apps-script/llaves.js`: el interruptor IA_ABIERTO.

## Cómo se cuida
`.github/cerebro-abierto.js` corre el bucle del chat con los dos Claude caídos y dobles de internet. Quitando cada protección, su caso cae.
