# Kindle de Juan: tablero táctil y herramienta de trabajo (spec, 29-nov-2026)

## Problema
El Kindle ya muestra la pantalla de bloqueo (Mosaico y Mosaico horizontal), pero es solo una imagen: no se puede tocar,
no cambia según el momento del día y no usa lo que ya tenemos (Música, Casa, Alma). Juan quiere una pantalla de inicio
base que cambie con el día, un menú vertical a la izquierda para pasar a otras pantallas, y que el Kindle trabaje para
él (lectura curada, subrayados, revisar documentos).

## Solución
1. **Modo tablero (táctil)**: mientras el Kindle está cargando no se duerme; muestra la pantalla de inicio y lee los toques.
   Con batería vuelve a la pantalla de bloqueo de siempre (imagen que se renueva cada 30 min).
   Camino técnico (niebla hasta probarlo en el Kindle de Juan): un complemento de KOReader «Tablero Spacio» que pide la
   imagen al Worker `kindle-pantalla` con la pantalla elegida y manda los toques (x, y) al Hub; el Hub dibuja la imagen
   (kindlepintor.js) y decide qué hace cada toque (cambiar de pantalla, botón de Casa, Música). Respaldo: las páginas
   del navegador del Kindle (kindle.js) con el mismo menú.
2. **Pantalla de inicio base**: menú vertical a la izquierda; reloj de Valencia (hora de Madrid) grande estilo *flip*; Guatemala más chico;
   fichas que cambian según la hora y si es entre semana o fin de semana; Música solo si algo suena; Casa con botones.
3. **Pantallas del menú**: Inicio · Spacio · Casa · Música · Lectura · Familia · Enfoque («Una sola cosa») · Ciudades.
4. **Lectura de la semana**: temas y fuentes configurables en Ajustes → Kindle; Alma arma un libro semanal y lo manda
   por Send-to-Kindle.
5. **Subrayados**: llegan a Alma como **personales** (esfera Esencia), no como proyecto; Juan puede mover uno a un proyecto.
6. **Revisor**: Alma manda documentos largos al Kindle; las notas vuelven al Hub. Tiene que funcionar de punta a punta
   antes de ofrecerlo.
7. **Decidir desde el Kindle**: solo como respaldo (no reemplaza Pendientes de la app).

## Historias de usuario
1. Como administrador principal, con el Kindle cargando, veo la pantalla de inicio con la hora de Valencia grande y la de
   Guatemala chica, y cambia sola según el momento del día.
2. Como administrador principal, toco un icono del menú de la izquierda y en menos de 5 s veo esa pantalla.
3. Como administrador principal, si suena música en Spotify veo la canción y puedo pausar o pasar a la siguiente.
4. Como administrador principal, toco «Luz sala» y la luz se enciende (Casa).
5. Como administrador principal, desconecto el Kindle y al dormirse muestra la pantalla de bloqueo de siempre.
6. Como administrador principal, elijo temas y fuentes y cada semana me llega un libro con lo nuevo.
7. Como administrador principal, mis subrayados llegan a Alma como ideas personales, sin crear tareas solas.
8. Como administrador principal, Alma me manda un documento para revisar y mis notas vuelven al Hub.

## Tickets (rebanadas verticales)
- T1 · Pantalla de inicio base (imagen, sin toque): menú dibujado, flip de Madrid, fichas dinámicas por hora y día. Hub.
- T2 · Toques: ruta del Worker y del Hub que recibe (pantalla, x, y) y devuelve la imagen siguiente; mapa de zonas. Hub + Worker.
- T3 · Complemento de KOReader «Tablero Spacio» con instalador por documents (el iPad no abre extensions). Kindle.
- T4 · Música y Casa en el tablero (usan kindlemusica y casa.js). Hub.
- T5 · Pantallas Enfoque, Ciudades y Lectura (conceptos 6, 7 y 8). Hub.
- T6 · Lectura de la semana: Ajustes (temas y fuentes), armado semanal y envío. Hub + Gmail.
- T7 · Subrayados: My Clippings → memoria de Alma como personal. Kindle + Hub.
- T8 · Revisor de documentos de punta a punta. Hub + Kindle.
- T9 · Arte: catálogo de obras, rotación tablero ↔ arte mientras carga, reposo con batería. Hub + Kindle.

