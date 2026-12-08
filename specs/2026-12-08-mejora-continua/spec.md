# Spec: mejora-continua
## Problema
Las Macros quedan como salen de la lección de Juan, con sus pasos humanos, y los skills nadie los revisa. Cada mejora de hoy la hace una sesión de Claude a mano, iterando con Juan (así quedó directa la de PedidosYa). Juan, 8-dic-2026: «optimizar continuamente todos los skills y todos los macros: menos pasos, nada de tareas innecesarias, más directo […] los humanos cambian de página y bajan la pantalla al grabar; un agente puede ser mucho más directo».

## Solución
El Equipo de ahorro pasa a ser el **Equipo de ahorro y mejora continua**, con dos turnos nuevos:
1. **Al guardar una Macro**, un agente entiende qué quiere lograr y deja su **versión directa**. La versión directa llega a Centro de mando › Pruebas; Juan la corre una vez en la app y, si funciona, reemplaza a la original.
2. **Cada semana** revisa todos los skills, playbooks y Macros con lo que pasó en sus **corridas** reales y propone la versión con menos pasos. Se pausa solo cuando dos semanas seguidas casi no encuentra mejoras.
Nada que envíe, gaste o publique cambia sin el sí de Juan.

## Historias de usuario
### H1 · El equipo tiene un solo nombre y un solo lugar (P1)
Como administrador principal, veo en Gasto de Alma la sección «Equipo de ahorro y mejora continua», con lo de ahorro como hoy y, aparte, las mejoras de Macros y skills (pasos antes → después y su estado).
**Por qué esta prioridad:** es donde vive todo lo demás; sin un lugar, las mejoras no se ven.
**Prueba sola:** con una fila de ahorro y una de mejora de ejemplo, la sección muestra las dos, cada una en su bloque.
**Escenarios:** 1. **Dado** un proyecto de ahorro y una Macro con versión directa a prueba, **cuando** abro Gasto de Alma, **entonces** veo el ahorro como antes y la Macro con «7 pasos → 3 · a prueba».

### H2 · La Macro que guardo llega al equipo (P1)
Como administrador principal, cuando guardo una Macro o una Guía de pasos en la app, el equipo la recibe (sin montos, direcciones ni lo escrito) para analizarla.
**Por qué esta prioridad:** hoy la Macro vive solo en el teléfono; sin esto no hay turno al grabar.
**Prueba sola:** al guardar una Macro de ejemplo, aparece en la hoja privada de Macros con su lección y su estado «nueva».
**Escenarios:** 1. **Dado** que enseño una Guía de pasos de 9 toques, **cuando** Alma la guarda, **entonces** el Hub tiene sus 9 pasos y ningún texto escrito.

### H3 · Cada corrida deja su recibo (P1)
Como administrador principal, cada vez que una Macro corre queda su **recibo de corrida** (cuántas páginas, cuántas incompletas, cuántas no abrieron, si esperó a Juan, cuánto tardó y cómo terminó), sin datos de lo que leyó.
**Por qué esta prioridad:** «con lo que pasó en sus corridas reales»: sin recibos la revisión semanal adivina y la versión directa no se puede comparar con la original.
**Prueba sola:** al terminar un recorrido de ejemplo, el Hub tiene una fila con sus números y la sección muestra «última corrida: 24 de 24, 0 incompletas».

### H4 · La versión directa se hace sola al grabar (P1)
Como administrador principal, minutos después de guardar una Macro veo en Centro de mando › Pruebas su versión directa: qué quiere lograr en una frase, los pasos de antes y los de ahora, y por qué cada paso quitado sobraba.
**Por qué esta prioridad:** es el turno 1 que pidió Juan.
**Prueba sola:** con una Guía de pasos de ejemplo con idas y vueltas, el agente deja una versión con menos pasos y una Prueba en la app.
**Escenarios:** 1. **Dado** una Guía de pasos que abre el menú dos veces, **cuando** el agente la analiza, **entonces** la versión directa lo abre una vez. 2. **Dado** que la versión directa agregaría un toque que paga o envía, **cuando** se revisa, **entonces** queda «espera a Juan» y no va a la app.

### H5 · Pruebo la directa y reemplaza a la original (P1)
Como administrador principal, en la app veo la versión directa al lado de la original, la corro una vez y, si funcionó y su corrida no salió peor que la de la original, reemplaza a la original. La original queda 30 días para deshacer.
**Por qué esta prioridad:** Juan: «esa versión va a Alma › Pruebas para que Juan la pruebe antes de reemplazar la original».
**Prueba sola:** con una Macro y su directa de ejemplo, «Funcionó» más una corrida igual o mejor la cambian; «No» la descarta y la original sigue. Con una Guía de pasos de ejemplo (no deja corrida), basta «Funcionó» (Juan, 8-dic-2026).

### H6 · Los skills también dejan corridas (P2)
Como administrador principal, cada skill de las sesiones de Claude y cada playbook de Alma deja su corrida (cuántos pasos hizo, si falló, cuánto tardó), para que la revisión semanal mire lo real.
**Por qué esta prioridad:** sin esto la revisión de skills solo mira el texto, no cómo se usó.
**Prueba sola:** al correr /verify en una sesión, el Hub tiene una corrida de «verify»; al leer un playbook, Alma deja una.

