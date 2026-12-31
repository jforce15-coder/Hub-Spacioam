---
name: estudio
description: "Úsalo cuando haya que hacer un video animado, un motion o un gráfico en movimiento para Spacio AM o Alma (un reel de un apartamento, la explicación animada de una función, un título o el logo animado): escribe el Guion de video en JSON con el estilo de Alma, lo prueba en local y lo pide al Estudio de motion del Hub (voz de Alma, subtítulos con tiempo exacto, arte por escena, render con HyperFrames) que deja el MP4 privado en el Drive de alma@."
argument-hint: "[plantilla: reel-apartamento|explica-funcion|titulo-logo] [de qué trata el video]"
---

# /estudio · el Estudio de motion

Juan, 18-dic-2026: «Deberíamos de armar esto para cuando tengamos que armar videos, o para cuando tengamos que desarrollar
motions o graphics.» Decisión 119 (`docs/decisiones/119-estudio-de-motion-hyperframes.md`).

**Camino:** guion (JSON) → voz de Alma por escena (ElevenLabs, desde el Hub) → subtítulos con el tiempo de cada palabra
(faster-whisper) → arte por escena (la única puerta: `motionArte_`) → composición HyperFrames (`.github/motion/armar.py`)
→ render con Chromium + ffmpeg en el workflow «Hacer video» → MP4 privado en el Drive de alma@.

## 1. Escribe el guion

Parte de una plantilla de `.github/motion/plantillas/`:

| Plantilla | Para qué | Formato |
|---|---|---|
| `reel-apartamento` | Reel vertical de un apartamento: título, 2 o 3 escenas de arte (o fotos reales), lo que incluye, logo | 9:16 |
| `explica-funcion` | Explicación animada de una función de Alma: la pregunta, el arte, los pasos, la roca | 9:16 o 16:9 |
| `titulo-logo` | Título o logo animado: la piedra 3D y la roca que cae con peso sobre la marca | 1:1 o 16:9 |

Forma (lo revisa `motionValidar_` en el Hub; las plantillas tienen que pasar):

```json
{"titulo": "…", "plantilla": "explica-funcion", "formato": "9:16", "estilo": "claro", "voz": true, "subtitulos": true,
 "escenas": [
   {"tipo": "titulo", "texto": "Lo grande en pantalla", "bajada": "opcional", "voz": "Lo que dice Alma", "segundos": 2.6},
   {"tipo": "arte",   "texto": "Encima de la imagen", "arte": "Qué se ve, sin texto", "voz": "…"},
   {"tipo": "arte",   "texto": "…", "imagen_drive": "<id de una foto de la carpeta de desarrollo>", "voz": "…"},
   {"tipo": "lista",  "texto": "Título", "puntos": ["uno", "dos", "tres"], "voz": "…"},
   {"tipo": "roca",   "texto": "Pídeselo a Alma", "voz": "…"},
   {"tipo": "3d",     "texto": "…", "segundos": 3},
   {"tipo": "logo",   "texto": "Frase bajo la marca", "segundos": 3.2}
 ]}
```

Reglas del guion (las del Hub, para no rebotar):
- De 1 a 12 escenas; máximo 90 s; la voz de cada escena hasta 300 letras y todo el video hasta 1200.
- Cada escena dura lo que su voz más un respiro, o sus `segundos` si son más (de 0 a 15). Sin voz: mínimo 2,2 s.
- `texto` en pantalla corto (hasta 80 letras; mejor de 2 a 5 palabras). La voz dice más que la pantalla, nunca lo mismo letra por letra.
- `arte`: describe la escena (lugar, luz, objetos), **sin texto ni logos**; el Hub le suma el estilo de Spacio AM (editorial
  cálido, alabastro, beige, madera clara, un toque durazno). Para fotos reales de un apartamento usa `imagen_drive`.
  Si en la escena sale una persona, el `arte` lleva las cláusulas de la **Receta de piel**
  (`.claude/skills/foto-json/piel.md`, punto 4) y el video pasa su prueba de 6 puntos.
