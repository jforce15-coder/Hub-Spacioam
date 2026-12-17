# Tres rondas de revisión (Juan, 17-dic: «revísalo 3 veces y cada vez hazle mejoras más finas»)

Cada ronda leyó el diff entero de nuevo, con ojos de quien lo quiere romper. Lo que encontró cada una:

## Ronda 1 · ¿Hace lo que promete?
- Cada pieza tiene su prueba en `.github/ultron.js` y su paso en `estandares.yml`.
- Se corrigió el punto doble de la hora («a. m..»): «p. m.» ya termina en punto.
- Se agregaron las líneas «Decisión 081» y «Dónde vive» que piden los checks, y el conteo de salidas de `opAgente_`
  en `voz-rapido.js` (de 6 a 7).
- Resultado: 55 pruebas en verde y `revisar-local` en OK.

## Ronda 2 · Casos difíciles
- **Tarjeta seguida de un número corto** (la tarjeta de prueba y luego su vencimiento, «mm/aa»): la regla se comía el mes
  y Luhn fallaba, así que la tarjeta se escapaba. Ahora, si no pasa Luhn, prueba quitando grupos del final mientras queden 13 dígitos o más
  (`secretosTarjetaLargo_`). La fecha que sigue queda igual.
- **Falsos positivos en los códigos:** «código de seguridad», «security code» y «passcode» salieron de la lista. Así
  llaman a veces al código de una caja o de una cerradura, que es de la operación.
- **Varios teléfonos seguidos** (tres números de 8 cifras separados por «y») no forman una tarjeta; dos tarjetas en el mismo
  texto se tachan las dos.
- **Una puerta que faltaba:** lo que las herramientas de la voz le devuelven a ElevenLabs no pasaba por `iaMensajes_`.
  Ahora `vozApi_` lo tacha en sus dos salidas con datos.
- **Respuestas al instante ambiguas:** «¿qué hora es la salida?», «¿a qué hora es el check-in?» y «¿qué día es mañana?»
  siguen yendo a la IA. Varias personas a la vez: cada una recibe su propia zona.
- **El sí que caduca** ya existe hecho por código (envioconfirma.js, envioespera.js y el permiso de 2 min del
  navegador); no se duplica. El eco con frases cortas vive en la app (VozFluidaReglas.esEco) y no se tocó.
- Resultado: 68 pruebas en verde.

## Ronda 3 · Pulido
- **Una sola función por idea:** `secretosAcciones_` (que solo miraba 3 campos) se volvió `secretosDatos_`, que tacha
  cualquier dato hecho de textos, listas y objetos. La usan las acciones del chat y la voz. Devuelve el mismo objeto si
  no cambió nada y nunca toca el original.
- `secretosContenido_` usa `secretosTexto_` en vez de repetir su lógica.
- Las reglas de la hora y del día quedaron sin ramas repetidas («qu[eé]|que», la segunda forma de «qué día es hoy»).
- Nombres del glosario: **Secretos tachados** y **Respuesta al instante**, con sus palabras a evitar.
- `comparacion.md` dice en palabras simples el único cambio que Juan va a notar (los códigos de verificación del correo).
- Resultado: 72 pruebas en verde y `revisar-local` en OK.
