#!/usr/bin/env bash
# ═══ IA local en la nube · dejar listo Google Cloud. Se pega UNA vez en Cloud Shell ═══
# Decisión 120 (docs/decisiones/120-ia-local-en-la-nube.md)
# Juan, 18-dic-2026: «Sí: Google Cloud, GPU L4 en modo spot, tope de US$30 al mes, medir un mes».
# Se puede volver a pegar sin romper nada: lo que ya existe se salta. No crea la máquina (eso lo hace el workflow
# «IA local en la nube», que el robot lanza con nube_ia_preparar); deja todo lo que ella necesita:
#   1. Activa Compute Engine, Secret Manager y Presupuestos.
#   2. Revisa el CUPO de GPU L4 spot (y el global de GPUs) en las regiones con L4 y elige la primera que tenga. Si ninguna
#      tiene, se detiene y dice exactamente qué pedir y dónde (no lo esquiva con otra GPU ni con otra forma de pago).
#   3. Una red propia «ia-local» SIN reglas de entrada (solo SSH por IAP, el túnel de Google con tu cuenta) y salida a
#      internet por Cloud NAT: la máquina no tiene IP pública y nadie puede entrar a ComfyUI ni a Ollama.
#   4. El disco de datos «ia-datos» (70 GB pd-balanced): los modelos viven ahí y no se bajan cada vez.
#   5. La cuenta de la máquina «nube-ia» (SIN llave): solo lee su secreto.
#   6. El secreto «nube-ia-llave» (64 letras al azar), que se muestra UNA vez para pegarlo en la app de Alma
#      (Ajustes › Llaves › NUBE_IA_LLAVE). Nunca lo pegues en un chat, un issue ni un PR.
#   7. Un rol hecho a la medida para la cuenta del Hub (la del cerebro): ver, prender y apagar máquinas. Nada más.
#   8. A «hub-despliegue» (GitHub Actions) le deja crear y actualizar la máquina y usar la cuenta «nube-ia».
#   9. Un presupuesto de US$30 al mes, con alertas al 50, 90 y 100 %, para lo etiquetado alma=nube-ia.
#
# Uso (Juan, sin datos que copiar): toca el enlace «Abrir en Cloud Shell» de instalar/nube-ia-local/README.md (clona
#       el repo) y pega:   bash docs/infra/nube-ia-setup.sh
#   El proyecto sale del que tiene abierto Cloud Shell (o te deja elegirlo) y la cuenta del Hub se busca sola entre las
#   cuentas de servicio del proyecto; antes de crear nada muestra los dos y pregunta «¿Sigo?».
#   Con datos: el robot nube_ia_estado da en «guia.linea_datos» la misma línea con PROJECT_ID y CUENTA_HUB ya puestos (es la
#   mejor: no adivina la cuenta). Nunca le agregues SI=1 a una línea para Juan: SI=1 se salta las preguntas (solo pruebas).
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-${GOOGLE_CLOUD_PROJECT:-$(gcloud config get-value project 2>/dev/null || true)}}"
CUENTA_HUB="${CUENTA_HUB:-}"
PRESUPUESTO_USD="${PRESUPUESTO_USD:-30}"
DISCO_GB="${DISCO_GB:-70}"
# Regiones con L4, en orden de preferencia (cerca de Guatemala y Madrid primero); zona con L4 de cada una.
ZONAS="${ZONAS:-us-central1-a us-central1-b us-central1-c us-east4-a us-east4-c us-east1-c us-east1-d us-west1-a us-west1-b us-west4-a europe-west4-a europe-west4-b europe-west1-b europe-west1-c}"

RED="ia-local"; SUBRED="ia-local"; ROUTER="ia-local"; NAT="ia-local"; DISCO="ia-datos"; SA_N="nube-ia"; SECRETO="nube-ia-llave"
ROL="almaNubeIaEncender"; SA_DESPLIEGUE_N="hub-despliegue"; ETIQUETA="alma=nube-ia"

paso() { echo; echo "▶ $*"; }
existe() { "$@" >/dev/null 2>&1; }

