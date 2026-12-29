# 135 · El chat escrito es una réplica del chat de voz; colgar vuelve al chat con la conversación
**Estado:** vigente
**Cambia en parte:** la Decisión 106 (qué pasa al colgar) y la 127 (la piel C se reemplaza por las piezas)
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan: «Ya tenemos un diseño del chat de voz que me gusta mucho, está muy bonito. El chat normal lo cambiamos adaptado al
chat de voz, que sea una réplica: uno tiene voz y el otro no. En el chat de voz podemos colgar y regresar al chat normal.»
Antes, el chat escrito llevaba una piel C encima (html.cvt-on con reglas !important, Decisión 127), llamar desde el chat
no usaba la cabecera del chat de voz y colgar en el chat de voz (Decisión 106) mandaba a Alma al inicio. Además, empezar
una llamada en el inicio borraba el hilo del chat y el hilo del chat de voz se vaciaba en cada llamada.

## Decisión
**Cambió con la Decisión 230:** ya no son dos pantallas con las mismas piezas, sino una sola con dos estados; `hilo`, `burbuja` y
`SANav.chatUltimos` ya no se usan en la llamada (el hilo es el de SAChat).

- Las piezas del chat de voz viven **una vez** en `AlmaChatVoz.piezas` (js/alma-chatvoz.js): `fondo` (velo y nubes),
  `cabeza(modo, lugar)` (modo «texto»: atrás · Alma y su estado · llamar · «⋯»; modo «llamada»: la píldora del tema ·
  colgar, y en el chat también el silencio), `hilo`, `burbuja` (su dibujo y su CSS: una sola regla para la burbuja de la
  llamada y la del hilo de SAChat) y `pildora(modo, campo)` (la única fuente de Enviar y del micrófono: en texto dicta, en
  llamada silencia).
  **Cambió con la Decisión 145:** en el chat escrito, Enviar se ve siempre al final de la píldora, apagado con el cuadro
  vacío; la roca queda en su lugar junto al cuadro, nunca encima de un botón.
- La llamada del inicio se arma con esas piezas en modo llamada. El chat escrito de la roca (js/sa-nav.js) se **viste**
  con las mismas piezas en modo texto: su cabecera y su píldora vieja se esconden, el cuadro y el menú «⋯» de sa-nav
  pasan a vivir dentro de las piezas, y sa-nav guarda el motor (SAChat: Cargar historial, «Visto», Escribiendo, tarjetas,
  lo fijado, adjuntos y la roca). Los botones de las piezas usan `SANav.chatAccion(nombre)`; el estado vuelve con el aviso
  `sa-chat-estado`. Sin capas con !important.
- **Una sola conversación**: el hilo del chat no se borra al abrir el chat ni al llamar (escActivar ya no llama a
  chatVaciar); lo que se dice en la llamada entra al hilo de SAChat (addMsg). El hilo del chat de voz tampoco se vacía
  entre llamadas.
- **Un solo hilo** (la presidencia del Consejo, 18-dic-2026): al empezar, la llamada del inicio pinta los últimos turnos
  del chat (SANav.chatUltimos, de SAChat), no un hilo propio que se separa. Los tres caminos a la voz (almaOpen, almaMini
  y escActivar) usan una sola función, empezarLlamada, que solo limpia los subtítulos; chatVaciar ya no existe.
- Al terminar, almaEnd y colgarAlChat usan el mismo cierre (llamadaCierra). Un error de la llamada no cierra el chat.
- Llamar desde el chat cambia la cabeza a **modo llamada en la misma pantalla** (chatLlamada, como antes, ahora con la
  pieza).
- **Colgar vuelve al chat escrito** con el hilo intacto: en el chat, chatColgar; en la llamada del inicio,
  `colgarAlChat` (termina la llamada, suelta el lugar de la roca de la llamada y abre el chat). «Atrás» en el chat es el
  que vuelve al inicio. Tocar la roca o deslizar para terminar siguen yendo al inicio.
- Páginas sin js/alma-chatvoz.js (todas menos el inicio) y alma/index.html siguen con el chat de siempre; sin el chat
  único (sin el cliente del Hub), colgar usa el Terminar de siempre.

## Por qué
Juan lo pidió así: una sola pantalla y una sola conversación, con o sin voz. Con las piezas una vez, unificar Enviar y el
micrófono (el otro trabajo en curso) se hace en un solo lugar: la píldora.

## Lo que no se toca
- No vuelvas a poner una piel con !important encima del chat: cambia la pieza (AlmaChatVoz.piezas).
- No copies la burbuja, la cabeza ni la píldora en otro archivo: la llamada y el chat usan las mismas.
- No vuelvas a vaciar el hilo del chat al llamar o al colgar (empezarLlamada solo limpia los subtítulos) ni le des a la
  llamada un hilo propio: empieza con los últimos turnos del chat (sembrar).
- Lo revisan .github/chat-voz.js, .github/chat-fallas.js, .github/llamada-en-chat.js y .github/chat-voz-navegador.js.

## Dónde vive
- `js/alma-chatvoz.js` (piezas, vestir, colgar)
- `js/sa-nav.js` (chatAccion, chatEstado, colgarAlChat, escActivar)
- Cita: Decisión 106 (el chat de voz), Decisión 127 (la piel C que esto reemplaza)
