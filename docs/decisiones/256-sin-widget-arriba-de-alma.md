# 256 · Arriba de Alma, en el inicio, no hay ningún widget
**Estado:** vigente
**Fecha:** 30-dic-2026 · **Quién decidió:** Juan

## Contexto
La Pantalla de Alma (Decisión 167) mostraba arriba de la roca un widget a la vez: lo que te toca, «Escucha lo que pienso», la
música, el avance de un pedido o la frase de Alma guía (Decisión 121). Juan: «El widget que está arriba de alma en la pantalla
de inicio lo vamos a quitar».

## Decisión
- En el inicio no se pinta nada de eso. Lo apaga una sola línea: `EN_INICIO = false` en `js/alma-guia.js`.
- Apagada, tampoco le pregunta a Spotify cada minuto.
- Lo que ofrecía sigue en su lugar de siempre: las decisiones en el Centro de mando, «Lo que pienso» al tocar un anillo de la
  órbita, la música en «Sonando» del Tablero y el Moment en la Cámara.

## Por qué
- Juan quiere a Alma sola en el inicio.
- Se apaga y no se borra: el Contexto del momento pasa por el mismo archivo (lo usa el Modo calle, Decisión 227), y las reglas y
  la muestra siguen probadas.

## Lo que no se toca
- No la enciendas ni pongas otra pieza arriba de la roca sin que Juan lo pida.
- No saques `js/alma-guia.js` de la página: por ahí llega el Contexto del momento.

## Dónde vive
`js/alma-guia.js` (la línea EN_INICIO), `alma/inicio.html`, `.github/pantalla-alma.js` (parte 4b).
