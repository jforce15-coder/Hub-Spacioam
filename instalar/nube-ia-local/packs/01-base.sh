#!/bin/bash
# Pack 01 · Base con drivers NVIDIA. Decisión 120.
# Paquetes del sistema y el driver NVIDIA para cómputo que recomienda Ubuntu. PyTorch de pip trae CUDA 13 adentro: solo
# hace falta el driver (580 o más nuevo). Si el driver recién instalado no carga sin reiniciar, deja la marca «reiniciar»
# y arranque.sh reinicia UNA vez.
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"

paso "Paquetes del sistema"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q python3 python3-venv python3-pip git curl ca-certificates ffmpeg zstd jq build-essential \
  ubuntu-drivers-common "linux-headers-$(uname -r)" >/dev/null
bien "Listos"

paso "Driver NVIDIA"
if ! command -v nvidia-smi >/dev/null 2>&1 || ! nvidia-smi >/dev/null 2>&1; then
  if ! command -v nvidia-smi >/dev/null 2>&1; then
    ubuntu-drivers install --gpgpu
    # --gpgpu deja el driver sin nvidia-smi: se agrega el paquete de utilidades de la misma versión.
    RAMA=$( { dpkg-query -W -f '${Package}\n' 'nvidia-headless-*-server*' 2>/dev/null || true; } | grep -o '[0-9]\{3\}' | sort -n | tail -1 || true)
    [ -n "$RAMA" ] || falla "ubuntu-drivers no dejó un driver NVIDIA de servidor."
    apt-get install -y -q "nvidia-utils-$RAMA-server" >/dev/null
  fi
  modprobe nvidia 2>/dev/null || true
  if ! nvidia-smi >/dev/null 2>&1; then
    [ -f "$KIT_ESTADO/reiniciado-driver" ] && falla "El driver NVIDIA no carga ni después de reiniciar. Mira $KIT_LOGS."
    touch "$KIT_ESTADO/reiniciar" "$KIT_ESTADO/reiniciado-driver"
    aviso "El driver necesita reiniciar."; exit 0
  fi
fi
VER=$(nvidia-smi --query-gpu=driver_version --format=csv,noheader | head -1)
[ "${VER%%.*}" -ge 580 ] || falla "El driver NVIDIA es $VER y PyTorch con CUDA 13 pide 580 o más nuevo."
nvidia-smi --query-gpu=name,memory.total --format=csv,noheader | grep -qi "L4" || aviso "La GPU no es una L4: $(nvidia-smi --query-gpu=name --format=csv,noheader)"
bien "Driver $VER · $(nvidia-smi --query-gpu=name,memory.total --format=csv,noheader | head -1)"