# Elegir de una lista numerada (Cloud Shell es interactivo): elegir "pregunta" opción… → imprime la elegida o nada.
elegir() {
  local q="$1" i=1 n o; shift
  echo "$q" >&2; for o in "$@"; do echo "  $i) $o" >&2; i=$((i+1)); done
  read -r -p "  Número: " n </dev/tty || true
  if [[ "$n" =~ ^[0-9]+$ ]] && [ "$n" -ge 1 ] && [ "$n" -le "$#" ]; then echo "${!n}"; fi
}

paso "0/9 El proyecto y la cuenta del Hub"
if [[ "$PROJECT_ID" =~ ^[a-z][a-z0-9-]{4,61}[a-z0-9]$ ]] && [ "${SI:-}" != "1" ]; then
  read -r -p "  Proyecto abierto: $PROJECT_ID. ¿Es el del Hub? (s/n) " R </dev/tty || R=""
  [[ "$R" =~ ^[sSyY] ]] || PROJECT_ID=""
fi
if ! [[ "$PROJECT_ID" =~ ^[a-z][a-z0-9-]{4,61}[a-z0-9]$ ]]; then
  mapfile -t PROYS < <(gcloud projects list --format="value(projectId)" 2>/dev/null || true)
  [ "${#PROYS[@]}" -gt 0 ] || { echo "✗ No veo ningún proyecto de Google Cloud con tu cuenta: no cambié nada."; exit 1; }
  if [ "${#PROYS[@]}" -eq 1 ]; then PROJECT_ID="${PROYS[0]}"; else PROJECT_ID="$(elegir "¿En qué proyecto va la IA local? (el mismo del Hub)" "${PROYS[@]}")"; fi
  [ -n "$PROJECT_ID" ] || { echo "✗ No elegiste proyecto: no cambié nada."; exit 1; }
fi
gcloud config set project "$PROJECT_ID" >/dev/null
SA="${SA_N}@${PROJECT_ID}.iam.gserviceaccount.com"
SA_D="${SA_DESPLIEGUE_N}@${PROJECT_ID}.iam.gserviceaccount.com"
# La cuenta del Hub (la del cerebro, BQ_CUENTA): la cuenta de servicio del proyecto que no es de otra guía ni de Google.
if [ -z "$CUENTA_HUB" ]; then
  mapfile -t CANDS < <(gcloud iam service-accounts list --project "$PROJECT_ID" --format="value(email)" 2>/dev/null \
    | grep -vE "^(${SA_N}|${SA_DESPLIEGUE_N}|hub-trabajos|puente-casa)@|-compute@developer\.gserviceaccount\.com$|@appspot\.gserviceaccount\.com$" || true)
  if [ "${#CANDS[@]}" -eq 1 ]; then CUENTA_HUB="${CANDS[0]}"
  elif [ "${#CANDS[@]}" -gt 1 ]; then CUENTA_HUB="$(elegir "¿Cuál es la cuenta del Hub (la que usa Alma para pensar)?" "${CANDS[@]}")"; fi
fi
[ -z "$CUENTA_HUB" ] || [[ "$CUENTA_HUB" =~ ^[a-z0-9-]+@[a-z0-9-]+\.iam\.gserviceaccount\.com$ ]] || { echo "✗ CUENTA_HUB no parece una cuenta de servicio: no cambié nada."; exit 1; }
echo "  Guía del commit: $(git -C "$(dirname "${BASH_SOURCE[0]}")" log -1 --format='%h · %s' 2>/dev/null || echo 'sin git')"
echo "  Proyecto: $PROJECT_ID"
echo "  Cuenta del Hub: ${CUENTA_HUB:-(no la encontré: el paso 7 lo dirá)}"
[ -z "$CUENTA_HUB" ] || echo "  (Compárala con la que te dice Alma: si no es la misma, contesta n y pídele a Claudio la línea con datos.)"
if [ "${SI:-}" != "1" ]; then
  read -r -p "  ¿Sigo con estos datos? (s/n) " R </dev/tty || R=""
  [[ "$R" =~ ^[sSyY] ]] || { echo "  No cambié nada."; exit 1; }
fi

paso "1/9 Las APIs"
gcloud services enable compute.googleapis.com secretmanager.googleapis.com billingbudgets.googleapis.com cloudbilling.googleapis.com iap.googleapis.com

