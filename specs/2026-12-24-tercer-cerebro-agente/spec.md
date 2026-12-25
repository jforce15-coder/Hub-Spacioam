# Tercer cerebro de Claudio: un agente gestionado de la plataforma de Claude

Kit: evaluar-idea · Pedido de Alma: pc1797929772344 · Issue #2013 · Estado: **análisis, sin construir** (falta el sí de Juan).

## Palabras de Juan
> Conectar un tercer agente/cerebro desde Cloud Platform (como Vibe Code Coach o agente de Cloud) junto a Cloud Code y Cloud API.
> Analizar arquitectura y pasos de integración. Cuál es la mejor y más fácil forma.

«Cloud Code», «Cloud API» y «Cloud Platform» son, en la transcripción de la voz, **Claude Code**, **la API de Claude** y **la plataforma
de Claude** (la consola donde se crean agentes). Lo que se crea ahí es un **agente gestionado** (Managed Agents, beta).

## Problema
Hoy Claudio tiene dos cerebros que trabajan solos, más la sesión con Juan (Decisión 149):
- **plan**: la rutina de Claude Code (el plan de Juan, ya pagado; tiene límite semanal).
- **api**: el workflow «Claudio» (`.github/workflows/claudio.yml`) corre Claude Code en una máquina de GitHub con la llave de la API.
`claudioDonde_` (`apps-script/claudiodonde.js`, Decisión 129) elige entre plan, api, github y espera.
Juan quiere un tercero hecho en la plataforma de Claude, que entre en la misma cadena.

## Lo que es un agente gestionado (hechos)
- Se crea **una vez** un «agente» (modelo, instrucciones, herramientas) en la consola o por la API; queda guardado con versión.
- Cada trabajo abre una **sesión**: Anthropic corre el bucle del agente y le da su propia máquina (bash, archivos, git).
- Se le montan **repos de GitHub**: el token nunca entra a la máquina (lo pone un proxy de Anthropic al salir). Para abrir PR hace
  falta además la conexión de GitHub (MCP) con su credencial guardada en una bóveda.
- **Cobro**: los mismos tokens que la API más **US$0,08 por hora** de sesión. Cada sesión acepta un **tope en dólares** que
  Anthropic hace cumplir.
- Se cobra a la **misma cuenta de la consola que la API**: no trae créditos nuevos. Si la API llegó a su límite de uso del mes,
  el agente también.

## Solución recomendada (la más fácil): Claudio como agente, un nivel más en la cadena
Un solo Claudio (Decisión 149): el agente **no lleva instrucciones propias**. Sus instrucciones son el mismo bloque de las rutinas
(`claudio/puertas/rutina.md`) con `"cerebro":"agente"`; lee `claudio/CLAUDIO.md` y `claudio/puertas/pedido.md` del repo como los otros.

```
Juan → Alma → Hub (paraClaudeDisparar_) → claudioDonde_ ─┬─ plan    · rutina de Claude Code
                                                          ├─ api     · workflow «Claudio» en GitHub
                                                          ├─ agente  · sesión del agente gestionado   ← nuevo
                                                          └─ espera
          el agente → «empecé» / relevo / respuesta al mismo respuesta_url (la misma llave de un solo uso)
```

- El Hub abre la sesión directo (UrlFetchApp a `POST /v1/sessions`): agente, ambiente, repo del Hub montado y un primer mensaje
  con el id del pedido, su llave y respuesta_url (igual que el payload de la rutina). Nada de esto pasa por GitHub.
- El tope de cada sesión es la misma reserva de hoy (US$3): ya no quedan reservas colgadas, porque el tope lo cumple Anthropic.
- El ambiente solo deja salir a GitHub y al Hub (`allowed_hosts`); la búsqueda web, apagada.
- Apagado de fábrica: `CLAUDIO_AGENTE` en Ajustes › Llaves.

### Por qué esta y no otras
| Opción | Qué es | Veredicto |
|---|---|---|
| **A · Agente «Claudio» en la cadena** | Lo de arriba | **Recomendada**: mismas reglas, una función decide, apagado hasta probarlo |
| B · Usar tal cual un agente ya hecho en la consola («Vibe Code Coach») | Otro agente con sus propias instrucciones | No: serían dos Claudios con reglas distintas (lo que la Decisión 149 quitó). Sirve su id solo si se le cambian las instrucciones por las de la rutina |
| C · El mismo agente cobrado por Google Cloud (Claude gestionado por Anthropic en Google Cloud) | Igual que A, otra cuenta de cobro | Interesante porque es **otro presupuesto**: si la API se llena, sigue. Requiere activarlo en Google Cloud; se evalúa después de A |
| D · Una rutina más de Claude Code | Otra rutina del mismo plan | No es otro cerebro: gasta el mismo límite semanal |

### Lo que gana y lo que no
- Gana: no usa minutos de GitHub ni se corta a las 2 h; costo exacto por sesión; el agente se ve y se edita en la consola, con versiones.
- No gana: créditos. Mientras la cuenta de la API esté en su límite (hasta el 1-ene), tampoco corre.
- Riesgo: es beta; puede cambiar. Por eso entra como nivel más, apagado, y la API de GitHub sigue igual.

## Historias de usuario
1. Como administrador, cuando el plan está lleno, mi pedido lo toma el agente gestionado y me llega la misma respuesta de siempre.
2. Como administrador, el agente sigue las mismas reglas, revisiones y Consejo que los otros cerebros.
3. Como administrador, cada pedido del agente cuesta como mucho el tope que fijé y se suma al tope del mes de Claudio.
4. Como administrador, prendo y apago el agente en Ajustes › Llaves sin un PR.
5. Como administrador, si el agente se corta, el relevo deja seguir a otro cerebro donde quedó.

## Tickets (rebanadas verticales, en una rama y un PR)
- **T1 · El agente como archivo**: `claudio/agente/agent.md` + `environment.yaml` (instrucciones = bloque de `rutina.md` con
  cerebro «agente»; Sonnet para sencillo y Opus para complejo: dos agentes), sincronizados con `ant apply` desde un workflow con el
  secreto de la API. Prueba: el texto del agente es el mismo de `rutina.md` (check, como `.github/un-solo-claudio.js`).
- **T2 · El Hub abre la sesión**: `apps-script/claudioagente.js` (`claudioAgenteLanzar_`): sesión con tope US$3, repo montado con el
  token de GitHub de Ajustes › Llaves, primer mensaje con el pedido. Prueba con dobles, sin red.
- **T3 · La cadena**: nivel `agente` en `claudioDonde_` (después de api, antes de espera; con `CLAUDIO_AGENTE_PRIMERO` va antes que la
  api) + casos en `.github/claudio-respaldo.js` + nombre en `CLAUDIO_NIVEL_NOMBRE_` y en la isla.
- **T4 · Costo y relevo**: «empecé» acepta `cerebro:"agente"`; al terminar, el Hub lee el uso de la sesión y reemplaza la reserva.
- **T5 · Prueba real**: un pedido chico, con el sí de Juan al gasto (estimado US$1 a 2 por pedido, como la API).

## Lo que necesita de Juan (solo si dice que sí)
- El sí a construirlo apagado y al gasto de la prueba.
- Un token de GitHub de solo los repos de Spacio AM en Ajustes › Llaves (nunca en el chat).
- Nada más en la consola: el agente lo crea el workflow con la llave que ya existe.
