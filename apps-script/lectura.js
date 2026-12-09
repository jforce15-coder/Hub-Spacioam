/* ═══ LECTURA DE LA SEMANA (docs/specs/kindle-tablero.md, historia 6 · T6; Juan, 29-nov-2026) ═══
   Cada sábado a las 7:00 de Madrid el Hub arma un documento con lo mejor de la semana de fuentes confiables y poco comunes
   sobre los temas de Juan y lo manda a su Kindle por Send-to-Kindle (un .html adjunto al correo de su Kindle).
   · Temas y fuentes: la propiedad LECTURA_CFG (JSON); sin ella, LECTURA_DEF_. Se cambian pidiéndoselo a Alma
     (herramienta lectura_ajustar) o con el robot (lectura_fuente, lectura_tema). Una fuente nueva se prueba antes de
     guardarla: tiene que ser un RSS o Atom que responda (o una página que anuncie el suyo).
   · Armado: baja los feeds con uf_, toma lo de los últimos 7 días (14 en un tema con menos de 3) y hace UN solo pase de
     resumen por tema (claude_ con el modelo barato del escalón básico, LECTURA_MODELO lo cambia): el modelo solo elige
     números de la lista (sin deportes, farándula ni escándalos; a lo mucho 2 por fuente si hay variedad) y escribe título
     y resumen; el enlace y la fuente salen del feed, nunca del modelo. Va POR PARTES (Juan, 30-nov-2026: con 9 temas se
     llegaba al tope de tiempo y 3 salían sin el modelo): de a unos temas por vuelta (lecturaArmadoVuelta_) y la edición
     se guarda solo completa.
   · Guardar para el Kindle (Ronda 7, Juan 29-nov-2026: «al hacer clic en un tag, la lectura ahí mismo» y el .azw3 de
     Amazon que KOReader no abre): lecturaEnviar_ arma la Lectura y la GUARDA (lecturaGuardarDoc_: un JSON en el Drive
     del Hub, su id en LECTURA_DOC). Con ella el tablero la dibuja por tema (kindlemenu.js) y el Kindle baja el libro en
     EPUB directo del Hub (lecturaParaKindle_ → Worker GET /lectura.epub; lecturaEpub_ arma el zip a mano).
   · Correo a Amazon (Send-to-Kindle): solo con LECTURA_CORREO = si (Juan, 29-nov: «no»; sin la propiedad no se manda).
     Con él, a KINDLE_EMAIL desde la cuenta del Hub; Juan aprueba ese remitente en Amazon (lectura_cfg dice cuál es).
   · Cuándo: el activador semanal lecturaSemanal (lecturaAsegurarActivador_, idempotente; aprender lo vuelve a crear si
     falta, por ejemplo después de un traslado) y aprender repasa el sábado y el domingo por si el activador no corrió.
     Una semana = un envío (LECTURA_SEMANA, reservado con el candado). LECTURA_ACTIVA = 0 la apaga.
   · Revista (Ronda 8, Juan 30-nov-2026: «que las noticias tuvieran fotografías, como leer una revista con diseño editorial
     fino, elegante, minimalista» y «poder leer newsletters anteriores: ir hacia atrás y buscar información»): cada pieza
     lleva su foto (lecturaFotoDe_ del feed o og:image de su página; lecturaFotos_ la revisa y anota su tamaño) y una
     bajada; ninguna edición se tira (el archivo: lecturaArchivar_, lecturaBuscar_) y el tablero del Kindle la lee como
     revista (kmLectura_ arma los datos aquí; kindlerevista.js la dibuja). La foto no la pinta el Hub: la página deja su
     hueco y el Kindle la baja por el Worker (GET /lectura/foto/<versión>/<tema>/<pieza>.jpg), que pide la dirección al
     Hub (lecturaFotoUrl_: solo fotos de ediciones guardadas); el Kindle nunca manda una dirección.
   · Texto completo (Juan, 30-nov-2026: «al leer completo deberíamos leer, en lugar de un link, el texto de los artículos.
     Todo debería quedar interno»): al armar, cada pieza elegida guarda su artículo entero y limpio (lecturaCompletos_:
     del feed si lo trae entero o de su página, lecturaCuerpo_), en su idioma y hasta 25 000 letras, en otro JSON del
     Drive (doc.textos). El tablero lo abre con «Leer completo ›» (nav t<n>k<m>c<p>), el EPUB lo lleva debajo de cada
     resumen (sin enlaces) y la búsqueda también busca en él. Todo texto pasa por lecturaLimpio_ (nunca queda HTML) y
     las notas de versión o de puro código no llegan al modelo (lecturaEsRuido_).
   · Fuentes y Mis temas (Ronda 10, Juan 30-nov-2026): el CATÁLOGO de temas (LECTURA_DEF_: los 5 de antes y los temas base
     de TLDR y Mashable, con las fuentes que pidió Juan) y los temas MARCADOS (LECTURA_FAVORITOS, hasta 10): solo esos
     entran el sábado. Se eligen en el Kindle («Mis temas ›» del índice), con Alma o con el robot. Los canales de YouTube
     traen título, descripción y miniatura (lecturaVideo_), nunca el video.
   · Nuestra semana y temas nuevos (Juan, 5-dic-2026: «siempre un análisis de la semana, qué es lo que hemos estado
     trabajando», «todas las noticias del equipo de Anthropic» y «las empresas que están innovando… Nvidia, Vercel»):
     la PORTADA «Nuestra semana» (más abajo, lecturaSemana…_) va siempre primero en la edición del principal y no cuenta
     para el tope de marcados: no sale de RSS sino de los PR unidos en la semana (Hub y app) y del registro de proyectos;
     los temas «Anthropic y Claude» y «Empresas que innovan» y Forrest Frank en «Fe y espiritualidad», como maestro de la
     fe (LECTURA_ENFOQUE_FIJO_: vale aunque la configuración guardada tenga otro enfoque).
   · Lectura en inglés (Juan, 9-dic-2026, specs/2026-12-09-kindle-ingles T4): un Kindle de familia con su llave en inglés
     (lecturaIdioma_, más abajo) recibe sus temas armados EN INGLÉS (títulos, bajadas y resúmenes del modelo, nombres de los
     temas, textos fijos y el EPUB con lang «en»); los artículos completos quedan en su idioma original.
   Prueba: .github/lectura.js (dobles: feeds de ejemplo y claude_ falso). */
var LECTURA_ZONA_ = 'Europe/Madrid';
/* LECTURA_MAX_TEMAS_: temas del catálogo (todos se ven a la vez en «Mis temas» del Kindle: 3 columnas hasta 15, 4 hasta
   20). LECTURA_MAX_ACTIVOS_: temas MARCADOS por semana (Ronda 10, costo: cada tema marcado es un pedido más al modelo).
   LECTURA_MAX_EDICION_: los temas de una edición que ve un perfil: sus marcados y la portada «Nuestra semana» (5-dic-2026). */
var LECTURA_DIAS_ = 7, LECTURA_MAX_TEMAS_ = 20, LECTURA_MAX_ACTIVOS_ = 10, LECTURA_MAX_EDICION_ = LECTURA_MAX_ACTIVOS_ + 1, LECTURA_PIEZAS_MAX_ = 64, LECTURA_MAX_FUENTES_ = 8, LECTURA_POR_FUENTE_ = 8, LECTURA_CANDIDATAS_ = 24, LECTURA_PIEZAS_ = 5;
var LECTURA_MESES_ = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/* ── El CATÁLOGO de temas (Ronda 10 · Fuentes y Mis temas, Juan 30-nov-2026: «quiero recibir información de James Corbett,
   mundobetotv, Daily Wire, TMA, La Derecha Diario, TLDR, Jordan Peterson, The Belonging Church, Mashable» y «démosle
   opciones al usuario para elegir sus temas favoritos: todos visibles y se pueden seleccionar múltiples. Mashable o TLDR
   pueden ayudarnos a definir los temas base además de los que ya están») ──
   Los 5 de antes (29-nov) y los temas base de las secciones de TLDR y Mashable. Cada tema: nombre, linea (lo que trae, en
   una línea: la tarjeta de «Mis temas»), enfoque (para el modelo) y hasta 8 fuentes. v = la dirección se probó desde
   Apps Script al elegirla (lectura_fuente o lectura_probar). YouTube: el feed del canal (feeds/videos.xml?channel_id=…):
   título, descripción y miniatura; nada de video ni subtítulos (lecturaParsear_).
   Las fuentes que pidió Juan: politica (Corbett, Daily Wire, La Derecha Diario, Glenn Beck de BlazeTV y mundobetotv:
   estos dos, su canal de YouTube), trading (The Moving Average: su canal; tmafx.com no tiene blog), psicologia (Jordan
   Peterson: blog y canal), fe (The Belonging Co: su canal y su podcast), tecnologia, ciencia, cultura y bienestar
   (Mashable), y TLDR en tecnologia, cripto, negocios y diseno (TLDR AI ya estaba en ia). Para que cada tema tenga más de
   una voz se sumaron fuentes conocidas y probadas (The Verge, Ars Technica, Quanta, Nautilus, Stratechery, Not Boring,
   CoinDesk, BabyPips, Farnam Street, James Clear, BibleProject, Kottke, Open Culture, Dezeen).
   Los temas del catálogo que no están en LECTURA_CFG se suman solos (lecturaCfg_); uno quitado a propósito queda en
   «quitados» y no vuelve. Los marcados de fábrica: LECTURA_FAV_DEF_. */
