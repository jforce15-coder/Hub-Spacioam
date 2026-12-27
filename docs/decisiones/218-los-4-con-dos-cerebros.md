# 218 · Los 4 piensan con dos cerebros: Claude Code y la API
**Estado:** vigente
**Fecha:** 26-dic-2026 · **Quién decidió:** Juan (qué: que Los 4 trabajen también con Claude Code, y que no sean lentos) · Claude (técnica: cómo)
**Se apoya en:** la 129 (cadena de respaldo de Claudio), la 149 (un solo Claudio) y la 217 (la página primero).

## Contexto
Juan, 26-dic-2026: «los 4 no están haciendo nada… deberíamos conectar el cerebro de Claude Code para que puedan trabajar». Los 4 pensaban
solo por la API: sin créditos, se quedaban parados. El 20-dic había elegido que el Coordinador pensara en Claude Code, en la rutina de
Claudio y con una sesión nueva por turno; eso nunca se unió. Dos cosas lo frenaban: la rutina de Claudio tiene git y red, así que
nada de afuera podía entrar, y Juan se queja de la lentitud.

**Lo medido** (una muestra: una sesión de prueba del 30-nov, no una rutina): de crearla a su primer comando, unos 7,3 s; ya despierta, de 1 a 1,5 s por
vuelta. La API empieza en el acto.

## Decisión
1. **Una rutina propia de Los 4**, sin repositorios ni conectores y con la red cerrada a **su puerta** (`docs/infra/rutina-los-4.md`): un
   Worker propio (`los4-puerta`) que solo pasa a este Hub, a una dirección fija, los tres pedidos `cuatro_*`. Los sitios de Google no van en esa red: ahí publica cualquiera.
   Su llave nunca cae en la de Claudio, y su límite no frena a Claudio. **Sin la puerta, la llave y el ID en Ajustes › Llaves, todo va por
   la API**, y si se quita uno la sesión abierta se cierra.
2. **Los cuatro piensan ahí**, con el mismo encargo, sistema y herramientas que por la API (`cuatroLPreparar_`). Cada herramienta vuelve al Hub y pasa
   por `cuatroLUsar_`: bandera, topes, foco, lo prohibido y el sí de Juan.
3. **El primer turno, por la API, siempre.** Después se abre una sola sesión por pedido, que queda despierta preguntando qué sigue.
4. **Lo que Juan mira no se vuelve lento** (`cuatroCcVa_`). Con la app abierta todo va por la API hasta tener 5 medidas de cada una y que la sesión no
   tarde más. Con la app cerrada, la sesión toma los turnos y ahí se mide (`CUATRO_CC_MIDE`).
5. **Un turno, un solo cerebro**, bajo el candado. Si la sesión se calla 90 s (el Buscador, 4 min) o no toma el turno en 7 s, lo hace la API. Si la API no
   contesta, lo toma la sesión. En los dos sentidos pasan la nota de despertar y los pasos ya hechos (`ya_hiciste`): nada se repite.
   Con una herramienta corriendo nadie más toma ese turno hasta que termine (tope de 7 min, más que una ejecución de Apps Script). Cada uso lleva su
   número (`u`): repetido, vuelve lo guardado y no se hace otra vez.
6. **Si no arranca en 3 min o el disparo falla**, 3 h por la API y un aviso (`cuatro_cerebro`), uno por episodio.
7. **Lo privado va solo por la API** (`ped.privado`, `cuatroLSoloApi_`): lo que Alma sacó del correo, la Ficha de mis datos, huéspedes y Hospitable, y toda
   página de la pestaña o el Safari de Juan. Un pedido nace privado; deja de serlo solo si su objetivo lo dijo Juan con sus palabras y no trae un dato de una persona. El
   que sigue a otro en la esfera hereda su marca. El Buscador, con la web pública, sí puede ir a la sesión. La marca se pone antes que el dato y dura todo el pedido; si llega a la mitad, la sesión se cierra sin recibirlo. Ante la duda, privado.
   **Límite conocido:** un nombre o una dirección sueltos que diga Juan en su pedido no se detectan como dato de una persona.
8. **La llave es de una sesión y de un pedido**, vence a los 90 min y el Hub guarda solo su huella. Solo abre las herramientas del turno abierto, 12 pasos por turno.

## Por qué
La sesión lee páginas ajenas y tiene consola, así que una página puede intentar darle órdenes. No basta con pedirle que no haga caso: se limita lo que ve
(nada privado, ni repositorio, ni conectores; solo su llave, que abre un turno y vence) y a dónde llega (solo su puerta). Son dos barreras porque ninguna es perfecta: el Hub no
puede comprobar cómo quedó la red de esa rutina, por eso la guía trae una prueba, y lo que ve queda en su historial de claude.ai. Una sesión nueva por turno costaría el arranque cada vez; despierta, no.

## Lo que no se toca
- No mandes un turno de Los 4 a la rutina de Claudio: tiene git, red y los repos.
- No le des a la rutina de Los 4 repositorios, conectores ni más red que su puerta, tampoco `script.google.com`.
- No pongas las llaves mientras la puerta no esté publicada, ni le quites la marca `privado` a un pedido.
- No dejes que la puerta reciba la dirección del Hub desde afuera ni pase otra acción.
- No le quites a la sesión el paso por `cuatroLUsar_` ni dejes que un `n` viejo use una herramienta.
- No mandes el primer turno a la sesión, ni los de la pantalla sin haber medido.
- No llames a `/routines/…/fire` fuera de `claudioRutinaLanzar_`.

## Dónde vive
- `infra/cloudflare/los4-puerta.js` · `apps-script/sesiones.js` (la entrada de Juan marca el pedido)
- `apps-script/cuatrocerebro.js` · `apps-script/cuatrolanzar.js` (cuatroLPreparar_, cuatroLCambia_, cuatroLSoloApi_, el tic) · `apps-script/paraclaude.js` (claudioRutinaLanzar_)
- `apps-script/llaves.js` · `apps-script/Código.js` (rutas «c4…») · `apps-script/cuatro.js` (cuatroApi_: cerebro) · `apps-script/avisotexto.js` · `apps-script/mensajes.js`
- `.github/cuatro-cerebro.js` · lo que Juan crea y sus instrucciones: docs/infra/rutina-los-4.md
