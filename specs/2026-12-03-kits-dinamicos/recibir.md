# Recibir: kits dinámicos

**Pedido tal cual:** «Implementa esto https://github.com/github/spec-kit. Toma en cuenta que ellos tienen ciertas
clasificaciones, pero nosotros conforme vayamos usando podríamos crear spec kits para otros usos, es decir, usar la misma idea
pero expandir la clasificación y que se vayan creando spec kits dependiendo las necesidades, que sea dinámico.» (Juan, chat de
la sesión, 3-dic-2026)

**En una frase:** tener un **kit** (proceso con fases) para cada tipo de pedido, empezando por los de spec-kit, y que nazcan
kits nuevos cuando un pedido no cabe en ninguno.

**Para quién es y qué le pasa hoy:** para las sesiones de Claude (y después Alma). Hoy el método vive en prosa (CLAUDE.md §2
a §8 y el agente planificador). Cada pedido grande se arma a mano y nada guarda cómo se hizo un tipo de trabajo para la
próxima vez.

**Qué se sabe ya:**
- spec-kit trae tres procesos: Spec-Driven Development en el núcleo, la extensión bug y la extensión assess. También permite
  presets, extensiones y flujos propios. Revisado en el repo de GitHub el 3-dic-2026.
- Nuestro método ya tiene su «constitución»: CLAUDE.md, ESTANDARES.md, docs/PIRAMIDE.md y docs/GLOSARIO.md.
- Ya existen `/verify`, `/learn`, `/checkpoint` y el agente `planificador` en `.claude/`.

**Qué no se sabe todavía:** si Alma también usará los kits para pedidos de operación (fase 2; se le pregunta a Juan).
