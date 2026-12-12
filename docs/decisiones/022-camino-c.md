# 022 · El camino C (skill ejecutada) corre en una sola función, y su texto se calienta con una llamada corta que no toca los datos
**Estado:** vigente
**Fecha:** 8-dic-2026 · **Quién decidió:** Juan («sí», 8-dic-2026, a llevar el camino C a los caminos reales con una llamada corta final); el diseño, Claude (técnica)

## Contexto
La prueba A/B (`apps-script/pruebaab.js`) midió tres caminos para la misma tarea. B (un agente general que descubre la
skill: leer, correr el script, redactar) salía ~US$0,0119 en 3 llamadas. C (ya se sabe qué skill toca: el script corre
antes, sin IA, y a lo más una llamada sin herramientas) ~US$0,0007. Cuando el script ya arma la respuesta sola, C hace
cero llamadas, pero el juez ciego le puso 17,5 de 20: el texto de plantilla sale seco. Juan, 8-dic-2026: «un skill es
una serie de pasos ya conocidos: le quitamos el razonamiento para que solo sea ejecución; debería gastar menos, no más».
En las rutas reales, las 5 preguntas de leer de siempre (respuestas instantáneas, `instantaneas.js`) ya son C con cero
llamadas: reconocen con reglas fijas, leen y contestan con una frase fija; por escrito esa frase llegaba igual de seca.

## Decisión
- Todo camino C pasa por `caminoC_(skill, entrada, opc)` de `caminoc.js`: el script primero y sin IA (null = no le toca);
  con la respuesta completa, a lo más **la llamada corta final**; sin ella, UNA llamada sin herramientas con el SKILL.md
  fijo como system (nada del pedido: va a la caché) y el resultado del script en el mensaje.
- **La llamada corta final** (`caminoCCalentar_`, «calentar el texto»): el modelo rápido (`rapidoModelo_`, el más barato
  que ya redacta en el Hub), sin herramientas, con un system fijo en JSON, solo reescribe en tono cálido y simple. Si el
  resultado cambia, quita o inventa un número, una hora, un código o un nombre (`caminoCMismosDatos_`), si falla o
  contesta vacío, sale el texto del script tal cual. `CAMINOC_CALENTAR = 0` la apaga; `CAMINOC_MODELO` cambia su modelo.
- Primera ruta real: las respuestas instantáneas por escrito (Hub, app, WhatsApp, segundo plano) se calientan; en la voz
  (llamada y calle) no, ni La lista ni el código de una puerta.
- La prueba A/B mide C con la misma función (`pabCaminoC_` → `caminoC_`), con la llamada corta final incluida.
- C es para leer y redactar: lo que envía, agenda o borra no pasa por aquí.

## Por qué
Una sola función hace imposible que una ruta copie el camino y se le olvide una regla (el script antes, sin herramientas,
el system fijo, no cambiar datos): CLAUDE.md §8, el primer escalón de la pirámide. La llamada corta es cientos de veces
más barata que una vuelta del chat de siempre (el modelo rápido con ~350 tokens de entrada y ~80 de salida, contra ~21 000
tokens por llamada del «Chat operativo», la ruta que más gasta: 30 % del gasto de Claude en los 7 días al 7-dic-2026). La validación de datos va en el código y no en
el prompt porque un modelo puede escribir «tres» por «3» o redondear una hora; con el código, el peor caso es no calentar.
En la voz no se calienta porque cada segundo cuenta y la frase se dice tal cual.

## Lo que no se toca
- No llames al modelo por tu cuenta dentro de una ruta C ni copies `CAMINOC_CALENTAR_SYSTEM_`: pasa por `caminoC_` (hay un check).
- No quites `caminoCMismosDatos_` ni lo cambies por una regla del prompt: es lo que garantiza que el texto cálido trae los
  mismos datos. Si una palabra común al empezar una oración hace que no se caliente, agrégala a `CAMINOC_COMUNES_`.
- No metas nada del pedido en el system de la llamada corta final ni en el SKILL.md de una skill: se rompe la caché.
- No pongas acciones (enviar, agendar, borrar) detrás de `caminoC_`.

## Dónde vive
- `apps-script/caminoc.js`
- `apps-script/instantaneas.js`
- `apps-script/pruebaab.js`
- `.github/camino-c.js`
