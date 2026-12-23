#!/bin/bash
# Decisión 120 (docs/decisiones/120-ia-local-en-la-nube.md)
# Arranque de la IA local en la nube (Decisión 120). Es el «startup-script» de la máquina: Google Cloud lo corre como root en
# CADA encendido. Lo pone ahí el workflow «IA local en la nube» (.github/workflows/nube-ia-local.yml).
#   1. Monta el disco de datos (ia-datos) en /mnt/ia; la primera vez le da formato.
#   2. Trae el kit del Hub en el commit exacto que dice el metadato kit-commit (nunca «la última versión»).
#   3. Corre instalar.sh: lo hecho se salta en segundos; si un pack pide reiniciar (el driver), reinicia una vez.
#   4. Si todo quedó, arranca el puente (le pregunta al Hub por trabajos). Si algo falló, se lo dice al Hub y se apaga:
#      una máquina rota no se queda gastando.
# La vigía (pack 06) apaga la máquina a los 15 min sin trabajo y al pasar el tope de horas (metadato max-horas).
set -uo pipefail
mkdir -p /run/alma-nube /var/log/alma-nube
touch /run/alma-nube/instalando
REG=/var/log/alma-nube/arranque.log
exec > >(tee -a "$REG") 2>&1
echo "── Arranque $(date -u +%FT%TZ)"
INICIO=$(date +%s)
md() { curl -fs -H 'Metadata-Flavor: Google' "http://metadata.google.internal/computeMetadata/v1/instance/attributes/$1" 2>/dev/null || true; }
# Candado antes que nada: aunque la instalación se trabe (y la vigía todavía no exista), la máquina se apaga al tope de horas.
MAX_H=$(md max-horas); [[ "$MAX_H" =~ ^[1-6]$ ]] || MAX_H=3
shutdown -P "+$(( MAX_H * 60 ))" "Tope de $MAX_H h de la IA local" >/dev/null 2>&1 || true
KIT=/opt/alma-nube/kit
fallar() {
  echo "✗ $*"
  rm -f /run/alma-nube/instalando
  [ -f "$KIT/instalar/nube-ia-local/puente/nube-puente.py" ] && python3 -I "$KIT/instalar/nube-ia-local/puente/nube-puente.py" --fallo "$*" || true
  systemctl poweroff; exit 1
}

# 1. El disco de datos
DISCO=/dev/disk/by-id/google-ia-datos
[ -e "$DISCO" ] || fallar "No veo el disco de datos ia-datos."
blkid "$DISCO" >/dev/null 2>&1 || mkfs.ext4 -q -m 0 -L ia-datos "$DISCO"
mkdir -p /mnt/ia
mountpoint -q /mnt/ia || mount -o discard,defaults "$DISCO" /mnt/ia || fallar "No pude montar el disco de datos."
grep -q ' /mnt/ia ' /etc/fstab || echo "LABEL=ia-datos /mnt/ia ext4 discard,defaults,nofail 0 2" >> /etc/fstab

# 2. El kit en su commit exacto
COMMIT=$(md kit-commit); REPO=$(md kit-repo)
[[ "$COMMIT" =~ ^[0-9a-f]{40}$ ]] || fallar "El metadato kit-commit no es un commit."
[[ "$REPO" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]] || fallar "El metadato kit-repo no es owner/repo."
command -v git >/dev/null || { apt-get update -q && apt-get install -y -q git >/dev/null; }
if [ "$(git -C "$KIT" rev-parse HEAD 2>/dev/null)" != "$COMMIT" ]; then
  rm -rf "$KIT"; mkdir -p "$(dirname "$KIT")"
  git clone -q --filter=blob:none --no-checkout "https://github.com/$REPO" "$KIT" || fallar "No pude traer el kit."
  git -C "$KIT" sparse-checkout set instalar/nube-ia-local
  git -C "$KIT" -c advice.detachedHead=false checkout -q "$COMMIT" || fallar "No encontré el commit $COMMIT."
fi
[ "$(git -C "$KIT" rev-parse HEAD)" = "$COMMIT" ] || fallar "El kit no quedó en el commit fijado."

# 3. Los packs
CON=""; for p in $(md packs-extra | tr ',' ' '); do [[ "$p" =~ ^[0-9]{2}$ ]] && CON="$CON --con $p"; done
bash "$KIT/instalar/nube-ia-local/instalar.sh" $CON
CODIGO=$?
if [ "$CODIGO" = 75 ]; then rm -f /var/lib/alma-nube/reiniciar; echo "Reinicio por el driver"; systemctl reboot; exit 0; fi
[ "$CODIGO" = 0 ] || fallar "La instalación no terminó (código $CODIGO). Detalle en $REG."

# 4. El puente
echo $(( $(date +%s) - INICIO )) > /run/alma-nube/instalado_s
rm -f /run/alma-nube/instalando
date +%s > /run/alma-nube/latido
systemctl restart nube-puente
echo "✓ Lista en $(( $(date +%s) - INICIO )) s"
