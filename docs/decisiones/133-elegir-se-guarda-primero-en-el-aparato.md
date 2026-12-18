# 133 · Elegir en una prueba es instantáneo: se guarda primero en el aparato y nunca se pierde
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: «esa elección nunca la perdemos») · Claude (técnica: cómo)

## Contexto
Juan, 18-dic-2026: «En las pruebas se está tardando mucho en guardarse una opción… al momento de seleccionar ya quisiera
salir de esa pantalla… el botón de regresar se empieza a iluminar… ¿Y qué pasa si estaba guardando? No importa porque se
queda guardando en el background. Si no pudo guardar… seguimos intentando y se queda guardado en el dispositivo. Esa
elección nunca la perdemos».

Lo que pasaba: «Elegir» (confirmar en js/sa-prueba.js) apagaba el botón, decía «Guardando…» y solo marcaba la elección
cuando el Hub respondía (de 2 a 5 s; sin red, hasta 25 s y luego «No se guardó»). Salir antes la perdía.

## Decisión
1. **La elección se marca en el acto** y sale por la **cola sin pérdidas** (`ALMA.cola`, js/alma-client.js): se guarda
   primero en el aparato (localStorage `alma-cola-envios`, el mismo origen en el navegador y en la app) y se borra de ahí
   solo cuando el Hub dice ok. Reintenta sola (2 s, 8 s, 30 s, 1 min y luego cada 5 min, sin tope si es la red) y se vacía
   en cualquier página de Alma que cargue alma-client.js: al cargar, al volver la red y al volver a la app. El envío va con
   keepalive: termina de salir aunque se cierre la página.
2. **El Hub no guarda dos veces lo mismo**: cada elección lleva su `cid`; `pruebaElegir_` (y `pvNotaGuardar_` en un
   prototipo solo) lo mira antes y dentro del candado.
3. **La misma pregunta se queda con lo último**: elegir B y deshacer antes de que salga manda solo lo último, en orden.
4. **Atrás invita a volver**: con todas las preguntas elegidas se ilumina en coral con un pulso suave (quieto con «reducir
   movimiento»). Se puede salir en cualquier momento.
5. Si el Hub la rechaza de verdad 5 veces (no la red: p. ej. la prueba ya no existe), la cola la suelta y la prueba lo dice.

## Por qué
Esperar al Hub para pintar un toque hace sentir la app lenta y pierde la elección si la red falla. Guardar primero en el
aparato con un id que el Hub reconoce permite reintentar sin miedo a duplicar.

## Lo que no se toca
- No vuelvas a esperar la respuesta del Hub en `confirmar()` (lo revisa `.github/elegir-instantaneo.js`).
- No metas en la cola (`COLA_SI`) una acción que el Hub no sepa repetir sin duplicar (un mensaje, un pago).
- No quites el `cid` de la elección ni su revisión dentro del candado.

## Dónde vive
- `js/alma-client.js` (colaMandar, colaAgenda, colaFallo, ALMA.cola)
- `js/sa-prueba.js` (confirmar, elegirGuardar, enCola, invitarVolver; el pulso de Atrás en su CSS)
- `apps-script/pruebaguiada.js` (pruebaElegir_) · `apps-script/pruebahistorial.js` (pvElegir_, pvNotaGuardar_)
- `.github/elegir-instantaneo.js` (estandares) · `.github/elegir-sin-red-navegador.js` (bots)
