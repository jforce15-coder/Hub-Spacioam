# Recibir: promesas-te-escribimos
**Pedido tal cual:** «Arreglar de raíz por qué Alma le promete a un huésped "lo consulto con el equipo y te escribimos" y nadie escribe nunca.» (Juan por el coordinador, 12-dic-2026, sesión de Claude Code). Ampliado el mismo día: Alma toma la gestión si nadie responde, con un presupuesto configurable (en 0 hasta que Juan diga el monto), contesta rápido aunque sea con un no según las reglas, y conoce el estado de las amenidades de cada edificio.
**En una frase, con palabras del glosario:** toda Promesa al huésped tiene dueño y plazo; si vence, sube a Juan como urgencia con una respuesta para su sí y, si nadie responde, viene la Gestión de Alma con las reglas de la casa, el Presupuesto de Alma y el Estado de amenidades.
**Para quién es y qué le pasa hoy:** para los huéspedes y para Juan. Hoy el huésped recibe «te escribimos» y después silencio; Juan ve un número en un resumen cada 6 h, sin el texto ni una respuesta lista.
**Qué se sabe ya (hechos con su fuente):**
- Reserva de noviembre (Airbnb, apartamento con piscina): unas 8 promesas del 23 al 28-nov y una reseña de 1 estrella (mensajes leídos en Hospitable, solo lectura).
- Consulta del 12-dic: la promesa sí se creó (fila de ALMA_PROMESAS, estado vencida) con su decisión abierta (robot vigencia_revisar).
- La lista (robot lista_ver): unas 20 promesas vencidas en nivel 1, la mayoría facturas de octubre y noviembre.
- El código: el plazo lo pone el modelo (promesaDetectar_, horas 2 o 24), no hay dueño, el aviso es un conteo cada 6 h de 7 a 21 h (promesasRevisar_), la decisión del equipo es una por conversación (decisionCrear_) y su WhatsApp va a quien está de turno, no a Juan (Decisión 025).
**Qué no se sabe todavía:** las filas de noviembre de esa reserva en ALMA_PROMESAS (se leen con el robot promesas_ver después de unir).
