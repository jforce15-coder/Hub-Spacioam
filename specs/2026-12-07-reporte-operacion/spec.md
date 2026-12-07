# Spec: reporte-operacion
## Problema
Juan no sabe cómo estuvo la operación el día anterior sin preguntar tema por tema. «Todos los días tengamos indicadores del día anterior, cómo estuvo el día anterior, y al final de mes tengamos un indicador de la operación de cómo estuvo el mes» (Juan, 7-dic-2026).
## Solución
Cada mañana aparece en Centro de mando › Reportes › Spacio AM › Operación el **Reporte de la operación** de ayer: nueve indicadores con su número, sus partes y su detalle (qué propiedad, qué reserva), y arriba un análisis corto en lenguaje simple. El día 1 aparece además el del mes que cerró, con los mismos indicadores sumados y la comparación con el mes anterior. Los números los cuenta el código; la IA solo escribe el análisis encima de esos números. Nadie recibe mensajes por esto.
## Historias de usuario
### H1 · Ver cómo estuvo ayer (P1)
Como administrador principal, abro Reportes › Spacio AM › Operación y veo el reporte de ayer con sus nueve indicadores.
**Por qué esta prioridad:** es el pedido central.
**Prueba sola:** con datos inventados de un día, la página muestra los nueve indicadores con su número.
**Escenarios:** 1. **Dado** que ayer hubo 2 cancelaciones, **cuando** abro el reporte de hoy, **entonces** veo «Cancelaciones 2» y al tocarlo, las dos propiedades.
### H2 · Cada indicador con su detalle (P1)
Como administrador principal, toco un indicador y veo qué propiedad y qué reserva lo explican.
**Prueba sola:** el indicador de promesas muestra cuál se cumplió tarde y cuál venció, con su propiedad y su tipo.
### H3 · Clasificado como lo pidió Juan (P1)
Como administrador principal, veo: cancelaciones; huéspedes sin respuesta (y los que respondimos tarde); promesas (cumplidas a tiempo, tarde, sin cumplir, en plazo); preguntas sin contestar; problemas para entrar; huéspedes con problemas de limpieza; el equipo de limpieza (programadas, hechas, a tiempo, faltaron, calidad); daños (graves, leves, sin clasificar); consultas y su % convertido en reserva.
**Prueba sola:** cada indicador sale de su propia función con datos inventados (revisión con dobles).
### H4 · Nunca un número inventado (P1)
Como administrador principal, si una fuente no contestó o no existe, el indicador dice «sin dato todavía» y por qué, en vez de un cero.
**Prueba sola:** con Epi caído, el equipo de limpieza y los daños dicen «sin dato todavía (Epi no contestó)».
### H5 · El análisis corto (P2)
Como administrador principal, arriba leo en 3 a 5 frases lo importante del día, sin números que no estén en el reporte.
**Prueba sola:** un análisis que trae un número que no está en el reporte se descarta y la página sale sin él.
### H6 · El mes (P2)
Como administrador principal, el día 1 veo el reporte del mes que cerró: los mismos indicadores sumados, cuántos días tuvieron dato y la comparación con el mes anterior (si hay).
**Prueba sola:** con 3 días guardados de noviembre y 2 de octubre, el reporte de noviembre suma los 3 y compara con octubre.
### H7 · Llega solo y se guarda para siempre (P1)
Como administrador principal, no tengo que pedirlo: llega cada día a las 7:00 (Guatemala) y el del mes el día 1; las entregas de antes siguen ahí.
**Prueba sola:** la vuelta de cada hora a las 7:00 lo arma una vez; a las 8:00 no lo repite.
## Requisitos
- **R-01**: Cada indicador lo cuenta una función de código sin IA (determinística).
- **R-02**: Una fuente que falla deja su indicador en «sin dato todavía» con la razón; nunca un cero inventado.
- **R-03**: La IA se usa una vez por reporte (una al día, otra al mes) y solo para el análisis; si su texto trae un número que no está en el reporte, se descarta.
- **R-04**: Solo el administrador principal ve el reporte (Reportes ya es solo suyo); vive en la hoja privada; nada al repo.
- **R-05**: Alma no le escribe a nadie al armarlo.
- **R-06**: Los umbrales son un solo número cada uno: respondido tarde = más de 60 min (`ROP_TARDE_MIN_`); limpieza a tiempo = formulario antes de las 15:00 (`ROP_LISTA_H_`); hora = 7 de Guatemala (`ROP_HORA_`).
## Éxito medible
- **E-01**: Juan lee cómo estuvo el día en menos de un minuto (análisis + números grandes).
- **E-02**: Ningún indicador muestra un número que el código no contó.
## Supuestos
- «Sin respuesta» = el huésped escribió ayer y, a la hora del reporte, nadie le había contestado (y Alma no lo marcó «no requiere respuesta») tras esperar más de 60 min. «Respondido tarde» = la respuesta llegó después de 60 min. Solo se mira el último mensaje de cada conversación (lo que guarda la bandeja).
- «Pregunta sin contestar» = un mensaje del huésped con pregunta (signo «?» o palabra de pregunta) que no recibió ningún mensaje nuestro después, o al que solo le prometimos y la promesa venció.
- «Problemas para entrar» = pidió su código y no constaba enviado, se usó el código de emergencia, una alerta roja por no poder entrar o una promesa de acceso vencida. Si de verdad se quedó afuera no lo sabe ningún sistema (siguiente paso).
- «Daño grave» = Epi dice «Hay que reemplazar» o la descripción habla de agua, fuego, electricidad, plagas o algo que ya no funciona; «leve» = «Se puede reparar»; lo demás, «sin clasificar».
- «Consulta convertida» = una consulta que empezó ese día (o ese mes) y ya es reserva a la hora del reporte. El % del mes es el que vale: una consulta puede reservar días después.
## Siguientes pasos (sin dato todavía)
- Si el huésped de verdad no pudo entrar: hoy no hay un registro de «entró» (la cerradura no lo informa al Hub).
- Respuestas tarde dentro de una misma conversación: la bandeja guarda solo el último mensaje; para medir cada mensaje habría que guardar el hilo de las reservas como ya se guarda el de las consultas.
- La lista de entregas de un reporte vive en una celda: alcanza para unos 3 años de reportes diarios.
