# Modos de Claudio: cuánto cuesta cada pedido (6-dic-2026)

Pedido de Juan: «¿Qué pasaría si pido un video, una foto, un reporte, una búsqueda, un web app…? ¿Cuál sería el costo si
lo hacemos todo desde Claude Code y cuál por fuera con tokens?». Decisión 011 (docs/decisiones/011-claudio-tres-modos.md).

## Cómo se calculó (estimado; se cambia por lo medido)
- Precios por millón de tokens (los de `precioIA_` en Código.js): Opus US$5 entrada / US$25 salida; Sonnet US$2 / US$10.
  Claude Code guarda el contexto en caché: releerlo cuesta 10 % del precio de entrada.
- Un pedido de Claude Code es una cadena de pasos (turnos). Cada turno vuelve a leer el contexto. Por eso pensar e
  investigar (leer el repo, los docs, el historial) es lo que más cuesta, no escribir el cambio.
- «Todo en Claude Code» cuesta US$0 extra: sale del plan Ultra que Juan ya paga. Su costo real es otro: gasta la cuota
  de la semana, y cuando se llena (como el 5-dic) todo se frena hasta el martes.
- Generar imágenes o videos lo cobra el generador (Higgsfield, ElevenLabs), igual en los tres modos.
- Cada pedido que pasa por la API ya reporta lo que costó de verdad (Ajustes → Gasto de Alma). En dos semanas esta
  tabla se cambia por lo medido.

## Por pedido (US$ de tokens; el plan siempre US$0)

| Pedido | Todo en Claude Code | Piensa en Claude Code, ejecuta con tokens | Todo con tokens |
|---|---|---|---|
| Búsqueda o pregunta (un dato, el estado de algo) | 0 | 0 (la rutina responde sola) | ~0,50 |
| Reporte (leer hojas y resumir) | 0 | 0 a 0,30 (solo si hay que crear un archivo) | ~1,80 |
| Cambio chico (mover un botón, un texto) | 0 | ~0,30 a 0,50 | ~2,30 |
| Arreglar un error | 0 | ~0,50 a 1 | ~3 a 5 |
| Foto | 0 + generador 0,02 a 0,15 | ~0,10 + generador | ~0,40 + generador |
| Video de 30 s | 0 + generador 3 a 15 | ~0,20 + generador | ~0,80 + generador |
| Función grande del Hub (pantalla + Apps Script + hoja) | 0 | ~2 a 3 | ~10 |
| Web app nueva | 0 | ~6 a 8 | ~20 a 30 |

«Todo con tokens» usa Opus para lo complejo; con Sonnet en todo bajaría a más o menos 40 %, con más riesgo de errores.

## Un mes como los de ahora (supuesto)
60 búsquedas, 20 reportes, 40 cambios chicos, 15 errores, 10 fotos, 3 videos, 6 funciones grandes y 1 web app.

| Modo | Tokens al mes | Cuota del plan | Riesgo |
|---|---|---|---|
| Todo en Claude Code | US$0 | la más alta | se frena si el plan se llena (pasó el 5-dic) |
| Piensa en Claude Code, ejecuta con tokens | ~US$55 | más o menos la mitad | cabe en el tope de US$100 |
| Todo con tokens | ~US$310 | nada | pasa el tope de US$100 a mitad de mes |

Los generadores de imagen y video (~US$25 ese mes) van aparte y son iguales en los tres.

## Lo que queda por medir
- El costo real de cada pedido por la API (ya se guarda en el reporte de cada corrida).
- Cuánto baja la cuota semanal del plan con el modo de fábrica.
- Si los créditos mensuales de API del plan Ultra cubren la parte de tokens (en la consola de Anthropic, Billing).
