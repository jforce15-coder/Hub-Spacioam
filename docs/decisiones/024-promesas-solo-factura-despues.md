# 024 · Después del checkout solo sigue la promesa de la factura
**Estado:** vigente
**Fecha:** 9-dic-2026 · **Quién decidió:** Juan («dejemos únicamente el tema de las facturas que tenemos pendientes de enviar… si no se cumplió esa promesa durante la estadía y ya hicieron checkout, la promesa se debe eliminar»); el diseño, Claude (técnica)

## Contexto
Las promesas al huésped se acumulaban: las de dinero (reembolso, depósito) y las de un objeto olvidado sobrevivían a la
salida, y las de WhatsApp o de una llamada no tenían fechas de estadía, así que ninguna regla las cerraba. El repaso de cada
30 min mira solo 8 conversaciones por vuelta.

## Decisión
- `PROM_DESPUES_` = solo `factura`: toda otra promesa deja de aplicar cuando termina la estadía (o la consulta, o se cancela).
- Sin estadía que la sostenga (conversación `wa:`, `llamada:`, `op:` o `mail:`), lo que no es factura deja de aplicar a los
  `PROM_SIN_ESTADIA_DIAS_` (3) días (`promSinEstadiaVieja_`). Una reserva que no se pudo leer no cuenta como «sin estadía».
- Una limpieza completa (`promesasLimpiar_`) pasa por todas las vivas con las fechas de su reserva, una vez al día y con el robot
  `{"action":"promesas_limpiar","simular":true|false}`.
- Cada promesa tiene su **clase**: Factura · Estadía (reparación, insumo, objeto olvidado) · Información (acceso, WiFi,
  dirección, confirmación) · Dinero. Se muestra «Clase · tipo» (`promEtiqueta_`).
- «Eliminar» es «ya no aplica» con su motivo: la fila queda en la hoja y sale de todas las vistas.

## Por qué
Juan quiere ver solo lo que todavía se puede y se debe cumplir. Cerrar con motivo (y no borrar la fila) deja la historia para el
reporte de operación y permite reabrir algo cerrado por error.

## Lo que no se toca
- No vuelvas a agregar `dinero` ni `olvidado` a `PROM_DESPUES_` sin que Juan lo pida.
- Las **decisiones** y los pendientes de dinero o de un objeto olvidado sí siguen después de la salida (`VIG_DESPUES_` en
  `apps-script/vigencia.js`): la regla es solo para las promesas.
- No apliques el límite de 3 días a una conversación de reserva o consulta: si su reserva no se leyó, no se adivina.

## Dónde vive
- `apps-script/promesas.js`
- `apps-script/vigencia.js`
- `.github/promesas-huesped.js`
