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

### Segunda ronda (Juan, 7-dic-2026)
Juan: «Las aperturas me gustan las 5. Lo que quisiera es que aparecieran de forma aleatoria… la que tiene que tener mayor
probabilidad de salir es la C [Flotan], porque es la que tiene menos movimiento. Y luego con el botón roca debería de tener
una animación de inicio que vaya en sintonía… el botón roca en el estado de cuando está en el centro y está en modo reposo o
en modo inicio, esperando, tiene que tener como siempre los pulse que tiene el botón roca. El glow también tiene que tener
su pulse… los ojos de Alma deberían seguir los iconos, con su mirada… una que otra emoción… nada muy dramático».
- **Quieta no es apagada**: en su lugar la roca no flota, no pasea ni se ladea, pero **late** igual que antes del 7-dic:
  su tamaño (`ROCA.pulso.quieta`), su halo (`--halo`) y su luz (`--lit`) con el mismo ciclo (`J.p`). Medido en el
  navegador contra el commit de antes (09651f0): el halo va de 0,225 a 0,75 y la luz de 0,2 a 0,55, igual en los dos.
- **Las aperturas salen al azar con pesos** (`ROCA.apertura.estilos.pesos`; Juan, 7-dic-2026: «La que sale más será E.
  Luego C como segunda con mayor probabilidad… El resto random con probabilidad menor»): Globo 40, Flotan 30, Caen,
  Aparecen y Decidido 10 cada uno, sin repetir la de la vez anterior salvo Globo y Flotan; en 10 000 inicios Globo ~42 %
  y Flotan ~31 % (`rocaAperturaEstilo`).
- **Al reabrir, Aparecen** (Juan, 7-dic-2026: «B debe usarse cuando el app se está reabriendo 5 min o menos desde la
  última apertura»): `ROCA.apertura.estilos.reabrir` (300 000 ms) con la hora de la apertura anterior
  (`sa_alma_apertura_ts`); además entra al azar como el resto.
- **La roca entra en sintonía** con el estilo (`ENTRADA.roca`, `AlmaFisica.entradaRoca`, `entradaTf`): es la apertura
  misma, no un movimiento de reposo; al terminar queda quieta en su lugar exacto.
- **Los ojos siguen a lo que vuelve** en la siesta (`rocaMiraSigue`, `siestaMira`): solo los ojos; las emociones son leves
  y solo de los ojos (como las Microexpresiones).

## Por qué
El inicio es la pantalla desde la que Juan usa a Alma: tiene que verse lista y tranquila. El movimiento juguetón tiene
su momento (la siesta o cuando Juan la invita con un toque), no cada vez que abre la app.

## Lo que no se toca
- No vuelvas a poner `flota` en el inicio ni una rama que haga flotar la roca fuera de la conversación.
- No le vuelvas a sumar a la roca un giro o un brinco en reposo (mirada, Microexpresiones, la mirada que sigue): eso va en los ojos.
- No apagues ni atenúes el pulso de la roca ni el de su halo en su lugar del inicio: quieta = sin desplazarse, no sin latir.
- La siesta sigue igual: su espera, su toque en vacío y sus escenas (`.github/alma-tranquila.js`, `.github/roca-siesta.js`).

## Dónde vive
- `js/sa-nav.js`
- `alma/inicio.html`
- `.github/alma-tranquila.js` (7, 8 y 9)
- `js/alma-fisica.js`
- `.github/caida-con-peso.js`
