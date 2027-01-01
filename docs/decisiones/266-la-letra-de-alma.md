# 266 · Los títulos de Alma van en la letra de su logo
**Estado:** vigente
**Fecha:** 31-dic-2026 · **Quién decidió:** Juan

## Contexto
Alma, Cocina, Health, Sala y Los 4 llevaban los títulos en Valky (y Health en Cormorant), que son las letras de Spacio AM. Juan: «en todo
lo de alma, cocina, body y todo esto, le estamos poniendo a los títulos la letra que tenemos para Spacio AM, Valky. Pero ahí no
tenemos que tener esa letra» y «la tipografía que tenemos que usar es la misma que utilizamos para el logo de Alma, en donde
modificamos la A sin el puente del medio». Y al ver la A sin puente en toda mayúscula o solo en los rótulos: «Deja la Λ solo en los
rótulos».

## Decisión
- Un solo lugar, `ds/tokens/fonts.css`, con dos variables: `--letra-alma` para títulos y números grandes, `--letra-rotulo` para rótulos en
  mayúsculas. Todo Alma las lee con `var()`; en un `js/` llevan respaldo (`var(--letra-alma,Montserrat,sans-serif)`) porque también corre
  en páginas que no cargan ese archivo.
- Títulos en peso 500, números grandes y frases en 400, un poco cerrados y sin itálica (no hay archivo de itálica: el navegador la
  inventaría). La segunda línea de los títulos de Health, que iba en itálica, va en 400.
- La Λ va solo en los rótulos (`text-transform:uppercase`): ALMA, HEALTH, CAPÍTULO. En un título la A es la de siempre, también en una
  sigla: «Spacio AM», «IA para todos». La Λ la pone la propia fuente («Alma Rotulos», Montserrat con la Λ del logo), así que el texto
  sigue diciendo «A» y se busca, se copia y se lee igual.
- La fuente deja la A normal si hay una minúscula cerca (hasta 30 signos): así un texto mezclado no lleva Λ aunque alguien use la
  variable de los rótulos. La app usa la misma fuente.
- La fuente trae 400, 500 y 600; de 600 a 900 usa la de 600, para que el navegador no engorde una falsa.
- En «Tu estilo» del perfil de oficio la lista de letras es la de Alma o la del sistema; un estilo guardado con `valky`, `cormorant` o
  `montserrat` se lee como la de Alma, sin perder sus colores.

## Por qué
- Montserrat ocupa cerca de 10 % más de ancho que Valky (medido con las dos fuentes; 16 a 27 % en cifras): por eso los tamaños bajaron
  12 % (14 % los números) y las líneas de 1 o menos subieron a 1.02 o 1.08.
- La Λ se pone con la función `ccmp` de la fuente, que el navegador nunca apaga. Las otras (`liga`, `calt`) se apagan con
  `letter-spacing`, y casi todos los rótulos lo llevan.

## Lo que no se toca
- Valky sigue en lo de Spacio AM: el Hub (`index.html`, `js/hub-bento.js`), los tutoriales, el registro en PDF, pagos, usuarios,
  privacidad y el sistema de diseño.
- `alma/escaneo-prueba.html` no carga letras de fuera a propósito (su política cierra todas las salidas): usa la del teléfono.
- El lienzo (canvas) no lee `var()`: `js/aprender-escena.js`, `js/jam-vivo.js` y `sala/index.html` la piden una vez con `getComputedStyle`.
- Los rótulos de la tarjeta de prueba (`js/sa-prueba.js`, estilo del iPhone) siguen en la letra del sistema.
- Las reglas `letra-de-alma` y `rotulo-de-alma` de `.github/correcciones.js` revisan lo agregado; la primera, con `--prueba`, también
  todos los archivos de Alma.

## Dónde vive
`ds/tokens/fonts.css`, `.github/correcciones.js` (las dos reglas de la letra).
