# 151 · Voice ID: Alma reconoce la voz de Juan solo para lo que actúa
**Estado:** vigente
**Fecha:** 22-dic-2026 (24-dic-2026: frases que se oyeron cortadas) · **Quién decidió:** Juan (para qué) · Claude (técnica: cómo)
**Viene de:** la 081 (lo que trajimos de OpenUltron) y el registro «Ultron · Voice ID» (#2011).

## Contexto
OpenUltron (Apache 2.0) responde solo a la voz de su dueño. Antes, Alma le contestaba a cualquiera que hablara cerca, también
para enviar un mensaje. A la pregunta «¿Para qué quieres que Alma reconozca tu voz?», Juan eligió: **solo para lo que actúa:
enviar, pagar, abrir puertas**. Alma sigue platicando y consultando con quien sea.

## Decisión
- **La huella vive en el aparato.** Juan lee 3 frases en Ajustes › Voice ID (alma-app `VozID.swift`). La huella se guarda en
  el llavero del iPhone y nunca sale. Es una huella ligera, sin modelo (`VozIDReglas`): el timbre (12 coeficientes del
  espectro, su promedio y su variación) y el tono de la voz.
- **Al Hub va solo el veredicto.** En la llamada, cada vez que Juan termina de hablar, la app compara la frase con la huella
  y manda `tuya`, `dudosa`, `otra` o `cortada` (acción `vozId`). «Poca» (muy poca voz)
  no se manda.
- **Frena el código, no la IA** (`apps-script/vozid.js`, al principio de `agEjecutar_` y en `enviar_confirmado`). En un
  turno de voz (la llamada con Alma, o lo que la voz dejó en segundo plano), lo que envía, paga o da el código de una puerta
  se frena si el último veredicto es `otra` (vale 2 minutos). Lo que la llamada dejó en segundo plano corre más tarde: se
  frena si hubo un `otra` en los últimos 10 minutos, aunque después hablara Juan (lo de la cola de la IA o de la app, escrito, no). Lo que tiene
  borrador queda como borrador: corre sin actuar (VOZID_SIN_ACTUAR_ apaga el envío directo y prende el freno de envíos). Lo
  demás no se hace. En los dos casos Alma dice qué no hizo y pide que se lo escriban en el chat.
- **Se juzga el turno entero** (todo lo que la persona dice hasta que Alma vuelve a hablar), con un juicio en cada pausa
  para que llegue rápido. Si en la llamada el último veredicto tiene más de 4 s, el Hub espera una vez 1,5 s el de la frase
  que pidió la acción. Cada veredicto trae su orden: un reintento viejo no pisa uno nuevo.
- **Frases que se oyeron cortadas** (Juan, 24-dic-2026). Cuando dos hablan a la vez, la frase se oye cortada y Alma no actúa con
  ella: pide que se la repitan, como una persona («Perdona, se me cortó el audio y todavía no lo envié. ¿Me lo repites?»). Si lo
  dicho fue largo (12 s o 160 letras), dice en qué se quedó y pide solo la última parte; la junta con lo que ya tenía y
  sigue. A la segunda ofrece decirlo en una frase completa o escribirlo en el chat. Siempre dice que todavía no se hizo.
  Un «sí» solo no cuenta como repetirlo. Al colgar, la guardia del «me encargo» no vuelve a pedir lo que Alma dijo que no hizo
  (`guardiaFrenado_`). Vale lo que se oyó al pedirlo, no lo que se diga mientras Alma trabaja (`vozIdTurno_`). Repetida y oída bien, sigue. Una voz claramente
  distinta sigue siendo `otra` («No reconocí tu voz»). Lo que la llamada dejó en segundo plano queda como borrador
  (`vozSecEncolar_` y `vozSeguirGuardar_` lo anotan al pedirse). Platicar y consultar nunca se frenan.
- **Un aparato o varios:** cada aparato tiene su huella y manda sus veredictos; el Hub usa el último del principal, venga
  del iPhone o del iPad.
- **Nunca frena por falta de dato.** Sin huella, sin veredicto reciente, con `tuya` o `dudosa`, lo escrito en el chat o lo
  aprobado en el Centro de mando: todo sigue como antes. De una voz completa solo `otra` frena, y solo con una diferencia clara (otro tono u
  otro timbre); `cortada` solo pide repetir.
- Una herramienta nueva que envía, paga o abre una puerta se agrega a `VOZID_ACTUAN_` (el check `.github/voz-id.js` lo pide).

## Por qué
Lo que actúa no se deshace solo: un mensaje a un huésped, un enlace de pago o el código de una puerta dicho en voz alta. Que
lo decida el código con un dato del aparato (y no la IA de voz) es lo mismo que ya hace la guardia de envíos. Frenar solo
con `otra` evita que un día con gripa o con ruido le quite a Juan su manera de trabajar por voz.

## Dónde vive
- `apps-script/vozid.js`: guarda el veredicto (vozIdGuardar_), decide (vozIdDecide_), frena (vozIdFreno_ y vozIdFrenoLlamada_) y pide que se repita
  (vozIdRepite_).
- `apps-script/agente.js` (primera línea de agEjecutar_), `apps-script/voz.js` (vozEnviarConfirmado_), el router de
  `apps-script/Código.js` (acción vozId), `apps-script/enviodirecto.js` y `apps-script/envioconfirma.js` (sin actuar) y
  `apps-script/turnovivo.js` (el sí a un borrador).
- `alma/inicio.html`: Ajustes › Voice ID abre la pantalla nativa.
- alma-app (otro repo): Alma/VozIDReglas.swift (la huella y el veredicto, con su prueba) y Alma/VozID.swift (escuchar, mandar
  el veredicto y la pantalla para grabar la huella).
- Check: `.github/voz-id.js`.

## Lo que no se toca
- La huella nunca sale del aparato: ni al Hub, ni a la IA, ni al registro.
- Sin dato, no frena (nunca falla cerrado por falta de huella o de red): la guardia de envíos sigue mandando como siempre.
- Lo escrito en el chat y lo aprobado en el Centro de mando no pasan por Voice ID.

## Lo que esto no es
- No es una cerradura biométrica: una voz muy parecida a la de Juan puede pasar como `dudosa`. La protección fuerte sigue
  siendo la de siempre (el sí de Juan en este turno, la ventana para deshacer, el Centro de mando).
- La primera versión escucha en la llamada con Alma dentro de la app. El Modo calle con la voz local todavía no manda
  veredictos (ahí no frena) y una llamada por teléfono a la línea de Alma no tiene Voice ID: siguen como antes hasta su rebanada.
- Una orden muy corta («sí») no alcanza para juzgar: vale el veredicto anterior. Por eso un `otra` reciente sigue frenando el
  «sí» siguiente (lo seguro), y un «sí» corto de otra persona justo después de Juan puede pasar como suyo.
- Los primeros coeficientes del timbre (la inclinación del micrófono) no se comparan, y la huella se graba con el mismo
  modo de audio que la llamada: así la voz de Juan por AirPods o en el carro no sale `otra`.

## Si alguien quiere cambiarlo
Que Voice ID frene también la plática, o que `dudosa` frene, cambia lo que Juan vive en cada llamada: pregúntale antes.
