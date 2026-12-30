# 242 · El inicio en 3D: un cuarto, las barras de gel y la misma Alma con volumen; cada pieza toca su botón de siempre

**Estado:** vigente
**Fecha:** 29-dic-2026 · **Quién decidió:** Juan (qué y cómo se ve, mirando el banco «Tu Alma en 3D» en Pruebas: abanico A · Del pulgar; luz del mundo A · Amanecer) · Claude (técnica: cómo, y dónde se prende)

## Contexto
El Motor 3D de Alma dibuja mundos por racimos de triángulos (cada pieza con el detalle justo para lo que el ojo distingue). Juan lo probó
primero como mundo abierto (eligió la luz A · Amanecer) y después como su inicio: el cuarto, Alma, los botones y las barras como objetos que
flotan con luz y sombra, con los botones de hablar en abanico donde llega el pulgar. Eligió el abanico A · Del pulgar.

El mismo día vio el prototipo del motor propio (Decisión 244) y pidió pasar el inicio a ese aspecto: «el siguiente paso es la pantalla de
inicio de Alma. Tiene que convertirse en una versión similar a la del render… el menú de navegación en la parte de abajo, el menú de
arriba, y deben estar todos esos ítems flotando en los espacios designados». Del material: que las barras y los botones de llamar, silencio
y chat sean de una goma suave y esmerilada, como los juguetes que se aprietan. Y de Alma: «solo va a ser una en la pantalla de inicio como
lo tenemos actualmente… va a seguir comportándose igual, con hacer los movimientos, con el sleep mode… todo igual, solo que ahora es en 3D».

## Decisión
- **Se prende en Ajustes › Tú › «Inicio en 3D»**, apagado de fábrica y guardado en ese aparato. Apagado no se baja nada. Prendido baja solo
  dos archivos del motor propio: el dibujante (`js/alma-motor-cubo.js`) y el sonido (`js/alma-motor-sonido.js`).
- **Una sola Alma, la de siempre.** `js/sa-nav.js` la mueve (flotar, respirar, siesta, viajes, gestos, cara, expresiones, giro, arrastre) y
  recibe sus toques. La capa **lee** en cada cuadro la matriz de la roca (`SANav.expandida.piedra()`: lugar, tamaño, giro y aplastado) y su
  brillo (`SANav.expandida.brillo()`), y dibuja ahí mismo su cuerpo de alabastro. No hay una lista de motions ni una copia: el que se invente mañana ya sale.
- **Su cara va tallada**: los trazos de la cara de siempre (`.san-st-spark`: logo, letras que caminan, ojos, accesorios) se copian tal cual
  a un lienzo y el dibujante los hunde en la piedra. Si un día trae algo que no se sabe copiar, la cara de siempre queda a la vista, encima.
- **Lo demás de Alma se ve como siempre, encima**: el halo, el astro (sol o luna), las marcas de las expresiones y lo que ella toma en la
  siesta. Un botón que Alma se lleva es el de siempre; su gemelo de gel se guarda hasta que vuelve a su lugar.
- **La apertura es la de siempre**, sin el cuarto: los botones caen, flotan o se los pelea Alma como hoy, y el cuarto entra una vez, cuando
  ya todos están en su lugar.
- **Dos capas.** El cuarto va debajo de la escena de la roca (z 860) y no recibe toques; encima (z 892), los botones de verdad, con nombre y
  foco, uno por cosa. El fondo sigue siendo de la roca: tocar el vacío empieza lo mismo de siempre. **La siesta no aparta ni pausa la capa.**
- **Gel.** Cada barra es una sola pieza con sus íconos adentro (los del menú de verdad); Llamar, En silencio, Escribir, Conferencia y Centro
  de mando, piezas del mismo gel. Se hunde donde la tocas y se estira. **Un toque corto siempre abre** (hasta 16 px de dedo corrido); **un
  estirón nunca abre**. Al paso de Alma se hunde donde ella lo pisa y al irse tiembla y se levanta (como las barras de siempre, Decisión 132): la
  capa solo la mira. La tinta de adentro la decide la hora: textos a 4,5:1 e íconos a 3:1, en las cinco fases y en las luces de en medio.