paso "2/9 El cupo de GPU L4 spot"
GLOBAL=$(gcloud compute project-info describe --format=json | python3 -c 'import json,sys; q=[x for x in json.load(sys.stdin).get("quotas",[]) if x["metric"]=="GPUS_ALL_REGIONS"]; print(int(q[0]["limit"]) if q else 0)')
# Si el disco de datos ya existe, la zona es la suya (los modelos no se mudan solos).
ZONA_DISCO=$(gcloud compute disks list --filter="name=$DISCO" --format="value(zone.basename())" 2>/dev/null | head -1 || true)
[ -z "$ZONA_DISCO" ] || ZONAS="$ZONA_DISCO"
ZONA=""
if [ "${GLOBAL:-0}" -ge 1 ]; then
  for Z in $ZONAS; do
    R="${Z%-*}"
    L=$(gcloud compute regions describe "$R" --format=json 2>/dev/null | python3 -c 'import json,sys; q=[x for x in json.load(sys.stdin).get("quotas",[]) if x["metric"]=="PREEMPTIBLE_NVIDIA_L4_GPUS"]; print(int(q[0]["limit"]-q[0]["usage"]) if q else 0)' || echo 0)
    if [ "${L:-0}" -ge 1 ] && existe gcloud compute accelerator-types describe nvidia-l4 --zone "$Z"; then ZONA="$Z"; break; fi
  done
fi
if [ -z "$ZONA" ]; then
  echo
  echo "✗ El proyecto no tiene cupo de GPU L4 spot. No se crea nada más hasta que lo tenga."
  echo "  Pídelo aquí (Cuotas y límites del sistema):"
  echo "    https://console.cloud.google.com/iam-admin/quotas?project=${PROJECT_ID}"
  [ "${GLOBAL:-0}" -ge 1 ] || echo "  1) Busca «GPUs (all regions)» (compute.googleapis.com/gpus_all_regions) → Editar → nuevo valor 1."
  echo "  2) Busca «Preemptible NVIDIA L4 GPUs» (compute.googleapis.com/preemptible_nvidia_l4_gpus), región us-central1 → Editar → nuevo valor 1."
  echo "  Motivo sugerido: «Generación de imágenes y video con modelos abiertos, 1 GPU spot, presupuesto de 30 USD al mes»."
  echo "  Cuando Google lo apruebe (minutos u horas; llega un correo), vuelve a pegar este mismo script."
  exit 2
fi
REGION="${ZONA%-*}"
echo "  Zona elegida: $ZONA (hay cupo)"

paso "3/9 La red sin entradas"
existe gcloud compute networks describe "$RED" || gcloud compute networks create "$RED" --subnet-mode=custom
existe gcloud compute networks subnets describe "$SUBRED" --region "$REGION" || \
  gcloud compute networks subnets create "$SUBRED" --network "$RED" --region "$REGION" --range 10.90.0.0/24 --enable-private-ip-google-access
# La única entrada: SSH por IAP (el rango fijo del túnel de Google). Todo lo demás está cerrado por defecto.
existe gcloud compute firewall-rules describe "${RED}-ssh-iap" || \
  gcloud compute firewall-rules create "${RED}-ssh-iap" --network "$RED" --direction INGRESS --allow tcp:22 --source-ranges 35.235.240.0/20 --target-tags ia-local
existe gcloud compute routers describe "$ROUTER" --region "$REGION" || gcloud compute routers create "$ROUTER" --network "$RED" --region "$REGION"
existe gcloud compute routers nats describe "$NAT" --router "$ROUTER" --region "$REGION" || \
  gcloud compute routers nats create "$NAT" --router "$ROUTER" --region "$REGION" --auto-allocate-nat-external-ips --nat-all-subnet-ip-ranges

paso "4/9 El disco de datos"
existe gcloud compute disks describe "$DISCO" --zone "$ZONA" || \
  gcloud compute disks create "$DISCO" --zone "$ZONA" --size "${DISCO_GB}GB" --type pd-balanced --labels "$ETIQUETA"

paso "5/9 La cuenta de la máquina (sin llave)"
existe gcloud iam service-accounts describe "$SA" || gcloud iam service-accounts create "$SA_N" --display-name="IA local en la nube · máquina"

