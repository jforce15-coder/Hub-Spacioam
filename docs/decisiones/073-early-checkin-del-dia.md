# 073 · Early check-in del día: llegada hoy con la noche anterior libre se aprueba sola
**Estado:** vigente
**Fecha:** 16-dic-2026 · **Quién decidió:** Juan

## Contexto
Hasta hoy el early check-in solo lo confirmaba la revisión de las 21:15 del día anterior (`earlyRevisar_`). Un pedido hecho
el mismo día de la llegada caía como decisión del equipo (Pendientes) y le llegaba a Juan para que lo autorizara, aunque la
unidad hubiera estado libre la noche anterior (caso de una unidad de Fiamene, #1764).

## Decisión
Juan, 16-dic-2026, tal cual: «si no hubo reserva la noche anterior y es el día de hoy, el early check-in se habilita de
inmediato sin requerir autorización de Juan».
- Solo una **reserva** (no una consulta `inq:`) cuya llegada es **hoy** (hora de Guatemala) y `disponibilidad_` dice sin
  salida de otro huésped ese día y sin noche anterior ocupada.
- Alma lo confirma al momento con un texto fijo (`horarioEarlyHoyTexto_`), sin decisión del equipo y sin esperar las 21:15.
- Queda anotado como «confirmado» en ALMA_EARLY y Juan recibe solo un aviso «para organizar» (en la app, Decisión 025).
- Llegadas de mañana en adelante: igual que antes (revisión de las 21:15). Con choque: igual que antes (solo maletas).
  Consultas sin reserva: igual que antes (van al equipo). `EARLY_AUTO = 0` lo apaga y vuelve al camino de antes.

## Por qué
Si la unidad estuvo libre la noche anterior y el huésped llega hoy, no hay nada que decidir: el espacio ya está listo y
preguntarle a Juan solo lo interrumpe y hace esperar al huésped. Es la misma idea de #1120: lo que una regla ya responde
no se le pregunta a nadie.

## Lo que no se toca
- No vuelvas a mandar a Pendientes un early check-in de hoy sin choque, ni le quites el texto fijo de confirmación.
- `horarioEarlyHoyTexto_` confirma a propósito: no lo metas en la prueba de «ningún texto fijo suena a confirmación».
- Lo revisan `.github/early-regla.js` y `.github/horarios-alma.js`.

## Dónde vive
- `apps-script/early.js` (earlyHoyLibre_, earlyAprobarHoy_, earlyReglaResuelve_)
- `apps-script/horarios.js` (horarioEarlyHoy_, horarioEarlyHoyTexto_, horarioEarlyHoyAnotar_)
- `apps-script/Código.js` (disponibilidad_ → llegadaHoy, textoDisponibilidad_)
- La regla early_late de los playbooks de huéspedes (se arma en almafuente.js).
