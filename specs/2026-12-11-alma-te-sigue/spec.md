# Spec: alma-te-sigue
Alma App › Estabilizador. Pedido de Juan del 11-dic-2026, después de la calibración (alma-app #289, #290, #291).

## Problema
El estabilizador (DJI Osmo Mobile 3) ya se conecta solo, se calibra y mantiene el **centro del usuario**, pero no sabe dónde
está la persona: si Juan se mueve durante una llamada con Alma, la pantalla se queda mirando al centro guardado y no a él.
Tampoco acompaña a Alma: mientras habla, el estabilizador está quieto, como si Alma no tuviera cuerpo.

Juan lo pidió así: «En llamada, si el estabilizador está conectado, abrir la cámara en segundo plano en modo mínimo (solo
captar movimiento) para no gastar batería. Primera captura de la persona de enfrente y luego seguirla, como el seguimiento
de DJI Mimo, con su versión Sport activada sola según si el sujeto se mueve rápido o despacio. Mientras Alma habla, el
estabilizador es una extensión de los movimientos de la roca, como su cabeza: muy leve, un tilt cuando habla, siempre
volviendo al centro y siguiendo fijo al sujeto. No quiero ver la cámara: solo un iconito muy discreto arriba; al tocarlo se
ve la cámara con el recuadro de la persona.»

Decisión de Juan (11-dic-2026, mientras se construía): **no solo en llamada**. Lo sigue siempre que el estabilizador esté
conectado y Alma abierta. El iconito de la cámara es el interruptor: un toque apaga el seguimiento y la cámara (queda solo el
micrófono), otro lo prende, y se recuerda. Ver la cámara con el recuadro es manteniendo presionado el iconito. La cabeza de
Alma va siempre, con o sin cámara: sin seguimiento, el tilt vuelve al centro del usuario.

## Solución
Dos piezas nuevas en la app, sumadas en una sola orden de velocidad al estabilizador (04·0C, la que ya gira en el OM3):

- **Seguimiento**: con el estabilizador conectado y Alma a la vista (con o sin llamada), la cámara frontal, en su formato más chico (352 x 288 o 640 x 480) a 12 cuadros por segundo, sin vista
  previa ni grabación. Vision, en el teléfono, busca la parte de arriba de una persona cada 6 cuadros (si no, una cara) y entre
  medio la sigue con el rastreador de objetos. Elige a la persona más grande y más al centro la primera vez; después, la que
  más se parece al recuadro de antes. El error del recuadro respecto al medio de la imagen se vuelve velocidad de giro (yaw y
  pitch) con zona muerta, límite de velocidad y suavizado. Si el sujeto se mueve rápido, sube sola la ganancia (**Sport del
  seguimiento**, con histéresis). Si pierde a la persona, se queda quieto; a los 3 s vuelve el control del centro del usuario
  (el de #291) y lo lleva a su centro.
- **Cabeza de Alma** (siempre, con o sin cámara): mientras Alma habla, la misma gelatina de la roca (RocaPulso.Gelatina, el mismo nivel de voz) inclina
  la pantalla hasta 2,5° hacia arriba y la mece hasta 1° a los lados. Se suma al seguimiento (el seguimiento no la «corrige»)
  y vuelve sola a 0 cuando Alma calla: al sujeto si lo sigue, al centro del usuario si no.
- **Iconito de la cámara = el interruptor «Seguirme»**: arriba a la izquierda (en el inicio y junto a la flecha en la
  pantalla de la llamada), chico y tenue, mientras el estabilizador está conectado. Cámara encendida: icono de cámara con un
  punto coral (sigue a alguien) o gris (busca); apagada: cámara tachada, más tenue. **Un toque** apaga el seguimiento y la
  cámara (queda solo el micrófono); otro toque lo prende; se recuerda. **Mantener presionado**: una hoja con la cámara y el
  recuadro de la persona, y el mismo interruptor (solo esa vista gasta más, y solo mientras está abierta). El punto verde de
  iOS sale aparte, siempre que la cámara está encendida.
- **Interruptor** también en Ajustes → Wearables → Estabilizador: «Seguirme», encendido de fábrica (Juan lo pidió así).

La cámara se apaga sola al desconectar el estabilizador, con el Modo de bajo consumo, con el teléfono caliente (estado
térmico serio o crítico), con Alma fuera de la vista, con Calibrar o «Definir mi centro» abiertos, o sin permiso de cámara.
La primera vez que se conecta el estabilizador con Alma abierta, iOS pide el permiso de la cámara.

### Privacidad
Nada de video ni fotos: ningún cuadro se guarda ni sale del teléfono. Solo números (dónde está el recuadro y la velocidad) y
solo en memoria. No reconoce ni guarda identidades. Vision corre en el teléfono, sin red.

### Lo que iOS no deja (fuentes de Apple)
- **La cámara no funciona con la app al fondo.** Si Alma sale de la vista (minimizada: otra app al frente, o el teléfono
  bloqueado), iOS interrumpe la cámara (`videoDeviceNotAvailableInBackground`). El seguimiento se pausa, el estabilizador se
  queda quieto y vuelve a seguir al regresar a Alma. La cabeza de Alma sí sigue en una llamada con Alma al fondo, mientras
  el estabilizador siga conectado (con el teléfono desbloqueado, el Servicio lo suelta a los 12 s para Mimo, como antes).
- **La única puerta oficial** es la cámara en multitarea (`AVCaptureSession.isMultitaskingCameraAccessEnabled`). Según la
  documentación de `isMultitaskingCameraAccessSupported`, en iPhone solo vale si la app (compilada con iOS 18 o más) declara
  `voip` en UIBackgroundModes, o tiene el permiso `com.apple.developer.avfoundation.multitasking-camera-access` (ese permiso
  quedó para iOS 13.5 a 18.0 y está restringido a apps con `voip`). Y aun así, solo mientras la app esté en **Picture in Picture
  de videollamada** (AVPictureInPictureVideoCallViewController): una ventanita visible encima de las otras apps. Con la
  pantalla bloqueada, nunca.
- **Qué haría falta para seguir con Alma minimizada** (fase 2 o después): declarar `voip` (y que la revisión de Apple acepte
  que Alma es una app de llamadas: hoy no usa CallKit), y mostrar una ventanita PiP de llamada mientras Alma está minimizada
  (podría ser la roca, no la cámara). Es una decisión de Juan.
- **El punto verde de iOS siempre aparece** con la cámara encendida; no se puede ocultar. El iconito de Alma es aparte.
- Fuentes: developer.apple.com/documentation/avfoundation/avcapturesession/ismultitaskingcameraaccesssupported,
  …/ismultitaskingcameraaccessenabled y …/bundleresources/entitlements/com.apple.developer.avfoundation.multitasking-camera-access.

### Batería (diseño y lo esperado)
- Cámara frontal en el formato más chico (preset 352 x 288; si no, 640 x 480) a 12 cuadros por segundo, YUV sin convertir,
  cuadros tardíos descartados, sin vista previa ni grabación.
- Vision: detección de persona 2 veces por segundo y el rastreador rápido (`.fast`) en los demás cuadros. Sin red.
- Al estabilizador: a lo más 10 órdenes por segundo, solo si cambia la velocidad o cada 0,3 s mientras gira; quieto, nada.
- Esperado (sin medir aún en el teléfono): unos 0,3 a 0,5 W más que la llamada sola, del orden de 2 a 4 % de batería por hora
  en un iPhone reciente. La app anota en «Lo último» del estabilizador los cuadros por segundo y los milisegundos de Vision por
  cuadro, para medirlo en la primera prueba.

## Historias de usuario
### H1 · Me sigue (P1)
Como administrador, con el estabilizador conectado y Alma abierta (en llamada o no), me muevo por el cuarto y la pantalla me
sigue sin que toque nada.
**Prueba sola:** Pruebas/Seguimiento (lógica del control: zona muerta, límite, suavizado, Sport, perder y volver).
### H2 · Sport solo (P1)
Como administrador, si me muevo rápido el seguimiento acelera solo, y al calmarme vuelve a ser suave.
### H3 · Si me pierde, vuelve a mi centro (P1)
Como administrador, si salgo de cuadro el estabilizador se queda quieto y a los 3 s vuelve a mi centro guardado.
### H4 · La cabeza de Alma (P1)
Como administrador, mientras Alma habla el estabilizador asiente muy poquito al ritmo de la roca y vuelve a 0 cuando calla,
sin dejar de seguirme; con «Seguirme» apagado, asiente igual y vuelve a mi centro.
**Prueba sola:** Pruebas/CabezaAlma.
### H5 · El iconito es el interruptor (P1)
Como administrador, toco el iconito de la cámara y se apaga el seguimiento y la cámara; lo toco otra vez y vuelve. Al
reabrir Alma, sigue como lo dejé.
### H6 · Ver lo que ve (P2)
Como administrador, mantengo presionado el iconito y veo la cámara con el recuadro sobre la persona.
### H7 · Se apaga solo (P2)
Como administrador, con bajo consumo, con el teléfono caliente, con Alma al fondo o al desconectar el estabilizador, la cámara
se apaga sola.

## Fase 2 (solo spec, no se construye ahora)
Todo mínimo y solo información en memoria, nada de video: **gestos** (mano levantada = pausa, pulgar = sí), **expresiones**
(sonrisa, sorpresa) para que Alma reaccione, **distinguir personas** (seguir a Juan si hay varias, sin guardar identidades
fuera del teléfono y con su permiso) y **objetos** (qué hay en la mesa). Y la decisión sobre `voip` + PiP para seguir con
Alma minimizada.
