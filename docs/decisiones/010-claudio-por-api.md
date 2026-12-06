# 010 · Los pedidos de Alma a Claudio van siempre por la API, con tope de US$100 al mes
**Estado:** reemplazada por 011
**Fecha:** 6-dic-2026 · **Quién decidió:** Juan

## Contexto
Un pedido de Alma a Claudio disparaba la rutina de Claude Code, que gasta del plan de Juan, el mismo que usan sus
sesiones de Claude Code, los agentes y las guardias. El 5-dic-2026, cerca de las 4 p. m. (Guatemala), el plan llegó a su
límite semanal: la rutina moría a los segundos con «límite de uso alcanzado», el Hub seguía diciendo «quedó pedido» y seis
pedidos (el botón de Archivos, los Kindle en la versión 21, entre otros) se quedaron sin hacer sin que nadie se enterara.
Juan (6-dic-2026): «B (siempre por API). La idea es que Alma pueda trabajar de forma independiente, sin necesidad de
depender de Claude Code… pongámosle $100 de límite de uso por precaución».

## Decisión
- El Hub guarda el pedido y lanza el workflow «Claudio» (GitHub Actions) solo con su id; el workflow trae el pedido con la
  llave compartida y corre Claude Code con la llave de la API de Anthropic (se paga por uso, sin límite semanal).
- Tope de US$100 al mes, llevado por el Hub: cada pedido aparta US$3 al salir y, al terminar, el workflow reporta lo que
  costó de verdad. Con el tope lleno no sale nada y Alma lo dice.
- Si el workflow falla, el Hub responde «No se pudo» con el motivo en el chat de Juan: nunca silencio.
- Lo sencillo corre con Sonnet y lo complejo con Opus.

## Por qué
Alma no puede depender del plan de una persona: cuando se acaba, todo se frena en silencio. La API no tiene límite
semanal; el tope en dinero protege contra un gasto que se dispare. El plan Ultra de Juan trae créditos mensuales de API que
la API sí puede usar (Claude Code interactivo no).

## Lo que no se toca
- No vuelvas a mandar los pedidos de Alma a la rutina del plan como camino normal: queda solo como respaldo manual con la
  propiedad CLAUDIO_POR_API=no.
- No mandes el pedido completo en el repository_dispatch ni lo imprimas en el workflow: el repo es público y el pedido
  trae la llave de un solo uso y las palabras de Juan.
- No quites el aviso de fallo ni el reporte de costo: son los que impiden el silencio y el gasto sin tope.

## Dónde vive
- `apps-script/claudioapi.js`
- `apps-script/paraclaude.js`
- `.github/workflows/claudio.yml`
- `.github/claudio/claudio.py`
