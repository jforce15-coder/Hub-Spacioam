# Recibir: temporizadores
**Pedido tal cual:** «Me gustaría poder pedirle temporizadores a Alma, y que Alma al terminar el temporizador, dependiendo dónde se lo pida, si se lo pido en casa, el temporizador debería sonar en las bocinas. Y si se lo pido cuando estoy afuera, entonces el temporizador debería ser solamente en el celular. Usemos el mismo estilo de temporizador que estamos haciendo para cocina.» (Juan, 12-dic-2026)
**En una frase, con palabras del glosario:** **Temporizador** pedido a Alma por voz o chat; al terminar suena en la bocina si se pidió en casa, o solo en el celular si se pidió afuera; se ve con el **Halo temporizador** de la Cocina.
**Para quién es y qué le pasa hoy:** el administrador principal. Hoy Alma no puede poner temporizadores: hay que salir a la app Reloj.
**Qué se sabe ya (hechos con su fuente):**
- El Halo temporizador ya existe para la cocción en curso del Joule: `SANav.rocaTemporizador` y `rocaTjEstado` (`js/sa-nav.js`, coccionJoule).
- La app ya habla con las bocinas de Google Home por Google Cast (`Alma/BocinasGoogle*.swift`) y las encuentra en el Wi-Fi (`_googlecast._tcp`).
- El iPhone late al Hub cada 60 s (`Companero.swift` → `vivoTelefonoApi_` en `apps-script/vivo.js`).
- Las herramientas de la voz son de cliente (`apps-script/voz.js`); las del chat, `T(...)` en `apps-script/agente.js`.
