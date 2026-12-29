# Recibir: respuestas que se tocan
**Pedido tal cual:** una idea de Juan del 23-dic-2026: que Alma conteste con tarjetas, tablas y botones en vez de texto. El 27-dic-2026, a «¿Hago el prototipo?», Juan respondió «Sí, hazlo».
**En una frase, con palabras del glosario:** que en el chat con Alma una respuesta con varias cosas (llegadas, limpiezas, días, opciones) llegue como **respuesta que se toca**: una frase corta y, debajo, lo que se puede tocar.
**Para quién es y qué le pasa hoy:** el administrador principal. Hoy Alma contesta con un párrafo; para hacer algo (mandar un código, avisar al equipo) hay que escribirle otra vez.
**Qué se sabe ya (hechos con su fuente):**
- El chat ya pinta una tarjeta con lista o tabla cuando Alma pone algo en pantalla durante la llamada («Mostrar en el chat», #381; `alma/index.html`, `.mostrado`).
- El hilo de Claudio ya pinta tarjetas con botón para las acciones que Juan hace (`acciones` de la respuesta de un pedido; `apps-script/paraclaude.js`).
- El estilo del chat es el messenger de `ds/chat.css` (`.sa-chat-hilo--msn`).
**Qué no se sabe todavía:** cuál de los tres estilos prefiere Juan. Se decide mirando (CLAUDE.md, sección 3).
