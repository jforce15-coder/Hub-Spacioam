---
name: verify
description: "Úsalo antes de abrir o actualizar un PR del Hub y antes de decir «listo»: corre node --check, node .github/revisar-local.js y la revisión del cuerpo del PR, repasa el diff contra el pedido y ESTANDARES.md, y responde OK o solo lo que falla."
argument-hint: "[número del PR | archivo con el borrador del cuerpo]"
---

# /verify · la revisión de segundos antes del PR

Es el «antes del PR» de CLAUDE.md §6: solo lo que tarda segundos. Nada lento es requisito (bots, navegadores): eso corre
después de unir. Antes de este skill, comprueba tu trabajo con las guías del Consejo (`/consejo`, Decisión 114) y pega
su bloque en la Evidencia; la única revisión con subagentes es la de seguridad, en sus casos. Idea tomada del verification-loop de everything-claude-code (ver `.claude/NOTICE.md`),
reescrita para este repo.

## Pasos

Trabaja en la raíz de tu worktree (`git rev-parse --show-toplevel`), nunca en el repo compartido.

1. **Base al día.** `git fetch -q origin main`. Las revisiones miran lo que ya está en commits de tu rama: si tienes cambios
   sin commit, haz commit en tu rama (nunca en `main`) antes de seguir.
2. **Sintaxis.** `node --check` en cada `.js` y `.mjs` que agrega o cambia tu rama:
   `git diff --name-only --diff-filter=AM origin/main...HEAD -- '*.js' '*.mjs' | xargs -r -n1 node --check`
3. **Revisiones del repo.** `node .github/revisar-local.js` (~6 s). Corre los pasos de `estandares.yml` y
   `revisar-apps-script.yml` y dice «OK (N revisiones)» o solo lo que falla. Nunca `SALTAR_REVISION=1`.
4. **Cuerpo del PR.** Con el número del PR:
   `gh api repos/jforce15-coder/Hub-Spacioam/pulls/<n> --jq .body > <scratchpad>/pr-cuerpo.md`; si aún no hay PR, escribe el
   borrador en ese archivo. Luego:
   - `CUERPO="$(cat <scratchpad>/pr-cuerpo.md)" node .github/como-probarlo.js`: «Cómo probarlo» de 2 a 6 pasos numerados,
     cada uno con «Debería…» (es el guion de la prueba guiada), o «Nada que probar: <por qué>».
   - `grep -ciE '^##+ *(resumen|evidencia|peligros)' <scratchpad>/pr-cuerpo.md` da 3: Resumen · Evidencia antes y después ·
     Peligros al unir (`.github/pull_request_template.md`).
   - `CUERPO="$(cat <scratchpad>/pr-cuerpo.md)" TITULO="<título>" node .github/correcciones.js --pr`: ningún modelo nombrado.
   - `CUERPO="$(cat <scratchpad>/pr-cuerpo.md)" node .github/consejo.js --pr`: la Evidencia trae el bloque «Consejo» de
     `/consejo` (un renglón por guía, qué toca y su «Resultado» OK) o «Consejo: no aplica: <por qué>» en un cambio chico; y el
     renglón «Seguridad» si toca sus casos.
   - El cuerpo termina con las líneas de atribución que da la sesión.
5. **Repaso propio del diff** (`git diff origin/main...HEAD`), sin herramientas lentas:
   - **Contra el pedido:** cada cosa que se pidió, hecha o no (di cuál falta). Nada de más que nadie pidió.
   - **Tinta y niebla:** si construiste sobre una suposición que cambia lo que Juan ve o paga, eso es una pregunta, no un
     PR (CLAUDE.md §2; usa el agente `planificador`).
   - **ESTANDARES.md:** busca la sección del área que tocaste (`grep -n` por el archivo o la palabra) y revisa esas reglas.
   - **Glosario:** las palabras nuevas de la app y del PR están en `docs/GLOSARIO.md`; ninguna de su columna «Evitar».
     Si hay un concepto nuevo, el agente `actualizador-docs` lo agrega en este mismo PR.
   - **Repo público:** nada de llaves, tokens, la llave del robot, teléfonos, correos ni datos de huéspedes. Si el cambio
     toca llaves, dinero, envíos, datos privados, sesiones o roles, corre el agente `revisor-seguridad` (si no revisó ya).
   - **Archivos con dueño:** si tocaste `js/sa-nav.js` o `js/alma-client.js`, su `?v=` subió (lo revisa el paso 3). No toques
     lo que otra sesión está trabajando.
   - **Una corrección de Juan** en este cambio: ¿ya tiene su escalón de la pirámide? Si no, corre `/learn`.
6. Si algo falla: arréglalo y vuelve a correr `/verify` completo. No digas «OK» con una parte en rojo.

## Respuesta

Un bloque corto, listo para pegar en la Evidencia del PR:

```
/verify · <rama> · <commit corto>
Sintaxis         OK (N archivos)          | FALLA: <archivo>: <error>
Revisiones       OK (N revisiones)         | FALLA: <revisión>: <primera línea>
Cuerpo del PR    OK                        | FALLA: <lo que falta>
Consejo          OK (guías)                | NO: <qué falta> | falta /consejo
Contra el pedido OK                        | Falta: <qué>
Estándares       OK                        | <regla>: <archivo:línea>
Resultado        OK, listo para el PR      | NO: arregla lo de arriba
```

En `alma-app` hay un `/verify` propio (TestFlight y las pruebas Swift); este es el del Hub.
