# Spec: cola-del-carril
## Problema
Juan, 13-dic-2026: «Mientras estén activos, las pantallas de browser no tienen que estar pausadas. Cuando haya una tarea que se quede trabada por algún tema, deben haber […] otros agentes que tengan otras tareas en cola, que estaban esperando turno. […] Necesito que siempre haya tareas que podamos estar avanzando en el navegador.»

Hoy, cuando un agente de Los 4 llega a algo que solo Juan destraba (su sí a un permiso, un pago, una pantalla privada), el pedido entero se queda dormido y el siguiente pedido espera en la cola sin empezar. Y las sesiones de Claude Code que usan la pestaña con el robot se pisan: el paso de una borra el de la otra.

## Solución
Quien espera a Juan o está trabado **cede el lugar**. El Coordinador toma el siguiente pedido de la **cola del carril** y ese pedido navega en otra pestaña del mismo carril; la pestaña que espera a Juan no se toca. Cuando Juan responde, la tarea que cedió vuelve al frente y sigue donde iba. Las sesiones de Claude Code hacen fila corta para la pestaña. La cola se dice con texto en lo que la app ya pinta.

## Historias de usuario
### H1 · La cola no se para cuando una tarea me espera (P1)
Como administrador principal, puedo dejarle varios pedidos a Los 4 y, si uno queda esperando mi respuesta, el siguiente empieza solo.
**Por qué esta prioridad:** es el pedido de Juan, con sus palabras.
**Prueba sola:** `node .github/cuatro.js` (sección 12) y `node .github/cuatro-lanzar.js` (sección 9, con el tic).
**Escenarios:** 1. **Dado** un pedido con su Navegador esperando mi sí y otro pedido en la cola, **cuando** corre el tic, **entonces** el Coordinador ya trabaja en el segundo y el Navegador sigue en su página. 2. **Dado** que alguien del equipo todavía trabaja o espera una página, **cuando** corre el tic, **entonces** nadie cede.

### H2 · La que cedió vuelve al frente sin repetir pasos (P1)
Como administrador principal, puedo responder (sí, listo, pago) y la tarea que me esperaba sigue donde iba, antes que las que llegaron después y sin cortar a quien trabaja.
**Por qué esta prioridad:** sin esto, ceder sería perder el trabajo hecho.
**Prueba sola:** las mismas dos revisiones: vuelve al frente de la cola, se restaura con su nota, su progreso y su gasto, y despierta con su nota.
**Escenarios:** 1. **Dado** un pedido apartado y el lugar ocupado, **cuando** respondo, **entonces** pasa al frente de la cola y entra al quedar libre el lugar. 2. **Dado** el lugar libre, **cuando** respondo, **entonces** vuelve ya.

### H3 · Las sesiones de Claude Code esperan su lugar (P1)
Como administrador principal, puedo tener varias sesiones de Claude Code usando la pestaña sin que se pisen: una corre y las demás saben su posición.
**Por qué esta prioridad:** hoy se borran los pasos entre ellas.
**Prueba sola:** `node .github/sesiones.js` (sección 12).
**Escenarios:** 1. **Dado** una tarea con el lugar, **cuando** otra pide un paso, **entonces** recibe «En cola, posición 2» y su paso no se guarda. 2. **Dado** una llamada sin tarea, **cuando** llega, **entonces** corre igual que antes.

### H4 · Veo cuántas esperan (P2)
Como administrador principal, puedo leer en Sesiones de los 4 cuántas tareas hay en cola y cuántas me esperan.
**Por qué esta prioridad:** solo texto por ahora; cómo se ve la cola es una decisión visual pendiente (T4).
**Prueba sola:** `node .github/sesiones.js`: «Trabajando en el iPad · 2 en cola · 1 te espera».

## Requisitos
- **R-01**: Aplica con Los 4 encendidos. «Trabada» = espera a Juan (aprobación, pago, persona) o estado trabado. Sin contador nuevo de fallos.
- **R-02**: Una sola función decide quién cede (`cuatroCede_`); otra sola decide quién tiene el lugar entre sesiones (`sesColaPedir_`).
- **R-03**: La pestaña que espera a Juan no se toca; la tarea siguiente usa otra pestaña del mismo carril.
- **R-04**: Máximo 2 pedidos apartados; el estado cabe en 8.800 letras por propiedad en el peor caso.
- **R-05**: Cada tarea avanza hasta terminar o hasta su límite; sin rebanadas de tiempo.
- **R-06**: La cola de sesiones tiene máximo 5; cede con pausa, permiso pedido o 120 s sin pedir paso; sin texto de páginas en el estado; la lista cerrada de pasos no cambia.
- **R-07**: Una llamada a `sesiones_probar` sin tarea funciona exactamente como antes.
- **R-08**: Pausa («Te toca a ti»), permiso por anuncio y pagos no cambian. Nadie más que Juan (y las sesiones de Claude Code) pone tareas.
- **R-09**: El proyecto de Apps Script queda por debajo de los bytes de antes.

## Éxito medible
- **E-01**: Con un pedido esperando a Juan y otro en cola, el segundo empieza en el mismo tic (antes: al contestar Juan o al acabarse la hora).
- **E-02**: Al volver, el Coordinador despierta con su nota y no vuelve a planear.
- **E-03**: Dos sesiones con tarea nunca se borran un paso entre sí.

## Supuestos
- Solo se aparta al Coordinador (el único lugar que frena la cola); el agente que espera a Juan se queda en su lugar para que su pestaña no se toque.
- Si el Navegador y el Buscador esperan a Juan a la vez, el pedido siguiente solo puede leer con el Revisor hasta que Juan responda.
- Al acabarse la hora, lo apartado se cierra como todo lo demás, con su informe (lo de hoy), hasta que Juan decida T2.
