# 058 · Los 4 viven en la isla de arriba y sus avisos son de una sola línea (altos solo con imagen o archivo)
**Estado:** vigente
**Fecha:** 14-dic-2026 · **Quién decidió:** Juan (banco pv:1krdDL5LjVvKLqcO7xYyNLGqbqMgpN-hS, «B · Isla anfitriona»); el cómo, Claude (técnica)

## Contexto
Juan, 14-dic-2026: «Necesito que los 4 fantásticos vivan en el espacio que te marqué en rojo. Y esa barrita negra que está
alrededor de la cámara podamos utilizarla en nuestro diseño». En el banco eligió B · Isla anfitriona y la ajustó: «me
gustaría que las notificaciones fueran lo más pequeño posible, o sea, que no fueran tan altas y que solo aparecieran
notificaciones altas cuando mostremos alguna imagen en la notificación o algún archivo».

## Decisión
- En la app, en el iPhone con isla y en el iPad, **Los 4** viven arriba, en la **isla de Alma**; la barra de la app queda con
  la hora sola (el brillo del borde se queda). En Safari, la computadora o un iPhone sin isla siguen en la barra.
- Un aviso es **una sola línea** del alto mínimo de la isla: en el iPhone la isla crece hacia los lados (el nombre a la
  izquierda de la isla de la cámara, lo que pasa a la derecha; nada encima de la cámara); en el iPad cabe en la franja de
  la barra de estado. Solo una imagen (https o data:image) o un archivo con nombre lo hacen alto.
- El alto sale de **una sola función**, `AlmaIslaReglas.forma`; la página nunca pone otro.
- En el iPhone, la app esconde la hora de iOS mientras la isla está crecida (Puente «isla»); en el iPad nunca (cambiaría la
  zona segura y movería la página).
- Tocar el aviso baja la tarjeta debajo de la barra. La franja nativa de arriba deja pasar los toques cortos a la página
  (alma-app, `FranjaReglas.gesto`) y se queda con el deslizar hacia abajo.

## Por qué
Juan lo eligió mirando el banco; el alto mínimo fue su ajuste. Una sola función lo hace imposible de romper sin que falle
`.github/isla-reglas.js`.

## Lo que no se toca
- No le pongas alto a un aviso fuera de `forma` ni hagas alto un aviso de texto largo (se corta con «…»; lo completo va en
  la tarjeta).
- No dibujes texto encima de la isla de la cámara del iPhone: iOS la pinta negra encima de la página.
- No escondas la barra de estado en el iPad.
- No vuelvas a pintar los puntitos de Los 4 en la barra de la app cuando la isla está activa.

## Dónde vive
- `js/alma-isla-reglas.js`
- `js/alma-isla.js`
- `alma/inicio.html` (barraPintar)
- `.github/isla-reglas.js`
