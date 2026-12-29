#!/bin/bash
# Pack 03 · Modelos de imagen y video (Wan 2.2 TI2V 5B y FLUX.1 schnell, Apache-2.0). Decisión 120.
# Cada archivo se baja del commit fijado de Hugging Face y se revisa con su huella SHA-256 (paquetes.json). Viven en el
# disco de datos: el segundo encendido no baja nada.
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"
[ -d "$COMFY/models" ] || falla "Falta ComfyUI: corre primero el pack 02."

N=$(de_pack 03 modelos | python3 -I -c 'import json,sys; print(len(json.load(sys.stdin)))')
for ((i = 0; i < N; i++)); do
  nombre=$(de_pack 03 "modelos.$i.nombre"); repo=$(de_pack 03 "modelos.$i.repo"); commit=$(de_pack 03 "modelos.$i.commit")
  ruta=$(de_pack 03 "modelos.$i.ruta"); carpeta=$(de_pack 03 "modelos.$i.carpeta"); huella=$(de_pack 03 "modelos.$i.sha256")
  paso "$nombre"
  bajar_con_huella "https://huggingface.co/$repo/resolve/$commit/$ruta" "$COMFY/models/$carpeta/$(basename "$ruta")" "$huella"
done
df -h "$IA" | tail -1 | awk '{print "  Disco de datos: " $3 " usados de " $2}'
