#!/bin/bash
# Pack 90 · Ollama y su modelo: el peldaño de la Mac en la tabla de rutas de la IA (ruta «mac-local»).
# Decisión 191 (docs/decisiones/191-peldano-de-la-mac.md)
# Juan dijo que sí (20-dic-2026: «tener el modelo Mac Mini en la Mac Mini»). Va al final porque se corre después del puente:
#   bash instalar.sh --con 90
# El modelo es el mismo de la IA local en la nube (instalar/nube-ia-local, pack 05): un solo modelo, el mismo proceso.
# Ollama sale de Homebrew (su fórmula trae la huella de cada descarga) y solo escucha en 127.0.0.1: ningún puerto abierto a la red.
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"

BREW=/opt/homebrew/bin/brew
PY="$("$BREW" --prefix python@3.12 2>/dev/null || true)/bin/python3.12"
[ -x "$BREW" ] || falla "Falta Homebrew: corre primero el pack 01."
[ -x "$PY" ] || falla "Falta Python 3.12: corre primero el pack 01."
MODELO=$("$PY" -I -c 'import json,sys; print(next(p for p in json.load(open(sys.argv[1]))["packs"] if p["id"] == "90")["modelo"]["nombre"])' "$KIT_DIR/paquetes.json" 2>/dev/null || true)
[ -f "$KIT_DATOS/puente.json" ] || falla "Falta el puente: corre primero el pack 03."
[ -n "$MODELO" ] || falla "paquetes.json no dice qué modelo bajar (el «modelo» del pack 90)."

paso "Ollama"
if "$BREW" list ollama >/dev/null 2>&1; then bien "Ya está"; else "$BREW" install ollama; fi
"$BREW" services start ollama >/dev/null
for _ in $(seq 1 30); do curl -fs http://127.0.0.1:11434/api/version >/dev/null && break; sleep 1; done
curl -fs http://127.0.0.1:11434/api/version >/dev/null || falla "Ollama no arrancó (mira: brew services info ollama)."
if /usr/sbin/lsof -nP -iTCP:11434 -sTCP:LISTEN 2>/dev/null | awk 'NR > 1 { print $9 }' | grep -qv '^127\.0\.0\.1:'; then
  falla "Ollama escucha en la red, no solo en esta Mac. Quita OLLAMA_HOST (launchctl unsetenv OLLAMA_HOST) y corre otra vez el pack."
fi
bien "Ollama corre en esta Mac (solo escucha en 127.0.0.1)."

paso "Modelo $MODELO"
/opt/homebrew/bin/ollama pull "$MODELO" >/dev/null || falla "No pude bajar $MODELO."
bien "$MODELO listo"

paso "El puente contesta las consultas del peldaño de la Mac"
"$PY" -I - "$KIT_DATOS/puente.json" "$MODELO" <<'PYEOF'
import json, os, sys
ruta, modelo = sys.argv[1], sys.argv[2]
with open(ruta, encoding="utf-8") as f:
    c = json.load(f)
c["modelo_local"] = modelo
with open(ruta, "w", encoding="utf-8") as f:
    json.dump(c, f, ensure_ascii=False, indent=2)
os.chmod(ruta, 0o600)
PYEOF
launchctl kickstart -k "gui/$(id -u)/com.spacioam.alma-puente" 2>/dev/null || aviso "Reinicia el puente (o la Mac) para que tome el modelo."
bien "Listo. Falta encenderlo en el Hub: Ajustes › Llaves › IA_MAC = 1."
