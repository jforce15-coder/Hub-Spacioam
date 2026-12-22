# Investigación: Clubs, la plataforma social

| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿Qué falta en la app para grupos de verdad? | Solo el servidor: invitar, entrar, avisos y la Carpeta compartida contestan «llega con el servidor». La pantalla no cambia. | alma-app `Clubs/ClubsServidor.swift` (`ClubsFallo.soloConServidor`); Decisión 067 |
| ¿Hay ya cuentas para gente de afuera? | No. Nada del ecosistema tiene cuentas, perfiles ni grupos para gente sin cuenta de Spacio AM. | Decisión 065, «Cómo está hoy» |
| ¿Dónde vive hoy lo nuestro en la nube? | hub.spacioam.com está en Cloudflare; el Hub ya habla con su API. | Decisión 067 (pregunta 1 del spec); conexión de la sesión |
| ¿Cabe en lo gratis de Cloudflare? | Workers gratis: 100 000 pedidos al día. Durable Objects con SQLite ya entran en el plan gratis: 5 GB en total, 1 GB por objeto (un objeto = un grupo), y se cobra el SQLite desde enero de 2026 solo en el plan de pago. R2 (archivos): 10 GB al mes gratis y bajar archivos no cuesta. Al pasar el tope gratis, la operación falla (no cobra sola). | developers.cloudflare.com/durable-objects/platform/limits y /pricing; precios de R2 |
| ¿Cuánto pesa un grupo? | Una nota de 30 s solo con voz ≈ 0,12 MB; con video ≈ 5 MB. Con 30 notas al día, 8 de cada 10 de voz: ≈ 37 MB al día, ≈ 1,1 GB al mes por grupo. | cuenta propia con el tope de 30 s (alma-app #379) |
| ¿Qué pide Apple a una app con contenido de las personas? | Guía 1.2: filtrar lo ofensivo, una forma de **reportar** con respuesta a tiempo, **bloquear** a alguien y un contacto publicado. Guía 5.1.1(v): si se crean cuentas, **borrar la cuenta** se empieza dentro de la app y borra también lo que esa persona compartió. Guía 4.8: si se entra con Google u otra cuenta, también una opción privada como Iniciar sesión con Apple. | developer.apple.com/app-store/review/guidelines; developer.apple.com/support/offering-account-deletion-in-your-app |
| ¿Choca el cifrado de punta a punta (P7) con la moderación? | No, si el reporte sale del teléfono de quien reporta: su teléfono ya puede leer la nota y la manda descifrada solo a Spacio AM, con su sí. El servidor nunca lee nada. El filtro corre en el teléfono antes de mandar (con el texto de la nota, que ya se transcribe ahí: `ClubsTranscribirReglas`). | P7 (tinta 17-dic); alma-app `Clubs/ClubsTranscribirReglas.swift` |
| ¿Y el Resumen del grupo sin servidor que lea? | Lo arma cada teléfono con los textos que ya descifró (P7). Sin costo de API. | P7 (tinta 17-dic) |
| ¿Cifrar pide algo a Apple? | Sí: declarar el cifrado en App Store Connect. Con algoritmos de fábrica (CryptoKit) entra como exento; no hace falta un permiso aparte, pero se responde la pregunta en cada versión. | App Store Connect, cumplimiento de exportación |
| ¿Avisos del teléfono? | Los avisos de Apple (APNs) no cuestan; piden una llave .p8 que vive en los secretos, nunca en el repo. | Apple Push Notification service |

**Lo parecido que ya hicimos:** el **En vivo de Jam Studio** y la **Jam session** de Cocina juntan a varias cuentas de Alma con
un enlace y **Pedir unirse** (Decisiones 122 y 123): ahí ya resolvimos invitar solo a cuentas de Alma, sin cuentas nuevas.

**Lo que contradice la idea:**
- Abrir a gente de afuera vuelve a Spacio AM responsable de lo que otros suben: alguien tiene que responder los reportes a tiempo
  y hacen falta términos de uso y aviso de privacidad. Eso no es código.
- El video llena lo gratis rápido: con 9 grupos activos se pasa de 10 GB. Hace falta una regla de cuánto dura el video.
- El cifrado de punta a punta hace que perder el teléfono sin respaldo sea perder lo viejo del grupo.
