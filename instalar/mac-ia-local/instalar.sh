#!/bin/bash
# Kit de la Mac de IA local: corre los packs de paquetes.json en orden.
# Decisión 083 (docs/decisiones/083-kit-mac-ia-local.md)
#
#   bash instalar.sh              corre los packs «listo» que falten, en orden; se detiene al primer error
#   bash instalar.sh --pack 02    corre solo ese pack (aunque ya esté hecho)
#   bash instalar.sh --estado     dice qué packs están hechos y cuáles faltan, sin instalar nada
#   bash instalar.sh --con 90     además de los «listo», corre un pack «mas_adelante» (p. ej. Ollama)
#
# Se puede correr las veces que haga falta: lo hecho se salta (y cada pack revisa su propio estado).
# La lista y el orden viven solo en paquetes.json (la lee plutil, que viene con macOS).

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/comun.sh"

SOLO=""; CON=""; ESTADO=0
while [ $# -gt 0 ]; do
  case "$1" in
    --pack) SOLO="${2:-}"; shift 2 ;;
    --con) CON="${2:-}"; shift 2 ;;
    --estado) ESTADO=1; shift ;;
    -h|--help) sed -n 2,9p "$0"; exit 0 ;;
    *) falla "No conozco «$1». Usa --pack NN, --con NN o --estado." ;;
  esac
done

[ "$(uname -s)" = "Darwin" ] || falla "Este kit es para macOS."
es_mac_apple_silicon || falla "Esta Mac no es Apple silicon (M1 o más nueva): Freefall no corre en Mac con Intel."
[ "$(version_macos_mayor)" -ge 14 ] || falla "Hace falta macOS 14 o más nuevo (esta Mac tiene $(sw_vers -productVersion))."

LISTA="$KIT_DIR/paquetes.json"
campo() { plutil -extract "packs.$1.$2" raw -o - "$LISTA" 2>/dev/null || true; }
N=0; while plutil -extract "packs.$N.id" raw -o - "$LISTA" >/dev/null 2>&1; do N=$((N + 1)); done
[ "$N" -gt 0 ] || falla "No pude leer paquetes.json."
if [ -n "$SOLO$CON" ]; then
  for pedido in $SOLO $CON; do
    hay=0; for ((i = 0; i < N; i++)); do [ "$(campo "$i" id)" = "$pedido" ] && hay=1; done
    [ "$hay" = 1 ] || falla "No hay un pack «$pedido». Mira la lista con: bash instalar.sh --estado"
  done
fi

printf '%sKit de la Mac de IA local%s · %s packs\n' "$NEG" "$FIN" "$N"
for ((i = 0; i < N; i++)); do
  id=$(campo "$i" id); nombre=$(campo "$i" nombre); script=$(campo "$i" script); estado=$(campo "$i" estado)
  if [ "$ESTADO" = 1 ]; then
    if pack_esta "$id"; then bien "$id · $nombre (hecho el $(cat "$KIT_DATOS/pack-$id.hecho"))"
    elif [ "$estado" = "mas_adelante" ]; then aviso "$id · $nombre (más adelante)"
    else aviso "$id · $nombre (falta)"; fi
    continue
  fi
  if [ -n "$SOLO" ] && [ "$id" != "$SOLO" ]; then continue; fi
  if [ -z "$SOLO" ]; then
    if [ "$estado" = "mas_adelante" ] && [ "$id" != "$CON" ]; then continue; fi
    if pack_esta "$id"; then bien "$id · $nombre: ya estaba"; continue; fi
  fi
  [ -f "$KIT_DIR/$script" ] || falla "Falta el archivo $script del pack $id."
  paso "Pack $id · $nombre"
  bash "$KIT_DIR/$script" || falla "El pack $id · $nombre no terminó. Arriba dice qué pasó; arréglalo y vuelve a correr el kit."
  pack_hecho "$id"
  bien "Pack $id listo."
done

[ "$ESTADO" = 1 ] || printf '\n%sListo.%s Revisa el estado cuando quieras con: bash instalar.sh --estado\n' "$NEG" "$FIN"
