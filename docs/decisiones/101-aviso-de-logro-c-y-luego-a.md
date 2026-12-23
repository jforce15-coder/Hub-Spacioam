# 101 · El aviso de logro: primero C (el sello) y luego A (arriba)
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
En el banco «Aviso de logro» (registro, Alma App › Cocina) había tres maneras de avisar un Logro nuevo: A · Insignia (una
píldora arriba que se va sola), B · Tarjeta (al centro, con «Seguir») y C · Sello (abajo, con el Nivel de cocina subiendo).
Juan, con su voz:

> «Debería salir C y después pasan algunos segundos y sale en la parte de arriba A. Desbloqueaste… O sea, tenemos que usar
> ambos. Similar a como pasa en los videojuegos: cuando se desbloquea algo, primero sale en pantalla y después aparece en la
> parte de arriba una información. Así tiene que ser aquí también. Entonces sería C y luego A.»

El mismo día se ordenaron los avisos (Decisión 099): una ventanita a la vez, nada que tape y nunca una tras otra.

## Decisión
- **La manera de fábrica es `sello-insignia`** (js/sa-logros.js, la única pieza del aviso de los Logros del Núcleo común):
  1. **C · el sello** sube desde abajo con el ícono, el logro y la barra del Nivel avanzando desde los puntos de antes.
     Se va solo a los 4,5 s (o al tocarlo).
  2. **Pasan unos segundos sin nada** (1,8 s).
  3. **A · arriba**, una sola línea «Desbloqueaste · …». Si el aparato tiene la isla de Alma, va a la isla por su entrada
     de todos (`AlmaIsla.avisar`, js/alma-isla.js). Si no (la Cocina y Jam Studio son páginas sin isla, Safari), es la
     píldora arriba al centro. Se va sola a los 4 s.
- **Nunca una cadena de ventanitas**: los logros que llegan juntos van en UN solo C («y 2 logros más») y UN solo A
  («… · y 2 más»). Nunca hay dos avisos a la vez; los que lleguen mientras tanto esperan a que termine.
- B (la tarjeta al centro) no se usa: tapa y pide un toque. Las maneras sueltas (`insignia`, `tarjeta`, `sello`) siguen en
  `SALogros.configurar` para quien las pida.

## Por qué
Es como en los videojuegos: el logro se celebra un momento en la pantalla y luego queda la constancia arriba, sin
interrumpir lo que estás haciendo. Juntar los logros de una tanda en un solo C y un solo A respeta la Decisión 099: la
pantalla nunca se llena de ventanitas.

## Lo que no se toca
- El dibujo de Alma, de Los 4 y de la isla: el logro solo usa la entrada de la isla.
- Cómo se ganan y se guardan los Logros (apps-script/logros.js, Decisión 086): cada uno se gana y se avisa una sola vez.

## Dónde vive
- `js/sa-logros.js`: SALogros.avisar, siguiente (el lote), arriba (la isla o la píldora) y los tiempos SELLO_MS, PAUSA_MS
  e INSIGNIA_MS.
- La usan `js/alma-cocina-mia.js` (Cocina) y `js/jam-oficio.js` (Jam Studio).

## Cómo se cuida
`.github/logro-aviso.js` corre la pieza con un documento y un reloj de mentira: primero C, luego unos segundos sin nada,
luego A; tres logros juntos dan un solo C y un solo A; nunca dos a la vez; con la isla, A va a la isla.
