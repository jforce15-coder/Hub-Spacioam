# 066 · Todos nuestros QR llevan arte de dominio público, cambian de obra y solo salen si se leyeron
**Estado:** vigente
**Fecha:** 16-dic-2026 · **Quién decidió:** Juan (el arte en todos los QR, el estilo, que roten y que se lean); la colección,
la corrección H, la regla de contraste y las tres capas de lectura, Claude (técnica)

## Contexto
Juan, 16-dic-2026: «todos nuestros QR codes, cuando necesitemos usar uno, que sea con arte… asegurarnos que no tenga nada
de derechos de autor». Vio tres estilos en el banco de prueba y eligió la obra en medios tonos detrás del QR: «Con el QR me
gusta la ola, ya lo escogí. Pero me gustaría que no solo fuera la ola, sino que se pusieran en diferentes momentos
diferentes artes, que siempre sean artes distintos. Y… el de la ola está muy bueno, pero visiblemente no se aprecia tanto
y tenemos que asegurarnos que el código QR funcione con la imagen.»

Había dos QR nuestros, los dos lisos: el del Kindle (el Hub armaba la matriz y la pintaba con cajas) y el del enlace de
control de la Sala de Alma (una librería bajada de una CDN).

## Decisión
- **Una sola función por lado.** En la web, `SAQR.dibujar(elemento, texto, { lado })` (js/sa-qr.js): arma su propia
  matriz, no carga nada de afuera, pinta en un canvas, elige la obra y pone el crédito debajo. En el Kindle, `kbQr_`
  (kindlebienvenida.js), que pinta con `kqaDibujar_` (kindleqrarte.js). Nadie más dibuja un QR nuestro.
- **Las obras**: solo obras con `is_public_domain: true` en la API del Art Institute of Chicago (CC0), revisadas una por
  una, recortadas en cuadrado. Viven en arte/qr/ con su lista (obras.json) y sus créditos (CREDITOS.md: título, artista,
  año, licencia y enlace). El Kindle lleva unas pocas, en gris y de 64 px, dentro de kindleqrarte.js.
- **Rotan**: en la web, una bolsa barajada que se gasta entera antes de repetir (nunca la misma dos veces seguidas); en el
  Kindle, la obra cambia cada día y con cada boleto.
- **El arte se aprecia**: va entero y a toda resolución debajo. Cada módulo de datos es un punto chico (oscuro o claro
  según el bit); solo donde el arte no da el contraste, un halo con la fuerza justa. Los tres buscadores, los de
  alineación, las líneas de tiempo y el formato van firmes. Corrección H (≈ 30 %) en las dos matrices.
- **Se lee, garantizado en tres capas**:
  1. *Diseño*: la regla de contraste por módulo (el arte de alrededor contra el umbral con que un lector parte claro de
     oscuro, con margen); la máscara se elige entre las que no dejan un falso buscador entre los datos; si los módulos
     quedan chicos en pantalla, el punto crece solo hasta el módulo entero. En el Kindle, cada píxel del módulo queda de su
     lado del umbral.
  2. *Revisión*: `.github/qr-arte.js` dibuja cada obra con textos de varias versiones y la lee con dos decodificadores de
     verdad (jsQR y ZXing) a 120, 200 y 360 px, en color, en 16 grises, con desenfoque y girada, contra el QR liso como
     vara. Cada obra guarda su «nivel»: el escalón que deja ver más arte y todavía pasa, más uno de margen. Obra que no
     pasa, no entra.
  3. *Al dibujar*: el propio dibujo se lee (el centro de cada módulo nítido y desenfocado, que el arte no arme un falso
     buscador, y el lector del navegador si existe). Lo que falla se vuelve firme y se pinta otra vez; si no, la obra
     siguiente; al final, el estilo de más contraste (liso). Nunca queda a la vista un QR que no se leyó.
- **Lo que no es nuestro no se toca**: un boleto, un pase de abordar o una tarjeta de club se muestran exactos, como
  imagen. No pasan por aquí.
- El boleto del Kindle y el enlace de control de la Sala son los mismos de antes: solo cambia cómo se dibujan.

## Por qué
Un QR con arte que falla una vez de cada veinte es peor que uno liso. Por eso el arte entra solo donde sobra margen:
corrección H, un punto por módulo que el lector siempre encuentra, y la lectura hecha tres veces (al diseñar, en la
revisión y al dibujar). La revisión con decodificadores de verdad encontró lo que a ojo no se ve: módulos de tamaño no
entero que ningún lector entiende, zonas muy claras o muy oscuras que borran los buscadores con el menor desenfoque, y
falsos buscadores que arman los puntos claros sobre un arte oscuro (y, a veces, los propios datos del QR liso). Cada uno
quedó como regla del dibujo, no como nota. Las obras son CC0 del museo para que nadie pueda reclamar nada.

## Lo que no se toca
- No cargues una librería ni un servicio de QR, ni pintes la matriz a mano: `SAQR.dibujar` o `kbQr_` (regla `qr-sin-arte`
  de .github/correcciones.js).
- No agregues una obra sin su `is_public_domain: true` del museo, su crédito y su paso por `.github/qr-arte.js`. Nada de
  imágenes de otras páginas.
- No bajes la corrección de H ni quites la lectura al dibujar «porque se ve mejor».
- No cambies una matriz sin la otra: `kqrMatriz_` y `SAQR.matriz` dan lo mismo (la revisión las compara).
- No achiques el QR por debajo de 2,5 px de pantalla por módulo ni lo estires con CSS a un tamaño que no sea entero.
- No pases por aquí un código que no es nuestro.

## Dónde vive
- `js/sa-qr.js` (SAQR: matriz, pintar, componer, leer, dibujar, la rotación y las obras)
- `apps-script/kindleqr.js` (kqrMatriz_, kqrFalsos_)
- `apps-script/kindleqrarte.js` (kqaDibujar_, kqaPintar_, kqaLeer_, las obras del Kindle)
- `apps-script/kindlebienvenida.js` (kbQr_)
- `sala/index.html` (el QR del enlace de control)
- `.github/qr-arte.js` (la revisión con decodificadores)
- Las obras, su lista y sus créditos: arte/qr/ (obras.json, CREDITOS.md)
