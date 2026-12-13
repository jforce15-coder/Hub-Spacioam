# Tareas: alma-orquestadora
- [x] T1 [H5, H6] Navegador más rápido con ritmo de persona (repo navegador: safari/navegador.user.js 0.6.0, apps-script/Code.gs,
  mcp/navegador-mcp.mjs, pruebas/) · prueba: node pruebas/centro-velocidad.js y pruebas/velocidad (A 23,4 s → 12,7 s;
  C lote 5,6 s; B 50,7 s sin respuesta → 4,1 s) · Cómo probarlo: 1. Actualiza el userscript y conecta una pestaña. Debería
  decir «listo, esperando un encargo». 2. Toca un enlace con nav_pulsar. Debería contestar en segundos con la página nueva.
  3. Manda un nav_lote con plan. Debería mostrar «Plan: …» y contestar una sola vez con cada paso y su tiempo.
- [x] T2 [H1, H2] Plan antes de ejecutar en Los 4 (Hub: caminos.js con caminoPlan_ y caminoRevisar_; cuatrolanzar.js: repartir
  se niega sin plan; sesiones.js: el latido manda plan; tarjeta del pedido) · prueba: .github/caminos.js sin red con 3 pedidos
  de ejemplo (enlace público de Airbnb → Hospitable sin navegador; dato que ya viene en el pedido → sin buscar; cambio en el
  editor de Hospitable → receta del editor) · Cómo probarlo: 1. Pídele a Los 4 el enlace público de un anuncio. Debería
  decir «Plan: Hospitable por API» y no abrir ninguna pestaña. 2. Pide un cambio de texto en una regla. Debería decir el plan
  con la receta del editor antes de tocar nada.
- [ ] T3 [H3, H2] Mapa de caminos y receta del editor de Hospitable como hábito (Hub: caminos.js, registro de hábitos) · prueba:
  la tabla del mapa la lee la prueba de T2 · Cómo probarlo: 1. Pregúntale a Alma cómo cambiaría una regla de mensajes.
  Debería decir que el conector solo la lee y que va por el Navegador con la receta del editor.
- [ ] T4 [H4] Anotar camino y tiempo y aprender (Hub: hoja ALMA_CAMINOS, recetas.js) · prueba: el mismo pedido dos veces en la
  prueba sin red: la segunda elige el camino guardado · Cómo probarlo: 1. Haz el mismo pedido dos veces. Debería tardar menos
  la segunda y decir que usó el camino guardado.
- [x] T5 [H7] Paralelo según la pregunta 3 (Juan: «a todos a trabajar en lo mismo»): carriles por aparato en sesiones.js
  (iPad y iPhone a la vez), partes del plan con dueño y estado en cuatro.js, el Buscador ayuda con partes del Navegador, la
  parte vuelve a la cola si su aparato deja de latir · prueba: .github/sesiones.js secciones 10 y 11 (reloj de mentira) y
  .github/caminos.js · Cómo probarlo: 1. Con la app abierta en el iPad y el iPhone, pide a Los 4 subir fotos de dos anuncios.
  Debería decir «Plan: …» y trabajar un anuncio en cada aparato a la vez. 2. Bloquea el iPhone. Debería pasar su anuncio al
  iPad en menos de 3 minutos.
