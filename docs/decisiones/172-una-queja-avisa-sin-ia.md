# 172 · Una queja o una urgencia avisa a una persona sin esperar a la IA, y el agente chico empieza en sombra
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan, 23-dic-2026: quiere un agente específico que conteste a los huéspedes en segundos, con instrucciones claras y limitadas,
y que siempre haya alguien contestando sin depender de la API de Claude. Lo más urgente era lo de antes: con la IA caída o en
su límite, `clasificar_` devuelve AMARILLO por defecto. Una queja dejaba de verse, el turno se reintentaba tres veces y solo
salía un correo de error.

## Decisión
- **Dos interruptores** en Ajustes › Notificaciones (1 enciende, 0 apaga):
  - `CHICO_RED`, la IA no contesta: **encendido de fábrica**. Todo lo que Alma no pudo leer termina en una persona.
  - `CHICO_AVISO`, reglas con la IA sana: **apagado de fábrica**. Solo seguridad y «no puedo entrar» avisan antes de `clasificar_`;
    los demás motivos esperan a la IA, porque las reglas confunden frases inocentes («no tengo internet, llego en uber»).
- **Al primer fallo de la IA**, lo que las reglas fijas (español, inglés y portugués) reconocen avisa por `escalar_` a quien está de
  turno y al principal en su app. Si la IA está sana y lo que falló un momento fue leer Hospitable, solo seguridad y acceso. Uno por conversación y motivo cada 2 h. Agua, luz y gas son tres motivos: uno no calla al otro.
- **La red**: las reglas reconocen lo conocido, pero en tres tandas a ciegas se les escaparon de 16 a 26 quejas. Con la IA caída el
  lado seguro es avisar: todo lo que Alma no pudo leer y sigue sin respuesta en el segundo intento, o a los 5 minutos, avisa
  con su texto. Solo se calla un mensaje que entero es un gracias, un ok, un saludo o un emoji amable (lista cerrada).
- Da igual por qué falló: límite de la cuenta, saldo, 5xx, tiempo, respuesta vacía o que no se pudo leer el hilo. Las consultas
  sin reserva no tienen segundo intento, y por eso la red tiene su propio reloj, cada minuto, aunque la cola esté dormida.
- **Insiste**: sin respuesta en `ESPERA_ROJO_SEG` sale «SIN ATENDER», también al WhatsApp de respaldo (lo urgente, al momento; lo demás, junto: cada hora o cuando ya son 10); si el huésped vuelve a
  escribir y pasa otro rato igual, el tercero. Desde el cuarto, solo si volvió a escribir: cada 10 minutos lo urgente y cada 30 lo demás, sin tope, y
  vuelve el correo «ALMA · error». Con un tope de tres, quien escribía después quedaba mudo hasta 3 horas. En seguridad y acceso solo cuenta la respuesta de una persona, no la de Alma:
  la misma regla del código de emergencia (`contestoPersona_`). Por la API salen Alma y el Hub, y lo dice el registro; sin fila, no cuenta. Responder desde el Hub cierra el caso al momento.
  Pero lo que Alma ya atendió no cuenta como «volvió a escribir», salvo que sea urgente por sí solo («sigo sin poder entrar»): un fallo de un
  minuto dejaba 37 avisos en 6 horas de charla normal; ahora, 2. Si Alma le escribió, el aviso lo dice.
- **Con el equipo gestionando** (los 30 minutos en que Alma se aparta), seguridad y acceso avisan sin esperar. Lo demás, con la IA
  caída, queda en la red y avisa si el equipo no contesta ese mensaje en 5 minutos.
- **Un aviso cuenta solo si un canal confirmó que salió**: `escalar_` lo dice, y si ninguno salió se prueba cada minuto. Se reserva
  con el candado antes de mandar; con el candado ocupado no se manda, y la espera se guarda aparte y se junta después.
- **Una caída larga no es una lluvia** (Juan ya se quejó de demasiadas notificaciones): en el primer momento salen hasta 3 sueltos y
  uno que junta el resto; mientras siga, un resumen cada 10 minutos con los casos nuevos y las insistencias. Va en grupos de 10,
  con al menos 160 letras de cada mensaje («…» si se corta), hasta 50 por pasada; los que no caben salen en el siguiente. El correo «ALMA · error» no sale si la red ya lleva esa conversación. 40 huéspedes en 3 horas pasaron de
  100 a 24 WhatsApp.
