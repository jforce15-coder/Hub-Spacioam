# 070 · La reserva del corte aprende en la llamada y el tema nuevo se crea fuera de ella
**Estado:** vigente
**Fecha:** 16-dic-2026 · **Quién decidió:** Claude (técnica), por la guardia del 16-dic-2026 (#1769)

## Contexto
La secretaria de la llamada cortaba al agente con una reserva fija de 3500 ms antes del plazo duro de 15 s. En la llamada
del 16-dic-2026 pasar a segundo plano tardó 3565 ms (tema 814, cola 341, órbita 702, disparador 714) y la secretaria
contestó a los 15,1 s. El Modo calle ya tenía una reserva que aprende de los últimos cortes (calle.js), y los dos caminos
pasan por el mismo corte (vozSeguirGuardar_, retomar.js).

## Decisión
- La llamada usa `corteReservaAprendida_` (calle.js), la misma del Modo calle: la más larga de los últimos 5 cortes más
  medio segundo, mínimo 3500 ms y tope 6000 ms (`vozReservaCorte_`, voz.js). Cada corte de la llamada también le enseña
  (`calleReservaAprender_`). La reserva de cada turno queda en voz_traza (`d.reserva`).
- Un tema que el turno abría (nuevo, sin id) ya no se crea dentro del corte: se guarda en `o.tema_nuevo`, se marca para
  que el cierre del turno no lo cree otra vez, y lo crea `vozSeguirPronto`, que también se lo pone a su anillo.

## Por qué
Una reserva fija no sabe que el corte a veces tarda más (la hoja, el candado, el disparador): con 65 ms de más ya se pasa
de 15 s. La que aprende ya funcionaba en Modo calle; una sola función sirve para los dos. Crear el tema es una escritura
en la hoja que nadie necesita antes de que la secretaria conteste.

## Lo que no se toca
Volver a una reserva fija, duplicar la cuenta de la reserva en voz.js en vez de llamar a `corteReservaAprendida_`, o
volver a crear el tema dentro del corte (son ~0,8 s de los 15).

## Dónde vive
- `apps-script/calle.js`: corteReservaAprendida_ y calleReservaAprender_.
- `apps-script/voz.js`: vozReservaCorte_, el plazo de la secretaria y el aprendizaje tras cada corte.
- `apps-script/retomar.js`: vozSeguirGuardar_ (guarda el tema nuevo) y vozSeguirPronto (lo crea).
- `.github/voz-secretaria.js` y `.github/voz-rapido.js`: las pruebas.
