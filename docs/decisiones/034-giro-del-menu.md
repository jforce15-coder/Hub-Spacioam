# 034 · El Giro: de pie la barra abajo, acostado la columna a la izquierda, y la roca se lleva el menú
**Estado:** vigente
**Fecha:** 11-dic-2026 (el menú del inicio con Alma: 12-dic-2026) · **Quién decidió:** Juan (eligió la A, «Acordeón», del banco «Giro: la roca se lleva el menú», y en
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
  roca de 46. El menú es el Menú único (`SAMenu`): de pie una fila, acostado una columna (Decisión 034 y T6 de `specs/2026-12-11-menu-unico`).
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
  los botones y un solo vidrio) en el único bucle del Tablero (`tarea`). Lo de adentro viaja a su lugar nuevo (Decisión 037).
- Con «reducir movimiento» o con Alma ocupada (`SANav.libre`, la llamada) no hay viaje: el menú y la roca cambian de lugar.
- **El menú del inicio con Alma** (Juan, 11-dic-2026, banco «Menú único y cielo por hora», T6 y T7 de
  `specs/2026-12-11-menu-unico`, arregla #1558: «la roca guarda el menú, se lo lleva a su nueva esquina con un movimiento de
  la siesta y lo despliega. En el inicio la roca es Alma grande: el menú se guarda en ella, ella gira con el aparato y lo
  vuelve a sacar. La vuelta repite el de la ida. El Centro de mando se queda en su esquina»). Reemplaza a la barra plegada de
  casa (con su botón Tablero que viajaba por la orilla).
  - El menú del inicio es el **Menú único** (`SAMenu`, `js/sa-nav.js`), el mismo del Tablero y de arriba del Centro de mando,
    en el teléfono, el iPad y la computadora (Decisión 030): el Tablero primero y luego las apps. De pie, una fila abajo;
    acostado, una columna a la izquierda que crece desde la esquina de abajo (`disposicion(W, H)`, `data-ini-lado`). El
    Centro de mando va aparte, fijo en su esquina (de pie a la derecha; acostado arriba de la columna) y nunca viaja.
  - Al girar (`biGiro`): 1) el menú se guarda en Alma (`fotoBarra`: el centro es Alma, `biAlma`; la foto de antes girada
    como giró el aparato con `girarFoto`): cada botón vuela al centro de Alma, se achica y se apaga al entrar en ella, y el
    vidrio se encoge hacia ella (`titereVidrio`); 2) **Alma** viaja desde donde quedó de verdad a su lugar nuevo con un
    movimiento de la siesta (`SANav.escena({ giro: true, desde, espera: true, llega, vuelta: !BI.lado })`: el mismo
    `piedraGiro` del Tablero; la vuelta a vertical repite el de la ida); espera ahí hasta que el menú se guardó
    (`suelta()`); 3) al llegar (`llega`) lo vuelve a sacar de ella. Si el viaje se corta, a la cuarta parte más de
    `tope_ms` el menú sale igual: nunca se queda guardado. Alma no cambia de tamaño mientras viaja: si su lugar nuevo es de
    otro tamaño, lo toma al llegar, con su resorte.
  - El margen de inclinación es el mismo (22° y 48°, `ROCA.giro.inclina`; el aparato gira cerca de los 60°): también guarda
    el menú del inicio en Alma (`biInclinable() ? FU_INI`), ahora en todos los aparatos.
  - Con «reducir movimiento», con Alma ocupada, el Tablero abierto o las esferas: cambia de lugar y listo.

- **Nota (31-dic-2026):** el menú es una rueda (Decisión 269 (docs/decisiones/269-el-menu-es-una-rueda.md)): de pie abajo al centro, acostado en la orilla
  izquierda, en vez de la fila y la columna. El Giro no cambia: la roca o Alma la guardan y la vuelven a sacar.

## Por qué
Juan lo eligió mirando el banco y pidió la variedad de la siesta. Con una sola función para la forma, el teléfono, el iPad y
la computadora no pueden quedar distintos; con los movimientos de la siesta (y no uno nuevo), la roca se mueve en el Giro
como ya se mueve cuando juega, y cada movimiento nuevo de la siesta entra solo.

## Lo que no se toca
- No decidas la forma del menú por el aparato ni por el ancho (`cabe()`, un `userAgent`): solo `disposicion(W, H)`. Lo de
  acostado en el inicio (`data-ini-lado`) es solo del menú de abajo (`.tb-barra`).
- En el inicio el que viaja es Alma (`SANav.escena` con `giro`), nunca un botón del menú; el Centro de mando no se mueve.
- El menú del inicio es `SAMenu` (el Menú único): no vuelvas a una barra propia ni a la barra plegada.
- Los movimientos se nombran con los nombres neutros de la siesta (brincos, bordes, libre, piso, arco, pasitos, desgano), nunca con un personaje.
- No escribas otro motor de viaje para el Giro: si quieres otro movimiento, agrégalo a la siesta (`ROCA.siesta.caminos` y
  `rocaSiestaCamino`) y el Giro lo usará.
- No muevas el menú de verdad durante el Giro ni le pongas `requestAnimationFrame` propio: el títere y `tarea`.
- La roca nunca cambia de tamaño mientras viaja (Una roca, un plano) y el viaje no lleva choques ni temas (`viajeLlego`).
- Lo revisan `.github/giro-menu.js` y `.github/menu-unico.js` (en `estandares.yml`).
- En la app, iOS ya no anima el giro de estas páginas y lo de adentro ya no se funde: cada bloque viaja (Decisión 037 (docs/decisiones/037-giro-sin-cortes.md)).

## Dónde vive
- `js/alma-tablero.js`
- `alma/inicio.html`
- `js/sa-nav.js`
- `ds/movimiento.js`
- `.github/giro-menu.js`
- `.github/menu-unico.js`
