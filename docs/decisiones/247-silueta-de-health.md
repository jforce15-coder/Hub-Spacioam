# 247 · En Health te ves con tu escaneo, y solo como silueta: el cuerpo en sombra, lo demás con luz y neblina

**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué: verse uno mismo en Health; el cuerpo en sombra y todo lo demás iluminado, siempre con neblina) · Claude (técnica: cómo se pone la sombra, un solo lugar, la tapa, la limpieza, cómo abre y los gestos)

## Contexto
Health ya dejaba escanear la cara o el cuerpo en 3D dentro de la app de Alma (alma-app #514), pero el modelo solo se veía al
terminar el escaneo: la portada de Health no lo enseñaba. Juan, 28-dic-2026: «la persona debería poder verse a ellos mismos» ·
«todo el cuerpo como oscurecido, como que está todo el cuerpo en sombra y todo lo demás iluminado y con el fog» · «Siempre como
neblina». Lo construyó alma-app #516.

## Decisión
- **En Health te ves tú.** Si hay un escaneo guardado, la portada de Health lo enseña dentro de su cubo. El cuerpo manda; si solo
  hay cara, la cara. Sin ninguno, la portada invita a escanearse.
- **Solo la silueta.** El cuerpo va en sombra, casi negro, sin piel ni textura: solo la forma. Todo lo demás es claro: fondo claro,
  dos luces de contra que apenas aclaran el borde y neblina que sube desde abajo (de lejos tapa de la cintura para abajo).
- **La sombra se pone en memoria.** Al abrir el modelo, sus materiales se cambian por uno solo, oscuro y sin textura. El archivo
  guardado no se toca y su textura no se dibuja.
- **Un solo lugar.** La silueta se usa solo en la portada de Health. Enseñar el cuerpo en otra pantalla pide otra decisión y la
  revisión de privacidad.
- **Nada sale del teléfono.** El escaneo vive solo en ese aparato, cifrado con su bloqueo y fuera de su copia en la nube. Sus
  pantallas no usan la red, el puente con el Hub, las fotos del teléfono, compartir ni registros; no sacan capturas ni exportan el
  modelo. Solo el archivo del escaneo puede leer su carpeta: es privado a ese archivo a propósito.
- **Una sola tapa de privacidad** para la pantalla del escaneo y para la silueta: el cuerpo se tapa si esa ventana no está al
  frente, o si la pantalla se graba o se duplica. Con varias ventanas de Alma abiertas, cada una responde por la suya. El botón de
  cerrar queda encima de la tapa: siempre se puede salir.
- **Se mueve poco y a propósito.** Abre de perfil y hasta el pecho. Un dedo la gira solo de lado, con inercia; dos dedos la alejan
  hasta el cuerpo entero y la vuelven a acercar. Respira con el mismo pulso de la roca; con «Reducir movimiento» queda quieta.
  Solo se dibuja cuando de verdad se ve (sin tapa y con el cubo a la vista) y suelta su escena al salir de Health.
- **Repetir y Borrar salen del mismo cubo.** La pregunta de borrar dice qué parte se borra. Borrar desde ahí se lleva solo el
  modelo guardado: un escaneo que otra ventana tenga a medias se queda quieto.
- **Lo que queda a medias se limpia solo**: al arrancar Alma, cuando vuelve al frente, al abrir la pantalla del escaneo y a los 3
  y a los 10 segundos de soltar un escaneo; nunca con uno en curso.

Desde el 29-dic-2026 el cubo llena la portada de Health (alma-app #520): cambió su tamaño, no lo de arriba.

## Por qué
- Juan lo pidió así, y el diseño sigue la foto de referencia del pedido: una silueta oscura sobre fondo claro, con neblina.
- Lo que se guarda es la forma del cuerpo de una persona. Con la sombra puesta en memoria, a la pantalla de Health solo llega la
  forma, y el archivo queda como salió del escaneo.
- Con un solo lugar hay una sola tapa que cuidar y una sola pantalla que revisar.
- Las cuentas (cuál se muestra, qué tan oscura, hasta dónde sube la neblina, cómo abre, cuánto gira y se acerca, cómo respira) no
  necesitan pantalla y se prueban sin teléfono; el paso «Probar el escaneo» de alma-app falló con cada cambio malo probado.

## Lo que no se toca
- En Health no se le pone al cuerpo su textura, un color de piel ni la luz de fábrica del motor 3D «para que se vea mejor»: ahí va
  solo la sombra.
- El modelo con la sombra puesta no se guarda: el cambio vive en memoria y se va con la pantalla.
- La silueta y la carpeta del escaneo no se usan desde otro archivo ni desde otro módulo de la app.
- A los archivos del escaneo no se les suma red, compartir, capturas ni exportar.
- La tapa va en las dos vistas y cada ventana lleva la suya.
- Las revisiones de «Probar el escaneo» solo se suman; no se quita ninguna.

## Dónde vive
- Hub: `alma/inicio.html`, la puerta que abre Health nativo en la app. La página solo lo abre: el escaneo no pasa por ella.
- alma-app (otro repo): Alma/Health/EscaneoReglas.swift (AvatarReglas y la cuenta de la tapa), Alma/Health/EscaneoVista.swift
  (EscaneoAvatar, Avatar3D y EscaneoVigia), Alma/Health/SaludVista.swift (la portada) y Alma/AlmaApp.swift (la limpieza al volver
  al frente).

## Cómo se cuida
En alma-app, el paso «Probar el escaneo» de su testflight.yml (la sombra en memoria, un solo lugar, la tapa en las dos vistas, sin
red, sin capturas y sin exportar) y los casos de Pruebas/Escaneo/main.swift (la silueta, la neblina, cómo abre, el giro, el
pellizco y el pulso). La palabra: **Silueta de Health**, en docs/GLOSARIO.md.
