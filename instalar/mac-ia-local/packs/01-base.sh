#!/bin/bash
# Pack 01 · Base: herramientas de línea de comandos de Apple, Homebrew y Python 3.12.
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"

paso "Herramientas de línea de comandos de Apple (git, make, compiladores; no hace falta Xcode)"
if xcode-select -p >/dev/null 2>&1; then
  bien "Ya están en $(xcode-select -p)"
else
  aviso "Se abre una ventana de Apple: toca «Instalar» y espera a que termine (unos 5 a 15 minutos)."
  xcode-select --install || true
  esperar_listo "Cuando la ventana diga que el software se instaló"
  xcode-select -p >/dev/null 2>&1 || falla "Las herramientas de Apple todavía no aparecen. Vuelve a correr este pack."
  bien "Instaladas"
fi

paso "Homebrew (instalador de programas)"
BREW=/opt/homebrew/bin/brew
if [ -x "$BREW" ]; then
  bien "Ya está ($("$BREW" --version | head -1))"
else
  aviso "Homebrew te pedirá la contraseña de esta Mac (la de entrar al usuario). No se guarda en ningún lado."
  /bin/bash -c "$(curl -fsSL --proto '=https' https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
  [ -x "$BREW" ] || falla "Homebrew no quedó en /opt/homebrew. Mira el mensaje de arriba."
  bien "Instalado"
fi
eval "$("$BREW" shellenv)"
# Que la Terminal lo encuentre la próxima vez (una sola línea, sin repetirla).
if ! grep -qs 'brew shellenv' "$HOME/.zprofile"; then
  printf '\n# Homebrew (kit de la Mac de IA local)\neval "$(/opt/homebrew/bin/brew shellenv)"\n' >> "$HOME/.zprofile"
fi

paso "Python 3.12"
if "$BREW" list python@3.12 >/dev/null 2>&1; then
  bien "Ya está"
else
  "$BREW" install python@3.12
fi
PY="$("$BREW" --prefix python@3.12)/bin/python3.12"
"$PY" -c 'import sys; assert sys.version_info >= (3, 11)' || falla "Python 3.11 o más nuevo no quedó listo."
bien "$("$PY" --version)"
