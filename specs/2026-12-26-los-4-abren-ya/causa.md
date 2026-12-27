# Causa · Los 4 tardan en abrir la página y se la reinician a Juan
Líneas del main b45dde75. Reproducido con dobles (`.github/cuatro-abre.js`).

## Tarda
1. `cuatrolanzar.js` `cuatroLanzarPedido_`: el pedido solo queda anotado y programa el tic a 3 s; el disparador de Google llega cerca de un minuto tarde si la app no pide el turno (Decisión 079).
2. Un turno del Coordinador (planear) y otro del Navegador (pedir la página): dos llamadas al modelo, una detrás de otra.
3. El latido de la app: 3 s con algo en marcha, 20 s en reposo.
4. `cuatroObjetivo_` devolvía un pedido de más de 280 letras y `cuatroTramiteDicho_` cortaba en 280: los pasos se perdían.

## Se reinicia mientras Juan escribe
1. `cuatrobase.js:157`: la regla de trabado no sabía que Juan tenía la pestaña en la mano. A los 8 min (`:62`, sin_avance) `:205` encolaba «abrir la Base» y salía al vencer su turno.
2. `sesiones.js:298`: la mano solo aplazaba. El «abrir» que esperaba, o uno entregado sin respuesta (se repite a los 90 s, `:311`), salía al soltar o al vencer.
3. Un login que empieza con el correo no se reconocía: sin «Te toca a ti», el agente seguía dando pasos encima de Juan.
4. Con «Te toca a ti» ya puesto, el Hub no mandaba nada (12 min simulados).
