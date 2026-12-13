# Recibir: estudio-bateria
**Pedido tal cual:** Juan probó el Estudio (13-dic-2026): «después de cierto tiempo está gastando mucha batería, los
instrumentos empiezan a trabar, la música y el sonido se traban; si cambiamos de un ritmo a otro no hace el cambio, los
personajes se empiezan a desactivar».
**En una frase, con palabras del glosario:** el Estudio (alma/musica-estudio.html) se vuelve pesado con el tiempo: cada
golpe de un Personaje deja sonido vivo y la página dibuja sin parar.
**Para quién es y qué le pasa hoy:** para Juan en el iPhone y el iPad: tras unos minutos de música el teléfono se calienta,
el sonido se traba y los cambios de ritmo o de Personaje no entran.
**Qué se sabe ya (hechos con su fuente):** el Estudio arma cada nota con nodos de Web Audio nuevos (motor, sonarEv y
golpesPj) y nunca los desconecta; el reloj del Estudio es un setInterval de 25 ms; el dibujo es un requestAnimationFrame
que no para (ui.js, visual()).
**Qué no se sabe todavía:** nada que cambie lo que Juan ve: el arreglo no cambia cómo suena ni cómo se ve.
**Segunda corrección del mismo día (va en este PR):** «el botón de grabar no debería estar tan arriba, debería estar más
accesible cerca de los instrumentos». Es un cambio de lugar, no de estilo: el Pedal pasa junto al instrumento, al alcance
del pulgar, y nada más de arriba cambia de lugar.
