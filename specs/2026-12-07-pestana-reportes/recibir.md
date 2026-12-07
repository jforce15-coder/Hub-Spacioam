# Recibir: pestaña Reportes
**Pedido tal cual:** «El botón de pendientes hoy tiene pruebas, tiene mapas, tiene otro tipo de cosas, pero ahí mismo me gustaría agregar una nueva pestaña que se llame reportes. Y ahí deberíamos de tener todos los reportes que hayamos pedido. Hay reportes recurrentes y hay reportes únicos que se pueden hacer recurrentes si uno quisiera. […] clasificados por tema o por proyecto […] Y tener subclasificaciones también. Es decir, no solo decir alma app y aquí están todos, sino que este es para voz, este es para navegación…» (Juan, 7-dic-2026, chat de la sesión de Claude).
**En una frase, con palabras del glosario:** En Pendientes, junto a Temas · Tareas · Pruebas · Mapas, una pestaña Reportes que junta todos los reportes pedidos (los recurrentes y los únicos, que se pueden volver recurrentes), ordenados por esfera › proyecto › subtema.
**Para quién es y qué le pasa hoy:** Para el administrador principal. Hoy cada reporte llega por su lado (un issue, un WhatsApp, una página explicativa, un correo) y no hay un lugar donde verlos juntos ni volver a uno viejo.
**Qué se sabe ya (hechos con su fuente):**
- Las pestañas de Pendientes viven en js/sa-nav.js (Temas · Tareas · Pruebas · Mapas); Mapas solo aparece si el Hub manda cfg.mapas (js/alma-client.js). El PR #1395 (Mapas) es el modelo para sumar una pestaña.
- Las páginas explicativas tienen campo tema y vencen a los 7 días (apps-script/paginaexplicativa.js, PAG_DIAS_ = 7): un reporte guardado ahí se pierde a la semana.
- Reportes recurrentes que ya existen: reporte semanal de llamadas (apps-script/reporte_llamadas.js, cada lunes), reporte mensual de consumo de IA (apps-script/usomensual.js), reporte del mes de Mi (apps-script/reportemes.js, se cierra el día 10), gasto de Alma (apps-script/gasto.js).
- Reportes pedidos desde sesiones de Claude con tarea programada (p. ej. voz híbrida semanal, issue #1408) se entregan como issue o página, no quedan en la app.
- El registro de proyectos ya clasifica por esfera y área (proyecto_upsert): sirve de clasificación sin inventar otra.
**Qué no se sabe todavía:**
- Cómo se clasifica: esfera › proyecto del registro › subtema, u otra.
- Dónde quedan guardados para siempre (hoy vencen a los 7 días o viven fuera de la app).
- Qué significa «volverlo recurrente»: cada cuánto, y quién lo arma (Alma o una sesión de Claude).
