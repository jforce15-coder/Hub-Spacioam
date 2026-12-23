#!/bin/bash
# Pack 02 · ComfyUI fijado a su tag y su commit, en un entorno de Python del disco de datos. Decisión 120.
# ComfyUI escucha solo en 127.0.0.1 (lo arranca el pack 06): ningún puerto queda abierto a la red.
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"

TAG=$(dato packs.2.version.tag); COMMIT=$(dato packs.2.version.commit)
TORCH=$(dato packs.2.python.torch); TV=$(dato packs.2.python.torchvision)

paso "Entorno de Python en $VENV"
[ -x "$PY" ] || python3 -m venv "$VENV"
"$PY" -m pip install -q --upgrade pip
if [ "$("$PY" -c 'import torch;print(torch.__version__.split("+")[0])' 2>/dev/null)" != "$TORCH" ]; then
  "$PY" -m pip install -q "torch==$TORCH" "torchvision==$TV"
fi
"$PY" -c 'import torch,sys; sys.exit(0 if torch.cuda.is_available() else 1)' || falla "PyTorch no ve la GPU (¿driver?)."
bien "PyTorch $TORCH con la GPU"

paso "ComfyUI $TAG"
if [ ! -d "$COMFY/.git" ]; then git clone -q https://github.com/comfyanonymous/ComfyUI "$COMFY"; fi
git -C "$COMFY" fetch -q --tags origin
git -C "$COMFY" -c advice.detachedHead=false checkout -q "$TAG"
[ "$(git -C "$COMFY" rev-parse HEAD)" = "$COMMIT" ] || falla "El tag $TAG de ComfyUI no apunta al commit fijado: no lo uso."
"$PY" -m pip install -q -r "$COMFY/requirements.txt"
bien "ComfyUI $TAG ($COMMIT)"
