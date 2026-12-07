# Plan: pestaña Reportes
**Archivos:** apps-script/reportes.js (nuevo: lista, recurrentes, robot), apps-script/paginaexplicativa.js (una página que es reporte no vence),
apps-script/agente.js (explicar_en_pagina con reporte), apps-script/vozhibrida.js (su reporte entra a la lista), apps-script/Código.js
(acciones reportes y reporteRecurrente, robot reporte_guardar, la vuelta de cada hora), js/alma-client.js, js/sa-nav.js (pestaña
Reportes, pvReportes), alma/inicio.html (cfg.reportes, la fila de Ajustes, #reportes), alma/gasto.html · uso.html · reporte.html
(vuelven a Reportes), alma/pagina.html (dice «Reporte»), .github/reportes.js y estandares.yml, docs/GLOSARIO.md, docs/mapa-funciones.json.
**Datos:** hoja ALMA_REPORTES_LISTA del libro privado (id, título, proyecto, tema, tipo, frecuencia, próxima, pedido, origen, entregas,
estado). Cada entrega es una página de ALMA_PAGINAS con vence 9999-12-31. Las semanas de llamadas salen de ALMA_REPORTES (sin copiar).
**Contra la constitución:**
- Juan decide: clasificación, retención, quién arma y la mudanza de Ajustes son tinta; lo de «cómo fue ayer» queda como pregunta.
- Una palabra: «Reportes» entra al glosario; el lugar se llama Centro de mando en todo texto visible.
- Rebanadas verticales: cada tarea toca pantalla + Apps Script + hoja y se prueba sola.
- Pirámide: los de siempre van en código (REP_FIJOS_), un reporte de Alma no puede vencer (REP_NUNCA_ al crearlo), y .github/reportes.js lo revisa.
- Repo público: nada de cifras ni nombres; los reportes y su HTML viven en la hoja privada.
**Riesgos y cómo se cuidan:** cinco pestañas en el teléfono (más juntas a menos de 430 px; si no caben, la barra se desliza);
un recurrente que falla no se repite cada hora (su próxima vez avanza antes de encolar); Alma no le escribe a nadie al armarlo
(el pedido lo dice y la cola de segundo plano lleva la guardia de envíos); el robot voz_reporte (pruebas) no llena la lista.
