# Tareas: chat-sugerida
Cada rebanada se prueba sola con `node .github/pregunta-sugerida.js .`; la de la página, también en el banco de prueba.

- [x] T1 · La regla en el prompt del turno solo para internos en el chat de texto y sin Modo clásico de Juan (sugeridaRegla_, sugeridaPermitida_ en apps-script/sugerida.js; opAgente_ en agente.js) (H1, H4).
- [x] T2 · La etiqueta [[sugerida: …]] sale del texto en agCerrarTurno_ (sugeridaSacar_), siempre, en todos los canales (H1, R-03).
- [x] T3 · La respuesta de opEnviar trae sugerida solo por sugeridaDelTurno_ (opProcesar_ en Código.js) (H4, R-06).
- [x] T4 · La ficha en SAChat.unico (js/sa-chat.js) y su estilo (.sa-chat-sugerida en ds/chat.css): se pinta al final, tocarla la manda, se va al escribir o con otro mensaje (H1, H2, H3).
- [x] T5 · Versión nueva de sa-chat.js y chat.css (CHAT_V en js/sa-nav.js y ?v= en las páginas), glosario, mapa de funciones y revisión .github/pregunta-sugerida.js en estandares.yml.
