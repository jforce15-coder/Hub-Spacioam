# Investigación: las API oficiales de Seedance y de Meta (30-dic-2026)
Todo sale de la documentación oficial de cada proveedor, leída el 30-dic-2026. Nada se probó con una llave: no hay llaves cargadas y no se gasta.

## Seedance (ByteDance) · BytePlus ModelArk
| Dato | Qué dice | Fuente |
|---|---|---|
| Por dónde | BytePlus ModelArk, la plataforma de ByteDance con documentación en inglés; la base es `https://ark.ap-southeast.bytepluses.com/api/v3` (región ap-southeast) | https://docs.byteplus.com/docs/en/modelark/video-generation-tutorial.md |
| Llave | Una API key de la consola; viaja como `Authorization: Bearer` | https://docs.byteplus.com/docs/en/modelark/api-key.md · consola: https://ai.byteplus.com/ark/region:ap-southeast-1/apiKey |
| Crear | `POST /contents/generations/tasks` con `model`, `content` (texto y, si hay foto, `image_url` con `role: first_frame`), `ratio`, `duration`, `resolution`; responde `{ "id": "cgt-…" }` | https://docs.byteplus.com/docs/en/modelark/create-video-generation-task-api.md |
| Estado | `GET /contents/generations/tasks/{id}`: `status` queued · running · succeeded · failed · expired · cancelled; `content.video_url` (vale 24 h); `usage.completion_tokens`; `error.code` y `error.message` | https://docs.byteplus.com/docs/en/modelark/get-video-generation-task-api.md |
| Modelos | `dreamina-seedance-2-6-261215`, `dreamina-seedance-2-6-flash-261215`, `dreamina-seedance-2-5-260628`, `dreamina-seedance-2-5-flash-261115`, `dreamina-seedance-2-0-260128`, `dreamina-seedance-2-0-fast-260128`, `dreamina-seedance-2-0-mini-260615` | el tutorial de arriba |
| Duración y tamaño | 4 a 30 s en 2.5 y 2.6; 4 a 15 s en 2.0. Resoluciones según modelo (2.6 flash: 480p, 720p, 1080p). Aspectos 16:9, 4:3, 1:1, 3:4, 9:16, 21:9 o `adaptive`; con foto de primer cuadro, 2.5 y 2.6 solo dejan `adaptive` | crear la tarea, arriba |
| Precio | Por tokens: ancho × alto × cuadros por segundo × segundos / 1024. De lista, sin video de entrada, por millón de tokens: 2.6 flash US$5.20 (480p), 4.70 (720p), 4.20 (1080p); 2.6 US$11.70 (720p), 12.80 (1080p), 5.20 (4K); 2.5 flash US$7.00; 2.5 US$10.70 (480p y 720p), 11.70 (1080p), 4.70 (4K); 2.0 US$7.00 (480p y 720p), 7.70, 4.00; 2.0 fast US$5.60; 2.0 mini US$3.50. Por segundo a 720p: 2.6 flash ≈ US$0.102, 2.6 ≈ 0.253, 2.0 mini ≈ 0.08. Lo que falla no se cobra | https://docs.byteplus.com/docs/en/modelark/model-pricing.md |
| Antes de usarlo | Para activar los Seedance 2.x la cuenta necesita saldo de más de US$30 (o un plan de ahorro de US$30 o más, o un paquete del modelo) | crear la tarea, arriba |
| Caras | Los Seedance 2.x no reciben fotos ni videos de referencia con caras de personas reales (error `…PrivacyInformation`) | crear la tarea y https://docs.byteplus.com/docs/en/modelark/error-codes.md |
| Errores | 401 `AuthenticationError` · 403 `AccountOverdueError` (sin saldo) · 404 `ModelNotOpen` · 429 `RateLimitExceeded…`, `QuotaExceeded` · 400 `Input…SensitiveContentDetected`, `OutputVideoSensitiveContentDetected` | error-codes, arriba |
| No lo dice la documentación leída | Qué pide la cuenta al registrarse (país, verificar identidad) y el mínimo de recarga; tampoco se leyó la documentación de Volcano Engine, la otra plataforma de ByteDance | — |

