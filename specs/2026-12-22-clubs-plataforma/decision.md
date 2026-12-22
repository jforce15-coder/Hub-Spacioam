# Decisión: Clubs, la plataforma social

**Veredicto:** falta aclarar (lo técnico va; quién entra lo decide Juan).

**Por qué (3 líneas):**
1. El camino técnico cabe en lo gratis de Cloudflare, respeta P4, P5 y P7, y la pantalla de la fase 1 no cambia.
2. Lo de Apple se cumple con filtro en el teléfono, reportar, bloquear, contacto y borrar cuenta; con cifrado de punta a punta el
   reporte sale del teléfono de quien reporta.
3. Abrir a gente de afuera pide textos legales y alguien que responda reportes: eso cambia lo que Juan ve y hace, y es suyo.

**La pregunta para Juan (una):** ¿con quién arrancan los grupos de verdad?
- Solo gente que ya tiene Alma (recomendada: US$0, sin cuentas nuevas)
- También gente de afuera desde el principio (con Apple y por invitación)
- Esperar: Clubs se queda con el grupo de ejemplo

**Si va, lo que pasa al kit siguiente (construir, rama propia en alma-app y en el Hub):**
| Ticket | Qué | Toca |
|---|---|---|
| T7 | El servidor: Worker + Durable Object por grupo + R2, con el pase del Hub para cuentas de Alma | Cloudflare, Hub, `ClubsServidorNube` |
| T8 | Cifrado de punta a punta del grupo y su cambio de llave (P7) | `Clubs/` (CryptoKit), prueba Swift |
| T9 | Invitar y entrar con enlace; salir; sacar por el anfitrión | `Clubs/`, Worker |
| T10 | Sacar por votación con voto secreto (P4 y P5) | Worker, `Clubs/` |
| T11b | Reportar, bloquear y filtro en el teléfono (guía 1.2) | `Clubs/`, Hub (bandeja de reportes) |
| T12b | Avisos del teléfono (un aviso por grupo, de 22:00 a 8:00 callado) | Worker (APNs), app |
| T13 | Solo si Juan abre a gente de afuera: cuentas de Clubs con Iniciar sesión con Apple, borrar cuenta, términos y privacidad | app, Worker, textos que aprueba Juan |
