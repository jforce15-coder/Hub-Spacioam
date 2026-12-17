# Investigación: ultron
| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿Qué hace Ultron? | 30 funciones; la tabla está en comparacion.md | repo OpenUltron: README, src/ultron/server/*.py |
| ¿Cuáles ya tiene Alma? | 20 | comparacion.md (cada fila nombra su archivo) |
| ¿Se tachan secretos antes de la IA? | No: iaMensajes_ mandaba el texto tal cual | apps-script/ia.js (iaMensajes_) |
| ¿«¿Qué hora es?» gasta una vuelta de la IA? | Sí, de 3 a 8 s | apps-script/rapido.js (encabezado: vueltas de 3 a 8 s) |
| ¿Hay una sola puerta a Claude? | Sí, iaMensajes_ (check ia-escalera) | .github/ia-escalera.js |
**Lo parecido que ya hicimos:** la pausa de privacidad del navegador, la confirmación de envíos por código y los atajos sin IA de opAgente_ (Los 4, ventana para deshacer).
**Lo que contradice la idea:** gran parte de Ultron depende de Windows (UI Automation) y no aplica al iPhone. Lo que se puede llevar es la arquitectura, no el código.
