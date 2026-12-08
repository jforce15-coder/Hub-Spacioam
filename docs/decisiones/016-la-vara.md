# 016 · Una sola vara decide qué versión gana: eficacia, luego calidad, luego eficiencia
**Estado:** reemplazada por 020
**Fecha:** 8-dic-2026 · **Quién decidió:** Juan (el orden lo dejó a Claude: «Tú decide el orden según la lógica de lo que nos ayude a obtener el mejor resultado»)

## Contexto
En la mejora continua (specs/2026-12-08-mejora-continua, Q3) había que decir cuándo una versión es mejor y cuándo el
equipo deja de buscar. Juan: «El stop en la mejora lo define el resultado, hay que evaluar muchas cosas: efectividad,
eficiencia, eficacia, calidad. Esto debe ser nuestro parámetro para elegir qué modelo usar y qué camino tomar cuando
tomamos decisiones.» Hasta hoy cada lugar tenía su regla: la prueba A/B (pabVeredicto_) y la compuerta del Equipo de
ahorro (gastoCompuerta_, «veredicto» y «ahorro medido»).

## Decisión
Una versión se compara con otra con la vara, en este orden:
1. **Eficacia**: ¿logra el objetivo? Si logra menos, pierde (aunque sea más barata).
2. **Calidad**: la nota del juez ciego. Nunca puede bajar: si baja, pierde.
3. **Eficiencia**: con 1 y 2 iguales o mejores, gana la de menos costo, tiempo y pasos.
**Efectividad** = pasa las tres: no pierde en ninguna y gana en alguna. Mejor calidad que cuesta más no gana sola.
El stop de la mejora: dos revisiones seguidas sin ninguna versión que gane con la vara; vuelve sola con un skill o una
Macro nueva o cambiada, o con una corrida que falla. La misma vara elige modelo y camino.

## Por qué
Lo barato que no logra el objetivo no sirve, y lo que logra el objetivo peor hecho tampoco: primero lo correcto, después
lo bien hecho y al final lo que cuesta. Así un ahorro nunca compra una respuesta peor, y una sola regla evita que dos
compuertas digan cosas distintas de la misma versión.

## Lo que no se toca
No reordenes la vara (eficiencia nunca antes que calidad o eficacia) ni la copies: la prueba A/B, la compuerta del equipo
de ahorro y mejora continua y la elección de modelo o camino llaman a vara_. Sin medir la eficacia o la calidad de la
nueva versión, no gana.

## Dónde vive
- `apps-script/vara.js` (vara_ y varaParar_)
- `.github/vara.js` (la prueba)
