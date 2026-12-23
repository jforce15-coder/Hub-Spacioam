# 145 · En el chat, Enviar siempre se ve al final del cuadro y la roca queda en su lugar junto al cuadro, nunca encima de un botón
**Estado:** vigente
**Cambia en parte:** la Decisión 106 y la 135 (Enviar ya no se esconde con el cuadro vacío en el chat escrito)
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: con la captura del iPhone y el teclado abierto) · Claude (técnica: cómo)

## Contexto
Juan mandó una captura del chat con Alma en la app, con el teclado abierto: el cuadro «Mensaje…» con cámara, micrófono,
emoji e imagen, y la roca justo a su derecha. Dijo: «Alma tapa el botón de Send… como que no sabe su posición, Alma ahí está
como perdida». Con el cuadro vacío, Enviar no se veía (solo salía al escribir, dentro del cuadro), y la roca ocupaba el
lugar donde en cualquier chat está Enviar: parecía que la roca lo tapaba.

## Decisión
- **Enviar siempre se ve, al final del cuadro.** Con el cuadro vacío está apagado (más tenue y no se toca; `aria-disabled`,
  y el de sa-nav nace así en su HTML). Tocar Enviar apagado no hace nada, a propósito. Con texto se enciende, y el micrófono
  y la imagen se van como antes. La píldora sigue siendo la C (cámara · Mensaje… · micrófono · emoji · imagen, Decisión
  106): para que Enviar quepa, en el teléfono (hasta 430 px) sus botones se angostan un poco (la zona de toque sigue en
  44 px) y «Mensaje…» va siempre en un renglón (si no cabe entero, se corta; nunca baja de renglón). Vale para la píldora de
  las piezas (`js/alma-chatvoz.js`) y para el cuadro de sa-nav sin piezas. `envListo` marca los dos.
- **La roca queda en su lugar junto al cuadro** (a la derecha, `.san-send`), con el teclado abierto o cerrado
  (`rocaChatPt`). La red de diseño es `rocaChatSitio` (pura): si algún botón del cuadro quedara bajo su borde visible
  (`rocaRadioVisible`, el anillo incluido), la roca sube justo encima de él, y otra vez si cae sobre otro, hasta que no toque
  ninguno. La cuenta círculo-rectángulo (`circuloToca`) y el filtro de visibles (`controlVisible`) son los mismos de
  `botonBajo` (Decisión 140).

## Por qué
Lo que Juan veía era Enviar escondido y una roca en su lugar. Con Enviar siempre adentro del cuadro y la roca en su lugar
afuera, cada cosa tiene su sitio y la regla queda en una sola función que se niega a poner la roca sobre un botón.

## Lo que no se toca
- No escondas Enviar con el cuadro vacío: se apaga, no se va. Tampoco escondas el emoji ni otro botón de la C para hacerle lugar.
- No pongas Enviar ni otro botón en el lugar de la roca (`.san-send`), ni la roca dentro del cuadro.
- No cambies el dibujo de la roca ni su tamaño en el chat (`rocaChatLugar`, `rocaTamChat`, Decisión 127).
- Hoy `rocaChatSitio` nunca sube la roca (es la red). Si un día lo hiciera, su zona de toque (`.san-send`) y el aviso
  «Mejorar» se quedan en su lugar junto al cuadro: entonces hay que moverlos con ella.
- A 320 px de ancho (el iPhone SE más viejo) no caben entero «Mensaje…», los 4 botones de la C, Enviar y la roca: el texto
  de ayuda se corta. Hacerle lugar ahí (sacar un botón o achicar la roca) es decisión de Juan.

## Dónde vive
- `js/sa-nav.js` (envListo, circuloToca, controlVisible, botonBajo, rocaChatSitio, rocaChatPt, stoneTarget y el CSS de Enviar del cuadro)
- `js/alma-chatvoz.js` (el CSS de Enviar en la píldora del chat escrito y vestir)
- Checks: `.github/chat-fallas.js` (5 · Enviar y el lugar de la roca, sin navegador, en cada PR) y `.github/chat-voz-navegador.js`
  (8 · Enviar nunca bajo la roca: cuadro vacío y con texto, sin teclado y con teclado, en el iPhone y el iPad; lo corren los bots)
