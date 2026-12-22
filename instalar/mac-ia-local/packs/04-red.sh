#!/bin/bash
# Pack 04 · Red de dispositivos (cifrada).
# Decisión 164 (docs/decisiones/164-red-de-dispositivos.md)
# Une esta Mac a la Red de dispositivos de Alma: crea la llave del equipo en el Llavero (nunca se muestra), pide el alta al
# Hub una sola vez y muestra una huella de 6 letras que Juan escribe en la app para aprobarla. Desde ahí, el puente habla
# con el Hub firmado y cifrado, y la llave ya no viaja. Hoy solo equipos propios (etapa «propios»).
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"

ETIQUETA=com.spacioam.alma-puente
PY="$(/opt/homebrew/bin/brew --prefix python@3.12 2>/dev/null || true)/bin/python3.12"
[ -x "$PY" ] || falla "Falta Python 3.12: corre primero el pack 01."
[ -f "$KIT_DATOS/puente.json" ] && [ -f "$KIT_DATOS/alma_red.py" ] || falla "Falta el puente: corre primero el pack 03."

paso "Alta en la Red de dispositivos"
cat <<'TXT'
  Antes: en la app de Alma › Ajustes › Llaves, RED_DISPOSITIVOS_ENCENDIDA tiene que estar en 1 (y, para recibir tareas,
  también ESCRITORIO_ENCENDIDO en 1).
TXT
esperar_listo "Cuando esté en 1"
"$PY" -I "$KIT_DATOS/alma_red.py" alta || falla "El Hub no aceptó el alta (arriba dice por qué)."
cat <<'TXT'
  Aprueba esta Mac con la huella de 6 letras de arriba en la pantalla de la Red de dispositivos de la app de Alma
  (si no coincide, el Hub no la deja entrar). Mientras esa pantalla no exista, este pack queda «más adelante».
TXT
esperar_listo "Cuando la hayas aprobado"

paso "Revisión: un latido cifrado"
"$PY" -I "$KIT_DATOS/alma_red.py" estado || aviso "Todavía no responde como aprobada: revisa la huella en la app."
launchctl kickstart -k "gui/$(id -u)/$ETIQUETA" 2>/dev/null || true   # el puente arranca otra vez y ya habla por la Red
bien "Listo. Si la Mac es portátil, solo recibe tareas enchufada a la corriente."
