# Spec: cocina-alma-se-queda
## Problema
Juan está cocinando con el Recetario o el Joule y quiere preguntarle algo a Alma sin salir de la Cocina. Hoy la roca de la Cocina no abre a Alma (un toque la sacude, dos llevan al Hub) y, si sale de la Cocina, al volver empieza desde la biblioteca: pierde el paso y la cocción a la vista.
## Solución
**Alma en la Cocina.** En la app, un toque a la roca abre la llamada de siempre sin salir de la página (la pantalla de la llamada se baja) y Alma recibe lo que se ve: la receta, el paso, el término, Ajustes del Joule y la cocción en curso. Cada cambio de pantalla se guarda (**dónde quedó la Cocina**) y, con la llamada abierta, se le cuenta. Alma dice el cambio de tema con la herramienta de voz `tema_cocina` en el mismo turno (sin otra llamada al modelo): otro tema → la app va al inicio y la llamada sigue; de vuelta a la cocina → la app abre `cocina.html#volver` y la Cocina queda donde estaba. Al abrir la llamada desde el inicio, si la Cocina quedó abierta hace menos de 4 h o la cocción sigue, Alma lo sabe («COCINA EN PAUSA») y puede volver. Dos toques a la roca: al inicio.
## Historias de usuario
### H1 · Alma se queda en la Cocina (P1)
Como administrador principal, toco la roca en la Cocina y Alma me habla ahí mismo de lo que veo, sin tapar la Cocina.
**Prueba sola:** `node .github/cocina-alma.js` (4) y en la app: paso 6, un toque, «¿en qué paso voy?».
**Escenarios:** 1. **Dado** que estoy en el paso 6 «Espera» con el término 56 °C, **cuando** toco la roca y pregunto «¿en qué paso voy?», **entonces** Alma dice el paso 6 y el término, y la Cocina sigue a la vista. 2. **Dado** que la llamada está abierta, **cuando** paso al paso 7, **entonces** Alma ya sabe que voy en «Seca».
### H2 · Otro tema me lleva al inicio (P1)
Como administrador principal, si en la llamada hablo de otra cosa, la app se va al inicio y Alma sigue conmigo.
**Prueba sola:** `node .github/cocina-alma.js` (2).
**Escenarios:** 1. **Dado** que hablo con Alma en la Cocina, **cuando** pregunto «¿qué llegadas hay hoy?», **entonces** la app va al inicio sin colgar y Alma contesta ahí.
### H3 · Volver a la cocina me regresa donde quedé (P1)
Como administrador principal, si vuelvo a preguntar por la cocina o lo que cocino, la app regresa a la pantalla donde quedé.
**Prueba sola:** `node .github/cocina-alma.js` (1, 2 y 3).
**Escenarios:** 1. **Dado** que salí de la Cocina en el paso 6, **cuando** pregunto «¿cuánto le falta a la hamburguesa?», **entonces** la app abre la Cocina en el paso 6, con el mismo término. 2. **Dado** que inicié el Joule y la app me llevó al inicio, **cuando** abro la llamada y pregunto por la cocción, **entonces** vuelve a Ajustes del Joule con la cocción en curso.
### H4 · Fuera de la app, lo de antes (P3)
Como administrador en el navegador, la roca de la Cocina hace lo de antes (la llamada vive en la página y cambiar de página la cortaría).
**Prueba sola:** `node .github/cocina-alma.js` (4: sin la app no hace nada).
## Requisitos
- **R-01**: Una sola función guarda dónde quedó la Cocina (`AlmaCocina.guardar`) y una sola la restaura (`restaurar` en `alma/cocina.html`), solo con la API pública del Recetario: sirve a cualquier diseño.
- **R-02**: El cambio de tema sale de la herramienta de voz `tema_cocina` (cliente, sin respuesta), sin otra llamada al modelo. Sus reglas van en el contexto de la llamada («COCINA», «COCINA EN PAUSA»), no en el prompt: 0 caracteres de prompt.
- **R-03**: Lo guardado lleva solo campos conocidos y cortos (sin datos de nadie); vence a las 4 h salvo con la cocción en curso.
- **R-04**: Con la llamada abierta, una ráfaga de cambios se cuenta una vez (1,2 s quieta) y lo mismo no se repite.
- **R-05**: Sin cambios en end_call, guardrails, LLM ni voz de ElevenLabs. Tras unir, voz_sync (herramienta nueva).
## Criterios de éxito
- **CE-01**: En la app, con la llamada abierta en la Cocina, cambiar de tema y volver deja la Cocina en el mismo paso y término, sin colgar.
- **CE-02**: `node .github/cocina-alma.js` en verde y el presupuesto de voz sin cambio (36 572).
## Fuera de alcance
- El diseño de la Cocina (lo hace otro equipo).
- Llamadas que empiezan por el anillo, el Modo calle o la conferencia: no reciben «COCINA EN PAUSA» (solo la roca del inicio).
- El navegador: ahí no hay cambio de pantalla con la llamada abierta.
