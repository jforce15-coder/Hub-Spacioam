# 230 · Un solo chat con Alma: voz y texto son la misma pantalla, y una caja para mandar
**Estado:** vigente
**Cambia en parte:** la Decisión 106 y la 135 (ya no hay dos chats que se parecen: hay uno) y la 162 (en el chat de la roca, un
toque al micrófono empieza la voz; la Nota de voz es mantenerlo)
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan: «Hoy tenemos el chat de voz y tenemos el chat escrito… lo que tenemos que hacer es unificar esos dos. Me gusta mucho
visualmente cómo se mira el chat de voz… que el chat de voz y el chat de texto se vean exactamente igual.» Y: «Alma, cuando sea
necesario algo del usuario… en la parte de abajo lo va a pedir.»
La Decisión 135 compartía las piezas, pero la llamada seguía teniendo su capa, su hilo y su cuadro, y con el tiempo se
separaron: burbujas de otro ancho, otra cabeza, otra distancia, y un hilo que copiaba los últimos turnos del otro.

## Decisión
- **Una pantalla, dos estados.** La pantalla es el `.san-chat` de sa-nav, vestido una sola vez (`vestir`, js/alma-chatvoz.js).
  Voz y texto usan los mismos nodos: el mismo fondo, hilo, cuadro, borrador y lugar de Alma. Solo cambia `data-modo` de la
  cabeza y la píldora: los dos círculos de la derecha son llamar y «⋯» en texto, y silencio y colgar en voz.
- **El hilo es el de SAChat** (op:<correo>), también en voz. Los tramos del freno por pedido se miden aparte (`tramos`) y no
  tocan sus mensajes. Las burbujas ricas de la llamada entran al mismo hilo.
- **De un estado al otro sin salir:** el micrófono en texto empieza la voz ahí mismo; colgar la deja en texto; escribir en voz
  va a la misma llamada y no cuelga. Mantener el micrófono graba una **Nota de voz**, que también está en la caja.
- **La puerta es una:** `AlmaChat.abrir({ modo, tema, desde })` (js/alma-chat.js). Un tema de la lista de **Chats** (Decisión 226)
  se abre en esta misma pantalla, con su propio hilo y su propio borrador (js/alma-chat-tema.js).
- **En un tema, cada respuesta va a la tarjeta que se tocó** y solo cuando el tema ya cargó; al contestar, las anteriores se apagan. Si lo que se
  decide cambia, se dibuja todo de nuevo antes de contestar (lo prueba .github/chat-unico-tema.js). El borrador dura 14 días.
- **La Caja para mandar** (`AlmaChat.caja({ pide, pregunta, listo })`) sube desde abajo con texto, foto, video o documento; con
  `pide`, solo eso y la pregunta. Se ve antes de mandar, se quita, y si no sube lo dice. El archivo va por el camino de
  siempre (sa-nav `adjCargar`: privado, hasta 8 MB, uno a la vez).
- **Alma lo pide hablando normal.** `pideDe` reconoce en lo que dice Alma cuándo te pide a ti una foto, un video, un documento o
  que escribas, y la caja sube sola. No hizo falta otra herramienta en la llamada ni tocar ElevenLabs, y sirve igual en la app,
  en la página y por escrito. Con algo a medio escribir no se mete.
- **Nunca** se pide una contraseña, una clave, un código ni una tarjeta: lo niegan `pideDe` y la caja misma.
- **De un video** viajan 9 momentos en una lámina, con su minuto, hechos en el teléfono; el sonido no, y la caja lo dice.

## Por qué
- Dos pantallas con las mismas piezas se vuelven a separar; una sola no puede. El check compara los estilos ya calculados.
- Pedir por lo que Alma dice evita que la caja y la voz digan cosas distintas, y no depende de una configuración de afuera.

## Lo que no se toca
- No le des a la voz su propia capa, hilo, burbuja o cuadro. Si algo debe cambiar, cambia para los dos estados.
- No subas archivos desde la caja por otro camino que el del chat.
- No saques el filtro de contraseñas y tarjetas.

## Dónde vive
`js/alma-chatvoz.js` · `js/alma-chat.js` · `js/alma-chat-tema.js` · `alma/inicio.html` · `.github/chat-unico.js` ·
`.github/chat-unico-navegador.js` · `.github/chat-voz.js` · `.github/chat-voz-navegador.js`
