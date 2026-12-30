# 167 · La Pantalla de Alma: una pieza, con píldoras y formas combinadas, y las barras que no se van
**Estado:** vigente
**Desde el 30-dic-2026:** apagada en el inicio (Decisión 256)
**Fecha:** 22-dic-2026 (lo eligió Juan el 18-dic-2026 en el banco «Inicio con widgets», registro pjmxsukras783, #1970) ·
**Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Arriba de la roca del inicio había cosas sueltas: la frase de Alma guía con sus dos botones (Decisión 121), la nube
«Escucha lo que pienso» (Decisión 056) y, al entrar al chat de voz, las dos barras se iban y aparecían otras. Juan eligió
**A · Una pieza**: un widget a la vez, casi todos en píldora, y algunos combinados (la música: un círculo con ▶ y una
píldora que lo abraza, con dos opciones).

## Decisión
- **Una sola pieza** decide qué se ve: `AlmaPantalla` (`js/alma-pantalla.js`). Sus reglas son puras (`AlmaPantalla.reglas`:
  orden, forma, siguiente, musica) y las prueba `node .github/pantalla-alma.js`.
- **Dónde y cuándo se ve** lo sigue decidiendo `#alma-guia` con `js/alma-guia.js` (su lugar arriba de la roca, el techo, lo
  que la esconde: llamada, Tablero, órbita, la roca de paseo, y la física). La Pantalla solo pinta lo de adentro.
- **Orden:** lo que te toca → Escucha lo que pienso (solo con pedidos en curso) → la música (solo el principal) → el avance
  de un pedido → la frase de Alma guía. La frase sale con algo que tocar (su Moment), con un mensaje o junto a otro widget; sola
  y sin nada que tocar no sale (como antes).
- **Formas:** píldora (frase + Moment; «Escucha lo que pienso») y **Widget combinado** para la música: el círculo hace la
  acción de la música (Pausar · Seguir · la Sugerida) y la píldora que lo abraza la segunda opción (Siguiente · Música
  sugerida). Las opciones salen de `AlmaGuia.reglas.botones` con el contexto «ruta» (solo música): nadie copia esa lógica.
- **Vidrio líquido** con los tokens `--vid-*` (un solo backdrop-filter por widget), su respaldo sin vidrio y con reducir
  transparencia. Sin borde oscuro.
- **Las barras que no se van:** al entrar al chat de voz, `.ini-arriba` se vuelve el encabezado C (`.cv-pt`) y `.tb-barra`
  la píldora del chat (`.cv-pil`) en su mismo sitio (FLIP de 420 ms con Web Animations en `js/alma-chatvoz.js`: no pisa el fundido de CSS de las barras); al colgar, el viaje inverso.

Lo técnico que eligió Claude (pedido por Alma; cambiable):
- **Rotación:** 12 s por widget, fundido de 450 ms y la pieza estira su ancho del viejo al nuevo (morph con Web Animations). El botón de la vuelta
  (flechas en círculo, 44 px; distinto del ‖ de la música) la para hasta volver a tocarlo; tocar un widget la para 60 s. Con reducir movimiento o Modo calma (`html.calma`): uno solo, quieto, el primero.
- **Un solo bucle:** la Pantalla no tiene reloj propio; se pinta en el latido de Alma guía (800 ms).
- **La nube queda de respaldo:** si `js/alma-pantalla.js` no cargó, la nube de siempre sale con todas sus reglas (Decisión 056
  sigue revisada por `.github/nube-piensa.js`). Con la Pantalla, «Escucha lo que pienso» es su widget y abre la misma lista.
  «O la nube o el GIF» sigue igual: `nubePresente()` cuenta también cuando el widget está.
- **Widgets con lo tuyo** (`js/alma-widgets.js`, 22-dic-2026): «lo que te toca» (la decisión que más urge; «Decidir» la abre con sus
  opciones) y «avance» (un pedido que se mueve; «Ver» abre su línea de tiempo), que calla si la Isla ya lo muestra. Leen lo que la
  página ya trajo: sin reloj ni pedidos propios.
- **Por hacer:** el widget que se vuelve la primera burbuja del chat, el dibujito y los tamaños de la barra de arriba.

## Por qué
- Una sola cosa a la vez arriba de Alma: el público de Alma se distrae fácil y lo suelto se pierde.
- Una sola pieza que decide (y sus reglas puras) para que nadie sume otra capa ni otro reloj arriba de la roca.
- Reusar el lugar y el escondite de Alma guía: ya cuidan el techo, la llamada, el Tablero y la física (Decisión 140).
- Las barras que viajan al chat de voz no hacen perder el lugar de las cosas.

## Lo que no se toca
- No dibujes otra capa arriba de la roca: todo widget nuevo entra con `AlmaPantalla.poner(id, widget)`.
- No copies la lógica de la música: sale de `AlmaGuia.reglas`.
- `AlmaGuia.reglas` se queda intacto (lo usa `.github/alma-guia.js`).

## Dónde vive
`js/alma-pantalla.js`, `js/alma-widgets.js`, `js/alma-guia.js` (pintar), `js/alma-piensa.js` (nube()), `js/alma-chatvoz.js` (mostrar/esconder),
`alma/inicio.html`, `.github/pantalla-alma.js`. Cada uno lleva la línea «Decisión 167 (…)».
