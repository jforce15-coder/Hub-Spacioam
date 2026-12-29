# Spec: Trips › Planificar viajes en grupo

Proyecto del registro pjmxq4st9f315 (Alma App › Trips), issue #2010. Kit: construir. Versión corta para el repo público: sin
lo que Juan dijo palabra por palabra ni datos de personas o viajes reales.

## Problema
Un viaje en grupo hoy se arma en un chat: las fechas se discuten en un hilo, los vuelos llegan en capturas, las ideas se
pierden y nadie sabe qué falta. Alma ya conoce los vuelos de la persona (`apps-script/viajes.js`), pero solo los suyos y
solo los vuelos: no hay un lugar donde el grupo vea el viaje completo.

## Solución
El **Módulo** **Trips** en alma-app (`Trips/`), con su pantalla principal: el **Viaje en grupo**. Arriba, el destino, las
fechas y quién va (con la cuenta regresiva); en el centro, el **Plan por día** (cada día con lo que se hace, dónde se duerme y
quién llega o sale ese día); y en pestañas abajo: **Ideas** (se proponen y se votan), **Llevar** (la lista de lo que hay que
llevar, con quién lo lleva) y **Vuelos** (el vuelo de cada persona que lo comparta).

- **Fase 1 (ya):** todo lo que se ve y se siente, con un viaje de ejemplo que vive en el teléfono (lugares y personas
  inventados), detrás de la interfaz `TripsServidor`. Mis propios vuelos sí salen de verdad, de la acción `viajes` del Hub.
- **Fase 2 (espera las preguntas de Juan):** el servidor de verdad, viajes reales con invitación, avisos y Alma que arma y
  resume el plan.
- **Fase 3 (espera a Juan):** Trips como **App aparte** («Trips by Alma»).

## Historias de usuario
### H1 · Ver mis viajes (P1)
Como administrador principal, puedo abrir Trips desde el menú de Alma y ver mis viajes en grupo, el próximo primero, con
su destino, sus fechas y cuántos días faltan.
**Por qué esta prioridad:** es la puerta: sin ella no se llega a nada más.
**Prueba sola:** con el viaje de ejemplo, Trips abre y lo muestra con su cuenta regresiva.
**Escenarios:** 1. **Dado** que tengo un viaje en 12 días, **cuando** abro Trips, **entonces** lo veo arriba con «Faltan 12 días».
2. **Dado** un viaje que ya pasó, **cuando** abro Trips, **entonces** baja a «Viajes pasados».

### H2 · El plan por día (P1)
Como miembro de un viaje, puedo ver el plan día por día: qué se hace, dónde se duerme y quién llega o sale ese día.
**Por qué esta prioridad:** es la razón de Trips: el viaje entero en una sola vista.
**Prueba sola:** el viaje de ejemplo muestra cada día con sus actividades y su alojamiento.
**Escenarios:** 1. **Dado** un viaje de 4 días, **cuando** lo abro, **entonces** veo 4 días en orden, hoy marcado si el viaje ya empezó.
2. **Dado** que una persona llega el día 2, **cuando** veo ese día, **entonces** aparece «llega» con su cara.

### H3 · Proponer y votar ideas (P1)
Como miembro de un viaje, puedo proponer una idea (un lugar, una cena, una excursión), votarla y, si el grupo la elige,
pasarla a un día del plan.
**Por qué esta prioridad:** decidir en grupo es lo que más se pierde en el chat.
**Prueba sola:** en el ejemplo, propongo una idea, la voto y la paso al día 3.
**Escenarios:** 1. **Dado** una idea con 3 votos, **cuando** voto, **entonces** sube a 4 y queda arriba de las que tienen menos.
2. **Dado** una idea elegida, **cuando** la paso al día 3, **entonces** sale en el plan de ese día y ya no en Ideas.

