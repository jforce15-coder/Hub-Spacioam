#!/bin/bash
# Pack 02 · Freefall: la app que ve la pantalla y mueve el mouse y el teclado (MIT, github.com/walidboulanouar/freefall).
# Decisión 085 (docs/decisiones/085-kit-mac-ia-local.md)
# No se cambia por otro agente de pantalla solo por estar en Rust: Decisión 095 (docs/decisiones/095-rust-solo-donde-conviene.md)
#
# Baja SIEMPRE la misma versión (tag y huella SHA-256 fijados en paquetes.json; nunca «latest»), revisa la huella antes
# de abrir nada, la copia a Aplicaciones y guía a Juan en los permisos. La cuarentena de macOS NO se quita: Juan toca
# «Abrir igual» él mismo. Para subir de versión: cambia tag y sha256 en paquetes.json en un PR.
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"

LISTA="$KIT_DIR/paquetes.json"
dato() { plutil -extract "packs.1.$1" raw -o - "$LISTA"; }
[ "$(dato id)" = "02" ] || falla "paquetes.json cambió de orden: el pack 02 tiene que ser el segundo."
REPO=$(dato version.repo); TAG=$(dato version.tag); ARCHIVO=$(dato version.archivo); HUELLA=$(dato version.sha256)
MODELO=$(dato modelo.modelo); PROVEEDOR=$(dato modelo.proveedor)
[[ "$HUELLA" =~ ^[0-9a-f]{64}$ ]] || falla "La huella SHA-256 de paquetes.json no es válida."
APP=/Applications/Freefall.app
PY_FREEFALL="$APP/Contents/Resources/brain/python/bin/python3"

version_instalada() { defaults read "$APP/Contents/Info" CFBundleShortVersionString 2>/dev/null || true; }

# ── 1. Bajar, revisar la huella y copiar a Aplicaciones ───────────────────────────────────────────────────────────────
paso "Freefall ${TAG} (fijado; huella revisada antes de abrir)"
if [ -d "$APP" ] && [ "v$(version_instalada)" = "$TAG" ]; then
  bien "Ya está la versión $TAG en Aplicaciones"
elif [ -d "$APP" ] && ! preguntar_si "Hay otra versión de Freefall ($(version_instalada)); el kit fija la $TAG. ¿La cambio por la $TAG?"; then
  aviso "Se queda la versión $(version_instalada) (el kit solo revisó la huella de la $TAG)."
else
  TMP=$(mktemp -d); trap 'hdiutil detach -quiet "$TMP/vol" 2>/dev/null || true; rm -rf "$TMP"' EXIT
  URL="https://github.com/$REPO/releases/download/$TAG/$ARCHIVO"
  aviso "Bajando $ARCHIVO de $REPO ($TAG)…"
  curl -fL --proto '=https' --proto-redir '=https' --retry 3 -o "$TMP/$ARCHIVO" "$URL" \
    || falla "No pude bajar Freefall. ¿Hay internet? Vuelve a correr el kit."
  if [ "$(sha256_de "$TMP/$ARCHIVO")" != "$HUELLA" ]; then
    falla "La huella del archivo NO coincide con la que fijamos. No lo abro ni lo instalo (puede estar dañado o cambiado). Avísale a Claude."
  fi
  bien "Huella SHA-256 correcta"
  mkdir "$TMP/vol"
  hdiutil attach -quiet -nobrowse -readonly -noautoopen -mountpoint "$TMP/vol" "$TMP/$ARCHIVO" \
    || falla "No pude abrir el archivo de Freefall."
  [ -d "$TMP/vol/Freefall.app" ] || falla "El archivo no trae Freefall.app."
  if pgrep -x Freefall >/dev/null; then
    aviso "Cierro Freefall para cambiarlo de versión."; osascript -e 'quit app "Freefall"' || true; sleep 2
  fi
  # ditto conserva la firma y los atributos (también la cuarentena: macOS pedirá «Abrir igual», como debe ser).
  ditto "$TMP/vol/Freefall.app" "$TMP/Freefall.app"
  hdiutil detach -quiet "$TMP/vol" || true
  if [ -d "$APP" ]; then rm -rf "$APP.anterior"; mv "$APP" "$APP.anterior"; fi
  mv "$TMP/Freefall.app" "$APP" || falla "No pude copiar Freefall a Aplicaciones."
  rm -rf "$APP.anterior"
  bien "Copiado a Aplicaciones"
fi
[ -x "$PY_FREEFALL" ] || falla "A Freefall le falta su cerebro (Python incluido). Borra Freefall de Aplicaciones y vuelve a correr este pack."