- **Cada pieza toca su botón de siempre** y no copia ningún camino: Llamar → `SANav.alma`, Escribir → `SANav.expandida.escribir`, En silencio
  → `SANav.silencio`, Conferencia → `#b-conf`, Centro de mando → `#tb-b-pend`, Tablero → `#tb-b-tablero`, Archivos, Notas y Ajustes →
  `#b-arch`, `#b-notas`, `#b-ajustes`, la hora → la Tarjeta de la hora, y las apps del menú → sus botones de `#tb-apps`.
- **Al tocar algo, la capa se aparta** y vuelve sola cuando todo se cerró (sin paneles, velos, llamada, chat ni Alma expandida encima). En
  silencio no abre nada: la capa se queda. En la llamada, todo es como hoy.
- **Abanico A · Del pulgar**, mano derecha: la llamada, la más grande, en lo más cómodo del pulgar; luego Escribir; En silencio y
  Conferencia, chicos. Se cierra solo hasta que ninguno pisa a Alma. En horizontal sale de la esquina de abajo a la derecha y el menú va a la
  izquierda.
- **La luz y el cielo son los de Alma** (`SAVidrio.fase`, la única que los decide), y el sol del cuarto es el astro de la roca: la luz llega de su lado.
- **El solecito** baja la luz por un rato (Decisión 246).
- **El gel puede sonar** al apretarlo, apagado de fábrica (Ajustes › Tú › «Sonido del gel»), por la puerta única `SANav.sonidoMotor()`.
- **Un solo bucle**, que se duerme con la pantalla oculta o la capa apartada; en ahorro o con «reducir movimiento» el gel no tiembla, todo queda
  quieto y se para en cuanto llegó. Sin WebGL 2, en Kindle o con `?vidrio=basico`, la fila no sale.
- **Siempre nítido** (Juan, 29-dic-2026: «está borroso»): Alma, las letras y los íconos nunca bajan de 2 puntos por punto de pantalla, tampoco en
  ahorro. Ir a 30 cuadros no es ir lento (el aparato lo decide por batería o calor): se prueba una vez con menos puntos y, si no ayuda, se
  devuelven. Lo que cuesta se baja guardando el cuarto dibujado, no quitando puntos. Si ni así alcanza (más de 60 ms por cuadro durante 4
  segundos), vuelve solo el inicio de siempre.
- **La noche tiene luz** (Juan, 29-dic-2026: «la iluminación está totalmente oscura»): luna de un lado, la luz tibia de Alma y el cuarto a la
  vista. El mínimo que tiene que llegar a la pantalla en las cinco horas está en `MINIMO` (.github/inicio3d-navegador.js).

## Por qué
Juan lo eligió mirando. Como capa opcional que toca los botones de siempre, el inicio sigue siendo uno solo: lo que cambie en un botón
cambia también en 3D, y apagarlo devuelve el inicio de siempre sin tocar nada más. Leer a Alma en vez de copiarla es lo que hace que «todo
igual» sea cierto también mañana: hay una sola fuente de sus movimientos.

## Lo que no se toca
- No copies aquí lo que hace un botón: llama al de siempre (o a `SANav`).
- No cargues nada del motor con el modo apagado.
- No muevas a Alma desde la capa, no copies aquí un motion ni su cara y no pongas Almas chicas en el inicio.
- No subas el cuarto por encima de la roca ni le quites sus toques.
- No bajes los puntos para ganar velocidad ni oscurezcas la noche por debajo de `MINIMO`.
- No le pongas `role=dialog` a la capa (guardaría a Alma en su esquina).

## Dónde vive
- `js/alma-inicio3d.js`
- `js/sa-nav.js`
- `js/alma-motor-cubo.js`
- `js/alma-motor-sonido.js`
- `js/alma-inicio3d-mundo.js` (las mallas de la primera versión: ya nadie las baja)
- `alma/inicio.html`
- `.github/inicio3d.js`
- `.github/inicio3d-navegador.js`

## Lo que sigue
- La mano izquierda y los avisos de la isla dentro del cuarto.
- Borrar `js/alma-inicio3d-mundo.js`, cuando Juan diga.
