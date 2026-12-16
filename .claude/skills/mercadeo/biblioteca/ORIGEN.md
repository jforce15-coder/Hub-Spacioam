# De dónde viene esta biblioteca

- **Qué es:** Marketing Skills, de Corey Haines (https://marketing-skills.com).
- **Repo:** https://github.com/coreyhaines31/marketingskills
- **Commit copiado:** 913b902 (913b9028f33948979784d5fe012f604d42eb9b7c), del 14-dic-2026.
- **Copiado el:** 16-dic-2026, a pedido de Juan («Implementemos marketing skills y usémoslo cada vez que sea necesario»).
- **Licencia:** MIT, en `LICENSE` de esta carpeta (Copyright (c) 2025 Corey Haines). Se deja tal cual.

## Qué se copió y qué no

- **Se copió:** de cada una de las 53 guías, `skills/<nombre>/SKILL.md` y `skills/<nombre>/references/`, sin cambiar
  nada (en inglés), más `skills/reverse-engineer-marketing/scripts/teardown.mjs` (lee fuentes públicas).
- **No se copió:** `evals/` y `tests/` (pruebas de la biblioteca), `assets/` (plantillas y recetas de etiquetas para
  herramientas de medición), los otros scripts (`ai-seo/scripts/check-ai-crawlers.mjs`, `cro/scripts/screen-counts.mjs`,
  `conversion-tracking/scripts/*.py`), `tools/` (integraciones que necesitan cuenta), `partners.json` y los documentos del
  repo (README, AGENTS.md, CLAUDE.md, docs/). Algunas guías nombran esas rutas: están en el repo original y usarlas es
  decisión de Juan cuando piden cuenta o pago.
- Los `SKILL.md` de las guías quedan con su nombre porque Claude Code solo descubre skills en `.claude/skills/<nombre>/SKILL.md`,
  a un nivel: los de `mercadeo/biblioteca/<nombre>/` no aparecen como skills sueltas (probado el 16-dic-2026 con
  Claude Code 2.1.348). La única entrada es `/mercadeo` (`../SKILL.md`).

## Cómo actualizarla

1. Clona de nuevo el repo en el scratchpad (nunca dentro del Hub).
2. Borra `biblioteca/<nombre>/` de cada guía y vuelve a copiar `SKILL.md`, `references/` y
   `reverse-engineer-marketing/scripts/teardown.mjs`; copia también `LICENSE`. Lo de arriba que no se copió, sigue fuera.
3. Si nace o se va una guía, ajusta la tabla de `../SKILL.md`.
4. Cambia el commit y la fecha de este archivo, corre `node .github/revisar-local.js` y abre el PR.
