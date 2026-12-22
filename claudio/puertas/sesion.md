# Puerta: sesión de Claude Code con Juan

Solo cómo entra y sale el trabajo. Lo demás está en `claudio/CLAUDIO.md`.

- **Relevo** (robot del Hub): `node .claude/skills/checkpoint/robot.js relevo '{"que":"tomar","proyecto":"<id pj… o mp…>","quien":"<id de la sesión>","cerebro":"sesion"}'`.
  `que`: `ver` · `tomar` · `anotar` · `soltar`. Al anotar: `fase`, `hecho` [], `decidi` [], `comprobado` [{"que","commit"}], `sigue`, `rama`, `pr`, `commit`.
- **Lo que Juan contestó**: `proyectos_listar` con `quien_espera` «sesion», al empezar.
- **Memoria privada**: robot `claudio_memoria` (sin `texto`, la lee; con `texto`, la reemplaza: léela antes y conserva lo que sigue valiendo).
- **Respuesta**: en el chat, con la forma de la sección 5.
