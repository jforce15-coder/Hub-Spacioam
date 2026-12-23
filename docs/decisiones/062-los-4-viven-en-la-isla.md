# 062 · Los 4 viven en la isla: salen de ella a trabajar, descansan en ella y ahí reciben lo que se archiva
**Estado:** vigente
**Fecha:** 15-dic-2026 (precisión del brillo, el tamaño y el vuelo Weebo, y adentro y afuera sin 2 y 2: 16-dic-2026) · **Quién decidió:** Juan (las reglas, por mensaje); el cómo, Claude (técnica)

## Contexto
Juan, 15-dic-2026: «Siempre que tengamos alguna pantalla donde intervienen los 4 fantásticos, salen siempre del Island
Bar. Ya cuando descansan van y se posicionan en el Island Bar, disponibles. De ahí salen y ahí se esconden cuando terminan
las tareas, o cuando se les llama tienen que salir de ahí y ponerse a trabajar.»
Y el mismo día: «Las tareas que están orbitando cuando se resuelven, una vez que se resuelvan, deberían de pasar al Island
Bar con los 4 fantásticos. Entonces, pum, se va para allá, como que se convierte en un destello y Alma se lo manda a los 4
fantásticos para que lo archiven.»

## Decisión
- **Dónde viven** sale de UNA función por lado: `AlmaIslaReglas.dondeViven` (Hub) y `LosCuatroIslaReglas.lugar` (alma-app):
  en la app, la isla de verdad (la de la cámara del iPhone o la propia del iPad); en el navegador del iPad o la computadora,
  la isla virtual (Decisión 060), debajo de la barra de arriba; en el navegador del iPhone, **nunca dos islas**: salen y
  entran por arriba al centro, bajo la isla de verdad.
- **Su casa** (`casa`): descansando se ven, chiquitos y disponibles, los 4 juntos de un solo lado de la isla (izquierda,
  derecha o debajo; abajo, «No los separes»). Ya no se esconden tenues adentro de la isla: entran con un aviso o, recién
  terminado su trabajo, a la isla grande (estado «adentro»).
- **Salir y volver** (`salir`, `volver`): de su casa a su punto de trabajo y de vuelta, uno tras otro, en curva (nada va en
  línea recta), creciendo y encogiéndose; los mismos números en el Hub (`AlmaIslaReglas.LOS4`, ms del reloj de la roca) y
  en la app (`LosCuatroIslaReglas.Num`, en segundos ya estirados). En la app se pintan solo con `LosCuatroIsla.punto`.
- **Archivar en la isla** (`AlmaIslaReglas.archivar`): un pedido en órbita que se resuelve (listo, de verdad) muestra su
  check un momento, se encoge hasta ser un **destello** (su halo apretado con su tinte; ningún brillo nuevo), Alma hace su
  gesto «listo» y el destello vuela en curva hasta donde viven Los 4 (`AlmaFisica.llevar`, debajo de la roca por
  capaVuelo). La isla lo recibe (Los 4 miran llegar y entran; `AlmaIsla.avisar` con `recibe`) y dice «Archivado» con el
  nombre corto. En el navegador del iPhone el aviso sale bajito en la página, debajo de la barra. En la app, además, el
  puente `{ accion: "archivar", tareas, resto }`. Varios a la vez: en fila, como mucho 3 destellos y nunca dos tandas en
  menos de un segundo; el resto se cuenta («4 archivadas»). Con «reducir movimiento», un fundido y el aviso. Lo que falló
  no se archiva: se queda con su «!» y se va a los 8 s, como antes.

## Por qué
Juan lo pidió con esas palabras. Una sola función por lado hace que ninguna pantalla nueva saque a Los 4 de otro lugar:
lo revisan `.github/los4-isla.js` (Hub) y el paso «Probar Los 4 en la isla» de testflight.yml (alma-app).

