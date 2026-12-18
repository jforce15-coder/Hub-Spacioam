# 145 · En el chat, Enviar siempre se ve dentro de la caja y la roca tiene un solo asiento, nunca encima de un botón
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: con la captura del iPhone y el teclado abierto) · Claude (técnica: cómo)

## Contexto
Juan mandó una captura del chat con Alma en la app, con el teclado abierto: la caja «Mensaje…» con cámara, micrófono,
emoji e imagen, y la roca justo a su derecha. Dijo: «Alma tapa el botón de Send… como que no sabe su posición, Alma ahí está
como perdida». Sin texto, Enviar no se veía (solo salía al escribir, dentro de la caja), y la roca ocupaba el lugar donde
en cualquier chat está Enviar: parecía que la roca lo tapaba.

## Decisión
- **Enviar siempre se ve, al final de la caja.** Sin texto está apagado (más tenue y no se toca; `aria-disabled`) y el
  emoji le deja su lugar (el teclado del teléfono ya trae los suyos): la caja guarda 4 botones y «Mensaje…» cabe en un
  renglón. Con texto se enciende, vuelve el emoji, y el micrófono y la imagen se van como antes. Vale para la píldora de las piezas (`js/alma-chatvoz.js`) y para
  la caja de sa-nav sin piezas (`.san-env`). `envListo` marca los dos.
- **La roca tiene un solo asiento en el chat:** a la derecha de la caja (`.san-send`), con el teclado abierto o cerrado
  (`rocaChatPt`). La red de diseño es `rocaChatSitio` (pura): si algún botón de la caja quedara bajo su borde visible
  (`rocaRadioVisible`, el anillo incluido), la roca sube justo encima de él. Nunca se dibuja sobre un control.

## Por qué
Lo que Juan veía era Enviar escondido y una roca en su lugar. Con Enviar siempre adentro de la caja y la roca en un asiento
propio afuera, cada cosa tiene su sitio y la regla queda en una sola función que se niega a poner la roca sobre un botón.

## Lo que no se toca
- No escondas Enviar cuando no hay texto: se apaga, no se va.
- No pongas Enviar ni otro botón en el asiento de la roca (`.san-send`), ni la roca dentro de la caja.
- No cambies el dibujo de la roca ni su tamaño en el chat (`rocaChatLugar`, `rocaTamChat`, Decisión 127).

## Dónde vive
- `js/sa-nav.js` (envListo, rocaChatSitio, rocaChatPt, stoneTarget y el CSS de Enviar de la caja)
- `js/alma-chatvoz.js` (el CSS de Enviar en la píldora del chat escrito y vestir)
- Checks: `.github/chat-fallas.js` (5 · Enviar y el asiento de la roca) y `.github/roca-siempre-navegador.js` (el chat: Enviar nunca bajo la roca, con y sin texto, con y sin teclado)
