# 077 · Los 4 grandes y a la vista, adentro de la isla (la fila de Los 4)
**Estado:** vigente
**Enmienda:** el tamaño, el lugar y el dibujo de la fila los manda ahora la Decisión 087 (17-dic-2026)
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan

## Contexto
En el iPad, la isla simulada era una barrita de 64 × 18 en la barra de estado y Los 4 descansaban afuera, junto a ella, como
puntitos de unos 8 px. Cada minuto cambiaban de lado y, en el lado «debajo», caían justo en el borde de la barra de arriba
del inicio, encima de su brillo de colores (desenfocado): se perdían «detrás» de la barra. En el iPhone pasaba lo mismo en la
oreja de la isla. Con un pedido real en marcha, Juan no los veía.

## Decisión
Juan, 17-dic-2026, tal cual: «Creamos una Island Bar, pero no se mira porque el fondo se mira borroso. Y los Cuatro
Fantásticos me los estás poniendo atrás de la barra de navegación… ponlos encima de la barra de navegación, pero no me los
pongas en un lugar donde no estén visibles. Lo ideal sería corregir que la Island Bar ya no se vea borrosa y ponerlos en la
Island Bar.» Y el mismo día: «tienen que ser un poco más grandes… apenas si se miran», «siempre tienen que estar visibles y
al hacer clic en ellos debería llevarnos a la pantalla donde [está] lo que están trabajando».
- **La fila de Los 4**: en el inicio, con Los 4 a la vista, la isla es una forma negra sólida que los lleva adentro, en fila,
  de `AlmaIslaReglas.FILA4.cara` (iPhone 22 pt, iPad 28 pt; dentro del rango 20–24 y 26–30), cada uno con su estado en una línea
  corta debajo (`estadoCorto`: «40 %», «libre», «duerme», «te toca»…). En el iPhone con Dynamic Island cuelga de la isla (la
  fila va debajo de la cámara); en el iPad y la simulada, adentro desde arriba. Una sola función: `AlmaIslaReglas.fila`.
- Lo negro no lleva vidrio ni desenfoque y el dibujo de cada uno no se escala con `transform`: se pinta nítido a su tamaño.
- La barra de arriba del inicio baja lo que la fila ocupa (`bandaFila`, con `FILA4.bajo` de aire: su brillo no llega a lo
  negro). Nada queda encima ni debajo de Los 4.
- **Una sola capa**: `AlmaIslaReglas.CAPA.los4`, por encima de toda barra de la página.
- Si en ese ancho no cabe, `fila()` da null y Los 4 se quedan en la barra de arriba, a la vista.
- Tocar a Los 4 (sin aviso) abre sus pestañas, «Sesiones de los 4»; con un aviso, la tarjeta de siempre.
- Lo revisa `.github/los4-fila.js`.
- **Tamaño medio** (Juan, 17-dic-2026, tras verlos a 34/42 pt: «ahora hiciste los cuatro fantásticos demasiado grandes. Los
  necesito un poco más grandes de lo que estaban, pero no tanto»): 22 pt en el iPhone y 28 pt en el iPad. El check exige un
  rango, no solo un mínimo.

## Por qué
Ocho píxeles junto a una barra que brilla no se ven. Una cara de 22 a 28 pt sobre negro se reconoce de un vistazo y su estado
se lee sin abrir nada.

## Lo que no se toca
- No vuelvas a poner a Los 4 afuera de la isla del inicio, ni a sacar `FILA4.cara` de su rango (ni puntitos ni enormes), ni a darles un z-index suelto.
- Los lados de la Decisión 062 (izquierda, derecha, debajo) siguen para donde no hay fila (la Sala, la isla virtual).

## Dónde vive
- `js/alma-isla-reglas.js` (FILA4, CAPA, fila, bandaFila, estadoCorto)
- `js/alma-isla.js` (la capa con nombre, reposoForma, sentar con la fila, marcar con bandaFila, tocar abre las Sesiones)
- `alma/inicio.html` (html.isla-libre baja la barra de arriba) · `.github/los4-fila.js` (la revisión)

## Enmienda (17-dic-2026, Decisión 087)
Juan pidió el tamaño de los botones de ventana de Apple y que vayan al lado de la isla, no debajo: la fila ahora mide
12 pt con 8 pt entre uno y otro en el iPhone y en el iPad (`AlmaIslaReglas.SEMAFORO`), va al lado de la isla (afuera de lo
negro, a su derecha, con su mismo centro vertical), cada uno con su mini universo de partículas de siempre (nítido y
encendido; no un círculo: Juan, 17-dic-2026), sin texto, y la isla
plegada mide la barra de estado. El rango 20–24 / 26–30 y
la línea de estado de arriba quedan sin efecto. Ver [087](087-los-4-del-tamano-de-los-semaforos.md).
