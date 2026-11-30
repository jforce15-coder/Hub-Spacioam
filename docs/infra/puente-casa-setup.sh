#!/usr/bin/env bash
# ═══ Casa · dejar listo el puente de la casa (Cloud Run «puente-casa», #1132). Se pega UNA vez en Cloud Shell ═══
# Antes: docs/infra/cloud-run-setup.sh (la base del Servidor A: APIs, la cuenta hub-despliegue, la federación de GitHub
# y el depósito de imágenes «hub»). Este script se puede volver a pegar sin romper nada: lo que ya existe se salta.
#   1. Activa la API del Asistente de Google (embeddedassistant.googleapis.com).
#   2. Crea la cuenta de servicio «puente-casa» SIN llave: solo lee sus 3 secretos y guarda la llave de la casa.
#   3. Crea los 3 secretos en Secret Manager:
#        casa-puente-token   la llave entre el Hub y el puente: la inventa este script (64 letras al azar) y la muestra
#                            UNA vez para que la pegues en la app de Alma (Ajustes → Llaves → CASA_PUENTE_TOKEN).
#        casa-oauth-cliente  VACÍO: ahí subes el JSON del cliente OAuth (paso de la guía).
#        casa-refresh-token  VACÍO: lo llena solo /autorizar cuando entras con la cuenta de la casa.
#   4. Da a hub-despliegue (GitHub Actions) permiso de usar la cuenta del puente al desplegar.
#   5. Construye la imagen aquí mismo (Docker de Cloud Shell) y hace el primer despliegue: público (lo protege la firma
#      del Hub), min-instances 0 (sin uso no cuesta) y una sola instancia como mucho. Después, cada cambio en
#      trabajos/puente-casa lo despliega .github/workflows/cloud-run-casa.yml.
#   6. Imprime la dirección del puente, la dirección de vuelta para el cliente OAuth y la variable de GitHub.
# Nunca pegues una llave en un chat, un issue ni un PR.
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-CAMBIA-ESTO}"
REGION="${REGION:-northamerica-south1}"
IDIOMA="${IDIOMA:-es-MX}"                # el idioma en que le hablas al Asistente de la casa (es-MX, es-ES o es-US)

SERVICIO="puente-casa"
SA_CASA_N="puente-casa"
SA_DESPLIEGUE_N="hub-despliegue"
AR_REPO="hub"
S_TOKEN="casa-puente-token"
S_CLIENTE="casa-oauth-cliente"
S_REFRESH="casa-refresh-token"

paso() { echo; echo "▶ $*"; }
existe() { "$@" >/dev/null 2>&1; }

if [ "$PROJECT_ID" = "CAMBIA-ESTO" ]; then echo "Pon el ID de tu proyecto: PROJECT_ID=mi-proyecto bash docs/infra/puente-casa-setup.sh"; exit 1; fi
if [ ! -f trabajos/puente-casa/main.py ]; then echo "Corre esto desde la carpeta del repo Hub-Spacioam (o dentro de la carpeta casa del zip para Cloud Shell)."; exit 1; fi
gcloud config set project "$PROJECT_ID" >/dev/null
SA_CASA="${SA_CASA_N}@${PROJECT_ID}.iam.gserviceaccount.com"
SA_D="${SA_DESPLIEGUE_N}@${PROJECT_ID}.iam.gserviceaccount.com"
# Versión para Cloud Shell sin GitHub (29-nov-2026): sin la base del Servidor A también funciona (GitHub despliega después).
CON_GITHUB=1; existe gcloud iam service-accounts describe "$SA_D" || CON_GITHUB=0

paso "1/6 La API del Asistente de Google"
gcloud services enable embeddedassistant.googleapis.com run.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com iam.googleapis.com
existe gcloud artifacts repositories describe "$AR_REPO" --location "$REGION" || gcloud artifacts repositories create "$AR_REPO" --repository-format=docker --location "$REGION" --description "Imágenes del Hub"

