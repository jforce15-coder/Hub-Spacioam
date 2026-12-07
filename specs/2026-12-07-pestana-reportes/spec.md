# Spec: pestaña Reportes
## Problema
Juan pide reportes (semanales, mensuales, de una vez) y cada uno llega por un camino distinto. No hay un lugar donde verlos juntos, ubicarlos por tema ni volver a uno viejo. «Deberíamos de tener todos los reportes que hayamos pedido […] clasificados por tema o por proyecto […] y tener subclasificaciones también.»
## Solución
En el Centro de mando aparece la pestaña Reportes. Ahí están todos los reportes, agrupados por proyecto › tema (p. ej. Alma app › Voz), cada uno marcado como recurrente o único, y con un botón para volver recurrente uno único.
## Historias de usuario
### H1 · Ver todos los reportes en un lugar (P1)
Como administrador principal, puedo abrir Centro de mando › Reportes y ver todos los reportes pedidos, el más nuevo primero, y abrir cualquiera.
**Por qué esta prioridad:** es el pedido central; sin esto lo demás no tiene dónde vivir.
**Prueba sola:** con 3 reportes de ejemplo, la pestaña los muestra y cada uno abre su contenido.
**Escenarios:** 1. **Dado** que existe el reporte semanal de llamadas, **cuando** abro Reportes, **entonces** lo veo con su fecha y lo puedo abrir.
### H2 · Ubicarlos por proyecto y tema (P1)
Como administrador principal, veo los reportes agrupados por proyecto › tema y puedo filtrar por cualquiera de los dos.
**Por qué esta prioridad:** Juan lo pidió explícito («no solo decir alma app y aquí están todos»).
**Prueba sola:** reportes de Voz y de Navegación salen en grupos distintos dentro de Alma app.
**Escenarios:** 1. **Dado** un reporte de voz y uno de navegación, **cuando** toco Alma app, **entonces** veo dos grupos, Voz y Navegación.
### H3 · Recurrente o único (P2)
Como administrador principal, veo si un reporte es recurrente (y cada cuánto) o único, y en uno recurrente veo sus entregas pasadas.
**Prueba sola:** el reporte semanal de llamadas muestra «cada lunes» y sus entregas anteriores.
### H4 · Volver recurrente un reporte único (P2)
Como administrador principal, en un reporte único toco «Hacerlo recurrente», elijo cada cuánto, y desde ahí llega solo.
**Prueba sola:** un reporte único marcado semanal aparece como recurrente y su próxima fecha.
### H5 · Que no se pierdan (P1)
Como administrador principal, un reporte sigue ahí después de una semana.
**Prueba sola:** un reporte de hace 10 días se abre.
## Requisitos
- **R-01**: Todo reporte nuevo (de Alma, del Hub o de una sesión de Claude) queda en la lista con su clasificación.
- **R-02**: Los reportes recurrentes que ya existen (llamadas, consumo de IA, reporte del mes, gasto) entran a la lista.
- **R-03**: La clasificación tiene dos niveles: proyecto › tema (Juan, 7-dic-2026).
- **R-04**: Los reportes se guardan para siempre: sus páginas no vencen (Juan, 7-dic-2026).
- **R-05**: Los recurrentes los arma Alma, con el mismo pedido y los datos de ese día (Juan, 7-dic-2026).
- **R-07**: Los reportes que vivían en Ajustes (Gasto de Alma, Cupos, Calidad de las llamadas) se mudan a Reportes; en Ajustes queda solo una fila que lleva allá (Juan, 7-dic-2026).
- **R-06**: Nada de datos de huéspedes en lo que se sube al repo; los reportes viven en la hoja privada.
## Éxito medible
- **E-01**: Juan encuentra cualquier reporte pedido en menos de 3 toques.
- **E-02**: Ningún reporte pedido queda fuera de la lista.
## Supuestos
- Solo el administrador principal ve la pestaña (los reportes tienen cifras del negocio).
