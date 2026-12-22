# 166 · Toda decisión trae sus opciones, y lo que no se puede decidir es una notificación
**Estado:** vigente
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan (qué) y Claude (cómo)

## Contexto
Juan: «cuando me meto a decidir, en los 4 fantásticos me dice que lo hable con Claudio y que lo vea en el centro de mando; y en
el centro de mando, en Decidir, solo me dice que inicie un chat con Claudio. No me dice qué opciones hay ni qué está pasando. Si
tengo que decidir algo, necesito igual ABC en todo. Opción 1, 2 o 3 o pon tu propia versión, la misma dinámica».
Los dos callejones salían de lo mismo: la pregunta de Claudio viajaba sin contexto ni opciones. La isla solo podía ofrecer «Ver
la duda» (que abría el mismo aviso) y Decidir solo «Sí · No · Nota» con «Háblalo con Claudio». Y 39 de las 46 cosas que
«esperaban a Juan» eran un «Claudio no pudo…» técnico.

## Decisión
- **La pieza de decisión** es una sola, igual en la isla de Los 4, el Centro de mando y el chat: qué pasa, de 2 a 5 opciones
  (A · B · C) con la recomendada y su porqué, y **Tu propia versión**, escrita o dictada, por el camino de siempre.
- **Una sola puerta a Decidir** (`decisionRepartir_`): sin qué pasa o sin 2 opciones, la tarjeta va a Notificaciones.
- **En el origen**, lo que pide algo y llega sin opciones se arma UNA vez con el modelo barato y se guarda (`decisionOrigen_`,
  `decisionMicroArmar_`). Lo viejo lo arma la limpieza de cada 15 minutos, 8 por pasada y 3 intentos como mucho. Si el texto no
  pide decidir nada, queda anotado y no se vuelve a intentar.
- **Un fallo técnico de Claudio no es de Juan** (`decisionFalloTecnico_`): sale de Decidir. Si lo que falta solo lo da él (una
  llave, un permiso, un pago), sigue siendo suyo.
- **Tres clases**: Desarrollo · Operativas · Administrativas (`decisionGrupo_`), en ese orden; la que trae algo urgente sube.
- Lo que solo Juan puede hacer lleva también opciones: «Ya lo hice», «Hazlo tú si se puede», «Ya no hace falta».

## Por qué
- Es el escalón 1 de la pirámide: una decisión sin opciones no se puede mostrar, así que nadie tiene que acordarse.
- Armarla una vez cuesta una llamada corta al modelo barato; volver a armarla en cada apertura costaría siempre y cambiaría el texto.

## Lo que no se toca
- **Las opciones que arma el modelo nunca son el sí a un texto** para un huésped, socio, proveedor o el equipo: «envíale…» se
  cambia por «Prepárame el mensaje y lo apruebo» (`decisionOpcionSegura_`), y `pendResponder_` se lo recuerda a quien la recibe.
- El modelo no corre con el candado tomado (`paraClaudeRespuesta_` avisa después de soltarlo).
- Las opciones que ya venían no se cambian ni una letra: algunas son la acción exacta («Sí, mándalo»).
- Ninguna opción manda a otro lado («háblalo con…», «ver la duda»): `DECISION_CALLEJON_`.

## Dónde vive
- `apps-script/decisionpieza.js` (la pieza, la puerta, las clases y el armado)
- `apps-script/pendientes.js` (pendCrear_ y pendItems_)
- `apps-script/microproyectos.js` (microTarjetas_)
- `apps-script/paraclaude.js` (paraClaudeRespuesta_)
- `apps-script/mensajes.js` (MENSAJE_SOLO_LEER_)
- `js/sa-nav.js` (pvDecide, pvClase, pvParaTi y pendOpciones)
- `js/sa-destino.js` (tuVersion)
- Revisión: `.github/decision-con-opciones.js`
