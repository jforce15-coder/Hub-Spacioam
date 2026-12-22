# 151 · Voice ID: Alma reconoce la voz de Juan solo para lo que actúa
**Estado:** vigente
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan (para qué) · Claude (técnica: cómo)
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
  y manda `tuya`, `dudosa` u `otra` (acción `vozId`). Lo que Alma oye mientras ella habla no cuenta. «Poca» (muy poca voz)
  no se manda.
- **Frena el código, no la IA** (`apps-script/vozid.js`, al principio de `agEjecutar_` y en `enviar_confirmado`). En un
  turno de voz (llamada, Modo calle o lo que la voz dejó en segundo plano), lo que envía, paga o da el código de una puerta
  se frena si el último veredicto es `otra` y tiene menos de 2 minutos. Lo que tiene borrador queda como borrador (se
  confirma tocando en Pendientes o escribiendo); lo demás no se hace y Alma pide que se lo pidan por escrito.
- **Nunca frena por falta de dato.** Sin huella, sin veredicto reciente, con `tuya` o `dudosa`, lo escrito en el chat o lo
  aprobado en Pendientes: todo sigue como antes. Por eso solo `otra` frena, y solo con una diferencia clara (otro tono u
  otro timbre).
- Una herramienta nueva que envía, paga o abre una puerta se agrega a `VOZID_ACTUAN_` (el check `.github/voz-id.js` lo pide).

## Por qué
Lo que actúa no se deshace solo: un mensaje a un huésped, un enlace de pago o el código de una puerta dicho en voz alta. Que
lo decida el código con un dato del aparato (y no la IA de voz) es lo mismo que ya hace la guardia de envíos. Frenar solo
con `otra` evita que un día con gripa o con ruido le quite a Juan su manera de trabajar por voz.

## Dónde vive
- `apps-script/vozid.js`: guarda el veredicto (vozIdGuardar_), decide (vozIdDecide_) y frena (vozIdFreno_ y vozIdFrenoLlamada_).
- `apps-script/agente.js` (primera línea de agEjecutar_), `apps-script/voz.js` (vozEnviarConfirmado_) y el router de
  `apps-script/Código.js` (acción vozId).
- `alma/inicio.html`: Ajustes › Voice ID abre la pantalla nativa.
- alma-app (otro repo): Alma/VozIDReglas.swift (la huella y el veredicto, con su prueba) y Alma/VozID.swift (escuchar, mandar
  el veredicto y la pantalla para grabar la huella).
- Check: `.github/voz-id.js`.

## Lo que no se toca
- La huella nunca sale del aparato: ni al Hub, ni a la IA, ni al registro.
- Sin dato, no frena (nunca falla cerrado por falta de huella o de red): la guardia de envíos sigue mandando como siempre.
- Lo escrito en el chat y lo aprobado en Pendientes no pasan por Voice ID.

## Lo que esto no es
- No es una cerradura biométrica: una voz muy parecida a la de Juan puede pasar como `dudosa`. La protección fuerte sigue
  siendo la de siempre (el sí de Juan en este turno, la ventana para deshacer, Pendientes).
- La primera versión escucha en la llamada con Alma. El Modo calle con la voz local todavía no manda veredictos: ahí sigue
  como antes hasta su rebanada.

## Si alguien quiere cambiarlo
Que Voice ID frene también la plática, o que `dudosa` frene, cambia lo que Juan vive en cada llamada: pregúntale antes.
