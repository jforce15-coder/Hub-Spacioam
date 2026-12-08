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
| Q1 · Mejoras a skills y playbooks: ¿solas o por Pruebas? | tinta | Los skills no son solo los de las sesiones de Claude: también los de Alma (los que use o cree Alma). Una mejora que pasa su compuerta se aplica sola en los skills de las sesiones de Claude y en los de Alma; los playbooks de Alma van primero a Pruebas, como las Macros; lo que envía, gasta, publica o toca la voz espera el sí de Juan | Juan, 8-dic-2026: «Los skills no deben ser exclusivos de las sesiones de Claude… Esto es para Alma también. Y con tu recomendación, sí, se aplican solas» |
| Q2 · El «Equipo de mejora continua» de los miércoles (mejora.js) | tinta | Se junta dentro del «Equipo de ahorro y mejora continua» (un solo nombre); «Mejora de llamadas» queda como su subequipo. T1 se construye con esto | Juan, 8-dic-2026: «Sí, juntarlo» |
| Q3 · Qué es «casi no encuentra mejoras» | tinta | El stop lo define el resultado, con la **vara**: 1) eficacia (¿logra el objetivo? si no, pierde), 2) calidad (nota del juez ciego; nunca puede bajar), 3) eficiencia (con 1 y 2 iguales o mejores, gana menos costo, tiempo y pasos); efectividad = la que pasa las tres. Stop: dos revisiones seguidas sin una versión que gane con la vara; vuelve sola con un skill o Macro nuevo o cambiado, o con una corrida que falla. La misma vara elige modelo y camino (Decisión 016, `apps-script/vara.js`) | Juan, 8-dic-2026: «El stop en la mejora lo define el resultado… efectividad, eficiencia, eficacia, calidad. Esto debe ser nuestro parámetro para elegir qué modelo usar y qué camino tomar»; el orden: «Tú decide el orden según la lógica de lo que nos ayude a obtener el mejor resultado» |

Mientras Juan contesta, T1 a T5 se construyen sin depender de Q1 a Q3 (Q1, Q2 y Q3 ya son tinta). T6 puede seguir; T7 usa la vara de T8.