## Lo que no se toca
- No hagas aparecer a Los 4 en una pantalla sin `casa` / `salir` / `volver` (en la app, sin `LosCuatroIsla.punto`).
- No pintes una isla virtual en el navegador del iPhone (nunca dos islas).
- No archives al abrir un pedido: solo cuando el Hub dice que está listo.
- No le agregues otro brillo al destello ni a la roca: el destello es el halo del anillo, el gesto tiñe el brillo oficial.
  **Precisión (16-dic-2026):** subir la fuerza del **mismo** halo de Los 4 no es otro brillo. Juan: «Lo que sí quisiera es
  de que tal vez el glow de cada uno fuera un poco más intenso. Los círculos de cada uno fueran un poco más pequeños. Me
  gusta que vayan cambiando su forma dependiendo del movimiento, como que si fueran flexibles». Por eso `LOS4.halo` (1,6)
  sube su halo de siempre y `LOS4.tamano` (0,8) achica su punto, en la barra, en la oreja de la isla y en la app
  (`LosCuatroIslaReglas.Num`). Sigue prohibido agregar una segunda capa de brillo o cambiar su forma.
  **Precisión (16-dic-2026, tras el banco Weebo): los colores en neón.** Juan: «El color del centro del círculo, más
  intenso, casi neón: los mismos colores, pero neón. El naranja no es naranja: es un peach orange. Uno de Los 4 no se nota,
  sobre todo en claro (el blanco): en su lugar va el amarillo». En `AlmaCuatroColores.roles` (y su gemela en la app,
  `SesionesReglas.Rol`: `nucleoHex`, `colorHex`, `haloHex`), cada uno como un tubo de neón: núcleo casi blanco, su color
  saturado y su halo de siempre en el mismo tono más hondo (el borde), que lo hace legible en claro:
  Coordinador peach orange `#FF9A62` (antes naranja `#FF8A3D`), Buscador verde `#22DD77` (antes `#3DCB78`), Navegador azul
  `#3D8BFF` (antes `#4C8DFF`) y Revisor amarillo `#FFC800` con halo ámbar `#EA9600` (antes blanco `#C9D2EA` con el halo
  frío `#9AA6CC`, que se quitó). El Hub todavía le dice «blanco» al Revisor (apps-script/cuatro.js): se lee como su
  amarillo. Nadie copia estos colores (lo revisa `.github/los4-isla.js`, 3c).
  **Precisión (16-dic-2026, seguimiento): su borde en claro.** En claro la chispa seguía pálida y lavada (el halo daba
  1,7–2,6:1) y lo que Juan pedía era que se vieran en claro. Solo cuando lo de atrás es claro (la oreja con el tema claro,
  la barra de día, Ordenar sobre el papel en la app), el punto lleva un borde de su mismo tono más saturado y hondo
  (`AlmaCuatroColores.claro`; en la app `SesionesReglas.Rol.claroHex`): Coordinador `#D54E00`, Buscador `#008C40`,
  Navegador `#1271FF` y Revisor `#A87000`, que llegan a 3:1 contra la barra de día y el blanco; y la chispa descansa con más
  cuerpo. Va por dentro (un aro dentro de las puntas de la estrella, el puntito de la barra con su borde hacia adentro, el
  aro de la app en ese color en vez de blanco): no crecen. En oscuro no cambia nada. El glow no se bajó.
  **Precisión (16-dic-2026, noche): B · mini universo con la chispa.** Juan, con un video de referencia: «Se miran como que
  si fueran mini universos»; en el banco «Los 4 como mini universos» eligió **B**. Hay **un solo dibujo** de Los 4 en todas
  partes (Juan: «Tienes 2 versiones. Tenemos que usar la versión de la chispa»): una nube de 32 partículas finas en tres
  órbitas inclinadas que giran y titilan despacio (menos de 1 vez por segundo) alrededor de un núcleo brillante, con su
  resplandor de siempre, y la estrella de 4 puntas de la chispa en el centro; grandes (trabajando, la isla llena) encienden
  su borde de 14 partículas. En el Hub, `AlmaCuatroColores.chispa` (un SVG sin filtros que mueve el navegador, sin bucles
  propios; lo usan la barra, la isla y Pagar); en la app, `LosCuatroIsla.punto` y `ChispaCuatro` con
  `LosCuatroIslaReglas.Chispa` (los mismos números y las mismas partículas, el mismo azar con semilla). El punto redondo con
  aro de la app se fue. En claro, núcleo, partículas y aro en su tono hondo; con reducir movimiento, quietas y solo respiran.
  No lo vuelvas a separar en dos dibujos (lo revisan `.github/los4-isla.js`, 3c, y el paso «Probar Los 4 en la isla»).
- **No los pongas a rebotar juntos ni a respirar a la vez en su casa: esperan con la Espera viva** (Juan, 16-dic-2026:
  «Estado pasivo: no deberían estar rebotando. Tal vez rebotar un par de veces, pero nunca al mismo tiempo. Moverse
  aleatoriamente, en el mismo sitio, con movimientos que ya tenemos preestablecidos, cada uno distinto. A veces
  interactúan entre ellos… nunca se quedan quietos del todo. Pero en pasivo, medio tranquilos»). Respiran siempre, cada
  uno a su ritmo; por turnos barajados con su semilla, cada uno hace una pieza que ya existía (el rebote de la barra con 1
  o 2 botes, pasitos, carrito, picada, péndulo, la vueltita y el vaivén del vuelo Weebo, el desgano y el dormitar de la
  siesta, el desperezo de su deformación), nunca dos a la vez ni lo mismo; cada 3 a 5 ciclos (24 a 40 s) dos vecinos
  charlan (se miran, uno empuja suave al otro, uno sigue al otro y vuelve). Con reducir movimiento, solo una respiración
  lenta. Una sola regla: `AlmaIslaReglas.espera` / `esperaPlan` y `LosCuatroIslaReglas.espera` (las mismas muestras);
  en la página solo la pone `AlmaIslaReglas.esperaViva` (animaciones del navegador encadenadas, sin relojes, en pausa con
  la pantalla escondida): la barra de arriba, la oreja de la isla y Pagar; en la app, la casa de Ordenar.
