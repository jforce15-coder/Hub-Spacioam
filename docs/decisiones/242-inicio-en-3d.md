# 242 · El inicio en 3D (Motor 3D de Alma): una capa opcional que toca los botones de siempre

**Estado:** vigente
**Fecha:** 29-dic-2026 · **Quién decidió:** Juan (qué y cómo se ve, mirando el banco «Tu Alma en 3D» en Pruebas: abanico A · Del pulgar; luz del mundo A · Amanecer) · Claude (técnica: cómo, y dónde se prende)

## Contexto
El Motor 3D de Alma dibuja mundos por racimos de triángulos (cada pieza con el detalle justo para lo que el ojo distingue). Juan lo probó
primero como mundo abierto (eligió la luz A · Amanecer) y después como su inicio: el cuarto, Alma, los botones y las barras como objetos que
flotan con luz y sombra, con los botones de hablar en abanico donde llega el pulgar. Eligió el abanico A · Del pulgar.

## Decisión
- **Se prende en Ajustes › Tú › «Inicio en 3D»**, apagado de fábrica y guardado en ese aparato. Apagado no se baja nada: las mallas
  (`js/alma-inicio3d-mundo.js`, ~800 KB) llegan solo al prenderlo, así el inicio de siempre no espera.
- **Es una capa encima del inicio de siempre** (`js/alma-inicio3d.js`). Cada pieza toca su botón de siempre y no copia ningún camino:
  Llamar y Alma → `SANav.alma`, Escribir → `SANav.expandida.escribir`, En silencio → `SANav.silencio`, Conferencia → `#b-conf`,
  Centro de mando → `#tb-b-pend`, Tablero → `#tb-b-tablero`, Archivos, Notas y Ajustes → `#b-arch`, `#b-notas`, `#b-ajustes`, y las apps
  del menú → sus botones de `#tb-apps`.
- **Al tocar algo, la capa se aparta** y vuelve sola cuando todo se cerró (sin paneles, velos, llamada ni chat encima). En silencio no abre
  nada: la capa se queda.
- **Abanico A · Del pulgar**, mano derecha: la llamada, la más grande, en lo más cómodo del pulgar; luego Escribir; En silencio y
  Conferencia, chicos. En horizontal el abanico sale de la esquina de abajo a la derecha y el menú va a la izquierda.
- **La luz sigue la hora de Alma** (`SAVidrio.fase`, la única que la decide): amanecer (cálida, la que Juan eligió), día, atardecer y noche.
- **La física, el evento del choque y el sonido son los del motor propio** (Decisión 244) el día que algo choque aquí; este archivo solo dibuja.
- **La roca es la oficial** (`assets/alma/guia/roca.svg`, de `tools/roca-generar.js`).
- **Un solo bucle**, que se duerme con la pantalla oculta o la capa apartada; en ahorro o con «reducir movimiento» queda quieto y se para en
  cuanto todo llegó. Si el aparato va lento, baja la resolución sola. Sin WebGL 2, en Kindle o con `?vidrio=basico`, la fila no sale.

## Por qué
Juan lo eligió mirando. Como capa opcional que toca los botones de siempre, el inicio sigue siendo uno solo: lo que cambie en un botón
cambia también en 3D, y apagarlo devuelve el inicio de siempre sin tocar nada más.

## Lo que no se toca
- No copies aquí lo que hace un botón: llama al de siempre (o a `SANav`).
- No cargues `js/alma-inicio3d-mundo.js` con el modo apagado.
- No le pongas `role=dialog` a la capa (guardaría a Alma en su esquina).

## Dónde vive
- `js/alma-inicio3d.js`
- `js/alma-inicio3d-mundo.js`
- `alma/inicio.html`

## Lo que sigue
- La mano izquierda (el banco ya la tiene) y los avisos de la isla dentro del cuarto.
