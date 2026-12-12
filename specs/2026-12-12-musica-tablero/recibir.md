# Recibir: musica-tablero
**Pedido tal cual:** «En música, en el tablero, deberíamos de poder ver lo que suena en Spotify… Y también deberíamos ver ahí una sección para aprender, una para hacer tuning de algún instrumento y otra para crear, Music Studio.» (Juan, 12-dic-2026). Después, el mismo día: «no veo ningún lado en donde podamos acceder a lo que acabamos de desarrollar de música» y que Música sea «muy editorial», a pantalla completa, nunca un pop-up, con Alma en la esquina de abajo a la izquierda.
**En una frase, con palabras del glosario:** la pantalla **Música** del **Tablero** muestra lo que suena en el Spotify del administrador principal y abre **Music Studio**, el **Modo Director**, Aprender y Afinar.
**Para quién es y qué le pasa hoy:** el administrador principal. Hoy Tablero › Música dice «Llega pronto» (HECHAS en js/alma-tablero.js no la tenía) y Alma en el chat dice «no tengo conexión con Spotify» porque no tiene una herramienta para leer lo que suena (la de música solo existe en la app).
**Qué se sabe ya (hechos con su fuente):**
- Spotify funciona: musicaSonando_ (apps-script/kindlemusica.js) y kmMusica_ (apps-script/kindlewidgets.js); la acción tablero ya trae musica (apps-script/tableroalma.js).
- musica_control acepta play, pause, next, previous, transfer y playlist, solo para el administrador principal.
- Los permisos de Spotify no incluyen lo reciente: «lo último que sonó» se arma con lo que el Hub vio sonar.
- Music Studio ya fue elegido mirando su banco (registro pjmxkifnjz595): modo B (Pistas) y, al tocar una pista, la vista C (estudio), oscuro estilo Cocina, que suene y grabe de verdad.
- Modo Director tiene su banco (registro pjmxkqaf2q318).
