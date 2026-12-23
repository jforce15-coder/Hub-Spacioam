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
- **Toda llamada dice su función** (`funcion` en `iaMensajes_`): así cuentan su examen y su mínimo; un check no deja entrar una que no la diga. El gasto se
  anota con el modelo que de verdad contestó.
- **El punto de partida es la ruta de hoy**, solo porque ya está probada: sin examen, llega al mínimo la que ya hace ese trabajo. Con examen, manda
  el puntaje contra el mínimo del Modelo Alma (Decisión 182), también para Claude.
- **Los datos van con la protección de la ruta, no con la marca**: una ruta nueva nace solo para consultas de administradores sin nada de
  huéspedes. Lo de huéspedes, envíos y pagos se le abre cuando Juan la activa, después del examen, y la fila dice quién y cuándo. Un pedido
  que no dice qué datos lleva cuenta como si trajera huéspedes.
- **Sin crédito se cae la cuenta entera**: descansan 10 minutos todas las rutas que paga, y sigue la próxima de otra cuenta.
- **Supervisores para cualquiera que no llegue al mínimo**, en las consultas (`cerebroabierto.js`): primero revisa el código (cifras, fechas,
  nombres y enlaces que no salen de las herramientas, y decir que hizo algo); luego dos miembros del Consejo a la vez, con guías distintas y otro
  modelo, nunca el que escribió. Detiene lo CRÍTICO y lo ALTO. Si uno no contesta, no sale. Una corrección como mucho.
- **Qué consulta entra** (`ABIERTO_TEMAS_`, una lista de lo que sí): la ocupación, las noches y la tarifa del mes; el gasto y el cupo de Alma; y cómo se
  hace un proceso. El vocabulario es cerrado: las palabras del tema, los meses, las propiedades y unas pocas comunes. Con una desconocida, no entra.
- **La propiedad y el playbook los fija el código**: el reporte del mes va propiedad por propiedad, así que una pregunta que no nombra ninguna se contesta
  pidiendo cuál, sin llamar a ningún modelo; si el modelo pide una distinta de la nombrada, se para. El playbook sale de una tabla (`ABIERTO_PLAYBOOKS_`).
- **Qué sale de cada herramienta** (`ABIERTO_CAMPOS_`): solo los campos de su lista; lo demás no lo ve ningún modelo de ese camino, tampoco los
  supervisores. Quien escribe y quien supervisa ven lo mismo.
- **Si pasa, sale con su aviso** de que puede no estar perfecto; si solo una parte se sostiene, sale esa y el pedido espera en la cola; si no, a la cola.
- **Topes** de ese camino: 60 segundos para empezar la última llamada, 200 llamadas al día (`IA_ABIERTO_TOPE_DIA`) y su gasto en IA_USO. Las rutas de
  modelos abiertos nacen apagadas: `IA_ABIERTO` = 1 las enciende, después de probarlas con el robot.
- **Límite conocido**: el turno completo del chat lleva la búsqueda web de la API de Claude y un modelo abierto no la tiene, así que ese turno no pasa por
  él aunque llegue al mínimo. La tabla lo dice (`busca_web`) y el robot también (`sin_busqueda_web`); sus consultas sí las contesta. Para moverlo hace falta una búsqueda web propia.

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
- `apps-script/consejo.js`: consejoEncargo_ acepta lo que devolvieron las herramientas y con qué recorte.
- `apps-script/llaves.js`: el interruptor IA_ABIERTO.

## Cómo se cuida
`.github/cerebro-abierto.js` mueve la tabla y mira que cambie quién contesta, y corre el chat sin ninguna ruta de siempre; quitando cada protección,
su caso cae. `.github/ia-escalera.js` cuida que el orden de hoy siga contestando igual.
