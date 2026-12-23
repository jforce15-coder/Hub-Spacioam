# Guía · Funciones de Alma y ecosistema
Que encaje con lo que Alma ya hace, sin duplicar ni contradecir.

1. **Busca antes de crear.** Lo que ya existe se usa; una regla o una lista vive en un solo lugar y los demás la leen.
   Bien: la app le pregunta al Hub cuál trámite trabaja. Mal: tres listas de «sí», una por canal.
   Pieza: `docs/mapa-funciones.json` y grep en `apps-script/` y `js/`. Visto en: #1919, #1935, #1949, #2046.
2. **Lee las Decisiones de lo que tocas antes de tocarlo.** Si tu cambio choca con una, para: o cambias tu diseño o es pregunta para Juan.
   Bien: enmendar la Decisión en el mismo PR. Mal: un aviso con el avance en la isla, contra la 117.
   Pieza: `docs/decisiones/README.md` y las líneas «Decisión NNN» del archivo. Visto en: #1887, #1920, #1940, #2047.
3. **Los papeles viajan con el código.** Concepto nuevo al glosario, función nueva al mapa, spec y Decisión que digan lo mismo que quedó.
   Bien: el agente actualizador-docs antes del PR. Mal: el código reparte 80/20 y el spec dice «partes iguales».
   Pieza: `.claude/agents/actualizador-docs.md`. Visto en: #1924, #1935, #1942, #1949, #2034, #2035.
4. **Los nombres salen del glosario.** Si dudas entre dos palabras, la columna «Evitar» lo resuelve.
   Bien: «Centro de mando». Mal: «Pendientes» o «el panel».
   Pieza: `docs/GLOSARIO.md`.
5. **Tocar un aviso abre justo eso.** La tarjeta, la conversación o la prueba; nunca la raíz ni una lista.
   Bien: { pend: id } en el aviso. Mal: el aviso de reseñas que abría la raíz del Hub.
   Pieza: `apps-script/pushdestino.js` y `js/sa-destino.js`. Visto en: #1910, #2021, #2047.
6. **Vive dentro del ecosistema y para cada audiencia.** Hub, app, Centro de mando o registro; el principal, el equipo, un socio y un huésped no ven lo mismo.
   Bien: el aviso va solo al administrador principal. Mal: una página suelta o un texto igual para todos.
   Pieza: `audienciaDe_` (`apps-script/audiencia.js`) y `almaPrompt_` (`apps-script/persona.js`).
