# Causa: estudio-bateria
**Síntoma (cómo se reproduce):** abrir el Estudio, poner 8 o 9 Personajes a 150 BPM y cambiar de ritmo cada 15 s durante
6 min (`mt/larga.js` con Playwright, iPhone 390 x 844). En el iPhone se oye trabado a los pocos minutos.
**Causa raíz (con su evidencia):**
1. Cada golpe dejaba sus nodos de Web Audio conectados para siempre. Medido: 4 137 nodos conectados a los 15 s, 23 879 a
   los 116 s, 52 364 a los 355 s (unos 150 por segundo, ninguno se soltaba). WebKit mantiene vivo todo nodo conectado: el
   hilo de audio tiene cada vez más trabajo, gasta batería y se traba.
2. El reloj, si el hilo principal se atrasaba, tocaba de golpe todas las notas atrasadas: medido con 4 bloqueos de 400 ms,
   5 a 14 notas tarde por bloqueo (hasta 0,3 s), que suenan como un tropezón.
3. El dibujo corría a 63–71 cuadros por segundo todo el tiempo, aunque nada se moviera.
4. Si el AudioContext quedaba suspendido (pantalla apagada, otra app), el reloj seguía y los cambios esperados «al compás»
   (cambio de ritmo, Personaje que entra) quedaban en cola sin tocarse: por eso «no hace el cambio» y «se desactivan».
**Arreglo mínimo:** toda nota se arma dentro de `nota()`, que recoge sus nodos y los desconecta al terminar (y un barrido
suelta lo que quede a los 20 s); un solo reloj (`reloj()`), que se reancla si se atrasa en vez de tocar en ráfaga y se
apaga con la página oculta; un solo requestAnimationFrame que solo pide cuadro cuando hay algo que pintar; al ocultarse la
página se pausa todo (reloj, dibujo, sonidos sostenidos y el AudioContext).
**Escalón de la pirámide:** diseño (el motor solo crea nodos dentro de `nota()`: un golpe no puede quedar vivo) · check
(`.github/estudio-liviano.js` en estandares.yml: toca los 10 Personajes en los 40 ritmos y todos los instrumentos con un
Web Audio falso y exige 0 notas vivas y 0 nodos de más al final, un solo setInterval, un solo bucle de cuadros y la pausa al
ocultarse).
