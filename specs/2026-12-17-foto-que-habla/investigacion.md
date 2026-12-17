# Investigación: foto-que-habla
Consultado el 17-dic-2026. Los precios son de lista en páginas públicas (no de una factura nuestra) y cambian; las licencias
son las que dicen los repos y sus copias: se revisan otra vez antes de construir.

## 1. Traer la foto de las redes
| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿Una app puede leer la foto de una cuenta personal de Instagram? | **No.** La Instagram Basic Display API se apagó el 4-dic-2024; desde entonces no hay API de Instagram para apps de consumo. | [Meta, 4-sep-2024](https://developers.facebook.com/blog/post/2024/09/04/update-on-instagram-basic-display-api) · [TechCrunch, 6-dic-2024](https://techcrunch.com/2024/12/06/instagram-locks-out-developers-of-third-party-consumer-apps) |
| ¿Y con «Instagram API with Instagram Login»? | Solo cuentas **profesionales** (empresa o creador); da `profile_picture_url`. Pide revisión de la app por Meta. | [Meta, Instagram API with Instagram Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login) · [IG User](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/) |
| ¿Facebook da la foto? | **Sí.** `public_profile` trae nombre y foto de perfil, también con **Limited Login** en iOS (el modo que no rastrea). La dirección de la foto vence: hay que guardar una copia. | [Limited Login, permisos](https://developers.facebook.com/docs/facebook-login/limited-login/permissions) · [FAQ](https://developers.facebook.com/documentation/facebook-login/ios/limited-login/faq) · [Profile Picture](https://developers.facebook.com/docs/graph-api/reference/profile-picture-source/) |
| ¿Sign in with Apple da foto? | No: solo nombre y correo (hecho conocido del servicio; no cambia nada aquí). | Apple, Sign in with Apple |
| Lo que siempre funciona | Elegir del carrete (selector de fotos de iOS, sin pedir acceso a toda la galería) o tomarse una selfie con la Cámara de Alma. | alma-app (Cámara); iOS PhotosPicker |

## 2. Leer la foto en el teléfono (sin mandar la cara a nadie)
Apple Vision corre en el aparato, sin red. Lo que da cada pedido:

| Qué detecta | Pedido de Vision | Para qué nos sirve |
|---|---|---|
| Rostro y su giro (yaw, roll, pitch) | `VNDetectFaceRectanglesRequest` | ¿hay cara?, ¿de frente, tres cuartos o de lado?, ¿qué tan grande? |
| Ojos, cejas, nariz, labios por fuera y por dentro | `VNDetectFaceLandmarksRequest` | los puntos que mueven la boca y parpadean |
| Calidad de la cara (0 a 1) | `VNDetectFaceCaptureQualityRequest` | fotos muy oscuras, movidas o con filtro → parcial |
| Figura humana (cuerpo o medio cuerpo) | `VNDetectHumanRectanglesRequest`, `VNDetectHumanBodyPoseRequest` | persona de espaldas o de lejos |
| Manos | `VNDetectHumanHandPoseRequest` | boca tapada con la mano; foto de manos |
| Perros y gatos | `VNRecognizeAnimalsRequest` | foto con mascota o solo la mascota |
| Texto | `VNRecognizeTextRequest` | logos y fotos con letras |
| De qué es la foto (paisaje, comida…) | `VNClassifyImageRequest` | lo abstracto va al por defecto |
Fuente: documentación de Apple Vision (developer.apple.com/documentation/vision). La regla que decide (habla · parcial · por
defecto) es una función pura con su prueba, como las demás `*Reglas.swift` de alma-app.

## 3. Mover la boca: motores
Una **Nota del grupo** dura como mucho 10 s; en una Sala o una reunión se habla más, por eso va también la columna de 30 s.

| Motor | Dónde corre | Precio de lista | Nota de 10 s | Nota de 30 s | Espera | Licencia y cuidado | Fuente |
|---|---|---|---|---|---|---|---|
| **Títere en el teléfono** (puntos de Vision + la envolvente y el texto de la nota) | el iPhone | 0 | 0 | 0 | al instante, también en vivo | propio; no es foto-realista | alma-app `ClubsModelo.swift` |
| Hedra Character-3 (540p) | servicio de pago | 0,025 USD/s | 0,25 USD | 0,75 USD | segundos a minutos | la cara sale a un tercero | [Hedra](https://www.hedra.com/models/video/hedra/character-3) |
| HeyGen Avatar IV (foto) | servicio de pago | ~0,05 USD/s (2,31–3 USD/min según fuente) | ~0,50 USD | ~1,50 USD | minutos | la cara sale a un tercero | [HeyGen](https://help.heygen.com/en/articles/10060327-heygen-api-pricing-explained) |
| VEED Fabric 1.0 (480p) | fal.ai | 0,08 USD/s | 0,80 USD | 2,40 USD | minutos | la cara sale a un tercero | [fal.ai](https://fal.ai/models/veed/fabric-1.0/playground) |
| Wan 2.2 S2V (foto + voz, 480p) | fal.ai | 0,10 USD/s | 1,00 USD | 3,00 USD | minutos | pesos abiertos: podría ir a la Mac de IA local | [fal.ai](https://fal.ai/models/fal-ai/wan/v2.2-14b/speech-to-video) · [Alibaba Cloud ~0,072 USD/s](https://www.alibabacloud.com/help/en/model-studio/wan-s2v-api) |
| Kling AI Avatar v2 Pro | fal.ai | 0,115 USD/s | 1,15 USD | 3,45 USD | minutos | la cara sale a un tercero | [fal.ai](https://fal.ai/models/fal-ai/kling-video/ai-avatar/v2/pro) |
| LivePortrait | propio (Mac o servidor) | equipo propio | — | — | segundos | código MIT, pero sus detectores de InsightFace son solo para investigación: hay que cambiarlos | [Hugging Face](https://huggingface.co/KwaiVGI/LivePortrait/raw/main/README.md) |
| MuseTalk | propio | equipo propio | — | — | casi en vivo con GPU | código MIT y pesos para cualquier uso; revisar los modelos que usa (Whisper, VAE, DWPose, S3FD) | [Hugging Face](https://huggingface.co/TMElyralab/MuseTalk/blob/main/README.md) |
| SadTalker | propio | equipo propio | — | — | lento | código Apache 2.0; sus pesos 3D vienen de un modelo solo para investigación | [análisis de licencias 2026](https://www.creativeainews.com/articles/open-source-lip-sync-licenses-commercial-use-2026/) |
| Wav2Lip | — | — | — | — | — | **no comercial** (entrenado con LRS2); descartado | mismo análisis |

**Lo parecido que ya hicimos:**
- El centro del Grupo privado ya reacciona a la envolvente de la nota con un solo bucle y «Reducir movimiento» lo deja quieto
  (alma-app `ClubsCentroReglas.swift`, `ClubsCentroVista.swift`). La boca puede ir en ese mismo bucle.
- Tu estilo guarda datos validados por persona y por módulo (Decisión 088): la Foto por escenario se guarda igual.
- Créditos y el primer trabajo pagado por Spacio AM (specs/2026-12-17-videos-artista, T0).
- La Foto del contacto ya busca fotos en el aparato sin subir la agenda (glosario «Foto del contacto»).

**Lo que contradice la idea:**
- **Instagram personal no se puede**: la mayoría de las personas tiene cuenta personal. Lo realista es Facebook + carrete.
- **Mover una cara real es delicado**: con IA realista se puede hacer decir cualquier cosa a una foto (deepfake). Por eso: solo
  la propia foto, solo con lo que esa persona dijo, y el motor que la mueve nunca recibe la foto de otra persona.
- **La IA realista no llega a tiempo**: una nota se manda y se oye al momento; un motor de pago tarda de segundos a minutos y
  cuesta por cada nota. En una Sala en vivo no sirve. El títere en el teléfono sí.
- **Niños**: en una foto con un niño solo se mueve la cara que la persona marque como suya; nunca la del niño.
