# 179 · Un enlace corto con datos de contacto solo se abre con sesión

**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Claudio, por un pedido de Juan que llegó por Alma (proyecto «Enlaces cortos sin datos de contacto»)

## Contexto
Los avisos al equipo llevan el enlace de la conversación en el Hub. La de un WhatsApp o una red se llama con el teléfono o la
cuenta de la persona (`?conv=wa:<teléfono>`), y todo enlace del Hub sale corto (`hub.spacioam.com/<5 letras>`). La acción
pública «enlace» devolvía el enlace largo a cualquiera que tuviera el código, sin sesión: quien recibiera o adivinara el corto
veía el teléfono. El agente chico (Decisión 172, PR #2109) lo esquivó solo en su aviso, mandando la raíz del Hub, y dejó
anotado que se arreglaba aparte.

## Decisión
1. `enlaceConContacto_` (`apps-script/enlaces.js`) decide si un enlace del Hub lleva datos de contacto: toda conversación
   (`?conv=`) que no es una reserva nace privada (así un canal nuevo no se escapa), y además un valor `wa:`, `ig:`, `fb:`,
   `op:` o `tel:`, uno que es solo un teléfono (8 a 15 dígitos) o un correo. Una reserva (UUID, `inq:<UUID>` o HM…), una
   página, una fecha, Drive y Docs no.
2. Ese enlace se sigue acortando igual (el mensaje nunca lleva el teléfono), pero `enlacePublico_` solo lo entrega a la sesión
   de un administrador del Hub que puede ver esa conversación (`privadoPuedeVer_`). Sin sesión o con una vencida responde
   `{ privado: true }` sin enlace; a otra cuenta, `{ privado: true, permiso: false }`. Nunca el teléfono.
3. `404.html` manda la sesión (`sa_auth`) si la tiene. Si el enlace es privado, lleva a entrar al Hub con `?return=` y vuelve
   solo al mismo enlace; una segunda vez seguida muestra el botón «Entrar al Hub», sin vueltas sin fin.

## Por qué
El enlace corto es para que el mensaje sea limpio, no para abrir datos a quien no inició sesión. Un código de 5 letras se
reenvía, se copia y se puede adivinar: lo que entrega tiene que ser lo mismo que vería esa persona dentro del Hub. Con esto el
aviso ya no tiene que escoger entre abrir la conversación y cuidar el teléfono.

## Lo que no se toca
- Volver a entregar sin sesión un enlace con datos de contacto, o sacar la detección para «que abra más rápido».
- Que la respuesta «privado» diga el enlace, el teléfono o la conversación.
- Los enlaces de reservas, páginas, Drive y Docs siguen abriendo sin sesión: los abren huéspedes y personas de fuera.

## Dónde vive
`apps-script/enlaces.js` (enlaceConContacto_, enlacePrivadoPuede_ y enlacePublico_), `apps-script/Código.js` (doPost le
pasa la sesión), `404.html` y la prueba `.github/enlaces.js` (parte 7).
