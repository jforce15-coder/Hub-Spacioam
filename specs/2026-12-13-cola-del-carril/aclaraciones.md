# Aclaraciones: cola-del-carril
| Rama | Tinta o niebla | Respuesta | Fuente o fecha del sí de Juan |
|---|---|---|---|
| ¿Cuándo aplica? | tinta | Con Los 4 encendidos y un aparato latiendo | Juan, 13-dic-2026 («Mientras estén activos») |
| ¿Qué es «trabada»? | tinta | Espera a Juan (aprobación, pago, persona) o estado trabado; sin contador nuevo de fallos | Juan, 13-dic-2026 |
| ¿A dónde vuelve la que cedió? | tinta | Al frente, cuando Juan responde, sin interrumpir a quien trabaja | Juan, 13-dic-2026 |
| ¿Turnos por tiempo? | tinta | No: cada tarea avanza hasta terminar o hasta su límite | Juan, 13-dic-2026 («llego hasta donde me limita o termino la tarea») |
| ¿Qué pasa con la pestaña que espera a Juan? | tinta | No se toca; la siguiente usa otra pestaña del mismo carril | Juan, 13-dic-2026 («deben haber otras pestañas») |
| ¿Quién pone tareas? | tinta | Los pedidos de Juan a Los 4 (puede dejar varios) y las sesiones de Claude Code | Juan, 13-dic-2026 |
| ¿Alma o los agentes crean pedidos solos? | tinta (por ahora no) | No se construye: cambia el gasto | Regla de CLAUDE.md §2 (lo que Juan paga se pregunta) |
| Seguridad | tinta | Igual que hoy: pausa, permiso por anuncio, pagos nunca | Reglas fijas de Los 4 |
| ¿Cuántos pedidos apartados a la vez? | hecho | 2: el estado de Los 4 vive en propiedades de 9 KB | `cuatroGuardar_`, `.github/cuatro.js` (peor caso) |
| ¿Qué pasa con lo apartado al acabarse la hora? (T2) | **niebla** | Pregunta 1 | — |
| ¿Cómo se ve la cola en la pantalla? (T4, visual) | **niebla** | Pregunta 2 | — |
| ¿Las sesiones sin tarea siguen pisando? | **niebla** (chica) | Pregunta 3 | — |

## Preguntas para Juan (una a la vez, la más urgente primero)
1. **Cuando se acaba la hora encendida y hay tareas esperándote, ¿qué hacemos con ellas?**
   Recomiendo **A: se guardan y siguen cuando vuelvas a encender** (te sale una tarjeta «2 tareas te esperan»), porque la
   página ya está lista y repetir cuesta. Hoy (B) se cierran con su informe y hay que pedirlas otra vez.
2. **¿Cómo quieres ver la cola?** Es visual: se decide mirando 2 o 3 prototipos en Alma › Pruebas. Mientras tanto se dice
   con texto: «Trabajando en el iPad · 2 en cola · 1 te espera».
3. **¿Las sesiones de Claude Code que no dicen su tarea también hacen fila?** Recomiendo **sí**, en cuanto termine la
   sesión que hoy manda pasos sueltos al iPad (por eso en esta entrega siguen igual).

Mientras no conteste, queda el camino conservador: lo apartado se cierra con su informe al apagarse (como hoy), la cola se
dice con texto y las llamadas sin tarea no cambian.
