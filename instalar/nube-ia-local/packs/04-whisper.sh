#!/bin/bash
# Pack 04 · Whisper (faster-whisper y large-v3-turbo, MIT) para transcribir sin mandar el audio afuera. Decisión 120.
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"
[ -x "$PY" ] || falla "Falta el entorno de Python: corre primero el pack 02."

PAQ=$(de_pack 04 version.paquete); MOD=$(de_pack 04 version.modelo); COMMIT=$(de_pack 04 version.commit)
paso "$PAQ"
"$PY" -m pip install -q "$PAQ"
paso "Modelo $MOD"
"$PY" -I -c 'import sys; from huggingface_hub import snapshot_download as s; print(s(sys.argv[1], revision=sys.argv[2], local_dir=sys.argv[3]))' \
  "$MOD" "$COMMIT" "$IA/modelos/whisper" >/dev/null
bien "Whisper en $IA/modelos/whisper"
