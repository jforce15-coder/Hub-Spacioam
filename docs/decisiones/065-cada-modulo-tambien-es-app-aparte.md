# 065 · Cada módulo del Ecosistema de Alma vive dentro de Alma y también es una app aparte; lo social se junta en Clubs
**Estado:** vigente
**Enmienda:** 16-dic-2026: Clubs ya se desarrolla por fases (Decisión 067); toda app aparte se llama «… by Alma» en la tienda;
Movement ahora se llama Body Skills. 17-dic-2026: Cocina también es un módulo con su app aparte (Juan: «el módulo de
cocina también tiene que ser un app aparte»).
**Fecha:** 16-dic-2026 · **Quién decidió:** Juan (dentro de Alma y también app aparte; Clubs reúne lo social; publicar,
«aún no»; Clubs se desarrolla ya; «by Alma»; Body Skills); el cómo (carpetas, Núcleo común, ventanilla, cáscara, el check),
Claude (técnica)

## Contexto
Juan, 16-dic-2026: «La música, Moments, el app de movement o de fitness, la de finanzas, van a ser apps que van a estar
integradas dentro del ecosistema de Alma, pero que también van a ser aplicaciones aparte. O sea, cada una de esas, digamos
que el de Music Studio debería tener una app aparte. El de Fitness debería tener un app aparte. El de Finanzas debería tener
otra app aparte.»

Y el mismo día, sobre un quinto componente: «Clubs va a reunir todo, es decir, va a reunir lo de movement, la parte social,
va a reunir también clubs, también lo vamos a agregar para el tema de business o profession, y clubs también lo vamos a
agregar para el tema de moments, por ejemplo con eventos y conciertos. Entonces… es una plataforma aparte, pero que está
enlazada a todos. Es uno de los componentes sociales.»

Cómo está hoy (hechos del 16-dic-2026):
- **La app de Alma es una sola pieza.** alma-app es un proyecto de XcodeGen (project.yml) con cuatro targets: la app (Alma),
  dos extensiones (NotifAlma, IslaAlma) y el App Clip de la Sala (AlmaClip). Todo el código vive junto en la carpeta Alma/
  (unos 230 archivos). Las extensiones y el Clip reusan código nombrando archivo por archivo en project.yml (el Clip: la
  pantalla Sala, sus reglas y Avisos.swift, que salió a su propio archivo para eso). No hay un núcleo común con nombre.
- **Jam Studio** (lo que Juan llama Music Studio) es una página del Hub, `alma/musica-estudio.html`: todo suena y se guarda en
  el aparato, sin datos del negocio. La app de Alma la abre como página.
- **Moments** es nativo: un tipo de la Cámara de la app (unos 20 archivos de Cámara, Moment y Obturador). Casi todo es suyo,
  pero en algunos puntos mete la mano en las tripas de Alma: pinta a Los 4, le pregunta a la voz si hay una llamada, usa
  piezas visuales que viven dentro de la pantalla Health.
- **Body Skills** (la app del cuerpo; antes se llamaba Movement) todavía no existe (su spec viene aparte).
- **Finanzas** no existe como módulo: en el menú abre Tu vida en el área Finanzas (proyectos y conversaciones). Lo demás de
  dinero es del negocio (los reportes de los propietarios, Pagar a Spacio AM, las cuentas de depósito) y no es esto.
- **Clubs** no existe. Hoy nada del ecosistema tiene cuentas para gente de afuera, ni perfiles, ni grupos entre personas.

## Decisión
- **Cuatro módulos, cada uno en dos lugares.** Jam Studio, Moments, Body Skills y Finanzas son **Módulos** del **Ecosistema de
  Alma**: cada uno vive dentro de la app de Alma **y también** es una **App aparte** (su propio ícono, su propio nombre, se
  instala sola). Es el mismo módulo en los dos lugares: un solo código, nunca una copia.
- **Cada módulo en su carpeta.** En alma-app, un módulo vive en una carpeta propia con sus reglas (`<Algo>Reglas.swift`, con
  su prueba) y sus vistas. Lo que nace desde hoy (Body Skills, Clubs) nace así; lo que ya existe se muda cuando se toca.
- **El Núcleo común y la ventanilla.** Lo que comparten Alma y las apps aparte vive en el **Núcleo común**: el tema
  insignia (TemaReglas y Tema), la roca y sus tokens, los avisos de las páginas, la página completa de las Cáscaras (PaginaCompleta), las piezas visuales (tintas, letras,
  vidrio), los gestos y quién tiene el audio. Un módulo solo depende del Núcleo común. Lo que necesita de la app donde
  está (¿hay una llamada?, ¿puedo sonar?, que Los 4 salgan a ayudar, un aviso en la isla) lo pide por una interfaz chica,
  la **Ventanilla**: una lista corta de preguntas y pedidos. Dentro de Alma, la contesta Alma con todo lo suyo; en la app
  aparte, la contesta la propia app con lo mínimo (no hay llamada, no hay Los 4).
