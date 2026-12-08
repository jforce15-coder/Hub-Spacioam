# Spec: camino-c-real
## Problema
Juan: «un skill es una serie de pasos ya conocidos: le quitamos el razonamiento para que solo sea ejecución; debería gastar menos, no más». El camino C de la prueba A/B gasta mucho menos que descubrir la skill, pero cuando el script arma la respuesta solo, el texto sale seco; en las rutas reales pasa lo mismo con las respuestas instantáneas por escrito.
## Solución
Una sola función hace el camino C para cualquier ruta (el script primero y sin IA; a lo más una llamada sin herramientas con un system fijo). Cuando el script ya armó la respuesta, una llamada corta y barata la reescribe en tono cálido sin cambiar ningún dato. La primera ruta real son las respuestas instantáneas por escrito; la prueba A/B mide lo mismo.
## Historias de usuario
### H1 · Las respuestas instantáneas por escrito no suenan a plantilla (P1)
Como administrador principal, cuando pregunto por escrito «¿quién llega hoy?», la ruta de alguien, una reserva, mis tareas o cómo van los equipos, Alma me contesta al momento con los mismos datos de siempre, pero en tono cálido.
**Por qué esta prioridad:** es lo que Juan dijo que sí; es la ruta real que ya es C.
**Prueba sola:** .github/camino-c.js, parte 5 (Hub, app, WhatsApp y segundo plano salen calentadas con una llamada).
**Escenarios:** 1. **Dado** una instantánea de llegadas en el Hub, **cuando** la llamada corta devuelve el texto con los mismos números y nombres, **entonces** sale ese texto. 2. **Dado** que la llamada cambia un número, **entonces** sale la frase de siempre.
### H2 · En la voz nada cambia (P1)
Como administrador principal, en una llamada o en el Modo calle la respuesta instantánea se dice igual y tan rápido como hoy.
**Por qué esta prioridad:** cada segundo cuenta en la voz.
**Prueba sola:** .github/camino-c.js, parte 5 (llamada y calle: cero llamadas).
### H3 · Ninguna ruta copia el camino (P1)
Como Juan, si otra ruta quiere ser C, usa la misma función y hereda sus reglas (script antes, sin herramientas, system fijo, datos intactos).
**Prueba sola:** .github/camino-c.js, parte 6.
### H4 · La prueba A/B mide lo que corre de verdad (P2)
Como Juan, la tanda A contra C mide el camino C con la llamada corta final incluida, para ver si el juez sube del 17,5.
**Prueba sola:** .github/prueba-ab.js, parte 8.
## Requisitos
- **R-01**: una sola función para el camino C; las rutas no llaman al modelo por su cuenta.
- **R-02**: la llamada corta final nunca cambia, quita ni inventa números, horas, códigos ni nombres; si lo hace o falla, sale el texto del script.
- **R-03**: C es solo para leer y redactar; nada que envíe, agende o borre.
- **R-04**: se apaga sin un PR (propiedad CAMINOC_CALENTAR = 0).
## Éxito medible
- **E-01**: en la tanda A contra C de la prueba A/B, la nota del juez de C en las tareas con respuesta completa sube de 17,5 sin bajar el objetivo (1).
- **E-02**: el costo de C sigue muy por debajo de A y de B (la llamada corta es del modelo rápido y corta).
## Supuestos
- Calentar solo por escrito; en la voz no ([ACLARAR] pregunta 1).
