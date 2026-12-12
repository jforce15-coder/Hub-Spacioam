# Spec: cuatro-fantasticos
## Problema
El 11-dic Juan pidió 3 agentes con navegador y tuvo que hacer de mensajero entre «tres salas que no se hablan». Los
ayudantes que esperaban quedaban abiertos y, al volver, recargaban todo su contexto: lo más caro del día. Juan, 12-dic:
«que no se queden activos sin hacer nada; o se ponen en sleep o se reconectan solo cuando lo necesitan, y que se vea el
ahorro».
## Solución
Un interruptor que enciende a 4 agentes fijos por un tiempo y con topes que pone el Hub. Cada uno persigue un solo objetivo
(el pedido), duerme cuando espera y despierta con una nota corta, se detiene en el pago para que Juan pague en su aparato,
manda mensajes solo con Hora loca (y por la guardia de envíos) y se apaga todo de golpe con un botón o con «Alma, apaga a
los 4». Una píldora con 4 puntitos (naranja, verde, azul, blanco) muestra qué hace cada uno y cuánto lleva.
## Historias de usuario
### H1 · Encender por un rato (P1)
Como administrador principal, puedo encender a Los 4 Fantásticos por 1 h y darles «una hora más» con un toque.
**Por qué esta prioridad:** sin bandera no hay nada que apagar ni que medir.
**Prueba sola:** robot cuatro_seco: encender, adelantar el reloj 61 min → se apagaron solos.
**Escenarios:** 1. **Dado** que están apagados, **cuando** los enciendo, **entonces** quedan encendidos 1 h. 2. **Dado** que les quedan 10 min, **cuando** toco «una hora más», **entonces** les quedan 70 min.
### H2 · Cambiar el tiempo y los topes (P1)
Como administrador principal, puedo cambiar en Ajustes › Los 4 Fantásticos el tiempo encendidos y los dos topes; nadie más puede.
**Por qué esta prioridad:** Juan lo pidió explícito y es lo que controla el gasto.
**Prueba sola:** con otra cuenta de administrador, Ajustes no muestra la página y el Hub se niega.
**Escenarios:** 1. **Dado** que cambio el tope del día a 45, **cuando** los 4 gastan 45, **entonces** se detienen.
### H3 · Máximo 4 y cola (P1)
Como administrador principal, puedo pedir varias cosas: nunca hay más de 4 trabajando y lo demás espera en la cola.
**Por qué esta prioridad:** el tope de gasto depende de esto.
**Prueba sola:** dos pedidos seguidos: el segundo dice «en la cola, posición 1».
### H4 · Topes de gasto (P1)
Como administrador principal, sé que un pedido no pasa de 3 US$ ni el día de 30 US$ (de fábrica): al llegar, el agente entrega lo que tiene y se cierra.
**Prueba sola:** simulacro: un paso que pasa el tope cierra al agente con un informe «llegó al tope».
### H5 · Modo descanso con ahorro (P1)
Como administrador principal, veo que un agente que espera (una página, una aprobación, un pago) duerme con una nota y despierta con ella, y veo cuánto se ahorró.
**Prueba sola:** simulacro: duerme esperando una página, despierta con la nota; el ahorro del día sube.
### H6 · Foco (P1)
Como administrador principal, sé que cada paso de un agente sirve al pedido: lo que no sirve se niega y, si se traba, lo dice y espera.
**Prueba sola:** un paso sin relación con el objetivo sale «negado»; tres seguidos → trabado.
### H7 · Progreso (P2)
Como administrador principal, veo el avance de cada uno (0 a 100 % y el paso actual) y, al tocarlos, qué hace cada uno.
**Prueba sola:** la acción cuatro de la app devuelve rol, color, estado, progreso y paso de los 4.
### H8 · Aprobar pago (P1)
Como administrador principal, cuando un agente llega a un pago me aparece «Aprobar pago» (qué, sitio, monto) y pago yo con Apple Pay o Google Pay en mi aparato; el agente nunca ve ni guarda datos de tarjeta.
**Prueba sola:** simulacro: el agente se detiene con el aviso; un número de tarjeta en su nota se niega.
### H9 · Mensajes y Hora loca (P1)
Como administrador principal, con Hora loca encendida los 4 mandan mensajes sin pedirme el sí a cada uno, siempre por la guardia de envíos y anotados en el informe; fuera de Hora loca, me los dejan para mi sí al texto exacto.
**Prueba sola:** simulacro: el mismo mensaje sale «propuesta» sin Hora loca y «guardia» con ella.
### H10 · Apagar todo de golpe (P1)
Como administrador principal, apago a los 4 con un botón o diciendo «Alma, apaga a los 4»: nadie da otro paso y lo pendiente queda como informe.
**Prueba sola:** apagar con un agente durmiendo y uno en la cola → dos informes con lo pendiente; la tarea del navegador se cancela.
### H11 · Informes (P2)
Como administrador principal, abajo del panel veo los informes de cada sesión: qué ejecutaron, qué tienen pendiente, dónde se trabaron, los mensajes que salieron, lo que costó y lo que se ahorró.
**Prueba sola:** después del simulacro, la hoja de informes tiene filas terminado, trabado, tope, mensaje y apagado.
## Requisitos
- **R-01**: Solo el administrador principal enciende, apaga, cambia topes y ve el panel.
- **R-02**: El Hub (no el agente) revisa la bandera, los topes y el foco antes de cada paso.
- **R-03**: Ningún dato de tarjeta, contraseña, código ni llave pasa por un agente, con o sin Hora loca.
- **R-04**: La bandera y Hora loca vencen solas.
- **R-05**: El motor (T1) no lanza agentes ni gasta: se prueba en seco.
- **R-06**: Lo que pinta la píldora (estado, progreso, color) sale del Hub; el diseño lo elige Juan en el banco (T3).
## Éxito medible
- **E-01**: Ningún pedido pasa su tope de tarea en más de lo que cuesta un paso.
- **E-02**: Ningún agente queda «trabajando» más de 10 minutos sin un paso nuevo.
- **E-03**: Cada despertar suma un ahorro estimado mayor que 0 cuando el agente tenía contexto.
- **E-04**: Al apagar, el 100 % de lo pendiente queda en un informe.
## Supuestos
- La «tarea» del tope de 3 US$ es el pedido entero (suma lo de los 4).
- Un Coordinador lleva un pedido a la vez; el siguiente pedido espera en la cola.
- Solo el principal ve la píldora y el panel (es su equipo, como el Equipo de agentes).
- Hora loca dura el mismo tope de horas que el encendido (1 h de fábrica).