- **Un módulo nunca importa las tripas de Alma ni de otro módulo.** Ni la voz, ni el puente de la app con las páginas, ni
  la sesión del principal, ni los archivos de otro módulo. Si dos módulos necesitan lo mismo, eso baja al Núcleo común.
- **Lo que no viaja a una app aparte:** llaves (ninguna), datos del negocio (reservas, huéspedes, bandeja, hojas), roles y
  la sesión del administrador principal, Los 4 y la llamada con Alma. Una app aparte sirve a una persona sin cuenta de
  Spacio AM con lo que vive en su aparato. Conectarla con la Alma de esa persona es un paso posterior y aparte.
- **Lo social se junta en Clubs.** **Clubs** es la plataforma social del Ecosistema de Alma: una app aparte y, a la vez,
  enlazada a todos. Reúne lo social de Body Skills (clubes privados y públicos, con notas de voz, mismo lugar y hora, juntarse
  a entrenar), de Moments (eventos y conciertos) y de negocio o profesión. **Ningún módulo construye su propia red
  social**: ni cuentas, ni perfiles, ni seguidores, ni grupos, ni comentarios, ni chat entre personas. Un módulo se enlaza
  a Clubs por una interfaz chica, la **Puerta a Clubs** («comparte esto en un club», «muéstrame los clubes de esto», «abre
  este evento»), y funciona completo sin ella. Clubs se desarrolla por fases desde el 16-dic-2026 (ver «Lo que no se toca» y la
  Decisión 067).
- **Una pantalla web del Hub se vuelve app aparte con una Cáscara** (nativa): un target chico que abre esa página a pantalla
  completa, como la pantalla Sala y su App Clip. La página sigue siendo una sola, en el Hub. Además puede ser instalable
  desde el navegador (su manifiesto, gratis, para Android y la computadora), pero eso es un extra, no la app aparte.
- **En la tienda, toda app aparte es «by Alma».** Juan, 16-dic-2026: «Todas las sub-apps que vayamos a crear van a ser
  by alma.» Su nombre en la App Store es «<Nombre> by Alma» (Jam Studio by Alma, Body Skills by Alma, Clubs by Alma); bajo
  el ícono puede ir el nombre corto («Jam Studio»). Juan eligió el nombre de la app del cuerpo: **Body Skills** («Sí»; en la
  App Store, «Body Skills by Alma»). Hoy el nombre de tienda no vive en el código (se escribe en App Store Connect al crear
  cada app): por eso basta esta regla y el glosario; si un día vive en un archivo, nace su revisión automática.
- **Salen primero solo por TestFlight.** Cada app aparte es un target nuevo en el mismo project.yml de alma-app, con su
  identificador, su ícono y su nombre, y el robot de TestFlight la sube. Publicar cada una en el App Store es decisión de
  Juan, una por una (dinero y legal).

## Por qué
- Lo pidió Juan con esas palabras. Y hoy dijo «aún no» a publicar Alma: por eso TestFlight primero y publicar aparte.
- **Un solo código en dos lugares** es lo único que no se pudre: dos copias se separan en semanas. El App Clip de la Sala ya lo
  probó en chico (la misma SalaVista en la app y en el Clip, sin los paquetes pesados).
- **La Ventanilla** es lo que deja compilar el módulo sin Alma. Si Moments llama directo a la voz de Alma, su app
  aparte tendría que cargar la voz entera (el archivo más grande de la app, que toca a casi todos los demás).
- **Cáscara y no solo instalable desde el navegador**, porque: una página instalada desde Safari no pasa por
  TestFlight ni puede llegar al App Store, que es el camino que Juan marcó; en el iPhone pierde el audio al ir al fondo,
  vuelve a pedir el micrófono y no tiene isla ni controles; y la Cáscara ya tiene molde (la pantalla Sala), así que cuesta poco. Lo
  instalable desde el navegador se queda como extra porque no cuesta nada.
- **Lo social en un solo lugar**, porque lo pidió Juan («reunir todo») y porque lo social es lo caro y lo delicado: cuentas
  para gente de afuera, un servidor, moderación y las reglas de Apple para lo que publican los usuarios. Hacerlo una vez
  en Clubs deja a cada módulo simple, sin cuentas y en el aparato; hacerlo cuatro veces serían cuatro riesgos.
- **Sin llaves ni datos del negocio**, porque una app aparte la puede instalar cualquiera: lo que no va adentro no se
  puede fugar (pirámide, primer escalón: que el error no se pueda escribir).

## Lo que no se toca
- **No se publica nada sin Juan.** Ni Alma ni una app aparte van al App Store, ni a probadores de fuera del equipo, sin su
  sí para esa app.
