# Recibir: recetario
**Pedido tal cual:** «Quería el A en modo horizontal (iPad). En modo vertical quería el modo historias, B. Y el C lo utilizáramos cada vez que en el B se presione el botón Cocinar esta: que se abra hacia arriba con estilo documental.» (Juan, 12-dic-2026, después de mirar el banco de prueba «Recetario de Alma» A · B · C con la hamburguesa sous vide).
Después, el mismo día: «Chef del día» (una receta de un chef de Chef's Table que rota cada día, empezando con Massimo Bottura, con 2 o 3 líneas de su historia o la de su restaurante) y que los clips de IA no tengan cortes imposibles (un cuchillo horizontal y la carne abierta en vertical).
**En una frase, con palabras del glosario:** el **Recetario** vive en **Cocina**: en horizontal la biblioteca A (como Netflix), en vertical la B (historias) y, al tocar «Cocinar esta», el documental C sube desde abajo con las escenas de la receta, el **término** y el **Joule**.
**Para quién es y qué le pasa hoy:** el administrador principal (Cocina solo se ve en sus Ajustes). Hoy Cocina es solo el control del Joule; las recetas no existen en la app.
**Qué se sabe ya (hechos con su fuente):**
- Cocina (alma/cocina.html) ya habla con el Joule por la app: accion "joule" (estado, emparejar, iniciar {temp_c, minutos}, comida, tiempo, parar) y la app contesta AlmaJoule.evento (alma-app Joule.swift; pasos de JouleReglas.swift: reposo, precalentando, esperando_comida, cocinando, listo).
- El prototipo aprobado (banco «Recetario de Alma», 12-dic-2026) ya tiene A, B y C con 6 clips propios: uno por término (52, 56, 58, 60 °C), meter la bolsa y sellar.
- Las cosas de cada persona se guardan en una propiedad del script por correo (apps-script/dock.js, kindlemislibros.js); la persona sale de la sesión (notifQuien_).
- Kindle: la biblioteca por filas la propone un agente (apps-script/kindlelibros.js, una llamada al modelo barato con JSON validado y caché) y la Lectura se arma sola cada semana con activador (apps-script/lectura.js).
- «rec» ya es el prefijo de recetas.js (lo que Alma aprendió): el Recetario usa «rct».
**Qué no se sabe todavía:** cuántas recetas tiene cada persona en su biblioteca, en el feed y en favoritas (pregunta para Juan en aclaraciones.md).
