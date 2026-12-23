# 185 · El orden de la IA sale de una tabla de rutas, sin preferir marca, y lo que no llega al mínimo lleva supervisores
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué: neutral, con foco en protección de datos y en funcionalidad; seguir con otro sistema cuando uno se queda sin créditos, con supervisores y guías del Consejo) · Claude (técnica: cómo)

## Contexto
La escalera tenía un orden escrito en el código: Claude directo, el mismo Claude por Google y la cola. Juan: «quisiera que fuéramos lo más
neutrales posibles en esto. Foco en protección de datos es importante y foco en funcionalidad. Si nos resulta más barato y nos cumple la
función, entonces no necesariamente Claude va a ser siempre la primera opción». Y antes: «cuando no hay créditos en un sistema debemos ir con
el otro disponible y si no está a la altura de la tarea debemos aplicar supervisores para revisarlo con diferentes guidelines (los define el
consejo). En estos casos no podemos esperar resultados perfectos».

## Decisión
- **Una sola tabla de rutas** (`IA_RUTAS_`): una ruta es un modelo y el lugar donde corre, con quién la paga, qué datos puede ver y su examen.
- **El orden sale de ella, por función** (`iaRutas_`): las que pueden ver esos datos; de esas, primero las que llegan al mínimo; de esas, la más
  barata. Ninguna función que ordena nombra a un modelo. Se cambia moviendo la tabla, con un PR.
- **El punto de partida es la ruta de hoy**, solo porque ya está probada: sin examen, llega al mínimo la que ya hace ese trabajo. Con examen, manda
  el puntaje contra el mínimo del Modelo Alma (Decisión 182), también para Claude.
- **Los datos van con la protección de la ruta, no con la marca**: una ruta nueva nace solo para consultas de administradores sin nada de
  huéspedes. Lo de huéspedes, envíos y pagos se le abre cuando Juan la activa, después del examen, y la fila dice quién y cuándo. Un pedido
  que no dice qué datos lleva cuenta como si trajera huéspedes.
- **Sin crédito se cae la cuenta entera**: descansan 10 minutos todas las rutas que paga, y sigue la próxima de otra cuenta.
- **Supervisores para cualquiera que no llegue al mínimo**, en las consultas (`cerebroabierto.js`): primero revisa el código (cifras, fechas,
  nombres y enlaces que no salen de las herramientas, y decir que hizo algo); luego dos miembros del Consejo a la vez, con guías distintas y otro
  modelo, nunca el que escribió. Detiene lo CRÍTICO y lo ALTO. Si uno no contesta, no sale. Una corrección como mucho.
- **Qué consulta entra** (`ABIERTO_TEMAS_`, una lista de lo que sí): el reporte del mes, el gasto y el cupo, cómo se hace un proceso y preguntas
  generales. El modelo ve solo la pregunta, y lo que devuelve una herramienta se limpia antes. Con la duda, no entra.
- **Si pasa, sale con su aviso** de que puede no estar perfecto; si solo una parte se sostiene, sale esa y el pedido espera en la cola; si no, a la cola.
- **Topes** de ese camino: 60 segundos para empezar la última llamada, 200 llamadas al día (`IA_ABIERTO_TOPE_DIA`) y su gasto en IA_USO. `IA_ABIERTO` = 0
  apaga las rutas de modelos abiertos.

## Por qué
Con el orden en el código, cambiar de modelo era programar, y la marca decidía por costumbre. Con la tabla deciden, en ese orden, los datos, la
calidad y el precio. Un modelo que no llega al mínimo se equivoca sobre todo en inventar datos y en decir que hizo algo: eso lo ve el código sin
gastar nada; lo que no ve lo miran dos pares de ojos distintos.

## Lo que no se toca
- Abrir una ruta a datos de huéspedes, envíos o pagos espera el sí de Juan. Un tema o una herramienta nueva entra con un PR, si no devuelve nada de huéspedes.
- Los permisos y las confirmaciones: toda herramienta pasa por `agEjecutar_` y `herrSoloLee_`, conteste quien conteste.
- La cola y la retoma de la Decisión 183. La voz no usa supervisores: no puede esperarlos.

## Dónde vive
- `apps-script/ia.js`: la tabla, el orden, las cuentas sin crédito y la traducción para modelos abiertos.
- `apps-script/cerebroabierto.js`: la consulta con supervisores, su compuerta, sus topes y el robot.
- `apps-script/agente.js`: opAgente_ mira la tabla antes del turno de siempre.
- `apps-script/consejo.js`: consejoEncargo_ acepta lo que devolvieron las herramientas.
- `apps-script/llaves.js`: el interruptor IA_ABIERTO.

## Cómo se cuida
`.github/cerebro-abierto.js` mueve la tabla y mira que cambie quién contesta, y corre el chat sin ninguna ruta de siempre; quitando cada protección,
su caso cae. `.github/ia-escalera.js` cuida que el orden de hoy siga contestando igual.
