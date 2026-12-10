# Índice de la memoria de Alma

Dónde vive cada recuerdo. Si agregas un lugar nuevo donde Alma guarda algo, agrégalo aquí en el mismo PR (como el index.md de la bóveda de Chase AI).

| Recuerdo | Dónde vive | Quién lo escribe (archivo y función) | Cuánto dura | Cómo lo busca Alma |
|---|---|---|---|---|
| Chat único por persona | Hoja `ALMA_OPERATIVO` | `apps-script/Código.js` · `opGuardar_` | Sin límite; a la plática entran solo las últimas 6 h | La secretaria lo lee como «conversación activa» |
| Memoria fresca | Propiedades del script `MF_<correo>` | `apps-script/memoriafresca.js` (al colgar, `vozPostCall_`) | Las últimas 5 llamadas | Entra sola al empezar la llamada |
| Cerebro de Alma | BigQuery `alma_cerebro` + embeddings de Vertex | `apps-script/cerebro.js`, `apps-script/cerebro_fuentes.js` | Sincroniza cada 15 min; conversaciones de los últimos 90 días | Búsqueda por significado (herramienta del cerebro) |
| Memoria de cada propiedad | Hoja `ALMA_MEMORIA_PROP` | `apps-script/memoria.js` (cada hora) | Lo temporal vence solo | Va dentro del conocimiento al responder a huéspedes |
| A la mano y ficha por adelantado | Caché del script | `apps-script/amano.js`, `apps-script/amanollegadas.js`, `apps-script/fichacache.js` | Minutos (10 a 45 según el paquete) | Nivel 1 del router: contesta sin IA si está fresco |
| Recibos | Hoja `ALMA_RECIBOS` | `apps-script/recibos.js` (`recibosVolcar_`, cada minuto) | Sin límite | Se leen en la hoja (nivel, qué hizo, cuánto tardó) |
| Consumo de IA | Hoja `IA_USO` | `apps-script/Código.js` · `registrarUso_` | Sin límite | Reportes de gasto |
| Conversaciones con huéspedes | Hoja `ALMA_LOG` (`CFG.TAB_LOG`) | `apps-script/Código.js` | Sin límite (lo viejo pasa al archivo) | Por reserva, al responder y en el Hub |
| Biblioteca de Claudio | Hoja `ALMA_BIBLIOTECA` + Drive | `apps-script/biblioteca.js` | Sin límite (quitar uno no borra el archivo) | Por id, con el lector de la biblioteca |
| Registro de proyectos | Hoja `ALMA_MICROPROYECTOS` | `apps-script/registro.js`, `apps-script/microproyectos.js` | Sin límite | Microproyectos abiertos en el prompt de Claudio |
| Borradores de mapas | Drive, carpeta «Mapas de Alma» (`borrador-<id>.json`) | `apps-script/mapas.js` | Hasta que se implementan o se descartan | Pendientes › Mapas |