paso "2/6 La cuenta de servicio del puente (sin llave)"
existe gcloud iam service-accounts describe "$SA_CASA" || gcloud iam service-accounts create "$SA_CASA_N" --display-name="Casa · puente a Google Home"

paso "3/6 Los secretos"
for S in "$S_TOKEN" "$S_CLIENTE" "$S_REFRESH"; do
  existe gcloud secrets describe "$S" || gcloud secrets create "$S" --replication-policy=automatic
  gcloud secrets add-iam-policy-binding "$S" --quiet --member="serviceAccount:${SA_CASA}" --role="roles/secretmanager.secretAccessor" >/dev/null
done
# Solo la llave de la casa la escribe el puente (y borra la vieja al guardar una nueva).
for ROL in roles/secretmanager.secretVersionAdder roles/secretmanager.secretVersionManager; do
  gcloud secrets add-iam-policy-binding "$S_REFRESH" --quiet --member="serviceAccount:${SA_CASA}" --role="$ROL" >/dev/null
done
NUEVA_LLAVE=""
if [ -z "$(gcloud secrets versions list "$S_TOKEN" --filter='state=ENABLED' --limit=1 --format='value(name)' 2>/dev/null)" ]; then
  NUEVA_LLAVE="$(openssl rand -hex 32)"
  printf '%s' "$NUEVA_LLAVE" | gcloud secrets versions add "$S_TOKEN" --data-file=- >/dev/null
fi

paso "4/6 GitHub puede desplegar el puente con su cuenta"
if [ "$CON_GITHUB" = 1 ]; then gcloud iam service-accounts add-iam-policy-binding "$SA_CASA" --quiet --member="serviceAccount:${SA_D}" --role="roles/iam.serviceAccountUser" >/dev/null; else echo "  (sin la base de GitHub: se salta; cuando vuelva GitHub se agrega)"; fi

paso "5/6 La imagen y el primer despliegue (tarda unos 3 minutos)"
IMG="${REGION}-docker.pkg.dev/${PROJECT_ID}/${AR_REPO}/${SERVICIO}:inicial-$(date +%Y%m%d%H%M)"
gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet
# Si Docker de Cloud Shell no puede subir la imagen (29-nov: «connection refused» al depósito), la arma Cloud Build.
if ! { docker build -t "$IMG" trabajos/puente-casa && docker push "$IMG"; }; then
  echo "  Docker no pudo subir la imagen: la armo con Cloud Build (unos 3 minutos más)."
  gcloud services enable cloudbuild.googleapis.com
  gcloud builds submit trabajos/puente-casa --tag "$IMG"
fi
gcloud run deploy "$SERVICIO" --region "$REGION" --image "$IMG" --service-account "$SA_CASA" \
  --allow-unauthenticated --min-instances 0 --max-instances 1 --concurrency 4 --cpu 1 --memory 512Mi --timeout 60 \
  --set-env-vars "CASA_PROYECTO=${PROJECT_ID},CASA_IDIOMA=${IDIOMA}" --quiet
URL="$(gcloud run services describe "$SERVICIO" --region "$REGION" --format='value(status.url)')"

paso "6/6 Listo. Esto es lo que sigue:"
cat <<EOF

  Dirección del puente (Ajustes → Llaves → CASA_PUENTE_URL):
      ${URL}

  Dirección de vuelta («URI de redireccionamiento autorizado» del cliente OAuth):
      ${URL}/autorizar/vuelta

  Variable de GitHub (Hub-Spacioam → Settings → Secrets and variables → Actions → Variables):
      GCP_SA_CASA     ${SA_CASA}
EOF
if [ -n "$NUEVA_LLAVE" ]; then
cat <<EOF

  La llave del puente (Ajustes → Llaves → CASA_PUENTE_TOKEN). Cópiala ahora: no se vuelve a mostrar aquí
  (si la pierdes, está en Secret Manager → ${S_TOKEN} → la versión → «Ver el valor del secreto»):
      ${NUEVA_LLAVE}
EOF
else
  echo; echo "  La llave del puente ya existía: está en Secret Manager → ${S_TOKEN} → la versión → «Ver el valor del secreto»."
fi
