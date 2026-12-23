# El contexto que aprende

## Problema
A Juan le llegó la decisión de una promesa («confirmar con el equipo el cambio de huéspedes y avisar si hay cargo
adicional») sin lo que hacía falta para decidir. No traía qué pidió el huésped, qué le prometimos, la regla que aplica ni si
era viable (cuántos son, cuántos serían, la capacidad, el cargo). Cuando le falta algo, Juan quiere decirlo una vez y que
desde ahí ese tipo de decisión lo traiga siempre. Además, en esa tarjeta el scroll se atoraba y el pie con A · B · C tapaba
el texto.

## Solución
- Una pieza única, `promContextoCompleto_`, completa toda decisión de promesa: lo que pidió (y el fragmento exacto), lo que
  prometimos, la regla citada, ¿es viable? con los números de Hospitable y la recomendada con su porqué.
- «Lo que siempre debe traer»: una lista por tipo de decisión. «Me falta X» la hace crecer y «ya no me traigas X» la achica.
- Escalón 1 en decisionContexto_ y pendCrear_; escalón 2 con una regla y dos pruebas.
- Un solo scroll en la tarjeta de decisión.

## Historias de usuario
1. Como administrador, cuando me llega una promesa, veo qué pidió el huésped con sus palabras.
2. Como administrador, veo qué le prometimos y la regla de la casa que aplica, o que no hay regla escrita.
3. Como administrador, ante un huésped adicional, veo cuántos son, cuántos serían, la capacidad, el cargo y cuánto sumaría.
4. Como administrador, la recomendada me dice su porqué con esos números.
5. Como administrador, respondo «me falta X» y me llega la misma decisión con X. Desde ahí, las de ese tipo lo traen.
6. Como administrador, veo «Lo que siempre reviso» en la tarjeta y quito lo que no quiero.
7. Como administrador, desplazo la tarjeta en el iPhone y el iPad sin que se atore ni que un cuadro tape el texto.

## Niebla
- Cómo se presenta (A · B · C): prueba «Contexto de la decisión» en Pruebas. Construida A (la recomendada), detrás de PV_FORMA.

## Tareas (una rama, un PR)
- T1 contextoaprende.js + decisionContexto_ + pendCrear_ + pendResponder_ + las dos subidas de promesas.
- T2 Tarjeta: pvCompleto, pvSiempre y PV_FORMA en js/sa-nav.js.
- T3 Un solo scroll: el pie en el flujo, la tarjeta sin vidrio, overscroll-behavior y el touchmove pasivo.
- T4 Pruebas (.github/contexto-aprende.js, .github/decision-un-scroll.js), regla, Decisión 095 y glosario.
