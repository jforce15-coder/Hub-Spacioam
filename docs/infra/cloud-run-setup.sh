#!/usr/bin/env bash
# ═══ Servidor A · dejar listo el proyecto de Google Cloud del Hub (se pega UNA vez en Cloud Shell) ═══
# Qué hace (se puede volver a pegar sin romper nada: lo que ya existe se salta):
#   1. Activa las APIs: Cloud Run, Cloud Scheduler, Sheets, Drive, Artifact Registry, Cloud Build, IAM Credentials,
#      STS (federación de identidad), Secret Manager y Presupuestos de facturación.
#   2. Crea 2 cuentas de servicio SIN llave:
#        hub-trabajos   → corre el trabajo (lee la llave de Hospitable y escribe en la hoja de Alma).
#        hub-despliegue → la usa GitHub Actions para desplegar (entra por federación, sin llave en JSON).
#   3. Crea la federación de identidad de GitHub (Workload Identity Federation) que solo deja entrar al repo
#      jforce15-coder/Hub-Spacioam (por nombre y por número) desde la rama main.
#   4. Da los permisos mínimos.
#   5. Crea el secreto «hospitable-token» VACÍO (la llave la pegas tú en la consola, nunca en el chat).
#   6. Crea el depósito de imágenes «hub» y, si hay facturación, una alerta de presupuesto de US$10 al mes.
#   7. Al final imprime las variables que van en GitHub (no son secretos).
# No crea el trabajo ni el reloj: eso lo hace el despliegue (.github/workflows/cloud-run-hospitable.yml).
set -euo pipefail

# ── Lo único que cambias (o lo pasas delante: PROJECT_ID=mi-proyecto bash cloud-run-setup.sh) ─────────────────────────
PROJECT_ID="${PROJECT_ID:-CAMBIA-ESTO}"        # el ID del proyecto que creaste (único en todo Google Cloud)
REGION="${REGION:-northamerica-south1}"        # Querétaro: aquí corre el trabajo y se guardan las imágenes
PRESUPUESTO_USD="${PRESUPUESTO_USD:-10}"       # alerta de presupuesto al mes (avisa al 50 %, 90 % y 100 %)
# ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

REPO="jforce15-coder/Hub-Spacioam"
REPO_ID="1349739947"                 # número del repo en GitHub (público; si alguien crea otro con el mismo nombre, no entra)
POOL="github"
PROVIDER="hub-spacioam"
SA_TRABAJOS="hub-trabajos"
SA_DESPLIEGUE="hub-despliegue"
SECRETO="hospitable-token"
AR_REPO="hub"

paso() { echo; echo "▶ $*"; }
existe() { "$@" >/dev/null 2>&1; }

if [ "$PROJECT_ID" = "CAMBIA-ESTO" ]; then echo "Pon el ID de tu proyecto: PROJECT_ID=mi-proyecto bash cloud-run-setup.sh"; exit 1; fi
gcloud config set project "$PROJECT_ID" >/dev/null
PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"
SA_T="${SA_TRABAJOS}@${PROJECT_ID}.iam.gserviceaccount.com"
SA_D="${SA_DESPLIEGUE}@${PROJECT_ID}.iam.gserviceaccount.com"

paso "1/7 Activando las APIs (tarda 1 o 2 minutos la primera vez)"
gcloud services enable \
  run.googleapis.com cloudscheduler.googleapis.com sheets.googleapis.com drive.googleapis.com \
  artifactregistry.googleapis.com cloudbuild.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  secretmanager.googleapis.com iam.googleapis.com cloudbilling.googleapis.com billingbudgets.googleapis.com

paso "2/7 Cuentas de servicio (sin llave)"
existe gcloud iam service-accounts describe "$SA_T" || gcloud iam service-accounts create "$SA_TRABAJOS" --display-name="Hub · trabajos en la nube"
existe gcloud iam service-accounts describe "$SA_D" || gcloud iam service-accounts create "$SA_DESPLIEGUE" --display-name="Hub · despliegue desde GitHub"

paso "3/7 Federación de identidad para GitHub (solo $REPO, rama main)"
existe gcloud iam workload-identity-pools describe "$POOL" --location=global || \
  gcloud iam workload-identity-pools create "$POOL" --location=global --display-name="GitHub"
existe gcloud iam workload-identity-pools providers describe "$PROVIDER" --location=global --workload-identity-pool="$POOL" || \
  gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" \
    --location=global --workload-identity-pool="$POOL" --display-name="Hub-Spacioam" \
    --issuer-uri="https://token.actions.githubusercontent.com" \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.repository_id=assertion.repository_id,attribute.ref=assertion.ref" \
    --attribute-condition="assertion.repository=='${REPO}' && assertion.repository_id=='${REPO_ID}' && assertion.ref=='refs/heads/main'"
