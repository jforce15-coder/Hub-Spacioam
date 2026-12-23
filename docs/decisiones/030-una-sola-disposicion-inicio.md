# 030 · El inicio y su barra son una sola disposición en el teléfono, el iPad y la computadora
**Estado:** vigente
**Fecha:** 11-dic-2026 · **Quién decidió:** Juan («En el iPad la posición de todo la pantalla de inicio, los botones, la
barra de navegación, todo debe ser exactamente igual que la versión móvil, solo que aquí en versión desktop. La carpeta de
donde la tenemos en el móvil, igual en la misma posición debería estar en la versión desktop. De ahora en adelante,
cualquier cambio que pase en el menú de navegación o en la pantalla de inicio de la versión móvil debe tener su cambio
equivalente en la versión desktop y viceversa»); cómo se cuida, Claude (técnica)
**Nota (22-dic-2026):** donde dice «Navegador» en la Barra de arriba, ahora es Notas (Decisión 148).

## Contexto
El inicio de la app de Alma tenía dos disposiciones. En el teléfono: la Carpeta y el Navegador arriba, en la fila de
Ajustes; el Compañero, el Modo calle y Conferencia junto a «Pregúntale a Alma» e «Iniciar llamada»; abajo, la Barra del
inicio (Tablero · franja de apps · Centro de mando). En el iPad y la computadora: dos rieles de vidrio a media altura en los
bordes (Carpeta, Navegador y Compañero a la izquierda; Modo calle y Conferencia a la derecha), el Tablero como un botón
redondo grande a la izquierda a media altura, el Centro de mando y un botón suelto de Música a la derecha, sin franja de
apps, y la hora en dos renglones. Cada cambio en uno se olvidaba en el otro.

## Decisión
- Una sola disposición: los mismos botones, en el mismo lugar relativo (misma esquina o borde, mismo orden), en todos los
  tamaños. El teléfono manda.
- En pantalla grande solo cambia la escala: `--ini-k` (1 en el teléfono, 1,25 desde 700 × 600) agranda la barra y la hora.
  Es lo único del inicio que depende del tamaño de la pantalla.
- `lugares()` (`alma/inicio.html`) es una sola cuenta, sin rama de pantalla ancha. Los rieles de vidrio se retiraron.
- La barra es la misma en todos los tamaños: Tablero · franja de apps · Centro de mando. Música va en la franja (el botón
  suelto del iPad se retiró).
- Las posiciones son las mismas; el orden de la franja depende del papel del aparato (calle o casa), nunca del ancho
  (Juan, 11-dic-2026: «El iPad es un aparato que se queda en casa»). Calle (el teléfono): Traducción y Navegación primero.
  Casa (el iPad y la computadora): Música, Casa, Finanzas, Spacio, Familia, Libros, Enfoque, Ciudades, y al final
  Traducción y Navegación. Una sola lista (`ORDEN_FRANJA`) y una sola función (`papelAparato`, del userAgent, los toques y
  el puntero) en `alma/inicio.html`.
- Lo que existe solo en el Modo escritorio (el Dock y el Buscador de `js/alma-escritorio.js`) y el Bento vivo de la
  llamada en pantalla ancha quedan mientras Juan decide; el Dock va arriba al centro, justo debajo de la barra de arriba, para no tapar la barra ni la hora (Hub #1586).
- El Modo tableta o el Modo escritorio sale del teclado conectado (con la app; en el navegador, del puntero fino), nunca del
  ancho (Juan, 11-dic-2026: «Se deberían deshabilitar únicamente cuando haya conectado un teclado»; `modoDe`, `.github/modo-aparato.js`).

- Acostado, si lo de Alma no cabe debajo de ella, va a su lado (el teléfono acostado; Juan, 11-dic-2026): lo decide una sola
  cuenta por lo que cabe, nunca el ancho (`iniJunto`; Decisión 037 (docs/decisiones/037-giro-sin-cortes.md)).

## Por qué
Juan lo pidió y lo quiere para siempre. Con dos disposiciones, cada cambio había que hacerlo dos veces y una se quedaba vieja.
Con una sola, el error de cambiar solo una versión no se puede escribir, y lo que se cuela lo atrapa la revisión.

## Lo que no se toca
- No vuelvas a poner un `@media` por ancho o alto, un `matchMedia` de ancho ni un `if (W >= …)` que mueva, esconda, ordene
  o cambie una pieza del inicio o de la barra. Cámbialo en las dos versiones (es una sola). Para agrandar, usa `--ini-k`.
- No agregues un botón que exista en un solo tamaño (como el Música suelto del iPad).
- El Tablero abierto (`js/alma-tablero.js`) sí tiene su menú a la izquierda en el iPad: eso es el Tablero, no el inicio.
- Ajustes (`#panel`) puede poner la lista y la página lado a lado en pantalla ancha: no es el inicio.
- Lo revisa `.github/una-disposicion.js` (en `estandares.yml`): la lista PERMITIDOS dice qué ramas por ancho quedan y por qué.
- No ordenes la franja por ancho ni escondas una app en un papel: las mismas apps en calle y en casa (lo revisa el paso 3b).
- En el papel casa la barra va plegada y, con el aparato acostado, es una columna a la izquierda (Juan, 11-dic-2026;
  Decisión 034 (docs/decisiones/034-giro-del-menu.md)): sale del papel y de la orientación (`disposicion`), nunca del ancho,
  y tiene los mismos botones en el mismo orden. Sigue siendo una sola disposición para cada orientación.

## Dónde vive
- `alma/inicio.html`
- `js/alma-escritorio.js`
- `.github/una-disposicion.js`
