# 174 · El código de emergencia sale solo cuando un huésped lleva 15 minutos sin poder entrar

**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan

## Contexto
Alma tenía este envío desde antes, por dos caminos. El de «no puedo entrar» nunca salía: guardaba qué puerta fallaba como un
sí o un no y la condición pedía la palabra «apartamento». El de «no tengo mi código» sí salía, a los 6 minutos y sin reglas.
Juan, 23-dic-2026: «Sí, arregla el tema del código automático, que es el mismo del código de emergencia».

## Decisión
**Una sola puerta:** `emergenciaEnviar_` (`apps-script/codigoemergencia.js`) es la única función que le manda sola un código a
un huésped. Los dos caminos pasan por ella. Envía el código permanente de la casa o, si no tiene, el vigente del equipo de
limpieza, solo si al momento de enviar se cumple todo:
1. Pasaron EMERGENCIA_MIN (15) minutos desde el primer aviso y no contestó una **persona**. No cuentan los automáticos ni Alma,
   tampoco por WhatsApp. Un mensaje nuevo del huésped no reinicia el reloj.
2. Es la puerta del **apartamento**. La del edificio la ve una persona.
3. Alma está encendida en general y en esa conversación, y en AUTO.
4. La reserva, pedida otra vez a Hospitable, está confirmada (el estado completo: «not_accepted» no es «accepted»; «checkpoint»
   está en revisión y no cuenta) y tiene la misma propiedad y las mismas fechas.
5. Está dentro de su estadía: de las 15:00 de su llegada a las 11:00 de su salida. Si lo único que falta es su hora de
   entrada, se avisa y la espera sigue viva: a las 15:00 se vuelve a comprobar todo.
6. No se le envió otro en la misma reserva. La marca se guarda antes de mandar; si no se pudo guardar, no se envía. Solo la
   suelta un rechazo claro (4xx): sin respuesta o con un 5xx, se queda en «enviando», no sale otro y se avisa que pudo haber
   salido. Con un 429 hay un intento más al minuto, que comprueba todo otra vez y mira si el mensaje ya está en el hilo.
7. No parece que ya entró ni que lo resolvió («nos abrieron», «ya no hace falta»). Manda lo último que dijo sobre la puerta.
8. Sale por la plataforma de la reserva, o por WhatsApp solo si el número es el del titular.
9. Justo antes de mandar, su fila de la cola sigue esperando en la hoja. Si una persona contestó desde el Hub mientras se
   comprobaba, no sale nada y no se toca su estado.

**Un mensaje nuevo abre otra espera** si no hay una abierta y ninguna persona lo está atendiendo, aunque ya se haya avisado antes:
tras un envío fallido, Hospitable sin responder o un falso «ya entró», el huésped nunca se queda sin espera. Lo que contesta una
persona cierra la espera de ese momento, no la siguiente: vale MIN_EQUIPO_ACTIVO (30 min, menos 2) desde su último mensaje, y lo
que el huésped escribió mientras tanto se revisa al terminar esa ventana. Los dos caminos lo miran antes de abrir la espera
(`codigoAvisoPersona_`): `equipoActivo_` no basta, porque lee como de Alma lo que el equipo manda desde el Hub. El aviso al equipo
sale igual.

Si ya tiene un código vigente y no dijo que falla, con esas mismas reglas se le reenvía **ese**, sin gastar la marca. Uno que
dijo que falla nunca se repite.

**Siempre se entera una persona:** a los 6 minutos (pidió su código) o a los 10 (no puede entrar) se avisa que nadie contestó. Al
enviar, se avisa y queda la tarea «Cambiar el código de esta casa». Si algo no se cumple, el envío falla o parece que ya entró, se
avisa por qué. Si dice que se resolvió sin decir que entró, el aviso va también por WhatsApp. A los 15 minutos de enviado, si ninguna persona contestó, se avisa otra vez. Los avisos dicen «el permanente» o
«el de la quincena», nunca el número.

El registro de llegada pendiente no lo frena: ya era así. Cuando el huésped pide su propio código y sigue vigente, Alma se lo
repite en el momento (`codigoReenviar_`): eso es una respuesta y no pasa por aquí. Si es el código de la casa, y no su PIN de
igloohome, se repite solo antes de las 11:00 de su salida y por el canal del titular (`emergenciaRepetirNo_`); si no, se avisa.

## Por qué
Con dos envíos sueltos, cada regla había que escribirla dos veces y una de las dos se quedaba sin ellas. Con una sola función y
un check que falla si otra manda un código, el error no se puede escribir. Ante la duda no sale nada y se avisa: un código de
más abre una casa a quien no debe; un aviso de más solo cuesta mirarlo.

## Lo que no se toca
- No mandes un código fuera de `emergenciaEnviar_`, ni quites una condición sin la palabra de Juan: este mensaje abre una casa.
- No vuelvas `ctx.acceso` un sí o un no.
- En el registro de lo que no salió no escribas «emergencia»: el Hub lo lee como «enviado».
- No uses la marca de «ya se avisó» para cerrar o no abrir una espera: solo una persona la cierra, y su respuesta no calla la siguiente.
- Se apaga con EMERGENCIA_MIN en 0.
- Lo revisa `.github/codigos-acceso.js` (casos «174»).

## Dónde vive
- `apps-script/codigoemergencia.js`: la puerta, sus reglas, los pasos de la espera y la tarea para cambiar el código.
- `apps-script/Código.js`: manejarRojo_ y manejarCodigo_ empiezan la espera; verificarRojo_ y verificarCodigo_ la siguen.
- `apps-script/codigoaviso.js`: equipoRespondioCodigo_ (¿contestó una persona?), codigoAvisoPersona_ y el código vigente.
