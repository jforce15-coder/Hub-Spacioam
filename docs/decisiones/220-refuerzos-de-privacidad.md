# 220 · Refuerzos de privacidad
**Estado:** vigente
**Fecha:** 27-dic-2026 · **Quién decidió:** Juan (qué: sin reserva confirmada, Alma no escribe sola ni da datos de acceso) · Claude (técnica: cómo)

## Contexto
Completa la 190 y la 196. Refuerzos de privacidad en lo que Alma lee y manda cuando la reserva no está confirmada.

## Decisión
- **Un solo recorte.** Sin reserva confirmada, quien escribe y quien revisa leen lo mismo: lo público (`fichaSinConfirmar_` y
  `conocimientoPublico_`). Vale para la cola, las consultas y las promesas vencidas.
- **Confirmada es confirmada.** Lo dice `reservaEstadoOk_`. Si el estado guardado no lo dice, se lee el de ahora (`reservaConfirmadaYa_`).
- **Ante la duda, no sale.** Lo que Alma manda sola necesita un estado conocido; si no lo hay, avisa al equipo una vez cada 6 h.
- **Quien sí tiene su reserva confirmada recibe lo mismo de siempre.**

## Por qué
Una sola función para todos los caminos es más fácil de cuidar que una regla en cada uno.

## Lo que no se toca
Lo que escribe o aprueba una persona sale igual, y no cambia quién recibe un código.

## Dónde vive
- `apps-script/Código.js`: fichaSinConfirmar_, conocimientoPublico_ y reservaConfirmadaYa_.
- `apps-script/promesadueno.js`: promdConfirmada_.
- `apps-script/voz.js`: vozReservaOk_.
- `apps-script/cerebro.js`: cerMemPublica_.
- `.github/refuerzos-privacidad.js`.
