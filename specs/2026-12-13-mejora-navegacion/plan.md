# Plan: mejora-navegacion

- Historia 1: `apps-script/reporte_navegacion.js` (rnvAnalizar_ puro + rnvDatos_ de ALMA_SESIONES, hoja ALMA_REPORTES_NAV), `alma/reporte-navegacion.html`, entrada en `apps-script/reportes.js`.
- Historia 2: rnvGenerar_ → paraClaudeCrear_ (como rllGenerar_).
- Historia 3: reporteNavegacion_ por la acción existente reporteLlamadas con `de: 'navegacion'` (sin acción nueva ni cambio del cliente).
- Historia 4: rnvGenerar_ sale antes del modelo si no hay filas.
- Agente `mejora_navegacion` en la semilla de `apps-script/agentes.js` (se agrega solo a la hoja) y en el equipo Mejora (`apps-script/equipos.js`).
- Constitución: repo público sin datos (la bitácora no guarda texto de páginas); Apps Script chico (un archivo de ~12 KB).
