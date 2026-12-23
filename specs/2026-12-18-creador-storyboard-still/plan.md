# Plan: creador-storyboard-still

**Archivos:**
- `apps-script/storyboardestilo.js` (nuevo): `STORYBOARD_ESTILO_`, `storyboardRolClaude_`, `storyboardPromptCuadro_`,
  `storyboardPromptStill_`, `storyboardRevisarPrompt_`. Apps Script y node.
- `.github/storyboard-estilo.js` (nuevo) + paso en `estandares.yml`; `.github/creador-lapiz.js` (fases nuevas).
- `js/creador-lapiz.js`: ESQUEMA (fase, ficha, acabado, transicion), normPanel guarda still/notas/transicion,
  `puedeFase`, `fichaDeStoryboard`, `aplicarFicha`, `agregarNota`, `transicionDe`; aplicarCambios conserva ficha y notas.
- `apps-script/creador.js`: rol del estilo único, `creadorFicha`, `creadorPrompts`, la fase se guarda. `Código.js`: rutas.
- `alma/creador.html`: tira Storyboard · Movie still · Creación · Video (pronto), ficha del cuadro, Nota y Transición.
- `docs/decisiones/125-…`, `docs/GLOSARIO.md` (Estilo de storyboard, Movie still, Fase de creación).
- Banco «Movie still y notas» (A · B · C) subido con prueba_visual_subir; no va al repo.
- alma-app: nada (la app abre la misma página).

**Contra la constitución:** lo de Juan es tinta; lo visual va al banco; pirámide: una pieza + check; nada personal en el
repo (los 56 prompts de lanzamiento quedan en el scratchpad de la sesión, no en el repo).

**Riesgos:** Claude devuelve campos fuera de la ficha → el Hub solo deja pasar los 5 campos y el acabado; notas perdidas al
redibujar → aplicarCambios las conserva (con check).
