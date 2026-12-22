# Forma: Clubs, la plataforma social

| Camino | Qué cambia para Juan | Costo | Riesgo |
|---|---|---|---|
| **A · Solo cuentas de Alma** (quien ya entra a la app; se invita con enlace como en **Pedir unirse**) | Puede usar grupos de verdad con su equipo, socios y conocidos que ya tienen Alma. Nadie de afuera. | US$0 (Cloudflare gratis: Workers, un Durable Object por grupo, R2) | Bajo: no hay cuentas nuevas; las reglas de Apple de cuentas ya las cumple la app. Un grupo de boxeo con gente sin Alma no se puede. |
| **B · A, y después cuentas de Clubs para gente de afuera** (Iniciar sesión con Apple, solo por invitación, desde 18 años) | Lo mismo que A primero; luego invita a cualquiera. Pide: términos de uso, aviso de privacidad, quién responde reportes en 24 h y borrar cuenta dentro de la app. | US$0 al empezar; con unos 100 grupos activos ≈ US$7 al mes (US$5 del plan de pago de Workers + ≈ US$1,5 de archivos). Iniciar sesión con Apple y los avisos no cuestan. | Medio: lo de Apple y lo legal; se controla porque solo entra quien recibe un enlace. |
| **C · Un proveedor armado de chat** (de los que cobran por persona activa) | Llega antes a invitar gente de afuera. | Gratis al principio y planes de pago al crecer, por persona activa. | Alto: el cifrado de punta a punta (P7) casi nunca viene incluido, los datos viven en otro lado y la pantalla tendría que adaptarse a su forma. |

Lo común a A y B (técnica, lo elige Claudio):
- **Servidor:** un Worker de Cloudflare (`clubs.spacioam.com`), un Durable Object por grupo (quién está, el orden de las notas,
  los votos) y R2 para los archivos ya cifrados. Es el único lugar que toca `ClubsServidorNube`.
- **Cifrado (P7):** cada grupo tiene una llave que solo viven los teléfonos (CryptoKit); se cambia cuando alguien sale o lo sacan.
  El servidor guarda solo lo cifrado. El **Resumen del grupo** y el filtro corren en el teléfono.
- **Sacar por votación (P4 y P5):** el servidor cuenta los votos sin guardar quién votó qué; publica el peso de cada persona y la
  barra del total; a las 48 h, o antes si «Sacar» pasa de la mitad del peso del grupo, la persona sale y la llave cambia.
- **Moderación (guía 1.2):** filtro en el teléfono antes de mandar; «Reportar» manda la nota descifrada solo a Spacio AM, con el
  sí de quien reporta; «Bloquear» la esconde para ti; el anfitrión borra y saca; Spacio AM puede suspender una cuenta.
- **Que no cobre solo:** el video dura 30 días (la voz y su texto se quedan) y el Hub avisa al llegar al 80 % de lo gratis.
- **Avisos:** un solo aviso por grupo que se va juntando y nada de 22:00 a 8:00 (la recomendada del spec del 16-dic).

**Recomendado y por qué:** **B, empezando por A.** A da grupos de verdad ya, sin costo y sin cuentas nuevas, con el mismo
servidor que después sirve a la gente de afuera; cuando estén los textos legales y quién responde reportes, abrir es sumar
Iniciar sesión con Apple, no rehacer nada. C choca con P7 y deja el costo atado a cuántas personas usan Clubs.
