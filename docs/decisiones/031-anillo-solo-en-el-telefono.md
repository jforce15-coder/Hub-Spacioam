# 031 · Los detectores del anillo solo se ponen en el teléfono
**Estado:** vigente
**Fecha:** 11-dic-2026 · **Quién decidió:** Claude (técnica), tras el aviso de Juan («En el iPad las funciones touch no
están funcionando»)

## Contexto
El anillo (QRing en modo «Touch Control») se comporta como un dedo invisible. `js/sa-nav.js` lo reconoce con dos señas
medidas en el iPhone de Juan: un dedo ancho (ancho del puntero de 60 px o más, radio del toque de 30 px o más; un dedo en el
iPhone mide ~24 / 12) y un punto aprendido (tres toques en el mismo píxel). Lo que parece del anillo se traga en captura
(`preventDefault` y `stopImmediatePropagation` en `pointerdown` y `touchstart`) y se vuelve una orden del anillo. Esos
detectores se ponían en todos los aparatos. iOS da el radio del toque según la pantalla de cada aparato, y en el iPad con
trackpad tres clics sin mover el cursor caen en el mismo píxel: en el iPad, toques normales de Juan podían quedar como «del
anillo» y no llegar a la página. Chromium (con el que se prueba aquí) siempre manda un radio de 1 px: ahí todo responde.

## Decisión
- `anilloAparato(n)`: los detectores del anillo solo se ponen en un teléfono (iPhone o Android con «Mobile»). En el iPad y la
  computadora no existen, y un punto aprendido viejo no se lee.
- `SANav.anillo(true)` fuera del teléfono no aprende: dice «El anillo funciona con el teléfono».

## Por qué
El anillo se usa con el iPhone (el Modo anillo de la app). Las señas del anillo son medidas del iPhone: en otra pantalla no
significan lo mismo y lo que se pierde es el toque del dedo, lo más importante del iPad (Modo tableta).

## Lo que no se toca
- No vuelvas a poner los detectores del anillo en todos los aparatos ni midas el ancho del dedo fuera de `anilloBind`.
- Si algún día el anillo se usa con el iPad, sus señas se miden en el iPad primero y se agregan aquí, nunca las del iPhone.
- Lo revisa `.github/modo-aparato.js` (paso 2, en `estandares.yml`).

## Dónde vive
- `js/sa-nav.js`
- `.github/modo-aparato.js`