- **Lo urgente nunca espera el resumen**: seguridad, acceso y todo lo que escriba quien tuvo un ROJO en las últimas 2 horas sale
  solo y al momento. Un mensaje nuevo que por sí solo es urgente también, aunque el caso ya hubiera avisado; el mismo motivo en
  la misma conversación, como mucho cada 3 minutos (lo de en medio espera en la red y sale al cumplirlos). Con la cola llena, a más tardar en 2 minutos.
- **Dos listas de lo urgente**: la corta sirve siempre; la ancha (`CHICO_ANCHA_`), solo con la IA caída. Suma salud, gas y fuego, intrusos, auxilio
  suelto, quedarse afuera, errores de escritura y lo básico en portugués, francés, alemán e italiano; otro alfabeto cuenta como
  urgente. Marca de más a propósito, y por eso con la IA sana no se usa. Lo que ninguna reconoce sigue saliendo por la red.
- **Un ROJO sin contestar solo calla lo escrito antes de su aviso**: manda el último mensaje pendiente, no el más viejo.
- El aviso cierra con «Contéstale tú» y el enlace a la conversación. Un WhatsApp o una red sin reserva enlaza al Hub: su dirección lleva el teléfono.
- **Si la IA después lo marca ROJO**: el push general y el correo de alertas salen como siempre, y el caso se abre con sus opciones;
  solo no se repite el WhatsApp, y eso si TODOS los mensajes del turno ya habían avisado. Con uno nuevo, el ROJO sale completo.
- **Agente chico en sombra** (`CHICO_SOMBRA`, apagado de fábrica): anota qué habría contestado o subido, el nivel de hoy y los
  tiempos. Sin IA, sin mandar y sin nada del huésped.
- **El contrato** del agente chico: devuelve `{ tema, motivo }` con un tema de la lista o «sube». El código rechaza lo demás y
  escribe el texto con la ficha. En la duda, sube.

## Por qué
Las reglas no entienden todo lo que se puede escribir, pero no se caen con la IA; la red no necesita entender. Un aviso de más cuesta una mirada; uno de
menos, horas sin que nadie se entere. La sombra da números de verdad antes de que el agente chico le conteste a alguien.

## Lo que no se toca
- Al huésped no se le manda nada desde aquí. `verificar_` (qué pasa si no contesta: Decisión 177), la guardia de envíos y ElevenLabs siguen igual.
- Lo privado, la familia, el equipo y los contactos con ficha quedan fuera. Una regla sola no avisa de un WhatsApp sin reserva
  (espera al router). La red sí avisa, pero **sin nombre ni texto**: con la IA caída nadie revisó si es algo personal y el router
  lo da por «reserva». Dice «Alguien sin reserva escribió», con el Hub como enlace; en un aviso junto van contados, aunque sean todos.
- En un aviso junto, el permiso se mira conversación por conversación: cada quien recibe solo las que puede ver.
- En MODO SOMBRA Alma no avisa a nadie, tampoco por aquí.
- Las reglas nunca bajan un nivel: solo agregan un aviso.
- Límite conocido: en una consulta sin reserva leída de la copia guardada del Hub, el mensaje no trae fuente. Si alguien contestó
  directo en Airbnb puede salir un «SIN ATENDER» de más. Falla hacia avisar, nunca hacia callar.

## Dónde vive
- `apps-script/agentechico.js`: las reglas, la red, el contrato, el aviso, la sombra y su robot.
- `apps-script/Código.js`: los puntos de entrada en procesarTurno_, reintentar_ y avisarRojo_, lo que escalar_ y correo_ devuelven, el minuto de la red en procesarCola y procesarColaPronto, y el robot chico_sombra.
- `apps-script/codigoaviso.js`: contestoPersona_, la única regla de si un mensaje nuestro lo mandó una persona.
- `apps-script/codigoemergencia.js`: emergenciaAtendida_, que cierra el caso cuando alguien responde desde el Hub.
- `apps-script/llaves.js`: los tres interruptores en Ajustes (Notificaciones y Diagnóstico).

## Cómo se cuida
- `.github/agente-chico.js` (en `estandares.yml`): la tabla de frases de queja y de inocentes parecidas, la IA caída, un solo
  aviso, la cola minuto a minuto con el límite de la cuenta, la insistencia sin tope, las frases urgentes en plena caída, el resumen legible, el equipo gestionando, canales que no salen, el candado ocupado, 40 huéspedes en 3 horas, un mensaje nuevo tras un ROJO, que ningún camino del aviso llegue a la IA, que apagado sea igual que sin el archivo y que cada caso caiga sin su arreglo.
