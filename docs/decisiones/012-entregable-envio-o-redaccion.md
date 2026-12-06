# 012 · Un mensaje sale con la orden de Juan: el modelo razona el entregable, no busca palabras de sí
**Estado:** vigente
**Fecha:** 6-dic-2026 · **Quién decidió:** Juan

## Contexto
El 6-dic Juan pidió en dos llamadas un mensaje a una huésped. En la primera dictó «hay que explicarle a ella…» y la voz
preguntó «¿Quieres que lo envíe ahora?» antes de pasarlo; el juez vio una pregunta sin contestar y lo dejó como borrador.
En la segunda dijo todo de corrido y terminó en «mándalo tú» (ya arreglado en #1388). Es la segunda corrección del mismo
tipo (la primera, 2-dic, «LA ORDEN SIGUE VIVA»). Juan: «cualquier palabra vale: claro, sí, está bien… Pero si yo le digo
"envía un mensaje" ya le estoy dando la instrucción: no me tiene que preguntar ni mandar el borrador. Distinto si le digo
"prepárame un borrador" o "un texto": ahí el entregable es el texto. Tenemos que entender cuál es el entregable.»
Y después: «el problema no es la lista, es un problema de razonamiento».

## Decisión
- La guardia de envíos la decide el **modelo rápido razonando**, no una lista de palabras ni de acciones. Lee la
  conversación (lo que dijo Juan y lo que le dijo Alma, sin las notas de la app) y el pedido, con tres criterios:
  1. **Resultado final:** ¿qué quiere Juan tener al terminar: que el mensaje le llegue a alguien (envío), un texto para
     revisarlo (redacción), saber algo (consulta) u otra cosa? Si pidió que le llegue a alguien, esa ya es su instrucción,
     aunque la voz le haya preguntado después.
  2. **Costo:** ¿ejecutarlo gasta dinero o créditos, o no se puede deshacer? Solo entonces pide su sí.
  3. **Retiro:** ¿después dijo que no, que espere o que lo cambie?
- Su razonamiento corto queda en la traza (robot `envio_juez_traza`, 6 h, sin lo que dijo Juan) para revisar las malas.
- Las reglas viejas (envioTurnoConfirma_) quedan **solo de red** si el modelo no contesta, falla o está apagado
  (propiedad ENTREGABLE_MODELO = 0): una pregunta nunca envía, una orden clara envía y lo demás pregunta «¿Lo envío?».

## Por qué
Juan ya confía en cómo redacta Alma: pedirle un segundo sí a un mensaje que él ordenó es fricción, y dejarlo como borrador
hace que el huésped espere (el 6-dic esperó más de una hora). Cada lista de palabras dejaba fuera la siguiente forma de
decir lo mismo; el razonamiento sobre el resultado final no depende de cómo lo diga.

## Lo que no se toca
- Sin el modelo, una pregunta de estado nunca envía y lo que no es una orden clara pregunta (la red).
- Lo que gasta dinero o créditos, o no se deshace, sigue pidiendo su sí.
- Sin transcripción no se juzga la llamada: no sale (falla cerrado).

## Dónde vive
- `apps-script/entregable.js` (ENTREGABLE_SYSTEM_, entregableDe_, envioJuzgar_, la traza)
- `apps-script/envioconfirma.js` (la conversación de la llamada, la red sin modelo, envioLlamadaOrdenViva_)
- `apps-script/enviodirecto.js` (el envío directo pregunta al mismo juez; envioPideVer_ en la red)
- `apps-script/guardia.js` (el «me encargo» al colgar)
