# Constitución de los kits

Lo que todo kit y toda fase respetan. La fuente de verdad son los documentos del repo; aquí solo se nombran para que cada
fase los mire antes de trabajar (en spec-kit es su «constitution»; aquí ya existía).

1. **Juan decide; Claude ejecuta** (CLAUDE.md, arriba). Los hechos se averiguan en el código, las hojas y el historial; las
   decisiones son de Juan.
2. **Una palabra, un significado** (docs/GLOSARIO.md). Un concepto nuevo entra al glosario en el mismo PR.
3. **Pregunta primero, una a la vez** (CLAUDE.md §2). Solo lo que cambia lo que Juan ve o paga, con la opción recomendada.
   Lo demás se resuelve con la opción más simple y se anota como supuesto.
4. **Lo visual se decide mirando** (CLAUDE.md §3): un prototipo publicado como Artifact, no capturas A · B · C.
5. **Rebanadas verticales** (CLAUDE.md §4): cada tarea toca pantalla + Apps Script + hoja y se prueba sola.
6. **La pirámide** (docs/PIRAMIDE.md): que el error no se pueda escribir; si no, un check; si no, un bot; la prosa al final.
7. **PR chico con prueba** (CLAUDE.md §6 y §7, ESTANDARES.md): `/verify` antes del PR, unir en verde, «Cómo probarlo» con
   pasos que dicen «Debería…».
8. **Repo público**: nada de datos personales ni llaves en `specs/`, en los PRs ni en los issues.
9. **Registro**: cada trabajo abierto con un kit se anota con `proyecto_upsert` al empezar y al cerrar.
