# Recibir: reporte-operacion
**Pedido tal cual:** «El reporte diario de la operación debe tener un análisis completo del día anterior. Entonces debe decir qué pasó el día anterior. Hubieron cancelaciones, hubieron huéspedes a los que no se les respondió, hubieron huéspedes con promesas, cumplimos con las promesas o nunca contestamos, hubieron huéspedes a los que no se les contestó a su pregunta, hubieron huéspedes que se quedaron sin entrar, huéspedes con problemas de limpieza. Es decir, tenemos que clasificar todo y hacer un reporte. Cómo estuvieron el equipo de limpieza el día anterior. Dame un detalle de si se encontraron daños, daños graves, daños leves, etcétera. … tal vez lo otro que puede ser es inquiries. ¿Cuántos de esos inquiries logramos convertir en reserva a nivel porcentual? … todos los días tengamos indicadores del día anterior … y al final de mes tengamos un indicador de la operación de cómo estuvo el mes.» (Juan, 7-dic-2026, a Claudio por la sesión de Claude Code).
**En una frase, con palabras del glosario:** un **Reporte de la operación** diario (el día anterior) y uno mensual (el mes cerrado), que el Hub arma solo y que aparecen en Centro de mando › **Reportes** en Spacio AM › Operación.
**Para quién es y qué le pasa hoy:** el administrador principal. Hoy cada dato vive en un lugar distinto (Hospitable, la bandeja, las promesas, Epi) y nadie le cuenta cómo estuvo el día.
**Qué se sabe ya (hechos con su fuente):**
- Cancelaciones por la fecha en que se cancelaron: `agCancelaciones_` (apps-script/agente.js, Hospitable en vivo).
- Huéspedes esperando respuesta: hoja ALMA_INBOX (último mensaje del huésped y nuestro, «no requiere respuesta»), la misma regla de la bandeja (`bandejaPersonaDe_`).
- Cada mensaje del huésped que Alma procesó, con lo que hizo: hoja ALMA_LOG (fecha, reserva, pregunta, acción; «CÓDIGO pendiente», «EMERGENCIA», «ROJO»).
- Promesas al huésped con sus cuatro estados y su plazo: hoja ALMA_PROMESAS (apps-script/promesas.js).
- Consultas (inquiries) y si reservaron: hoja ALMA_MSG_INQ; al reservar, sus filas pasan al id de la reserva (consultastema.js).
- Limpiezas programadas: Copia de Epi (`epiSnap_`, schedules con fecha, tipo, propiedad, persona, entrada ese día).
- Limpiezas hechas: formularios de Epi (getAll light: fecha, propiedad, quién, hora en que se llenó, revisión de calidad).
- Daños: Epi crea un «Reporte de Daños» aparte por cada formulario con daños; cada daño dice «¿Se puede reparar?» (Se puede reparar · Hay que reemplazar · No estoy seguro) y su origen (Epi-spacioam/app.jsx).
- La pestaña Reportes y sus reportes fijos: apps-script/reportes.js (#1433).
**Qué no se sabe todavía:** si un huésped de verdad se quedó afuera (solo hay señales: pidió el código y no lo tenía, se usó el código de emergencia, alerta roja de acceso).
