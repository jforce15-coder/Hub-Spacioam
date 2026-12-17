#!/bin/bash
# Kit de la Mac de IA local · piezas comunes de los packs (Decisión 084).
# Lo cargan instalar.sh y cada pack con «source». No instala nada por sí solo.
# Reglas de todos los packs: se pueden correr otra vez sin romper nada (idempotentes), dicen qué hacen antes de hacerlo,
# se detienen al primer error y nunca escriben una llave en un archivo, en la pantalla ni en el repo.

set -euo pipefail

KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
KIT_DATOS="$HOME/Library/Application Support/Alma"        # lo que el kit guarda en esta Mac (nunca llaves)
KIT_LOGS="$HOME/Library/Logs/Alma"
mkdir -p "$KIT_DATOS" "$KIT_LOGS"
chmod 700 "$KIT_DATOS"

# El Llavero de macOS: servicio de Alma para la llave del puente (la de Freefall usa su propio servicio, ai.freefall.app).
LLAVERO_ALMA="com.spacioam.alma.puente"

if [ -t 1 ]; then NEG=$'\033[1m'; VERDE=$'\033[32m'; ROJO=$'\033[31m'; AMAR=$'\033[33m'; FIN=$'\033[0m'
else NEG=""; VERDE=""; ROJO=""; AMAR=""; FIN=""; fi

paso()  { printf '\n%s▸ %s%s\n' "$NEG" "$*" "$FIN"; }
bien()  { printf '  %s✓%s %s\n' "$VERDE" "$FIN" "$*"; }
aviso() { printf '  %s!%s %s\n' "$AMAR" "$FIN" "$*"; }
falla() { printf '\n%s✗ %s%s\n' "$ROJO" "$*" "$FIN" >&2; exit 1; }

# Espera a que Juan haga algo en la pantalla (un permiso, un botón) y diga «listo». Sin terminal, se detiene.
esperar_listo() {
  [ -t 0 ] || falla "Este paso necesita a una persona frente a la Mac. Corre el kit desde Terminal."
  local r=""
  while :; do
    printf '  %s→ %s%s\n    Escribe «listo» cuando termines (o «salir» para parar aquí): ' "$NEG" "$1" "$FIN"
    read -r r
    case "$r" in listo|Listo|LISTO) return 0 ;; salir|Salir|SALIR) falla "Paraste en este paso. Vuelve a correr el kit cuando quieras: retoma donde quedó." ;; esac
  done
}

# Pregunta sí/no. Sin terminal, la respuesta es «no» (falla cerrado).
preguntar_si() {
  [ -t 0 ] || return 1
  local r=""; printf '  %s? %s%s [s/n] ' "$NEG" "$1" "$FIN"; read -r r
  case "$r" in s|S|si|sí|Si|Sí|SI|y|Y|yes) return 0 ;; *) return 1 ;; esac
}

es_mac_apple_silicon() { [ "$(uname -s)" = "Darwin" ] && [ "$(uname -m)" = "arm64" ]; }

version_macos_mayor() { sw_vers -productVersion | cut -d. -f1; }

# SHA-256 de un archivo (shasum viene con macOS).
sha256_de() { shasum -a 256 "$1" | awk '{print $1}'; }

# Marca de pack hecho: el kit sabe dónde retomar.
pack_hecho()   { date -u +%Y-%m-%dT%H:%M:%SZ > "$KIT_DATOS/pack-$1.hecho"; }
pack_esta()    { [ -f "$KIT_DATOS/pack-$1.hecho" ]; }
