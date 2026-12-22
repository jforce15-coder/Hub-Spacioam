# 155 · La isla con señal y batería: en el inicio del iPhone la isla se ensancha y las muestra adentro, sin la hora
**Estado:** vigente
**Fecha:** 22-dic-2026 (lo eligió Juan el 18-dic-2026) · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
En el inicio del iPhone con Dynamic Island, Los 4 van en fila a la derecha de la isla (Decisiones 077 y 087) y pasan por
donde iOS pone la señal y la batería: la app esconde la barra de estado y Juan se quedaba sin batería ni señal. En el banco
de prueba «¿Cómo van la batería y la señal?» Juan eligió **«A · Isla ancha: todo adentro, en blanco»** (issue #1989).

## Decisión
- La isla del inicio se ensancha un poco y adentro de lo negro muestra, en blanco, la **señal** (3 barritas) a la izquierda
  de la cámara y la **pila con su número** a la derecha, sin la hora. Los 4 se corren a la derecha de la isla ancha.
- La **señal** es la calidad de la conexión de la app, no las barras del operador: iOS no se las da a ninguna app. Una sola
  regla, `AlmaIslaReglas.senalNivel` (0 sin internet · 1 con cortes en el último minuto o datos limitados · 2 recién cambió de
  red · 3 buena), con los mismos números en alma-app (`Alma/IslaAparatoReglas.swift`).
- Todo sale de `AlmaIslaReglas.aparatoAncho` (la forma ancha), `aparatoSeVe` (cuándo se ve) y `horaVisible` (con la isla
  ancha, la hora de iOS se esconde). `js/alma-isla.js` solo la pinta; la app manda los datos con `AlmaIsla.aparato`.
- Lo cuida `node .github/isla-reglas.js` (sección 12).

Lo técnico que eligió Claude (pedido por Alma; cambiable, ninguno cambia lo que Juan eligió):
- Señal a la izquierda, pila con número a la derecha, como iOS: se lee de un vistazo y la isla queda pareja.
- Pila baja (20 % o menos) en rojo y cargando en verde con su rayito, los colores de siempre de Apple.
- El número va en blanco sobre lo negro y en negro sobre el relleno: se lee siempre.
- Si Los 4 no caben a la derecha de la pila, la pila se pasa a la izquierda junto a la señal: nunca se esconden Los 4 por ella.
- Solo el iPhone con Dynamic Island de pie y en el inicio. Muesca, iPad y navegador quedan como antes. Sin datos de la app
  (aún no llegan, o es Safari) nada cambia: la página nunca dibuja una pila vacía.
- Con el texto de un aviso, una pantalla de la app encima (tapada) o la isla grande de «adentro», la señal y la pila se
  esconden al instante (Decisión 142) y vuelven al recogerse.

## Lo que falta (siguiente microproyecto)
Las otras pantallas (el chat y toda página fuera del inicio): la hora a la izquierda, la pila a la derecha y la señal como
indicador chico, con un aviso corto si baja. Va en su propio PR.
