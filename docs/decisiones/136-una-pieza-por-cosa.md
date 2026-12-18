# 136 · Una pieza por cosa: Los 4 se dibujan con una sola pieza en todas las pantallas y la roca entra a la escala común
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (el pedido); el cómo, Claude (técnica)

## Contexto
Juan, 18-dic-2026: «Los mismos Cuatro Fantásticos que vamos a ver en el navegador son los mismos que vamos a ver en el
área de fotos, en el Island Bar, en la sección de pendientes. Tenemos que tener exactamente los mismos en todas las
pantallas. Cada uno va a tener su propia personalidad, sus propias características, su propio color, pero necesitamos
unificar diseño. Empecemos a unificar esos botones y esas cosas importantes: el botón de record, el de send, Los 4, la
roca de Alma». El dibujo aprobado de Los 4 (la chispa, el mini universo B, Decisión 062) ya existía, pero muchas pantallas
pintaban su propio punto de color: las tarjetas de Sesiones (`alma/los4.html`), la Base de Los 4, la píldora de la esfera
de encargo, la estrella y el brillo del Coordinador y la marca de «trabajando» del Mapa; en la app, los puntos de la
Actividad en vivo, el punto que late de Sesiones y del Mapa, y el botón «Los 4» del navegador con un ícono de destellos.

## Decisión
- **Una fuente:** `ds/tokens/piezas.json` lleva Los 4 (colores en neón, borde en claro y mini universo, los mismos números
  de siempre), la **escala común** (pequeño 16, mediano 24, grande 44, la píldora de 36 de alto y 44 de toque), los
  **estados de la pieza de Los 4** (descansa, en cola, trabaja, te toca, listo, trabado) y la **escala de la roca** (cada uso
  es un tamaño de `ds/tokens/roca.json`: pequeño = chat 38; mediano = bandeja 46 y botón 74; grande = llamada 180).
  `tools/piezas-generar.js` escribe el bloque PIEZAS de `js/alma-cuatro-colores.js` y `js/sa-nav.js` y
  `Alma/Piezas/PiezasTokens.swift` de la app; nunca se editan a mano.
- **Una pieza por lado:** en la web, `SAPiezas.los4(rol, { tam, estado, claro })` (en `js/alma-cuatro-colores.js`, que es
  liviano y lo cargan también Pagar y la Base de Los 4, que no cargan sa-nav) y `SAPiezas.roca(el, { tam })` (en sa-nav, la
  misma piedra de `SANav.roca`). `AlmaCuatroColores` es el mismo objeto (`SAPiezas.colores`). En la app, `PiezaLos4`
  (`Alma/Piezas/PiezaLos4.swift`: la misma `LosCuatroIsla.punto` con el aro de su estado), `PildoraLos4` (los 4 en pequeño
  más «Los 4»: el botón del navegador) y `RocaAlma.tam(...)`.
- **En cola no es parado:** la pieza en cola se ve más chica, tenue y con su aro punteado de su color, para que el rediseño
  de Progreso pueda separar lo que trabaja de lo que espera turno (Juan, 18-dic-2026: «pareciera que hay muchas paradas,
  pero seguramente muchas de esas que están paradas es porque están en cola»).
- **Variante aceptada (lista cerrada):** solo el organigrama de Tu equipo (`js/alma-organigrama.js`): Los 4 son un planeta
  del mapa de esferas (Decisión 053), no la pieza.

## Por qué
Juan lo pidió con esas palabras. Una función por lado hace que una pantalla nueva no pueda inventar otro punto: lo revisan
`.github/piezas.js` (Hub: la fuente, la escala, los 6 estados con un DOM de mentira, la lista cerrada y la detección de
copias con dobles; absorbe el paso 6 de `.github/los4-isla.js`) y, en la app, `python3 .github/revisar-local.py --piezas`
(`piezas_unicas`) y el paso «Probar las piezas» de testflight.yml.

## Lo que no se toca
- No cambies el dibujo de Los 4 ni de la roca: la pieza envuelve la chispa y `SANav.roca` / `RocaAlma`; solo cambia el
  tamaño, el lugar y el estado.
- No pintes a Los 4 con un `Circle().fill(...)` ni un `border-radius: 50%` con su color: usa la pieza.
- No agregues una variante a la lista cerrada sin una decisión de Juan.
- No escribas un número de la escala ni del estado a mano: cámbialo en `piezas.json` y corre el generador.
- El movimiento de la pieza es el del navegador (las animaciones de la chispa, con su fase del reloj de pared para que una
  pantalla que se repinta no salte) y, en la app, el reloj de quien la dibuja; con reducir movimiento, quieta.

## Dónde vive
- `tools/piezas-generar.js` (desde ds/tokens/piezas.json), `.github/piezas.js`
- `js/alma-cuatro-colores.js` (SAPiezas.los4), `js/sa-nav.js` (SAPiezas.roca)
En alma-app: PiezasTokens, PiezasReglas y PiezaLos4 (carpeta Alma/Piezas) y su prueba «Probar las piezas».
