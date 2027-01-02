# 236 · Wearables: pruébate unas gafas en vivo, con la cámara y sin que nada salga del aparato

**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué y para qué) · Claude (técnica: cómo)

## Contexto
«Tenemos que crear una sección de wearables en Alma y los lentes son parte importante de ello» · «Foto realista con capacidad de orbitar en
todas las direcciones y hacer zoom» · «Se puede controlar la luz al lado izquierdo bajando un destello que representa el sol» · «Preferiría
que fuera con cámara en vivo, sin necesidad de subir foto o video» · «Revisa cómo lo hace Meta hoy».

## Decisión
- **Una pantalla, `alma/wearables.html`** (Ajustes › Wearables › Pruébate unas gafas). La primera pieza es la Meta Fury; después llegan más.
- **Con la gafa en la mano**: se gira en todas las direcciones, se acerca con dos dedos y salen letras con cada función. El sol de la
  izquierda lleva la hora del mediodía a la noche y el cristal cambia con ella.
- **Pruébatelas** (antes «Probármelas»): la cámara frontal en vivo, en espejo, como en la tienda de Meta. Se cambia el color ahí mismo, se ajusta el tamaño y se
  hace una foto, que solo se comparte si la persona la manda. `#probar` deja todo listo; la cámara
  la enciende siempre un toque, nunca un enlace ni el regreso a la página.
- **Todo pasa en el aparato.** La postura de la cabeza la calcula MediaPipe (Google, Apache 2.0) dentro de la página. Ni la imagen ni las
  medidas salen ni se guardan, no se pide micrófono y no se reconoce a nadie. La cámara se apaga al quitárselas o al salir de la pantalla.
- **La página no lleva sesión y tiene las salidas cerradas** por una política que hace cumplir el navegador. Las librerías viven en
  `js/vendor/gafas/`, con su huella: en el origen del Hub no corre código servido por otros. De fuera solo se leen datos: el modelo de la
  gafa, el de la cara y el motor `.wasm`.
  El Hub no publicaba archivos `.wasm` y en vivo la gafa no salía: ahora ese tipo está en la lista y la revisión lo exige (28-dic-2026).
- **La gafa toma la luz del lugar** (Juan, 28-dic-2026: «Los lentes deben de verse con la luz del ambiente donde está la persona, para que se
  sienta como que si realmente los tiene puestos»). De la piel sale de dónde viene la luz y qué tan dura es; del blanco del ojo, su color; el
  cuarto, chiquito y borroso, se refleja en el cristal. Con eso se mueven el brillo y la sombra sobre la cara.
- **Es una cámara lista**: te encuentra (dibuja tu contorno y tus ojos y la gafa baja a su lugar), te centra, avisa si hay poca luz o estás
  lejos, y dice la forma de tu rostro y si te quedan justas. La forma se compara con una cara promedio y se olvida al quitárselas.
- **En reposo corre el recorrido** (Juan, 28-dic-2026: «mostrando diferentes specs… en sleep mode. Y siempre debería haber un call to
  action»): una función por escena y una llamada de ejemplo; cualquier toque lo para.
- **Arriba manda el menú del inicio**: velo negro que se desvanece y la píldora de vidrio con lo principal en la cápsula clara. «Cómpralas» sale
  solo entrando desde Ajustes, que es del principal, y abre la tienda de Meta: Alma no compra nada.
- **Lo que más se toca, donde llega el pulgar** (Juan, 28-dic-2026: «tomara en cuenta los mapas de calor de móvil»): en el teléfono y el iPad,
  «Pruébatelas» va abajo a la izquierda, los colores salen de la esquina derecha en un abanico y el sol sigue a la izquierda. Arriba queda
  solo lo que se lee y la casita. El tamaño se cambia con dos dedos sobre la cara (o con su botón).
