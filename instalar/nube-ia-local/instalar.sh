#!/bin/bash
# Kit de la IA local en la nube: corre los packs de paquetes.json en orden.
# Decisión 120 (docs/decisiones/120-ia-local-en-la-nube.md)
#
#   bash instalar.sh              corre los packs «listo» que falten, en orden; se detiene al primer error
#   bash instalar.sh --pack 03    corre solo ese pack (aunque ya esté hecho)
#   bash instalar.sh --estado     dice qué packs están hechos y cuáles faltan, sin instalar nada
#   bash instalar.sh --con 90     además de los «listo», corre un pack «opcional» (p. ej. el modelo creativo con uai)
#
# Lo corre solo arranque.sh en cada encendido (lo hecho se salta en segundos). La lista vive solo en paquetes.json.

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/comun.sh"

SOLO=""; CON=""; ESTADO=0
while [ $# -gt 0 ]; do
  case "$1" in
    --pack) SOLO="${2:-}"; shift 2 ;;
    --con) CON="${CON} ${2:-}"; shift 2 ;;
    --estado) ESTADO=1; shift ;;
    -h|--help) sed -n 2,9p "$0"; exit 0 ;;
    *) falla "No conozco «$1». Usa --pack NN, --con NN o --estado." ;;
  esac
done

[ "$(uname -s)" = "Linux" ] || falla "Este kit es para la máquina Linux de Google Cloud."
[ "$(id -u)" = 0 ] || falla "Corre el kit como root (sudo bash instalar.sh)."

N=$(python3 -I -c 'import json,sys; print(len(json.load(open(sys.argv[1]))["packs"]))' "$KIT_DIR/paquetes.json")
[ "$N" -gt 0 ] || falla "No pude leer paquetes.json."
for pedido in $SOLO $CON; do
  hay=0; for ((i = 0; i < N; i++)); do [ "$(dato "packs.$i.id")" = "$pedido" ] && hay=1; done
  [ "$hay" = 1 ] || falla "No hay un pack «$pedido». Mira la lista con: bash instalar.sh --estado"
done

printf 'Kit de la IA local en la nube · %s packs\n' "$N"
for ((i = 0; i < N; i++)); do
  id=$(dato "packs.$i.id"); nombre=$(dato "packs.$i.nombre"); script=$(dato "packs.$i.script"); estado=$(dato "packs.$i.estado")
  pedido_con=0; for c in $CON; do [ "$c" = "$id" ] && pedido_con=1; done
  if [ "$ESTADO" = 1 ]; then
    if pack_esta "$id"; then bien "$id · $nombre (hecho el $(cat "$KIT_ESTADO/pack-$id.hecho"))"
    elif [ "$estado" = "opcional" ]; then aviso "$id · $nombre (opcional)"
    else aviso "$id · $nombre (falta)"; fi
    continue
  fi
  if [ -n "$SOLO" ] && [ "$id" != "$SOLO" ]; then continue; fi
  if [ -z "$SOLO" ]; then
    if [ "$estado" = "opcional" ] && [ "$pedido_con" = 0 ]; then continue; fi
    if pack_esta "$id"; then bien "$id · $nombre: ya estaba"; continue; fi
  fi
  [ -f "$KIT_DIR/$script" ] || falla "Falta el archivo $script del pack $id."
  paso "Pack $id · $nombre"
  bash "$KIT_DIR/$script" || falla "El pack $id · $nombre no terminó. Arriba dice qué pasó."
  if [ -f "$KIT_ESTADO/reiniciar" ]; then aviso "El pack $id pide reiniciar: el arranque reinicia y sigue."; exit 75; fi
  pack_hecho "$id"
  bien "Pack $id listo."
done
[ "$ESTADO" = 1 ] || printf '\nListo.\n'
