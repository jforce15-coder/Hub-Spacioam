# 269 · El menú de navegación es una rueda: gira igual de grande y solo crece la lupa con su ícono
**Estado:** vigente
**Fecha:** 31-dic-2026 · **Quién decidió:** Juan (la rueda, la perilla, el salto, la lupa y qué crece) · Claude (técnica: cómo se toca, acostado, y sin sonido)

## Contexto
El menú de abajo era una fila que se arrastraba: en un iPhone de 390, con la Cámara elegida, se veían cuatro opciones de trece y no se sentía cuál pasaba. Juan
pidió una rueda como la de la hora del iPhone, de lado, y la afinó en dos rondas de prototipos. Ronda 1: de la A, los íconos que «van
saltando y van tomando el escenario»; de la C, la perilla; de la B, el escenario como una lupa que hace zoom. Ronda 2, la que manda:
«Me gusta la de crece al tocarla, pero la perilla se mantiene igual. Lo único que crece debería ser la lupa, con el ícono. Todo lo
demás permanece del mismo tamaño».

## Decisión
- **Una forma de SAMenu, no otro menú:** `SAMenu.crear(marco, { rueda: true })` (función `rueda` de js/sa-nav.js), en los dos menús de
  navegación, el inicio y el Tablero. Ajustes y el Centro de mando siguen con la píldora. Mismos botones, misma tabla, mismo orden (047).
- **Solo crece la lupa, con su ícono**, desde el primer toque. La perilla, los demás íconos y el nombre no cambian de tamaño ni de
  lugar. Vuelve 0,9 s después de quedar quieta, al abrir, con Escape o al tocar fuera.
- **En una pantalla baja la lupa crece hasta donde cabe:** se queda a unos 8 px del nombre de los botones de Alma, sin mover nada más. En
  375 × 667 pasa de 56 a 68 px; en 390 × 844 y más grandes crece entera (56 a 88).
- **Girar solo resalta.** Va pegada al dedo; con impulso sigue, frena y queda justo en una opción. Tocarla mientras gira la para.
- **Gira con el dedo desde cualquier parte** (1-ene-2027): en un teléfono el dedo nace del botón que toca; cuando la rueda lo toma, el botón
  avisa que lo perdió (`lostpointercapture`) y eso **no es soltar**. Solo cuenta el aviso de la rueda misma. Y un pulgar que arranca en
  diagonal desde la lupa gira en cuanto va de lado; hacia arriba sigue siendo de la Cámara (Moments, 064).
- **Tocar un ícono lo abre**, también uno de los lados: viene a la lupa y se abre, de un solo toque (082). Un toque entre dos cuenta para
  el más cercano: ninguno muere. En el prototipo el de los lados venía sin abrirse; aquí manda lo que Juan ya había decidido en la 082.
- **Acostado** la misma rueda va de pie en la orilla izquierda, entre el Centro de mando y el piso, y al quedar quieta se abre la elegida
  (082). El nombre sale en una pastilla debajo de la lupa mientras se usa.
- **Con más de seis opciones da vueltas sin fin; con seis o menos tiene topes.** `solo(botones, deja, vuelve)` deja solo unas (Health y Body).
- **Se siente, no suena:** un tic por opción que cruza el centro y un golpe firme al elegir. La app lo da por el puente «tactil» si lo
  avisa en su estado (`html[data-tactil]`); una app de antes recibe los golpes de la isla (069), que ya conoce.
- **El vidrio es el de la fase** (035) y la lupa, `--vid-lupa`, opaca: crece por fuera de la perilla y lo de atrás no se le mete.
- **Todas las opciones siguen siendo botones** para el teclado y el lector de pantalla, también las que no se ven en ese momento.

## Por qué
Con la rueda siempre hay opciones a los dos lados y la elegida se lee grande sin quitarle lugar a la pantalla. Una lupa que crece sola no
mueve lo que el dedo ya iba a tocar.

## Lo que no se toca
- No hagas crecer la perilla, los íconos de los lados ni el nombre.
- No le pongas letra propia al nombre: hereda la del menú.
- No escondas las opciones con visibility o display: quien usa VoiceOver las perdería.
- No agregues sonido al girar: la 158 lo prohíbe y Juan pidió vibración.

## Dónde vive
- `js/sa-nav.js` (rueda, vibra y RU, con sus medidas; el color de la lupa sale de SAVidrio)
- `js/alma-tablero.js` (biArranca, T.menu y las fotos del Giro) · `alma/inicio.html` (.tb-barra y data-tactil)
- `.github/menu-rueda.js` y `.github/menu-unico.js`
