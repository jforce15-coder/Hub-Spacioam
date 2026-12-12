# 037 · Giro sin cortes: iOS no anima el giro, la página lo hace con física; y el inicio acostado del teléfono pone lo de Alma a su lado
**Estado:** vigente
**Fecha:** 11-dic-2026 · **Quién decidió:** Juan (en un video del Tablero del teléfono: «hay un corte en la animación… lo que
se ve en pantalla se quita y se corta y hay un gran flash… tiene que fluir. La roca se tiene que mover, los contenidos se
tienen que mover con físicas, con motion, con todo lo que hemos diseñado»; y con capturas del iPhone acostado: «la versión
horizontal del teléfono debe ser una versión ADAPTADA del iPad horizontal… Alma más chica según la altura disponible,
botones a un lado de Alma sin encimarse, nada tapado, áreas seguras de la isla y del borde»); cómo se cuida, Claude (técnica)

## Contexto
La app dejaba que iOS girara la pantalla: iOS gira una FOTO de la pantalla entera y la vista web cambia de tamaño al final.
Lo que faltaba de la página nueva se veía con el fondo de la página, que era el lila del fondo base (#B9ABAE) también de
noche: el flash. Después la página aparecía de golpe acostada (el corte), y el Giro de la página (Decisión 034) corría por
su cuenta, encima de la animación de iOS. Además, en el teléfono acostado, Alma (centrada al 42 % del alto) tapaba
«Pregúntale a Alma» e «Iniciar llamada», que estaban anclados a la barra de abajo de cuando el teléfono está de pie.

## Decisión
- **iOS no anima el giro en las páginas que giran solas** (el inicio y el Tablero, que le dicen a la app «sabe»): en la app
  (`GiroVista.swift`, `GiroReglas.swift`), antes de que iOS cambie, la app avisa a la página (`SAGiro.app({ vuelta, W, H })`:
  la vuelta de verdad del aparato), pone una **cubierta quieta** (la última imagen, girada al revés para quedarse donde
  estaba en el vidrio, sobre el color del cielo) y apaga la animación de iOS (el cambio es de un cuadro). La página, en
  ese mismo cuadro, hace su Giro: la roca con un movimiento de la siesta, el menú en acordeón (Decisión 034) y **cada
  bloque viaja** desde donde estaba en el vidrio a su lugar nuevo, girando con el aparato, con el resorte del acordeón
  (`SAMov.flip` en `ds/movimiento.js`, llamado desde `contenidosGiro` en `js/alma-tablero.js`). Cuando ya pintó su primer
  cuadro avisa «listo» y la app funde la cubierta. Solo con vuelta de 90° o 270°; lo demás (180°, el iPad en multitarea) y
  las páginas que no saben girar, con el giro de iOS de siempre.
- **El cielo detrás de todo**: el color del cielo de la fase (`AlmaFondo.cielo`, la capa de arriba que más pesa; el fondo
  base de día) es el fondo de la página detrás de las capas y el de la app (la vista web, su `underPageBackgroundColor` y
  la cubierta), por `SAGiro.cielo` → `{ accion: "giro", que: "cielo" }`. Nunca lila ni blanco de noche.
- **El inicio acostado** (`iniJunto` en `alma/inicio.html`): una sola cuenta para todos los aparatos (Decisión 030) que,
  acostado, prueba en el espacio libre (a la derecha del menú, debajo de la barra de arriba, dentro de las áreas seguras)
  las dos maneras y se queda con la que deja a Alma más grande: «abajo» (la de siempre, Alma y debajo lo suyo: el iPad y la
  computadora) o «junto» (Alma a la izquierda, del alto que cabe, y «Toca a Alma», Pregúntale e Iniciar llamada a su
  derecha, a la altura de su centro: el teléfono). La roca la pone sa-nav (`SANav.casa`), lo de Alma `html[data-ini-junto]`
  con `--ini-ui-x`, `--ini-ui-y` y `--ini-ui-w`; el Modo calle va en espejo del Compañero respecto de la fila (antes, de la
  pantalla, y caía sobre Alma).

## Por qué
La animación de iOS no se puede coreografiar con la página: gira una foto y cambia el tamaño al final. Fijar la app en
vertical y girar la página con CSS habría dejado el teclado, la barra de estado, las alertas, la cámara y los mapas de lado;
así, iOS cambia en un cuadro (todo lo de iOS queda bien) y lo que se ve lo mueve la página con las piezas que ya tenemos (la
roca de la siesta, el acordeón, el resorte). En el inicio acostado, decidir por lo que cabe (y no por el ancho) mantiene una
sola disposición y deja el iPad como estaba.

## Lo que no se toca
- No vuelvas a dejar que iOS anime el giro de una página que dice «sabe» (`UIView.setAnimationsEnabled(false)` solo dentro
  de `viewWillTransition` de `GiroControlador`, y se vuelve a encender en su `completion`). La cubierta siempre se va: con
  «listo» o a los `GiroReglas.esperaPagina` segundos.
- La página no se funde al girar (`html.tbo-girando .tbo-pantallas` ya no lleva animación de opacidad): los bloques viajan.
- `SAMov.flip` mueve solo `translate`, `rotate` y `scale` (las propiedades sueltas): nunca el `transform` de la física.
- Nadie más decide la fase: `AlmaFondo.cielo` lee los pesos de las capas (Decisión 035).
- `iniJunto` no mira el ancho, el alto ni el aparato: compara cuánto cabe Alma de cada manera. Lo de acostado del inicio
  sigue siendo solo del menú (`data-ini-lado`); lo de Alma va en `data-ini-junto`.
- Lo revisan `.github/inicio-acostado.js` (en 932 × 430 y 844 × 390, con y sin áreas seguras, nada se tapa), `.github/giro-menu.js`
  (paso 7) y, en alma-app, el paso «Probar el giro sin cortes» de `testflight.yml`.

## Dónde vive
- `js/alma-tablero.js`
- `ds/movimiento.js`
- `js/alma-fondo.js`
- `js/sa-nav.js`
- `alma/inicio.html`
- `.github/inicio-acostado.js`
