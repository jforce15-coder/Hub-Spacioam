# 064 · En la Barra del inicio la elegida va al centro, al empezar es la Cámara y mantenerla abre Moments
**Estado:** vigente
**Fecha:** 16-dic-2026 · **Quién decidió:** Juan (la elegida al centro, la Cámara primero y el gesto que abre Moments con el
Morph); «presión fuerte» = mantener medio segundo y los números del gesto, Claude (técnica)

## Contexto
Juan, 16-dic-2026 (Moments v3, T8 de specs/2026-12-16-moments-v3): «En el menú de inicio, la opción seleccionada tiene que
estar centrada justo en el centro del menú, y al inicio el botón seleccionado en el centro es la cámara. Presión fuerte en ese
botón abre Moments; swipe para arriba presionando el botón también abre Moments, con transición Morph: el botón del menú se
convierte en el obturador.»

Hasta hoy la Barra del inicio empezaba con el Tablero elegido (sel: 0), la elegida quedaba donde le tocaba en la fila y, si
no cabía, el menú se deslizaba como una lista. Los iPhone de ahora no dan la fuerza del dedo a la página (solo los que tenían
3D Touch, del 6s al XS).

## Decisión
- **La elegida al centro**: SAMenu gana la opción `centrada` (js/sa-nav.js). La fila se traslada con el resorte calmado
  hasta dejar a la elegida justo al centro del marco; lo que cae fuera se corta en la orilla del vidrio y se desvanece al
  llegar. Nunca se desliza como lista: arrastrar de lado lleva la fila con el dedo y elige la que pasa por el centro (al
  soltar se abre, como antes). Con «reducir movimiento», en su lugar. **Solo la Barra del inicio** la usa.
- **La Cámara queda justo debajo del obturador: centro de la pantalla, no del marco (Juan, 16-dic-2026)**: «el botón de la
  cámara del menú de navegación debe estar justo debajo del botón del obturador para que el efecto sea más fluido». En la
  fila, la meta de la elegida es el centro de la PANTALLA medido en el marco (`centroPantalla` → `M.mid`), el mismo x que el
  obturador de Moments. Las demás se cortan en la orilla del vidrio, pero la elegida nunca: si el marco no llega tan lejos
  (pocas opciones en una pantalla ancha), queda lo más cerca que cabe entera (`metaDe`). Al mantener, la carga crece desde el centro del botón (su
  `transformOrigin`), así que `desde.x` es ese centro (195 a 390 de ancho). Acostado (la columna; el obturador va a la
  derecha), sigue el centro del marco.
- **La Cámara primero**: al montar, en una app que sabe abrir la Cámara, la elegida es la Cámara (`biSelInicio`); si no, el
  Tablero. Si la Cámara aparece después (la app avisa `camara` en su estado) y nadie ha tocado el menú, pasa a ser la
  elegida (`biCamaraPrimero`). El orden de la tabla no cambia (Decisión 047): solo cuál está elegida.
- **Moments desde el menú**: sobre la Cámara, mantener 500 ms sin moverse (la «presión fuerte»; con fuerza del dedo, apretar
  fuerte también) o deslizar hacia arriba 24 px sosteniendo → la página manda a la app
  `{ accion: "camara", tipo: "moments", desde: { x, y, r, w, h } }`: el botón en puntos de la pantalla (x, y su centro;
  w, h su tamaño; r el radio de sus esquinas). La app abre Moments y hace el Morph: el botón se convierte en el obturador
  (la parte de la app, en alma-app). El golpecito lo da la app al recibirlo. Mientras se mantiene, el botón crece un poco
  (la carga) y al abrir se hunde.
- **El toque no cambia**: un toque en la Cámara manda `{ accion: "camara" }` como siempre (la Cámara, que ya abre en
  Moments). Una app de antes ignora `tipo` y `desde` y abre la Cámara.

## Por qué
La elegida al centro es la forma del selector de modos de la cámara del iPhone: el pulgar siempre sabe dónde está. La
Cámara primero porque Moments es lo que Juan quiere a mano al abrir. Mantener es la única «presión fuerte» que todos los
iPhone de ahora le dan a la página; deslizar hacia arriba no choca con deslizar de lado, que sigue siendo elegir.

- **Nota (31-dic-2026):** la Barra del inicio es una rueda (Decisión 269 (docs/decisiones/269-el-menu-es-una-rueda.md)). Lo de aquí sigue: la elegida al centro de la pantalla,
  la Cámara primero y Moments al mantenerla o deslizarla hacia afuera (hacia arriba de pie, a la derecha acostado).

## Lo que no se toca
- No cambies el orden de la tabla del menú (APPS y ORDEN_MENU, Decisión 047) para dejar a la Cámara al centro: se centra
  trasladando la fila.
- No vuelvas a centrar la elegida de la Barra en el centro del marco (`M.lf / 2`): en la fila va al centro de la pantalla,
  justo debajo del obturador.
- No pongas `centrada` en el menú del Tablero ni en el del Centro de mando.
- No hagas que deslizar de arriba abajo sobre la Barra del inicio sea del menú (SAMenu lo deja a los botones): así se abre
  Moments.
- No quites `desde` del mensaje ni cambies sus nombres: la app hace el Morph con él.
- No hagas que el toque abra Moments por su cuenta ni que mantener abra además la Cámara normal (la guarda de 900 ms en
  el toque).

## Dónde vive
- `js/sa-nav.js` (SAMenu con rueda: true; antes, la opción centrada de la píldora)
- `js/alma-tablero.js` (biSelInicio, biCamaraPrimero, biMoments, biArranca)
- `.github/menu-unico.js` (paso 7 y su parte con navegador)
