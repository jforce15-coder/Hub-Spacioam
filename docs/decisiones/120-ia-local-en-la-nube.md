# 120 · IA local en la nube: una L4 spot en nuestro Google Cloud, apagada sin trabajo y con tope de US$30 al mes
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan no quiere dejar para después la IA local que iba a vivir en la Mac mini:

> «Necesito que armemos lo mismo que íbamos a armar en el Mac Mini. Tenemos que armarlo con una IA local. Esa IA local nos
> va a ayudar para creaciones audiovisuales y correr modelos… Todo el tema de desarrollo de videos y ese tipo de cosas debe
> de ser con IA local.»

Comparó Google Colab y Google Cloud y eligió: **Google Cloud, GPU L4 en modo spot, tope de US$30 al mes, medir un mes**.
Después pidió usar uai (51bodila/all-uncensored-ai) para instalar modelos en la IA local.

## Decisión
1. **Una máquina, no un servicio:** «ia-local», g2-standard-4 con una NVIDIA L4 (24 GB), aprovisionamiento SPOT (si Google
   la reclama, se PARA y los discos quedan), Ubuntu 24.04. Vive **apagada**. Disco de datos «ia-datos» (70 GB) con el
   entorno de Python, ComfyUI y los modelos: no se bajan otra vez.
2. **Kit por packs** como el de la Mac (`instalar/nube-ia-local/`): 01 base con el driver NVIDIA, 02 ComfyUI, 03 Wan 2.2
   TI2V 5B (video) y FLUX.1 schnell (imagen), 04 Whisper, 05 Ollama con Qwen3 4B, 06 puente y vigía; 90 opcional: el modelo
   creativo con uai. Todo **fijado** (tag, commit y huella SHA-256), todo con licencia de uso comercial abierta. El arranque
   (`arranque.sh`) trae el kit en el commit exacto que le pone el workflow, y corre los packs en cada encendido (lo hecho se
   salta en segundos).
3. **Sin puertos:** la máquina no tiene IP pública; su red solo deja entrar SSH por IAP; sale a internet por Cloud NAT.
   ComfyUI y Ollama escuchan solo en 127.0.0.1. El puente le **pregunta** al Hub por trabajos (como el de la Mac) con su
   llave propia `NUBE_IA_LLAVE` (Secret Manager en la máquina; Ajustes › Llaves en el Hub).
4. **Se apaga sola:** la vigía (systemd, cada minuto, sin depender del puente ni del Hub) la apaga a los **15 min sin
   trabajo** y al pasar el tope de horas de la sesión (3 h). Si la instalación falla, se lo dice al Hub y se apaga.
5. **El tope es del Hub y es duro** (`apps-script/nubeia.js`): lo gastado en el mes = horas encendida × tarifa (US$0,30 la
   hora, propiedad `NUBE_IA_TARIFA_HORA`) + los discos del mes completo (US$10). Sin media hora de margen bajo US$30, el
   Hub **se niega a prender**, y a la máquina que pregunta con el tope alcanzado le dice «apágate». `NUBE_IA_TOPE` solo
   puede bajarlo. Además, la guía crea un presupuesto de facturación de US$30 con alertas para lo etiquetado alma=nube-ia.
6. **Gasto en IA_USO** con la Ruta propia (Decisión 102): cada trabajo «Generación · imagen|video|texto · local» con sus
   segundos de GPU, y al apagarse «Generación · maquina · local» con el resto de la sesión. La ruta local va a Google.
7. **Una puerta:** la Ruta propia (`generarImagen_` y `generarVideo_` con ruta «local», o `GEN_IMAGEN_RUTA` /
   `GEN_VIDEO_RUTA` = local) y el robot (`nube_ia_*`). El Estudio de motion (Decisión 119) la usa con
   `ESTUDIO_ARTE_MOTOR` = local: `generarImagen_` espera la imagen hasta 4,5 min. Solo `nubeia.js` habla con Compute Engine.
