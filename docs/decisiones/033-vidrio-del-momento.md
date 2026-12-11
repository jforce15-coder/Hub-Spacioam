# 033 · El menú lleva el Vidrio del momento, el mismo en el teléfono y en el iPad
**Estado:** vigente
**Fecha:** 11-dic-2026 · **Quién decidió:** Juan (bancos «Menú de navegación con vidrio líquido», «Encabezado que se minimiza
al escribir» y «Efectos: menú y rueda»: «una mezcla. B y C como el modo de la noche y el modo del día. Y luego el A para menús
de navegación en sistemas más básicos, como un Kindle, o cuando estemos en modo ahorro de energía»; «en el menú de navegación
del iPad no veo nada de lo que cambiamos»); cómo se cuida, Claude (técnica)

## Contexto
Juan eligió el vidrio del menú, el encabezado que se minimiza al escribir y el efecto del menú del Tablero, pero nunca se
construyeron. La barra del inicio eran botones sueltos de vidrio claro y el menú del Tablero tenía un vidrio propio en el
iPad y otra sombra en el teléfono; el día y la noche los decidía solo el Tablero (`estiloAhora`).

## Decisión
- Una sola función, `vidrioMomento()` en `js/sa-nav.js` (`SAVidrio.momento`), decide el vidrio del menú y lo pone en
  `html[data-vidrio]`: «dia» (C · la Gota con brillo de vidrio), «noche» (B · vidrio oscuro) o «basico» (A · vidrio claro
  simple). Noche: de la puesta al amanecer en Valencia (`AlmaFondo`, la regla que ya usaba el Tablero); sin ella, de 19:00
  a 6:00 en la hora del aparato. Básico: el Kindle (userAgent) o el ahorro de energía (batería en 20 % o menos sin cargar,
  con `navigator.getBattery` donde exista, o `html[data-ahorro="1"]`, que puede poner la app). `?vidrio=` lo fija para probar.
- Los valores son tokens `--vid-*` (los del prototipo, uno por momento). La barra del inicio es una sola pieza de vidrio con
  los botones dentro (el Tablero en el tono, el Centro de mando en coral) y el menú del Tablero lleva el mismo vidrio en el
  iPad y en el teléfono. El estilo claro u oscuro del Tablero (`data-tbo-estilo`) sale de `SAVidrio.momento`.
- El encabezado píldora (B): al escribir, el encabezado de la página se esconde y deja una píldora con su título arriba, en
  todas las páginas que cargan `js/sa-nav.js` (`SAEncabezado`).
- El efecto A del menú del Tablero: la píldora viaja como gota (Motion Insignia, Decisión 029), el icono elegido da un brinco
  y los bloques de la pantalla nueva suben uno tras otro (40 ms + 45 ms cada uno).
- La X de Alma (la segunda pregunta del banco del vidrio, con su opción recomendada, B): en el Tablero, tras 8 s sin tocar
  nada, la cara de la roca cambia por una X que vuelve al inicio.

- **Actualización (Juan, 11-dic-2026; Decisión 035):** el momento ya no es solo día o noche: es la fase del día
  (`faseDia()`, `SAVidrio.fase`: amanecer · dia · atardecer · noche) o «basico». El vidrio es siempre el líquido claro (C) con
  el tinte de su fase (A), más marcado sobre lo claro; la noche ya no es el vidrio oscuro (B). La barra de arriba (la
  Tarjeta de la hora) lleva el mismo vidrio que la de abajo.

## Por qué
Un solo lugar que decide el momento evita que el inicio, el Tablero del iPad y el del teléfono vuelvan a separarse (la queja
del iPad). Decidir por el ancho rompería la Decisión 030: el vidrio sale del momento y del aparato, nunca del tamaño.

## Lo que no se toca
- El vidrio del menú solo cambia con `html[data-vidrio]`; nadie decide día o noche por su cuenta ni por el ancho.
- `.tbo-tel .tbo-rail` no pisa el fondo, el filtro ni la sombra del menú: el teléfono y el iPad llevan el mismo vidrio.
- La X de Alma vive en la capa de la roca (no la tapa: «la roca siempre visible», `js/sa-nav.js`).
- Lo revisa `.github/vidrio-momento.js` (en `estandares.yml`).

## Dónde vive
- `js/sa-nav.js`
- `js/alma-tablero.js`
- `alma/inicio.html`
- `.github/vidrio-momento.js`
