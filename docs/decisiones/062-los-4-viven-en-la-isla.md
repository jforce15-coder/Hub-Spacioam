# 062 · Los 4 viven en la isla: salen de ella a trabajar, descansan en ella y ahí reciben lo que se archiva
**Estado:** vigente
**Fecha:** 15-dic-2026 · **Quién decidió:** Juan (las dos reglas, por mensaje); el cómo, Claude (técnica)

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
- **Su casa** (`casa`): descansando se ven, chiquitos y disponibles (iPhone: en la oreja, entre la hora y la isla; iPad y
  virtual: dos a cada lado). Ya no se esconden tenues adentro de la isla: solo entran con un aviso.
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

## Dónde vive
- `js/alma-isla-reglas.js` (dondeViven, casa, salir, volver, archivar)
- `js/alma-isla.js` (sentar, recibe, la isla virtual de un aviso)
- `alma/inicio.html` (Pedidos en órbita: terminar, archivarTanda, destello)
- `js/alma-fisica.js` (llevar con lado)
- `.github/los4-isla.js`
- En alma-app (otro repo): LosCuatroIslaReglas.swift, LosCuatroIsla.swift y su prueba LosCuatroIsla
