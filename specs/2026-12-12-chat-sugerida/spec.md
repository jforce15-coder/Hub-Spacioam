# Spec: chat-sugerida
## Problema
Juan (12-dic-2026): «Me gustan estas preguntas sugeridas que aparecen ahora en Claude… haciendo una sugerencia de cosas que
le podrían interesar preguntar al usuario. Siempre hablando de los temas relevantes de la conversación. Eso lo quiero
integrar al chat de Alma con el usuario. De momento solo con usuarios como el mío. O con los usuarios internos como Gabriel
o mi esposa.» Hoy, después de cada respuesta, la persona tiene que pensar y escribir la siguiente pregunta.
## Solución
Debajo de cada respuesta de Alma en el chat de texto sale UNA **Pregunta sugerida**: una ficha a la derecha, borde fino y
fondo blanco, con una pregunta corta sobre lo que están hablando, escrita como si la persona la hiciera. Tocarla la manda
como su mensaje. Se va al escribir, al mandar otra cosa o al llegar otro mensaje. Solo la ven los usuarios internos.
## Historias de usuario
### H1 · La ficha después de cada respuesta (P1)
Como administrador principal, después de cada respuesta de Alma en el chat veo una pregunta que me podría interesar hacer
a continuación, sobre algo concreto de la conversación.
**Por qué esta prioridad:** es el pedido.
**Prueba sola:** `node .github/pregunta-sugerida.js .` y el banco de prueba «Pregunta sugerida en el chat».
**Escenarios:** 1. **Dado** que pregunto «¿qué llegadas hay hoy?», **cuando** Alma responde, **entonces** abajo a la
derecha sale una ficha como «¿A qué hora llega el primero?». 2. **Dado** que no hay una buena pregunta, **cuando** Alma
responde, **entonces** no sale nada.
### H2 · Tocarla la manda (P1)
Como administrador, toco la ficha y se manda como si yo la hubiera escrito; Alma la contesta y trae otra.
**Prueba sola:** en el banco, tocar la ficha pinta mi mensaje y una respuesta nueva.
### H3 · Se va cuando hago otra cosa (P2)
Como administrador, si empiezo a escribir o mando otra cosa, la ficha desaparece.
**Prueba sola:** en el banco, escribir en el cuadro la quita.
### H4 · Solo internos y nunca con el Modo clásico (P1)
Como administrador principal, solo yo y el equipo interno la vemos; huéspedes, socios y externos nunca. Con el Modo clásico
prendido no me sale.
**Prueba sola:** la revisión con dobles (audiencias, canales, Modo clásico).
## Requisitos
- **R-01**: La pregunta sale de la misma respuesta del modelo, sin otra llamada (etiqueta que el sistema quita).
- **R-02**: Una sola pregunta, de 60 caracteres como mucho, sin enlaces, en el idioma de la persona y que Alma pueda contestar.
- **R-03**: Solo en el chat de texto (Hub y app). En la llamada, el Modo calle y WhatsApp, no; la etiqueta igual se quita.
- **R-04**: Solo audiencias «principal» y «equipo» (los administradores del Control de usuarios). La familia con herramientas
  limitadas, asociados y externos, no.
- **R-05**: Con el Modo clásico prendido no sale con Juan (el Modo clásico solo cambia a Juan; con el equipo no cambia nada).
- **R-06**: Si el turno fue un pedido a Claude o algo que se le pasó a Juan, no sale.
## Éxito medible
- **E-01**: Después de cada respuesta normal del chat de un usuario interno hay a lo más una ficha, y ninguna etiqueta se ve.
- **E-02**: Ninguna llamada nueva al modelo por turno.
## Supuestos
- La pregunta no se guarda: si se recarga el chat, no vuelve (igual que en Claude, vive solo con la última respuesta).
- «Equipo interno» = los administradores del Control de usuarios (ya deja fuera a propietarios, socios, técnicos y proveedores).
- La app de iPhone muestra el mismo chat web (WKWebView): no hace falta tocar alma-app.
- La regla va en el prompt del chat de texto (chat_texto) solo cuando la persona la ve: +316 caracteres por turno. El tope de
  .github/presupuesto-prompts.json sube de 25 020 a 25 340 con esta nota; Juan lo aprueba al unir.
