# Spec: navegador-de-la-casa
**Problema.** Juan quiere un cerebro en casa: Magnitude (un navegador que mira con visión) en una computadora de la casa, usado
desde la app de Alma. La computadora todavía no existe; será una Mac. Hoy la Mac de IA local sabe correr tareas de escritorio
(Freefall) y consultas de texto (Ollama), pero nadie puede abrir una página y mirarla por Juan.
**Solución.** Un modo «navegar» en la cola del Puente de escritorio, que la Mac corre con Magnitude, pedido escribiéndole a Alma.
Decisión 210 (docs/decisiones/210-navegador-de-la-casa.md).

1. Como administrador principal, le escribo a Alma en la app «pídele a la Mac de la casa que mire el horario en tal sitio» y me
   contesta en la misma conversación en unos minutos, con lo que vio.
2. Como administrador principal, si la Mac está dormida o apagada, Alma me lo dice al momento y usa la búsqueda de siempre.
3. Como administrador principal, si la Mac no termina, Alma me lo dice una vez; nunca me quedo sin respuesta.
4. Como alguien del equipo, no puedo pedirle nada a la Mac de la casa.
5. Como Juan, sé que el navegador de la casa solo mira: no llena formularios, no compra, no envía y no toca la red de la casa.
6. Como quien instala la Mac, corro `bash instalar.sh --con 91` después del 90 y enciendo `NAVEGADOR_CASA`.

## Árbol (tinta y niebla)
- Computadora → **tinta**: una Mac (Juan, 25-dic-2026). Todavía no existe: todo nace apagado y listo para el kit.
- Desde dónde se pide → elegí: el chat de Alma (app y Hub), sin pantalla nueva en la app; la app ya habla con el agente.
- Qué puede hacer → elegí: solo mirar (GET o HEAD a internet público). Más que eso espera el sí de Juan.
- Qué modelo ve → elegí: qwen2.5vl:7b en Ollama (gratis por uso, Apache 2.0). Cambiarlo es un dato de `paquetes.json`.
- Puerta → elegí: la cola del Puente de escritorio (085) con un modo más, no una cola nueva.

## Tareas (una rebanada: Hub + Mac + revisión)
- T1 · Cola: modo «navegar» en `escritorio.js` (solo mira, dirección https, a quién contestar).
- T2 · Hub: `navegadorcasa.js` (herramienta, respuesta a la conversación, revisión de cada minuto), `navegar_en_casa` en el agente, `NAVEGADOR_CASA` en Ajustes.
- T3 · Mac: pack 91 (Node, Magnitude fijado, Chromium, modelo), `navegador/alma-navegador.mjs` y `regla.mjs`, y el puente que corre «navegar».
- T4 · Revisión: parte 7 de `.github/mac-ia-local.js`. Decisión 210, glosario y README del kit.
