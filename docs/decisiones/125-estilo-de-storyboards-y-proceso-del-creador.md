# 125 · Storyboards al estilo Disney de los 80 y 90 y Pixar, en una sola pieza; el Modo creador va Storyboard → Movie still → Creación
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
El 14-dic-2026 Juan pidió el storyboard del Modo creador «como los story sketch de Disney de los 80 y 90». El 18-dic-2026
los storyboards de lanzamiento salieron con un dibujante hecho aparte en la sesión (figuras de palitos en SVG) y Juan lo
corrigió:

> «Ya habíamos hablado que usáramos como principal referencia los storyboards de Disney de los 80s y 90s y de Pixar. Pero
> no los estás usando.»

**Por qué pasó:** el estilo solo vivía en un comentario de `js/creador-lapiz.js` y en una frase del prompt de Claude. Lo que
se armó fuera del Modo creador no tenía de dónde leerlo, y nada lo revisaba.

En el mismo mensaje Juan fijó el proceso: storyboard; luego un **movie still** de cada escena donde se define personaje,
personas, escena, iluminación, escenario y efectos; y después la **creación**, donde la persona deja notas por voz sobre
cada cuadro (qué pasa) y sobre la transición al siguiente: «dirigir prácticamente la escena, pero con la voz».

## Decisión
1. **Una sola pieza del estilo:** `apps-script/storyboardestilo.js` (`STORYBOARD_ESTILO_`): la referencia (Disney 80 y 90
   y Pixar, solo su método y su lenguaje), los rasgos (lápiz expresivo sobre azul de construcción, gesto y línea de acción,
   staging claro, flechas rojas de cámara, cuadros numerados, notas al margen), lo prohibido (monigotes, clip art, render
   en el storyboard, personajes o logos de estudios, dibujar a Alma) y los únicos armadores de prompt:
   `storyboardRolClaude_`, `storyboardPromptCuadro_`, `storyboardPromptStill_` y `storyboardRevisarPrompt_`. Corre en
   Apps Script y en node, así la usan el Hub, la página (vía el Hub) y los scripts de la sesión.
2. **Lo revisa** `.github/storyboard-estilo.js` (paso en `estandares.yml`): un archivo de código que habla de storyboard y
   de prompt sin usar la pieza no pasa.
3. **El proceso, en el lápiz** (`js/creador-lapiz.js`): `fase` storyboard → still → creacion; `puedeFase` no deja saltar
   un paso; `fichaDeStoryboard` arranca el movie still con lo del storyboard; `aplicarFicha` (el cambio por voz que devuelve
   Claude con `creadorFicha`); `agregarNota` pega la nota dictada al cuadro o a su transición; `transicionDe` entiende
   «fundido a negro», «corte», «barrido»… sin costo. Redibujar un cuadro no borra su ficha ni sus notas.
4. **Los prompts de imagen nunca nombran estudios** (solo su método) y la pantalla de un teléfono va en blanco: la Alma
   oficial se pone encima después.
5. **Generar imágenes cuesta:** ningún paso del Modo creador genera por su cuenta; `creadorPrompts` solo arma los prompts.
   Generar espera el sí de Juan al costo.
6. **Cómo se ve: Ficha abajo** (Juan eligió A en el banco «Movie still y notas», 18-dic-2026): la **Ficha del movie
   still** va anclada abajo del Tablero de corcho (en iPad, una columna a la derecha), con «‹ Panel N de M ›»,
   los campos como filas tocables, las notas como papelitos y la transición en una píldora. El corcho le deja su alto
   libre (`--ficha-h`) para que el panel en foco siga a la vista. Lo revisa `.github/storyboard-estilo.js`.

## Por qué
Pirámide (docs/PIRAMIDE.md): el error era poder escribir un estilo propio; ahora hay una sola función que lo arma y un
check que rechaza lo demás.

## Dónde vive
- `apps-script/storyboardestilo.js` · el estilo y los armadores de prompt (línea «Decisión 125»).
- `js/creador-lapiz.js` · las fases, la ficha del movie still y las notas.
- `apps-script/creador.js` · creadorFichaApi_ y creadorPromptsApi_; `alma/creador.html` · la tira de fases.
- `.github/storyboard-estilo.js` · la revisión.

## Lo que no se toca
- No escribas otro prompt de storyboard o de movie still: usa `storyboardPromptCuadro_` o `storyboardPromptStill_`.
- No pongas nombres de estudios en los prompts de imagen ni dibujes a Alma: pantalla en blanco y la roca oficial encima.
- No quites el orden de las fases ni dejes que redibujar borre las notas.
- No vuelvas a poner la ficha flotando sobre el corcho.
