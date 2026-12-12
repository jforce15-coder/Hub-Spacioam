# 017 · A un socio siempre se le contesta; lo que depende de Juan va a su tarjeta y Alma vuelve con la respuesta
**Estado:** vigente
**Fecha:** 8-dic-2026 · **Quién decidió:** Juan

## Contexto
Juan (8-dic-2026): «Siempre le contestamos a los socios. Si hay algo que no esté claro, que no sepas o que necesite
autorización, infórmale al socio. Pregúntame a mí y luego vuelves con el socio con la respuesta.»
El 7-dic un socio pidió por WhatsApp subir el precio de unos apartamentos. Alma le contestó «eso lo reviso con Juan», pero
que Juan lo viera dependía de que el router marcara el mensaje como «pedido» (un modelo); si ya había una tarjeta abierta
de ese socio, lo nuevo no se le sumaba; el redactor podía devolver «sin respuesta» o el control de calidad retener el
borrador sin que el socio recibiera nada; y después de la respuesta de Juan nada aseguraba la vuelta al socio.

## Decisión
- (a) Con la ruta socio, la cola nunca termina en silencio ni en un borrador retenido: si el redactor no deja respuesta,
  se le pide una vez más y, si tampoco, sale una frase fija; si el control de calidad retiene el borrador, sale la frase
  fija «Lo consulto con Juan y te escribo por aquí con su respuesta» y el borrador va a Juan en la tarjeta.
- (b) Lo que Alma no sabe, no está claro o necesita autorización se lo dice al socio (regla del turno del redactor).
- (c) La pregunta a Juan sale de UNA sola función, `socioConsultaJuan_`: el tema del socio en «espera: juan» y una sola
  tarjeta abierta en el Centro de mando con lo que escribió el socio y la pregunta clara; lo nuevo se suma a la tarjeta
  abierta. `socioConsultaAsegurar_` la llama antes de que salga la respuesta: si el texto dice que lo consulta con Juan,
  si el redactor dejó `[[CONSULTA_JUAN: …]]` o si el router vio un pedido. Esa tarjeta es la dueña de la promesa: no se
  crea además una «Promesa al huésped». Los encargos con un socio usan la misma función.
- (d) Juan responde la tarjeta → el tema queda en «espera: alma» con su respuesta. Cuando Alma le escribe al socio
  (escribir_a_equipo), el tema y sus tarjetas se cierran y el cierre del turno no lo reabre. Si en 2 h nadie le escribió
  (o Alma le preguntó algo más a Juan y quedó sin seguir), la tarjeta vuelve a Juan una vez.
- (e) Juan, 8-dic-2026 («Sí»): un socio que espera la respuesta de Juan va **arriba de La lista**, por encima de las
  promesas vencidas (ese día las primeras ~40 eran promesas vencidas y la tarjeta del socio quedaba enterrada). La marca es
  la tarjeta abierta con origen «socio» (la de `socioConsultaJuan_` o la vuelta de `socioDeudasRevisar_`), nunca el texto:
  es nivel 1, no baja a nivel 2 con las horas y deja de serlo cuando Juan la contesta (la tarjeta se cierra). Una sola
  regla en `listaSocioEspera_` (`apps-script/lista.js`). Solo cambia el orden: la voz la dice como antes (nivel 2 y su
  puntaje de nivel 2, `listaVozDe_`), la Urgencia de la jornada no la cuenta y la tarjeta se guarda con la misma
  importancia (con 3 la voz la mencionaría sola como «urgente» en la próxima llamada).

## Por qué
Un «lo reviso con Juan» sin tarjeta es una promesa sin dueño: el socio espera y Juan no se entera. Con una sola puerta,
la tarjeta existe antes de que el mensaje salga y la vuelta tiene quien la vigile, sin depender de que un modelo acierte.

## Lo que no se toca
- No cambia nada con huéspedes, equipo ni externos: todo esto corre solo con la ruta socio (o un encargo con un socio).
- Al socio no le sale nada sin la orden de Juan salvo la respuesta de la cola y sus frases fijas; la vuelta con la
  respuesta de Juan sigue pasando por escribir_a_equipo, su freno y la ventana para deshacer (Decisiones 012 y 013).
- La frase fija no inventa datos ni confirma nada: solo dice que lo consulta o agradece.
- Si Juan deshace el mensaje al socio en la ventana de 2 minutos, el tema ya quedó cerrado: el borrador sigue ahí para
  mandarlo, y un mensaje nuevo del socio abre otro tema.

## Dónde vive
- `apps-script/socioresponde.js` (la regla del turno, la consulta a Juan, la frase fija, la vuelta y la revisión de 2 h)
- `apps-script/Código.js` (clasificar_ añade la regla; redactar_ guarda la marca; la cola llama socioNuncaSinRespuesta_ y socioConsultaAsegurar_)
- `apps-script/agente.js` (escribir_a_equipo cierra la vuelta; encargoEntrante_ usa la misma consulta)
- `apps-script/pendientes.js` (pendResponder_ deja la respuesta de Juan en el tema)
- `apps-script/temas.js` (temaCerrarTurno_ no reabre el tema ya contestado ni borra «espera: alma»)
- `apps-script/lista.js` (listaSocioEspera_ pone al socio que espera arriba de La lista; listaVozDe_ deja la voz como antes)
- Check: `.github/socios-respuesta.js`
