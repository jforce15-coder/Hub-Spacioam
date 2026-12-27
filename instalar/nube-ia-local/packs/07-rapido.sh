#!/bin/bash
# Decisión 194 (docs/decisiones/194-ia-local-mas-rapida.md)
# Pack 07 · IA local más rápida: un modelo chico adelanta y el grande corrige (decodificación especulativa en Ollama).
# Qwen3 0.6B (fijado: commit y huella del GGUF oficial) adelanta unas palabras; Qwen3 4B, el mismo del pack 05, las revisa
# todas a la vez y escribe él lo que no acepta. Crea «alma-rapido», lo mide contra Qwen3 4B solo y lo deja en uso SOLO si
# gana (rapido_medir.py). Nunca detiene el kit: si algo falla, la IA local sigue con Qwen3 4B y el estado dice por qué.
# Para volver a intentarlo: bash instalar.sh --pack 07
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/comun.sh"

GRANDE=$(de_pack 07 grande); N=$(de_pack 07 palabras_por_vuelta); MEJORA=$(de_pack 07 mejora_minima)
REPO=$(de_pack 07 chico.repo); COMMIT=$(de_pack 07 chico.commit); ARCHIVO=$(de_pack 07 chico.archivo); HUELLA=$(de_pack 07 chico.sha256)
ESTADO="$IA/estado/modelo-rapido.json"; CHICO="$IA/modelos-texto/$ARCHIVO"
OL() { OLLAMA_HOST=127.0.0.1:11434 /usr/local/bin/ollama "$@"; }
sin_rapido() { aviso "Sin IA local más rápida: $*"; python3 -I "$KIT_DIR/puente/rapido_medir.py" --fallo "$*" "$ESTADO" || true; exit 0; }
mkdir -p "$IA/estado" "$IA/modelos-texto"

curl -fs http://127.0.0.1:11434/api/version >/dev/null || sin_rapido "Ollama no está corriendo (pack 05)."
OL show "$GRANDE" >/dev/null 2>&1 || sin_rapido "falta $GRANDE (pack 05)."

paso "Modelo chico $ARCHIVO"
( bajar_con_huella "https://huggingface.co/$REPO/resolve/$COMMIT/$ARCHIVO" "$CHICO" "$HUELLA" ) || sin_rapido "no pude bajar el modelo chico con su huella."

paso "Ollama usa el modelo chico"
# Ollama v0.40.23 carga el modelo DRAFT pero, sin esto, llama-server dice «no implementations specified for speculative
# decoding» y no lo usa (medido el 24-dic-2026). Sin modelo chico, la variable no cambia nada.
mkdir -p /etc/systemd/system/ollama.service.d
cat > /etc/systemd/system/ollama.service.d/rapido.conf <<'UNIDAD'
[Service]
Environment=LLAMA_ARG_SPEC_TYPE=draft-simple
UNIDAD
systemctl daemon-reload; systemctl restart ollama
for _ in $(seq 1 30); do curl -fs http://127.0.0.1:11434/api/version >/dev/null && break; sleep 1; done
curl -fs http://127.0.0.1:11434/api/version >/dev/null || sin_rapido "Ollama no volvió después de reiniciarlo."

paso "Crear alma-rapido"
printf 'FROM %s\nDRAFT %s\nPARAMETER draft_num_predict %s\n' "$GRANDE" "$CHICO" "$N" > "$IA/estado/Modelfile.rapido"
OL create alma-rapido -f "$IA/estado/Modelfile.rapido" >/dev/null 2>&1 || sin_rapido "Ollama no creó alma-rapido."
OL show alma-rapido --modelfile 2>/dev/null | grep -q '^DRAFT ' || sin_rapido "alma-rapido quedó sin su modelo chico."

paso "Medir: ¿le gana a $GRANDE solo?"
python3 -I "$KIT_DIR/puente/rapido_medir.py" medir "$ESTADO" "$GRANDE" alma-rapido "$MEJORA" >/dev/null || sin_rapido "no pude medirlo."
if [ "$(jq -r .ollama "$ESTADO")" = "alma-rapido" ]; then
  bien "En uso: $(jq -r '"\(.rapido_tps) palabras/s contra \(.base_tps) (\(.veces) veces)"' "$ESTADO")"
else
  aviso "No queda en uso: $(jq -r .motivo "$ESTADO"). Sigue $GRANDE."
fi
# El puente le dice al Hub qué modelo hay cuando arranca (el arranque lo reinicia al final; a mano, aquí).
systemctl try-restart nube-puente.service 2>/dev/null || true
