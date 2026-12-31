# 209 · Desatar choques: los cambios que chocan solo por ?v= o por un índice se destraban solos
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan (20-dic-2026): «Une todos y los que no puedas. Revisa por qué chocan y corrígelo». El 23-dic, 6 cambios del Hub no se
podían unir. Casi nunca era código:
- Cada cambio que toca un js con `?v=` (sa-nav.js, sa-compositor.js…) sube su versión en todas las páginas que lo cargan
  (unas 40). Dos cambios así chocan en las 40, aunque su código no se toque (Botón Record: 39 de sus 49 choques).
- Los índices donde cada cambio agrega una fila al final o en medio (`docs/decisiones/README.md`, `docs/GLOSARIO.md`,
  `docs/mapa-funciones.json`) chocan con cualquier otro cambio que agregue otra.
- Ramas viejas traían `__pycache__/*.pyc` que main ya borró.

## Decisión
- `.github/desatar-choques.py` trae main a la rama del cambio (merge, nunca rebase) y resuelve solo lo mecánico:
  un bloque que difiere solo en `?v=` se queda con la versión del cambio y esa versión se pone donde main dejó la suya
  (todas las páginas cargan la misma; sigue siendo distinta de la de main, así la revisión del `?v=` pasa); en un índice,
  si los dos lados solo agregan filas, quedan todas (primero las de main) y el JSON tiene que seguir leyéndose; la basura
  (`__pycache__`, `.pyc`) sale.
- El catálogo de kits (`kits/catalogo.json`, `apps-script/kitsdatos.js`) cuenta los trabajos de `specs/`: al juntar dos cambios
  que abren uno cada uno, la cuenta queda vieja aunque no choque nada. El robot lo arma de nuevo después de juntar, con el
  `tools/kits.js` de main (nunca corre código de la rama) y solo si no hay enlaces en `kits/` ni `specs/` (31-dic-2026).
- Si queda un choque de código, no toca nada ni sube nada: deja sus archivos en el resumen. Ese lo resuelve una persona.
- `.github/workflows/desatar-choques.yml` lo corre en cada push a main (y a mano), solo con ramas de este repo que no sean
  borrador ni tengan la etiqueta `sin-desatar`. Sube con `CLAUDIO_GH_TOKEN` para que las revisiones corran otra vez.
- Ninguna revisión cambia: el `?v=` se sigue pidiendo y la misma versión en todas las páginas también.
- La prueba `python3 .github/desatar-choques.py probar` (en estandares.yml) arma un repo de ejemplo con los tres choques
  mecánicos y uno de código, y comprueba que el de código no se sube.

## Por qué
- Juan no espera para unir (CLAUDE.md, sección 6): un cambio listo no se puede quedar parado por una versión o una fila.
- Resolver a mano esos choques gasta una sesión entera en algo que una máquina hace igual cada vez; el código que chocó de
  verdad sí necesita a alguien que entienda los dos lados.

## Lo que no se toca
- Un choque de código: nunca se resuelve solo, ni eligiendo un lado.
- Las revisiones del repo: ninguna se salta ni se suaviza (Decisión 014).
- `main` y toda rama que no sea de un cambio (solo `claude/` o `alma/` hacia main), las ramas de forks, los borradores y los cambios con la etiqueta `sin-desatar`.
- La historia de la rama: solo se agrega un commit de merge (nunca rebase ni push forzado).

## Dónde vive
- `.github/desatar-choques.py` (la lógica y su prueba, con «probar»).
- `.github/workflows/desatar-choques.yml` (cuándo corre).
- `.github/workflows/estandares.yml` (el paso que corre la prueba en cada cambio).

## Consecuencias
- Un cambio que choca solo por versiones o índices se destraba solo minutos después de que algo entra a main; sus revisiones
  corren otra vez y se une como siempre.
- El robot escribe en las ramas de los cambios (un commit de merge, nunca reescribe la historia). Quien trabaja en esa rama
  trae ese commit antes de subir (merge, como siempre).
- Un número de decisión repetido entre dos cambios no es un choque de git: no lo detecta.
