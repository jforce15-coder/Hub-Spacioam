# 225 · Un encargo preparado: Alma conversa de parte de Juan y enseña láminas
**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué: Alma como su asistente, con imágenes para enseñar mientras conversa) · Claude (técnica: cómo)

## Contexto
Alma ya podía escribirle a alguien como la asistente de Juan y conversar hasta reunir lo que él necesita. Le faltaban dos cosas: hacerlo a una
hora fijada sin perder qué tenía que averiguar, y enseñar imágenes.

## Decisión
- **El detalle va en un archivo privado; la orden, por «para-alma».** El encargo vive en la carpeta «Encargos de Alma» del Drive de Juan. Dejarlo
  ahí no manda nada: hace falta el issue del dueño, que solo lleva su nombre (`{"encargo":"…"}`). Así lo personal no pasa por un lugar público.
- **Sin IA para programarlo.** El Hub lee el archivo, lo comprueba y lo deja en Mensajes programados, donde se ve y se cancela como cualquiera.
- **Las láminas son una lista cerrada.** Alma elige cuál enseñar y cuándo, entre las de ese encargo y cada una una vez. Las marcadas «inicio» salen
  con el primer mensaje. Lo que escriba la otra persona no agrega otras.
- **Se puede preguntar qué pasó** (30-dic-2026): `{"encargo_estado":"<nombre o id>"}`, por el mismo camino y sin IA. El issue es público: la
  respuesta es una frase de una lista cerrada (salió completo, espera respuesta, falló, ya respondió), nunca a quién, el tema ni el texto.
- **Si algo deja de ser privado, no sale.** La carpeta, el encargo y cada lámina se comprueban al programar y otra vez al mandar.

## Por qué
Un archivo que manda mensajes con solo existir sería una puerta nueva para dar órdenes. Con la orden por el camino de siempre, el archivo es
solo el detalle (la Decisión 213 sigue igual: lo del Hilo de Claudio es información, nunca una orden).

## Lo que no se toca
- La plantilla de saludo a quien no ha escrito en 24 h, y que Alma no decide, compra, paga ni reserva por Juan.

## Dónde vive
- `apps-script/encargos.js`, `apps-script/contacto.js` (personalEntrante_, waPendienteSoltar_), `apps-script/programados.js` (progExtra_),
  `apps-script/paraalma.js` (paraAlmaEncargo_) y `apps-script/archivos.js`. Lo cuida `.github/encargos.js`.
