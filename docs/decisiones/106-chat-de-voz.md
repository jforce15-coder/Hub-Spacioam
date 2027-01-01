# 106 · La llamada del inicio es un chat de voz; el tablero de la llamada se vuelve burbujas ricas
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué: la forma C) · Claude (técnica: cómo)

## Contexto
Juan pidió unir la pantalla del chat y la de Escucha lo que pienso (Hear My Thoughts) en un chat de voz: el fondo y las
burbujas de Lo que pienso, Alma abajo a la derecha con la píldora de texto del chat al lado, un solo scroll, los
encabezados arriba, y el bento vuelto burbujas ricas (huésped, fechas, foto, mapa) que suben con el scroll y se esconden.
En el banco «Chat de voz» (registro pjmxs2ugpw668) había A · Tema fijo y tarjeta, B · Línea viva y fila y C · Píldora y
burbujas, con el freno por pedido del scroll de Shorts que Juan mandó en su reel. Juan eligió C («Quiero la vista tipo C»);
su nota se cortó y dijo «ejecuta lo que recibiste, ignora cortes».

## Decisión
- En el inicio, con la llamada a la vista, se ve el **chat de voz** (js/alma-chatvoz.js): el velo y las nubes de Lo que
  pienso, el hilo de burbujas, la píldora del tema arriba (crece al cambiar de tema) con colgar a la derecha, y abajo la
  píldora del chat con Alma (la roca de siempre, con SANav.escena) en la esquina de abajo a la derecha.
  **Cambió con la Decisión 145:** en el chat escrito, Enviar va siempre al final de la píldora (apagado con el cuadro vacío);
  la píldora sigue siendo la C (cámara · Mensaje… · micrófono · emoji · imagen).
  **Cambió el 26-dic-2026** (Juan: «Debería ser una mezcla… C es el que más me gusta porque usa la isla para mostrar el estado: leyendo
  mensajes, buscando la reserva, etcétera. Y lo que sí quisiera conservar de A es el header»): la píldora ya no lleva el tema ni crece;
  es la **isla** y dice qué hace Alma. Debajo, siempre a la vista, el **Tema fijo** de A dice de qué hablan
  («En llamada · 0:42», el título y su línea). Los pasos con ✓ que A llevaba ahí no van: el estado lo dice la isla, una sola vez. En el teléfono la isla
  tiene su propio renglón (entre atrás y los tres círculos no cabe una frase), con «En llamada» a su derecha;
  va igual en voz y en texto (Decisión 230) y se queda al colgar. En un tema de la lista de Chats no va: la isla ya lo dice.
- **Lo que dice la isla es verdad o no se dice.** Sale de la herramienta que Alma está usando: la voz de la página y la de la app la
  avisan por la misma puerta (`sa-voz-herramienta`), y con la secretaria el Hub dice cuál usa por dentro (agEjecutar_ la anota en
  `vozhace_<conv>`, solo el nombre y por 2 minutos; la da `vozTarjeta`, solo al administrador de esa llamada). Si no se sabe,
  «Trabajando en eso…». Las frases viven en una sola tabla (`HACE`), sin nombres ni datos; el tema, que puede llevar un nombre, nunca va
  en la isla.
- Cada pedido (lo que dices o escribes) empieza un turno; el último llena el hilo y el scroll frena al inicio de cada
  pedido (scroll-snap-type y mandatory; scroll-snap-stop always). Con «reducir movimiento», sin freno.
  Mientras escribes en una tarjeta del hilo («Seguir», Tarjeta de datos) el freno espera: mandan el campo y su botón.
- La **tarjeta de la llamada** entra al turno como burbujas ricas, una por pieza (AlmaBento.piezas). Mientras el chat de
  voz manda, el Tablero bento del teléfono y el Bento vivo del iPad no se pintan, y lo de la llamada de siempre (estado,
  subtítulos, Pregúntale a Alma y Terminar) no se ve.
- Lo que escribes en la píldora entra a la **misma llamada** (vozTexto: la voz de la app o la de la página).
- Al colgar (Alma, el botón de colgar, tocar la roca o deslizar), el chat de voz se va y Alma vuelve a su lugar con su viaje.
  **Cambió con la Decisión 230:** el chat de voz y el escrito son una sola pantalla con dos estados.
  **Cambió con la Decisión 135:** el botón de colgar vuelve al chat escrito con la conversación; tocar la roca o deslizar siguen yendo al inicio.
- Apagado (localStorage sa_chatvoz = "0"), todo vuelve a ser como antes: el tablero, el bento vivo y la roca al centro.

## Por qué
Juan lo eligió mirando el banco (C). Una sola conversación en una sola pantalla: lo que se dice y los datos del tema en el
mismo hilo, y el freno por pedido deja volver a cada pedido sin pasarse.

## Lo que no se toca
- No vuelvas a pintar el tablero de la llamada ni el bento vivo mientras el chat de voz manda (AlmaChatVoz.manda()): serían
  dos lugares para los mismos datos y el tablero taparía el hilo.
- La piel (velo, burbujas, nubes) sale de AlmaPiensa.piel (js/alma-piensa.js): no copies sus colores en el chat de voz.
- No pongas en la isla una frase que no salga de una herramienta que corre (ni por tiempo, ni «de adorno»), ni el nombre interno de una.
- No dibujes otra roca: es la de SANav, puesta con SANav.escena (Una sola roca).
- Los avisos de la llamada llegan envueltos (AlmaChatVoz.envolver en vozNativa().start): si se quita, el chat de voz queda vacío.

## Dónde vive
- `js/alma-chatvoz.js`
- `alma/inicio.html`
- `js/alma-voz.js` (avisa la herramienta de la voz de la página)
- `apps-script/tarjeta.js` (tvHaceAnota_ y tvHaceLee_)
