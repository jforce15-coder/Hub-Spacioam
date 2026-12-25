# Recibir: Trips › Planificar viajes en grupo

**Pedido tal cual:** el proyecto del registro «Trips › Planificar viajes en grupo (spec)» (Alma App › Trips), que Juan mandó
seguir por Alma el 21-dic-2026 (issue #2010). Lo que Juan dijo con sus palabras vive en el registro de proyectos, que es privado;
aquí va la versión corta para el repo público, sin nombres de personas ni de viajes reales.

**En una frase, con palabras del glosario:** un **Módulo** nuevo de la app de Alma, **Trips**, donde un grupo de personas planea
un **Viaje en grupo** en un solo lugar: fechas, quién va, el plan por día, dónde se duermen, los vuelos de cada uno, lo que hay
que llevar y las ideas que se votan.

**Para quién es y qué le pasa hoy:** para el administrador principal y la gente con la que viaja. Hoy un viaje en grupo se
planea en un chat: las fechas, los vuelos y las ideas se pierden entre mensajes (el mismo dolor que dio vida a **Clubs**,
`specs/2026-12-16-clubs-grupo-privado/spec.md`).

**Qué se sabe ya (hechos con su fuente):**
- Alma ya lee los vuelos de la persona desde su correo y los guarda por confirmación, con la hora local de cada aeropuerto,
  cuándo abre el check-in y el pase de abordar (`apps-script/viajes.js`, acción `viajes`). Cada persona ve solo los de SU correo.
- En la app, el botón del avión del inicio y la tarjeta del vuelo ya muestran esos viajes (`viajes.js`, issue #376).
- El Ecosistema de Alma pide que cada módulo viva en su carpeta de alma-app, hable con Alma solo por su **Ventanilla** y nunca
  importe a otro módulo (Decisión 065 y 067; `alma-app/Ecosistema.json`, `.github/ecosistema.py`).
- Clubs ya resolvió cómo empezar sin servidor: fase 1 con un grupo de ejemplo en el teléfono detrás de la interfaz
  `ClubsServidor`; fase 2 el servidor de verdad, después de las preguntas a Juan.
- Lo social entre módulos pasa por la **Puerta a Clubs**: ningún módulo arma su propia red.

**Qué no se sabe todavía:** dónde se guardan los viajes compartidos, quién puede entrar a un viaje (solo gente con la app de
Alma o cualquiera con un enlace) y si se llevan las cuentas de lo que pagó cada uno. Van como preguntas de la fase 2
(`aclaraciones.md`).
