#!/usr/bin/env bash
# Habilidades del equipo Physics and Motion (Juan, 4-dic-2026): HyperFrames, Manim y Motion skills.
# Más habilidades (Juan, 5-dic-2026): reanimate, motion-design de LottieFiles y huashu-art-motion; librosa como extra.
# vox-explainer (Juan, 5-dic-2026): explicaciones complejas y tutoriales, narrados por Alma (Apache 2.0, de HeyGen).
# Sin Remotion (Juan, 5-dic-2026): su licencia de empresa nos limita; si una fuente trae una habilidad de Remotion, se salta.
# No se copian al repo (es público): cada sesión las baja de su fuente oficial, en la versión fijada aquí, y las instala
# como habilidades de Claude en ~/.claude/skills. Solo entran fuentes con licencia MIT, Apache, BSD o ISC.
# Uso: bash tools/motion-skills.sh   (lo corre el agente physics-motion al empezar; se puede repetir sin problema)
#      MOTION_SIN_LIBROSA=1 bash tools/motion-skills.sh   (salta librosa)
set -euo pipefail
export GIT_LFS_SKIP_SMUDGE=1   # los videos de prueba de los repos no hacen falta
DESTINO="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}"
CACHE="${TMPDIR:-/tmp}/motion-skills-cache"
mkdir -p "$DESTINO" "$CACHE"
# fuente | versión fijada | carpeta con las habilidades | nombre en ~/.claude/skills (solo si la fuente trae una sola)
# · lottiefiles se instala como lottie-motion-design: «motion-design» se confunde con iart-ai/motion-design-skills.
# · huashu-art-motion trae su SKILL.md en la raíz del repo, por eso lleva nombre propio.
# · de hyperframes-community-skills solo entra vox-explainer.
FUENTES="
heygen-com/hyperframes|f78cea8ed93844ee915fe077cbf29fe55180a019|skills|
adithya-s-k/manim_skill|cef045011722d285692e3381d12d4d637da56e18|skills|
iart-ai/web-animation-skills|ed3a045192679b24d32090ee7a983871311ababd|.|
iart-ai/motion-design-skills|b85e50c4cef5ff17aa2187a10d49d2dae9226c74|.|
NiazMorshed2007/reanimate|3f7a55a2986a84ca2173e86ee9127eefe31d046d|skills|
lottiefiles/motion-design-skill|d77a9fc8cb371cab1ba5420df5bfd232cd14c9bb|skills|lottie-motion-design
alchaincyf/huashu-art-motion|9febcecee7e146cc2785beead188a5ae0e21eb65|.|huashu-art-motion
heygen-com/hyperframes-community-skills|ba7a0bb6d3567d124c51f6074625043bfe0b32eb|skills/vox-explainer|vox-explainer
"
# las de Remotion que quedaron de antes se quitan
rm -rf "$DESTINO"/remotion-*
instaladas=" "
for linea in $FUENTES; do
  IFS='|' read -r repo sha sub renombre <<< "$linea"
  dir="$CACHE/${repo//\//_}"
  if [ ! -d "$dir/.git" ] || [ "$(git -C "$dir" rev-parse HEAD 2>/dev/null)" != "$sha" ]; then
    rm -rf "$dir"; mkdir -p "$dir"
    git -C "$dir" init -q
    git -C "$dir" fetch -q --depth 1 "https://github.com/$repo" "$sha"
    git -C "$dir" checkout -q FETCH_HEAD
  fi
  if ! grep -q -E '^[[:space:]]*(MIT License|Apache License|BSD|ISC License)' "$dir/LICENSE" 2>/dev/null; then
    echo "Se salta $repo: sin licencia MIT, Apache, BSD o ISC" >&2; continue
  fi
  while IFS= read -r skill; do
    origen="$(dirname "$skill")"
    nombre="${renombre:-$(basename "$origen")}"
    case "$nombre" in remotion-*) continue ;; esac   # sin Remotion
    rm -rf "${DESTINO:?}/$nombre"; mkdir -p "$DESTINO/$nombre"
    # sin .git ni los videos de muestra (pesan decenas de MB y la habilidad no los necesita)
    tar -C "$origen" --exclude=.git --exclude=./assets/showcase -cf - . | tar -C "$DESTINO/$nombre" -xf -
    [ -n "$renombre" ] && sed -i "0,/^name:.*/s//name: $nombre/" "$DESTINO/$nombre/SKILL.md"
    case "$instaladas" in *" $nombre "*) ;; *) instaladas="$instaladas$nombre " ;; esac
  done < <(find "$dir/$sub" -name SKILL.md -not -path '*/fixtures/*' -not -path '*/registry/*' -not -path '*/node_modules/*' -not -path '*/.git/*' -not -path '*/site/*')
done
n=$(wc -w <<< "$instaladas")
echo "Physics and Motion: $n habilidades instaladas en $DESTINO"
# librosa (licencia ISC): biblioteca de Python para encontrar los golpes de un audio. Opcional: si falla, no rompe.
if [ -z "${MOTION_SIN_LIBROSA:-}" ]; then
  if python3 -c 'import librosa' 2>/dev/null; then echo "librosa: ya estaba"
  elif python3 -m pip install -q --user librosa >/dev/null 2>&1; then echo "librosa: instalada"
  else echo "librosa: no se pudo instalar (opcional, sigue igual)"; fi
fi
