# Forma: Clubs, la plataforma social

| Camino | Qué cambia para Juan | Costo | Riesgo |
|---|---|---|---|
| **A · Solo cuentas de Alma** (quien ya entra a la app; se entra con la **Invitación al grupo**: enlace y cuenta de Alma, con un toque, sin «Dejar pasar») | Puede usar grupos de verdad con su equipo, socios y conocidos que ya tienen Alma. Nadie de afuera. | US$0 hasta unos 10 grupos activos (Cloudflare gratis: Workers, un Durable Object por grupo, R2) | Medio: no hay cuentas nuevas, pero con grupos de verdad Apple pide igual Reportar, Bloquear y «Borrar cuenta» dentro de la app, que hoy no existe. Un grupo con gente sin Alma no se puede. |
| **B · A, y después cuentas de Clubs para gente de afuera** (Iniciar sesión con Apple, solo por invitación, desde 18 años) | Lo mismo que A primero; luego invita a cualquiera. Pide: términos de uso, aviso de privacidad y quién responde reportes en 24 h. | US$0 al empezar. Pasado lo gratis (unos 100 grupos activos ≈ US$7 al mes: US$5 del plan de pago de Workers + ≈ US$1,5 de archivos), **pasar al plan de pago necesita el sí de Juan**: hasta entonces el Worker se niega a subir antes del tope. | Medio: lo de Apple y lo legal; se controla porque solo entra quien recibe un enlace. |
| **C · Un proveedor armado de chat** (de los que cobran por persona activa) | Llega antes a invitar gente de afuera. | Gratis al principio y planes de pago al crecer, por persona activa. | Alto: el cifrado de punta a punta (P7) casi nunca viene incluido, los datos viven en otro lado y la pantalla tendría que adaptarse a su forma. |

Lo común a A y B (técnica, lo elige Claudio):
- **Servidor:** un Worker de Cloudflare (`clubs.spacioam.com`), un Durable Object por grupo (quién está, el orden de las notas,
  los votos) y R2 para los archivos ya cifrados. Es el único lugar que toca `ClubsServidorNube`. Las cuentas de Alma entran con
  el `pase` que la Ventanilla ya tiene.
- **Cifrado (P7, y las notas por extensión):** MLS (RFC 9420, el estándar de grupos cifrados; CryptoKit no lo trae, así que va
  con una biblioteca de MLS abierta y revisada): una llave por aparato (iPhone y
  iPad cuentan aparte), cada nota firmada por quien la manda (nadie se hace pasar por otro), la llave del grupo cambia al
  entrar o salir alguien o sumar un aparato, y los cambios de quién está los firman los miembros, no el servidor (así el
  servidor no puede colar a nadie). Un código para comparar en persona, como en WhatsApp. El servidor guarda solo lo cifrado.
- **Teléfono nuevo o perdido:** la llave de la persona se respalda en el Llavero de iCloud; si no hay respaldo, otro miembro
  conectado la vuelve a sumar y ve desde ese día. Lo viejo del grupo solo se abre con un respaldo aparte del historial, cifrado en el Llavero de iCloud; sin él, se ve desde ese día.
- **Sacar por votación (P4 y P5):** sale en cuanto los votos de «Sacar» pasan de la mitad del peso de todo el grupo; si a las
  48 h no pasaron, se queda y la votación se cierra. Justo la mitad no alcanza. El servidor sabe quién ya votó (para que nadie
  vote dos veces) pero nunca lo muestra; la barra se ve por tramos («lejos», «cerca», «más de la mitad») mientras dura, para que
  la hora de un cambio no delate a nadie. Al salir, la llave cambia. Si el secreto tiene que valer también frente a Spacio AM,
  el paso siguiente son votos ciegos (fichas de un solo uso); no hace falta para empezar.
- **Lo que deja quien sale:** sus notas se quedan en el grupo; si borra su cuenta, se borran.
- **Moderación (guía 1.2):** filtro en el teléfono antes de mandar (con el texto de la nota); «Reportar» manda el
  **Reporte de Clubs** (el id y la llave de esa sola nota, franqueo de mensajes); «Bloquear» la esconde para ti; el anfitrión
  borra notas; Spacio AM puede suspender una cuenta.
- **Que no cobre solo:** el video dura 30 días (la voz y su texto se quedan); el Worker cuenta los bytes de R2 y avisa al 80 %
  de lo gratis; al 100 %, la nota queda en espera en el teléfono («El grupo está lleno por hoy; se manda en cuanto haya
  espacio») y a Juan le llega el aviso.
- **Avisos:** un solo aviso por grupo que se va juntando y nada de 22:00 a 8:00 (la recomendada del spec del 16-dic); viaja
  cifrado y lo abre el teléfono.

**Recomendado y por qué:** **B, empezando por A.** A da grupos de verdad ya, sin costo y sin cuentas nuevas, con el mismo
servidor que después sirve a la gente de afuera; cuando estén los textos legales y quién responde reportes, abrir es sumar
Iniciar sesión con Apple, no rehacer nada. C choca con P7 y deja el costo atado a cuántas personas usan Clubs.
