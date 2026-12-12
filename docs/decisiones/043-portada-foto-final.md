# 043 · La portada de cada receta es la foto final: la del platillo terminado
**Estado:** vigente
**Fecha:** 12-dic-2026 · **Quién decidió:** Juan («El producto final tiene que verse al principio y al final. La foto de
portada de cada receta tiene que ser la foto final: esa última foto que muestra el producto o el platillo»); cómo se hace,
Claude (técnica)

## Contexto
En el Recetario cada portada se escribía por su cuenta: la tarjeta y la portada de A con la foto del término 56 °C, el
círculo «Hamburguesas» con la foto de secar (un paso a medias), la historia de B y el documental C con el video del
término. Nada decía cuál era la portada de una receta, así que cada pantalla nueva elegía otra.

## Decisión
- **La foto final** de una receta es la de su **último paso**: su foto o, si ese paso es un video, la portada de ese
  video (en la hamburguesa, «Sella»: la torta sellada en la sartén). La da una sola función, `fotoFinal(r)`.
- **Toda portada se pinta con `portada(r)`**: la tarjeta, la tarjeta ancha de la destacada, los círculos de B, la portada
  de A, la de la historia en B y la del documental C. Es una foto quieta: el video del término sale en B solo cuando
  giras la rueda, y en el mosaico y las escenas de C como siempre.
- **Sin foto final** (el último paso no tiene foto ni video) se ve el dibujo de su categoría sobre su color y la receta
  queda anotada en `sinFotoFinal()`; el check la nombra. Nunca se usa la foto de un paso anterior.
- **Chef del día**: su única foto es `foto_final` (la del platillo terminado, la última de su receta). Va de portada en
  A, en su círculo y en su tarjeta; en la ficha, el clip aceptado la lleva de portada. `foto_url` ya no existe: el robot
  `recetario_chef_guardar` la niega y dice qué mandar.

## Por qué
Juan lo pidió como regla para todas las recetas. Con una sola función y una revisión que falla si una portada pide su
foto por otro lado, la regla no depende de que el siguiente agente la recuerde (docs/PIRAMIDE.md, escalones 1 y 2).

## Lo que no se toca
- No vuelvas a poner `img('p56')`, `vid('termino_56')` ni un mapa de fotos por círculo en una portada: pide `portada(r)`.
- No cambies `fotoFinal` para que «busque hacia atrás» la última foto que haya: un paso a medias no es el platillo.
- Si una receta nueva no termina con la foto del platillo, agrégale ese último paso con su foto; no le pongas otra portada.
- El diseño de las portadas (tamaños, velos, textos) es aparte: esta decisión solo dice qué foto va.

## Dónde vive
- `js/alma-recetario.js`
- `apps-script/recetariochef.js`
- `.github/recetario.js`
