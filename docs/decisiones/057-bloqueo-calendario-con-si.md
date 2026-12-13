# 057 · Los 4 preparan el bloqueo del calendario y se ejecuta con un sí de Juan
**Estado:** vigente
**Fecha:** 13-dic-2026 · **Quién decidió:** Juan (pedido pc1797192138474, #1680); el cómo, Claude (técnica)

## Contexto
Juan: «Habilitar a Los 4 Fantásticos para que trabajen en Hospitable y bloqueen el calendario de todas las fechas
disponibles a partir de hoy en todos los apartamentos del edificio Mónaco por la transición de venta.»
Hasta ahora el Navegador de Los 4 solo LEÍA Hospitable y ningún código del Hub escribía en su calendario.

## Decisión
- El Navegador **prepara** el bloqueo (herramienta `bloquear_calendario`): el Hub cuenta las noches libres de cada
  apartamento del edificio y deja **una** propuesta en Decidir (ALMA_AG_PROPUESTAS) con cuántas noches y apartamentos.
- Hospitable se toca **solo con el sí** del administrador principal (agDecidir_ → agEjecutar_ → bcalEjecutar_ con
  CONSULTA_APROBADA_). Hora loca no salta el sí.
- Solo las noches **libres**, desde hoy (hora de Guatemala) hasta 730 días. Lo reservado o ya bloqueado no se toca;
  nunca se escribe precio ni estadía mínima (solo `available:false`).
- Cada noche bloqueada queda anotada en ALMA_CAL_BLOQUEOS (una fila por apartamento, con sus rangos) para desbloquear
  exacto después.
- Si Hospitable no acepta el primer envío, se detiene ahí. Con muchos apartamentos, sigue sola en 1 min (bcalSeguir).

## Dónde vive
- `apps-script/bloqueocal.js`
- `apps-script/cuatrolanzar.js` (bloquear_calendario del Navegador)
- `.github/bloqueo-calendario.js`

## Por qué
Cerrar un edificio entero quita ingresos y un agente podría equivocarse de edificio o de fechas: con un toque Juan ve
qué se va a cerrar y lo aprueba; todo lo demás lo hacen Los 4.

## Alternativas que no se eligieron
- Bloquear directo, sin sí: un error de edificio cerraría ventas sin que nadie lo vea.
- Que Hora loca lo permita: Hora loca es para mensajes; cerrar calendario es otra clase de riesgo.

## Consecuencias
- Una sola propuesta pendiente por edificio (la segunda no se crea).
- Desbloquear todavía no está: se hará leyendo ALMA_CAL_BLOQUEOS.

## Lo que no se toca
- No le quites el sí a `bloquear_calendario` ni la agregues a las herramientas de Alma (agHerramientas_): solo llega por
  propuesta aprobada.
