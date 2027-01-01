# 021 · Lo que se sube a Apps Script va compactado (sin comentarios ni sangría) y el Hub tiene tope de tamaño
**Estado:** vigente
**Fecha:** 8-dic-2026 · **Quién decidió:** Claude (técnica)

## Contexto
Desde las 15:40Z del 8-dic-2026 el Hub contestaba a menudo, tras 120 s, con la página de Google «a server error occurred
while reading from storage. Error code DEADLINE_EXCEEDED» (HTTP 500, sin JSON): el robot, la voz y las lecturas. Medido:
fallaba también un GET vacío (que no lee ni una Propiedad ni una hoja), 1 de cada 4; el GET vacío tardaba 4-7 s en el Hub
y 1 s en Mi, Login y el Hub chico. No era el código del Hub: era Google cargando el proyecto, que cada ejecución lee
entero (6,25 MB en 268 archivos; 4,1 MB el 24-nov, cuando eran 3-4 s). Las Propiedades pesan unos 350 KB y no cambiaron
de golpe ese día.

## Decisión
`traslado/empacar.js` sube el código compactado (`traslado/compactar.js`): sin comentarios ni sangría, con cada salto de
línea en su lugar (un error en Apps Script da la misma línea que el repo). Lo hace el analizador de JavaScript que trae
Node (acorn, con `--expose-internals`), y se revisa solo: los tokens de lo compactado (tipo, valor y línea) tienen que ser
idénticos a los del original; si no, o si no hay acorn, ese archivo sube tal cual. El Hub pasa de 6,25 MB a 4,55 MB.
`.github/tamano-apps-script.js` falla si un archivo no se compacta o si lo que se sube pasa de 5 MB.
**17-dic-2026:** el Hub llegó a 5,00 MB. La compactación quita también los espacios entre tokens que no hacen falta
(`a = b` sube `a=b`); deja solo los que evitan que dos tokens se peguen en otro (`- -1`, `+ +x`, todo junto a `/`, `1 .x`,
`<!--`, `-->`). La misma revisión de tokens lo cuida. Bajó de 5,00 MB a 4,52 MB, sin tocar el repo. El check avisa (sin
fallar) cuando quedan menos de 150 KB para el tope.
**22-dic-2026:** el Hub llegó a 4,98 MB. Se midió antes de elegir: sacar los textos y tablas más grandes daba menos de 100 KB
y sumaba una lectura de red a cada uso; funciones que nadie nombra, 8 KB. El Hub pasa además por `traslado/acortar.js`
(`"acortar": true` en `traslado/proyectos.json`; los otros proyectos no): nombres de parámetros y variables de adentro de cada
función, funciones sin nombre que recibe un método de lista o de texto (lista cerrada: `map`, `filter`, `sort`…) a flecha, `true` y `false` a `!0` y `!1`, y el `;` que sobra. Bajó a
4,53 MB. Se decide con ámbitos reales sobre el árbol de acorn, y cada publicación revisa que el árbol de antes y el de después
sean el mismo programa (nodo por nodo, línea por línea, cada nombre a su misma variable); si no, ese archivo sube solo compactado.
La huella que recibe el Mudador lleva la marca del acortador (`huella` en `traslado/empacar.js`): poner, quitar o cambiar el
acortado publica una vez, aunque `apps-script/` no cambie. Las otras apps mandan la huella de su carpeta, como siempre.
**1-ene-2027:** el Hub estaba en 4,94 MB. Se midió otra vez: textos largos repetidos en los prompts, 9 KB repartidos en decenas de
frases (juntarlos tocaba los prompts por casi nada); funciones sin ningún uso, unos 3 KB. Lo que pesa es la forma de escribir, así que
el acortador hace cuatro cosas más, con el repo igual:
- los `var` seguidos suben como uno solo, y un número en su forma más corta (`60000` sube `6e4`);
- la función de adentro que solo se llama sube como flecha (nadie la recibe: no hay quien le haga `new`);
- **formas cortas**: `PropertiesService.getScriptProperties()`, `CacheService.getScriptCache()` y `Utilities.formatDate(a, b, c)` suben
  como `Pr_()`, `Ca_()` y `Fd_(a,b,c)`, tres funciones de `apps-script/cortas.js`. En el código se sigue escribiendo la larga;
