# Hechos: qué se quedó sin hacer del 11 al 18-dic-2026 y por qué

Fuente: robot del Hub (`para_claude`, `claudio_api`, `cola_sesion`, `cupo_top`, `vigia_estado`) y las corridas del workflow
«Claudio» en GitHub, 18-dic-2026 ~11:00 (hora de Guatemala).

## Google (Apps Script) no fue la causa
- Cupo de llamadas a internet: el último corte de Google fue el **18-nov-2026** (21 249 llamadas contadas). En las últimas
  24 h: 14 402 llamadas (67,8 % de ese límite visto), sin corte. Ningún pedido de Claudio quedó «pendiente» por cupo.
- Vigía: tres caídas cortas del Hub (~10 min) el 9 y el 10-dic; ningún pedido perdido por ellas.
- Lo que sí hace el cupo: con más de 60 % del límite visto, el Hub **pausa lo de fondo** de `aprender()` (bots de prueba →
  Claude, agentes, cerebro). Hoy pasa casi todo el día. Es una pausa propia del Hub, no un corte de Google (ver tareas.md, T4).

## Lo que sí paró a Claudio
- **Tope del mes de la API**: US$154,8 de 150. Cobrado de verdad: US$139,8. El resto: **5 reservas de US$3** de pedidos del
  10 al 13-dic (pc…251805, pc…071188, pc…096473, pc…243571, pc…456564) que nunca se soltaron. Sus corridas terminaron en
  verde; tres de ellas costaron US$0,93, 1,31 y 1,62, pero el Hub contestó el reporte de costo sin `ok` (candado ocupado:
  la respuesta tardó 24 s y vino sin «usado») y `claudio.py costo` no lo volvió a intentar.
- Por el tope «lleno»: **4 pedidos con su plan listo** respondieron «No se pudo» (16-dic «Guardia: dos cortes de conexión»,
  17-dic otra vez ese y «Guardia: al colgar se repite un pedido», 18-dic «Llamada fallida navegador»), y la **cola de sesión**
  no disparó («tope de Claudio lleno (US$154,8 de 150)»), con 3 proyectos chicos esperando.
- **Permisos de GitHub**: 4 «No se pudo» del 12 al 15-dic (Grow y Mi: el token de Claudio no escribe en esos repos). Ya
  resuelto el 14-dic (Decisión 011: esas apps van completas a la rutina).
- 8 pedidos más quedaron en «pregunta» (esperan a Juan), no trabados.