- **No se reescribe de golpe lo que hoy funciona.** Nada de mudar las carpetas de Alma en un solo PR: se separa módulo por
  módulo, cuando se toca, y cada mudanza deja la app de Alma igual que estaba.
- No copies un módulo para hacer su app aparte: el target nuevo nombra la misma carpeta.
- No hagas que un módulo importe la voz, el puente de la app, la sesión, Los 4 ni otro módulo «solo por esta vez»: pídelo
  por la Ventanilla o bájalo al Núcleo común.
- No metas en una app aparte llaves, hojas, roles ni la sesión del principal, ni los paquetes pesados de Alma (el detector
  de «Alma», los mapas, Spotify, las notificaciones) si el módulo no los usa.
- No le pongas a una página que es módulo (Jam Studio) nada que pida sesión, rol o datos del negocio para funcionar.
- **Clubs se desarrolla, pero lo que cuesta o pide cuentas sigue siendo de Juan.** Juan, 16-dic-2026: «El tema de costos
  lo vemos después. Ahorita desarrollemos.» Ese es su sí para construir (antes decía: «hasta su sí, solo existe su lugar y
  sus fronteras»). Se construye por fases (Decisión 067): primero todo lo que se ve con un grupo de ejemplo que vive en el
  teléfono; el servidor con costo, las cuentas para gente de afuera, la moderación, las reglas de Apple para contenido de
  usuarios y los avisos esperan sus respuestas.
- No le pongas a un módulo nada social propio (cuentas, perfiles, seguir, grupos, comentarios, chat entre personas, un
  muro) «mientras llega Clubs»: se queda sin eso hasta que Clubs exista. Compartir con la hoja de Compartir del iPhone sí
  se puede: no es una red.
- Clubs no guarda lo de los módulos: el Moment, el entrenamiento o la canción siguen siendo de su módulo y de su aparato;
  a Clubs llega solo lo que la persona decide compartir.
- No conviertas una app aparte en otra Alma: la app completa es Alma; la app aparte es solo su módulo.

## Cómo se cuida
Un check en testflight.yml de alma-app, «Probar que un módulo no importa a otro» (existe desde el 22-dic-2026:
.github/ecosistema.py de alma-app). Lee **Ecosistema.json** (alma-app), la única lista del Ecosistema: el Núcleo común con nombre,
cada módulo con su carpeta, su prefijo, lo que usa del Núcleo común y su app aparte, y los que todavía no tienen carpeta. Un módulo o una app
aparte nueva se declara ahí primero: un target de app, o una carpeta de código dentro de Alma, que no está ahí, el check
lo niega. Lo que revisa:
1. Cada módulo tiene su carpeta y cada app aparte su target en project.yml; el target de una app aparte solo nombra la
   carpeta de su módulo y la del Núcleo común (como hoy se revisa que el Clip solo lleva la Sala).
2. **La prueba de verdad es compilar**: cada módulo se compila solo con el Núcleo común (`swiftc` con esas dos carpetas y
   una Ventanilla de prueba). Si usa algo de Alma o de otro módulo, no compila, y el mensaje dice qué hacer: «pídelo por
   la Ventanilla o bájalo al Núcleo común».
3. Un módulo no trae nada social propio: lo social solo se alcanza por la Puerta a Clubs (cuando exista).
4. La app aparte no trae paquetes de Alma que su módulo no usa, ni llaves, ni el puente de la app (se mira lo que quedó
   adentro, como hoy con el Clip).
Del punto 4, el check general niega paquetes, SDK y permisos de Apple (entitlements) en toda app aparte; las llaves y el
puente con la página los revisa el paso propio de cada app aparte («Probar Jam Studio»). El punto 3 (nada social propio)
todavía se cuida a mano en la revisión de cada PR que toque un módulo, y en «Probar Clubs» para lo de Clubs. El check
general también revisa que la lista del Núcleo común de «Probar Clubs» y los «paths» del robot de cada app aparte digan lo
mismo que Ecosistema.json.

## Dónde vive
- `alma/musica-estudio.html` (Jam Studio, el primer módulo que es página del Hub)
- En alma-app (otro repo): Ecosistema.json (la lista del Ecosistema y del Núcleo común), project.yml (un target por
  app aparte), las carpetas de cada módulo y el paso «Probar que un módulo no importa a otro» de testflight.yml
  (.github/ecosistema.py). El primer módulo con carpeta propia
  es Clubs (la carpeta Clubs/ de alma-app, Decisión 067), cuidado por su paso «Probar Clubs»; la Cáscara de Jam Studio es
  el target JamStudio.
- Las palabras: Ecosistema de Alma, Módulo, App aparte, Núcleo común, Ventanilla, Cáscara, Clubs, Puerta a Clubs y
  Body Skills, en docs/GLOSARIO.md.
