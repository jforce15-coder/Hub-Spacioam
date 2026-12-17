# Tareas: foto-que-habla
Pasan al kit construir cuando Juan conteste. Cada tarea es un PR corto y se prueba sola. Las marcadas «espera» no empiezan
hasta su pregunta (aclaraciones.md).

- [ ] T1 [H1,H2] Foto por escenario: la hoja «Tu foto» (Cámara, carrete) con la general y una por escenario; el Hub la guarda
  por persona y escenario (`apps-script/perfiloficio.js`, `que: "foto"`, propiedad `PERFIL_FOTO:<correo>`, Drive privado);
  `ClubsCaraVista` y el retrato del Perfil de oficio la muestran (alma-app `Clubs/`, Hub `js/jam-oficio.js`) · reusa: Tu estilo
  · prueba: robot con dobles y Playwright 390×844 · Cómo probarlo: 1. Pon una foto en Música y otra general. Debería verse la
  de Música en Jam Studio y la general en Body Skills.
- [ ] T2 [H3,H4] Lectura de la foto: `Alma/FotoHablaReglas.swift` (clasificar con los 20 estereotipos, pura) con
  `Pruebas/FotoHabla/main.swift` y su paso «Probar Foto que habla» en testflight.yml; `Alma/FotoHablaLectura.swift` (Vision en
  el aparato) y «soy yo» en fotos con varias caras; los datos viajan con la foto · prueba: los 20 casos con datos de Vision
  dibujados · Cómo probarlo: 1. Pon un paisaje. Debería decir «Hablarán los ojos de Alma». 2. Pon una selfie. Debería decir
  «Tu foto va a hablar».
- [ ] T3 [H5,H8] (espera preguntas 1 y 2) Foto que habla en Clubs: `FotoHablaVista` mueve la boca con `ClubsNota.envolvente` y
  las vocales del texto, dentro del bucle único del centro (`ClubsCentroReglas`); «Mi foto habla» se apaga · prueba:
  Pruebas/Clubs con la nota de ejemplo · Cómo probarlo: 1. Toca el centro con una nota de solo voz. Debería moverse la boca
  mientras suena.
- [ ] T4 [H6] Ojos por defecto: los ojos de Alma en el círculo de quien no tiene cara, con la Expresión que pide lo dicho
  (reusa los ojos y gestos de RocaAlma; las expresiones fuertes nunca solas) · prueba: Pruebas/Clubs · Cómo probarlo: 1. Oye
  una nota de alguien sin foto. Debería hablar con los ojos de Alma.
- [ ] T5 [H7] (espera pregunta 2) En la Sala: quien no prende la cámara muestra su foto que habla con la voz en vivo
  (`sala/`, la boca en el navegador con los datos de la Lectura) · prueba: Playwright con dos pestañas · Cómo probarlo: 1. Entra
  a una Sala sin cámara y habla. Debería moverse la boca de tu foto en la otra pantalla.
- [ ] T6 [H1] (espera pregunta 3) Traer de Facebook: Limited Login en la app, solo nombre y foto; copia privada (R-07) ·
  prueba: doble del inicio de sesión · Cómo probarlo: 1. Toca «Traer de Facebook». Debería ponerse tu foto de Facebook.
- [ ] T7 [H9] (espera pregunta 2, C) Versión realista con Créditos: una sola acción del Hub con tope y IA_USO; el motor es una
  llave de configuración (después, la Mac de IA local) · prueba: robot con doble del motor.
- [x] T0 Investigación, los 20 estereotipos, spec, glosario y banco «Foto que habla» (este PR).
