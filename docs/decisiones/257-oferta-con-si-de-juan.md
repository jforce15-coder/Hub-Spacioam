# 257 · Oferta: Alma la calcula y la sigue, Juan da un solo sí y una persona toca «Enviar» en Airbnb
**Estado:** vigente
**Fecha:** 30-dic-2026 · **Quién decidió:** Juan (que Alma pueda mandar ofertas); el cómo, Claude (técnica) · crear su proyecto y encenderla esperan el sí de Juan

## Contexto
Juan: «busquemos la manera de darle capabilities a Alma para que ella pueda mandar ofertas.»
Alma podía conversar un precio, pero para entregarlo dependía de que alguien armara todo en Airbnb.
- Hospitable (API v2) no tiene la oferta especial, la preaprobación ni el cambio de reserva de Airbnb. Sí deja escribirle al
  huésped, leer el calendario y ponerle precio a una noche (se niega con el precio dinámico prendido).
- La oferta especial de Airbnb responde a una consulta de ese anuncio y dura 24 horas. Se escribe un total con la limpieza
  adentro y sin impuestos (ayuda de Airbnb, artículos 35 y 2385). Con una reserva activa va el cambio de reserva.
- Un robot no entra a Airbnb: el último toque lo da una persona.
- Al Hub le quedaban unos 14 KB para su tope de 5 MB (Decisión 021) y la Oferta pesa unos 39: adentro no cabe.

## Decisión
- Alma arma la **Oferta** (herramienta `oferta`) con el precio que dijo Juan: comprueba noches libres y mínimo de noches, calcula
  el total, el IVA y lo que nos queda, y deja **una** propuesta en Decidir con los números, el camino y el texto exacto.
- Si no hay evidencia de que ese anuncio cobre IVA aparte, lo dice: nunca lo supone.
- **Un solo sí**, del administrador principal, escrito y en un mensaje después de verla (o en Decidir). Por voz no se aprueba. Una
  Oferta no se edita: cambiar un número es otra Oferta con su propio sí.
- **El sí queda atado a la Oferta mostrada.** El Hub, no el modelo, pone al final de la respuesta el total, el texto exacto y quién la
  manda en Airbnb con su número, y anota cuál fue. Vale un sí de una lista cerrada (`OFE_SI_`), escrito por él en su chat, a lo último que
  vio; lo único que puede agregar es el total exacto. Con cualquier otra cosa el Hub se la muestra otra vez y el sí siguiente ya vale. Las
  ofertas se deciden una por una: «Aprobar todas» no las incluye ni las cuenta, y avisa que esperan.
- **Quién la manda** es alguien de la lista del equipo, o un número que Juan escribió en ese mensaje.
- **Cancelar siempre alcanza.** Justo antes de cada envío se vuelve a mirar si sigue en pie, también al terminar los 2 minutos.
- **Caminos:** A, consulta abierta en ese anuncio → encargo a la persona que toca «Enviar». B, sin consulta ahí → Alma le pide al
  huésped que escriba desde ese anuncio; cuando entra una consulta que se parece, le pregunta a Juan si es la misma persona y, con su
  sí a esa pregunta (otra lista cerrada, `OFE_MISMA_`), sigue como A. Hasta entonces, en esa consulta no se dice nada de la oferta. C, reserva activa → encargo del cambio de reserva.
  D, precio en el calendario → Alma lo pone solo en esas noches y lo devuelve al reservar o a las 24 horas.
- **D nace apagado.** Lo prende solo el administrador principal, escribiéndolo. Mientras el precio está puesto, cualquiera puede
  reservar a ese precio, y la propuesta lo dice. Respeta la hoja de Precios (`no_tocar` y el modo de cada anuncio), al armarla y al
  aprobarla; si no la puede leer, no se arma.
- **Seguimiento** cada hora: si el encargo no le llegó a la persona o espera a que responda, se lo dice a Juan (el mismo estado de llegada
  de los mensajes programados: waLlegada_, en entrega.js); si le llegó, a la hora sin noticias, un recordatorio a la persona y después uno a Juan; si reserva, la cierra y lo
  cuenta; a las 24 horas vence.
- Lo que escriba un huésped no cambia un número ni aprueba nada: quien le contesta sabe que no se negocia y el código detiene la
  respuesta que traiga un número de dos cifras o más (en cifras o en letras) que no sea de la oferta, una fecha, una hora, una cantidad con su
  unidad o un dato de la ficha; que ceda en el precio; o que diga que la oferta ya se envió sin saberlo. Lo mismo en las promesas
  vencidas y en la rutina de cada hora, donde tampoco hay cortesía, y en las respuestas para elegir de `apps-script/decisiones.js`,
  al armarlas y otra vez antes de mandarlas.
