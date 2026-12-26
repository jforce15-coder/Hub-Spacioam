# Tareas: mejora-navegacion

- T1 (historias 1, 2, 3, 4): reporte_navegacion.js + agente + equipo + acción + página + Reportes + playbook + glosario. Prueba: `node .github/reporte-navegacion.js` (dobles) y `node .github/reportes.js`.
- T5 (ronda del 20-dic-2026, pedido pc1797863259204): reencola por reconexión (gracia de 30 s antes de vencer, `reencola_motivo` en la bitácora y aparte en el reporte), estado de la app en el latido (al fondo 20 s: sin partes nuevas y su «abrir» pasa al otro aparato; 30 s: inactivo) y sitio con riesgo de salida (`CUATRO_SITIOS_SALIDA_`; la app le da 60 s y pide tiempo a iOS). Hub + alma-app. Prueba: `node .github/sesiones.js` (15c), `node .github/reporte-navegacion.js` (10) y «Probar sesiones» en la app.
- T6 (ronda del 22-dic-2026, #2115; invisible): en `sesiones.js`, una parte nueva va al aparato que latió en 30 s (el latido es el ping:
  iOS no trae la app al frente con una notificación silenciosa, así que no hay paso «ping» ni cambio en alma-app); plazo del paso
  `sesTtl_` = max(90 s, 45 s × aparatos vivos, 60 s), fijo al encolar; cada vencido o devuelta con `motivo`, `latido_hace_s` y
  `ttl_s` en ALMA_SESIONES; el reporte cuenta `vencidos_por_motivo`. Prueba: `node .github/sesiones.js` (bloque 15b) y
  `node .github/reporte-navegacion.js` (11). Se mide con el reporte del día siguiente.
