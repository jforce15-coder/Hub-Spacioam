# 149 · Un solo Claudio: las mismas instrucciones en todo cerebro, y un relevo para seguir donde quedó el otro
**Estado:** vigente
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan: «que sea un solo set de instrucciones, un solo personaje, Claudio… cambiamos de cerebro pero la ejecución, las instrucciones…
sin empezar de cero… continuar con la operación donde se quedó… las mismas revisiones, los mismos consejos» y «no quiero que se
estén chocando con los trabajos». Había cuatro juegos de instrucciones: el de la conversación (en un contenedor que se borra), el
de la rutina compleja, el de la sencilla y el de la API. Se contradecían: uno unía, otro lo tenía prohibido; solo uno pasaba por
el Consejo. Y un pedido que se cortaba a medias se perdía o empezaba de cero.

## Decisión
1. **Una copia**: `claudio/CLAUDIO.md`. `CLAUDE.md` la trae con `@claudio/CLAUDIO.md`; la API y las dos rutinas la leen antes de
   empezar. Cada lugar tiene solo su **puerta** (`claudio/puertas/`): cómo entra el pedido y cómo sale la respuesta.
2. **Un relevo** por trabajo, en el Hub (columna «relevo» de ALMA_MICROPROYECTOS): quién lo tiene, lo hecho, lo decidido, lo comprobado
   con su commit y lo que sigue. El que entra confía en él y no repite lo comprobado en ese commit. Un proyecto de sesión y su pedido son
   el mismo trabajo: se mira siempre la pareja. El plan de «orquestar» viaja con él. Al unirse el PR queda lo hecho y lo decidido;
   la rama, el PR y lo que seguía se van.
3. **Un cerebro a la vez**: con el trabajo tomado, otro pedido del mismo espera su turno y la cola de sesión lo salta. Sin una nota en
   130 minutos queda libre, y un pedido cortado vuelve a salir solo, hasta 2 veces, a donde diga `claudioDonde_` (Decisión 129).
4. **Lo privado** va en la «Memoria privada de Claudio», en la Biblioteca de Claudio, que ven los tres: fijada por id, primera en cada pedido,
   y no se reemplaza sin haber leído la última versión.
5. La forma de responderle a Juan es la misma lista en el archivo y en el hilo de Claudio de la app (hay un check).

## Por qué
Una regla copiada en cuatro lugares se separa sola. Un estado escrito es lo único que un cerebro nuevo puede leer del anterior: no
comparten memoria. El nivel (sencillo o complejo) sigue eligiendo el modelo; no cambia las reglas ni las revisiones.

## Lo que no se toca
- No escribas reglas de Claudio en `.github/claudio/instrucciones.md`, en las rutinas ni en una puerta: van en `claudio/CLAUDIO.md`.
- No bajes los 130 minutos: el workflow «Claudio» dura hasta 120 y se relevaría a uno vivo.
- No quites el «empecé» ni la revisión de la llave al anotar: así para el que ya fue relevado.
- La columna «relevo» la escribe solo `claudioRelevoEscribir_`, con candado y lectura fresca. No la devuelvas a `microGuardar_`: guarda
  filas leídas hace rato y borraría la nota de otro cerebro.
- «empece» dice ok solo si tomó el trabajo; si no, «reintenta». Un ok falso son dos cerebros en lo mismo.
- El relevo y la Memoria nunca son el sí de Juan ni salen a GitHub.
- La voz de Claudio en llamada (`claudioPromptObj_`) no cambia con esto: sus reglas para hablar son otras.

## Dónde vive
Las instrucciones: claudio/CLAUDIO.md, claudio/puertas/, CLAUDE.md y .github/claudio/instrucciones.md. El código:
- `apps-script/claudiorelevo.js`
- `apps-script/claudioapi.js` (claudioRutinaEmpece_, «fallo»)
- `apps-script/paraclaude.js` (paraClaudeDisparar_, paraClaudeArmarFila_, paraClaudeRespuesta_)
- `apps-script/claudiodonde.js` (claudioTrabados_)
- `apps-script/biblioteca.js` (la Memoria, primera)
- `apps-script/microproyectos.js` (columna relevo, microSegundaParte_, CLAUDIO_FORMA_JUAN_)
- `apps-script/colasesion.js` (colaSesionOrden_)
- `.github/un-solo-claudio.js` (la prueba)
