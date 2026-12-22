# Investigación: Clubs, la plataforma social

| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿Qué falta en la app para grupos de verdad? | El servidor (invitar, entrar, avisos y la Carpeta compartida contestan «llega con el servidor») y unas pantallas nuevas: votar «Sacar» (P4 y P5), Reportar, Bloquear y Borrar cuenta. Lo que ya existe no cambia. | alma-app `Clubs/ClubsServidor.swift` (`ClubsFallo.soloConServidor`); Decisión 067 |
| ¿Hay ya cuentas para gente de afuera? | No. Nada del ecosistema tiene cuentas, perfiles ni grupos para gente sin cuenta de Spacio AM. Y en alma-app no hay «Borrar cuenta» dentro de la app (búsqueda en Alma/ y Clubs/): con grupos de verdad hace falta también para cuentas de Alma. | Decisión 065, «Cómo está hoy» |
| ¿Dónde vive hoy lo nuestro en la nube? | hub.spacioam.com está en Cloudflare; el Hub ya habla con su API. | Decisión 067 (pregunta 1 del spec); conexión de la sesión |
| ¿Cabe en lo gratis de Cloudflare? | Leído el 22-dic-2026. Workers gratis: 100 000 pedidos al día. Durable Objects con SQLite entran en el plan gratis: 5 GB en total, 1 GB por objeto (un objeto = un grupo), con topes diarios de pedidos y de tiempo que los WebSockets abiertos gastan primero; al pasarlos, la operación falla (no cobra). **R2 es distinto**: pide un medio de pago para activarse y cobra lo que pase de 10 GB guardados al mes, 1 millón de operaciones de escribir y 10 millones de leer; bajar archivos no cuesta. Por eso el Worker lleva su propio tope de R2. | | developers.cloudflare.com/durable-objects/platform/limits y /pricing; precios de R2 |
| ¿Cuánto pesa un grupo? | Una nota de 30 s solo con voz ≈ 0,12 MB; con video ≈ 5 MB. Con 30 notas al día, 8 de cada 10 de voz: ≈ 33 MB al día, ≈ 1 GB al mes por grupo; con el video borrado a los 30 días queda ≈ 1 GB por grupo más la voz, que suma ≈ 90 MB al mes. | cuenta propia con el tope de 30 s (alma-app #379) |
| ¿Qué pide Apple a una app con contenido de las personas? | Guía 1.2: filtrar lo ofensivo, una forma de **reportar** con respuesta a tiempo, **bloquear** a alguien y un contacto publicado. Guía 5.1.1(v): si se crean cuentas, **borrar la cuenta** se empieza dentro de la app y borra también lo que esa persona compartió. Guía 4.8: si se entra con Google u otra cuenta, también una opción privada como Iniciar sesión con Apple. | developer.apple.com/app-store/review/guidelines; developer.apple.com/support/offering-account-deletion-in-your-app |
| ¿Choca el cifrado de punta a punta (P7) con la moderación? | No, si el reporte sale del teléfono de quien reporta: manda el id de la nota y la llave de esa sola nota (franqueo de mensajes, como Messenger), así Spacio AM lee lo que de verdad se mandó y nadie inventa un reporte. El servidor nunca lee nada. El filtro corre en el teléfono antes de mandar (con el texto de la nota, que ya se transcribe ahí: `ClubsTranscribirReglas`). | P7 (tinta 17-dic); alma-app `Clubs/ClubsTranscribirReglas.swift` |
| ¿Y el Resumen del grupo sin servidor que lea? | Lo arma cada teléfono con los textos que ya descifró (P7). Sin costo de API. | P7 (tinta 17-dic) |
| ¿Cifrar pide algo a Apple? | Sí: declarar el cifrado en App Store Connect. Con algoritmos estándar (CryptoKit, MLS) suele entrar como exento (se confirma al elegir la biblioteca de MLS); no hace falta un permiso aparte, pero se responde la pregunta en cada versión. | App Store Connect, cumplimiento de exportación |
| ¿Avisos del teléfono? | Los avisos de Apple (APNs) no cuestan; piden una llave .p8 que vive en los secretos, nunca en el repo. Con cifrado, el aviso viaja cifrado y lo abre el teléfono (Notification Service Extension). | Apple Push Notification service |

**Lo parecido que ya hicimos:** el **En vivo de Jam Studio** y la **Jam session** de Cocina juntan a varias cuentas de Alma con
un enlace y **Pedir unirse** (Decisiones 122 y 123): ahí ya resolvimos invitar solo a cuentas de Alma, sin cuentas nuevas.

**Lo que contradice la idea:**
- Abrir a gente de afuera vuelve a Spacio AM responsable de lo que otros suben: alguien tiene que responder los reportes a tiempo
  y hacen falta términos de uso y aviso de privacidad. Eso no es código.
- El video llena lo gratis rápido: con unos 10 grupos activos se llega a 10 GB. Hace falta una regla de cuánto dura el video.
- El cifrado de punta a punta hace que perder el teléfono sin respaldo sea perder lo viejo del grupo.