Estado (29-nov): T1 y T9 construidos sin toques (kindletablero.js, kindlearte.js, bin/tablero.sh, libro instalar-tablero.sh);
falta probarlos en el Kindle de Juan (lo marcado «# PROBAR EN EL KINDLE» en tablero.sh). Los minutos se cambian con la
propiedad KINDLE_TABLERO_ROTAR hasta que Ajustes → Kindle tenga su control.

## Decisiones
- Tinta: modos elegidos 6, 7 y 8; Música solo cuando suena; Madrid grande con flip; subrayados como personales;
  decidir desde el Kindle solo de respaldo; 5, 9 y 10 no por ahora.
- Tinta (Juan, 29-nov, segunda ronda): diseño **A**, en horizontal (logo a la derecha). Cargando: el tablero se muestra
  un rato y luego pasa a **Arte** (obras famosas de dominio público: óleos, grabados, linografía, de muchos artistas y
  estilos) un rato más largo, y así rota; tocar el arte vuelve al tablero. Con batería: una pantalla de **reposo** que
  no necesita datos que cambien seguido (hora, fecha, calendario), renovada cada 30 min. Lectura de la semana: los temas
  propuestos, con fuentes confiables y poco comunes; Alma puede agregar o cambiar fuentes y temas cuando Juan lo pida.
- Por defecto (ajustable en Ajustes → Kindle): tablero 1 min, arte 10 min.
- Arte: catálogo de obras de dominio público (Art Institute of Chicago y Cleveland Museum of Art, por IIIF: el museo
  entrega la imagen ya girada y en gris); el Kindle la baja directo del museo y la dibuja con su tramado (dithering).

## Ronda 3 (Juan, 29-nov-2026)
- Tinta: rotación tablero 3 min ↔ arte 5 min (publicado, servidor 175). Pantalla táctil por el camino recomendado:
  **KOReader** como «sistema» del tablero (el sistema del Kindle queda de respaldo).
- Nuevo en el menú de la izquierda: **Libros** (biblioteca con todas las portadas, diseño pensado para tinta electrónica:
  pocos refrescos, toques grandes, sin animaciones) y **lector** dentro del mismo sistema.
- Camino técnico: complemento de KOReader «Tablero Spacio» (pantalla de inicio con el menú, toques por zonas, rotación con
  el arte mientras carga) + la biblioteca de KOReader (CoverBrowser en mosaico, con estilo propio) + su lector.
- Límite conocido: los libros comprados en Amazon traen DRM y KOReader no los abre; esos se leen en el sistema del Kindle.
  KOReader lee EPUB, PDF, MOBI y AZW3 sin DRM.
- Tickets: T10 · instalar KOReader (Juan, ;kpm install koreader) · T11 · complemento Tablero Spacio con toques ·
  T12 · Libros: mosaico de portadas con estilo propio y portadas faltantes (Open Library) · T13 · pantallas del menú.
- Estado (29-nov, T11 + T12 v1): complemento «Tablero Spacio» (`kindle/koreader/tablero.koplugin`) con el tablero
  acostado, toques por zonas que manda el Hub, rotación con el Arte mientras carga y **Libros** (Seguir leyendo + portadas
  de CoverBrowser o bloque con título y autor). El Hub entrega el tablero sin girar (`X-Kindle-Horizontal: 1`) y las zonas
  (`X-Tablero-Zonas`); «Libros» ya está en el menú del tablero. Se instala con el libro `instalar-koreader-spacio.sh`.
  Falta probarlo en el Kindle de Juan (lo marcado «-- PROBAR EN EL KINDLE»); las portadas de Open Library y las
  pantallas del menú (T13) siguen pendientes.

## Ronda 4 · Libros (Juan, 29-nov-2026)
- Tinta: Libros = **B + C** (prototipos libros2-B y libros2-C): arriba la colección destacada con «Ver todo» y 4 portadas
  altas; debajo filas estilo Netflix con nombres humanos y «Lo más leído» con números grandes.
- Progreso de lectura discreto pero visible en cada portada.
- «Ver todo» = toda la biblioteca. **Listas** por tema que crea el usuario (desde ⋮ → «Agregar a lista»).
- Al inicio, el Hub **autoclasifica** (solo títulos y autores) y propone listas, filas y la colección; las sugeridas se
  pueden borrar o editar; se reclasifica si cambian los libros o con «Reclasificar».
- Libros v2 (29-nov, Juan eligió «B + C» mirando prototipos): colección arriba (serif, una línea, «Ver todo», «Listas» y
  4 portadas altas sobre gris oscuro liso) y filas tipo Netflix (portadas que llenan la tarjeta, etiquetas blancas,
  avance discreto, «Lo más leído» con números contorneados), página por página con refresco completo. **Listas (Kindle)**
  propias desde el ⋮ de una portada y sugeridas por el Hub (`kindlelibros.js`: solo títulos y autores, caché por huella).

## Ronda 5 · KOReader por defecto (Juan, 29-nov-2026)
- Tinta: KOReader es la pantalla por defecto, «casi como un sistema nativo»: se abre en el tablero al prender el Kindle y
  al conectar el cargador; el sistema del Kindle queda de respaldo (opción para apagarlo en el menú del complemento).
- Dentro de KOReader, al dormir, la pantalla de descanso es la nuestra (Reposo). El arte sigue rotando 3/5 min al cargar.
- Se llenan las pantallas del menú: Spacio, Casa (botones que mandan comandos de la lista cerrada), Música (Spotify),
  Lectura (Lectura de la semana), Familia, Enfoque («La una cosa de hoy», local) y Ciudades.
- Hecho: Ronda 5 (29-nov, Juan: «KOReader como pantalla por defecto; no voy a usar la interfaz del Kindle»): KOReader se abre
  solo al prender y al conectar el cargador (`tablero.sh` con `koreader.auto`; se apaga en el menú del complemento o en
  KUAL), la pantalla de descanso de KOReader muestra Reposo, y las pantallas del menú ya existen: Spacio, Casa (botones),
  Música (⏮ ⏯ ⏭), Lectura (Abrir), Familia, Ciudades (en el Hub, `kindlemenu.js`) y Enfoque (en el Kindle).

## Arreglos del uso real (Juan, 29-nov-2026)
- Juan: «Música y Familia aún no funcionan», «el menú no está muy responsive», «Ese botón ya no vale: actualizo Casa» confunde.
- Hecho: Música y Familia dicen qué falta y dónde se pone (Spotify sin conectar o con el permiso vencido; «Nuestro ritmo»
  sin elegir, que la cuenta del Hub ya no ve, el de trabajo, o sin permiso de Calendario), y el robot `kindle_vista_prueba
  {vista}` dibuja una pantalla con los datos de verdad y devuelve `{ok, error, bytes, ms, zonas, diagnostico}` sin la imagen.
- Hecho: el menú responde al instante: cada pantalla guarda su última imagen (zonas, huellas de Casa y boleto) y se ve ya
  mismo; si nunca se bajó, el tab se marca con refresco rápido y abajo dice «Abriendo …»; las vistas más tocadas se adelantan
  en segundo plano; toques cerca del botón cuentan y el doble toque se ignora.
- Hecho: los avisos van en una nota abajo que no se come el toque siguiente: «Listo: …», «No se pudo: la casa no respondió,
  prueba otra vez», «Actualizando…». Casa: cada toque trae el boleto nuevo; con el boleto vencido o la lista cambiada, Casa se
  baja otra vez y el toque se manda solo si el botón sigue (misma etiqueta y sala). Las reglas del boleto no cambian (10 min,
  un uso, atado a la llave, lista cerrada).

## Ronda 6 · Libros A (Juan, 29-nov-2026)
- Tinta: Juan eligió el prototipo **A** de la biblioteca (proto-libros-A): **Portada de respaldo** editorial blanca (doble
  filete, adorno pequeño arriba, título en serif grande que se ajusta al largo, autor en versalitas abajo), el **nombre del
  libro debajo** de cada portada (2 líneas como mucho) y un **buscador**.
- La cuadrícula (Ver todo, una lista, una fila, la búsqueda): arriba «‹ Libros», el buscador blanco con lupa «Buscar por
  título o autor» y el total; 2 filas × 6 portadas acostado (3 × 4 de pie) con su ⋮, barra fina con % solo si se empezó
  (100 % = «Terminado»); abajo «Toda tu biblioteca · lo último leído primero» y ‹ 1 / N › de 90 px.
- Respaldo cuando no hay portada, si es PDF (la primera página sale ilegible) o si la imagen es muy chica (menos de la
  mitad de la tarjeta). En el ⋮: «Usar portada de respaldo» / «Usar la original», guardado por libro en
  `settings/tablero-libros.json`. Se pinta en el Kindle con el BlitBuffer y las fuentes Noto Serif de KOReader; el ajuste
  del título queda en memoria (no hace falta caché en disco: pintar 12 portadas así es rápido).
- Título limpio (`Biblio.limpiar`): metadatos o, si no, el nombre del archivo sin extensión, sin «(1)», «(z-lib.org)»,
  «(PDFDrive)» y parecidos, con _ y - como espacios y el autor aparte si viene tras un guion; un hash de 12+ hexadecimales
  es «Sin título» (debajo «Sin título · 2ccf7ab2»; en la portada «ARCHIVO 2CCF7AB2»). El autor «Unknown» no se muestra.
- Buscador: tocar la barra abre el teclado de KOReader; filtra toda la biblioteca por título o autor, sin red, sin tildes
  ni mayúsculas; «N resultados para …» abajo y la ✕ en la barra para volver a todo.
- Hecho (29-nov, rama kindle-libros-a): `tablero_libros.lua`, `tablero_biblio.lua`, `tablero_dibujo.lua`; simulación
  sección 12 (`.github/kindle-koreader/simular.lua`). Falta probarlo en el Kindle de Juan (fuentes Noto Serif, teclado).

## Ronda 10 · Fuentes y Mis temas (Juan, 30-nov-2026)
- Tinta: «Con el newsletter quiero cambiar las fuentes. Quiero recibir información de: James Corbett, mundobetotv, Daily
  Wire, TMA The Moving Average, La Derecha Diario, TLDR, Jordan Peterson, The Belonging Church, Mashable» (y, después,
  Glenn Beck de BlazeTV). «Démosle opciones al usuario para elegir sus temas favoritos: deben estar todos visibles y se
  pueden seleccionar múltiples. Mashable o TLDR pueden ayudarnos a definir los temas base además de los que ya están.»
- Historias de usuario:
  1. Como administrador principal, la Lectura del sábado trae lo de las fuentes que pedí, cada una en su tema.
  2. Como administrador principal, en el índice de la Lectura toco «Mis temas ›» y veo TODOS los temas a la vez, cada uno
     con una línea de lo que trae y si está marcado.
  3. Como administrador principal, toco los temas que quiero (varios), «Listo» los guarda y desde el sábado siguiente
     solo esos entran en la Lectura.
  4. Como administrador principal, si marco más de 10 la pantalla me dice que el máximo es 10 (cada tema es un resumen más
     del modelo) y no deja guardar; con ninguno tampoco.
  5. Como administrador principal, también se lo puedo pedir a Alma («marca ciencia y quita crianza»).
- Decisiones (mías, con el porqué):
  - **Catálogo** (`LECTURA_DEF_`): los 5 de antes (igual que en producción) y 11 temas base de las secciones de TLDR y
    Mashable: Política y actualidad, Trading, Psicología y crecimiento, Fe y espiritualidad, Tecnología, Ciencia, Negocios
    y startups, Cripto y mercados, Cultura y entretenimiento, Diseño, Vida y bienestar. Cada tema: nombre, **línea** (lo
    que trae, para su tarjeta) y enfoque (para el modelo), con 1 a 8 fuentes. Un tema nuevo del catálogo se suma solo a la
    configuración guardada (`lecturaCfg_`); uno quitado a propósito queda en «quitados» y no vuelve. Tope 20 temas (todos
    caben a la vista).
  - **Marcados de fábrica** (`LECTURA_FAV_DEF_`): los 5 de antes + Política, Trading, Psicología y Fe (los de las fuentes
    que pidió Juan) = 9. Un tema propio (no del catálogo) entra marcado si hay lugar. Se guardan en `LECTURA_FAVORITOS`.
  - **Costo**: cada tema marcado es un pedido al modelo barato por semana (~1 o 2 centavos de dólar). Tope 10 marcados
    (`LECTURA_MAX_ACTIVOS_`). Todos los feeds se bajan de una vez (uno que está en dos temas, una vez) y, si el armado
    pasa de 200 s, los temas que faltan salen sin resumen (Apps Script corta a los 6 min).
  - **La configuración** con el catálogo pasa de 9 KB (lo que cabe en una propiedad): va en trozos (`LECTURA_CFG` =
    «trozos:n» y `LECTURA_CFG_1…n`, guardados juntos con `setProperties`).
  - **YouTube** (TMA, Peterson, Belonging Co, Glenn Beck, mundobetotv, BibleProject): el feed del canal; cada video lleva
    su título, su descripción (entradilla y texto completo, que empieza con «Video en YouTube · <canal>»; sin enlaces) y
    su miniatura (la grande o, si no hay, la mediana). Nunca se baja el video, sus subtítulos ni su página. Los Shorts no
    entran. En la página y el EPUB dice «Video en YouTube» junto a la fuente.
  - **Mis temas en el Kindle**: «Mis temas ›» chico a la izquierda de «Abrir en KOReader ›» (zona «mt»; el aviso
    «guardada» sigue de 160 px o más). La pantalla: «‹ Lectura», «Mis temas», todas las tarjetas (3 columnas hasta 15 temas,
    4 hasta 20; 90 px o más) con ✓ en un círculo negro y borde grueso si están marcadas. Tocar una pide la misma pantalla
    con esa tarjeta cambiada (nav `mt<hex>`: la máscara, bit i = tema i; nada se guarda ni se guarda para leer sin
    internet). Abajo «N de 10 marcados» y «Listo»: zona `mg<hex>` → POST /accion `{accion: lectura_temas, z: <hex>}` (sin
    boleto: solo con el perfil principal, `kpfPerfil_` de `kindleperfil.js`; el Hub lo valida contra el catálogo y el tope) y vuelve al índice
    con «Listo: N temas para la Lectura del sábado.». Sin cambios, «Listo» solo vuelve.
  - **Alma**: `lectura_ajustar` con tema «+ciencia, -crianza» marca o desmarca (sin un campo nuevo: el tope de las
    herramientas del chat no sube). Robot: `lectura_temas_favoritos` (sin temas, la lista; con temas, los cambia) y
    `lectura_probar` (prueba una dirección sin guardarla: canal, piezas, de la semana, videos).
- Fuentes probadas desde Apps Script el 30-nov (lectura_fuente en un tema temporal que se quitó; la configuración quedó
  igual): Corbett, Daily Wire, La Derecha Diario (`/rss`), TLDR (tech, ai, crypto, design, founders, marketing, product),
  Mashable (tech, science, entertainment, life; `culture` no responde), Jordan Peterson (blog y canal), The Moving Average
  (canal; tmafx.com tiene un feed con una sola entrada), The Belonging Co (canal y podcast; su sitio no tiene RSS), Glenn
  Beck (su canal; theblaze.com solo tiene el feed general y glennbeck.com ninguno), mundobetotv (el canal @mundobetotv: no
  se pudo ver de qué trata, Juan lo confirma), más The Verge, Ars Technica, Quanta, Nautilus, Stratechery, Not Boring,
  CoinDesk, BabyPips, Farnam Street, James Clear, BibleProject, Kottke, Open Culture y Dezeen.
- Hecho (rama claude/lectura-fuentes-temas): `lectura.js` (catálogo, trozos, marcados, armado por marcados, YouTube,
  `kmLecturaMisTemas_`, robot), `kindlerevista.js` (`krMisTemas_`, enlace del índice, «Video en YouTube»),
  `kindleacciones.js` (`lectura_temas`), `agente.js`, Worker (`mt<hex>`, `lectura_temas`, 10 temas en el mapa),
  `tablero_lectura.lua`, `tablero_pantalla.lua`, `tablero_guardada.lua`. Pruebas: `.github/lectura.js` (sección 10),
  `.github/kindle-pantalla.js` (sección 9, Mis temas), `.github/kindle-koreader.js` (simulación sección 19).
- Falta: publicar Apps Script y el Worker, subir el paquete y probarlo en el Kindle; rearmar la Lectura de esta semana.

## Ronda 9 · Lectura sin internet (Juan, 30-nov-2026)
- Tinta: «Que esté todo precargado. Cada vez que abrimos, descarga las imágenes y los archivos y le toma tiempo; cada
  artículo que se abre es tardado y ver las imágenes demora. El newsletter de la semana se debe poder ver localmente, sin
  internet: se baja una vez, se guarda. Y todos los de semanas anteriores que estén ahí visualmente, con las imágenes
  cargadas, pero los artículos completos habrá que cargarlos: eso sí está bien que necesite internet.»
- Historias de usuario:
  1. Como administrador principal, abro la Lectura de esta semana y cada página (índice, resúmenes, fotos, texto
     completo y archivo) se ve al instante, también sin internet.
  2. Como administrador principal, las ediciones anteriores (las 6 a 8 más nuevas) se ven sin esperar: su índice, sus
     resúmenes y sus fotos; su artículo completo, sin internet, dice «Necesita internet…» en una línea.
  3. Como administrador principal, no hago nada para que se guarde: el Kindle la baja solo cuando hay una edición nueva,
     con wifi, sin trabar el tablero y dejando pasar lo que toco.
  4. Como administrador principal, en el índice veo en letra chica «Guardada para leer sin internet» o «Bajando 34 de
     120…» (tocarlo dice cuánto hay guardado y cuánto ocupa).
- Decisiones (mías, con el porqué):
  - **Mapa** (`lecturaMapa_`, op «lectura_mapa», Worker `GET /lectura/mapa`): por edición, las páginas de cada tema, la
    página donde empieza cada pieza, las páginas del texto completo de cada pieza (solo esta semana) y las piezas con
    foto; solo números (sin direcciones). Se cuenta con el MISMO reparto que dibuja (`krPaginas_`, que no depende del
    tamaño), así el Kindle vuelve cada toque una página canónica («t2» = «t2p0», «t2k3» = «t2p<inicio>») y nada se guarda
    dos veces. Caché de 6 h por versión (una edición guardada no cambia; `LECTURA_MAPA_V_` si cambia el reparto).
  - **Costo en el Hub**: dibujar una página tarda ~0,1 s en Node (Apps Script, unas veces más), pero cada pedido arranca el
    proyecto entero y lee llave, edición y archivo. Por eso **lote**: `GET /lectura/lote` (hasta 6 páginas en un pedido,
    op «lectura_lote», `kpLecturaLote_`, corta a los 20 s). Una semana típica: ~200 páginas → ~35 lotes, más ~30 fotos
    (op «lectura_foto», una por foto) y el mapa: ~70-80 pedidos por semana en vez de ~280 (la primera vez, con las 8
    anteriores, ~130 pedidos más). Leer no cuesta nada: lo guardado no se vuelve a pedir. La caché de Cloudflare (Cache
    API) no se usa: en *.workers.dev no guarda nada.
  - **En el Kindle** (`tablero_guardada.lua`): `koreader/cache/tablero-lectura/<versión>/<página>.png` (+ `.zonas` con
    sus zonas y fotos) y las fotos al lado con sus **recortes** (`<versión>-<tema>-<pieza>_<ancho>x<alto>.rec`, ya en
    gris y del tamaño del hueco, hechos en el proceso hijo de la bajada): la foto se pinta al instante, sin decodificar la
    grande. Orden: de esta semana índice, resúmenes, fotos, textos completos y archivo; luego, de las anteriores (las más
    nuevas primero), índice, resúmenes y fotos.
  - **Cuándo corre**: 15 s después de abrir el tablero y en cada vuelta, si el mapa tiene más de 3 h o falta algo. Solo con
    wifi conectado y cargando (o con 40 % de batería o más); una cosa a la vez en el proceso hijo; espera 8 s sin toques y
    no corta lo que Juan abrió (si la red está ocupada, espera); si Juan abre algo, la bajada en curso se corta (no queda
    nada a medias) y se retoma sola a los 45 s. Una página o foto que falla 2 veces se salta esta vez; una foto que el Hub
    no tiene se anota y no se pide más.
  - **Peso**: una página pesa 45-140 KB (el texto completo a 2 columnas, lo más), una foto 0,2-3 MB. Esta semana ~30-40
    MB; cada anterior ~10-15 MB. Tope de 150 MB: lo que ya no está en el mapa se borra (ediciones viejas, y de la anterior
    lo dibujado cuando era la de esta semana); si aun así pasa, se deja de guardar la anterior más vieja (vuelve de a una
    cuando hay lugar). La de esta semana se guarda siempre entera.
  - **Al leer**: guardada → al instante desde el disco, sin «Abriendo…» y sin pedir nada. El índice y el archivo, con red y
    con más de 30 min, se revisan detrás y solo se repintan si cambiaron (la nota destacada rota cada 3 h). Si el Hub ya
    tiene otra edición, lo que llega no se guarda como de esta y se pide el mapa otra vez. Sin red y sin la página: una
    línea («Necesita internet: el artículo completo de una edición anterior se lee con wifi.» / «…esta página todavía no
    está guardada en el Kindle.» / «…buscar en las ediciones se hace con wifi.») y se queda la página que se ve.
  - **Aviso**: el Hub deja la zona «guardada» (90 px de alto) a la derecha de «LECTURA» en el índice y no dibuja nada; el
    Kindle escribe ahí, en gris y chico, y repinta solo esa zona cuando cambia (como mucho cada 10 s).
- Hecho (rama lectura-local): `lectura.js` (`lecturaMapa_`, robot «lectura_mapa» que dice cuánto pesa, solo lee),
  `kindlepantalla.js` (`kpMenuVista_`, `kpLecturaLote_`), `kindlerevista.js` (zona «guardada», `KR_ARCHIVO_POR_`), Worker
  (`/lectura/mapa`, `/lectura/lote`), `tablero_guardada.lua` (nuevo), `tablero_lectura.lua` (recortes),
  `tablero_pantalla.lua`, `tablero_red.lua` (`enHijo`). Pruebas: `.github/lectura.js` (sección 9),
  `.github/kindle-pantalla.js` (sección 9: el mapa contra el dibujo de verdad y el lote igual a una por una),
  `.github/kindle-koreader.js` (Worker y simulación sección 18: guardar, sin red, edición anterior sin texto completo,
  tope, ceder ante un toque).
- Falta: publicar Apps Script y el Worker, subir el paquete y probarlo en el Kindle (lo marcado «PROBAR EN EL KINDLE»:
  `writeToFile`/`writePNG` de los recortes y RenderImage en el proceso hijo; cuánto tarda de verdad una edición).

## Ronda 8 · Leer completo y texto limpio (Juan, 30-nov-2026)
- Tinta: «Al ver el archivo de las noticias en KOReader solo se ve un extracto; Leer completo da un QR o la dirección. Me
  parece bien que pongamos los resúmenes, pero al leer completo deberíamos leer, en lugar de un link, el texto de los
  artículos. Todo debería quedar interno; ni siquiera debería ser necesario abrir el lector de KOReader: en el tablero
  ponemos Leer más y ahí aparece el artículo completo.» Y una foto del Kindle con HTML a la vista («<p><strong>Release:
  </strong> <a href=…>datasette-charts-pie 0.1a0</a></p> <div style=…»). Y del tema IA: «noticias en formato HTML, extrañas,
  no tan relevantes. Lo que más me interesa aprender: novedades de la industria, lo más importante, nuevos modelos,
  modelos locales, skills, casos de éxito, nuevas apps, plataformas y web apps que hacen las cosas diferente».
- Historias de usuario:
  1. Como administrador principal, en cada página de una pieza toco «Leer completo ›» y leo el artículo entero ahí mismo,
     con la misma maqueta (foto, titular, capitular) y después a 2 columnas; ‹ ›, «n / N» y «‹ Volver» a su resumen.
  2. Como administrador principal, si una pieza no trae su texto completo, su página lo dice en una línea y queda el resumen.
  3. Como administrador principal, el libro de la Lectura (EPUB) trae debajo de cada resumen el texto completo, sin enlaces
     ni QR, y su índice lista cada pieza.
  4. Como administrador principal, nunca veo HTML (ni etiquetas escapadas) en el tablero, el libro ni la búsqueda.
  5. Como administrador principal, la búsqueda también encuentra palabras que solo están en el texto completo.
  6. Como administrador principal, en IA no me llegan notas de versión ni piezas de puro código (en ningún tema).
- Decisiones (mías, con el porqué):
  - De dónde sale el texto (`lecturaCompletos_`): primero el cuerpo del feed (content:encoded o content) si es el artículo
    entero (1500 letras o más y sin «Continue reading» ni «[…]» al final); si no, se baja la página y `lecturaCuerpo_` saca
    el cuerpo principal sin DOM (el grupo de párrafos más grande, con ventaja dentro de `<article>` o del cuerpo marcado;
    fuera menús, pies, barras, formularios, figuras, código, comentarios y bloques llenos de enlaces); gana el más largo.
    Tope 25 000 letras por pieza (cortado en un párrafo); menos de 500 = sin texto completo. En su idioma: no se traduce
    (cuesta mucho; el título y la bajada ya van en español). La página bajada también sirve para buscar la foto (una sola
    descarga).
  - Dónde se guarda: en otro JSON del Drive del Hub (`{ "tema.pieza": texto }`, su id en `doc.textos`; la edición dice
    cuántas letras tiene cada pieza en `completo`). Así la edición sigue chica y cabe en la caché; el texto de una pieza se
    lee solo al abrir «Leer completo» (caché por pieza, 6 h). El EPUB grande va a la caché en trozos.
  - Nav nuevo `[e<n>]t<n>k<m>c<p>` (Hub `LECTURA_NAV_RX_`, Worker `LECTURA_NAV_OK`, complemento `Lectura.esZona`): cabe en
    los 12 caracteres de una zona porque los temas y las piezas son de un dígito.
  - «Leer completo ›» va al pie, a la izquierda del número (en B, bajo la foto); la zona mide 90 px o más. Los párrafos del
    texto completo empiezan con sangría (como un libro) en vez de una línea en blanco: cabe más por página.
  - Limpieza (`lecturaLimpio_`): entidades y etiquetas EN BUCLE hasta que no quede ninguna (también `&lt;p&gt;`,
    `&amp;lt;`, CDATA, comentarios, scripts, estilos y `<div style>`), conservando párrafos; la usan el armado, el
    tablero, el EPUB y la búsqueda. Las ediciones ya guardadas también se ven limpias (se limpia al dibujar).
  - Ruido (`lecturaEsRuido_`, regla general): «paquete 0.1a0», «Release: …», changelog o un texto lleno de llaves y flechas
    no llegan al modelo; además el pedido al modelo dice que los descarte. Las candidatas se toman por turnos de cada fuente
    (`lecturaMezclar_`) para que una fuente diaria no tape a una semanal.
  - Tema IA (dato, por el robot): enfoque «Lo más importante de la semana en IA: modelos nuevos (también locales y
    abiertos), agentes y skills, casos de éxito reales, apps y plataformas que hacen algo distinto e ideas para llevar a un
    negocio de alquileres o a un asistente como Alma. Fuera: notas de versión, código, tutoriales y propaganda.» Fuentes
    (las 8 probadas desde el Hub): One Useful Thing, Interconnects, Latent Space, Simon Willison (solo artículos:
    `/atom/entries/`, sin sus notas de versión), Ben's Bites, TLDR AI, Hugging Face (blog) y Product Hunt (IA). Salieron
    Import AI y Benedict Evans (tope de 8). No respondieron desde Apps Script: r/LocalLLaMA (reddit), The Batch y Every.
    El nombre «IA: novedades y herramientas» se pone con `lectura_tema` y `nombre_nuevo` (nuevo; el id sigue «ia»).
- Hecho (rama lectura-completa): `lectura.js`, `kindlerevista.js` (`kmLecturaCompleto_`, `krLeerCompleto_`, párrafos en
  `krFluir_`), Worker y `tablero_lectura.lua` (paquete versión 14). Pruebas: `.github/lectura.js` (sección 8),
  `.github/kindle-pantalla.js` (sección 9), `.github/kindle-koreader.js` (Worker y simulación sección 14).
- Falta: publicar Apps Script y el Worker, subir el paquete, armar la Lectura (`lectura_armar` con `guardar: true`) y
  probarlo en el Kindle (lo marcado «PROBAR EN EL KINDLE» y cuánto tarda en dibujar una pieza larga).

## Ronda 8 · Revista (Juan, 30-nov-2026)
- Tinta: «que las noticias tuvieran fotografías, como leer una revista con diseño editorial fino, elegante, minimalista,
  buenos márgenes» y «poder leer newsletters anteriores: ir hacia atrás y buscar información». Eligió mirando (30-nov):
  «Proto revista C índice (cambiar únicamente que la featured news rote, que no sea siempre la misma). Botón para leer en
  KOReader mucho más pequeño y discreto. Proto revista página: me gusta A y B. Proto revista archivo: A.»
- Historias de usuario:
  1. Como administrador principal, en Lectura veo el índice de la semana como una revista: «LECTURA», el número y la
     semana, una nota destacada con su foto, «En este número» (un renglón por tema) y «Ediciones anteriores».
  2. Como administrador principal, la nota destacada cambia: cada 3 h otra pieza con foto, sin repetir hasta pasar por todas.
  3. Como administrador principal, leo cada pieza con su foto: horizontal a lo ancho con el texto a 2 columnas y capitular
     (A), vertical o cuadrada a media página con el texto al lado (B), sin foto en una columna centrada; ‹ › y «n / N».
  4. Como administrador principal, «Abrir en KOReader ›» es un enlace chico arriba a la derecha (su toque mide 90 px).
  5. Como administrador principal, abro «Archivos ›» y veo las ediciones anteriores (fecha, número, piezas, 3
     titulares y su miniatura); tocar una abre su índice y sus piezas.
  6. Como administrador principal, toco el buscador, escribo una palabra con el teclado de KOReader y veo las piezas de
     todas las ediciones que la tienen (sin importar tildes ni mayúsculas); tocar una abre esa pieza.
  7. Como administrador principal, con más de 5 temas en la edición toco «N temas más ›» (abajo, al lado de «Archivos ›»
     y separado por una raya) y veo **Todos los temas** a 2 columnas; tocar uno con piezas lo abre (Juan, 1-dic-2026).
- Decisiones (tinta, de la sesión): A o B según la foto de cada pieza (ancho/alto ≥ 1,15 → A); en A, 2 columnas solo si
  cada una lleva 44 letras o más («~45»), si no una ancha; si sobran pocas palabras se aprieta (A: la foto más baja; B y
  sin foto: el texto un poco más chico) y si no, sigue en la página siguiente («Sigue · título»). La destacada rota cada
  3 h (lo más simple y estable: sin guardar nada). La búsqueda viaja como nav al Hub (solo a-z, 0-9 y _, hasta 40).
- Hecho (rama kindle-revista):
  - **Fotos** (`lectura.js`): del feed (media:content de imagen, enclosure image/*, la primera `<img>` del texto; nunca
    GIF, SVG, píxeles de seguimiento, logos ni avatares) o, si no, og:image de la página de la pieza elegida.
    `lecturaFotos_` revisa cada una (los primeros 64 KB): JPEG o PNG de verdad, de 400 px o más de lado mayor, no más
    alargada que 3:1 y hasta 3 MB; anota `foto`, `fw` y `fh`. El modelo además escribe una **bajada** (una frase).
  - **Dónde se pinta** (camino b): el Hub NO decodifica fotos (Apps Script no sabe JPEG; un decodificador en JS pesaría y
    tardaría en cada pantalla). La página deja el hueco gris y lo dice en `X-Lectura-Fotos` («versión.tema.pieza:x,y,w,h»,
    hasta 8). El Kindle baja cada una por el Worker (`GET /lectura/foto/<versión>/<tema>/<pieza>.jpg`, la llave solo en el
    encabezado); el Worker le pide la dirección al Hub (`op «lectura_foto»`, `lecturaFotoUrl_`: solo fotos de ediciones
    guardadas), la baja él (http/https sin usuario, IP, localhost ni otro puerto; JPEG o PNG de 1,5 KB a 3 MB) y la
    devuelve. El Kindle nunca manda una dirección: no es un proxy abierto. En el Kindle (`tablero_lectura.lua`): una a la
    vez y cediendo ante cualquier toque, guardadas en koreader/cache/tablero-lectura (120 a lo mucho), recortadas al
    hueco (cubre, centrada), en gris y pintadas con tramado.
  - **Archivo** (`lectura.js`): ninguna edición se tira; cada una tiene su número (Nº) y la misma semana armada otra vez
    reemplaza la suya. Dos índices en el Drive del Hub (`LECTURA_ARCHIVO` = { indice, busqueda }): las ediciones (número,
    versión, fecha, piezas, temas, 3 titulares, la pieza de la miniatura) y, por pieza, su texto sin tildes para buscar.
    La Lectura guardada antes entra como la edición 1. Robot (solo lee): `lectura_archivo`, `lectura_buscar`.
  - **Revista** (`kindlerevista.js`, dibuja; `kmLectura_` en `lectura.js`, arma los datos): nav «» índice, `e<n>` el índice
    de otra edición, `[e<n>]t<n>`, `t<n>p<m>` y `t<n>k<m>` (la página de la pieza m), `a<p>` el archivo y `q<p>_<palabras>`
    la búsqueda (zonas `buscar` y `qp<m>` en el Kindle). Letras: Instrument Serif (titulares), Lora regular e itálica
    (texto; contornos nuevos en `kindleletras.js`, solo los caracteres del español) e Inter (etiquetas).
  - Complemento versión 8 (actualización automática).
- Falta: publicar Apps Script y el Worker, armar la Lectura con fotos (robot `lectura_armar` con `guardar: true`) y
  probarlo en el Kindle (lo marcado «-- PROBAR EN EL KINDLE»: RenderImage y el escalado de MuPDF con fotos de 3 MB, el
  tramado al pintar y el teclado de KOReader sobre el tablero).

## Ronda 7 · Portadas oficiales (Juan, 29-nov-2026)
- Tinta: «Tenemos muchos libros con portadas nuestras del nuevo diseño. Me gustaría que hiciéramos el intento de que todos
  tuvieran su portada oficial.» (Epicteto Enquiridion, Marcus Aurelius' Meditations, The Daily Stoic Journal, Thus Spoke
  Zarathustra y otros salían con la de respaldo). La de respaldo queda solo para cuando de verdad no hay ninguna.
- Qué se busca: los libros sin portada propia buena (PDF, sin imagen o muy chica; `Biblio.sinPropia`) y los que se ven con
  la de respaldo; nunca uno que Juan dejó con la de respaldo a propósito, ni un «Sin título». La propia buena se queda.
- Cómo: Kindle → Worker `POST /libros/portadas` (de a 20, solo `{id, t, a, isbn}`, la llave en `X-Kindle-Llave`) → Hub
  `op «portadas»` (`apps-script/kindleportadas.js`): Open Library `search.json` (por ISBN, por título y autor, y todo junto)
  → `cover_i`; si no, Google Books `volumes` (`imageLinks`). Gana la que más se parece (`kpoPuntaje_`: palabras del título
  sin tildes ni «the/el/de», «Meditaciones» ≈ «Meditations», el autor si los dos lo traen, el idioma que sugiere el título
  y las ediciones); mejor la de respaldo que una equivocada. Vuelve `[{id, img: "ol:<n>" | "gb:<id>" | ""}]`.
- La imagen: el Kindle la pide al Worker (`GET /libros/portada/ol/<n>.jpg` o `gb/<id>.jpg`); el Worker arma la dirección
  (covers.openlibrary.org `-L.jpg?default=false`; books.google.com, primero la grande) y solo deja pasar JPEG o PNG de 1,5 KB
  o más. El Kindle no habla con otros hosts.
- Caché: en el Hub, lo hallado en la propiedad `KINDLE_PORTADAS` (las 150 más recientes) y en la caché 6 h; lo no hallado
  solo 6 h. En el Kindle, la imagen en `koreader/cache/tablero-portadas/<id>….jpg|png` y lo buscado en
  `settings/tablero-libros.json` (`oficiales`): lo no hallado se vuelve a buscar a los 30 días; si falló la red, al día.
- En el Kindle: en segundo plano 2 s después de abrir Libros, una bajada a la vez y un refresco completo por lote. ⋮ «Usar la
  portada oficial» y «Buscar portada otra vez» (el Hub busca de nuevo; tope de 60 libros cada 10 min); manteniendo el
  dedo, «Buscar portadas de toda la biblioteca».
- Google Books sin llave comparte un cupo diario que ya se vio agotado (29-nov, 429 desde el sandbox): si hace falta, una
  llave de Books API en la propiedad `GOOGLE_BOOKS_LLAVE` (nunca en el repo).
- Hecho (29-nov, rama kindle-portadas): checks `.github/kindle-pantalla.js` (sección 10), `.github/kindle-koreader.js`
  (Worker, sección 4) y la simulación sección 13. Falta probarlo en el Kindle (JPEG en ImageWidget, ISBN de CoverBrowser) y
  con la red de verdad (desde el sandbox Open Library estaba bloqueado).

## Ronda 6 · Actualización automática (Juan, 29-nov-2026)
- Tinta: «actualizar los archivos del Kindle sin necesidad de que yo haga la conexión y mande el archivo».
- Hecho: el libro `instalar-koreader-spacio.sh` (versión 1) es el último que se copia a mano. Después, `tablero.sh` busca al
  prender, al conectar el cargador y cada hora (desde el 30-nov) (y con «Buscar actualización») en `hub.spacioam.com/kindle/ota/`;
  `tablero_ota.lua` (el instalado) revisa la firma RSA-3072, que la versión sea mayor, el sha256 de cada archivo y las rutas
  de la lista; guarda la versión anterior, instala, reinicia KOReader sin un libro abierto y avisa «Tablero actualizado a
  la versión N». Si KOReader no confirma en 3 min o no se queda abierto, vuelve solo a la anterior (y esa no se reintenta).
  Publicar: `node kindle/ota/empacar.js --nueva-version`, los dos instaladores, `node kindle/ota/empacar.js` y `subir.sh`.
  El check `kindle/ota/empacar.js --revisar` obliga a subir la versión cuando cambia un archivo del paquete.
  Falta probarlo en el Kindle de Juan (lo marcado «PROBAR EN EL KINDLE»: el luajit de KOReader fuera de KOReader y el reinicio).

## Ronda 6 · Casa C (Juan, 29-nov-2026)
- Tinta: «Proto casa C, pero agrega las + y − para la iluminación en lugar de porcentajes.» «Mejora las pestañas de las
  habitaciones.» «Que pudiéramos elegir entre las 3 vistas (A tarjetas, B lista, C cuarto grande); lo único constante en
  todas son las pestañas de las habitaciones.» Antes: un botón por dispositivo (tocar = prender, otra vez = apagar, cambia
  de color), mostrar el estado, todos los dispositivos con páginas si no caben y avisos claros («Prendiendo…»). Estado:
  opción A (ver al instante el último conocido y corregirlo en segundo plano preguntándole a Google).
- Historias de usuario:
  1. Como administrador principal, en Casa veo una pestaña por habitación (ícono, la elegida en negro y «● 1 prendido»).
  2. Como administrador principal, toco la tarjeta de un dispositivo y se prende; otra vez, se apaga; la tarjeta cambia
     de color y mientras va la orden dice «Prendiendo…».
  3. Como administrador principal, cambio el brillo, la temperatura o el volumen con – y +.
  4. Como administrador principal, elijo la vista (C cuarto grande, A tarjetas, B lista) y el Kindle la recuerda.
  5. Como administrador principal, veo al instante el último estado conocido («sin confirmar» si Google no lo dijo) y se
     corrige solo; «Actualizar» le pregunta a Google ya.
  6. Como administrador principal, si no caben, paso de página con ‹ ›.
- Hecho (rama kindle-casa-c):
  - **Dispositivos de Casa** (`apps-script/casadispositivos.js`, hoja CASA_DISPOSITIVOS): se arman solos la primera vez
    con las frases de la hoja CASA (que no cambia: Alma, Ajustes → Casa y el Kindle del navegador siguen con sus
    comandos). Las órdenes salen solo de plantillas por tipo, con números acotados (brillo 10–100 de 10 en 10,
    temperatura 16–30, volumen 0–100), pasan las reglas de frases y van por `casaMandar_` (freno de 1 s, tope por hora,
    firma, registro). Estado por dispositivo en la propiedad CASA_ESTADO. Robot: `casa_dispositivos`,
    `casa_dispositivos_guardar`; `casa_estado` dice cuántos hay y si el puente ya dice el estado.
  - **Vista de Casa** (`kindlemenu.js`): las pestañas, el botón de la vista y «Actualizar» arriba; C (de fábrica), A o B
    en medio; la música abajo (⏯, – volumen +, «Parar toda la casa»). Zonas: `d<n><e|a|m|s|r|z|x>` mandan algo (con el
    boleto de siempre: 10 min, un uso, atado a la llave, lista cerrada); `p0…`, `vista`, `pgant`, `pgsig` solo cambian lo
    que se ve (`X-Kindle-Casa` → `nav`, guardado por pantalla en KINDLE_CASA_UI); `actualizar` y `revisar` solo
    preguntan (sin boleto).
  - El complemento marca la tarjeta tocada al instante, dice «Prendiendo…» y, con la respuesta, baja Casa con el estado
    nuevo. Si el Hub manda `X-Casa-Revisar`, le pide en segundo plano corregir el estado (cede ante cualquier toque).
  - **Puente**: `POST /estado` (firmado como «consulta») arma la pregunta SOLO con una plantilla («¿Está encendida X?»,
    «¿A qué temperatura está X?») y el nombre firmado por el Hub, hasta 4 por pedido, y lee encendido, brillo y
    temperatura de la respuesta. Mientras no esté desplegado, el Hub recibe 404, recuerda «sin /estado» 6 h y todo sigue
    con el estado recordado «sin confirmar». Se actualiza desde Cloud Shell con `docs/infra/puente-casa-actualizar.sh`
    (zip casa-cloudshell-3).
- Falta: desplegar el puente nuevo (Juan, Cloud Shell), publicar Apps Script y el Worker, instalar el complemento nuevo
  en el Kindle y probarlo (lo marcado «-- PROBAR EN EL KINDLE»).

## Ronda 7 · Colores de la luz (Juan, 29-nov-2026)
- Tinta: «En Playroom, las luces se pueden cambiar de color. Me gustaría que no solo se pudiera cambiar la intensidad,
  sino también seleccionar el color. Tal vez una gama de colores preestablecidos para seleccionar fácilmente.»
- Historias de usuario:
  1. Como administrador principal, en Casa veo los colores de las Luces del Playroom (8 muestras con su nombre) y toco uno
     para ponerlo; la elegida lleva borde grueso y ✓.
  2. Como administrador principal, en la vista C los colores están dentro de la tarjeta de la luz, bajo el brillo; en A
     y B, el botón «Color» abre la luz en grande con sus colores y «Listo» vuelve.
  3. Como administrador principal, marco otra luz con color con `casa_dispositivos_guardar` y le salen los mismos colores.
- Hecho (rama casa-colores):
  - **Modelo** (`casadispositivos.js`): campo «color» (sí/no, la columna 10 de CASA_DISPOSITIVOS, al final para que una
    hoja de antes se siga leyendo); Playroom Lights lo trae de fábrica (`CASA_COLOR_DE_FABRICA_`, en la semilla y en una
    hoja de antes sin la columna); la semilla también lo marca con una frase «pon X en rojo». Paleta fija `CASA_COLORES_`
    (blanco cálido, blanco frío, amarillo, naranja, rojo, rosa, morado, azul; cada uno con su gris, de 34 en 34) y una sola
    plantilla, «pon {n} en {c}». Control «c» con el número: `casaDispEjecutar_(…, 'c4')`, con el mismo freno de 1 s, tope
    por hora, firma y registro; el estado recuerda `color`. El puente no cambia (la frase empieza con «pon» y pasa sus
    reglas) y /estado no pregunta el color.
  - **Zonas**: `d<n>c<k>` (k de 0 a 7) con el boleto de siempre; `col<n>` solo abre o cierra los colores en A y B (se
    guarda por pantalla, `k` en KINDLE_CASA_UI; cambiar de pestaña, vista o página los cierra). Worker: `CASA_Z_OK` y
    `CASA_NAV_OK` con esas zonas y hasta 80 zonas por imagen. Complemento: `Comun.zonaCasa` las reconoce (versión 4).
  - **Dibujo** (`kindlemenu.js`): muestras redondas grises con su nombre debajo, toques de 90 px o más (C: dos filas de 4;
    la luz en grande de A y B: una fila de 8).
- Falta: publicar Apps Script y el Worker, instalar el complemento versión 4 en el Kindle (o esperar la actualización
  automática) y probarlo con la luz real (que el Asistente entienda «pon Playroom Lights en blanco cálido»).

## Ronda 7 · Lectura en el tablero (Juan, 29-nov-2026)
- Tinta: «Cuando ingreso a la pantalla me aparecen los tags con los diferentes temas. Me gustaría que al hacer clic en un
  tag nos muestre específicamente ese tema, como la lectura ahí mismo.» Y: «cuando pongo a abrir el archivo no me permite
  abrirlo» (KOReader: «File '…azw3' is not supported»: Amazon convertía el `.html` del correo a un `.azw3` que KOReader no
  abre). Correo a Amazon: **no** (opción A): la Lectura llega solo directo al tablero y a KOReader.
- Historias de usuario:
  1. Como administrador principal, en Lectura veo los temas de la semana como tarjetas grandes con cuántas piezas trae cada uno.
  2. Como administrador principal, toco un tema y lo leo ahí mismo: cada pieza con su título grande, la fuente y la fecha
     y el resumen completo en letra cómoda; paso de página con ‹ › y veo «2 / 4»; «‹ Temas» me regresa.
  3. Como administrador principal, mientras leo un tema con el Kindle cargando, el Arte no me interrumpe.
  4. Como administrador principal, toco «Abrir el libro» y la Lectura se abre en el lector de KOReader (EPUB), sin
     correos ni conversiones de Amazon.
  5. Como administrador principal, cuando hay una Lectura nueva el Kindle la baja solo.
- Hecho (rama kindle-lectura-tablero):
  - **Guardada para el Kindle** (`apps-script/lectura.js`): el envío del sábado arma la Lectura y la guarda (un JSON en el
    Drive del Hub, `LECTURA_DOC`; la anterior va a la papelera). `LECTURA_CORREO` (si/no; sin la propiedad, no) decide si
    además sale el `.html` a Amazon; `lectura_cfg` lo muestra y el robot `lectura_correo` lo cambia cuando Juan lo pida.
    `lectura_armar` con `guardar: true` la deja lista sin correo (para probar ya, sin esperar al sábado).
  - **Lectura en el tablero** (`kindlemenu.js`, datos en `kindlewidgets.js` · `kmLectura_`): tarjetas de tema (zona `t<n>`),
    el tema con páginas (`t<n>p<m>`, `temas`) y «Abrir el libro» (`abrir`); todas las zonas de 90 px o más. El Worker
    pasa `X-Kindle-Lectura` → `nav` solo en la vista lectura y devuelve `X-Lectura-Version`.
  - **Libro de la Lectura** (`lecturaEpub_`, `lecturaParaKindle_`; Worker `GET /lectura.epub`): EPUB 3 con toc.ncx, armado
    a mano sin comprimir; 304 si el Kindle ya lo tiene, 204 si no hay ninguno. `tablero_lectura.lua` lo baja a
    documents/«Lectura de la semana · <fecha>.epub» cuando la pantalla dice que hay uno nuevo (y cada 6 h) y «Abrir» lo
    abre con `ReaderUI:showReader(ruta, nil, true)`. El `.azw3` de Amazon ya no se intenta abrir.
- Falta: publicar Apps Script y el Worker, la versión nueva del complemento (actualización automática), guardar la
  Lectura de esta semana (robot `lectura_armar` con `guardar: true`) y probarlo en el Kindle de Juan.

## Ronda 7 · Sistema (Juan, 29-nov-2026, tras probar la versión 3)
- Tinta: «Es muy molesto que nos salimos a KOReader para leer algún libro o las noticias y luego es complicado volver al
  tablero. Que al terminar regrese automáticamente al tablero, o fácil.» «Poder volver a la pantalla del Kindle de forma
  fácil: en el menú de la izquierda del tablero, al final, una opción Ajustes con la opción de salir de KOReader a la
  pantalla del Kindle.» «Cuando está abierto el tablero y conecto a la computadora no lo reconoce; me tengo que salir a
  la pantalla del Kindle.» «Ya sea que esté conectado o no, que permanezca la rotación de tablero y arte, pero que después
  de cierta cantidad de tiempo la pantalla baje cada vez más su brillo, de forma muy gradual: cada 5 minutos bajar un poco
  hasta llegar al mínimo.»
- Historias de usuario:
  1. Como administrador principal, al cerrar un libro vuelvo solo al tablero (o a Libros si lo abrí desde ahí), nunca al
     explorador de archivos.
  2. Como administrador principal, mientras leo vuelvo al tablero con «← Tablero» (lo primero del menú) o tocando la
     esquina de arriba a la izquierda; la casita de KOReader también me lleva al tablero.
  3. Como administrador principal, en Ajustes (la última opción del menú) toco «Ir al Kindle» y queda la pantalla normal
     del Kindle; KOReader vuelve solo al conectar el cargador o al prender.
  4. Como administrador principal, en Ajustes elijo Sí / No para abrir KOReader al prender y al cargar, la pantalla de
     descanso de Spacio, bajar el brillo poco a poco y pasar al modo USB con la computadora; busco una actualización y,
     para casos raros, abro el explorador de archivos.
  5. Como administrador principal, conecto la computadora con el tablero abierto y el Kindle entra a su modo USB (el libro
     queda guardado); al desconectar vuelve el tablero. Con el cargador no se cierra nada.
  6. Como administrador principal, con o sin cargador el tablero y el Arte siguen rotando, y si nadie toca la pantalla el
     brillo baja de a poco; un toque lo devuelve.
- Decisiones (mías, con el porqué):
  - Ajustes cabe en el menú sin desplazarse: 10 opciones de 76 px (en tinta, desplazar o una flechita es un toque más y un
    refresco más; 76 px sigue siendo fácil de tocar). En el Hub, `KT_MENU_` suma `ajustes` con una tuerca; en el Kindle,
    `Comun.MENU`.
  - «Ir al Kindle» pregunta antes: cerrar KOReader por error obliga a conectar el cargador para volver.
  - La esquina del lector es la de «hojear páginas» de KOReader (se usa poco); se apaga en el menú del complemento.
  - Computadora o cargador: lo que manda el sistema del Kindle (com.lab126.hal usbPlugIn, que KOReader llama «plugged in
    to host») o el USB del Kindle «configured». KOReader no lo distingue (solo detiene volumd mientras corre: por eso la
    computadora no lo veía). Solo una conexión NUEVA cierra KOReader, con aviso de 3 s, y se puede apagar en Ajustes.
- Hecho (rama kindle-sistema): `tablero_sistema.lua` (volver al tablero, Ir al Kindle, la computadora), `tablero_ajustes.lua`,
  `tablero_brillo.lua`, `main.lua` (el explorador nuevo abre el tablero, «← Tablero» primero en el menú, la esquina, la
  casita), `tablero_pantalla.lua` (rotación también con batería, Ajustes al mantener el dedo), `tablero.sh` (escucha
  com.lab126.hal y anota en /var/tmp; con la computadora no toca /mnt/us ni abre KOReader «al cargar»; al desconectar
  abre el tablero) y `kindletablero.js` (Ajustes en el menú del Hub). Pruebas: la simulación (sección 13) y `tablero.sh`
  con lipc de mentira en `.github/kindle-koreader.js`.
- Falta: publicar Apps Script (el menú del Hub con Ajustes), subir la versión nueva del paquete y probarlo en el Kindle
  (lo marcado «PROBAR EN EL KINDLE»: los eventos de com.lab126.hal, /sys/class/udc en el Paperwhite 2, que al cerrar
  KOReader el Kindle entre solo a su modo USB, la esquina del lector y la luz frontal).

## Ronda 8 · Inicio C (Juan, 30-nov-2026)
- Tinta: eligió **Inicio C** entre los prototipos A · B · C «con los siguientes ajustes: el bloque Hoy en Spacio debe verse
  similar al header de la pestaña Spacio; el bloque Para hoy oscuro igual que en Inicio A». Antes: «quitaste Familia y
  Para hoy y me gustaban mucho; Música sí agregarlo; el clima más pequeño; al presionar el reloj de Madrid ir a Ciudades;
  todo lo de la pantalla de inicio debe ser presionable».
- Historias de usuario:
  1. Como administrador principal, el Inicio del tablero me muestra siempre lo mismo (ya no cambia por la hora ni el día):
     Madrid grande en paletas con la fecha, Guatemala y el clima chicos, Familia (AHORA y LUEGO), Para hoy oscuro con la
     frase y mi una cosa, lo que suena, cuántas cosas hay prendidas en Casa y Hoy en Spacio con paletas (solo cuántos).
  2. Como administrador principal, toco cualquier bloque y abre su pantalla: Madrid, Guatemala o el clima → Ciudades;
     Familia → Familia; Para hoy → Enfoque; Sonando → Música; Casa → Casa; Hoy en Spacio → Spacio.
  3. Como administrador principal, en Sonando toco ⏯ o ⏭ y la música cambia ahí mismo, sin salir del Inicio.
  4. Como administrador principal, si falta un dato (sin Spotify, sin calendario, sin clima, sin Casa, sin Spacio), el
     bloque me dice qué falta en una línea y sigue llevando a su pantalla.
- Decisiones (mías, con el porqué):
  - «Prioridad de hoy» la pinta el Kindle encima del renglón que el Hub deja en Para hoy (zona `cosa`): la una cosa vive solo
    en el Kindle (Enfoque) y así no viaja al Hub ni hace falta tocar el Worker. Sin una cosa hoy, el renglón del Hub dice
    «elígela en Enfoque».
  - ⏯ y ⏭ usan la misma acción que la pantalla Música (POST /accion con `{accion: musica, control}`, sin boleto: Música
    nunca lo usó) y a los 1,5 s se baja el Inicio otra vez. Por eso el Inicio para KOReader se dibuja cada vez (sin la
    caché de un minuto), como las pantallas del menú; el del Kindle viejo (KUAL, girado) sigue con su caché.
  - Casa en el Inicio solo cuenta (prendidas, apagado o sin estado) con lo que el Hub recuerda: no le pregunta a Google.
  - Arreglo de paso: el complemento cortaba X-Tablero-Zonas en 400 letras (`tablero_red.lua`); el Inicio C (21 zonas) y
    Casa con sus dispositivos pasan de eso y los botones de abajo se quedaban sin zona. Ahora hasta 2400 (80 zonas, como
    el Worker).
- Hecho (rama kindle-inicio-c): `kindletablero.js` (`ktTablero_` = Inicio C, `ktInicio*_`; se fueron las fichas del
  tablero A), `kindlewidgets.js` (`kpCasaInicio_`; Sonando usa `kmMusica_`; el robot `kindle_vista_prueba` con vista
  `tablero` dice qué tiene cada bloque), `kindlepantalla.js` (el Inicio sin girar va con sus zonas), `tablero_comun.lua`
  (`Comun.INICIO`), `tablero_pantalla.lua` (los bloques, ⏯ ⏭ en el Inicio y la una cosa encima) y `tablero_red.lua`.
  Pruebas: `.github/kindle-pantalla.js` (secciones 6 y 7: mismos bloques siempre, qué falta, zonas de 90 px o más, ninguna
  zona muerta) y la simulación (sección 16).
- Falta: publicar Apps Script, subir la versión nueva del complemento y probarlo en el Kindle (lo marcado «PROBAR EN EL
  KINDLE»: el gris y las letras de «Prioridad de hoy»).

- Ajuste (Juan, 30-nov-2026): «Hoy en Spacio» va en **blanco** («white version») con las paletas oscuras de Spacio, y en Para hoy
  «Tu una cosa» pasa a **«Prioridad de hoy: …»** («no sé qué significa tu una cosa, es confuso»); Enfoque usa la misma palabra.

## Ronda 8 · Batería y wifi en el Inicio (Juan, 30-nov-2026)
- Tinta: «En la pantalla de inicio también me gustaría agregar en pequeño en alguna esquina el porcentaje de batería del
  Kindle y si está conectado al wifi. También que permita hacer click en el wifi para conectarse a alguna red o abrir las
  opciones.» La esquina: arriba a la derecha de la banda de la hora, en la línea de GUATEMALA, en gris claro y chico.
- Historias de usuario:
  1. Como administrador principal, en el Inicio veo arriba a la derecha cuánta batería tiene el Kindle («82 %» con la pila,
     y un rayito si está cargando) y si tiene wifi (abanico lleno = conectado; oscuro y tachado = sin red).
  2. Como administrador principal, si la batería o el wifi cambian, la esquina se pone al día sola (como mucho en un
     minuto, y enseguida al volver la red), sin parpadear la pantalla entera.
  3. Como administrador principal, toco el wifi y se abre un menú en español: con red, «Cambiar de red» y «Apagar wifi»;
     encendido sin red, «Conectar de nuevo», «Elegir una red» y «Apagar wifi»; apagado, «Encender wifi» y «Encender y
     elegir una red». Elegir abre la lista de redes de KOReader para conectarme a otra.
- Decisiones (mías, con el porqué):
  - Lo pinta el Kindle (es en vivo y no depende del Hub), con el patrón de «Prioridad de hoy»: el Hub deja la zona
    `estado` (152 × 34 de diseño, después de las de Ciudades: nunca se toca) y dibuja ahí un respaldo con
    `X-Kindle-Bateria` (así el complemento viejo y el Kindle de KUAL también ven la batería); el complemento la tapa con
    el gris de la banda y dibuja lo de ese momento con la misma geometría (`tablero_estado.lua`). La zona `wifi`
    (124 × 90, desde el borde de arriba) va ANTES que Ciudades: es la que se toca. Tocar Guatemala o «madrugada» sigue
    llevando a Ciudades.
  - Batería: `Device.powerd:getCapacity()` (KOReader la guarda 60 s) e `isCharging()`; wifi: `NetworkMgr:isWifiOn()` e
    `isConnected()` (en Kindle: sysfs y la dirección de wlan0). Se revisa cada 60 s y con NetworkConnected/Disconnected;
    si cambió, `setDirty("ui")` solo en esa zona (parcial y sin parpadeo; «fast» dañaría los grises).
  - En KOReader no existe `NetworkMgr:showNetworkMenu`. En Kindle sí existen `toggleWifiOn(callback, long_press,
    interactive)` (enciende, se conecta a una red guardada y, con long_press, muestra la lista de redes: lo mismo que
    mantener el dedo en «Wi-Fi connection» del menú de KOReader) y `toggleWifiOff(callback, interactive)`. El menú en
    español los usa; si un KOReader viejo no los tiene, usa `turnOnWifi`/`turnOffWifi` o avisa que se haga desde el menú.
- Hecho (rama kindle-estado): `kindletablero.js` (`ktInicioEstado_`, `ktWifi_`, `ktRayo_`; zonas `wifi` y `estado`),
  `tablero_estado.lua` (nuevo: leer, pintar y el menú de red), `tablero_pantalla.lua` (un bloque al final y cuatro
  enganches: pintar, tocar, revisar cada minuto y desprogramar). Paquete versión 11. Pruebas: `.github/kindle-pantalla.js`
  (secciones 6 y 7) y la simulación (sección 17, con dobles de PowerD y NetworkMgr).
- Falta: publicar Apps Script, subir el paquete y probarlo en el Kindle (lo marcado «PROBAR EN EL KINDLE»: el tamaño de
  la letra de «82 %», que la lista de redes aparezca con «Elegir una red» y que un KOReader viejo muestre el título del menú).

## Perfil por llave (Juan, 2-dic-2026, #1170 T1)
- Tinta: «quiero que el Dashboard sea exactamente igual y la única diferencia: quitar Spacio…» para un segundo Kindle (de
  familia). Para ese perfil, la pestaña Spacio se llama «Mi tablero» (su contenido es T6; ahora, el título y «Se arma en
  un momento») y nunca hay datos de Spacio, tampoco en el Inicio («Hoy en Spacio» no va). Casa, Música, Familia y
  Ciudades son compartidas. Mis temas desde un Kindle de familia no cambia la Lectura del principal (aquí se niega; la
  Lectura por perfil es T5).
- Historias de usuario:
  1. Como administrador principal, al crear la llave en Ajustes → Kindle elijo si el Kindle es mío o de familia (con un
     nombre corto) y lo veo en la lista; «Ver cómo se ve» lo muestra como lo ve ese perfil.
  2. Como dueña de un Kindle de familia, donde el principal ve Spacio veo «Mi tablero», y en el Inicio no está «Hoy en
     Spacio»; todo lo demás es igual y Casa y Música me responden.
  3. Como dueña de un Kindle de familia, «Listo» en Mis temas no cambia la Lectura del principal.
  4. Como administrador principal, mi Kindle de siempre (llave sin perfil) sigue igual.
- Decisiones (mías, con el porqué):
  - El perfil va en la llave (`perfil: { tipo, nombre }` en KINDLE_PANTALLAS) y una sola función lo lee:
    `kpfPerfil_(d)` (`apps-script/kindleperfil.js`) da el menú con sus etiquetas, `ve(x)`, `permite(x)` y `puede(x)`
    (lo permite el perfil Y la llave la creó el principal de hoy, como antes). Sin perfil = principal (las llaves de
    antes); un perfil guardado raro = familia, nunca principal. `kxDeJuan_` ya no existe y ningún otro archivo mira
    `d.perfil` ni `d.por` (lo revisa la sección 11 de `.github/kindle-pantalla.js`).
  - Desde el servidor, sin tocar el Kindle: la zona «spacio» del menú es la misma; cambian su etiqueta (`ktMenu_` dibuja
    siempre el menú del perfil y se niega a dibujar sin él) y su pantalla (`kmtDibujo_`, `apps-script/kindlemitablero.js`, T6). Los datos de Spacio
    (`kmSpacio_`, `kpSpacioHoy_`) ni se leen si el perfil no los ve, y la caché de imágenes de la pantalla de bloqueo
    separa por tipo de perfil.
  - Sin «Hoy en Spacio», Casa baja hasta abajo en el Inicio y «Tu semana» va a lo ancho en el Mosaico horizontal.
- Hecho (rama claude/kindle-perfiles): `kindleperfil.js` (nuevo), `kindlepantalla.js`, `kindletablero.js`,
  `kindlemenu.js`, `kindlerevista.js`, `kindleacciones.js`, `alma/kindle.html`. Pruebas: `.github/kindle-pantalla.js`
  (sección 11).
- Falta: lo que dibuja el mismo Kindle (el menú de Libros y el aviso «Abriendo Spacio…» de `tablero_comun.lua`) todavía
  dice «Spacio» en un Kindle de familia, hasta que el paquete reciba las etiquetas del Hub; el icono de «Mi tablero» es
  el del edificio de Spacio.
  (Las etiquetas que dice el Kindle: hechas en T2, abajo. El icono sigue igual.)

## Emparejar desde el Kindle e instalador único (Juan, 2-dic-2026, #1170 T2 y T3)
- Tinta: «onboarding intuitivo y fácil… todo sea una sola instalación… desde el celular». Nadie copia llaves a mano; el
  perfil se elige al aprobar; el principal aprueba con un toque en Ajustes → Kindle.
- Historias de usuario:
  1. Como administrador principal, copio un solo archivo («Instalar el Tablero») al Kindle ya liberado y lo abro: queda el
     complemento del tablero y la extensión de KUAL, sin llaves.
  2. Como administrador principal, el Kindle me muestra un código de 6 dígitos; en Ajustes → Kindle lo escribo (se
     consulta solo: «Lo pidió un Kindle a las 15:02»), elijo «Tuyo» o «De familia» con su nombre corto y toco Aprobar.
  3. Como dueña del Kindle, en unos segundos el Kindle abre el tablero solo; lo que dice el propio Kindle (Libros, Ajustes,
     «Abriendo …») dice «Mi tablero» y nunca Spacio.
- Cómo funciona (decisiones mías, técnicas y de seguridad):
  - El Kindle inventa su parte (16 bytes de /dev/urandom; si no puede, no pide nada) y pide el código por el Worker
    (`POST /emparejar`, sin llave). El Hub le suma una sal de 128 bits (la de la llave del navegador, `kdlSal_`) y guarda
    solo la huella de `kdl_ + parte + sal` con el código (10 min). La sal sale una vez; la parte nunca sale del Kindle.
  - El Kindle pregunta cada 5 s con esa llave solo en `X-Kindle-Llave` (`GET /emparejar/estado`): esperando, vencido (pide
    otro solo) o listo (con el menú de su perfil). Hasta que el principal aprueba, la llave no abre nada (401).
  - Aprobar: solo el principal con su sesión, con la consulta antes (se hace sola al escribir los 6 dígitos); crea la
    pantalla con su perfil (`kpNueva_`, la misma que «Crear llave») y borra el código.
  - Topes: 12 códigos por minuto y 10 esperando a la vez (Hub; eran 6 y 5 hasta el 2-dic-2026), 200 preguntas por código; en el Kindle, 3 códigos seguidos
    sin aprobar y se queda quieto hasta un toque.
  - El Kindle guarda la llave cambiando solo la línea `LLAVE=` de su pantalla.conf (`Comun.guardarLlave`).
  - Lo que dice el propio Kindle sale del menú del perfil que manda el Hub (`kpfMenuTexto_` → `X-Tablero-Menu` y la
    respuesta «listo»; `Comun.nombre`, `Comun.marca`, `Comun.titulo`); se guarda en el Kindle para usarlo sin red.
  - `tablero.sh encender` arranca sin llave si KOReader se abre solo (así, recién instalado, abre KOReader y busca
    actualizaciones).
  - Instalador único: `kindle/koreader/armar-instalador-unico.js` → `kindle/instalar-el-tablero.sh` (con `--revisar`). Lleva el
    complemento, la extensión entera (config.xml, menú, tablero.sh, pantalla.sh) y pantalla.conf sin llave solo si no
    existía (uno que ya existe no se toca). Los otros dos libros quedan para el Kindle de Juan.
- Hecho: `apps-script/kindleemparejar.js` (nuevo), `kindlepantalla.js`, `kindleperfil.js`, `Código.js`,
  `alma/kindle.html`, el Worker, `tablero_emparejar.lua` (nuevo), `tablero_comun.lua`, `tablero_red.lua`,
  `tablero_pantalla.lua`, `tablero_ajustes.lua`, `main.lua`, `tablero.sh`. Pruebas: sección 12 de
  `.github/kindle-pantalla.js`, la 8 de `.github/kindle-koreader/simular.lua` y las de emparejar e instalador único de
  `.github/kindle-koreader.js`.
- Niebla (de Juan): el nombre del complemento en el gestor de complementos de KOReader sigue «Tablero Spacio» (`_meta.lua`
  no puede leer el perfil); un Kindle con la llave revocada dice «Crea otra en Ajustes → Kindle» en vez de volver a
  mostrar un código.

## Configuración en el celular y Lectura por perfil (Juan, 2-dic-2026, #1170 T4 y T5)
- Tinta: «onboarding intuitivo y fácil… desde el celular», «Lectura: fuentes y temas de su elección» y «La Lectura del
  principal no cambia por el Kindle de familia».
- Historias de usuario:
  1. Como dueña de un Kindle de familia, al aprobarse mi Kindle (y cuando quiera, en Ajustes → «Configurar desde el
     celular») veo un QR; lo escaneo y en el celular, sin cuentas ni contraseñas, sigo 5 pasos: Bienvenida, Lectura,
     Tus libros, Mi tablero y Listo.
  2. Como dueña, en Lectura marco mis temas (hasta 10) y agrego mis fuentes (nombre y dirección del sitio o de su RSS);
     el Hub prueba cada fuente antes de guardarla y quedan en «Mis fuentes».
  3. Como dueña, en mi Kindle la revista, el libro, la Lectura sin internet, la búsqueda y el archivo traen solo mis temas;
     «Mis temas ›» en el Kindle guarda en mi Lectura.
  4. Como administrador principal, mi Lectura, mis temas y el correo a Amazon no cambian por el Kindle de familia.
- Cómo funciona (decisiones mías, técnicas y de seguridad):
  - Lectura por perfil (`apps-script/lectura.js`): el pid de un perfil es «principal» o el id de la pantalla de familia
    (`kpfPerfil_(d).lectura`; el id ahora es único aunque dos se creen en el mismo milisegundo). Lo de familia vive en
    `LECTURA_PERFIL_<pid>` = { fav, fuentes }; el principal sigue en `LECTURA_CFG` y `LECTURA_FAVORITOS` sin cambios.
    Su catálogo: los temas de fábrica (nunca los temas que agregó el principal) y, con fuentes, «Mis fuentes» (`mf-<pid>`).
    Sin elegir trae los temas de fábrica de familia (`LECTURA_FAV_FAMILIA_DEF_`, 2-dic-2026: Crianza y estoicismo, Vida
    y bienestar, Ciencia y el tema nuevo «España, nómadas digitales y Nueva Zelanda»); la página los muestra marcados la
    primera vez (`de_fabrica`) y no guarda nada hasta que ella elige; su primera fuente se suma a esos 4.
  - Un solo armado por semana con la unión de los marcados de todos los perfiles vivos (`lecturaArmadoTemas_`): un tema
    compartido se arma una vez; hasta 20 temas, primero los del principal. La edición guarda `perfiles` (quién marcó qué)
    y el archivo, por edición, los ids, quién marcó qué (en números) y un titular por tema.
  - Cada Kindle ve su vista (`lecturaVista_`): solo sus temas, numerados 0…n-1, así el Kindle no cambia. Lo que marcó al
    armarse queda fijo toda la semana (el Kindle guarda sus páginas sin internet); un perfil que no estaba al armarse ve
    los temas de la edición que marca ahora; una edición de antes de los perfiles es toda del principal (un Kindle de
    familia no la ve en el archivo). El mapa sin internet sube a la versión 3 y tiene caché por perfil; el EPUB de
    familia dice «Alma» como autor (sin «Spacio»).
  - Configuración en el celular (`apps-script/kindlebienvenida.js`, `alma/kindle-bienvenida.html`): el Kindle pide la
    vista «configurar» con su llave; el Hub dibuja el QR en la imagen (`apps-script/kindleqr.js`: QR de la norma, modo
    byte, corrección M, versiones 1 a 10; sin librerías en el Kindle) con la dirección de la página y un boleto de 24
    hexadecimales después de «#» (atado a la huella de esa llave, un solo uso, 30 min; se repite mientras no se usa). La
    página lo cambia una vez por una sesión de 2 h (el Hub guarda solo su huella) y con ella solo ve el nombre corto y su
    Lectura, y solo cambia sus temas y sus fuentes. Revocar el Kindle corta la página. Topes: 40 pedidos por minuto por
    sesión, 20 fuentes probadas por hora y 30 boletos abiertos por minuto en todo el Hub. La página no carga sa-nav ni
    pide entrar al Hub (exenta de la roca en `.github/una-roca.js`).
  - En el Kindle: «configurar» es una vista más del Hub (`Comun.VISTAS_HUB`, el Worker la deja pasar), la abre la primera
    fila de Ajustes en un Kindle de familia y se abre sola al terminar de emparejar uno de familia.
- Hecho: `lectura.js`, `kindlebienvenida.js` y `kindleqr.js` (nuevos), `kindleperfil.js`, `kindleacciones.js`,
  `kindlepantalla.js`, `kindlemenu.js`, `kindlerevista.js`, `Código.js`, el Worker, `tablero_comun.lua`,
  `tablero_ajustes.lua`, `tablero_emparejar.lua`, `tablero_pantalla.lua`, instaladores rearmados. Pruebas: sección 12 de
  `.github/lectura.js`, sección 13 de `.github/kindle-pantalla.js` (con jsQR si está: `JSQR=<ruta>`) y la 8 de la
  simulación.
- Tinta (Juan, 2-dic-2026): «Agrega algunos temas como los que sugieres. Bastante neutral. Noticias de España, de nómadas
  digitales y Nueva Zelanda. Pero no pongas noticias con demasiada inclinación a la izquierda. Preferencia a fuentes de
  derecha o neutrales». Tema nuevo del catálogo `espana-nomadas-nz` (6 piezas; enfoque neutral, hechos separados de la
  opinión, sin sucesos ni farándula) con 8 fuentes probadas ese día: El Debate, The Objective, Europa Press, The Olive
  Press, interest.co.nz, The Platform, Nomad Capitalist y Nomadic Matt. Al principal le llega a su catálogo sin marcar
  (el catálogo suma solo los temas nuevos de fábrica); sus marcados no cambian. Los nombres de tema se cortan a 48 letras
  (antes 40) para que este quepa entero. Pruebas: sección 12 de `.github/lectura.js`.
- Niebla (de Juan): ¿«Mis fuentes» como
  un solo tema o una fuente dentro de un tema del catálogo? (hoy, un tema); el Kindle de familia que cambia sus temas a
  media semana los ve el sábado siguiente.

## Mi tablero (Juan, 2-dic-2026, #1170 T6)
- Tinta: «Nosotros hacemos hosting del tablero. Ella solo actualiza las partes relevantes. Si quiere crear un tablero hay
  que guiarla como una asesoría y preguntarle en forma de coaching… Luego que le ponga a su Claude un custom prompt para
  que su Claude guarde datos en una Google Sheet… Mientras esa sección esté vacía poner un código QR con un link que la
  lleve a hacer este proceso».
- Historias de usuario:
  1. Como dueña de un Kindle de familia, con Mi tablero vacío veo «Arma tu tablero con Alma», 3 pasos y un QR; lo escaneo
     y el celular abre directo la asesoría.
  2. Como dueña, Alma me pregunta una cosa a la vez qué quiero ver cada día y cómo se mide; al final me propone de 3 a 6
     bloques y veo cómo se verían en mi Kindle; confirmo o le pido cambios.
  3. Como dueña, escribo mi correo de Google y recibo el enlace a mi hoja y un texto con «Copiar» para las instrucciones de
     mi Claude, con 3 pasos (conectar Google Drive, pegar, probar).
  4. Como dueña, lo que le cuento a mi Claude (él deja una nota en mi carpeta «Mi tablero · anotaciones») aparece en la
     pestaña «Datos» y en Mi tablero en unos 10 minutos; antes de la primera anotación veo mis bloques vacíos y «Tu Claude
     todavía no anotó nada».
  5. Como administrador principal, el Kindle de familia nunca ve nada de Spacio y una sesión de la página no toca el
     tablero de otro Kindle.
- Cómo funciona (decisiones mías, técnicas y de seguridad):
  - Una sola función da los datos: `kmtDatos_(pf)` (`apps-script/kindlemitablero.js`). El id del tablero sale del perfil
    (`kpfPerfil_(d).tablero` = id de la pantalla de familia); lo guardado va en `KINDLE_MI_TABLERO_<id>` = { hoja, correo,
    bloques, creado, cambiado } (propiedades del script). El Kindle dibuja con los bloques guardados en el Hub, no con la
    pestaña «Bloques» (protegida, para que su Claude la lea): el Hub solo abre la hoja cuyo id guardó y solo lee «Datos».
  - Tipos cerrados: número (último valor y su unidad), progreso (último valor contra su meta, con barra y %), racha (días
    seguidos con «sí» hasta hoy o hasta ayer si hoy no hay, y los últimos 7 días), lista (los últimos 3) y texto (el
    último). Títulos de hasta 22 letras (caben enteros en la tarjeta), ids sin acentos derivados del título.
  - Lectura de la hoja: las últimas 400 filas, caché de 10 min por Kindle; si Google falla, lo último bueno (6 h) con «No
    pude leer tu hoja ahora: muestro lo último» y se reintenta a los 2 min. Fechas de Sheets (en la zona de la hoja) o en
    texto (AAAA-MM-DD o D/M/AAAA); se ignoran filas sin fecha, de días futuros o de bloques que no son suyos.
  - Kindle: la vista «spacio» de un perfil de familia (`kpMenuVista_` → `kmtVista_` → `kmtDibujo_`), horizontal (de pie
    la gira `kpDibujar_` como las demás pantallas del menú). Sin toques propios: se actualiza tocando «Mi tablero» en el
    menú. Vacío: el QR (`kbQr_`, el mismo de «configurar») con el boleto de la Configuración en el celular y `&p=tablero`;
    una llave que no aprobó el principal de hoy no recibe QR.
  - Asesoría: acciones `tablero`, `asesoria` y `tablero_crear` de `kindleBienvenidaApi_` con la sesión de la página. El
    saludo es fijo (sin modelo). Cada respuesta va a `claude_` (modelo barato: `KINDLE_TABLERO_MODELO` o el escalón 0 de
    Creator) con el prompt en JSON (`KMT_PROMPT_`) y la conversación; la respuesta se valida (`kmtRespuesta_`): JSON
    inválido → «me perdí, ¿me lo repites?»; menos de 3 bloques válidos → sin propuesta. La conversación vive en la caché
    de la sesión (2 h). Topes: 8 mensajes suyos (el 8.º ya pide proponer; después solo «Propón mi tablero»), 14 llamadas
    por sesión, 150 por día en todo el Hub; 4 armados por sesión y 5 hojas nuevas por día. La página no manda bloques:
    confirmar usa la propuesta guardada en la sesión.
  - La hoja: «Mi tablero · <nombre>» de la cuenta del Hub con «Datos» (fecha, bloque, valor, nota) y «Bloques» (id,
    título, tipo, unidad, meta, orden, cómo se mide; protegida). Se comparte con edición al correo que ella escribe
    (validado; se guarda en propiedades; la página y el Kindle nunca lo muestran entero). Rehacer usa la misma hoja, no
    borra «Datos» y, si cambia el correo, comparte con el nuevo y quita el anterior.
  - Las notas (2-dic-2026; hecho verificado: el conector de Google Drive de Claude solo crea archivos, con title,
    textContent, contentMimeType y parentId, y los lee; no edita una hoja ni le agrega filas). Al crear el tablero el Hub
    crea también la carpeta «Mi tablero · anotaciones» con «pasadas» y «revisar» adentro, compartida con edición a su
    correo (rehacer usa la misma y cambia el correo); sus ids van en `KINDLE_MI_TABLERO_<id>` (carpeta, pasadas, revisar).
    Su Claude crea una nota de texto por dato: título «AAAA-MM-DD · id-del-bloque», contenido «valor | nota».
    `kmtNotasRecoger_` las pasa a «Datos»: al leer el tablero (antes de leer la hoja) y cada 10 minutos desde procesarCola
    (`kmtNotasSiToca_`, en lo de fondo; hasta 10 tableros por vez). Solo las de arriba de SU carpeta (id guardado; nunca
    otra ni sus subcarpetas), solo texto plano (hasta 2 KB) o Docs (exportado como texto con la API de Drive y el permiso
    que el Hub ya tiene: sin DocumentApp, que pediría autorizar de nuevo), hasta 25 por pasada. Se validan
    (`kmtNotaValidar_`: fecha real, de hasta un año atrás y no después de mañana; un bloque suyo; valor de hasta 80 letras
    y número en número y progreso; sin correos ni teléfonos; nunca una fórmula), una fila por nota en orden de fecha y de
    creación (la más nueva del día gana), y la nota se mueve a «pasadas»; las inválidas a «revisar» (no cuentan). Nunca se
    borra una nota; las ya pasadas se recuerdan (últimas 300, `KINDLE_MI_TABLERO_NOTAS_<id>`) por si Drive no deja moverla,
    y un candado de caché por tablero evita dos pasadas a la vez.
  - Prompt para su Claude (`kmtPromptClaude_`): el id de SU carpeta, cómo crear cada nota (parentId, title, textContent,
    text/plain con disableConversionToGoogleType), cada bloque como «[id] Título · tipo: cómo se mide. Valor: …», las reglas
    (una nota por dato, solo crear y nunca borrar, cambiar ni mover archivos, la fecha del dato, preguntar si duda, decir
    qué anotó, sin datos de otras personas, avisar que conecte Google Drive si no puede) y al final el enlace de su hoja
    solo para mirar (el total de un progreso). Nunca pide editar la hoja. Nada de Spacio ni del principal.
- Hecho: `apps-script/kindlemitablero.js` (nuevo), `kindlebienvenida.js` (acciones y `kbQr_`), `kindleperfil.js`
  (`tablero`), `kindlepantalla.js`, `kindlemenu.js`, `Código.js` (registro de IA y `kmtNotasSiToca_` en procesarCola), `alma/kindle-bienvenida.html` (paso 4).
  Pruebas: sección 14 de `.github/kindle-pantalla.js` (con Sheets y modelo de mentira).
- Niebla (de Juan): el diseño de las tarjetas en el Kindle y de la vista previa (uno solo, en el lenguaje del tablero; sin
  A/B/C todavía); el icono de «Mi tablero» sigue siendo el del edificio; si Drive deja que la cuenta del Hub mueva a
  «pasadas» una nota que creó la cuenta de ella (si no, la nota se queda arriba pero ya no cuenta dos veces); la hoja
  sigue compartida con edición (podría bastar con ver, ahora que su Claude no escribe ahí);
  el día de «hoy» de la racha usa la zona del Hub (no la de ella); los textos de lista y texto se ven tal cual los escribe
  su Claude (limpios de enlaces, correos y teléfonos).

## Libros desde Drive (Juan, 2-dic-2026, #1170 T7)
- Tinta: «Libros de su elección» y «onboarding intuitivo y fácil… desde el celular».
- Historias de usuario:
  1. Como dueña de un Kindle de familia, en el paso «Tus libros» de la configuración en el celular escribo mi correo de
     Google (o uso el que ya di en Mi tablero) y recibo mi carpeta «Mis libros» en Google Drive.
  2. Como dueña, abro mi carpeta en el celular, subo un EPUB, PDF o MOBI sin DRM (hasta 60 MB) y llega solo a mi Kindle,
     a Libros, con wifi y en unos minutos; la página me muestra lo que ya está en la carpeta (nombre y tamaño).
  3. Como dueña, mientras llegan veo «Bajando 2 de 5» en Libros, y nada se traba.
  4. Como dueña, si borro un libro de mi carpeta, en mi Kindle se queda; uno que ya llegó no vuelve a bajarse.
  5. Como administrador principal, mi Kindle no cambia y ningún Kindle puede pedir un libro que no esté en SU carpeta.
- Cómo funciona (decisiones mías, técnicas y de seguridad):
  - Hub (`apps-script/kindlemislibros.js`, nombres con kml): `KINDLE_MIS_LIBROS_<id de la pantalla>` = { carpeta, correo,
    creado, cambiado }. La carpeta «Mis libros · <nombre>» es de la cuenta del Hub, compartida con edición a su correo
    (validado con `kmtCorreo_`, en propiedades; la página solo lo ve con máscara). Cambiar de correo comparte con el nuevo
    y quita el anterior. Topes: 5 carpetas nuevas por día en todo el Hub y 4 intentos por sesión de la página.
  - La lista (`kmlLista_`, la única que lee la carpeta): solo la carpeta guardada (getFiles no entra a subcarpetas; nunca
    busca), solo .epub, .pdf o .mobi con un MIME suyo (octet-stream pasa para EPUB y MOBI), de 1 byte a 60 MB, hasta 200,
    con el nombre limpio («../a:b.epub» → «a b.epub») y sin repetir («Nombre (2).epub»). Caché de 2 min por Kindle.
  - Un libro (`kmlParte_`): solo un id que esté en la lista de ESA llave (si no está, se lee la carpeta otra vez una vez);
    el Hub lo baja de Drive (API v3, `alt=media` con Range, con su propio permiso) en partes de 2 MB; la primera se revisa
    por dentro (EPUB = zip, PDF = %PDF, MOBI = BOOKMOBI; si no, 415). Tope de 1 GB por Kindle por día.
  - Perfil: `mis_libros` en `KPF_REGLAS_` (solo familia). Ops del Kindle `libros_mios` y `libro_parte` (con `libro` y
    `desde`); acciones de la página `libros` y `libros_crear`.
  - Worker: `GET /libros/mios` (solo id, nombre limpio y tamaño; hasta 200) y `GET /libros/mio/<id>` con X-Libro-Desde →
    200 con X-Libro-Desde y X-Libro-Total (la parte tiene que ser la pedida, de hasta 2 MB y dentro del libro). La llave
    solo en X-Kindle-Llave; nunca una dirección (decisión 002).
  - Kindle (`tablero_mislibros.lua`): solo si el menú del perfil no trae «marca» (familia). Pregunta la lista al abrir el
    tablero o Libros y cada 30 min (tras una falla, 10 min); baja cada libro nuevo por partes a
    documents/Mis libros/.<id>.bajando y sigue donde quedó; al completarse lo revisa por dentro y le pone su nombre. Una
    cosa a la vez por el proceso hijo de `tablero_red.lua`, solo con wifi y cargando o con 40 % de batería, y cede 8 s ante
    cualquier toque. 3 fallas seguidas: ese libro espera a la próxima lista; 404, 413 o 415: no se pide más mientras no
    cambie de tamaño. Lo bajado queda por id en `mis-libros.json` (no se repite aunque se borre del Kindle); nunca borra un
    libro terminado. Libros dice «Bajando k de n» junto a «KOReader ›» y se arma otra vez cuando llega uno.
  - Página: el paso 2 «Tus libros» (sin «Muy pronto»): correo o el ya dado, «Crear mi carpeta», los 3 pasos (abrir,
    subir, llegan solos), «Abrir mi carpeta», la lista con nombre y tamaño, «Ver otra vez» y «Si borras un libro de tu
    carpeta, en tu Kindle se queda».
- Pruebas: sección 15 de `.github/kindle-pantalla.js`, Worker (Mis libros) en `.github/kindle-koreader.js` y sección 20 de
  la simulación. Captura: `capt-perfiles/11` a `13` (scratchpad).
- Niebla (de Juan): si el Kindle debería bajar también mientras se lee un libro (hoy solo con el tablero o Libros abiertos); el tope de 60 MB
  y de 1 GB por día; mostrar en la página si un libro ya llegó al Kindle (hoy no: el Hub no sabe qué bajó cada Kindle).

## Paquete único sin KUAL (Juan, 2-dic-2026, #1170)
- Hechos (kindlemodding.org, 2-dic-2026): con WinterBreak2 («hdnext») KUAL «is now obsolete and does not work»; el jailbreak
  deja KPM (`/var/local/kmc/bin/kpm`, opciones `-y`, `update`, `install`); `;kpm install koreader` pone KOReader en
  /mnt/us/koreader y su libro «KOReader» en documents (`kpm launch koreader --asap`); los .sh de documents se abren como
  libros. WinterBreak2: wb2.zip de github.com/KindleModding/Winterbreak2 (release v1.1.0: solo winterbreak2/dialoger.html)
  copiado a la raíz y https://penguins184.xyz/wb2 en el Navegador experimental.
- Cómo funciona:
  - Instalador único (`kindle/koreader/armar-instalador-unico.js`): sin KOReader, lo pide a KPM (`kpm -y update` y
    `kpm -y install koreader`, lo que dice queda en instalar-el-tablero-kpm.txt); si no hay KPM o no pudo, no toca nada y
    dice «Escribe ;kpm install koreader en la búsqueda y vuelve a abrir este libro». La carpeta `extensions/pantalla-spacio`
    sigue donde estaba (el Kindle de Juan y la actualización automática no cambian): es solo una carpeta; tablero.sh lo
    llaman el arranque (upstart), KOReader y la OTA, nunca KUAL. Lo que dice ya no nombra a KUAL.
  - Paquete (`kindle/koreader/armar-paquete-kindle.js [--salida] [--wb2] [--sin-red]`): «Tablero para Kindle/» con
    README-PRIMERO.txt (5 pasos), documents/instalar-el-tablero.sh y winterbreak2/ (bajado con curl y revisado: zip de
    verdad, todo dentro de winterbreak2/, sin «..», hasta 5 MB) y el mismo contenido en tablero-kindle.zip. Por omisión
    fuera del repo; WinterBreak2 nunca entra al repo (hay un check).
- Pruebas: sección 5 de `.github/kindle-koreader.js` (con y sin KOReader, KPM de mentira que instala o que falla, sin KUAL,
  el paquete con un wb2.zip de prueba, uno malicioso y sin red).
- PROBAR EN EL KINDLE: que kpm corra desde un libro (scriptlet) en el Paperwhite 1 con 5.6.1.1 y que la salida del libro se
  vea en pantalla; que el arranque (`mntroot rw`) funcione como root desde el libro.
- Niebla (de Juan): publicar tablero-kindle.zip en hub.spacioam.com/kindle/ (no publicado: falta decidir dónde se enlaza);
  la guía de WinterBreak2 dice que con un sistema menor a 5.16.4 conviene el WinterBreak original (jailbreaks.json lo
  pone en rango: plan B WinterBreak, ya anotado en el issue).