- la división sube sin espacios (`a/b`); junto a otra `/`, a `*` o a `<`, y en una regex antes de una palabra, se queda el espacio.

Bajó a 4,86 MB (87 KB menos). Los números de línea siguen iguales. La misma revisión (`mismoPrograma_`) lo cuida, y el check carga
además el Hub entero, archivo por archivo y en su orden, y falla si algo pide Propiedades, caché o fechas al cargar.

### Si el Hub acortado falla en Google: cómo volver atrás
1. En `traslado/proyectos.json`, pon `"acortar": false` en `hub` y une ese cambio. El check avisa (no se pone rojo) y la huella
   cambia: «Traslado a Workspace» publica solo el Hub sin acortar. No hace falta tocar nada más.
2. Mira en esa corrida que `hub` diga «version» y no «sin_cambios». Si dice «sin_cambios», corre «Traslado a Workspace» a mano
   con `proyecto` = `hub` y `forzar` marcado (con `sincronizar` no se puede forzar: gastaría una versión de cada app).
3. El tope de 5 MB no cambia. Sin acortar, el Hub pesa unos 540 KB más: si pasa de 5 MB, el check sale rojo. Entonces, antes de
   unir, saca o revierte lo último que sumó peso.
4. Para volver a acortar: arregla `traslado/acortar.js` con el caso que falló en `.github/tamano-apps-script.js` y pon `true`.

## Por qué
Es el primer escalón de la pirámide: lo que se carga en cada ejecución pesa un 27 % menos sin tocar el repo, y el tope
hace imposible volver a crecer sin darse cuenta. Los comentarios se quedan en el repo (registros de decisión, regla 4: nunca
se borran a ciegas); solo la copia que corre en Google va sin ellos.

## Lo que no se toca
- No quites `compactarArchivos` de `empacar.js` ni subas el tope para que pase: saca datos grandes a un archivo
  servido de hub.spacioam.com (como las letras del Kindle en `kindle/letras.json` desde el 16-dic-2026, o la Agencia en
  `agencia/`), a Drive o a un Apps Script aparte como el Hub chico, o borra código muerto.
- No borres comentarios del repo para achicar: ya no cuentan en lo que se sube.
- No acortes nombres globales, propiedades ni nombres de función: activadores, el robot y `google.script.run` llaman por nombre, y
  `funcionIA_` lee el nombre de la función en `new Error().stack` para saber qué tarea gastó.
- No hagas flecha una función que recibe otra cosa que esos métodos: quien la recibe podría usarla con `new` o con su `prototype`.
- No uses `Pr_()`, `Ca_()` ni `Fd_()` en `apps-script/`: las pone el acortador. No cambies las líneas de `apps-script/cortas.js`: así las
  reconoce (si no están, el Hub sube con la llamada larga y pesa unos 55 KB más).
- No pidas Propiedades, caché ni fechas arriba de un archivo (al cargar): Google lee los archivos uno por uno y la forma corta puede no
  existir todavía. Hazlo dentro de una función.
- No agregues a `CORTAS_` algo que se use al cargar (`JSON`, `String`).
- No leas el texto de una función del Hub (`fn.toString()`): lo publicado tiene los nombres cortos (hay un check).
- Un error de Google puede decir «a is not a function»: `a` es el nombre corto; la línea es la misma del repo, míralo ahí.
- No reemplaces acorn por una expresión regular: confunde el «//» de una URL o de una regex con un comentario.

## Dónde vive
- `traslado/compactar.js`
- `traslado/acortar.js`
- `apps-script/cortas.js`
- `traslado/empacar.js`
- `.github/workflows/traslado.yml`
- `.github/tamano-apps-script.js`
