# Tareas: videos-artista
Cada tarea es un PR corto en su rama; todas cuelgan de este trabajo. Las marcadas «espera» no empiezan hasta que Juan conteste
su pregunta (aclaraciones.md).

- [x] T1 [H1,H2] Entrada y concepto (23-dic-2026: «Crea tu video» en Herramientas del perfil → `creador.html?modo=artista`: canción, formato y largo, y directo al tablero; la plantilla «video de canción» en `apps-script/creador.js`; TÚ · AVATAR y la línea del mundo en cada tarjeta): «Crea tu video» en el perfil de Música abre el Modo creador en modo artista con sus
  canciones; la idea arma paneles del largo de la canción (`js/jam-oficio.js`, `alma/creador.html`, `apps-script/creador.js`,
  `js/creador-lapiz.js`) · reusa: Tablero de corcho, lápiz, escalera de la IA · prueba: .github/creador-lapiz.js con la plantilla
  «video de canción» y Playwright 390×844 · Cómo probarlo: 1. Perfil de Música → «Crea tu video». Debería abrir el estudio con
  tus canciones. 2. Cuenta una idea. Debería armar paneles que suman el largo de la canción.
- [x] T1b [H1,H2] Del perfil al estudio (31-dic-2026): el botón de abajo del perfil y los pasos Concepto → Narra → Tablero; lo
  que falta (Graba o avatar, Mundo, Edita, Publica) se ve en la raya y dice «pronto». Narra ya cambia la escena tocada con la
  voz o el teclado (el mismo camino del tablero); de T2 queda guardar la narración aparte de la nota.
- [ ] T2 [H3] Narrar cada escena: dictado por panel que redibuja su dibujo y su nota (`alma/creador.html`,
  `apps-script/creador.js`) · reusa: dictado y cambios por voz del Modo creador · prueba: dobles de la escalera ·
  Cómo probarlo: 1. Narra el panel 2. Debería cambiar su nota y su dibujo.
- [ ] T3 [H4] Grabarme por escena: la Cámara (Creador) recibe el panel y muestra su guía; la toma vuelve al panel como Tu
  material (alma-app `CreadorCamara.swift`, `CreadorCamaraReglas.swift`; Hub `alma/creador.html`) · reusa: Tu material, rollo
  de la Cámara · prueba: Pruebas/CreadorCamara y su paso en testflight.yml · Cómo probarlo: 1. En un panel «Tú», toca Grabar.
  Debería abrirse la Cámara con la guía. 2. Graba. Debería volver con «TU TOMA» en la tarjeta.
- [ ] T0 Créditos del usuario: saldo por persona para los trabajos de IA que cuestan (se lee, se descuenta antes de generar, se niega sin saldo; el primer video lo regala Spacio AM). Precio: costo del motor + el porcentaje de ganancia de Spacio AM (el porcentaje, por preguntar). Vale, recarga y tope: por preguntar a Juan al construirla
- [ ] T4 [H6] Mundo con IA (motor: Wan 2.2 VACE, decidido 17-dic; intercambiable a IA local; el primero lo paga Spacio AM y después descuenta de los Créditos del usuario, T0): una sola acción `video_mundo` con tope y IA_USO; real ↔ IA en el panel; aceptar
  o pedir otra (`apps-script/videoartista.js`, hoja VIDEOS_ARTISTA, `alma/creador.html`) · prueba: robot con un doble del motor
  (sin gastar) y una sola prueba real de 5 s con el sí de Juan · Cómo probarlo: 1. En un panel con toma, «Poner el mundo».
  Debería verse real ↔ IA y el costo.
- [ ] T5 [H5] Avatar (decidido 17-dic: de 10 a 15 fotos propias + video de consentimiento) → hoja del avatar; paneles «Avatar» por generar
  (`alma/creador.html`, `apps-script/videoartista.js`, Drive privado) · reusa: Hoja de personaje · prueba: robot con doble ·
  Cómo probarlo: 1. Crea tu avatar. Debería pedir fotos y la frase de consentimiento.
- [ ] T6 [H7] Editar como un Moment: el editor de Moments con varias tomas en orden, recorte, tramo lento y la canción de Jam
  Studio como pista (alma-app `CamaraEdicion.swift`, `MomentsReglas.swift`) · reusa: editor de Moments · prueba:
  Pruebas/Moments con varias tomas · Cómo probarlo: 1. Abre «Edita». Debería sonar tu canción con las tomas en orden.
- [ ] T7 [H8,H9] Mi video en el perfil (H9 decidido 17-dic: el video es del artista, lo baja y lo publica él): portada del perfil y tarjeta en Logros; bajar con la marca
  «hecho con IA» (`js/jam-oficio.js`, `apps-script/perfiloficio.js`) · reusa: Perfil de oficio y Logros · prueba: Playwright
  del perfil · Cómo probarlo: 1. Termina un video. Debería salir en tu perfil.
- [x] T0 Spec, glosario, banco «Videos de artista» y registro (este PR).
