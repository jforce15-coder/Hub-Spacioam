# Cerebro propio de Alma: razonar, buscar y contestar completo sin depender solo de Claude

Pedido de Alma: pc1797765063208 · issue #1980 · Kit: construir · Prioridad: alta (Juan: «que quede como prioridad»).

## Problema
Juan, 20-dic-2026: «Alma hoy está sirviendo como una mensajera… nuestras respuestas como asistente están quedando muy
escuetas para búsquedas simples y todo lo que no implique desarrollo. Si el usuario necesita información, deberíamos ser
capaces de razonar, buscar en internet y darle respuestas como un LLM básico. Para esto necesitamos que Alma tenga su
propio cerebro local en la nube de backup con un sistema de un LLM gratuito… instalado en todos los dispositivos y en la nube.»

Son dos problemas distintos:
1. **Respuestas escuetas.** Alma ya tenía búsqueda web (`web_search` en `agHerramientas_`), pero nada le decía cuándo usarla
   ni cuánto contestar: ante «¿qué es…?» salía una línea.
2. **Un solo cerebro.** Todo lo que Alma piensa sale de Claude (Escalera de la IA, `apps-script/ia.js`: Claude directo →
   el mismo Claude por Google Cloud → modo mínimo que guarda el pedido). Cuando la cuenta llega a su límite, Alma no piensa.

## Lo que ya existe (hechos)
- **Escalera de la IA** (ia.js): el peldaño local estaba escrito como «más adelante».
- **IA local en la nube** (Decisión 120): la máquina `ia-local` (L4 spot) ya trae Ollama con Qwen3 4B, apagada sin trabajo,
  con tope duro de US$30 al mes. Hoy solo escribe para trabajo interno creativo (`NUBE_CANALES_INTERNOS_`).
- **iPhone y iPad**: el cerebro del teléfono va en alma-app (PR 466: medir el modelo de Apple; PR 467: Alma sin internet).
  Es para apoyar a la persona sin señal; no manda mensajes hacia afuera.
- **Mac mini**: kit listo (Decisión 085), pack 90 con Ollama cuando llegue la Mac.

## Solución
Una sola copia del proceso: mismos pasos, reglas y revisiones; lo único que cambia es el cerebro que contesta.

## Historias de usuario
1. Como administrador, pregunto algo para saber (qué es, cómo funciona, compara, recomiéndame, investiga) y Alma razona,
   busca si el dato cambia y me contesta completo, con sus fuentes. Por voz, corto y me ofrece el detalle por escrito.
2. Como administrador, si Claude no responde (caído, sin saldo o en su límite), Alma sigue pensando con su cerebro propio
   en la nube, con las mismas reglas, en vez de solo guardar el pedido.
3. Como administrador, el cerebro propio también puede buscar en internet, sin una llave de pago.
4. Como administrador, sin señal, mi iPhone me ayuda con lo básico y guarda mis pedidos (alma-app).
5. Como administrador, veo qué cerebro contestó cada vez y cuánto costó.

## Tickets (rebanadas verticales)
| # | Ticket | Toca | Estado |
|---|--------|------|--------|
| T1 | **Respuestas que investigan** (historia 1): `investiga.js` detecta la pregunta de información y suma su regla al turno; revisión `.github/investiga.js` | Hub (agente.js) | este PR |
| T2 | **Peldaño 3 · cerebro propio en la nube** (historias 2 y 5): `iaMensajes_` pasa el MISMO cuerpo (prompt y herramientas propias) a Ollama en `ia-local` por el puente, traduciendo mensajes y herramientas; solo Qwen (nunca `alma-creativo`); el resultado vuelve por la cola de siempre. Requiere una decisión que amplíe la 120 (hoy solo canales internos) | Hub (ia.js, nubeia.js) + puente | espera la respuesta de Juan sobre cuándo está prendida |
| T3 | **Búsqueda web del cerebro propio** (historia 3): SearXNG dentro de `ia-local`, solo en 127.0.0.1 como Ollama, expuesto al modelo como la herramienta `web_search` | instalar/nube-ia-local (pack nuevo, fijado) | después de T2 |
| T4 | **iPhone y iPad** (historia 4) | alma-app PR 466 y 467 | en curso en la sesión |
| T5 | **Mac mini** | instalar/mac-ia-local pack 90 | cuando llegue la Mac |

## Niebla (lo que decide Juan)
- **Cuándo está prendida la nube** (cambia lo que paga): A) se prende solo cuando Claude falla; entra en el tope de US$30 y
  la primera respuesta tarda unos minutos (recomendada). B) prendida de 7 a 19 h: ~US$118 al mes. C) prendida siempre: ~US$226 al mes.
  (US$0,30 la hora spot + US$10 de discos; spot puede apagarse si Google la reclama.)

## Tinta
- Gemini no entra (Juan, 3-dic-2026). El modelo de pocas negativas nunca contesta afuera (Decisión 120, punto 10).
- No se sube `NUBE_TOPE_MAX_` por código.