# ── 2. Abrirlo la primera vez y dar los permisos (los da Juan, con sus manos) ─────────────────────────────────────────
paso "Abrir Freefall y darle permisos"
cat <<'TXT'
  Ahora se abre Freefall. Ya revisamos su huella; el kit no le quita ningún candado de macOS. Haz esto:
    1. Si macOS dice que no lo puede abrir porque no está firmado por Apple, toca «Listo» (no «Mover a la papelera»),
       abre Ajustes del Sistema › Privacidad y seguridad y, abajo, en «Se bloqueó Freefall», toca «Abrir igual» y pon
       tu contraseña o huella. Si se abre sin preguntar, sigue al paso 2.
    2. Si Freefall pregunta si puede mandar lo que ve a Anthropic (Claude), di que sí: es el modelo que elegimos.
    3. En Ajustes del Sistema › Privacidad y seguridad, enciende Freefall en:
         · Grabación de pantalla y audio del sistema (para ver la pantalla)
         · Accesibilidad (para mover el mouse y escribir)
         · Monitoreo de entrada (para que lo pares con la tecla Esc)
       El Micrófono es opcional (solo si quieres hablarle).
    4. Si Freefall pide «Salir y volver a abrir», acéptalo.
  Deberías ver el ícono de Freefall arriba, en la barra de menús.
TXT
open "$APP" || true
esperar_listo "Cuando Freefall esté abierto y con los tres permisos encendidos"
pgrep -x Freefall >/dev/null || { open "$APP" || true; sleep 3; }
pgrep -x Freefall >/dev/null || falla "Freefall no está abierto. Ábrelo desde Aplicaciones (si pide «Abrir igual», ve al paso 2) y vuelve a correr el kit."
bien "Freefall abierto"

# ── 3. El modelo: Claude Haiku (Anthropic) ────────────────────────────────────────────────────────────────────────────
paso "Modelo: $PROVEEDOR · $MODELO"
defaults write ai.freefall.app provider -string "$PROVEEDOR"
defaults write ai.freefall.app model -string "$MODELO"
bien "Guardado (Freefall lo toma al volver a abrirse)"

# ── 4. La llave de Anthropic: al Llavero de macOS, nunca a un archivo ─────────────────────────────────────────────────
paso "Llave de Anthropic en el Llavero"
if security find-generic-password -s ai.freefall.app -a ANTHROPIC_API_KEY >/dev/null 2>&1 \
   && ! preguntar_si "Ya hay una llave de Anthropic guardada. ¿Quieres cambiarla?"; then
  bien "Se queda la que ya estaba"
else
  [ -t 0 ] || falla "Para guardar la llave hace falta una persona en la Terminal."
  cat <<'TXT'
  Abre console.anthropic.com › API Keys, crea una llave para «Mac de IA local» y cópiala.
  Pégala aquí cuando la Terminal pida la contraseña: no se ve mientras la pegas (es a propósito). Luego Enter dos veces
  (la segunda es para confirmarla). Queda solo en el Llavero de esta Mac, y solo Freefall puede leerla sin preguntar.
TXT
  # -w al final: «security» la pide sin mostrarla. -T: Freefall la lee sin la ventana de permiso.
  security add-generic-password -U -s ai.freefall.app -a ANTHROPIC_API_KEY -l "Freefall · Anthropic" -T "$APP" -w \
    || falla "No se guardó la llave. Vuelve a correr este pack."
  bien "Guardada en el Llavero (servicio ai.freefall.app)"
fi

# ── 5. Revisión: freefall doctor (no gasta: sin --ping) ───────────────────────────────────────────────────────────────
paso "Revisión de Freefall (freefall doctor)"
osascript -e 'quit app "Freefall"' >/dev/null 2>&1 || true; sleep 2; open "$APP"; sleep 4   # que tome el modelo nuevo
if "$PY_FREEFALL" -m freefall doctor < /dev/null; then
  bien "Freefall dice que está sano"
else
  aviso "freefall doctor avisó algo (arriba). Si es un permiso, enciéndelo en Privacidad y seguridad y vuelve a correr este pack."
  preguntar_si "¿Seguimos igual con la prueba en Dry-run?" || falla "Paraste en la revisión de Freefall."
fi

# ── 6. Prueba en Dry-run: Freefall piensa los pasos pero no toca nada ─────────────────────────────────────────────────
paso "Prueba en Dry-run (no mueve el mouse ni escribe)"
PY_ALMA="$(/opt/homebrew/bin/brew --prefix python@3.12 2>/dev/null)/bin/python3.12"
[ -x "$PY_ALMA" ] || PY_ALMA=/usr/bin/python3
"$PY_ALMA" -I "$KIT_DIR/puente/alma-puente.py" --probar "Abre el Finder y dime qué carpeta se ve" \
  || falla "La prueba en Dry-run no terminó. Mira ~/Library/Logs/Freefall/brain.log o avísale a Claude."
bien "Freefall respondió en Dry-run"
