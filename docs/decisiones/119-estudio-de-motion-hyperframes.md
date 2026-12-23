# 119 · Estudio de motion: los videos se hacen con HyperFrames en GitHub, y el arte pasa por una sola puerta
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan vio el video «Codex can now make animated videos with these 20 GitHub repos» (Remotion, ImageGen, Three.js, Speech,
Whisper) y pidió:

> «Deberíamos de armar esto para cuando tengamos que armar videos, o para cuando tengamos que desarrollar motions o
> graphics.»

Todavía no eligió dónde va la IA local en la nube (la recomendación es una máquina con GPU en Google Cloud; Decisión 085).

## Decisión
- **Motor de render: HyperFrames** (`hyperframes@0.10.46`, licencia Apache-2.0): HTML + GSAP que se renderiza cuadro por
  cuadro con Chromium y ffmpeg. **No Remotion:** su licencia pide una licencia de empresa pagada a partir de cierto tamaño
  (no es de código abierto para uso comercial). Three.js (MIT, fijado en 0.149.0 y dentro del proyecto) para lo 3D. GSAP
  usa su licencia estándar sin costo (también para uso comercial).
- **Dónde corre:** el workflow «Hacer video» de GitHub (gratis en un repo público), con el mismo patrón de «Ver video»: el
  Hub lo lanza solo con el id; el guion, la voz, el arte y el MP4 viajan entre el Hub y el workflow, y el video queda
  PRIVADO en el Drive de alma@ («Alma · Estudio de motion»). El MP4 se sube directo a Drive con una sesión de subida que
  abre el Hub (ninguna llave de Google sale del Hub).
- **El guion de video** es un JSON con escenas de 6 tipos (titulo, arte, lista, roca, 3d, logo), formato 9:16, 16:9 o 1:1 y
  estilo claro o noche. Lo revisa una sola función (`motionValidar_`); las plantillas del repo
  (`.github/motion/plantillas/`) tienen que pasar esa revisión (lo prueba `.github/motion.js`).
- **Voz:** la voz de Alma por texto a voz de ElevenLabs, una toma por escena, pedida al Hub (la llave no sale de ahí). El
  agente de ElevenLabs y el prompt de voz no se tocan.
- **Subtítulos con tiempo exacto:** faster-whisper (MIT) mide cada palabra de la voz y se emparejan con el texto del guion:
  se ve lo escrito, con el tiempo de lo dicho.
- **Una sola puerta del arte generativo: `motionArte_`** (apps-script/motion.js). Hoy pasa por la Ruta propia
  (`generarImagen_`, Decisión 102). Cuando exista la IA local (ComfyUI en la máquina GPU), la propiedad
  `ESTUDIO_ARTE_MOTOR` = «local» la manda allá sin tocar nada más. La máquina GPU no se construye ahora.
- **Gasto con tope:** se estima antes de lanzar (voz por letra y arte por imagen) y se revisa antes de cada voz e imagen:
  US$1 por video (`ESTUDIO_TOPE_VIDEO`) y US$3 al día (`ESTUDIO_TOPE_DIA`). Cada voz queda en IA_USO como «Estudio de
  motion · voz» y cada imagen como «Generación · imagen · google». Un reintento del workflow reusa lo ya hecho (no paga
  dos veces). `ESTUDIO` = 0 lo apaga.
- **Quién lo pide:** una sesión de Claude (skill `/estudio`, robot `hacer_video`) o Alma (herramienta `hacer_video`, solo
  el administrador principal y solo por escrito). El resultado no es una notificación: la sesión lo lee con
  `hacer_video_estado` y a Alma le llega a la conversación.

## Por qué
HyperFrames hace lo mismo que Remotion (el video es una página con una línea de tiempo) sin licencia de pago, y sus
reglas (todo depende del tiempo; nada de reloj ni azar) dan el mismo video cada vez. GitHub ya renderiza gratis y ya
sabemos mover cosas privadas entre un workflow y el Hub («Ver video»). Una sola puerta del arte deja cambiar a la IA
local en un lugar.

## Lo que no se toca
- No cambies el motor a Remotion sin revisar su licencia con Juan.
- No mandes el guion, textos ni enlaces por el `client_payload` ni los imprimas en el workflow: el repo es público.
- No llames a `generarImagen_` ni a otro generador desde el Estudio fuera de `motionArte_`.
- No dibujes la roca a mano: va la oficial (`docs/plantillas/roca-quieta-grande.svg`).

## Dónde vive
- `apps-script/motion.js` (motionValidar_, motionCosto_, motionPedir_, motionApi_, motionVoz_, motionArte_,
  motionSubir_, motionListo_, motionRobot_, motionHerr_); rutas en `apps-script/Código.js`; herramienta en
  `apps-script/agente.js`.
- `.github/workflows/hacer-video.yml`, `.github/motion/hacer_video.py` (el camino), `.github/motion/armar.py` (la
  composición) y las plantillas en .github/motion/plantillas/.
- El skill /estudio (.claude/skills/estudio/SKILL.md).
- `.github/motion.js` (la revisión con dobles) y specs/2026-12-18-estudio-motion/.
