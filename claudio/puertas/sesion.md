# Puerta: sesión de Claude Code con Juan

Solo cómo entra y sale el trabajo. Lo demás está en `claudio/CLAUDIO.md`.

- **Relevo** (robot del Hub): `node .claude/skills/checkpoint/robot.js relevo '{"que":"tomar","proyecto":"<id pj… o mp…>","quien":"<id de la sesión>","cerebro":"sesion"}'`.
  `que`: `ver` · `tomar` · `anotar` · `soltar`. Al anotar: `fase`, `hecho` [], `decidi` [], `comprobado` [{"que","commit"}], `sigue`, `rama`, `pr`, `commit`.
  Con `ocupado`, no lo toques; con `reintenta`, prueba otra vez en 30 segundos; con `no lo tienes`, tómalo antes de seguir.
- **Lo que Juan contestó**: `proyectos_listar` con `quien_espera` «sesion», al empezar.
- **Memoria privada**: robot `claudio_memoria`: `{}` la lee, con su `id`; `{"linea":"…"}` agrega una línea con la fecha; `{"texto":"…","id":"<el que
  leíste>"}` la reemplaza (si otro la cambió, se niega: vuelve a leerla y junta lo tuyo). Nunca una llave.
- **Respuesta**: en el chat, con la forma de la sección 5.
