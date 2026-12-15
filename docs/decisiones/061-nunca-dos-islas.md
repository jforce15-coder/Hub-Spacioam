# 061 · Nunca dos islas: en el iPhone la isla de la Sala va encima de la de verdad o no va, y la Sala se ve completa desde inicio
**Estado:** vigente
**Enmienda:** la 060, solo dónde va la isla de la Sala de Alma
**Fecha:** 15-dic-2026 · **Quién decidió:** Juan («no se ve bien», las dos islas; y que la Sala se vea a pantalla completa); el cómo, Claude (técnica)

## Contexto
Juan abre la Sala en Chrome del iPhone. Le molestan las barras del navegador (arriba la de estado; abajo la de Chrome con
la dirección) y, en la pantalla, la isla virtual de la Sala (la píldora negra con la roca, Decisión 060) quedaba justo
debajo de la Dynamic Island de verdad: se veían dos islas. Hechos: en el iPhone ningún navegador (todos son WebKit) deja
poner una página a pantalla completa, solo un video; en iPad, Android y la computadora sí. En el iPhone la única forma sin
barras es abrirla desde inicio (Compartir › Agregar a inicio, standalone) o dentro de la app de Alma.

## Decisión
- **Dónde va la isla** sale de una sola función, `AlmaIslaReglas.dondeVaLaIsla({ esIphone, standalone, tieneIsla, acostado })`:
  · **virtual**: iPad y computadora, la de la Decisión 060 (arriba al centro).
  · **sobre-la-real**: iPhone con Dynamic Island (pantallas de 393 × 852, 402 × 874, 420 × 912, 430 × 932 y 440 × 956 pt;
    `tieneIslaReal`), de pie y con la página debajo de la barra de estado (desde inicio con la barra «black-translucent», o
    en la pantalla Sala de la app): la forma negra va EXACTAMENTE encima de la isla de verdad (`aparato`: centrada, 11 pt
    abajo, 126 × 37,33 pt, negro puro, sin borde). Escuchando, es la isla misma (no se ve nada más); con una nota crece
    solo hacia los lados y vuelve: una sola isla que crece (`sobreLaReal`). Desde inicio la hora, la señal y la batería de
    iOS siguen arriba (una página no las puede esconder, la app sí): crece la roca a la izquierda y el punto de «te
    escucho» a la derecha, sin llegar a ellas, y el texto de la nota va en la fila de «En vivo». En la pantalla Sala de la
    app (sin hora) crece con la nota adentro: la roca a la izquierda de la cámara y la nota a su derecha.
  · **fila-superior**: iPhone en una pestaña del navegador, con muesca, sin isla o acostado: no hay píldora; la nota de
    Alma sale en la fila de «En vivo» del escenario, con el estilo de la Sala, y se va sola.
- La isla de la app (`AlmaIsla.estado`) solo se usa en la página de la app que tiene su puente (`messageHandlers.alma`).
- **Pantalla completa**: en iPad, Android y la computadora, el primer toque (no un campo de texto) la pide para la página
  entera y el botón «Completa» entra y sale; al salir de la llamada se sale también. En el iPhone en el navegador sale una
  vez por enlace el aviso «Para verla completa: Compartir › Agregar a inicio», que se va solo.
- **Desde inicio**: metas `apple-mobile-web-app-*` y un manifiesto propio (`sala/manifest.json`, display standalone) **sin
  start_url**, para que se guarde la dirección de ese momento con su `?s=`. Como desde inicio el iPhone guarda sus datos
  aparte de Safari, la dirección propia del escenario lleva `yo=escenario` (nunca el enlace que se comparte) y solo se
  cree estando ya desde inicio.

## Por qué
Dos islas negras una encima de la otra se ven como un error. En el navegador la página empieza debajo de la barra de Chrome
o Safari: ninguna píldora puede quedar pegada a la isla, así que lo honesto es no dibujarla. Desde inicio la página llega
debajo de la hora y puede dibujar justo encima de la isla, que es lo que hace la app con sus avisos (Decisión 058 y 059).

## Lo que no se toca
- No vuelvas a pintar la isla virtual en el iPhone: si `dondeVaLaIsla` no dice «virtual», no hay píldora debajo de la isla.
- No pongas tamaños ni posiciones de la isla a mano: salen de `aparato`, `virtual` y `forma` (lo revisa `.github/isla-reglas.js`).
- No le pongas `start_url` al manifiesto de la Sala: desde inicio abriría siempre una sala nueva y no la de la reunión.
- No pongas `yo=escenario` en el enlace que se comparte (`enlace()`), ni lo creas en una pestaña del navegador.
- No pidas pantalla completa al tocar un campo de texto (en el iPad saca el teclado).

## Dónde vive
- `js/alma-isla-reglas.js` (tieneIslaReal, dondeVaLaIsla, sobreLaReal)
- `sala/index.html` (dondeIsla, islaPintar, filaNota, la pantalla completa y el aviso; las metas de arriba)
- `.github/isla-reglas.js` (sección 9)
