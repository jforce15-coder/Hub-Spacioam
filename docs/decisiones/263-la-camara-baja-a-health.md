# 263 · La cámara baja del inicio a Health: un solo escenario, con Health y Body en el menú de abajo
**Estado:** vigente
**Fecha:** 31-dic-2026 · **Quién decidió:** Juan (qué: la cámara baja, Health y Body juntos en el menú, y la A · Baja recta del banco «Cámara baja a Health») · Claude (técnica: cómo)

## Contexto
Health se abría encima del inicio y Body encima de Health: dos hojas, con un corte en cada paso. Juan: «El cuadro que dibujamos para Alma
es nuestro escenario… hacer un zoom down hacia abajo y se va a ver Health… Esas transiciones tienen que ser seamless, como with ease».
En el banco eligió la A: baja derecho, sin retroceder, sin inclinarse y sin acercarse.

## Decisión
- **Una sola línea, s** (0 el inicio, 1 Health, 2 Body). El inicio sube entero, el fondo un poco más lento, y debajo vienen la neblina y la figura.
  Volver es el mismo camino al revés, y cambiar de rumbo a medio camino sigue del mismo lugar y a la misma velocidad.
- **La app pone Health encima de la página**, no detrás: su capa sube desde abajo de la pantalla y termina donde empieza el menú.
- **La página mueve lo suyo** y el menú de verdad se queda quieto: la misma rueda guarda sus íconos y deja Health y Body, con Alma chica
  para volver (su `solo`).
- **No se mandan los cuadros.** La app dice de dónde sale, a dónde va y a qué hora; cada lado resuelve la misma fórmula para esa hora.
- **Health y Body salen en el menú solo si la app avisa `saludEnEscena`.** Sin eso, todo queda como antes.
- **Health es solo de Juan, también en la app.** Health y Body salen y abren solo con su cuenta (`sale()` en `js/alma-tablero.js`), y la app lo
  comprueba por su lado con una sola regla para todas las entradas (`SaludCuentaReglas.swift`). Si la cuenta cambia con Health abierto, se cierra.
- Con «Reducir movimiento», un cruce de 260 ms, sin viaje.

## Body: la misma figura, más cerca (amplía la 247 y no le quita nada)
La 247 pide otra decisión para enseñar el cuerpo fuera de la portada de Health. Juan pidió Health y Body juntos en el menú y eligió la A, y en
ese prototipo Body es la misma figura con la cámara más cerca; la sesión principal lo tomó como decidido (31-dic-2026).
- **Es la misma vista en el mismo lugar**, no otra: de 1 a 2 la cámara se acerca un 22 % hacia la cabeza y los hombros, y la neblina sube hasta los
  datos. Sigue habiendo una sola silueta, una sola figura propia y una sola tapa que cuidar.
- **La figura propia gira** un poco al llegar y vuelve al salir. La silueta del escaneo y la del avatar estándar se giran con el dedo.
- **En las mismas tarjetas**, los signos dan paso a los datos de Mi cuerpo: fuerza, flexibilidad, cardio, metabolismo, edad biológica y VO2 máx.
  Se leen solo si la persona va a Body y se sueltan al salir. «Ver mi cuerpo» abre su pantalla completa.
- **Se mantiene, igual que en la 247:** la figura nunca sale del teléfono ni pasa al Hub, a la página, a registros ni a capturas automáticas;
  se tapa cuando la ventana no está al frente o la pantalla se graba; no tiene compartir. Lo mismo vale para las medidas de las tarjetas.
- **El peso y la masa magra nunca salen en las tarjetas:** junto a la figura no hay «Mostrar».
- **Encuadres neutros:** él siempre con short; ella siempre con short y top; la cámara nunca se acerca a zonas íntimas y los genitales no se modelan.
  Lo decide la app y nunca el archivo de la figura: sin el short y la parte de arriba comprobados, Health enseña solo el busto
  (`CuerpoPropioReglas.cuida` en la foto, `cuerpo-visor.js` en el 3D).
- **Health se cierra con la sesión:** todo cierre (tocado, vencido o hecho en otra pestaña o marco) y abrir el inicio sin sesión se lo dicen a la app por una sola función
  (`avisarApp` en `js/sa-sesion.js`); la app baja Health y suelta la figura, también la que se estaba trayendo.

## Por qué
- El plan primero ponía la escena de la app detrás de una página transparente: había que volver transparente la vista web y que los dos lados
  coincidieran cuadro a cuadro. Con Health encima, los dos nunca comparten una orilla: entre ellos va la neblina, y un cuadro de diferencia no se nota.
- Se mueve cada pieza y no el cuerpo de la página porque, al mover el cuerpo, el menú (que va adentro) se tiene que volver a dibujar y parpadea.

## Lo que no se toca
- La figura y los datos nunca pasan por la página (Decisión 247).
- No le pongas al viaje otro reloj ni otro resorte en un solo lado: la fórmula vive en `js/alma-salud-escena.js` y en `EscenaSaludReglas.swift`
  (alma-app), y las dos se comparan con la misma tabla.
- En Body no se dibuja otra figura ni se cambia hacia dónde se acerca la cámara: la cabeza y los hombros.
- Las medidas del cuerpo no salen de `MiCuerpoVista.swift` y su modelo (alma-app): la portada solo dice dónde van sus tarjetas.
- No quites la salida de siempre: si la app no contesta en 300 ms o el inicio está ocupado, Health abre como antes.

## Dónde vive
- `js/alma-salud-escena.js`
- `js/alma-tablero.js` (la tabla del menú)
- `js/sa-nav.js` (el menú que guarda opciones y el vidrio del día)
- `alma/inicio.html`
- `.github/salud-escena.js`, con su tabla al lado (la misma que en alma-app)
- En alma-app: EscenaSalud y EscenaSaludReglas, con la prueba EscenaSalud; MiCuerpoTarjetas (en MiCuerpoVista) y BodySkillsReglas, con la prueba BodySkills