- Escritura clara: frases cortas, voz activa, palabras del glosario. Nada de datos de huéspedes, precios reales ni
  direcciones en un guion de prueba.

## 2. El estilo (ya viene en la composición; no lo cambies a mano)

- Colores de `ds/tokens/colors.css`: fondo alabastro (o negro mate en `noche`), texto tinta, **durazno solo como acento
  gráfico** (rayas, puntos, brillo; nunca texto).
- Letras: **Valky** para lo grande (de `ds/fonts/`), **Montserrat** para lo demás y los subtítulos.
- **La roca oficial** (`docs/plantillas/roca-quieta-grande.svg`), nunca dibujada a mano; la de Los 4 no se usa.
- Movimiento: entradas con máscara (las palabras suben desde su línea), listas con rebote corto, la roca que levita, la
  caída con peso del logo (cae, aplasta al tocar y se asienta). Todo depende del tiempo (contrato de HyperFrames).
- Subtítulos de 1 a 4 palabras, en una píldora; la palabra que suena se enciende. En 9:16 terminan a 672 px del borde de abajo.

## 3. Pruébalo en local (gratis, sin Hub)

```bash
pip install faster-whisper==1.2.1   # solo si vas a medir una voz
python3 .github/motion/hacer_video.py --local guion.json --salida /ruta/scratchpad/video.mp4
```

Sale sin voz y con el arte de relleno: sirve para ver el movimiento y los tiempos. Saca 4 a 6 cuadros con ffmpeg
(`-ss <segundo> -frames:v 1`) y míralos antes de pedirlo de verdad. La guía de HyperFrames está en los skills
`hyperframes`, `hyperframes-registry` y `media-use` (la usamos sin su telemetría ni sus servicios de pago).

## 4. Pídelo al Hub (robot)

Con el robot del Hub (POST text/plain, `{"dsBot":1,"token":<llave del robot>,…}`; la llave nunca va en el repo):
- `{"action":"hacer_video_costo","guion":{…}}` → cuánto costaría y cuánto dura (no gasta).
- `{"action":"hacer_video","guion":{…}}` → `video.id` y `lanzado` (204 = el Hub lanzó el workflow). Si `lanzado` no es 204,
  repite con `"sin_lanzar":true` y lanza tú el workflow «Hacer video» (workflow_dispatch con `id`).
- Espera 3 a 10 min y pide `{"action":"hacer_video_estado","id":"mv…"}`: `estado` (pedido, haciendo, listo, error,
  atascado), `paso` (voz, subtitulos, arte, render, subiendo), `usd` y, listo, `enlace` (Drive, privado).
- Si quedó en `error` o `atascado`: `{"action":"hacer_video","id":"mv…","otra_vez":true}` lo rehace con el mismo id; lo
  ya hecho (voz, arte) está en su carpeta y no se paga dos veces.
- `{"action":"hacer_videos"}` → los últimos, con los topes y lo gastado hoy.

Alma lo pide igual con su herramienta `hacer_video` (solo el principal, por escrito) y el enlace le llega a su conversación.

## 5. Cuánto cuesta

Render gratis (GitHub, repo público). La voz ≈ US$0,00017 por letra (unos US$0,03 por 15 s) y cada imagen de arte ≈ US$0,05
(Ruta propia). Un video típico de 15 s con una imagen: **menos de US$0,10**. Topes: US$1 por video y US$3 al día
(`ESTUDIO_TOPE_VIDEO`, `ESTUDIO_TOPE_DIA`). Todo queda en IA_USO.

## Reglas

- El video queda privado. **No se publica en redes ni se le manda a nadie** sin el sí de Juan para eso exacto.
- Nada de contenido (guion, textos, enlaces, cuadros) en el repo, los PRs ni los issues: el repo es público. Las
  plantillas del repo son ejemplos sin datos reales.
- Una decisión visual nueva (otro estilo, otra plantilla) se decide mirando: banco A · B · C en Alma › Pruebas.
- Antes de entregarle un video a Juan, pásalo por `/consejo` (tipo imagen, que ya cubre marketing).
