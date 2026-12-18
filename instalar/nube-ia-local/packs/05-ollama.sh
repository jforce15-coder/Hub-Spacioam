#!/bin/bash
# Pack 05 · Ollama fijado (tag y huella del archivo oficial, nunca el instalador «latest») y un modelo chico. Decisión 120.
# Escucha solo en 127.0.0.1; los modelos viven en el disco de datos.
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"

TAG=$(dato packs.5.version.tag); ARCH=$(dato packs.5.version.archivo); HUELLA=$(dato packs.5.version.sha256); MODELO=$(dato packs.5.modelo.nombre)
paso "Ollama $TAG"
if [ "$(/usr/local/bin/ollama --version 2>/dev/null | grep -o '[0-9][0-9.]*' | tail -1)" != "${TAG#v}" ]; then
  bajar_con_huella "https://github.com/ollama/ollama/releases/download/$TAG/$ARCH" "$IA/descargas/$ARCH" "$HUELLA"
  tar --zstd -xf "$IA/descargas/$ARCH" -C /usr/local
fi
id ollama >/dev/null 2>&1 || useradd -r -s /bin/false -U -m -d /usr/share/ollama ollama
mkdir -p "$IA/ollama"; chown -R ollama:ollama "$IA/ollama"
cat > /etc/systemd/system/ollama.service <<UNIDAD
[Unit]
Description=Ollama (solo 127.0.0.1) · IA local en la nube
After=network-online.target mnt-ia.mount
[Service]
User=ollama
Group=ollama
Environment=OLLAMA_HOST=127.0.0.1:11434
Environment=OLLAMA_MODELS=$IA/ollama
ExecStart=/usr/local/bin/ollama serve
Restart=always
[Install]
WantedBy=multi-user.target
UNIDAD
systemctl daemon-reload; systemctl enable --now ollama >/dev/null 2>&1
for _ in $(seq 1 30); do curl -fs http://127.0.0.1:11434/api/version >/dev/null && break; sleep 1; done
bien "Ollama $(curl -fs http://127.0.0.1:11434/api/version | jq -r .version)"
paso "Modelo $MODELO"
OLLAMA_HOST=127.0.0.1:11434 /usr/local/bin/ollama pull "$MODELO" >/dev/null
bien "$MODELO listo"
