# 236 · Wearables: pruébate unas gafas en vivo, con la cámara y sin que nada salga del aparato

**Fecha:** 28-dic-2026 · **Estado:** vigente

## Qué pidió Juan
«Tenemos que crear una sección de wearables en Alma y los lentes son parte importante de ello» · «Foto realista con capacidad de orbitar en
todas las direcciones y hacer zoom» · «Se puede controlar la luz al lado izquierdo bajando un destello que representa el sol» · «Preferiría
que fuera con cámara en vivo, sin necesidad de subir foto o video» · «Revisa cómo lo hace Meta hoy».

## Decisión
- **Una pantalla, `alma/wearables.html`** (Ajustes › Wearables › Pruébate unas gafas). La primera pieza es la Meta Fury; después llegan más.
- **Con la gafa en la mano**: se gira en todas las direcciones, se acerca con dos dedos y salen letras con cada función. El sol de la
  izquierda lleva la hora del mediodía a la noche y el cristal cambia con ella.
- **Probármelas**: la cámara frontal en vivo, en espejo, como en la tienda de Meta. Se cambia el color ahí mismo, se ajusta el tamaño y se
  hace una foto, que solo se comparte si la persona la manda. `#probar` abre directo la cámara.
- **Todo pasa en el aparato.** La postura de la cabeza la calcula MediaPipe (Google, Apache 2.0) dentro de la página. Ni la imagen ni las
  medidas salen ni se guardan, no se pide micrófono y no se reconoce a nadie. La cámara se apaga al quitárselas o al salir de la pantalla.
- **El modelo de la gafa se lee del servidor de Meta**, como en su tienda. No se copia al repositorio: no es nuestro y pesa 1,5 MB.

## Por qué
- Una foto subida enseña un solo gesto; en vivo se ve de lado, de cerca y con la luz de cada quien.
- En las páginas de Claude la cámara en vivo está cerrada. En Alma sí se puede, con el permiso del teléfono.
- El tamaño sale del iris, que mide casi lo mismo en todas las personas; por eso no hay que medir nada antes.

## Lo que no se toca
- La página no manda nada: sin peticiones con datos, sin guardar en el aparato y sin llamar al Hub.
- No se agrega reconocimiento de caras ni se deduce edad, género ni ánimo.
- Si Meta cambia de lugar su modelo, la pantalla dice que no abrió: se actualiza la dirección, no se copia el archivo.

## Dónde vive
`alma/wearables.html` · `js/wearables.js` (gestos, sol, letras y cámara) · `js/wearables-escena.js` (el estudio en 3D) ·
`js/wearables-cara.js` (la gafa en la cara) · `alma/inicio.html` (Ajustes).

## Cómo se cuida
`.github/wearables.js`: sin micrófono, sin envíos ni copias, la cámara se apaga al salir y las librerías van con versión fija y su huella.
