# Recibir: chat-de-voz
**Pedido tal cual:** unir la pantalla del chat y «Escucha lo que pienso» en un **chat de voz**: el fondo y las burbujas de
Lo que pienso; Alma abajo a la derecha con la píldora del chat a su lado; un solo scroll; los encabezados arriba; el bento se
vuelve burbujas ricas (huésped, fechas, foto, mapa) que suben con el scroll y se esconden. Juan eligió la forma **C
«Píldora y burbujas»** en la prueba pjmxs2ugpw668 (17-dic-2026) y dijo «ejecuta lo que recibiste, ignora cortes».

**En una frase, con palabras del glosario:** durante la **llamada** en el inicio, el **Chat de voz** pinta cada turno como
una burbuja de **Lo que pienso**, la **tarjeta** del tema llega como burbujas del **Bento** y el hilo se detiene al inicio de
cada pedido (snap tipo Shorts); Alma (la **roca**) queda abajo a la derecha.

**Qué se sabe ya (hechos con su fuente):**
- La llamada de la app la pinta la página del inicio (`alma/inicio.html`, `js/sa-nav.js` `.san-ov`); `LlamadaVista.swift`
  solo es el timbre: la app no cambia.
- La voz de la app llega por `AlmaVoz.evento` y `vozNativa().start(h)` (estado, alma, yo, karaoke, tarjeta).
- Las piezas del bento salen de `AlmaBento` (`piezasTema`) y la piel de las burbujas de `js/alma-piensa.js`.
- La roca se mueve solo con `SANav.escena` (una sola roca, `.github/una-roca.js`).