var LECTURA_DEF_ = { temas: [
  { id: 'renta', nombre: 'Renta corta y hospitalidad', linea: 'Airbnb, precios y reglas de la renta corta', enfoque: 'tendencias, precios, Airbnb y reglas de la renta corta; lo que sirve a un operador de apartamentos en Guatemala y España', fuentes: [
    { nombre: 'Skift', url: 'https://skift.com/feed/' },
    { nombre: 'ShortTermRentalz', url: 'https://shorttermrentalz.com/feed/' },
    { nombre: 'Hosteltur', url: 'https://www.hosteltur.com/rss' }] },
  { id: 'ia', nombre: 'IA: novedades y herramientas', linea: 'Modelos, agentes y apps de IA que cambian algo', enfoque: 'Lo más importante de la semana en IA: modelos nuevos (también locales y abiertos), agentes y skills, casos de éxito reales, apps y plataformas que hacen algo distinto e ideas para llevar a un negocio de alquileres o a un asistente como Alma. Fuera: notas de versión, código, tutoriales y propaganda.', fuentes: [
    { nombre: 'Simon Willison (artículos)', url: 'https://simonwillison.net/atom/entries/', v: 1 },
    { nombre: 'Ben\'s Bites', url: 'https://www.bensbites.com/feed', v: 1 },
    { nombre: 'TLDR AI', url: 'https://tldr.tech/api/rss/ai', v: 1 },
    { nombre: 'Hugging Face (blog)', url: 'https://huggingface.co/blog/feed.xml', v: 1 },
    { nombre: 'Product Hunt (IA)', url: 'https://www.producthunt.com/feed?category=artificial-intelligence', v: 1 },
    { nombre: 'One Useful Thing (Ethan Mollick)', url: 'https://www.oneusefulthing.org/feed', v: 1 },
    { nombre: 'Interconnects (Nathan Lambert)', url: 'https://www.interconnects.ai/feed', v: 1 },
    { nombre: 'Latent Space', url: 'https://www.latent.space/feed', v: 1 }] },
  { id: 'crianza', nombre: 'Crianza y estoicismo', linea: 'Criar con calma y estoicismo para el día a día', enfoque: 'criar hijos con calma y evidencia, y estoicismo práctico para el día a día de un padre que dirige un negocio', fuentes: [
    { nombre: 'Daily Stoic', url: 'https://dailystoic.com/feed/', v: 1 },
    { nombre: 'Modern Stoicism', url: 'https://modernstoicism.com/feed/', v: 1 },
    { nombre: 'Figs in Winter (Massimo Pigliucci)', url: 'https://figsinwinter.substack.com/feed' },
    { nombre: 'ParentData (Emily Oster)', url: 'https://parentdata.org/feed/' },
    { nombre: 'Science-Based Parenting (Melinda Wenner Moyer)', url: 'https://melindawmoyer.substack.com/feed', v: 1 },
    { nombre: 'Psyche', url: 'https://psyche.co/feed' }] },
  { id: 'finanzas', nombre: 'Finanzas personales e inversión', linea: 'Inversión a largo plazo explicada con datos', enfoque: 'inversión a largo plazo, indexación, mercados explicados con datos y finanzas de familia; nada de recomendaciones de moda', fuentes: [
    { nombre: 'A Wealth of Common Sense', url: 'https://awealthofcommonsense.com/feed/', v: 1 },
    { nombre: 'Abnormal Returns', url: 'https://abnormalreturns.com/feed/', v: 1 },
    { nombre: 'Of Dollars and Data', url: 'https://ofdollarsanddata.com/feed/' },
    { nombre: 'Klement on Investing', url: 'https://klementoninvesting.substack.com/feed' },
    { nombre: 'Indexa Capital (blog)', url: 'https://blog.indexacapital.com/feed/' }] },
  { id: 'noticias', nombre: 'Noticias clave de Guatemala y España', piezas: 6, linea: 'Lo importante de la semana en los dos países', enfoque: 'solo lo importante de la semana en cada país (mitad Guatemala, mitad España): política, economía y lo que afecta a vivir o hacer negocios allí; nada de sucesos ni farándula', fuentes: [
    { nombre: 'Agencia Ocote', url: 'https://www.agenciaocote.com/feed/' },
    { nombre: 'Civio', url: 'https://civio.es/feed/' },
    { nombre: 'Nada es Gratis', url: 'https://nadaesgratis.es/feed' },
    { nombre: 'El Orden Mundial', url: 'https://elordenmundial.com/feed/' }] },
  { id: 'politica', nombre: 'Política y actualidad', linea: 'Periodismo independiente y voces conservadoras', enfoque: 'lo más importante de la semana en política y actualidad (Estados Unidos, América Latina y el mundo) desde el periodismo independiente y las voces conservadoras que sigue Juan: qué pasó, por qué importa y qué se discute; los hechos separados de la opinión, sin insultos ni propaganda', fuentes: [
    { nombre: 'The Corbett Report (James Corbett)', url: 'https://www.corbettreport.com/feed/', v: 1 },
    { nombre: 'The Daily Wire', url: 'https://www.dailywire.com/feeds/rss.xml', v: 1 },
    { nombre: 'La Derecha Diario', url: 'https://derechadiario.com.ar/rss', v: 1 },
    { nombre: 'Glenn Beck (BlazeTV, YouTube)', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCvqtzdcURSqNjY9RQEK4XmQ', v: 1 },
    { nombre: 'mundobetotv (YouTube)', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC4K2q3XozZn02xN2rdrP2aA', v: 1 }] },
  { id: 'trading', nombre: 'Trading', linea: 'Day trading: forex, cripto, índices y riesgo', enfoque: 'day trading de forex, cripto, índices y acciones: estrategias, indicadores y sobre todo manejo de riesgo y disciplina; lo que enseña, no promesas de ganancias ni promociones de brókers', fuentes: [
    { nombre: 'The Moving Average (TMA)', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCYFQzaZyTUzY-Tiytyv3HhA', v: 1 },
    { nombre: 'BabyPips', url: 'https://www.babypips.com/feed.rss', v: 1 }] },
  { id: 'psicologia', nombre: 'Psicología y crecimiento', linea: 'Sentido, carácter y hábitos que funcionan', enfoque: 'psicología, sentido y responsabilidad personal, carácter, hábitos y decisiones; ideas profundas que se pueden aplicar en la familia y el trabajo, sin autoayuda vacía', fuentes: [
    { nombre: 'Jordan B. Peterson (blog)', url: 'https://www.jordanbpeterson.com/feed/', v: 1 },
    { nombre: 'Jordan B. Peterson (YouTube)', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCL_f53ZEJxp8TtlOkHwMV9Q', v: 1 },
    { nombre: 'Farnam Street', url: 'https://fs.blog/feed/', v: 1 },
    { nombre: 'James Clear', url: 'https://jamesclear.com/feed', v: 1 }] },
  /* Forrest Frank (Juan, 5-dic-2026: «no tanto verlo como una celebridad, sino como un maestro que nos puede enseñar acerca
     de la fe»): su canal oficial (@hiforrest, probado ese día; no tiene podcast ni blog con feed). */
  { id: 'fe', nombre: 'Fe y espiritualidad', linea: 'Prédicas y enseñanza para vivir la fe en familia', enfoque: 'fe cristiana para la vida diaria: lo que enseñan esta semana (prédicas, estudios bíblicos, testimonios), su idea central y cómo vivirla en la familia', fuentes: [
    { nombre: 'The Belonging Co (YouTube)', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCfGsJpAZ9t4SjJTWiM_RxYw', v: 1 },
    { nombre: 'The Belonging Co (podcast)', url: 'https://tbcopodcast.libsyn.com/rss', v: 1 },
    { nombre: 'BibleProject (YouTube)', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCVfwlh9XpX2Y_tQfjeln9QA', v: 1 },
    { nombre: 'Forrest Frank (YouTube)', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCLtNLP4wxWCVUv8bSgIfNvw', v: 1 }] },
  { id: 'tecnologia', nombre: 'Tecnología', linea: 'Lo nuevo en apps, aparatos y empresas tech', enfoque: 'lo más importante de la semana en tecnología: productos, aparatos, apps y empresas; lo que cambia para la gente y los negocios, sin rumores ni ofertas', fuentes: [
    { nombre: 'TLDR', url: 'https://tldr.tech/api/rss/tech', v: 1 },
    { nombre: 'Mashable (tecnología)', url: 'https://mashable.com/feeds/rss/tech', v: 1 },
    { nombre: 'The Verge', url: 'https://www.theverge.com/rss/index.xml', v: 1 },
    { nombre: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index', v: 1 }] },
  { id: 'ciencia', nombre: 'Ciencia', linea: 'Descubrimientos explicados en simple', enfoque: 'descubrimientos y avances científicos de la semana (espacio, salud, física, biología) explicados en simple y con por qué importan', fuentes: [
    { nombre: 'Mashable (ciencia)', url: 'https://mashable.com/feeds/rss/science', v: 1 },
    { nombre: 'Quanta Magazine', url: 'https://www.quantamagazine.org/feed/', v: 1 },
    { nombre: 'Ars Technica (ciencia)', url: 'https://feeds.arstechnica.com/arstechnica/science', v: 1 },
    { nombre: 'Nautilus', url: 'https://nautil.us/feed/', v: 1 }] },
  { id: 'negocios', nombre: 'Negocios y startups', linea: 'Emprender, crecer y vender mejor', enfoque: 'emprender y hacer crecer un negocio pequeño: estrategia, startups, marketing y producto; casos reales e ideas aplicables a una empresa de alquileres', fuentes: [
    { nombre: 'TLDR Founders', url: 'https://tldr.tech/api/rss/founders', v: 1 },
    { nombre: 'TLDR Marketing', url: 'https://tldr.tech/api/rss/marketing', v: 1 },
    { nombre: 'TLDR Product', url: 'https://tldr.tech/api/rss/product', v: 1 },
    { nombre: 'Stratechery (Ben Thompson)', url: 'https://stratechery.com/feed/', v: 1 },
    { nombre: 'Not Boring (Packy McCormick)', url: 'https://www.notboring.co/feed', v: 1 }] },
  { id: 'cripto', nombre: 'Cripto y mercados', linea: 'Bitcoin, cripto y lo que mueve los mercados', enfoque: 'lo que movió a bitcoin, las criptomonedas y los mercados en la semana, con contexto y riesgos; nada de recomendaciones de compra ni proyectos promocionados', fuentes: [
    { nombre: 'TLDR Crypto', url: 'https://tldr.tech/api/rss/crypto', v: 1 },
    { nombre: 'CoinDesk', url: 'https://www.coindesk.com/arc/outboundfeeds/rss/', v: 1 }] },
  { id: 'cultura', nombre: 'Cultura y entretenimiento', linea: 'Series, películas, libros e internet', enfoque: 'lo que vale la pena de la semana en series, películas, libros, música e internet; recomendaciones con criterio, sin chismes', fuentes: [
    { nombre: 'Mashable (entretenimiento)', url: 'https://mashable.com/feeds/rss/entertainment', v: 1 },
    { nombre: 'Kottke', url: 'https://feeds.kottke.org/main', v: 1 },
    { nombre: 'Open Culture', url: 'https://www.openculture.com/feed', v: 1 }] },
  { id: 'diseno', nombre: 'Diseño', linea: 'Diseño de producto, marca y espacios', enfoque: 'diseño de producto, de marca y de interiores: tendencias, herramientas e ideas que sirven para una marca de apartamentos con diseño', fuentes: [
    { nombre: 'TLDR Design', url: 'https://tldr.tech/api/rss/design', v: 1 },
    { nombre: 'Dezeen', url: 'https://www.dezeen.com/feed/', v: 1 }] },
  { id: 'bienestar', nombre: 'Vida y bienestar', linea: 'Salud, sueño, hogar y vida diaria', enfoque: 'salud, sueño, ejercicio, hogar y vida diaria: lo útil y con evidencia, sin modas', fuentes: [
    { nombre: 'Mashable (vida)', url: 'https://mashable.com/feeds/rss/life', v: 1 }] },
  /* Juan, 2-dic-2026 (#1170, Kindle de familia): «Noticias de España, de nómadas digitales y Nueva Zelanda. Pero no pongas
     noticias con demasiada inclinación a la izquierda. Preferencia a fuentes de derecha o neutrales». Las 8 fuentes se
     probaron ese día con lectura_probar. */
  { id: 'espana-nomadas-nz', nombre: 'España, nómadas digitales y Nueva Zelanda', piezas: 6, linea: 'Vivir y trabajar entre España y Nueva Zelanda', enfoque: 'lo importante de la semana en España (política, economía y lo que afecta a vivir allí), para nómadas digitales (visas, impuestos, ciudades y trabajo remoto) y en Nueva Zelanda (política, economía y vivir allí); hechos claros y neutrales, sin militancia ni insultos, separando los hechos de la opinión; nada de sucesos ni farándula', fuentes: [
    { nombre: 'El Debate', url: 'https://www.eldebate.com/rss/home.xml', v: 1 },
    { nombre: 'The Objective', url: 'https://theobjective.com/feed/', v: 1 },
    { nombre: 'Europa Press', url: 'https://www.europapress.es/rss/rss.aspx', v: 1 },
    { nombre: 'The Olive Press', url: 'https://www.theolivepress.es/feed/', v: 1 },
    { nombre: 'interest.co.nz', url: 'https://www.interest.co.nz/rss', v: 1 },
    { nombre: 'The Platform', url: 'https://www.theplatform.kiwi/feed', v: 1 },
    { nombre: 'Nomad Capitalist', url: 'https://nomadcapitalist.com/feed/', v: 1 },
    { nombre: 'Nomadic Matt', url: 'https://www.nomadicmatt.com/feed/', v: 1 }] },
  /* Juan, 5-dic-2026: «todas las noticias del equipo de Anthropic, si hay algún lanzamiento, algún desarrollo» y «las
     empresas que están innovando… Nvidia, Vercel». Anthropic no tiene RSS oficial de noticias: sus noticias, ingeniería e
     investigación van por el espejo público de Olshansk/rss-feeds (los enlaces son de anthropic.com). Todas las fuentes
     se probaron ese día con lectura_probar. */
  { id: 'anthropic', nombre: 'Anthropic y Claude', linea: 'Lanzamientos de Anthropic, Claude y Claude Code', enfoque: 'lanzamientos y desarrollos de Anthropic (modelos de Claude, Claude Code, agentes, la API, investigación e ingeniería): qué salió y qué podemos usar en Alma o en Spacio AM; fuera notas de versión sueltas, finanzas de la empresa y propaganda', fuentes: [
    { nombre: 'Anthropic (noticias)', url: 'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_news.xml', v: 1 },
    { nombre: 'Anthropic (ingeniería)', url: 'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_engineering.xml', v: 1 },
    { nombre: 'Anthropic (investigación)', url: 'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_research.xml', v: 1 },
    { nombre: 'Claude (artículos)', url: 'https://claude.com/resources/articles/rss.xml', v: 1 },
    { nombre: 'Simon Willison (Anthropic)', url: 'https://simonwillison.net/tags/anthropic.atom', v: 1 },
    { nombre: 'Simon Willison (Claude Code)', url: 'https://simonwillison.net/tags/claude-code.atom', v: 1 },
    { nombre: 'TechCrunch (Anthropic)', url: 'https://techcrunch.com/tag/anthropic/feed/', v: 1 }] },
  { id: 'empresas', nombre: 'Empresas que innovan', linea: 'NVIDIA, Vercel, OpenAI y otras que hacen algo distinto', enfoque: 'lanzamientos y movimientos de las empresas que están innovando (NVIDIA, Vercel, OpenAI, Google DeepMind, Apple, ElevenLabs, Cloudflare, Meta) que pueden servir a Alma (voz, agentes, app de iPhone, Kindle, web) o a una empresa de alquileres; fuera rumores, finanzas de la acción, notas de versión sueltas y propaganda', fuentes: [
    { nombre: 'NVIDIA (blog)', url: 'https://blogs.nvidia.com/feed/', v: 1 },
    { nombre: 'Vercel', url: 'https://vercel.com/atom', v: 1 },
    { nombre: 'OpenAI (noticias)', url: 'https://openai.com/news/rss.xml', v: 1 },
    { nombre: 'Google DeepMind', url: 'https://deepmind.google/blog/rss.xml', v: 1 },
    { nombre: 'Apple Newsroom', url: 'https://www.apple.com/newsroom/rss-feed.rss', v: 1 },
    { nombre: 'ElevenLabs (blog)', url: 'https://elevenlabs.io/blog/rss.xml', v: 1 },
    { nombre: 'Cloudflare (blog)', url: 'https://blog.cloudflare.com/rss/', v: 1 },
    { nombre: 'AI at Meta', url: 'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_meta_ai.xml', v: 1 }] }
] };
/* Los marcados de fábrica (Juan, 30-nov-2026): los 5 de antes y los de las fuentes que pidió; Anthropic y Claude (5-dic-2026).
   «Empresas que innovan» no cabe en el tope de 10: entra cuando Juan desmarque otro (Juan decide cuál). */
var LECTURA_FAV_DEF_ = ['renta', 'ia', 'anthropic', 'crianza', 'finanzas', 'noticias', 'politica', 'trading', 'psicologia', 'fe'];
/* El enfoque que vale SIEMPRE en un tema, aunque la configuración guardada (LECTURA_CFG) tenga otro (Juan, 5-dic-2026,
   Forrest Frank en Fe: «orientado no tanto a verlo a él como una celebridad, sino como un maestro que nos puede enseñar
   acerca de la fe»). Va al modelo junto al enfoque del tema (lecturaResumir_). */
var LECTURA_ENFOQUE_FIJO_ = {
  fe: 'Cada voz (Forrest Frank, The Belonging Co, BibleProject…) es un maestro de la fe, no una celebridad: elige lo que ENSEÑA (una prédica, un estudio, un testimonio, una reflexión sobre la Biblia) y resume qué enseña, su idea central y cómo vivirla en la familia. Fuera farándula, vida privada, giras, ventas, estrenos o videos de música sin enseñanza y noticias de celebridad.'
};
/* Los marcados de fábrica de un Kindle de familia que todavía no eligió (Juan, 2-dic-2026: «Agrega algunos temas como los
   que sugieres. Bastante neutral»). En cuanto elige (en la página o en Mis temas), manda lo suyo. */
var LECTURA_FAV_FAMILIA_DEF_ = ['crianza', 'bienestar', 'ciencia', 'espana-nomadas-nz'];

/* ── Configuración ── LECTURA_CFG = { temas, quitados } en JSON; si pasa de un valor de propiedad (9 KB), va en trozos:
   LECTURA_CFG = «trozos:<n>» y LECTURA_CFG_1 … LECTURA_CFG_<n> (se guardan juntos con setProperties). */
var LECTURA_TROZO_ = 8000, LECTURA_TROZOS_MAX_ = 6;
function lecturaProp_(k) { try { return PropertiesService.getScriptProperties().getProperty(k); } catch (e) { return null; } }
function lecturaCfgTexto_() {
  var t = String(lecturaProp_('LECTURA_CFG') || ''), m = /^trozos:(\d{1,2})$/.exec(t);
  if (!m) return t;
  var s = ''; for (var i = 1; i <= Number(m[1]); i++) s += String(lecturaProp_('LECTURA_CFG_' + i) || '');
  return s;
}
function lecturaCatalogoIds_() { var o = {}; LECTURA_DEF_.temas.forEach(function (t) { o[t.id] = t; }); return o; }
function lecturaCfg_() {
  var c = null; try { c = JSON.parse(lecturaCfgTexto_() || 'null'); } catch (e) { c = null; }
  var cat = JSON.parse(JSON.stringify(LECTURA_DEF_)), porId = lecturaCatalogoIds_();
  if (!c || !Array.isArray(c.temas)) c = cat;
  else {
    c.quitados = Array.isArray(c.quitados) ? c.quitados.filter(function (x) { return typeof x === 'string'; }) : [];
    var ya = {}; c.temas.forEach(function (t) { if (t && t.id) ya[t.id] = 1; });
    cat.temas.forEach(function (t) { if (!ya[t.id] && c.quitados.indexOf(t.id) < 0) c.temas.push(t); });   // un tema nuevo del catálogo llega solo
  }
  c.quitados = c.quitados || [];
  c.temas = c.temas.filter(function (t) { return t && t.id && t.nombre; }).slice(0, LECTURA_MAX_TEMAS_).map(function (t) {
    t.fuentes = Array.isArray(t.fuentes) ? t.fuentes.filter(function (f) { return f && lecturaUrlOk_(f.url); }) : [];
    if (!t.linea) t.linea = porId[t.id] && porId[t.id].linea || lecturaTexto_(t.enfoque || '').slice(0, 70);
    return t;
  });
  return c;
}
function lecturaGuardar_(c) {
  var s = JSON.stringify({ temas: c.temas, quitados: c.quitados || [] }), n = Math.ceil(s.length / LECTURA_TROZO_);
  if (n > LECTURA_TROZOS_MAX_) return { ok: false, error: 'La configuración quedó muy grande: quita una fuente o un tema antes.' };
  var P = PropertiesService.getScriptProperties(), antes = /^trozos:(\d{1,2})$/.exec(String(lecturaProp_('LECTURA_CFG') || '')), o = {};
  if (n <= 1) o.LECTURA_CFG = s;
  else { for (var i = 1; i <= n; i++) o['LECTURA_CFG_' + i] = s.slice((i - 1) * LECTURA_TROZO_, i * LECTURA_TROZO_); o.LECTURA_CFG = 'trozos:' + n; }
  P.setProperties(o);
  for (var k = n <= 1 ? 1 : n + 1; antes && k <= Number(antes[1]); k++) { try { P.deleteProperty('LECTURA_CFG_' + k); } catch (e) {} }   // los trozos que sobran
  return { ok: true };
}
function lecturaNorm_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function lecturaUrlOk_(u) { return typeof u === 'string' && u.length <= 300 && /^https?:\/\/[^\s"'<>\\]+$/i.test(u); }
function lecturaUrlNorm_(u) { return String(u || '').trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, ''); }
/* Un tema por su id o su nombre: exacto o, si no, el único que lo contiene. */
function lecturaTemaDe_(c, q) {
  var n = lecturaNorm_(q); if (!n) return null;
  var ex = c.temas.filter(function (t) { return t.id === n || lecturaNorm_(t.nombre) === n; });
  if (ex.length) return ex[0];
  var par = c.temas.filter(function (t) { var tn = lecturaNorm_(t.nombre); return tn.indexOf(n) >= 0 || (' ' + tn + ' ').indexOf(' ' + n.split(' ')[0] + ' ') >= 0 && n.split(' ')[0].length > 3; });
  return par.length === 1 ? par[0] : null;
}

/* ── Lectura por perfil (#1170 T5, Juan 2-dic-2026: «Lectura: fuentes y temas de su elección» y «La Lectura del principal
   no cambia por el Kindle de familia») ──
   Cada Kindle con perfil de familia (kpfPerfil_ de kindleperfil.js; su pid es el id de su pantalla, «p…») tiene SUS temas
   marcados y SUS fuentes en su propia propiedad: LECTURA_PERFIL_<pid> = { fav: [ids] | null, fuentes: [{ nombre, url, v }] }.
   El principal sigue con LECTURA_CFG y LECTURA_FAVORITOS de siempre (pid «principal»): nada de esto los toca.
   · Su catálogo (lecturaCatalogoDe_): los temas del catálogo de fábrica (LECTURA_DEF_, con las fuentes que tengan; nunca
     los temas propios del principal, que pueden ser del negocio) y, si agregó fuentes, su tema «Mis fuentes» (id
     mf-<pid>, LECTURA_PROPIO_). Sus marcados, solo de ahí y hasta LECTURA_MAX_ACTIVOS_; sin elegir, los de fábrica de
     familia (LECTURA_FAV_FAMILIA_DEF_: Crianza y estoicismo, Vida y bienestar, Ciencia y España, nómadas digitales y Nueva
     Zelanda); en cuanto elige, los suyos.
   · UN armado por semana con la UNIÓN de los marcados de todos (lecturaArmadoTemas_): un tema compartido se arma una vez
     (su costo no se repite). La edición guarda quién marcó qué (doc.perfiles = { pid: [ids] }) y cada Kindle ve solo lo
     suyo (lecturaVista_): índice, temas, mapa sin internet, EPUB, fotos y búsqueda, con sus temas numerados 0…n-1 (el
     Kindle no cambia). Una edición de antes de los perfiles era toda del principal; un perfil que no estaba al armarla ve
     los temas que marca ahora.
   · Se eligen en el Kindle (Mis temas: kxAccion_ con el perfil de esa llave) o desde el celular (kindlebienvenida.js). */
var LECTURA_PRINCIPAL_ = 'principal', LECTURA_PID_RX_ = /^p[0-9a-z]{3,15}$/, LECTURA_PROPIO_ = 'mf-';
/* El pid de un perfil (kpfPerfil_ o el texto): «principal» o el id de la pantalla de familia. Lo raro = principal. */
function lecturaPid_(x) { x = x && typeof x === 'object' ? x.lectura : x; return LECTURA_PID_RX_.test(String(x || '')) ? String(x) : LECTURA_PRINCIPAL_; }

/* ── El idioma de la Lectura de cada Kindle (Juan, 9-dic-2026: «que el idioma del tablero para el Kindle de Christine sea
   en inglés», specs/2026-12-09-kindle-ingles T4) ──
   · lecturaIdioma_(pid o pf) es el ÚNICO lugar que lo decide: el idioma de la llave de ese Kindle (su pid = el id de su
     pantalla en KINDLE_PANTALLAS; kiIdioma_ de kindleidioma.js). El principal, siempre español (su Lectura no cambia).
   · Un tema que marcó un perfil en inglés se arma APARTE en inglés (lecturaArmadoTemas_): id «<id>~en» (LECTURA_EN_),
     el mismo tema con su nombre en inglés e idioma «en»; el modelo escribe títulos, bajadas y resúmenes en inglés
     (lecturaPrompt_). Si lo marcó también alguien en español, ese tema se arma dos veces (una por idioma); sus feeds se
     bajan una sola vez. La edición guarda en perfiles los ids de cada uno (doc.perfiles.<pid> = ['ciencia~en', …]).
   · Lo que se VE en inglés: los nombres de los temas (lecturaTemaTexto_: el diccionario KI_EN_LECTURA_ de
     kindleidioma_lectura.js), los textos fijos (kiT_), las fechas y el EPUB (lang, xml:lang y dc:language «en»).
   · Lo que queda en su idioma: los artículos completos («Leer completo», el texto del artículo tal cual) y, sin el
     modelo, el título y la entradilla del feed. Una edición armada antes de pasar a inglés queda como se armó (sus temas
     en español con los nombres traducidos); la del sábado siguiente ya sale en inglés. */
var LECTURA_EN_ = '~en';
function lecturaIdioma_(x) {
  var pid = lecturaPid_(x);
  if (pid === LECTURA_PRINCIPAL_ || typeof kpPantallas_ !== 'function' || typeof kiIdioma_ !== 'function') return 'es';
  var d = null; try { d = kpPantallas_().filter(function (p) { return p && p.id === pid; })[0]; } catch (e) { d = null; }
  return d ? kiIdioma_(d) : 'es';
}
/* El id del tema de catálogo de una variante en inglés («ciencia~en» → «ciencia»). */
function lecturaBaseId_(id) { id = String(id == null ? '' : id); return id.slice(-LECTURA_EN_.length) === LECTURA_EN_ ? id.slice(0, -LECTURA_EN_.length) : id; }
/* El nombre o la línea de un tema en ese idioma. En inglés: su traducción; si el principal le cambió el nombre (no está
   en el diccionario), la del nombre de fábrica de ese tema; si tampoco, como está. */
function lecturaTemaTexto_(t, campo, idioma) {
  var s = String((t && t[campo]) || '');
  if (idioma !== 'en' || !s) return s;
  var en = kiT_('en', s);
  if (en !== s) return en;
  var fab = lecturaCatalogoIds_()[lecturaBaseId_(t.id)], f = fab ? String(fab[campo] || '') : '';
  return f && kiT_('en', f) !== f ? kiT_('en', f) : s;
}
/* La variante en inglés de un tema (para un perfil en inglés). */
function lecturaTemaEn_(t) {
  return Object.assign({}, t, { id: lecturaBaseId_(t.id) + LECTURA_EN_, base: lecturaBaseId_(t.id), idioma: 'en', nombre: lecturaTemaTexto_(t, 'nombre', 'en'), linea: lecturaTemaTexto_(t, 'linea', 'en') });
}
function lecturaPerfilLeer_(pid) {
  var o = null; try { o = JSON.parse(lecturaProp_('LECTURA_PERFIL_' + pid) || 'null'); } catch (e) { o = null; }
  o = o && typeof o === 'object' ? o : {};
  return { fav: Array.isArray(o.fav) ? o.fav.filter(function (x) { return typeof x === 'string'; }) : null,
    fuentes: (Array.isArray(o.fuentes) ? o.fuentes : []).filter(function (f) { return f && lecturaUrlOk_(f.url); }).slice(0, LECTURA_MAX_FUENTES_)
      .map(function (f) { var g = { nombre: lecturaTexto_(f.nombre).slice(0, 80) || 'Fuente', url: f.url }; if (f.v) g.v = 1; return g; }) };
}
function lecturaPerfilGuardar_(pid, o) { PropertiesService.getScriptProperties().setProperty('LECTURA_PERFIL_' + pid, JSON.stringify({ fav: o.fav || null, fuentes: o.fuentes || [] })); }
/* «Mis fuentes» de un perfil de familia (o null si no agregó ninguna): un tema más, solo suyo. */
function lecturaPropio_(pid, o) {
  o = o || lecturaPerfilLeer_(pid);
  if (!o.fuentes.length) return null;
  return { id: LECTURA_PROPIO_ + pid, nombre: 'Mis fuentes', linea: 'Las fuentes que agregaste tú', propio: pid, fuentes: o.fuentes.slice(),
    enfoque: 'lo mejor de la semana en estas fuentes que eligió quien lee: lo que vale la pena leer y por qué importa; sin deportes, farándula ni escándalos' };
}
/* Los temas que un perfil puede marcar, en orden (la máscara de Mis temas cuenta sobre esta lista). */
function lecturaCatalogoDe_(c, pid) {
  c = c || lecturaCfg_(); pid = lecturaPid_(pid);
  if (pid === LECTURA_PRINCIPAL_) return c.temas;
  var cat = lecturaCatalogoIds_(), p = lecturaPropio_(pid), l = c.temas.filter(function (t) { return cat[t.id]; });
  return p ? l.concat([p]) : l;
}
/* Los perfiles de familia vivos (pantallas no revocadas; el tipo lo dice kpfPerfil_). */
function lecturaPerfilesVivos_() {
  if (typeof kpPantallas_ !== 'function' || typeof kpfPerfil_ !== 'function') return [];
  var l = [];
  kpPantallas_().forEach(function (d) { if (!d || d.revocado) return; var pf = kpfPerfil_(d); if (pf.tipo !== 'principal' && LECTURA_PID_RX_.test(String(pf.lectura)) && l.indexOf(pf.lectura) < 0) l.push(pf.lectura); });
  return l;
}
/* Una fuente propia de un perfil de familia (la configuración en el celular): { url, nombre, quitar }. Se prueba antes de
   guardarla (lecturaProbar_, como lectura_fuente); la primera deja «Mis fuentes» marcado si queda lugar. */
function lecturaPerfilFuente_(pid, b) {
  pid = lecturaPid_(pid); b = b || {};
  if (pid === LECTURA_PRINCIPAL_) return { ok: false, error: 'Las fuentes del administrador principal se cambian con Alma.' };
  var o = lecturaPerfilLeer_(pid), url = String(b.url || '').trim(), id = LECTURA_PROPIO_ + pid;
  if (b.quitar) {
    var antes = o.fuentes.length;
    o.fuentes = o.fuentes.filter(function (f) { return lecturaUrlNorm_(f.url) !== lecturaUrlNorm_(url); });
    if (o.fuentes.length === antes) return { ok: false, error: 'No encontré esa fuente.' };
    if (!o.fuentes.length && o.fav) o.fav = o.fav.filter(function (x) { return x !== id; });
    lecturaPerfilGuardar_(pid, o);
    return { ok: true, quitada: true, fuentes: o.fuentes };
  }
  if (!/^https?:\/\//i.test(url) && /^[^\s\/:@]+\.[a-z]{2,}(\/\S*)?$/i.test(url)) url = 'https://' + url;   // «blog.com» sin https://
  if (!lecturaUrlOk_(url)) return { ok: false, error: 'Escribe la dirección del sitio o de su RSS (por ejemplo, https://blog.com).' };
  if (o.fuentes.length >= LECTURA_MAX_FUENTES_) return { ok: false, error: 'Ya tienes ' + LECTURA_MAX_FUENTES_ + ' fuentes: quita una antes.' };
  var ya = function (u) { return o.fuentes.some(function (f) { return lecturaUrlNorm_(f.url) === lecturaUrlNorm_(u); }); };
  if (ya(url)) return { ok: true, ya_estaba: true, fuentes: o.fuentes };
  var p = lecturaProbar_(url);
  if (!p.ok) return { ok: false, error: p.error };
  if (ya(p.url)) return { ok: true, ya_estaba: true, fuentes: o.fuentes };
  var nombre = lecturaTexto_(b.nombre).slice(0, 80) || String(p.canal || '').slice(0, 80) || (/^https?:\/\/(?:www\.)?([^\/]+)/i.exec(p.url) || [])[1] || 'Fuente';
  o.fuentes.push({ nombre: nombre, url: p.url, v: 1 });
  var fav = o.fav && o.fav.length ? o.fav : LECTURA_FAV_FAMILIA_DEF_.slice(), marcado = fav.indexOf(id) >= 0;   // sin elegir: sus marcados de fábrica y la fuente nueva
  if (!marcado && fav.length < LECTURA_MAX_ACTIVOS_) { o.fav = fav.concat([id]); marcado = true; }
  lecturaPerfilGuardar_(pid, o);
  return { ok: true, agregada: nombre, url: p.url, piezas_en_el_feed: p.items || 0, recientes: p.recientes || 0, marcado: marcado, fuentes: o.fuentes };
}

/* ── Mis temas (Ronda 10): los temas MARCADOS son los únicos que entran en la Lectura del sábado ──
   LECTURA_FAVORITOS = [ids] (JSON). Sin ella: LECTURA_FAV_DEF_ y los temas propios (los que no son del catálogo). Siempre
   en el orden del catálogo, solo ids que existen y hasta LECTURA_MAX_ACTIVOS_. Se cambian desde el Kindle («Mis temas ›»
   del índice: kxAccion_ lectura_temas), con Alma (lectura_ajustar, favoritos) o con el robot (lectura_temas_favoritos).
   pid (#1170 T5): los de un perfil de familia salen de LECTURA_PERFIL_<pid> (arriba); sin pid, los del principal. */
function lecturaFavoritos_(c, pid) {
  c = c || lecturaCfg_(); pid = lecturaPid_(pid);
  if (pid !== LECTURA_PRINCIPAL_) {
    var gp = lecturaPerfilLeer_(pid).fav;
    if (!gp || !gp.length) gp = LECTURA_FAV_FAMILIA_DEF_;   // todavía no eligió: los de fábrica de familia
    return lecturaCatalogoDe_(c, pid).filter(function (t) { return gp.indexOf(t.id) >= 0; }).map(function (t) { return t.id; }).slice(0, LECTURA_MAX_ACTIVOS_);
  }
  var g = null; try { g = JSON.parse(lecturaProp_('LECTURA_FAVORITOS') || 'null'); } catch (e) { g = null; }
  var cat = lecturaCatalogoIds_(), base = Array.isArray(g) ? g : LECTURA_FAV_DEF_.concat(c.temas.filter(function (t) { return !cat[t.id]; }).map(function (t) { return t.id; }));
  var l = c.temas.filter(function (t) { return base.indexOf(t.id) >= 0; }).map(function (t) { return t.id; }).slice(0, LECTURA_MAX_ACTIVOS_);
  if (!l.length) l = c.temas.filter(function (t) { return LECTURA_FAV_DEF_.indexOf(t.id) >= 0; }).map(function (t) { return t.id; }).slice(0, LECTURA_MAX_ACTIVOS_);
  return l;
}
/* Los temas que entran el sábado para ese perfil (los marcados, en el orden de su catálogo). */
function lecturaActivos_(c, pid) { c = c || lecturaCfg_(); var f = lecturaFavoritos_(c, pid); return lecturaCatalogoDe_(c, pid).filter(function (t) { return f.indexOf(t.id) >= 0; }); }
/* Guarda los marcados de un perfil (sin pid, el principal): ids de su catálogo, sin repetir, de 1 a LECTURA_MAX_ACTIVOS_.
   Los de un perfil de familia van a SU propiedad: la Lectura del principal no cambia. */
function lecturaFavoritosPoner_(ids, c, pid) {
  c = c || lecturaCfg_(); pid = lecturaPid_(pid);
  var lista = lecturaCatalogoDe_(c, pid), l = [];
  (ids || []).forEach(function (id) { if (lista.some(function (t) { return t.id === id; }) && l.indexOf(id) < 0) l.push(id); });
  if (!l.length) return { ok: false, error: 'Marca al menos un tema.' };
  if (l.length > LECTURA_MAX_ACTIVOS_) return { ok: false, error: 'Son ' + l.length + ' temas: el máximo es ' + LECTURA_MAX_ACTIVOS_ + ' por semana (cada tema es un resumen más del modelo). Desmarca alguno.' };
  l = lista.filter(function (t) { return l.indexOf(t.id) >= 0; }).map(function (t) { return t.id; });
  if (pid === LECTURA_PRINCIPAL_) PropertiesService.getScriptProperties().setProperty('LECTURA_FAVORITOS', JSON.stringify(l));
  else { var o = lecturaPerfilLeer_(pid); o.fav = l; lecturaPerfilGuardar_(pid, o); }
  return { ok: true, favoritos: lista.filter(function (t) { return l.indexOf(t.id) >= 0; }).map(function (t) { return t.nombre; }), max: LECTURA_MAX_ACTIVOS_ };
}
/* Lo que dicen Alma o el robot: «política, trading» (reemplaza la lista) o «+ciencia, -crianza» (suma o quita). */
function lecturaFavoritosCambiar_(entrada) {
  var c = lecturaCfg_(), items = (Array.isArray(entrada) ? entrada : String(entrada == null ? '' : entrada).split(/[,;\n]/)).map(function (x) { return String(x || '').trim(); }).filter(Boolean);
  if (!items.length) return { ok: false, error: 'Faltan los temas.' };
  var cambia = items.every(function (x) { return /^[+-]/.test(x); }), l = cambia ? lecturaFavoritos_(c).slice() : [], no = [];
  items.forEach(function (x) {
    var quita = /^-/.test(x), t = lecturaTemaDe_(c, x.replace(/^[+-]\s*/, ''));
    if (!t) { no.push(x.replace(/^[+-]\s*/, '')); return; }
    if (quita) l = l.filter(function (id) { return id !== t.id; }); else if (l.indexOf(t.id) < 0) l.push(t.id);
  });
  if (no.length) return { ok: false, error: 'No encontré ' + no.map(function (x) { return '«' + x + '»'; }).join(', ') + '.', temas: c.temas.map(function (t) { return t.nombre; }) };
  return lecturaFavoritosPoner_(l, c);
}
/* La máscara del Kindle (hexadecimal: el bit i = el tema i del catálogo de ese perfil) → sus marcados. */
function lecturaFavoritosMascara_(hex, pid) {
  if (!/^[0-9a-f]{1,5}$/.test(String(hex || ''))) return { ok: false, error: 'No se pudo: vuelve a abrir Mis temas.' };
  var c = lecturaCfg_(), lista = lecturaCatalogoDe_(c, pid), m = parseInt(hex, 16);
  if (m >= Math.pow(2, lista.length)) return { ok: false, error: 'Los temas cambiaron: vuelve a abrir Mis temas.' };
  return lecturaFavoritosPoner_(lista.filter(function (t, i) { return m & (1 << i); }).map(function (t) { return t.id; }), c, pid);
}
function lecturaCfgVer_() {
  var c = lecturaCfg_(), fav = lecturaFavoritos_(c), u = null; try { u = JSON.parse(lecturaProp_('LECTURA_ULTIMA') || 'null'); } catch (e) {}
  var yo = ''; try { yo = Session.getEffectiveUser().getEmail(); } catch (e) {}
  var act = false; try { act = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'lecturaSemanal'; }); } catch (e) {}
  return { ok: true, propia: !!lecturaProp_('LECTURA_CFG'), max_marcados: LECTURA_MAX_ACTIVOS_, favoritos: fav,
    temas: c.temas.map(function (t) { return { id: t.id, nombre: t.nombre, linea: t.linea || '', marcado: fav.indexOf(t.id) >= 0, enfoque: t.enfoque || '', piezas: t.piezas || LECTURA_PIEZAS_, fuentes: t.fuentes.map(function (f) { return { nombre: f.nombre, url: f.url, verificado: !!f.v }; }) }; }),
    kindle_email: lecturaKindle_() !== '', remitente: yo, activador: act, apagada: lecturaProp_('LECTURA_ACTIVA') === '0', ultima: u,
    correo: lecturaCorreo_(), correo_explica: 'LECTURA_CORREO = si manda también el .html a Amazon (Send-to-Kindle); sin ella, la Lectura llega solo al tablero y a KOReader (EPUB).',
    para_el_kindle: lecturaDocInfo_(), perfiles: lecturaPerfilesVer_(c) };
}
/* Los perfiles de familia (#1170 T5), para el robot: cuántos temas marcó cada uno y cuántas fuentes propias tiene. */
function lecturaPerfilesVer_(c) {
  return lecturaPerfilesVivos_().map(function (pid) { var o = lecturaPerfilLeer_(pid); return { perfil: pid, idioma: lecturaIdioma_(pid), marcados: lecturaFavoritos_(c, pid), fuentes_propias: o.fuentes.length }; });
}
/* El correo a Amazon: apagado salvo LECTURA_CORREO = si (Juan, 29-nov-2026, opción A: la Lectura va directo al Kindle).
   Decisión 005 (docs/decisiones/005-lectura-sin-correo-amazon.md). */
function lecturaCorreo_() { return /^(si|sí|1|true)$/i.test(String(lecturaProp_('LECTURA_CORREO') || '').trim()); }
function lecturaKindle_() { var k = String(lecturaProp_('KINDLE_EMAIL') || '').trim(); return /^[^\s@]+@(kindle\.com|free\.kindle\.com|kindle\.cn)$/i.test(k) ? k : ''; }

/* ── Texto limpio (Juan, 30-nov-2026: en el Kindle salía «<p><strong>Release:</strong> <a href=…>» de Simon Willison) ──
   Decodifica las entidades y quita las etiquetas EN BUCLE hasta que no quede ninguna: así caen también las que vienen
   escapadas (&lt;p&gt;) o escapadas dos veces (&amp;lt;p&amp;gt;), los CDATA, los comentarios, scripts, estilos y
   <div style>. parrafos = true conserva los párrafos (separados por una línea en blanco; cada <li> con «· »); si no,
   todo en una línea. Lo usan el armado, el tablero (kmLecturaTexto_), el EPUB y la búsqueda: nunca queda HTML. */
var LECTURA_ENT_ = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '’', rdquo: '”', ldquo: '“',
  laquo: '«', raquo: '»', middot: '·', bull: '·', copy: '©', reg: '®', trade: '™', euro: '€', pound: '£', deg: '°', times: '×', iexcl: '¡', iquest: '¿', ordm: 'º', ordf: 'ª',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', Uuml: 'Ü',
  ccedil: 'ç', agrave: 'à', egrave: 'è', ouml: 'ö', auml: 'ä', thinsp: ' ', ensp: ' ', emsp: ' ', hairsp: ' ', zwj: '', zwnj: '', shy: '', lrm: '', rlm: '' };
function lecturaEntidades_(s) {
  return s.replace(/&(#[xX][0-9a-fA-F]{1,6}|#\d{1,7}|[A-Za-z][A-Za-z0-9]{1,8});/g, function (m, e) {
    if (e.charAt(0) === '#') { var n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)); return n > 8 && n < 0x110000 && !(n >= 0xD800 && n <= 0xDFFF) ? String.fromCodePoint(n) : ' '; }
    var v = LECTURA_ENT_[e]; if (v === undefined) v = LECTURA_ENT_[e.toLowerCase()];
    return v === undefined ? m : v;
  });
}
var LECTURA_BLOQUES_RX_ = /<\/?(p|div|h[1-6]|blockquote|section|article|header|footer|aside|figure|figcaption|ul|ol|li|tr|table|tbody|thead|pre|hr|dd|dt|dl|main|nav|center)\b[^<>]*>/gi;
function lecturaLimpio_(s, parrafos) {
  s = String(s == null ? '' : s);
  for (var k = 0; k < 6; k++) {
    var antes = s;
    s = s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<![A-Za-z][^<>]*>|<\?[^<>]*\?>/g, ' ')
      .replace(/<(script|style|noscript|svg|iframe|template|object|head|select|button|math|title)\b[^<>]*>[\s\S]*?<\/\1\s*>/gi, ' ');
    if (parrafos) s = s.replace(/<li\b[^<>]*>/gi, '\n\n· ').replace(/<br\s*\/?>/gi, '\n\n').replace(LECTURA_BLOQUES_RX_, '\n\n');
    s = s.replace(/<br\s*\/?>/gi, ' ').replace(LECTURA_BLOQUES_RX_, ' ').replace(/<\/?(td|th|img|input)\b[^<>]*>/gi, ' ').replace(/<\/?[A-Za-z][A-Za-z0-9:-]*(?:\s[^<>]*)?\/?>/g, '');
    s = lecturaEntidades_(s);
    if (s === antes) break;
  }
  s = s.replace(/<\/?[A-Za-z][A-Za-z0-9:-]*(?:\s[^<>]*)?\/?>/g, '').replace(/[​-‍⁠﻿­]/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ');
  if (!parrafos) return s.replace(/\s+/g, ' ').trim();
  return s.replace(/\r/g, '').split(/\n[ \t ]*\n/).map(function (p) { return p.replace(/\s+/g, ' ').trim(); }).filter(function (p) { return p && p !== '·'; }).join('\n\n');
}

/* ── Leer un feed (RSS 2.0, RSS 1.0 o Atom) sin XmlService: la misma lectura en el Hub y en la prueba ── */
function lecturaTexto_(s) { return lecturaLimpio_(s, false); }
function lecturaEtiqueta_(b, nombres) {
  for (var i = 0; i < nombres.length; i++) {
    var m = new RegExp('<' + nombres[i] + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + nombres[i] + '>', 'i').exec(b);
    if (m && m[1].trim()) return m[1];
  }
  return '';
}
function lecturaEnlace_(b) {
  var links = b.match(/<link\b[^>]*>/gi) || [];
  for (var i = 0; i < links.length; i++) {
    var href = (/\bhref\s*=\s*["']([^"']+)["']/i.exec(links[i]) || [])[1], rel = (/\brel\s*=\s*["']([^"']+)["']/i.exec(links[i]) || [])[1] || 'alternate';
    if (href && rel === 'alternate') return lecturaTexto_(href);
  }
  var t = lecturaTexto_(lecturaEtiqueta_(b, ['link']));
  if (lecturaUrlOk_(t)) return t;
  var g = lecturaTexto_(lecturaEtiqueta_(b, ['guid']));
  return lecturaUrlOk_(g) ? g : '';
}
function lecturaParsear_(xml, fuente) {
  xml = String(xml || '');
  var bloques = xml.match(/<item\b[\s\S]*?<\/item>/gi) || xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  return bloques.map(function (b) {
    var f = Date.parse(lecturaTexto_(lecturaEtiqueta_(b, ['pubDate', 'dc:date', 'published', 'updated', 'a10:updated']))), enlace = lecturaEnlace_(b);
    var titulo = lecturaTexto_(lecturaEtiqueta_(b, ['title'])).slice(0, 220), vid = (/<yt:videoId>\s*([\w-]{6,20})\s*<\/yt:videoId>/i.exec(b) || [])[1] || '';
    if (vid || LECTURA_YT_RX_.test(enlace)) return lecturaVideo_(b, titulo, enlace, f, fuente, vid);
    /* html: el cuerpo más largo que trae el feed (content:encoded, content, description o summary), crudo: si es el
       artículo entero, lecturaCompletos_ lo usa sin bajar la página. */
    var html = ['content:encoded', 'content', 'description', 'summary'].map(function (n) { return lecturaEtiqueta_(b, [n]); }).sort(function (a, c) { return c.length - a.length; })[0];
    return { titulo: titulo, enlace: enlace, fecha: isFinite(f) ? f : 0,
      texto: lecturaTexto_(lecturaEtiqueta_(b, ['description', 'summary', 'content:encoded', 'content'])).slice(0, 700), fuente: fuente || '', foto: lecturaFotoDe_(b, enlace), html: html.slice(0, 400000) };
  }).filter(function (x) { return x.titulo && lecturaUrlOk_(x.enlace); });
}
/* Un video de YouTube (Ronda 10: TMA, Jordan Peterson, The Belonging Co): no tiene texto. Lo que lleva: el título, la
   DESCRIPCIÓN del video (media:description; sus saltos de renglón son párrafos) como entradilla y como texto completo
   (lecturaCompletos_: empieza con «Video en YouTube», sin enlace) y la miniatura como foto (la grande, maxresdefault; si
   no existe, hqdefault en lecturaFotos_). Nunca se baja el video, sus subtítulos ni su página. */
var LECTURA_YT_RX_ = /^https?:\/\/((www|m)\.)?(youtube\.com\/(watch|shorts\/|live\/)|youtu\.be\/)/i, LECTURA_VIDEO_MIN_ = 80;
function lecturaVideo_(b, titulo, enlace, f, fuente, vid) {
  var d = lecturaEtiqueta_(b, ['media:description', 'description', 'summary', 'content']).replace(/\r/g, '');
  vid = vid || (/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/live\/)([\w-]{6,20})/.exec(enlace) || [])[1] || '';
  var mini = vid ? 'https://i.ytimg.com/vi/' + vid + '/' : '';
  return { titulo: titulo, enlace: enlace, fecha: isFinite(f) ? f : 0, video: true, texto: lecturaTexto_(d).slice(0, 700), fuente: fuente || '',
    foto: mini ? mini + 'maxresdefault.jpg' : lecturaFotoDe_(b, enlace), fotoAlt: mini ? mini + 'hqdefault.jpg' : '', html: d.slice(0, 20000) };
}
/* El texto completo de un video: «Video en YouTube · <canal>.» y su descripción por párrafos (sin direcciones sueltas ni
   «suscríbete»), o '' si la descripción es muy corta. */
function lecturaVideoTexto_(p) {
  var ps = lecturaFiltrar_(lecturaLimpio_(String(p.html || '').replace(/\n/g, '<br>'), true).split('\n\n').filter(Boolean)), tx = lecturaJuntar_(ps);
  return tx.length >= LECTURA_VIDEO_MIN_ ? 'Video en YouTube · ' + (p.fuente || 'su canal') + '. Lo que dice su descripción:\n\n' + tx : '';
}
/* Notas de versión y piezas de puro código (Juan, 30-nov-2026: «noticias en formato HTML, extrañas, no tan relevantes»):
   regla general, para todos los temas. «datasette-charts-pie 0.1a0», «Release: …», changelogs o un texto lleno de
   llaves, punto y coma y flechas no llegan ni al modelo. */
function lecturaEsRuido_(x) {
  var t = String(x && x.titulo || '').trim(), d = String(x && x.texto || '');
  if (/^(release|releases|released|changelog|release notes|notas de (la )?versi[oó]n)\b/i.test(t) || /^release\s*:/i.test(d) || /\b(changelog|release notes)\b/i.test(t)) return true;
  if (/^[\w.\/@-]+\s+v?\d+(\.\d+)+[a-z]*\d*$/i.test(t)) return true;   // «paquete 0.1a0»
  if (x && x.video) return /youtube\.com\/shorts\//i.test(String(x.enlace || '')) || /#shorts\b/i.test(t);   // un video: fuera los Shorts (un minuto, sin nada que leer); su descripción no es código
  var cod = (d.match(/[{};`$]|=>|\(\)|==|<\/|\/>/g) || []).length;
  return d.length >= 200 && cod / d.length > 0.04;
}
/* Las candidatas de un tema: lo de cada fuente por turnos (la más nueva de cada una, luego la segunda…), para que una
   fuente diaria no tape a una semanal; sin repetidas. Al final, lo más nuevo primero. */
function lecturaMezclar_(listas, max) {
  var out = [], vistos = {}, ronda = 0, quedan = true;
  while (out.length < max && quedan) {
    quedan = false;
    listas.forEach(function (l) {
      var x = l[ronda]; if (!x) return;
      quedan = true;
      var k = lecturaUrlNorm_(x.enlace);
      if (vistos[k] || out.length >= max) return;
      vistos[k] = 1; out.push(x);
    });
    ronda++;
  }
  return out.sort(function (a, b) { return b.fecha - a.fecha; });
}
function lecturaEsFeed_(txt) { return /<(rss|feed|rdf:RDF)\b/i.test(String(txt || '').slice(0, 4000)); }

/* ── La foto de una pieza (Ronda 8 · Revista) ──
   Del feed: media:content o media:thumbnail de imagen, un enclosure image/* o la primera <img> de content:encoded o
   description (la grande antes que la miniatura). Solo direcciones http(s) sin espacios; nada de GIF, SVG, píxeles de
   seguimiento, avatares ni emojis. Si el feed no trae, lecturaFotos_ busca og:image en la página de la pieza elegida. */
function lecturaAttr_(tag, n) { var m = new RegExp('\\s' + n + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i').exec(tag); return m ? lecturaTexto_(m[1] !== undefined ? m[1] : m[2]) : ''; }
function lecturaAbsoluta_(u, base) {
  u = String(u || '').trim();
  if (/^\/\//.test(u)) u = 'https:' + u;
  else if (u.charAt(0) === '/' && !/^\/\//.test(u)) { var o = /^(https?:\/\/[^\/?#]+)/i.exec(base || ''); u = o ? o[1] + u : ''; }
  return u;
}
function lecturaFotoOk_(u) {
  return lecturaUrlOk_(u) && !/^https?:\/\/[^\/]*@/i.test(u) && !/\.(gif|svg|ico)(\?|#|$)/i.test(u)
    && !/(pixel|spacer|blank\.|gravatar\.com|feedburner|feedblitz|doubleclick|\/emoji\/|wp-includes\/images)/i.test(u) && !/(^|[\/_.-])(logo|avatar|icon)s?([\/_.-]|$)/i.test(u.replace(/^https?:\/\/[^\/]+/i, ''));
}
function lecturaFotoDe_(b, enlace) {
  var cands = [];
  (String(b).match(/<media:(?:content|thumbnail)\b[^>]*>/gi) || []).forEach(function (t) {
    var mini = /^<media:thumbnail/i.test(t), medio = lecturaAttr_(t, 'medium'), tipo = lecturaAttr_(t, 'type');
    if (!mini && (medio && medio !== 'image' || tipo && !/^image\//i.test(tipo))) return;
    cands.push({ u: lecturaAttr_(t, 'url'), w: Number(lecturaAttr_(t, 'width')) || 0, orden: mini ? 3 : 0 });
  });
  (String(b).match(/<enclosure\b[^>]*>/gi) || []).forEach(function (t) { if (/^image\//i.test(lecturaAttr_(t, 'type'))) cands.push({ u: lecturaAttr_(t, 'url'), w: 0, orden: 1 }); });
  var cuerpo = lecturaEtiqueta_(b, ['content:encoded', 'description', 'content', 'summary']).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'");
  (cuerpo.match(/<img\b[^>]*>/gi) || []).slice(0, 4).forEach(function (t) {
    var w = Number(lecturaAttr_(t, 'width')) || 0, h = Number(lecturaAttr_(t, 'height')) || 0;
    if (w && w < 150 || h && h < 100) return;
    cands.push({ u: lecturaAttr_(t, 'src') || lecturaAttr_(t, 'data-src'), w: w, orden: 2 });
  });
  cands.sort(function (a, c) { return a.orden - c.orden || c.w - a.w; });
  for (var i = 0; i < cands.length; i++) { var u = lecturaAbsoluta_(cands[i].u, enlace); if (lecturaFotoOk_(u)) return u; }
  return '';
}
/* og:image (o twitter:image) de la página de una pieza. */
function lecturaOgImagen_(html, enlace) {
  var metas = String(html || '').slice(0, 200000).match(/<meta\b[^>]*>/gi) || [];
  for (var k = 0; k < 2; k++) {
    for (var i = 0; i < metas.length; i++) {
      var prop = (lecturaAttr_(metas[i], 'property') || lecturaAttr_(metas[i], 'name')).toLowerCase();
      if (prop === ['og:image', 'twitter:image'][k] || k === 0 && prop === 'og:image:url' || k === 1 && prop === 'twitter:image:src') {
        var u = lecturaAbsoluta_(lecturaAttr_(metas[i], 'content'), enlace);
        if (lecturaFotoOk_(u)) return u;
      }
    }
  }
  return '';
}
/* Ancho y alto de un JPEG o PNG por sus primeros bytes (0 a 255 o con signo, como los da Apps Script), o null. */
function lecturaMedidas_(b) {
  if (!b || b.length < 24) return null;
  var u = function (i) { return b[i] & 255; };
  if (u(0) === 0x89 && u(1) === 0x50 && u(2) === 0x4E && u(3) === 0x47) return { tipo: 'png', w: u(16) * 16777216 + u(17) * 65536 + u(18) * 256 + u(19), h: u(20) * 16777216 + u(21) * 65536 + u(22) * 256 + u(23) };
  if (u(0) !== 0xFF || u(1) !== 0xD8) return null;
  var p = 2;
  while (p + 9 < b.length) {
    if (u(p) !== 0xFF) { p++; continue; }
    var m = u(p + 1);
    if (m === 0xD8 || m === 0x01 || m >= 0xD0 && m <= 0xD7 || m === 0xFF) { p += m === 0xFF ? 1 : 2; continue; }
    var largo = u(p + 2) * 256 + u(p + 3);
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { tipo: 'jpeg', h: u(p + 5) * 256 + u(p + 6), w: u(p + 7) * 256 + u(p + 8) };
    if (largo < 2) return null;
    p += 2 + largo;
  }
  return null;
}
var LECTURA_FOTO_MAX_ = 3000000;   // el Worker no deja pasar fotos más grandes (el Kindle las decodifica)
/* La respuesta de una foto: JPEG o PNG, de 1,5 KB a 3 MB, de 400 px o más de lado mayor y no más alargada que 3:1. */
function lecturaFotoInfo_(r) {
  try {
    var code = r.getResponseCode(); if (code !== 200 && code !== 206) return null;
    var h = {}, hs = r.getHeaders ? r.getHeaders() : {}; Object.keys(hs || {}).forEach(function (k) { h[k.toLowerCase()] = String(hs[k]); });
    var b = r.getContent(), total = code === 206 ? Number((/\/(\d+)\s*$/.exec(h['content-range'] || '') || [])[1]) || 0 : b.length;
    if (code === 200 && b.length < 1500 || total > LECTURA_FOTO_MAX_) return null;
    var m = lecturaMedidas_(b);
    if (!m || Math.max(m.w, m.h) < 400 || Math.min(m.w, m.h) < 200 || m.w / m.h > 3 || m.h / m.w > 3) return null;
    return m;
  } catch (e) { return null; }
}
/* A cada pieza elegida le busca y revisa su foto: la del feed y, si no sirve, og:image de su página. Deja foto (dirección),
   fw y fh (su tamaño) o nada. Tres tandas de descargas a lo mucho; nunca lanza. Devuelve cuántas quedaron con foto. */
function lecturaFotos_(temas) {
  var piezas = []; (temas || []).forEach(function (t) { (t.piezas || []).forEach(function (p) { if (!p.interno) piezas.push(p); }); });   // Nuestra semana: sin fotos
  piezas = piezas.slice(0, LECTURA_PIEZAS_MAX_);
  var probar = function (lista) {   // [{ p, u }] → anota la primera que sirve
    if (!lista.length) return;
    var rs = null; try { rs = ufAll_(lista.map(function (x) { return { url: x.u, muteHttpExceptions: true, followRedirects: true, headers: { Accept: 'image/jpeg,image/png;q=0.9,*/*;q=0.1', Range: 'bytes=0-65535' } }; })); } catch (e) { rs = null; }
    lista.forEach(function (x, i) { var m = rs && rs[i] ? lecturaFotoInfo_(rs[i]) : null; if (m && !x.p.fw) { x.p.foto = x.u; x.p.fw = m.w; x.p.fh = m.h; } });
  };
  piezas.forEach(function (p) { p.foto0 = lecturaFotoOk_(p.foto) ? p.foto : ''; delete p.foto; delete p.fw; delete p.fh; });
  probar(piezas.filter(function (p) { return p.foto0; }).map(function (p) { return { p: p, u: p.foto0 }; }));
  var sin = piezas.filter(function (p) { return !p.fw && lecturaUrlOk_(p.enlace); }), og = [];
  sin.forEach(function (p) { if (p.video && lecturaFotoOk_(p.fotoAlt) && p.fotoAlt !== p.foto0) og.push({ p: p, u: p.fotoAlt }); });   // un video sin miniatura grande: la mediana; su página no se baja
  sin = sin.filter(function (p) { return !p.video; });
  if (sin.length) {
    var traer = sin.filter(function (p) { return typeof p.pagina0 !== 'string'; });   // la página que ya bajó lecturaCompletos_ no se baja otra vez
    var rs = null; try { rs = traer.length ? ufAll_(traer.map(function (p) { return { url: p.enlace, muteHttpExceptions: true, followRedirects: true, headers: { Accept: 'text/html' } }; })) : []; } catch (e) { rs = null; }
    traer.forEach(function (p, i) { try { var r = rs && rs[i]; p.pagina0 = r && r.getResponseCode() === 200 ? r.getContentText().slice(0, 200000) : ''; } catch (e) { p.pagina0 = ''; } });
    sin.forEach(function (p) { try { var u = p.pagina0 ? lecturaOgImagen_(p.pagina0, p.enlace) : ''; if (u && u !== p.foto0) og.push({ p: p, u: u }); } catch (e) {} });
  }
  probar(og);
  piezas.forEach(function (p) { delete p.foto0; delete p.pagina0; delete p.fotoAlt; });
  return piezas.filter(function (p) { return p.fw; }).length;
}

/* ── El texto completo de cada pieza (Juan, 30-nov-2026: «al leer completo deberíamos leer, en lugar de un link, el texto
   de los artículos. Todo debería quedar interno») ──
   Para cada pieza elegida: primero el cuerpo que trae el feed (content:encoded o content) si es el artículo entero (1500
   letras o más y sin «Continue reading» ni «[…]» al final); si no, se baja la página de la pieza y se saca el cuerpo
   principal (lecturaCuerpo_: el bloque con más párrafos, sin menús, pies, comentarios, anuncios ni código) y gana el más
   largo de los dos. Tope LECTURA_COMPLETO_MAX_ letras (se corta en un párrafo); en su idioma (no se traduce: el título y
   la bajada ya van en español). Menos de LECTURA_COMPLETO_MIN_ letras = sin texto completo (la pieza lo dice y queda el
   resumen). Nunca lanza; devuelve cuántas piezas quedaron con su texto completo. */
var LECTURA_COMPLETO_MAX_ = 25000, LECTURA_COMPLETO_MIN_ = 500, LECTURA_COMPLETO_FEED_ = 1500;
var LECTURA_BASURA_RX_ = /^(share|shares|compartir|tweet|subscribe|suscr[ií]bete|sign up|log ?in|follow (us|me)|advertisement|publicidad|anuncio|sponsored|patrocinado|related( posts| articles| stories)?|art[ií]culos relacionados|read more|leer m[aá]s|sigue leyendo|continue reading|keep reading|click here|haz clic|copyright|©|all rights reserved|todos los derechos|the post .* appeared first on|this (post|article) (first )?appeared|we use cookies|usamos cookies|cookies?\b|thanks for reading|gracias por leer|leave a (comment|reply)|deja un comentario|comments?\b|comentarios?\b|tags?:|etiquetas:|posted in|filed under|share this|photo:|image:|credit:)/i;
var LECTURA_CORTADO_RX_ = /(\[\s*(…|\.\.\.)\s*\]|read more|continue reading|keep reading|sigue leyendo|leer m[aá]s|seguir leyendo)\s*[»›→.]*\s*$/i;
/* Los párrafos de un trozo de HTML del feed: { ps, cortado } (cortado = termina en «Continue reading», «[…]»…). */
function lecturaParrafosHtml_(html) {
  var ps = lecturaLimpio_(html, true).split('\n\n').filter(Boolean);
  var cortado = ps.slice(-2).some(function (p) { return LECTURA_CORTADO_RX_.test(p); }) || /\bclass\s*=\s*["'][^"']*\bmore-link\b/i.test(String(html || ''));
  return { ps: lecturaFiltrar_(ps), cortado: cortado };
}
/* Fuera lo que no es el artículo: renglones cortos de botones, pies y avisos, direcciones sueltas y repetidos. */
function lecturaFiltrar_(ps) {
  var vistos = {};
  return ps.filter(function (p) {
    if (p.length < 200 && LECTURA_BASURA_RX_.test(p)) return false;
    if (/^(https?:\/\/|www\.)\S+$/i.test(p) || /^[·\s\W]*$/.test(p)) return false;
    var k = p.toLowerCase(); if (vistos[k]) return false; vistos[k] = 1;
    return true;
  });
}
/* Párrafos → texto (separados por una línea en blanco), hasta LECTURA_COMPLETO_MAX_ letras: se corta en un párrafo. */
function lecturaJuntar_(ps) {
  var out = [], n = 0;
  for (var i = 0; i < ps.length; i++) {
    if (n + ps[i].length > LECTURA_COMPLETO_MAX_) { if (!out.length) out.push(ps[i].slice(0, LECTURA_COMPLETO_MAX_ - 1).replace(/\s+\S*$/, '') + '…'); else out.push('[Texto recortado: sigue en la fuente.]'); break; }
    out.push(ps[i]); n += ps[i].length + 2;
  }
  return out.join('\n\n');
}
/* El cuerpo principal de una página (algo como «readability», sin DOM): se quitan scripts, estilos, menús, pies, barras,
   formularios, figuras y código; se juntan los bloques de texto (<p>, <h2>–<h4>, <li>, <blockquote>) que están cerca uno
   del otro y gana el grupo con más texto (el que cae dentro de <article> o del cuerpo marcado, con ventaja); lo que viene
   después de los comentarios no cuenta. Bloques con muchos enlaces (menús, «relacionados») no entran. Texto o ''. */
function lecturaCuerpo_(html) {
  var h = String(html || '').slice(0, 800000), b = /<body\b[^>]*>/i.exec(h);
  if (b) h = h.slice(b.index);
  h = h.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|svg|iframe|template|form|nav|footer|aside|button|select|pre|figure|header)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ');
  var reg = /<[a-z]+\b[^>]*(?:itemprop\s*=\s*["']articleBody["']|class\s*=\s*["'][^"']*\b(?:entry-content|post-content|article-body|article__body|articleBody|story-body|post-body|available-content|body-markup|c-entry-content|article-content|post__content|blog-post|rich-text|prose)\b)[^>]*>/i.exec(h);
  var ini = reg ? reg.index : h.search(/<article\b/i);
  var corte = h.search(/<[a-z]+\b[^>]*\bid\s*=\s*["'](?:comments|disqus_thread|respond|comments-section|comment-section)["']|<[a-z]+\b[^>]*\bclass\s*=\s*["'][^"']*\b(?:comments-area|comment-list|commentlist|comments-section)\b/i);
  if (!/<\/p\s*>/i.test(h) && (h.match(/<p\b/gi) || []).length > 2) h = h.replace(/<p\b([^>]*)>/gi, '</p><p$1>').replace(/<\/body\s*>/i, '</p></body>');   // HTML viejo: <p> sin cerrar
  var rx = /<(p|h[2-4]|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi, m, bloques = [];
  while ((m = rx.exec(h)) && bloques.length < 3000) {
    var inner = m[2], txt = lecturaLimpio_(inner, true); if (!txt) continue;
    var plano = txt.replace(/\s+/g, ' '), enl = 0, tipo = m[1].toLowerCase();
    (inner.match(/<a\b[^>]*>[\s\S]*?<\/a\s*>/gi) || []).forEach(function (a) { enl += lecturaLimpio_(a, false).length; });
    if (enl / Math.max(1, plano.length) > (tipo === 'li' ? 0.3 : 0.5)) continue;
    bloques.push({ i: m.index, f: rx.lastIndex, tipo: tipo, ps: txt.split('\n\n'), n: plano.length });
  }
  if (corte > 0 && corte > ini) {
    var antes = bloques.filter(function (x) { return x.i < corte; });
    if (antes.reduce(function (s, x) { return s + x.n; }, 0) >= LECTURA_COMPLETO_MIN_) bloques = antes;
  }
  var grupos = [], g = null;
  bloques.forEach(function (x) {
    if (!g || x.i - g.f > 6000) { g = { f: x.f, bl: [], pts: 0, dentro: ini >= 0 && x.i >= ini }; grupos.push(g); }
    g.bl.push(x); g.f = x.f;
    if (x.n >= 40) g.pts += x.tipo === 'li' ? x.n / 2 : x.n;
  });
  var mejor = null;
  grupos.forEach(function (x) { var p = x.pts * (x.dentro ? 1.5 : 1); if (!mejor || p > mejor.p) mejor = { g: x, p: p }; });
  if (!mejor || !mejor.g.pts) return '';
  /* Un subtítulo como «More articles», «Related», «Community» o «Comments» cierra el artículo (si ya hay texto). */
  var ps = [], n = 0;
  mejor.g.bl.some(function (x) {
    if (n >= LECTURA_COMPLETO_MIN_ && x.n < 80 && LECTURA_FIN_RX_.test(x.ps[0] || '')) return true;
    ps = ps.concat(x.ps); n += x.n; return false;
  });
  return lecturaJuntar_(lecturaRecortarCola_(lecturaFiltrar_(ps)));
}
var LECTURA_FIN_RX_ = /^(more (articles|posts|stories|from)|related|recommended|read next|up next|you (may|might) also like|popular|trending|community|comments?|discussion|art[ií]culos relacionados|m[aá]s (art[ií]culos|noticias|de)|te puede interesar|tambi[eé]n te puede|comentarios?|lo m[aá]s le[ií]do)\b/i;
/* Al final de una página suelen quedar renglones sueltos (titulares de otras notas, «+1», «Sign up to comment»): se
   quitan los últimos párrafos cortos que no terminan como una frase. */
function lecturaRecortarCola_(ps) {
  ps = ps.slice();
  while (ps.length > 1 && ps[ps.length - 1].length < 90 && !/[.!?…»”"):]$/.test(ps[ps.length - 1])) ps.pop();
  return ps;
}
function lecturaCompletos_(temas) {
  var piezas = []; (temas || []).forEach(function (t) { (t.piezas || []).forEach(function (p) { piezas.push(p); }); });
  piezas = piezas.slice(0, LECTURA_PIEZAS_MAX_);
  var falta = [];
  piezas.forEach(function (p) {
    p.completo = ''; p.origen = '';
    if (p.interno) { p.completo = String(p.completoInterno || ''); p.origen = p.completo ? 'interno' : ''; delete p.completoInterno; return; }   // Nuestra semana: su texto ya viene de los datos
    if (p.video) { p.completo = lecturaVideoTexto_(p); p.origen = p.completo ? 'video' : ''; return; }   // un video: su descripción (nunca su página)
    var f = { ps: [], cortado: true }; try { if (p.html) f = lecturaParrafosHtml_(p.html); } catch (e) {}
    var tf = lecturaJuntar_(f.ps);
    if (tf.length >= LECTURA_COMPLETO_FEED_ && !f.cortado) { p.completo = tf; p.origen = 'feed'; return; }
    p.feed0 = f.cortado ? '' : tf;
    if (lecturaUrlOk_(p.enlace)) falta.push(p);
    else if (p.feed0.length >= LECTURA_COMPLETO_MIN_) { p.completo = p.feed0; p.origen = 'feed'; }
  });
  if (falta.length) {
    var op = function (u) { var o = { muteHttpExceptions: true, followRedirects: true, headers: { Accept: 'text/html,application/xhtml+xml' } }; if (u) o.url = u; return o; };
    var rs = null; try { rs = ufAll_(falta.map(function (p) { return op(p.enlace); })); } catch (e) { rs = null; }
    falta.forEach(function (p, i) {
      var r = rs ? rs[i] : null, html = '', code = 0;
      if (!rs) { try { r = uf_(p.enlace, op()); } catch (e) { r = null; } }
      try { code = r ? r.getResponseCode() : 0; if (code === 200) html = r.getContentText(); } catch (e) { html = ''; }
      p.pagina0 = html.slice(0, 200000);   // lecturaFotos_ busca ahí og:image sin bajarla otra vez
      var tp = ''; try { tp = html ? lecturaCuerpo_(html) : ''; } catch (e) { tp = ''; }
      var mejor = tp.length > p.feed0.length ? tp : p.feed0;
      if (mejor.length >= LECTURA_COMPLETO_MIN_) { p.completo = mejor; p.origen = mejor === tp ? 'pagina' : 'feed'; }
      /* Por qué no (lo dice el robot): la página no se deja bajar (BabyPips y Daily Wire contestan con un bloqueo a Apps
         Script) o no tiene un cuerpo que se pueda sacar (se arma con JavaScript). La pieza queda con su resumen. */
      else p.sinCompleto = code !== 200 ? 'la página no se deja bajar (' + (code ? 'HTTP ' + code : 'sin respuesta') + ')' : 'la página no trae el texto (se arma con JavaScript o es muy corta)';
      delete p.feed0;
    });
  }
  piezas.forEach(function (p) { delete p.html; delete p.feed0; });
  return piezas.filter(function (p) { return p.completo; }).length;
}

/* Baja los feeds de golpe (ufAll_); si uno tumba el lote, uno por uno. Nunca lanza: cada fuente dice si salió. */
function lecturaBajar_(fuentes) {
  var op = function (u) { var o = { muteHttpExceptions: true, followRedirects: true, headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5' } }; if (u) o.url = u; return o; };
  var rs = null;
  try { rs = fuentes.length ? ufAll_(fuentes.map(function (f) { return op(f.url); })) : []; } catch (e) { rs = null; }
  return fuentes.map(function (f, i) {
    var r = rs && rs[i];
    if (!r) { try { r = uf_(f.url, op()); } catch (e) { return { fuente: f, ok: false, error: String(e && e.message || e).slice(0, 120), items: [] }; } }
    var code = r.getResponseCode(), txt = code === 200 ? r.getContentText() : '';
    if (code !== 200) return { fuente: f, ok: false, error: 'HTTP ' + code, items: [] };
    if (!lecturaEsFeed_(txt)) return { fuente: f, ok: false, error: 'no es RSS ni Atom', items: [] };
    return { fuente: f, ok: true, items: lecturaParsear_(txt, f.nombre) };
  });
}
/* Lo de los últimos 7 días (o los que diga dias; nada del futuro ni sin fecha), lo más nuevo primero y sin repetidas. */
function lecturaRecientes_(items, ahora, dias) {
  var desde = ahora - (Number(dias) || LECTURA_DIAS_) * 864e5, vistos = {};
  return items.filter(function (x) { return x.fecha >= desde && x.fecha <= ahora + 864e5; })
    .sort(function (a, b) { return b.fecha - a.fecha; })
    .filter(function (x) { var k = lecturaUrlNorm_(x.enlace); if (vistos[k]) return false; vistos[k] = 1; return true; });
}

/* ── Un solo pase de resumen por tema ── */
var LECTURA_PROMPT_ = {
  rol: 'Editor de la «Lectura de la semana» de Juan, que la lee en su Kindle el fin de semana.',
  tarea: 'De la lista numerada de piezas de esta semana sobre un tema, elige las mejores y resume cada una en español simple.',
  pasos: ['Lee el tema y su enfoque.', 'Elige hasta el número de piezas que se pide: lo más útil, nuevo o profundo; análisis y noticias de fondo antes que la nota del día; nada repetido ni promocional.',
    'Varía las fuentes: no pases del MÁXIMO POR FUENTE que se pide (cada pieza dice su fuente al principio); si una fuente tiene muchas, quédate con sus mejores y busca las demás en otras fuentes.',
    'Por cada una: un título claro en español, una bajada (una sola frase de 8 a 20 palabras que diga por qué importa) y un resumen de 3 a 5 líneas que diga qué cuenta y por qué le sirve a Juan.'],
  restricciones: ['Usa solo lo que dice la lista: no inventes datos, cifras ni nombres.', 'No escribas enlaces: el número basta.',
    'Descarta deportes, farándula y chismes, escándalos personales, sucesos policiales sueltos y curiosidades sin relevancia, salvo que el tema sea de eso: mejor menos piezas que una sin valor.',
    'Descarta notas de versión o de cambios (por ejemplo «Release: paquete 0.1a0»), piezas que son sobre todo código o un tutorial de programación, y propaganda.',
    'Las marcadas «(video)» son videos: su texto es la descripción del video; si eliges uno, dilo en el resumen («En este video…») y no prometas lo que la descripción no dice.',
    'Si nada vale la pena, devuelve la lista vacía.', 'Español simple, frases cortas, sin jerga.'],
  formato_de_respuesta: 'Solo JSON, sin markdown: {"piezas":[{"n":<número de la lista>,"titulo":"…","bajada":"…","resumen":"…"}]}'
};
/* El tope de tokens de cada pase (5-dic-2026: con 1800, Anthropic y Empresas salían cortados en la mitad del JSON, unas
   2 500 letras, y se armaban sin el modelo; el razonamiento del modelo cuenta dentro del tope). Es un tope: se paga solo
   lo que el modelo escribe. */
/* El mismo pedido para un perfil en inglés (T4 kindle-ingles): títulos, bajadas y resúmenes en inglés simple. El del
   español (el principal y las familias en español) es LECTURA_PROMPT_ tal cual. */
function lecturaPrompt_(idioma) {
  if (idioma !== 'en') return LECTURA_PROMPT_;
  var p = JSON.parse(JSON.stringify(LECTURA_PROMPT_));
  p.tarea = p.tarea.replace('en español simple', 'en inglés simple (plain English)');
  p.pasos = p.pasos.map(function (x) { return x.replace('un título claro en español', 'un título claro en inglés'); });
  p.restricciones = p.restricciones.map(function (x) { return x === 'Español simple, frases cortas, sin jerga.' ? 'Escribe en inglés (English) simple, frases cortas, sin jerga: el título, la bajada y el resumen van en inglés aunque la pieza esté en español o en otro idioma.' : x; });
  return p;
}
var LECTURA_TOKENS_ = 4000, LECTURA_SEMANA_TOKENS_ = 6000;
function lecturaModelo_() { return lecturaProp_('LECTURA_MODELO') || (typeof creatorEscalonModelo_ === 'function' ? creatorEscalonModelo_(0) : 'claude-haiku-5-5'); }
function lecturaMaxPiezas_(tema) { return Math.max(1, Math.min(8, Number(tema && tema.piezas) || LECTURA_PIEZAS_)); }
/* Variedad de fuentes (Juan, 30-nov-2026: Política salió toda de La Derecha Diario y Trading toda de BabyPips): cuántas
   piezas puede poner una sola fuente. 2 si hay variedad; si las fuentes con candidatas no alcanzan para llenar el tema
   de a 2, lo justo para llenarlo (Trading con 2 fuentes y 5 piezas: 3; una sola fuente: todas). */
var LECTURA_TOPE_FUENTE_ = 2;
function lecturaTopeFuente_(cands, max) {
  var f = {}; (cands || []).forEach(function (x) { f[x.fuente] = 1; });
  return Math.max(LECTURA_TOPE_FUENTE_, Math.ceil(max / Math.max(1, Object.keys(f).length)));
}
/* Las primeras de la lista sin pasar del tope por fuente, hasta max. */
function lecturaVariadas_(lista, max, tope) {
  var n = {}, out = [];
  lista.forEach(function (x) { if (out.length >= max || (n[x.fuente] || 0) >= tope) return; n[x.fuente] = (n[x.fuente] || 0) + 1; out.push(x); });
  return out;
}
function lecturaResumir_(tema, cands) {
  var max = lecturaMaxPiezas_(tema), tope = lecturaTopeFuente_(cands, max);
  var lista = cands.map(function (x, i) {
    return '[' + (i + 1) + '] ' + x.fuente + ' · ' + new Date(x.fecha).toISOString().slice(0, 10) + ' · ' + x.titulo + (x.video ? ' (video)' : '') + (x.texto ? '\n' + x.texto.slice(0, 500) : '');
  }).join('\n\n');
  var fijo = LECTURA_ENFOQUE_FIJO_[lecturaBaseId_(tema.id)] || '', en = tema.idioma === 'en';   // en: un tema de un perfil en inglés (lecturaTemaEn_)
  var user = 'TEMA: ' + tema.nombre + '\nENFOQUE: ' + (tema.enfoque || '') + (fijo ? '\nENFOQUE FIJO (vale siempre, por encima de lo demás): ' + fijo : '') + (en ? '\nIDIOMA: inglés (English): título, bajada y resumen en inglés' : '') + '\nPIEZAS A ELEGIR: hasta ' + max + '\nMÁXIMO POR FUENTE: ' + tope + '\n\nLISTA:\n' + lista;
  var out = '', j = null;
  try { out = String(claude_(lecturaModelo_(), LECTURA_TOKENS_, JSON.stringify(lecturaPrompt_(en ? 'en' : 'es')), user, null) || ''); } catch (e) { console.error('lecturaResumir_: ' + e); }
  try { var m = /\{[\s\S]*\}/.exec(out); j = m ? JSON.parse(m[0]) : null; } catch (e) { j = null; }
  var cortada = 0;
  if (!(j && Array.isArray(j.piezas))) { var res = lecturaRescatar_(out); if (res.length) { j = { piezas: res }; cortada = res.length; } }
  var usados = {}, porFuente = {}, piezas = [];
  ((j && Array.isArray(j.piezas)) ? j.piezas : []).forEach(function (p) {
    var n = Math.round(Number(p && p.n)), x = cands[n - 1];
    if (!x || usados[n] || piezas.length >= max || (porFuente[x.fuente] || 0) >= tope) return;   // el tope por fuente vale aunque el modelo no lo cumpla
    usados[n] = 1; porFuente[x.fuente] = (porFuente[x.fuente] || 0) + 1;
    piezas.push(lecturaPiezaDe_(x, { titulo: lecturaTexto_(p.titulo).slice(0, 200) || x.titulo, bajada: lecturaTexto_(p.bajada).slice(0, 200), resumen: lecturaTexto_(p.resumen).slice(0, 900) }));
  });
  if (j && Array.isArray(j.piezas)) return cortada ? { piezas: piezas, ia: true, cortada: 'respuesta cortada (' + out.length + ' letras): se usaron las ' + cortada + ' piezas completas' } : { piezas: piezas, ia: true };
  /* Sin respuesta del modelo: lo más nuevo con su propia entradilla (y con variedad), para que el documento salga igual.
     motivo (lo dice el robot, 5-dic-2026: Anthropic y Empresas salían sin el modelo y no se sabía por qué): «sin respuesta»
     (el modelo no contestó) o «respuesta sin JSON» con cuántas letras trajo y su final (cortada por el tope de tokens). */
  return { ia: false, piezas: lecturaSinModelo_(tema, cands), motivo: !out ? 'sin respuesta del modelo' : 'respuesta sin JSON (' + out.length + ' letras; termina en «' + lecturaTexto_(out.slice(-60)) + '»)' };
}
/* Una respuesta cortada a la mitad (5-dic-2026: Anthropic y Empresas terminaban en «…pueden tener Cla» aun con tope de
   4000 tokens): las piezas que sí quedaron completas ({"n":…, "titulo":…, …} enteras), cada una por su lado. */
function lecturaRescatar_(out) {
  var l = [];
  (String(out || '').match(/\{\s*"n"\s*:\s*\d+[^{}]*\}/g) || []).forEach(function (x) { try { var p = JSON.parse(x); if (p && p.n != null && p.resumen) l.push(p); } catch (e) {} });
  return l;
}
/* Las piezas de un tema sin el modelo: lo más nuevo, sin pasar del tope por fuente. */
function lecturaSinModelo_(tema, cands) {
  var max = lecturaMaxPiezas_(tema);
  return lecturaVariadas_(cands, max, lecturaTopeFuente_(cands, max)).map(function (x) { return lecturaPiezaDe_(x); });
}
/* Una pieza elegida: lo del modelo (título, bajada, resumen) o, sin él, lo del feed; el enlace, la fuente, la fecha, la
   foto y el cuerpo del feed (html, para el texto completo) salen siempre del feed. */
function lecturaPiezaDe_(x, m) {
  m = m || {};
  var o = { titulo: m.titulo || x.titulo, bajada: m.bajada || '', resumen: m.resumen !== undefined ? m.resumen : x.texto.slice(0, 400), fuente: x.fuente, fecha: x.fecha, enlace: x.enlace, foto: x.foto || '', html: x.html || '' };
  if (x.video) { o.video = true; o.fotoAlt = x.fotoAlt || ''; }   // Ronda 10: un video de YouTube (lecturaVideo_)
  return o;
}

/* ── Nuestra semana (Juan, 5-dic-2026: «siempre un análisis de la semana, qué es lo que hemos estado trabajando») ──
   La PORTADA de la edición del principal: va siempre primero (lecturaArmadoTemas_) y no es un tema del catálogo (no sale
   en Mis temas ni cuenta para el tope de marcados; los Kindle de familia no la ven). No sale de RSS sino de datos de
   adentro: los PR unidos en los 7 días en el Hub y en la app (búsqueda de GitHub con la llave de Conexiones, unirGh_) y
   el registro de proyectos (regLista_: lo que se terminó, lo que está por probar y lo que espera la decisión de Juan).
   Un pase del modelo barato escribe en simple qué hicimos, qué cambió para Juan, qué queda pendiente y qué decisiones
   esperan, citando con [n]; el código cambia cada [n] por su referencia («Hub #1339») y borra cualquier número de PR o
   dirección que el modelo escriba: los números, los títulos de las piezas y los enlaces salen de los datos, nunca del
   modelo. Piezas: la portada «La semana en Spacio AM» (bajada con las cuentas; su texto completo, las cuatro partes y la
   lista de lo unido) y hasta LECTURA_SEMANA_PIEZAS_ cambios elegidos (título del PR, su enlace, y como texto completo la
   descripción del PR). Sin el modelo sale igual, con las cuentas y lo más reciente. Sin fotos. Los textos quedan en el
   Drive privado del Hub, nunca en el repo. */
var LECTURA_SEMANA_ID_ = 'nuestra-semana', LECTURA_SEMANA_REPOS_ = ['Hub-Spacioam', 'alma-app'], LECTURA_SEMANA_PRS_ = 300, LECTURA_SEMANA_PIEZAS_ = 5;
var LECTURA_SEMANA_PAGINA_ = 'https://hub.spacioam.com/alma/proyectos.html';
/* ¿Hay de dónde sacarla? En el Hub siempre (GitHub o el registro); en una prueba sin ellos, la edición no cambia. */
function lecturaSemanaHay_() { return typeof unirGh_ === 'function' || typeof regLista_ === 'function'; }
function lecturaSemanaTema_() {
  return { id: LECTURA_SEMANA_ID_, nombre: 'Nuestra semana', linea: 'Lo que hicimos, lo que cambió y lo que te espera', interno: true, fuentes: [], piezas: LECTURA_SEMANA_PIEZAS_ + 1,
    enfoque: 'lo que trabajamos en la semana en Alma y Spacio AM: qué hicimos, qué cambió para Juan, qué queda pendiente y qué decisiones lo esperan' };
}
function lecturaSemanaDueno_() { try { return PropertiesService.getScriptProperties().getProperty('GITHUB_DUENO') || (typeof UNIR_DUENO_ !== 'undefined' ? UNIR_DUENO_ : 'jforce15-coder'); } catch (e) { return 'jforce15-coder'; } }
/* La descripción de un PR en texto simple: sin imágenes, código, tablas, comentarios, direcciones ni las líneas de firma. */
function lecturaSemanaMd_(md) {
  var s = String(md || '').replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, ' ').replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/<img\b[^>]*>/gi, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  var ps = s.split('\n').map(function (l) {
    l = l.trim();
    if (!l || /^\|/.test(l) || /^[-=*_]{3,}$/.test(l) || /generated with|claude-session|co-authored-by|claude\.ai\/code/i.test(l)) return '';
    return l.replace(/^#{1,6}\s*/, '').replace(/^[-*+]\s+(\[[ xX]\]\s*)?/, '· ').replace(/^\d+\.\s+/, '· ').replace(/`+/g, '').replace(/\*\*|__/g, '').replace(/https?:\/\/\S+/g, '').trim();
  });
  return lecturaLimpio_(ps.join('\n\n'), true).slice(0, 6000);
}
/* Los PR unidos entre desde y hasta (ms) en los repos de LECTURA_SEMANA_REPOS_, lo más nuevo primero. Nunca lanza. */
function lecturaSemanaPrs_(desde, hasta) {
  if (typeof unirGh_ !== 'function') return { ok: false, error: 'sin GitHub', prs: [] };
  var dueno = lecturaSemanaDueno_(), dia = new Date(desde).toISOString().slice(0, 10), prs = [];
  var q = 'is:pr is:merged merged:>=' + dia + ' ' + LECTURA_SEMANA_REPOS_.map(function (r) { return 'repo:' + dueno + '/' + r; }).join(' ');
  for (var pag = 1; pag <= Math.ceil(LECTURA_SEMANA_PRS_ / 100); pag++) {
    var s = null; try { s = unirGh_('get', '/search/issues?per_page=100&sort=created&order=desc&page=' + pag + '&q=' + encodeURIComponent(q)); } catch (e) { s = null; }
    if (!s || s.codigo !== 200 || !s.j) { if (pag === 1) return { ok: false, error: 'GitHub no respondió (' + (s ? s.codigo : 'sin respuesta') + ')', prs: [] }; break; }
    var items = Array.isArray(s.j.items) ? s.j.items : [];
    items.forEach(function (it) {
      var f = Date.parse((it.pull_request && it.pull_request.merged_at) || it.closed_at || ''), m = /repos\/[^\/]+\/([^\/]+)$/.exec(it.repository_url || '');
      if (!isFinite(f) || f < desde || f > hasta || !m || !lecturaUrlOk_(it.html_url)) return;
      var app = /alma-app/i.test(m[1]), ref = (app ? 'App' : 'Hub') + ' #' + Math.round(Number(it.number) || 0);
      prs.push({ tipo: 'pr', app: app, ref: ref, titulo: lecturaTexto_(it.title).slice(0, 200), enlace: it.html_url, fecha: f, cuerpo: lecturaSemanaMd_(it.body) });
    });
    if (items.length < 100) break;
  }
  prs.sort(function (a, b) { return b.fecha - a.fecha; });
  return { ok: true, prs: prs.slice(0, LECTURA_SEMANA_PRS_) };
}
/* El registro de proyectos: lo terminado en la semana, lo por probar, lo que espera a Juan y lo que está en trabajo. */
function lecturaSemanaRegistro_(desde) {
  if (typeof regLista_ !== 'function') return null;
  var l = []; try { l = regLista_({ abiertos: false }) || []; } catch (e) { console.error('lecturaSemanaRegistro_: ' + e); return null; }
  var abierto = function (p) { return ['unido', 'cerrado'].indexOf(p.estado) < 0; }, esperaJuan = function (p) { return abierto(p) && p.quien_espera === 'Juan' && p.estado !== 'por probar'; };
  var sel = function (f, n) { return l.filter(f).slice(0, n); };
  return { terminados: sel(function (p) { return /^(unido|cerrado|listo)$/.test(p.estado) && Number(p.actualizado) >= desde; }, 30),
    porProbar: sel(function (p) { return abierto(p) && p.estado === 'por probar'; }, 20), esperan: sel(esperaJuan, 20),
    enTrabajo: sel(function (p) { return abierto(p) && p.estado === 'en trabajo' && Number(p.actualizado) >= desde; }, 20) };
}
/* Las candidatas de Nuestra semana: { cands, fuentes, dias, datos }. Cada una lleva su referencia (ref) y su enlace de
   los datos. */
function lecturaSemanaCands_(ahora) {
  var desde = ahora - LECTURA_DIAS_ * 864e5, g = lecturaSemanaPrs_(desde, ahora), reg = lecturaSemanaRegistro_(desde), cands = g.prs.slice(), vistos = {};
  var proy = function (p, que) {
    if (vistos[p.id]) return; vistos[p.id] = 1;
    cands.push({ tipo: 'proyecto', ref: '', titulo: lecturaTexto_(p.nombre).slice(0, 120), enlace: LECTURA_SEMANA_PAGINA_ + '#' + encodeURIComponent(String(p.id || '')), fecha: Number(p.actualizado) || ahora,
      estado: que, cuerpo: lecturaTexto_(p.que_falta || '').slice(0, 300) });
  };
  if (reg) { reg.esperan.forEach(function (p) { proy(p, 'espera tu decisión'); }); reg.porProbar.forEach(function (p) { proy(p, 'por probar'); }); reg.terminados.forEach(function (p) { proy(p, 'terminado'); }); reg.enTrabajo.forEach(function (p) { proy(p, 'en trabajo'); }); }
  var nApp = g.prs.filter(function (x) { return x.app; }).length;
  return { cands: cands, dias: LECTURA_DIAS_, ahora: ahora,
    datos: { total: g.prs.length, hub: g.prs.length - nApp, app: nApp, porProbar: reg ? reg.porProbar.length : 0, esperan: reg ? reg.esperan.length : 0, terminados: reg ? reg.terminados.length : 0 },
    fuentes: [{ nombre: 'GitHub (Hub y app)', url: '', ok: g.ok, items: g.prs.length, recientes: g.prs.length, error: g.error || '' },
      { nombre: 'Registro de proyectos', url: '', ok: !!reg, items: cands.length - g.prs.length, recientes: cands.length - g.prs.length, error: reg ? '' : 'sin registro' }] };
}
var LECTURA_SEMANA_PROMPT_ = {
  rol: 'Editor de «Nuestra semana», la portada de la Lectura del sábado de Juan. Juan es el dueño de Spacio AM (apartamentos de renta corta) y de Alma, su asistente (el Hub, la app de iPhone y el Kindle).',
  tarea: 'Con la lista numerada de lo que unimos esta semana (cambios, PR) y del registro de proyectos, explica en simple qué hicimos, qué cambió para Juan, qué queda pendiente y qué decisiones lo esperan, y elige los cambios que más le importan.',
  contexto: 'Juan no programa: le importa lo que ve, lo que usa, lo que le cuesta y lo que tiene que hacer. Cada elemento dice si es un cambio o un proyecto y, el proyecto, su estado.',
  pasos: ['Lee toda la lista.', 'Agrupa por lo que se nota (Alma y su voz, la app, el Kindle, los huéspedes, el equipo, el costo), no uno por uno.',
    'hicimos: 3 a 5 frases con lo más importante de la semana.', 'cambio: lo que Juan ya puede ver o usar distinto.', 'pendiente: lo que está por probar o todavía en trabajo.',
    'decisiones: lo que espera su sí o su elección; si no hay ninguna, dilo.', 'Cita cada cosa con su número entre corchetes, por ejemplo [3]: el sistema pone su referencia.',
    'Elige hasta ' + LECTURA_SEMANA_PIEZAS_ + ' cambios que más le importan a Juan; por cada uno, una bajada (una frase de 8 a 20 palabras) y un resumen de 2 a 4 líneas: qué cambió y qué nota él.'],
  restricciones: ['Usa solo lo que dice la lista: no inventes cambios, cifras ni nombres.', 'No escribas números de PR, títulos nuevos ni direcciones: solo [n].',
    'Nada de jerga técnica: ni archivos, ni funciones, ni código.', 'Nada de datos personales ni nombres de huéspedes.', 'Español simple, frases cortas.'],
  formato_de_respuesta: 'Solo JSON, sin markdown: {"analisis":{"hicimos":"…","cambio":"…","pendiente":"…","decisiones":"…"},"piezas":[{"n":<número de la lista>,"bajada":"…","resumen":"…"}]}'
};
/* El texto del modelo con las citas de los datos: [n] → «(Hub #1339)» (o nada si es un proyecto o no existe); los números
   de PR (#…) y las direcciones que escriba el modelo se borran. */
function lecturaSemanaCitas_(t, cands, n) {
  var s = lecturaTexto_(t).replace(/(?:https?:\/\/|www\.)\S+/gi, ' ').replace(/#\s?\d+/g, ' ');
  s = s.replace(/\[\s*(\d{1,3})\s*\]/g, function (m, i) { var x = cands[Number(i) - 1]; return x && x.ref ? '(' + x.ref + ')' : ''; }).replace(/\[[^\]]*\]/g, '');
  for (var k = 0; k < 8 && /\)\s*\(/.test(s); k++) s = s.replace(/\(([^()]*)\)\s*\(([^()]*)\)/g, '($1, $2)');   // «(Hub #1)(Hub #2)» → «(Hub #1, Hub #2)»
  return s.replace(/\(\s*\)/g, '').replace(/\s+([.,;:])/g, '$1').replace(/\s{2,}/g, ' ').trim().slice(0, n || 900);
}
function lecturaSemanaModelo_(t, c) {
  var lista = c.cands.map(function (x, i) {
    return '[' + (i + 1) + '] ' + (x.tipo === 'pr' ? 'Cambio en ' + (x.app ? 'la app' : 'el Hub') : 'Proyecto · ' + x.estado) + ' · ' + new Date(x.fecha).toISOString().slice(0, 10) + ' · ' + x.titulo + (x.cuerpo ? '\n' + x.cuerpo.replace(/\s+/g, ' ').slice(0, 120) : '');
  }).join('\n');
  var d = c.datos, user = 'SEMANA: ' + d.total + ' cambios unidos (' + d.hub + ' en el Hub, ' + d.app + ' en la app) · ' + d.porProbar + ' por probar · ' + d.esperan + ' esperan a Juan\nLISTA:\n' + lista;
  var out = '', j = null;
  try { out = String(claude_(lecturaModelo_(), LECTURA_SEMANA_TOKENS_, JSON.stringify(LECTURA_SEMANA_PROMPT_), user, null) || ''); } catch (e) { console.error('lecturaSemanaModelo_: ' + e); }
  try { var m = /\{[\s\S]*\}/.exec(out); j = m ? JSON.parse(m[0]) : null; } catch (e) { j = null; }
  return j && j.analisis && typeof j.analisis === 'object' ? j : null;
}
/* La pieza de la portada: el título es fijo, la bajada son las cuentas de los datos y el resumen, lo del modelo (o, sin
   él, lo más reciente). Su texto completo: las cuatro partes y la lista de lo unido (con su referencia). */
function lecturaSemanaPortada_(c, a) {
  var d = c.datos, P = function (n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }, prs = c.cands.filter(function (x) { return x.tipo === 'pr'; });
  var proys = function (est) { return c.cands.filter(function (x) { return x.tipo === 'proyecto' && x.estado === est; }).map(function (x) { return '· ' + x.titulo + (x.cuerpo ? ': ' + x.cuerpo : ''); }); };
  var bajada = P(d.total, 'cambio unido', 'cambios unidos') + ' (' + d.hub + ' en el Hub y ' + d.app + ' en la app) · ' + d.porProbar + ' por probar · ' + P(d.esperan, 'espera', 'esperan') + ' tu decisión';
  var txt = function (k) { return a ? lecturaSemanaCitas_(a[k], c.cands, 1500) : ''; };
  var hicimos = txt('hicimos') || (prs.length ? 'Lo más reciente: ' + prs.slice(0, 5).map(function (x) { return x.titulo + ' (' + x.ref + ')'; }).join('; ') + '.' : 'Esta semana no se unió ningún cambio.');
  var partes = ['Qué hicimos', hicimos, 'Qué cambió para ti', txt('cambio') || 'Mira los cambios de abajo.', 'Qué queda pendiente', txt('pendiente') || (proys('por probar').length ? 'Por probar:' : 'Nada por probar.')]
    .concat(proys('por probar')).concat(proys('en trabajo')).concat(['Qué decisiones te esperan', txt('decisiones') || (proys('espera tu decisión').length ? 'Esperan tu decisión:' : 'Ninguna decisión te espera.')])
    .concat(proys('espera tu decisión'));
  if (prs.length) partes = partes.concat(['Todo lo que unimos (' + prs.length + ')']).concat(prs.map(function (x) { return '· ' + x.titulo + ' (' + x.ref + ')'; }));
  return { titulo: 'La semana en Spacio AM', bajada: bajada.slice(0, 200), resumen: hicimos.slice(0, 900), fuente: 'GitHub y registro de proyectos', fecha: c.ahora,
    enlace: LECTURA_SEMANA_PAGINA_, foto: '', interno: true, completoInterno: partes.join('\n\n').slice(0, LECTURA_COMPLETO_MAX_) };
}
/* Una pieza de un cambio o proyecto elegido: título, enlace, fecha y fuente de los datos; bajada y resumen del modelo. */
function lecturaSemanaPieza_(x, m) {
  m = m || {};
  return { titulo: x.titulo, bajada: m.bajada || '', resumen: m.resumen !== undefined ? m.resumen : String(x.cuerpo || '').replace(/\s+/g, ' ').slice(0, 400),
    fuente: x.ref ? 'Spacio AM · ' + x.ref : 'Registro de proyectos · ' + x.estado, fecha: x.fecha, enlace: x.enlace, foto: '', interno: true, completoInterno: x.cuerpo || '' };
}
/* La selección de Nuestra semana (lo mismo que lecturaTemaElegir_ devuelve para un tema de RSS). */
function lecturaSemanaElegir_(t, c, opc) {
  opc = opc || {};
  var base = { id: t.id, nombre: t.nombre, interno: true, candidatas: c.cands.length, dias: c.dias, fuentes: c.fuentes };
  if (!c.cands.length) return Object.assign(base, { piezas: [], ia: false });
  var j = opc.sinIA ? null : lecturaSemanaModelo_(t, c), piezas = [lecturaSemanaPortada_(c, j && j.analisis)], usados = {};
  ((j && Array.isArray(j.piezas)) ? j.piezas : []).forEach(function (p) {
    var n = Math.round(Number(p && p.n)), x = c.cands[n - 1];
    if (!x || usados[n] || piezas.length > LECTURA_SEMANA_PIEZAS_) return;
    usados[n] = 1;
    piezas.push(lecturaSemanaPieza_(x, { bajada: lecturaSemanaCitas_(p.bajada, c.cands, 200), resumen: lecturaSemanaCitas_(p.resumen, c.cands, 900) }));
  });
  if (!j) c.cands.filter(function (x) { return x.tipo === 'pr'; }).slice(0, LECTURA_SEMANA_PIEZAS_).forEach(function (x) { piezas.push(lecturaSemanaPieza_(x)); });
  return Object.assign(base, { piezas: piezas, ia: !!j });
}

/* ── Armar ── Un tema = sus candidatas (lecturaCandidatasTema_) → la selección del modelo (lecturaResumir_) → el texto
   completo y las fotos de lo elegido (lecturaTemaElegir_ y lecturaCompletar_). Solo los temas MARCADOS (Mis temas, hasta LECTURA_MAX_ACTIVOS_:
   uno = un pedido al modelo).
   · El sábado y el robot con guardar arman POR PARTES (lecturaArmadoEmpezar_, más abajo): de a unos temas por vuelta,
     todos con el modelo y con su texto completo, y la edición se guarda solo al final.
   · lecturaArmar_(opc) arma todo en una sola vuelta, sin guardar: para probar las fuentes (robot lectura_armar con sin_ia,
     gratis; con solo, unos temas con el modelo) y para las pruebas. opc: { sinIA (sin el modelo), solo ([ids]), sinFotos, sinCompleto, ahora (ms), vistos ({ enlace
     normalizado: 1 } que no se repiten) }. Si ya lleva LECTURA_IA_SEG_ segundos, los temas que faltan salen sin el modelo
     (lo más nuevo con su entradilla): Apps Script corta a los 6 minutos.
   Pocas piezas (Juan, 30-nov-2026: Psicología y Fe con 1): un tema con menos de LECTURA_MIN_CANDIDATAS_ candidatas en 7
   días las busca en LECTURA_DIAS_LENTO_ (fuentes semanales o lentas), sin repetir lo que ya salió en las ediciones
   anteriores (lecturaVistos_). */
var LECTURA_IA_SEG_ = 200, LECTURA_DIAS_LENTO_ = 14, LECTURA_MIN_CANDIDATAS_ = 3;
/* El reloj (las pruebas lo cambian por uno de mentira). */
function lecturaReloj_() { return Date.now(); }
/* Baja las fuentes que falten en memo ({ url normalizada: bajada }): un feed que está en dos temas se baja una vez. */
function lecturaBajarMemo_(fuentes, memo) {
  var falta = [], ya = {};
  fuentes.forEach(function (f) { var k = lecturaUrlNorm_(f.url); if (!(k in memo) && !ya[k]) { ya[k] = 1; falta.push(f); } });
  if (falta.length) lecturaBajar_(falta).forEach(function (b, i) { memo[lecturaUrlNorm_(falta[i].url)] = b; });
  return memo;
}
/* Las candidatas de un tema con lo ya bajado: { cands, fuentes (para el robot), dias (7 o 14) }. */
function lecturaCandidatasTema_(t, memo, ahora, vistos) {
  if (t.interno) return lecturaSemanaCands_(ahora);   // Nuestra semana: de los PR y del registro, no de RSS
  vistos = vistos || {};
  var bajadas = t.fuentes.slice(0, LECTURA_MAX_FUENTES_).map(function (f) {
    var b = memo[lecturaUrlNorm_(f.url)] || { ok: false, error: 'no se bajó', items: [] };
    return { fuente: f, ok: b.ok, error: b.error, items: b.items.map(function (x) { var y = Object.assign({}, x); y.fuente = f.nombre; return y; }) };
  });
  var juntar = function (dias) {
    var listas = [], fuentes = bajadas.map(function (b) {
      var rec = lecturaRecientes_(b.items, ahora, dias), limpias = rec.filter(function (x) { return !lecturaEsRuido_(x); }), nuevas = limpias.filter(function (x) { return !vistos[lecturaUrlNorm_(x.enlace)]; });
      listas.push(nuevas.slice(0, LECTURA_POR_FUENTE_));
      return { nombre: b.fuente.nombre, url: b.fuente.url, ok: b.ok, items: b.items.length, recientes: Math.min(nuevas.length, LECTURA_POR_FUENTE_), ruido: rec.length - limpias.length, ya_salieron: limpias.length - nuevas.length, error: b.error || '' };
    });
    return { cands: lecturaMezclar_(listas, LECTURA_CANDIDATAS_), fuentes: fuentes, dias: dias };
  };
  var a = juntar(LECTURA_DIAS_);
  if (a.cands.length < LECTURA_MIN_CANDIDATAS_) { var b = juntar(LECTURA_DIAS_LENTO_); if (b.cands.length > a.cands.length) a = b; }
  return a;
}
/* La selección de un tema: el modelo o, sin él (opc.sinIA), lo más nuevo con variedad. Las piezas guardan el cuerpo del
   feed (html) para lecturaCompletar_. */
function lecturaTemaElegir_(t, c, opc) {
  opc = opc || {};
  if (t.interno) return lecturaSemanaElegir_(t, c, opc);
  var r = !c.cands.length ? { piezas: [], ia: false } : opc.sinIA ? { piezas: lecturaSinModelo_(t, c.cands), ia: false } : lecturaResumir_(t, c.cands);
  var o = { id: t.id, nombre: t.nombre, piezas: r.piezas, ia: r.ia, candidatas: c.cands.length, dias: c.dias, fuentes: c.fuentes };
  if (r.motivo) o.motivo = r.motivo;
  if (r.cortada) o.cortada = r.cortada;
  return o;
}
/* El texto completo y las fotos de lo elegido (de uno o de todos los temas: las descargas van juntas). opc: { sinCompleto,
   sinFotos }. Nunca lanza. */
function lecturaCompletar_(temas, opc) {
  opc = opc || {};
  if (!opc.sinCompleto) { try { lecturaCompletos_(temas); } catch (e) { console.error('lecturaCompletos_: ' + e); } }
  temas.forEach(function (t) { t.piezas.forEach(function (p) { delete p.html; }); });
  if (!opc.sinFotos) { try { lecturaFotos_(temas); } catch (e) { console.error('lecturaFotos_: ' + e); } }
  temas.forEach(function (t) { t.piezas.forEach(function (p) { delete p.pagina0; delete p.fotoAlt; }); });
  return temas;
}
/* La edición con los temas ya armados (en su orden): lo que guarda lecturaGuardarDoc_ y cuenta lecturaResumenCorto_.
   perfiles (#1170 T5): quién marcó qué ({ pid: [ids] }); el .html del correo a Amazon lleva solo los del principal. */
function lecturaEdicionDe_(temas, ahora, perfiles) {
  var fecha = new Date(ahora), cuenta = function (f) { return temas.reduce(function (n, t) { return n + t.piezas.filter(f).length; }, 0); };
  var suyos = perfiles && Array.isArray(perfiles[LECTURA_PRINCIPAL_]) ? temas.filter(function (t) { return perfiles[LECTURA_PRINCIPAL_].indexOf(t.id) >= 0; }) : temas;
  var r = { ok: true, ahora: ahora, fotos: cuenta(function (p) { return p.fw; }), completos: cuenta(function (p) { return p.completo; }), fecha: lecturaFechaLarga_(fecha), corta: lecturaFechaCorta_(fecha), semana: lecturaSemana_(fecha), temas: temas,
    piezas: temas.reduce(function (n, t) { return n + t.piezas.length; }, 0), html: lecturaHtml_(suyos, fecha) };
  if (perfiles && typeof perfiles === 'object') r.perfiles = perfiles;
  return r;
}
/* Lo que se arma esta semana (#1170 T5): la UNIÓN de los marcados del principal y de cada perfil de familia vivo, sin
   repetir (un tema compartido se arma una vez: su costo no se repite), en el orden del catálogo con los «Mis fuentes» al
   final; hasta LECTURA_MAX_TEMAS_ temas (primero los del principal) y, delante de todo, Nuestra semana (solo del principal). { temas, perfiles: { pid: [ids] } } (un perfil sin
   temas marcados no entra). */
function lecturaArmadoTemas_(c) {
  c = c || lecturaCfg_();
  var perfiles = {}, todos = c.temas.slice(), quiere = [], sem = lecturaSemanaHay_();
  perfiles[LECTURA_PRINCIPAL_] = lecturaFavoritos_(c, LECTURA_PRINCIPAL_);
  if (sem) { todos.unshift(lecturaSemanaTema_()); perfiles[LECTURA_PRINCIPAL_] = [LECTURA_SEMANA_ID_].concat(perfiles[LECTURA_PRINCIPAL_]); }   // Nuestra semana: la portada del principal, primero y fuera del tope
  lecturaPerfilesVivos_().forEach(function (pid) { var f = lecturaFavoritos_(c, pid), p = lecturaPropio_(pid); if (f.length) perfiles[pid] = f; if (p) todos.push(p); });
  /* T4 kindle-ingles: los temas de un perfil en inglés son sus variantes en inglés (cada una justo después de su tema). */
  var en = {};
  Object.keys(perfiles).forEach(function (pid) { if (pid !== LECTURA_PRINCIPAL_ && lecturaIdioma_(pid) === 'en') perfiles[pid] = perfiles[pid].map(function (id) { en[id] = 1; return id + LECTURA_EN_; }); });
  if (Object.keys(en).length) todos = todos.reduce(function (l, t) { l.push(t); if (en[t.id]) l.push(lecturaTemaEn_(t)); return l; }, []);
  Object.keys(perfiles).forEach(function (pid) { perfiles[pid].forEach(function (id) { if (quiere.indexOf(id) < 0 && quiere.length < LECTURA_MAX_TEMAS_ + (sem ? 1 : 0)) quiere.push(id); }); });
  return { temas: todos.filter(function (t) { return quiere.indexOf(t.id) >= 0; }), perfiles: perfiles };
}
/* Todos los temas que un armado puede necesitar, por id: el catálogo y los «Mis fuentes» de cada perfil vivo. */
function lecturaTemasPorId_(c) {
  var o = {}; c.temas.forEach(function (t) { o[t.id] = t; });
  if (lecturaSemanaHay_()) o[LECTURA_SEMANA_ID_] = lecturaSemanaTema_();
  lecturaPerfilesVivos_().forEach(function (pid) { var p = lecturaPropio_(pid); if (p) o[p.id] = p; });
  Object.keys(o).forEach(function (id) { if (!o[id].interno) o[id + LECTURA_EN_] = lecturaTemaEn_(o[id]); });   // T4: la variante en inglés de cada uno
  return o;
}
function lecturaArmar_(opc) {
  opc = opc || {};
  try { cupoFuncion_('lectura'); } catch (e) {}
  var t0 = lecturaReloj_(), ahora = Number(opc.ahora) || lecturaReloj_(), arm = lecturaArmadoTemas_(lecturaCfg_()), memo = {};
  if (opc.solo) {   // robot lectura_armar con solo: esos temas (marcados o no, también Nuestra semana), para probarlos sin guardar
    var porId = lecturaTemasPorId_(lecturaCfg_()), ids = (Array.isArray(opc.solo) ? opc.solo : String(opc.solo).split(/[,\s]+/)).filter(function (id, i, l) { return porId[id] && l.indexOf(id) === i; });
    arm = { temas: ids.map(function (id) { return porId[id]; }), perfiles: { principal: ids } };
  }
  var activos = arm.temas;
  lecturaBajarMemo_([].concat.apply([], activos.map(function (t) { return t.fuentes.slice(0, LECTURA_MAX_FUENTES_); })), memo);   // todos los feeds de una vez
  var temas = activos.map(function (t) {
    var sinIA = opc.sinIA || lecturaReloj_() - t0 > LECTURA_IA_SEG_ * 1000;
    return lecturaTemaElegir_(t, lecturaCandidatasTema_(t, memo, ahora, opc.vistos), { sinIA: sinIA });
  });
  lecturaCompletar_(temas, opc);
  return lecturaEdicionDe_(temas, ahora, arm.perfiles);
}
/* Lo que devuelve el robot lectura_armar: conteos y títulos, sin el documento. */
function lecturaResumenCorto_(r) {
  return { ok: r.ok, fecha: r.fecha, piezas: r.piezas, fotos: r.fotos || 0, completos: r.completos || 0, tamano: r.html.length, temas: r.temas.map(function (t) {
    return { tema: t.nombre, piezas: t.piezas.length, con_foto: t.piezas.filter(function (p) { return p.fw; }).length, con_texto_completo: t.piezas.filter(function (p) { return p.completo; }).length, candidatas: t.candidatas, resumido: t.ia,
      dias: t.dias || LECTURA_DIAS_, por_fuente: t.piezas.reduce(function (o, p) { o[p.fuente] = (o[p.fuente] || 0) + 1; return o; }, {}),
      titulos: t.piezas.map(function (p) { return p.titulo + ' · ' + p.fuente + (p.completo ? ' · texto completo ' + p.completo.length + ' letras (' + p.origen + ')' : ' · sin texto completo' + (p.sinCompleto ? ': ' + p.sinCompleto : '')); }),
      fuentes: t.fuentes.map(function (f) { return { nombre: f.nombre, ok: f.ok, items: f.items, recientes: f.recientes, notas_de_version: f.ruido || 0, ya_salieron: f.ya_salieron || 0, error: f.error }; }),
      portada: t.interno && t.piezas[0] ? { bajada: t.piezas[0].bajada, resumen: t.piezas[0].resumen } : undefined, sin_modelo: t.motivo || undefined, cortada: t.cortada || undefined };
  }) };
}

/* ── El documento para el Kindle: HTML simple (letra, títulos, enlaces), sin imágenes ni scripts ── */
function lecturaEsc_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
/* El nombre del mes m (1-12) en ese idioma (sin idioma, español). */
function lecturaMes_(m, idioma) { return idioma === 'en' ? kiFecha_('en', { dia: 0, d: 1, m: m - 1 }, 'mes') : LECTURA_MESES_[m - 1]; }
/* «5 de diciembre de 2026» o, en inglés, «December 5, 2026». */
function lecturaFechaLarga_(d, idioma) { var p = Utilities.formatDate(d, LECTURA_ZONA_, 'd|M|yyyy').split('|'); return idioma === 'en' ? lecturaMes_(Number(p[1]), 'en') + ' ' + p[0] + ', ' + p[2] : p[0] + ' de ' + LECTURA_MESES_[Number(p[1]) - 1] + ' de ' + p[2]; }
/* «5-dic-2026» o, en inglés, «5-Dec-2026». */
function lecturaFechaCorta_(d, idioma) { var p = Utilities.formatDate(d, LECTURA_ZONA_, 'd|M|yyyy').split('|'); return p[0] + '-' + lecturaMes_(Number(p[1]), idioma).slice(0, 3) + '-' + p[2]; }
function lecturaHtml_(temas, fecha) {
  var desde = new Date(fecha.getTime() - (LECTURA_DIAS_ - 1) * 864e5), titulo = 'Lectura de la semana · ' + lecturaFechaCorta_(fecha);
  var h = ['<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>' + lecturaEsc_(titulo) + '</title>',
    '<style>body{font-family:Georgia,serif;line-height:1.5;margin:0 4%}h1{font-size:1.6em;margin:.6em 0 .2em}h2{font-size:1.3em;border-bottom:1px solid #000;padding-bottom:.2em;page-break-before:always}',
    'h2.primero{page-break-before:auto}h3{font-size:1.05em;margin:1.2em 0 .2em}p{margin:.3em 0}.f{font-size:.85em;font-style:italic}.nada{font-style:italic}a{color:#000}</style></head><body>',
    '<h1>Lectura de la semana</h1><p class="f">Del ' + lecturaEsc_(lecturaFechaLarga_(desde)) + ' al ' + lecturaEsc_(lecturaFechaLarga_(fecha)) + ' · hecha por Alma</p>',
    '<h2 class="primero">Índice</h2><ol>'];
  temas.forEach(function (t) { h.push('<li><a href="#t-' + lecturaEsc_(t.id) + '">' + lecturaEsc_(t.nombre) + '</a> (' + t.piezas.length + ')</li>'); });
  h.push('</ol>');
  temas.forEach(function (t) {
    h.push('<h2 id="t-' + lecturaEsc_(t.id) + '">' + lecturaEsc_(t.nombre) + '</h2>');
    if (!t.piezas.length) h.push('<p class="nada">Esta semana no hubo nada nuevo en sus fuentes.</p>');
    t.piezas.forEach(function (p) {
      h.push('<h3>' + lecturaEsc_(p.titulo) + '</h3><p class="f">' + lecturaEsc_(p.fuente) + ' · ' + lecturaEsc_(lecturaFechaLarga_(new Date(p.fecha))) + '</p>');
      if (p.resumen) h.push('<p>' + lecturaEsc_(p.resumen) + '</p>');
      if (/^https?:\/\//i.test(p.enlace)) h.push('<p><a href="' + lecturaEsc_(p.enlace) + '">Leer completo</a></p>');
    });
  });
  h.push('</body></html>');
  return h.join('\n');
}

/* ── Armado por partes (Juan, 30-nov-2026: con 9 temas el armado llegó al tope de 200 s y 3 temas salieron SIN la selección
   del modelo: Política trajo un fichaje de fútbol y Trading salió sin texto completo) ──
   Cada vuelta (una ejecución de Apps Script, que corta a los 6 min) arma temas mientras lleve menos de LECTURA_VUELTA_SEG_
   segundos: cada uno con el modelo, su texto completo y sus fotos, y lo guarda en el AVANCE (un JSON en el Drive del Hub).
   Lo que falta sigue en la vuelta siguiente: el activador de un solo uso lecturaSeguir (en 1 min; uno de respaldo a los
   6 min por si la vuelta se corta) y, si tampoco, el respaldo de procesarCola (lecturaRespaldo_: cada minuto mira si la
   vuelta siguiente lleva más de 4 min de atraso y la corre ahí). La edición se GUARDA (y, con
   LECTURA_CORREO = si, se manda) solo cuando están todos los temas: nunca queda una a medias como la vigente.
   · LECTURA_ARMADO = { modo (enviar: el sábado o lectura_enviar · guardar: robot lectura_armar con guardar), semana,
     ahora (la hora del armado: los 7 días se cuentan desde ella en todas las vueltas), temas (los marcados al empezar: la unión de
     todos los perfiles), perfiles (quién marcó qué, #1170 T5), hechos, intentos { tema: n }, vueltas, avance (id del JSON), turno (hasta cuándo es de la vuelta que corre: dos
     vueltas no se pisan; si una se cortó, vence sola), sigue (cuándo sale la vuelta siguiente), pausa { motivo, texto, desde }
     (5-dic-2026: con el cupo de Google en pausa de fondo o el Hub apagado por el traslado, el armado lo dice en vez de
     quedarse mudo), aviso (lo que falló al programar la vuelta siguiente), respaldos (cuántas corrió el respaldo) }.
   · Pausa por cupo (5-dic-2026: el armado del sábado se quedó 7 h en 9 de 12 temas): lecturaSeguir no arma con el cupo en
     pausa de fondo; lo anota en la pausa y se vuelve a programar en LECTURA_PAUSA_MS_ (10 min): sigue sola cuando el cupo
     baja, sin esperar a aprender (que con el cupo en pausa tampoco llega a la Lectura).
   · Reintentos: si el modelo no contesta, el tema se vuelve a intentar en la vuelta siguiente; al LECTURA_INTENTOS_ sale
     con lo más nuevo (con variedad) y, si su vuelta se cortó más veces, sin texto completo ni fotos. Más de
     LECTURA_VUELTAS_MAX_ vueltas = se deja (LECTURA_ULTIMA «error») sin tocar la edición vigente.
   · Un armado de otra semana o de hace más de 2 días se tira al empezar otro. */
var LECTURA_VUELTA_SEG_ = 120, LECTURA_PUBLICAR_SEG_ = 240, LECTURA_TURNO_SEG_ = 330, LECTURA_SEGUIR_MS_ = 60000, LECTURA_INTENTOS_ = 3, LECTURA_VUELTAS_MAX_ = 15, LECTURA_ARMADO_VIEJO_ = 2 * 864e5;
var LECTURA_PAUSA_MS_ = 10 * 60000, LECTURA_TARDE_MS_ = 4 * 60000, LECTURA_RESPALDO_SEG_ = 120;
function lecturaArmado_() { try { var s = JSON.parse(lecturaProp_('LECTURA_ARMADO') || 'null'); return s && s.avance && Array.isArray(s.temas) ? s : null; } catch (e) { return null; } }
function lecturaArmadoPoner_(st) { var P = PropertiesService.getScriptProperties(); if (st) P.setProperty('LECTURA_ARMADO', JSON.stringify(st)); else P.deleteProperty('LECTURA_ARMADO'); }
/* Lo que dice el robot (lectura_armado) del armado en curso, o null. */
function lecturaArmadoInfo_(st) {
  if (!st) return null;
  var ahora = lecturaReloj_();
  return { modo: st.modo, semana: st.semana, temas: st.temas.length, hechos: st.hechos.length, faltan: st.temas.filter(function (id) { return st.hechos.indexOf(id) < 0; }),
    vueltas: st.vueltas || 0, minutos: Math.round((ahora - Number(st.inicio || ahora)) / 6e4), corriendo: Number(st.turno || 0) > ahora, intentos: st.intentos || {},
    siguiente: st.sigue ? new Date(Number(st.sigue)).toISOString() : '', pausa: st.pausa || null, aviso: st.aviso || '', respaldos: st.respaldos || 0 };
}
/* Tira el armado (su avance va a la papelera) y su activador. */
function lecturaArmadoTirar_(st) {
  if (st && st.avance) { try { DriveApp.getFileById(st.avance).setTrashed(true); } catch (e) {} }
  lecturaArmadoPoner_(null); lecturaSeguirQuitar_();
}
/* Los enlaces (normalizados) de las 2 ediciones anteriores a esta semana: no se repiten. Nunca lanza. */
function lecturaVistos_(semana) {
  var v = {};
  try {
    lecturaIndice_().filter(function (e) { return e.semana !== semana; }).slice(0, 2).forEach(function (e) {
      var d = lecturaEdicion_(e.version);
      ((d && d.temas) || []).forEach(function (t) { (t.piezas || []).forEach(function (p) { if (p.enlace) v[lecturaUrlNorm_(p.enlace)] = 1; }); });
    });
  } catch (e) { console.error('lecturaVistos_: ' + e); }
  return v;
}
/* Empieza un armado (o sigue el de esta semana) y corre su primera vuelta. opc: { modo, ahora, deNuevo (tira el que haya),
   enCola (no corre la vuelta aquí: la deja al activador; aprender no carga con minutos de armado) }. */
function lecturaArmadoEmpezar_(opc) {
  opc = opc || {};
  var ahora = Number(opc.ahora) || lecturaReloj_(), semana = lecturaSemana_(new Date(ahora)), modo = opc.modo === 'guardar' ? 'guardar' : 'enviar';
  var ya = conCandado_(function () {
    var s = lecturaArmado_();
    if (s && !opc.deNuevo && s.semana === semana && lecturaReloj_() - Number(s.inicio || 0) < LECTURA_ARMADO_VIEJO_) {
      if (modo === 'enviar' && s.modo !== 'enviar') { s.modo = 'enviar'; lecturaArmadoPoner_(s); }   // el sábado alcanza a uno del robot: sigue, como envío
      return s;
    }
    if (s) lecturaArmadoTirar_(s);
    return null;
  }, { espera: 5000 });
  if (ya) return lecturaArmadoSeguirAhora_(opc);
  var arm = lecturaArmadoTemas_(lecturaCfg_()), activos = arm.temas, id;   // #1170 T5: los marcados de todos los perfiles
  try { id = DriveApp.createFile('Lectura · armado en curso · ' + semana + ' (Kindle).json', JSON.stringify({ temas: {}, vistos: lecturaVistos_(semana) }), 'application/json').getId(); }
  catch (e) { return { ok: false, error: 'No pude empezar el armado en el Drive del Hub: ' + String(e).slice(0, 160) }; }
  lecturaArmadoPoner_({ modo: modo, semana: semana, ahora: ahora, inicio: lecturaReloj_(), temas: activos.map(function (t) { return t.id; }), perfiles: arm.perfiles, hechos: [], intentos: {}, vueltas: 0, avance: id, turno: 0 });
  return lecturaArmadoSeguirAhora_(opc);
}
/* Sigue el armado en curso: aquí mismo o, con opc.enCola, con el activador en un segundo (si no hay una vuelta corriendo). */
function lecturaArmadoSeguirAhora_(opc) {
  if (!(opc && opc.enCola)) return lecturaArmadoVuelta_();
  var st = lecturaArmado_();
  if (st && Number(st.turno || 0) <= lecturaReloj_()) { lecturaSeguirAnotar_(st, 1000, lecturaSeguirProgramar_(1000)); lecturaArmadoPoner_(st); }
  return { ok: true, armando: true, armado: lecturaArmadoInfo_(st) };
}
/* Una vuelta. Devuelve el resultado de la edición si quedó guardada, o { ok, armando: true, armado } si sigue.
   opc.gastado (ms): lo que la ejecución ya lleva (el respaldo de procesarCola): se descuenta del tiempo de la vuelta. */
function lecturaArmadoVuelta_(opc) {
  var t1 = lecturaReloj_(), t0 = t1 - Math.max(0, Number(opc && opc.gastado) || 0);
  var st = conCandado_(function () {
    var s = lecturaArmado_(); if (!s) return null;
    if (Number(s.turno || 0) > t1) return 'ocupado';
    s.turno = t1 + LECTURA_TURNO_SEG_ * 1000; s.sigue = s.turno + 30000; s.vueltas = (Number(s.vueltas) || 0) + 1; s.intentos = s.intentos || {};
    delete s.pausa; if (opc && opc.respaldo) { s.respaldos = (Number(s.respaldos) || 0) + 1; s.aviso = opc.respaldo; }
    lecturaArmadoPoner_(s); return s;
  }, { espera: 5000, ocupado: 'ocupado' });
  if (!st) return { ok: false, error: 'No hay ninguna Lectura armándose.' };
  if (st === 'ocupado') return { ok: true, armando: true, ocupado: true, armado: lecturaArmadoInfo_(lecturaArmado_()) };
  try { cupoFuncion_('lectura'); } catch (e) {}
  if (st.vueltas > LECTURA_VUELTAS_MAX_) {
    var motivo = 'El armado no terminó en ' + LECTURA_VUELTAS_MAX_ + ' vueltas (faltaban ' + st.temas.filter(function (id) { return st.hechos.indexOf(id) < 0; }).join(', ') + '); la edición anterior sigue.';
    lecturaArmadoTirar_(st);
    try { PropertiesService.getScriptProperties().setProperty('LECTURA_ULTIMA', JSON.stringify({ estado: 'error', motivo: motivo, semana: st.semana, ts: new Date().toISOString() })); } catch (e) {}
    console.error('Lectura de la semana: ' + motivo);
    return { ok: false, error: motivo };
  }
  var errResp = lecturaSeguirProgramar_(LECTURA_TURNO_SEG_ * 1000 + 30000);   // respaldo: si esta vuelta se corta, la siguiente sale igual
  if (errResp) { st.aviso = lecturaAvisoTexto_(errResp); lecturaArmadoPoner_(st); }
  var av = lecturaDriveLeer_(st.avance);
  if (!av || typeof av.temas !== 'object' || Array.isArray(av.temas)) { av = { temas: {}, vistos: {} }; st.hechos = []; }   // el avance no se pudo leer: se rehace
  var cfg = lecturaCfg_(), porId = lecturaTemasPorId_(cfg);   // también los «Mis fuentes» de cada perfil (#1170 T5)
  st.temas = st.temas.filter(function (id) { return porId[id]; });   // un tema que se quitó a mitad del armado no se espera
  var memo = {}, guardar = function () { st.avance = lecturaDriveEscribir_(st.avance, 'Lectura · armado en curso · ' + st.semana + ' (Kindle).json', JSON.stringify(av)); };
  var pend = st.temas.filter(function (id) { return st.hechos.indexOf(id) < 0 || !av.temas[id]; });
  st.hechos = st.hechos.filter(function (id) { return av.temas[id]; });
  while (pend.length && lecturaReloj_() - t0 < LECTURA_VUELTA_SEG_ * 1000) {
    var id = pend.shift(), t = porId[id], n = (Number(st.intentos[id]) || 0) + 1;
    st.intentos[id] = n; lecturaArmadoPoner_(st);   // si la vuelta se corta aquí, el intento cuenta
    var cortado = n > LECTURA_INTENTOS_;   // su vuelta ya se cortó: sale con lo del feed, sin bajar nada más
    lecturaBajarMemo_(t.fuentes.slice(0, LECTURA_MAX_FUENTES_), memo);
    var tema = lecturaTemaElegir_(t, lecturaCandidatasTema_(t, memo, st.ahora, av.vistos), { sinIA: cortado });
    if (!tema.ia && tema.candidatas && n < LECTURA_INTENTOS_) continue;   // el modelo no contestó: otra vez en la vuelta siguiente
    lecturaCompletar_([tema], { sinCompleto: cortado, sinFotos: cortado });
    av.temas[id] = tema;
    try { guardar(); } catch (e) { delete av.temas[id]; console.error('lecturaArmadoVuelta_ avance: ' + e); break; }
    st.hechos.push(id); lecturaArmadoPoner_(st);
  }
  var faltan = st.temas.filter(function (id) { return st.hechos.indexOf(id) < 0; });
  if (!faltan.length && lecturaReloj_() - t0 < LECTURA_PUBLICAR_SEG_ * 1000) {
    var r = lecturaEdicionDe_(st.temas.map(function (id) { return av.temas[id]; }), st.ahora, st.perfiles);
    var o = lecturaPublicar_(r, { correo: st.modo === 'enviar' });
    if (o.guardada || o.enviado || !r.piezas) { lecturaArmadoTirar_(st); o.vueltas = st.vueltas; o.minutos = Math.round((lecturaReloj_() - Number(st.inicio || t0)) / 6e4); return o; }
    st.turno = 0; lecturaSeguirAnotar_(st, LECTURA_SEGUIR_MS_, lecturaSeguirProgramar_(LECTURA_SEGUIR_MS_, true)); lecturaArmadoPoner_(st);   // no se pudo guardar: otra vuelta lo reintenta
    o.armando = true; o.armado = lecturaArmadoInfo_(st); return o;
  }
  st.turno = 0; lecturaSeguirAnotar_(st, LECTURA_SEGUIR_MS_, lecturaSeguirProgramar_(LECTURA_SEGUIR_MS_, true)); lecturaArmadoPoner_(st);
  return { ok: true, armando: true, armado: lecturaArmadoInfo_(st) };
}
/* El activador de un solo uso de la vuelta siguiente: uno solo (reemplazar = el que haya se cambia por uno en ms).
   Devuelve '' si quedó programado, o el error (p. ej. el tope de activadores del proyecto): quien llama lo anota. */
function lecturaSeguirProgramar_(ms, reemplazar) {
  try {
    var ya = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'lecturaSeguir'; });
    if (ya.length && !reemplazar) return '';
    ya.forEach(function (t) { ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('lecturaSeguir').timeBased().after(ms).create();
    return '';
  } catch (e) { console.error('lecturaSeguirProgramar_: ' + e); return String(e && e.message || e).slice(0, 160) || 'error'; }
}
function lecturaAvisoTexto_(err) { return 'No pude programar la vuelta siguiente (' + err + '); el respaldo la corre en unos minutos.'; }
/* Anota en el armado cuándo sale la vuelta siguiente y si su activador no se pudo programar (no guarda: quien llama guarda). */
function lecturaSeguirAnotar_(st, ms, err) { st.sigue = lecturaReloj_() + ms; if (err) st.aviso = lecturaAvisoTexto_(err); else if (/^No pude programar/.test(st.aviso || '')) delete st.aviso; }
/* El armado no puede seguir ahora (motivo 'cupo': pausa de fondo; 'traslado': este Hub está apagado): lo anota para que
   lectura_armado lo diga y, con el cupo, se vuelve a mirar en LECTURA_PAUSA_MS_. Devuelve lo que dice el robot. */
function lecturaPausar_(motivo) {
  var pct = null;
  if (motivo === 'cupo') { try { pct = Math.round(cupoNivel_().pct); } catch (e) {} }
  var texto = motivo === 'traslado' ? 'En pausa: este Hub está apagado por el traslado a Workspace; el armado no sigue aquí.'
    : 'En pausa por el cupo de Google' + (pct != null ? ' (' + pct + ' %)' : '') + ': lo de fondo se pausa desde el 60 %. Sigue sola cuando baje; lo vuelvo a mirar cada ' + Math.round(LECTURA_PAUSA_MS_ / 60000) + ' min.';
  var err = motivo === 'cupo' ? lecturaSeguirProgramar_(LECTURA_PAUSA_MS_, true) : '';
  var st = conCandado_(function () {
    var s = lecturaArmado_(); if (!s || Number(s.turno || 0) > lecturaReloj_()) return s;
    var ahora = new Date(lecturaReloj_()).toISOString();
    s.pausa = { motivo: motivo, texto: texto, desde: s.pausa && s.pausa.motivo === motivo ? s.pausa.desde : ahora, visto: ahora };
    if (motivo === 'cupo') lecturaSeguirAnotar_(s, LECTURA_PAUSA_MS_, err); else s.sigue = 0;
    lecturaArmadoPoner_(s); return s;
  }, { espera: 5000, ocupado: null });
  console.log('Lectura de la semana: ' + texto);
  return { ok: true, armando: true, pausa: true, armado: lecturaArmadoInfo_(st || lecturaArmado_()) };
}
/* El respaldo de la vuelta siguiente (procesarCola, cada minuto; 5-dic-2026: el activador de un solo uso no corrió y el
   armado se quedó 29 min sin segunda vuelta). Sin armado solo lee una propiedad. Si la vuelta siguiente lleva más de
   LECTURA_TARDE_MS_ de atraso: con el cupo en pausa lo anota (lecturaPausar_); si no, la corre aquí mismo (si la pasada
   de procesarCola lleva menos de LECTURA_RESPALDO_SEG_; si no, en la pasada siguiente). inicio = Date.now() de la pasada. */
function lecturaRespaldo_(inicio) {
  if (!lecturaProp_('LECTURA_ARMADO')) return null;
  var st = lecturaArmado_(), ahora = lecturaReloj_();
  if (!st || Number(st.turno || 0) > ahora || ahora < Number(st.sigue || 0) + LECTURA_TARDE_MS_) return null;
  if (st.pausa && st.pausa.motivo === 'traslado') return null;
  cupoCanal_('Mejoras y fondo'); cupoFuncion_('lectura');
  if (!cupoPermite_('fondo')) return lecturaPausar_('cupo');
  var gastado = inicio ? Math.max(0, Date.now() - inicio) : 0;
  if (gastado > LECTURA_RESPALDO_SEG_ * 1000) return null;
  var tarde = Math.round((ahora - Number(st.sigue || ahora)) / 60000);
  console.error('Lectura de la semana: la vuelta siguiente no salió sola (' + tarde + ' min tarde); la corre el respaldo.');
  return lecturaArmadoVuelta_({ gastado: gastado, respaldo: 'La vuelta siguiente no salió sola (su activador no corrió; ' + tarde + ' min tarde): la corrió el respaldo de procesarCola.' });
}
function lecturaSeguirQuitar_() { try { ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'lecturaSeguir'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); }); } catch (e) {} }
/* El activador de la vuelta siguiente (lo programa lecturaArmadoVuelta_). */
function lecturaSeguir() {
  lecturaSeguirQuitar_();
  if (!lecturaArmado_()) return;
  if (typeof trasladoApagado_ === 'function' && trasladoApagado_()) { lecturaPausar_('traslado'); return; }
  cupoCanal_('Mejoras y fondo'); cupoFuncion_('lectura');
  if (!cupoPermite_('fondo')) { lecturaPausar_('cupo'); return; }   // antes salía mudo y sin activador: el armado se quedaba hasta que aprender pasara con el cupo en verde
  lecturaArmadoVuelta_();
}

/* ── Guardar (y mandar) una edición ya armada: la GUARDA para el Kindle (tablero y EPUB) y, solo con opc.correo,
   LECTURA_CORREO = si y KINDLE_EMAIL, manda el .html a Amazon. LECTURA_ULTIMA: «lista» (guardada para el Kindle),
   «enviada» (guardada y por correo), «sin enviar» (ninguna fuente trajo nada) o «error». */
function lecturaPublicar_(r, opc) {
  opc = opc || {};
  var correo = !!opc.correo && lecturaCorreo_(), para = correo ? lecturaKindle_() : '', P = PropertiesService.getScriptProperties();
  var anota = function (o) { o.ts = new Date().toISOString(); try { P.setProperty('LECTURA_ULTIMA', JSON.stringify(o)); } catch (e) {} };
  if (!r.piezas) { anota({ estado: 'sin enviar', motivo: 'ninguna fuente trajo nada de la semana', semana: r.semana }); return { ok: false, enviado: false, error: 'Ninguna fuente trajo nada de la semana.', resumen: lecturaResumenCorto_(r) }; }
  var g = lecturaGuardarDoc_(r), o = lecturaResumenCorto_(r);
  o.guardada = g.ok; o.version = g.version || ''; o.correo = correo; o.enviado = false;
  if (!g.ok) o.error_guardar = g.error;
  var aviso = '';
  if (correo && !para) aviso = lecturaProp_('KINDLE_EMAIL') ? 'KINDLE_EMAIL no es un correo de Kindle (…@kindle.com).' : 'Falta KINDLE_EMAIL: el correo de Send-to-Kindle de Juan va en las Propiedades del script o en Ajustes → Llaves.';
  if (correo && para) {
    var nombre = 'Lectura de la semana · ' + r.corta + '.html';
    var texto = acortarEnTexto_('Lectura de la semana del ' + r.fecha + ': ' + r.piezas + ' piezas en ' + r.temas.length + ' temas. Va adjunta para el Kindle.', 'correo');
    try { GmailApp.sendEmail(para, 'Lectura de la semana · ' + r.corta, texto, { name: 'Alma', attachments: [Utilities.newBlob(r.html, 'text/html', nombre)] }); o.enviado = true; o.archivo = nombre; }
    catch (e) { aviso = 'No salió el correo: ' + String(e).slice(0, 200); }
  }
  if (aviso) { o.aviso = aviso; console.error('Lectura de la semana: ' + aviso); }
  if (!g.ok && !o.enviado) { anota({ estado: 'error', motivo: String(g.error || aviso).slice(0, 200), semana: r.semana }); o.ok = false; o.error = g.error || aviso; return o; }
  anota({ estado: o.enviado ? 'enviada' : 'lista', semana: r.semana, piezas: r.piezas, version: o.version, archivo: o.archivo || '', motivo: aviso });
  o.ok = true;
  return o;
}
/* El envío del sábado (y el robot lectura_enviar): arma por partes y, al terminar, guarda y (con LECTURA_CORREO) manda. */
function lecturaEnviar_(opc) { opc = opc || {}; return lecturaArmadoEmpezar_({ modo: 'enviar', ahora: opc.ahora, enCola: opc.enCola }); }

/* ── Guardar la Lectura para el Kindle ── un JSON en el Drive del Hub (privado; textos de fuentes públicas) con lo que
   el tablero dibuja y el EPUB lleva: temas → piezas { titulo, bajada, resumen, fuente, fecha, enlace, foto, fw, fh,
   completo (cuántas letras tiene su texto completo; 0 = no se pudo traer) }. Los textos completos van en OTRO JSON del
   Drive ({ "tema.pieza": texto }, su id en doc.textos): la edición queda chica y cabe en la caché; el texto de una pieza
   se lee solo al abrir «Leer completo» (lecturaTextoDe_) y para el EPUB (lecturaTextos_).
   LECTURA_DOC = { id, version, corta, semana, n } es la de esta semana (la versión = la hora en que se armó, 14 cifras
   UTC; n = su número de edición). Ronda 8: la anterior ya NO va a la papelera: queda en el archivo (lecturaArchivar_);
   solo la misma semana armada otra vez reemplaza la suya (mismo número). */
var LECTURA_DOC_MEMO_ = null;
function lecturaVersion_(ts) { return new Date(ts).toISOString().replace(/\D/g, '').slice(0, 14); }
function lecturaGuardarDoc_(r) {
  var ts = Date.now(), version = lecturaVersion_(ts), desde = new Date(Number(r.ahora || ts) - (LECTURA_DIAS_ - 1) * 864e5);
  var idx = lecturaIndice_(), misma = idx.filter(function (e) { return e.semana === r.semana; })[0];
  while (idx.some(function (e) { return e.version === version; })) { ts += 1000; version = lecturaVersion_(ts); }   // dos en el mismo segundo: versiones distintas
  var n = misma ? misma.n : idx.reduce(function (m, e) { return Math.max(m, Number(e.n) || 0); }, 0) + 1;
  var textos = {}, nt = 0, idT = '';
  r.temas.forEach(function (t, i) { t.piezas.forEach(function (p, j) { var c = lecturaLimpio_(p.completo || '', true).slice(0, LECTURA_COMPLETO_MAX_ + 100); if (c.length >= (p.video || p.interno ? LECTURA_VIDEO_MIN_ : LECTURA_COMPLETO_MIN_)) { textos[i + '.' + j] = c; nt++; } }); });
  if (nt) { try { idT = DriveApp.createFile('Lectura · textos completos · ' + r.corta + ' (Kindle).json', JSON.stringify(textos), 'application/json').getId(); } catch (e) { idT = ''; console.error('lecturaGuardarDoc_ textos: ' + e); } }
  var doc = { v: 3, version: version, ts: ts, ahora: Number(r.ahora) || ts, n: n, semana: r.semana, fecha: r.fecha, corta: r.corta, desde: lecturaFechaLarga_(desde), textos: idT, perfiles: r.perfiles || undefined,   // perfiles: quién marcó qué (#1170 T5); ahora: la hora del armado (las fechas en inglés del EPUB, T4 kindle-ingles)
    temas: r.temas.map(function (t, i) { return { id: t.id, nombre: t.nombre, piezas: t.piezas.map(function (p, j) {
      var q = { titulo: p.titulo, bajada: p.bajada || '', resumen: p.resumen, fuente: p.fuente, fecha: p.fecha, enlace: lecturaUrlOk_(p.enlace) ? p.enlace : '', completo: idT && textos[i + '.' + j] ? textos[i + '.' + j].length : 0 };
      if (p.fw && p.fh && lecturaFotoOk_(p.foto)) { q.foto = p.foto; q.fw = p.fw; q.fh = p.fh; }
      if (p.video) q.video = 1;   // Ronda 10: «Video en YouTube» (sin enlace)
      return q;
    }) }; }) };
  var txt = JSON.stringify(doc), P = PropertiesService.getScriptProperties(), f;
  try { f = DriveApp.createFile('Lectura de la semana · ' + r.corta + ' (Kindle).json', txt, 'application/json'); }
  catch (e) { return { ok: false, error: 'No pude guardar la Lectura en el Drive del Hub: ' + String(e).slice(0, 160) }; }
  P.setProperty('LECTURA_DOC', JSON.stringify({ id: f.getId(), version: version, corta: r.corta, semana: r.semana, n: n }));
  var a = lecturaArchivar_(idx, doc, f.getId(), textos);
  if (misma && misma.id && misma.id !== f.getId()) { [misma.id, misma.textos].forEach(function (x) { if (x) { try { DriveApp.getFileById(x).setTrashed(true); } catch (e) {} } }); }
  LECTURA_DOC_MEMO_ = doc;
  if (idT) { LECTURA_TEXTOS_MEMO_[version] = textos; Object.keys(textos).forEach(function (k) { lecturaCacheTexto_(version, k, textos[k]); }); }
  try { if (txt.length < 95000) CacheService.getScriptCache().put('lectura_doc_' + version, txt, 21600); } catch (e) {}
  var o = { ok: true, version: version, n: n, textos_completos: idT ? nt : 0 };
  if (!a.ok) o.aviso_archivo = a.error;
  return o;
}
/* ── Los textos completos de una edición guardada ── */
var LECTURA_TEXTOS_MEMO_ = {};
function lecturaCacheTexto_(version, k, t) { try { if (t.length < 90000) CacheService.getScriptCache().put('lectura_c_' + version + '_' + k.replace('.', '_'), t, 21600); } catch (e) {} }
/* Todos: { "tema.pieza": texto } (memoria → Drive). {} si la edición no tiene. */
function lecturaTextos_(d) {
  if (!d || !d.textos || !/^\d{14}$/.test(String(d.version))) return {};
  var v = String(d.version);
  if (LECTURA_TEXTOS_MEMO_[v]) return LECTURA_TEXTOS_MEMO_[v];
  var m = lecturaDriveLeer_(d.textos);
  m = m && typeof m === 'object' && !Array.isArray(m) ? m : {};
  Object.keys(m).forEach(function (k) { if (typeof m[k] === 'string') lecturaCacheTexto_(v, k, m[k]); });
  return (LECTURA_TEXTOS_MEMO_[v] = m);
}
/* El de una pieza (caché 6 h → todos): texto o ''. Para «Leer completo» (kmLectura_). d puede ser la vista de un perfil
   (lecturaVista_): t es el número del tema en esa vista. */
function lecturaTextoDe_(d, t, p) {
  if (!d || !d.textos || !/^\d{14}$/.test(String(d.version))) return '';
  t = lecturaRealI_(d, t);
  var c = null; try { c = CacheService.getScriptCache().get('lectura_c_' + d.version + '_' + Number(t) + '_' + Number(p)); } catch (e) { c = null; }
  if (typeof c === 'string' && c) return c;
  return String(lecturaTextos_(d)[Number(t) + '.' + Number(p)] || '');
}
function lecturaDocInfo_() { try { var i = JSON.parse(lecturaProp_('LECTURA_DOC') || 'null'); return i && i.id && /^\d{14}$/.test(String(i.version)) ? i : null; } catch (e) { return null; } }

/* ── El archivo de ediciones (Ronda 8 · Revista: «poder leer newsletters anteriores: ir hacia atrás y buscar información») ──
   Cada edición sigue en su JSON del Drive del Hub y el archivo guarda dos índices, también en el Drive (privados), cuyos
   ids van en LECTURA_ARCHIVO = { indice, busqueda }:
   · indice: [{ n, version, id (su JSON), semana, ts, piezas, temas: [nombres], titulares: [3], portada: [tema, pieza] |
     null }], la más nueva primero, hasta LECTURA_ARCHIVO_MAX_ (las más viejas se van a la papelera);
   · busqueda: [[n, tema, pieza, título, texto sin tildes ni mayúsculas (título, bajada, resumen, fuente y tema)], …].
   Nada de esto va al repo. La primera vez, la Lectura guardada de antes entra como la edición 1 (lecturaMigrar_). */
var LECTURA_ARCHIVO_MAX_ = 160, LECTURA_INDICE_MEMO_ = null, LECTURA_BUSQUEDA_MEMO_ = null, LECTURA_EDICIONES_MEMO_ = {};
function lecturaArchivoIds_() { try { var a = JSON.parse(lecturaProp_('LECTURA_ARCHIVO') || 'null'); return a && typeof a === 'object' ? a : {}; } catch (e) { return {}; } }
function lecturaDriveLeer_(id) { try { return JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8')); } catch (e) { console.error('lecturaDriveLeer_: ' + e); return null; } }
function lecturaDriveEscribir_(id, nombre, txt) {
  if (id) { try { DriveApp.getFileById(id).setContent(txt); return id; } catch (e) {} }
  return DriveApp.createFile(nombre, txt, 'application/json').getId();
}
function lecturaCacheJson_(clave, txt) { try { var c = CacheService.getScriptCache(); if (txt.length < 95000) c.put(clave, txt, 21600); else c.remove(clave); } catch (e) {} }
function lecturaIndice_() {
  if (LECTURA_INDICE_MEMO_) return LECTURA_INDICE_MEMO_;
  var ids = lecturaArchivoIds_(), l = null;
  try { var c = CacheService.getScriptCache().get('lectura_indice'); if (c) l = JSON.parse(c); } catch (e) { l = null; }
  if (!Array.isArray(l) && ids.indice) { l = lecturaDriveLeer_(ids.indice); if (Array.isArray(l)) lecturaCacheJson_('lectura_indice', JSON.stringify(l)); }
  if (!Array.isArray(l)) l = ids.indice ? [] : lecturaMigrar_();
  return (LECTURA_INDICE_MEMO_ = l);
}
function lecturaBusqueda_() {
  if (LECTURA_BUSQUEDA_MEMO_) return LECTURA_BUSQUEDA_MEMO_;
  var ids = lecturaArchivoIds_(), l = null;
  try { var c = CacheService.getScriptCache().get('lectura_busqueda'); if (c) l = JSON.parse(c); } catch (e) { l = null; }
  if (!Array.isArray(l) && ids.busqueda) { l = lecturaDriveLeer_(ids.busqueda); if (Array.isArray(l)) lecturaCacheJson_('lectura_busqueda', JSON.stringify(l)); }
  return (LECTURA_BUSQUEDA_MEMO_ = Array.isArray(l) ? l : []);
}
function lecturaArchivoGuardar_(indice, busqueda) {
  var ids = lecturaArchivoIds_(), ti = JSON.stringify(indice), tb = JSON.stringify(busqueda);
  ids.indice = lecturaDriveEscribir_(ids.indice, 'Lectura · archivo de ediciones (Kindle).json', ti);
  ids.busqueda = lecturaDriveEscribir_(ids.busqueda, 'Lectura · búsqueda (Kindle).json', tb);
  PropertiesService.getScriptProperties().setProperty('LECTURA_ARCHIVO', JSON.stringify({ indice: ids.indice, busqueda: ids.busqueda }));
  LECTURA_INDICE_MEMO_ = indice; LECTURA_BUSQUEDA_MEMO_ = busqueda;
  lecturaCacheJson_('lectura_indice', ti); lecturaCacheJson_('lectura_busqueda', tb);
}
/* La entrada del índice y las filas de búsqueda de una edición. */
function lecturaEntrada_(d, id) {
  var tit = [], portada = null, piezas = 0;
  (d.temas || []).forEach(function (t, i) { (t.piezas || []).forEach(function (q, j) { piezas++; if (j === 0 && tit.length < 3) tit.push(String(q.titulo || '').slice(0, 140)); if (!portada && q.fw && q.foto) portada = [i, j]; }); });
  if (tit.length < 3) (d.temas || []).forEach(function (t) { (t.piezas || []).slice(1).forEach(function (q) { if (tit.length < 3) tit.push(String(q.titulo || '').slice(0, 140)); }); });
  var e = { n: Number(d.n) || 1, version: String(d.version), id: id, semana: d.semana || '', ts: Number(d.ts) || 0, piezas: piezas,
    temas: (d.temas || []).map(function (t) { return String(t.nombre || '').slice(0, 60); }), titulares: tit, portada: portada };
  if (d.textos) e.textos = String(d.textos);
  /* #1170 T5 · para que cada perfil vea solo lo suyo en el archivo: los ids de los temas, quién marcó qué (en índices) y,
     por tema, [piezas, la primera pieza con foto o -1, el titular de la primera (corto)]. */
  e.ids = (d.temas || []).map(function (t) { return String(t.id || ''); });
  var pf = lecturaPfIndices_(d); if (pf) e.pf = pf;
  e.tt = (d.temas || []).map(function (t) { var ps = t.piezas || [], f = -1; ps.some(function (q, j) { if (q.fw && q.foto) { f = j; return true; } return false; }); return [ps.length, f, String((ps[0] || {}).titulo || '').slice(0, 60)]; });
  return e;
}

/* ── Lo que ve cada perfil de una edición (#1170 T5) ── */
/* doc.perfiles ({ pid: [ids] }) → { pid: [índices de sus temas en la edición] }, o null en una edición de antes. */
function lecturaPfIndices_(d) {
  if (!d || !d.perfiles || typeof d.perfiles !== 'object') return null;
  var ids = (d.temas || []).map(function (t) { return String((t && t.id) || ''); }), o = {};
  Object.keys(d.perfiles).forEach(function (pid) { if (Array.isArray(d.perfiles[pid])) o[pid] = d.perfiles[pid].map(function (id) { return ids.indexOf(String(id)); }).filter(function (i) { return i >= 0; }); });
  return o;
}
/* Los temas de una edición que ve un perfil: sus índices en la edición, en orden, hasta LECTURA_MAX_EDICION_ (sus marcados y
   la portada «Nuestra semana» del principal).
   · pf = quién marcó qué al armarla ({ pid: [índices] }): el perfil ve lo que marcó entonces (estable toda la semana:
     el Kindle guarda sus páginas para leer sin internet).
   · Un perfil que no estaba al armarla ve los temas de la edición que marca ahora (fav, sus marcados; ids = los ids de
     los temas, o null en una entrada vieja del archivo: entonces nada).
   · Una edición de antes de los perfiles (pf null) era toda del principal: él la ve entera. */
function lecturaVisibles_(ids, pf, pid, n, fav) {
  pid = lecturaPid_(pid);
  var l = [];
  if (pf && Array.isArray(pf[pid])) l = pf[pid];
  else if (!pf && pid === LECTURA_PRINCIPAL_) for (var i = 0; i < n; i++) l.push(i);
  else if (ids) {
    var f = fav || lecturaFavoritos_(null, pid);
    if (lecturaIdioma_(pid) === 'en') f = f.map(function (id) { return ids.indexOf(id + LECTURA_EN_) >= 0 ? id + LECTURA_EN_ : id; });   // T4: su tema en inglés si la edición lo trae
    ids.forEach(function (id, k) { if (f.indexOf(id) >= 0) l.push(k); });
  }
  return l.filter(function (x, k) { return x === Math.floor(x) && x >= 0 && x < n && l.indexOf(x) === k; }).sort(function (a, b) { return a - b; }).slice(0, LECTURA_MAX_EDICION_);
}
function lecturaVisiblesEntrada_(e, pid, fav) { return lecturaVisibles_(Array.isArray(e.ids) ? e.ids : null, e.pf && typeof e.pf === 'object' ? e.pf : null, pid, (e.temas || []).length, fav); }
/* ¿Ese perfil ve algo de una entrada del archivo? Una de antes de los perfiles (sin pf) es toda del principal. */
function lecturaVeEntrada_(e, pid, fav) { return !(e.pf && typeof e.pf === 'object') && lecturaPid_(pid) === LECTURA_PRINCIPAL_ || lecturaVisiblesEntrada_(e, pid, fav).length > 0; }
/* La edición como la ve un perfil: los mismos datos con solo sus temas, numerados 0…n-1; t._i = su número en la edición
   (para los textos completos, que se guardan por ese número). Sin pid, la del principal. Un perfil en inglés (T4) ve los
   nombres de los temas en inglés (también los de una edición armada en español). */
function lecturaVista_(d, pid, fav) {
  if (!d || !Array.isArray(d.temas)) return d;
  var vis = lecturaVisibles_(d.temas.map(function (t) { return String((t && t.id) || ''); }), lecturaPfIndices_(d), pid, d.temas.length, fav);
  var o = Object.assign({}, d), idioma = lecturaIdioma_(pid);
  o.temas = vis.map(function (i) { var t = Object.assign({}, d.temas[i], { _i: i }); if (idioma === 'en') t.nombre = lecturaTemaTexto_(t, 'nombre', 'en'); return t; });
  return o;
}
/* El número de verdad de un tema de una vista (o el mismo, en una edición sin vista). */
function lecturaRealI_(d, t) { var x = d && d.temas && d.temas[Number(t)]; return x && x._i != null ? Number(x._i) : Number(t); }
/* Las filas de búsqueda de una edición: título, bajada, resumen, fuente y tema y, del texto completo (textos), sus
   palabras distintas de 3 letras o más que no estén ya (en el orden en que aparecen, hasta 3000 letras por pieza). */
var LECTURA_BUSCA_TEXTO_ = 3000;
function lecturaBuscables_(d, textos) {
  var l = [];
  (d.temas || []).forEach(function (t, i) { (t.piezas || []).forEach(function (q, j) {
    var base = lecturaNorm_(lecturaLimpio_([q.titulo, q.bajada, q.resumen, q.fuente, t.nombre].join(' '), false)).slice(0, 1200), mas = '', ya = {};
    (' ' + base + ' ').split(' ').forEach(function (w) { ya[w] = 1; });
    var c = textos && textos[i + '.' + j];
    if (c) lecturaNorm_(c).split(' ').some(function (w) { if (w.length < 3 || ya[w]) return false; ya[w] = 1; if (mas.length + w.length + 1 > LECTURA_BUSCA_TEXTO_) return true; mas += ' ' + w; return false; });
    l.push([Number(d.n) || 1, i, j, lecturaLimpio_(q.titulo, false).slice(0, 200), base + mas]);
  }); });
  return l;
}
/* Pone una edición en el archivo (la misma semana o versión se reemplaza). Nunca lanza: { ok } o { ok: false, error }. */
function lecturaArchivar_(idx, d, id, textos) {
  try {
    var e = lecturaEntrada_(d, id), l = (idx || []).filter(function (x) { return x.semana !== e.semana && x.version !== e.version && x.n !== e.n; });
    l.unshift(e); l.sort(function (a, b) { return b.n - a.n; });
    var fuera = l.slice(LECTURA_ARCHIVO_MAX_); l = l.slice(0, LECTURA_ARCHIVO_MAX_);
    fuera.forEach(function (x) { [x.id, x.textos].forEach(function (y) { if (y) { try { DriveApp.getFileById(y).setTrashed(true); } catch (err) {} } }); });
    var vivos = {}; l.forEach(function (x) { vivos[x.n] = 1; });
    var b = lecturaBusqueda_().filter(function (x) { return vivos[x[0]] && x[0] !== e.n; }).concat(lecturaBuscables_(d, textos));
    lecturaArchivoGuardar_(l, b);
    return { ok: true, n: e.n };
  } catch (err) { console.error('lecturaArchivar_: ' + err); return { ok: false, error: 'No pude guardar el archivo de ediciones: ' + String(err).slice(0, 160) }; }
}
/* Antes de la Ronda 8 solo había una edición (LECTURA_DOC): entra como la 1. */
function lecturaMigrar_() {
  var i = lecturaDocInfo_(), d = i ? lecturaDoc_() : null;
  if (!d) return [];
  d.n = Number(d.n) || Number(i.n) || 1;
  var e = lecturaEntrada_(d, i.id);
  try { lecturaArchivoGuardar_([e], lecturaBuscables_(d)); } catch (err) { console.error('lecturaMigrar_: ' + err); }
  return [e];
}
/* Una edición por su versión (14 cifras) o por su número: la de esta semana sale de lecturaDoc_; las anteriores, de la
   memoria, la caché (6 h) o su JSON del Drive. null si no está en el archivo. */
function lecturaEdicion_(clave) {
  var porVersion = /^\d{14}$/.test(String(clave)), info = lecturaDocInfo_();
  var e = lecturaIndice_().filter(function (x) { return porVersion ? x.version === String(clave) : x.n === Number(clave); })[0];
  if (info && (porVersion ? info.version === String(clave) : e && e.version === info.version || !e && Number(info.n || 1) === Number(clave))) return lecturaDoc_();
  if (!e) return null;
  if (LECTURA_EDICIONES_MEMO_[e.version]) return LECTURA_EDICIONES_MEMO_[e.version];
  var txt = null; try { txt = CacheService.getScriptCache().get('lectura_doc_' + e.version); } catch (x) {}
  var d = null;
  if (txt) { try { d = JSON.parse(txt); } catch (x) { d = null; } }
  if (!d) { d = lecturaDriveLeer_(e.id); if (d) lecturaCacheJson_('lectura_doc_' + e.version, JSON.stringify(d)); }
  if (!d || !Array.isArray(d.temas)) return null;
  d.version = e.version; d.n = e.n;
  return (LECTURA_EDICIONES_MEMO_[e.version] = d);
}
/* Buscar en todas las ediciones: cada palabra (sin tildes ni mayúsculas, 2 letras o más, hasta 6) tiene que estar en el
   título, la bajada, el resumen, la fuente, el tema o el texto completo. Lo más nuevo primero; hasta 200. */
function lecturaBuscar_(q, pid) {
  var palabras = lecturaNorm_(String(q == null ? '' : q).replace(/_/g, ' ')).split(' ').filter(function (w) { return w.length >= 2; }).slice(0, 6);
  /* #1170 T5: solo las ediciones y los temas que ve ese perfil; t es el número del tema en SU vista. */
  var fav = lecturaFavoritos_(null, pid), por = {}, n = 0, idioma = lecturaIdioma_(pid);
  lecturaIndice_().forEach(function (e) {
    var todo = !(e.pf && typeof e.pf === 'object') && lecturaPid_(pid) === LECTURA_PRINCIPAL_, vis = todo ? null : lecturaVisiblesEntrada_(e, pid, fav);   // todo: una de antes, del principal
    if (todo || vis.length) { por[e.n] = { e: e, vis: vis }; n++; }
  });
  if (!palabras.length) return { ok: true, palabras: [], ediciones: n, total: 0, resultados: [] };
  var res = lecturaBusqueda_().filter(function (x) { var t = ' ' + x[4] + ' ', v = por[x[0]]; return v && (!v.vis || v.vis.indexOf(x[1]) >= 0) && palabras.every(function (w) { return t.indexOf(w) >= 0; }); });
  res.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1] || a[2] - b[2]; });
  return { ok: true, palabras: palabras, ediciones: n, total: res.length, resultados: res.slice(0, 200).map(function (x) {
    var v = por[x[0]], e = v.e; return { n: x[0], t: v.vis ? v.vis.indexOf(x[1]) : x[1], p: x[2], titulo: x[3], tema: lecturaTemaTexto_({ id: (e.ids || [])[x[1]], nombre: (e.temas || [])[x[1]] }, 'nombre', idioma), ts: e.ts, version: e.version };
  }) };
}
/* La dirección de la foto de una pieza de una edición guardada, para el Worker (GET /lectura/foto/…). Solo lo guardado y,
   #1170 T5, solo de un tema que ve ese perfil (t = su número en la vista del perfil). */
function lecturaFotoUrl_(version, t, p, pid) {
  if (!/^\d{14}$/.test(String(version)) || !/^\d{1,2}$/.test(String(t)) || !/^\d{1,2}$/.test(String(p))) return { ok: false, estado: 404, error: 'Esa foto no existe.' };
  var d = null; try { d = lecturaVista_(lecturaEdicion_(String(version)), pid); } catch (e) { d = null; }
  var tema = d && (d.temas || [])[Number(t)], q = tema && (tema.piezas || [])[Number(p)];
  return q && q.fw && lecturaFotoOk_(q.foto) ? { ok: true, url: q.foto } : { ok: false, estado: 404, error: 'Esa foto no existe.' };
}

/* La última Lectura guardada (o null): memoria → caché (6 h) → Drive. */
function lecturaDoc_() {
  var i = lecturaDocInfo_(); if (!i) return null;
  if (LECTURA_DOC_MEMO_ && LECTURA_DOC_MEMO_.version === i.version) return LECTURA_DOC_MEMO_;
  var txt = null, cache = null;
  try { cache = CacheService.getScriptCache(); txt = cache.get('lectura_doc_' + i.version); } catch (e) {}
  if (!txt) {
    try { txt = DriveApp.getFileById(i.id).getBlob().getDataAsString('UTF-8'); } catch (e) { console.error('lecturaDoc_: ' + e); return null; }
    try { if (cache && txt.length < 95000) cache.put('lectura_doc_' + i.version, txt, 21600); } catch (e) {}
  }
  var d = null; try { d = JSON.parse(txt); } catch (e) { return null; }
  if (!d || !Array.isArray(d.temas)) return null;
  d.version = i.version;
  if (!d.n && i.n) d.n = Number(i.n);
  return (LECTURA_DOC_MEMO_ = d);
}

/* ── El EPUB para KOReader (Worker GET /lectura.epub) ── tengo = la versión que el Kindle ya tiene: si es la misma, igual
   (el Worker contesta 304 y no se arma nada). Sin Lectura guardada (o sin temas de ese perfil), version vacía (204).
   pid (#1170 T5): el libro lleva solo los temas de ese perfil (lecturaVista_; caché por versión y temas). */
function lecturaParaKindle_(tengo, pid) {
  var d0 = lecturaDoc_(), d = lecturaVista_(d0, pid);   // #1170 T5: solo los temas de ese perfil
  if (!d || !d.temas.length) return { ok: true, version: '' };
  var o = { ok: true, version: d.version, fecha: d.corta };
  if (tengo && tengo === d.version) { o.igual = true; return o; }
  var familia = lecturaPid_(pid) !== LECTURA_PRINCIPAL_, idioma = lecturaIdioma_(pid);   // el libro de un Kindle de familia no dice «Spacio» (su autor es «Alma»); T4: en el idioma de su llave
  var k = 'lectura_epub_' + d.version + (d.temas.length === d0.temas.length ? '' : 'v' + d.temas.map(function (t) { return t._i; }).join('-')) + (familia ? 'f' : '') + (idioma === 'en' ? 'en' : ''), b64 = lecturaCacheGrandeLeer_(k);
  if (!b64) {
    b64 = Utilities.base64Encode(lecturaEpub_(d, familia, idioma).map(function (b) { return b > 127 ? b - 256 : b; }));
    lecturaCacheGrande_(k, b64);
  }
  o.epub = b64;
  return o;
}
/* Un texto de más de 100 KB en la caché (6 h): en trozos de 90 000 letras (hasta 40) y la cuenta en la clave misma. */
function lecturaCacheGrande_(k, t) {
  try {
    var c = CacheService.getScriptCache(), n = Math.ceil(t.length / 90000);
    if (n > 40) return;
    for (var i = 0; i < n; i++) c.put(k + '_' + i, t.slice(i * 90000, (i + 1) * 90000), 21600);
    c.put(k, 'trozos:' + n, 21600);
  } catch (e) {}
}
function lecturaCacheGrandeLeer_(k) {
  try {
    var c = CacheService.getScriptCache(), m = /^trozos:(\d+)$/.exec(String(c.get(k) || ''));
    if (!m) return null;
    var out = '';
    for (var i = 0; i < Number(m[1]); i++) { var x = c.get(k + '_' + i); if (typeof x !== 'string') return null; out += x; }
    return out;
  } catch (e) { return null; }
}
/* Texto seguro para XML: escapado y sin los caracteres de control que XML no acepta. */
function lecturaX_(s) { return lecturaEsc_(String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')); }
function lecturaUtf8_(s) {
  var b = []; s = String(s);
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i);
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) { var d2 = s.charCodeAt(i + 1); if (d2 >= 0xDC00 && d2 <= 0xDFFF) { c = 0x10000 + ((c - 0xD800) << 10) + (d2 - 0xDC00); i++; } }
    if (c >= 0xD800 && c <= 0xDFFF) c = 0xFFFD;
    if (c < 0x80) b.push(c);
    else if (c < 0x800) b.push(0xC0 | c >> 6, 0x80 | c & 63);
    else if (c < 0x10000) b.push(0xE0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63);
    else b.push(0xF0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63);
  }
  return b;
}
var LECTURA_CRC_ = null;
function lecturaCrc_(b) {
  if (!LECTURA_CRC_) { LECTURA_CRC_ = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; LECTURA_CRC_[n] = c >>> 0; } }
  var x = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) x = LECTURA_CRC_[(x ^ b[i]) & 255] ^ (x >>> 8);
  return (x ^ 0xFFFFFFFF) >>> 0;
}
/* Un zip SIN comprimir (método 0): el primero, mimetype, como pide EPUB. archivos: [[nombre, texto]] → bytes (0 a 255). */
function lecturaZip_(archivos, ts) {
  var d = new Date(ts), hora = (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1), dia = ((d.getUTCFullYear() - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate();
  var out = [], central = [], u16 = function (a, v) { a.push(v & 255, v >>> 8 & 255); }, u32 = function (a, v) { a.push(v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255); };
  archivos.forEach(function (f) {
    var nombre = lecturaUtf8_(f[0]), datos = lecturaUtf8_(f[1]), crc = lecturaCrc_(datos), pos = out.length, cab = [];
    u32(cab, 0x04034b50); u16(cab, 10); u16(cab, 0); u16(cab, 0); u16(cab, hora); u16(cab, dia); u32(cab, crc); u32(cab, datos.length); u32(cab, datos.length); u16(cab, nombre.length); u16(cab, 0);
    Array.prototype.push.apply(out, cab); Array.prototype.push.apply(out, nombre); for (var i = 0; i < datos.length; i++) out.push(datos[i]);
    var c = []; u32(c, 0x02014b50); u16(c, 20); u16(c, 10); u16(c, 0); u16(c, 0); u16(c, hora); u16(c, dia); u32(c, crc); u32(c, datos.length); u32(c, datos.length); u16(c, nombre.length); u16(c, 0); u16(c, 0); u16(c, 0); u16(c, 0); u32(c, 0); u32(c, pos);
    central.push(c.concat(nombre));
  });
  var ini = out.length, largo = 0;
  central.forEach(function (c) { largo += c.length; for (var i = 0; i < c.length; i++) out.push(c[i]); });
  var e = []; u32(e, 0x06054b50); u16(e, 0); u16(e, 0); u16(e, archivos.length); u16(e, archivos.length); u32(e, largo); u32(e, ini); u16(e, 0);
  return out.concat(e);
}
/* El libro: portada con el índice, un XHTML por tema, nav (EPUB 3) y toc.ncx (para lectores viejos), con cada pieza en
   el índice. Cada pieza: titular, fuente y fecha, bajada, el resumen y, debajo, su TEXTO COMPLETO (Juan, 30-nov-2026:
   «en lugar de un link, el texto de los artículos»); sin enlaces ni QR. Sin texto completo, lo dice en una línea.
   idioma (T4 kindle-ingles, lecturaIdioma_): «en» = los textos fijos y las fechas en inglés y lang/xml:lang/dc:language
   «en»; sin idioma, el libro en español de siempre. */
function lecturaEpub_(d, familia, idioma) {
  var i18 = idioma === 'en' ? 'en' : 'es', ts = Number(d.ts) || Date.now(), ah = new Date(Number(d.ahora) || ts);
  var hasta = i18 === 'en' ? lecturaFechaLarga_(ah, 'en') : d.fecha || '', desde = i18 === 'en' ? lecturaFechaLarga_(new Date(ah.getTime() - (LECTURA_DIAS_ - 1) * 864e5), 'en') : d.desde || '';
  var titulo = kiT_(i18, 'Lectura de la semana') + ' · ' + (i18 === 'en' ? lecturaFechaCorta_(ah, 'en') : d.corta), x = lecturaX_, textos = {};
  try { textos = lecturaTextos_(d); } catch (e) { textos = {}; }
  var L = function (t) { return lecturaLimpio_(t, false); };
  var xhtml = function (t, cuerpo) { return '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="' + i18 + '" lang="' + i18 + '">\n<head><meta charset="UTF-8"/><title>' + x(t) + '</title><link rel="stylesheet" type="text/css" href="estilo.css"/></head>\n<body>\n' + cuerpo + '\n</body>\n</html>\n'; };
  var temas = (d.temas || []).slice(0, LECTURA_MAX_EDICION_), archivos = [['mimetype', 'application/epub+zip'],
    ['META-INF/container.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">\n<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>\n</container>\n'],
    ['OEBPS/estilo.css', 'body{font-family:serif;line-height:1.45;margin:0 3%}h1{font-size:1.6em;margin:.8em 0 .2em}h2{font-size:1.35em;border-bottom:1px solid #000;padding-bottom:.2em}h3{font-size:1.15em;margin:1.3em 0 .15em;page-break-before:always}h3.primera{page-break-before:auto}p{margin:.35em 0}.f{font-size:.85em;font-style:italic}.b{font-style:italic}.nada{font-style:italic}.r{font-size:.95em;border-left:2px solid #000;padding-left:.6em;margin:.6em 0}.e{font-size:.75em;letter-spacing:.12em;text-transform:uppercase;margin-top:1em}.c p{text-indent:1.2em;margin:0}.c p.p1{text-indent:0}.sep{text-align:center;margin:1em 0}a{color:#000}\n']];
  var indice = temas.map(function (t, i) { return '<li><a href="tema-' + (i + 1) + '.xhtml">' + x(L(t.nombre)) + '</a> (' + (t.piezas || []).length + ')</li>'; }).join('\n');
  archivos.push(['OEBPS/portada.xhtml', xhtml(titulo, '<h1>' + x(kiT_(i18, 'Lectura de la semana')) + '</h1>\n<p class="f">' + x(kiT_(i18, 'Del {desde} al {hasta} · hecha por Alma', { desde: desde, hasta: hasta })) + '</p>\n<h2>' + x(kiT_(i18, 'Temas')) + '</h2>\n<ol>\n' + indice + '\n</ol>')]);
  temas.forEach(function (t, i) {
    var c = ['<h2>' + x(L(t.nombre)) + '</h2>'];
    if (!(t.piezas || []).length) c.push('<p class="nada">' + x(kiT_(i18, 'Esta semana no hubo nada nuevo en sus fuentes.')) + '</p>');
    (t.piezas || []).forEach(function (p, j) {
      c.push('<h3 id="p' + (j + 1) + '"' + (j ? '' : ' class="primera"') + '>' + x(L(p.titulo)) + '</h3>', '<p class="f">' + x(L(p.fuente)) + (p.video ? ' · ' + x(kiT_(i18, 'Video en YouTube')) : '') + (p.fecha ? ' · ' + x(lecturaFechaLarga_(new Date(p.fecha), i18)) : '') + '</p>');
      if (p.bajada) c.push('<p class="b">' + x(L(p.bajada)) + '</p>');
      if (p.resumen) c.push('<p class="r">' + x(L(p.resumen)) + '</p>');
      var ps = String(textos[(t._i != null ? t._i : i) + '.' + j] || '').split('\n\n').map(L).filter(Boolean);   // t._i: su número en la edición (lecturaVista_)
      if (ps.length) c.push('<p class="e">' + x(kiT_(i18, 'Texto completo')) + '</p>', '<div class="c">' + ps.map(function (q, k) { return '<p' + (k ? '' : ' class="p1"') + '>' + x(q) + '</p>'; }).join('\n') + '</div>', '<p class="sep">· · ·</p>');
      else c.push('<p class="nada">' + x(kiT_(i18, 'No se pudo traer el texto completo de esta pieza: queda el resumen.')) + '</p>');
    });
    archivos.push(['OEBPS/tema-' + (i + 1) + '.xhtml', xhtml(L(t.nombre), c.join('\n'))]);
  });
  var nav = '<nav epub:type="toc" id="toc"><h1>' + x(kiT_(i18, 'Índice')) + '</h1>\n<ol>\n<li><a href="portada.xhtml">' + x(kiT_(i18, 'Lectura de la semana')) + '</a></li>\n' + temas.map(function (t, i) {
    var sub = (t.piezas || []).map(function (p, j) { return '<li><a href="tema-' + (i + 1) + '.xhtml#p' + (j + 1) + '">' + x(L(p.titulo)) + '</a></li>'; }).join('');
    return '<li><a href="tema-' + (i + 1) + '.xhtml">' + x(L(t.nombre)) + '</a>' + (sub ? '<ol>' + sub + '</ol>' : '') + '</li>';
  }).join('\n') + '\n</ol></nav>';
  archivos.push(['OEBPS/nav.xhtml', xhtml(kiT_(i18, 'Índice'), nav)]);
  var uid = 'urn:spacioam:lectura:' + d.version, orden = 0, punto = function (id, txt, src, hijos) { orden++; return '<navPoint id="' + id + '" playOrder="' + orden + '"><navLabel><text>' + x(txt) + '</text></navLabel><content src="' + src + '"/>' + (hijos || []).map(function (h) { return h(); }).join('') + '</navPoint>'; };
  var puntos = [punto('portada', kiT_(i18, 'Lectura de la semana'), 'portada.xhtml')].concat(temas.map(function (t, i) {
    return punto('tema' + (i + 1), L(t.nombre), 'tema-' + (i + 1) + '.xhtml', (t.piezas || []).map(function (p, j) { return function () { return punto('t' + (i + 1) + 'p' + (j + 1), L(p.titulo), 'tema-' + (i + 1) + '.xhtml#p' + (j + 1)); }; }));
  }));
  archivos.push(['OEBPS/toc.ncx', '<?xml version="1.0" encoding="UTF-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1" xml:lang="' + i18 + '">\n<head><meta name="dtb:uid" content="' + x(uid) + '"/><meta name="dtb:depth" content="2"/><meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head>\n<docTitle><text>' + x(titulo) + '</text></docTitle>\n<navMap>\n' +
    puntos.join('\n') + '\n</navMap>\n</ncx>\n']);
  var items = ['<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>', '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>', '<item id="css" href="estilo.css" media-type="text/css"/>', '<item id="portada" href="portada.xhtml" media-type="application/xhtml+xml"/>']
    .concat(temas.map(function (t, i) { return '<item id="tema' + (i + 1) + '" href="tema-' + (i + 1) + '.xhtml" media-type="application/xhtml+xml"/>'; }));
  var spine = ['<itemref idref="portada"/>'].concat(temas.map(function (t, i) { return '<itemref idref="tema' + (i + 1) + '"/>'; }));
  archivos.push(['OEBPS/content.opf', '<?xml version="1.0" encoding="UTF-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="' + i18 + '">\n<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">\n<dc:identifier id="uid">' + x(uid) + '</dc:identifier>\n<dc:title>' + x(titulo) + '</dc:title>\n<dc:creator>' + (familia ? 'Alma' : 'Alma · Spacio AM') + '</dc:creator>\n<dc:language>' + i18 + '</dc:language>\n<meta property="dcterms:modified">' + new Date(ts).toISOString().slice(0, 19) + 'Z</meta>\n</metadata>\n<manifest>\n' + items.join('\n') + '\n</manifest>\n<spine toc="ncx">\n' + spine.join('\n') + '\n</spine>\n</package>\n']);
  return lecturaZip_(archivos, ts);
}

/* ── Cuándo ── la semana se nombra por su sábado (en Madrid). */
function lecturaSemana_(d) {
  var dia = Number(Utilities.formatDate(d, LECTURA_ZONA_, 'u'));   // 1 lunes … 7 domingo
  return Utilities.formatDate(new Date(d.getTime() - (dia === 7 ? 1 : dia === 6 ? 0 : dia + 1) * 864e5), LECTURA_ZONA_, 'yyyy-MM-dd');
}
/* Sábado desde las 7 o domingo (Madrid), una vez por semana: empieza el armado por partes. Con un armado en curso (de
   esta semana o del robot), lo sigue. opc.enCola (aprender): no arma aquí, deja la vuelta al activador lecturaSeguir.
   Devuelve null si no tocaba nada. */
function lecturaSiToca_(ahora, opc) {
  opc = opc || {};
  if (lecturaProp_('LECTURA_ACTIVA') === '0') return null;
  var d = new Date(ahora || lecturaReloj_()), dia = Number(Utilities.formatDate(d, LECTURA_ZONA_, 'u')), hora = Number(Utilities.formatDate(d, LECTURA_ZONA_, 'H'));
  var seguir = function () { return lecturaArmado_() ? lecturaArmadoSeguirAhora_(opc) : null; };
  if (!(dia === 6 && hora >= 7 || dia === 7)) return seguir();
  var semana = lecturaSemana_(d), P = PropertiesService.getScriptProperties();
  var mia = conCandado_(function () { if (P.getProperty('LECTURA_SEMANA') === semana) return false; P.setProperty('LECTURA_SEMANA', semana); return true; }, { espera: 5000, ocupado: false });
  if (!mia) return seguir();
  return lecturaEnviar_({ ahora: d.getTime(), enCola: opc.enCola });
}
/* El activador semanal (sábado 7:00 de Madrid). */
function lecturaSemanal() {
  if (typeof trasladoApagado_ === 'function' && trasladoApagado_()) return;
  cupoCanal_('Mejoras y fondo'); cupoFuncion_('lectura');
  /* Con el cupo en pausa de fondo, empieza el armado sin armar nada (enCola): queda a la vista en lectura_armado, con su
     pausa, y sigue solo cuando el cupo baja (lecturaSeguir). Empezarlo no va a internet. */
  lecturaSiToca_(null, cupoPermite_('fondo') ? {} : { enCola: true });
}
/* Idempotente: deja exactamente un activador lecturaSemanal. true si lo creó. */
function lecturaAsegurarActivador_() {
  if (lecturaProp_('LECTURA_ACTIVA') === '0') return false;
  var ya = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'lecturaSemanal'; });
  ya.slice(1).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  if (ya.length) return false;
  ScriptApp.newTrigger('lecturaSemanal').timeBased().onWeekDay(ScriptApp.WeekDay.SATURDAY).atHour(7).nearMinute(0).inTimezone(LECTURA_ZONA_).create();
  return true;
}
/* Para correr a mano en el editor (o con el robot lectura_instalar). */
function lecturaInstalar() { var r = { ok: true, creado: lecturaAsegurarActivador_() }; console.log(JSON.stringify(r)); return r; }

/* ── Cambiar fuentes y temas ── */
/* Prueba una dirección: un RSS o Atom con piezas, o una página que anuncie el suyo (<link rel="alternate">). Dice
   cuántas piezas trae, cuántas son de los últimos 7 días, cuántas son video y la fecha de la más nueva. */
function lecturaProbarInfo_(url, l, xml) {
  var ahora = Date.now(), ult = l.reduce(function (m, x) { return Math.max(m, x.fecha || 0); }, 0), cab = String(xml || '').split(/<(item|entry)\b/i)[0];
  return { ok: true, url: url, canal: lecturaTexto_(lecturaEtiqueta_(cab, ['title'])).slice(0, 120), ultimos: l.slice(0, 3).map(function (x) { return x.titulo.slice(0, 120); }), items: l.length, recientes: lecturaRecientes_(l, ahora).length, videos: l.filter(function (x) { return x.video; }).length, ultima: ult ? new Date(ult).toISOString().slice(0, 10) : '' };
}
function lecturaProbar_(url) {
  if (!lecturaUrlOk_(url)) return { ok: false, error: 'Falta la dirección (https://…) del sitio o de su RSS.' };
  var leer = function (u) { try { var r = uf_(u, { muteHttpExceptions: true, followRedirects: true }); return r.getResponseCode() === 200 ? r.getContentText() : null; } catch (e) { return null; } };
  var t = leer(url);
  if (t === null) return { ok: false, error: 'No pude abrir ' + url + '.' };
  if (lecturaEsFeed_(t)) { var l1 = lecturaParsear_(t, ''); return l1.length ? lecturaProbarInfo_(url, l1, t) : { ok: false, error: 'Ese RSS no trae piezas.' }; }
  var tag = (t.match(/<link\b[^>]*>/gi) || []).filter(function (l) { return /rel\s*=\s*["']alternate["']/i.test(l) && /application\/(rss|atom)\+xml/i.test(l); })[0];
  var href = tag && (/\bhref\s*=\s*["']([^"']+)["']/i.exec(tag) || [])[1];
  if (!href) return { ok: false, error: 'Esa página no tiene RSS ni Atom. Busca la dirección de su feed.' };
  href = lecturaTexto_(href);
  if (!/^https?:\/\//i.test(href)) href = (/^(https?:\/\/[^\/]+)/i.exec(url) || [])[1] + (href.charAt(0) === '/' ? '' : '/') + href;
  if (!lecturaUrlOk_(href)) return { ok: false, error: 'El RSS que anuncia esa página no es una dirección válida.' };
  var t2 = leer(href), l2 = t2 !== null && lecturaEsFeed_(t2) ? lecturaParsear_(t2, '') : [];
  if (!l2.length) return { ok: false, error: 'La página anuncia un RSS (' + href + ') pero no responde con piezas.' };
  return lecturaProbarInfo_(href, l2, t2);
}
/* { tema, url, nombre, quitar, sin_probar } → agrega (probada) o quita una fuente. */
function lecturaFuente_(b) {
  b = b || {};
  var c = lecturaCfg_(), url = String(b.url || '').trim(), nombre = lecturaTexto_(b.nombre).slice(0, 80);
  if (b.quitar) {
    var temas = b.tema ? [lecturaTemaDe_(c, b.tema)].filter(Boolean) : c.temas;
    if (b.tema && !temas.length) return { ok: false, error: 'No encontré el tema «' + b.tema + '».', temas: c.temas.map(function (t) { return t.nombre; }) };
    var quitadas = [];
    temas.forEach(function (t) {
      t.fuentes = t.fuentes.filter(function (f) {
        var es = url ? lecturaUrlNorm_(f.url) === lecturaUrlNorm_(url) : nombre && lecturaNorm_(f.nombre) === lecturaNorm_(nombre);
        if (es) quitadas.push(f.nombre + ' (' + t.nombre + ')');
        return !es;
      });
    });
    if (!quitadas.length) return { ok: false, error: 'No encontré esa fuente.' };
    var g = lecturaGuardar_(c); if (!g.ok) return g;
    return { ok: true, quitadas: quitadas };
  }
  var t = lecturaTemaDe_(c, b.tema);
  if (!t) return { ok: false, error: b.tema ? 'No encontré el tema «' + b.tema + '».' : 'Falta el tema.', temas: c.temas.map(function (x) { return x.nombre; }) };
  if (!lecturaUrlOk_(url)) return { ok: false, error: 'Falta la dirección (https://…) del sitio o de su RSS.' };
  if (t.fuentes.length >= LECTURA_MAX_FUENTES_) return { ok: false, error: 'El tema ya tiene ' + LECTURA_MAX_FUENTES_ + ' fuentes: quita una antes.' };
  var ya = function (u) { return t.fuentes.some(function (f) { return lecturaUrlNorm_(f.url) === lecturaUrlNorm_(u); }); };
  if (ya(url)) return { ok: true, ya_estaba: true, tema: t.nombre };
  var p = b.sin_probar ? { ok: true, url: url, sinProbar: true } : lecturaProbar_(url);
  if (!p.ok) return { ok: false, error: p.error };
  if (ya(p.url)) return { ok: true, ya_estaba: true, tema: t.nombre };
  var f = { nombre: nombre || (/^https?:\/\/(?:www\.)?([^\/]+)/i.exec(p.url) || [])[1] || 'Fuente', url: p.url };
  if (!p.sinProbar) f.v = 1;
  t.fuentes.push(f);
  var g2 = lecturaGuardar_(c); if (!g2.ok) return g2;
  return { ok: true, agregada: f.nombre, url: f.url, tema: t.nombre, verificado: !!f.v, piezas_en_el_feed: p.items || 0 };
}
/* { tema, enfoque, linea, piezas, nombre_nuevo, quitar } → agrega, cambia (también su nombre) o quita un tema. Un tema
   del catálogo quitado queda en «quitados» (no vuelve solo); uno nuevo entra marcado si hay lugar en Mis temas. */
function lecturaTema_(b) {
  b = b || {};
  var c = lecturaCfg_(), nombre = lecturaTexto_(b.tema).slice(0, 80);
  if (!nombre) return { ok: false, error: 'Falta el nombre del tema.' };
  var t = lecturaTemaDe_(c, nombre);
  if (b.quitar) {
    if (!t) return { ok: false, error: 'No encontré el tema «' + nombre + '».', temas: c.temas.map(function (x) { return x.nombre; }) };
    c.temas = c.temas.filter(function (x) { return x !== t; });
    if (lecturaCatalogoIds_()[t.id] && c.quitados.indexOf(t.id) < 0) c.quitados.push(t.id);
    var g = lecturaGuardar_(c); return g.ok ? { ok: true, quitado: t.nombre } : g;
  }
  var nuevo = !t;
  if (nuevo) {
    if (c.temas.length >= LECTURA_MAX_TEMAS_) return { ok: false, error: 'Ya hay ' + LECTURA_MAX_TEMAS_ + ' temas: quita uno antes.' };
    var id = lecturaNorm_(nombre).replace(/ /g, '-').slice(0, 30) || 'tema';
    while (c.temas.some(function (x) { return x.id === id; })) id += '-2';
    t = { id: id, nombre: nombre, enfoque: '', fuentes: [] }; c.temas.push(t);
    c.quitados = c.quitados.filter(function (x) { return x !== id; });
  }
  if (b.nombre_nuevo) {
    var nn = lecturaTexto_(b.nombre_nuevo).slice(0, 80);
    if (!nn) return { ok: false, error: 'El nombre nuevo está vacío.' };
    if (c.temas.some(function (x) { return x !== t && lecturaNorm_(x.nombre) === lecturaNorm_(nn); })) return { ok: false, error: 'Ya hay otro tema que se llama «' + nn + '».' };
    t.nombre = nn;   // el id no cambia: las ediciones guardadas siguen igual
  }
  if (b.enfoque) t.enfoque = lecturaTexto_(b.enfoque).slice(0, 300);
  if (b.linea) t.linea = lecturaTexto_(b.linea).slice(0, 70);
  if (Number(b.piezas) >= 1) t.piezas = Math.min(8, Math.round(Number(b.piezas)));
  var fav0 = nuevo ? lecturaFavoritos_(lecturaCfg_()) : null;   // los marcados de antes de agregarlo
  var g2 = lecturaGuardar_(c); if (!g2.ok) return g2;
  var o = { ok: true, tema: t.nombre, nuevo: nuevo, fuentes: t.fuentes.length, aviso: t.fuentes.length ? '' : 'El tema no tiene fuentes todavía: agrégale al menos una con su RSS.' };
  if (nuevo) {
    if (fav0.length < LECTURA_MAX_ACTIVOS_) { var fm = lecturaFavoritosPoner_(fav0.concat([t.id])); o.marcado = !!fm.ok; }
    else { o.marcado = false; o.aviso_mis_temas = 'No quedó marcado: ya hay ' + LECTURA_MAX_ACTIVOS_ + ' temas marcados (el máximo). Desmarca uno en Mis temas.'; }
  }
  return o;
}

/* ── Herramienta lectura_ajustar del chat de Alma (agente.js): solo el principal ──
   Sin datos: los temas (marcados o no) y sus fuentes. tema solo: lo agrega (quitar: lo quita). Con url o nombre: la fuente
   de ese tema. Ronda 10 · Mis temas: tema con «+» o «-» delante («+ciencia, -crianza») marca o desmarca (sin un campo
   nuevo: el tope de las herramientas del chat no sube); favoritos («política, trading») reemplaza la lista. */
function lecturaHerramienta_(adm, inp) {
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal cambia su Lectura de la semana.' };
  inp = inp || {};
  if (inp.favoritos) return lecturaFavoritosCambiar_(inp.favoritos);
  if (!inp.url && !inp.nombre && /^\s*[+-]/.test(String(inp.tema || ''))) return lecturaFavoritosCambiar_(inp.tema);
  if (!inp.tema && !inp.url && !inp.nombre) { var v = lecturaCfgVer_(); return { ok: true, max_marcados: v.max_marcados, marcar: 'tema «+a, -b» marca o desmarca; solo los marcados entran el sábado (hasta ' + v.max_marcados + ')', temas: v.temas.map(function (t) { return { tema: t.nombre, marcado: t.marcado, fuentes: t.fuentes.map(function (f) { return f.nombre; }) }; }), kindle_listo: !!v.para_el_kindle, correo_amazon: v.correo }; }
  if (inp.url || inp.nombre) return lecturaFuente_({ tema: inp.tema, url: inp.url, nombre: inp.nombre, quitar: !!inp.quitar });
  return lecturaTema_({ tema: inp.tema, quitar: !!inp.quitar });
}

/* ── La revista en el tablero del Kindle (Ronda 8; la dibuja kindlerevista.js, que no lee nada) ──
   kmLectura_({ nav }) arma los datos ya limpios de lo que se ve. nav (X-Kindle-Lectura, lo valida LECTURA_NAV_RX_):
   «» el índice de esta semana · «e47» el índice de la edición 47 · «t2», «t2p1», «t2k3» un tema (su página, o la página
   donde empieza su pieza 3), con «e47» delante si es de otra edición · «t2k3c0» el TEXTO COMPLETO de la pieza 3 del tema
   2 (su página 0; «Leer completo ›», Juan 30-nov-2026) · «a0» el archivo (página 0) · «q0_renta_corta» la
   búsqueda (página 0; solo letras y números sin tildes, unidas con _, hasta 40). Son textos de fuentes públicas: se quitan
   etiquetas, enlaces y correos (kmLecturaTexto_), pero no las cifras. Ninguna foto viaja: solo si la pieza tiene (fw, fh)
   y su clave [versión, tema, pieza] para el hueco. La nota destacada del índice rota cada 3 h entre las piezas con foto,
   sin repetir hasta pasar por todas (lecturaDestacada_).
   Ronda 10 · Mis temas: «mt» la pantalla con TODOS los temas del catálogo y los marcados; «mt<hex>» la misma con otra
   selección sin guardar (el bit i = el tema i; tocar una tarjeta pide la máscara con ese bit cambiado). «Listo» no es un
   nav: es la zona «mg<hex>», que el Kindle manda por POST /accion (kxAccion_ lectura_temas) y solo entonces se guarda.
   Todos los temas (Juan, 1-dic-2026: «el botón que dice 5 temas más no se puede presionar»): «n» (o «e47n») es la
   pantalla con todos los temas de la edición; el índice la abre con «N temas más ›» abajo, al lado de «Archivos ›». */
var LECTURA_NAV_RX_ = /^(?:(?:e(\d{1,3}))?(?:t(\d{1,2})(?:p(\d{1,3})|k(\d{1,2})(?:c(\d{1,3}))?)?)?|a(\d{1,3})|q(\d{1,3})_([a-z0-9_]{1,40})|mt([0-9a-f]{0,5})|(?:e(\d{1,3}))?n)$/;
var LECTURA_ROTA_MS_ = 3 * 3600e3;
function lecturaNavOk_(s) { return typeof s === 'string' && LECTURA_NAV_RX_.test(s); }
function kmLecturaTexto_(t, n) {
  return lecturaLimpio_(t, false).replace(/\S+@\S+\.\S+/g, ' ').replace(/(?:https?:\/\/|www\.)\S+/gi, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 200);
}
/* El texto completo para el tablero: limpio, por párrafos (una línea en blanco entre ellos), sin direcciones ni correos. */
function kmLecturaParrafos_(t) {
  return lecturaLimpio_(t, true).split('\n\n').map(function (p) { return p.replace(/\S+@\S+\.\S+/g, ' ').replace(/(?:https?:\/\/|www\.)\S+/gi, ' ').replace(/\s+/g, ' ').trim(); })
    .filter(function (p) { return p && !/^[·\s]*$/.test(p); }).join('\n\n').slice(0, LECTURA_COMPLETO_MAX_ + 200);
}
/* «22 – 28 nov» y «22 – 28 de noviembre de 2026»: la semana que termina el día en que se armó (Madrid). En inglés (T4):
   «Nov 22 – 28» y «November 22 – 28, 2026». */
function lecturaRango_(ts, idioma) {
  var f = function (t) { var x = Utilities.formatDate(new Date(t), LECTURA_ZONA_, 'yyyy-MM-dd').split('-'); return { a: Number(x[0]), m: Number(x[1]), d: Number(x[2]) }; };
  var b = f(ts), a = f(ts - (LECTURA_DIAS_ - 1) * 864e5), M = LECTURA_MESES_, c = function (m) { return M[m - 1].slice(0, 3); };
  if (idioma === 'en') {
    var me = function (m) { return lecturaMes_(m, 'en'); }, ce = function (m) { return me(m).slice(0, 3); };
    return { corto: a.m === b.m ? ce(b.m) + ' ' + a.d + ' – ' + b.d : ce(a.m) + ' ' + a.d + ' – ' + ce(b.m) + ' ' + b.d,
      largo: a.m === b.m ? me(b.m) + ' ' + a.d + ' – ' + b.d + ', ' + b.a : me(a.m) + ' ' + a.d + (a.a !== b.a ? ', ' + a.a : '') + ' – ' + me(b.m) + ' ' + b.d + ', ' + b.a };
  }
  return { corto: a.m === b.m ? a.d + ' – ' + b.d + ' ' + c(b.m) : a.d + ' ' + c(a.m) + ' – ' + b.d + ' ' + c(b.m),
    largo: a.m === b.m ? a.d + ' – ' + b.d + ' de ' + M[b.m - 1] + ' de ' + b.a : a.d + ' de ' + M[a.m - 1] + (a.a !== b.a ? ' de ' + a.a : '') + ' – ' + b.d + ' de ' + M[b.m - 1] + ' de ' + b.a };
}
/* La pieza destacada del índice: entre las que tienen foto (si ninguna, entre todas), un orden fijo por edición y cada
   3 h la siguiente. [tema, pieza] o null. */
function lecturaDestacada_(d, ahora) {
  var c = [], h = function (x) { var v = 7; for (var i = 0; i < x.length; i++) v = (v * 31 + x.charCodeAt(i)) % 1000003; return v; };
  (d.temas || []).forEach(function (t, i) { (t.piezas || []).forEach(function (q, j) { if (q.fw && q.foto) c.push([i, j]); }); });
  if (!c.length) (d.temas || []).forEach(function (t, i) { (t.piezas || []).forEach(function (q, j) { c.push([i, j]); }); });
  if (!c.length) return null;
  c.sort(function (a, b) { return h(d.version + a.join('.')) - h(d.version + b.join('.')) || a[0] - b[0] || a[1] - b[1]; });
  return c[Math.floor(Number(ahora) / LECTURA_ROTA_MS_) % c.length];
}
function kmLecturaPieza_(q, i, j, idioma) {
  q = q || {};
  var o = { t: i, p: j, titulo: kmLecturaTexto_(q.titulo, 200) || kiT_(idioma || 'es', 'Sin título'), bajada: kmLecturaTexto_(q.bajada, 220), fuente: kmLecturaTexto_(q.fuente, 60),
    fecha: isFinite(Number(q.fecha)) ? Number(q.fecha) : 0, resumen: kmLecturaTexto_(q.resumen, 1400), completo: Number(q.completo) > 0 };
  if (q.fw && q.fh && q.foto) { o.fw = Math.round(Number(q.fw)) || 0; o.fh = Math.round(Number(q.fh)) || 0; }
  if (q.video) o.video = true;   // Ronda 10: «Video en YouTube»
  return o;
}
/* Mis temas (Ronda 10): todos los temas del catálogo con su línea y si están marcados (los guardados o, con hex, la
   selección que se está armando), cuántos se pueden marcar y si cambió algo. */
function kmLecturaMisTemas_(hex, pid) {
  var c = lecturaCfg_(), lista = lecturaCatalogoDe_(c, pid), fav = lecturaFavoritos_(c, pid), guardada = 0, n = lista.length, idioma = lecturaIdioma_(pid);   // #1170 T5: el catálogo y los marcados de ese perfil; T4: en su idioma
  lista.forEach(function (t, i) { if (fav.indexOf(t.id) >= 0) guardada |= 1 << i; });
  var m = /^[0-9a-f]{1,5}$/.test(String(hex || '')) ? parseInt(hex, 16) & (Math.pow(2, n) - 1) : guardada;
  return { que: 'mistemas', max: LECTURA_MAX_ACTIVOS_, mascara: m, guardada: guardada, cambio: m !== guardada,
    temas: lista.map(function (t, i) { return { nombre: kmLecturaTexto_(lecturaTemaTexto_(t, 'nombre', idioma), 48) || kiT_(idioma, 'Tema'), linea: kmLecturaTexto_(idioma === 'en' ? lecturaTemaTexto_(t, 'linea', 'en') : t.linea || t.enfoque, 70), marcado: !!(m & (1 << i)) }; }) };
}
/* Lo que el dibujo sabe de una edición: número, versión (para las fotos), fechas, temas y piezas (idioma: el del Kindle, T4). */
function kmLecturaEdicion_(d, idx, idioma) {
  var e = (idx || []).filter(function (x) { return x.version === String(d.version); })[0];
  var ts = Number(d.ts) || (e && e.ts) || 0, r = ts ? lecturaRango_(ts, idioma) : { corto: kmLecturaTexto_(d.corta, 20), largo: kmLecturaTexto_(d.fecha, 40) };
  var temas = (d.temas || []).slice(0, LECTURA_MAX_EDICION_).map(function (t, i) { return { nombre: kmLecturaTexto_(t.nombre, 48) || kiT_(idioma || 'es', 'Tema'), piezas: (Array.isArray(t.piezas) ? t.piezas : []).slice(0, 8), i: i }; });
  return { n: Number(d.n) || (e && e.n) || 1, version: String(d.version), rango: r.corto, rangoLargo: r.largo,
    piezas: temas.reduce(function (n, t) { return n + t.piezas.length; }, 0), temas: temas };
}
/* Una edición del archivo para la lista (y su miniatura), como la ve ese perfil (#1170 T5: sus temas, sus titulares, sus
   piezas y su foto, con el número del tema en su vista). Una entrada de antes de los perfiles, como siempre. */
function kmLecturaEntrada_(e, pid, fav, idioma) {
  var o = { n: Number(e.n) || 0, rango: e.ts ? lecturaRango_(e.ts, idioma || lecturaIdioma_(pid)).corto : '', piezas: Math.round(Number(e.piezas) || 0),
    titulares: (e.titulares || []).slice(0, 3).map(function (x) { return kmLecturaTexto_(x, 140); }).filter(Boolean),
    foto: Array.isArray(e.portada) && /^\d{14}$/.test(String(e.version)) ? [String(e.version), Number(e.portada[0]) || 0, Number(e.portada[1]) || 0] : null };
  if (!Array.isArray(e.tt)) return o;
  var vis = lecturaVisiblesEntrada_(e, pid, fav), tt = vis.map(function (i) { return Array.isArray(e.tt[i]) ? e.tt[i] : [0, -1, '']; });
  o.piezas = tt.reduce(function (n, x) { return n + (Math.round(Number(x[0])) || 0); }, 0);
  o.titulares = tt.map(function (x) { return kmLecturaTexto_(x[2], 140); }).filter(Boolean).slice(0, 3);
  o.foto = null;
  tt.some(function (x, k) { if (Number(x[1]) >= 0 && /^\d{14}$/.test(String(e.version))) { o.foto = [String(e.version), k, Number(x[1])]; return true; } return false; });
  return o;
}
/* La Lectura de la semana para el tablero: { kindle (hay correo del Kindle), ultima: { estado, fecha, piezas }, temas:
   [nombres de la configuración], doc: { version, n, desde, fecha, corta, piezas, temas: [{ nombre, n }] } | null, ver }.
   ver.que: «indice» { ed, pre, temas, destacada, anteriores, mas } · «tema» { ed, pre, tema: { i, nombre, pagina, k,
   siguiente, piezas } } · «completo» { ed, pre, tema: { i, nombre }, pieza (con texto: el texto completo o ''), pagina }
   · «todos» { ed, pre, temas } · «archivo» { pagina, ediciones } · «busqueda» { texto, pagina, total, ediciones, resultados }.
   pre = «» en la edición de esta semana o «e47» en otra (va delante de las zonas).
   o.perfil (#1170 T5, kpfPerfil_ de la llave; sin él, el principal): todo sale de la vista de ese perfil (lecturaVista_):
   sus temas, sus ediciones del archivo y su búsqueda; elegir = no marcó ningún tema todavía. */
function kmLectura_(o) {
  o = o || {};
  var pid = lecturaPid_(o.perfil), r = { kindle: false, ultima: null, temas: [], doc: null, ver: null, elegir: false }, fav = [], idioma = lecturaIdioma_(pid);   // T4: los textos en el idioma de su llave
  try { r.kindle = lecturaKindle_() !== ''; } catch (e) {}
  try { fav = lecturaFavoritos_(null, pid); r.elegir = !fav.length; r.temas = lecturaActivos_(null, pid).slice(0, LECTURA_MAX_ACTIVOS_).map(function (t) { return kmLecturaTexto_(lecturaTemaTexto_(t, 'nombre', idioma), 34); }).filter(Boolean); } catch (e) {}
  var nav0 = lecturaNavOk_(String(o.nav || '')) ? String(o.nav || '') : '', mt = /^mt([0-9a-f]{0,5})$/.exec(nav0);
  if (mt) { try { r.ver = kmLecturaMisTemas_(mt[1], pid); } catch (e) { console.error('kmLecturaMisTemas_: ' + e); } }
  try {
    var u = JSON.parse(PropertiesService.getScriptProperties().getProperty('LECTURA_ULTIMA') || 'null');
    if (u && u.ts) r.ultima = { estado: ['enviada', 'lista', 'sin enviar', 'error'].indexOf(u.estado) >= 0 ? u.estado : '', fecha: Date.parse(u.ts) || null, piezas: Math.round(Number(u.piezas) || 0) };
  } catch (e) {}
  var d = null; try { d = lecturaVista_(lecturaDoc_(), pid, fav); } catch (e) { console.error('kmLectura_: ' + e); }
  if (!d || !Array.isArray(d.temas) || !d.temas.length || !/^\d{14}$/.test(String(d.version))) return r;
  var idx = []; try { idx = lecturaIndice_() || []; } catch (e) { idx = []; }
  var act = kmLecturaEdicion_(d, idx, idioma);
  r.doc = { version: act.version, n: act.n, desde: kmLecturaTexto_(d.desde, 40), fecha: kmLecturaTexto_(d.fecha, 40), corta: kmLecturaTexto_(d.corta, 20),
    rango: act.rango, piezas: act.piezas, temas: act.temas.map(function (t) { return { nombre: t.nombre, n: t.piezas.length }; }) };
  if (r.ver) return r;   // Mis temas
  var nav = lecturaNavOk_(String(o.nav || '')) ? String(o.nav || '') : '', m = LECTURA_NAV_RX_.exec(nav) || [];
  var otras = idx.filter(function (e) { return e.version !== act.version && lecturaVeEntrada_(e, pid, fav); });
  var entrada = function (e) { return kmLecturaEntrada_(e, pid, fav, idioma); };
  if (m[10] !== undefined) m[1] = m[10];   // «e47n»: todos los temas de la edición 47
  if (m[6] !== undefined) { r.ver = { que: 'archivo', pagina: Number(m[6]), ediciones: otras.map(entrada) }; return r; }
  if (m[7] !== undefined) {
    var b = lecturaBuscar_(m[8], pid);
    r.ver = { que: 'busqueda', texto: b.palabras.join(' '), pagina: Number(m[7]), total: b.total, ediciones: b.ediciones, resultados: b.resultados.map(function (x) {
      return { n: x.n, t: x.t, p: x.p, titulo: kmLecturaTexto_(x.titulo, 200) || kiT_(idioma, 'Sin título'), tema: kmLecturaTexto_(x.tema, 40), rango: x.ts ? lecturaRango_(x.ts, idioma).corto : '' };
    }) };
    return r;
  }
  var ed = act, dd = d;
  if (m[1] !== undefined && Number(m[1]) !== act.n && otras.some(function (e) { return e.n === Number(m[1]); })) {   // solo una edición que ese perfil ve
    var d2 = null; try { d2 = lecturaVista_(lecturaEdicion_(Number(m[1])), pid, fav); } catch (e) { d2 = null; }
    if (d2 && d2.temas.length) { dd = d2; ed = kmLecturaEdicion_(d2, idx, idioma); }
  }
  var pre = ed.n === act.n ? '' : 'e' + ed.n;
  if (/^(?:e\d{1,3})?n$/.test(nav)) {   // Todos los temas de la edición
    r.ver = { que: 'todos', ed: { n: ed.n, version: ed.version, rango: ed.rango, rangoLargo: ed.rangoLargo, piezas: ed.piezas }, pre: pre,
      temas: ed.temas.map(function (t) { return { nombre: t.nombre, n: t.piezas.length }; }) };
    return r;
  }
  var temaDe = function (i) { var t = ed.temas[i]; return t ? t.piezas.map(function (q, j) { return kmLecturaPieza_(q, i, j, idioma); }) : []; };
  if (m[5] !== undefined && ed.temas[Number(m[2])] && ed.temas[Number(m[2])].piezas[Number(m[4])]) {   // «Leer completo»: el artículo entero de una pieza
    var ic = Number(m[2]), jc = Number(m[4]), qc = ed.temas[ic].piezas[jc], tx = '';
    try { tx = Number(qc.completo) > 0 ? lecturaTextoDe_(dd, ic, jc) : ''; } catch (e) { tx = ''; }
    var pz = kmLecturaPieza_(qc, ic, jc, idioma); pz.texto = kmLecturaParrafos_(tx);
    r.ver = { que: 'completo', ed: { n: ed.n, version: ed.version, rango: ed.rango }, pre: pre, tema: { i: ic, nombre: ed.temas[ic].nombre }, pieza: pz, pagina: Number(m[5]) };
    return r;
  }
  if (m[2] !== undefined && ed.temas[Number(m[2])]) {
    var i = Number(m[2]), sig = -1;
    for (var k = i + 1; k < ed.temas.length; k++) if (ed.temas[k].piezas.length) { sig = k; break; }
    r.ver = { que: 'tema', ed: { n: ed.n, version: ed.version, rango: ed.rango }, pre: pre, tema: { i: i, nombre: ed.temas[i].nombre, pagina: m[3] !== undefined ? Number(m[3]) : 0,
      k: m[4] !== undefined ? Number(m[4]) : -1, siguiente: sig, piezas: temaDe(i) } };
    return r;
  }
  var dest = lecturaDestacada_(dd, Date.now()), antes = otras.filter(function (e) { return e.n < ed.n; }).slice(0, pre ? 2 : 3).map(entrada);
  r.ver = { que: 'indice', ed: { n: ed.n, version: ed.version, rango: ed.rango, rangoLargo: ed.rangoLargo, piezas: ed.piezas }, pre: pre,
    temas: ed.temas.map(function (t) { return { nombre: t.nombre, n: t.piezas.length }; }),
    destacada: dest ? Object.assign(kmLecturaPieza_(ed.temas[dest[0]].piezas[dest[1]], dest[0], dest[1], idioma), { tema: ed.temas[dest[0]].nombre }) : null,
    anteriores: antes, archivo: otras.length };
  return r;
}

/* ── Lectura sin internet (Ronda 9, Juan 30-nov-2026: «Que esté todo precargado… El newsletter de la semana se debe poder
   ver localmente, sin internet: se baja una vez, se guarda. Y todos los de semanas anteriores que estén ahí visualmente,
   con las imágenes cargadas, pero los artículos completos habrá que cargarlos») ──
   El MAPA de la Lectura (op «lectura_mapa», Worker GET /lectura/mapa): todo lo que el Kindle puede guardar, para que
   sepa qué bajar sin adivinar. { ok, version (la de esta semana: el contexto de todas las páginas), n, archivo (páginas
   del archivo a<p>), ediciones: [{ n, v, temas: [[páginas, [la página donde empieza cada pieza], [páginas del texto
   completo de cada pieza] (solo la de esta semana)], …], fotos: [[tema, pieza], …] }] } — primero la de esta semana y
   luego hasta LECTURA_MAPA_ANTES_ anteriores (las más nuevas). Las páginas se cuentan con el MISMO reparto que dibuja
   (krPaginas_ de kindlerevista.js, que no depende del tamaño de la imagen), así «t2k3» es «t2p<inicio>» y el Kindle no
   baja dos veces la misma página. Caché de 6 h por versión (una edición guardada no cambia). Nada de esto lleva
   direcciones: las fotos se nombran por [tema, pieza] y el Worker las baja (lecturaFotoUrl_). */
var LECTURA_MAPA_ANTES_ = 8, LECTURA_MAPA_V_ = 3;   // V_: súbelo si cambia el reparto de páginas (krPaginas_) o lo que lleva (3: el de cada perfil, #1170 T5)
/* Una edición en el mapa: sus temas (páginas, inicio de cada pieza y, si completos, las páginas del texto completo). */
function lecturaMapaEdicion_(p, d, idx, completos, idioma) {
  var ed = kmLecturaEdicion_(d, idx, idioma), fotos = [];
  var temas = ed.temas.map(function (t, i) {
    var piezas = t.piezas.map(function (q, j) { var o = kmLecturaPieza_(q, i, j, idioma); if (o.fw) fotos.push([i, j]); return o; });
    if (!piezas.length) return [0, []];
    var pags = krPaginas_(p, { tema: { i: i, nombre: t.nombre, piezas: piezas }, ed: ed, pre: '' });
    var x = [pags.length, piezas.map(function (q) { for (var k = 0; k < pags.length; k++) if (pags[k].j === q.p) return k; return 0; })];
    if (completos) x.push(piezas.map(function (q, j) {
      if (!q.completo) return 0;
      var tx = ''; try { tx = lecturaTextoDe_(d, i, j); } catch (e) { tx = ''; }
      var pz = Object.assign({}, q, { texto: kmLecturaParrafos_(tx) });
      return krPaginas_(p, { tema: { nombre: t.nombre, piezas: [pz] }, ed: ed, pre: '', completo: true, volver: [kiT_(idioma || 'es', 'Volver'), 'temas'] }).length;
    }));
    return x;
  });
  return { n: ed.n, v: ed.version, temas: temas, fotos: fotos, todos: ed.temas.length > KR_INDICE_TEMAS_ ? 1 : 0 };   // todos: el índice enlaza «n»
}
function lecturaMapa_(pid) {
  /* #1170 T5: el mapa de ESE perfil (sus temas, sus ediciones), con la caché por perfil y por sus marcados. */
  var fav = lecturaFavoritos_(null, pid), d = lecturaVista_(lecturaDoc_(), pid, fav), idioma = lecturaIdioma_(pid);   // T4: contado con los textos de su idioma
  if (!d || !Array.isArray(d.temas) || !d.temas.length || !/^\d{14}$/.test(String(d.version))) return { ok: true, version: '' };
  var idx = []; try { idx = lecturaIndice_() || []; } catch (e) { idx = []; }
  var act = kmLecturaEdicion_(d, idx, idioma), otras = idx.filter(function (e) { return e.version !== act.version && lecturaVeEntrada_(e, pid, fav); });
  var clave = 'lectura_mapa_' + LECTURA_MAPA_V_ + '_' + act.version + '_' + otras.length + '_' + lecturaPid_(pid) + '_' + fav.join('.').replace(/[^a-z0-9.-]/gi, '').slice(0, 120) + (idioma === 'en' ? '_en' : ''), cache = null;
  try { cache = CacheService.getScriptCache(); var c = cache.get(clave); if (c) return JSON.parse(c); } catch (e) {}
  var p = ktPincel_({ w: KT_W_, h: KT_H_ }), eds = [lecturaMapaEdicion_(p, d, idx, true, idioma)];
  otras.filter(function (e) { return Number(e.n) < act.n; }).slice(0, LECTURA_MAPA_ANTES_).forEach(function (e) {
    var d2 = null; try { d2 = lecturaVista_(lecturaEdicion_(e.version), pid, fav); } catch (x) { d2 = null; }
    if (d2 && Array.isArray(d2.temas) && d2.temas.length) eds.push(lecturaMapaEdicion_(p, d2, idx, false, idioma));
  });
  var o = { ok: true, version: act.version, n: act.n, archivo: Math.max(1, Math.ceil(otras.length / KR_ARCHIVO_POR_)), ediciones: eds };
  try { var t = JSON.stringify(o); if (cache && t.length < 95000) cache.put(clave, t, 21600); } catch (e) {}
  return o;
}
/* Cuánto pesa guardar la Lectura (robot «lectura_mapa», solo lee): páginas y fotos de esta semana y de las anteriores. */
function lecturaMapaResumen_(m) {
  var cuenta = function (e, completos) { var n = 1; (e.temas || []).forEach(function (t) { n += t[0] || 0; if (completos) (t[2] || []).forEach(function (c) { n += c; }); }); return n; };
  var eds = m.ediciones || [];
  return { ok: true, version: m.version || '', n: m.n || 0, semana: eds[0] ? { paginas: cuenta(eds[0], true) + (m.archivo || 0), fotos: eds[0].fotos.length } : null,
    anteriores: eds.slice(1).map(function (e) { return { n: e.n, paginas: cuenta(e, false), fotos: e.fotos.length }; }) };
}

/* ── Robot (dsBotApi_) ── */
function lecturaRobot_(b) {
  switch (b.action) {
    case 'lectura_armar': {   // sin_ia: prueba las fuentes gratis, en una vuelta y sin guardar · guardar: el armado por partes (sin correo; de_nuevo tira el que haya)
      if (b.guardar && !b.sin_ia) return lecturaArmadoEmpezar_({ modo: 'guardar', deNuevo: !!b.de_nuevo });
      return lecturaResumenCorto_(lecturaArmar_({ sinIA: !!b.sin_ia, solo: b.solo || null }));   // solo: «nuestra-semana, anthropic» (con el modelo, sin guardar)
    }
    case 'lectura_armado': return { ok: true, armado: lecturaArmadoInfo_(lecturaArmado_()), ultima: JSON.parse(lecturaProp_('LECTURA_ULTIMA') || 'null') };   // solo lee: cómo va el armado por partes
    case 'lectura_seguir': return lecturaArmado_() ? lecturaArmadoVuelta_() : { ok: false, error: 'No hay ninguna Lectura armándose.' };   // una vuelta ahora (si el activador no corrió)
    case 'lectura_correo': { var si = /^(si|sí|1|true)$/i.test(String(b.correo)), no = /^(no|0|false)$/i.test(String(b.correo)); if (!si && !no) return { ok: false, error: 'correo: «si» o «no».', correo: lecturaCorreo_() }; PropertiesService.getScriptProperties().setProperty('LECTURA_CORREO', si ? 'si' : 'no'); return { ok: true, correo: si }; }   // la decisión es de Juan
    case 'lectura_enviar': return lecturaEnviar_({});
    case 'lectura_cfg': return lecturaCfgVer_();
    case 'lectura_fuente': return lecturaFuente_(b);
    case 'lectura_tema': return lecturaTema_(b);
    case 'lectura_instalar': return lecturaInstalar();
    case 'lectura_archivo': return { ok: true, ediciones: lecturaIndice_().map(function (e) { return { n: e.n, version: e.version, semana: e.semana, piezas: e.piezas, titulares: e.titulares, con_foto: !!e.portada }; }) };   // solo lee
    case 'lectura_mapa': return lecturaMapaResumen_(lecturaMapa_());   // solo lee: cuántas páginas y fotos guarda el Kindle
    case 'lectura_buscar': { var rb = lecturaBuscar_(b.q || b.texto || ''); return { ok: true, palabras: rb.palabras, ediciones: rb.ediciones, total: rb.total, resultados: rb.resultados.slice(0, 30) }; }   // solo lee
    case 'lectura_temas_favoritos': {   // Ronda 10 · Mis temas: sin temas, la lista (marcados o no); con temas («a, b» o «+a, -b», o una lista), los cambia
      if (b.temas == null || b.temas === '') { var cf = lecturaCfg_(), ff = lecturaFavoritos_(cf); return { ok: true, max: LECTURA_MAX_ACTIVOS_, favoritos: ff, temas: cf.temas.map(function (t) { return { id: t.id, nombre: t.nombre, linea: t.linea || '', marcado: ff.indexOf(t.id) >= 0, fuentes: t.fuentes.length }; }) }; }
      return lecturaFavoritosCambiar_(b.temas);
    }
    case 'lectura_probar': return lecturaProbar_(String(b.url || '').trim());   // solo lee: prueba una dirección (RSS, Atom o la página que anuncia el suyo) sin guardarla
  }
  return { ok: false, error: 'accion' };
}
