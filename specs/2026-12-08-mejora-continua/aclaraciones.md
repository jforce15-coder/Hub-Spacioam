# Aclaraciones: mejora-continua
| Rama | Tinta o niebla | Respuesta | Fuente o fecha del sí de Juan |
|---|---|---|---|
| Dueño | tinta | El Equipo de ahorro (gasto.js, GASTO_AHORRO), que pasa a llamarse «Equipo de ahorro y mejora continua» | Juan, 8-dic-2026 |
| Turno al grabar | tinta | Al grabar una Macro, un agente quita los pasos humanos y deja una versión directa; va a Pruebas y Juan la prueba antes de reemplazar la original | Juan, 8-dic-2026 |
| Turno semanal | tinta | Cada semana revisa todos los skills y Macros con sus corridas reales; se detiene cuando dos semanas seguidas casi no encuentra mejoras | Juan, 8-dic-2026 |
| Lo que envía, gasta o publica | tinta | No cambia sin el sí de Juan (R-03; regla en el código) | Juan, 8-dic-2026 |
| ¿La Macro llega al Hub? | hecho | No: vive en `macros.json` del teléfono. Hace falta mandarla (H2) | alma-app `Macro.swift` |
| ¿Se pueden medir las corridas? | hecho | En el teléfono sí (hechas, incompletas, no abrió, esperó a Juan); en el Hub no hay recibo (H3) | `Macro.swift` `correrTarjeta` |
| ¿Dónde se anotan los usos de los skills? | hecho | En ningún lado: ni los de las sesiones ni `leer_playbook` (H6) | `persona.js`, `recibos.js` |
| Qué cuenta como skill | supuesto | Skills de sesión (Hub y app), Playbooks y Macros; fuera Recetas, Biblioteca y Prueba A/B | spec.md · Supuestos |
| Cómo se prueba la directa | supuesto | Prueba en la app (`en_app`): la directa sale al lado de la original, Juan la corre una vez y contesta; la máquina compara su corrida con la de la original | Encaja con «va a Alma › Pruebas»; Prueba en la app, Juan 7-dic-2026 |
| Quién es «el agente» del turno al grabar | supuesto | Una llamada a la IA en el Hub (modelo de siempre, prompt en JSON), no un microproyecto | spec.md · Supuestos |
| Tope semanal | supuesto | 2 mejoras de skills por semana, como el ahorro (GASTO_PARETO_MAX_) | gasto.js |
| Q1 · Mejoras a skills y playbooks: ¿solas o por Pruebas? | niebla → pregunta | Recomendado: los skills de las sesiones de Claude se aplican solos con su compuerta en verde (no cambian lo que Juan ve); los playbooks de Alma (cambian cómo trabaja Alma) van a Pruebas como las Macros; lo que envía, gasta, publica o toca la voz espera a Juan | En cola: pregunta a Juan |
| Q2 · El «Equipo de mejora continua» de los miércoles (mejora.js) | niebla → pregunta | Recomendado: se junta en este equipo (un solo nombre); su ronda de los miércoles queda como «ronda de voz e IA» del equipo y Mejora de llamadas como su subequipo | En cola: pregunta a Juan |
| Q3 · Qué es «casi no encuentra mejoras» | niebla → pregunta | Recomendado: una semana está vacía si no se aplicó ninguna mejora y ninguna propuesta quita al menos 10 % de pasos o de tiempo; con dos vacías seguidas se pausa; vuelve con un skill o Macro nueva o cambiada, o una corrida que falla | En cola: pregunta a Juan |

Mientras Juan contesta, T1 a T5 se construyen sin depender de Q1 a Q3 (salvo el nombre del glosario en T1, que espera Q2). T6 y T7 esperan las respuestas.
