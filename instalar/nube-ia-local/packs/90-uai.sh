#!/bin/bash
# Decisión 120 (docs/decisiones/120-ia-local-en-la-nube.md)
# Pack 90 · Modelo creativo con uai (51bodila/all-uncensored-ai, MIT). Opcional: bash instalar.sh --con 90. Decisión 120.
# Juan, 18-dic-2026: «Podemos usar este repo para instalar modelos en la IA local».
# Cómo se usa (y cómo no):
#   · Se clona fijado a su commit y se revisa la huella de uai.py e install.sh; nunca el instalador por tubería de su README ni «latest».
#   · Se corre «python3 -I uai.py» desde el clon con la lista de modelos del clon (UAI_MODELS), sin actualizarla de internet.
#   · Ollama ya lo instaló el pack 05 (fijado): si faltara, uai querría bajar el instalador sin fijar, así que el pack se niega.
#   · Elige el mejor modelo de pocas negativas que cabe en la L4 (24 GB) y SOLO si su licencia permite uso comercial
#     (uai_elegir.py revisa la del repo GGUF y la de su modelo base en Hugging Face). Lo crea en Ollama como «alma-creativo»
#     con el contexto y la prueba de velocidad de uai, y deja qué quedó en /mnt/ia/estado/modelo-creativo.json; el puente se
#     lo dice al Hub.
#   · Uso: solo trabajo interno creativo y audiovisual. Nunca grokbot, phone ni code de uai (abren enlaces o herramientas).
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"

REPO=$(dato packs.6.version.repo); COMMIT=$(dato packs.6.version.commit)
H_PY=$(dato packs.6.version.sha256_uai_py); H_SH=$(dato packs.6.version.sha256_install_sh)
CLON="$IA/uai"
command -v ollama >/dev/null 2>&1 && curl -fs http://127.0.0.1:11434/api/version >/dev/null || falla "Falta Ollama corriendo (pack 05): uai no lo instala por su cuenta aquí."

paso "uai fijado a $COMMIT"
[ -d "$CLON/.git" ] || git clone -q "https://github.com/$REPO" "$CLON"
git -C "$CLON" fetch -q origin "$COMMIT" 2>/dev/null || git -C "$CLON" fetch -q origin
git -C "$CLON" -c advice.detachedHead=false checkout -q "$COMMIT"
[ "$(git -C "$CLON" rev-parse HEAD)" = "$COMMIT" ] || falla "uai no quedó en el commit fijado."
[ "$(sha256_de "$CLON/uai.py")" = "$H_PY" ] || falla "La huella de uai.py no coincide: no lo corro."
[ "$(sha256_de "$CLON/install.sh")" = "$H_SH" ] || falla "La huella de install.sh no coincide (aunque no se corre): no sigo."
bien "Clon revisado (uai.py e install.sh con su huella)"

paso "Elegir e instalar el modelo creativo"
mkdir -p "$IA/estado" "$IA/uai-estado"
env UAI_HOME="$IA/uai-estado" UAI_MODELS="$CLON/data/models.json" OLLAMA_HOST=127.0.0.1:11434 \
  python3 -I "$KIT_DIR/puente/uai_elegir.py" "$CLON" "$KIT_DIR/paquetes.json" "$IA/estado/modelo-creativo.json"
bien "$(jq -r '"\(.nombre) · \(.quant) · \(.size_gb) GB · contexto \(.num_ctx) · \(.tokens_por_s) tokens/s · \(.licencia)"' "$IA/estado/modelo-creativo.json")"
