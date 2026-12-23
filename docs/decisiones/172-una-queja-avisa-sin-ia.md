# 172 · Una queja o una urgencia avisa a una persona sin esperar a la IA, y el agente chico empieza en sombra
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan, 23-dic-2026: quiere un agente específico que conteste a los huéspedes en segundos, con instrucciones claras y limitadas,
y que siempre haya alguien contestando sin depender de la API de Claude. Lo más urgente era lo de antes: con la IA caída o en
su límite, `clasificar_` devuelve AMARILLO por defecto. Una queja dejaba de verse, el turno se reintentaba tres veces y solo
salía un correo de error.

## Decisión
- **Aviso sin IA** (`CHICO_AVISO`, apagado de fábrica): reglas fijas en español, inglés y portugués leen el mensaje antes de
  `clasificar_` y al primer fallo de `reintentar_`. Si ven una queja o una urgencia, avisan por `escalar_` a quien está de
  turno y al principal en su app. Uno por conversación y motivo cada 2 h, reservado con el candado antes de mandar.
- Si la IA después lo marca ROJO, ese mensaje no vuelve a avisar: se abre el caso con sus opciones y, si es de acceso, sale
  solo el dato nuevo.
- **Agente chico en sombra** (`CHICO_SOMBRA`, apagado de fábrica): anota qué habría contestado o subido, el nivel de hoy y los
  tiempos. Sin IA, sin mandar y sin nada del huésped.
- **El contrato** del agente chico: devuelve `{ tema, motivo }` con un tema de la lista o «sube». El código rechaza lo demás y
  escribe el texto con la ficha. En la duda, sube.

## Por qué
Las reglas no entienden todo lo que se puede escribir, pero no se caen con la IA. Un aviso de más cuesta una mirada; uno de
menos, horas sin que nadie se entere. La sombra da números de verdad antes de que el agente chico le conteste a alguien.

## Lo que no se toca
- Al huésped no se le manda nada desde aquí. `verificar_`, la guardia de envíos y ElevenLabs siguen igual.
- Un WhatsApp sin reserva espera al router: podría ser de la vida personal de Juan (lo privado).
- En MODO SOMBRA Alma no avisa a nadie, tampoco por aquí.
- Las reglas nunca bajan un nivel: solo agregan un aviso.

## Dónde vive
- `apps-script/agentechico.js`: las reglas, el contrato, el aviso, la sombra y su robot.
- `apps-script/Código.js`: los puntos de entrada en procesarTurno_, reintentar_ y avisarRojo_, y el robot chico_sombra.
- `apps-script/llaves.js`: los dos interruptores en Ajustes › Llaves.

## Cómo se cuida
- `.github/agente-chico.js` (en `estandares.yml`): la tabla de frases de queja y de inocentes parecidas, la IA caída, un solo
  aviso, que ningún camino del aviso llegue a la IA, que apagado sea igual que sin el archivo y que cada caso caiga sin su arreglo.
