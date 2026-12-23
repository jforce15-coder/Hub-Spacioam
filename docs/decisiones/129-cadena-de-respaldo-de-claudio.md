# 129 · Cadena de respaldo de Claudio: una sola función decide dónde corre cada pedido
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: «siempre tenemos que ser capaces de ejecutar») · Claude (técnica: cómo)

## Contexto
Juan, 18-dic-2026: «Hay cosas que creo que Claudio no ejecutó porque ya no nos daba espacio Google… Quiero que tengamos un
backup: si no es con Google ejecutamos con local, si no es local con el celular… que Google no limite nuestro progreso».

Los hechos del 11 al 18-dic (specs/2026-12-18-cadena-respaldo-claudio/analisis.md): Google **no** cortó (su último corte del
cupo de llamadas fue el 18-nov). Lo que paró a Claudio:
- **El tope del mes de la API** (US$150 en diciembre) quedó en US$154,8: US$139,8 cobrados más **5 reservas de US$3** de
  pedidos del 10 al 13-dic que nunca se soltaron. Sus workflows sí terminaron (costaron US$0,93 a 1,62), pero el reporte de
  costo chocó con el candado ocupado del Hub, el Hub respondió sin `ok` y nadie lo volvió a intentar.
- Con el tope «lleno», **4 pedidos con su plan listo** (16, 17 ×2 y 18-dic) respondieron «No se pudo», y la **cola de sesión**
  (Decisión 098) no disparó, aunque la rutina de Claude Code (el plan de Juan, ya pagado) estaba libre.
- Otros 4 «No se pudo» (12 a 15-dic) fueron por permiso de escritura en los repos de Grow y Mi (ya resuelto en la 011).

## Decisión
1. **Una sola función**, `claudioDonde_` (apps-script/claudiodonde.js), decide el nivel de cada pedido; nadie más lo elige
   (lo revisa `.github/claudio-respaldo.js`). Los niveles: **plan** (la rutina de Claude Code: orquesta o lo hace completo) ·
   **api** (el workflow «Claudio» en GitHub Actions, dentro del tope) · **github** (Google no deja salir al Hub: el workflow
   «Respaldo de Claudio» pregunta cada 20 min y lanza él mismo) · **espera** (ni el plan ni la API pueden: queda guardado,
   sale solo y Juan recibe un aviso que pide algo, una vez al día).
2. **El tope lleno ya no deja nada en «No se pudo»**: el pedido lo hace completo la rutina del plan; un plan ya armado se
   le devuelve a la misma rutina para que lo ejecute ella (`ejecutalo_tu`). La cola de sesión le pregunta a la misma función.
   Lo mismo si la rutina no dio señal en 12 min y el tope está lleno: el pedido vuelve a la espera (`paraClaudeAEspera_`), no
   queda en «fallo». La espera dura hasta 10 días (`PC_REINTENTO_H_`), porque el límite del plan es semanal. Del 18 al 22-dic
   60 pedidos quedaron en «fallo» por esto; el robot `para_claude_relanzar` los devuelve a la espera por sus ids.
   Tras el plan lleno sale un solo pedido de prueba (`claudioPlanEnDuda_`); con su «empecé» vuelve la tanda de 3. Al reenviar
   vuelve también la parte privada del Registro (`paraClaudePrivado_`), solo en la instrucción.
   **El límite de uso de la cuenta de Claude** (22-dic-2026: la API respondió 400 hasta el 1-ene) es otro que el tope del Hub: mientras
   dura la API no cuenta como libre. Cada llave tiene su marca (`IA_LIMITE`, el Hub; `CLAUDIO_LIMITE`, Claudio), porque no se sabe si
   comparten límite; con el plan lleno sale un solo pedido de prueba cada 3 h, y un pedido que lo encontró a medias vuelve a la espera,
   no a «fallo» (claudio.py manda `limite` con la fecha en que vuelve).
3. **Reservas con su hora**: una reserva de más de 3 h (el workflow dura 2 h como mucho) se cobra como estimado (los US$3
   apartados, lo más que pudo costar) y deja de contar como «corriendo»; si el costo real llega tarde, lo reemplaza. Las de
   antes (solo el número) se miden por la hora del pedido, a las 48 h. El workflow reintenta el costo y el fallo 6 veces.
4. **Respaldo de GitHub** (`.github/workflows/claudio-respaldo.yml`): la pregunta entra al Hub por doPost (no gasta el cupo
   de llamadas de Google). Toma un pedido «pendiente» sin sesión ni llave si Google está sin cupo o si lleva 1 h sin salir,
   dentro del candado, lo marca «con Claude» con una llave nueva de un solo uso y aparta su reserva **antes** de devolver el
   id: nada sale dos veces. Por GitHub solo viaja el id.
5. **La isla** (Decisión 117): cambiar de nivel es avance (`claudio_nivel`, en `MENSAJE_PROGRESO_`); quedar en espera pide
   algo (`claudio_espera`, en `MENSAJE_ACCION_`).
6. Las reglas de Claudio (nada a terceros ni pagos sin el sí de Juan) viajan dentro del pedido igual en cada nivel.

## Por qué
El plan de Claude Code ya está pagado; la API cuesta por uso y tiene tope. Si uno se llena, el otro sigue: no se gasta más
de lo que ya cubren los planes. Una sola función evita que cada camino (pedido, plan armado, cola, respaldo) decida distinto,
que es lo que dejó a la cola de sesión parada con el plan libre.

## Lo que no se toca
- No elijas el nivel fuera de `claudioDonde_` (la revisión lo busca).
- No subas el tope por código para «destrabar»: el tope es de Juan y lo escribe él en Ajustes → Gasto de Alma (`claudioTopeFijar_`, solo con
  su sesión; gana sobre `CLAUDIO_API_TOPE_MES_`). El límite de su cuenta de Claude es otro. Con el tope lleno, la cadena pasa al plan.
- No le quites la hora a las reservas ni la marca «con Claude» + llave dentro del candado en `claudioTrabados_`: sin eso un
  pedido sale dos veces o el tope se vuelve a llenar con reservas muertas.
- No mandes el pedido por el workflow de respaldo: solo el id (repo público).
- No vuelvas a responder «No se pudo · dímelo otra vez» cuando falla el lanzamiento del respaldo (GitHub 500, sin respuesta): el pedido
  vuelve a la lista y el reintento de cada hora lo saca solo (`claudioRespaldoUno_`; Juan, 19-dic-2026, #1968: «no deberíamos de quedarnos parados»).
- Lo que sigue (IA local en la nube, el agente en el teléfono) está en specs/2026-12-18-cadena-respaldo-claudio/tareas.md.

## Dónde vive
- `apps-script/claudiodonde.js` (claudioDonde_, claudioDondeEstado_, claudioReservasViejas_, claudioNivelAvisar_, claudioTrabados_)
- `apps-script/claudioapi.js` (reservas con hora, costo tarde, ejecutar con el tope lleno, ruta «trabados»)
- `apps-script/paraclaude.js` (paraClaudeDisparar_ pregunta el nivel; paraClaudeArmarFila_; el reintento no gasta intentos en espera)
- `apps-script/colasesion.js` · `apps-script/avisotexto.js` · `apps-script/mensajes.js`
- `.github/workflows/claudio-respaldo.yml` · `.github/claudio/claudio.py` · `.github/claudio-respaldo.js`
