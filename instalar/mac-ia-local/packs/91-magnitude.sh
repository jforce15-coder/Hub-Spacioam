#!/bin/bash
# Pack 91 · El Navegador de la casa: Magnitude en esta Mac, con un modelo abierto que ve (Ollama, 127.0.0.1).
# Decisión 210 (docs/decisiones/210-navegador-de-la-casa.md)
# Proyecto «Modelo Alma › Cerebro en casa» (Juan, 25-dic-2026: la computadora de la casa será una Mac). Va después del pack 90:
#   bash instalar.sh --con 91
# Todo queda fijado: Node sale de Homebrew, Magnitude y lo suyo de package-lock.json (npm ci revisa la huella de cada paquete,
# sin correr scripts de instalación) y Chromium lo baja Patchright (Magnitude lo trae con el nombre «playwright»).
# El navegador solo mira (GET o HEAD a internet público, nunca a la red de la casa) y Ollama sigue escuchando solo en 127.0.0.1.
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"

BREW=/opt/homebrew/bin/brew
PY="$("$BREW" --prefix python@3.12 2>/dev/null || true)/bin/python3.12"
[ -x "$BREW" ] || falla "Falta Homebrew: corre primero el pack 01."
[ -x "$PY" ] || falla "Falta Python 3.12: corre primero el pack 01."
[ -f "$KIT_DATOS/puente.json" ] || falla "Falta el puente: corre primero el pack 03."
curl -fs http://127.0.0.1:11434/api/version >/dev/null || falla "Ollama no corre en esta Mac: corre primero el pack 90."
MODELO=$("$PY" -I -c 'import json,sys; print(next(p for p in json.load(open(sys.argv[1]))["packs"] if p["id"] == "91")["modelo"]["nombre"])' "$KIT_DIR/paquetes.json" 2>/dev/null || true)
[ -n "$MODELO" ] || falla "paquetes.json no dice qué modelo bajar (el «modelo» del pack 91)."

paso "Node"
if "$BREW" list node@22 >/dev/null 2>&1; then bien "Ya está"; else "$BREW" install node@22; fi
NODE=/opt/homebrew/opt/node@22/bin/node
NPM=/opt/homebrew/opt/node@22/bin/npm
[ -x "$NODE" ] || falla "No encontré Node en $NODE."
bien "Node $("$NODE" --version)"

paso "Magnitude (fijado en package-lock.json)"
DEST="$KIT_DATOS/navegador"
install -d -m 700 "$DEST"
for f in package.json package-lock.json alma-navegador.mjs regla.mjs portero.mjs; do install -m 600 "$KIT_DIR/navegador/$f" "$DEST/$f"; done
( cd "$DEST" && PATH="/opt/homebrew/opt/node@22/bin:$PATH" "$NPM" ci --omit=dev --ignore-scripts --no-audit --no-fund >/dev/null ) || falla "npm ci no pudo instalar Magnitude."
bien "Magnitude listo en $DEST"

paso "Chromium para el navegador"
( cd "$DEST" && "$NODE" node_modules/playwright/cli.js install chromium >/dev/null ) || falla "No pude bajar Chromium."
bien "Chromium listo"

paso "Modelo que ve: $MODELO"
/opt/homebrew/bin/ollama pull "$MODELO" >/dev/null || falla "No pude bajar $MODELO."
bien "$MODELO listo"

paso "El puente corre las tareas «navegar»"
"$PY" -I - "$KIT_DATOS/puente.json" "$NODE" "$DEST/alma-navegador.mjs" "$MODELO" <<'PYEOF'
import json, os, sys
ruta, node, script, modelo = sys.argv[1:5]
with open(ruta, encoding="utf-8") as f:
    c = json.load(f)
c["navegador"] = {"node": node, "script": script, "modelo": modelo}
with open(ruta, "w", encoding="utf-8") as f:
    json.dump(c, f, ensure_ascii=False, indent=2)
os.chmod(ruta, 0o600)
PYEOF
launchctl kickstart -k "gui/$(id -u)/com.spacioam.alma-puente" 2>/dev/null || aviso "Reinicia el puente (o la Mac) para que tome el navegador."
bien "Listo. Con la cola encendida (Ajustes › Mac conectada), Alma ofrece el navegador en su chat."