## Meta · Meta Model API (Muse Video y Muse Image)
| Dato | Qué dice | Fuente |
|---|---|---|
| Si hay API pública directa | Sí. Base `https://api.meta.ai/v1`; modelos `muse-video-2.0`, `muse-image-2.0` y `muse-image-1.0` | https://dev.meta.ai/docs · https://dev.meta.ai/products/meta-model-api/ |
| Llave | Se crea en el tablero de Model API, pestaña «API keys»; se ve una sola vez; viaja como `Authorization: Bearer` | https://dev.meta.ai/docs/authentication |
| Crear video | `POST /v1/videos` en JSON: `model`, `prompt`, `duration` (4 a 30, de fábrica 10), `ratio` (16:9, 4:3, 1:1, 3:4, 9:16, 21:9), `resolution` (solo 720p), `reference_images` (cada una con `image_url` o `file_id`; el texto las nombra `@Image1`…) | https://dev.meta.ai/docs/api-reference/videos/create-video · https://dev.meta.ai/docs/api-reference/videos/schemas |
| Estado y descarga | `GET /v1/videos/{id}`: `status` queued · in_progress · completed · failed; `seconds`; `error` con `code` y `message`. El MP4 se baja de `GET /v1/videos/{id}/content`. Tarda de 1 a 4 minutos; el video se guarda 30 días | https://dev.meta.ai/docs/api-reference/videos/retrieve-video · https://dev.meta.ai/docs/api-reference/videos/download-video-content · https://dev.meta.ai/docs/muse-video |
| Crear imagen | `POST /v1/images/generations` (`model`, `prompt`, `n`, `size` en ANCHOxALTO, `output_format`, `response_format`); con fotos, `POST /v1/images/edits` con `images` (hasta 10, cada una con `image_url` o `file_id`). Responde `data[].b64_json`. Muse Image 2 hace el tamaño exacto o responde 400 con el más cercano | https://dev.meta.ai/docs/api-reference/images/create-image · https://dev.meta.ai/docs/api-reference/images/schemas |
| Precio | Video: US$0.08 por segundo generado, con sonido (el video de entrada también se cobra a US$0.08 por segundo). Imagen: US$0.01 por imagen; solo cobra las que devuelve | https://dev.meta.ai/docs/pricing-rate-limits |
| Límites | 20 pedidos por minuto en video y 150 en imagen, por equipo | la misma página |
| Datos | En la API el contenido no se usa para entrenar. Muse Video 2 no entra en «cero retención»: guarda lo que se le manda y el video terminado | pricing-rate-limits y muse-video |
| Personas | Bloquea celebridades, políticos nacionales y personajes de estudios. Las condiciones prohíben generar la imagen de una persona real sin su permiso (y piden permiso comprobable si es menor), y quitar marcas de agua o datos de origen | https://dev.meta.ai/docs/muse-video · https://dev.meta.ai/legal/acceptable-use-policy |
| Errores | 401 `invalid_api_key` · 402 `billing_not_configured` · 403 sin permiso · 404 `model_not_found` · 429 `rate_limit_exceeded` · 400 `content_policy_violation` | https://dev.meta.ai/docs/error-handling |
| No lo dice la documentación leída | Países donde se puede abrir la cuenta, qué pide la facturación y el mínimo de recarga; la forma exacta del aviso 400 del tamaño (la prueba usa una forma supuesta) | — |

## Wan · Alibaba Model Studio
Ya estaba (Decisión 102): llave `DASHSCOPE_API_KEY` de https://modelstudio.console.alibabacloud.com/ (región Singapur). Sus precios son los del estudio del 17-dic-2026; no se volvieron a leer hoy.
