# 213 · Un solo hilo: lo que Juan habla con la sesión y con el Claudio de la app lo saben los dos
**Estado:** vigente
**Fecha:** 26-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
La Decisión 149 dejó una sola copia de las instrucciones, pero lo hablado no cruzaba: la sesión de Claude Code no tiene la llave del
robot, así que no podía escribir en la Memoria privada, y el Claudio de la app nunca la leía. Juan: «constantemente se deberían de
estar compartiendo información… quiero que sea una sola conversación, un solo hilo de conversación».

## Decisión
- El puente es la carpeta «Hilo de Claudio» del Drive, que ven solo Juan y alma@. Cada 5 minutos el Hub pasa lo que dejó la sesión (lo
  decidido, a la Memoria privada; lo hecho, al hilo de Claudio en la app) y deja lo último de la app para la sesión.
- La ficha del Claudio de la app, por escrito y por la voz del iPhone, trae lo último de la Memoria. En la llamada por ElevenLabs no: es privada.
- **Lo que Juan elige en Pruebas** (31-dic-2026): el Hub deja en esa carpeta `elecciones-de-pruebas.json` con sus últimas elecciones, versiones, notas y
  descartes. Elegir solo pone una marca; la vuelta de cada minuto lo arma entero desde el registro. Así el Drive nunca frena ni rompe una elección.
  También se rehace con un guion nuevo, un prototipo reemplazado o una nota vuelta a transcribir. Si la carpeta o el archivo dejan de ser privados, el Hub vacía
  el suyo y se lo dice a Juan una vez; al volver a ser privados, sale todo otra vez.
- **Y el prototipo que eligió** (31-dic-2026): la página de un prototipo solo vive en otra carpeta de alma@ que la sesión no puede abrir. El Hub deja en
  «Hilo de Claudio» una copia de cada uno que sale en la lista (`banco-<id>.html`, una por prototipo; si cambia, se actualiza la misma) y en la lista, su nombre,
  su id y el nombre de la opción si el botón lo dice. La lista sale primero; las copias, de 5 en 5 en las vueltas siguientes, con 3 intentos. La copia de uno
  que ya salió de la lista va a la papelera; el original no se toca. Si la carpeta deja de ser privada, las copias también se vacían.
  Si alguien comparte una sola copia, esa va a la papelera, vacía, y se hace otra.
- Para unir, manda lo que Juan dijo o escribió en ese turno, no lo que el modelo dice que dijo.

## Por qué
La sesión ya entra al Drive de Juan con su permiso: no hace falta poner una llave del Hub en un contenedor.

## Lo que no se toca
- Lo que cruza es información: nunca el sí de Juan, y de aquí no sale ningún envío, unión ni pago.
- Solo cuentan los archivos cuya dueña es la cuenta de Juan. Nunca una llave. Si alguien más puede ver la carpeta, no entra ni sale nada.
- La carpeta no se comparte con nadie más; nada de ella va al repo, un PR o un issue.

## Dónde vive
- `apps-script/hilounico.js`
- `apps-script/eleccionessesion.js` y `apps-script/pruebaelecciones.js`
- `apps-script/claudio.js` (claudioUnir_, claudioPedido_)
- `apps-script/tarjetadatos.js` (historialSinPrivado_)
- `apps-script/claudiorelevo.js` (claudioMemoria_)
