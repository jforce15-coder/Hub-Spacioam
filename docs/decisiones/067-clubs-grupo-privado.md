# 067 · Clubs › Grupo privado: un módulo nativo en su carpeta, con el servidor detrás de una interfaz y primero un grupo de ejemplo
**Estado:** vigente
**Enmienda:** 22-dic-2026: tinta de Juan del 17-dic-2026 para la fase 2: P4 **Sacar por votación** (los votos de «Sacar» pasan
de la mitad del peso de todo el grupo, con 48 h para votar), P5 voto secreto (se ve el peso de cada persona y la barra del total,
nunca qué votó cada uno) y P7 cifrado de punta a punta en el grupo y su Carpeta (el Resumen del grupo lo arma cada teléfono). Desde #379 de alma-app el tope de una nota es 30 s (antes 10 s). La
evaluación de la plataforma (servidor, cuentas, moderación, Apple y costo) está en specs/2026-12-22-clubs-plataforma.
**Fecha:** 16-dic-2026 · **Quién decidió:** Juan (construir ya; el Grupo privado como el banco v2 con sus cambios; tope de
10 s; «el tema de costos lo vemos después»); el cómo (módulo nativo, Ventanilla, interfaz del servidor, fases), Claude (técnica)

## Contexto
Juan, 16-dic-2026: «Club es como una mezcla entre Club House con grupos de WhatsApp… en los privados se permite subir
Moments… esos grupos, por ejemplo en WhatsApp, se llenan tanto de texto, tanta información, que a veces es difícil seguir el
tracking.» Y: «que haya un círculo más grande al centro y alrededor estén todos los círculos de los diferentes
involucrados… quisiera que fuera principalmente audios.»

Ese día eligió el diseño A del banco de prueba de Clubs con cinco cambios (en el centro el video de quien habla, o su foto con
su voz, y su nombre; grabar con cámara de fábrica y el botón como Moments; el círculo con el brillo y la reacción de la roca;
tres órbitas; el circulito de Moments que no corta el audio), dijo que una nota dura lo que la persona grabe con tope de
10 s, y sobre el costo: «El tema de costos lo vemos después. Ahorita desarrollemos.» La Decisión 065 decía que Clubs no se
construía hasta su sí: ese sí ya está para desarrollar.

Lo que no está decidido y cambia lo que Juan paga o ve (tres preguntas, una a la vez): dónde se guardan las notas, fotos y
videos de los grupos; quién puede estar en un grupo (solo quienes ya entran a Alma, o también gente de afuera con cuenta); y
cómo avisa el teléfono de lo nuevo.

## Decisión
- **Clubs es un Módulo nativo de alma-app en su carpeta `Clubs/`** (Decisión 065): no es una página del Hub, porque necesita
  la cámara con voz, la roca nativa y Moments, que viven en la app. Es el primer módulo con carpeta propia.
- **Solo usa el Núcleo común** (el Tema insignia, la roca y sus tokens con la cuenta de su pulso y su brillo, quién tiene el
  audio) y **pide lo de Alma por su Ventanilla** (`Clubs/ClubsVentanilla.swift`): ¿puedo sonar? (no durante una llamada
  con Alma), tomar y soltar el audio, guiar a un lugar (la Guía de camino), quién soy, el pase del servidor (fase 2) y un
  aviso. Dentro de Alma la contesta `Alma/ClubsEnAlma.swift`.
- **El servidor vive detrás de una interfaz** (`ClubsServidor`): grupos, historias, mandar, borrar, Moments, reunión,
  invitar, entrar, salir, sacar y resumen. La pantalla solo conoce esa interfaz.
- **Fase 1 (ya): un grupo de ejemplo que vive en el teléfono** (`ClubsServidorEjemplo`): «Boxeo de los martes» del banco,
  con 18 personas dibujadas y nombres inventados, marcado «Ejemplo». Lo que se graba ahí queda en una carpeta privada del
  teléfono, fuera de iCloud, y se borra al salir. Con él se construye todo lo que se ve y se siente: el centro con la roca, las
  órbitas, grabar, escuchar, los Moments y la tarjeta de la reunión.
