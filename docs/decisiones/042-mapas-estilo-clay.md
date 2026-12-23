# 042 · Mapas de navegación en estilo clay negro, brillo suave
**Estado:** vigente
**Fecha:** 7-dic-2026, ratificada el 12-dic-2026 · **Quién decidió:** Juan (eligió el estilo en el banco «Navegación en
estilo clay», hecho con su video de referencia: color Negro, brillo Suave; el 12-dic-2026: «habíamos hecho una navegación
utilizando este video como referencia, pero eso ya nunca lo implementamos y ahora cada vez que me das pantallas de
navegación están en un diseño que no va en línea con lo que habíamos seleccionado»); cómo se hace, Claude (técnica)

## Contexto
Juan eligió el 7-dic-2026 cómo se ve la navegación: la calle 3D desde atrás de tu medio, con la ciudad de un solo color,
mate y con un brillo suave. Ese estilo vivía solo en un banco del scratchpad. Las pantallas que vinieron después (la
última, el banco de Mandados) volvieron a un mapa plano beige, porque nada en el repo decía cómo se ve un mapa.

## Decisión
- **El estilo clay** es el de todo mapa de navegación del Hub y de todo banco de prueba con un mapa: ciudad (suelo,
  banqueta, edificios, carros, personas, postes) en **#2E2D2C**, cielo y niebla de lo lejos en **#F2F1EF**; la calle, la
  base 5 % más honda (hacia negro); las líneas, la base mezclada 16 % hacia blanco; brillo suave (especular 0,16, borde
  0,12) y sombra de contacto 0,42. Tu medio es blanco con el coral de Alma; tu ruta, azul; los semáforos, como siempre.
  Vista: 3D desde atrás (la cámara del carro en vertical: atrás 19,5 · alto 15 · mira 30 · 62°).
- **Una sola fuente**: `ds/tokens/mapa.json`. `tools/mapa-generar.js` escribe las variables `--mapa-*` en
  `ds/tokens/mapa.css`, en el bloque MAPA de `docs/plantillas/banco-mapa.html`, `alma/inicio.html` y
  `js/alma-tudia.js`, y en `apps-script/mapaclay.js`. Nadie escribe esos valores a mano.
- **La herramienta se niega**: `prueba_visual_subir` no guarda un banco que habla de un mapa, una ruta, la navegación,
  una calle, un camino, un transporte o una guía si no trae `data-estilo-mapa="clay"`, no pinta con `var(--mapa-…)` o
  cambia algún valor (`pvMapaSinClay_`). Un banco que solo habla de eso sin dibujar un mapa lo dice con `data-sin-mapa`.
- **Los mapas de Google** que el Hub incrusta (la tarjeta de mapa del inicio y la hoja de Tu día) siguen siendo de Google
  (Juan, 20-nov-2026), llevados a clay con el filtro `--mapa-filtro-google`; su boceto y su fondo, con `--mapa-*`.
- Desde el 18-dic-2026 la app sigue la Fase del día: Decisión 118.

## Por qué
Juan ya lo había elegido mirando. Que la decisión viva en un token y en la herramienta que guarda los bancos hace que
el error no se pueda repetir: un banco con un mapa beige ya no llega a la pestaña Pruebas.

## Lo que no se toca
- Los colores de un mapa salen solo de `--mapa-*` (regla `mapa-clay` de `.github/correcciones.js`); un tema nuevo se
  cambia en `ds/tokens/mapa.json` y se corre `node tools/mapa-generar.js`.
- La plantilla de un banco con mapa es `docs/plantillas/banco-mapa.html`: su escena ya es clay.
- Lo revisan `.github/mapa-clay.js` (la fuente, la plantilla, la herramienta y las páginas) y `node tools/mapa-generar.js
  --revisar` (que nada esté viejo).

## Dónde vive
- `apps-script/pruebavisual.js`
- `tools/mapa-generar.js`
- `alma/inicio.html`
- `js/alma-tudia.js`
