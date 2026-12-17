# Spec: Progreso de cada pedido
## Problema
Juan pide cambios y no ve si empezaron, si chocaron con otro cambio o si ya están en su app (pidió «una barra de progreso en alguna parte»).
## Solución
Una pantalla con la línea de tiempo de cada pedido (B), donde cada punto es el mini universo del de Los 4 que hace esa etapa, y un botón para fijar cada pedido en la Isla; los fijados rotan y se quitan solos una hora después de completarse. La etapa la calcula una sola función del Hub desde el registro y GitHub (Decisión 100).
## Historias de usuario
1. Como administrador, puedo ver cada pedido con su línea de 7 etapas y quién de Los 4 trabaja ahora.
2. Como administrador, veo en ámbar cuando chocó con otro cambio, se adapta y reintenta; en lila cuando espera mi decisión; en rojo detenido, con el nombre de la revisión que falló.
3. Como administrador, toco un pedido y veo su historia con hora y el enlace al cambio.
4. Como administrador, fijo un pedido en la Isla y lo veo en el inicio y con la app cerrada; si fijo varios, rotan.
5. Como administrador, lo que llegó a mi app se queda en la Isla hasta que lo toco o una hora y se quita solo.
