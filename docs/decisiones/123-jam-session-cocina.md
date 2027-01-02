# 123 · La Jam session en la Cocina nace en la isla y la marca el anfitrión
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (14-dic-2026, en el banco «Jam session › Cocina y Cámara» eligió la
opción C: la Jam nace en la isla por contexto, con las escenas de la Cocina por dentro; en vivo, grabada por defecto y
termina en Moments; en Cocina, Alma sugiere el Moment con canciones de Jam Studio); cómo se hace, Claude (técnica)

## Contexto
La Jam session es una sesión en vivo entre cuentas de Alma que se graba por defecto y termina en Moments. Juan eligió que
no tenga un botón propio en cada área (A) ni una sala aparte (B), sino que nazca en la isla cuando el contexto la pide (C).
Esta es la primera rebanada: la de la Cocina. La de Cámara y la de Música vienen después.

## Decisión
- **Nace en la isla:** al empezar una receta (portada o paso 1), la isla ofrece «¿Cocinar esta receta en Jam? Se graba».
  «Ahora no» no vuelve a salir en esa receta. Sin isla en el aparato, el mismo aviso sale en un panel propio arriba, en el lugar de la isla. La Cocina todavía no carga
  la isla (js/alma-isla.js vive en el inicio, con Los 4): mientras tanto, en la Cocina sale ese panel; al cargarla, la Jam ya la usa sola.
- **El anfitrión marca el paso** (quien abrió la Jam). Los demás lo siguen solos; si uno se mueve, sale «Volver al paso
  de la Jam». Solo él pone el **temporizador para todos** y termina la Jam (o el último que queda dentro).
- **Quién entra:** solo cuentas de Alma con sesión y con el enlace que el anfitrión comparte él mismo (hoja de compartir o
  copiar). Alma no invita a nadie. Hasta 6 personas.
  Acciones de los invitados (Decisión 222): `jamCocinaAbrir`, `jamCocinaPaso`, `jamCocinaTemporizador`, `jamCocinaEntrar`, `jamCocinaLatido`, `jamCocinaMoment`, `jamCocinaTerminar`.
- **Se graba siempre y se avisa antes:** nadie entra sin tocar «Entrar» después de leer «Esta Jam se graba…» (el Hub
  exige `acepto:true`). Se graba el **Libro de la Jam** (quién, la receta, los pasos con su hora, los temporizadores y los
  Moments del plato) en la hoja privada ALMA_JAM_COCINA; sin audio ni video.
- **Termina en el Moment del plato:** al terminar, la isla ofrece grabarlo con la Cámara en Moments y, si hay una canción
  de Jam Studio en el aparato, la sugiere.
- **Sin servidores nuevos:** el estado vive en la caché del script y cada página lo pide cada 2 s solo a la vista
  (el patrón de vivo.js). 20 min sin noticias: terminó.
- **Sin dinero aquí:** el 20 % para Alma, las cuentas y el reparto viven en otro proyecto.

## Por qué
Una sola persona que marca el paso evita choques y se entiende sin explicar. Avisar antes de entrar que se graba protege
a quien entra. El enlace lo comparte el anfitrión: Alma nunca le escribe a nadie de fuera sin el sí de Juan.

## Lo que no se toca
- Nadie entra sin `acepto:true` (jczEntrarApi_) y ningún correo sale a los demás (jczPublica_): lo revisa .github/cocina-jam.js.
- La Jam no abre llamadas de Alma sola: solo suma su línea al contexto de la Cocina.

## Dónde vive
- `apps-script/jamcocina.js` (el Hub), `js/alma-cocina-jam.js` (la página), `alma/cocina.html`, `js/alma-cocina.js`
  (la línea de la Jam en lo que Alma sabe). Check: `.github/cocina-jam.js`.
