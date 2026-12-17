# 093 · Para después y responder desde la ventanita
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan pidió tres cosas para los mensajes de Alma.
- Posponerlos deslizando, «igual que los correos».
- Respuestas inteligentes: «opciones ya precargadas con opción ABC».
- Contestarlos con voz: un botón «Contestar con voz» que graba al primer toque y, al segundo, para y guarda. Esa nota de
  voz es la respuesta.

## Decisión
- **Los gestos de Correos, una sola regla.** La regla vive en js/sa-deslizar.js y la usan Correos y la ventanita:
  - derecha = Listo (leído);
  - izquierda = Después.
  - Hacia arriba, desde la barra de arriba de la ventanita, sigue siendo Minimizar. Ahí no hace falta Responder, porque las
    respuestas ya están a la vista.
- **Después vuelve mañana a las 8**, igual que el correo. Mientras espera, el mensaje no sale y cuenta en «Para después».
  La única que pospone es mensajePosponer_.
- **Respuestas rápidas.**
  - Si es una decisión, sus opciones salen como A · B · C, con la recomendada marcada. Tocar una responde esa decisión
    por pendResponderAnotado_, el mismo camino del botón de la tarjeta. No se le escribe a nadie por otro lado.
  - ~~Si no es decisión, salen hasta 3 respuestas cortas según su tipo (MENSAJE_RESPUESTAS_).~~ Cambió el 17-dic-2026: lo
    informativo no trae respuestas, solo «Entendido» o deslizar (Decisión 099).
  - La única que responde es mensajeResponder_.
- **Contestar con voz.**
  - Usa el grabador de siempre (SAComp.dictar) con guardar.
  - El audio va al Drive de Alma, sin compartir.
  - El texto sale de transcribirDiag_ con sinEleven: la voz de Juan nunca va a ElevenLabs.
  - Si la nota dice una opción («la B», «la tercera» o su texto), se marca; si no, queda como respuesta libre.
- **Quién lee las respuestas.** Las sesiones y Claudio las ven con la acción del robot «mensajes_respuestas»: la opción,
  el texto y el enlace al audio.

## Por qué
Juan ya aprendió los gestos en Correos, así que no hay que inventar otros. Una sola función para posponer y otra para
responder evitan que cada pantalla haga lo suyo.

## Lo que no se toca
- El flujo de aprobación de lo que se le escribe a huéspedes o a terceros: una opción de la ventanita entra por el mismo
  camino que el botón de la tarjeta.
- El dibujo de Los 4 y de la isla.

## Dónde vive
- `apps-script/mensajes.js`: mensajePosponer_, mensajeResponder_, mensajeOpcionDe_ y MENSAJE_RESPUESTAS_.
- `apps-script/Código.js`: las acciones mensaje_posponer, mensaje_responder y mensajes_respuestas, y sinEleven en
  transcribirDiag_.
- `js/sa-deslizar.js`: la regla de los gestos.
- `js/sa-destino.js`: A · B · C, las respuestas cortas, Contestar con voz y deslizar.
- `js/sa-compositor.js`: dictar con guardar.
- `alma/correos.html`: usa la misma regla de los gestos.
- `.github/notif-ajustes.js`: el bloque 12.
