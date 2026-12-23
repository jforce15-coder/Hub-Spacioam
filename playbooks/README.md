# Playbooks de Desarrollo

Cada app es un **subdepartamento** con su agente (en «Tu equipo» de la app de Alma: Desarrollo · Hub, · API, · App de Alma,
· Hola, · Epi, · Grow, · Mi, · Docs). Cada uno es dueño de su app y trabaja con su playbook: meta, pasos, reglas, caja
de herramientas y **listo significa** (la prueba que revisa antes de entregar).

Así no hay una red de agentes cableados entre sí que se rompe: cada subdepartamento es independiente, y el jefe de
Desarrollo coordina y hace la retro. Cuando Juan corrige cómo trabaja uno, Alma lo guarda en su playbook
(`ajustar_playbook`) y el subdepartamento lo pasa aquí en su siguiente PR: **no se parcha el chat, se arregla el playbook**.

**Physics and Motion** (`physics-motion.md`) no es una app: es la jefa de todo lo que se mueve en Alma, en el Hub y en
la app. Los subdepartamentos de cada app le pasan lo que se mueve; en una sesión de Claude, su agente es
`.claude/agents/physics-motion.md`.

**Los equipos del movimiento** (Juan, 14-dic-2026) son subequipos de mejora continua, como Mejora de llamadas y Mejora de
navegación, cada uno dueño de una parte de lo que se mueve alrededor de Alma: `equipo-isla.md` (la isla de arriba),
`equipo-menu-arriba.md` (la barra de arriba y las pestañas del Centro de mando), `equipo-los-4.md` (Los 4 Fantásticos a la
vista) y `equipo-barra-abajo.md` (la barra de abajo). Usan las piezas de Physics and Motion, se mueven en sintonía con Alma
y en cada ronda buscan un efecto nuevo. Su agente de sesión está en `.claude/agents/equipo-*.md`; en el Hub nacieron en pausa
y Juan encendió su revisión semanal el 14-dic-2026 (isla lunes, menú de arriba martes, Los 4 jueves, barra de abajo viernes, 12 h).

**El Equipo Velocidad** (Juan, 18-dic-2026; `equipo-velocidad.md`) es el departamento permanente de la velocidad: que cada
página de Alma (Hub, web apps y alma-app) cargue casi al instante. Mide todos los tipos de página contra su presupuesto y en
cada ronda quita la espera más cara. Su agente de sesión es `.claude/agents/equipo-velocidad.md`.

**La Auditoría del Consejo** (Juan, 22-dic-2026; `auditoria-consejo.md`) revisa cada semana una muestra de lo ya unido con los expertos del
Consejo y pone al día sus guías. Nace en pausa: la enciende Juan en Tu equipo.
