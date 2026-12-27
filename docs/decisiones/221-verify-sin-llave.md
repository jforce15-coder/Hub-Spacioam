# 221 · El login comprueba una sesión sin llave compartida: ningún backend lleva una llave de reserva escrita
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (quitar la llave de reserva del código «sin que nadie quede afuera») ·
Claude (técnica: cómo, sin cambiar la llave de las páginas)

## Contexto
Los backends de Hola, Mi, Epi, Grow y Docs (`apps-script/sesion.js`) le preguntan al login si una sesión vale (`verify`). Para eso
mandaban la llave compartida `AUTH_TOKEN`, leída de su propiedad `LOGIN_TOKEN` y, si faltaba o quedaba vieja, de un valor escrito en
el código (la «llave de reserva»). Esa misma llave está escrita en las páginas públicas de todas las apps (el cliente del login): no
es un secreto y cambiarla dejaría sin entrar a todas las pantallas de login a la vez.

## Decisión
- `verify` ya no pide la llave compartida: la prueba es la sesión misma (firmada con HMAC y `SESSION_SECRET`, con vencimiento). Se
  decide antes de mirar la llave, como `resetPassword`.
- Los backends mandan `{ action: 'verify', session }` y nada más: sin valor escrito ni propiedad que se pueda quedar vieja.
- `addUser` (Grow da de alta a sus dueños) ya exigía la sesión firmada o la llave del robot: con una de las dos no pide además la
  llave compartida, y Grow tampoco la lleva escrita. `profile` igual: exige una de las dos, y quién ve a quién no cambia.
- La llave compartida de las páginas se queda como está: no protege nada que la sesión firmada no proteja ya (fase 1c).

## Por qué
Quitar el valor escrito y exigir solo la propiedad dejaba afuera a quien tuviera `LOGIN_TOKEN` viejo o vacío (justo por eso estaba la
reserva). Sin pedir llave, nadie queda afuera y no queda nada que rotar en el código.

## Lo que no se toca
- No vuelvas a exigir la llave en `verify` (ni en `addUser` o `profile` con sesión o robot) ni vuelvas a escribirla en un backend.
- Publicar primero el login (Hub) y después los backends: con el login viejo, un backend sin llave cae a la firma local (`LOGIN_SECRETO`).

## Dónde vive
`login/apps-script/03-auth-endpoint.js` (antes de mirar la llave compartida), con su prueba en `.github/usuarios-reinicio.js`. En los
repos de Hola, Mi, Epi, Grow y Docs: la función que pregunta al login, en el archivo de sesión de su Apps Script.
