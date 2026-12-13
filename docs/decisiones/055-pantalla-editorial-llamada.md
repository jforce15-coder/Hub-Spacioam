# 055 · La pantalla de la llamada, editorial: letra grande, burbujas, sin GIF grande y sugerencias
**Estado:** vigente
**Fecha:** 13-dic-2026 · **Quién decidió:** Juan (sus palabras de #1640); la forma, Claude

## Contexto
Juan, por Alma (12-dic-2026): «Mejorar el diseño de lo que se muestra en pantalla: estilo muy visual y editorial, textos
grandes, conversaciones en formato de burbujas de chat, evitar GIFs grandes irrelevantes, y si no hay certeza del contexto o
conversación actual, mostrar tarjetas con sugerencias de temas relevantes que Alma puede proponer a Juan.»

## Decisión
- **Nunca un GIF grande como imagen de la tarjeta.** La foto real si la hay; si no, la **portada**: el degradado de la marca
  con el nombre del tema en serif grande (ttImagen_ y ttImagenDia_ en apps-script/tarjetaturno.js; en Tu día, visual() de
  js/alma-tudia.js ya no pone el GIF de la emoción).
- **La charla en burbujas** (cuadro «burbujas»): lo último de Juan a la derecha en coral y lo que dijo Alma a la izquierda
  en serif. En la tarjeta de una conversación con huésped, los últimos 3 mensajes (tvConversacion_ en tarjeta.js).
- **Sugerencias de Alma** (cuadro «sugerencias», ttSugerencias_): sin tema claro (el reposo), hasta 4 tarjetas «¿Hablamos
  de…?» con datos que ya hay, sin IA: lo que espera tu sí, lo siguiente de la agenda, llegadas y salidas de hoy y, de relleno,
  Claudio y el clima. Al tocar una, su frase va a la llamada abierta como si Juan la dijera (evento «sa-alma-decir» →
  vozTexto en alma/inicio.html). Nunca nombres de huéspedes, teléfonos ni montos.
- **Letra más grande** en toda la tarjeta, en el teléfono y en el iPad (Bento vivo).

## Por qué
Juan quiere una pantalla que se lea de un vistazo durante la llamada: letra grande, la charla como un chat y nada de
GIFs grandes que no dicen nada. Cuando Alma no sabe de qué se habla, mejor proponerle temas útiles que dejar la pantalla
quieta.

## Lo que no se toca
- La broma con GIF (mostrar_gif, js/alma-gif.js) y el Loop del tema en su ventana chica: son chicos y a propósito.
- Los subtítulos de debajo de la roca (js/sa-nav.js).
- El catálogo GIF_TEMAS (apps-script/gif.js) sigue para la broma y el Loop.

## Dónde vive
- `apps-script/tarjetaturno.js` (ttImagen_, ttImagenDia_, ttBurbujas_, ttSugerencias_, ttReposo_)
- `apps-script/tarjeta.js` (tvConversacion_: las burbujas de la conversación)
- `alma/inicio.html` (cuadro(): portada, burbujas y sugerencias; decirAAlma y el evento «sa-alma-decir»)
- `js/alma-tudia.js` (visual() sin GIF; las sugerencias arriba de Tu día) y `js/alma-bento.js` (PESO)
- Lo revisan las pruebas tarjeta-turno, tu-dia y snapshot (carpeta .github).
