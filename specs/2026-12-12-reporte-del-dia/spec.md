# Spec: reporte-del-dia
## Problema
Juan no sabe cuánto costó ayer todo lo que hacemos (Alma, la construcción de Alma y la operación) ni cuánto le cuesta por día: «quiero saber exactamente cuánto se está gastando, en grande […] por día, y también por mes» (Juan, 12-dic-2026). Para ver gasto y llamadas abre tres reportes distintos, cada uno con otro periodo.
## Solución
Cada mañana aparece el **Reporte del día** de ayer: el total del día en grande, debajo el desglose por clase y por proveedor (cada monto dice si es medido, prorrateado o pago único), el histórico de los últimos días, el mes con su proyección y las llamadas del día. Los planes fijos se prorratean por los días de su mes y se suman a lo medido. Se guarda para siempre y se ve en Centro de mando › Reportes, con su tarjeta cada mañana.
## Historias de usuario
### H1 · El total de ayer, en grande (P1)
Como administrador principal, veo cuánto costó todo ayer en un solo número grande.
**Por qué esta prioridad:** es lo primero que pidió.
**Prueba sola:** con una tabla de planes inventada, el total del día es la suma de lo medido, lo prorrateado y los pagos de ese día.
**Escenarios:** 1. **Dado** un plan de 31 al mes en diciembre y 2 de tokens ayer, **cuando** se arma el día, **entonces** el total es 3.
### H2 · Desglose por clase y por proveedor (P1)
Como administrador principal, debajo del total veo Alma, desarrollo y operación, y cada proveedor con de dónde sale su monto.
**Prueba sola:** la suma de las clases da el total; cada línea dice medido, prorrateado, pago o falta.
### H3 · Planes prorrateados, Claude Code incluido (P1)
Como administrador principal, el plan de Claude (y ElevenLabs, Apple, Google…) cuenta cada día lo del mes ÷ los días de ese mes; lo de precio de lista nunca se suma.
**Prueba sola:** la suma de los días de un mes da lo mismo que Gasto de Alma cuenta para ese mes.
### H4 · Nunca un cero inventado (P1)
Como administrador principal, lo que no tiene monto dice «sin dato todavía» y el día sale incompleto, nombrando qué falta.
**Prueba sola:** un plan sin monto deja el día incompleto; un monto en euros sin USD se ve aparte.
### H5 · Histórico y mes (P1)
Como administrador principal, veo los últimos 14 días (hueco donde no hay dato) y el mes con su total y su proyección.
**Prueba sola:** con 10 días guardados, el mes suma esos 10 y proyecta a 31.
### H6 · Las llamadas de ayer (P1)
Como administrador principal, veo cuántas llamadas hubo ayer, los minutos, cómo terminaron, los cortes y por agente y canal.
**Prueba sola:** con conversaciones inventadas, cuenta 4 llamadas, 1 corte (25 %) y por canal.
### H7 · La página y la tarjeta (P2)
Como administrador principal, el reporte llega cada mañana como tarjeta en el Centro de mando y abre su página en Reportes.
**Prueba sola:** elegida la versión en el banco, la página muestra H1 a H6 con datos de ejemplo. [ACLARAR: cuál de A · B · C]
## Requisitos
- **R-01**: El día es el de Guatemala (UTC-6) y se arma a las 7:00.
- **R-02**: Un plan del mes cuenta su monto ÷ los días del mes; el del año ÷ 12 ÷ los días; un pago único cuenta el día de su fecha. [ACLARAR: ¿o repartido en su mes?]
- **R-03**: Los montos viven solo en GASTO_PLANES y en la hoja privada; nunca en el repo, el PR ni el banco.
- **R-04**: El historial se reconstruye hacia atrás la primera vez (45 días) para que no arranque vacío.
- **R-05**: Solo el administrador principal lo ve; armarlo no le escribe a nadie.
## Éxito medible
- **E-01**: Cada mañana hay una fila nueva de ayer en GASTO_DIAS.
- **E-02**: La suma de los días de un mes cerrado coincide con Gasto de Alma en lo prorrateado y lo medido.
## Supuestos
- La proyección del mes: lo prorrateado por todos los días, lo medido a su ritmo y los pagos únicos una sola vez (no se repiten).
- Claudio por la API cuenta por día desde que se empieza a anotar (antes, «sin dato»).
- «Cuánto del cupo de Claude Code se usó» no existe como dato en el Hub: no se muestra hasta que exista.
