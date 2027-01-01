# 047 · El menú sale de una sola tabla: la misma píldora en el inicio y en el Tablero, y su orden por aparato
**Estado:** vigente
**Fecha:** 12-dic-2026 · **Quién decidió:** Juan (el orden por aparato, Música a pantalla completa, la píldora igual en todas
partes y nada de pantallas vacías); el diseño, Claude (técnica)

## Contexto
Juan, 12-dic-2026: «Si estoy en el inicio y pongo Música me aparece un pop-up, nada que ver: me debería aparecer toda la
pantalla completa… Cuando pongo Casa, Alma se va a la esquina inferior izquierda, pero el menú ya no es tipo píldora, sino un
cuadrado redondeado, y cambió la posición de los íconos. Eso está mal. Y tenemos muchas pantallas vacías.» Y el orden: «En la
versión de escritorio (iPad y computadora) los importantes son Cocina, Música y Lectura; luego Finanzas y lo del negocio,
Libros y todo lo demás. En el teléfono, Música y Navegación son los más importantes.»

Había tres listas: los botones escritos en alma/inicio.html con su ORDEN_FRANJA, y el MENU propio del Tablero, con otro
orden, dentro de un riel de vidrio con esquinas de 30 px (el cuadrado redondeado). Música mandaba a la app a abrir la hoja de
Spotify (el pop-up). Y el toque del inicio abre al soltar el dedo: el click que el sistema arma después caía en el botón del
Tablero que aparecía debajo (en el iPad, Casa abría Spacio y Música abría Libros).

## Decisión
- **Una sola tabla** en js/alma-tablero.js: APPS (nombre y qué abre: una pantalla del Tablero, una página o algo del inicio)
  y ORDEN_MENU por papel del aparato (Decisión 030): «casa» (iPad y computadora) Cocina, Música, Lectura, Finanzas, Spacio,
  Libros, Casa y lo demás; «calle» (teléfono) Música, Navegación, Traducción, Cocina… menuBotones() arma los botones de los
  dos menús desde ahí; el HTML del inicio solo trae el botón del Tablero.
- **La misma píldora**: el menú del Tablero es SAMenu con el mismo vidrio y la misma escala que el del inicio (biEscala); el
  riel del Tablero solo acomoda la roca, el menú y «‹ Alma», sin vidrio ni forma propia.
- **Pantalla completa**: Música, Casa y toda opción que es pantalla del Tablero abren el Tablero en esa pantalla, con Alma
  abajo a la izquierda. Nunca una hoja ni un pop-up. La hoja de Spotify de la app queda en Ajustes → Música.
- **Sin pantallas vacías en el menú**: una opción sin «abre» (Libros, Familia, Enfoque, Ciudades hoy; Lectura ya tiene su pantalla) no sale hasta
  tener su pantalla. Lo que es solo del principal (Finanzas, Casa, Lectura) o solo de la app (Traducción, Navegación) sale
  solo ahí.
- **El click fantasma no abre otra cosa**: después de abrir con el dedo (toque), el click que no es del mismo botón no llega
  a nadie (FANT, 700 ms).

- **Nota (14-dic-2026) · la Cámara junto a Música**: Juan, 14-dic-2026: «La Cámara debería estar en el menú de navegación
  a la par de Música». La Cámara (solo en una app que sabe abrirla) va justo después de Música en los dos órdenes: «casa»
  Cocina, Música, Cámara, Lectura…; «calle» Música, Cámara, Navegación, Traducción… Lo revisa .github/una-disposicion.js (3b).

- **Nota (31-dic-2026):** los dos menús siguen siendo uno solo y ahora su forma es una rueda (Decisión 269 (docs/decisiones/269-el-menu-es-una-rueda.md)),
  no la píldora.

## Por qué
Con dos listas, cada cambio dejaba una distinta (otro orden, otra forma). Con una tabla, los dos menús no pueden diferir.

## Lo que no se toca
- No escribas botones de apps en alma/inicio.html ni otra lista en el Tablero: agrega la app a APPS y a los dos órdenes.
- No le pongas vidrio, borde redondeado ni sombra al riel del Tablero (.tbo-rail): el vidrio es el de la píldora.
- No hagas que Música mande { accion: "spotify" } desde el menú.
- No quites FANT de toque(): vuelve el «Casa abre Spacio» del iPad.
- Lo revisan .github/menu-unico.js (paso 5), .github/una-disposicion.js (3b), .github/tablero.js (2b y 9) y
  .github/vidrio-momento.js.

## Dónde vive
- `js/alma-tablero.js`
- `alma/inicio.html`
- `.github/menu-unico.js`
- `.github/una-disposicion.js`
