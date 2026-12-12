# Spec: recetario
## Problema
Juan cocina con su Joule desde la app de Alma, pero no tiene recetas: hoy Cocina es solo un control de temperatura. Quiere un Recetario que funcione «como los Libros del Kindle» y eligió cómo se ve: «Quería el A en modo horizontal (iPad). En modo vertical quería el modo historias, B. Y el C lo utilizáramos cada vez que en el B se presione el botón Cocinar esta: que se abra hacia arriba con estilo documental» (12-dic-2026).
## Solución
Cocina abre en el Recetario. En horizontal es una biblioteca como Netflix (A); en vertical, historias a pantalla completa (B). Al tocar «Cocinar esta» (o «Cocinar» en A) sube desde abajo el documental (C): la portada «Capítulo · La hamburguesa», los pasos como escenas en una línea de tiempo, el término en un mosaico de 4 y «Cocinar con el Joule», que prende el Joule de verdad. Las favoritas se guardan en su usuario y se quedan para siempre. Cada día, un «Chef del día» trae la receta de un chef de Chef's Table con su historia.
## Historias de usuario
### H1 · Ver la biblioteca según cómo tengo el aparato (P1)
Como administrador principal, en horizontal veo la biblioteca A (la receta destacada con su video, «Nuevas esta semana», «Tus favoritas» y una fila por categoría) y en vertical la B (círculos de categorías, el feed a pantalla completa y la rueda del término).
**Por qué esta prioridad:** es la puerta del Recetario; sin ella no hay nada más.
**Prueba sola:** en el iPad, girarlo cambia de A a B y de vuelta, sin perder el término elegido.
**Escenarios:** 1. **Dado** el iPad en horizontal, **cuando** abro Cocina, **entonces** veo la hamburguesa destacada con su video y las filas. 2. **Dado** el iPhone en vertical, **cuando** abro Cocina, **entonces** veo la hamburguesa a pantalla completa, los círculos arriba y la rueda del término.
### H2 · Cocinar una receta en modo documental (P1)
Como administrador principal, toco «Cocinar esta» y la receta sube desde abajo como un documental: portada, escenas con foto o video, el término en mosaico (solo corre el elegido) y una línea de tiempo para saltar entre escenas.
**Por qué esta prioridad:** es lo que Juan va a usar con las manos ocupadas en la cocina.
**Prueba sola:** desde B, «Cocinar esta» abre C; deslizar de lado o tocar la línea de tiempo cambia de escena; la flecha de abajo la cierra.
**Escenarios:** 1. **Dado** B, **cuando** toco «Cocinar esta», **entonces** sube «Capítulo · La hamburguesa» sobre el video. 2. **Dado** la escena 4, **cuando** toco 58°, **entonces** corre solo el video de 58 °C y el tiempo dice 1 h.
### H3 · Cocinar con el Joule desde la receta (P1)
Como administrador principal, en la escena del término toco «Cocinar con el Joule» y el Joule calienta el agua a ese término; me avisa cuando está lista, toco «Ya metí la comida» y veo el anillo con lo que falta.
**Por qué esta prioridad:** sin esto el Recetario es solo para mirar.
**Prueba sola:** con la app y el Joule conectado, el Joule recibe la temperatura y el tiempo del término; sin la app se simula y lo dice.
**Escenarios:** 1. **Dado** el Joule conectado, **cuando** toco «Cocinar con el Joule · 56 °C», **entonces** el Joule calienta a 56 °C con 2 h. 2. **Dado** el Joule sin conectar, **cuando** toco el botón, **entonces** me lleva a Ajustes del Joule para conectarlo.
### H4 · Favoritas que se quedan para siempre (P2)
Como administrador principal, toco ♡ en una receta y queda en «Tus favoritas» en todos mis aparatos.
**Prueba sola:** guardarla en el iPhone y verla en el iPad con el mismo usuario.
### H5 · La biblioteca base la llena un agente (P2) · ticket siguiente
Como administrador principal, la biblioteca trae recetas reales por categoría (carne, hamburguesas, huevos, pollo, pescado, verduras, postres) en lugar de tarjetas «Pronto». Solo los datos de otras fuentes (temperaturas, tiempos, orden), redactados con palabras de Alma.
**Prueba sola:** el agente propone N recetas validadas y la biblioteca las pinta sin tarjetas de relleno.
### H6 · «Nuevas esta semana» se renueva sola (P2) · ticket siguiente
Como administrador principal, cada lunes la fila «Nuevas esta semana» (y el feed de B) trae recetas nuevas; las favoritas no se tocan.
**Prueba sola:** correr el armado semanal cambia el feed y deja las favoritas igual.
### H7 · Chef del día (P2) · ticket siguiente
Como administrador principal, en la biblioteca hay un renglón «Chef del día»: cada día rota la receta de un chef de Chef's Table (empieza con Massimo Bottura) con 2 o 3 líneas de la historia del chef o de su restaurante, escritas por Alma.
**Prueba sola:** dos días seguidos muestran dos chefs distintos, cada uno con su historia y su clip principal.
**Escenarios:** 1. **Dado** un día nuevo, **cuando** abro el Recetario, **entonces** el Chef del día trae su receta, su historia y 1 clip principal. 2. **Dado** el Chef del día, **cuando** toco «Cocinar esta», **entonces** se piden los demás clips de esa receta (solo entonces).
### H8 · Clips sin cortes imposibles (P1 para todo clip nuevo) · ticket siguiente
Como administrador principal, cada clip de IA que veo es físicamente posible (nada de un cuchillo horizontal con la carne abierta en vertical). Cada clip se arma con un prompt de campos obligatorios (plano, movimiento de cámara, acción física, dirección del corte, textura) y pasa una revisión de sus fotogramas antes de publicarse; si falla, no se publica.
**Prueba sola:** un prompt sin «dirección del corte» se niega; un clip cuyos fotogramas no muestran el corte en la dirección del prompt queda sin publicar.
### H9 · Topes por persona (P3) · ticket siguiente, con pregunta a Juan
Como administrador, cada persona tiene un tope de recetas en su biblioteca base, en el feed y en favoritas, para que nada crezca sin fin.
**Prueba sola:** al llegar al tope de favoritas, la app dice «quita una para guardar otra».
## Requisitos
- **R-01**: Horizontal → A; vertical → B. «Cocinar esta» (B) y «Cocinar» (A) abren C desde abajo.
- **R-02**: Video solo en los pasos de acción (meter la bolsa, sellar) y uno por término (52/56/58/60 °C); los demás pasos con foto.
- **R-03**: De ChefSteps, Chef's Table y otras fuentes solo los DATOS (temperaturas, tiempos, orden) con palabras de Alma; nunca su texto, fotos ni videos.
- **R-04**: «Cocinar con el Joule» usa el mismo puente que Ajustes del Joule; sin la app se simula y lo dice.
- **R-05**: Las favoritas son por persona y se quedan; el tope es [ACLARAR: topes por persona] (hoy 500, la recomendación).
- **R-06**: Chef del día (tinta, Juan 12-dic-2026): cada día la receta del chef con su historia y 1 clip principal a 720p (seedance_2_5, 5 s, unos 35 créditos al día). Los demás clips de esa receta se generan solo cuando alguien toca «Cocinar esta».
- **R-07**: Ningún clip se publica sin su prompt completo (plano, movimiento, acción física, dirección del corte, textura) y sin pasar la revisión de fotogramas.
## Éxito medible
- **E-01**: Girar el iPad cambia de A a B en menos de un segundo y sin perder el término.
- **E-02**: De «Cocinar esta» al Joule calentando: 2 toques (escena 4 → «Cocinar con el Joule»).
- **E-03**: Ninguna receta muestra texto, foto o video de otra fuente.
- **E-04**: 0 clips publicados con un corte imposible (revisión de fotogramas).
## Supuestos
- En horizontal, «Cocinar» abre también el documental C (Juan nombró C para B; en el iPad C se acomoda en dos columnas). Si lo quiere distinto en A, es un cambio chico.
- Las tarjetas que no son la hamburguesa dicen «Pronto» hasta el ticket H5.
- Sin usuario (el banco de prueba en el navegador), las favoritas quedan en ese aparato.
