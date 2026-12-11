# 034 · El Giro: de pie la barra abajo, acostado la columna a la izquierda, y la roca se lleva el menú
**Estado:** vigente
**Fecha:** 11-dic-2026 · **Quién decidió:** Juan (eligió la A, «Acordeón», del banco «Giro: la roca se lleva el menú», y en
su nota de voz: «excelente… me entendiste el concepto a la perfección. Ahora tenemos que darle el último toque de
variabilidad… los movimientos que tenemos para el sleep mode del botón roca… aquí debería ser lo mismo… aleatoriamente, cada
vez que se gire el teléfono o la pantalla de cualquier dispositivo, ya sea móvil o desktop»); cómo se cuida, Claude (técnica)

## Contexto
El menú del Tablero era una barra abajo en el teléfono y una columna a la izquierda en el iPad, sin importar cómo se
sostuviera el aparato. Juan pidió que la forma la diga la orientación: de pie, la barra abajo; acostado, una columna de
vidrio a la izquierda, solo con íconos en el teléfono (4 íconos y «‹ Alma»), con la roca abajo a la izquierda. Al girar, la
roca guarda el menú, se lo lleva por el borde hasta su nueva esquina y ahí lo vuelve a desplegar, y el viaje es cada vez uno
de los movimientos de la siesta.

## Decisión
- **La forma sale de la orientación**, en una sola función: `disposicion(W, H)` en `js/alma-tablero.js` (más ancho que alto
  = «lado»: columna a la izquierda; si no, «abajo»). Vale igual en el teléfono, el iPad y la ventana de la computadora. El
  tamaño solo cambia la escala: en pantalla grande el menú es el del iPad (nombres, roca de 74); en el teléfono, íconos y
  roca de 46. La Gota del Tablero (el carrusel con lente) va solo en la barra de abajo del teléfono (`carrusel()`).
- **El Giro**, con el Tablero abierto, en el mismo cuadro del cambio: 1) el menú se guarda en la roca, que queda donde
  estaba de verdad al girar el aparato (`fotoMenu`, `girarFoto`: la foto del menú de antes girada como giró el aparato; en la
  computadora, en proporción); 2) la roca viaja a su nueva esquina con un movimiento de la siesta (`SANav.escena` con `giro`:
  `piedraGiro`, `rocaGiroCamino` y `rocaSiestaCamino` en `js/sa-nav.js`), con el reloj de la roca y apretado entre
  `ROCA.giro.min_ms` y `max_ms`; 3) lo despliega: hacia arriba de lado, hacia la derecha de pie.
- **Ida y vuelta con el mismo movimiento** (Juan, 11-dic-2026: el modo vertical lleva la cuenta): de vertical a horizontal se
  sortea uno nuevo, distinto del anterior; de horizontal a vertical vuelve con el mismo (`rocaGiroCamino` con `vuelta`).
- **El margen de inclinación** (Juan, 11-dic-2026: «un margen para inclinarlo sin que pase nada; pasado cierto ángulo, el
  menú empieza a girar y acompaña la inclinación»): con el sensor de movimiento (`devicemotion`; en iOS su permiso se pide
  con el toque que abre el Tablero), hasta `ROCA.giro.inclina.desde_grados` (22°) no pasa nada; de ahí a `hasta_grados`
  (48°) el menú se va guardando en la roca al paso de la inclinación, y se vuelve a abrir si el aparato vuelve. iOS gira la
  pantalla cerca de los 45 a 60°: el Giro sigue desde donde quedó (`inclinaOye`, `inclinaSuelta`). La inclinación se mide
  sin signo respecto del «abajo» de ahora (`inclinacion`), igual en iOS y Android; acostado sobre la mesa no cuenta. Sin
  sensor o sin permiso, el Giro completo al girar la pantalla.
- **El Acordeón** (la A): al guardar, el botón más cercano a la roca entra primero; al desplegar, la punta sale primero,
  como cuando se jala. Es del sistema de diseño: `SAMov.acordeon(n)` en `ds/movimiento.js` (Motion Insignia), con el resorte
  calmado y los tokens `--resorte-rebote`, `--acordeon-escalon` y `--acordeon-pasa` de `ds/tokens/motion.css`.
- Mientras gira, el menú de verdad no se ve (`html.tbo-girando`) y lo dibuja un títere liviano (`.tbo-tt`: copias quietas de
  los botones y un solo vidrio) en el único bucle del Tablero (`tarea`). Lo de adentro aparece suave en su lugar nuevo.
