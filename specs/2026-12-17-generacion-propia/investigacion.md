# Investigación: generacion-propia

## Hechos de hoy (17-dic-2026)
| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿Qué plan de Higgsfield hay? | Plus, 1 000 créditos al mes (se reinician el día 7, lo no usado se pierde). Precio: no visible por la API; en la web, el Plus de 1 000 créditos estaba entre US$39 (anual) y US$49 (mensual). Crédito ≈ US$0,053 (tabla de planes del Hub) | Higgsfield `balance`, `transactions`, `show_plans_and_credits`; robot `gasto_planes`; blog de precios de Higgsfield |
| ¿Cuánto se gastó? | Ciclo 7-nov → 7-dic: ~310 créditos (309 de GPU para voces). Ciclo 7-dic → hoy: 534 (≈182 fotos Nano Banana Pro, 27 Nano Banana 3, 20 GPT Image, 7 clips Seedance) | Higgsfield `transactions` |
| ¿Cuánto cuesta cada cosa en Higgsfield hoy? | Nano Banana Pro 2K: 2 créditos (≈US$0,11). Nano Banana 3 2K: 0,75 (≈US$0,04). Seedance 2.5 720p 5 s con audio: 35 (≈US$1,85). Wan 3.0 720p 5 s: 7,5 (≈US$0,40). Hay un descuento de Higgsfield hasta el 21-dic | `estimate_image_cost`, `estimate_video_cost` |
| ¿El modelo de imagen más nuevo de Google? | Nano Banana 3 (8-dic-2026), id `gemini-nano-banana-3`, solo pago. US$0,0336 a 1K, US$0,0504 a 2K, US$0,113 a 4K; la mitad en lote (Batch). Nano Banana Pro: US$0,134 a 1K/2K | blogs que citan la página de precios de Google (ai.google.dev no se abre desde esta sesión) |
| ¿Video de Google? | Veo 3.1 Fast ≈ US$0,10/s a 720p; Veo 3.1 ≈ US$0,40/s; Veo 3.1 Lite US$0,05/s (se está retirando) | blogs de precios (oct-2026) |
| ¿El Wan más nuevo? | Wan 3.0 (24-ago-2026) y 3.0 Prime: solo alojados (Alibaba Model Studio), sin pesos abiertos. El último abierto es Wan 2.2 (Apache-2.0; repo Wan-Video/Wan2.2, 20 166 estrellas, último cambio 21-sep-2026) | GitHub (búsqueda de repos), blogs |
| ¿Cuánto cuesta Wan por API? | Alibaba: wan2.2-i2v-flash 720p US$0,036/s; wan2.6-i2v 720p US$0,086-0,10/s. fal: Wan 2.2 A14B 720p US$0,08/s | página de precios de Alibaba Model Studio; blogs |
| ¿Qué tan rápido corre Wan en una Mac? | No hay una medida limpia de Wan 2.2 5B en M4 con ComfyUI. Lo más cercano: M5 Max, 1280×704 × 49 cuadros (≈2 s) en 7 min 16 s; 640×352 en 54 s. M4 Pro (otro programa, MLX): 832×480 × 81 cuadros en 16 min. MPS no carga los archivos FP8; sí BF16 y GGUF | voyager.so, modelfit.io, jutsustudio.com |
| ¿El plugin MCP de ComfyUI? | artokun/comfyui-mcp: 1 016 estrellas, MIT, cambio el 17-dic-2026 (plugin de Claude Code). Comfy-Org/comfy-mcp (oficial): 410 estrellas, cambio el 17-dic-2026. joenorton/comfyui-mcp-server: 414, Apache-2.0 | GitHub (búsqueda de repos) |
| ¿Higgsfield corre Wan 2.2 abierto? | Solo en una GPU alquilada (`wan-2-2-t2v-a14b`, 34 créditos por generación más la hora de GPU): fuera del tope de esta prueba | Higgsfield `gpu_list_models` |

## Mapa de uso: quién genera qué en el sistema
| Generación | Dónde vive | Volumen al mes (estimado) | Hoy |
|---|---|---|---|
| Fotos editoriales de apartamentos | skill spacio-am-photos | ~200 en meses con fotos nuevas; casi 0 los demás | Higgsfield, Nano Banana Pro 4:3 2K |
| Fotos de cocina y desayunos | specs/2026-12-17-cocina-disenador | ~30 | Higgsfield |
| Fotos editoriales de Health | health/index.html | ~10 | Higgsfield |
| Chef del día (1 clip diario, 720p, 5 s, 9:16) | apps-script/recetariochef.js | 30 clips si se enciende cada día | Higgsfield, Seedance 2.5 (lo genera una tarea de Claude Code; el Hub no habla con Higgsfield) |
| Ciudades en trips | todavía no existe en el Hub | ~120 una vez, luego ~20 | — |
| Videos gratis de usuarios (Video de artista, Mundo con IA, foto que habla) | specs/2026-12-17-videos-artista y foto-que-habla | sin dato: 100 clips de 5 s como supuesto | — |
| Diseños de la plataforma (íconos, fondos) | varias sesiones | ~30 | Higgsfield, GPT Image 2.6 |
| Voces nuevas (GPU) | ElevenLabs/Higgsfield | 0-1 al mes | Higgsfield GPU (309 créditos el 19-nov) |

**Lo parecido que ya hicimos:** la Escalera de la IA (apps-script/ia.js): Claude directo y, si falla, el mismo modelo por
Google Cloud; las notas de voz ya prueban modelos de Gemini en orden y pasan al siguiente si uno no existe (transcribir_).
El mismo patrón sirve para «siempre el más nuevo» de Nano Banana.

**Lo que contradice la idea:**
- Higgsfield no cobra de más por imagen: Nano Banana 3 cuesta 0,75 créditos (≈US$0,04), menos que Google directo a 2K
  (US$0,05). Lo caro es el plan fijo con créditos que se pierden cada mes, y Seedance para videos simples.
- En la Mac, Wan 2.2 tarda minutos por clip a baja resolución y mucho más a 720p: sirve para una cola de noche, no para que
  un usuario espere su video.
- Wan 3.0 sigue mejor el estilo pero peor la acción que Seedance en la prueba de hoy (comparacion.md).
