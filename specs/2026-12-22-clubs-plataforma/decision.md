# Decisión: Clubs, la plataforma social

**Veredicto:** falta aclarar (lo técnico va; quién entra lo decide Juan).

**Por qué (3 líneas):**
1. El camino técnico cabe en lo gratis de Cloudflare, respeta P4, P5 y P7, y lo que ya se ve en la fase 1 no cambia; se suman
   las pantallas de votar, Reportar, Bloquear y Borrar cuenta (con su banco A · B · C para elegir cómo se ven).
2. Lo de Apple se cumple con filtro en el teléfono, Reportar, Bloquear, contacto y borrar cuenta; con cifrado de punta a punta el
   reporte sale del teléfono de quien reporta y se puede comprobar.
3. Abrir a gente de afuera pide textos legales y alguien que responda reportes: eso cambia lo que Juan ve y hace, y es suyo.

**La pregunta para Juan (una):** ¿con quién arrancan los grupos de verdad?
- Solo gente que ya tiene Alma (recomendada: US$0, sin cuentas nuevas)
- También gente de afuera desde el principio (con Apple y por invitación)
- Esperar: Clubs se queda con el grupo de ejemplo

**En niebla, para después (no frena empezar):**
- Qué es el «peso» de cada persona en la votación (si todos pesan igual o no) y si cuenta el de quien está en votación.
- Si el anfitrión puede sacar a alguien solo (la historia 14 del spec del 16-dic) o, desde P4, sacar pasa solo por votación.
  Hasta que Juan lo diga, se construye P4: el anfitrión borra notas y sacar es por votación.

**Si va, lo que pasa al kit siguiente (construir, rama propia en alma-app y en el Hub).** Sigue la numeración de Clubs (T10
es el resumen y T15 el aviso a todo el grupo en el código de alma-app; lo nuevo empieza en T19):
| Ticket | Qué | Toca |
|---|---|---|
| T7 | El servidor: Worker + Durable Object por grupo + R2 con su tope propio, y el pase del Hub para cuentas de Alma | Cloudflare, Hub, `ClubsServidorNube` |
| T19 | Cifrado de punta a punta con MLS: llave por aparato, firma por nota, cambio de llave, respaldo en el Llavero | `Clubs/` (biblioteca de MLS sobre CryptoKit), prueba Swift, revisar la respuesta de exportación con esa biblioteca |
| T8 / T9 | Invitación al grupo con enlace; entrar y salir | `Clubs/`, Worker |
| T10 | El Resumen del grupo en el teléfono (P7), con la búsqueda de la Reunión del grupo | `Clubs/` |
| T20 | Sacar por votación con voto secreto (P4 y P5), con su banco | Worker, `Clubs/`, `ClubsServidor` (votar) |
| T21 | Reportar (Reporte de Clubs con franqueo), Bloquear y filtro en el teléfono; el reporte vive privado en el Hub, solo lo ve el principal y se borra al resolverse o a los 30 días | `Clubs/`, Hub, `ClubsServidor` (reportar, bloquear) |
| T15 | Avisos del teléfono (un aviso por grupo, callado de 22:00 a 8:00), cifrados | Worker (APNs), app (Notification Service Extension) |
| T22 | Borrar cuenta dentro de la app, que borra también lo suyo en Clubs (guía 5.1.1(v)) | app, Hub, Worker |
| T23 | Solo si Juan abre a gente de afuera: Cuenta de Clubs con Iniciar sesión con Apple, términos y privacidad | app, Worker, textos que aprueba Juan |
