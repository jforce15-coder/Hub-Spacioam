# Kit de la Mac de IA local (Freefall + Puente de escritorio)

**Pedido (Juan, 17-dic-2026):** «Aún no tengo mi Mac, pero dejémoslo preparado para cuando la tenga y lo instalemos
inmediatamente. Que sea de los primeros packs de instalación que tenemos que hacer en esa computadora de nuestra IA local.»

## Problema
El día que llegue la Mac no debería empezar con investigación: qué bajar, en qué orden, cómo conectar Freefall con Alma
sin abrir una puerta nueva y dónde guardar las llaves.

## Solución
Un kit en el repo (`instalar/mac-ia-local/`) con packs en orden y una cola mínima en el Hub (`apps-script/escritorio.js`)
para que Alma le pida tareas a la Mac sin puertos abiertos. Todo apagado hasta que la Mac exista (Decisión 084).

## Historias
1. Como Juan, el día que llega la Mac corro un comando y el kit me guía paso a paso, diciéndome qué debería ver.
2. Como Juan, si algo se corta, vuelvo a correrlo y sigue donde quedó.
3. Como Juan, Freefall se instala siempre en la misma versión revisada, y yo mismo toco «Abrir igual» y doy los permisos.
4. Como Juan, mi llave de Anthropic y la del puente nunca se ven ni quedan en un archivo.
5. Como Claude, puedo pedirle a la Mac una tarea «prueba» (Dry-run) y leer qué vio; nunca una que actúe.
6. Como Juan, una tarea que envía, paga, borra o compra no corre sin mi sí, y Freefall me vuelve a preguntar en la Mac.
7. Como Juan, si la Mac se duerme o se queda sin red, nada se hace dos veces y la tarea vieja vence sola.

## Tickets (una rama, un PR)
- T1 Kit: comun.sh, paquetes.json, instalar.sh, packs 01, 02, 03 y 90, README.
- T2 Puente en la Mac: alma-puente.py (solo biblioteca estándar) y la plantilla de launchd.
- T3 Cola en el Hub: escritorio.js, rutas (doPost, Hub, robot) y llaves.
- T4 Revisión: .github/mac-ia-local.js en estandares.yml, glosario, Decisión 084.
