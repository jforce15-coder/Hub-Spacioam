#!/bin/bash
# Pack 03 · Puente con Alma (Puente de escritorio).
# Decisión 085 (docs/decisiones/085-kit-mac-ia-local.md)
# Un agente de launchd que le pregunta al Hub si hay tareas de escritorio (solo salidas HTTPS, ningún puerto abierto) y
# las corre con Freefall. La Mac se identifica con una llave propia que se crea aquí, queda en el Llavero y Juan la pega
# una vez en la app de Alma (Ajustes › Llaves › ESCRITORIO_LLAVE). La llave nunca se muestra ni se escribe en un archivo.
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"

ETIQUETA=com.spacioam.alma-puente
PLIST="$HOME/Library/LaunchAgents/$ETIQUETA.plist"
PY="$(/opt/homebrew/bin/brew --prefix python@3.12 2>/dev/null || true)/bin/python3.12"
[ -x "$PY" ] || falla "Falta Python 3.12: corre primero el pack 01."
[ -x /Applications/Freefall.app/Contents/Resources/brain/python/bin/python3 ] || falla "Falta Freefall: corre primero el pack 02."

# ── 1. La dirección del Hub: la misma que usa la app (js/alma-client.js, ya pública en el repo) ───────────────────────
paso "Dirección del Hub"
CLIENTE="$KIT_DIR/../../js/alma-client.js"
[ -f "$CLIENTE" ] || falla "No encuentro js/alma-client.js: corre el kit desde la carpeta del Hub completa (no solo instalar/)."
HUB=$(grep -o "https://script.google.com/macros/s/[A-Za-z0-9_-]*/exec" "$CLIENTE" | head -1)
[ -n "$HUB" ] || falla "No encontré la dirección del Hub en js/alma-client.js."
MAC=$(scutil --get ComputerName 2>/dev/null || hostname -s)
"$PY" -I - "$KIT_DATOS/puente.json" "$HUB" "$MAC" <<'PYEOF'
import json, os, sys
ruta, hub, mac = sys.argv[1], sys.argv[2], sys.argv[3][:40]
c = {}
try:   # lo que dejaron otros packs (la Red del 04, el modelo del 90) se queda
    with open(ruta, encoding="utf-8") as f:
        c = json.load(f)
except (OSError, ValueError):
    pass
c.update({"hub": hub, "mac": mac})
with open(ruta, "w", encoding="utf-8") as f:
    json.dump(c, f, ensure_ascii=False, indent=2)
os.chmod(ruta, 0o600)
PYEOF
bien "Guardada en ~/Library/Application Support/Alma/puente.json (esta Mac se llama «$MAC»)"

# ── 2. La llave del puente: se crea aquí, va al Llavero y al portapapeles (nunca a la pantalla) ────────────────────────
paso "Llave del puente"
nueva=1
if security find-generic-password -s "$LLAVERO_ALMA" -a ESCRITORIO_LLAVE >/dev/null 2>&1; then
  if preguntar_si "Esta Mac ya tiene su llave del puente. ¿Hago una nueva? (la de antes deja de servir)"; then nueva=1; else nueva=0; fi
fi
if [ "$nueva" = 1 ]; then
  LLAVE=$(openssl rand -hex 32)
  # Por «security -i» (lee la orden de la entrada): la llave no aparece en la lista de procesos.
  printf 'add-generic-password -U -s %s -a ESCRITORIO_LLAVE -l "Alma · Puente de escritorio" -w %s\n' "$LLAVERO_ALMA" "$LLAVE" \
    | security -i >/dev/null || falla "No pude guardar la llave en el Llavero."
  unset LLAVE
  bien "Llave nueva guardada en el Llavero (servicio $LLAVERO_ALMA)"
fi
if [ "$nueva" = 1 ] || preguntar_si "¿La copio otra vez para pegarla en la app de Alma?"; then
  security find-generic-password -s "$LLAVERO_ALMA" -a ESCRITORIO_LLAVE -w | tr -d '\n' | pbcopy
  cat <<'TXT'
  La llave está copiada (no se muestra). En tu iPhone o iPad:
    1. Abre la app de Alma › Ajustes › Llaves.
    2. Busca ESCRITORIO_LLAVE, toca y pega (si el portapapeles no pasa solo, usa el iPhone con el mismo Apple ID:
       «Portapapeles universal»).
    3. Guarda. Deberías ver «guardada» y sus 4 últimas letras.
TXT
  esperar_listo "Cuando la llave esté guardada en la app de Alma"
  printf '' | pbcopy
  bien "Portapapeles vaciado"
fi

# ── 3. El agente de launchd ───────────────────────────────────────────────────────────────────────────────────────────
paso "Agente del puente (arranca solo al prender la Mac)"
install -m 700 "$KIT_DIR/puente/alma-puente.py" "$KIT_DATOS/alma-puente.py"
install -m 600 "$KIT_DIR/puente/alma_red.py" "$KIT_DATOS/alma_red.py"   # la Red de dispositivos (pack 04, Decisión 164)
mkdir -p "$HOME/Library/LaunchAgents"
sed -e "s#__PYTHON__#$PY#g" -e "s#__HOME__#$HOME#g" "$KIT_DIR/puente/$ETIQUETA.plist" > "$PLIST.nuevo"
plutil -lint -s "$PLIST.nuevo" || falla "La plantilla del agente salió mal."
mv "$PLIST.nuevo" "$PLIST"
launchctl bootout "gui/$(id -u)/$ETIQUETA" 2>/dev/null || true   # si ya estaba, se recarga con lo nuevo
launchctl bootstrap "gui/$(id -u)" "$PLIST" || falla "launchd no aceptó el agente del puente."
bien "Agente cargado ($ETIQUETA)"

# ── 4. Revisión: una vuelta con el Hub ────────────────────────────────────────────────────────────────────────────────
paso "Primera vuelta con el Hub"
"$PY" -I "$KIT_DATOS/alma-puente.py" --una-vez || true
cat <<'TXT'
  Arriba debería decir una de estas (todas están bien hoy):
    · «La cola de escritorio está apagada en el Hub»: normal. Se enciende en la app de Alma › Ajustes › Llaves ›
      ESCRITORIO_ENCENDIDO, escribiendo 1 (y 0 para apagarla).
    · Nada más (sin avisos): la cola está encendida y no hay tareas.
  Si dice «llave incorrecta», la llave de la app no es la de esta Mac: vuelve a correr este pack y elige copiarla.
  El registro del puente está en ~/Library/Logs/Alma/puente.log.
TXT
