# Spec: Chat con Alma, diseño C y sus tres fallas

## Problema
En el chat de texto, Alma se hacía gigante y se quedaba encima de la caja «Mensaje…»; arriba quedaban fijados temas sin
sentido («Pedido · No se pudo», una palabra o una letra); y Alma podía quedarse en «Escribiendo…» sin decir nada. Además,
Juan quiere el chat de texto con el diseño nuevo del chat de voz (Chat de voz C, Decisión 106).

## Solución
- La roca del chat no puede pasar del tamaño de su lugar junto a la caja (rocaTamChat) y un crecimiento guardado de otra
  pantalla ya no se aplica si el destino cambió (rocaDestinoSigue). Decisión 127; check .github/chat-fallas.js.
- Un pedido se fija solo con título y motivo de verdad (SAChat.fijado.valido / pedidoDe), con Reintentar · Ver · Quitar;
  lo malo ya guardado se borra al leerlo.
- A los 25 s sin respuesta el chat lo dice y ofrece «Volver a mandarlo» o «Espero»; la respuesta que llega tarde aparece sola.
- El chat de texto usa la piel C del chat de voz (js/alma-chatvoz.js): velo y nubes, cabecera en píldora oscura, burbujas
  de vidrio claro, caja clara y la roca a su lado. Se conservan Cargar historial, cámara, llamada y «Visto».
  La cabecera (data-pieza="chat-cabecera") y la caja (data-pieza="chat-caja") quedan como piezas separables.

## Historias de usuario
1. Como administrador, al abrir el chat desde un aviso, Alma queda chica junto a la caja y nunca la tapa.
2. Como administrador, lo fijado arriba dice qué pedido es, por qué falló y qué puedo hacer (Reintentar, Ver, Quitar).
3. Como administrador, si Alma tarda más de 25 s, me lo dice y puedo volver a mandarlo o esperar.
4. Como administrador, el chat de texto se ve como el chat de voz C.

## Fuera de esta rebanada
Dónde va lo fijado en la piel C: Juan eligió en el banco A · B · C (registro pjmxsvjvb8398) la A, tarjeta bajo la
cabecera, que es la que ya quedó en esta rebanada (Decisión 127). Las dos barras que se transforman al entrar al chat las diseña otro trabajo.