paso "6/9 La llave del puente"
existe gcloud secrets describe "$SECRETO" || gcloud secrets create "$SECRETO" --replication-policy=automatic
gcloud secrets add-iam-policy-binding "$SECRETO" --quiet --member="serviceAccount:${SA}" --role="roles/secretmanager.secretAccessor" >/dev/null
NUEVA=""
if [ -z "$(gcloud secrets versions list "$SECRETO" --filter='state=ENABLED' --limit=1 --format='value(name)' 2>/dev/null)" ]; then
  NUEVA="$(head -c 512 /dev/urandom | LC_ALL=C tr -dc 'A-Za-z0-9' | head -c 64)"
  printf '%s' "$NUEVA" | gcloud secrets versions add "$SECRETO" --data-file=- >/dev/null
fi

paso "7/9 Lo que puede la cuenta del Hub: ver, prender y apagar"
PERMISOS="compute.instances.get,compute.instances.list,compute.instances.start,compute.instances.stop,compute.zoneOperations.get,compute.regions.get,compute.projects.get"
if existe gcloud iam roles describe "$ROL" --project "$PROJECT_ID"; then
  gcloud iam roles update "$ROL" --project "$PROJECT_ID" --permissions "$PERMISOS" --quiet >/dev/null
else
  gcloud iam roles create "$ROL" --project "$PROJECT_ID" --title "Alma · prender y apagar la IA local" --permissions "$PERMISOS" --stage GA >/dev/null
fi
if [ -n "$CUENTA_HUB" ]; then
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --quiet --condition=None --member="serviceAccount:${CUENTA_HUB}" --role="projects/${PROJECT_ID}/roles/${ROL}" >/dev/null
  echo "  Listo para la cuenta del Hub."
else
  echo "  ! Falta CUENTA_HUB (el correo de la cuenta del cerebro). Pídele a Claudio la línea con CUENTA_HUB (robot nube_ia_estado › guia.linea) y pégala."
fi

paso "8/9 GitHub Actions crea y actualiza la máquina"
if existe gcloud iam service-accounts describe "$SA_D"; then
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --quiet --condition=None --member="serviceAccount:${SA_D}" --role="roles/compute.instanceAdmin.v1" >/dev/null
  gcloud iam service-accounts add-iam-policy-binding "$SA" --quiet --member="serviceAccount:${SA_D}" --role="roles/iam.serviceAccountUser" >/dev/null
  echo "  Listo para hub-despliegue."
else
  echo "  ! No existe hub-despliegue: primero docs/infra/cloud-run-setup.sh (la federación de GitHub)."
fi

paso "9/9 El presupuesto de US\$${PRESUPUESTO_USD} al mes"
CUENTA="$(gcloud billing projects describe "$PROJECT_ID" --format='value(billingAccountName)' 2>/dev/null | sed 's#billingAccounts/##')"
if [ -z "$CUENTA" ]; then
  echo "  ! El proyecto no tiene cuenta de facturación: actívala en Facturación y vuelve a pegar el script."
elif gcloud billing budgets list --billing-account="$CUENTA" --format='value(displayName)' 2>/dev/null | grep -qx "IA local ${PROJECT_ID}"; then
  echo "  Ya estaba."
else
  gcloud billing budgets create --billing-account="$CUENTA" --display-name="IA local ${PROJECT_ID}" \
    --budget-amount="${PRESUPUESTO_USD}USD" --filter-projects="projects/${PROJECT_ID}" --filter-labels="alma=nube-ia" \
    --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0 >/dev/null && echo "  Creado." || \
    echo "  ! No pude crear el presupuesto (¿permiso de facturación?). El tope duro del Hub igual cuida los US\$${PRESUPUESTO_USD}."
fi

echo
echo "════════════════════════════════════════════════════════════════════"
echo " Listo. Zona: $ZONA"
if [ -n "$NUEVA" ]; then
  echo " Pega esta llave en la app de Alma → Ajustes → Llaves → NUBE_IA_LLAVE (se muestra UNA sola vez):"
  echo
  echo "   $NUEVA"
  echo
fi
echo " Después dile a Alma «ya está la IA local»: Claudio crea la máquina (workflow «IA local en la nube»)."
echo "════════════════════════════════════════════════════════════════════"
