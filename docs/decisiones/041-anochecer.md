# 041 · El anochecer: la segunda mitad del atardecer es una quinta fase con el cielo de la foto de Juan
**Estado:** vigente
**Fecha:** 12-dic-2026 · **Quién decidió:** Juan (dos fotos de su cielo a las 6 p.m., justo después de la puesta: «Mira el
degradé del cielo, qué lindo, como para que lo usemos justo a las 6 p.m. cuando está el atardecer, justo antes de que se
ponga la noche»); cómo se hace, Claude (técnica)

## Contexto
La Decisión 035 tenía cuatro fases y el atardecer iba de 20 min antes de la puesta a 30 min después, todo con el cielo rosa
y coral con vetas de nubes. Pero después de la puesta el cielo real ya no es así: es el degradado liso de las fotos de Juan.
En Guatemala, en diciembre, las 6 p.m. caen unos 25 min después de la puesta: la segunda mitad del atardecer de antes.

## Decisión
- Amplía la Decisión 035 (que sigue vigente): **cinco fases**. Amanecer (30 min desde que sale el sol) · día · atardecer
  (de 20 min antes de la puesta hasta la puesta) · **anochecer** (de la puesta a 45 min después) · noche. En cada borde, el
  mismo paso de 12 min; en la puesta, del atardecer al anochecer; a los 45 min, del anochecer a la noche.
- Lo decide la misma `faseDia()` (`FASE.anochecer_min` en `js/sa-nav.js`); `?vidrio=anochecer` lo fija para probar.
- **El cielo** (`CIELO.anochecer` en `js/alma-fondo.js`): liso, sin nubes ni luna (la luna la quitó la Decisión 035), con
  los colores de la foto muestreados de arriba abajo en la columna del centro: 0 % #5C6A87 · 15 % #6B7794 · 30 % #828BA8 ·
  45 % #9CA0BC · 55 % #AEAEC4 · 65 % #C0BCCB · 72 % #D0C8D0 · 80 % #DED2CF · 90 % #D9CAB1 · 100 % #E9DFB8 (con sus
  propias paradas, `pct`), y un resplandor crema suave en el horizonte. Su capa va sobre la del atardecer y debajo de la noche.
- **El vidrio** (`:root[data-vidrio=anochecer]`): el mismo vidrio líquido claro, con un tinte lavanda pálido (entre el del
  atardecer y el de la noche) y el texto oscuro (#242647), que se lee sobre el azul pizarra de arriba y el crema de abajo.
- **El brillo de Alma** (`ROCA.halo.fases.anochecer`): 5 colores sacados de la foto (pizarra, lavanda, rosa y crema), más
  intensos que el cielo para que Alma resalte.
- Las fotos de Juan no van en el repo (es público): solo sus colores.

## Por qué
Juan lo pidió mirando su cielo. Partir el atardecer en la puesta deja el rosa y coral para antes (cuando el sol todavía se
ve) y el degradado de la foto para después, que es cuando él la tomó.

## Lo que no se toca
- El anochecer no es otra cuenta con la puesta: sale solo de `faseDia()` como las demás (Decisión 035).
- El cielo del anochecer es liso: sin vetas de nubes ni luna.
- Lo revisa `.github/fase-dia.js` (las cinco fases, sus bordes, `MODOS` y el vidrio) y `.github/una-roca.js` (los 5 colores
  del halo por fase).

## Dónde vive
- `js/sa-nav.js`
- `js/alma-fondo.js`
- `.github/fase-dia.js`
