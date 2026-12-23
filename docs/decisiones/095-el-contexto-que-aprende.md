# 095 · El contexto que aprende, y la tarjeta de decisión con un solo scroll
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
A Juan le llegó la decisión de una promesa (Decisión 094): «el 7 dic le prometimos confirmar con el equipo el cambio de
huéspedes y avisar si hay cargo adicional». No pudo decidir:

> «Necesito saber: el huésped, ¿qué es lo que está pidiendo? ¿Qué es lo que nosotros le prometimos? ¿Tenemos alguna regla,
> alguna política de esto? También me gustaría saber si es viable… cuál es la capacidad del espacio.»

Y pidió que el contexto aprenda: «Te voy a empezar a dar respuestas con cosas que necesito… que la próxima notificación de
ese tipo ya sabemos que hay que agregarle o revisar primero antes de entregarla. Hay que entregar la cantidad de personas,
por ejemplo.»

Ese mismo día, sobre la misma tarjeta: «El scrolling está un poquito clumsy, se queda atorado, hay diferentes layers… el
texto pasa atrás de otro cuadro». El pie con A · B · C y los botones iba pegado abajo (sticky) y tapaba «Si dices sí» y
«Lo que dijo Alma».

## Decisión
- **La decisión de una promesa viene completa.** La arma una sola pieza, `promContextoCompleto_`
  (apps-script/contextoaprende.js), y la usan las dos subidas de promesas (una por mensaje y con dueño). Trae:
  - **Lo que pidió** el huésped, en 1 o 2 frases fáciles, más el fragmento exacto de su mensaje. El fragmento solo sale si
    está escrito tal cual en la conversación.
  - **Lo que le prometimos**, con sus palabras.
  - **La regla de la casa** que aplica, citada con su fuente (la ficha, la base de conocimiento o las políticas de la casa).
    Si no está escrita tal cual, dice «No hay regla escrita para esto».
  - **¿Es viable?**: para un huésped adicional, cuántos son hoy, cuántos serían, la capacidad, el cargo por persona extra,
    las noches que quedan y cuánto sumaría. Salen de la reserva y de los precios de la propiedad en Hospitable
    (`maximum_occupancy`, `guests_included`, `extra_guest_fee`). Cierra con una conclusión en una línea.
  - **La recomendada con su porqué**, usando esos números.
  - Lo que no pudo leer lo dice («No lo pude leer»). Nunca lo inventa.
- **«Lo que siempre debe traer»: una lista por tipo de decisión.**
  - Los tipos son «promesa · huésped adicional», «promesa · factura», «promesa · confirmación», «promesa · otra» y
    «decision·<origen>» para las demás.
  - La de huésped adicional arranca con: cuántas personas son hoy, cuántas serían, la capacidad, el cargo por persona extra
    y la regla de la casa.
  - `contextoTraerAgregar_` es la única que agrega y `contextoRevisar_` la única que revisa.
  - Toda decisión se revisa contra su lista antes de entregarse (pendCrear_). Lo que falta y se puede buscar, se busca; si
    no, lo dice.
- **Cuando Juan dice «me falta X»** (escrito, en «Otra respuesta» o con voz; todo pasa por pendResponder_):
  1. `contextoPideFalta_` lo reconoce.
  2. X entra a la lista de ese tipo.
  3. Alma busca X y vuelve a mandar la MISMA decisión completa.
  4. Desde ahí, toda decisión de ese tipo lo trae.
  - «Ya no me traigas X» lo quita. En la tarjeta, «Lo que siempre reviso» muestra la lista con «Quitar».
- **Escalón 1**:
  - decisionContexto_ se niega con una decisión de promesa sin lo que pidió, lo que prometimos, la regla y la revisión
    contra su lista.
  - pendCrear_ se niega con una decisión de origen «promesa» que no pasó por promContextoCompleto_.
- **Escalón 2**:
  - La revisión «promesa-sin-contexto-completo» (.github/correcciones.js).
  - Las pruebas .github/contexto-aprende.js y .github/decision-un-scroll.js.
- **Cómo se presenta** (prueba A · B · C en Pruebas). Lo arma una sola función, `pvCompleto` (js/sa-nav.js), y la letra
  `PV_FORMA` elige la forma. **Juan eligió C** (17-dic-2026):
  - A · el resumen fácil con el fragmento citado y la ficha «¿Es viable?» con los números.
  - B · el fragmento de la conversación arriba.
  - **C · el resumen fácil y «Ver la conversación», que se despliega como el chat**: el mensaje del huésped donde está el
    fragmento y lo que le contestamos justo después, copiados tal cual del hilo (`ctxVerConversacion_`, sin modelo: nada
    inventado; va en `pidio.conversacion`). Sin esos mensajes, muestra solo el fragmento. Debajo, la ficha «¿Es viable?».
- **Un solo scroll en la tarjeta de decisión**:
  - el pie (A · B · C, Otra respuesta, Háblalo, los botones) va en el flujo, debajo del contexto, sin sticky ni degradado
    encima del texto;
  - la tarjeta abierta no es de vidrio (sin backdrop-filter mientras se desplaza);
  - la lista del Centro de mando es el único scroll, con `overscroll-behavior: contain`;
  - el touchmove del anillo en el documento va pasivo. El anillo se sigue frenando en touchstart y pointermove.

## Por qué
Una decisión sin lo que pidió el huésped, sin la regla y sin los números obliga a Juan a abrir la conversación e
investigar. Si la pieza única se niega, ninguna decisión de promesa puede volver a salir así. Una lista por tipo hace que
lo que Juan pide una vez llegue siempre, sin que nadie tenga que acordarse.

El pie pegado con un degradado casi opaco dejaba el texto detrás. Un touchmove no pasivo hace que el iPhone espere a la
página en cada movimiento del dedo.

## Lo que no se toca
- Nada se le manda a un huésped ni al equipo sin el sí de Juan para ese texto (B sigue pasando por «Sí, mándalo»).
- El dibujo de Los 4 y de la isla, y ElevenLabs.
- Las decisiones viejas (sin estas piezas) se siguen mostrando como antes.
- La ventanita del mensaje (js/sa-destino.js) sigue mostrando qué pasó, el problema y la recomendada. El contexto completo
  vive en la tarjeta del Centro de mando.

## Dónde vive
- `apps-script/contextoaprende.js`: promContextoCompleto_, ctxVerConversacion_, contextoTraerLista_, contextoTraerAgregar_,
  contextoTraerQuitar_, contextoRevisar_, contextoPideFalta_, contextoFaltaRecibida_, contextoAntesDeEntregar_ y
  contextoTraerRobot_ (la acción del robot «contexto_traer»).
- `apps-script/mensajes.js` (decisionContexto_), `apps-script/pendientes.js` (pendCrear_ y pendResponder_),
  `apps-script/promesauna.js` y `apps-script/promesadueno.js` (PROMD_POLITICAS_).
- `js/sa-nav.js`: pvContexto, pvCompleto, pvChat, pvSiempre y PV_FORMA; el CSS de la tarjeta y del pie; el touchmove del anillo.
- Pruebas: `.github/contexto-aprende.js`, `.github/decision-un-scroll.js` y la regla «promesa-sin-contexto-completo».
