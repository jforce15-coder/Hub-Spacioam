# 049 · Lo que Juan pide a Los 4 Fantásticos es pedido directo suyo: el cupo de Google solo los pausa en crítico
**Estado:** vigente
**Fecha:** 13-dic-2026 · **Quién decidió:** Juan («Sí, que cuenten como pedido directo»); cómo se hace, Claude (técnica)

## Contexto
El 12-dic Juan le pidió a Los 4 cambiar el paso 1 de las instrucciones de check-in de dos apartamentos. El pedido nunca
arrancó: el cupo de Google iba en 63 % y el tic de Los 4 (`cuatroTic`) preguntaba `cupoPermite_('fondo')`, que pausa desde
el 60 % para dejarle el cupo a Alma. A los 10 minutos se acabó la hora encendida, con 0 US$ gastados y nada hecho.

## Decisión
- Lo que Juan pide a Los 4 (desde Ajustes › Los 4 Fantásticos, el chat o la voz) es **pedido directo**, no fondo.
- `cupo.js` tiene la clase **«pedido»** en `CUPO_PAUSAS_`: se pausa solo con el cupo en **crítico (85 %)** o agotado.
- El tic de Los 4 pregunta `cupoPermite_('pedido')`. Lo de fondo (cerebro, mejoras, sincronizaciones) sigue pausándose
  desde el 60 %. Los topes de dinero no cambian (30 US$ al día, 3 US$ por pedido, 1 h encendidos).

## Por qué
Juan los enciende y espera el resultado: tratarlos como fondo hacía que su pedido se perdiera sin aviso justo cuando el
día está ocupado. En crítico sí se pausan, para no dejar sin cupo a los huéspedes ni a Alma.

## Lo que no se toca
- El tic de Los 4 **no** vuelve a preguntar por «fondo»: lo que Juan les pide no se pausa en 60 %.
- La clase «pedido» **no** se usa para trabajo que nadie pidió (cerebro, mejoras, sincronizaciones): eso sigue siendo fondo.
- En crítico y agotado **sí** se pausan; los topes de dinero no cambian con esta decisión.

## Dónde vive
- `apps-script/cupo.js`: CUPO_PAUSAS_ y cupoPermite_.
- `apps-script/cuatrolanzar.js`: cuatroTicCorrer_.
- `.github/cuatro-lanzar.js`: el bloque 2b (verde y fondo trabajan; crítico y agotado se pausan, con las reglas de verdad).
