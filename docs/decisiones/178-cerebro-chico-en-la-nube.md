# 178 · El cerebro chico en la nube mira en sombra, fuera del turno y con el mismo contrato
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué: agentes chicos que contestan en segundos, con un cerebro chico propio en la nube, primero medidos sin mandar nada) · Claude (técnica: cómo)

## Contexto
Juan, 23-dic-2026: agentes pequeños, con instrucciones limitadas, que contesten en segundos lo conocido y suban lo difícil, y que
el cerebro chico sea propio, en la nube y dentro del iPhone y el iPad. Primero el plan y una prueba en sombra, sin enviar nada.
El agente chico ya vivía en sombra (Decisión 172), pero decidía solo con reglas: no había números de cómo decide un modelo de verdad
ni de cuánto tarda. La IA local en la nube de la Decisión 120 vive apagada y tarda minutos en prender: no sirve para contestar en
segundos. Lo del iPhone y el iPad va aparte, en la app (su cerebro local, apagado de fábrica).

## Decisión
- **Un modelo abierto en Vertex AI** (DeepSeek de fábrica desde el 23-dic-2026, porque Google retiró el Qwen de antes; `CHICO_NUBE_MODELO` y `CHICO_NUBE_REGION` lo cambian sin PR), con la misma
  cuenta de servicio de Google que ya usan el cerebro y el respaldo de la IA (`cerConfig_`). Ninguna llave nueva, ningún servidor nuestro.
- **El mismo contrato que el agente chico**: recibe lo que da `chicoEntrada_` (la pregunta sin correos, teléfonos ni códigos; los datos,
  solo si existen) y lo que devuelve pasa por `chicoValidar_`. Un texto alrededor del JSON, un campo de más o un tema inventado suben.
  Nunca escribe nada para el huésped. La pregunta va como dato en un JSON, aparte de las instrucciones.
- **Más limpia que un aviso** (`chicoNubeLimpia_`): sin el nombre del huésped, la propiedad ni el apartamento del turno, sin tiras de
  3 dígitos o más y sin palabras que mezclan letras y dígitos (un código de reserva). Al modelo le basta el tema.
- **Solo lo que el código no subió antes** (`chicoVeto_`): en vivo el código va primero, así que medir lo demás no dice nada.
- **Fuera del turno**: el turno solo aparta la pregunta limpia en una cola de la caché (5 min como mucho, 20 preguntas, con candado al
  tomarla) y, al final de la cola de cada minuto, se le pregunta a la nube: 6 por minuto y 9 s como mucho. El huésped no espera más.
- **Solo números**: `ALMA_CHICO_NUBE` anota qué dijeron las reglas y la nube, si coinciden, el nivel que dio la IA de hoy, el estado,
  cuánto tardó y el código. La pregunta limpia vive solo en la caché, como mucho 5 min, y se borra al leerla; en la hoja no queda.
- **Con tope**: `CHICO_NUBE_TOPE_DIA` (300 de fábrica) y el gasto en IA_USO. Va por el canal «Mejoras y fondo», que la reserva del
  cupo de Google para antes que a los huéspedes.
- **Apagado de fábrica**: `CHICO_SOMBRA_IA` en Ajustes › Diagnóstico, y solo con `CHICO_SOMBRA` también encendido.
- El robot `chico_sombra` trae su parte «nube»: cuántas, cuántas coinciden, cuántas habría contestado con un ROJO de la IA y el tiempo.
  `chico_nube_probar` hace una pregunta de verdad, a DeepSeek o a Gemma 4 (`modelo`), para ver si responde, sin guardar la frase (10 por hora, con el cupo de fondo).

## Por qué
Para que un agente chico conteste solo hace falta saber, con números, que acierta y que tarda segundos. Medirlo en la cola de cada
minuto da esos números sin tocar lo que ve el huésped, y el mismo contrato asegura que, el día que conteste, lo que pueda decir ya
está cerrado. Cambiar de modelo es cambiar una propiedad: el proceso es el mismo con cualquier cerebro.

## Lo que no se toca
- Al huésped no se le manda nada desde aquí, ni con todo encendido. Contestar de verdad es otra decisión, con estos números delante.
- Las reglas, la red y los avisos de la Decisión 172, y la revisión de la Decisión 177, siguen igual.
- La IA local de la Decisión 120 sigue para imágenes, videos y texto interno.

## Dónde vive
- `apps-script/chiconube.js`: la entrada, la cola, la pregunta, la lectura, el tope, el resumen y el robot de prueba.
- `apps-script/agentechico.js`: chicoAntes_ aparta la entrada, chicoCierre_ la pone en la cola y chicoSombraRobot_ suma la parte «nube».
- `apps-script/Código.js`: chicoNube_ en procesarCola y el robot chico_nube_probar.
- `apps-script/cupodonde.js`: chicoNube_ es de fondo.
- `apps-script/llaves.js`: el interruptor CHICO_SOMBRA_IA.

## Cómo se cuida
`.github/agente-chico.js`, parte 15: el turno de verdad con dobles. Apagado no se apunta ni se llama; lo apuntado no trae nombre, código,
propiedad, apartamento, código de reserva ni conversación; el candado; lo que el código sube no llega; el contrato con 12 respuestas; los topes; sin cuenta y sin red; el robot; y que,
desde el turno, ningún camino llegue a internet. Quitar el veto, la limpieza, `chicoValidar_` o el tope hace caer su caso.
