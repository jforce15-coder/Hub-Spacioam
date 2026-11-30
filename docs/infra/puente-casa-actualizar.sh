#!/usr/bin/env bash
# ═══ Casa · actualizar el puente de la casa (Cloud Run «puente-casa») desde Cloud Shell ═══
# Ronda 6 · Casa C (29-nov-2026): el puente aprende POST /estado (le PREGUNTA a Google cómo está cada dispositivo, solo
# con preguntas de plantilla). Este script NO toca llaves, secretos, permisos ni variables: corre las pruebas, arma la
# imagen nueva con Cloud Build y la despliega en el MISMO servicio (la misma cuenta, los mismos secretos y variables).
# La primera vez se usa docs/infra/puente-casa-setup.sh (en el zip: instalar.sh). Se puede volver a pegar sin romper nada.
# Nunca pegues una llave en un chat, un issue ni un PR.
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}"
REGION="${REGION:-us-central1}"   # donde vive el puente (Juan, 30-nov)
SERVICIO="puente-casa"
AR_REPO="hub"

if [ -z "$PROJECT_ID" ]; then echo "Pon el ID de tu proyecto: PROJECT_ID=mi-proyecto bash actualizar.sh"; exit 1; fi
if [ ! -f trabajos/puente-casa/main.py ]; then echo "Corre esto dentro de la carpeta casa del zip (unzip casa-cloudshell-3.zip && cd casa) o en el repo."; exit 1; fi
gcloud config set project "$PROJECT_ID" >/dev/null
if ! gcloud run services describe "$SERVICIO" --region "$REGION" >/dev/null 2>&1; then
  echo "No encuentro el servicio $SERVICIO en $REGION. La primera vez se usa instalar.sh (docs/infra/puente-casa-setup.sh)."; exit 1
fi

echo; echo "▶ 1/3 Las pruebas del puente (sin internet ni Google)"
( cd trabajos/puente-casa && PYTHONDONTWRITEBYTECODE=1 python3 -m unittest -q test_main )

echo; echo "▶ 2/3 La imagen nueva con Cloud Build (unos 3 minutos)"
gcloud services enable cloudbuild.googleapis.com >/dev/null
IMG="${REGION}-docker.pkg.dev/${PROJECT_ID}/${AR_REPO}/${SERVICIO}:estado-$(date +%Y%m%d%H%M)"
gcloud builds submit trabajos/puente-casa --tag "$IMG" --quiet

echo; echo "▶ 3/3 Desplegar en el mismo servicio (misma cuenta, secretos y variables)"
gcloud run deploy "$SERVICIO" --region "$REGION" --image "$IMG" --quiet
URL="$(gcloud run services describe "$SERVICIO" --region "$REGION" --format='value(status.url)')"

echo; echo "Listo. El puente responde (debe decir \"version\": \"2026-11-29\"):"
curl -s "$URL/"; echo
echo "Ahora el Kindle puede preguntarle a Google el estado de Casa (botón «Actualizar» de Casa)."
