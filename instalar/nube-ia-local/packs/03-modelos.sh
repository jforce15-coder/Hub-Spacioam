#!/bin/bash
# Pack 03 · Modelos de imagen y video (Wan 2.2 TI2V 5B y FLUX.1 schnell, Apache-2.0). Decisión 120.
# Cada archivo se baja del commit fijado de Hugging Face y se revisa con su huella SHA-256 (paquetes.json). Viven en el
# disco de datos: el segundo encendido no baja nada.
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"
[ -d "$COMFY/models" ] || falla "Falta ComfyUI: corre primero el pack 02."

N=$(python3 -I -c 'import json,sys; print(len(json.load(open(sys.argv[1]))["packs"][3]["modelos"]))' "$KIT_DIR/paquetes.json")
for ((i = 0; i < N; i++)); do
  nombre=$(dato "packs.3.modelos.$i.nombre"); repo=$(dato "packs.3.modelos.$i.repo"); commit=$(dato "packs.3.modelos.$i.commit")
  ruta=$(dato "packs.3.modelos.$i.ruta"); carpeta=$(dato "packs.3.modelos.$i.carpeta"); huella=$(dato "packs.3.modelos.$i.sha256")
  paso "$nombre"
  bajar_con_huella "https://huggingface.co/$repo/resolve/$commit/$ruta" "$COMFY/models/$carpeta/$(basename "$ruta")" "$huella"
done
df -h "$IA" | tail -1 | awk '{print "  Disco de datos: " $3 " usados de " $2}'
