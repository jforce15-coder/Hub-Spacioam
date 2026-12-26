# 157 · La isla con señal y batería: en el inicio del iPhone la isla se ensancha y las muestra adentro, sin la hora
**Estado:** reemplazada por 211
**Fecha:** 25-dic-2026 (lo eligió Juan el 18-dic-2026) · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
En el inicio del iPhone con Dynamic Island, Los 4 van en fila a la derecha de la isla (Decisiones 077 y 087) y pasan por
donde iOS pone la señal y la batería: la app esconde la barra de estado y Juan se quedaba sin batería ni señal. En el banco
de prueba «¿Cómo van la batería y la señal?» Juan eligió **«A · Isla ancha: todo adentro, en blanco»** (issue #1989).

## Decisión
- La isla del inicio se ensancha un poco y adentro de lo negro muestra, en blanco, la **señal** (3 barritas) a la izquierda
  de la cámara y la **pila con su número** a la derecha, sin la hora. Los 4 se corren a la derecha de la isla ancha.
- La **señal** es la calidad de la conexión de la app, no las barras del operador: iOS no se las da a ninguna app. Una sola
  regla, en alma-app: `IslaAparatoReglas.senalNivel` (0 sin internet · 1 con cortes de la voz en el último minuto o en modo de
  datos bajos · 2 recién volvió el internet, hasta que está estable: los mismos 20 s de la voz de respaldo,
  `RespaldoReglas.estable` · 3 buena). Los datos del celular solos no bajan la señal. La página recibe el nivel y lo pinta.
- La forma sale de `AlmaIslaReglas.aparatoAncho` (la forma ancha), `aparatoSeVe` (cuándo se ve) y `horaVisible` (con la isla
  ancha, la hora de iOS se esconde, también entre un aviso y otro: no parpadea). `js/alma-isla.js` solo la pinta; la app manda los datos con `AlmaIsla.aparato`.
- Lo cuida `node .github/isla-reglas.js` (sección 14).

Lo técnico que eligió Claude (pedido por Alma; cambiable, ninguno cambia lo que Juan eligió):
- Señal a la izquierda, pila con número a la derecha, como iOS: se lee de un vistazo y la isla queda pareja.
- Pila baja (20 % o menos) en rojo y cargando en verde con su rayito, los colores de siempre de Apple.
- El número va en blanco sobre lo negro y en negro sobre el relleno: se lee siempre.
- Si Los 4 no caben a la derecha de la pila, la pila se pasa a la izquierda junto a la señal: nunca se esconden Los 4 por ella.
- Con algo en el **número de la isla** (`198-los-4-primero.md`), si el número no cabe a la derecha de Los 4 (iPhone de 393 puntos) la pila
  también pasa junto a la señal, y vuelve a la derecha cuando se resuelve.
- Solo el iPhone con Dynamic Island de pie y en el inicio. Muesca, iPad y navegador quedan como antes. Sin datos de la app
  (aún no llegan, o es Safari) nada cambia: la página nunca dibuja una pila vacía.
- Con el texto de un aviso, una pantalla de la app encima (tapada) o la isla grande de «adentro», la señal y la pila se
  esconden al instante (Decisión 142) y vuelven al recogerse. Con Alma escuchando (la llamada minimizada, Decisión 059) la
  isla es la suya (la roca y el pulso): no caben dos cosas a cada lado de la cámara, así que la señal y la pila vuelven al
  colgar. Si hace falta verlas en una llamada, es otra decisión.

## Por qué
- Juan lo eligió mirando el banco (A). Con Los 4 en la fila la barra de estado de iOS tiene que esconderse, así que la única
  forma de tener la batería y la señal a la vista en el inicio es dibujarlas nosotros, dentro de la isla.
- Una sola regla para la forma y otra para la señal (la misma en el Hub y en la app): nadie calcula el ancho ni el nivel a mano.

## Lo que no se toca
- La medida de Los 4 en la fila (SEMAFORO, Decisión 087) y que nunca se escondan por la batería.
- O Los 4 o el texto (Decisión 142): con el texto de un aviso, la señal y la pila tampoco se ven.
- Muesca, iPad, navegador y Safari: igual que antes.

## Dónde vive
- `js/alma-isla-reglas.js`: APARATO, aparatoDatos, aparatoAncho, aparatoSeVe, aparatoDice, bateriaColor y horaVisible.
- `js/alma-isla.js`: anchaAhora, aparatoPintar y AlmaIsla.aparato; su prueba, `.github/isla-reglas.js` (sección 14).
- En alma-app: Alma/IslaAparatoReglas.swift (la regla de la señal), Alma/IslaAparato.swift, Alma/Senal.swift y
  Alma/Puente.swift (case «isla», aparato: "?"), con su prueba Pruebas/IslaAparato/main.swift (paso «Probar la isla con
  batería y señal» en testflight.yml).

## Consecuencias
- La app vigila la batería mientras vive (el Modo calle ya no la apaga al salir).
- La página pide los datos al cargar, al volver del caché, al volver a la pantalla y al volver al inicio vivo; la app los
  manda también al volver al frente.

## Lo que falta (siguiente microproyecto)
Las otras pantallas (el chat y toda página fuera del inicio): la hora a la izquierda, la pila a la derecha y la señal como
indicador chico, con un aviso corto si baja. Va en su propio PR.
