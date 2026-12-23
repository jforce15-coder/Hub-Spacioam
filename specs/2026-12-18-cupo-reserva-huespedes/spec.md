# Reserva de cupo para huéspedes y lo de fondo por GitHub

## Problema
Si Google se queda sin cupo de llamadas a internet, Alma no puede contestar a los huéspedes. Hoy el Hub va en 69 % del
límite casi todo el día y nada le guarda cupo a los huéspedes: lo de fondo y lo pedido pueden gastarse lo último.

## Solución
Una sola función (`cupoDonde_`, Decisión 133) decide dónde corre cada tarea: en Google, en GitHub Actions (gratis) o en
espera. Desde el 94 % (el último 6 %) esperan lo de fondo, lo pedido y el Modo inicio; huéspedes, entrar, la voz, el chat,
Epi, Hola y la limpieza siguen (las decisiones del 1-nov y #836 no cambian). Lo pesado que solo copia archivos (subir páginas
a Cloudflare) lo hace GitHub desde el 40 %, y GitHub solo cuenta como listo tras una subida que salió bien.

**Esta es la primera parte.** `promesasRevisar_` (el que más gasta, T5) y el respaldo de la bandeja (T6) siguen en Google;
que Hola frene con el nivel que el Hub ya le manda es T7. Hasta entonces la reserva reduce mucho el riesgo, pero no lo
garantiza: el cupo es de toda la cuenta.

## Historias de usuario
1. Como administrador principal, aunque el cupo de Google esté casi lleno, Alma sigue contestando a los huéspedes.
2. Como administrador principal, con el cupo alto, las páginas del Hub y de las web apps se siguen publicando, por GitHub.
3. Como administrador principal, me llega un aviso (uno al día como mucho) solo si la reserva de cupo para huéspedes peligra.
4. Como desarrollador, si agrego una tarea de fondo nueva a la cola, la revisión me obliga a darle su clase: no se salta la función que decide.
5. Como administrador principal, en «Uso» y en el robot cupo_top veo si estamos en la reserva, cuánto dura a este ritmo y desde qué % trabaja GitHub.
