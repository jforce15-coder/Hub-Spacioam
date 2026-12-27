# Spec: notas de reunión
## Problema
Juan quiere que Alma tome notas de una reunión sin pensar en botones, ver que de verdad está oyendo y saber después qué le toca a cada quien.
## Solución
Se lo pide con sus palabras. Ve lo que se va diciendo. Al terminar recibe el resumen y lo que sigue por persona, y puede preguntar después con la reunión y el momento. Si Alma no puede oír, lo dice.
## Historias de usuario
### H1 · Pedirlo con palabras (P1)
Como administrador principal, puedo decir o escribir «toma notas de esta reunión» y «termina las notas».
**Por qué esta prioridad:** hoy esa frase no hace nada.
**Prueba sola:** la frase enciende el modo; «toma nota de la reunión de mañana» no.
**Escenarios:** 1. **Dado** el inicio abierto, **cuando** digo la frase, **entonces** se enciende sin llamada y me recuerda avisarles a los demás.
### H2 · Ver que oye (P1)
Como administrador principal, puedo ver lo último que se dijo y abrir lo que va de la transcripción.
**Por qué esta prioridad:** una hora de reunión sin oír nada no se recupera.
**Prueba sola:** con una llamada en el mismo teléfono, la pantalla dice que no oye y qué hacer.
**Escenarios:** 1. **Dado** que nadie se oyó, **cuando** termino, **entonces** me dice que no guardó una nota y por qué.
### H3 · Lo que sigue por persona (P1)
Como administrador principal, puedo leer qué le toca a cada quien, con quién y para cuándo, solo si se dijo.
**Por qué esta prioridad:** es para lo que sirve la nota.
**Prueba sola:** una fecha o una persona que nadie nombró no aparece.
**Escenarios:** 1. **Dado** «ella manda la cotización el martes», **cuando** termina, **entonces** sale con «el martes».
### H4 · Preguntar después (P2)
Como administrador principal, puedo preguntar «¿qué quedamos con…?» y recibir la reunión y el momento.
**Por qué esta prioridad:** la búsqueda ya existe; le falta de dónde sale.
**Prueba sola:** la respuesta trae la hora en que se dijo.
**Escenarios:** 1. **Dado** otra persona administradora, **cuando** busca, **entonces** solo encuentra las que grabó ella.
### H5 · Que me lo ofrezca (P2)
Como administrador principal, puedo recibir un aviso al empezar un evento con enlace de reunión.
**Por qué esta prioridad:** ayuda a no olvidarlo; no enciende nada.
**Prueba sola:** un aviso por evento, ninguno si ya toma notas.
**Escenarios:** 1. **Dado** un evento sin enlace, **cuando** empieza, **entonces** no llega nada.
## Requisitos
- **R-01**: El sistema debe encender el micrófono solo si se lo piden, y recordar que se avise a los demás.
- **R-02**: El sistema debe decir cuando no oye; nunca guardar una nota vacía.
- **R-03**: El sistema debe mostrar una reunión solo a quien la grabó.
- **R-04**: El sistema debe conservar completa una reunión de unas dos horas.
## Éxito medible
- **E-01**: En una reunión real de 30 minutos, cada tarea que se dijo aparece con su persona.
- **E-02**: Ninguna nota se enciende sin pedirla en una semana de uso.
## Supuestos
- La reunión suena en la computadora, en el iPad o en persona, con el iPhone cerca. Oír una llamada del mismo iPhone queda fuera: iOS no lo deja.
- Que Alma entre como participante es otro trabajo.
