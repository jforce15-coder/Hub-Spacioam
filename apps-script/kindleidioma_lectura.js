/* ═══ KINDLE · LA LECTURA EN INGLÉS (Juan, 9-dic-2026, specs/2026-12-09-kindle-ingles T4) ══════════════════════════════
   El diccionario de la Lectura de la semana (lectura.js) para un Kindle en inglés: lo junta kiDic_ (kindleidioma.js).
   · Los nombres y las líneas de los temas del catálogo (LECTURA_DEF_): los usa lecturaTemaTexto_ (Mis temas, el índice,
     cada tema y el EPUB). Un tema nuevo del catálogo trae su inglés aquí (lo revisa .github/lectura.js, sección 14).
   · Los textos fijos que arma lectura.js (el EPUB, «Sin título», «Tema»): pasan por kiT_ (lo revisa
     .github/kindle-idioma.js). Los de la revista del tablero los traduce kindlerevista.js (T3).
   El texto en español es la clave (igual que en KI_EN_). Nombres con ki. */
var KI_EN_LECTURA_ = {
  /* Los temas del catálogo: nombre y línea */
  'Renta corta y hospitalidad': 'Short-term rentals and hospitality',
  'Airbnb, precios y reglas de la renta corta': 'Airbnb, prices and short-term rental rules',
  'IA: novedades y herramientas': 'AI: news and tools',
  'Modelos, agentes y apps de IA que cambian algo': 'AI models, agents and apps that change something',
  'Crianza y estoicismo': 'Parenting and Stoicism',
  'Criar con calma y estoicismo para el día a día': 'Calm parenting and everyday Stoicism',
  'Finanzas personales e inversión': 'Personal finance and investing',
  'Inversión a largo plazo explicada con datos': 'Long-term investing explained with data',
  'Noticias clave de Guatemala y España': 'Key news from Guatemala and Spain',
  'Lo importante de la semana en los dos países': 'What mattered this week in both countries',
  'Política y actualidad': 'Politics and current affairs',
  'Periodismo independiente y voces conservadoras': 'Independent journalism and conservative voices',
  'Trading': 'Trading',
  'Day trading: forex, cripto, índices y riesgo': 'Day trading: forex, crypto, indices and risk',
  'Psicología y crecimiento': 'Psychology and growth',
  'Sentido, carácter y hábitos que funcionan': 'Meaning, character and habits that work',
  'Fe y espiritualidad': 'Faith and spirituality',
  'Prédicas y enseñanza para vivir la fe en familia': 'Sermons and teaching to live out faith as a family',
  'Tecnología': 'Technology',
  'Lo nuevo en apps, aparatos y empresas tech': 'What is new in apps, gadgets and tech companies',
  'Ciencia': 'Science',
  'Descubrimientos explicados en simple': 'Discoveries explained simply',
  'Negocios y startups': 'Business and startups',
  'Emprender, crecer y vender mejor': 'Starting up, growing and selling better',
  'Cripto y mercados': 'Crypto and markets',
  'Bitcoin, cripto y lo que mueve los mercados': 'Bitcoin, crypto and what moves the markets',
  'Cultura y entretenimiento': 'Culture and entertainment',
  'Series, películas, libros e internet': 'Shows, movies, books and the internet',
  'Diseño': 'Design',
  'Diseño de producto, marca y espacios': 'Product, brand and interior design',
  'Vida y bienestar': 'Life and wellbeing',
  'Salud, sueño, hogar y vida diaria': 'Health, sleep, home and daily life',
  'España, nómadas digitales y Nueva Zelanda': 'Spain, digital nomads and New Zealand',
  'Vivir y trabajar entre España y Nueva Zelanda': 'Living and working between Spain and New Zealand',
  'Anthropic y Claude': 'Anthropic and Claude',
  'Lanzamientos de Anthropic, Claude y Claude Code': 'Launches from Anthropic, Claude and Claude Code',
  'Empresas que innovan': 'Innovative companies',
  'NVIDIA, Vercel, OpenAI y otras que hacen algo distinto': 'NVIDIA, Vercel, OpenAI and others doing something different',
  /* «Mis fuentes» de un Kindle de familia (lecturaPropio_) */
  'Mis fuentes': 'My sources',
  'Las fuentes que agregaste tú': 'The sources you added',
  /* Textos fijos de lectura.js (el EPUB y los datos de la revista) */
  'Lectura de la semana': 'Weekly Reading',
  'Del {desde} al {hasta} · hecha por Alma': 'From {desde} to {hasta} · made by Alma',
  'Temas': 'Topics',
  'Índice': 'Contents',
  'Esta semana no hubo nada nuevo en sus fuentes.': 'Nothing new from its sources this week.',
  'Video en YouTube': 'YouTube video',
  'Texto completo': 'Full text',
  'No se pudo traer el texto completo de esta pieza: queda el resumen.': 'The full text of this piece could not be fetched: the summary remains.',
  'Sin título': 'Untitled',
  'Tema': 'Topic'
};