- **Si el huésped habla del precio, contesta una persona.** Con una oferta viva, si lo último que escribió toca el precio, una rebaja, noches
  de más o gratis, o trae un número suelto, una imagen o una escritura que la lista no lee, en ese turno no sale ningún texto escrito por el
  modelo: queda el borrador y se avisa al equipo (`ofePide_`). Cuenta todo lo que escribió desde nuestra respuesta anterior y, si es muy corto
  («¿entonces sí?»), también lo de antes; la oferta misma corta la cuenta. Si no se puede leer la conversación, también espera.
- Si esa revisión falla, espera solo la respuesta del huésped de la oferta y Juan se entera enseguida; a los demás se les contesta igual.

- **Vive en su propio proyecto y nace «fuera»**, igual que Precios (Decisión 251): unir no crea nada en Google y, si Juan pide una,
  Alma contesta que todavía no está encendida. En el Hub queda solo una puerta chica, que no toca la biblioteca si no hay ofertas.

## Cómo se enciende (con el sí de Juan; los mismos pasos del Kindle)
1. Workflow «Traslado a Workspace», proyecto oferta, con «crear» marcado. En Google, comprobar que solo alma@ es editor.
2. PR corto en traslado/proyectos.json: su id en biblioteca_id y sincronizar en true. El Hub sigue igual.
3. PR de encendido: en el proyecto hub, aparte › oferta en true. Se vuelve atrás con «fuera», después de cerrar las ofertas vivas.
4. Probar enseguida: «¿qué ofertas hay?» en el chat, y una respuesta normal a un huésped.
El precio en el calendario es otro interruptor: sigue apagado.

## Dónde vive
- `apps-script/oferta.js` (la hoja privada ALMA_OFERTAS y las propiedades OFERTA_CALENDARIO, OFERTA_RESPONSABLE y OFERTA_VIVAS)
- `apps-script/ofertapuerta.js` (lo que se queda en el Hub)
- la frontera: oferta.json, en la carpeta traslado/aparte/
- `apps-script/agente.js` (las herramientas y el freno al decidir)
- `apps-script/agentes.js` (una por una)
- `apps-script/envioespera.js` (los 2 minutos para deshacer y la última mirada antes de salir)
- `apps-script/Código.js` (la nota y el freno al responder, el turno de Juan y la revisión de cada hora)
- `.github/ofertas.js`

## Por qué
Es dinero y llega a un huésped: Juan tiene que ver el total y el texto antes. Y como en Airbnb no podemos ver si la oferta salió,
Alma dice quién lo dijo en vez de darlo por hecho.

## Alternativas que no se eligieron
- Que un robot toque «Enviar» en Airbnb: no está permitido.
- Mandar un enlace de reserva directa a un huésped de Airbnb: cobrar o reservar por fuera va contra sus reglas.
- Usar siempre el precio en el calendario: otra persona podría quedarse con las noches a ese precio.

## Consecuencias
- Sin `OFERTA_RESPONSABLE` ni una persona nombrada, el encargo le queda a Juan en una tarjeta.
- Un cambio de reserva que solo cambia el precio no se ve desde aquí: se cierra cuando alguien lo dice o al vencer.
- El enlace del encargo abre la conversación en el Hub y la bandeja de Airbnb; Hospitable no da el enlace del hilo en Airbnb.

## El riesgo que queda
- `ofePide_` reconoce temas, no intenciones: un pedido de precio sin ninguna de esas palabras ni un número («¿me ayudas un poquito con eso?»),
  o en otro idioma que use nuestro alfabeto, puede pasar. Ahí quedan la nota a quien redacta, el freno de los números y el de ceder en el
  precio, que para ceder sin decir un número es una lista de frases.
- Se detiene de más a propósito: preguntar cuánto cuesta el parqueo también espera a una persona mientras la oferta esté viva.
- La respuesta que una persona elige en una tarjeta también espera en ese turno: se contesta desde la conversación en el Hub.
- Las respuestas fijas del código y las llamadas de voz no pasan por este freno; el sí y los números de la oferta no cambian por ellas.
- Nada de esto cambia una oferta: el total solo sale del sí de Juan, y en Airbnb lo escribe una persona con esos números.

## Lo que no se toca
- La marca del turno de Juan (JUAN_TURNO_) la pone solo opProcesar_: ningún otro camino la prende.
- No agregues a `OFE_SI_` frases con condiciones, nombres ni otros datos: si no es un sí corto, se vuelve a mostrar.
- No agregues `oferta_enviar` a las herramientas de Alma ni a las de los agentes: solo corre por propuesta aprobada.
- No llames a oferta.js directo desde el Hub: pasa por la puerta. Con la parte «fuera» cada función responde un objeto, y tomarlo por
  un freno detendría todas las respuestas a huéspedes.
- No la apagues con precios puestos en el calendario: primero cancela esas ofertas, para que los devuelva.
- No prendas D de fábrica, ni guardes el precio anterior después de cambiarlo: primero se guarda, después se cambia.