### H4 · Lo que hay que llevar (P2)
Como miembro de un viaje, puedo ver y marcar la lista de lo que hay que llevar, y apuntarme a llevar algo del grupo.
**Por qué esta prioridad:** útil, pero el viaje se puede planear sin ella.
**Prueba sola:** en el ejemplo, marco «cargador» como listo y me apunto a «botiquín».
**Escenarios:** 1. **Dado** «botiquín» sin dueño, **cuando** me apunto, **entonces** sale mi cara junto a él.

### H5 · Mi vuelo en el viaje (P2)
Como miembro de un viaje, veo mis vuelos que coinciden con las fechas del viaje (los que Alma ya leyó de mi correo) y puedo
decidir compartirlos con el grupo.
**Por qué esta prioridad:** reusa lo que ya existe; da mucho valor con poco trabajo.
**Prueba sola:** con un vuelo mío dentro de las fechas, aparece en «Vuelos» como «solo tú lo ves» hasta que lo comparto.
**Escenarios:** 1. **Dado** un vuelo mío fuera de las fechas, **cuando** abro Vuelos, **entonces** no aparece.
2. **Dado** un vuelo compartido, **cuando** otro miembro abre el plan, **entonces** ve «llega 14:30 hora de Madrid» en ese día.

### H6 · Pedírselo a Alma (P3)
Como administrador principal, puedo decirle a Alma «arma el plan del viaje» o «¿qué falta del viaje?» y ella propone días e
ideas, o me dice en pocas líneas lo que falta (vuelos sin compartir, días vacíos, cosas sin dueño).
**Por qué esta prioridad:** necesita la fase 2 (viajes de verdad) para valer la pena.
**Prueba sola:** con el viaje de ejemplo, «¿qué falta?» devuelve la lista corta.

### H7 · Invitar al grupo (P3, fase 2)
Como administrador principal, puedo invitar personas a un viaje; al entrar ven el mismo plan y lo que cambia les llega como
un solo aviso por viaje.
**Por qué esta prioridad:** depende de dónde se guardan los viajes y de quién puede entrar (preguntas a Juan).

## Requisitos
- **R-01**: Trips vive en su carpeta de alma-app, se declara primero en `Ecosistema.json` y no importa nada de otro módulo;
  habla con Alma solo por `TripsVentanilla` y con los datos solo por `TripsServidor` (Decisión 065 y 067).
- **R-02**: En la fase 1 nada sale del teléfono, salvo pedir mis vuelos al Hub con la acción `viajes` que ya existe.
- **R-03**: Un vuelo de una persona nunca lo ve el grupo si ella no lo comparte (hoy cada quien ve solo los de su correo).
- **R-04**: Las horas de un vuelo se muestran en la hora del aeropuerto, como ya lo hace `viajes.js` («11:45 hora de París»).
- **R-05**: Compartir el viaje en un club va por la **Puerta a Clubs**; Trips no guarda conversaciones entre personas.
- **R-06**: Trips no cobra, no paga ni mueve dinero. Llevar las cuentas del grupo queda para la fase 2, si Juan lo elige.
- **R-07**: Una sola pantalla en el teléfono: lo del viaje arriba y las pestañas abajo, sin bajar para llegar a los controles.

## Éxito medible
- **E-01**: Desde el inicio de Alma se llega al plan de un viaje en 2 toques o menos.
- **E-02**: Un miembro sabe qué toca hoy y mañana sin abrir ningún chat.
- **E-03**: Trips abre casi al instante (el viaje guardado en el teléfono se ve antes de pedir nada a la red).

## Supuestos
- La fase 1 usa un viaje de ejemplo, igual que Clubs, hasta que Juan responda las preguntas de la fase 2.
- El nombre «Trips» es el que tiene el proyecto en el registro; en la App Store sería «Trips by Alma» (regla de las apps aparte).
- Lo visual de la pantalla principal se elige en el banco de prueba de T1 (A · B · C). Como el pedido llegó por Alma, Claudio
  elige y lo cuenta.
