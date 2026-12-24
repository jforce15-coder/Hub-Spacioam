# Kit de la IA local en la nube

La Mac de IA local, pero en una máquina con GPU de nuestro Google Cloud (Decisión 120). Sirve para todo lo audiovisual:
imágenes (FLUX.1 schnell), videos cortos (Wan 2.2), transcribir audio (Whisper) y textos internos (Ollama).

**Cómo funciona, en simple:** la máquina vive apagada. Cuando Alma o Claude piden una imagen o un video, el Hub la prende,
ella hace el trabajo, lo deja en el Drive privado de Alma y, a los 15 minutos sin trabajo, se apaga sola. Nunca pasa de
US$30 al mes: si se llega al tope, el Hub no la prende hasta el mes siguiente.

## Lo que hace Juan (una sola vez)
1. Abre Cloud Shell en el proyecto de Google Cloud y pega `docs/infra/nube-ia-setup.sh` con la línea que te da Claude
   (lleva el proyecto y la cuenta del Hub).
2. Si dice que **no hay cupo de GPU L4 spot**, pide el cupo en el enlace que muestra (dice qué buscar y qué número poner) y,
   cuando Google lo apruebe, vuelve a pegarlo.
3. Copia la llave que muestra UNA vez y pégala en la app de Alma: Ajustes › Llaves › `NUBE_IA_LLAVE`.
4. Dile a Claude «ya está»: él crea la máquina (workflow «IA local en la nube»). La primera vez instala todo (~45 min) y se
   apaga sola.

## Los packs (`paquetes.json`)
| Pack | Qué deja |
|---|---|
| 01 Base | Paquetes del sistema y el driver NVIDIA |
| 02 ComfyUI | Python con PyTorch y ComfyUI, fijados |
| 03 Modelos | Wan 2.2 TI2V 5B y FLUX.1 schnell (Apache-2.0), revisados con su huella |
| 04 Whisper | Transcribir sin mandar el audio afuera |
| 05 Ollama | Qwen3 4B para textos cortos |
| 06 Puente | Los servicios, el puente con el Hub y la vigía de 15 min |
| 07 IA local más rápida | Qwen3 0.6B adelanta y Qwen3 4B corrige («alma-rapido»); se usa solo si la máquina mide que gana. Si falla, sigue Qwen3 4B |
| 90 Modelo creativo (opcional) | uai elige el mejor modelo de pocas negativas con licencia comercial; solo para trabajo interno |

Todo queda fijado a una versión exacta (tag, commit y huella): nada se instala «en su última versión».
El pack 90 se pide con el robot: `{"action":"nube_ia_preparar","packs_extra":"90"}`.

## Para revisar desde una sesión (robot del Hub)
- `nube_ia_estado`: si está prendida, el gasto del mes contra el tope de 30 y qué falta.
- `nube_ia_pedir` `{ tipo: imagen|video|texto, texto, para, aspecto?, segundos?, canal? }` y `nube_ia_resultado` `{ tarea }`.
- `nube_ia_encender` y `nube_ia_apagar`.
