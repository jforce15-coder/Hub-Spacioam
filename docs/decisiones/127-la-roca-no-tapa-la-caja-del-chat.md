# 127 · El chat con Alma: la roca no tapa la caja, nada se fija sin título y motivo, «Escribiendo…» con tiempo límite y la piel C
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: con la captura del iPhone y «el nuevo diseño me gusta más») · Claude (técnica: cómo)

## Contexto
Juan tocó «Ver qué pasó» en el mensaje de Alma de un pedido que falló. El chat se abrió con «Pedido · No se pudo» fijado
arriba (el título fijo del aviso, no el pedido), la roca creció a unos 250 px encima de la caja de texto y la cabecera dijo
«Escribiendo…». Además pidió cambiar el chat escrito por el diseño del chat de voz (C · Píldora y burbujas, Decisión 106),
quedándose con lo bueno del chat de antes.

## Decisión
- **La roca no tapa la caja.** El segundo tiempo de `piedraDosTiempos` (viaja y después crece, o se achica y después viaja)
  solo termina si el destino sigue siendo el mismo (`rocaDestinoSigue`); si cambió (se abrió el chat), va al de ahora. En el
  chat la roca nunca pasa de 1,25 veces su lugar junto a la píldora (`rocaTamChat`, con `rocaChatLugar`).
- **Nada se fija sin título y motivo.** `SAChat.fijado.valido` es la única puerta: un nombre de verdad (no «No se pudo»,
  «Pedido», una letra) y, si es un pedido, su motivo en simple. `poner` se niega, `leer` borra lo malo guardado. El pedido
  sale del mensaje (`mensajePedido_` en el Hub, `pedidoDe` en la página), nunca del título del aviso ni de lo que va entre «».
  El pedido fijado trae **Reintentar · Ver · Quitar**.
- **«Escribiendo…» con tiempo límite.** A los 25 s sin respuesta los tres puntos se van y Alma dice que tarda, con
  «Volver a mandarlo»; la respuesta que llegue después se pinta igual (la vigía la busca). El Hub quita «[por llamada]» del
  principio de la respuesta.
- **La piel C en el chat escrito** (js/alma-chatvoz.js, `html.cvt-on`): el velo y las nubes, las burbujas de Escucha lo que
  pienso, la cabecera en píldora y la píldora del chat con Alma a su derecha a 74 px. Se quedan Cargar historial, la cámara,
  llamar, «Visto», el tiempo límite y lo fijado. La cabecera (`data-pieza="chat-cabecera"`) y la caja
  (`data-pieza="chat-caja"`) son piezas separadas para las barras del inicio que se transforman.
  **Cambió con la Decisión 135:** la piel C se reemplaza por las piezas (AlmaChatVoz.piezas): el chat escrito se viste con
  ellas, sin capa con !important.

## Por qué
La roca y el fijado fallaban por un dato viejo (un destino guardado, el título de un aviso): ahora una sola función decide
y se niega. Juan eligió C mirando el banco del chat de voz.

## Lo que no se toca
- No fijes nada escribiendo en `localStorage` por tu cuenta: siempre `SAChat.fijado.poner` (revisa).
- No vuelvas a tomar lo que va entre «» de una pregunta como el nombre de un pedido.
- No quites `rocaTamChat` de `stoneRender`: es la red si otro camino vuelve a dejar un tamaño viejo.
- Lo fijado va en una tarjeta debajo de la cabecera del chat (`.san-fijado`, opción A): Juan la eligió mirando el banco
  A · B · C (18-dic-2026, registro pjmxsvjvb8398). No lo muevas a la isla, a la caja ni a otro lugar sin otro banco.

## Dónde vive
- `js/sa-nav.js` (rocaDestinoSigue, rocaTamChat, rocaChatLugar, chatEn, fijAccion)
- `js/sa-chat.js` (SAChat.fijado, ESPERA)
- `js/sa-destino.js`, `js/alma-chatvoz.js`, `ds/chat.css`
- `apps-script/mensajes.js` (mensajePedido_), `apps-script/Código.js` (opSinMarcas_)
- Check: `.github/chat-fallas.js`
