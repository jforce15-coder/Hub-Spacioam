# 265 · Una receta se hace de varias formas: tarjetas (B), con su fuente y recordadas en el aparato
**Estado:** vigente
**Fecha:** 31-dic-2026 · **Quién decidió:** Juan (eligió «B · Tarjetas de formas» en el banco) · Claude (técnica: dónde viven, qué se guarda y qué no se ofrece)

## Contexto
Cada receta de Cocina dependía de un solo aparato. El banco `prototipos/cocina-formas` mostró tres maneras de cambiar: A · se cambia sola,
B · tarjetas de formas, C · eliges primero con qué cocinas.

## Decisión
1. **B.** En la receta, una tarjeta por **Forma**; al tocarla cambian los pasos, los utensilios y los tiempos.
2. **Una sola pieza**, `js/alma-cocina-formas.js`, para los dos motores (el Recetario y Mi cocina). Una receta sin entrada ahí sigue igual.
3. **Toda forma nueva lleva su fuente oficial y la temperatura segura sale de una sola tabla** (`SEGURO`). Sin fuente no se ofrece, aunque
   suene obvia: por eso la hamburguesa no tiene horno.
4. El tiempo y la temperatura del sous vide de la hamburguesa **se leen del Recetario**; aquí nunca se copian (Decisión 261, PR #2469).
5. La forma elegida y lo que falta quedan **solo en el aparato** (`cocina_formas`, `cocina_sin`). No van al Hub.
6. Lo del Joule siempre abre las escenas del sous vide, y en una **Jam** todos van con la forma del anfitrión: el paso 4 es el mismo para todos.
7. Una forma de siempre que no llega a la temperatura segura (huevo poché con yema líquida) se queda porque Juan la pidió, y lo avisa en su tarjeta.

## Por qué
Con B se ve de una vez cuánto tarda cada forma y qué usa, antes de tocar la comida. Con una sola pieza y una fuente por forma, agregar otra
es un renglón y su tiempo en la prueba, y ninguna pantalla puede decir una temperatura distinta.

## Lo que no se toca
- Una forma nueva sin fuente oficial no se agrega, aunque Alma o una persona la sugiera. El termómetro no tiene reemplazo.
- El sous vide sigue en el Recetario, con su tabla y su puente con el Joule (Decisiones 243 y 245).
- La letra es la de la página (`--dis`, `--cue`): cuando cambie, cambia sola.
- Nada de marcas ni de lo que cada quien tiene en su cocina en el repo (Decisión 086).

## Dónde vive
`js/alma-cocina-formas.js` · `js/alma-recetario.js` · `js/alma-cocina-mia.js` · `js/alma-cocina-jam.js` · `alma/cocina.html` ·
fotos en assets/cocina/formas · Check: `.github/cocina-formas.js` y, en un navegador, `.github/cocina-paso-directo-navegador.js`
