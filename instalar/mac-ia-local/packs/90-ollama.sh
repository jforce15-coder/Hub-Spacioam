#!/bin/bash
# Pack 90 · Ollama: el peldaño local de la Escalera de la IA (modelos gratis que corren en esta Mac).
# «Más adelante»: instalar.sh no lo corre solo. Se corre a propósito con: bash instalar.sh --con 90
# Solo instala Ollama; el modelo lo elige Juan (no baja ninguno por su cuenta: pesan varios GB).
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"

BREW=/opt/homebrew/bin/brew
[ -x "$BREW" ] || falla "Falta Homebrew: corre primero el pack 01."
preguntar_si "Ollama es el peldaño local de la Escalera de la IA (más adelante). ¿Lo instalo ahora?" || falla "No se instaló Ollama (dijiste que no)."

paso "Ollama"
if "$BREW" list ollama >/dev/null 2>&1; then bien "Ya está"; else "$BREW" install ollama; fi
"$BREW" services start ollama >/dev/null
bien "Ollama corre en esta Mac (solo escucha en 127.0.0.1, no abre puertos a la red)."
aviso "Para bajar un modelo, dile a Claude cuál quieres; se baja con: ollama pull <nombre>."
