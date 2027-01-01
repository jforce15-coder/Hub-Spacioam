# 270 · Los efectos de Alma: sutiles, en cadena y con su verdad
**Estado:** vigente
**Fecha:** 1-ene-2027 · **Quién decidió:** Juan

## Contexto
El banco «Ocho movimientos nuevos para Alma» traía ocho ideas con tres fuerzas. Juan probó «B · Con todo», la deshizo y eligió
**A · Sutil**. Y dijo cómo: «Every bounce jump and movement should have a chain effect and a recoil. Very subtle but present» ·
«Esas transiciones tienen que ser seamless, como with ease» · «No quiero que choquemos con lo actual».

## Decisión
- Siete de los ocho viven en la pantalla que les toca, cada uno en una sola pieza (ds/movimiento.md, reglas 3 y 15 a 20): el menú que
  nace del «+», la luz que recorre y los puntos vivos (el chat), el filo de metal (Enviar), la onda del Sí (el Centro de mando),
  llega después y la foto que se abre (la Cocina).
- **Cada efecto dice la verdad.** La onda sale cuando el Hub ya recibió el «Sí», no al tocar. Los puntos vivos cambian de forma
  solo con una señal de verdad: preparar la respuesta, oír una Nota de voz o leer un archivo.
- Lo que se mueve arrastra a lo de al lado y retrocede una vez, de 1 a 5 px. Nada rebota dos veces.

## Por qué
- Un efecto que miente («buscando», cuando nadie busca) se nota a la segunda vez y le quita crédito a los demás.
- Un solo reloj y Web Animations: el teléfono no paga nada cuando todo está quieto.

## Lo que se quedó fuera, y por qué
- **Fotos fundidas** (arrastrar una foto sobre otra para juntarlas): ninguna pantalla junta fotos hoy. Sería una función nueva.
- **La línea de antes y después**: no hay ninguna pantalla que compare dos fotos.
- **Los puntos en «busca»**: el Hub no avisa cuándo busca.

## Lo que no se toca
- Nada de esto va encima de Alma en el inicio (Decisión 256) ni cambia el aspecto de Los 4 (Decisión 200): los puntos son grises y planos.
- No pongas «Llega después» en una fila con scroll-snap: el navegador frena contra la tarjeta corrida.
- No muevas la onda antes de la respuesta del Hub.

## Dónde vive
- `ds/movimiento.js` (SAMov.luz, puntos, cadena, lugar y onda), `ds/movimiento.css` y `ds/tokens/motion.css`.
- `js/sa-nav.js` (piezaEnviarCss, chatEscribe y pvDecidir), `js/sa-chat.js`, `js/sa-compositor.js`, `js/alma-cocina-formas.js` y
  `js/alma-cocina-libro.js`.
- Lo revisan `.github/microanimaciones.js` (parte 6, en cada PR) y `.github/efectos-alma-navegador.js` (a mano).
