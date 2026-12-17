# Plan: videos-artista
**Archivos:**
- Hub: `alma/creador.html` (modo `?modo=artista`: la tira de pasos Concepto · Narra · Tablero · Graba o avatar · Mundo · Edita
  · Publica; la marca Tú · Avatar y la línea del mundo en cada tarjeta), `js/creador-lapiz.js` (dibuja la marca y el mundo
  del panel; sigue siendo el único dibujante), `apps-script/creador.js` (la plantilla «video de canción», la narración por
  panel), `apps-script/videoartista.js` nuevo (una sola acción `video_mundo`: pide el mundo al motor, tope por video y por
  mes, IA_USO, guarda privado), `js/jam-oficio.js` (la entrada «Crea tu video» en la configuración del perfil de Música y la
  tarjeta del video en Logros). `js/sa-perfil-oficio.js` no se toca en este trabajo: otro agente lo está cambiando; si la
  pieza necesita un botón de acción, se pide cuando su PR esté unido.
- alma-app: `Alma/CreadorCamara.swift` y `Alma/CreadorCamaraReglas.swift` (la guía del panel al grabar: encuadre y segundos),
  `Alma/CamaraEdicion.swift` y `Alma/MomentsReglas.swift` (el editor de Moments con varias tomas y una pista de canción).
**Datos:** escenas, tomas, avatar y videos privados en el Drive del Hub (carpeta del artista), índice en una hoja nueva
VIDEOS_ARTISTA (id, artista, canción, paneles, estado, costo); créditos del artista en la misma hoja o en Logros (según la
pregunta 1). Llaves del motor en las Propiedades del script, nunca en el repo.
**Contra la constitución:**
1. Juan decide: motor y pago, avatar y publicar quedan como preguntas con recomendación (aclaraciones.md).
2. Glosario: entran «Video de artista» y «Mundo con IA» en este PR.
3. Una pregunta a la vez: el banco va primero (cómo entra el artista); las otras tres esperan en cola.
4. Lo visual se decide mirando: banco «Videos de artista» con A · B · C.
5. Rebanadas verticales: cada tarea de tareas.md toca pantalla + Apps Script + hoja (o app) y se prueba sola.
6. Pirámide: un solo dibujante, una sola acción que gasta (`video_mundo`) con su tope en código, nunca una segunda.
7. PR chico: este PR solo lleva el spec y el glosario; cada tarea va en su propio PR.
8. Repo público: nada del video de referencia, ni llaves, ni datos de artistas.
9. Registro: el trabajo queda en el registro de proyectos con su prueba.
**Riesgos y cómo se cuidan:**
- **Gasto que se dispara:** tope por video y por mes en el Hub; nunca se repite una generación sin el sí del artista; cada
  llamada en IA_USO.
- **Avatar de otra persona:** solo de sí mismo, con consentimiento grabado (pregunta 2), y se borra cuando quiera.
- **Calidad del motor:** la acción es una sola y el motor se cambia en un lugar; la prueba real se hace con una toma de 5 s
  antes de abrirlo a artistas (con el sí de Juan, porque gasta).
- **Jam Studio sin sesión:** generar pide cuenta; tocar sigue sin cuenta (Decisión 065).
- **Choque con el perfil:** la pieza del perfil la está cambiando otro agente; la entrada se pone por la configuración de
  `js/jam-oficio.js`.
