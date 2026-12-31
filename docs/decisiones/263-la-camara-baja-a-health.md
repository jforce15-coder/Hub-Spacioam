# 263 · La cámara baja del inicio a Health: un solo escenario, con Health y Body en el menú de abajo
**Estado:** vigente
**Fecha:** 31-dic-2026 · **Quién decidió:** Juan (qué: la cámara baja, Health y Body juntos en el menú, y la A · Baja recta del banco «Cámara baja a Health») · Claude (técnica: cómo)

## Contexto
Health se abría encima del inicio y Body encima de Health: dos hojas, con un corte en cada paso. Juan: «El cuadro que dibujamos para Alma
es nuestro escenario… hacer un zoom down hacia abajo y se va a ver Health… Esas transiciones tienen que ser seamless, como with ease».
En el banco eligió la A: baja derecho, sin retroceder, sin inclinarse y sin acercarse.

## Decisión
- **Una sola línea, s** (0 el inicio, 1 Health). El inicio sube entero, el fondo un poco más lento, y debajo vienen la neblina y la figura.
  Volver es el mismo camino al revés, y cambiar de rumbo a medio camino sigue del mismo lugar y a la misma velocidad.
- **La app pone Health encima de la página**, no detrás: su capa sube desde abajo de la pantalla y termina donde empieza el menú.
- **La página mueve lo suyo** y el menú de verdad se queda quieto: la misma píldora guarda sus íconos y deja Health y Body, con Alma chica
  para volver (`SAMenu.solo`).
- **No se mandan los cuadros.** La app dice de dónde sale, a dónde va y a qué hora; cada lado resuelve la misma fórmula para esa hora.
- **Health y Body salen en el menú solo si la app avisa `saludEnEscena`.** Sin eso, todo queda como antes.
- Con «Reducir movimiento», un cruce de 260 ms, sin viaje.

## Por qué
- El plan primero ponía la escena de la app detrás de una página transparente: había que volver transparente la vista web y que los dos lados
  coincidieran cuadro a cuadro. Con Health encima, los dos nunca comparten una orilla: entre ellos va la neblina, y un cuadro de diferencia no se nota.
- Se mueve cada pieza y no el cuerpo de la página porque, al mover el cuerpo, el menú (que va adentro) se tiene que volver a dibujar y parpadea.

## Lo que no se toca
- La figura y los datos nunca pasan por la página (Decisión 247).
- No le pongas al viaje otro reloj ni otro resorte en un solo lado: la fórmula vive en `js/alma-salud-escena.js` y en `EscenaSaludReglas.swift`
  (alma-app), y las dos se comparan con la misma tabla.
- No quites la salida de siempre: si la app no contesta en 300 ms o el inicio está ocupado, Health abre como antes.
- Body con la figura todavía no está decidido (la Decisión 247 deja la silueta solo en la portada de Health): por ahora abre Mi cuerpo.

## Dónde vive
- `js/alma-salud-escena.js`
- `js/alma-tablero.js` (la tabla del menú)
- `js/sa-nav.js` (el menú que guarda opciones y el vidrio del día)
- `alma/inicio.html`
- `.github/salud-escena.js`, con su tabla al lado (la misma que en alma-app)
- En alma-app: EscenaSalud y EscenaSaludReglas, con la prueba EscenaSalud
