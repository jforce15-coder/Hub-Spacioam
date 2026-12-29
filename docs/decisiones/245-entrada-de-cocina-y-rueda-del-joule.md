# 245 · La Entrada de Cocina y la Rueda del Joule: precalentar sin abrir una receta
**Estado:** vigente
**Fecha:** 29-dic-2026 · **Quién decidió:** Juan (eligió en el banco «Cocina y Joule» la rueda A · Perilla) · Claudio (lo demás, por un
pedido que llegó por Alma: elegí y lo cuento aquí)

## Contexto
Para precalentar el Joule había que entrar a una receta o a Ajustes del Joule, con botones de más y de menos de medio grado. Al abrir
Cocina salía el Libro, sin preguntar qué se quería cocinar. El banco «Cocina y Joule» propuso una entrada con la pregunta según la hora,
el Joule arriba, y un control análogo con tres formas: A · Perilla, B · Arco y C · Regla. Juan eligió la A.

## Decisión
- **Al abrir Cocina sale la Entrada de Cocina**: «¿Qué quieres cocinar hoy?», con el saludo y la comida según la hora del aparato (las
  Comidas del día de Mi cocina: desayuno, snack rápido, almuerzo, snack, cena), arriba «Precalentar · Joule» y abajo hasta 4 recetas de la
  casa de esa comida, «Que Alma te proponga» (el Diseñador de cocina) y «Ver el libro de recetas» (cierra la Entrada). No sale con
  `#joule`, al volver donde quedó (`#volver`) ni al entrar a una Jam.
- **Solo el Joule en «Precalentar».** El horno y la freidora de aire del banco no van hasta que Alma pueda controlarlos: un botón que no
  hace nada no se pone.
- **Joule → Preparar → la Rueda del Joule.** Preparar dice los utensilios (se marcan, no guardan nada) y tres pasos. La rueda es la
  **A · Perilla**: se gira alrededor de su centro, una muesca por grado con su tic, para en 20 y en 99, el número rueda como un odómetro y
  en el hueco está «Encender» / «Apagar». Atajos 56, 63, 75 y 93. El Arco y la Regla se tiraron.
- **Encender ahí mismo**: «iniciar» a la temperatura de la rueda, **sin tiempo** (el tiempo se pone en Ajustes del Joule o en la receta).
  La página se queda en la rueda (no se va al inicio), el aro se llena mientras el agua sube y avisa una vez «El agua llegó a … °C».
  Girar con el Joule encendido le manda la temperatura nueva una vez, al quedarse quieta.
- **«Apagar» sin confirmar** y siempre tocable con una cocción en curso, aunque el Joule no esté conectado: si no le llega, la app pregunta
  «El Joule no responde. ¿Cerrar la cocción aquí?» y responde la caja del paro forzado (Decisión 243). La Entrada nunca cierra sola.
- **Dónde quedó la Cocina** conoce el lugar «entrada» con su paso (entrada, preparar o rueda): Alma lo dice y `#volver` regresa ahí.

## Por qué
Precalentar es lo primero que se hace con el Joule y casi nunca necesita una receta. La perilla se siente como la de una estufa: se entiende
sin leer. Sin tiempo, el agua se queda a la temperatura hasta que la persona decida; el tiempo vive donde ya existe.

## Lo que no se toca
- La Entrada nunca manda «cerrar»: la cocción solo se cierra con la caja del paro forzado de `alma/cocina.html` (Decisión 243).
- Con una cocción en curso, «Apagar» se puede tocar aunque el Joule no esté conectado.
- Desde la rueda la página no se va al inicio al encender; desde Ajustes del Joule sí, como antes.
- Un solo bucle (el resorte de la rueda, vivo solo mientras se mueve) y el estado del Joule cada 5 s solo con Preparar o la rueda a la vista.

## Dónde vive
- `js/alma-cocina-entrada.js`
- `alma/cocina.html`
- `js/alma-cocina.js`
- `.github/cocina-entrada.js`
