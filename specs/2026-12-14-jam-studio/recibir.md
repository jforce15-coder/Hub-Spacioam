# Recibir: jam-studio
**Pedido tal cual:** «La sección de música se va a llamar Jam Studio» (le gusta más que Flow). «Todo lo que es cámara y creación
(la Cámara y el Modo creador) es otra sección.» Cuando se pongan en vivo: «la isla muestra que estamos en vivo y que estamos
grabando; graba por defecto; se puede apagar la cámara». «Las sesiones en vivo se pueden poner en internet y reproducir ahí;
después la sesión se recorta y se convierte en Moments con capturas en cámara lenta.» «Ganar con la canción, con el streaming
y con lo que se publica en redes (anuncios). Se reparte con las personas que estuvieron en la jam session. La gente se puede
conectar, ganar dinero, hacer su música o hacerlo solita en casa. Alma se queda siempre con un 20 % de lo que generen los
creadores.» (Juan, 14-dic-2026, en la sesión de Claude que lleva el banco En vivo; registro pjmxnf409z134.)

**En una frase, con palabras del glosario:** **Jam Studio** (antes **Estudio**) suma un **En vivo** que se graba por defecto y
se ve en la **Isla de Alma**; de cada sesión salen **Moments**; la sesión, su canción y sus Moments se pueden publicar y ganar
dinero, y lo que ganan se reparte: 80 % entre los que tocaron, según su parte acordada, y 20 % para Alma.

**Para quién es y qué le pasa hoy:** para el administrador principal y para quien él invite a tocar (equipo, asociados y, más
adelante, gente de fuera). Hoy Jam Studio crea música solo en el aparato, sin red: no hay En vivo real, no se graba la sesión
entera, no se publica nada y no entra dinero.

**Qué se sabe ya (hechos con su fuente):**
- Jam Studio es `alma/musica-estudio.html`: capas en bucle, **Pedal**, **Personajes**, ritmos generados en el aparato, sin
  costo (docs/GLOSARIO.md, entrada Jam Studio; specs/2026-12-13-estudio-loops).
- La **Isla de Alma** ya tiene `AlmaIsla.estado` para lo que se queda mientras dure, pensado para el En vivo (js/alma-isla.js;
  Decisión 058).
- El En vivo existe solo como banco de prueba (pv:1YZyX4pdnh2aWbBn6O2f30_wxDiBx6kZe, A Punto rojo · B Ondas · C Escenario),
  sin elegir. Queda abierta una pregunta: quién puede entrar (A solo cuenta de Alma, recomendado; B también por enlace).
- Plan técnico propuesto para el En vivo (sin construir): Cloudflare Durable Objects para señales y notas, Cloudflare Realtime
  para cámara y voz, notas cuantizadas al tempo del anfitrión.
- Los **Moments** ya existen en la Cámara como recortes (Juan los nombra junto a Foto · Video; specs/2026-12-14-modo-creador-escena).

**Qué no se sabe todavía:** de qué cuenta entra el dinero de cada vía, sobre qué se calcula el 20 %, cómo se acuerda la parte de
cada uno, desde qué empresa y país se paga, y la edad mínima para tocar en público y cobrar. Todo eso es de Juan (toca dinero y
leyes).
