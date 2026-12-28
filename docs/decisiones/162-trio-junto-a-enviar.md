# 162 · En todo chat, junto a Enviar, siempre Nota de voz y Mejorar
**Estado:** vigente
**Cambia en parte:** la Decisión 145 (con texto, el micrófono ya no se va: es Nota de voz y se queda junto a Enviar) y la
106 y la 135 (el micrófono de la píldora C, en el chat escrito, es Nota de voz, no dictado)
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan (qué: en el banco «Cómo se ven los chats», 17-dic-2026) · Claude (técnica: cómo)

## Contexto
Juan eligió la opción A del banco «Cómo se ven los chats» (Alma arriba, en la isla) con dos agregados: que junto al botón
Enviar esté **siempre** un botón para mejorar lo escrito o dicho, y la opción de mandar una nota de voz en lugar de texto.

## Decisión
**Cambió con la Decisión 230:** en el chat de la roca, un toque al micrófono empieza la voz ahí mismo; la Nota de voz es mantenerlo
presionado y también está en la Caja para mandar. En los demás chats sigue como aquí.

- **El trío junto a Enviar:** Nota de voz · Mejorar · Enviar, siempre a la vista en todo chat: el chat con Alma (sa-nav y su
  píldora C de `js/alma-chatvoz.js`, también en la llamada), «Alma aquí» (`alma/index.html`), Conversaciones y la Bandeja.
  Mejorar con el cuadro vacío se apaga (tenue, `aria-disabled`), no se va, igual que Enviar. Con texto solo la imagen se va
  para hacer lugar. En el teléfono (hasta 430 px) los botones de la píldora van a 28 px (la zona de toque sigue en 44 px) y,
  en el más angosto (hasta 340 px), la cámara se aparta: la foto sigue en la imagen (su menú trae Foto y el iPhone ofrece
  la cámara). Con texto, en el teléfono, la cámara y el emoji también se apartan, como la imagen. Medido: a 375 px el cuadro tiene 81 px vacío y 165 con texto; a 320 px, 54 y 110.
- **Una sola lógica:** `SAComp.mejorar`, `SAComp.nota` y `SAComp.trio` en `js/sa-compositor.js`. Mejorar usa
  `ALMA.mejorarTexto` (la misma acción de los formularios), deja el texto mejorado en el cuadro y **nunca envía**; el 1 toque
  de la roca pasa por la misma función.
- **Mejorar pide solo mejorar** (`solo: 1` en `mejorarCampo_`, `apps-script/campo.js`): sin contestar en voz (no gasta
  ElevenLabs) y sin guardar el borrador en el hilo con Alma. Basta ser administrador con sesión (los de la Bandeja), aunque no tenga teléfono para la voz; a otro rol le dice que es solo para administradores.
- **Nota de voz:** lo dicho se pasa a texto (el audio no se guarda). En un chat con Alma (chat de la roca, «Alma aquí», Conversaciones) grabas, tocas ✓ («Enviar nota de voz») y sale como tu mensaje
  «🎤 …»; Alma contesta escrito. En la **Bandeja** (va a un huésped o al equipo) lo dicho queda **escrito en el cuadro** para
  revisarlo y mandarlo con Enviar: Airbnb y Booking no aceptan audio, el Hub hoy manda solo texto, y a un tercero nunca sale
  nada que no revisaste. Mandar audio de verdad por WhatsApp queda como idea, sin construir.
- **Con una foto o un archivo cargado**, la nota de voz sale con él, igual que un mensaje escrito (el texto del cuadro se queda).
- **El globo «Mejorar» de la roca** ya no sale en el chat: el botón Mejorar está a la vista (eran dos juntos). La roca
  conserva su toque.
- **Alma en la isla:** en la app, la Bandeja y Conversaciones ya la llevan arriba (alma-app #416). Que la roca suba a la isla
  también en el chat de la roca (sa-nav) es el paso que sigue: su viaje lo hace el equipo de movimiento (physics-motion),
  porque la revisión del chat de voz (`.github/chat-voz-navegador.js`, paso 5) pide que llegue sin saltos.

## Por qué
Juan quiere poder mejorar lo que ya escribió o dictó, y hablar en lugar de escribir, sin buscar dónde: siempre al lado de
Enviar. Una sola pieza hace que todos los chats se comporten igual.

## Lo que no se toca
- No escondas Nota de voz ni Mejorar, con o sin texto (Mejorar vacío se apaga, no se va).
- Mejorar nunca envía.
- En la Bandeja, la nota de voz nunca sale sola a un huésped ni al equipo: queda escrita en el cuadro.
- Lo revisa `.github/chat-fallas.js` (paso 6).

## Dónde vive
`js/sa-compositor.js` (SAComp.trio, mejorar, nota) · `js/sa-nav.js` (.san-nota, .san-mejorar, chatAccion «mejorar») ·
`js/alma-chatvoz.js` (.cv-mic en texto = Nota de voz, .cv-mejorar) · `alma/bandeja.html` · `alma/conversaciones.html` ·
`alma/index.html`.
