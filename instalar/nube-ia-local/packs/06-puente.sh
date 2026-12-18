#!/bin/bash
# Pack 06 · Puente con el Hub y vigía. Decisión 120.
# Deja corriendo, con systemd: ComfyUI (127.0.0.1:8188, usuario alma-ia), el puente que le pregunta al Hub por trabajos
# (solo salidas HTTPS) y la vigía que apaga la máquina a los 15 min sin trabajo o al pasar el tope de horas de la sesión.
# Ningún puerto se abre a la red: la red de la máquina además no tiene reglas de entrada (docs/infra/nube-ia-setup.sh).
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"
[ -f "$COMFY/main.py" ] || falla "Falta ComfyUI: corre primero el pack 02."

paso "Usuario de ComfyUI"
id alma-ia >/dev/null 2>&1 || useradd -r -s /bin/false -U -m -d /var/lib/alma-ia alma-ia
mkdir -p "$COMFY/output" "$COMFY/input" "$COMFY/temp" "$COMFY/user"
chown -R alma-ia:alma-ia "$COMFY/output" "$COMFY/input" "$COMFY/temp" "$COMFY/user"
bien "alma-ia"

paso "Servicios"
cat > /etc/systemd/system/comfyui.service <<UNIDAD
[Unit]
Description=ComfyUI (solo 127.0.0.1) · IA local en la nube
After=network-online.target
[Service]
User=alma-ia
Group=alma-ia
WorkingDirectory=$COMFY
ExecStart=$PY $COMFY/main.py --listen 127.0.0.1 --port 8188 --disable-auto-launch
Restart=always
[Install]
WantedBy=multi-user.target
UNIDAD
cat > /etc/systemd/system/nube-puente.service <<UNIDAD
[Unit]
Description=Puente de la IA local en la nube (pregunta al Hub; sin puertos)
After=network-online.target comfyui.service ollama.service
Wants=network-online.target
[Service]
ExecStart=/usr/bin/python3 -I $KIT_DIR/puente/nube-puente.py
Restart=on-failure
RestartSec=20
[Install]
WantedBy=multi-user.target
UNIDAD
cat > /etc/systemd/system/nube-vigia.service <<UNIDAD
[Unit]
Description=Vigía: apaga la máquina sin trabajo (15 min) o al pasar el tope de horas
[Service]
Type=oneshot
ExecStart=/bin/bash $KIT_DIR/puente/nube-vigia.sh
UNIDAD
cat > /etc/systemd/system/nube-vigia.timer <<UNIDAD
[Unit]
Description=Vigía de la IA local en la nube, cada minuto
[Timer]
OnBootSec=2min
OnUnitActiveSec=1min
[Install]
WantedBy=timers.target
UNIDAD
systemctl daemon-reload
systemctl enable --now nube-vigia.timer comfyui >/dev/null 2>&1
systemctl enable nube-puente >/dev/null 2>&1   # arranque.sh lo inicia al terminar de instalar
bien "comfyui, nube-puente y nube-vigia (cada minuto)"
ss -ltnH | awk '{print $4}' | grep -v -E '^(127\.0\.0\.1|\[::1\]|127\.0\.0\.53|127\.0\.0\.54):' | grep -v ':22$' && aviso "Hay algo escuchando fuera de 127.0.0.1 (arriba). La red no deja entrar, pero revísalo." || bien "Nada escucha fuera de 127.0.0.1 (salvo SSH por IAP)"
