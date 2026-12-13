# Tareas: esfera-pestana

- [x] T1 [H1] **El gesto**
  - Archivos: js/sa-nav.js (esferaGesto, SANav.resortes), alma/inicio.html (alDeslizar).
  - Prueba: .github/esfera.js §5.
  - Cómo probarlo:
    1. Presiona a Alma y desliza a la derecha. Debería salir una esfera que sigue tu dedo.
- [x] T2 [H2, R-07] **Decir el encargo sosteniendo**
  - Archivos: js/sa-microfono.js (soltar y parciales), js/sa-esfera.js, y en alma-app PruebaGuiada (soltar y oyendo).
  - Prueba: .github/microfono-puente.js y Pruebas/PruebaGuiada.
  - Cómo probarlo:
    1. Sostén la esfera y habla. Debería escribirse lo que dices debajo de Alma.
    2. Suelta sin hablar. La esfera debería volver a Alma.
- [x] T3 [H3, R-04, R-06, R-08] **Lanzar a Los 4 y estacionar en el borde**
  - Archivos: apps-script/esfera.js (lanzar, estado), apps-script/Código.js, js/sa-esfera.js.
  - Prueba: .github/esfera.js §2–3.
  - Cómo probarlo:
    1. Suelta con un encargo. Debería pegarse al borde con su nombre y «Trabajando».
    2. Con la cuarta, Alma debería decir que primero termina una.
- [x] T4 [H5, R-09] **La hoja de decisión**
  - Archivos: apps-script/cuatrolanzar.js (terminar.opciones, esferaCierre_), apps-script/esfera.js (elegir, seguir), js/sa-esfera.js (la hoja).
  - Prueba: .github/esfera.js §3 (el simulacro con cierre y tope).
  - Cómo probarlo:
    1. Toca una esfera con «?». Debería abrirse una hoja desde su borde con las opciones o con «¿Sigo con hasta US$3 más?».
- [x] T5 [H6, R-10, R-11, R-12, R-13] **La mesa de trabajo con el pedal único**
  - Archivos: js/sa-pedal.js, alma/musica-estudio.html, js/sa-esfera.js (la mesa), apps-script/esfera.js (nota), .github/pedal-unico.js.
  - Prueba: .github/pedal-unico.js, .github/estudio-liviano.js y .github/esfera.js (nota).
  - Cómo probarlo:
    1. Toca una esfera que trabaja. Deberías ver los navegadores a la izquierda, el chat a la derecha y el botón grande abajo.
- [x] T6 [H4] **«Te toca a ti» en la esfera y en la mesa**
  - Archivos: apps-script/esfera.js (toca, desde las esperas de los agentes), js/sa-esfera.js (late en azul, «Listo, sigue»).
  - Prueba: .github/esfera.js §3 (op toca del simulacro).
  - Cómo probarlo:
    1. Cuando un agente pide entrar, la esfera debería latir en azul y la mesa mostrar «Listo, sigue».
