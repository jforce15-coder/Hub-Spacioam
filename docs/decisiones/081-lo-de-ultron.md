# 081 · Lo de OpenUltron: los secretos se tachan antes de la IA, y la hora y el día salen sin la IA
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (traer lo que hace Ultron) · Claude (técnica: qué se construye y cómo)

## Contexto
Juan vio OpenUltron (github.com/codeWithNitish01/OpenUltron, Apache 2.0, derivado de OpenJarvis de Stanford) y pidió:
«todas las funcionalidades que ellos hacen, me gustaría que las pudiéramos hacer nosotros». De sus 30 funciones, Alma ya
tenía 20 (specs/2026-12-17-ultron/comparacion.md). Faltaban dos piezas chicas que no cambian lo que Juan ve ni lo que paga:
- Ultron tacha llaves, JWT, tarjetas y códigos antes de mandar texto a un modelo en la nube. Alma mandaba todo tal cual.
- Ultron contesta la hora sin el modelo. Alma gastaba una vuelta de la IA (de 3 a 8 s) en «¿qué hora es?».

## Decisión
- **Una sola puerta para los secretos:** `secretosTachar_` (apps-script/secretos.js). La usan `iaMensajes_` (ia.js), por
  donde pasa toda llamada a Claude (directa o por Google); `vozApi_` (voz.js), antes de devolverle datos a la IA de
  ElevenLabs; y `opGuardar_` (Código.js), antes de guardar la conversación. Tacha:
  - llaves con prefijo conocido;
  - «Bearer …» y JWT;
  - tarjetas que pasan Luhn y empiezan como tarjeta;
  - códigos de 4 a 8 dígitos solo junto a «código de verificación», «de un solo uso», «OTP» o «2FA». A propósito NO
    junto a «código de seguridad», «security code» ni «passcode»: así llaman a veces al de una caja o una cerradura.
- **Respuestas al instante:** `instantaneoAtajo_` (apps-script/instantaneo.js), en `opAgente_` antes del modelo. Solo
  contesta un mensaje que es entero «¿qué hora es?» o «¿qué día es hoy?». Usa 12 horas, la zona de la persona y, si vive
  fuera de Guatemala, también la de Guatemala.
- **Lo que cambia lo que Juan ve, oye o paga** (Voice ID, la esfera tipo HUD, modelos gratis, el cerebro sin internet)
  no se construye: va al registro como pregunta para Juan.
- Lo de Pilot y set-of-marks (navegar por voz) es del trabajo de Freefall, no de este.

## Por qué
Una llave, un código de verificación o una tarjeta que llega a la IA queda en sus registros. Tacharlo en la única puerta
hace que el error no se pueda escribir (escalón 1 de la pirámide). La hora no necesita pensar: contestarla con código es
más rápido y nunca se equivoca.

## Lo que no se toca
- **NO tachar los códigos de puerta, de caja ni de wifi, ni cuentas bancarias, teléfonos o correos.** Son datos de la
  operación: Alma los necesita para atender a los huéspedes y para la página Pagar. Por eso el código solo se tacha cuando
  va junto a «verificación», «OTP» y frases parecidas.
- Nadie arma su propio tachado fuera de secretos.js. Lo revisa `.github/ultron.js`.
- Efecto que se acepta: Alma ya no le puede leer a Juan un código de verificación que llegó por correo (la IA no lo ve).
  Si Juan lo necesita, lo abre él en el correo.
- El atajo de la hora es solo para el mensaje entero. «¿A qué hora es la salida?» sigue yendo a la IA.
- Si se copia una idea de Ultron, se escribe de nuevo y se cita el repo y su licencia (Apache 2.0, con su NOTICE).

## Dónde vive
- `apps-script/secretos.js` (secretosTachar_, secretosMensajes_, secretosDatos_) · `apps-script/ia.js` (iaMensajes_) · `apps-script/voz.js` (vozApi_) · `apps-script/Código.js` (opGuardar_)
- `apps-script/instantaneo.js` (instantaneoAtajo_) · `apps-script/agente.js` (opAgente_)
- Check: `.github/ultron.js` (la comparación de las 30 funciones está en specs/2026-12-17-ultron/comparacion.md)