8. **Quién crea la máquina:** el workflow «IA local en la nube» (`.github/workflows/nube-ia-local.yml`), lanzado por el robot
   (`nube_ia_preparar`). Antes, una sola vez, Juan pega `docs/infra/nube-ia-setup.sh` en Cloud Shell: revisa el cupo de L4
   spot (si no hay, dice qué pedir y dónde, y se detiene), arma la red, el disco, las cuentas, la llave y el presupuesto.
9. **uai, solo como herramienta fijada:** se clona a su commit con la huella de `uai.py` e `install.sh`; se corre
   `python3 -I uai.py` desde el clon con su lista local; **nunca** el instalador por tubería de su README, ni `grokbot`,
   `phone`, `code` o `chat` de uai. Elige el mejor modelo de pocas negativas que cabe en 24 GB **solo si** su licencia y la
   de su modelo base permiten uso comercial (Apache-2.0, MIT, BSD, CC-BY-4.0, CC0), y lo crea en Ollama como «alma-creativo».
10. **Regla de uso del modelo de pocas negativas (uncensored/abliterated):** solo trabajo interno creativo y audiovisual
    (prompts de imagen y video, guiones, pruebas). Nunca responde a huéspedes, equipo ni terceros, nunca lee mensajes de
    afuera y nunca tiene herramientas que envíen, paguen o borren. El código lo hace imposible: `nubeModeloTexto_` es la
    única que elige el modelo y se niega para todo canal fuera de `NUBE_CANALES_INTERNOS_` (estudio, guion, prompt,
    prueba); la máquina revisa lo mismo antes de correr; Ollama solo genera texto (sin herramientas).

## Por qué
Que «IA local» exista ya, sin esperar la Mac, y sin cambiar lo que Juan paga: spot cuesta cerca de un tercio, la máquina
solo está prendida mientras trabaja, y el tope no depende de que alguien se acuerde de apagarla (tres candados: la vigía,
el puente y el Hub). Los modelos en su propio disco hacen que el segundo encendido tarde minutos, no una hora.

## Lo que no se toca
- No subas `NUBE_TOPE_MAX_` ni dejes que una propiedad lo suba: Juan dijo US$30.
- No le pongas IP pública a la máquina ni abras puertos de ComfyUI u Ollama; no cambies `--listen 127.0.0.1`.
- No quites la vigía ni subas sus 15 min sin que Juan lo diga.
- No cambies una versión fijada por «latest»: cambia el tag, el commit y la huella juntos.
- No agregues un canal de afuera a `NUBE_CANALES_INTERNOS_` ni otro camino a Ollama fuera de `nubeModeloTexto_`.
- No corras el instalador de uai ni sus comandos que abren enlaces o dan herramientas.

## Dónde vive
- instalar/nube-ia-local/ (README para Juan y paquetes.json, la lista), `instalar/nube-ia-local/instalar.sh`,
  `instalar/nube-ia-local/arranque.sh`, `instalar/nube-ia-local/packs/90-uai.sh`, `instalar/nube-ia-local/puente/nube-puente.py`,
  `instalar/nube-ia-local/puente/nube-vigia.sh`, `instalar/nube-ia-local/puente/uai_elegir.py`
- `docs/infra/nube-ia-setup.sh` (una vez en Cloud Shell) y `.github/workflows/nube-ia-local.yml` (crea o actualiza)
- `apps-script/nubeia.js` (nubeConfig_, nubeEncender_, nubeApagar_, nubeGastoDe_, nubePuedePrender_, nubeModeloTexto_,
  nubeRevisar_, nubePedir_, nubePuenteApi_, nubeTomar_, nubeEntregar_, nubeEstado_, nubeRobot_); las rutas en
  `apps-script/Código.js`; las llaves en `apps-script/llaves.js`; la puerta en `apps-script/generador.js` (genRutaLocal_,
  genLocal_, genLocalEstado_); el gasto en `apps-script/gasto.js`; el Estudio en `apps-script/motion.js` (motionArte_)
- `.github/nube-ia-local.js` (la revisión, con dobles)
