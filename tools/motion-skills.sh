#!/usr/bin/env bash
# Habilidades del equipo Physics and Motion (Juan, 4-dic-2026): HyperFrames, Manim y Motion skills.
# Sin Remotion (Juan, 5-dic-2026): su licencia de empresa nos limita; si una fuente trae una habilidad de Remotion, se salta.
# No se copian al repo (es público y no todas traen licencia para redistribuir): cada sesión las baja de su fuente
# oficial, en la versión fijada aquí, y las instala como habilidades de Claude en ~/.claude/skills.
# Uso: bash tools/motion-skills.sh   (lo corre el agente physics-motion al empezar; se puede repetir sin problema)
set -euo pipefail
export GIT_LFS_SKIP_SMUDGE=1   # los videos de prueba de los repos no hacen falta
DESTINO="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}"
CACHE="${TMPDIR:-/tmp}/motion-skills-cache"
mkdir -p "$DESTINO" "$CACHE"
# fuente | versión fijada | carpeta con las habilidades
FUENTES="
heygen-com/hyperframes|f78cea8ed93844ee915fe077cbf29fe55180a019|skills
adithya-s-k/manim_skill|cef045011722d285692e3381d12d4d637da56e18|skills
iart-ai/web-animation-skills|ed3a045192679b24d32090ee7a983871311ababd|.
iart-ai/motion-design-skills|b85e50c4cef5ff17aa2187a10d49d2dae9226c74|.
"
n=0
# las de Remotion que quedaron de antes se quitan
rm -rf "$DESTINO"/remotion-*
for linea in $FUENTES; do
  IFS='|' read -r repo sha sub <<< "$linea"
  dir="$CACHE/${repo//\//_}"
  if [ ! -d "$dir/.git" ] || [ "$(git -C "$dir" rev-parse HEAD 2>/dev/null)" != "$sha" ]; then
    rm -rf "$dir"; mkdir -p "$dir"
    git -C "$dir" init -q
    git -C "$dir" fetch -q --depth 1 "https://github.com/$repo" "$sha"
    git -C "$dir" checkout -q FETCH_HEAD
  fi
  while IFS= read -r skill; do
    nombre="$(basename "$(dirname "$skill")")"
    case "$nombre" in remotion-*) continue ;; esac   # sin Remotion
    rm -rf "$DESTINO/$nombre"
    cp -R "$(dirname "$skill")" "$DESTINO/$nombre"
    n=$((n + 1))
  done < <(find "$dir/$sub" -name SKILL.md -not -path '*/fixtures/*' -not -path '*/registry/*' -not -path '*/node_modules/*' -not -path '*/.git/*')
done
echo "Physics and Motion: $n habilidades instaladas en $DESTINO"
