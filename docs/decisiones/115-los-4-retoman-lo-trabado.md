# 115 · Lo trabado de Juan se retoma solo: Los 4 no se quedan atorados
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
El 18-dic Juan: «los 4 fantásticos no han hecho nada… se están quedando atorados y ya no avanzan». El pedido de
nacionalidad quedó «trabado» a la 01:13 UTC: el Coordinador planeó (el plan ya reparte), luego repartió otra vez lo mismo
y se le acabaron sus 4 llamadas sin dormir esperando a su equipo. El pedido se cerró y el Buscador y el Navegador, que
apenas empezaban, se cortaron en 0 % con el motivo del Coordinador («No cerró su turno en 4 vueltas»). Nadie lo volvió a
lanzar: con la Decisión 104 Los 4 se durmieron «sin pedidos pendientes».

## Decisión
- **Planear deja dormido al Coordinador** esperando a su equipo (`cuatroLAccion_` · `planear`): ya no depende de que el
  modelo se acuerde de `esperar_al_equipo`. Despierta cuando entregan (`cuatroLDespiertaCoord_`).
- **Un pedido de Juan trabado se retoma solo** (`cuatroCoordNoSigue_` → `cuatroTrabadoRetoma_`): si el Coordinador no
  pudo seguir y no hay equipo trabajando, el pedido vuelve a «pendiente» con el motivo y lo que ya tenía en la nota, y
  retoma ya. Hasta **2 retomas**; los topes de gasto del pedido y del día siguen mandando. Una prueba del robot no se retoma.
- **Agotadas las retomas** se cierra «trabado» y el motivo dice cuántas veces se intentó y la última causa real.
- **El motivo en simple**: «Coordinador usó sus 4 llamadas al modelo (planear, repartir, …) sin dejar a su equipo
  trabajando ni cerrar el pedido» (`cuatroLSinCerrar_`). Los que se cortaron por el Coordinador lo dicen así («Se cortó
  porque el Coordinador se trabó: …»), no heredan su motivo.
- **Lo que el modelo chico olvida no traba** (visto al reabrir el pedido, 18-dic): sin `porque`, el foco se mide con el
  paso solo (`cuatroFoco_`; un paso fuera del objetivo se sigue negando), y `entregar` con el resultado vacío se niega
  para que escriba lo que encontró (antes el Coordinador recibía la entrega «vacía»).
- **El Navegador también busca en la web** (`web_search`): leer una página pública no depende de que haya una app de
  Alma o un Safari abierto.
- **Reabrir** (acción del robot con el pedido, cuatroReabrir_): solo un pedido «trabado», de Juan (no una prueba), de los últimos 3
  días. No crea pedidos ni toca otros; si estaban dormidos, se encienden por su hora de siempre.

## Por qué
Un pedido de Juan es trabajo que él ya decidió (Decisión 104): un tropiezo del modelo no puede matarlo en silencio. El
tope de retomas y los de gasto evitan que un pedido imposible gaste sin fin.

## Lo que no se toca
- Decisiones 104 y 110; los topes de gasto; la guardia del canal de Juan.
- Los 4 nunca pagan, ni llenan formularios ni envían nada por su cuenta.

## Dónde vive
- `apps-script/cuatro.js`: cuatroCoordNoSigue_, cuatroTrabadoRetoma_, cuatroAPendiente_, cuatroReabrir_, cuatroRetomar_ (la nota) y cuatroCerrarPedido_ (el motivo de los demás).
- `apps-script/cuatrolanzar.js`: planear duerme solo, cuatroLSinCerrar_, cuatroLNoSigue_ y cuatroLUsar_.
- `apps-script/Código.js`: la acción del robot que reabre (cuatroReabrir_).

## Cómo se revisa
`.github/cuatro-pendiente.js` (punto 10) y `.github/cuatro-lanzar.js` (puntos 4, 15 y 16), con el pedido del 18-dic tal cual.
