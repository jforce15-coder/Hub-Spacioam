# 020 · La vara pone un puntaje de 0 a 100 con pesos; si queda muy cerrada y una cuesta mucho más, se pregunta A o B
**Estado:** vigente
**Fecha:** 8-dic-2026 · **Quién decidió:** Juan (los pesos y los umbrales los dejó a Claude: «Tú determinas los pesos… tú determinas el %»)

## Contexto
La Decisión 016 comparaba en orden (eficacia, luego calidad, luego eficiencia) y una versión mejor que costaba más «no
ganaba sola». Juan, 8-dic-2026: «No solo tomar una decisión basada o en precio o en calidad: eficacia, efectividad,
eficiencia y calidad en su conjunto deben tener un [puntaje]… con diferentes pesos; lo que más pesa es el resultado
final, la calidad». Sus casos: misma calidad y resultado pero el doble de caro → la barata; mejor y 30 % más cara → la
cara; la barata con un resultado menos bueno → la cara; ligeramente mejor pero 3 veces más cara y muy cerrada → se le
pregunta «¿A o B?», dos opciones simples.

## Decisión
`vara_(a, b)` pone a cada versión un puntaje de 0 a 100 (el puntaje de la vara) con cuatro partes de 0 a 100:
**Calidad 40** (nota del juez ciego) · **Eficacia 25** (logra el objetivo) · **Efectividad 20** (100 − % de errores − %
que hubo que corregir) · **Eficiencia 15** (relativa: la más barata, rápida o corta 100; la otra 100 × raíz(barata/cara),
en promedio de costo, tiempo y pasos: 1,3 veces ≈ 88, el doble ≈ 71, el triple ≈ 58). Lo que no se mide en las dos no
cuenta y su peso se reparte.
- **Guardas**: eficacia menor que 0,5, o calidad más de 10 puntos por debajo de la otra → pierde aunque su puntaje sea alto.
- **5 puntos o más** de diferencia: gana la de más puntaje (el precio ya pesa adentro).
- **Menos de 1 punto**: empate práctico, gana la más barata.
- **De 1 a 5 puntos**: si la de más puntaje no cuesta más, gana; si cuesta más pero menos de 1,5 veces, gana (pagar 30 %
  más por una versión mejor, sí); si cuesta 1,5 veces o más, **cerrada**: no se aplica sola y `varaPreguntar_` deja UNA
  tarjeta al principal en el Centro de mando («A: <nombre> · <qué gana> · cuesta X» / «B: …»). Su respuesta
  (`varaRespondida_`, desde «Responder» o un toque) vuelve a quien preguntó con `varaRespuesta_(clave)`.
Sin medir la eficacia o la calidad de la nueva, no gana (empata). El stop de la mejora sigue igual (`varaParar_`).

## Por qué
Con el orden de la 016, una versión que logra el objetivo siempre (1 contra 0,75) nunca ganaba si costaba más, y una
apenas más barata ganaba aunque fuera igual. Con pesos, el resultado manda (85 % del puntaje) y el precio pesa lo justo.
Por qué estos números y no los del primer borrador: el borrador daba la victoria a la barata con cualquier diferencia
menor que 5, y entonces «mejor y 30 % más cara» casi nunca ganaba (contra el caso de Juan); por eso de 1 a 5 puntos gana
la mejor si cuesta menos de 1,5 veces, y solo bajo 1 punto se toma como empate. Caso real (comparativo de la prueba A/B,
resumir_dia): agente 86, skill 90,7, la skill cuesta 2,6 veces → cerrada, se pregunta. Las demás tareas no cambian de
ganador. En la compuerta del Equipo de ahorro la versión del PR siempre es la más barata (ahorro > 0), así que con la
calidad igual o mejor gana y con «peor» cae en la guarda: igual que antes.

## Lo que no se toca
No copies la vara ni pongas reglas propias en un llamador: la prueba A/B (`pabVeredicto_`), la compuerta del equipo de
ahorro (`gastoCompuertaPasa_`), el reemplazo de Macros (`mcReemplazo_`) y la elección de modelo o camino llaman a `vara_`.
Una «cerrada» nunca se aplica sola: espera la elección del principal. Los pesos y umbrales viven solo en `VARA_`; si los
datos reales piden afinarlos, cámbialos ahí y anota aquí por qué.

## Dónde vive
- `apps-script/vara.js` (vara_, varaPreguntar_, varaRespondida_, varaRespuesta_, varaParar_)
- `apps-script/pendientes.js` (pendResponder_ manda la respuesta a la vara)
- `apps-script/gasto.js` (gastoCompuertaPasa_, gastoVara_, gastoAhorroDecidir_)
- `apps-script/pruebaab.js` (pabVeredicto_)
- `apps-script/mejoramacros.js` (mcReemplazo_)
- `.github/vara.js` (la prueba)
