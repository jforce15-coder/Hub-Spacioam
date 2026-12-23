# Tareas: mejora-navegacion

- T1 (historias 1, 2, 3, 4): reporte_navegacion.js + agente + equipo + acción + página + Reportes + playbook + glosario. Prueba: `node .github/reporte-navegacion.js` (dobles) y `node .github/reportes.js`.
- T2 (ronda del 22-dic-2026, #2115; invisible): en `sesiones.js`, una parte nueva va al aparato que latió en 30 s (el latido es el ping:
  iOS no trae la app al frente con una notificación silenciosa, así que no hay paso «ping» ni cambio en alma-app); plazo del paso
  `sesTtl_` = max(90 s, 45 s × aparatos vivos, 60 s), fijo al encolar; cada vencido o devuelta con `motivo`, `latido_hace_s` y
  `ttl_s` en ALMA_SESIONES; el reporte cuenta `vencidos_por_motivo`. Prueba: `node .github/sesiones.js` (bloque 15b) y
  `node .github/reporte-navegacion.js` (10). Se mide con el reporte del día siguiente.
