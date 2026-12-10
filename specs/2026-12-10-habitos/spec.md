# Spec: Hábitos (Habits)
## Problema
Juan, 10-dic-2026: «a habit is just a memory of steps you previously followed to solve a problem in the past». Hoy cada caso parecido se vuelve a pensar desde cero: gasta IA, tarda y a veces vuelve a preguntarle a Juan lo que ya se resolvió.
## Solución
Cada problema de la operación que se resuelve bien deja un **hábito**: la situación (cómo se reconoce) y los pasos que funcionaron. El Equipo de ahorro y mejora continua lo optimiza (menos pasos, más directo). Cuando la situación vuelve, Alma reconoce el hábito y lo sigue.
## Historias de usuario
### H1 · Nace un hábito (P1)
Como administrador principal, cuando un caso se cierra bien, Alma guarda el hábito sin que yo haga nada.
**Por qué esta prioridad:** sin hábitos guardados no hay nada que repetir.
**Prueba sola:** cerrar un caso de prueba y ver el hábito nuevo en la lista.
**Escenarios:** 1. **Dado** un caso de huésped resuelto con la respuesta B del equipo y sin reabrirse, **cuando** pasa el plazo de [ACLARAR: cuándo cuenta como «bien»], **entonces** aparece el hábito con su situación y sus pasos, sin datos personales.
### H2 · Alma lo sigue la próxima vez (P1)
Como administrador principal, cuando vuelve a pasar algo parecido, Alma sigue el hábito en vez de pensarlo desde cero.
**Por qué esta prioridad:** es el ahorro de tiempo y de IA que pide Juan.
**Prueba sola:** simular la misma situación y ver que Alma usa el hábito.
**Escenarios:** 1. **Dado** un hábito guardado, **cuando** llega una situación parecida, **entonces** [ACLARAR: Alma lo hace sola o propone los pasos y espera el sí].
### H3 · El hábito mejora solo (P2)
Como administrador principal, el Equipo de ahorro y mejora continua optimiza cada hábito y solo lo reemplaza si la versión nueva sale igual o mejor.
**Prueba sola:** un hábito con un paso de más sale con la versión directa «a prueba».
### H4 · Veo y corrijo mis hábitos (P2)
Como administrador principal, veo la lista de hábitos (qué resuelven, cuántas veces se usaron, cuánto ahorraron) y puedo borrar o corregir uno.
**Prueba sola:** abrir la lista y borrar un hábito.
## Requisitos
- **R-01**: Un hábito nunca guarda teléfonos, correos, nombres de huéspedes, montos ni llaves: solo la forma de la situación y de los pasos.
- **R-02**: Un hábito nunca manda un mensaje a huéspedes, equipo o terceros sin el sí de Juan para ese texto (regla fija).
- **R-03**: De dónde se aprende: [ACLARAR: casos de huéspedes, avisos resueltos, decisiones del equipo, pedidos a Alma, sesiones de Claude].
- **R-04**: Recetas y Macros quedan como dos tipos de hábito (una sola palabra para Juan) [ACLARAR: supuesto].
- **R-05**: Un hábito que falla al seguirse se marca y vuelve a pensarse con la IA (como las Recetas).
## Éxito medible
- **E-01**: Casos parecidos resueltos con un hábito, por semana, y la IA ahorrada.
- **E-02**: Ningún hábito mandó un mensaje sin el sí de Juan.
## Supuestos
- Los hábitos viven en el Hub (una hoja privada), como las Recetas.
