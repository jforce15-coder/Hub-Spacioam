# 015 · En su lugar del inicio Alma se queda quieta, lista para usarse, hasta la siesta o un toque en un espacio vacío
**Estado:** vigente
**Fecha:** 7-dic-2026 · **Quién decidió:** Juan

## Contexto
Después de la apertura, con la roca ya en el centro del inicio, la roca seguía moviéndose sola: levitaba unos px arriba y
abajo (cfg.flota, el movimiento estilo Weebo que Juan pidió el 4-dic-2026 para «la roca en su posición inicial»), se
ladeaba de un lado al otro con la mirada (ROCA.cara.mira.inclina) y las Microexpresiones del reposo le movían el cuerpo
(brincos o ladeos de la expresión). Juan (7-dic-2026): «Cuando está iniciando Alma App, una vez que Alma se posiciona en el
centro, actualmente Alma inmediatamente empieza a hacer alguna animación, como de las que hace en el sleep mode. Esto es
incorrecto: Alma debería permanecer en el centro lista para ser usada. No debería moverse hasta que entre a sleep mode
por inactividad. La única forma de activar las animaciones debería ser haciendo tap en alguna parte vacía de la
pantalla».

## Decisión
- En su lugar del inicio la roca **no flota**: solo flota en la conversación (`viajePaso`, `vivo` sin la rama de casa;
  el inicio ya no pide `flota`).
- **Mirar de lado es solo de los ojos**: la roca no se ladea con la mirada (`rocaCaraPose`; ya no hay `mira.inclina`).
- Las **Microexpresiones del reposo** (`rocaReposoEx`, marcadas `reposo` en `caraAgenda`) son solo de los ojos: el
  cuerpo no brinca ni se ladea con ellas.
- Lo que sí queda: la respiración de reposo (la escala 1 → 0,97 y la luz), los parpadeos y la apertura misma (la caída o
  el estilo que toque, la cara del día). Las animaciones empiezan solo con la **siesta** (por inactividad, a los
  `ROCA.siesta.primera_s`) o con un **toque en un espacio vacío** (`siestaOir`), y en la conversación.

## Por qué
El inicio es la pantalla desde la que Juan usa a Alma: tiene que verse lista y tranquila. El movimiento juguetón tiene
su momento (la siesta o cuando Juan la invita con un toque), no cada vez que abre la app.

## Lo que no se toca
- No vuelvas a poner `flota` en el inicio ni una rama que haga flotar la roca fuera de la conversación.
- No le vuelvas a sumar a la roca un giro o un brinco en reposo (mirada, Microexpresiones): eso va en los ojos.
- La siesta sigue igual: su espera, su toque en vacío y sus escenas (`.github/alma-tranquila.js`, `.github/roca-siesta.js`).

## Dónde vive
- `js/sa-nav.js`
- `alma/inicio.html`
- `.github/alma-tranquila.js`