- **No los separes: adentro y afuera, híbrido, nunca 2 y 2** (Juan, 16-dic-2026). Primero: «Solo serían los que te dije»
  (dos estados de reposo). Después: «Lo que me gustaría es más bien hacer un híbrido en donde estén en un lado o estén en
  el otro o estén abajo… dependiendo el uso que se le va a dar, tú decides si las pones a la derecha, a la izquierda… Lo
  que sí no me gustó en definitiva es de que estén separados. O sea, no me gusta que estén 2 de un lado y 2 del otro. Eso lo
  quiero eliminar». Por eso:
  · **Adentro** (`AlmaIslaReglas.estado`, `islaAdentro`, `casaAdentro`; `LOS4.adentro_ms`, 30 s a la base): al terminar de
    trabajar la isla crece (`adentro_crece` 54 pt a cada lado en el iPhone, `adentro_ipad` 24 en el iPad, con el resorte de
    siempre de la isla) y los 4 descansan adentro, juntos a un lado de la cámara (en el iPad, al centro), con su borde de
    partículas. Luego pasan a afuera. En el iPhone, mientras dura, la app esconde la hora de iOS.
  · **Afuera** (`casa(i, ap, ancho, lado)`): la isla chica y los 4 en fila de un solo lado: «izquierda» (la oreja de
    siempre), «derecha» (su espejo, entre la isla y la batería) o «debajo» (centrados bajo la isla, a `debajo_aire`).
    `ladoAfuera(semilla, ms, cerca)`: si hay contexto (lo que el usuario tocó hace menos de `cerca_ms`, por su tercio de la
    pantalla con `ladoCerca`, o lo que pide una pantalla con `AlmaIsla.cerca`) ese lado manda; si no, cada bloque de
    `lado_ms` (60 s a la base) cambia a un lado distinto del anterior: `piso(b · φ + β) mod 3` sube 1 o 2 por bloque, así
    nunca repite sin recordar nada (la misma cuenta y las mismas muestras en la app).
  · Se decide solo en `pintar()` de la isla (función `reposo`, sin relojes: cada vez que el inicio pinta a Los 4) y el
    cambio de lado o de estado viaja con el vuelo Weebo (`sentar` → `volar`).
  · **Nunca 2 y 2**, en ningún aparato ni estado: se fueron los dos a cada lado del iPad y los pares de charla
    `[[0, 1], [2, 3]]` de la Espera viva (charlan los vecinos de la fila). Lo revisan `.github/los4-isla.js` (7) y el paso
    «Probar Los 4 en la isla» de la app (`LosCuatroIslaReglas.casa` con `Lado`, `ladoAfuera`, `estado`, `casaAdentro`, en
    Ordenar).
  · Girar en círculo es **solo** de la Actividad en vivo (app minimizada y trabajando, otra pieza); aquí no se gira.
- No los hagas viajar en línea recta ni con otra cuenta: viajan con el **vuelo Weebo** (Juan, 16-dic-2026: «cuando se
  mueven por la pantalla, todos los 4 fantásticos se deben mover con el movimiento weebo»): `AlmaIslaReglas.weebo` y
  `LosCuatroIslaReglas.weebo`, la misma cuenta y las mismas muestras en `.github/los4-isla.js` y la prueba de la app.
- No dejes que el vuelo saque a Los 4 por encima de la isla (16-dic-2026: al entrar a la isla grande del iPad, de 18 pt de
  alto, el resorte se pasaba hasta 16 pt y se salían ~100 ms por arriba): el vuelo lleva **techo** (`techo(ap)`: el borde de
  arriba de la isla más `LOS4.techo`, 5 pt) y se frena contra él sin tope duro en `techo_suave` (6 pt; `bajoTecho`). No lo
  quites ni lo cambies por un resorte más duro solo en un aparato: es el mismo para todos, también en la app
  (`LosCuatroIslaReglas.techo`). Lo revisa `.github/los4-isla.js` (3d).

## Dónde vive
- `js/alma-isla-reglas.js` (dondeViven, casa, salir, volver, weebo, archivar; LOS4.tamano y LOS4.halo; la Espera viva:
  ESPERA, espera, esperaPlan, esperaCuadros, esperaViva)
- `js/alma-cuatro-colores.js` (los colores en neón: punto, halo y núcleo de cada uno, su borde en claro y el mini universo B)
- `pagar/index.html` (la isla liviana: el tamaño y el halo de LOS4 y la Espera viva)
- `js/alma-isla.js` (sentar, volar con el vuelo Weebo, recibe, la isla virtual de un aviso)
- `alma/inicio.html` (Los 4 en la barra: el puntito de neón con su tamaño y su halo, y la Espera viva)
- `alma/inicio.html` (Pedidos en órbita: terminar, archivarTanda, destello)
- `js/alma-fisica.js` (llevar con lado)
- `.github/los4-isla.js`
- En alma-app (otro repo): LosCuatroIslaReglas.swift (con espera), LosCuatroIsla.swift, SesionesReglas.Rol (los colores),
  OrdenarVista.swift (la casa con la Espera viva) y su prueba LosCuatroIsla
