# 011 · Claudio piensa en Claude Code y ejecuta con tokens; tres modos en Ajustes
**Estado:** vigente
**Fecha:** 6-dic-2026 · **Quién decidió:** Juan

## Contexto
Reemplaza a la 010. El análisis de costos por tipo de pedido está en docs/specs/claudio-modos.md.
La decisión 010 mandaba todo pedido de Alma a la API (tokens), con tope de US$100 al mes. Juan lo corrigió el mismo día:
«si lo ponemos solo con tokens… nos vamos a acabar todo… todas las funciones de orquestar, organizar, leer, procesar la
información antes de empezar a ejecutar… debe quedar dentro de Claude Code. Y todo el tema de que salga… con tokens…
en la configuración: quiero que todo esté en Claude Code, o solo orquestación en Claude Code, o todo con tokens. Por
defecto… orquestación con Claude Code y tokens para la ejecución… hoy todavía Claude Code y automáticamente el día de
mañana orquestación Claude Code y todas las ejecuciones con tokens».

## Decisión
- Tres modos, en Ajustes → Gasto de Alma (solo el principal), en el robot (`claudio_modo`) o en la propiedad CLAUDIO_MODO:
  - `claude_code`: todo en la rutina del plan (como antes de 010).
  - `hibrido`: la rutina del plan lee, investiga y arma un plan preciso; no programa. Le pasa el plan al Hub
    (`{mejora:1, action:'ejecutar'}` con la llave del pedido) y el workflow «Claudio» lo ejecuta por la API, con Sonnet
    salvo que el plan pida complejo.
  - `tokens`: todo por la API (lo que era 010).
- De fábrica: `claude_code` hasta el 6-dic-2026 y `hibrido` desde el 7-dic-2026 (Guatemala), solo, sin que nadie lo cambie.
  Lo que Juan elija gana sobre el de fábrica.
- El tope del mes (US$500 desde el 22-dic-2026, Juan; se cambia en Ajustes → Gasto de Alma) cuenta solo lo que pasa por la API. Con el tope lleno, el pedido lo hace completo
  la rutina del plan (Decisión 129, cadena de respaldo).
- Respaldo con tokens (Juan, 6-dic-2026, opción A): si el plan está lleno, el pedido sale por la API completo, dentro del
  tope, y la respuesta lo dice. La rutina avisa «empecé» (action 'empece'); sin esa señal, ni plan ni respuesta en 12 min,
  se da por caída, sale con tokens y el plan queda «lleno» 3 h (lo que llegue va directo a tokens). Si el disparo falla
  de entrada, sale con tokens en el acto.

## Por qué
Pensar es lo que más tokens gasta (leer el repo, los docs, el historial); en el plan ya está pagado. Ejecutar un plan
preciso es corto y Sonnet lo hace bien y barato. Así Alma no se frena del todo cuando el plan se llena, y el gasto por
tokens queda chico.

## Lo que no se toca
- No vuelvas a mandar todo a la API como camino normal: el de fábrica es `hibrido`.
- No mandes el pedido ni el plan en el repository_dispatch ni los imprimas en el workflow: el repo es público.
- La llave del pedido se revisa en `ejecutar` sin gastarla: la usa la ejecución para responderle a Alma una sola vez.
- No quites el aviso de fallo ni el reporte de costo.
- No quites el «empecé» de la rutina ni la revisión de cada minuto: sin ellos, un plan lleno vuelve a callar los pedidos.
- En `hibrido`, un pedido de una app cuyo repo no está en `CLAUDIO_GH_TOKEN` (hoy: todo menos Hub-Spacioam y alma-app) no va en «orquestar»: la rutina lo hace completo (`claudioFueraDelToken_` en `apps-script/paraclaude.js`). Sin esto, la ejecución por API choca con 403 y el pedido da vueltas (Mi, 14-dic-2026).

## Dónde vive
- `apps-script/claudioapi.js`
- `apps-script/paraclaude.js`
- `.github/workflows/claudio.yml`
- `.github/claudio/claudio.py`
