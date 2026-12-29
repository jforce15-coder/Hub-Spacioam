# 202 · Find by ALMA es el único nombre del navegador de Alma

**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (20-dic-2026, en el Registro de proyectos: «Sí, todo de una vez»)

## Contexto
El 17-dic-2026 Juan le puso nombre al navegador: **Find by ALMA** (specs/2026-12-17-navegacion-ideal). Ese día solo los
textos nuevos lo usaron; lo que ya decía «Navegador de Alma» quedó igual hasta que Juan eligiera (pregunta P1 del spec).

## Decisión
1. Todo lo que Juan ve y oye dice **Find by ALMA**: Ajustes (el bloqueo de rastreadores), la ficha del Centro de control, la
   Pregunta de Los 4, las frases de Alma por voz y las descripciones de sus manos (`apps-script/manos.js`), el mapa de
   funciones y el glosario.
2. «Navegador de Alma» pasa a la columna «Evitar» del glosario y la revisión `glosario` de `.github/correcciones.js` lo
   frena en un texto de una página.
3. No cambian: la señal interna «NAVEGADOR DE ALMA» de la ficha de la llamada (de ella dependen las herramientas de la app,
   `.github/navegador-modos.js`), los nombres del código (`Navegador.swift`, `.navegador`) y el **Navegador**, uno de Los 4.

## Por qué
Una palabra, un significado. Con dos nombres para lo mismo Juan y Alma hablan de cosas que parecen distintas, y
«Navegador» ya es uno de Los 4.

## Lo que no se toca
- Volver a escribir «Navegador de Alma» en un texto que Juan ve u oye.
- Renombrar la señal interna sin cambiar a la vez la app y `apps-script/manos.js` en el mismo PR.

## Dónde vive
- `.github/correcciones.js`: «Navegador de Alma» en la lista GLOSARIO_EVITAR, con su línea «Decisión 202».
- Los textos de Ajustes (alma/inicio.html) y de las manos de Alma (apps-script/manos.js); la fila «Find by ALMA» del glosario.
- En la app (alma-app): ControlesReglas.swift y PreguntaLos4Vista.swift.
