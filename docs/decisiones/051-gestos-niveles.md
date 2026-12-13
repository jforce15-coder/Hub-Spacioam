# 051 · Con la mano se navega por niveles: señalar, abrir la mano entra y cerrarla sube
**Estado:** vigente
**Fecha:** 12-dic-2026 · **Quién decidió:** Juan (los gestos, los niveles y que siempre se vea dónde estás); el contrato y los
números, Claude (técnica)

## Contexto
Juan, 12-dic-2026: «Cuando estemos con el gimbal… necesito que podamos controlar la pantalla. Para empezar, vamos a poner a
seguir una mano o un dedo, el dedo índice señalando… Eso debería pasar en el desktop, lo deberíamos poder habilitar si
queremos, y en el iPhone solo debería pasar cuando está en modo gimbal.» Y luego, cómo se navega: se señala con el índice un
proyecto (esfera) y una apertura de manos hace zoom hacia lo que se señala; cada zoom entra un nivel más, desde Tu equipo
hasta cualquier proceso; el gesto contrario (cerrar la mano) sube un nivel; que siempre se vea dónde estás y que Alma se vea.
Otro agente construye la pantalla de los planetas de Tu equipo al mismo tiempo: los gestos no pueden depender de su diseño.

## Decisión
- **Tres gestos**: señalar (solo el índice estirado) mueve el cursor y resalta lo de abajo; abrir la mano desde señalar entra
  un nivel en lo último señalado, con zoom continuo mientras se abre (si vuelve a señalar antes, se cancela); el puño sube un
  nivel, una vez por puño. Del puño a la mano abierta no entra: solo desde señalar. El pellizco sigue siendo de la voz.
- **Los niveles**: Tu equipo (los proyectos) › adentro (tareas, decisiones, destellos) › equipo y organigrama › procesos › el
  mapa del proceso (alma/mapas.html#mapa-<id>). Un área sin mapa muestra «pendiente» y el Mapa de todo.
- **Un contrato, no un diseño**: los gestos hablan con SANiveles (registrar, activa, nivelActual, entrar, salir, zoom, apuntar,
  objetivoEn) y señalan cualquier cosa con data-nivel-id. La pantalla de los planetas se registra como adaptador; sin ella, las
  esferas de Tu equipo son el nivel 0 y el menú de niveles pinta del 1 al 4.
- **Siempre se ve dónde estás y se ve Alma**: migas arriba; el menú va debajo de la roca (z-index 875, la roca está en 890) y
  la roca queda en el centro de cada nivel (en el organigrama, la roca ES Alma, entre Juan y el agente). No es un SAMenu: la
  regla de Alma primero en los menús (Decisión 048) se cumple con la roca en el centro, como en Tu equipo.
- **Una sola fuente para las reglas**: js/sa-gestos-reglas.js decide en la computadora (MediaPipe en el navegador) y en el
  iPhone (la app pasa los 15 puntos de Vision a la página, nunca la imagen).
- **Cuándo**: en la computadora, apagado de fábrica, con interruptor en Ajustes › Voz y modos y la cámara prendida solo con
  una pantalla de niveles a la vista, con el aviso «Cámara · gestos». En el iPhone, solo con el estabilizador conectado.

## Por qué
- El índice que se mueve al abrir la mano movería el cursor: por eso el zoom va a lo último señalado (vale 0,6 s).
- Si el puño a la mano abierta entrara, abrir y cerrar haría ping-pong entre dos niveles.
- Con las reglas en un solo archivo, un gesto se siente igual en los dos aparatos y una corrección se hace una vez.

## Lo que no se toca
- No mover el menú de niveles por encima de la roca ni quitar las migas.
- No hacer que la cámara de la computadora se prenda sin el interruptor, ni mandar, dibujar o guardar cuadros.
- No decidir gestos en la app con otras reglas: la app solo pasa los puntos (alma-app GestosReglas.swift, paraPagina).

## Dónde vive
- `js/sa-gestos-reglas.js`
- `js/sa-niveles.js`
- `.github/gestos-pantalla.js`