# Solo ese repo puede hacerse pasar por hub-despliegue.
gcloud iam service-accounts add-iam-policy-binding "$SA_D" --quiet \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL}/attribute.repository_id/${REPO_ID}" >/dev/null

paso "4/7 Permisos mínimos"
# hub-despliegue: crea y actualiza trabajos de Cloud Run y el reloj (Cloud Scheduler).
for ROL in roles/run.developer roles/cloudscheduler.admin; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --quiet --condition=None --member="serviceAccount:${SA_D}" --role="$ROL" >/dev/null
done
# hub-despliegue puede poner a hub-trabajos como la identidad del trabajo y del reloj (solo esa cuenta).
gcloud iam service-accounts add-iam-policy-binding "$SA_T" --quiet --member="serviceAccount:${SA_D}" --role="roles/iam.serviceAccountUser" >/dev/null
# hub-trabajos: el reloj la usa para arrancar el trabajo.
gcloud projects add-iam-policy-binding "$PROJECT_ID" --quiet --condition=None --member="serviceAccount:${SA_T}" --role="roles/run.invoker" >/dev/null

paso "5/7 Secreto vacío para la llave de Hospitable"
existe gcloud secrets describe "$SECRETO" || gcloud secrets create "$SECRETO" --replication-policy=automatic
gcloud secrets add-iam-policy-binding "$SECRETO" --quiet --member="serviceAccount:${SA_T}" --role="roles/secretmanager.secretAccessor" >/dev/null
# hub-despliegue solo ve SI ya hay una versión (no puede leer la llave): sin llave no despliega.
gcloud secrets add-iam-policy-binding "$SECRETO" --quiet --member="serviceAccount:${SA_D}" --role="roles/secretmanager.viewer" >/dev/null

paso "6/7 Depósito de imágenes y alerta de presupuesto"
existe gcloud artifacts repositories describe "$AR_REPO" --location="$REGION" || \
  gcloud artifacts repositories create "$AR_REPO" --repository-format=docker --location="$REGION" --description="Imágenes de los trabajos del Hub"
gcloud artifacts repositories add-iam-policy-binding "$AR_REPO" --location="$REGION" --quiet --member="serviceAccount:${SA_D}" --role="roles/artifactregistry.writer" >/dev/null
CUENTA="$(gcloud billing projects describe "$PROJECT_ID" --format='value(billingAccountName)' 2>/dev/null | sed 's#billingAccounts/##')"
if [ -z "$CUENTA" ]; then
  echo "  ⚠ El proyecto no tiene facturación vinculada: vincúlala (paso 1 de la guía) y vuelve a pegar este script."
elif gcloud billing budgets list --billing-account="$CUENTA" --format='value(displayName)' 2>/dev/null | grep -qx "Hub ${PROJECT_ID}"; then
  echo "  La alerta de presupuesto ya existe."
else
  gcloud billing budgets create --billing-account="$CUENTA" --display-name="Hub ${PROJECT_ID}" \
    --budget-amount="${PRESUPUESTO_USD}USD" --filter-projects="projects/${PROJECT_ID}" \
    --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0 \
    || echo "  ⚠ No pude crear la alerta: créala a mano en Facturación → Presupuestos y alertas (US\$${PRESUPUESTO_USD})."
fi

# El reloj (Cloud Scheduler) en Querétaro si ya existe ahí; si no, el más cercano que lo tenga.
SCHED_REGION=""
for R in "$REGION" us-south1 us-central1; do
  if existe gcloud scheduler locations describe "$R"; then SCHED_REGION="$R"; break; fi
done
SCHED_REGION="${SCHED_REGION:-us-central1}"

paso "7/7 Listo. Pon estas VARIABLES (no secretos) en GitHub → Hub-Spacioam → Settings → Secrets and variables → Actions → pestaña Variables:"
cat <<EOF

  GCP_PROJECT_ID          ${PROJECT_ID}
  GCP_REGION              ${REGION}
  GCP_SCHEDULER_REGION    ${SCHED_REGION}
  GCP_WIF_PROVIDER        projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL}/providers/${PROVIDER}
  GCP_SA_DESPLIEGUE       ${SA_D}
  GCP_SA_TRABAJOS         ${SA_T}
  HUB_SHEET_ALMA_ID       (el ID de la hoja de Alma: Claude te lo da con el robot job_estado)

Y comparte la hoja de Alma con ${SA_T} como Editor (o pídele a Claude el robot job_compartir).
Falta pegar la llave de Hospitable en Secret Manager → ${SECRETO} → «Nueva versión».
EOF
