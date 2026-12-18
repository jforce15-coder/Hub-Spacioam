#!/bin/bash
# Decisión 120 (docs/decisiones/120-ia-local-en-la-nube.md)
# La vigía de la IA local en la nube (Decisión 120): la corre un temporizador de systemd cada minuto.
# Apaga la máquina si pasan 15 min sin latido (sin trabajo) o si lleva encendida más horas que el tope de la sesión.
# No depende del puente ni del Hub: si el puente se cae, la máquina igual se apaga.
set -u
LATIDO=/run/alma-nube/latido
INACTIVA_S=$(( ${NUBE_INACTIVA_MIN:-15} * 60 ))
MAX_H=$(curl -fs -H 'Metadata-Flavor: Google' http://metadata.google.internal/computeMetadata/v1/instance/attributes/max-horas 2>/dev/null || echo 3)
[[ "$MAX_H" =~ ^[0-9]+$ ]] || MAX_H=3
ARRIBA=$(cut -d. -f1 /proc/uptime)
if [ "$ARRIBA" -gt $(( MAX_H * 3600 )) ]; then logger -t nube-vigia "Encendida más de $MAX_H h: me apago"; systemctl poweroff; exit 0; fi
[ -f /run/alma-nube/instalando ] && exit 0   # instalando: el tope de horas cuida, el de inactividad espera
if [ ! -f "$LATIDO" ]; then
  [ "$ARRIBA" -gt "$INACTIVA_S" ] && { logger -t nube-vigia "Sin latido desde el arranque: me apago"; systemctl poweroff; }
  exit 0
fi
EDAD=$(( $(date +%s) - $(stat -c %Y "$LATIDO") ))
if [ "$EDAD" -gt "$INACTIVA_S" ]; then logger -t nube-vigia "$(( EDAD / 60 )) min sin trabajo: me apago"; systemctl poweroff; fi
