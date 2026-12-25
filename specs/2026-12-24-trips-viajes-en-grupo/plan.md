# Plan: Trips › Planificar viajes en grupo

**Archivos (alma-app):**
- `Ecosistema.json`: Trips como módulo (`carpeta: Trips`, `prefijo: Trips`, `dentro_de_alma: true`, `app_aparte: null`), con
  su parte del Núcleo común (tema, roca) y su ventanilla de prueba.
- `Trips/TripsModelo.swift`: Viaje, Día, Actividad, Alojamiento, Idea (con votos), Cosa para llevar, Miembro, Vuelo compartido.
- `Trips/TripsReglas.swift`: la lógica sin pantalla (cuenta regresiva, próximo viaje, días del plan, orden de ideas por votos,
  pasar una idea a un día, qué vuelo cae en las fechas, «qué falta»). Su prueba: `Pruebas/Trips/main.swift`, paso «Probar Trips»
  en `testflight.yml`.
- `Trips/TripsServidor.swift` (la interfaz) y `Trips/TripsServidorEjemplo.swift` (el viaje de ejemplo, sin red).
- `Trips/TripsVentanilla.swift` (lo que Trips le pide a Alma: mis vuelos, abrir la Puerta a Clubs) y, en Alma,
  `Alma/TripsEnAlma.swift` (la ventanilla de verdad, que llama a la acción `viajes`).
- `Trips/TripsVista.swift` (mis viajes), `Trips/TripsViajeVista.swift` (el viaje: cabecera, plan por día y pestañas).
- La entrada desde el menú de Alma.

**Archivos (Hub):** en la fase 1, ninguno de código: este rastro, el glosario y el banco de prueba en Alma › Pruebas. En la
fase 2, `apps-script/trips.js` (acciones `trips_*`) y su hoja, después de las preguntas.

**Datos:** fase 1, ninguno nuevo: el viaje de ejemplo vive en el teléfono y mis vuelos salen de `ALMA_VIAJES` por la acción
`viajes` (ya filtra por el correo de la persona). Fase 2: una hoja o espacio por viaje, según la pregunta 1.

**Contra la constitución:**
- Una palabra, un significado: «Trips» y «Viaje en grupo» entran al glosario en este PR.
- Pregunta primero: las tres ramas que cambian lo que se paga, a quién le llega o el dinero quedan para Juan (aclaraciones.md).
- Lo visual se decide mirando: la pantalla principal va con banco A · B · C antes de construirla (T1).
- Rebanadas verticales: cada tarea se prueba sola, con «Probar Trips» y su Cómo probarlo.
- Datos privados: nada de personas ni viajes reales en el repo; el ejemplo usa nombres inventados.

**Riesgos y cómo se cuidan:**
- Que Trips importe algo de Clubs o de Alma: lo frena «Probar que un módulo no importa a otro» (`.github/ecosistema.py`).
- Que un vuelo privado se vea en el grupo: compartir es un toque explícito por vuelo; la regla tiene su prueba en `Pruebas/Trips`.
- Horas mal en otro país: se usan `sale_utc`/`llega_utc` y la zona que ya da `viajes.js`, nunca la de Guatemala por defecto.
- Que abra lento: el viaje se pinta desde lo guardado y la red llega después (playbook del equipo Velocidad).
