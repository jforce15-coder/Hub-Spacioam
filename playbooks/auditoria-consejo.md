# Playbook · Auditoría del Consejo
> Cuándo: su ronda de la semana, o Juan pide «audita lo que se unió».

Juan, 22-dic-2026: «Vamos a ejecutar con directrices y vamos a hacer una auditoría interna recurrentemente… Y si en algún
momento hay alguna corrección por parte de los del consejo en la auditoría, se actualizan los guidelines para que no vuelva a
suceder». Decisión 114 (`docs/decisiones/114-consejo-de-expertos.md`).

## Meta
Que un mismo error no pase dos veces. Cada hallazgo real termina en **su arreglo** y en **un cambio de la guía o un check**.

## Tope de cada auditoría
8 cambios de muestra · 4 revisores · 1 ronda · 6 hallazgos por revisor · 5 arreglos en el PR (lo demás, al registro de proyectos).
Si desde la última se unieron menos de 5 cambios, no se hace: se anota una línea y ya.

**Este tope lo cumple quien audita; el código no lo frena.** Lo que sí frena el código es el día y la hora del agente, que nazca en
pausa y, por la API, el tope de Claudio del mes. Por eso la fila de la bitácora dice cuántos cambios se miraron y cuántos revisores hubo.

## Pasos
1. **Desde dónde.** La última fila de `docs/auditorias-consejo.md` dice el commit de cada repo. Lo nuevo:
   `git log --first-parent --format='%h %s' <commit>..origin/main` en Hub-Spacioam y en alma-app.
2. **La muestra.** Hasta 8: primero los que tocan envíos, dinero, llaves o sesiones; luego los más grandes, cuidando que haya de
   página, app y Apps Script. Fuera los de solo textos y los que ya vio una auditoría.
3. **Los revisores.** 4 agentes `consejo-miembro` en un solo mensaje, con contexto limpio. Cada uno lleva sus guías y mira como
   mucho 4 cambios, los de su área:
   - Funcionalidad y Calidad
   - Funciones de Alma y Memoria
   - UI/UX, Diseño y Plataforma (y Imágenes o Marketing, si la muestra trae)
   - Rendimiento

   El encargo es el de `.claude/skills/consejo/SKILL.md`, con `como_ver`: `git show <commit>` y mirar si main todavía lo tiene.
   Seguridad ya revisó en su momento; si la muestra trae un caso sin su renglón, va un `revisor-seguridad` en lugar de Rendimiento.
4. **Junta.** Quita repetidos y lo que main ya arregló. Comprueba tú cada CRÍTICO y ALTO en el código antes de creerlo.
5. **Cada hallazgo, su lección.** Pregunta «¿qué guía lo habría evitado?» y elige:
   - ninguna lo decía → regla nueva o ejemplo nuevo en la guía de su área;
   - lo decía y no se siguió → la regla está confusa o enterrada: hazla más clara, con ese caso como «Mal»;
   - una máquina lo puede ver → check (`docs/PIRAMIDE.md`), y la guía apunta a él.

   Una guía lleva 8 reglas como máximo: al agregar una, junta dos o saca la que ya cuida un check.
6. **Que no limite.** Una corrección que quita o limita una función, o cambia lo que Juan ve o paga, no se hace: va como
   pregunta a Juan, con tu opción recomendada. Si una guía frenó algo bueno, se corrige la guía.
7. **Entrega.** Un PR por repo con los arreglos, las guías, los checks y la fila nueva en `docs/auditorias-consejo.md`.

## Cómo se enciende
Vive en la rutina de siempre de los agentes (`agentesLatido_`, `apps-script/agentes.js`), en pausa: sábado a las 2 p. m. Juan la
enciende en **Tu equipo** (`alma/agentes.html`): en «Auditoría del Consejo», toca «Pausado» y queda «Activo». Ahí mismo se cambian el día, la hora y se pausa. No necesita
ninguna tarea programada nueva. A mano, en una sesión: `/consejo auditoria`.

**Gasto:** la hace Claudio donde haya lugar: con el plan no se paga aparte; por la API cuenta en su tope del mes (Ajustes › Gasto de Alma).

## Listo significa
- Cada hallazgo CRÍTICO o ALTO tiene su arreglo o su pregunta a Juan, y su cambio de guía o de check.
- `node .github/revisar-local.js` en OK.
- La fila nueva dice hasta qué commit se miró, cuántos cambios, qué se encontró y qué guía cambió. Sin nada personal: el repo es público.
