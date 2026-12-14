# Investigación: jam-studio
Hecho = lo dice la fuente enlazada (revisada el 14-dic-2026; precios y reglas cambian). **Estimación** = cálculo o lectura nuestra.

## Canción distribuida (Spotify, Apple Music…)
| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿Un distribuidor reparte solo entre colaboradores? | Sí. DistroKid **Splits** manda un porcentaje fijo de lo que gana una canción a otros usuarios; la suma siempre es 100 %; no cobra comisión; quien no tiene cuenta puede cobrar pagando 10 USD al año; todo cambio de reparto lo vuelven a aceptar todos. | [DistroKid Splits](https://distrokid.com/product/splits), [ayuda DistroKid](https://support.distrokid.com/hc/en-us/articles/360013534394-Can-I-Pay-My-Collaborators-Automatically-) |
| ¿Y TuneCore? | También: pagos automáticos a colaboradores y se puede editar el reparto; gratis en sus planes pagados (o 7,99 USD al año en el gratuito); no aplica a Tidal. | [TuneCore Splits](https://www.tunecore.com/splits), [ayuda TuneCore](https://support.tunecore.com/hc/en-us/articles/12251710747156) |
| ¿BandLab? | Distribuye solo con su membresía de pago y paga al artista; no encontré un reparto automático entre colaboradores (sin confirmar). Retiene 10 % de impuesto a no residentes de Singapur. | [BandLab: cobrar](https://help.bandlab.com/hc/en-us/articles/15081977804313-Getting-paid-on-BandLab), [BandLab FAQ](https://help.bandlab.com/hc/en-us/articles/16970445724825-BandLab-Distribution-FAQs) |
| ¿Spotify paga desde el primer play? | No: una canción necesita 1 000 reproducciones en 12 meses para generar regalías de grabación. | [TuneCore sobre Spotify](https://www.tunecore.com/guides/streaming-royalty-payouts-explained), [Digital Music News](https://www.digitalmusicnews.com/2023/11/27/spotify-new-payment-threshold/) |
| ¿SoundCloud? | «Fan-powered royalties»: paga según lo que escucha cada fan, solo a artistas monetizados (Premier/Repost); paga al llegar a 25 USD. | [Ayuda SoundCloud](https://help.soundcloud.com/hc/articles/1260801306810) |

## Streaming de la sesión (YouTube Live, Twitch)
| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿Cuánto deja YouTube? | Programa de socios: 55 % de los anuncios en videos largos y 45 % en Shorts para el creador. Se cobra por **una** cuenta de AdSense ligada al canal. Para ganar: 18 años (o un tutor que firma y pone su AdSense); para transmitir en vivo: 16. | [YouTube: ganancias](https://support.google.com/youtube/answer/72902), [YouTube: edad](https://support.google.com/youtube/answer/2853834) |
| ¿YouTube reparte el dinero de un canal entre varias personas? | No encontré esa función: el canal cobra solo. Solo reparte con dueños de música (Creator Music). **Estimación:** el reparto entre los de la jam lo tiene que hacer Alma. | [YouTube: Creator Music](https://support.google.com/youtube/answer/12657860) |
| ¿Twitch? | Anuncios 55 % (con 3 min por hora); suscripciones 50/50, o 70/30 con Partner Plus (12 meses, tope 100 000 USD); Bits a 1 centavo. Tampoco reparte entre varios. | [Twitch Partner Plus](https://blog.twitch.tv/en/2023/10/02/update-to-the-partner-plus-program/), [Twitch Partners](https://www.twitch.tv/p/en/partners) |
| ¿Se puede tocar música de otros en el vivo? | YouTube revisa el vivo mientras corre y puede cortarlo aunque tengas licencia; los covers se reclaman y el dinero va al dueño. | [YouTube: copyright en vivo](https://support.google.com/youtube/answer/3367684), [Content ID en vivo](https://support.google.com/youtube/answer/9896248) |

## Publicaciones en redes (Moments)
| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿TikTok paga por video? | Creator Rewards: videos originales de más de 1 min, 10 000 seguidores y 100 000 vistas en 30 días, solo en algunos países; la lista de países cambia (verlo en la app). | [Buffer sobre Creator Rewards](https://buffer.com/resources/tiktok-creativity-program/) |
| ¿YouTube Shorts? | 45 % de un fondo común de anuncios; desde el 1-feb-2027 pide 10 millones de vistas de Shorts en 90 días. | [YouTube: Shorts](https://support.google.com/youtube/answer/12504220) |
| ¿Instagram / Facebook? | Facebook paga por vistas válidas y es por invitación; Creator Fast Track (marzo 2026) pide 100 000 seguidores en otra red. No encontré un reparto de anuncios de Reels de Instagram abierto a todos en 2026. | [Meta: Creator Fast Track](https://about.fb.com/news/2026/03/creator-fast-track-grow-your-audience-earn-money-on-facebook/), [Facebook: monetización](https://creators.facebook.com/blog/new-tips-to-help-you-earn-on-facebook-content-monetization) |

## Pagos a muchos creadores (Stripe Connect)
| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿Quién verifica identidad (KYC)? | Stripe Connect verifica identidad y sanciones al dar de alta a cada creador. | [Stripe Connect](https://stripe.com/us/connect/features) |
| ¿Se puede partir un pago entre varios y quedarse una comisión? | Sí: «cargos y transferencias separados»: entra un pago y se transfiere a varias cuentas; lo que no se transfiere (el 20 %) queda en la plataforma. La plataforma responde por los saldos negativos. | [Stripe: separate charges and transfers](https://docs.stripe.com/connect/separate-charges-and-transfers) |
| ¿Cuánto cuesta? | Express (EE. UU.): 2 USD por cuenta activa al mes y 0,25 % + 0,25 USD por pago enviado. | [Stripe Connect precios](https://stripe.com/connect/pricing) |
| ¿Impuestos? | En EE. UU. Stripe hace los 1099 (2,99 USD c/u). | [Stripe 1099](https://stripe.com/connect/1099) |
| ¿Paga a Guatemala? | Pagos a otros países: 0,25 % extra, solo a ciertos países; no encontré a Guatemala en la lista oficial (sin confirmar). | [Stripe: pagos a otros países](https://docs.stripe.com/connect/cross-border-payouts) |
| ¿Y si el fan paga dentro de la app de iPhone? | Apple permite propinas a creadores con compra dentro de la app y se queda con su parte (30 % en 2017); los servicios en tiempo real de uno a muchos deben usar compra dentro de la app. | [Apple: propinas (2017)](https://techcrunch.com/2017/06/09/in-app-tips/), [foro de Apple](https://developer.apple.com/forums/thread/736468) |

## Lo legal
| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿Qué se reparte? | Una canción tiene **dos** derechos: la composición (la obra) y la grabación (el master). El acuerdo de reparto («split sheet») casi siempre cubre la composición; la grabación necesita su propio reparto. | [Songtrust: split sheets](https://blog.songtrust.com/how-split-sheets-work), [CD Baby](https://diymusician.cdbaby.com/music-rights/does-my-producer-deserve-publishing-and-songwriting-credit/) |
| ¿Grabar y publicar a otros? | En España publicar la imagen de alguien pide su consentimiento; con menores de 14 años, el de sus padres o tutores. | [AEPD](https://www.aepd.es/es/prensa-y-comunicacion/blog/puedo-publicar-en-redes-sociales-el-video-de-la-salida-escolar-de-mis) |
| ¿Edad para ganar? | YouTube: 18 (o tutor); Twitch: las fuentes no coinciden (verlo en sus reglas). | [YouTube: edad](https://support.google.com/youtube/answer/2853834) |

## Costo del En vivo
| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿Cuánto cuesta transmitir y grabar? | Cloudflare Realtime: 1 000 GB gratis al mes y luego 0,05 USD por GB; con RealtimeKit, 0,002 USD por minuto por persona con cámara y 0,010 USD por minuto de grabación (una página dice que está en beta y gratis). **Estimación:** una jam de 1 h con 4 personas con cámara y grabada ≈ 1,1 USD. | [Cloudflare Realtime: precios](https://developers.cloudflare.com/realtime/pricing/), [RealtimeKit: precios](https://developers.cloudflare.com/realtime/realtimekit/pricing) |

**Lo parecido que ya hicimos:** el banco En vivo (isla, pedir unirse, grabar), la **Isla de Alma** (`AlmaIsla.estado`), los
Moments de la Cámara y los ritmos generados en el aparato (música propia: nada de terceros que reclamar).

**Lo que contradice la idea:**
- Al principio casi no entra dinero (**estimación**): Spotify no paga una canción con menos de 1 000 reproducciones al año;
  YouTube, TikTok y Facebook piden miles de seguidores o vistas antes de pagar. El reparto tiene que verse justo con montos
  de céntimos.
- Ninguna plataforma reparte el dinero de un canal entre varias personas: si entra a cuentas de Alma, Alma cobra, guarda el
  20 % y paga el 80 % (y eso la vuelve plataforma de pagos: verificación, impuestos y saldos negativos).
- Si el fan paga dentro de la app del iPhone, Apple se queda su parte antes del reparto.
- Grabar por defecto a otras personas pide su consentimiento antes de entrar, y con menores es otro mundo.