- Con «reducir movimiento» o con Alma ocupada (`SANav.libre`, la llamada) no hay viaje: el menú y la roca cambian de lugar.
- **La barra del inicio en casa** (Juan, 11-dic-2026, sobre el inicio del iPad: «el botón Tablero en la esquina y a su
  lado solo Música y Casa completos; Finanzas se asoma cortado a la mitad, como invitación a deslizar. Nada más. El Centro
  de mando queda fijo en el otro extremo… al deslizar, la barra se va expandiendo poco a poco, siguiendo el dedo y no de
  golpe… tras inactividad se vuelve a plegar»). Solo en el papel casa (el iPad y la computadora, `papelAparato` de
  `alma/inicio.html`); el teléfono no cambia.
  - Plegada en reposo: el Tablero en la esquina, dos apps enteras y la mitad de la tercera (`pliegue`); el Centro de mando
    fijo en el otro extremo, fuera del vidrio (`biVidrio`). Deslizar sobre la franja (el dedo o la rueda) la abre al paso
    del dedo hasta llegar al Centro de mando; al soltar, el resorte del Giro (`SAMov.acordeon`) la termina de abrir o la
    vuelve a plegar. A los 8 s sin tocarla se pliega sola: `X_QUIETO_MS`, la misma constante de la X de Alma.
  - De pie, la barra abajo (se abre hacia la derecha); acostado, una columna a la izquierda que sube desde la esquina de
    abajo (el Tablero abajo, luego Música, Casa y media Finanzas; el Centro de mando fijo arriba), que se abre hacia arriba.
    La forma la dice `disposicion(W, H)`, la misma función del Giro. En el iPad acostado nunca queda una barra horizontal.
  - Al girar, el mismo Giro: la barra se guarda en su botón Tablero, que viaja por la orilla a su nueva esquina con un
    movimiento de la siesta del mismo sorteo que la roca (`SANav.giroCamino`: `rocaGiroCamino` con la misma cuenta, la ida
    y la vuelta con el mismo) y ahí se despliega; con el mismo margen de inclinación (el sensor se pide con el primer toque
    en la barra). La roca grande del inicio no viaja por la orilla (se saldría de la pantalla): va a su lugar como siempre.
  - El vidrio es el del Vidrio del momento (Decisión 033, tokens `--vid-*`), solo que en `::before` para plegarse con la
    franja. Con «reducir movimiento»: abre y pliega sin resorte y gira sin viaje.
  - La Decisión 030 sigue: una sola disposición para cada orientación y cada papel del aparato, sin ramas por ancho.

## Por qué
Juan lo eligió mirando el banco y pidió la variedad de la siesta. Con una sola función para la forma, el teléfono, el iPad y
la computadora no pueden quedar distintos; con los movimientos de la siesta (y no uno nuevo), la roca se mueve en el Giro
como ya se mueve cuando juega, y cada movimiento nuevo de la siesta entra solo.

## Lo que no se toca
- No decidas la forma del menú por el aparato ni por el ancho (`cabe()`, un `userAgent`): solo `disposicion(W, H)`. La
  barra plegada del inicio es del papel casa (`data-aparato`), nunca del ancho; lo de acostada (`data-ini-lado`) va solo con
  ella (`.tb-plegable`).
- La barra plegada no lleva otro número de 8 s ni otro resorte: `X_QUIETO_MS` y `SAMov.acordeon`.
- Los movimientos se nombran con los nombres neutros de la siesta (brincos, bordes, libre, piso, arco, pasitos, desgano), nunca con un personaje.
- No escribas otro motor de viaje para el Giro: si quieres otro movimiento, agrégalo a la siesta (`ROCA.siesta.caminos` y
  `rocaSiestaCamino`) y el Giro lo usará.
- No muevas el menú de verdad durante el Giro ni le pongas `requestAnimationFrame` propio: el títere y `tarea`.
- La roca nunca cambia de tamaño mientras viaja (Una roca, un plano) y el viaje no lleva choques ni temas (`viajeLlego`).
- Lo revisa `.github/giro-menu.js` (en `estandares.yml`).

## Dónde vive
- `js/alma-tablero.js`
- `alma/inicio.html`
- `js/sa-nav.js`
- `ds/movimiento.js`
- `.github/giro-menu.js`
