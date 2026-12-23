# Spec: chat-de-voz
**Problema:** en la llamada, lo que se dice y los datos del tema van en pantallas distintas (el tablero bento, el chat, Lo
que pienso); se pierde el hilo y la roca tapa el centro.

**Solución (forma C, Decisión 106):** una capa `.cv` sobre el fondo de la llamada con el velo y las burbujas de Lo que
pienso (una sola piel: `AlmaPiensa.piel`), un solo hilo con scroll-snap por pedido, la píldora para escribir junto a la roca
abajo a la derecha, y la tarjeta del tema convertida en burbujas ricas con las piezas de `AlmaBento.piezas`.

**Historias de usuario:**
1. Como administrador, en una llamada veo lo que digo en burbujas oscuras y lo que dice Alma en burbujas claras.
2. Como administrador, cuando Alma habla de una reserva, la huésped, las fechas y la foto entran como burbujas una por una y
   arriba crece la píldora del tema.
3. Como administrador, al deslizar hacia atrás el hilo se detiene al inicio de cada pedido.
4. Como administrador, escribo en la píldora junto a Alma y me contesta en la misma llamada (sin repetir mi burbuja).
5. Como administrador, cuelgo con el botón de arriba y Alma vuelve al centro sin saltar.
6. Como administrador, puedo silenciar el micrófono y mandar una foto desde la píldora.