- **Los colores se ajustan mirando las fotos de la tienda de Meta** (Juan, 28-dic-2026: «el color que le estamos poniendo está demasiado
  claro»): el caoba es casi chocolate, con manchas miel abajo, y lleva en champán el aro de las cámaras y el logo.
- **Cerrar los colores nunca toca lo de abajo**: el toque lo recibe el velo, porque debajo está «Pruébatelas», que enciende la cámara.
- **Todo se ve de cine, con la receta de Moments** (Juan, 28-dic-2026: «Todo debe verse cinemático así como lo habíamos estipulado en
  moments»): el mismo Look Cine de la cámara de Alma (`CineReglas.swift` de alma-app, con sus números): sombras a teal, luces tibias, la piel
  casi sin tocar, adaptado a la noche y a la luz de casa. Si allá cambia, aquí cambia. El recorrido va entre dos franjas de cine.
- **Al quitárselas, la persona se desvanece y queda el lente** (Juan, 28-dic-2026: «las personas van desapareciendo y se va enfocando en el
  lente»): la cámara se apaga en el toque; el último cuadro se difumina 1,3 s mientras la gafa viaja a la vitrina, y ahí se borra. Si se
  esconde la página o se pide menos movimiento, se borra al instante.
- **Al quitárselas se borra todo lo de la cara**: cuadros, malla, medidas, contorno y luz (`olvida()` y `sale()`; lo exige la revisión).
- **En un aparato lento, la página sigue respondiendo** (Hub #2331): si un cuadro de la gafa tarda más de 0,1 s, deja un hueco antes del
  siguiente y el reflejo del cielo se rehace en pasos más grandes mientras el sol se mueve. En uno rápido va cuadro a cuadro, sin cambios.
  El hueco dura lo mismo que el cuadro (hasta 1,2 s, sin contar el hueco anterior) y con 3 cuadros seguidos de más de 0,25 s pinta a 1
  píxel por punto (Hub #2525: con medio cuadro de hueco y tope de 0,3 s, la página solo tenía libre una cuarta parte y el bot no veía «Pruébatelas»). Al
  volver de otra app el reloj del cuadro empieza de cero: el tiempo de afuera no es un cuadro lento.
  La política de la página no se afloja por la baliza de Cloudflare: el Worker del Hub la sirve con `no-transform`.
- **La cámara lleva turno**: si se cierra o se esconde la página en cualquier espera, lo que llegue tarde se suelta.
- **El modelo de la gafa se lee del servidor de Meta**, como en su tienda. No se copia al repositorio: no es nuestro y pesa 1,5 MB.

## Por qué
- Una foto subida enseña un solo gesto; en vivo se ve de lado, de cerca y con la luz de cada quien.
- En las páginas de Claude la cámara en vivo está cerrada. En Alma sí se puede, con el permiso del teléfono.
- El tamaño sale del iris, que mide casi lo mismo en todas las personas; por eso no hay que medir nada antes.

## Lo que no se toca
- La página no manda la imagen ni las medidas, no guarda nada en el aparato y no llama al Hub (por eso tampoco carga `sa-sesion.js`).
- No se agrega reconocimiento de caras ni se deduce edad, género ni ánimo. La forma del rostro es geometría para la gafa: ni se guarda ni sale.
- Si Meta cambia de lugar su modelo, la pantalla dice que no abrió: se actualiza la dirección, no se copia el archivo.

## Dónde vive
`alma/wearables.html` · `js/wearables.js` (gestos, sol, letras y cámara) · `js/wearables-escena.js` (el estudio en 3D) ·
`js/wearables-cara.js` (la gafa en la cara) · `js/wearables-camara.js` (quién tiene la cámara) · las librerías en js/vendor/gafas · `alma/inicio.html` (Ajustes).

## Cómo se cuida
`.github/wearables.js`: exige la política exacta, corre la cámara con dobles y la cierra o la esconde en cada espera (nada puede quedar
prendido) y compara la huella de cada librería.