- **Fase 2 (espera las tres respuestas): el servidor de verdad** (`ClubsServidorNube`, el único archivo de Clubs con red),
  los grupos reales con invitación, los avisos y el Resumen del grupo (desde el 17-dic-2026 lo arma cada teléfono, P7: ver la
  enmienda). La
  pantalla no cambia en lo que ya se ve: se cambia el servidor de ejemplo por el real y se suman las pantallas de votar,
  Reportar, Bloquear y Borrar cuenta (specs/2026-12-22-clubs-plataforma).
- **La entrada:** «Clubs» en el menú de Alma (tabla única, Decisión 047), que solo sale si la app avisa `clubs` en su
  estado; en el teléfono va después de Navegación (Música y Navegación primero, Juan, 12-dic-2026) y en el iPad y la
  computadora, al final. También alma://clubs.

## Por qué
- **Primero lo que se ve, con un ejemplo**, porque Juan quiere desarrollar ya y lo que cuesta dinero o pide cuentas sigue
  siendo suyo: el ejemplo deja construir y probar todo sin servidor, sin cuentas y sin costo.
- **El servidor detrás de una interfaz**, para que la respuesta de Juan sobre dónde se guarda (Cloudflare, Drive o iCloud)
  cambie un solo archivo y no la pantalla.
- **La Ventanilla**, para que Clubs compile solo con el Núcleo común: así puede ser app aparte el día que Juan lo pida, sin
  cargar la voz ni el resto de Alma (la misma razón de la Decisión 065).
- **Nada de personas reales en el ejemplo**, porque el repo es público y las pruebas, bancos y capturas se ven.

## Lo que no se toca
- **Una sola roca.** El círculo del centro usa la cuenta de la roca del Núcleo común (su pulso, su gelatina y su brillo); no
  dibuja otra roca.
- **Nada de personas reales** en el grupo de ejemplo, en las pruebas, en los bancos ni en las capturas: caras dibujadas y
  nombres inventados.
- **La red de Clubs vive en un solo archivo** (`ClubsServidorNube`, fase 2); una sola sesión de cámara, en
  `Clubs/ClubsGrabador.swift`; nada va a Fotos; el tope de 10 s vive solo en `ClubsGrabarReglas.tope`.
- **Nada social en otros módulos**: lo social sigue siendo solo de Clubs (Decisión 065); un módulo llega por la Puerta a Clubs.
- **Servidor con costo, cuentas para gente de afuera, moderación, textos legales, avisos y publicar** esperan a Juan. El
  ejemplo no se convierte en grupo real «mientras tanto».

## Cómo se cuida
El paso «Probar Clubs» de testflight.yml de alma-app: que Clubs no nombre las tripas de Alma ni de otro módulo (ni otra
roca), que la red esté solo en `ClubsServidorNube`, una sola sesión de cámara y nada a Fotos, el micrófono por TapSeguro, el
tope solo en `ClubsGrabarReglas.tope`, la entrada desde Alma, cada regla con su prueba (`Pruebas/Clubs<Algo>/main.swift`) y
la prueba de verdad: la carpeta `Clubs/` se compila solo con el Núcleo común y una Ventanilla de prueba. La prueba del
modelo revisa que el ejemplo no tenga correos, teléfonos ni nombres fuera de la lista inventada. La lista del Núcleo común de
Clubs es la de Ecosistema.json (alma-app): «Probar que un módulo no importa a otro» revisa que coincidan. En el Hub,
`.github/menu-unico.js` cuida la tabla única del menú.

## Dónde vive
- alma-app (otro repo): la carpeta Clubs/ (el módulo), Alma/ClubsEnAlma.swift (la Ventanilla contestada por Alma), las
  pruebas Pruebas/Clubs…/main.swift y el paso «Probar Clubs» de su testflight.yml.
- Hub: `js/alma-tablero.js` (APPS.clubs, ORDEN_MENU y su ícono) y `alma/inicio.html` (html[data-clubs] desde el estado de
  la app).
- El trabajo: la carpeta specs/2026-12-16-clubs-grupo-privado. Las palabras: Grupo privado, Nota del grupo, Historias del grupo,
  Órbitas, Anfitrión del grupo, Invitación al grupo, Resumen del grupo y Reunión del grupo, en docs/GLOSARIO.md.
