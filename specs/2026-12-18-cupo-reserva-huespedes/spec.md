# Reserva de huéspedes y lo de fondo por GitHub

## Problema
Si Google se queda sin cupo de llamadas a internet, Alma no puede contestar a los huéspedes. Hoy el Hub va en 69 % del
límite casi todo el día y nada le guarda cupo a los huéspedes: la voz, el chat, Epi y las otras apps pueden gastarse lo último.

## Solución
Una sola función (`cupoDonde_`, Decisión 130) decide dónde corre cada tarea: en Google, en GitHub Actions (gratis) o en
espera. El último 6 % del límite queda solo para responder a huéspedes y entrar. Lo pesado que solo copia archivos (subir
páginas a Cloudflare) lo hace GitHub desde el 40 %.

## Historias de usuario
1. Como administrador principal, aunque el cupo de Google esté casi lleno, Alma sigue contestando a los huéspedes.
2. Como administrador principal, con el cupo alto, las páginas del Hub y de las web apps se siguen publicando, por GitHub.
3. Como administrador principal, me llega un aviso (uno al día como mucho) solo si la reserva de huéspedes peligra.
4. Como desarrollador, si agrego una tarea de fondo nueva a la cola, la revisión me obliga a darle su clase: no se salta la función que decide.
5. Como administrador principal, en «Uso» y en el robot cupo_top veo si estamos en la reserva y desde qué % trabaja GitHub.
