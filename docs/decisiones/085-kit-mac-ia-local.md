# 085 · Kit de la Mac de IA local y Puente de escritorio
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan

## Contexto
Juan, 17-dic-2026: «Aún no tengo mi Mac, pero dejémoslo preparado para cuando la tenga y lo instalemos inmediatamente. Que
sea de los primeros packs de instalación que tenemos que hacer en esa computadora de nuestra IA local». Antes: «quiero que
implementemos Freefall… nos va a ayudar a controlar desktops». La Escalera de la IA (ia.js) ya decía «más adelante, un
peldaño local con modelos gratuitos (Mac mini)».

## Decisión
1. **Un kit en el repo** (`instalar/mac-ia-local/`): `instalar.sh` corre los packs de `paquetes.json` en orden (01 Base,
   02 Freefall, 03 Puente con Alma; 90 Ollama «más adelante»). Cada pack es idempotente, dice qué hace y se detiene al
   primer error. Lo hecho se marca y se salta al volver a correr.
2. **Freefall fijado:** tag y huella SHA-256 en `paquetes.json`, nunca «latest»: la huella es la revisión. El kit no quita
   ni pone candados de macOS (curl no marca la descarga): si macOS lo frena, Juan toca «Abrir igual»; los permisos los da él. Modelo: Claude Haiku. La llave de Anthropic va al Llavero
   (servicio `ai.freefall.app`, el que lee Freefall), pedida sin mostrarla.
3. **Puente de escritorio sin puertos:** un agente de launchd en la Mac le pregunta al Hub (doPost `escritorioPuente`, cada
   20 s; cola apagada, cada 5 min) y corre la tarea con Freefall por MCP (stdio) en «prueba» (dry-run) o «actuar»
   (background). Nunca «drive».
4. **La cola mínima en el Hub** (`apps-script/escritorio.js`): la Mac entra con su llave propia (`ESCRITORIO_LLAVE`, la crea el
   pack 03, va al Llavero y Juan la pega en Ajustes › Llaves). Crean tareas solo el principal con su sesión
   (`escritorioPedir`) y el robot de Claude, que solo puede pedir «prueba» (`escritorio_pedir`). Lo que envía, paga, borra o
   compra necesita el sí de Juan para ese texto (vence a los 10 min). Una tarea «actuar» perdida nunca se repite sola.
   Dos Macs nunca toman la misma. Lo que vuelve pasa por `secretosTexto_` (Decisión 081) y se corta a 3000 letras.
5. **Apagada hasta que exista la Mac:** `ESCRITORIO_ENCENDIDO` (Ajustes › Diagnóstico, 1 o 0).

## Por qué
Que el día que llegue la Mac sea correr un comando, no investigar. Y que controlar un escritorio no abra una puerta nueva:
la Mac no escucha a nadie, solo pregunta; la llave nunca se ve; lo riesgoso pide el sí de Juan dos veces (Hub y Freefall).

## Lo que no se toca
- No cambies la descarga a «latest» ni quites `-w` al final de `security add-generic-password`: la llave no se ve ni queda
  en la lista de procesos.
- No agregues `xattr -d com.apple.quarantine`: Juan abre Freefall a sabiendas.
- No dejes que el robot pida «actuar» ni agregues el modo «drive».
- No muevas el latido de la Mac a las Propiedades del script (cada 20 s): va a la caché.

## Dónde vive
- instalar/mac-ia-local/README.md (para Juan) y paquetes.json (la lista); `instalar/mac-ia-local/instalar.sh`,
  `instalar/mac-ia-local/packs/02-freefall.sh`, `instalar/mac-ia-local/packs/03-puente.sh`, `instalar/mac-ia-local/puente/alma-puente.py`
- `apps-script/escritorio.js` (escRevisar_, escRiesgo_, escOrdenar_, escPedir_, escTomar_, escEntregar_, escEstado_,
  escPuenteApi_, escHubApi_, escRobot_); rutas en `apps-script/Código.js`; llaves en `apps-script/llaves.js`
- `.github/mac-ia-local.js` (la revisión, con dobles)
- specs/2026-12-17-mac-ia-local/spec.md

**Ampliada por la Decisión 192** (Peldaño de la Mac): el pack 90 instala Ollama con su modelo y el puente contesta las consultas de la ruta «mac-local».

**Ampliada por la Decisión 164** (Red de dispositivos): la Mac puede hablar con el Hub por la Red de dispositivos (pack 04), firmada y cifrada, con su llave propia.

**Ampliada por la Decisión 214** (Alma usa tu computadora): Juan le pide tareas desde el chat de Alma, con plan antes, y la misma cola atiende una computadora con Windows.
