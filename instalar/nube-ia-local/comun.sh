#!/bin/bash
# Kit de la IA local en la nube · piezas comunes de los packs (Decisión 120).
# Lo cargan instalar.sh y cada pack con «source». No instala nada por sí solo.
# Reglas de todos los packs: se pueden correr otra vez sin romper nada (idempotentes), dicen qué hacen antes de hacerlo,
# se detienen al primer error y nunca escriben una llave en un archivo, en la pantalla ni en el repo.
# Corre como root dentro de la máquina (lo arranca arranque.sh, el script de inicio de Google Cloud).

set -euo pipefail

KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IA="${IA:-/mnt/ia}"                         # el disco de datos: entorno de Python, ComfyUI, modelos (persiste)
KIT_ESTADO="/var/lib/alma-nube"            # marcas de packs hechos (disco de arranque: si se recrea, cada pack se revisa)
KIT_LOGS="/var/log/alma-nube"
mkdir -p "$KIT_ESTADO" "$KIT_LOGS"
chmod 700 "$KIT_ESTADO"
VENV="$IA/venv"
PY="$VENV/bin/python3"
COMFY="$IA/ComfyUI"

paso()  { printf '\n▸ %s\n' "$*"; }
bien()  { printf '  ✓ %s\n' "$*"; }
aviso() { printf '  ! %s\n' "$*"; }
falla() { printf '\n✗ %s\n' "$*" >&2; exit 1; }

# Lee un campo de paquetes.json con Python del sistema (sin cargar nada de la carpeta del kit).
dato() { python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1]));
for k in sys.argv[2].split("."): d=d[int(k)] if isinstance(d,list) else d[k]
print(d if not isinstance(d,(dict,list)) else json.dumps(d))' "$KIT_DIR/paquetes.json" "$1"; }

# Lee un campo de UN pack por su id (no por su lugar en la lista): «de_pack 05 version.tag». Si el pack o el campo no
# existen, se detiene diciendo cuál: así un pack nuevo en medio de la lista no hace que otro lea lo ajeno.
# Decisión 194 (docs/decisiones/194-ia-local-mas-rapida.md)
de_pack() { python3 -I -c 'import json,sys; d=[p for p in json.load(open(sys.argv[1]))["packs"] if p["id"]==sys.argv[2]]
if not d: sys.exit("no hay un pack «%s» en paquetes.json" % sys.argv[2])
d=d[0]
for k in sys.argv[3].split("."):
    try: d=d[int(k)] if isinstance(d,list) else d[k]
    except (KeyError,IndexError,ValueError): sys.exit("el pack «%s» no tiene «%s» en paquetes.json" % (sys.argv[2], sys.argv[3]))
print(d if not isinstance(d,(dict,list)) else json.dumps(d))' "$KIT_DIR/paquetes.json" "$1" "$2"; }

sha256_de() { sha256sum "$1" | awk '{print $1}'; }

# Baja una URL a un archivo y revisa su huella. Si el archivo ya está con la huella correcta, no baja nada.
bajar_con_huella() {
  local url="$1" destino="$2" huella="$3"
  if [ -f "$destino" ] && [ -f "$destino.sha256" ] && [ "$(cat "$destino.sha256")" = "$huella" ]; then bien "Ya estaba: $(basename "$destino")"; return 0; fi
  mkdir -p "$(dirname "$destino")"
  curl -fL --retry 5 --retry-delay 10 -C - -o "$destino.parcial" "$url" || falla "No pude bajar $(basename "$destino")."
  [ "$(sha256_de "$destino.parcial")" = "$huella" ] || { rm -f "$destino.parcial"; falla "La huella de $(basename "$destino") no coincide: no lo uso."; }
  mv "$destino.parcial" "$destino"; echo "$huella" > "$destino.sha256"
  bien "Bajado y revisado: $(basename "$destino")"
}

pack_hecho() { date -u +%Y-%m-%dT%H:%M:%SZ > "$KIT_ESTADO/pack-$1.hecho"; }
pack_esta()  { [ -f "$KIT_ESTADO/pack-$1.hecho" ]; }

# Lo que la máquina sabe de sí misma (metadatos de Google Cloud; nunca llaves).
metadato() { curl -fs -H 'Metadata-Flavor: Google' "http://metadata.google.internal/computeMetadata/v1/instance/attributes/$1" 2>/dev/null || true; }