### H7 · La revisión de cada semana (P2)
Como administrador principal, cada lunes el equipo revisa skills, playbooks y Macros con sus corridas de la semana y propone, para lo que más pasos tiene de más, una versión más directa: las Macros por el mismo camino de H4 y H5; los skills y playbooks como un microproyecto «Mejora ·» con su **compuerta de mejora** (los mismos casos antes y después, el mismo resultado, menos pasos o menos tiempo).
**Por qué esta prioridad:** es el turno 2; depende de H3 y H6.
**Prueba sola:** con corridas de ejemplo, la revisión en seco dice qué abriría y por qué.

### H8 · Se detiene solo y vuelve si hace falta (P3)
Como administrador principal, cuando dos semanas seguidas la revisión casi no encuentra mejoras, el equipo se pausa y lo dice en la sección; vuelve solo si aparece un skill o una Macro nueva o cambiada, o una corrida falla.
**Prueba sola:** con dos semanas vacías de ejemplo queda «en pausa: dos semanas sin mejoras»; con una Macro nueva, vuelve.

## Requisitos
- **R-01**: El Equipo de ahorro se llama «Equipo de ahorro y mejora continua» en la pantalla, el código, el glosario y lo que dice Alma (Juan, 8-dic-2026).
- **R-02**: Lo que la app manda de una Macro es solo su forma: sitio, lista, filtro, toques, datos (nombre y etiqueta), cuidados y la lección (toques). Nunca montos, direcciones, lo escrito, lo leído de las páginas ni lo de la pausa de privacidad.
- **R-03**: La versión directa no cambia el ritmo humano, el tope por sitio ni la pausa de privacidad, y no agrega ningún toque que compre, pague, envíe, borre, confirme o publique: si lo haría, queda «espera a Juan» (Juan, 8-dic-2026: nada que envíe, gaste o publique cambia sin su sí). Lo decide una regla en el código, no el agente.
- **R-04**: Una versión directa no reemplaza a la original sin la Prueba en la app con «Funcionó» y una corrida que no sale peor (mismas páginas completas o más, menos o igual de pasos). Una **Guía de pasos** no corre sola ni deja corrida: su directa reemplaza a la original solo con el «Funcionó» de Juan; con «No», se descarta (Juan, 8-dic-2026: «Sí»). Las Macros que corren solas no cambian.
- **R-05**: La revisión semanal corre con la del ahorro (lunes desde las 9), abre como mucho 2 mejoras de skills por semana y se apaga con una propiedad del script sin PR.
- **R-06**: Una mejora de skill que pasa su compuerta de mejora se aplica sola, tanto en los skills de las sesiones de Claude como en los de Alma (los que use o cree Alma); una mejora de playbook de Alma va primero a Pruebas; lo que envía, gasta, publica o toca la voz espera el sí de Juan (Juan, 8-dic-2026, Q1).
- **R-07**: El «Equipo de mejora continua» de los miércoles se junta con este equipo o se renombra según [ACLARAR: Q2]; en el glosario queda una sola palabra para cada cosa.
- **R-08**: El equipo se pausa cuando dos revisiones seguidas no encuentran ninguna versión que gane con **la vara** (1) eficacia, 2) calidad, que nunca baja, 3) eficiencia; efectividad = pasa las tres; Juan, 8-dic-2026, Q3; Decisión 016). Vuelve con un skill o Macro nueva o cambiada, o una corrida que falla. La vara es una sola función (T8).
- **R-09**: En GitHub (público) solo van conteos de pasos y porcentajes: ningún nombre de sitio con cuenta, enlace de la lista ni dato de una corrida.

## Éxito medible
- **E-01**: Cada Macro nueva tiene su versión directa en Pruebas en menos de 15 minutos.
- **E-02**: Las Macros aplicadas tienen al menos 30 % menos pasos que la lección, sin más incompletas en su corrida.
- **E-03**: Ningún cambio que envía, gasta o publica se aplica sin el sí de Juan (cero en el registro).
- **E-04**: El equipo llega a la pausa (dos semanas sin mejoras) en menos de dos meses.

## Supuestos
- «Todos los skills» son los de las sesiones de Claude (`.claude/skills/` del Hub y de alma-app), los skills de Alma (los que use o cree Alma; Juan, 8-dic-2026: «Esto es para Alma también»), los Playbooks de Alma y las Macros con sus Guías de pasos. Quedan fuera las Recetas de Alma (ya corren sin IA y se borran solas a los 30 días), la Biblioteca de Claudio (son documentos de Juan) y los skills de la Prueba A/B (datos inventados).
- El agente del turno al grabar corre en el Hub con el modelo de siempre y su prompt en JSON; no es un microproyecto de Claudio (una Macro es un dato del teléfono, no código).
- La sección vive en Gasto de Alma (Centro de mando › Reportes), donde ya está el Equipo de ahorro.
