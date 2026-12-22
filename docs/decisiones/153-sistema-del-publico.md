# 153 · El Sistema del público: una sola pieza, hecha con el sistema del inicio, para las páginas que ven terceros
**Estado:** vigente
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan (qué: la mezcla y unificar con el inicio) · Claude (técnica: cómo)

## Contexto
Cocina y Jam Studio tenían cada una su paleta, sus botones, sus sombras y su manera de apretar: se sentían como otra app,
sin relación con el inicio (botones píldora de vidrio, el resorte de `ds/movimiento.css`, los tokens de
`ds/tokens/colors.css`). En la prueba «Sistema visual para creativos» (A · B · C) se eligió una mezcla: de A, la
estructura limpia, los botones con relleno y las líneas finas; de B, la cabecera con el paso y su progreso, y el círculo de
cronómetro como botón de iniciar (un botón que se explica solo). Los principios del **Público de Alma** están en
`.agents/brands/alma/product-marketing.md` («Sistema visual para el Público de Alma»).

## Decisión
1. **Una sola pieza:** `ds/publico.css` + `js/sa-publico.js` (`SAPublico`). Cabecera (`SAPublico.cabeza`: volver redondo de
   vidrio, la etiqueta corta, Modo calma y los segmentos), botones (`.sp-btn` lleno, `.sp-vidrio`, `.sp-texto`,
   `.sp-redondo`), líneas de 1 px (`.sp-lista`), el **Aro cronómetro** (`SAPublico.aro`) y el **Modo calma**
   (`SAPublico.calma`). Todo sale de los tokens del inicio, del Vidrio del momento (`--vid-*`) y del resorte.
2. **Dos tonos:** claro por defecto y `data-sp-tono="noche"` (el vidrio de la noche del inicio) para lo oscuro: las
   Historias de Cocina y Jam Studio.
3. **El durazno no carga texto:** el botón lleno es tinta (o crema sobre la noche), como dice `ds/tokens/colors.css`.
4. **Modo calma** se recuerda en el aparato (`localStorage` «sa-calma») y esconde `[data-calma-oculta]` (sin mover nada)
   o quita `[data-calma-quita]`; queda lo esencial y la roca.
5. **Primer alcance:** las Historias (el paso a paso) y Ajustes del Joule en Cocina, y la tapa, las teclas y Modo calma en
   Jam Studio. Lo cinematográfico del Recetario y del Libro sigue igual (también su anillo de la cocción del Joule, `.rc .anillo`, que pasa a `SAPublico.aro` cuando se haga ese paso); el Navegador viene en otro paso.

## Por qué
Una página que copia los colores y los botones del inicio se separa sola con el tiempo; una pieza compartida no puede
separarse (escalón 1 de la pirámide: que el error no se pueda escribir). El Público de Alma se distrae fácil y quiere ver
su progreso y, a ratos, no ver nada: la cabecera con segmentos, el aro que se explica solo y el Modo calma responden a eso.

## Lo que no se toca
- La lógica de cada página: el temporizador sigue avisando y vibrando igual, el Joule, el audio, el pedal y el oficio no cambian.
- Lo cinematográfico del Recetario y del Libro (portadas, documental) en este primer alcance.
- El durazno nunca carga texto; el botón lleno es tinta (o crema de noche).

## Dónde vive
`ds/publico.css` (la vista), `js/sa-publico.js` (`SAPublico`: cabecera, segmentos, aro, Modo calma), `js/alma-cocina-mia.js`
(las Historias), `alma/cocina.html` y `alma/musica-estudio.html` (las que la usan) y `.github/sistema-publico.js` (la revisión).

## Cómo se cuida
`.github/sistema-publico.js` (en `estandares.yml`): cada página de su lista carga la pieza y los colores del inicio, tiene
Modo calma y no pinta su propia paleta en `:root`. La lista vive en esa revisión y en el comentario de `ds/publico.css`.
Una página nueva para terceros entra a la lista y usa la pieza; no se escribe otro sistema.
