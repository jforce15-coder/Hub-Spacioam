# Spec: temporizadores
## Problema
Juan quiere pedirle a Alma un temporizador sin salir de lo que hace, y que suene donde está: en casa, en las bocinas; afuera, en el celular.
## Solución
Herramienta `temporizador` (poner · ver · cancelar) en la voz y en el chat. La lista vive en el Hub (`apps-script/temporizador.js`), por usuario, con el aparato que lo pidió como dueño. **En casa** = el celular ve las bocinas de Google Home en su Wi-Fi. En casa, la app le pasa a la bocina una cola de silencio que dura justo lo que falta, con la alarma al final: la bocina cuenta y suena sola aunque el celular duerma. Afuera, una notificación local con sonido. Cualquier página muestra el que termina primero con el MISMO Halo temporizador de la Cocina (si el Joule cocina, gana la cocción).
## Historias de usuario
1. Como administrador, puedo decirle a Alma (voz o chat) «pon un temporizador de 10 minutos para la pasta» y me confirma dónde va a sonar.
2. Como administrador en casa, al terminar suena en la bocina aunque el celular esté bloqueado.
3. Como administrador afuera, al terminar suena mi celular aunque la app esté cerrada.
4. Como administrador, veo el halo alrededor de Alma contando el que termina primero.
5. Como administrador, puedo preguntar cuánto falta y quitar uno o todos.
