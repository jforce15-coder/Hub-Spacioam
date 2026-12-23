# 177 · El Coordinador de Los 4 piensa en Claude Code; si no puede, ese turno sigue por la API
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué: opción B, 20-dic-2026) · Claude (técnica: cómo)

## Contexto
Juan, 18-dic-2026: «los 4 fantásticos deberían de usar Claude Code para procesar». Hasta hoy Los 4 piensan dentro del Hub por la
API, pagando por uso (cuatrolanzar.js, turnos de hasta 4 llamadas cada minuto). Una sesión de Claude Code tarda 1 a 2 min en
arrancar y gasta del límite semanal del plan, así que no sirve para cada turno chico. Claudio le dio tres opciones y Juan eligió
la **B · Solo el Coordinador piensa en Claude Code** (20-dic-2026). El mismo día pidió que siempre haya con qué procesar: si
Claude Code no puede, la API. Regla fija de Juan (23-dic-2026): el proceso es siempre el mismo; el cerebro solo se cambia.

## Decisión
1. **Solo el turno del Coordinador** va a una sesión de la rutina del plan (`cuatroCoordTurno_`, apps-script/cuatrocoord.js).
   Buscador, Navegador y Revisor siguen por la API.
2. **El mismo proceso**: la sesión recibe el mismo encargo, sistema y herramientas que la API (`cuatroLPreparar_`) y cada
   herramienta vuelve al Hub (`{mejora:1, action:'cuatro_usar'}`) y pasa por `cuatroLUsar_`: bandera, topes, foco, lo
   prohibido, la Agencia y los mensajes con el sí de Juan, igual que antes. Cómo trabaja la sesión: `claudio/puertas/pedido.md`.
3. **Respaldo, nunca se queda sin hacer**: sin «empecé» en 10 min, disparo fallido, «fallo» de la sesión o 20 min callada a medio
   turno → ese mismo turno sigue por la API (con su nota de despertar) y el Coordinador piensa por la API 3 h. Juan recibe un
   avance `cuatro_cerebro`, uno por episodio. Con el plan de Claudio lleno (`claudioPlanLleno_`) ni se intenta.
4. **Interruptor** en Ajustes › Los 4 Fantásticos (solo el principal): «En Claude Code» (de fábrica) o «Por la API».
5. **Una sola llamada a la rutina**: `claudioRutinaLanzar_` (paraclaude.js), la misma de Claudio.
6. **Lo de afuera nunca entra a Claude Code** (revisor-seguridad, 23-dic-2026): la sesión tiene shell, red y git. Solo van ahí
   los turnos con palabras de Juan (el plan desde su objetivo). Un turno que trae `<datos_web>`, lo que entregó el equipo, un
   despertar o el contexto que Alma trajo (`cuatroCcLimpio_`) lo piensa la API, que solo tiene las herramientas de Los 4.
7. **Llave de un solo turno** (id «c4…»): el Hub guarda su huella; con el turno cerrado, otro pedido o pasados 12 usos, se niega.

## Por qué
Pensar el plan es lo que más contexto pide y el plan de Juan ya está pagado; repartir y buscar son turnos cortos que la API hace
rápido y barato; y leer lo de afuera con solo las herramientas de Los 4 es más seguro. El respaldo de 10 min es el que Juan aprobó al elegir la B.

## Lo que no se toca
- No mandes a Claude Code los turnos de Buscador, Navegador o Revisor sin que Juan cambie su elección.
- No mandes a Claude Code un turno con datos de afuera (`cuatroCcLimpio_`): un texto con órdenes escondidas tendría shell y red.
- No le quites a la sesión el paso por `cuatroLUsar_`: es lo que mantiene los topes, el foco y el sí de Juan a los mensajes.
- No quites el respaldo por la API ni el aviso: sin ellos, un plan lleno vuelve a dejar a Los 4 parados.
- No llames a `/routines/…/fire` fuera de `claudioRutinaLanzar_` (lo revisa .github/cuatro-coord.js).

## Lo que sigue
Juan pidió también un tercer cerebro (IA local, ChatGPT o Gemini) cuando ni Claude Code ni la API puedan. Hoy el Hub no tiene llave
de OpenAI ni de Gemini, y la IA local en la nube (Decisión 120) solo escribe para canales internos creativos y no usa herramientas.

## Dónde vive
- `apps-script/cuatrocoord.js` · `apps-script/cuatrolanzar.js` (cuatroLPreparar_, el tic) · `apps-script/paraclaude.js` (claudioRutinaLanzar_)
- `apps-script/Código.js` (rutas «c4…») · `apps-script/cuatro.js` (cuatroApi_: cerebro) · `apps-script/avisotexto.js` · `apps-script/mensajes.js`
- `alma/inicio.html` (Ajustes › Los 4 Fantásticos) · `.github/cuatro-coord.js` · la puerta de la sesión: claudio/puertas/pedido.md
