# 035 · La fase del día: el cielo, el vidrio, el brillo de Alma y el astro salen de una sola función
**Estado:** vigente
**Fecha:** 11-dic-2026 · **Quién decidió:** Juan (banco «Menú único y cielo por hora», nota del 11-dic-2026: el vidrio,
«mezcla de A y C»; el cielo de Día, «exactamente el fondo que usa hoy el inicio»; el brillo de Alma, «día = los colores
actuales; amanecer, atardecer y noche varían»; «quita la luna del cielo… un astro orbita alrededor de Alma como la manecilla
de un reloj»; «la barra de arriba y el menú de abajo comparten exactamente el mismo fondo»); cómo se cuida, Claude (técnica)

## Contexto
El momento del día era solo «día» o «noche» (Decisión 033) y lo usaba el vidrio del menú. El fondo del inicio tenía su
propia cuenta (la puesta de sol ± 20 min con las fotos de Juan) y el halo de Alma no seguía al fondo (el paquete de inicio,
Juan 4-dic-2026). Juan eligió en el banco cuatro fases con el sol real y que todo cambie con ellas.

## Decisión
- **Cuatro fases** (en tinta): amanecer = 30 min desde que sale el sol; día; atardecer = de 20 min antes de la puesta a 30
  min después; noche. En cada borde, un paso de 12 min (la mitad antes y la mitad después).
  Desde el 12-dic-2026 son **cinco**: la segunda mitad del atardecer (de la puesta a 30 min después) es el **anochecer**,
  con el cielo de la foto de Juan (Decisión 041, `041-anochecer.md`).
- **Una sola función**: `faseDia()` en `js/sa-nav.js` (`SAVidrio.fase`), con la salida y la puesta del sol de
  `js/alma-fondo.js` (la fórmula de la NOAA) en el lugar de la zona del aparato (`LUGARES`; si no está, Valencia). Sin
  AlmaFondo, la hora del aparato (sale 6:00, se pone 18:30). `?vidrio=<fase>` la fija para probar.
- **El vidrio** (cambia la Decisión 033): `html[data-vidrio]` es la fase (amanecer · dia · atardecer · noche) o «basico».
  Siempre el vidrio líquido claro con el tinte de su fase; sobre lo claro (el día), más cuerpo, una orilla oscura finita y
  más sombra para que resalte. La barra de arriba (`.ini-arriba`, con la Tarjeta de la hora sin vidrio propio al centro;
  Menú único T8) y la de abajo llevan el mismo (`--vid-*`).
- **El cielo del inicio** (`js/alma-fondo.js`): Día = el fondo base de siempre (`atardecer-difuso.jpg`); amanecer, atardecer
  y noche = su cielo pintado (`CIELO`). El atardecer lleva las vetas de nubes del banco en un lienzo chico estirado
  (borroso) y ya no las fotos (Juan, 11-dic-2026: «demasiado intensas y oscuras… abajo rosado-naranja, más arriba más
  rosado, arriba azul intenso»). Al abrir, siempre el fondo base y a los 4 s el de la fase
  (el paquete de inicio sigue); después cada minuto la capa sigue su peso con un fundido de un minuto.
- **El brillo de Alma** (cambia el paquete de inicio de sa-nav): el MISMO halo, teñido solo por `rocaHalo` con la fuente
  «fase» (la de más abajo; la expresión y el aviso quedan encima), con los 5 colores de `ROCA.halo.fases`. El Día no lo
  tiñe. Al abrir, el halo de siempre; a los 4 s pasa a su fase en 9 s.
- **El astro** (`ROCA.astro`, `astroPon`): en el inicio (`cfg.astro`), alrededor de Alma, como la manecilla de un reloj de
  12 horas (arriba son las 12): de 6:00 a 18:00 un solecito (una chispa casi punto con un resplandor dorado grande: Juan, 12-dic-2026, «la figura de adentro casi
  que solo un puntito… el halo… más grande o más intenso»; `sol`, `sol_halo`, `sol_luz`); después, la luna con su fase real, su luz
  cenicienta y un halo suave. Va dentro de la roca grande (se mueve, crece y respira con ella) pero fuera de su cuerpo; se
  ve solo con Alma quieta en el inicio. Los grados se acumulan: nunca da la vuelta de golpe. La luna ya no va en el cielo.

## Por qué
Juan lo eligió mirando el banco. Con una sola función, el cielo, el vidrio, el brillo y el astro no pueden quedar en fases
distintas; con la fuente «fase» de rocaHalo, Alma sigue teniendo un solo halo.

## Lo que no se toca
- Nadie más decide la fase: ni otra comparación con la puesta o el amanecer, ni el ancho de la pantalla.
- El brillo por fase no pinta otra capa: solo `rocaHalo(…, "fase", …)` (`.github/una-roca.js`, paso 9).
- El astro no es otra roca ni otro brillo de Alma: no le pongas luz dentro del cuerpo ni lo saques de su órbita.
- La barra de arriba y la de abajo llevan el mismo vidrio (`var(--vid-barra)`, `var(--vid-filtro)`).
- Lo revisa `.github/fase-dia.js` (en `estandares.yml`). Los números viven en los tokens de la roca (`halo.fases` y `astro`).

## Dónde vive
- `js/sa-nav.js`
- `js/alma-fondo.js`
- `alma/inicio.html`
